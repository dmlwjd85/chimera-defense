import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { defaultSave } from '../src/logic/meta.js';
import { storyOf, storyPool, storyGuests, storyPending, markStory, storyReward } from '../src/logic/stageStory.js';

const D = loadData();

test('모든 스테이지에 사연이 있고, 15종이 한 번씩 주인공', () => {
  const all = D.stages.flatMap((s) => { const st = storyOf(D, s.id); assert.ok(st, s.id); assert.equal(st.intro.length, 3); assert.equal(st.outro.length, 2); return st.animals; });
  assert.deepEqual([...all].sort(), D.units.map((u) => u.id).sort());
  for (const s of D.stages) for (const line of [...storyOf(D, s.id).intro, ...storyOf(D, s.id).outro]) for (const row of line.split('\n')) assert.ok(row.length <= 44, `${s.id}: ${row} (${row.length}자)`);
});

test('사연 덱: 사연 동물이 맨 앞, 덱 크기를 넘으면 맨 끝이 쉼, 못 만난 동물은 손님', () => {
  const deck = ['dog', 'rabbit', 'fox', 'rooster', 'crow', 'bighorn'];
  const a = storyPool(deck, D, 'forest-1', 6);
  assert.deepEqual(a.pool, ['rooster', 'dog', 'rabbit', 'fox', 'crow', 'bighorn']); assert.deepEqual(a.rest, []);
  const b = storyPool(deck, D, 'stage-5', 6);
  assert.equal(b.pool[0], 'bison'); assert.equal(b.pool.length, 6); assert.deepEqual(b.rest, ['bighorn']);
  assert.deepEqual(storyGuests(D, 'stage-5', deck), ['bison']);
  assert.deepEqual(storyGuests(D, 'forest-1', deck), []);
  const c = storyPool(deck, D, 'stage-11', 6);
  assert.deepEqual(c.pool.slice(0, 2), ['bear', 'tiger']); assert.equal(c.rest.length, 2);
  assert.deepEqual(storyPool(deck, D, 'arena', 6).pool, deck);
});

test('컷신은 한 번 보면 다시 안 나오고, 첫 승리에 한 번만 정이 듦', () => {
  const s = defaultSave();
  assert.equal(storyPending(s, D, 'forest-2', 'intro'), true);
  markStory(s, 'forest-2', 'intro');
  assert.equal(storyPending(s, D, 'forest-2', 'intro'), false);
  assert.equal(storyPending(s, D, 'forest-2', 'outro'), true);
  assert.deepEqual(storyReward(s, D, 'forest-2'), ['fox', 'crow']);
  assert.equal(s.favor.fox, 1);
  assert.deepEqual(storyReward(s, D, 'forest-2'), []);
  assert.equal(s.favor.fox, 1);
});
