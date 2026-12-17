import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkCacheMode, isHashedAsset } from '../src/net/swCachePolicy.js';
import { withUpdateParam, waitForControllerChange, checkNewVersion, hardUpdate } from '../src/net/updateClient.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('해시 붙은 코드 파일만 HTTP 저장본을 쓰고, 페이지·데이터·그림·version.json은 no-cache', () => {
  assert.equal(isHashedAsset('/chimera-defense/assets/index-AbCdEf12.js'), true);
  assert.equal(isHashedAsset('/assets/main-a1B2c3D4.css'), true);
  assert.equal(isHashedAsset('/assets/codex/cheese_thief.png'), false);
  assert.equal(isHashedAsset('/data/units.json'), false);
  assert.equal(isHashedAsset('/version.json'), false);
  assert.equal(isHashedAsset('/index.html'), false);

  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/assets/index-AbCdEf12.js' }), undefined);
  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/' }), 'no-cache');
  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/index.html', cache: 'default' }), 'no-cache');
  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/version.json' }), 'no-cache');
  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/data/units.json' }), 'no-cache');
  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/assets/codex/bear.png' }), 'no-cache');
  assert.equal(networkCacheMode({ url: 'https://ex.test/chimera-defense/version.json?t=1', cache: 'no-store' }), 'no-store');
});

test('서비스 워커 파일에 no-cache와 skip 메시지 처리가 들어 있다', () => {
  const sw = readFileSync(join(root, 'public/sw.js'), 'utf8');
  assert.match(sw, /cache: 'no-cache'/);
  assert.match(sw, /function networkFetch/);
  assert.match(sw, /e\.data === 'skip'/);
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.match(sw, /new Request\(u, \{ cache: 'no-cache' \}\)/);
  // 해시 파일 가지는 저장본 먼저, networkFetch(no-cache)를 쓰지 않음
  const hashedBranch = sw.slice(sw.indexOf('if (hashed)'), sw.indexOf('e.respondWith(new Promise'));
  assert.match(hashedBranch, /caches\.match\(req\)/);
  assert.doesNotMatch(hashedBranch, /networkFetch/);
});

test('주소에 임시 값 v를 붙여도 다른 값과 진행 기록을 깨지 않는다', () => {
  const href = withUpdateParam('https://ex.test/chimera-defense/?debug=1&seed=9#top', 1700000000000);
  const u = new URL(href);
  assert.equal(u.searchParams.get('v'), '1700000000000');
  assert.equal(u.searchParams.get('debug'), '1');
  assert.equal(u.searchParams.get('seed'), '9');
  assert.equal(u.hash, '#top');
  assert.equal(u.searchParams.get('k'), null);
  assert.equal(u.searchParams.get('half'), null);
  assert.equal(u.searchParams.get('dot'), null);
});

test('새 버전이면 newer, 같거나 기록이 없으면 아님', async () => {
  const calls = [];
  const fetchFn = async (url, opts) => {
    calls.push({ url, opts });
    return { ok: true, json: async () => ({ ver: 'abc123' }) };
  };
  const a = await checkNewVersion({ caches: { keys: async () => ['chimera-oldver'] }, fetch: fetchFn, now: () => 42 });
  assert.deepEqual(a, { mine: 'oldver', ver: 'abc123', newer: true });
  assert.equal(calls[0].url, './version.json?t=42');
  assert.deepEqual(calls[0].opts, { cache: 'no-store' });

  const b = await checkNewVersion({ caches: { keys: async () => ['chimera-abc123'] }, fetch: fetchFn, now: () => 42 });
  assert.equal(b.newer, false);
  const c = await checkNewVersion({ caches: { keys: async () => [] }, fetch: fetchFn, now: () => 42 });
  assert.equal(c.newer, false);
});

test('waiting 워커가 바뀌면 바로 끝나고, 제한 시간이 지나면 timeout', async () => {
  const listeners = [];
  const sw = {
    addEventListener: (type, fn) => listeners.push({ type, fn }),
    removeEventListener: (type, fn) => { const i = listeners.findIndex((l) => l.type === type && l.fn === fn); if (i >= 0) listeners.splice(i, 1); },
  };
  const p = waitForControllerChange(sw, 1000);
  assert.equal(listeners.length, 1);
  listeners[0].fn();
  assert.equal(await p, 'changed');
  assert.equal(listeners.length, 0);
  assert.equal(await waitForControllerChange(sw, 10), 'timeout');
  assert.equal(await waitForControllerChange(null, 10), 'no-sw');
});

test('hardUpdate: version.json을 no-store로 받고, skip을 보내고, 캐시만 지운 뒤 주소에 v를 붙여 다시 연다(진행 기록은 안 지움)', async () => {
  const fetchCalls = [];
  const deleted = [];
  const storage = { save: 'keep-me', 'chimera-defense-save-v1': '{"ok":1}' };
  const localStorage = {
    getItem: (k) => storage[k],
    setItem: (k, v) => { storage[k] = v; },
    removeItem: (k) => { delete storage[k]; },
    clear: () => { throw new Error('진행 기록을 지우면 안 됨'); },
  };
  const session = {};
  const waiting = { postMessage: (m) => { waiting.got = m; } };
  const listeners = [];
  const serviceWorker = {
    addEventListener: (type, fn) => listeners.push({ type, fn }),
    removeEventListener: (type, fn) => { const i = listeners.findIndex((l) => l.type === type && l.fn === fn); if (i >= 0) listeners.splice(i, 1); },
    getRegistration: async () => ({
      update: async () => { serviceWorker.updated = true; },
      waiting,
      installing: null,
    }),
  };
  const loc = { href: 'https://ex.test/chimera-defense/?debug=1', replace: (u) => { loc.replaced = u; } };
  const labels = [];
  const done = hardUpdate({
    fetch: async (url, opts) => { fetchCalls.push({ url, opts }); return { ok: true, json: async () => ({ ver: 'new' }) }; },
    caches: { keys: async () => ['chimera-old', 'other'], delete: async (k) => { deleted.push(k); } },
    location: loc,
    serviceWorker,
    sessionStorage: { setItem: (k, v) => { session[k] = v; } },
    now: () => 99,
    activateTimeoutMs: 1000,
    setButton: (s) => labels.push(s),
  });
  const start = Date.now();
  while (!listeners.some((l) => l.type === 'controllerchange')) {
    if (Date.now() - start > 1000) throw new Error('controllerchange 대기 등록이 안 됨');
    await new Promise((r) => setTimeout(r, 0));
  }
  listeners.find((l) => l.type === 'controllerchange').fn();
  await done;
  assert.equal(labels[0], '🔄 받는 중…');
  assert.equal(session['chimera-updating'], '1');
  assert.equal(fetchCalls[0].url, './version.json?t=99');
  assert.deepEqual(fetchCalls[0].opts, { cache: 'no-store' });
  assert.equal(serviceWorker.updated, true);
  assert.equal(waiting.got, 'skip');
  assert.deepEqual(deleted, ['chimera-old'], '다른 게임의 저장본은 보존');
  assert.equal(loc.replaced, 'https://ex.test/chimera-defense/?debug=1&v=99');
  assert.equal(storage['chimera-defense-save-v1'], '{"ok":1}');
  assert.equal(storage.save, 'keep-me');
  void localStorage;
});

test('hardUpdate: waiting 워커가 없으면 기다리지 않고 바로 다시 연다', async () => {
  const loc = { href: 'https://ex.test/game/', replace: (u) => { loc.replaced = u; } };
  let waited = false;
  const serviceWorker = {
    addEventListener: () => { waited = true; },
    removeEventListener: () => {},
    getRegistration: async () => ({ update: async () => {}, waiting: null, installing: null }),
  };
  await hardUpdate({
    fetch: async () => ({ ok: true }),
    caches: { keys: async () => [], delete: async () => {} },
    location: loc,
    serviceWorker,
    sessionStorage: { setItem: () => {} },
    now: () => 7,
    activateTimeoutMs: 5000,
  });
  assert.equal(waited, false);
  assert.equal(loc.replaced, 'https://ex.test/game/?v=7');
});
