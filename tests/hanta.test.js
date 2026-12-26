// 한타 전장 시험판(2026-12-26): 대치 → 돌격 → 보물
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadData } from './helpers.js';
import { createGauntlet, startEncounter, tickGauntlet, commandLeft, botPick, botRegroup, botArrange, styleOf } from '../src/logic/gauntlet.js';
import { hantaOn, gatherAt, hantaScore, rush, rushBlock, holdsBack, hantaCalm, hantaPace, hantaTaken, tickHanta, HANTA_FEET } from '../src/logic/hanta.js';
import META from '../src/scenes/hantaMeta.js';

const D = loadData(), H = D.config.gauntlet.hanta;
const fresh = (stage = 'stage-5', seed = 7, enc = 0) => { const s = createGauntlet(D, stage, seed, {}); s.enc = enc; startEncounter(s, D); return s; };
const go = (s, sec, stop) => { for (let i = 0; i < sec / 0.1 && s.phase === 'fight' && !stop?.(s); i++) tickGauntlet(s, D, 0.1); return s; };
const fight = (s) => go(s, 20, (x) => !x.charging && x.encTime > 0.3);

test('시험판은 정한 스테이지에서만 켜지고, 그 밖의 스테이지는 예전 그대로', () => {
  assert.deepEqual(H.stages, ['stage-5']); assert.ok(hantaOn(D.config.gauntlet, 'stage-5')); assert.ok(!hantaOn(D.config.gauntlet, 'stage-4'));
  const a = fresh(), b = fresh('stage-4'); assert.ok(a.hanta && !a.fronts, '길 셋이 없음'); assert.ok(!b.hanta && b.fronts, '길 셋이 그대로');
  assert.equal(commandLeft(a, D), 0, '표적 찍기 대신 돌격'); assert.ok(commandLeft(b, D) > 0);
  assert.equal(createGauntlet({ ...D, config: { ...D.config, gauntlet: { ...D.config.gauntlet, hanta: { ...H, on: false } } } }, 'stage-5', 7, {}).hanta ?? null, null);
});

test('적은 보물 곁으로 모였다가 흩어짐: 쉬는 때·모인 때가 번갈아 옴', () => {
  const G = H.gather, v = Array.from({ length: 460 }, (_, i) => gatherAt(i * 0.02, G)); assert.ok(v.some((x) => x === 0) && v.some((x) => x === 1)); for (let i = 1; i < v.length; i++) assert.ok(Math.abs(v[i] - v[i - 1]) < 0.12, '뚝 끊기지 않음');
  const share = v.filter((x) => x > 0.6).length / v.length; assert.ok(share > 0.2 && share < 0.6, `모인 시간 ${share}`);
});

test('대치 중에는 근접 딜러가 옆에서 기다리고 서로 떠보기만 함', () => {
  const s = fight(fresh()); assert.equal(s.hanta.beat, 'face'); assert.equal(hantaCalm(s), H.calm);
  s.hanta.solo = { u: false, e: false }; assert.ok(holdsBack(s, { uid: 1 }, 'skirm') && holdsBack(s, { eid: 1 }, 'skirm') && !holdsBack(s, { uid: 1 }, 'bruiser') && !holdsBack(s, { uid: 1 }, 'ranged'));
  for (const x of [...s.field, ...s.enemies]) { assert.ok(!x.diveMark); assert.ok(!x.pinnedBy); }
});

test('돌격은 좋은 때가 겹칠수록 세고, 때가 아니면 되레 맞음', () => {
  const at = (n) => { const s = fight(fresh('stage-5', 7, 3)), h = s.hanta; h.gather = n >= 1 ? 1 : 0; h.slamT = n >= 2 ? s.time + 9 : 0; s.encTime = 1; s.clashes = [{ uid: s.field[0].uid, eid: s.enemies[0].eid, push: n >= 3 ? 0.5 : 0, helpers: [] }]; for (const e of s.enemies) e.stunLeft = 0;
    assert.equal(hantaScore(s), n); const r = rush(s); assert.ok(r.ok); assert.equal(r.q, n); return s; };
  const S = [0, 1, 2, 3].map(at), stun = S.map((s) => Math.max(...s.enemies.map((e) => e.stunLeft))), buff = S.map((s) => s.allyBuffs.filter((b) => b.stat === 'dmg').reduce((a, b) => Math.max(a, b.percent), 0));
  assert.ok(stun[0] === 0 && stun[1] < stun[2] && stun[2] < stun[3], String(stun)); assert.ok(buff[1] < buff[2] && buff[2] < buff[3], String(buff));
  assert.ok(hantaTaken(S[0]) > 1 && hantaTaken(S[1]) === 1); assert.ok(S[3].hanta.grab > S[1].hanta.grab); for (const s of S) assert.equal(s.hanta.beat, 'clash');
});

test('돌격은 쓰고 나면 숨을 고른 뒤 다시', () => {
  const s = fight(fresh('stage-5', 7, 3)); assert.ok(rush(s).ok); assert.equal(rushBlock(s), 'wait'); assert.equal(rush(s).ok, false); assert.ok(Math.abs(s.hanta.readyAt - s.time - H.rush.again) < 1e-9);
  const old = fight(fresh('stage-5', 7, 3)); old.hanta.gate = null; rush(old); assert.equal(old.hanta.readyAt, Infinity, '문 싸움을 끄면 졸개전은 한 번');
  const b = fight(fresh('stage-5', 7, createGauntlet(D, 'stage-5', 7, {}).plan.length - 1)); assert.ok(b.enemies.some((e) => e.boss)); assert.ok(rush(b).ok); assert.ok(Math.abs(b.hanta.readyAt - b.time - H.rush.again) < 1e-9);
  b.time = b.hanta.readyAt; b.events.length = 0; tickHanta(b, 0.1, styleOf); assert.equal(rushBlock(b), null); assert.ok(b.events.some((e) => e.type === 'rushReady'));
});

test('좋은 때의 돌격은 보스 결계를 한 겹 깸', () => {
  const s = fight(fresh()); s.hanta.gather = 1; s.hanta.slamT = s.time + 5; s.ward = { eid: s.enemies[0].eid, left: 2 }; rush(s); assert.equal(s.ward.left, 1); assert.ok(s.events.some((e) => e.type === 'wardHit' && e.left === 1));
});

test('마냥 기다리면 적이 먼저 덮침', () => {
  const s = fresh(), ev = []; go(s, H.wait + 14, (x) => { ev.push(...x.events); x.events.length = 0; return x.hanta.beat === 'clash'; }); assert.equal(s.hanta.first, 'e'); assert.ok(s.encTime >= H.wait - 0.2); assert.ok(s.hanta.grab < 0); assert.equal(rushBlock(s), null, '늦게라도 돌격할 수 있음');
});

test('보물: 앞선 쪽이 차지하고 진 쪽은 발이 얼어 느려짐, 교전마다 한 번', () => {
  const s = fight(fresh('stage-5', 7, 3)); rush(s); s.events.length = 0; s.hanta.grab = 1; tickHanta(s, 0, styleOf); assert.equal(s.hanta.owner, 'u'); assert.equal(s.events.filter((e) => e.type === 'prize').length, 1);
  const foe = s.enemies.find((e) => e.hp > 0 && !e.boss); assert.ok(hantaPace(s, foe) < 1 && hantaPace(s, s.field[0]) === 1 && foe.stunLeft > 0); s.time += H.prize.dur + 0.01; assert.equal(hantaPace(s, foe), 1); s.hanta.grab = -1; tickHanta(s, 0, styleOf); assert.equal(s.hanta.owner, 'u', '한 번 정해지면 그대로');
});

test('한 판을 끝까지: 길 싸움 표시 없이 멈추지 않고 끝남', () => {
  for (const seed of [3, 11]) {
    const s = createGauntlet(D, 'stage-5', seed, {}), seen = new Set(); s.cheerBot = true; let n = 0; startEncounter(s, D);
    while (s.phase !== 'ended' && n++ < 40) { go(s, 120, (x) => { for (const e of x.events) seen.add(e.type); x.events.length = 0; for (const u of [...x.field, ...x.enemies]) assert.ok(!u.suppressed); if (x.hanta && !rushBlock(x) && hantaScore(x) >= 1) rush(x); return false; }); assert.notEqual(s.phase, 'fight', '교전이 끝나야 함'); if (s.phase !== 'regroup') break; if (s.offer && !s.offer.taken) botPick(s, D); botRegroup(s, D); botArrange(s, D, 'smart'); startEncounter(s, D); }
    assert.ok(seen.has('rush')); assert.ok(!seen.has('rout') && !seen.has('suppress'));
  }
});

test('그림: 배경·보물 파일이 있고 바닥 자리와 맞음', () => {
  for (const id of H.stages) { assert.ok(META[id]); for (const f of [`bg-${id}.webp`, `m/bg-${id}.webp`, `${id}.webp`]) assert.ok(fs.statSync(new URL(`../public/assets/hanta/${f}`, import.meta.url)).size > 2000, f); }
  assert.ok(HANTA_FEET.min < HANTA_FEET.top && HANTA_FEET.top < HANTA_FEET.prize && HANTA_FEET.prize < HANTA_FEET.mid && HANTA_FEET.mid < HANTA_FEET.bot && HANTA_FEET.bot <= HANTA_FEET.max);
});
