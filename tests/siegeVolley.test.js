import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { orderBase, gateLost } from '../src/logic/bases.js';
import { rush, tickHanta, prizeStatus } from '../src/logic/hanta.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import { forgeOptions } from '../src/logic/fusionForge.js';
import { volleyPlan, tickVolley, counterDamage, breakSalvo, barrierOffer, defendVolley, BARRIER_MANA } from '../src/logic/siegeVolley.js';

const D=loadData();
function camp(stage=7,n=9,opts={}) {
  const s=G.createGauntlet(D,stage<=3?'forest-'+stage:'stage-'+stage,475,
    {prelude:true,pool:['dog','rabbit','fox','crow','rooster','bighorn'],...opts});
  s.enc=n-1; s.prelude=false;
  return s;
}
const move=(s,a,b)=>assert.ok(G.moveAnimal(s,D,{where:'seat',index:a},{where:'seat',index:b}).ok);
function start(s) {
  assert.ok(G.nextEncounter(s,D,G.huntSupport(s,D)?.species).ok);
  for(let i=0;s.charging && i<50;i++)G.tickGauntlet(s,D,.05);
  return s.hanta.volley;
}
test('정찰에는 난수 소비가 없고 깃발을 다시 열어도 배치와 포격 시점이 같다',()=>{
  const s=camp(),raw=snapshotRun(s);
  const v=volleyPlan(s);
  assert.equal(v.key,'wings');assert.equal(v.prepared,false);
  assert.equal(snapshotRun(s),raw);
  const copy=restoreRun(raw,D);
  assert.deepEqual(volleyPlan(copy),v);
  assert.equal(start(copy).at,v.at);
});
test('초반·상위 난이도·특수 모드·튜토리얼·구형 전장에는 포격이 없다',()=>{
  for(const stage of [1,2])for(let n=1;n<=12;n++)assert.equal(volleyPlan(camp(stage,n)),null);
  const s=camp();
  for(const attrs of [{duel:{}},{daily:{}},{hard:true},{tier:'god'},{tutorial:true},{endless:true},{huntBattle:false},{lesson:'dive'}])
    assert.equal(volleyPlan({...s,...attrs}),null);
});
test('같은 출발 덱에서 위·아래 앞칸을 지키면 막고, 뚫리면 실제 성벽이 무너진다',()=>{
  const a=camp(),b=camp();
  move(b,1,0);move(b,4,2);
  assert.ok(volleyPlan(b).prepared);
  for(const s of [a,b]) {
    const v=start(s),gate=s.hanta.gate.u;
    s.encTime=v.at-.01;tickVolley(s);assert.equal(gate.hp,gate.max);
    s.encTime=v.at;tickVolley(s);tickVolley(s);
    assert.equal(v.hits+v.stops,1);
    s.encTime=v.at;tickVolley(s);
  }
  assert.equal(gateLost(a),'u');assert.match(G.lossWhy(a,D).why,/포격 2회/);
  assert.equal(b.hanta.gate.u.hp,b.hanta.gate.u.max);
  assert.equal(b.hanta.volley.stops,2);
});
test('돌격은 예고 마지막 3초에만 포격 한 발을 막고 성벽 방어 지시는 직격만 막는다',()=>{
  for(const delta of [3.1,3,1]){
    const s=camp(),v=start(s);s.encTime=v.at-delta;
    assert.ok(rush(s).ok);
    assert.equal(v.stops,delta<=3?1:0);
    orderBase(s,'u');s.encTime=v.at;tickVolley(s);
    assert.equal(v.hits,1);
  }
  const s=camp(10,2),v=start(s);
  orderBase(s,'u');s.encTime=v.at;tickVolley(s);assert.equal(v.stops,1);
  orderBase(s,'u');s.encTime=v.at;tickVolley(s);assert.equal(v.hits,1);
});
test('배치 판정은 무료 천적 합류 전으로 고정되고 늦은 보스의 폭발 피해 대응은 한 번뿐이다',()=>{
  for(const how of ['parry','rush','spent']) {
    const s=camp(12,12,{pool:['dog','rabbit','bighorn']});
    s.firstFusion=true;
    const pair=forgeOptions(s,D).find(o=>o.ready && [o.a,o.b].every(u=>['dog','rabbit'].includes(u.speciesId)));
    assert.ok(G.forgeFusion(s,D,pair.key).ok);
    for(const u of s.field) if(u.seat%3===1)move(s,u.seat,[0,2,3,5,6,8].find(i=>s.seats[i]==null));
    assert.ok(G.huntSupport(s,D));
    const expected=volleyPlan(s),v=start(s);
    assert.ok(expected.prepared && v.prepared);
    const boss=s.enemies.find(e=>e.id===s.stage.boss);
    const dmg=counterDamage(s,boss,boss.hp*3,false);
    assert.ok(Math.abs((boss.hp-dmg)/boss.maxHp-.4)<.00001);
    assert.ok(v.enraged);
    assert.ok(counterDamage(s,boss,50,true)>counterDamage(s,boss,50,false));
    if(how==='parry')breakSalvo(s,'parry');
    else if(how==='rush'){s.encTime=v.at-2;assert.ok(rush(s).ok);}
    else {s.encTime=v.at;tickVolley(s);s.encTime=v.at;tickVolley(s);}
    assert.equal(v.enraged,false);
    assert.equal(v.hits,how==='spent'?2:0);
    assert.equal(counterDamage(s,boss,99999,false),99999);
  }
});

test('포격 방어는 돌격 대기 중에도 한 발씩, 처음은 무료, 이후 마력 20',()=>{
  const s=camp(),v=start(s);
  assert.ok(rush(s).ok);
  s.mana=0;
  s.encTime=v.at-4.01;
  assert.equal(defendVolley(s),false);
  s.encTime=v.at-4;
  assert.deepEqual(barrierOffer(s),{ready:true,cost:0,seconds:4});
  assert.ok(defendVolley(s));
  assert.equal(defendVolley(s),false);
  assert.equal(s.mana,0);
  assert.equal(v.stops,1);
  assert.equal(s.hanta.used,1);
  s.encTime=v.at-1;
  s.mana=BARRIER_MANA-1;
  assert.equal(defendVolley(s),false);
  s.mana=BARRIER_MANA;
  assert.ok(defendVolley(s));
  tickVolley(s);
  assert.equal(s.mana,0);
  assert.equal(v.stops,2);
  assert.equal(s.hanta.gate.u.hp,s.hanta.gate.u.max);
  s.encTime=v.at-1;
  s.phase='regroup';
  assert.equal(barrierOffer(s),null);
});

test('자동 배치나 수비로 막은 포격은 무료 방어를 소모하지 않는다',()=>{
  for (const s of [camp(),camp(10,2)]) {
    if (s.stage.id==='stage-7') { move(s,1,0);move(s,4,2); }
    const v=start(s);
    if (v.key==='guard') orderBase(s,'u');
    s.encTime=v.at-1;
    assert.equal(defendVolley(s),false);
    s.encTime=v.at;
    tickVolley(s);
    assert.equal(v.stops,1);
    assert.ok(v.barrier);
  }
});

test('반격포 한 발을 방어한 뒤 남은 한 발만 발사하고 끝난다',()=>{
  for (const first of [true,false]) {
    const s=camp(7,12);
    s.firstFusion=true;
    const pair=forgeOptions(s,D).find(o=>o.ready);
    assert.ok(G.forgeFusion(s,D,pair.key).ok);
    const v=start(s),boss=s.enemies.find(e=>e.id===s.stage.boss);
    counterDamage(s,boss,boss.maxHp,false);
    assert.ok(v.enraged);
    for(const shield of [first,!first]) {
      s.encTime=v.at-1;
      if (shield) assert.ok(defendVolley(s));
      else { s.encTime=v.at;tickVolley(s); }
    }
    assert.equal(v.rageHits,1);
    assert.equal(v.enraged,false);
    assert.equal(v.stops,1);
    assert.equal(gateLost(s),null);
  }
});

test('점령 표식은 소유권과 실제 감속 시간을 구별하고 우리 점령만 무료 방어를 채운다',()=>{
  for (const side of ['u','e','immune']) {
    const s=camp(),v=start(s),h=s.hanta;
    assert.equal(prizeStatus(s),null);
    h.perks.feather=side==='immune';
    h.grab=side==='u'?1:-1;
    v.barrier=false;
    tickHanta(s,0,G.styleOf);
    const p=prizeStatus(s);
    assert.equal(p.side,side==='u'?'u':'e');
    assert.equal(p.seconds,side==='immune'?0:4);
    assert.equal(v.barrier,side==='u');
    h.grab=-h.grab;
    s.time+=5;
    assert.deepEqual(prizeStatus(s),{side:p.side,seconds:0,remaining:0});
    h.owner=null;
    assert.equal(prizeStatus(s),null);
  }
});
