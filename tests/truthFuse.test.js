// 키메라끼리 합성 → 진키메라 확정, 진키메라는 10% 크게(2027-01-02 사용자)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadData } from './helpers.js';
import { createGauntlet, moveAnimal, mergeOddsG, forgeFusion } from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';
import { mergeKind, mergeOdds, mergePreview, mergeResultView, needsMergeConfirm } from '../src/logic/merge.js';
import { isTrue, TRUE_GRADE } from '../src/logic/chimeraGrade.js';
import { forgeOptions } from '../src/logic/fusionForge.js';
import { nextPrompt, swapReason } from '../src/logic/guide.js';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { sizeFixOf, idleNativeMetrics, GAUNTLET_UNIT_SCALE } from '../src/logic/bodySize.js';

const D = loadData();
const A = 'auto_dog_rabbit', B = 'auto_crow_tiger', bench = (i) => ({ where: 'bench', index: i });
const mix = (st, id, more = {}) => makeUnit(st, D, { kind: 'chimera', speciesId: id, stage: 'adult', parts: [...D.recipeById[id].parts], traits: [], grade: 2, ...more });
const regroup = (seed = 5) => createGauntlet(D, 'forest-3', seed, { prelude: true });
const known = { recipes: new Set(), failed: new Set() };

test('키메라 둘: 100% 진키메라, 모습은 두 부모 중 하나(양쪽 다 나옴)', () => {
  const seen = { [A]: 0, [B]: 0 };
  for (let seed = 1; seed <= 60; seed++) {
    const st = regroup(seed); st.bench[0] = mix(st, A); st.bench[1] = mix(st, B);
    assert.equal(mergeOddsG(st, D, bench(0), bench(1)).chance, 100);
    const r = moveAnimal(st, D, bench(0), bench(1));
    assert.ok(r.ok); assert.equal(r.kind, 'chimera'); assert.ok(r.sure && r.truth);
    assert.ok(isTrue(r.unit)); assert.equal(r.unit.grade, TRUE_GRADE);
    assert.deepEqual(r.unit.parts, D.recipeById[r.unit.speciesId].parts, '모습을 물려준 쪽의 부모 둘');
    assert.equal(st.bench.filter(Boolean).length, 1, '둘이 하나로');
    assert.equal(st.finds.chimeraGrades[r.unit.speciesId], TRUE_GRADE, '도감에 진키메라');
    seen[r.unit.speciesId] += 1;
  }
  assert.ok(seen[A] >= 15 && seen[B] >= 15, `반반쯤: ${JSON.stringify(seen)}`);
});

test('같은 키메라 둘: 그 모습의 진키메라 · 확인 창과 미리보기', () => {
  const st = regroup(), a = mix(st, A), b = mix(st, A), c = mix(st, B);
  assert.equal(mergeKind(a, b, D), 'truth'); assert.ok(needsMergeConfirm(a, b, D));
  assert.equal(mergePreview(a, b, D, known).textKey, 'merge.truthSame'); assert.equal(mergePreview(a, c, D, known).textKey, 'merge.truth');
  const same = mergeResultView(a, b, D, known), diff = mergeResultView(a, c, D, known);
  assert.equal(same.unit.speciesId, A); assert.equal(same.unknown, false);
  assert.ok(diff.unknown && diff.name.includes(D.recipeById[A].name) && diff.name.includes(D.recipeById[B].name));
  st.bench[0] = a; st.bench[1] = b; assert.equal(moveAnimal(st, D, bench(0), bench(1)).unit.speciesId, A);
});

test('진키메라·지난 판 친구·성체·영물과는 안 섞임(실수로 잃지 않게)', () => {
  const st = regroup(), a = mix(st, A), t = mix(st, B, { grade: TRUE_GRADE }), old = Object.assign(mix(st, B), { legend: true });
  const adult = makeUnit(st, D, { kind: 'base', speciesId: 'bear', stage: 'adult', parts: null, traits: [] });
  const spirit = makeUnit(st, D, { kind: 'base', speciesId: 'bear', stage: 'spirit', parts: null, traits: [], grade: 1 });
  for (const x of [t, old, adult, spirit]) { assert.equal(mergeKind(a, x, D), 'swap'); assert.equal(mergeKind(x, a, D), 'swap'); }
  assert.equal(swapReason(a, t, D).key, 'why.truth'); assert.equal(swapReason(a, old, D).key, 'why.legend'); assert.equal(swapReason(a, adult, D).key, 'why.chimera');
  const off = { ...D, config: { ...D.config, chimeraGrade: { ...D.config.chimeraGrade, true: { ...D.config.chimeraGrade.true, fuse: false } } } };
  assert.equal(mergeKind(a, mix(st, B), off), 'swap', '끄면 예전처럼 자리만');
});

test('자리만 바꾸기를 고르면 둘 다 그대로', () => {
  const st = regroup(); st.bench[0] = mix(st, A); st.bench[1] = mix(st, B);
  const r = moveAnimal(st, D, bench(0), bench(1), { swapOnly: true });
  assert.equal(r.kind, 'swap'); assert.deepEqual(st.bench.slice(0, 2).map((u) => u.speciesId), [B, A]);
});

test('타고난 특성은 모습을 물려준 쪽 · 결계 연습은 더 익힌 쪽', () => {
  const tr = (sp) => [{ sp, id: D.traits[sp].str[0].id, kind: 'str' }];
  for (let seed = 1; seed <= 8; seed++) {
    const st = regroup(seed); st.bench[0] = mix(st, A, { traits: tr('dog') }); st.bench[1] = mix(st, B, { traits: tr('tiger') }); st.bench[1].practice = 2;
    const u = moveAnimal(st, D, bench(0), bench(1)).unit;
    assert.equal(u.traits[0].sp, u.speciesId === A ? 'dog' : 'tiger'); assert.equal(u.practice, 2);
  }
});

test('합성 공방에도 진키메라 카드가 뜨고 그대로 합쳐짐', () => {
  const st = createGauntlet(D, 'forest-3', 9, {}); st.phase = 'regroup'; st.prelude = false;
  const a = st.field[0], n = Object.assign(mix(st, A), { seat: a.seat }); st.seats[a.seat] = n.uid; st.field[0] = n; st.bench[0] = mix(st, B);
  const plan = forgeOptions(st, D).find((p) => p.truth);
  if (!plan) { assert.ok(!forgeOptions(st, D).length, '공방이 없는 판'); return; }
  assert.ok(plan.ready); assert.equal(forgeOptions(st, D)[0].truth, true);
  const r = forgeFusion(st, D, plan.key); assert.ok(r.ok, JSON.stringify(r)); assert.ok(isTrue(r.unit)); assert.ok(st.field.includes(r.unit));
});

test('안내 말풍선: 키메라 둘이면 진키메라부터 알려 줌', () => {
  const st = regroup(); st.field = []; st.bench = [mix(st, A), mix(st, B)];
  assert.equal(nextPrompt(st, D, {}).key, 'truth');
});

test('진키메라는 같은 키메라보다 정확히 10% 크게', () => {
  const load = (p) => JSON.parse(fs.readFileSync(p, 'utf8')), BS = D.config.gauntlet.bodySize; assert.equal(BS.truth, 1.1);
  for (const id of [A, B, 'bear_tiger', 'auto_ant_bear']) {
    const d = aliveDot(load(`public/data/alive/${id}.json`), 'adult'), st = d.stages.adult, o = { bodySize: BS, unitScale: GAUNTLET_UNIT_SCALE, metrics: idleNativeMetrics(d, st.set), stageScale: st.scale ?? 0.5 };
    const u = { kind: 'chimera', speciesId: id, stage: 'adult' }, n = sizeFixOf({ ...u, grade: 5 }, o), t = sizeFixOf({ ...u, grade: TRUE_GRADE }, o);
    assert.ok(Math.abs(t / n - 1.1) < 1e-9, `${id} ${t / n}`);
  }
});
