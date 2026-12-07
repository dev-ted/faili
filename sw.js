/// <reference lib="webworker" />
// faili's service worker: makes the installed app open and work offline.
// The build fills in both lists (see pwa()  in vite.config.ts).
const FILES = self.__FILES__
const PAGES = self.__PAGES__
const CACHE = "faili"

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      // Built files have content hashes in their names, so one already cached
      // is still right: only new ones download. Pages always refresh.
      const have = new Set(
        (await cache.keys()).map((r) => new URL(r.url).pathname)
      )
      await cache.addAll([...PAGES, ...FILES.filter((f) => !have.has(f))])
      await self.skipWaiting()
    })()
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Drop files from older builds.
      const keep = new Set([...PAGES, ...FILES])
      const cache = await caches.open(CACHE)
      for (const request of await cache.keys())
        if (!keep.has(new URL(request.url).pathname))
          await cache.delete(request)
      await self.clients.claim()
    })()
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== location.origin) return

  if (request.mode === "navigate") {
    // Pages: fresh when online, the saved copy when not.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && PAGES.includes(url.pathname)) {
            const copy = response.clone()
            event.waitUntil(
              caches.open(CACHE).then((c) => c.put(url.pathname, copy))
            )
          }
          return response
        })
        .catch(
          async () =>
            (await caches.match(url.pathname)) ?? (await caches.match("/app"))
        )
    )
    return
  }

  // Everything else is immutable once built: the cache answers first.
  event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)))
})
