"use strict";
// Rolnik – PAU: tryb offline. Przechowujemy WYŁĄCZNIE pliki aplikacji (dane rolnika są w localStorage).
// Najpierw sieć (świeża wersja), a bez internetu – kopia z pamięci.
const CACHE = "pau-rolnik-app-v8";
const FILES = ["./", "index.html", "style.css", "data.js", "app.js", "licznik.js", "manifest.webmanifest",
  "icons/icon-32.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/szymong.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  // ta sama domena co PAU Travel – kasujemy tylko własne stare kopie
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("pau-rolnik-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === "navigate" ? c.match("index.html") : Response.error())))));
});
