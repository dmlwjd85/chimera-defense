// 2026-12-05 첫 출전 고르기(starterChoices·swapStarter)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
const D = loadData();
const POOL = ['bear', 'dog', 'tiger', 'wolf', 'eagle', 'rooster'];

test('첫 정비에서만 덱 동물과 출전 동물을 맞바꿈', () => {
  const st = G.createGauntlet(D, 'forest-3', 7919, { prelude: true, pool: POOL });
  const ch = G.starterChoices(st, D);
  assert.equal(ch.field.length, 3);
  assert.deepEqual(ch.rest, ['wolf', 'eagle', 'rooster']);
  const r = G.swapStarter(st, D, ch.field[0].uid, 'eagle');
  assert.ok(r.ok);
  assert.deepEqual(st.field.map((u) => u.speciesId).sort(), ['dog', 'eagle', 'tiger']);
  assert.equal(st.seats.filter((x) => x != null).length, 3);
  assert.ok(st.seats.every((x) => x == null || st.field.some((u) => u.uid === x)));
  assert.ok(G.starterChoices(st, D).rest.includes('bear'));
  assert.equal(G.swapStarter(st, D, st.field[0].uid, 'dog').ok, false);   // 이미 출전 중인 종은 안 됨
});

test('출발한 뒤(교전 시작)엔 바꿀 수 없음', () => {
  const st = G.createGauntlet(D, 'forest-3', 7919, { pool: POOL });
  assert.equal(G.starterChoices(st, D), null);
  assert.equal(G.swapStarter(st, D, st.field[0].uid, 'wolf').ok, false);
});
