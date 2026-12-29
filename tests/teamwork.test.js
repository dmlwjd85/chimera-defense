import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData,withoutRoles} from './helpers.js';
import {createGauntlet,tickGauntlet,rollTaunt,startEncounter} from '../src/logic/gauntlet.js';

const D=withoutRoles(loadData());
const run=(s,d,until)=>{
  const events=[];
  s.events.length=0;
  for(let i=0;i<500&&s.phase==='fight';i++){
    tickGauntlet(s,d,.05);
    events.push(...s.events);
    s.events.length=0;
    if(until(events))break;
  }
  return events;
};
test('도발은 면역을 먼저 판정한다. 기본 성공 64%, 실패 16%, 면역 20%',()=>{
  const tally={immune:0,miss:0,success:0};
  for(let i=0;i<100;i++)for(let j=0;j<100;j++){
    const rolls=[(i+.5)/100,(j+.5)/100];
    tally[rollTaunt(()=>rolls.shift())]++;
  }
  assert.deepEqual(tally,{success:6400,miss:1600,immune:2000});
});
for(const [result,chance,immune] of [['success',1,0],['immune',1,1],['miss',0,0]]){
  test('도발 '+result+' 판정이 실제 다음 공격 대상을 결정한다',()=>{
    const d={...D,config:{...D.config,gauntlet:{...D.config.gauntlet,tauntChance:chance,tauntImmunity:immune}}};
    const s=createGauntlet(d,'forest-1',1,{});
    const before=run(s,d,events=>events.some(e=>e.type==='tauntRoll'));
    const call=before.find(e=>e.type==='helpCall');
    const roll=before.find(e=>e.type==='tauntRoll');
    assert.equal(roll.result,result);
    assert.equal(s.field.find(u=>u.uid===call.uid).speciesId,'dog');
    assert.equal(s.field.find(u=>u.uid===call.for).speciesId,'rabbit');
    assert.ok(before.some(e=>e.type==='act'&&e.side==='e'&&e.uid===call.for&&e.dmg>0));
    const hit=e=>e.type==='act'&&e.side==='e'&&e.eid===call.eid;
    const after=run(s,d,events=>events.some(hit));
    assert.equal(after.find(hit).uid,result==='success'?call.uid:call.for);
  });
}
test('응급처치 요청 후 치료하고 공격 버프를 한 번만 건다',()=>{
  const s=createGauntlet(D,'forest-1',2,{});
  const events=run(s,D,es=>es.some(e=>e.song));
  const call=events.find(e=>e.type==='medicCall');
  const heal=events.find(e=>e.type==='firstAid');
  assert.ok(events.indexOf(call)<events.indexOf(heal)&&events.indexOf(heal)<events.findIndex(e=>e.song));
  assert.ok(heal.amt>0);
  assert.equal(heal.to,call.uid);
  assert.equal(heal.uid,call.medic);
  assert.equal(s.allyBuffs.filter(b=>b.stat==='dmg'&&b.percent===5).length,1);
  startEncounter(s,D);
  assert.equal(s.teamwork.aid,undefined);
  assert.equal(s.teamwork.song,undefined);
  assert.ok(s.enemies.every(e=>!e.chase));
});
test('치료하러 가는 중 서포터가 쓰러지면 예약된 회복과 버프를 취소한다',()=>{
  const s=createGauntlet(D,'forest-1',2,{});
  run(s,D,es=>es.some(e=>e.type==='medicCall'));
  const u=s.field.find(u=>u.uid===s.teamwork.aid.from);
  u.down=true; u.hp=0;
  const events=run(s,D,()=>!s.teamwork.aid);
  assert.equal(s.teamwork.aid,null);
  assert.ok(!events.some(e=>e.type==='firstAid'||e.song));
});
test('기절한 탱커도 서포터의 응급처치를 받을 수 있다',()=>{
  const s=createGauntlet(D,'forest-1',2,{});
  run(s,D,es=>es.some(e=>e.type==='medicCall'));
  const patient=s.field.find(u=>u.uid===s.teamwork.aid.to);
  patient.stunLeft=3;
  const events=run(s,D,()=>!s.teamwork.aid);
  assert.ok(events.some(e=>e.type==='firstAid'&&e.to===patient.uid&&e.amt>0));
});
