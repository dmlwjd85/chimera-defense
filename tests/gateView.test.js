import test from 'node:test';
import assert from 'node:assert/strict';
import { gateValues } from '../src/logic/gateView.js';

test('성문 대 차원문 스테이지: 진짜 체력을 숫자와 함께', () => {
  const s = { phase: 'fight', plan: [1, 2, 3], enc: 0, hanta: { gate: { u: { hp: 598, max: 918 }, e: { hp: 4642, max: 4642 } }, bossEid: null } }, v = gateValues(s);
  assert.equal(v.u.text, '598 / 918'); assert.ok(Math.abs(v.u.f - 598 / 918) < 1e-9); assert.equal(v.e.f, 1); assert.equal(v.e.text, '4,642 / 4,642');
  s.hanta.bossEid = 7; assert.equal(gateValues(s).e.text, '4,642 / 4,642');
});
test('세 길 전장에서도 목숨이나 교전 수가 아니라 본진의 실제 체력을 표시한다', () => {
  const s = { phase:'fight', plan:Array(12).fill({}), enc:8, life:1, maxLife:2 };
  assert.equal(gateValues(s),null);
  s.fronts = { bases:{ gate:{ u:{hp:39,max:120}, e:{hp:18,max:24} } } };
  const v = gateValues(s);
  assert.equal(v.u.f,39/120);
  assert.equal(v.e.text,'18 / 24');
  assert.deepEqual(gateValues({...s,enc:9,life:0}),v);
});
test('덱 대결과 끝없는 판에는 없음', () => { assert.equal(gateValues({ duel: {} }), null); assert.equal(gateValues({ endless: true, plan: [1] }), null); });
