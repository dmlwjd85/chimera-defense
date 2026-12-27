import test from 'node:test';
import assert from 'node:assert/strict';
import { gateValues } from '../src/logic/gateView.js';

test('성문 대 차원문 스테이지: 진짜 체력을 숫자와 함께', () => {
  const s = { phase: 'fight', plan: [1, 2, 3], enc: 0, hanta: { gate: { u: { hp: 598, max: 918 }, e: { hp: 4642, max: 4642 } }, bossEid: null } }, v = gateValues(s);
  assert.equal(v.u.text, '598 / 918'); assert.ok(Math.abs(v.u.f - 598 / 918) < 1e-9); assert.equal(v.e.f, 1); assert.equal(v.e.text, '4,642 / 4,642');
  s.hanta.bossEid = 7; assert.equal(gateValues(s).e.text, '보스가 지키는 중');
});
test('나머지 스테이지: 성벽은 남은 생명, 차원문은 남은 교전', () => {
  const s = { phase: 'fight', plan: Array(12).fill({}), enc: 8, life: 1, maxLife: 2 }, v = gateValues(s);
  assert.equal(v.u.f, 0.5); assert.equal(v.u.text, '생명 1 / 2'); assert.equal(v.e.text, '남은 교전 4'); assert.equal(v.e.cuts.length, 11);
  assert.ok(gateValues({ ...s, enc: 9 }).e.f < v.e.f, '이길수록 줄어듦');
});
test('덱 대결과 끝없는 판에는 없음', () => { assert.equal(gateValues({ duel: {} }), null); assert.equal(gateValues({ endless: true, plan: [1] }), null); });
