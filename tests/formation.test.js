// 2026-11-29: 배치·역할 구성 보너스(src/logic/formation.js, public/data/formation.json)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formationInfo, roleFromStyle, colOf, laneOf } from '../src/logic/formation.js';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';
import { effDamage, effInterval } from '../src/logic/mods.js';

const cfg = JSON.parse(readFileSync(new URL('../public/data/formation.json', import.meta.url), 'utf8'));
const U = (uid, seat, role) => ({ uid, seat, role });
// 자리 = 열×3 + 줄
const S = (col, lane) => col * 3 + lane;

test('열·줄 번호와 역할 변환', () => {
  assert.equal(colOf(S(2, 1)), 2); assert.equal(laneOf(S(2, 1)), 1);
  assert.equal(roleFromStyle('bruiser'), 'bruiser'); assert.equal(roleFromStyle('skirm'), 'dealer'); assert.equal(roleFromStyle('ranged'), 'dealer'); assert.equal(roleFromStyle('support'), 'support');
});

test('수치는 작게: 감소 10~15%, 버프 5~10%', () => {
  assert.ok(Math.abs(cfg.misplace.dmg) >= 10 && Math.abs(cfg.misplace.dmg) <= 15);
  assert.ok(cfg.misplace.taken >= 10 && cfg.misplace.taken <= 15);
  for (const v of [cfg.lane.dmg, -cfg.lane.taken, cfg.trio.bruiser.taken * -1, cfg.trio.dealer.dmg, cfg.trio.support.heal - 5]) assert.ok(v >= 5 && v <= 10, `버프 ${v}`);
});

test('잘못 선 자리: 딜러·서포터 앞줄, 브루저 뒷줄만 감소', () => {
  const f = formationInfo([U(1, S(0, 0), 'dealer'), U(2, S(0, 1), 'support'), U(3, S(2, 1), 'bruiser'), U(4, S(0, 2), 'bruiser'), U(5, S(1, 1), 'dealer'), U(6, S(2, 2), 'support')], cfg);
  assert.deepEqual(f.misplaced.sort(), [1, 2, 3]);
  assert.equal(f.byUid[1].dmg, cfg.misplace.dmg); assert.equal(f.byUid[1].taken, cfg.misplace.taken);
  assert.equal(f.byUid[4], undefined); assert.equal(f.byUid[6], undefined);
  assert.deepEqual(f.byUid[5].tags, ['lane']);   // 5번은 잘못 선 게 아니라 가운데줄 골고루 버프만 받음
  assert.ok(f.lines.some((l) => l.kind === 'misplace' && !l.good && l.text.includes('3마리')));
});

test('한 줄에 세 역할이 골고루 서면 그 줄만 버프(두 역할뿐이거나 둘뿐이면 없음)', () => {
  const f = formationInfo([U(1, S(0, 0), 'bruiser'), U(2, S(1, 0), 'dealer'), U(3, S(2, 0), 'support'), U(4, S(0, 1), 'bruiser'), U(5, S(1, 1), 'dealer')], cfg);
  assert.deepEqual(f.lanes, [0]);   // 가운데줄은 둘뿐 → 골고루 아님
  for (const id of [1, 2, 3]) { assert.equal(f.byUid[id].dmg, cfg.lane.dmg); assert.equal(f.byUid[id].taken, cfg.lane.taken); }
  assert.equal(f.byUid[4], undefined);
  assert.ok(f.lines.some((l) => l.kind === 'lane' && l.text.startsWith('윗줄')));
  const two = formationInfo([U(1, S(0, 0), 'bruiser'), U(2, S(1, 0), 'dealer')], cfg);
  assert.deepEqual(two.lanes, []);
});

test('브루저 3 = 아군 전체 받는 피해 감소 · 딜러 3 = 딜러 공격력·빠르기 · 서포터 3 = 회복·마력 회복', () => {
  const br = formationInfo([U(1, S(0, 0), 'bruiser'), U(2, S(0, 1), 'bruiser'), U(3, S(0, 2), 'bruiser'), U(4, S(1, 1), 'dealer')], cfg);
  assert.deepEqual(br.trios, ['bruiser']);
  for (const id of [1, 2, 3, 4]) assert.equal(br.byUid[id].taken, cfg.trio.bruiser.taken);
  assert.equal(br.counts.bruiser, 3); assert.ok(br.lines[0].text.startsWith('브루저 3: 받는 피해 −8%'));
  const dl = formationInfo([U(1, S(1, 0), 'dealer'), U(2, S(1, 1), 'dealer'), U(3, S(1, 2), 'dealer'), U(4, S(0, 1), 'bruiser')], cfg);
  assert.deepEqual(dl.trios, ['dealer']);
  assert.equal(dl.byUid[1].dmg, cfg.trio.dealer.dmg); assert.equal(dl.byUid[1].interval, cfg.trio.dealer.interval); assert.equal(dl.byUid[4], undefined);
  const sp = formationInfo([U(1, S(2, 0), 'support'), U(2, S(2, 1), 'support'), U(3, S(2, 2), 'support'), U(4, S(0, 1), 'bruiser')], cfg);
  assert.deepEqual(sp.trios, ['support']);
  assert.equal(sp.heal, cfg.trio.support.heal); assert.equal(sp.mana, cfg.trio.support.mana);
  // 두 마리뿐이면 없음 · 4마리여도 같은 값(3마리 이상 기준)
  assert.deepEqual(formationInfo([U(1, S(0, 0), 'bruiser'), U(2, S(0, 1), 'bruiser')], cfg).trios, []);
  const four = formationInfo([0, 1, 2, 3].map((i) => U(i + 1, S(i === 3 ? 1 : 0, i % 3), 'bruiser')), cfg);
  assert.equal(four.byUid[1].taken, cfg.trio.bruiser.taken);
});

test('꺼짐(on=false)이거나 설정이 없으면 아무 일도 없음', () => {
  for (const c of [null, { ...cfg, on: false }]) { const f = formationInfo([U(1, S(0, 0), 'dealer')], c); assert.equal(f.on, false); assert.deepEqual(f.byUid, {}); assert.deepEqual(f.lines, []); }
});

// ---- 전투 연결 ----
const D = loadData();
function setup(list, stage = 'forest-1') {
  const st = G.createGauntlet(D, stage, 5, {});
  const us = list.map(([sp, stg]) => makeUnit(st, D, { kind: 'base', speciesId: sp, stage: stg ?? 'adult', parts: null, traits: [] }));
  st.phase = 'regroup'; st.field = us; st.bench = st.bench.map(() => null); st.seats = G.autoSeat(st, us);
  return st;
}

test('정비에서 딜러를 앞줄에 세우면 공격이 줄고(능력치 표시에도 반영), 추천 배치로 되돌리면 복구', () => {
  const st = setup([['bear'], ['tiger']]);
  G.recommendSeats(st, D);
  const tiger = st.field.find((u) => u.speciesId === 'tiger');
  const base = effDamage(tiger), baseTaken = tiger.mods.taken;
  assert.deepEqual(st.formation.misplaced, []);
  const to = st.seats.findIndex((x, i) => x == null && colOf(i) === 0);
  assert.equal(G.moveAnimal(st, D, { where: 'seat', index: st.seats.indexOf(tiger.uid) }, { where: 'seat', index: to }).ok, true);
  assert.deepEqual(st.formation.misplaced, [tiger.uid]);
  assert.ok(effDamage(tiger) < base * 0.9, `공격 ${effDamage(tiger)} < ${base}`);
  assert.equal(tiger.mods.taken, baseTaken + cfg.misplace.taken, '받는 피해가 늘어남');
  assert.equal(G.statLine(tiger, D).atk, Math.round(effDamage(tiger)));
  G.recommendSeats(st, D);
  assert.deepEqual(st.formation.misplaced, []);
  assert.equal(effDamage(tiger), base);
});

test('서포터 3 = 회복·마력 회복이 실제로 늘어남 · 교전 중엔 시작할 때 값이 고정', () => {
  const st = setup([['rabbit'], ['rooster'], ['grasshopper'], ['bear']]);
  G.recommendSeats(st, D);
  assert.deepEqual(st.formation.trios, ['support']);
  assert.equal(st.formation.heal, cfg.trio.support.heal);
  G.startEncounter(st, D);
  const enc = st.formation.enc;
  for (let i = 0; i < 20 && st.phase === 'fight'; i++) G.tickGauntlet(st, D, 0.5);
  assert.equal(st.formation.enc, enc);
  assert.deepEqual(st.formation.trios, ['support']);
});

test('formation.json을 끄면 보너스·감소가 하나도 안 붙음', () => {
  const D0 = loadData(); D0.formation = { ...D0.formation, on: false };
  const st = G.createGauntlet(D0, 'forest-1', 5, {});
  G.recommendSeats(st, D0);
  assert.deepEqual(st.formation.lines, []);
  assert.deepEqual(st.formation.byUid, {});
});
