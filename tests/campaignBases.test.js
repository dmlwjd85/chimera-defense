import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadLaneData, withoutRoles } from './helpers.js';
import { createGauntlet, startEncounter, tickGauntlet, healCost, healUnits, tutorGrow } from '../src/logic/gauntlet.js';
import { baseState, orderBase, damageGate } from '../src/logic/bases.js';
import { inGateRange } from '../src/logic/laneBases.js';
import { post } from '../src/logic/lineup.js';
import { gateValues } from '../src/logic/gateView.js';
import { pressureAt } from '../src/logic/campaignPressure.js';

const D=loadData(), LANE=loadLaneData();      // LANE = 예전 길 셋 전장(한타 전장을 끈 데이터)
LANE.config.gauntlet.hanta.siege.gate.u=.5;      // 문 체력은 그때 값으로
function fight(id,seed=32,boss=false,opts={},data=D) {
  const s=createGauntlet(data,id,seed,opts);
  if (boss) s.enc=s.plan.length-1;
  s.prelude=false;
  startEncounter(s,data);
  return s;
}

test('13개 스테이지의 최종 보스 체력은 레이드 보정 후 노멀에서만 정확히 두 배',()=>{
  const prior=loadData();
  prior.config.gauntlet.pressure.normal.finalHp=1;
  for (const stage of D.stages) for (const mode of [{},{hard:true},{tier:'hardcore'},{tier:'god'}]) {
    const a=fight(stage.id,35,true,mode), b=fight(stage.id,35,true,mode,prior);
    for (const [i,e] of a.enemies.entries()) {
      assert.equal(e.maxHp,b.enemies[i].maxHp*(e.id===stage.boss && !mode.hard && !mode.tier ? 2:1),stage.id);
      assert.equal(e.attack,b.enemies[i].attack);
    }
    assert.equal(gateValues(a).e.f,1);
    assert.equal(gateValues(a).u.f,1);
  }
});

test('세 길 전장에서 실제 이동과 공격으로 차원문을 먼저 깨고 교전을 끝낸다',()=>{
  const D=LANE, s=fight('forest-3',32,false,{},D), b=baseState(s);
  assert.ok(orderBase(s,'e'));
  let damage=0;
  for (let i=0;i<1400 && s.phase==='fight';i++) {
    s.events=[];
    tickGauntlet(s,D,.1);
    for (const e of s.events.filter(e=>e.type==='gateHit' && e.side==='e')) {
      const x=s.field.find(x=>x.uid===e.uid);
      if (s.phase==='fight') assert.ok(x && inGateRange(s,x) && !post(s,x).bridge);
      damage+=e.dmg;
    }
  }
  assert.equal(b.broken,'e');
  assert.equal(damage,b.gate.e.max);
  assert.equal(s.lastWin,true);
  assert.equal(s.wins,1);
  assert.equal(s.phase,'regroup');
  assert.equal(orderBase(s,'e'),false);
  startEncounter(s,D);
  assert.equal(baseState(s).target,null);
  assert.equal(gateValues(s).e.f,1);
});

test('보스 생존 중에도 먼저 부서진 본진으로 판정한다. 초과 피해와 반대편 추가 타격은 무시한다',()=>{
  for (const id of ['forest-1','stage-5','stage-13']) for (const side of ['u','e']) {
    const s=fight(id,33,true), b=baseState(s), wall=b.gate[side];
    const ally=s.field[0], foe=s.enemies.find(x=>x.id===s.stage.boss);
    damageGate(s,side==='u'?foe:ally,wall.max+100,'ranged');
    damageGate(s,side==='u'?ally:foe,1000000,'ranged');
    assert.ok(foe.hp>0 && ally.hp>0);
    const hits=s.events.filter(e=>e.type==='gateHit');
    assert.equal(hits.length,1);
    assert.equal(hits[0].dmg,wall.max);
    assert.equal(hits[0].left,0);
    for(let i=0;i<40 && s.phase==='fight';i++) tickGauntlet(s,D,.1);
    assert.equal(s.lastWin,side==='e');
    if (side==='e') assert.equal(s.result,'clear');
    else assert.equal(s.why.key,'gate');
  }
});

test('정비 비용은 다친 동물별로 합산하고 금화가 모자라면 그대로 둔다. 성장으로 치료되지 않는다',()=>{
  const s=createGauntlet(D,'forest-2',19);
  s.phase='regroup';s.prelude=false;s.enc=2;
  const [a,b]=s.field;
  a.hp=a.maxHp*.3;
  b.hp=b.maxHp*.5;
  const next=tutorGrow(s,D,a.uid);
  assert.ok(Math.abs(next.hp/next.maxHp-.3)<1e-6);
  const cost=healCost(s,D,[next]);
  assert.equal(healCost(s,D,[next,b]),cost+healCost(s,D,[b]));
  s.gold=cost-1;
  assert.equal(healUnits(s,D,next.uid).ok,false);
  assert.equal(s.gold,cost-1);
  s.gold=cost;
  const before=b.hp;
  assert.equal(healUnits(s,D,next.uid).ok,true);
  assert.equal(s.gold,0);
  assert.equal(next.hp,next.maxHp);
  assert.equal(b.hp,before);
  assert.equal(pressureAt(s,D,0).recovery,6);
  assert.equal(pressureAt(s,D,s.plan.length-2).recovery,3);
});

test('8스테이지 같은 전투에서 빈집을 내주면 성벽이 무너지고 방어 지시로 지켜 낸다',()=>{
  const simulate=target=>{
    const P=withoutRoles(LANE), s=fight('stage-8',33,false,{},P);
    orderBase(s,target);
    for (let i=0;i<900 && s.phase==='fight';i++) tickGauntlet(s,P,.1);
    return s;
  };
  const race=simulate('e'), defend=simulate('u');
  assert.equal(race.lastWin,false);
  assert.equal(race.why.key,'gate');
  assert.equal(gateValues(race).u.f,0);
  assert.ok(race.events.some(e=>e.type==='baseThreat'));
  assert.ok(race.events.some(e=>e.type==='gateHit' && e.side==='u' && e.eid!=null));
  assert.equal(defend.lastWin,true);
  assert.equal(gateValues(defend).u.f,1);
});
