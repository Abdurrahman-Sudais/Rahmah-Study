/* Prep Room service worker: keeps the app working offline. No libraries.
 * - Build assets (JS/CSS/fonts/icons): cache-first, they never change.
 * - Pages: network-first so scores are fresh; the saved copy is used offline.
 * - The app asks it to save the main pages ('warm'), so they work offline even before they're visited.
 * - Never cached: /api (questions, marking, syncing), sign-in and the admin dashboard. */
const VERSION = 'rpr-v2'
const STATIC = `${VERSION}-static`
const PAGES = `${VERSION}-pages`
const PRECACHE = ['/offline', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']

const skip = (path) => path.startsWith('/api/') || path.startsWith('/auth/') || path.startsWith('/login') || path.startsWith('/admin') || path.startsWith('/reset-password')

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** Save a page only if it's a real page (not a redirect to sign-in, not an error). */
async function savePage(req, res) {
  if (!res.ok || res.redirected || !(res.headers.get('content-type') || '').includes('text/html')) return
  const c = await caches.open(PAGES)
  await c.put(req, res)
}

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'warm' || !Array.isArray(event.data.urls)) return
  event.waitUntil(
    Promise.all(
      event.data.urls.map((u) =>
        fetch(u, { credentials: 'same-origin', cache: 'no-store' })
          .then((res) => savePage(new Request(u), res))
          .catch(() => {}),
      ),
    ),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || skip(url.pathname)) return

  // Hashed build assets never change: cache-first.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(STATIC).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  const isPage = req.mode === 'navigate'
  const isRsc = req.headers.get('RSC') === '1'
  if (!isPage && !isRsc) return
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (isPage) savePage(new Request(url.pathname + url.search), res.clone())
        else if (res.ok && !res.redirected) {
          const copy = res.clone()
          caches.open(PAGES).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreVary: true })
        if (hit) return hit
        // In-app navigation offline: an error makes the app reload the page, which then gets the saved HTML.
        if (!isPage) return Response.error()
        // Same page with different ?query (e.g. /offline-result?id=…, /practice?subject=…): the saved page reads it.
        return (await caches.match(url.pathname, { ignoreSearch: true, ignoreVary: true })) || caches.match('/offline')
      }),
  )
})
