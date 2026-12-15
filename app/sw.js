// CACHE_VERSION は GitHub Pages に公開するときに、コミットのハッシュへ自動で書き換わる
// （.github/workflows/pages.yml）。名前が変わると古いキャッシュが消え、新しいファイルが入る。
// 手で上げる必要はない。ローカルで試すときは "dev" のまま
const CACHE_VERSION = "dev";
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

const STAGING_NAME = `${CACHE_NAME}-staging`;

// いったん作業用のキャッシュに全部取り込み、すべて成功してから本番のキャッシュへ移す。
// 途中で失敗しても本番のキャッシュには触れないので、古い版と新しい版のファイルが混ざらない
// （ローカルで "dev" のまま入れ直すときなど、今の版と同じ名前のキャッシュに入れる場合も含む）
async function precache() {
  await caches.delete(STAGING_NAME);
  const staging = await caches.open(STAGING_NAME);
  try {
    await Promise.all(APP_FILES.map((url) => cacheFile(staging, url)));

    const cache = await caches.open(CACHE_NAME);
    const requests = await staging.keys();
    await Promise.all(requests.map(async (request) => {
      await cache.put(request, await staging.match(request));
    }));
  } finally {
    await caches.delete(STAGING_NAME);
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
