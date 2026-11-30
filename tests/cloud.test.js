import test from 'node:test';
import assert from 'node:assert/strict';
import { pickSource, progressOf } from '../src/logic/cloud.js';
import { defaultSave, writeSave, setSaveListener } from '../src/logic/meta.js';

const withStars = (n, at) => { const s = defaultSave(); for (let i = 0; i < n; i++) s.stages['s' + i] = { cleared: true, stars: 1 }; s.savedAt = at; return s; };

test('계정 기록 고르기: 없음·빈 판·같음·다름', () => {
  assert.equal(pickSource(withStars(2, 5), null), 'upload');
  assert.equal(pickSource(withStars(0, 5), withStars(3, 9)), 'download');
  assert.equal(pickSource(withStars(3, 5), withStars(0, 9)), 'upload');
  assert.equal(pickSource(withStars(3, 7), withStars(3, 7)), 'same');
  assert.equal(pickSource(withStars(2, 5), withStars(4, 9)), 'ask');
  assert.equal(progressOf(withStars(4, 1)).cleared, 4);
});

test('저장할 때 시각을 찍고 알림 함수를 부름(오류가 나도 저장은 됨)', () => {
  const mem = new Map(), st = { setItem: (k, v) => mem.set(k, v), getItem: (k) => mem.get(k) };
  let got = null;
  setSaveListener((s) => { got = s; throw new Error('네트워크'); });
  const s = defaultSave();
  assert.equal(writeSave(st, s), true);
  assert.ok(s.savedAt > 0 && got === s);
  setSaveListener(null);
});
