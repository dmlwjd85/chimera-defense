// 보스의 압도적인 힘(src/logic/bossAwe.js · config.gauntlet.awe) 검사. 그림뿐이라 규칙은 다른 시험이 지킴
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ENTER, FALL, enterBeat, fallBeat, ashOrder, stepAsh, worldTint, moodOf, dice, crackPaths, stepChunk, spill, quakeOf, flinch } from '../src/logic/bossAwe.js';
import META from '../src/scenes/bossAweMeta.js';
const read = (p) => JSON.parse(fs.readFileSync(new URL('../public/' + p, import.meta.url), 'utf8')), has = (p) => fs.existsSync(new URL('../public/' + p, import.meta.url));
const config = read('data/config.json'), AWE = config.gauntlet.awe, BOSSES = Object.keys(AWE.bosses).filter((k) => k !== 'base'), rgb = (c) => [c >> 16, (c >> 8) & 255, c & 255], sum = (c) => rgb(c).reduce((a, b) => a + b, 0);

test('보스마다 값이 있고, 포효·내려찍기·쓰러짐 동작이 세 가지 몸집 그림에 모두 있음', () => {
  const plan = new Set(Object.keys(META)); assert.equal(plan.size, 13); for (const id of [...plan, 'miniboss']) assert.ok(AWE.bosses[id], id + ' 값');
  for (const id of BOSSES) {
    const b = AWE.bosses[id]; assert.ok(b.line.length >= 4 && b.line.length <= 16, id + ' 한마디'); assert.match(b.glow, /^#[0-9a-f]{6}$/); assert.ok(['ice', 'rock', 'soil', 'ember', 'grave', 'violet'].includes(b.ground), id);
    for (const v of b.world) assert.ok(v >= 0.4 && v <= 0.9, id + ' 세상 색'); assert.ok(b.world.reduce((a, c) => a + c, 0) / 3 < 0.74, id + ' 어두워져야 보스가 도드라짐');
    for (const t of ['', '_t1', '_t2']) { const s = JSON.stringify(read(`data/dotm/en_${id}${t}.dot.json`)); for (const c of ['bm_' + b.roar, 'bm_' + b.land, 'down']) assert.ok(s.includes(`"${c}"`), `${id}${t} ${c}`); }
  }
});
test('하늘의 얼굴: 보스 열셋의 그림이 있고 눈이 그림 안에 있음', () => { for (const [id, M] of Object.entries(META)) { assert.ok(has(`assets/fx/awe/${id}.webp`), id); assert.ok(M[2] > 0.2 && M[2] < 0.8 && M[3] > 0.2 && M[3] < 0.8, id); assert.ok(M[0] * 2 <= 1024 && M[1] <= 512, id + ' 그림이 큼'); } });
test('소리: 쿵·기 모으기·포효·부서짐 파일이 있음', () => { const S = read('data/sfx.json'), all = JSON.stringify(S); for (const k of ['aweBoom', 'aweRise', 'aweRoar', 'aweAsh']) { const m = all.match(new RegExp(`"${k}":\\{"files":\\[([^\\]]+)`)); assert.ok(m, k); for (const f of m[1].split(',')) assert.ok(has('assets/sfx/' + JSON.parse(f) + '.ogg'), f); } });

test('등장: 눈 → 쿵 → 쿵 → 내려찍기 → 포효 → 이름 순서로 나오고, 자리는 뒤로 물러나지 않음', () => {
  const E = ENTER, order = [E.eyes, ...E.thud, E.leap[0], E.land, E.roar, E.title, E.fill, E.hush, E.T]; for (let i = 1; i < order.length; i++) if (i !== 8) assert.ok(order[i] > order[i - 1], i + '번째'); assert.equal(E.leap[1], E.land); assert.ok(E.T <= 3.6, '너무 길지 않게');
  let last = -1; for (let t = 0; t <= E.T; t += 1 / 60) { const b = enterBeat(t); assert.ok(b.path >= last - 1e-9 && b.path <= 1 + 1e-9, 't ' + t); last = b.path; for (const k of ['bars', 'dark', 'run', 'eyes', 'face', 'seen', 'roar', 'brace', 'away', 'fill']) assert.ok(b[k] >= 0 && b[k] <= 1.0001, `${k} ${t}`); assert.ok(b.grow >= 0.8 && b.grow <= 1.0001); assert.equal(b.shade, t < E.land); }
  const end = enterBeat(E.T); assert.ok(end.bars < 0.001 && end.path > 0.999 && end.fill > 0.999 && end.face < 0.001 && end.grow > 0.999, '끝나면 모두 제자리');
});
test('마지막: 쿵 소리 뒤에 부서지기 시작하고, 다 부서질 무렵 문이 무너지고 친구들이 기뻐함', () => {
  const F = FALL; assert.ok(F.thud < F.ash[0] && F.ash[0] < F.gate && F.gate < F.T && F.cheer < F.ash[1] && F.ash[1] < F.T); let a = 0, d = 1; for (let t = 0; t <= F.T; t += 1 / 60) { const b = fallBeat(t); assert.ok(b.ash >= a - 1e-9); a = b.ash; assert.ok(b.dark <= d + 1e-9); d = b.dark; }
  const e = fallBeat(F.T); assert.ok(e.bars < 0.001 && e.ash === 1 && e.dark < 0.001);
  for (let i = 0; i < 40; i++) { const x = (i % 7) / 7, y = i / 40, n = ((i * 37) % 40) / 40, o = ashOrder(x, y, n); assert.ok(o >= 0 && o <= 1); } assert.ok(ashOrder(0.5, 0, 0.5) < ashOrder(0.5, 1, 0.5), '위에서부터');
  const q = { x: 700, y: 400, vx: 20, vy: -120, age: 0, life: 1.3 }; let n = 0; while (stepAsh(q, 1 / 60, 1092, 380) && n < 200) n++; assert.ok(n < 90 && Math.hypot(q.x - 1092, q.y - 380) < 90, '차원문으로 빨려 듦');
});
test('세상의 색: 보스가 있으면 어둡고, 단계가 오를수록 짙고, 번쩍하면 밝아짐', () => {
  assert.equal(worldTint([0.5, 0.5, 0.7], 0), 0xffffff); const m = [0.47, 0.54, 0.76]; let last = 999; for (const p of [1, 2, 3]) { const c = sum(worldTint(m, moodOf(p))); assert.ok(c < last); last = c; } assert.ok(sum(worldTint(m, moodOf(1, 1))) < sum(worldTint(m, moodOf(3)))); assert.ok(sum(worldTint(m, 0.6, 1, 1)) > sum(worldTint(m, 0.6))); assert.ok(moodOf(9, 1) <= 0.98);
});
test('갈라진 금: 되풀이해도 같고, 정한 원 안에 납작하게 눕고, 끝으로 갈수록 가늚', () => {
  const a = crackPaths(3), b = crackPaths(3); assert.deepEqual(a, b); assert.notDeepEqual(a, crackPaths(4)); assert.ok(a.length >= 9); for (const P of a) { for (const [x, y, w] of P) { assert.ok(Math.abs(x) < 1.35 && Math.abs(y) < 0.62, `${x},${y}`); assert.ok(w > 0 && w <= 1); } assert.ok(P[P.length - 1][2] < P[0][2]); }
});
test('조각: 떨어져 한 번 튀고 멈추며, 때가 되면 사라짐', () => {
  const r = dice(9), L = spill(r, 600, 400, 1.2, -1); assert.ok(L.length >= 10 && L.length <= 24); assert.ok(L.reduce((n, q) => n + q.vx, 0) / L.length < 0, '치우친 쪽으로'); for (const q of L) { let n = 0; while (stepChunk(q, 1 / 60) && n < 600) { n++; assert.ok(q.z >= 0); } assert.ok(n < 300, '사라짐'); }
});
test('한 방의 세기: 셀수록 크게 흔들리되 멀미 나지 않을 만큼, 작은 매에는 끄떡없음', () => {
  let last = [0, 0, 0, 0]; for (const p of [0.2, 0.5, 0.9, 1.35]) { const q = quakeOf(p); q.forEach((v, i) => assert.ok(v >= last[i])); last = q; } assert.ok(last[1] < 0.02 && last[0] <= 520);
  assert.equal(flinch('basic', 0.01), 0); assert.equal(flinch('ult', 0), 1); assert.ok(flinch('skill', 0) > flinch('heavy', 0));
});
test('몸집 배율은 그림에만: 규칙 쪽 파일은 이 값을 모름', () => { for (const f of ['gauntlet', 'siege', 'combat', 'terrain']) { const p = new URL(`../src/logic/${f}.js`, import.meta.url); if (fs.existsSync(p)) assert.ok(!/bossAwe|\.awe\b/.test(fs.readFileSync(p, 'utf8')), f); } for (const z of Object.values(AWE.size)) assert.ok(z >= 1 && z <= 1.5); });
