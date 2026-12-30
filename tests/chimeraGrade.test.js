import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { gradeCfg } from '../src/logic/spiritGrade.js';
import {
  chimeraCfg, gradeOfChimera, chimeraGradeMult, materialGrade, isHighBoost,
  previewChimeraGrade, rollChimeraGrade, recordChimeraGrade, estimateChimeraGrade,
  migrateChimeraGrades, settleChimeraGrades, chimeraGradeCollection, chimeraGradeLine, allRecipes,
} from '../src/logic/chimeraGrade.js';
import { createBattle, makeUnit, merge } from '../src/logic/battle.js';
import { unitStats } from '../src/logic/stats.js';
import { defaultSave, loadSave, writeSave, SAVE_KEY, battleOptions, settleRun } from '../src/logic/meta.js';
import { animalDetail } from '../src/logic/detail.js';
import { encodeDeck, encodeDeckLong, decodeDeck, myCompanions } from '../src/logic/duel.js';
import { companionInst, previewStats } from '../src/logic/gauntlet.js';
import { myDuelDeck } from '../src/logic/duel.js';

const D = loadData();
const C = chimeraCfg(D);
const G = gradeCfg(D);
const story = D.recipes.find((r) => !r.auto) ?? D.recipes[0];

test('키메라 등급: 영물과 같은 5단계 이름·색·표 배수를 쓰고, 보정은 따로', () => {
  assert.ok(C && C.on !== false);
  assert.equal(C.defaultGrade, 1);
  assert.ok(C.statBonus >= 1, '같은 등급 영물보다 덜하지 않게');
  assert.equal(C.boostChance, 0.5);
  assert.equal(C.highFavor, 4);
  assert.equal(C.highTalent, 2);
  assert.equal(C.highStars, 40);
  assert.deepEqual(G.grades.map((g) => g.name), ['반딧불', '달빛', '햇빛', '별빛', '은하수']);
});

test('재료 등급: 도감·이번 판 기록, 없으면 반딧불. 평균 올림이 기본 등급', () => {
  const fresh = previewChimeraGrade({ spiritGrades: {}, favor: {}, talents: [] }, D, story.parts);
  assert.equal(fresh.gA, 1); assert.equal(fresh.gB, 1); assert.equal(fresh.base, 1); assert.equal(fresh.eligible, false);
  const mid = previewChimeraGrade({ spiritGrades: { [story.parts[0]]: 2, [story.parts[1]]: 3 } }, D, story.parts);
  assert.equal(mid.base, 3, '2와 3의 평균 올림은 3');
  const odd = previewChimeraGrade({ spiritGrades: { [story.parts[0]]: 1, [story.parts[1]]: 2 } }, D, story.parts);
  assert.equal(odd.base, 2, '1과 2의 평균 올림은 2');
  const fromFinds = previewChimeraGrade({ finds: { spiritGrades: { [story.parts[0]]: 5 } }, spiritGrades: { [story.parts[0]]: 1, [story.parts[1]]: 1 } }, D, story.parts);
  assert.equal(fromFinds.gA, 5, '이번 판 기록이 도감보다 우선');
  assert.equal(fromFinds.base, 3, '5와 1의 평균 올림은 3');
  assert.equal(fromFinds.eligible, true, '은하수 재료면 +1 기회');
  assert.equal(materialGrade('nope', {}, D), 1);
});

test('정·특성이 높으면 +1 기회(평균 정 4, 기품 2, 별 40). 이미 은하수면 기회 없음', () => {
  const [a, b] = story.parts;
  assert.equal(isHighBoost({ favor: { [a]: 4, [b]: 4 }, talents: [] }, D, a, b), true);
  assert.equal(isHighBoost({ favor: { [a]: 3, [b]: 3 }, talents: [] }, D, a, b), false);
  assert.equal(isHighBoost({ favor: {}, talents: ['e6', 'e6'] }, D, a, b), true);
  assert.equal(isHighBoost({ favor: {}, talents: Array(40).fill('f1') }, D, a, b), true);
  const high = previewChimeraGrade({ favor: { [a]: 5, [b]: 5 }, talents: [], spiritGrades: {} }, D, story.parts);
  assert.equal(high.base, 1); assert.equal(high.eligible, true);
  const top = previewChimeraGrade({ spiritGrades: { [a]: 5, [b]: 5 }, favor: { [a]: 5, [b]: 5 } }, D, story.parts);
  assert.equal(top.base, 5); assert.equal(top.eligible, false);
});

test('굴림: 기본은 평균 올림, 기회에 걸리면 +1, 최대 5. 시드 고정', () => {
  const parts = story.parts;
  const low = { spiritGrades: { [parts[0]]: 2, [parts[1]]: 3 }, favor: {}, talents: [], rng: () => 0 };
  assert.equal(rollChimeraGrade(low, D, parts), 3, '기회 없으면 그대로');
  const miss = { spiritGrades: { [parts[0]]: 5, [parts[1]]: 1 }, favor: {}, talents: [], rng: () => 0.99 };
  assert.equal(rollChimeraGrade(miss, D, parts), 3, '기회에 안 걸림(50%)');
  const hit = { spiritGrades: { [parts[0]]: 5, [parts[1]]: 1 }, favor: {}, talents: [], rng: () => 0.1 };
  assert.equal(rollChimeraGrade(hit, D, parts), 4, '기회에 걸리면 +1');
  const cap = { spiritGrades: { [parts[0]]: 5, [parts[1]]: 5 }, favor: {}, talents: [], rng: () => 0 };
  assert.equal(rollChimeraGrade(cap, D, parts), 5);
  assert.equal(chimeraGradeLine(D, previewChimeraGrade({ spiritGrades: { [parts[0]]: 2, [parts[1]]: 3 } }, D, parts)), '햇빛 (달빛+햇빛 평균 올림)');
});

test('능력치: 표 배수×보정, 등급 없는 키메라는 반딧불, 끄면 예전 값, 위 등급일수록 셈', () => {
  const inst = (g) => ({ kind: 'chimera', speciesId: story.id, stage: 'adult', parts: [...story.parts], ...(g ? { grade: g } : {}) });
  const off = { ...D, config: { ...D.config, chimeraGrade: { ...C, on: false } } };
  const old = unitStats(inst(), off);
  const g1 = unitStats(inst(1), D), g5 = unitStats(inst(5), D), bare = unitStats(inst(), D);
  assert.equal(bare.grade, 1); assert.equal(bare.hp, g1.hp);
  // 안쪽 곱과 예전 값을 다시 곱한 값은 반올림이 한 칸 다를 수 있음
  // 2026-12-04 은하수급 키메라: galaxy 표가 있으면 그 배수
  const hk = (g) => C.galaxy ? C.galaxy.hp[g - 1] : G.grades[g - 1].hp * C.statBonus;
  assert.ok(Math.abs(g1.hp - Math.round(old.hp * hk(1))) <= 1, `${g1.hp} vs ${old.hp}`);
  assert.ok(Math.abs(g5.hp - Math.round(old.hp * hk(5))) <= 1, `${g5.hp} vs ${old.hp}`);
  for (let g = 2; g <= 5; g++) {
    const a = unitStats(inst(g - 1), D), b = unitStats(inst(g), D);
    assert.ok(b.hp > a.hp && b.damage > a.damage, `등급 ${g}`);
  }
  assert.equal(g5.ultCharge, C.galaxy ? C.galaxy.ult[4] : G.grades[4].ult);
  assert.equal(old.grade, undefined);
  assert.equal(gradeOfChimera({ kind: 'chimera', grade: 9 }, D), 6, '맨 위는 진키메라');
  { const plain = { ...D, config: { ...D.config, chimeraGrade: { ...C, true: { ...C.true, on: false } } } }; assert.equal(gradeOfChimera({ kind: 'chimera', grade: 9 }, plain), 5, '진키메라를 끄면 은하수까지'); }
  assert.equal(gradeOfChimera({ kind: 'base', stage: 'spirit', grade: 4 }, D), null);
  // 같은 등급 영물보다 덜하지 않음(체력 합이 비슷한 짝 기준의 보정이 먹는지, 곰범=곰+호랑이)
  const bearC = D.recipes.find((r) => r.id === 'bear_tiger') ?? story;
  const chim = unitStats({ kind: 'chimera', speciesId: bearC.id, stage: 'adult', parts: [...bearC.parts], grade: 1 }, D);
  const spA = unitStats({ kind: 'base', speciesId: bearC.parts[0], stage: 'spirit', parts: null, grade: 1 }, D);
  const spB = unitStats({ kind: 'base', speciesId: bearC.parts[1], stage: 'spirit', parts: null, grade: 1 }, D);
  assert.ok(chim.hp >= Math.min(spA.hp, spB.hp), `키메라 반딧불 ${chim.hp} vs 영물 ${spA.hp}/${spB.hp}`);
});

test('합성: 성체 둘 → 키메라가 재료 등급을 이어받아 태어나고, 판 기록에 최고 등급이 남음', () => {
  const [a, b] = story.parts;
  const st = createBattle(D, 'forest-1', 3, { spiritGrades: { [a]: 4, [b]: 2 } });
  st.rng = () => 0;   // 합성 성공(0 < 확률). 이 재료 조합은 +1 기회 없음(은하수·고정 아님)
  st.bench[0] = makeUnit(st, D, { kind: 'base', speciesId: a, stage: 'adult', parts: null });
  st.bench[1] = makeUnit(st, D, { kind: 'base', speciesId: b, stage: 'adult', parts: null });
  const m = merge(st, D, { where: 'bench', index: 1 }, { where: 'bench', index: 0 });
  assert.equal(m.kind, 'chimera');
  assert.equal(m.unit.grade, 3, '별빛+달빛 평균 올림 = 햇빛');
  assert.equal(m.unit.stats.grade, 3);
  assert.equal(st.finds.chimeraGrades[m.unit.speciesId], 3);
});

test('저장 옮기기: 등급 없는 옛 키메라는 재료 영물 등급으로 추정, 이미 있는 기록·데이터는 그대로', () => {
  const [a, b] = story.parts;
  const s = { favor: {}, talents: [], codex: { recipes: [story.id, 'nope'], spiritGrades: { [a]: 5, [b]: 1 }, chimeraGrades: {} } };
  assert.equal(migrateChimeraGrades(s, D), 2);
  assert.equal(s.codex.chimeraGrades[story.id], 3, '5와 1의 평균 올림');
  assert.equal(s.codex.chimeraGrades.nope, 1, '모르는 레시피는 반딧불');
  assert.equal(migrateChimeraGrades(s, D), 0, '두 번 안 덮음');
  s.codex.chimeraGrades[story.id] = 4;
  migrateChimeraGrades(s, D);
  assert.equal(s.codex.chimeraGrades[story.id], 4);
  // loadSave는 데이터 없이 불러와도 키메라·다른 데이터를 잃지 않음
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const old = defaultSave(); delete old.codex.chimeraGrades; old.codex.recipes = [story.id]; old.essence = 77; old.favor = { [a]: 3 };
  mem.set(SAVE_KEY, JSON.stringify(old));
  const got = loadSave(storage);
  assert.equal(got.essence, 77); assert.deepEqual(got.favor, { [a]: 3 }); assert.deepEqual(got.codex.recipes, [story.id]);
  assert.ok(got.codex.chimeraGrades);
  migrateChimeraGrades(got, D);
  assert.equal(got.codex.chimeraGrades[story.id], 1, '재료 영물 등급이 없으면 반딧불');
});

test('판 정리: 레시피마다 더 높은 등급만 도감에, settleRun에도 남음', () => {
  const other = allRecipes(D).find((r) => r.id !== story.id).id;
  const save = defaultSave(); save.codex.chimeraGrades = { [story.id]: 2 };
  const out = settleChimeraGrades(save, { finds: { chimeraGrades: { [story.id]: 1, [other]: 4 } } });
  assert.deepEqual(save.codex.chimeraGrades, { [story.id]: 2, [other]: 4 });
  assert.deepEqual(out, [{ id: other, g: 4, before: 0 }]);
  const col = chimeraGradeCollection(save, D);
  assert.equal(col.got, 6); assert.equal(col.total, allRecipes(D).length * 5); assert.equal(col.top, 0);
  const s2 = defaultSave();
  const st = createBattle(D, 'forest-1', 1, battleOptions(s2, D));
  st.result = 'lose'; st.finds.chimeraGrades = { [story.id]: 5 };
  const rep = settleRun(s2, st, D);
  assert.equal(s2.codex.chimeraGrades[story.id], 5);
  assert.deepEqual(rep.chimeraGrades, [{ id: story.id, g: 5, before: 0 }]);
});

test('보여 주기: 상세보기에 키메라 등급 칸, 확률 한 줄', () => {
  const st = createBattle(D, 'forest-1', 1);
  const u = makeUnit(st, D, { kind: 'chimera', speciesId: story.id, stage: 'adult', parts: [...story.parts], grade: 4 });
  const d = animalDetail(u, D);
  assert.equal(d.grade.name, '별빛'); assert.equal(d.grade.pips, '◆◆◆◆◇'); assert.equal(d.grade.kind, 'chimera');
  const sec = d.tabs.find((t) => t.key === 'born').sections.find((x) => x.title === '키메라 등급');
  assert.ok(sec && sec.rows[0].name.includes('별빛'));
});

test('덱 코드: 키메라 동행 등급이 담기고, 예전 코드(등급 0)도 읽히며 등급은 5로 자름', () => {
  const s = defaultSave(); s.codex.recipes = [story.id]; s.codex.spirits = ['bear']; s.codex.chimeraGrades = { [story.id]: 4 };
  const comps = myCompanions(s, D);
  const chim = comps.find((c) => c.kind === 'chimera' && c.id === story.id);
  assert.equal(chim.grade, 4); assert.equal(chim.gradeName, '별빛');
  const deck = myDuelDeck(s, D);
  const back = decodeDeck(encodeDeck(deck, 'front', D, chim), D);
  assert.equal(back.companion.kind, 'chimera'); assert.equal(back.companion.grade, 4);
  // 예전 형식: 등급 칸이 0
  const old = encodeDeckLong(deck, 'front', D, { kind: 'chimera', id: story.id });
  const ob = decodeDeck(old, D);
  assert.equal(ob.companion.kind, 'chimera'); assert.equal(ob.companion.grade, undefined);
  const inst = companionInst(D, { kind: 'chimera', id: story.id, grade: 9 });
  assert.equal(inst.grade, 9);   // 자르기는 능력치·코드에서
  assert.equal(gradeOfChimera(inst, D), 6);
  assert.equal(decodeDeck(encodeDeck(deck, 'front', D, { ...chim, grade: 6 }), D).companion.grade, 5, '진키메라도 덱 대결 동행으로는 은하수');
  const p5 = previewStats(D, story.id, 'chimera', null, 5), p1 = previewStats(D, story.id, 'chimera', null, 1);
  assert.ok(p5.hp > p1.hp);
});

test('은하수급 키메라: 가장 낮은 등급도 재료 두 종의 은하수 영물 평균만큼(체력·초당 피해 0.9~1.1배)', () => {
  const recs = [...D.recipes, ...(D.crossRecipes ?? [])];
  let hp = 0, dps = 0, n = 0;
  for (const r of recs) {
    const c = unitStats({ kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], grade: 1 }, D);
    const s = r.parts.map((p) => unitStats({ kind: 'base', speciesId: p, stage: 'spirit', parts: null, grade: 5 }, D));
    hp += c.hp / ((s[0].hp + s[1].hp) / 2);
    dps += (c.damage / c.interval) / ((s[0].damage / s[0].interval + s[1].damage / s[1].interval) / 2); n++;
  }
  assert.ok(hp / n >= 0.9 && hp / n <= 1.1, `체력 ${(hp / n).toFixed(2)}`);
  assert.ok(dps / n >= 0.9 && dps / n <= 1.1, `초당 피해 ${(dps / n).toFixed(2)}`);
});
