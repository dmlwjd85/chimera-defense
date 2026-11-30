import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, loadSave, writeSave, SAVE_KEY, BAK_KEY, RESCUE_KEY, BROKEN_KEY, listBackups, restoreBackup, replaceSaveRaw, saveProgress, saveHealth } from '../src/logic/meta.js';

const store = (limit = Infinity) => { const mem = new Map(); return { mem, getItem: (k) => mem.get(k) ?? null, removeItem: (k) => mem.delete(k), setItem: (k, v) => { let n = v.length; for (const [kk, vv] of mem) if (kk !== k) n += vv.length; if (n > limit) throw new Error('quota'); mem.set(k, v); } }; };
const played = (n) => { const s = defaultSave(); for (let i = 0; i < n; i++) s.stages['s' + i] = { cleared: true, stars: 2 }; s.essence = n * 10; return s; };

test('기록이 줄어드는 저장(초기화 등) 직전 모습을 따로 남기고 되살릴 수 있음', () => {
  const st = store();
  writeSave(st, played(4));
  writeSave(st, defaultSave());   // 진행 초기화
  assert.equal(saveProgress(loadSave(st)).stars, 0);
  const b = listBackups(st);
  assert.equal(b[0].stars, 8);
  assert.equal(restoreBackup(st, b[0].key), true);
  assert.equal(saveProgress(loadSave(st)).stars, 8);
});

test('본 기록이 깨졌거나 사라지면 남겨 둔 기록으로 열고, 깨진 원본은 보관', () => {
  const st = store();
  writeSave(st, played(3)); writeSave(st, played(5));   // 그날 첫 덮어쓰기 → -bak에 3판짜리
  assert.ok(st.mem.get(BAK_KEY));
  st.mem.set(SAVE_KEY, '{"stages": 깨짐');
  const got = loadSave(st);
  assert.equal(saveProgress(got).cleared, 3);
  assert.ok(st.mem.get(BROKEN_KEY).includes('깨짐'));
  assert.equal(saveHealth.restored.stars, 6);
  st.mem.delete(SAVE_KEY);
  assert.equal(saveProgress(loadSave(st)).cleared, 3);
});

test('더 많이 진행한 구조 기록은 덜 진행한 것으로 덮이지 않음', () => {
  const st = store();
  writeSave(st, played(6)); writeSave(st, defaultSave()); writeSave(st, played(1)); writeSave(st, defaultSave());
  assert.equal(saveProgress(JSON.parse(st.mem.get(RESCUE_KEY))).cleared, 6);
});

test('자리가 모자라면 덜 중요한 것을 비우고 저장, 그래도 안 되면 실패를 알림', () => {
  const big = played(2), raw = JSON.stringify(big).length;
  const st = store(raw * 2 + 400);
  st.mem.set('chimera-defense-errors', 'x'.repeat(raw * 2));
  assert.equal(writeSave(st, big), true);
  assert.equal(st.mem.has('chimera-defense-errors'), false);
  const tiny = store(10);
  assert.equal(writeSave(tiny, big), false);
  assert.equal(saveHealth.ok, false);
  writeSave(store(), big); assert.equal(saveHealth.ok, true);
});

test('계정 기록으로 바꿀 때도 기기 기록을 남김', () => {
  const st = store();
  writeSave(st, played(4));
  replaceSaveRaw(st, JSON.stringify(played(1)));
  assert.equal(saveProgress(loadSave(st)).cleared, 1);
  assert.equal(listBackups(st)[0].cleared, 4);
});
