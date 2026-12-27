import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aimAt, aimFace, staleDash, inReach, AIM_MS } from '../src/logic/aim.js';
import { dashPlan, dashOffset } from '../src/logic/dashMotion.js';
import { pursuit, followDash, whereAt, REACH_ON } from '../src/scenes/frontline.js';

const body = (x, y = 400, more = {}) => ({ c: { x, y, scene: {}, visible: true }, bx: x, by: y, ...more });

test('때리는 동안에는 때리는 상대를 보고, 다 휘두르면 놓아준다', () => {
  const v = body(500, 400, { facing: 1 }), foe = body(380);
  aimAt(v, foe, 0);
  assert.equal(aimFace(v, 10, false, false), 0);      // 아직 가지도 휘두르지도 않음
  assert.equal(aimFace(v, 20, false, true), -1);      // 달려가는 중
  assert.equal(aimFace(v, 30, true, true), -1);
  foe.c.x = 512; assert.equal(aimFace(v, 40, true, false), -1);      // 살짝 엇갈린 것으로 고개를 떨지 않음
  foe.c.x = 560; assert.equal(aimFace(v, 50, true, false), 1);
  assert.equal(aimFace(v, 60, false, false), 0); assert.equal(v.aim, null);
  aimAt(v, foe, 0); assert.equal(aimFace(v, AIM_MS + 1, true, true), 0);
});

test('문도 겨눌 수 있다: 뒤에서 누가 불러도 문을 보고 친다', () => {
  const v = body(980, 400, { facing: -1, teamFace: -1 }); aimAt(v, { c: { x: 1092, y: 380 } }, 0);
  assert.equal(aimFace(v, 5, true, false), 1);
});

test('달려가던 중 표적이 바뀌거나 이미 멀어졌으면 새로 달린다', () => {
  const v = body(300), a = body(520), b = body(800), d = pursuit(dashPlan(130, 0), a, v, false, 1, 90);
  assert.equal(staleDash(d, a, v), false);
  assert.equal(staleDash(d, b, v), true);
  d.t = d.dur * d.arrive; assert.equal(staleDash(d, a, v), true);      // 다 왔는데 닿지 않음
  v.c.x = 430; assert.equal(staleDash(d, a, v), false); assert.ok(inReach(v, a, 90));
  assert.equal(staleDash({ ...d, guard: true }, b, v), false);
});

/** 60프레임으로 달려가 주먹이 맞는 순간의 거리(때릴 거리와의 차이) */
const missAt = (target, move, lead = 0.2, gap = 90) => {
  const v = body(300, 400, { uid: 1 }), d = v.dash = pursuit(dashPlan(target.c.x - gap - 300, 5), target, v, false, 1, gap); d.lead = lead;
  const end = d.dur * d.arrive + lead; let t = 0;
  while (d.t < end - 1e-9) { followDash(v, d, 1 / 60); d.t += 1 / 60; t += 1 / 60; const o = dashOffset(d, d.t / d.dur); v.c.x = v.bx + o.ox; v.c.y = v.by + o.oy; move(target, t); }
  return Math.abs(Math.abs(target.c.x - v.c.x) - gap);
};
test('달려 나갔다 돌아오는 표적은 있을 자리를 미리 보고 친다', () => {
  const t = body(760); t.dash = { ...dashPlan(-160, 0), target: body(500) };
  const step = (q) => { q.dash.t += 1 / 60; const k = q.dash.t / q.dash.dur; q.c.x = q.bx + (k < 1 ? dashOffset(q.dash, k).ox : 0); };
  assert.ok(missAt(t, step) < 40);
  assert.deepEqual(whereAt(body(500), 1), [500, 400]);
});
test('휘두르는 사이 빠져나가는 상대에게는 정해진 만큼만 몸을 더 뻗는다', () => {
  const v = body(300, 400, { uid: 1 }), t = body(520), d = v.dash = pursuit(dashPlan(130, 5), t, v, false, 1, 90); d.lead = 0.3;
  d.t = d.dur * d.arrive; const was = d.dx; t.bx = t.c.x = 700; v.c.x = 430;
  for (let i = 0; i < 17; i++) { followDash(v, d, 1 / 60); d.t += 1 / 60; }
  assert.ok(d.dx > was + 20 && d.dx <= was + REACH_ON + 1e-6);
});

test('화면: 겨눔이 다른 고개 돌리기보다 앞서고, 머리 위 표적 표시는 바뀔 때 1초만', () => {
  const g = readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8'), t = readFileSync(new URL('../src/scenes/TeamPlay.js', import.meta.url), 'utf8'), k = readFileSync(new URL('../src/scenes/siegeStage.js', import.meta.url), 'utf8');
  assert.equal(g.match(/=== 'fight' && \(this\.aimOf\(v\) \|\|/g)?.length, 2);
  assert.match(k, /reach: 30 \* dir/);
  assert.match(t, /BADGE_MS=1000/); assert.match(t, /this\.aims\.get\(a\)\?\.b!==b/);
});
