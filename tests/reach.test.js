// 동물마다 사정거리(2026-12-25)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { reachOf, foeReach, reachPx, meleeExtra, standOff, closeInX, MELEE_MAX } from '../src/logic/reach.js';
import { animalDetail } from '../src/logic/detail.js';
import { unitStats } from '../src/logic/stats.js';

const D = loadData(), R = D.config.gauntlet.reach, one = (id, stage = 'adult') => { const u = { kind: 'base', speciesId: id, stage }; u.stats = unitStats(u, D); return u; };

test('동물 16종 모두 제 사정거리가 있고, 때리는 동물은 2칸 이하 · 쏘는 동물은 2칸 넘음', () => {
  for (const u of D.units) { assert.ok(R.species[u.id] > 0, u.id); assert.equal(R.species[u.id] > MELEE_MAX, u.range > 1, u.id); }
  assert.equal(new Set(Object.values(R.species)).size, D.units.length, '저마다 다름');
  for (const id of Object.keys(R.species)) assert.ok(D.unitById[id], id);
});

test('쏘는 동물은 자랄수록 조금 더 멀리, 때리는 동물은 그대로', () => {
  assert.ok(reachOf(one('fox', 'young'), D) < reachOf(one('fox'), D) && reachOf(one('fox'), D) < reachOf(one('fox', 'spirit'), D));
  assert.equal(reachOf(one('bear', 'young'), D), reachOf(one('bear', 'spirit'), D));
  const far = one('eagle'); const base = reachOf(far, D); far.stats = { ...far.stats, range: far.stats.range + 1 }; assert.ok(reachOf(far, D) > base, '사거리 +1 유물·특성');
});

test('섞인 동물은 제 싸움 방식에 맞는 부모 가운데 긴 쪽', () => {
  const chim = (parts, range) => ({ kind: 'chimera', id: 'x', parts, stats: { range } });
  assert.equal(reachOf(chim(['bear', 'eagle'], 4), D), R.species.eagle); assert.equal(reachOf(chim(['bear', 'tiger'], 1), D), R.species.tiger);
  assert.equal(reachOf(chim(['bear', 'tiger'], 3), D), R.far); assert.equal(reachOf(chim(['fox', 'crow'], 1), D), R.melee);
});

test('적도 제 사정거리: 졸개 표 · 덱 대결 상대는 그 동물 값', () => {
  assert.equal(foeReach({ id: 'flying', ranged: true }, D), R.enemy.flying); assert.equal(foeReach({ id: 'normal' }, D), R.melee);
  const E = { ...D, enemyById: { ...D.enemyById, duel_1: { animal: 'eagle', stage: 'adult' } } }; assert.equal(foeReach({ id: 'duel_1', ranged: true }, E), R.species.eagle);
});

test('다가갈 자리: 닿으면 그대로, 멀면 사정거리 끝까지만, 적진 한복판까지는 안 감', () => {
  assert.equal(closeInX(480, 700, 240, 1, 640), null); assert.equal(closeInX(480, 800, 240, 1, 640), 568); assert.equal(closeInX(480, 1000, 200, 1, 640), 582, '탱커 뒤에서 멈춤');
  assert.equal(closeInX(800, 600, 240, -1, 640), null); assert.equal(closeInX(850, 480, 240, -1, 640), 712);
  const need = (id) => { const px = reachPx(reachOf(one(id), D), D), x = 400; return Math.max(0, (closeInX(x, 860, px, 1, 640, 0) ?? x) - x); };
  assert.ok(need('snake') > need('fox') && need('fox') > need('monkey') && need('monkey') > need('eagle'), '같은 자리에서 같은 적이면 사정거리가 짧을수록 더 다가감');
});

test('서는 자리: 멀리 쏘는 동물이 더 뒤에 서고, 맞붙은 적은 제자리에서 닿음', () => {
  const at = (id) => standOff(reachPx(reachOf(one(id), D), D)); assert.ok(at('snake') < at('fox') && at('fox') < at('crow') && at('crow') < at('eagle'));
  for (const id of ['snake', 'fox', 'monkey', 'crow', 'eagle']) assert.ok(at(id) + 84 <= reachPx(reachOf(one(id), D), D) + 14, id);
  assert.ok(meleeExtra(R.species.bighorn) > meleeExtra(R.species.ant) && meleeExtra(R.species.bighorn) <= 14, '입·뿔이 허공을 치지 않을 만큼만');
});

test('상세 보기에 사정거리가 보인다', () => { const d = animalDetail({ ...one('eagle'), uid: 1, hp: 10, maxHp: 10 }, D); assert.equal(d.stats.reach, R.species.eagle); });
