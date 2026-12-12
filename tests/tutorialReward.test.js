import test from 'node:test';
import assert from 'node:assert/strict';
import { clearSkippedLesson } from '../src/logic/tutorialReward.js';
import { createGauntlet, tutorGrow, takeReward, statLine, refreshMods } from '../src/logic/gauntlet.js';
import { loadData } from './helpers.js';

test('다른 보상을 확정하면 안내만 해제하고 배운 것으로 기록하지 않는다', () => {
  const t = { wait: 'globe', now: 'globe', learned: ['cheer'] };
  assert.equal(clearSkippedLesson(t, 'relic'), true);
  assert.deepEqual(t, { wait: null, now: null, learned: ['cheer'] });
  assert.equal(clearSkippedLesson(t, 'relic'), false);
});

test('보상 미확정, 안내를 따른 선택, 이어지는 배치·합성 안내는 유지한다', () => {
  for (const [wait, taken] of [['food', null], ['food','food'], ['relic','relic'], ['globe2','globe'], ['globe3','globe'], ['place','globe'], ['evolve','globe']]) {
    const t = { wait, now: wait };
    assert.equal(clearSkippedLesson(t, taken), false);
    assert.equal(t.wait, wait);
  }
});

test('먹이로 성체가 된 직후 전열 능력치는 보정을 다시 계산해도 같다', () => {
  const d = loadData();
  const s = createGauntlet(d, 'forest-1', 5, { prelude: true });
  const fox = s.field.find(u => u.speciesId === 'fox') ?? s.field[0];
  const teen = tutorGrow(s, d, fox.uid, 'teen');
  s.star = teen.uid;
  refreshMods(s, d);
  teen.meals = d.config.gauntlet.adultMeals - 1;
  s.offer = {};
  const r = takeReward(s, d, 'food', teen.uid);
  assert.equal(r.unit.stage, 'adult');
  assert.equal(r.grew, true);
  assert.equal(s.star, r.unit.uid);
  const shown = statLine(r.unit, d);
  refreshMods(s, d);
  assert.deepEqual(shown, statLine(r.unit, d));
});
