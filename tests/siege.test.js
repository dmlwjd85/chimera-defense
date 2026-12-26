// 성문 대 차원문(2026-12-26): 먼저 깨지는 쪽이 짐 · 추가 병력 · 싸우며 출동과 교체
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadData } from './helpers.js';
import { createGauntlet, startEncounter, tickGauntlet, swapBench, sneakOut, botPick, botRegroup, botArrange, moveAnimal, styleOf } from '../src/logic/gauntlet.js';
import { siegeOn, sieging, hitGate, swapBlock, swapTarget, gateFrac, ready, siegeEnd, surging, atGate, sneaking, sneakBlock, sneakPick, spotSneak, inSight } from '../src/logic/siege.js';
import { rush, rushBlock } from '../src/logic/hanta.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import META from '../src/scenes/siegeMeta.js';

const D = loadData(), S = D.config.gauntlet.hanta.siege;
const run = (enc = 4, bench = 2, seed = 7) => { const s = createGauntlet(D, 'stage-5', seed, { startUnits: 3 }); s.enc = enc; for (let i = 0; i < bench; i++) { const src = s.field[i % s.field.length]; s.bench[i] = { ...structuredClone({ ...src, stats: undefined }), stats: src.stats, uid: 900 + i, seat: null }; } startEncounter(s, D); return s; };
const go = (s, sec, stop) => { for (let i = 0; i < sec / 0.1 && s.phase === 'fight' && !stop?.(s); i++) tickGauntlet(s, D, 0.1); return s; };
const fight = (s) => { go(s, 20, (x) => !x.charging); s.hanta.beat = 'clash'; s.events.length = 0; return s; };
const wipe = (s) => { for (const e of s.enemies) e.hp = 0; };

test('5스테이지 교전은 두 문의 체력으로 시작하고, 적 몇은 안에서 기다림', () => {
  const s = run(6); assert.ok(siegeOn(s)); assert.equal(gateFrac(s, 'u'), 1); assert.equal(gateFrac(s, 'e'), 1); assert.equal(s.hanta.line, 0);
  assert.equal(s.enemies.length + s.hanta.hold.length, s.plan[6].ids.length, '전체 수는 그대로'); assert.ok(s.hanta.hold.length > 0 && s.enemies.length >= 2);
  for (const e of s.hanta.hold) assert.ok(!s.eSeats.includes(e.eid)); const o = createGauntlet(D, 'stage-4', 7, {}); startEncounter(o, D); assert.ok(!siegeOn(o));
});

test('적을 다 물리쳐도 끝이 아니라 차원문으로 몰려가 침 → 깨면 이김', () => {
  const s = fight(run()); s.hanta.waves = []; wipe(s); tickGauntlet(s, D, 0.05); assert.equal(s.phase, 'fight'); const ev = [];
  go(s, 60, (x) => { ev.push(...x.events); x.events.length = 0; return false; }); assert.notEqual(s.phase, 'fight'); assert.equal(s.lastWin, true); const hits = ev.filter((e) => e.type === 'gateHit'); assert.ok(hits.length > 2 && hits.every((e) => e.side === 'e')); assert.deepEqual(ev.filter((e) => e.type === 'gateCrack').map((e) => e.stage), [1, 2]);
});

test('우리 편이 모두 쓰러지면 적이 성문을 치고, 깨지면 짐', () => {
  const s = fight(run(4, 0)); s.bench.fill(null); for (const u of s.field) { u.hp = 0; u.down = true; u.downAt = s.time; } const ev = []; go(s, 60, (x) => { ev.push(...x.events); x.events.length = 0; return false; });
  assert.ok(ev.some((e) => e.type === 'gateHit' && e.side === 'u')); assert.equal(s.lastWin, false); assert.equal(s.why.key === 'gate' || !!s.why.why, true); assert.equal(s.life, 1);
});

test('막을 적이 남아 있으면 남는 수만큼만 문을 침', () => {
  const s = fight(run()); s.hanta.line = 1; s.clashes = []; for (const e of s.enemies.slice(2)) e.hp = 0; s.enemies = s.enemies.slice(0, 2); s.hanta.pickAt = -9; s.hanta.waves = []; tickGauntlet(s, D, 0.05); assert.ok(atGate(s, 'u')); assert.ok(s.hanta.siegers.u.size <= s.field.length - 2);
  s.hanta.beat = 'face'; s.hanta.pickAt = -9; tickGauntlet(s, D, 0.05); assert.equal(s.hanta.siegers.u.size, 0, '대치 중에는 안 침');
});

test('차원문이 깎이면 추가 병력이 몰려나오고, 돌격하면 기세가 꺾임', () => {
  const s = fight(run(6)), n0 = s.hanta.hold.length; wipe(s); s.hanta.line = 1; s.hanta.gate.e.hp = s.hanta.gate.e.max * (s.hanta.waves[0].at - 0.01); s.events.length = 0; tickGauntlet(s, D, 0.05);
  const w = s.events.find((e) => e.type === 'wave'); assert.ok(w); assert.equal(w.eids.length, n0); assert.equal(s.enemies.filter((e) => e.hp > 0).length, n0); assert.ok(s.hanta.line <= S.line.knock); assert.ok(surging(s)); const seats = s.enemies.filter((e) => e.hp > 0).map((e) => e.seat); assert.equal(new Set(seats).size, seats.length);
  s.time += S.wake + 0.01; s.hanta.ready = true; assert.equal(rushBlock(s), null); rush(s); assert.ok(!surging(s));
});

test('쓰러지면 후퇴하고 대기열에서 바로 출동', () => {
  const s = fight(run()), out = s.field[0], seat = out.seat; out.hp = 0; out.down = true; out.downAt = s.time; s.skillRevives = 9; const ev = []; go(s, S.retreat + 0.4, (x) => { ev.push(...x.events); x.events.length = 0; return false; });
  const e = ev.find((x) => x.type === 'sortie'); assert.ok(e && e.auto && e.fell && e.out === out.uid); assert.ok(!s.field.includes(out) && s.bench.includes(out)); assert.equal(s.seats[seat], e.uid); assert.ok(!ready(out), '쓰러진 친구는 이번 교전에 다시 못 나감'); const inn = s.field.find((u) => u.uid === e.uid); assert.equal(inn.seat, seat); assert.ok(inn.hp > 0);
});

test('대기열을 누르면 가장 지친 친구와 교체, 잠깐 쉬었다가 다시', () => {
  const s = fight(run()); for (const u of s.field) u.hp = u.maxHp; assert.equal(swapBlock(s, 0), 'none'); assert.equal(swapBlock(s, 2) ?? 'empty', 'empty'); const weak = s.field[1]; weak.hp = weak.maxHp * 0.2; assert.equal(swapTarget(s), weak);
  const r = swapBench(s, D, 0); assert.ok(r.ok); assert.equal(r.out, weak.uid); assert.equal(s.bench[0], weak); assert.equal(swapBlock(s, 1), s.field.some((u) => u.hp < u.maxHp) ? 'cd' : 'cd'); const hp = weak.hp; go(s, 2); assert.ok(weak.hp > hp, '대기열에서 조금씩 회복'); assert.ok(ready(weak), '교체된 친구는 다시 나올 수 있음');
  assert.equal(moveAnimal(s, D, { where: 'bench', index: 0 }, { where: 'seat', index: 0 }).ok, false, '정비 규칙은 그대로');
});

test('교전이 끝나면 처음 자리로 돌아오고, 쓰러졌던 친구는 부상', () => {
  const s = fight(run()), roster = s.field.map((u) => [u.uid, u.seat]), bench = s.bench.map((u) => u?.uid ?? null), hurt = s.field[0]; hurt.hp = 0; hurt.down = true; hurt.downAt = s.time; s.skillRevives = 9; go(s, S.retreat + 0.3); assert.ok(s.bench.includes(hurt));
  s.hanta.waves = []; wipe(s); s.hanta.gate.e.hp = 0; tickGauntlet(s, D, 0.05); assert.equal(s.phase, 'regroup'); const uidNow = (uid) => s.field.concat(s.bench).find((u) => u?.uid === uid); for (const [uid, seat] of roster) if (uidNow(uid)) assert.equal(s.seats[seat], uid); assert.ok(uidNow(hurt.uid).resting && uidNow(hurt.uid).injured > 0); assert.equal(s.bench.filter(Boolean).length, bench.filter((x) => x != null).length); assert.equal(new Set(s.field.map((u) => u.uid)).size, s.field.length);
});

test('보스가 쓰러지면 차원문도 무너짐 · 보스가 있는 동안은 문을 못 침', () => {
  const N = createGauntlet(D, 'stage-5', 7, {}).plan.length - 1, s = fight(run(N)); assert.ok(s.hanta.bossEid != null); s.hanta.line = 1; s.hanta.pickAt = -9; tickGauntlet(s, D, 0.05); assert.equal(s.hanta.siegers.u.size, 0); s.ward = null; s.enemies.find((e) => e.eid === s.hanta.bossEid).hp = 0; assert.equal(siegeEnd(s), true); assert.equal(s.hanta.gate.e.hp, 0);
});

test('시간이 다 되면 문이 더 남은 쪽이 이김', () => {
  const s = fight(run()); s.encTime = S.limit; s.hanta.gate.u.hp *= 0.5; assert.equal(siegeEnd(s), false); s.hanta.gate.e.hp *= 0.2; assert.equal(siegeEnd(s), true); const x = s.field[0], b = s.hanta.gate.e.hp; hitGate(s, x, 10, styleOf(x)); assert.ok(s.hanta.gate.e.hp < b); assert.equal(sieging(s, { uid: -5 }), false);
});

test('판을 저장했다가 이어 해도 다음 교전이 그대로 시작됨', () => {
  const s = createGauntlet(D, 'stage-5', 11, {}); s.cheerBot = true; startEncounter(s, D); go(s, 200, (x) => { x.events.length = 0; return false; }); if (s.phase !== 'regroup') return; if (s.offer && !s.offer.taken) botPick(s, D); botRegroup(s, D); botArrange(s, D, 'smart');
  const r = restoreRun(snapshotRun(s), D); assert.ok(r); startEncounter(r, D); assert.ok(siegeOn(r) && r.hanta.siegers.u instanceof Set); go(r, 5); assert.ok(r.encTime > 1);
});

test('깨지는 문 그림: 두 문 네 단계', () => {
  const M = META['stage-5']; for (const k of ['u', 'e']) { assert.equal(M[k].f.length, 4); assert.equal(M[k].at.length, 2); } assert.ok(fs.statSync(new URL('../public/assets/hanta/gates-stage-5.webp', import.meta.url)).size > 10000);
});

// ---- 빈집털이(2026-12-26 "한타 중에 몰래 성을 치는 빈집털이 전략도 만들어줘. 당할 수도 있게")
const K = S.sneak, mk = (enc = 8) => { const s = fight(run(enc, 0)); s.rng = () => 0.999; for (const u of s.field) u.hp = u.maxHp = u.maxHp * 9; for (const e of s.enemies) e.hp = e.maxHp = e.maxHp * 9; s.hanta.sneakAt = { u: 0, e: 1e9 }; s.hanta.waves = []; return s; };
const collect = (s, sec, stop) => { const ev = []; go(s, sec, (x) => { ev.push(...x.events); x.events.length = 0; return stop?.(x); }); return ev; };

test('빈집털이: 날쌘 친구가 몰래 가서 차원문을 치고 돌아옴, 그동안 적은 못 노림', () => {
  const s = mk(); s.clashes = []; const x = sneakPick(s, 'u', styleOf); assert.ok(x, '보낼 친구가 있음'); assert.notEqual(styleOf(x), 'bruiser');
  const r = sneakOut(s); assert.equal(r.ok, true); assert.equal(r.uid, x.uid); assert.ok(sneaking(s, x)); assert.ok(!inSight(s, s.field).includes(x)); assert.equal(sneakBlock(s, styleOf), 'going');
  const ev = collect(s, K.go + K.gap * (K.hits + 2) + K.back + 1); const hits = ev.filter((e) => e.type === 'gateHit' && e.sneak); assert.equal(hits.length, K.hits); assert.ok(hits.every((e) => e.side === 'e' && e.uid === x.uid));
  assert.ok(ev.some((e) => e.type === 'sneakIn') && ev.some((e) => e.type === 'sneakBack')); assert.ok(gateFrac(s, 'e') < 1); assert.ok(!sneaking(s, x)); assert.equal(sneakBlock(s, styleOf), 'cd');
});

test('빈집털이: 들키면 한 대 맞고 돌아옴 · 돌격 직후에는 안 들킴', () => {
  const s = mk(); s.clashes = []; sneakOut(s); const x = s.field.find((u) => sneaking(s, u)), was = x.hp; s.rng = () => 0; let ev = collect(s, 1); if (!ev.some((e) => e.type === 'sneakSeen')) ev = ev.concat(collect(s, 3));
  assert.ok(ev.some((e) => e.type === 'sneakSeen' && e.side === 'u')); assert.ok(x.hp < was);
  const t = mk(); t.clashes = []; t.hanta.at = t.time; t.hanta.q = 3; sneakOut(t); t.rng = () => 0; assert.ok(!collect(t, t.hanta.H.rush.dur * 0.6).some((e) => e.type === 'sneakSeen' && e.side === 'u' && e.how === 'seen'));
});

test('빈집털이: 적도 몰래 와서 성문을 침 · 누르면 잡힘', () => {
  const s = mk(); s.clashes = []; s.hanta.sneakAt.e = 0; let ev = collect(s, 20, (x) => x.hanta.sneak.e?.phase === 'hit'); assert.ok(ev.some((e) => e.type === 'sneak' && e.side === 'e')); ev = collect(s, K.gap * (K.hits + 1), (x) => x.hanta.sneak.e?.phase !== 'hit');
  assert.ok(gateFrac(s, 'u') < 1, '못 잡으면 성문이 깎임');
  const t = mk(); t.clashes = []; t.hanta.sneakAt.e = 0; collect(t, 20, (x) => !!x.hanta.sneak.e); const foe = t.enemies.find((e) => sneaking(t, e)), was = foe.hp; assert.equal(spotSneak(t).ok, true); assert.ok(foe.hp < was); assert.equal(t.hanta.sneak.e.phase, 'back'); assert.equal(spotSneak(t).ok, false); assert.equal(gateFrac(t, 'u'), 1);
});

test('빈집털이: 대치 중·보스전에는 못 보냄, 몰래 가는 적은 돌격에 안 맞음', () => {
  const s = go(run(8, 0), 20, (x) => !x.charging); assert.equal(sneakBlock(s, styleOf), 'face'); const b = fight(run(11, 0)); assert.equal(sneakBlock(b, styleOf), 'boss');
  const t = mk(); t.clashes = []; t.hanta.sneakAt.e = 0; collect(t, 20, (x) => !!x.hanta.sneak.e); const foe = t.enemies.find((e) => sneaking(t, e)), was = foe.hp; t.hanta.ready = true; t.hanta.readyAt = 0; assert.ok(rush(t)); assert.equal(foe.hp, was);
});
