import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { attack, contactPhase, impactAt, pathAt } from '../src/expedition/choreography.js';
import {
  startRun,
  begin,
  artIds,
  brace,
  step,
  recipes,
  incoming,
  counterWindow,
} from '../src/expedition/rules.js';
import { FX_FILE, CELL_W, CELL_H, strips, CELLS, cell } from '../src/rig/actionFrames.js';

test('동작 시트의 각 효과는 독립적인 9개 프레임을 사용한다', () => {
  const png = readFileSync(new URL('../public/' + FX_FILE, import.meta.url));
  assert.equal(png.readUInt32BE(16), CELL_W * CELLS);
  assert.equal(png.readUInt32BE(20), CELL_H * strips.length);
  const all = new Set();
  for (const kind of strips) {
    for (let i = 0; i < CELLS; i++) all.add(cell(kind, (i + 0.5) / CELLS));
    assert.equal(cell(kind, 1) - cell(kind, 0), CELLS - 1);
  }
  assert.equal(all.size, strips.length * CELLS);
});
test('27종의 공격과 하이브리드 두 필살기 모두 실제 타격 장에서 멈췄다 복귀한다', () => {
  assert.equal(artIds.length, 27);
  for (const id of artIds) {
    const frames = aliveDot(
      JSON.parse(readFileSync(new URL('../public/data/alive/' + id + '.json', import.meta.url))),
      'adult',
    );
    const actor = { id, parts: recipes.find((x) => x.id === id)?.key.split('+') };
    const drawn = new Set();
    for (const skill of id.startsWith('en_') ? [false] : [false, true]) {
      for (let i = 0; i < 6; i++) {
        const a = attack(actor, i, skill);
        assert.ok(strips.includes(a.fx));
        drawn.add(a.clip);
        const clip = frames.alive.clips[a.clip];
        assert.ok(clip, id + ' ' + a.clip);
        const at = (t) => Math.floor(contactPhase(clip, pathAt(a, t)) * clip.n);
        assert.equal(at(0), clip.hit ?? clip.hold?.[0], id + ' ' + a.clip);
        assert.equal(at(a.hold), at(0));
        assert.equal(at(a.hold + a.recover), clip.n - 1);
        if (!skill) {
          assert.equal(at(-a.lead), 0);
          assert.equal(pathAt(a, -a.lead).reach, 0);
        }
        if (!skill && !a.ranged) assert.equal(pathAt(a, 0).reach, 1);
        assert.equal(pathAt(a, a.hold + a.recover).reach, 0);
      }
    }
    if (actor.parts) assert.ok(drawn.has('ult') && drawn.has('ult2'));
    if (id.startsWith('en_boss') || id === 'en_destroyer') assert.equal(drawn.size, 6);
  }
  assert.ok(Math.abs(impactAt(1.08) - 1.1) < 1e-8);
});
const run = () => {
  const s = startRun(['dog', 'fox', 'rabbit'], '2026-12-31');
  begin(s);
  return s;
};
function until(s, time) {
  while (s.phase === 'fight' && s.clock < time) step(s);
  assert.equal(s.phase, 'fight');
}
test('금빛 0.5초에 한 번, 단일 공격은 완전 방어하고 다음 공격은 다시 맞는다', () => {
  const s = run(),
    plain = run();
  assert.equal(brace(s), false);
  until(s, 1.85);
  assert.equal(counterWindow(s), 'wait');
  step(s);
  assert.equal(counterWindow(s), 'gold');
  assert.ok(brace(s));
  assert.equal(brace(s), false);
  assert.equal(counterWindow(s), 'armed');
  until(s, 2.35);
  const before = s.units[0].hp;
  assert.ok(before < s.units[0].max); // The independent diver already hit the tank.
  until(s, 2.4);
  until(plain, 2.4);
  assert.equal(s.units[0].hp, before);
  assert.ok(plain.units[0].hp < s.units[0].hp);
  assert.ok(s.foe.hp < plain.foe.hp);
  assert.equal(s.counters, 1);
  until(s, 4.8);
  assert.equal(counterWindow(s), 'cooling');
  assert.equal(brace(s), false);
  until(s, 5.1);
  assert.ok(s.events.some((e) => e.kind === 'hurt' && e.enemy === 0 && e.index === 0 && e.t >= 5));
});
test('조기 입력은 한 공격에서 연타로 만회할 수 없고 전체 공격은 절반만 막는다', () => {
  const s = run();
  until(s, 1.7);
  assert.equal(brace(s), false);
  until(s, 2.1);
  assert.equal(counterWindow(s), 'early');
  assert.equal(brace(s), false);
  until(s, 7.4);
  assert.equal(s.counters, 0);
  assert.ok(brace(s));
  const plain = run();
  until(plain, 7.8);
  until(s, 7.8);
  const loss = (x) =>
    x.events.filter((e) => e.kind === 'hurt' && e.enemy === 0 && e.t > 7).map((e) => e.amount);
  assert.equal(loss(s).length, 3);
  for (const [i, n] of loss(s).entries()) assert.ok(Math.abs(n * 2 - loss(plain)[i]) <= 1);
  assert.equal(s.counters, 1);
});

test('여우 자객이 후열을 칠 때 다음 경고가 앞줄로 바뀌어도 실제 타격 대상을 유지한다', () => {
  const s = startRun(['fox', 'rabbit', 'dog'], '2027-01-01');
  assert.equal(s.path[0], 'fast');
  begin(s);
  until(s, 1.95);
  assert.ok(brace(s));
  until(s, 5.05);
  const hit = s.events.findLast((e) => e.kind === 'hurt');
  assert.equal(hit.index, 0);
  assert.equal(s.foe.action.target, hit.index);
  assert.equal(incoming(s).target, 2);
});
