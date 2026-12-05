// 처음 화면 '🔄 업데이트' 버튼: 최신 파일을 받아 다시 켠다. 진행 기록(localStorage)은 건드리지 않는다.

/** 주소에 임시 값(v=시각)을 붙인다. 이미 있는 다른 값(debug, seed 등)은 그대로 둔다. */
export function withUpdateParam(href, now) {
  const u = new URL(href);
  u.searchParams.set('v', String(now));
  return u.href;
}

/** waiting 워커가 활성화되길 기다린다. 제한 시간이 지나면 'timeout'으로 끝낸다. */
export function waitForControllerChange(serviceWorker, timeoutMs) {
  if (!serviceWorker) return Promise.resolve('no-sw');
  return new Promise((resolve) => {
    let done = false;
    const finish = (why) => {
      if (done) return;
      done = true;
      try { serviceWorker.removeEventListener('controllerchange', onChange); } catch { /* */ }
      clearTimeout(timer);
      resolve(why);
    };
    const onChange = () => finish('changed');
    const timer = setTimeout(() => finish('timeout'), timeoutMs);
    serviceWorker.addEventListener('controllerchange', onChange);
  });
}

/** 지금 쓰는 저장본(서비스 워커 캐시 이름 chimera-<ver>)과 서버의 version.json을 비교 */
export async function checkNewVersion(deps = {}) {
  const cacheApi = deps.caches ?? (typeof caches !== 'undefined' ? caches : undefined);
  const fetchFn = deps.fetch ?? fetch;
  const now = deps.now ?? Date.now;
  if (!cacheApi) return null;
  const mine = (await cacheApi.keys()).find((k) => k.startsWith('chimera-'))?.slice(8) ?? null;
  const res = await fetchFn('./version.json?t=' + now(), { cache: 'no-store' });
  if (!res.ok) return null;
  const { ver } = await res.json();
  return { mine, ver, newer: !!(mine && ver && mine !== ver) };
}

/**
 * 새로 받기: version.json을 저장본 없이 받고, 서비스 워커를 갱신한 뒤
 * waiting 워커가 있으면 활성화되길 기다리고(짧은 제한 시간), 저장해 둔 파일을 지운 다음
 * 주소에 임시 값을 붙여 다시 연다. 진행 기록은 지우지 않는다.
 */
export async function hardUpdate(deps) {
  const fetchFn = deps.fetch;
  const cacheApi = deps.caches;
  const loc = deps.location;
  const serviceWorker = deps.serviceWorker;
  const sess = deps.sessionStorage;
  const now = deps.now ?? Date.now;
  const activateTimeoutMs = deps.activateTimeoutMs ?? 2500;
  try { deps.setButton?.('🔄 받는 중…'); } catch { /* */ }
  try { sess?.setItem('chimera-updating', '1'); } catch { /* 로딩 화면 안내만 못 함 */ }
  try {
    await fetchFn('./version.json?t=' + now(), { cache: 'no-store' }).catch(() => null);
    const reg = await serviceWorker?.getRegistration?.();
    if (reg) {
      await reg.update().catch(() => {});
      const pending = reg.waiting || reg.installing;
      pending?.postMessage?.('skip');
      if (pending) await waitForControllerChange(serviceWorker, activateTimeoutMs);
    }
    if (cacheApi) {
      const keys = await cacheApi.keys();
      await Promise.all(keys.map((k) => cacheApi.delete(k)));
    }
  } catch { /* 그래도 다시 켬 */ }
  loc.replace(withUpdateParam(loc.href, now()));
}
