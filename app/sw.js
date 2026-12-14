// アプリのファイルを変更したら CACHE_VERSION を上げる（古いキャッシュが消え、新しいファイルが入る）
const CACHE_VERSION = "v2";
const CACHE_NAME = `enchantment-checker-${CACHE_VERSION}`;

const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./enchantments.json",
  "./manifest.webmanifest",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // cache: "reload" でブラウザのHTTPキャッシュを通さず、必ずサーバーから最新を取る
      .then((cache) => cache.addAll(APP_FILES.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith("enchantment-checker-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

// キャッシュ優先。キャッシュにないものはネットワークから取得する
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true })
      .then((cached) => cached ?? fetch(request)),
  );
});
