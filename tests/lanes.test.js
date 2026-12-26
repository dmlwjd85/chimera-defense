import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLaneData} from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import {PLANS,PAIRS,DUTIES,duty,lane,post} from '../src/logic/lineup.js';
import {defendLane,mobilize,beginFronts,laneTarget} from '../src/logic/lanes.js';
import {terrain,BREAKS,bossTick} from '../src/logic/laneMaps.js';
import {ROUTES,bend,crossing,pathIndex,lean} from '../src/logic/routes.js';
import {FLOOR} from '../src/scenes/floorMeta.js';
import {groundAt,permanentGate} from '../src/logic/terrain.js';


const D=loadLaneData();
function camp(id='forest-1',size=3) {
  return G.createGauntlet(D,id,351,{prelude:true,pool:['dog','fox','rooster','rabbit','bear','eagle'],startUnits:size});
}
function fight(plan='hold',size=3) {
  const s=camp('forest-1',size);
  G.applyPlan(s,D,plan);
  G.nextEncounter(s,D);
  G.tickGauntlet(s,D,1.3);
  return s;
}

test('길 배치 미리보기는 3~6마리와 휴식 동물을 중복 없이 보존하고, 적용 뒤 첫 전투와 일치',()=>{
  for(const [id] of PLANS) for(let size=3;size<=6;size++) for(const flip of [false,true]){
    const s=camp('forest-1',size);
    if(size===6)s.field.at(-1).resting=true;
    assert.ok(G.applyPlan(s,D,id,flip).ok);
    const seats=s.seats.slice(),fo=G.faceoff(s,D);
    assert.deepEqual(seats.filter(Boolean).sort(),s.field.map(u=>u.uid).sort());
    if(size===3&&id==='wing')assert.equal(fo.u,'wing');
    assert.ok(G.nextEncounter(s,D).ok);
    assert.equal(s.form.u,fo.u);
    assert.equal(s.form.adv,fo.adv);
    assert.ok(!G.applyPlan(s,D,'lure').ok);
    assert.deepEqual(s.seats,seats);
  }
  assert.equal(D.config.gauntlet.formation.adv,8);
});
test('모든 동물 역할과 양방향 합성, 여우는 우회한 뒤에만 뒷줄로',()=>{
  for(const x of D.units)assert.ok(DUTIES[x.id],x.id);
  for(const [a,b,name] of PAIRS)for(const parts of [[a,b],[b,a]])
    assert.equal(duty({kind:'chimera',parts})[0],name);
  const s=fight(),fox=s.field.find(x=>x.speciesId==='fox');
  const p=post(s,fox);
  p.at=1;p.locked=false;
  const a={eid:555,seat:1,style:'bruiser',hp:1,maxHp:10},b={eid:556,seat:7,style:'support',hp:9,maxHp:10};
  assert.equal(laneTarget(s,fox,[a,b],G.styleOf),a);
  p.raid=true;
  assert.equal(laneTarget(s,fox,[a,b],G.styleOf),b);
});
test('세 길이 따로 움직이고 출발 자리를 보존한다. 전투 새로 시작하면 명령과 압력이 초기화된다',()=>{
  const s=fight('raid'), before=s.seats.slice();
  G.tickGauntlet(s,D,1);
  assert.ok(new Set(s.fronts.rows.map(r=>r.pressure)).size>1);
  assert.ok(G.commandLane(s,D,0,'guard').ok);
  G.tickGauntlet(s,D,1);
  assert.deepEqual(s.seats,before);
  const fox=s.field.find(x=>x.speciesId==='fox');
  assert.equal(lane(s,fox),0);
  assert.equal(defendLane(s,fox,10),8);
  G.startEncounter(s,D);
  assert.equal(s.fronts.order,null);
  assert.ok(s.fronts.rows.every(r=>!r.shift&&!r.pressure));
  assert.equal(G.commandLeft(s,D),2);
});
test('지원 한 마리와 전군 이동 구분 · 붙잡힌 동물은 남음 · 횟수는 표적과 공유',()=>{
  for(const id of ['shift','call']){
    const s=fight();
    const can=mobilize(s,0,id,G.styleOf);
    assert.equal(can.length,id==='shift'?2:1);
    assert.ok(!G.commandLane(s,D,7,id).ok);
    assert.ok(!G.commandLane(s,D,0,'press').ok);
    assert.ok(!G.commandLane(s,D,0,'bad').ok);
    assert.equal(G.commandLeft(s,D),2);
    assert.equal(G.commandLane(s,D,0,id).left,1);
    assert.ok(!G.commandFocus(s,D,s.enemies[0].eid).ok);
    G.tickGauntlet(s,D,2.35);
    assert.equal(s.field.filter(x=>lane(s,x)===0).length,can.length);
    assert.equal(lane(s,s.field[0]),1);
    assert.ok(G.commandFocus(s,D,s.enemies.find(e=>e.hp>0).eid).ok);
    assert.equal(G.commandLeft(s,D),0);
  }
});
test('후퇴는 첫 공격만 줄이고 돌파는 전진한 뒤 협공한다',()=>{
  const s=fight();
  assert.ok(G.commandLane(s,D,1,'back').ok);
  assert.equal(defendLane(s,s.field[1],10),4);
  assert.equal(defendLane(s,s.field[1],10),10);
  const a=fight('raid');
  assert.ok(G.commandLane(a,D,0,'press').ok);
  a.fronts.rows[0].pressure=.8;
  G.tickGauntlet(a,D,.35);
  assert.ok(a.fronts.join);
  assert.equal(a.fronts.join.i,1);
});
test('길 유물 7종이 연전 보상에 실제로 나오며 깃발이 추가 지휘를 준다',()=>{
  const s=camp(),ids=D.relicCfg.relics.filter(r=>r.id.startsWith('lane_')).map(r=>r.id);
  assert.equal(ids.length,7);
  const offer=new Set();
  for(let i=0;i<400;i++)for(const id of G.rollRewards(s,D).relic)offer.add(id);
  for(const id of ids)assert.ok(offer.has(id),id);
  s.relics=ids;
  G.nextEncounter(s,D);
  assert.equal(G.commandLeft(s,D),3);
  assert.equal(Object.values(s.fronts.perks).filter(Boolean).length,6);
  s.duel={};
  beginFronts(s,D);
  assert.equal(s.fronts,null);
  assert.equal(G.commandLeft(s,D),0);
});
test('13개 지면 곡선과 지형 · 길이 겹치거나 HUD 침범 없이 길게 누른 지점을 정확히 선택',()=>{
  assert.equal(new Set(Object.values(ROUTES).map(a=>JSON.stringify(a.slice(1)))).size,13);
  const types=new Set();
  for(const st of D.stages){
    const s=camp(st.id);
    types.add(terrain(s).kind);
    G.nextEncounter(s,D);
    for(let x=160;x<=1120;x+=4) {
      const ys=[322,440,558], points=ys.map((y,i)=>y+bend(st.id,i,x));
      for(let i=0;i<=2;i++)assert.equal(pathIndex(s,ys,x,points[i]),i);
      assert.ok(points[0]>=310&&points[2]<=565,st.id);
      assert.ok(points[1]-points[0]>=48&&points[2]-points[1]>=48,st.id);
    }
  }
  assert.equal(types.size,13);
  const s=camp('stage-11');G.nextEncounter(s,D);
  assert.ok(crossing(s,0,1)<.8);
});
test('모든 스테이지 보스가 두 번 예고하며, 2차에 서로 다른 두 길이 위험해진다',()=>{
  for(const st of D.stages) {
    const s=camp(st.id,6);
    s.enc=s.plan.length-1;
    const fo=G.faceoff(s,D);
    G.startEncounter(s,D);
    const boss=s.enemies.find(e=>e.id===st.boss);
    if (st.id==='forest-1') {
      assert.equal(fo.cells[1].id,'boss_boar');
      assert.deepEqual(s.enemies.map(x=>x.seat),[1,0,2]);
    }
    boss.hp=.64*boss.maxHp;
    G.tickGauntlet(s,D,1.6);
    const f=s.fronts,w=f.warning;
    assert.equal(w?.name,BREAKS[boss.id][0],st.id);
    assert.equal(w.lanes.length,1);
    boss.hp=.29*boss.maxHp;
    boss.countered=true;  // 40% 반격은 campaignPressure.test에서 따로 검증
    // 공격으로 보스가 먼저 처치되지 않게 예고·충돌·다음 예고의 시계만 전진.
    for (const t of [w.at,w.at+2.2]) {
      s.encTime=t; bossTick(s,G.fighters(s),s.enemies,{styleOf:G.styleOf},()=>{},()=>{});
    }
    assert.equal(new Set(f.warning?.lanes).size,2,st.id);
    assert.equal(f.report.blocks+f.report.misses,1);
  }
});
test('보스와 맞붙은 필살기는 돌파 예고를 끊고 반격할 틈을 연다',()=>{
  const s=camp();
  s.enc=s.plan.length-1;
  G.startEncounter(s,D);
  const e=s.enemies[0];e.hp*=.6;
  G.tickGauntlet(s,D,1.5);
  const c=s.clashes.find(a=>a.eid===e.eid);
  assert.ok(c&&s.fronts.warning);
  c.ult=1;assert.ok(G.clashUlt(s,c.uid,D).ok);
  assert.equal(s.fronts.warning,null);
  assert.equal(s.fronts.report.blocks,1);
  assert.ok(s.fronts.counter.until>s.encTime);
});

test('한타 제안은 가능한 명령만 표시하며 선택하지 않아도 전투가 흐른다',async()=>{
  const {turningPoint}=await import('../src/logic/lanes.js');
  const s=fight();
  assert.equal(turningPoint(s,G.styleOf),null);
  G.tickGauntlet(s,D,4.5);
  const point=turningPoint(s,G.styleOf);
  assert.ok(point);
  assert.equal(point.choices.length,2);
  for(const q of point.choices)assert.ok(mobilize(s,q.i,q.id,G.styleOf).length);
  const t=s.encTime;
  G.tickGauntlet(s,D,4.5);
  assert.ok(s.encTime>t);
  assert.equal(G.commandLeft(s,D),2);
  const {i,id}=point.choices[0];
  assert.ok(G.commandLane(s,D,i,id).ok);
  assert.equal(turningPoint(s,G.styleOf),null);
});

test('가로지르는 길: 두 끝은 큰길 위, 가운데는 비스듬하고 옆 통로와 겹치지 않음', () => {
  for (const id of Object.keys(ROUTES)) for (let k=0;k<3;k++) {
    const all=groundAt(id,k*groundAt(id,0).span+.01);
    for (let j=0;j<2;j++) for (const x of all.gates[j]) {
      assert.ok(Math.abs(lean(id,j,x,0))<1e-6&&Math.abs(lean(id,j,x,1))<1e-6);
      const side=Array.from({length:21},(_,n)=>lean(id,j,x,n/20));
      assert.ok(Math.max(...side)-Math.min(...side)>30,id+' 곧은 세로줄이면 안 됨');
      assert.ok(Math.max(...side.map(Math.abs))<44,id+' 너무 벌어짐');
    }
  }
});

test('바뀌는 바닥 조각: 단계마다 열리는 건널목·막힌 길에 그림이 모두 있음', () => {
  for (const id of Object.keys(ROUTES)) {
    const span=groundAt(id,0).span, m=FLOOR[id];
    assert.ok(m,id);
    for (let k=0;k<3;k++) {
      const g=groundAt(id,k*span+.01);
      assert.equal(m.kind,g.type);
      for (let j=0;j<2;j++) for (const x of g.gates[j]) if (!permanentGate(g,x)) assert.ok(m.pieces.some(p=>p.s===k&&p.j===j&&p.g===x),`${id} ${k}단계 ${j} ${x}`);
      if (g.closed!=null) assert.ok(m.pieces.some(p=>p.s===k&&p.c===g.closed),`${id} ${k}단계 막힌 길`);
      if (['mist','gust'].includes(g.effect)) assert.ok(m.pieces.some(p=>p.fx===g.effect),id+' 날씨');
    }
  }
});
