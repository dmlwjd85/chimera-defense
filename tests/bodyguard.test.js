import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from '../tools/sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import { bestDeck } from '../src/logic/matchup.js';
import { BG, guardCfg, beginGuard, tickGuard, coverFor, partClash, tiredClash, staysHome } from '../src/logic/bodyguard.js';

const D = { config: { gauntlet: {} } };
const C = { style: (u) => u.st, away: () => false, can: () => true, near: () => true, guard: () => false };
const U = (uid, st, x = {}) => ({ uid, st, hp: 100, maxHp: 100, seat: uid, ...x }), E = (eid, style, x = {}) => ({ eid, style, hp: 100, maxHp: 100, gauge: 0.8, ...x });
function world(x = {}) { let r = 0.3; const s = { phase: 'fight', time: 10, encTime: 10, tLevel: 2, enc: 3, rng: () => r, events: [], clashes: [], bench: [], field: [U(1, 'bruiser'), U(2, 'ranged'), U(3, 'support')], enemies: [E(11, 'skirm'), E(12, 'bruiser')], ...x }; s.roll = (v) => { r = v; }; beginGuard(s, D); return s; }

test('적 하나가 때가 되면 탱커가 아닌 친구를 콕 집어 노리고, 한 번에 하나만', () => {
  const s = world(); s.bg.at = 0; tickGuard(s, D, 0.05, C);
  const p = s.events.find((e) => e.type === 'prey'); assert.ok(p); assert.ok([2, 3].includes(p.uid)); const e = s.enemies.find((x) => x.eid === p.eid); assert.equal(e.raidFor, p.uid); assert.equal(e.raidAt, s.time + BG.raid.warn);
  s.bg.at = 0; tickGuard(s, D, 0.05, C); assert.equal(s.events.filter((q) => q.type === 'prey').length, 1);
});
test('힘싸움 중인 적·보스·기절한 적은 노리러 못 옴', () => {
  const s = world({ enemies: [E(11, 'skirm', { stunLeft: 1 }), E(12, 'bruiser'), E(13, 'skirm', { boss: true })] }); s.clashes = [{ uid: 1, eid: 12, push: 0, helpers: [] }]; s.bg.at = 0; tickGuard(s, D, 0.05, C);
  assert.equal(s.events.length, 0);
});
test('노려진 친구 앞을 탱커가 막아섬: 기절했거나 방금 막은 탱커는 못 감, 탱커 자신은 지켜 주지 않음', () => {
  const s = world(), e = s.enemies[0]; e.raidFor = 2; s.roll(0.1);
  assert.equal(coverFor(s, D, e, s.field[1], C)?.uid, 1); assert.equal(coverFor(s, D, e, s.field[0], C), null);
  s.field[0].stunLeft = 1; assert.equal(coverFor(s, D, e, s.field[1], C), null); s.field[0].stunLeft = 0; s.field[0].coverAt = s.time - 0.5; assert.equal(coverFor(s, D, e, s.field[1], C), null);
  s.field[0].coverAt = -9; s.roll(0.99); assert.equal(coverFor(s, D, e, s.field[1], C), null, '늘 막지는 못함');
});
test('빈집털이를 보낸 동안에는 적 탱커를 붙잡고 있느라 못 감', () => {
  const s = world(), e = s.enemies[0]; e.raidFor = 2; s.roll(0.1); s.clashes = [{ uid: 1, eid: 12, push: 0, helpers: [] }];
  assert.equal(coverFor(s, D, e, s.field[1], C)?.uid, 1); s.hanta = { sneak: { u: { id: 2 } } }; assert.equal(coverFor(s, D, e, s.field[1], C), null);
});
test('힘싸움은 오래 끌면 떨어지고 잠깐 쉼. 필살기 줄은 남음', () => {
  const s = world(), c = { uid: 1, eid: 12, push: 0.2, helpers: [11], ult: 0.4 }; s.clashes = [c]; assert.equal(tiredClash(s, D, c), false); s.time += BG.clash.max + 0.1; assert.equal(tiredClash(s, D, c), true);
  c.held = s.time; assert.equal(tiredClash(s, D, c), false, '누르는 중에는 그대로'); c.held = -9; c.push = 0.9; assert.equal(tiredClash(s, D, c), false, '승부가 거의 났으면 그대로');
  partClash(s, c, 5, 'time'); assert.equal(s.clashes.length, 0); assert.equal(s.field[0].clashRest, s.time + 5); assert.equal(s.field[0].clashKeep, 0.4); assert.ok(s.enemies.every((e) => e.clashRest === s.time + 5));
});
test('지킬 친구가 있으면 곁을 지키고, 혼자면 나감', () => { const s = world(); assert.equal(staysHome(s, C), true); s.field[1].hp = s.field[2].hp = 0; assert.equal(staysHome(s, C), false); });
test('덱 대결과 첫 스테이지 첫 두 교전은 예전 그대로, 값은 config로 바뀜', () => {
  assert.equal(world({ duel: {} }).bg, null); assert.equal(world({ tLevel: 0, enc: 0 }).bg, null); assert.ok(world({ tLevel: 0, enc: 2 }).bg);
  const c = guardCfg({ config: { gauntlet: { bodyguard: { raid: { warn: 9 } } } } }); assert.equal(c.raid.warn, 9); assert.equal(c.raid.power, BG.raid.power);
});
test('온판: 탱커가 실제로 친구를 지키고, 지켜진 친구가 되갚음', () => {
  const data = loadData(), s = G.createGauntlet(data, 'stage-4', 7919 * 1003, { hard: false, spells: [], pool: bestDeck(data.stageById['stage-4'], data, data.units.map((u) => u.id)) }); let cover = 0, pay = 0; const ev = [];
  ev.push = function (...L) { for (const x of L) { if (x.type === 'act' && x.side === 'e' && x.cover != null) { cover++; const g = s.field.find((u) => u.uid === x.uid), f = s.field.find((u) => u.uid === x.cover); assert.equal(G.styleOf(g), 'bruiser'); assert.notEqual(G.styleOf(f), 'bruiser'); } if (x.type === 'act' && x.pay) pay++; Array.prototype.push.call(this, x); } return this.length; };
  Object.defineProperty(s, 'events', { value: ev, writable: false, enumerable: true, configurable: true }); G.autoRun(s, data);
  assert.ok(cover >= 5, `지킨 횟수 ${cover}`); assert.ok(pay >= 2, `되갚은 횟수 ${pay}`);
});
