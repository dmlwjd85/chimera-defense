import {post} from '../src/logic/lineup.js';
import {feet} from '../src/logic/terrain.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadLaneData, finish } from './helpers.js';
import { makeUnit } from '../src/logic/battle.js';
import { selectSlimeRole, readySlime, swallowProfile, canSwallow } from '../src/logic/slime.js';
import { createGauntlet, nextEncounter, startEncounter, tickGauntlet, refreshMods, clashUlt, rollRewards, rememberParent, rerollGlobe, globeOdds, takeReward, releaseUnit, tapShield } from '../src/logic/gauntlet.js';
import { restoreRun, snapshotRun } from '../src/logic/runSave.js';

let D=loadData(); const HANTA=D, LANE=loadLaneData();
function replace(s,seat,inst) {
  const u=makeUnit(s,D,{stage:'adult',traits:[],...inst});
  const old=s.seats[seat];
  Object.assign(u,{seat,gauge:0,ultGauge:0,statusT:{},skillT:{}});
  s.field[s.field.findIndex(x=>x.uid===old)]=u;
  s.seats[seat]=u.uid;
  return u;
}
function setup(){
  const s=createGauntlet(D,'forest-1',7,{startUnits:6});
  const u=replace(s,7,{kind:'weak',speciesId:null,parts:['dog','fox']});
  s.phase='regroup';s.enc=2;s.gold=1200;s.offer=rollRewards(s,D);
  refreshMods(s,D);
  return {s,u};
}
function pick(s,u,role){
  assert.equal(selectSlimeRole(s,D,u.uid,role).ok,true);
  assert.equal(u.slimeRole,role);
}
function start(s){
  startEncounter(s,D);s.charging=false;
  for(const e of s.enemies)e.hp=e.maxHp=100000;
}
test('유전자 기억은 출전 승리 2회부터, 소모는 한 번, 팔기와 중복 불가',()=>{
  const {s,u}=setup();
  assert.equal(rememberParent(s,D,u.uid,'dog').reason,'wins');
  for(let i=1;i<=2;i++){
    assert.ok(nextEncounter(s,D).ok);
    s.charging=false;
    finish(s);
    tickGauntlet(s,D,.05);
    assert.equal(s.phase,'regroup');assert.equal(u.slimeGrow,i);
  }
  assert.equal(rememberParent(s,D,u.uid,'tiger').ok,false);
  const before=s.gold;
  assert.ok(rememberParent(s,D,u.uid,'fox').ok);
  assert.equal(s.gold,before);
  assert.equal(s.seats.includes(u.uid),false);
  assert.equal(s.field.includes(u),false);
  assert.equal(rememberParent(s,D,u.uid,'fox').ok,false);
  assert.equal(releaseUnit(s,D,u.uid).ok,false);
  assert.equal(s.offer.globe[0].speciesId,'fox');
  assert.ok(s.offer.globe[0].memory);
  assert.equal(globeOdds(s,D).find(x=>x.id==='fox').pct,100);
});
test('기억은 고정과 다시 뽑기, 저장, 영입 금지를 통과하고 실제 영입 때만 해제된다',()=>{
  const {s,u}=setup();
  u.slimeGrow=2;
  s.offer.dropped='globe';
  const old=JSON.stringify(s.offer);
  assert.ok(rememberParent(s,D,u.uid,'dog').ok);
  assert.equal(JSON.stringify(s.offer),old);
  const restored=restoreRun(snapshotRun(s),D);
  assert.equal(restored.slimeMemory,'dog');
  restored.offer=rollRewards(restored,D);
  const [first,other]=restored.offer.globe;
  assert.equal(first.speciesId,'dog');
  assert.equal(takeReward(restored,D,'globe',50).ok,false);
  assert.ok(rerollGlobe(restored,D,1).ok);
  assert.equal(first,restored.offer.globe[0]);assert.equal(other,restored.offer.globe[1]);
  assert.equal(new Set(restored.offer.globe.map(c=>c.speciesId)).size,3);
  assert.equal(takeReward(restored,D,'globe',0).unit.speciesId,'dog');
  assert.equal(restored.slimeMemory,undefined);
});
test('마지막 출전 동물, 마지막 뽑기 이후, 삼총사, 중복 예약과 분열 조각은 소모하지 않는다',()=>{
  const {s,u}=setup();
  u.slimeGrow=2;
  s.godRule='trio';
  const spend=()=>rememberParent(s,D,u.uid,'dog').reason;
  assert.equal(spend(),'banned');s.godRule=null;
  s.enc=s.plan.length-1;s.offer.taken='food';
  assert.equal(spend(),'lastDraw');s.offer.taken=null;
  s.slimeMemory='fox';assert.equal(spend(),'pending');delete s.slimeMemory;
  u.splitGen=1;assert.equal(spend(),'notRegroup');delete u.splitGen;
  s.field=[u];assert.equal(spend(),'last');
  assert.ok(s.seats.includes(u.uid));
  s.field=[];s.seats[7]=null;s.bench[1]=u;
  assert.ok(rememberParent(s,D,u.uid,'dog').ok);assert.equal(s.bench[1],null);
});
test('수호형은 가장 위태로운 표식을 한 번만 받아 방어와 실제 타격이 새 대상을 따른다',()=>{
  const {s,u}=setup();
  pick(s,u,'guard');s.enc=s.plan.length-1;
  start(s);
  const target=s.field.find(x=>x.seat===1);
  target.hp=target.maxHp*.1;
  const boss=s.enemies.find(e=>e.boss);
  boss.slamT=0;
  tickGauntlet(s,D,.04);
  const w=s.bossWarn;
  assert.deepEqual(w.cover,{uid:u.uid,saved:target.uid});
  assert.ok(w.uids.includes(u.uid) && !w.uids.includes(target.uid));
  w.at=s.time+.03;
  assert.ok(!tapShield(s,target.uid).ok);
  assert.ok(tapShield(s,u.uid).ok);
  tickGauntlet(s,D,.05);
  const hits=s.events.find(ev=>ev.type==='bossSlam').hits;
  assert.ok(hits.some(h=>h.uid===u.uid && h.perfect));
  assert.ok(!hits.some(h=>h.uid===target.uid));
  boss.slamT=0;boss.castCount=0;
  tickGauntlet(s,D,.05);
  assert.ok(s.bossWarn && !s.bossWarn.cover);
  start(s);assert.ok(!u.slimeSpent);
});
test('불완전 복제는 키메라 필살기 피해의 30%로 같은 대상을 따라가고 재발동하지 않는다',()=>{
  const {s,u}=setup();
  pick(s,u,'echo');
  const ch=replace(s,4,{kind:'chimera',speciesId:'auto_fox_snake',parts:['fox','snake']});
  start(s);
  ch.gauge=10;ch.ultGauge=999;ch.ultGo=true;
  tickGauntlet(s,D,.05);
  const hit=s.events.find(ev=>ev.type==='act' && ev.uid===ch.uid);
  assert.equal(hit?.move,'ult');assert.equal(hit.echo.uid,u.uid);
  assert.equal(hit.echo.hits[0].eid,hit.hits[0].eid);
  assert.ok(Math.abs(hit.echo.hits[0].dmg-hit.hits[0].dmg*.30)<1);
  assert.equal(s.dstat.slimeEcho,1);
  assert.equal(readySlime([u],'echo'),undefined);
  assert.equal(readySlime([{...u,splitGen:1,slimeSpent:false}],'echo'),undefined);
  assert.equal(selectSlimeRole(s,D,u.uid,'guard').ok,false);
});
test('전열 키메라의 힘싸움 필살기도 모방형이 따라 한다',()=>{
  const {s,u}=setup();pick(s,u,'echo');
  const ch=replace(s,1,{kind:'chimera',speciesId:'bear_tiger',parts:['bear','tiger']});
  start(s);
  const e=s.enemies[0];
  s.clashes=[{uid:ch.uid,eid:e.eid,ult:1,push:0}];
  assert.ok(clashUlt(s,ch.uid,D).ok);
  const ev=s.events.find(x=>x.type==='clashUlt');
  assert.equal(ev.echo.hits[0].eid,e.eid);assert.equal(ev.echo.uid,u.uid);
});
test('포식형은 보스 제외, 일반 슬라임도 포식 후 회복하고 상위 등급은 재사용이 빨라진다',(t)=>{
  D=LANE; t.after(()=>{D=HANTA;});      // 발밑 자리(post)로 거리를 재는 것은 예전 길 셋 전장
  const {s,u}=setup();
  assert.equal(selectSlimeRole(s,D,u.uid,'missing').ok,false);
  assert.equal(swallowProfile(D,u),null);
  pick(s,u,'echo');pick(s,u,'feast');
  const profile=swallowProfile(D,u);
  assert.equal(canSwallow(profile,{hp:21,maxHp:100}),false);
  assert.equal(canSwallow(profile,{hp:20,maxHp:100}),true);
  assert.equal(canSwallow(profile,{hp:1,maxHp:100,boss:true}),false);
  assert.equal(canSwallow(profile,{hp:1,maxHp:100,miniboss:true}),false);
  assert.ok(swallowProfile(D,{...u,slimeTier:1}).cd<D.slime.grades[1].swallow.cd);
  start(s);for(const e of s.enemies)e.hp=1;
  // 먼 거리에서는 게이지가 가득 차도 포식할 수 없다.
  for(const foe of s.enemies){
    const p=post(s,foe);
    p.x=960;p.y=feet(s.fronts.ground,p.at,p.x);
  }
  u.gauge=1;
  tickGauntlet(s,D,.05);
  assert.ok(!s.events.some(x=>x.type==='slimeSwallow'));
  assert.equal(u.gauge,1);
  // 포식은 근접 행동이다. 원래 출발 칸이 먼 경우에도 접촉한 순간을 재현한다.
  start(s);for(const e of s.enemies)e.hp=1;
  u.gauge=1;
  const prey=s.enemies[0],at=post(s,prey);
  const x=at.x-62;
  Object.assign(post(s,u),{at:at.at,x,y:feet(s.fronts.ground,at.at,x)});
  const before=u.hp=u.maxHp/2;
  tickGauntlet(s,D,.05);
  assert.ok(s.events.some(x=>x.type==='slimeSwallow' && x.uid===u.uid));
  assert.ok(u.hp>before);assert.ok(u.swallowAt>s.time);
});

test('먼저 고정한 영입 카드와 기억 카드는 서로의 칸을 빼앗지 않는다',()=>{
  const {s,u}=setup();u.slimeGrow=2;
  const pin=s.offer.globe[0];
  const id=pin.speciesId==='dog'?'fox':'dog';
  assert.ok(rememberParent(s,D,u.uid,id,0).ok);
  assert.equal(s.offer.globe[0],pin);
  const remembered=s.offer.globe[1];
  assert.ok(remembered.memory && remembered.speciesId===id);
  assert.ok(rerollGlobe(s,D,0).ok);
  assert.equal(s.offer.globe[0],pin);assert.equal(s.offer.globe[1],remembered);
  assert.ok(takeReward(s,D,'globe',0).ok);assert.equal(s.slimeMemory,undefined);
  assert.ok(!s.offer.globe.some(x=>x.memory));
});
