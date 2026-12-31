import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { loadData } from './helpers.js';
import {
  artIds,
  team,
  begin,
  startRun,
  recipes,
  chargeTime,
  cooldown,
  choices,
  dayOf,
  fixedStep,
  limits,
  pickReward,
  relation,
  settle,
  step,
  tapUnit,
} from '../src/expedition/rules.js';

const day = '2026-12-31',
  lineup = ['dog', 'fox', 'rabbit'];
function fight(s, active = true) {
  assert.ok(begin(s));
  assert.equal(begin(s), false);
  for (let t = 0; s.phase === 'fight'; t++) {
    assert.ok(t < limits[s.round] / fixedStep);
    step(s);
    if (active) for (const i of [0, 1, 2]) tapUnit(s, i);
  }
}
function expedition(active, ids = lineup, date = day) {
  const s = startRun(ids, date);
  while (s.phase === 'ready') {
    fight(s, active);
    assert.ok(s.time <= 180);
    if (s.phase === 'reward') {
      const q = choices(s);
      const index = q.findIndex((x) => x.type === (s.joins < 2 ? 'mix' : 'food'));
      assert.ok(pickReward(s, index));
      assert.equal(pickReward(s, index), false);
    }
  }
  return s;
}
test('원정대는 한국 시간 자정에 새 대진을 쓰고 편성에 관계없이 같은 대진을 준다', () => {
  const t = Date.parse('2026-12-31T15:00:00Z');
  assert.equal(dayOf(t - 1), day);
  assert.equal(dayOf(t), '2027-01-01');
  const run = startRun(lineup, day);
  assert.deepEqual(run.path, startRun(['wolf', 'bighorn', 'tiger'], day).path);
  assert.notDeepEqual(run.path, startRun(lineup, dayOf(t)).path);
  assert.throws(() => startRun(['fox', 'fox', 'dog']));
  assert.throws(() => startRun(['fox', 'dog', 'toString']));
  assert.throws(() => startRun(['fox', 'dog']));
  assert.equal(settle({}, run), null);
});
test('원정의 15가지 합성 조합과 동작 그림은 본편 데이터와 일치한다', () => {
  const data = loadData();
  assert.equal(new Set(recipes.map((x) => x.id)).size, 15);
  for (const { id, name, key } of recipes) {
    const r = data.recipeById[id];
    assert.equal(r.name, name);
    assert.equal([...r.parts].sort().join('+'), key);
  }
  for (const id of artIds)
    assert.ok(statSync(new URL('../public/data/alive/' + id + '.json', import.meta.url)).size > 0);
});
test('어느 세 동물로 시작해도 첫 보상에는 세 조합과 먹이, 유물이 있다', () => {
  const ids = Object.keys(team);
  let checked = 0;
  for (let a = 0; a < 4; a++)
    for (let b = a + 1; b < 5; b++)
      for (let c = b + 1; c < 6; c++) {
        const s = startRun([ids[a], ids[b], ids[c]], day);
        fight(s);
        const options = choices(s);
        assert.deepEqual(
          options.map((x) => x.type),
          ['mix', 'mix', 'mix', 'food', 'relic'],
        );
        for (const u of s.units) for (const v of s.units) assert.ok(relation(u, v)?.name);
        for (const [i, x] of options.entries()) {
          const other = structuredClone(s);
          assert.ok(pickReward(other, i));
          assert.ok(other.units.every((u) => u.hp > 0 && u.hp <= u.max));
          if (x.type === 'mix') {
            assert.equal(other.units[x.i].id, x.recipe.id);
            assert.ok(!s.roster.includes(x.guest));
            assert.equal(other.units[x.j].id, x.guest);
            assert.deepEqual(other.units[x.i].roles, [
              ...new Set([...s.units[x.i].roles, ...s.units[x.j].roles]),
            ]);
          }
          if (x.type === 'relic') assert.deepEqual(other.relics, [x.key]);
          if (x.type === 'food') assert.equal(other.units[0].power, s.units[0].power + 3);
        }
        checked++;
      }
  assert.equal(checked, 20);
});
test('이어치기는 중복 탭을 막고 공명은 재충전, 달과 불은 화상 효과를 준다', () => {
  const s = startRun(lineup, day);
  begin(s);
  assert.equal(tapUnit(s, 0), false);
  while (s.units.some((u) => cooldown(s, u) > 0)) step(s);
  assert.ok(tapUnit(s, 0));
  assert.ok(s.guard > s.clock);
  assert.equal(tapUnit(s, 0), false);
  assert.ok(tapUnit(s, 1));
  assert.ok(tapUnit(s, 2));
  assert.equal(s.chains, 2);
  assert.equal(cooldown(s, s.units[0]), chargeTime(s) - 2);
  assert.equal(cooldown(s, s.units[1]), chargeTime(s) - 2);
  assert.equal(cooldown(s, s.units[2]), chargeTime(s));
  assert.ok(s.burn > s.clock);
  while (cooldown(s, s.units[1]) > 0 && s.phase === 'fight') step(s);
  assert.ok(tapUnit(s, 1));
  const until = s.window;
  while (s.clock < until && s.phase === 'fight') step(s);
  assert.equal(s.order.length, 0);
});
test('체력이나 시간을 바꾸지 않고 완주 가능하며 조작과 보상이 같으면 같은 결과를 낸다', () => {
  const won = expedition(true),
    lost = expedition(false);
  assert.equal(
    limits.reduce((a, b) => a + b),
    180,
  );
  assert.equal(won.phase, 'won');
  assert.equal(won.clears, 6);
  assert.equal(won.joins, 2);
  assert.equal(lost.phase, 'lost');
  assert.deepEqual(expedition(true), won);
});
test('패배 보상은 더 잘했을 때 차액만 추가되며 다음 날 다시 열린다', () => {
  const lost = expedition(false),
    won = expedition(true);
  const first = settle(null, lost);
  assert.ok(first.delta >= 1);
  const next = settle(first.record, won);
  assert.equal(first.delta + next.delta, 10);
  const replay = settle(next.record, lost);
  assert.equal(replay.delta, 0);
  assert.equal(replay.record.best, won.score);
  assert.equal(replay.record.attempts, 3);
  assert.equal(replay.record.total, 10);
  const tomorrow = settle(replay.record, expedition(true, lineup, '2027-01-01'));
  assert.equal(tomorrow.record.attempts, 1);
  assert.equal(tomorrow.record.total, 10 + tomorrow.delta);
  assert.ok(tomorrow.record.allTime >= won.score);
});
