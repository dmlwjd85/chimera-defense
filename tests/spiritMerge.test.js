// 영물 합성(2026-12-02): 같은 영물끼리 = 등급 +1, 다른 영물끼리 = 키메라 확률이 성체보다 높음
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, moveAnimal, mergeOddsG } from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';
import { mergeKind, mergeOdds } from '../src/logic/merge.js';

const D = loadData();
const mk = (st, sp, stage, grade) => makeUnit(st, D, { kind: 'base', speciesId: sp, stage, parts: null, traits: [], ...(grade ? { grade } : {}) });
function regroup() { const st = createGauntlet(D, 'forest-3', 5, { prelude: true }); return st; }

test('같은 영물끼리: 한 마리가 되고 높은 등급 +1', () => {
  const st = regroup();
  st.bench[0] = mk(st, 'dog', 'spirit', 2); st.bench[1] = mk(st, 'dog', 'spirit', 1);
  assert.equal(mergeKind(st.bench[0], st.bench[1], D), 'gradeUp');
  const r = moveAnimal(st, D, { where: 'bench', index: 0 }, { where: 'bench', index: 1 });
  assert.ok(r.ok, JSON.stringify(r)); assert.equal(r.kind, 'gradeUp');
  assert.equal(r.unit.grade, 3); assert.equal(r.unit.stage, 'spirit');
  assert.equal(st.bench.filter(Boolean).length, 1);
  assert.ok(r.unit.maxHp > mk(st, 'dog', 'spirit', 2).maxHp, '등급이 오르면 더 튼튼');
});

test('은하수(최고 등급)끼리는 자리만 바뀜', () => {
  const st = regroup();
  const a = mk(st, 'dog', 'spirit', 5), b = mk(st, 'dog', 'spirit', 5);
  assert.equal(mergeKind(a, b, D), 'swap');
});

test('다른 영물끼리: 키메라 도전, 성체끼리보다 확률이 높음', () => {
  const st = regroup();
  for (const [x, y] of [['dog', 'wolf'], ['bison', 'eagle'], ['rooster', 'crow']]) {
    const sa = mk(st, x, 'spirit', 1), sb = mk(st, y, 'spirit', 1), aa = mk(st, x, 'adult'), ab = mk(st, y, 'adult');
    const ks = mergeKind(sa, sb, D);
    assert.ok(ks === 'chimera' || ks === 'weak', ks);
    if (ks !== 'chimera') continue;
    const ps = mergeOdds(sa, sb, D).chance, pa = mergeOdds(aa, ab, D).chance;
    assert.ok(ps > pa || ps >= 95, `${x}+${y} 영물 ${ps} > 성체 ${pa}`);
  }
});

test('다른 영물끼리 합치면 결과는 키메라나 슬라임, 머릿수는 하나 줄어듦', () => {
  const st = regroup();
  st.bench[0] = mk(st, 'dog', 'spirit', 2); st.bench[1] = mk(st, 'wolf', 'spirit', 4);
  const r = moveAnimal(st, D, { where: 'bench', index: 0 }, { where: 'bench', index: 1 });
  assert.ok(r.ok); assert.ok(['chimera', 'weak'].includes(r.kind), r.kind);
  if (r.kind === 'chimera') assert.ok((r.unit.grade ?? 0) >= 3, '영물 등급 평균 올림 이상');
  assert.equal(st.bench.filter(Boolean).length, 1);
});
