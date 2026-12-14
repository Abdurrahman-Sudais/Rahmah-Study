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
  if (!res.ok || res.redirected || !(res.headers.get('content-type') || '').includes('text/html')) return false
  const c = await caches.open(PAGES)
  await c.put(req, res)
  return true
}

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'warm' || !Array.isArray(event.data.urls)) return
  // A few at a time, so saving a whole subject's notes doesn't choke a slow connection. The automatic refresh when the
  // app opens goes one page at a time, so it never crowds out what the student is tapping.
  const queue = [...event.data.urls]
  let saved = 0
  const worker = async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      try {
        const res = await fetch(u, { credentials: 'same-origin', cache: 'no-store' })
        if (await savePage(new Request(u), res)) saved++
      } catch {}
    }
  }
  // "Save to read offline" waits for this answer.
  event.waitUntil(Promise.all(event.data.quiet ? [worker()] : [worker(), worker(), worker(), worker()]).then(() => event.ports[0]?.postMessage({ saved })))
})

/** After `ms`, the copy of this page saved on the phone; never settles if there isn't one. */
const savedAfter = (ms, url) =>
  new Promise((resolve) =>
    setTimeout(async () => {
      const hit = await caches.match(url.pathname + url.search, { ignoreVary: true })
      if (hit) resolve(hit)
    }, ms),
  )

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
  const network = fetch(req).then((res) => {
    if (isPage) savePage(new Request(url.pathname + url.search), res.clone())
    else if (res.ok && !res.redirected) {
      const copy = res.clone()
      caches.open(PAGES).then((c) => c.put(req, copy))
    }
    return res
  })
  event.waitUntil(network.catch(() => {})) // keep saving the fresh page even after a saved one was shown
  event.respondWith(
    // Opening the app on weak mobile data: if the server hasn't answered in 6 seconds, show the page saved
    // on this phone instead of a blank wait. (Taps inside the app show a loading bar while they wait.)
    (isPage ? Promise.race([network, savedAfter(6000, url)]) : network)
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

// ── Study reminders ── The server sends { title, body, url }. The shared tag means a new one replaces the last.
self.addEventListener('push', (event) => {
  let m = {}
  try {
    m = event.data?.json() ?? {}
  } catch {}
  event.waitUntil(
    self.registration.showNotification(m.title || 'Time to study', {
      body: m.body || 'One short test today is a good start.',
      icon: '/icons/icon-192.png',
      tag: 'study-reminder',
      renotify: true,
      data: { url: m.url || '/practice' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/practice', self.location.origin)
  if (url.origin !== self.location.origin) return
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const app = open[0]
      if (!app) return self.clients.openWindow(url.href)
      await app.focus()
      // Never pull them out of a test that is running.
      if (new URL(app.url).pathname.startsWith('/test')) return
      return app.navigate(url.href).catch(() => self.clients.openWindow(url.href))
    })(),
  )
})
