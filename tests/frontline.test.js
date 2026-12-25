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

import { pursuit, chaseFlank, followDash, dashBounce, arrivalMs, walkTo } from '../src/scenes/frontline.js';
import { dashPlan } from '../src/logic/dashMotion.js';

test('추격은 움직이는 표적을 따라가되 착지한 뒤에는 위치를 고정한다',()=>{
  const a={bx:0,by:0,c:{x:0,y:0}},b={bx:230,by:50,c:{x:230,y:50,scene:{},visible:true}};
  const d=pursuit(dashPlan(150,50),b,a);
  b.bx+=50;
  const before=arrivalMs(d);d.t=.1;
  followDash(a,d,.016);
  assert.ok(d.dx>150 && d.dx<=158);
  assert.equal(100, before-arrivalMs(d));
  d.t=d.arrive*d.dur;
  const x=d.dx;
  b.bx-=200;followDash(a,d,.1);assert.equal(d.dx,x);
  assert.equal(arrivalMs(d),0);
  assert.ok(dashBounce(d,d.arrive*.5)>0);
  for(const t of [0,d.arrive,d.leave,1])assert.equal(dashBounce(d,t),0);
});

test('대형 이동은 서서히 가속하고 방향 전환에도 목표 지점을 지나치지 않는다',()=>{
  for(const fps of [30,60,120]){
    const v={bx:0,by:0};
    assert.ok(walkTo(v,300,100,1/fps,8,345)<.35*345/fps);
    for(let i=0;i<fps/2;i++)assert.ok(walkTo(v,300,100,1/fps,8,345)<=345/fps+.001);
    for(let i=0;i<fps*2;i++){
      walkTo(v,20,-30,1/fps,8,345);
      assert.ok(v.bx>=20 && v.by>=-30);
    }
    assert.ok(Math.hypot(v.bx-20,v.by+30)<.01);
  }
});

test('힘싸움 추격 동물은 응급처치 반대쪽으로 돌아서며 이동하는 탱커와 겹치지 않는다',()=>{
  const bounds={min:288,max:524};
  for(const y of [288,410,524])for(const side of [-55,55]){
    const flank=chaseFlank(y,bounds,side);
    assert.ok(y+flank>=bounds.min&&y+flank<=bounds.max);
    if(y===410)assert.ok(flank*side<0);
    const a={uid:2,c:{x:450,y}},b={c:{x:740,y,visible:true,scene:{}}};
    const d=pursuit({t:0,dur:1,arrive:.33,dx:228,dy:flank,flank},b,a,false,1,62);
    b.c.x+=90;
    for(let i=0;i<12;i++)followDash(a,d,.016);
    assert.ok(d.dx>228);
    assert.equal(d.dy,flank);
  }
});
