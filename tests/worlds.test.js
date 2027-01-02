import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import {defaultSave} from '../src/logic/meta.js';
import {snapshotRun,restoreRun} from '../src/logic/runSave.js';
import {WORLD_IDS,WORLD_KEYS,WORLDS,mission,worldOpen,worldAfter,importWorldAccess,nextWorldStage} from '../src/logic/worlds.js';
import {tickWorldBattle,worldNote,worldOrder,crossingTide,councilTeam,releaseTeam} from '../src/logic/worldBattle.js';
import {tickHanta} from '../src/logic/hanta.js';
import {volleyPlan} from '../src/logic/siegeVolley.js';

const D=loadData();
const team=['dog','rabbit','fox','rooster','crow','bear'];
function create(w,n=3,other={}) {
  return G.createGauntlet(D,WORLD_IDS[n-1],3353,{prelude:true,pool:team,hard:w!=='normal',
    tier:w==='hardcore'||w==='god'?w:null,godRule:'heroes',...other});
}
function start(s){
  s.prelude=false;
  G.startEncounter(s,D);
  return s;
}
test('13곳씩 네 세계를 차례로 열고, 이전 저장에서 열려 있던 난이도는 한 번만 이관한다',()=>{
  const S=defaultSave();
  assert.deepEqual(D.stages.map(p=>p.id),WORLD_IDS);
  for(const [i,w] of WORLD_KEYS.entries()){
    for(const id of WORLD_IDS){
      assert.equal(nextWorldStage(S,w),id);
      assert.ok(worldOpen(S,w,id));
      if(worldAfter(w))assert.equal(worldOpen(S,worldAfter(w),'forest-1'),false);
      (S.stages[id]??={})[i?w:'cleared']=true;
    }
  }
  const old={stages:{'forest-1':{cleared:true},'forest-2':{cleared:true,hard:true}}};
  importWorldAccess(old);
  assert.equal(worldOpen(old,'hardcore','forest-2'),true);
  assert.equal(worldOpen(old,'hard','forest-3'),true); // 기존에 하드 2장을 깼다.
  old.stages['stage-4']={cleared:true}; importWorldAccess(old);
  assert.equal(worldOpen(old,'hard','stage-4'),false);
});
test('39개 작전은 실제 출전 계획에 기록되고 불러와도 부대·주간 연계가 바뀌지 않는다',()=>{
  const names=new Set();
  for(const w of WORLD_KEYS.slice(1))for(const [i,id] of WORLD_IDS.entries()){
    const s=create(w,i+1),m=mission(w,id); names.add(m.name);
    assert.deepEqual(s.world,m);
    assert.ok(s.plan.some(p=>p.ids.includes(m.foe)));
    for(const p of s.plan){
      assert.ok(p.ids.every(k=>D.enemyById[k]));
      if(p.storySeats)assert.equal(new Set(p.storySeats).size,p.ids.length);
    }
    const r=restoreRun(snapshotRun(s),D);
    assert.deepEqual(r.world,m);
    assert.deepEqual(r.plan,s.plan);
    assert.equal(r.godRule,s.godRule);
    start(r);G.tickGauntlet(r,D,1);
    assert.ok(r.worldFight);
  }
  assert.equal(names.size,39);
});
test('보스 셋이 동시에 등장하고 여섯 명으로 전투한다. 첫 처치로 끝나거나 추가 소환하지 않는다',()=>{
  let previous=0;
  for(const w of WORLD_KEYS){
    const s=create(w,13);
    s.enc=s.plan.length-1;
    assert.equal(volleyPlan(s),null);
    start(s);
    assert.equal(s.field.length,6);
    assert.equal(s.seats.filter(x=>x!=null).length,6);
    assert.equal(new Set(s.field.map(u=>u.uid)).size,6);
    assert.equal(s.enemies.length,3);
    const total=s.enemies.reduce((v,e)=>v+e.maxHp,0);
    assert.ok(total>previous,w);previous=total;
    assert.ok(!s.hanta.gate);
    assert.deepEqual(s.enemies.map(e=>e.id),['destroyer',...WORLDS[w].pair]);
    for(const e of s.enemies){
      assert.ok(e.boss && e.raid.def.patterns.length);
      assert.ok(!e.raid.def.patterns.some(p=>p.kind==='summon'));
    }
    s.enemies[0].hp=0;
    G.tickGauntlet(s,D,2);
    assert.equal(s.phase,'fight');
    assert.notEqual(s.raidBoss,s.enemies[0].eid);
    G.tickGauntlet(s,D,14);
    assert.equal(s.enemies.length,3);
  }
});
test('일일 도전·맞춤 전투와 노멀 1~12장에는 세계 규칙이 개입하지 않는다',()=>{
  for(const s of [create('hard',13,{daily:{rule:'rush',day:1}}),create('hard',13,{plan:[{ids:['normal'],wave:1}]}),create('normal',12)]){
    assert.equal(s.world,undefined);
    assert.ok(!s.plan.some(p=>p.trio));
  }
});
test('봉화 직전 전령 생존 여부가 중앙 돌파와 증원 시기를 결정한다',()=>{
  const a=start(create('hard')),b=start(create('hard'));
  for(const s of [a,b]) {
    s.encTime=8;
    tickWorldBattle(s,G.styleOf);
    assert.equal(s.worldFight.deadline,null);
    assert.equal(s.worldFight.rally,null);
    s.hanta.beat='clash';tickWorldBattle(s,G.styleOf);
    assert.equal(s.worldFight.deadline,8+s.world.at);
    s.encTime=s.worldFight.deadline;
    s.hanta.waves=[{at:.45}];
  }
  a.enemies.find(e=>e.eid===a.worldFight.herald).hp=0;
  tickWorldBattle(a,G.styleOf);tickWorldBattle(b,G.styleOf);
  assert.equal(worldOrder(a),'front');assert.equal(worldOrder(b),'middle');
  assert.equal(a.hanta.waves[0].at,.45);assert.equal(b.hanta.waves[0].at,1);
});
test('밀물에 지상 근접조만 우회한다. 물이 빠지면 정상 합류한다',()=>{
  const s=start(create('hardcore'));
  const [tank,archer,bird]=s.field;
  tank.seat=0;archer.seat=3;bird.seat=6;bird.flying=true;
  s.encTime=s.world.at;tickWorldBattle(s,x=>x===archer?'ranged':'bruiser');
  assert.ok(crossingTide(s,tank));assert.ok(!crossingTide(s,bird));assert.ok(!crossingTide(s,archer));
  s.encTime+=s.world.duration;tickWorldBattle(s,G.styleOf);assert.equal(s.worldFight.flood,null);
  assert.ok(!crossingTide(s,tank));
});
test('신계는 서로 다른 동물이 5초 안에 조건을 이뤄야 하며 마나는 한 번만 얻는다',()=>{
  const s=start(create('god',1));
  const hit=i=>worldNote(s,{kind:'hit',side:'e',d:-10,by:{side:'u',id:s.field[i].uid},id:1},G.styleOf);
  s.mana=0;hit(0);hit(0);assert.equal(s.mana,0);
  s.time+=5.1;hit(1);assert.equal(s.mana,0);
  hit(0);assert.equal(s.mana,10);hit(1);assert.equal(s.mana,10);
});
test('중앙 유물은 한 교전의 첫 아군 점령에만 마나를 주며 상한을 넘지 않는다',()=>{
  for(const [before,after] of [[12,27],[97,100]]){
    const s=start(create('hard'));
    s.mana=before;s.charging=false;
    for(const side of ['e','u','u']){
      s.hanta.owner=null;s.hanta.grab=side==='e'?-1:1;
      tickHanta(s,0,G.styleOf);
      assert.equal(s.mana,side==='u'?after:before);
    }
  }
});
test('결전에는 일곱 번째 자리의 천적도 참가하며 대기 동물과 임시 동료는 전투 후 원래대로 돌아간다',()=>{
  const field=Array.from({length:7},(_,seat)=>({seat,hp:1,uid:seat+1}));
  const s={field,seats:[1,2,3,4,5,6,7,null,null],bench:[{seat:null,hp:2,uid:8}],pool:[]};
  councilTeam(s,null,7);
  assert.deepEqual(s.field.map(u=>u.uid),[1,2,3,4,5,7]);
  releaseTeam(s);
  assert.deepEqual(s.seats,[1,2,3,4,5,6,7,null,null]);
  s.field=field.slice(0,4); s.seats.fill(null,4);
  councilTeam(s,()=>({uid:9,hp:1,councilGuest:true}));
  assert.deepEqual(s.field.map(u=>u.uid),[1,2,3,4,8,9]);
  releaseTeam(s);
  assert.equal(s.bench[0].seat,null);
  assert.equal(s.field.length,4);
});

test('창세궁에서는 평타와 자신의 회복을 기술 연계로 세지 않는다',()=>{
  const s=start(create('god',13));
  s.mana=99;
  const note=(i,big)=>worldNote(s,{kind:'hit',side:'e',d:-5,by:{side:'u',id:s.field[i].uid},id:1,cause:'a1',big},G.styleOf);
  worldNote(s,{kind:'heal',side:'u',d:2,by:{side:'u',id:s.field[0].uid},id:s.field[0].uid},G.styleOf);
  note(0,false);note(1,false);
  assert.equal(s.worldFight.joined,undefined);
  note(0,true);note(1,true);
  assert.deepEqual(s.worldFight.joined,s.field.slice(0,2).map(u=>u.uid));
  assert.equal(s.worldFight.mana,1);
  assert.equal(s.mana,100);
});
