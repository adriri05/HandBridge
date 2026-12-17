// Offline support. Network first, so a new deploy shows up on the next load;
// the cache is only the fallback.
// Path the app is served from, taken from where this file lives.
const BASE = new URL("./", self.location).pathname;
const CACHE = "handbridge-v1";
// Speech runtime loaded from CDNs. The URLs carry a version, so cache first.
const VOICE_CACHE = "handbridge-voice-v1";
const VOICE_RUNTIME = [
  "https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/",
  "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@",
];

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

// Cache the page and the hashed assets it references, so the first visit is enough.
async function precache() {
  const cache = await caches.open(CACHE);
  const page = await fetch(BASE, { cache: "reload" });
  const html = await page.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]);
  await cache.put(BASE, page);
  await cache.addAll(assets);
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("handbridge-") && k !== CACHE && k !== VOICE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method === "GET" && VOICE_RUNTIME.some((prefix) => request.url.startsWith(prefix))) {
    event.respondWith(cacheFirst(event));
    return;
  }
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreVary: true });
        if (cached) return cached;
        if (request.mode === "navigate") return caches.match(BASE);
        return Response.error();
      })
  );
});

async function cacheFirst(event) {
  const cache = await caches.open(VOICE_CACHE);
  const cached = await cache.match(event.request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(cache.put(event.request, response.clone()));
  return response;
}
