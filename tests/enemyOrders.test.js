import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { snapshotRun,restoreRun } from '../src/logic/runSave.js';
import { forgeOptions } from '../src/logic/fusionForge.js';
import { markTarget,orderFor,pressureMass,pressureLoss,tacticAt,notePressure } from '../src/logic/enemyOrders.js';
import { fieldHunter,huntGuide,requiredPrey } from '../src/logic/predators.js';
import { damageGate,orderBase } from '../src/logic/bases.js';
import { sneakPick } from '../src/logic/siege.js';

const D=loadData();
function prepare(id, options={}) {
  return G.createGauntlet(D,id,199,{prelude:true,pool:['dog','rabbit','rooster','fox','crow','bighorn'],...options});
}
function camp(opts) {
  const s=prepare('forest-1',opts);
  s.enc=s.plan.length-1; s.prelude=false; s.firstFusion=true;
  const pair=forgeOptions(s,D).find(o=>o.ready && o.a.speciesId!=='bighorn' && o.b.speciesId!=='bighorn');
  assert.ok(G.forgeFusion(s,D,pair.key).ok);
  return s;
}

test('보스전은 합성 후에도 천적 필수, 취소·이어하기는 손실 없이, 지원은 선제타 후 귀환',()=>{
  const s=restoreRun(snapshotRun(camp()),D), before=snapshotRun(s);
  assert.equal(requiredPrey(s),'boss_boar');
  assert.ok(!fieldHunter(s,D));
  assert.equal(G.nextEncounter(s,D).reason,'hunterRequired');
  assert.equal(G.nextEncounter(s,D,'rabbit').reason,'hunterRequired');
  assert.equal(snapshotRun(s),before);
  const roster=s.seats.slice(), loan=G.huntSupport(s,D);
  assert.equal(loan.species,'bighorn');
  assert.ok(G.nextEncounter(s,D,loan.species).ok);
  const uid=s.huntLoan.uid;
  for(let i=0;i<100 && !s.huntSeal.struck;i++)G.tickGauntlet(s,D,.05);
  assert.ok(s.huntSeal.struck);
  assert.ok(s.hpLog.some(r=>r.cause==='천적 선제타' && r.by.id===uid && r.d<0));
  assert.equal(s.events.filter(e=>e.type==='hunterStrike').length,1);
  damageGate(s,s.field[0],1e7,'skirm');
  G.tickGauntlet(s,D,.1);
  assert.equal(s.result,'clear');
  assert.deepEqual(s.seats,roster);
  assert.ok(!s.field.some(u=>u.uid===uid));
});
test('가려진 보스 교전은 공개된 보스만 안내하고, 대기석이나 부상자는 출전으로 세지 않는다',()=>{
  const s=camp({tier:'hardcore'});
  assert.deepEqual(huntGuide(s,D,G.nextPreview(s,D)),[{id:'boss_boar'}]);
  const u=prepare('stage-5',{pool:['bighorn']}).field[0];
  u.uid=1000;
  s.bench[0]=u;
  assert.ok(!fieldHunter(s,D));
  s.bench[0]=null;s.field.push(u);s.seats[8]=u.uid;u.seat=8;u.resting=true;
  assert.ok(!fieldHunter(s,D));
  u.resting=false;
  assert.equal(fieldHunter(s,D),u);
});
test('전장마다 다른 지시, 13장에서는 6초마다 표적 전환, 특수 모드 제외',()=>{
  assert.equal(new Set(D.stages.map(st=>orderFor(st.id).key)).size,13);
  const s=prepare('stage-13');
  G.nextEncounter(s,D);
  assert.deepEqual([0,5.99,6,12,18].map(t=>tacticAt({...s,encTime:t})),['middle','middle','medic','gate','middle']);
  const d=prepare('stage-7',{daily:{day:1,rule:'rush'}});
  G.nextEncounter(d,D);assert.equal(d.orders,null);
});
test('중앙 쐐기는 실제 중앙에서 출발하고 중앙 탱커로 전진 압박을 줄인다',()=>{
  const s=prepare('stage-7');
  const lay=G.enemyLayout(s,D,{ids:['normal','fast','fast']});
  assert.deepEqual(lay.seats,[1,4,7]);
  G.nextEncounter(s,D);
  const center=s.field.find(u=>u.seat===1);
  assert.equal(markTarget(s,{},s.field,G.styleOf),center);
  const guarded=pressureMass(s,s.enemies,G.styleOf);
  center.seat=0;
  assert.ok(pressureMass(s,s.enemies,G.styleOf)>guarded);
  for(let i=0;i<78;i++)G.tickGauntlet(s,D,.05);
  assert.equal(s.hanta.beat,'clash');
});
test('성문 기습은 소수로도 출발하고 수비 명령·도발·몸싸움에 대응한다',()=>{
  const s=prepare('stage-10');
  G.nextEncounter(s,D);
  const x=s.enemies[0];
  s.enemies=[x]; s.clashes=[];
  assert.equal(sneakPick(s,'e',e=>e.style),x);
  x.pinnedBy=1;assert.equal(sneakPick(s,'e',e=>e.style),null);
  x.pinnedBy=null;s.clashes=[{eid:x.eid,uid:1}];
  assert.equal(sneakPick(s,'e',e=>e.style),null);s.clashes=[];
  const before=pressureMass(s,[x],G.styleOf);
  orderBase(s,'u');
  assert.ok(pressureMass(s,[x],G.styleOf)<before);
  damageGate(s,x,2,'skirm',true);damageGate(s,x,2,'skirm',true);
  assert.match(pressureLoss(s,D).why,/기습 2회/);
});
test('치료사·단독·부상·주포·합성·측면 노림은 실제 후보와 남은 체력을 본다',()=>{
  const party=[{seat:0,hp:90,maxHp:100,stats:{damage:50},stage:'spirit'},
    {seat:2,hp:87,maxHp:100,stats:{damage:95},role:'support'},
    {seat:5,hp:25,maxHp:100,stats:{damage:10,range:3}}];
  const find=(key,encTime=0)=>party.indexOf(markTarget({orders:{key},encTime},{ranged:true},party,u=>u.role));
  assert.equal(find('medic'),1);assert.equal(find('air'),2);assert.equal(find('isolate'),0);
  assert.equal(find('ace'),1);assert.equal(find('myth'),0);assert.equal(find('finish'),2);
  assert.equal(find('flank'),0);assert.equal(find('flank',5),2);
});
test('패배 분석은 피격 실측 기반으로, 전멸 후 공성·아군 피해·지속 피해를 오인하지 않는다',()=>{
  const s=prepare('forest-3');
  G.nextEncounter(s,D);
  const u=s.field[0],e=s.enemies[0],hit={side:'u',by:{side:'e',id:e.eid},id:u.uid,d:-12};
  notePressure(s,{...hit,kind:'dot'});notePressure(s,{...hit,by:null});
  assert.equal(pressureLoss(s,D),null);
  for(let i=0;i<4;i++)notePressure(s,hit);
  s.field.forEach(a=>a.down=true);
  damageGate(s,e,1e7,'bruiser');
  const why=G.lossWhy(s,D);
  assert.match(why.why,/4회/);assert.ok(why.why.includes(u.stats.name));assert.match(why.tip,/탱커/);
  assert.equal(s.orders.contested,0);
});
test('가운데가 이미 막혔을 때는 교대를, 습지에서 지상 적이 주적이면 그 천적을 추천',()=>{
  for(const [id,expected] of [['stage-7',/교대/],['forest-2',/천적/]]){
    const s=prepare(id);G.nextEncounter(s,D);
    const u=s.field[0],e=s.enemies[0];
    e.id='tough';
    for(let i=0;i<5;i++)notePressure(s,{side:'u',by:{side:'e',id:e.eid},id:u.uid,d:-20});
    assert.match(G.lossWhy(s,D).tip,expected);
  }
});
