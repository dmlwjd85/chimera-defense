import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Pacer, Budget, TIERS, bossesAhead, keepFxIds, smallMemory } from '../src/logic/stageLoad.js';
import META from '../src/scenes/bossFxMeta.js';
import HALF from '../src/scenes/bossFxHalf.js';
import PRO from '../src/scenes/pro/fxMeta.js';

const run = (p, ms, n) => { for (let i = 0; i < n; i++) p.push(ms); return p.tier; };
test('화면 관리: 부드러우면 이펙트를 줄이지 않고, 한 번 끊긴 것으로도 줄이지 않음', () => {
  const p = new Pacer(); assert.equal(run(p, 16.7, 600), 0); p.push(400); assert.equal(run(p, 16.7, 60), 0); assert.equal(run(new Pacer(), 8.3, 600), 0);
});
test('화면 관리: 버거우면 한 단계씩 줄이고, 넉넉해지면 천천히 되돌림', () => {
  const p = new Pacer(); assert.equal(run(p, 40, 30), 1); assert.equal(run(p, 40, 30), 2); assert.equal(run(p, 40, 300), 2);
  assert.equal(run(p, 16.7, 120), 2, '2초로는 안 돌아옴'); assert.equal(run(p, 16.7, 300), 1); assert.equal(run(p, 16.7, 400), 0);
});
test('화면 관리: 되돌리자마자 또 버거우면 다음에는 더 오래 기다림(깜빡이지 않게)', () => {
  const p = new Pacer(); run(p, 40, 30); run(p, 16.7, 400); assert.equal(p.tier, 0); run(p, 40, 30); assert.equal(p.tier, 1); assert.equal(p.wait, 12000);
});
test('화면 관리: 절전으로 30장에 묶인 기기는 버거운 것으로 보지 않음. 들쭉날쭉 느린 기기는 줄임', () => {
  const a = new Pacer(); for (let i = 0; i < 60; i++) a.calm(33.3); assert.equal(run(a, 33.3, 300), 0); assert.equal(run(a, 50, 30), 1);
  const b = new Pacer(); for (let i = 0; i < 60; i++) b.calm(i % 3 ? 17 : 45); assert.equal(run(b, 33.3, 30), 1);
});
test('화면 관리: 가벼운 화면으로 정해진 기기는 1단계 아래로 안 내려감', () => { assert.equal(run(new Pacer({ floor: 1 }), 16.7, 3000), 1); });

test('이펙트 예산: 처음 나오는 종류는 언제나 보이고, 되풀이만 줄어듦', () => {
  for (const tier of [0, 1, 2]) { const b = new Budget(); for (let i = 0; i < 40; i++) assert.ok(b.admit('종류' + i, 0.5, tier), `${tier}단계 ${i}번째 종류`); }
  const b = new Budget(), T = TIERS[2]; let n = 0; for (let i = 0; i < 30; i++) if (b.admit('먼지', 0.01, 2)) n++; assert.equal(n, T.copies); assert.equal(b.cut, 30 - T.copies);
  assert.ok(b.admit('먼지', 0.01, 2, true), '예고처럼 꼭 알아야 하는 것은 언제나');
});
test('이펙트 예산: 사라지면 자리가 다시 남. 다 사라지면 0', () => {
  const b = new Budget(); b.admit('가', 2, 2); b.admit('나', 0.3, 2); assert.equal(b.admit('가', 1, 2), false); b.free('가', 2); assert.ok(b.admit('나', 1, 2)); b.free('나', 1); b.free('나', 0.3); assert.equal(b.area, 0); assert.equal(b.live.size, 0);
});
test('이펙트 예산: 여유 있는 기기에서는 지금 있는 필살기를 하나도 안 줄임', () => { assert.ok(TIERS[0].area >= 9 && TIERS[0].copies >= 99 && TIERS[0].bits === 1); });

test('그림 창고: 세 교전 앞까지의 보스만', () => {
  const plan = [['a'], ['a'], ['mini', 'a'], ['a'], ['a'], ['boss', 'a']].map((ids) => ({ ids })), boss = (id) => id === 'mini' || id === 'boss';
  assert.deepEqual(bossesAhead(plan, 0, boss), ['mini']); assert.deepEqual(bossesAhead(plan, 1, boss), ['mini']); assert.deepEqual(bossesAhead(plan, 3, boss), ['boss']); assert.deepEqual(bossesAhead(plan.slice(0, 2), 0, boss), []); assert.deepEqual(bossesAhead(null, 0, boss), []);
});
test('반쪽 그림을 쓸 기기: 기억이 적거나, 크기를 알 수 없는 손가락 기기, 가벼운 화면', () => {
  assert.equal(smallMemory({ memory: 8, touch: true }), false); assert.equal(smallMemory({ memory: 4, touch: true }), true); assert.equal(smallMemory({ touch: true }), true); assert.equal(smallMemory({ touch: false }), false); assert.equal(smallMemory({ memory: 8, light: true }), true);
});

const size = (path) => { const b = readFileSync(new URL('../public/assets/' + path, import.meta.url)); if (b.toString('ascii', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  const k = b.toString('ascii', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
test('반쪽 그림: 이펙트마다 짝이 있고 칸 수와 크기가 맞음(이펙트를 바꿨으면 half.py를 다시 돌림)', () => {
  for (const [id, E] of Object.entries(META)) { const ult = id.startsWith('ult_'), H = ult ? PRO[id.slice(4)] : HALF[id]; assert.ok(H, id); const [w, h] = size(ult ? `pro/fx/${id.slice(4)}.webp` : `fx/bossart/m/${id}.webp`); assert.equal(w, 1024, id);
    for (const [k, m] of Object.entries(E)) { assert.ok(H[k], `${id}/${k}`); assert.equal(H[k][3].length, m[3].length, `${id}/${k} 장 수`); assert.deepEqual([H[k][0], H[k][1]], [m[0], m[1]], `${id}/${k} 칸`); for (const [x, y, a, b] of H[k][3]) assert.ok(x + a <= w && y + b <= h, `${id}/${k} 그림 밖`); } }
});
// 앞으로 이펙트를 더 화려하게 만들 때 지킬 크기. 넘으면 장 수를 줄이거나 칸을 줄임(늘리려면 docs/game.md 「화면 관리」의 잰 값부터 다시 재기)
test('이펙트 그림 한 장의 크기 한도: 동물 필살기 24MB · 보스 34MB, 가로세로 4096 이하', () => {
  for (const f of readdirSync(new URL('../public/assets/fx/bossart/', import.meta.url)).filter((q) => /\.(png|webp)$/.test(q))) { const [w, h] = size('fx/bossart/' + f), mb = w * h * 4 / 1e6; assert.ok(w <= 4096 && h <= 4096, `${f} ${w}×${h}`); assert.ok(mb <= (f.startsWith('ult_') ? 24 : 34), `${f} ${mb.toFixed(1)}MB`); }
});

test('정비 때 이펙트 그림을 치워도 데리고 있는 진키메라의 아우라는 남음', () => {
  const ters = (b) => (b === 'boss_wolf' ? ['ter_forest'] : []);
  assert.deepEqual(keepFxIds({ near: ['boss_wolf'], ters }), ['boss_wolf', 'ter_forest', 'boss_boar']);
  assert.deepEqual(keepFxIds({ near: [], ters, holy: ['crow', 'tiger'] }), ['boss_boar', 'true_crow', 'true_tiger']);
});
