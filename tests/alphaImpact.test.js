import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { alphaPlan, alphaClip, softStrike, ALPHA_FX, BIG_GAP } from '../src/logic/alphaImpact.js';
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
test('성체 호랑이: 기본 동작 장 수가 늘고 걸리는 시간은 그대로', () => {
  const a = sheet('tiger').sets.adult, sum = (c) => c.durs.reduce((x, y) => x + y, 0);
  assert.equal(a.idle.frames.length, 8); assert.equal(a.move.frames.length, 16);
  assert.ok(Math.abs(sum(a.idle) - 0.64) < 0.01 && Math.abs(sum(a.move) - 0.68) < 0.01 && Math.abs(sum(a.hit) - 0.24) < 0.01);
});
