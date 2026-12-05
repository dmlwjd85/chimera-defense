// 서비스 워커가 네트워크에서 파일을 받을 때 HTTP 저장본을 쓸지 정하는 규칙.
// public/sw.js 의 isHashedAsset·networkFetch 와 같아야 한다.

/** 이름에 내용 해시가 붙은 코드 파일(vite가 만든 assets/*-해시.js·css). 내용이 바뀌지 않으니 HTTP 저장본을 써도 된다. */
export const HASHED_ASSET = /\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css)$/;

export function isHashedAsset(pathname) {
  return HASHED_ASSET.test(pathname);
}

/**
 * 네트워크로 받을 때 쓸 fetch cache 모드.
 * 해시 파일은 기본값(undefined, 브라우저 기본).
 * 이미 no-store로 온 요청은 no-store를 유지.
 * 페이지·version.json·데이터 JSON·그림 등은 no-cache(서버에 한 번 물어봄).
 * GitHub Pages가 cache-control: max-age=600을 보내서, 기본값이면 배포 직후 최대 10분 동안 옛 파일이 다시 뜬다.
 */
export function networkCacheMode({ url, cache } = {}) {
  const path = new URL(url, 'http://sw.local/').pathname;
  if (isHashedAsset(path)) return undefined;
  if (cache === 'no-store') return 'no-store';
  return 'no-cache';
}
