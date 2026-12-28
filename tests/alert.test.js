// 기민한 몸짓(src/logic/alert.js) 검사: 1초 넘게 서 있지 않는지, 잔걸음이 겹치는 쪽으로 가지 않는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALERT, TIGHT, Dice, spacing, pickStep, pickBit, shockDelay } from '../src/logic/alert.js';
import { STEP_OFF } from '../src/logic/gait.js';
test('서 있는 틈은 1초를 넘지 않고, 잔걸음은 발을 떼는 거리보다 긺', () => {
  for (const g of Object.values(ALERT.gap)) { assert.ok(g[0] > 0.2 && g[1] <= 1.0, g.join()); }
  assert.ok(ALERT.step[0] > STEP_OFF);
});
test('난수는 되풀이해도 같고 전투 규칙의 난수를 쓰지 않음', () => {
  const a = new Dice(11), b = new Dice(11); const keep = Math.random; let used = 0; Math.random = () => { used++; return 0.5; };
  try { for (let i = 0; i < 200; i++) { const v = a.next(); assert.equal(v, b.next()); assert.ok(v >= 0 && v < 1); } pickStep({ at: [500, 400], home: [500, 400] }, a); pickBit({ role: 'skirm', touch: true }, () => true, a); } finally { Math.random = keep; }
  assert.equal(used, 0);
});
test('잔걸음: 제자리에서 멀어지지 않고, 길 밖으로 나가지 않고, 친구에게 더 붙지 않음', () => {
  const dice = new Dice(3), home = [500, 400], bounds = { min: 360, max: 430 };
  for (const role of ['skirm', 'ranged', 'bruiser', 'support', undefined]) {
    let at = [...home], n = 0;
    for (let i = 0; i < 300; i++) {
      const others = i < 150 ? [[690, 400], [310, 385]] : [[600, 400], [400, 380]], p = pickStep({ at, home, others, role, size: 1.4, bounds }, dice); if (!p) continue; n++;
      assert.ok(p[1] >= bounds.min && p[1] <= bounds.max, '길 밖'); assert.ok(Math.hypot(p[0] - at[0], p[1] - at[1]) >= ALERT.step[0] * 0.999, '너무 짧은 걸음');
      const k = Math.sqrt(1.4); assert.ok(Math.abs(p[0] - home[0]) <= ALERT.leash[0] * k * 2.4 + 1 && Math.abs(p[1] - home[1]) <= ALERT.leash[1] * k * 2.4 + 1, '너무 멀리');
      const was = Math.min(1.1, spacing(at[0], at[1], others, 1.4)), now = spacing(p[0], p[1], others, 1.4); assert.ok(now >= Math.min(0.92, was) - 0.021, `더 붙음 ${was}→${now}`); at = p;
    }
    assert.ok(n > 120, `${role} 걸음이 너무 드묾 ${n}`);
  }
});
test('친구와 포개져 섰으면 떨어진 자리로 비켜섬', () => {
  const dice = new Dice(5); let better = 0, all = 0;
  for (let i = 0; i < 100; i++) { const p = pickStep({ at: [500, 400], home: [500, 400], others: [[508, 404]], size: 1.4 }, dice); if (!p) continue; all++; if (spacing(p[0], p[1], [[508, 404]], 1.4) > spacing(500, 400, [[508, 404]], 1.4)) better++; }
  assert.ok(all > 80 && better === all, `${better}/${all}`); assert.ok(spacing(500, 400, [[508, 404]], 1.4) < TIGHT);
});
test('몸짓은 그림이 있는 것만, 같은 몸짓을 잇달아 하지 않음. 원거리·응원은 헛잽을 하지 않음', () => {
  const dice = new Dice(9), can = (n) => ['rdy2', 'jab', 'leap'].includes(n);
  for (const role of ['skirm', 'ranged', 'support', 'bruiser']) { let last = null; for (let i = 0; i < 400; i++) { const n = pickBit({ role, touch: true, last }, can, dice); assert.ok(n === 'step' || can(n), n); if (n !== 'step') assert.notEqual(n, last); if (role === 'ranged' || role === 'support') assert.notEqual(n, 'jab'); last = n; } }
});
test('움찔: 가까울수록 빨리, 멀면 안 함', () => { assert.ok(shockDelay(20) < shockDelay(200)); assert.equal(shockDelay(ALERT.shock + 1), null); assert.ok(shockDelay(ALERT.shock) < 200); });
