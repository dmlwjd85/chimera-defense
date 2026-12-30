// 영물·키메라 스킬셋과 진키메라(2026-12-30 "롤처럼 영물이나 키메라마다 스킬셋을 다르게. 등급에 따라 해금되는 스킬의 갯수, 종류나 등급도 다르게")
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadLaneData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { createBattle, merge, makeUnit } from '../src/logic/battle.js';
import { fuseName, kitOf, fightKit, kitView, kitText, kitPlus, kitGain, swapMix, mixOf, pickKit, unlockOf, unlockGrade, SLOTS } from '../src/logic/kits.js';
import { allRecipes, isTrue, TRUE_GRADE, GRADE_MAX } from '../src/logic/chimeraGrade.js';
import { gradePips } from '../src/logic/spiritGrade.js';
import { ultInfo } from '../src/logic/ultimates.js';
import { animalDetail } from '../src/logic/detail.js';
import { chipRows } from '../src/logic/kitChips.js';
import { rush } from '../src/logic/hanta.js';
import META from '../src/scenes/bossFxMeta.js';

const D = loadData(), LANE = loadLaneData(), K = D.kits, IDS = D.units.map((u) => u.id), ALL = allRecipes(D);
const bag = () => ({ nextUid: 1, talents: [], favor: {}, levels: {}, relics: [] });
const spirit = (id, grade = 5, st = bag()) => makeUnit(st, D, { kind: 'base', speciesId: id, stage: 'spirit', parts: null, traits: [], grade });
const chimera = (r, grade = 5, st = bag()) => makeUnit(st, D, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], traits: [], grade });
const recipe = (a, b) => ALL.find((r) => r.parts.includes(a) && r.parts.includes(b));

/** 교전 하나에 한 마리를 바꿔 세움(문을 치러 가지 않고 계속 싸우게 한타 전장은 끈 데이터. 한타는 hanta: true) */
function stand(make, { hanta = false, seed = 7, seat = 1, stage = 'stage-6', pool = ['bear', 'dog', 'tiger', 'wolf', 'rooster', 'fox'] } = {}) {
  const D_ = hanta ? D : LANE, st = G.createGauntlet(D_, stage, seed, { spells: [], pool, startUnits: 6 }), u = make(st);
  const old = st.field.find((x) => x.seat === seat) ?? st.field[0]; Object.assign(u, { seat: old.seat, gauge: 0, ultGauge: 0, elCd: 0, skillT: {}, temp: [] });
  st.field[st.field.indexOf(old)] = u; st.seats[old.seat] = u.uid; G.startEncounter(st, D_); st.events.length = 0; for (const e of st.enemies) e.hp = e.maxHp = 1e6; for (const x of st.field) { x.hp = x.maxHp; } return { st, u };
}
/** 그 동물이 쓴 스킬들. sec초 동안 */
function casts({ st, u }, sec = 40, each = null) {
  const out = []; for (let i = 0; i < sec * 10 && st.phase === 'fight'; i++) { each?.(st, u); G.tickGauntlet(st, LANE, 0.1); for (const e of st.events) if (e.type === 'act' && e.uid === u.uid && e.kit) out.push(e); st.events.length = 0; for (const x of st.field) if (!x.down) x.hp = Math.max(x.hp, x.maxHp * 0.5); } return out;
}

test('열여섯 종 모두 패시브와 스킬 셋이 있고, 이름이 서로 다름', () => {
  assert.deepEqual(Object.keys(K.species).sort(), [...IDS].sort());
  const names = new Set();
  for (const id of IDS) for (const s of ['P', ...SLOTS]) { const d = K.species[id][s]; assert.ok(d?.name && d.desc, `${id} ${s}`); assert.ok(!names.has(d.name), `겹치는 이름 ${d.name}`); names.add(d.name); if (s !== 'P') assert.ok(d.ops.length && d.plus && d.plusOps.length, `${id} ${s} Ⅲ 효과`); }
  assert.equal(names.size, 64);
});

test('설명 글의 숫자가 모두 채워지고, 스킬 등급이 오르면 위력도 오름. 아이콘은 있는 그림', () => {
  for (const id of IDS) for (const s of ['P', ...SLOTS]) {
    const d = K.species[id][s]; for (const r of [1, 2, 3]) for (const kind of ['base', 'chimera']) { const t = kitText(D, d, s, r, kind); assert.ok(!/[{}?]|undefined|NaN/.test(t), `${id} ${s} ${r}: ${t}`); if (s !== 'P') assert.ok(!/[{}?]|undefined|NaN/.test(kitPlus(D, d, kind)), `${id} ${s} Ⅲ: ${kitPlus(D, d, kind)}`); }
    const m = META['ult_' + id]?.[d.icon[0]]; assert.ok(m && m[3][d.icon[1]], `${id} ${s} 아이콘 ${d.icon}`);
    if (/\{d\}/.test(d.desc)) { const n = (rank) => +kitText(D, { ...d, desc: '{d}' }, s, rank); assert.ok(n(3) > n(2) && n(2) > n(1), `${id} ${s}`); }
  }
});

test('등급이 오를수록 열린 칸이 늘거나 스킬 등급이 오르고, 줄지 않음', () => {
  for (const [kind, top] of [['spirit', 5], ['chimera', TRUE_GRADE]]) {
    let before = null; for (let g = 1; g <= top; g++) {
      const u = kind === 'spirit' ? spirit('tiger', g) : chimera(recipe('bear', 'tiger'), g), k = kitOf(u, D), size = k.active.reduce((n, s) => n + (s.fuse ? s.fuse.length : 1), 0) + k.passive.length, power = [...k.active, ...k.passive].reduce((n, s) => n + s.rank * (s.fuse ? 2 : 1), 0) + k.ult;
      if (before) { assert.ok(size >= before.size, `${kind} ${g} 칸`); assert.ok(power > before.power, `${kind} ${g} 힘`); assert.ok(kitGain(D, u.kind, g - 1, g).length || g === TRUE_GRADE, `${kind} ${g} 새로 얻는 것`); } before = { size, power };
    }
  }
  const n = [1, 2, 3, 4, 5].map((g) => { const k = kitOf(spirit('fox', g), D); return k.active.length + k.passive.length + 1; });
  assert.deepEqual(n, [2, 3, 4, 5, 5], '영물 스킬 수(필살기까지)');
  assert.ok(kitOf(spirit('fox', 5), D).active.every((s) => s.rank === 3), '은하수는 모두 Ⅲ');
  assert.equal(unlockGrade(D, 'base', 'E'), 4); assert.equal(unlockOf(D, 'base', 1).E, undefined);
});

test('스킬셋은 영물과 키메라만: 성체·어린 동물·슬라임은 없음', () => {
  for (const stage of ['young', 'teen', 'adult']) assert.equal(kitOf(makeUnit(bag(), D, { kind: 'base', speciesId: 'bear', stage, parts: null, traits: [] }), D), null);
  assert.equal(kitOf(makeUnit(bag(), D, { kind: 'weak', speciesId: null, stage: 'adult', parts: ['bear', 'fox'], traits: [] }), D), null);
  const off = { ...D, kits: { ...K, on: false } }; assert.equal(kitOf(spirit('bear'), off), null);
});

test('하이브리드: 칸마다 부모를 골라 섞고, 짝이 다르면 스킬 묶음도 다름', () => {
  const u = chimera(recipe('fox', 'wolf'), 4), [a, b] = u.parts, at = (s) => kitOf(u, D).active.find((x) => x.slot === s).sp;
  assert.deepEqual([at('Q'), at('W'), at('E')], [a, b, a], '기본은 번갈아');
  assert.equal(swapMix(u, 'Q'), b); assert.equal(at('Q'), b); assert.equal(at('W'), b); assert.equal(swapMix(u, 'Q'), a); assert.equal(at('Q'), a);
  assert.deepEqual(mixOf(u), { Q: 0, W: 1, E: 0 }); assert.equal(swapMix(u, 'P'), null); assert.equal(swapMix(spirit('fox'), 'Q'), null);
  const sets = new Set(ALL.map((r) => kitOf(chimera(r, 4), D).active.map((s) => s.def.name).join('|'))); assert.equal(sets.size, ALL.length, '120짝이 모두 다른 스킬 묶음');
});

test('진키메라: 서로 다른 영물 둘을 합치면 태어나고, 성체 둘로는 안 나옴', () => {
  const r = recipe('bear', 'tiger'), [a, b] = r.parts;
  const go = (stage, g) => { const st = createBattle(D, 'forest-1', 3, { spiritGrades: { [a]: 5, [b]: 5 } }); st.rng = () => 0; st.bench[0] = makeUnit(st, D, { kind: 'base', speciesId: a, stage, parts: null, ...(g ? { grade: g } : {}) }); st.bench[1] = makeUnit(st, D, { kind: 'base', speciesId: b, stage, parts: null, ...(g ? { grade: g } : {}) }); return { m: merge(st, D, { where: 'bench', index: 1 }, { where: 'bench', index: 0 }), st }; };
  const t = go('spirit', 1); assert.equal(t.m.kind, 'chimera'); assert.equal(t.m.unit.grade, TRUE_GRADE); assert.ok(isTrue(t.m.unit)); assert.equal(t.m.unit.stats.gradeName, '진키메라'); assert.equal(t.st.finds.chimeraGrades[r.id], TRUE_GRADE);
  const p = go('adult'); assert.equal(p.m.kind, 'chimera'); assert.ok(p.m.unit.grade <= GRADE_MAX && !isTrue(p.m.unit), '성체 둘은 은하수까지');
  const k = kitOf(t.m.unit, D); assert.ok(k.both); assert.equal(k.passive.length, 2); assert.deepEqual(k.active.map((s) => s.key), [`Q:${a}`, `Q:${b}`, `W:${a}`, `W:${b}`, 'X']); assert.ok(k.active.every((s) => s.rank === 3)); assert.deepEqual(k.active.at(-1).fuse.map((f) => f.sp), [a, b]);
  assert.equal(swapMix(t.m.unit, 'Q'), null, '모두 쓰니 고를 것이 없음'); assert.equal(gradePips(TRUE_GRADE), '◆◆◆◆◆✦');
  const g5 = chimera(r, 5), g6 = chimera(r, 6); assert.ok(g6.stats.hp > g5.stats.hp && g6.stats.ultCharge > g5.stats.ultCharge);
});

test('싸움: 종마다 스킬 셋이 모두 나오고, 피해 숫자가 멀쩡함', () => {
  for (const id of IDS) {
    const seen = new Set(), s = stand((st) => spirit(id, 5, st)), list = casts(s, 70, (st, u) => { u.stunLeft = 0; for (const x of st.field) if (x !== u && !x.down) x.hp = x.maxHp * 0.6; });
    for (const e of list) { seen.add(e.kit.slot); assert.equal(e.kit.sp, id); assert.equal(e.move, 'skill'); assert.ok(e.hits.every((h) => Number.isFinite(h.dmg) && h.dmg >= 0), `${id} ${e.kit.slot}`); assert.equal(new Set(e.hits.map((h) => h.eid)).size, e.hits.length, '같은 적은 한 줄'); assert.ok(e.kit.eids.length + e.kit.uids.length > 0, `${id} ${e.kit.slot} 대상`); }
    assert.deepEqual([...seen].sort(), ['E', 'Q', 'W'], `${id}: ${[...seen]}`);
  }
});

test('싸움: 반딧불은 스킬 1만, 잠긴 스킬은 안 나옴. 시간 기술은 스킬셋으로 들어가 따로 안 나옴', () => {
  for (const id of ['tiger', 'bison', 'ant']) {
    const s = stand((st) => spirit(id, 1, st)), acts = []; for (let i = 0; i < 500 && s.st.phase === 'fight'; i++) { G.tickGauntlet(s.st, LANE, 0.1); for (const e of s.st.events) if (e.type === 'act' && e.uid === s.u.uid && e.move === 'skill') acts.push(e); s.st.events.length = 0; for (const x of s.st.field) if (!x.down) x.hp = Math.max(x.hp, x.maxHp * 0.5); }
    assert.ok(acts.length > 0, id); assert.ok(acts.every((e) => e.kit?.slot === 'Q'), `${id}: ${acts.map((e) => e.kit?.slot ?? e.name)}`);
  }
});

test('싸움: 진키메라는 두 부모의 스킬과 합체기를 모두 씀', () => {
  const r = recipe('crow', 'tiger'), list = casts(stand((st) => chimera(r, 6, st)), 90, (st, u) => { u.stunLeft = 0; }), keys = new Set(list.map((e) => (e.kit.fuse ? 'X' : `${e.kit.slot}:${e.kit.sp}`)));
  for (const k of ['X', ...['Q', 'W'].flatMap((s) => r.parts.map((p) => `${s}:${p}`))]) assert.ok(keys.has(k), `${k} 안 나옴: ${[...keys]}`);
  const x = list.find((e) => e.kit.fuse); assert.equal(x.name, fuseName(D.kits, r.parts)); assert.ok(x.name.length <= 12, '전투 화면에 놓을 수 있는 길이'); assert.deepEqual(x.kit.fuse, r.parts);
});

test('고르기: 식는 중인 스킬은 못 쓰고, 회복 스킬은 아픈 친구가 있을 때만', () => {
  const u = spirit('rooster', 5), k = kitOf(u, D), st = { time: 100 };
  assert.notEqual(pickKit(st, u, k, { hurt: false }).slot, 'W'); u.kitCd = { 'Q:rooster': 200, 'E:rooster': 200 }; assert.equal(pickKit(st, u, k, { hurt: false }), null); assert.equal(pickKit(st, u, k, { hurt: true }).slot, 'W');
});

test('덱 대결에는 스킬셋이 없음(두 쪽 규칙이 같게)', () => {
  const s = stand((st) => spirit('tiger', 5, st)); assert.ok(fightKit(s.st, D, s.u)); s.st.duel = { live: true }; assert.equal(fightKit(s.st, D, s.u), null);
});

test('한타: 대치 중에는 스킬 1로 견제만, 돌격하면 첫 공격이 아껴 둔 큰 스킬', () => {
  const u = spirit('wolf', 5), k = kitOf(u, D), st = { time: 50, hanta: { beat: 'face' } }; assert.equal(pickKit(st, u, k).slot, 'Q'); u.kitCd = { 'Q:wolf': 99 }; assert.equal(pickKit(st, u, k), null); st.hanta.beat = 'clash'; assert.equal(pickKit(st, u, k).slot, 'E');
  const s = stand((x) => spirit('wolf', 5, x), { seat: 4, hanta: true }), first = []; assert.equal(s.st.hanta.beat, 'face'); for (let i = 0; i < 30; i++) G.tickGauntlet(s.st, D, 0.1); s.st.hanta.ready = true; s.st.hanta.readyAt = 0; s.st.events.length = 0; assert.ok(rush(s.st).ok); assert.equal(s.u.beatN, 9);
  for (let i = 0; i < 60 && !first.length; i++) { s.u.stunLeft = 0; G.tickGauntlet(s.st, D, 0.1); for (const e of s.st.events) if (e.type === 'act' && e.uid === s.u.uid && e.side === 'u' && e.move !== 'ult') first.push(e); s.st.events.length = 0; } assert.equal(first[0]?.kit?.slot, 'E', JSON.stringify(first[0]));
});

test('화면 글: 열린 칸과 잠긴 칸(어느 등급에 열리는지), 키메라는 바꿀 부모', () => {
  const ult = (id) => ({ id, ...ultInfo(D, id) }), v = kitView(spirit('bear', 2), D, [ult('bear')]); assert.deepEqual(v.map((r) => [r.slot, r.locked]), [['P', false], ['Q', false], ['W', true], ['E', true], ['R', false]]); assert.equal(v[2].at, 3); assert.equal(v[3].at, 4);
  const r = recipe('dog', 'eagle'), c = kitView(chimera(r, 3), D, r.parts.map(ult)); assert.equal(c.find((x) => x.slot === 'Q').swap, r.parts[1]); assert.equal(c.filter((x) => x.slot === 'R').length, 2); assert.equal(chipRows(c).length, 6);
  const t = kitView(chimera(r, 6), D, r.parts.map(ult)); assert.equal(t.filter((x) => x.slot === 'X').length, 2); assert.ok(t.every((x) => !x.locked && !x.swap)); assert.deepEqual(chipRows(t).map((x) => x.slot), ['Q', 'Q', 'W', 'W', 'X', 'X', 'R', 'R']);
  const d = animalDetail(chimera(r, 5), D), tab = d.tabs.find((x) => x.key === 'kit'); assert.ok(tab && tab.sections[0].rows.every((x) => x.name && x.desc)); assert.equal(d.tabs[0].key, 'kit'); assert.ok(!animalDetail(makeUnit(bag(), D, { kind: 'base', speciesId: 'bear', stage: 'adult', parts: null, traits: [] }), D).tabs.some((x) => x.key === 'kit'));
});
