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

// Compare the running page, even when its worker has already updated.
export async function checkNewVersion(deps = {}) {
  const fetchFn = deps.fetch ?? fetch;
  const now = deps.now ?? Date.now;
  const meta = globalThis.document?.querySelector('meta[name="chimera-version"]');
  let mine = deps.current ?? meta?.content;
  if (!mine) {
    const cacheApi = deps.caches ?? globalThis.caches;
    if (!cacheApi) return null;
    mine = (await cacheApi.keys()).find(k=>k.startsWith('chimera-'))?.slice(8) ?? null;
  }
  const opts = { cache:'no-store' };
  if (deps.signal) opts.signal = deps.signal;
  const res = await fetchFn('./version.json?t='+now(), opts);
  if (!res.ok) return null;
  const { ver, at } = await res.json();
  const older = Date.parse(at) < Date.parse(deps.built ?? meta?.dataset.built);
  return { mine, ver, newer: !!(mine && ver && mine !== ver && !older) };
}

// Only called by Boot. Network work is read-only until it wins the deadline.
// Rechecking a target page prevents looping through a partly published release.
export async function updateOnLaunch(deps = {}) {
  const loc = deps.location ?? globalThis.location;
  const current = deps.current ?? globalThis.document?.querySelector('meta[name="chimera-version"]')?.content;
  if (!current || globalThis.navigator?.onLine === false) return false;
  const controller = new AbortController();
  const { signal } = controller;
  let timer;
  const check = async () => {
    const result = await checkNewVersion({...deps,current,signal});
    if (!result?.newer || !/^[a-f0-9]{10}$/.test(result.ver)) return null;
    const url = withUpdateParam(loc.href, result.ver);
    if (url === loc.href) return null;
    const page = await (deps.fetch ?? fetch)(url,{cache:'no-store',signal});
    if (!page.ok || !(await page.text()).includes(`name="chimera-version" content="${result.ver}"`)) return null;
    return url;
  };
  try {
    const url = await Promise.race([
      check(), new Promise(resolve=>{ timer=setTimeout(()=>resolve(null),deps.timeoutMs??3500); }),
    ]);
    if (!url) return false;
    try { (deps.sessionStorage ?? globalThis.sessionStorage)?.setItem('chimera-updating','1'); } catch { /* URL guards retries */ }
    try { (deps.serviceWorker ?? globalThis.navigator?.serviceWorker)?.getRegistration?.().then(reg=>reg?.update()).catch(()=>{}); } catch { /* optional */ }
    loc.replace(url);
    return true;
  } catch { return false; }
  finally { clearTimeout(timer); controller.abort(); }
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
      await Promise.all(keys.filter(k=>/^chimera-[a-zA-Z0-9]+$/.test(k)).map(k=>cacheApi.delete(k)));
    }
  } catch { /* 그래도 다시 켬 */ }
  loc.replace(withUpdateParam(loc.href, now()));
}
