// 오프라인 실행용 서비스 워커: 처음 열 때 게임 파일을 저장해 두고, 이후엔 인터넷 없이도 실행.
// 페이지·데이터·그림은 네트워크 먼저(끊기면 저장본), 이름에 해시가 붙은 코드 파일만 저장본 먼저.
const CACHE = 'chimera-v2';   // 2026-11-29 영물 등급 체력·기술 조정 배포: 예전 저장본 한 번 비우기
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './assets/art-pack.json', './assets/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || req.destination === 'document';
  if (isPage) {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
    return;
  }
  // 이름에 내용 해시가 붙은 파일(vite가 만든 assets/*-해시.js·css)은 바뀌지 않으니 저장본 먼저.
  // 그 밖의 데이터 JSON·그림은 이름이 같아도 내용이 바뀌므로 네트워크 먼저(4초 넘거나 끊기면 저장본) —
  // 예전엔 저장본을 먼저 써서, 배포 직후 첫 실행에 새 코드 + 옛 데이터가 섞여 뜰 수 있었음(2026-11-29 "업데이트 적용 안된거 없나")
  const hashed = /\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(new URL(req.url).pathname);
  if (hashed) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  e.respondWith(new Promise((done) => {
    let settled = false;
    const fallback = () => caches.match(req).then((hit) => hit || fetch(req));
    const timer = setTimeout(() => { if (!settled) { settled = true; done(fallback()); } }, 4000);
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      if (!settled) { settled = true; clearTimeout(timer); done(res.ok ? res : fallback().then((r) => r || res)); }
    }).catch(() => { if (!settled) { settled = true; clearTimeout(timer); done(fallback()); } });
  }));
});
