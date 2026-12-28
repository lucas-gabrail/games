const CACHE = "lucas-games-v1";

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./VERSION",
  "./pwa-register.js",
  "./sw.js",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./plantopia_galaxy/",
  "./plantopia_galaxy/index.html",
  "./plantopia_galaxy/style.css",
  "./plantopia_galaxy/game.js",
  "./lucas_car_game/",
  "./lucas_car_game/index.html",
  "./lucas_car_game/style.css",
  "./lucas_car_game/countries.js",
  "./lucas_car_game/cockpit.js",
  "./lucas_car_game/game.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  const isNavigation = request.mode === "navigate";
  const isVersion = new URL(request.url).pathname.endsWith("/VERSION");

  if (isNavigation || isVersion) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          if (isNavigation) {
            const fallback = await caches.match("./index.html");
            if (fallback) return fallback;
          }
          throw new Error("Offline and no cached response available");
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
