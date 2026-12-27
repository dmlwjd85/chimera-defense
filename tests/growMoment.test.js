import test from 'node:test';
import assert from 'node:assert/strict';
import { GROW_T, morphSide, growSpots } from '../src/logic/growMoment.js';

test('실루엣은 어린 모습에서 시작해 점점 빨리 바뀌고 자란 모습으로 끝남', () => {
  assert.equal(morphSide(0), false); assert.equal(morphSide(GROW_T.morph), true);
  const at = []; let was = false; for (let t = 0; t < GROW_T.morph - 0.08; t += 0.005) { const s = morphSide(t); if (s !== was) { at.push(t); was = s; } }
  assert.ok(at.length >= 5, `바뀐 횟수 ${at.length}`);
  const gaps = at.slice(1).map((t, i) => t - at[i]); for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] <= gaps[i - 1] + 0.011, '뒤로 갈수록 빨라짐');
});
test('네 마리까지 화면 안에 나란히', () => {
  for (let n = 1; n <= 5; n++) { const L = growSpots(n); assert.equal(L.length, Math.min(4, n)); for (const p of L) assert.ok(p.x >= 150 && p.x <= 1130); for (let i = 1; i < L.length; i++) assert.ok(L[i].x - L[i - 1].x > L[i].size, '서로 안 겹침'); }
  assert.equal(growSpots(1)[0].x, 640);
});
