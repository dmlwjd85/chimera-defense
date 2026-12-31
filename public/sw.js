// 오프라인 실행용 서비스 워커: 이미 연 화면의 파일만 저장하고, 새 화면은 처음 열 때 받음.
// 페이지·데이터·그림은 네트워크 먼저(끊기면 저장본), 이름에 해시가 붙은 코드 파일만 저장본 먼저.
// 네트워크로 받을 때는 HTTP 저장본을 그냥 쓰지 않고 서버에 물어봄(cache: 'no-cache').
// GitHub Pages가 max-age=600을 보내서, 예전엔 배포 직후 최대 10분 동안 옛 파일이 다시 떴음.
// isHashedAsset·networkFetch 규칙은 src/net/swCachePolicy.js 와 같아야 함.
const CACHE = 'chimera-v3';   // 2026-11-29 키메라 등급 배포: 예전 저장본 한 번 비우기
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './assets/art-pack.json', './assets/manifest.json'];

function isHashedAsset(pathname) {
  return /\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(pathname);
}

function networkFetch(req) {
  if (isHashedAsset(new URL(req.url).pathname)) return fetch(req);
  const mode = req.cache === 'no-store' ? 'no-store' : 'no-cache';
  return fetch(req, { cache: mode });
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^chimera-(?:v\d+|[a-f0-9]{10})$/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data === 'skip') self.skipWaiting();
  if (e.data?.type === 'boot-files' && 'chimera-' + e.data.version === CACHE && Array.isArray(e.data.files)) {
    // A cache miss here must never start a network request or warm other games.
    const scope = self.registration.scope;
    const files = e.data.files.slice(0, 250).filter(url =>
      typeof url === 'string' && url.startsWith(scope) &&
      /^(?:bichum-trial\.js|(?:data|assets|fonts|icons)\/[a-zA-Z0-9_./-]+)$/.test(url.slice(scope.length)) &&
      new URL(url).href === url);
    e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(files.map(async url => {
      if (await c.match(url)) return;
      const res = await fetch(url, { mode: 'same-origin', cache: 'only-if-cached' });
      if (res.ok) await c.put(url, res);
    }))));
  }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // 배포 정보는 항상 서버에서 확인한다. 확인용 쿼리를 캐시에 쌓지 않는다.
  if (new URL(req.url).pathname === new URL('version.json',self.registration.scope).pathname) return;
  const isPage = req.mode === 'navigate' || req.destination === 'document';
  if (isPage) {
    e.respondWith(networkFetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
    return;
  }
  // 이름에 내용 해시가 붙은 파일(vite가 만든 assets/*-해시.js·css)은 바뀌지 않으니 저장본 먼저.
  // 그 밖의 데이터 JSON·그림은 이름이 같아도 내용이 바뀌므로 네트워크 먼저(4초 넘거나 끊기면 저장본) —
  // 예전엔 저장본을 먼저 써서, 배포 직후 첫 실행에 새 코드 + 옛 데이터가 섞여 뜰 수 있었음(2026-11-29 "업데이트 적용 안된거 없나")
  const hashed = isHashedAsset(new URL(req.url).pathname);
  if (hashed) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  e.respondWith(new Promise((done) => {
    let settled = false;
    const fallback = () => caches.match(req).then((hit) => hit || networkFetch(req));
    const timer = setTimeout(() => { if (!settled) { settled = true; done(fallback()); } }, 4000);
    networkFetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      if (!settled) { settled = true; clearTimeout(timer); done(res.ok ? res : fallback().then((r) => r || res)); }
    }).catch(() => { if (!settled) { settled = true; clearTimeout(timer); done(fallback()); } });
  }));
});
