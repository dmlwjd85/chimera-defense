import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, beatOf, beatMove, countBeat, isStrong, powOf, ultTurn } from '../src/logic/beat.js';
import { TIERS, tierOf, tierPlan, reactOf, GROW_FX, growFx } from '../src/logic/blowTiers.js';
import { alphaPlan } from '../src/logic/alphaImpact.js';
import { makeRng } from '../src/logic/rng.js';

const play = (ctx, n = 6000) => { const u = { uid: 1 }, rng = makeRng(7), L = []; for (let i = 0; i < n; i++) { const m = beatMove(u, ['a1', 'a2', 'el'], rng, BEAT, ctx); countBeat(u, m); L.push(m); } return L; };
const share = (L, m) => L.filter((x) => x === m).length / L.length;

test('박자: 센 공격은 연달아 나오지 않고, 평타 두세 번 뒤에 한 번', () => {
  const L = play({ el: true }), gaps = []; let k = null;
  for (const m of L) { if (isStrong(m)) { if (k != null) gaps.push(k); k = 0; } else if (k != null) k++; }
  assert.ok(gaps.every((g) => g >= BEAT.min && g <= BEAT.max), String([...new Set(gaps)]));
});
test('비율: 평타 > 강타 > 스킬', () => {
  const L = play({ el: true }), [a, b, c] = ['a1', 'a2', 'el'].map((m) => share(L, m));
  assert.ok(a > .65 && a < .78, a); assert.ok(b > c * 1.6 && c > .04, `${b} ${c}`);
});
test('스킬을 못 쓸 때는 강타, 강타도 없는 어린 동물은 평타만. 하이브리드는 늘 세 번째마다', () => {
  assert.equal(share(play({ el: false }), 'el'), 0);
  assert.equal(beatMove({ uid: 0, beatN: 9 }, ['a1'], () => 0, BEAT, {}), 'a1');
  const L = play({ el: true, hybrid: true }, 60).map(isStrong); let last = null; for (const [i, s] of L.entries()) if (s) { if (last != null) assert.equal(i - last, 3); last = i; }
});
test('위력도 층층이: 평타 < 강타 < 스킬 < 필살기', () => {
  for (const t of ['adult', 'myth']) assert.ok(powOf(BEAT, t, 'a1') < powOf(BEAT, t, 'a2') && powOf(BEAT, t, 'a2') < powOf(BEAT, t, 'el') && powOf(BEAT, t, 'el') < BEAT.ult[t] * .9);
  assert.equal(powOf({ ...BEAT, on: false }, 'myth', 'a1'), 1); assert.equal(beatOf({ config: { gauntlet: { beat: { on: false } } } }).on, false);
  assert.ok(Math.abs(BEAT.foe.basic * 2 + BEAT.foe.heavy - 3) < 1e-9, '졸개가 넣는 피해의 합은 그대로');
});
test('필살기는 앞 필살기가 끝난 뒤에: 누른 것이 저절로 나가는 것보다 먼저', () => {
  const s = { encTime: 10, ultLastAt: 8.6 };
  assert.ok(ultTurn(s, { ultGo: true }, BEAT)); assert.ok(!ultTurn(s, {}, BEAT)); assert.ok(!ultTurn({ encTime: 10, ultLastAt: 9.5 }, { ultGo: true }, BEAT));
  assert.ok(ultTurn({ encTime: 1, ultLastAt: 40 }, {}, BEAT), '새 교전');
});
test('연출도 층층이 커지고, 평타는 화면을 어둡게 하거나 흔들지 않음', () => {
  const L = ['basic', 'heavy', 'skill', 'ult'].map((t) => tierPlan(t));
  for (const k of ['size', 'life', 'freeze', 'knock', 'hop', 'rocks', 'vibe']) for (let i = 1; i < 4; i++) assert.ok(L[i][k] > L[i - 1][k], `${k} ${L.map((x) => x[k])}`);
  assert.equal(L[0].dim, 0); assert.equal(L[0].shake, null); assert.equal(L[0].rays, false); assert.ok(L[2].rays && L[2].dim > L[1].dim);
  assert.equal(tierPlan('skill', { show: false }).dim, 0, '번쩍임은 잦지 않게'); assert.ok(TIERS.basic.freeze >= 45, '평타도 멈칫은 있음(손맛)');
  assert.equal(alphaPlan({ fx: 'claw', power: 1.7, weight: 1 }, { tier: 'basic', since: 0 }).tier, 'basic');
});
test('층 이름과 맞은 쪽 동작', () => {
  assert.deepEqual(['a1', 'a2', 'el', 'skill', 'ult'].map((move) => tierOf({ move, side: 'u' })), ['basic', 'heavy', 'skill', 'skill', 'ult']);
  assert.equal(tierOf({ side: 'e' }), 'basic'); assert.equal(tierOf({ side: 'e', heavy: true }), 'heavy');
  assert.equal(reactOf('basic', .1), 'hit'); assert.equal(reactOf('skill', .1), 'toss'); assert.equal(reactOf('heavy', .1), 'stagger'); assert.equal(reactOf('heavy', .9), 'fall');
});

test('기술 그림의 크기: 어린 < 성장기 < 성체 < 영물·키메라, 몬스터는 그대로(2026-12-29)', () => {
  const S = [{ kind: 'base', stage: 'young' }, { kind: 'base', stage: 'teen' }, { kind: 'base', stage: 'adult' }, { kind: 'base', stage: 'spirit' }], K = S.map((u) => growFx(u));
  for (let i = 1; i < 4; i++) assert.ok(K[i] > K[i - 1] * 1.1, `${K}`);
  assert.equal(growFx({ kind: 'chimera', parts: ['fox', 'crow'] }), GROW_FX.myth); assert.equal(growFx({ animal: 'fox', animalStage: 'young' }), GROW_FX.young, '덱 대결의 상대 동물도'); assert.equal(growFx({ id: 'zombie', boss: true }), 1); assert.equal(growFx(null), 1); assert.equal(growFx(S[0], { young: 0.5 }), 0.5, '설정으로 바꿈');
  for (const t of ['basic', 'heavy', 'skill']) { const L = K.map((grow) => tierPlan(t, { grow })); for (let i = 1; i < 4; i++) { assert.ok(L[i].size > L[i - 1].size); assert.ok(L[i].knock >= L[i - 1].knock); assert.equal(L[i].freeze, L[0].freeze, '멈칫(손맛)은 같음'); } }
});
