
const CACHE_NAME = "broken-altar-v1";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json"
];

const SUPABASE_SCRIPT =
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_FILES);

    // Try to cache Supabase so the app can open offline.
    try {
      const response = await fetch(SUPABASE_SCRIPT, {
        mode: "no-cors"
      });
      await cache.put(SUPABASE_SCRIPT, response);
    } catch (error) {
      // The app shell can still be cached if this fails.
    }

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(key => key !== CACHE_NAME)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);

      if (new URL(request.url).origin === self.location.origin) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }

      return response;
    } catch (error) {
      if (request.mode === "navigate") {
        return caches.match("./index.html");
      }
      return new Response("Offline", {
        status: 503,
        statusText: "Offline"
      });
    }
  })());
});
