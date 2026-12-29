import test from 'node:test';
import { placeOnGround, feet } from '../src/logic/terrain.js';
import assert from 'node:assert/strict';
import { loadData, loadLaneData, withoutRoles, finish } from './helpers.js';
import { createGauntlet, tickGauntlet, fighters, refreshMods, commandFocus, slimeCopy, gcfg } from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';
import { slimeTier, gradeOf, failTier, slimeNick, canSwallow, copyPower, splitShare, maxGens } from '../src/logic/slime.js';
import { unitStats } from '../src/logic/stats.js';
import { makeRng } from '../src/logic/rng.js';

const D = withoutRoles(loadData()), DATA = D, LANE = withoutRoles(loadLaneData());
const S = D.slime;

/** 연전 첫 교전에 슬라임 하나를 앞줄 가운데(1번 칸)에 세움 */
function withSlime(inst = {}, opts = {}, D = DATA) {
  const st = createGauntlet(D, 'forest-1', 7, { startUnits: 3, ...opts });
  const sl = makeUnit(st, D, { kind: 'weak', speciesId: null, stage: 'adult', parts: ['bear', 'tiger'], traits: [], ...inst });
  Object.assign(sl, { gauge: 0, skillT: {}, statusT: {}, ultGauge: 0, temp: [], copyTried: false, swallowAt: -99 });
  const old = st.seats[1]; if (old != null) { st.field = st.field.filter((u) => u.uid !== old); }
  st.seats[1] = sl.uid; sl.seat = 1; st.field.push(sl);
  refreshMods(st, D);
  return { st, sl };
}

test('슬라임 등급: 보통·왕·신화급, 역전은 한 등급 위, 같은 짝 슬라임끼리 또 실패하면 한 등급 위', () => {
  assert.equal(S.grades.map((g) => g.name).join(','), '슬라임,왕 슬라임,신화급 슬라임');
  assert.equal(slimeTier({ kind: 'weak' }), 0);
  assert.equal(slimeTier({ kind: 'weak', king: true }), 1);
  assert.equal(slimeTier({ kind: 'weak', king: true, reversal: true }), 2);
  assert.equal(slimeTier({ kind: 'weak', slimeTier: 2, reversal: true }), 2, '최대 신화급');
  assert.equal(slimeTier({ kind: 'base' }), -1);
  assert.equal(failTier({ kind: 'weak' }, { kind: 'weak' }), 1);
  assert.equal(failTier({ kind: 'weak', slimeTier: 1 }, { kind: 'weak', slimeTier: 1 }), 2);
  assert.equal(failTier({ kind: 'weak', slimeTier: 1 }, { kind: 'base' }), 1, '슬라임 + 부모 성체: 그대로');
  // 높은 등급일수록 더 끈질김: 세대·몫·재생이 줄지 않음
  for (let i = 1; i < S.grades.length; i++) {
    const a = S.grades[i - 1], b = S.grades[i];
    assert.ok(b.gens >= a.gens && b.keep >= a.keep && b.regen >= a.regen && b.copy.power > a.copy.power && b.copy.share > a.copy.share, b.id);
  }
  assert.equal(S.grades[0].swallow, null, '보통 슬라임은 못 삼킴');
});

test('별명과 놀리는 한마디: 부모 이름이 들어가고, 이름에 별명이 붙음', () => {
  const n = slimeNick(D, makeRng(3), '곰', '호랑이');
  assert.ok(n.nick && !n.nick.includes('{') && n.tease && !n.tease.includes('{'));
  const w = unitStats({ kind: 'weak', stage: 'adult', parts: ['bear', 'tiger'], nick: '말랑한 실수', slimeTier: 2, king: true }, D);
  assert.equal(w.name, '신화급 말랑한 실수');
  assert.equal(w.slimeTier, 2);
  const kid = unitStats({ kind: 'weak', stage: 'adult', parts: ['bear', 'tiger'], nick: '출렁이', splitGen: 1, splitHp: 0.5, splitDmg: 0.6 }, D);
  const full = unitStats({ kind: 'weak', stage: 'adult', parts: ['bear', 'tiger'], nick: '출렁이' }, D);
  assert.ok(kid.name.startsWith('꼬마 '));
  assert.ok(Math.abs(kid.hp - full.hp * 0.5) <= 1);   // 반올림 순서에 따라 1 차이(2026-12-13 종이 늘어 평균이 조금 바뀜)
  assert.deepEqual(kid.continents, [], '조각은 대륙 시너지를 세지 않음');
});

test('쓰러지면 둘로 쪼개져 빈 칸에서 또 싸우고, 세대 제한이 있으며, 교전이 끝나면 다시 뭉침', () => {
  const { st, sl } = withSlime();
  assert.equal(maxGens(st, D, sl), S.grades[0].gens);
  const n0 = fighters(st).length;
  sl.hp = 1; st.charging = false;
  // 적이 칠 때까지 돌림
  for (let i = 0; i < 400 && !sl.down; i++) { tickGauntlet(st, D, 0.05); }
  assert.ok(sl.down, '엄마 슬라임 쓰러짐');
  const kids = st.field.filter((u) => u.splitGen === 1);
  assert.equal(kids.length, S.split.children, '둘로 쪼개짐');
  const sh = splitShare(st, D, sl);
  for (const k of kids) {
    assert.ok(st.seats.includes(k.uid), '빈 칸에 섬');
    assert.ok(Math.abs(k.stats.hp - Math.max(1, Math.round(sl.stats.hp * sh.hp))) <= 1, '체력 몫');
    assert.equal(k.splitRoot, sl.uid);
  }
  assert.ok(fighters(st).length >= n0 - 1 + 1, '조각이 싸움에 들어감');
  // 보통 슬라임은 1세대만: 조각이 쓰러져도 더 안 쪼개짐
  const k0 = kids[0]; k0.hp = 1;
  for (let i = 0; i < 600 && !k0.down && st.phase === 'fight'; i++) tickGauntlet(st, D, 0.05);
  assert.equal(st.field.filter((u) => u.splitGen === 2).length, 0, '세대 제한');
  // 교전 끝까지
  for (let i = 0; i < 4000 && st.phase === 'fight'; i++) tickGauntlet(st, D, 0.05);
  assert.equal(st.field.filter((u) => u.splitGen).length, 0, '조각은 교전이 끝나면 사라짐');
  assert.ok(!st.seats.some((uid) => uid != null && !st.field.some((u) => u.uid === uid)), '빈 칸 정리');
});

test('신화급은 2세대까지, 살아 있는 조각은 maxLive를 넘지 않음', () => {
  const { st, sl } = withSlime({ slimeTier: 2, king: true });
  assert.equal(maxGens(st, D, sl), 2);
  st.charging = false;
  const live = () => st.field.filter((u) => u.splitGen && !u.down).length;
  let most = 0;
  for (let i = 0; i < 3000 && st.phase === 'fight'; i++) {
    for (const u of st.field) if (u.kind === 'weak' && !u.down) u.hp = Math.min(u.hp, 2);
    tickGauntlet(st, D, 0.05); most = Math.max(most, live());
  }
  assert.ok(most <= S.split.maxLive, `동시에 ${most}`);
});

test('삼키기: 약해진 졸병은 꿀꺽, 보스·체력 많은 적은 안 됨, 대기가 있음', () => {
  const sw = S.grades[2].swallow;
  assert.equal(canSwallow(sw, { hp: 10, maxHp: 100 }), true);
  assert.equal(canSwallow(sw, { hp: 90, maxHp: 100 }), false);
  assert.equal(canSwallow(sw, { hp: 1, maxHp: 100, boss: true }), false, '보스는 못 삼킴');
  assert.equal(canSwallow(null, { hp: 1, maxHp: 100 }), false);
  const D = LANE, { st, sl } = withSlime({ slimeTier: 2, king: true }, {}, D);
  st.charging = false;
  const e = st.enemies.find((x) => !x.boss); for (const x of st.enemies) if (!x.boss) x.hp = 1;   // 누구를 노리든 약해진 적(2026-12-05 상성 바뀌며 노리는 적이 달라짐)
  // 왕 슬라임도 가까이 닿은 적만 삼킨다. 직접 편성한 슬라임을 먹잇감 앞에 놓는다.
  const prey = placeOnGround(st, e);
  const x = prey.x - 70;
  Object.assign(placeOnGround(st, sl), { at: prey.at, x, y: feet(st.fronts.ground, prey.at, x) });
  sl.gauge = 99;
  let ate = null;
  for (let i = 0; i < 200 && !ate; i++) { tickGauntlet(st, D, 0.05); ate = st.events.find((x) => x.type === 'slimeSwallow'); }
  assert.ok(ate, '삼킴');
  assert.ok(sl.swallowAt > st.time, '대기');
});

test('변신: 🎯 찍은 적으로(지정), 등급마다 따라 하는 힘이 다르고 보스는 줄어듦, 교전이 끝나면 풀림', () => {
  const { st, sl } = withSlime({ slimeTier: 2, king: true });
  const g = gcfg(D);
  st.charging = false; st.encTime = g.charge + 0.2;
  const e = st.enemies[st.enemies.length - 1];
  const hp0 = sl.maxHp;
  const r = commandFocus(st, D, e.eid);
  if (r.ok) assert.equal(sl.copy?.eid, e.eid, '찍은 적으로 변신');
  else slimeCopy(st, D, sl, e);
  assert.equal(sl.copy.id, e.id);
  assert.ok(sl.maxHp > hp0, '힘을 조금 받음');
  assert.equal(copyPower(D, sl, e), S.grades[2].copy.power);
  assert.equal(copyPower(D, sl, { boss: true }), Math.round(S.grades[2].copy.power * S.transform.bossCap / 100), '보스는 능력 상한');
  assert.ok(copyPower(D, { kind: 'weak' }, e) < copyPower(D, sl, e), '보통 슬라임은 조금만');
  // 자동 변신: 안 찍으면 transform.at초 뒤 가장 센 졸병
  const b = withSlime();
  b.st.charging = false;
  for (let i = 0; i < 200 && !b.sl.copy; i++) tickGauntlet(b.st, D, 0.05);
  assert.ok(b.sl.copy, '자동 변신');
  for (let i = 0; i < 4000 && st.phase === 'fight'; i++) tickGauntlet(st, D, 0.05);
  assert.equal(sl.copy, null, '교전이 끝나면 풀림');
});

test('특성 슬라임 가지: 몫·세대·삼키기 대기·자람이 바뀜', () => {
  const { st, sl } = withSlime({ slimeTier: 1, king: true }, { talents: ['j2', 'j3', 'j5', 'j4'] });
  assert.equal(maxGens(st, D, sl), S.grades[1].gens + 1);
  assert.ok(Math.abs(splitShare(st, D, sl).hp - (S.grades[1].keep + 6) / 100) < 1e-9);
  sl.slimeGrow = 3; const before = sl.maxHp; refreshMods(st, D);
  assert.ok(sl.maxHp > before, '자람');
  const base = withSlime({ slimeTier: 1, king: true });
  assert.ok(gradeOf(sl, D) === S.grades[1] && base.sl.maxHp < sl.maxHp);
});

/** 교전 끝 처리만: 적을 모두 없애 이긴 것으로 끝냄 */
function winNow(st) { finish(st); for (let i = 0; i < 50 && st.phase === 'fight'; i++) tickGauntlet(st, D, 0.05); }

test('조각이 다 쓰러지면 그 슬라임은 쓰러진 것: 다시 안 뭉치고 다른 동물처럼 부상', () => {
  const { st, sl } = withSlime();
  st.charging = false;
  sl.hp = 1;
  for (let i = 0; i < 400 && !sl.down; i++) tickGauntlet(st, D, 0.05);
  const kids = st.field.filter((u) => u.splitRoot === sl.uid);
  assert.equal(kids.length, S.split.children);
  kids[0].hp = 0; kids[0].down = true;   // 한 조각은 이미 쓰러짐
  // 나머지 조각은 실제로 적에게 맞아 쓰러지게: 다른 동물·적은 버티게 두고 조각만 체력 1
  for (let i = 0; i < 3000 && !kids[1].down && st.phase === 'fight'; i++) {
    for (const u of st.field) if (u.splitRoot !== sl.uid && u.uid !== sl.uid && !u.down) u.hp = u.maxHp;
    for (const e of st.enemies) e.hp = e.maxHp;
    if (!kids[1].down) kids[1].hp = Math.min(kids[1].hp, 1);
    tickGauntlet(st, D, 0.05);
  }
  assert.ok(kids[1].down && st.phase === 'fight', '마지막 조각이 교전 중에 쓰러짐');
  assert.ok(st.events.some((e) => e.type === 'slimeGone' && e.root === sl.uid) || st.dstat?.slimeGone > 0, '다 쓰러짐 알림');
  winNow(st);
  assert.ok(!st.events.some((e) => e.type === 'slimeReform' && e.uid === sl.uid), '다시 안 뭉침');
  assert.ok(sl.resting && sl.hp <= 1, '쓰러진 동물과 같은 처리(부상·쉬기)');
  assert.equal(st.field.filter((u) => u.splitGen).length, 0);
});

test('조각이 하나라도 살아 있으면 다시 뭉침(남은 조각 체력 몫만큼)', () => {
  const { st, sl } = withSlime();
  st.charging = false;
  sl.hp = 1;
  for (let i = 0; i < 400 && !sl.down; i++) tickGauntlet(st, D, 0.05);
  const kids = st.field.filter((u) => u.splitRoot === sl.uid);
  kids[0].hp = 0; kids[0].down = true;
  kids[1].hp = kids[1].maxHp;
  const frac = (kids[1].hp / kids[1].maxHp) * kids[1].splitHp;
  winNow(st);
  const ev = st.events.find((e) => e.type === 'slimeReform' && e.uid === sl.uid);
  assert.ok(ev, '다시 뭉침');
  assert.equal(ev.pct, Math.round(Math.min(1, frac) * 100));
  assert.ok(!sl.resting, '부상 아님');
});

// ---- 2026-11-29 선생님: 되살리기로 슬라임 본체는 못 살림 · 기술 부활은 교전마다 1번 · 쪼개지면 자리 랜덤 · 조각 몫은 등급마다 ----
import { skillRevivable, canReviveSkill, castG } from '../src/logic/gauntlet.js';

test('기술 되살리기: 슬라임(본체·조각)은 못 살리고, 한 교전에 모두 합쳐 reviveCap(1)번까지', () => {
  const { st, sl } = withSlime();
  const cap = gcfg(D).reviveCap ?? 1;
  assert.equal(cap, 1);
  assert.equal(skillRevivable(st, D, sl), false, '슬라임 본체');
  assert.equal(skillRevivable(st, D, { kind: 'weak', splitGen: 1 }), false, '조각');
  const other = st.field.find((u) => u.kind === 'base');
  assert.equal(skillRevivable(st, D, other), true);
  st.skillRevives = cap;
  assert.equal(skillRevivable(st, D, other), false, '횟수 다 씀');
  // 실제 전투: 지원 동물 둘이 있어도 되살리기는 1번만, 슬라임은 대상 아님
  const sup = D.units.map((x) => x.id).map((id) => makeUnit(st, D, { kind: 'base', speciesId: id, stage: 'spirit', parts: null, traits: [] })).filter((u) => canReviveSkill(u)).slice(0, 2);
  assert.ok(sup.length >= 1, '지원 동물 있음');
  st.skillRevives = 0; st.charging = false;
  const free = [...Array(9).keys()].filter((i) => st.seats[i] == null);
  for (const [i, u] of sup.entries()) { Object.assign(u, { gauge: 0, skillT: {}, statusT: {}, ultGauge: 0, temp: [], seat: free[i] }); st.seats[free[i]] = u.uid; st.field.push(u); }
  refreshMods(st, D);
  const downs = st.field.filter((u) => u.kind === 'base' && !sup.includes(u)).slice(0, 2);
  for (const u of [sl, ...downs]) { u.hp = 0; u.down = true; u.downAt = st.time - 5; }
  let revs = [];
  for (let i = 0; i < 200 && st.phase === 'fight'; i++) {
    for (const u of sup) u.hp = u.maxHp;
    for (const e of st.enemies) e.hp = e.maxHp;
    tickGauntlet(st, D, 0.05);
    revs.push(...st.events.filter((e) => e.type === 'reviveSkill'));
    st.events.length = 0;
  }
  const seen = new Set(revs.map((e) => e.to));
  assert.equal(seen.size, 1, `되살린 수 ${seen.size}`);
  assert.ok(!seen.has(sl.uid), '슬라임 본체는 안 살아남');
  assert.ok((st.skillRevives ?? 0) <= 1);
});

test('보호 마법(쓰러진 동물 복귀)도 되살리기 횟수에 들어가고 슬라임은 안 일으킴', () => {
  const { st, sl } = withSlime();
  const def = (D.config.spells?.list ?? []).find((s) => s.effect === 'guard');
  if (!def) return;
  st.charging = false;
  const downs = st.field.filter((u) => u.kind === 'base').slice(0, 2);
  for (const u of [sl, ...downs]) { u.hp = 0; u.down = true; }
  st.spells = [...new Set([...(st.spells ?? []), def.id])]; st.mana = 999; st.encTime = 99;
  const r = castG(st, D, def.id);
  assert.ok(r?.ok, JSON.stringify(r));
  assert.equal(sl.down, true, '슬라임은 그대로 쓰러짐');
  assert.equal(downs.filter((u) => !u.down).length, 1, '쓰러진 동물 하나만 복귀');
});

test('쪼개지면 빈 칸 아무 데나(늘 가장 가까운 칸이 아님), 조각 몫은 등급이 높을수록 큼', () => {
  const seatsSeen = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const st = createGauntlet(D, 'forest-1', seed, { startUnits: 3 });
    const sl = makeUnit(st, D, { kind: 'weak', speciesId: null, stage: 'adult', parts: ['bear', 'tiger'], traits: [] });
    Object.assign(sl, { gauge: 0, skillT: {}, statusT: {}, ultGauge: 0, temp: [], copyTried: true, swallowAt: -99 });
    const old = st.seats[1]; if (old != null) st.field = st.field.filter((u) => u.uid !== old);
    st.seats[1] = sl.uid; sl.seat = 1; st.field.push(sl); refreshMods(st, D);
    st.charging = false; sl.hp = 1;
    for (let i = 0; i < 400 && !sl.down; i++) tickGauntlet(st, D, 0.05);
    for (const k of st.field.filter((u) => u.splitRoot === sl.uid)) seatsSeen.add(k.seat);
  }
  assert.ok(seatsSeen.size >= 4, `조각이 선 칸 종류 ${[...seatsSeen]}`);
  const g = S.grades;
  for (let i = 1; i < g.length; i++) assert.ok(g[i].keep > g[i - 1].keep && g[i].dmgKeep > g[i - 1].dmgKeep, g[i].id);
  const st = createGauntlet(D, 'forest-1', 3, { startUnits: 3 });
  const sh = [0, 1, 2].map((t) => splitShare(st, D, { kind: 'weak', slimeTier: t, king: t >= 1 }).hp);
  assert.ok(sh[0] < sh[1] && sh[1] < sh[2], `몫 ${sh}`);
});
