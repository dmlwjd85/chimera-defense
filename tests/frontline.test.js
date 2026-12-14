import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, tickGauntlet, clashOfU, styleOf } from '../src/logic/gauntlet.js';
import { drivePlan, drivePose } from '../src/scenes/frontline.js';

test('첫 교전의 어린 브루저가 맞붙은 상대에게 실제 평타 피해를 반복해서 준다', () => {
  const data = loadData(), s = createGauntlet(data, 'forest-1', 351, {});
  const u = s.field.find(u => u.stage === 'young' && styleOf(u) === 'bruiser');
  let attacks = 0;
  for (let i = 0; i < 120 && attacks < 2; i++) {
    const hp = new Map(s.enemies.map(e => [e.eid, e.hp]));
    s.events.length = 0;
    tickGauntlet(s, data, .05);
    for (const ev of s.events) {
      if (ev.type !== 'act' || ev.side !== 'u' || ev.uid !== u.uid || ev.move !== 'a1') continue;
      const c = clashOfU(s, u.uid);
      assert.equal(c.eid, ev.eid);
      assert.ok(ev.melee && ev.hits.some(h => h.eid === c.eid && h.dmg > 0));
      assert.ok(s.enemies.find(e => e.eid === c.eid).hp < hp.get(c.eid));
      attacks++;
    }
  }
  assert.equal(attacks, 2);
});

test('발을 뺐다가 공격 방향으로 전진하고 실제 타격 시점까지 유지한 뒤 원위치한다', () => {
  for (const dir of [1,-1]) for (const speed of [1,1.5,2]) {
    const d = drivePlan(dir*78, 300/speed, false, 1, speed);
    assert.ok(dir*drivePose(d, .12/speed).x < -25);
    const peak = drivePose(d, .18/speed);
    assert.ok(dir*peak.x > 0 && peak.lift > 25);
    assert.deepEqual(drivePose(d, .1), peak);
    d.contact = true;
    d.elapsed = 0;
    assert.deepEqual(drivePose(d, 0), peak);
    const rest = drivePose(d, d.recovery);
    assert.ok(rest.done && !rest.x && !rest.y && !rest.zoom && !rest.lean);
  }
  const low = drivePlan(31, 200, false, 2, 1);
  assert.equal(low.reach, 0);
  assert.ok(drivePose(low, .2).lift < 15);
});
