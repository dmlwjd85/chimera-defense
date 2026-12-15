import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashPlan, dashOffset, measureDash, dashBusy, DASH_MAX_SPEED, DASH_MIN_ARRIVE, legacyOut } from '../src/logic/dashMotion.js';

// 스테이지 2 노멀에서 복면 여우 자객(fast)이 뒷줄·앞줄을 칠 때 실제 잰 거리
const BACK = 448;   // 2열(850) → 우리 3열(310+92)
const MID = 328;    // 2열(850) → 우리 2열(430+92)
const FRONT = 210;  // 2열(850) → 우리 1열(548+92)
const PINNED = 68;  // 붙잡힌 뒤 짧은 거리

test('예전 곡선: 뒷줄을 노리면 첫 프레임이 수십 픽셀·최고 속도가 수천(버그 재현)', () => {
  const b = measureDash(BACK, 0, { formula: 'legacy' });
  const m = measureDash(MID, 0, { formula: 'legacy' });
  const f = measureDash(FRONT, 0, { formula: 'legacy' });
  assert.ok(b.firstPx > 70, `448px 첫 프레임 ${b.firstPx}`);
  assert.ok(b.peakPxS > 4500, `448px 최고 ${b.peakPxS}`);
  assert.ok(m.firstPx > 50 && m.peakPxS > 3000, `328px 첫 ${m.firstPx} 최고 ${m.peakPxS}`);
  assert.ok(f.firstPx > 30 && f.peakPxS > 2000, `210px 첫 ${f.firstPx} 최고 ${f.peakPxS}`);
});

test('고친 뒤: 긴 거리도 한 프레임 20px 안·최고 속도는 제한 근처, 짧은 거리는 예전처럼 빠르게 닿음', () => {
  for (const dist of [BACK, MID, FRONT, PINNED, 0]) {
    const r = measureDash(dist, 0);
    assert.ok(r.firstPx < 20, `${dist}px 첫 프레임 ${r.firstPx}`);
    assert.ok(r.maxStep < 20, `${dist}px 한 프레임 이동 ${r.maxStep}`);
    // 등속 구간과 가감속 구간 모두 평균의 1.25배 이내
    assert.ok(r.peakPxS < DASH_MAX_SPEED * 1.251, `${dist}px 최고 ${r.peakPxS}`);
    if (dist <= DASH_MAX_SPEED * DASH_MIN_ARRIVE + 1) {
      assert.ok(Math.abs(r.arrive - DASH_MIN_ARRIVE) < 1e-6, `짧은 거리 도착 ${r.arrive}`);
    } else {
      assert.ok(r.arrive >= dist / DASH_MAX_SPEED - 1e-6, `긴 거리 도착 ${r.arrive} (거리 ${dist})`);
    }
  }
});

test('시간표: 달려가 닿음 → 그 자리 → 돌아옴, 끝나면 제자리', () => {
  const d = dashPlan(448, 0);
  const o0 = dashOffset(d, 0);
  const mid = dashOffset(d, (d.arrive + d.leave) / 2);
  const end = dashOffset(d, 1);
  assert.ok(1-d.leave > d.arrive);
  assert.equal(o0.ox, 0);
  assert.ok(Math.abs(mid.ox - 448) < 1e-6);
  assert.equal(mid.back, false);
  assert.ok(Math.abs(end.ox) < 1e-6);
  assert.equal(end.back, true);
  assert.ok(d.dur > 2, '448px는 왕복이 2초보다 길어야 함');
  assert.equal(dashBusy({ t: 0, dur: 1 }), true);
  assert.equal(dashBusy({ t: 1, dur: 1 }), false);
  assert.equal(dashBusy(null), false);
});

test('legacyOut은 예전 장면 공식과 같음(0.27초 닿음·0.7부터 돌아옴)', () => {
  const old = (k) => (k < 0.28 ? 1 - Math.pow(1 - k / 0.28, 3) : k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
  for (const k of [0, 0.1, 0.28, 0.5, 0.7, 0.85, 1]) assert.ok(Math.abs(legacyOut(k) - old(k)) < 1e-12, String(k));
});

// 2026-12-12 순간이동 없음: 돌아 뛰기(bow)·점프(lift)는 가는 길 가운데에서만, 닿은 자리·제자리에서는 0. 돌아올 때 깡충 뛰지 않음
test('dashPlan: 빙 돌아가는 길은 더 오래 걸리고 닿은 자리에서는 굽이가 0', async () => {
  const { dashPlan, dashOffset, DASH_MAX_SPEED } = await import('../src/logic/dashMotion.js');
  const straight = dashPlan(400, 0), around = dashPlan(400, 0, { bow: 88 }), jump = dashPlan(400, 0, { lift: 84 });
  assert.ok(around.dur > straight.dur);
  assert.ok(Math.abs(dashOffset(around, (around.arrive + around.leave) / 2).oy) < 1e-6);
  assert.ok(dashOffset(around, around.arrive / 2).oy > 40);
  assert.ok(dashOffset(jump, jump.arrive / 2).oy < -40);
  // 곧은 길: 돌아올 때도 땅에 붙어 달림
  for (let k = 0; k <= 1; k += 0.02) assert.ok(Math.abs(dashOffset(straight, k).oy) < 1e-6);
  // 평균 속도는 한도 안
  assert.ok(400 / (straight.arrive * straight.dur) <= DASH_MAX_SPEED + 1);
});
