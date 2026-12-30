// 2026-12-11: 종 차이 줄이기 · 성장 간극 · 영물 둘 → 은하수 키메라
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from '../tools/sim.mjs';
import { unitStats, spHp } from '../src/logic/stats.js';
import { rollSpiritPairGrade, spiritGalaxyChance, GRADE_MAX, TRUE_GRADE } from '../src/logic/chimeraGrade.js';
import { makeRng } from '../src/logic/rng.js';

const D = loadData();
const st = (id, stage) => unitStats({ kind: 'base', speciesId: id, stage, traits: [] }, D);
const dps = (s) => s.damage / s.interval;

test('종마다 체력·초당 피해 차이가 예전보다 작음(가장 센 ÷ 가장 약한)', () => {
  const ids = D.units.map((u) => u.id);
  const hp = ids.map((id) => st(id, 'adult').hp), dp = ids.map((id) => dps(st(id, 'adult')));
  const rawHp = D.units.map((u) => u.hp);
  assert.ok(Math.max(...hp) / Math.min(...hp) < 0.75 * (Math.max(...rawHp) / Math.min(...rawHp)), '체력 차이 줄어듦');
  assert.ok(Math.max(...dp) / Math.min(...dp) < 4.5, '초당 피해 차이 4.5배 안쪽');
  assert.ok(spHp(D.unitById.tiger, D) < D.unitById.tiger.hp * 1.2, '센 종은 덜 오름');
});

test('어린 → 성체 차이는 1.7배 안쪽, 반딧불 영물 체력 ≈ 성체', () => {
  for (const id of ['dog', 'tiger', 'frog']) {
    assert.ok(st(id, 'adult').hp / st(id, 'young').hp <= 1.7);
    const sp = st(id, 'spirit'), ad = st(id, 'adult');
    assert.ok(Math.abs(sp.hp / ad.hp - 1) < 0.08, `${id} 영물 ${sp.hp} 성체 ${ad.hp}`);
  }
});

test('영물 둘로 만든 키메라는 늘 진키메라, 진키메라를 끄면 예전처럼 높은 확률로 은하수', () => {
  const s0 = { rng: makeRng(7), finds: {} }; for (let i = 0; i < 40; i++) assert.equal(rollSpiritPairGrade(s0, D, ['bear', 'tiger'], 1 + (i % 5), 1), TRUE_GRADE);
  const P = { ...D, config: { ...D.config, chimeraGrade: { ...D.config.chimeraGrade, true: { ...D.config.chimeraGrade.true, on: false } } } };
  assert.ok(spiritGalaxyChance(P) >= 0.6);
  const s = { rng: makeRng(7), finds: {} };
  let n = 0;
  for (let i = 0; i < 400; i++) if (rollSpiritPairGrade(s, P, ['bear', 'tiger'], 1, 1) === GRADE_MAX) n++;
  assert.ok(n / 400 > spiritGalaxyChance(P) - 0.08 && n / 400 < spiritGalaxyChance(P) + 0.08, `은하수 ${n}/400`);
  // 은하수가 아니어도 두 영물 등급 평균 올림 이상
  for (let i = 0; i < 50; i++) assert.ok(rollSpiritPairGrade(s, P, ['bear', 'tiger'], 3, 4) >= 4);
});
