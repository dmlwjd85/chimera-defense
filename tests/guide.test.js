// 초보자 안내(영물 만들기·키메라 합성)의 글이 코드의 실제 규칙과 맞는지 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData } from './helpers.js';
import { createGauntlet, moveAnimal, takeReward } from '../src/logic/gauntlet.js';
import { mergeKind, mergeOdds, mergeUnits } from '../src/logic/merge.js';
import { geneChance, geneCtx, miracleChance, chanceWith, sameClass, chromoOf } from '../src/logic/genes.js';
import { guideVars, guideT, craftOptions, nextPrompt, swapReason, needLine, previewPair, mealsToAdult, classTable, PROMPT_KINDS } from '../src/logic/guide.js';
import { defaultSave, loadSave, writeSave } from '../src/logic/meta.js';

const D = loadData();
const TXT = JSON.parse(readFileSync(new URL('../public/data/guide.json', import.meta.url), 'utf8'));
const T = guideT(TXT, D);
const V = guideVars(D);
let n = 100;
const base = (sp, stage, extra = {}) => ({ uid: ++n, kind: 'base', speciesId: sp, stage, parts: null, stats: { name: D.unitById[sp].name }, ...extra });
const st = (field = [], bench = []) => ({ field, bench, known: { recipes: new Set(), failed: new Set() }, genePity: {}, seenBonds: null, genePotion: 0, moonNow: false, relics: [] });

test('안내 글의 {이름}은 전부 코드가 채울 수 있음(빈 글자가 화면에 안 나옴)', () => {
  const extra = new Set(['name', 'a', 'b', 'chance', 'now', 'meals', 'n', 'total', 'icon', 'cls']);
  for (const [k, v] of Object.entries(TXT)) {
    if (k.startsWith('_')) continue;
    for (const m of String(v).matchAll(/\{(\w+)\}/g)) assert.ok(m[1] in V || extra.has(m[1]), `${k}: {${m[1]}} 채울 값이 없음`);
  }
  for (const [k, val] of Object.entries(V)) assert.ok(val !== undefined && !Number.isNaN(val), `guideVars.${k} 값 없음`);
  assert.ok(!/undefined|NaN|\{\w+\}/.test(T('p3.c1')) && !/undefined|NaN|\{\w+\}/.test(T('p3.c5')));
});

test('먹이 규칙: 어린→성장기 1번, 성장기→성체 adultMeals번 (글과 실제 먹이 먹이기가 같음)', () => {
  assert.equal(V.mealYoung, 1);
  assert.equal(V.mealTeen, D.config.gauntlet.adultMeals);
  const s = createGauntlet(D, 'forest-1', 7);
  s.phase = 'regroup'; s.offer = { food: true, globe: [], taken: null };
  const u = s.field[0]; u.stage = 'young'; u.meals = 0;
  // 먹이 한 번 → 성장기
  const r = takeReward(s, D, 'food', u.uid);
  assert.equal(r.unit.stage, 'teen');
  const t = r.unit; assert.equal(mealsToAdult(t, D), V.mealTeen);
  let cur = t, fed = 0;
  while (cur.stage === 'teen' && fed < 10) { s.offer = { food: true, globe: [], taken: null }; cur = takeReward(s, D, 'food', cur.uid).unit; fed++; }
  assert.equal(cur.stage, 'adult');
  assert.equal(fed, V.mealTeen);
  assert.equal(mealsToAdult(base('fox', 'young', { meals: 0 }), D), V.mealYoung + V.mealTeen);
});

test('영물 만들기: 같은 종 성체 2마리 → 영물, 100%, 영물은 성체와는 못 합침(영물끼리만)', () => {
  const a = base('fox', 'adult'), b = base('fox', 'adult');
  assert.equal(mergeKind(a, b, D), 'spirit');
  const o = mergeOdds(a, b, D, {});
  assert.deepEqual([o.kind, o.chance], ['spirit', 100]);
  assert.equal(mergeUnits(a, b, D, 1).stage, 'spirit');
  const sp = base('fox', 'spirit');
  for (const other of [base('fox', 'adult'), base('crow', 'adult')]) assert.equal(mergeKind(sp, other, D), 'swap');
  assert.equal(mergeKind(sp, base('fox', 'spirit'), D), 'gradeUp');
  assert.equal(swapReason(sp, base('crow', 'adult'), D).key, 'why.spirit');
  // 다른 종 어린·성장기와는 안 됨, 같은 종 단계가 다르면 안 됨
  assert.equal(mergeKind(base('fox', 'adult'), base('fox', 'teen'), D), 'swap');
  assert.equal(swapReason(base('fox', 'adult'), base('fox', 'teen'), D).key, 'why.stage');
  assert.equal(swapReason(base('fox', 'adult'), base('crow', 'teen'), D).key, 'why.adult');
  assert.equal(swapReason(base('fox', 'adult'), base('fox', 'adult', { resting: true }), D)?.key ?? 'swapOnlyWhenResting', 'swapOnlyWhenResting', '쉬는 동물끼리도 성체 둘은 합칠 수 있는 짝이면 mergeKind가 spirit이라 이유 없음');
  assert.equal(swapReason(base('fox', 'young'), base('crow', 'young', { resting: true }), D).key, 'why.rest');
  // 위치: 영물이 싸움에 나오면 키메라 확률 +myth
  const c0 = chanceWith('fox', 'tiger', D, {}), c1 = chanceWith('fox', 'tiger', D, { myth: true });
  assert.equal(c1.chance - c0.chance, V.myth);
});

test('영물·성장은 금화가 안 들고 두 마리가 한 마리가 됨 (실제 moveAnimal)', () => {
  const s = createGauntlet(D, 'forest-1', 3);
  s.phase = 'regroup';
  const gold = s.gold;
  // 판 안에서 만들어진 동물로 시험: 첫 동물 둘을 성체로 키워 대기석에 둠
  s.bench[0] = null; s.bench[1] = null;
  const f = s.field.slice();
  for (const u of f) { u.stage = 'adult'; }
  const sameSp = f[0].speciesId;
  const twin = { ...f[0], uid: 900, seat: null }; s.bench[0] = twin;
  const before = unitCount(s);
  const r = moveAnimal(s, D, { where: 'bench', index: 0 }, { where: 'seat', index: f[0].seat });
  assert.equal(r.kind, 'spirit');
  assert.equal(s.gold, gold, '금화 변화 없음');
  assert.equal(unitCount(s), before - 1);
  assert.equal(r.unit.stage, 'spirit');
  assert.ok(sameSp);
});
const unitCount = (s) => [...s.field, ...s.bench].filter(Boolean).length;

test('키메라 합성: 다른 종 성체 모든 짝이 도전 가능, 확률이 글의 식과 같음', () => {
  const ids = D.units.map((u) => u.id);
  let pairs = 0, same = 0, cross = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = base(ids[i], 'adult'), b = base(ids[j], 'adult');
    assert.equal(mergeKind(a, b, D), 'chimera', `${ids[i]}+${ids[j]}`);
    const o = mergeOdds(a, b, D, {}), p = previewPair(st(), D, ids[i], ids[j]);
    assert.equal(p.chance, o.chance); assert.equal(p.cross, o.cross); pairs++;
    if (sameClass(ids[i], ids[j], D)) {
      same++;
      const d = Math.abs(chromoOf(ids[i], D) - chromoOf(ids[j], D));
      const expect = Math.max(V.minPct, Math.min(100, Math.round(100 - d * V.perDiff)));   // 글: 100 − 차이×perDiff, 최소 minPct
      assert.equal(o.chance, expect); assert.equal(geneChance(ids[i], ids[j], D), expect);
      assert.ok(o.chance >= V.minPct && !o.cross && p.kind === 'chimera');
    } else {
      cross++;
      const story = D.recipeByPair[[ids[i], ids[j]].sort().join('+')];
      const lo = V.miracleBase, hi = V.miracleMax + (story && (story.legend || !story.auto) ? V.story : 0);
      assert.ok(o.chance >= lo && o.chance <= hi, `기적 ${ids[i]}+${ids[j]} ${o.chance} ∉ [${lo},${hi}]`);
      assert.ok(o.cross);
    }
  }
  assert.equal(pairs, 120);   // 16종(2026-12-13 뱀 추가) assert.ok(same > 0 && cross > 0);
});

test('확률 올리기: 물약·보름달·실패 눈금·슬라임 다시 도전이 글의 숫자와 같음', () => {
  const [a, b] = ['fox', 'crow'];   // 강이 달라 확률이 낮아서 100%에 안 막힘
  const c0 = chanceWith(a, b, D, {}).chance;
  assert.equal(chanceWith(a, b, D, { potion: true }).chance - c0, V.potion);
  assert.equal(chanceWith(a, b, D, { moon: true }).chance - c0, V.moon);
  // 실패 눈금: pity번 실패하면 100%
  const keyed = { pity: { 'crow+fox': V.pity } };
  assert.equal(chanceWith(a, b, D, keyed).chance, 100);
  assert.ok(chanceWith(a, b, D, { pity: { 'crow+fox': V.pity - 1 } }).chance < 100);
  // 기적(강이 달라요) 이야기 짝 +story
  const legendPair = ['bison', 'eagle'];
  const plain = ['bison', 'crow'];
  const dLeg = Math.abs(chromoOf(...[legendPair[0]], D) - chromoOf(legendPair[1], D));
  assert.ok(miracleChance(...legendPair, D) >= V.miracleBase + V.story, `legend ${dLeg}`);
  assert.ok(miracleChance(...plain, D) <= V.miracleMax);
  // 슬라임 다시 도전: 같은 짝 슬라임 둘 ×slimePair, 슬라임+부모 성체 +slimeAdult (최대 slimeCap)
  const slime = (parts) => ({ uid: ++n, kind: 'weak', speciesId: null, stage: 'adult', parts });
  const base0 = chanceWith('fox', 'tiger', D, {}).base;
  const two = mergeOdds(slime(['fox', 'tiger']), slime(['tiger', 'fox']), D, {});
  assert.equal(two.kind, 'reslime'); assert.equal(two.chance, Math.min(V.slimeCap, Math.round(base0 * V.slimePair)));
  const withAdult = mergeOdds(slime(['fox', 'tiger']), base('fox', 'adult'), D, {});
  assert.equal(withAdult.kind, 'reslime'); assert.equal(withAdult.chance, Math.min(V.slimeCap, Math.round(base0 + V.slimeAdult)));
  assert.ok(two.chance <= V.slimeCap && withAdult.chance <= V.slimeCap);
});

test('지금 할 수 있는 것·처음 안내 고르기', () => {
  const s0 = st([base('fox', 'young'), base('crow', 'teen')]);
  assert.deepEqual(craftOptions(s0, D), []);
  assert.equal(nextPrompt(s0, D, {}), null);
  const f1 = base('fox', 'adult'), f2 = base('fox', 'adult'), cr = base('crow', 'adult');
  const s1 = st([f1, cr], [f2]);
  const opts = craftOptions(s1, D);
  assert.deepEqual(opts.map((o) => o.kind), ['spirit', 'chimera', 'chimera']);
  const p = nextPrompt(s1, D, {});
  assert.equal(p.key, 'spirit'); assert.deepEqual([p.a, p.b].sort(), [f1.uid, f2.uid].sort());
  const p2 = nextPrompt(s1, D, { spirit: true });
  assert.equal(p2.key, 'chimera'); assert.ok(p2.vars.chance > 0 && p2.vars.a && p2.vars.b);
  assert.equal(nextPrompt(s1, D, { spirit: true, chimera: true }), null, '본 안내는 다시 안 뜸');
  const y1 = base('wolf', 'young'), y2 = base('wolf', 'young');
  assert.equal(nextPrompt(st([y1, y2]), D, {}).key, 'evolve');
  assert.equal(craftOptions(st([y1, y2]), D)[0].kind, 'evolve');
  // 쉬는 동물은 합치기 목록에서 빠짐
  assert.deepEqual(craftOptions(st([base('fox', 'adult', { resting: true }), base('fox', 'adult')]), D), []);
  assert.ok(PROMPT_KINDS.every((k) => TXT[`prompt.${k}`]));
});

test('무엇이 더 필요한지: 없음·어림·성장기·한 마리뿐·영물·쉬는 중', () => {
  const key = (s, sp, c = 1) => needLine(s, D, sp, c).key;
  assert.equal(key(st(), 'fox'), 'need.none');
  assert.equal(key(st([base('fox', 'adult')]), 'fox'), 'need.ok');
  assert.equal(key(st([base('fox', 'adult')]), 'fox', 2), 'need.one');
  assert.equal(key(st([base('fox', 'adult')], [base('fox', 'adult')]), 'fox', 2), 'need.ok2');
  const young = needLine(st([base('fox', 'young', { meals: 0 })]), D, 'fox', 1);
  assert.deepEqual([young.key, young.vars.meals], ['need.growOne', V.mealYoung + V.mealTeen]);
  const teen = needLine(st([base('fox', 'teen', { meals: 1 })]), D, 'fox', 1);
  assert.deepEqual([teen.key, teen.vars.meals], ['need.grow', V.mealTeen - 1]);
  assert.equal(key(st([base('fox', 'spirit')]), 'fox'), 'need.spirit');
  assert.equal(key(st([base('fox', 'adult', { resting: true })]), 'fox'), 'need.rest');
  // 미리보기: 재료가 다 있으면 ready, 하나 모자라면 모자란 줄이 ✘
  const have = previewPair(st([base('fox', 'adult'), base('crow', 'adult')]), D, 'fox', 'crow');
  assert.ok(have.ready && have.kind === 'chimera' && have.resultName === null);
  const lack = previewPair(st([base('fox', 'adult')]), D, 'fox', 'crow');
  assert.ok(!lack.ready); assert.deepEqual(lack.needs.map((x) => x.ok), [true, false]);
  const sp = previewPair(st([base('fox', 'adult')]), D, 'fox', 'fox');
  assert.deepEqual([sp.kind, sp.sure, sp.ready, sp.resultName], ['spirit', true, false, D.unitById.fox.stageNames.spirit]);
  // 이미 만든(도감에 있는) 키메라는 이름이 보임, 아니면 ???
  const rec = D.recipeByPair['crow+fox'];
  const known = st([]); known.known.recipes.add(rec.id);
  assert.equal(previewPair(known, D, 'fox', 'crow').resultName, rec.name);
});

test('글의 모든 키가 쓰이는 곳이 있고, 강 표가 코드와 같음', () => {
  const tab = classTable(D);
  assert.equal(tab.reduce((s, c) => s + c.members.length, 0), D.units.length);
  for (const k of ['p2.l5', 'p3.c1', 'p3.c4', 'prompt.chimera']) assert.ok(T(k).length > 4);
  // 글에서 말한 규칙 문구 점검표: 숫자가 config와 같은 글자로 나옴
  assert.ok(T('p3.c1').includes(String(V.perDiff)) && T('p3.c1').includes(String(V.minPct)));
  assert.ok(T('p3.c2').includes(`${V.miracleBase}~${V.miracleMax}`) && T('p3.c2').includes(`+${V.story}%`));
  assert.ok(T('p3.c3').includes(`+${V.potion}%`) && T('p3.c3').includes(`+${V.moon}%`) && T('p3.c3').includes(`+${V.myth}%`));
  assert.ok(T('p3.c4').includes(`${V.pity}번`));
  assert.ok(T('p3.c5').includes(`×${V.slimePair}`) && T('p3.c5').includes(`+${V.slimeAdult}%`) && T('p3.c5').includes(`${V.slimeCap}%`));
  assert.ok(T('p1.l1').includes(`+${V.meat}`) && T('p1.a1').includes(`${V.xpYoung}`) && T('p1.a2').includes(`${V.xpTeen}`));
  assert.ok(T('p2.l6').includes(`+${V.myth}%`));
});

test('본 안내는 저장에 남고 옛 저장은 그대로 (guideSeen 새 칸만 더함)', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const old = { ...defaultSave(), essence: 77, hints: { lessonDone: true }, tutorialDone: true, guideOff: true };
  writeSave(storage, old);
  const loaded = loadSave(storage);
  assert.equal(loaded.essence, 77); assert.equal(loaded.hints.lessonDone, true); assert.equal(loaded.guideSeen, undefined);
  loaded.guideSeen = { spirit: true };
  writeSave(storage, loaded);
  const again = loadSave(storage);
  assert.deepEqual(again.guideSeen, { spirit: true }); assert.equal(again.essence, 77); assert.equal(again.guideOff, true);
  assert.equal(nextPrompt(st([base('fox', 'adult'), base('fox', 'adult')]), D, again.guideSeen), null);
});

test('합치기 결과에 확률·실패 눈금이 실려 와서 화면 글이 비지 않음 (moveAnimal)', () => {
  const s = createGauntlet(D, 'forest-1', 5);
  s.phase = 'regroup'; s.rng = () => 0.999;   // 굴림 실패
  const [a, b] = s.field;
  for (const [u, sp] of [[a, 'fox'], [b, 'crow']]) { u.speciesId = sp; u.stage = 'adult'; u.kind = 'base'; u.stats = { ...u.stats, name: sp }; }
  const r = moveAnimal(s, D, { where: 'seat', index: a.seat }, { where: 'seat', index: b.seat });
  assert.equal(r.kind, 'weak');
  assert.ok(Number.isFinite(r.chance) && r.chance > 0 && r.chance < 100, `chance ${r.chance}`);
  assert.equal(r.fails, 1);
  assert.equal(s.genePity['crow+fox'], 1);
});
