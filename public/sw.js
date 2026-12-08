/* Rahmah's Prep Room service worker: offline app shell + static asset cache. No libraries. */
const VERSION = 'rpr-v1'
const STATIC = `${VERSION}-static`
const PAGES = `${VERSION}-pages`
const PRECACHE = ['/offline', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']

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

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  // Never cache auth or the test API (answers/scoring are always live).
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/login')) return

  // Hashed build assets never change: cache-first.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(STATIC).then((c) => c.put(req, res.clone()))
            return res
          }),
      ),
    )
    return
  }

  // Pages and RSC payloads: network-first so she always sees fresh scores, cache as fallback offline.
  const isPage = req.mode === 'navigate' || req.headers.get('RSC') === '1'
  if (!isPage) return
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && !res.redirected) {
          const copy = res.clone()
          caches.open(PAGES).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(async () => (await caches.match(req, { ignoreVary: true })) || (req.mode === 'navigate' ? caches.match('/offline') : Response.error())),
  )
})
