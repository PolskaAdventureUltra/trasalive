"use strict";
// Travel – PAU: tryb offline. Przechowujemy WYŁĄCZNIE pliki aplikacji (nie dane użytkownika).
// Strategia: najpierw sieć (zawsze świeża wersja), a bez internetu – kopia z pamięci.
const CACHE = "pau-travel-v15";
const FILES = ["./", "index.html", "style.css", "theme-init.js", "data.js", "icons.js", "app.js", "land.js", "globe.js", "img/earth-day.jpg", "img/earth-mix.jpg",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "icons/icon-32.png",
  "vendor/leaflet/leaflet.js", "vendor/leaflet/leaflet.css"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("pau-travel-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // mapy itp. – zwykle przez sieć
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))));
});
