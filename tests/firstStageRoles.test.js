// 첫 스테이지는 1열 막기 · 2열 때리기 · 3열 응원하기를 한 종씩 꼭 데리고 시작(2026-12-02)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, styleOf } from '../src/logic/gauntlet.js';

const D = loadData();
const lane = (u) => (styleOf(u) === 'bruiser' ? 0 : styleOf(u) === 'support' ? 2 : 1);

test('첫 스테이지: 덱에 없는 역할도 한 종씩 채워서 시작', () => {
  for (const pool of [['fox', 'crow', 'tiger', 'wolf', 'eagle', 'dog'], ['bear', 'bison', 'ant', 'dog', 'frog', 'bighorn'], ['rabbit', 'rooster', 'grasshopper']]) {
    const st = createGauntlet(D, D.stages[0].id, 3, { pool, prelude: true });
    const lanes = new Set(st.field.map(lane));
    assert.deepEqual([...lanes].sort(), [0, 1, 2], pool.join(','));
  }
});

test('다른 스테이지는 덱 그대로', () => {
  const st = createGauntlet(D, D.stages[1].id, 3, { pool: ['fox', 'crow', 'tiger', 'wolf', 'eagle', 'dog'], prelude: true });
  assert.deepEqual(st.field.map((u) => u.speciesId), ['fox', 'crow', 'tiger']);
});
