// GitHub Pages 웹 플레이를 안내 페이지로 바꾼 뒤, 예전에 설치된 서비스 워커와 저장본을 지웁니다.
// 앱 원본 public/sw.js 는 그대로 두고, Pages 배포 산출물에만 이 파일을 올립니다.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    await self.registration.unregister();
    const windows = await self.clients.matchAll({ type: "window" });
    await Promise.all(windows.map((client) => client.navigate(client.url)));
  })());
});
