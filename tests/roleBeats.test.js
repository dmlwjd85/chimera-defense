import { readFileSync } from 'node:fs';
// 역할 박자(src/logic/roleBeats.js): 내려찍기=탱커 · 휩쓸기=응원 · 힘 모으기=딜러
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from '../tools/sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import { RB, rolesOn, restTo, roleTaps } from '../src/logic/roleBeats.js';

const D = loadData();
const TANKS = ['bear', 'bison'], DEAL = ['wolf', 'eagle', 'fox'], CHEER = ['rooster'];
/** 성체 팀으로 9번째 교전을 시작하고, 다음 박자를 kind로 */
function fight(pool, kind, { stage = 'stage-4', seed = 1515, enc = 8, data = D } = {}) {
  const s = G.createGauntlet(data, stage, seed, { prelude: true, startUnits: pool.length, pool });
  for (const u of [...s.field]) G.tutorGrow(s, data, u.uid, 'adult');
  s.enc = enc; s.prelude = false; s.seats = G.autoSeat(s, s.field); for (const u of s.field) u.hp = u.maxHp; G.startEncounter(s, data);
  while (s.charging) G.tickGauntlet(s, data, 0.05);
  if (s.rb && kind) { s.rb.i = RB.order.indexOf(kind); s.rb.next = 0; if (s.fronts) s.fronts.warning = null; }
  return s;
}
/** 예고가 뜰 때까지(또는 조건까지) 돌리며 사건을 모음 */
function until(s, fn, max = 40, data = D) { const ev = []; for (let t = 0; t < max && s.phase === 'fight' && !fn(s, ev); t += 0.05) { G.tickGauntlet(s, data, 0.05); ev.push(...s.events.splice(0)); } return ev; }
const cast = (s) => !!s.rb.cast, gone = (s) => !s.rb.cast;

test('모든 스테이지에서 켜지고(stages를 적으면 그 스테이지만), 덱 대결·무제한·일일 도전은 예전 그대로', () => {
  assert.ok(fight([...TANKS, ...DEAL, ...CHEER]).rb); assert.ok(fight([...TANKS, ...DEAL, ...CHEER], null, { stage: 'stage-6' }).rb);
  const one = structuredClone(D); one.config.gauntlet.roleBeats.stages = ['stage-4']; assert.equal(rolesOn({ stage: { id: 'stage-6' } }, one), false); assert.equal(rolesOn({ stage: { id: 'stage-4' } }, one), true);
  for (const k of ['duel', 'endless', 'daily']) assert.equal(rolesOn({ stage: { id: 'stage-4' }, [k]: true }, D), false);
  for (const { id } of D.stages) { assert.equal(rolesOn({ stage: { id } }, D), true, id + '에서도 켜짐'); assert.equal(restTo({ stage: { id } }, D), RB.rest); }
  assert.equal(rolesOn({ stage: { id: 'forest-1' }, tutorial: true }, D), false, '따라 하기에는 안 나옴');
});

test('내려찍기: 탱커가 받아 내면 노려진 친구는 안 다치고 적이 휘청', () => {
  const s = fight([...TANKS, ...DEAL, ...CHEER], 'smash'); until(s, cast); const c = s.rb.cast; assert.equal(c.kind, 'smash'); assert.ok(c.guard != null && c.guard !== c.uid);
  const ev = until(s, gone), hit = ev.find((e) => e.smash); assert.ok(hit); assert.equal(hit.cover, c.uid); assert.equal(G.styleOf(s.field.find((u) => u.uid === hit.uid)), 'bruiser'); assert.ok(hit.dmg > 0);
  const e = s.enemies.find((x) => x.eid === hit.eid); if (e?.hp > 0) assert.ok(e.stunLeft > 0 && e.markPct >= RB.smash.open);
});

test('내려찍기: 탱커가 없으면 뒤 친구가 크게 맞고 기절, 나머지도 다침', () => {
  const s = fight([...DEAL, ...CHEER, 'crow', 'monkey'], 'smash'); until(s, cast); assert.equal(s.rb.cast.guard, null); until(s, gone);
  assert.equal(s.rb.n.crush, 1); assert.ok(s.field.filter((u) => u.hp < u.maxHp * 0.85).length >= 4);
});

test('휩쓸기: 모두 다치고 상처가 남음 → 응원이 모두 채우며 상처를 지움. 응원이 없으면 상처가 끝까지 닳게 함', () => {
  const s = fight([...TANKS, ...DEAL, ...CHEER], 'wave'); until(s, cast); let ev = until(s, gone); const hit = ev.find((e) => e.type === 'rbHit'); assert.equal(hit.hits.length, 6); assert.ok(s.rb.wound);
  const before = s.field.reduce((a, u) => a + u.hp, 0); ev = until(s, (q) => !q.rb.wound, 5); assert.ok(ev.some((e) => e.type === 'rbGroup')); assert.ok(s.field.reduce((a, u) => a + u.hp, 0) > before);
  const n = fight([...TANKS, ...DEAL, 'crow'], 'wave'); until(n, cast); until(n, gone); const h = n.field.filter((u) => !u.down).map((u) => [u, u.hp / u.maxHp]); ev = until(n, (q) => !q.rb.wound, RB.wave.dur + 1); assert.ok(!ev.some((e) => e.type === 'rbGroup')); assert.ok(h.every(([u, f]) => u.hp / u.maxHp < f || u.down));
});

test('휩쓸기 한 번에 넉넉하던 친구는 안 쓰러짐(구해 줄 틈)', () => {
  for (const seed of [3, 7, 11, 19]) { const s = fight([...TANKS, ...DEAL, ...CHEER], 'wave', { seed }); until(s, cast); s.rb.cast.at = s.time; const high = s.field.filter((u) => u.hp / u.maxHp > RB.wave.hold[0] + 0.01).map((u) => u.uid); s.actGap = 1; G.tickGauntlet(s, D, 0.05); for (const id of high) assert.ok(s.field.find((u) => u.uid === id).hp > 0); }
});

test('힘 모으기: 정해진 만큼 때리면 끊기고, 못 끊으면 모두 다치고 적이 사나워짐', () => {
  const s = fight([...TANKS, ...DEAL, ...CHEER], 'charge'); until(s, cast); s.rb.cast.need = 1; const ev = until(s, gone); assert.ok(ev.some((e) => e.type === 'rbBreak')); assert.equal(s.rb.n.break, 1);
  const f = fight([...TANKS, ...DEAL, ...CHEER], 'charge'); until(f, cast); f.rb.cast.need = 1e9; const atk = new Map(f.enemies.map((e) => [e.eid, e.attack])); until(f, gone); assert.equal(f.rb.n.burst, 1); for (const e of f.enemies) if (e.hp > 0) assert.ok(e.attack > atk.get(e.eid) * 1.5);
});

test('끊는 힘은 딜러가 큼', () => assert.ok(RB.charge.by.skirm > 2 * RB.charge.by.bruiser && RB.charge.by.ranged > 2 * RB.charge.by.support));

test('누르기: 번쩍이는 친구만 되고 한 예고에 한 번', () => {
  const s = fight([...TANKS, ...DEAL, ...CHEER], 'smash'); until(s, cast); const g = s.rb.cast.guard; assert.deepEqual(roleTaps(s, D, G.styleOf).filter((t) => t.why === 'brace').map((t) => t.id), [g]);
  assert.equal(G.tapRole(s, D, 'u', s.rb.cast.uid).ok, false); assert.equal(G.tapRole(s, D, 'u', g).ok, true); assert.equal(G.tapRole(s, D, 'u', g).ok, false);
  const u = s.field.find((x) => !x.down && x.uid !== g); u.hp = u.maxHp * 0.2; assert.equal(G.tapRole(s, D, 'u', u.uid).why, 'cheer'); assert.ok(u.hp > u.maxHp * 0.6); assert.equal(s.rb.cheer, 1);
});

test('눌러 준 탱커는 덜 아픔', () => {
  const dmg = (tap) => { const s = fight([...TANKS, ...DEAL, ...CHEER], 'smash'); until(s, cast); if (tap) G.tapRole(s, D, 'u', s.rb.cast.guard); return until(s, gone).find((e) => e.smash).dmg; };
  assert.ok(dmg(true) < dmg(false) * 0.6);
});

test('같은 씨앗이면 결과가 같음', () => { const run = () => { const s = fight([...TANKS, ...DEAL, ...CHEER], null, { seed: 77 }); until(s, () => false, 60); return [s.time, s.field.map((u) => u.hp), s.rb?.n]; }; assert.deepEqual(run(), run()); });

test('휩쓸기 물결은 스테이지마다 제 색이 있고 다섯 단계로 밝아진다', () => {
  const src = readFileSync(new URL('../src/scenes/roleWave.js', import.meta.url), 'utf8'), lum = (h) => [1, 3, 5].reduce((a, i, k) => a + parseInt(h.slice(i, i + 2), 16) * [.3, .59, .11][k], 0);
  for (const { id } of D.stages) {
    const row = src.match(new RegExp(`'${id}': \\[([^\\]]*)\\]`))?.[1]; if (id === 'stage-4') { assert.equal(row, undefined, '모래는 원래 그림'); continue; }
    const R = row?.match(/#[0-9a-f]{6}/g); assert.equal(R?.length, 5, id); for (let i = 1; i < 5; i++) assert.ok(lum(R[i]) > lum(R[i - 1]) + 12, id + ' ' + i);
  }
});

test('역할 박자가 도는 싸움에서는 모험의 회복 덜기를 쓰지 않는다', () => {
  const src = readFileSync(new URL('../src/logic/gauntlet.js', import.meta.url), 'utf8');
  assert.match(src, /const fieldHeal = \(s,x\) => x\.uid != null && campaign\(s\) && !s\.special && !s\.rb/);
});
