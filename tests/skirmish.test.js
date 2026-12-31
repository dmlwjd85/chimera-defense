import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  startRun,
  begin,
  step,
  tapUnit,
  cooldown,
  counterWindow,
  brace,
  team,
} from '../src/expedition/rules.js';
import { focus, distance } from '../src/expedition/skirmish.js';

function encounter(ids = ['dog', 'fox', 'rabbit']) {
  const s = startRun(ids, '2026-12-31');
  begin(s);
  return s;
}
function advanceTo(s, time) {
  while (s.phase === 'fight' && s.clock < time) step(s);
  assert.equal(s.phase, 'fight');
}

test('3대3 첫 교전에서 두 팀이 동시에 맞붙고 공격 뒤 출발점으로 돌아가지 않는다', () => {
  const s = encounter(),
    orig = [...s.units, ...s.foes].map((u) => u.x);
  const strikes = new Set();
  let overlap = false;
  for (let i = 0; i < 54; i++) {
    step(s);
    for (const e of s.events) {
      if (e.kind === 'hurt') strikes.add('e' + e.enemy);
      if (e.kind === 'hit') strikes.add('a' + e.index);
    }
    if (s.foes.some((u) => u.poseUntil > s.clock) && s.units.filter((u) => u.poseUntil > s.clock).length >= 2)
      overlap = true;
  }
  assert.equal(strikes.size, 6);
  assert.ok(overlap);
  assert.ok(s.units[1].x - orig[1] > 300);
  assert.ok(orig[3] - s.foe.x > 100);
  assert.ok(s.foes[1].hp < s.foes[1].max && s.foes[2].hp < s.foes[2].max);
});

test('도발, 치료, 공격은 따로 충전되고 반격을 준비하는 중에도 다음 기술이 나간다', () => {
  const s = encounter();
  advanceTo(s, 1.3);
  assert.equal(s.foes[1].aim, 1);
  assert.equal(cooldown(s, s.units[0]), 0);
  assert.ok(cooldown(s, s.units[2]) > 0);
  assert.ok(tapUnit(s, 0));
  assert.deepEqual(
    s.foes.map((e) => e.aim),
    [0, 0, 0],
  );
  advanceTo(s, 2.05);
  assert.equal(counterWindow(s), 'gold');
  assert.ok(brace(s));
  assert.ok(tapUnit(s, 1));
  assert.equal(counterWindow(s), 'armed');
  advanceTo(s, 2.7);
  assert.equal(s.counters, 1);
  assert.ok(tapUnit(s, 2));
  assert.ok(s.events.some((e) => e.kind === 'heal' && e.source === 2));
  assert.equal(s.chains, 2);
});

test('집중 공격은 딜러의 실제 표적과 피해를 바꾸고 3초 뒤 풀린다', () => {
  const s = encounter();
  advanceTo(s, 1);
  assert.equal(s.units[1].aim, 1);
  assert.ok(focus(s, 0));
  assert.deepEqual(
    s.units.map((u) => u.aim),
    [2, 0, 2],
  );
  advanceTo(s, 2.35);
  assert.ok(s.events.some((e) => e.kind === 'hit' && e.index === 1 && e.enemy === 0));
  assert.ok(s.foe.hp < s.foe.max);
  advanceTo(s, 4);
  assert.equal(s.focus, -1);
  assert.equal(s.units[1].aim, 1);
  assert.equal(focus(s, 9), false);
});

test('적 사망 시 집중 공격은 즉시 해제되고 쓰러진 적은 공격할 수 없다', () => {
  const s = encounter();
  assert.ok(focus(s, 1));
  while (s.foes[1].hp && s.clock < 6) step(s);
  assert.equal(s.foes[1].hp, 0);
  assert.equal(s.focus, -1);
  assert.equal(focus(s, 1), false);
  const count = s.foes[1].count;
  advanceTo(s, 6.5);
  assert.equal(count, s.foes[1].count);
  assert.ok(s.units.every((u) => u.aim !== 1));
  assert.ok(s.line > 500);
});

test('20개 편성에서 이동은 프레임 사이에 연속적이고 근접 공격은 닿는 거리에서만 적중한다', () => {
  const ids = Object.keys(team);
  let count = 0;
  for (let a = 0; a < 4; a++)
    for (let b = a + 1; b < 5; b++)
      for (let c = b + 1; c < 6; c++) {
        const s = encounter([ids[a], ids[b], ids[c]]);
        while (s.phase === 'fight' && s.clock < 10) {
          const fighters = [...s.units, ...s.foes];
          const prev = fighters.map((u) => ({ x: u.x, y: u.y }));
          step(s);
          for (const [i, u] of fighters.entries()) assert.ok(distance(prev[i], u) < 24);
          for (const e of s.events) {
            if (e.t !== s.clock || !e.motion || e.motion.ranged) continue;
            if (e.kind === 'hit' || (e.kind === 'hurt' && e.enemy === 2))
              assert.ok(distance(s.units[e.index], s.foes[e.enemy]) <= 201);
          }
        }
        count++;
      }
  assert.equal(count, 20);
});

test('선택 순서와 상관없이 120개 시작 대형에서 세 자리가 겹치지 않는다', () => {
  let count = 0;
  const ids = Object.keys(team);
  for (const a of ids)
    for (const b of ids)
      for (const c of ids) {
        if (new Set([a, b, c]).size < 3) continue;
        const s = encounter([a, b, c]);
        assert.equal(new Set(s.units.map((u) => u.lane)).size, 3);
        if (s.units.some((u) => u.id === 'rabbit'))
          assert.equal(s.units.find((u) => u.id === 'rabbit').lane, 1);
        count++;
      }
  assert.equal(count, 120);
});

test('방패 역할이 둘이면 한 명은 차단하고 다른 한 명은 대장을 막는다', () => {
  const s = encounter(['dog', 'fox', 'bighorn']);
  advanceTo(s, 1.3);
  const other = structuredClone(s);
  assert.ok(tapUnit(s, 0));
  assert.deepEqual(
    s.units.map((u) => u.aim),
    [2, 1, 0],
  );
  assert.ok(tapUnit(other, 2));
  assert.deepEqual(
    other.units.map((u) => u.aim),
    [0, 1, 2],
  );
  assert.equal(other.foes[2].aim, 2);
  assert.ok(tapUnit(s, 2));
  assert.equal(s.foes[2].hp, 0);
  assert.ok(s.units.every(u=>u.aim!==2));
});
