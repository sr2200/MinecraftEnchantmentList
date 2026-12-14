// アプリのファイルを変更したら CACHE_VERSION を上げる（古いキャッシュが消え、新しいファイルが入る）
const CACHE_VERSION = "v5";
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

async function precache() {
  // 同じ名前のキャッシュを今の版が使っている場合（sw.js だけ変えてバージョンを上げ忘れたときなど）は、失敗しても消さない
  const existedBefore = await caches.has(CACHE_NAME);
  const cache = await caches.open(CACHE_NAME);
  try {
    await Promise.all(APP_FILES.map((url) => cacheFile(cache, url)));
  } catch (error) {
    // 作りかけのキャッシュを残さない
    if (!existedBefore) await caches.delete(CACHE_NAME);
    throw error;
  }
}

async function cacheFile(cache, url) {
  // cache: "reload" でブラウザのHTTPキャッシュを通さず、必ずサーバーから最新を取る
  const response = await fetch(new Request(url, { cache: "reload" }));
  if (!response.ok) throw new Error(`${url} の取得に失敗しました（HTTP ${response.status}）`);

  // リダイレクトを経た応答はページの表示に使えない（ブラウザが拒否する）ので、作り直してから保存する
  const clean = response.redirected
    ? new Response(await response.blob(), {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    })
    : response;
  await cache.put(url, clean);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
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

// キャッシュ優先。キャッシュにないものはネットワークから取得する。
// 探すのはこの版のキャッシュだけ（ほかの版のファイルが混ざらないように）
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME)
      .then((cache) => cache.match(request, { ignoreSearch: true }))
      .then((cached) => cached ?? fetch(request)),
  );
});
