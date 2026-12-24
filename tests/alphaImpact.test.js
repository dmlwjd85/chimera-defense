import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { alphaPlan, alphaClip, softStrike, ALPHA_FX, BIG_GAP } from '../src/logic/alphaImpact.js';
import { footwork } from '../src/scenes/frontline.js';
import { DotInstance } from '../src/rig/DotInstance.js';
const dir = new URL('../public/data/dotm/', import.meta.url);
const sheet = (k) => JSON.parse(readFileSync(new URL(k + '.dot.json', dir)));

test('우두머리 표시가 없는 공격은 예전 연출 그대로', () => {
  assert.equal(alphaPlan(null), null);
  assert.equal(softStrike(undefined), undefined);
  assert.equal(alphaClip(new DotInstance(sheet('bear'), { stage: 'young' }), 'attack'), null);
});
test('셀수록·무거울수록 크고, 상한을 넘지 않음', () => {
  const a1 = alphaPlan({ fx: 'claw', power: 1, weight: 1 }), a2 = alphaPlan({ fx: 'bite', power: 1.45, weight: 1 }), light = alphaPlan({ fx: 'peck', power: 1, weight: 0.65 });
  assert.ok(a2.size > a1.size && a2.freeze > a1.freeze && a2.knock > a1.knock);
  assert.ok(light.freeze < a1.freeze && light.size < a1.size);
  const max = alphaPlan({ fx: 'horn', power: 3, weight: 2 }, { kill: true, heavy: true });
  assert.ok(max.freeze <= 170 && max.shake[1] <= 0.0062 && max.size <= 130 && max.knock <= 78);
});
test('화면 어둡게·집중선은 자주 겹치지 않음(번쩍임 줄이기)', () => {
  const p = { fx: 'bite', power: 1.45, weight: 1.15 };
  assert.ok(alphaPlan(p, { since: BIG_GAP }).dim > 0);
  const again = alphaPlan(p, { since: BIG_GAP - 1 });
  assert.equal(again.dim, 0); assert.equal(again.rays, false);
});
test('우두머리 동작이 든 시트: 때리는 장이 하나, 0.2~0.52초 사이에 닿고 이펙트 모양이 정해져 있음', () => {
  let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.dot.json'))) for (const [st, set] of Object.entries(JSON.parse(readFileSync(new URL(f, dir))).sets)) for (const [name, c] of Object.entries(set)) {
    if (!c?.alpha) continue;
    n++;
    assert.ok(ALPHA_FX.includes(c.alpha.fx), `${f} ${st} ${name}`);
    const hit = c.events.find((e) => e[1] === 'hit')[0];
    assert.ok(hit >= 0.2 && hit <= 0.52, `${f} ${st} ${name} ${hit}`);
    assert.ok(c.frames.length >= 10 && c.hold.frame === c.durs.reduce((k, d, i) => (c.durs.slice(0, i).reduce((a, b) => a + b, 0) < hit - 1e-9 ? i : k), 0), `${f} ${name} 때리는 장 = 멈추는 장`);
  }
  assert.ok(n >= 3);
});
test('성체 호랑이: 장 수가 늘어도 빠르기는 비슷하고, 한 장이 화면 갱신(1/60초)의 정수배라 박자가 고름', () => {
  const a = sheet('tiger').sets.adult, sum = (c) => c.durs.reduce((x, y) => x + y, 0);
  assert.equal(a.idle.frames.length, 16); assert.equal(a.move.frames.length, 16); assert.ok(a.move.steady);
  for (const [k, t] of [['idle', 1.33], ['move', 0.8], ['hit', 0.28], ['down', 0.83]]) {
    assert.ok(Math.abs(sum(a[k]) / t - 1) < 0.2, k);
    for (const d of a[k].durs) assert.ok(Math.abs(d * 60 - Math.round(d * 60)) < 0.01 && d * 60 > 1.9, `${k} ${d}`);
  }
});
test('이어 그린 걷기는 코드의 통통 튀기를 줄임(두 번 튀면 드르륵거림)', () => {
  const run = (steady) => { const v = { uid: 1, walking: true, c: { x: 0, y: 0 }, rig: { inst: { anims: { move: { steady } } } } }, body = {}; let top = 0; for (let i = 0; i < 60; i++) { v.c.x += 3; footwork(v, body, 30, 1 / 60, true); top = Math.max(top, 30 - body.y); } return top; };
  assert.ok(run(true) < run(false) * 0.3 && run(false) > 3);
});
test('이어 그린 걷기는 어떤 빠르기로 틀어도 모든 장이 같은 시간 보임(칸이 들쭉날쭉하면 드르륵거림)', () => {
  for (const ts of [.58, .72, .9, 1, 1.264, 1.31, 1.58, 2]) {
    const r = new DotInstance(sheet('tiger'), { stage: 'adult', motion: 'idle' }); r.play('move', { loop: true }); r.timeScale = ts;
    const seen = []; let last = -1;
    for (let i = 0; i < 400; i++) { r.update(1 / 60 + (i % 2 ? .0008 : -.0008)); const f = r.frameIndex(); if (f !== last) { seen.push(1); last = f; } else seen[seen.length - 1]++; }
    assert.equal(new Set(seen.slice(1, -1)).size, 1, `빠르기 ${ts}: ${[...new Set(seen)]}`);
  }
});
test('성체 늑대(도트 조각기): 걷기·달리기는 한 바퀴를 고르게, 공격은 0.2~0.52초 사이에 닿음', () => {
  const a = sheet('wolf').sets.adult;
  for (const k of ['move', 'run']) { assert.ok(a[k].steady && a[k].loop, k); assert.equal(new Set(a[k].durs).size, 1, k); }
  for (const k of ['attack', 'attack2', 'skill']) { const t = a[k].events.find((e) => e[1] === 'hit')[0]; assert.ok(t > 0.2 && t < 0.53, `${k} ${t}`); assert.equal(a[k].alpha.fx, 'bite'); }
  assert.ok(a.stagger && a.down.stay);
});
