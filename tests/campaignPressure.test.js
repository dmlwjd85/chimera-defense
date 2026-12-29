import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, withoutRoles } from './helpers.js';
import { createGauntlet, startEncounter, tickGauntlet, tapShield, extraCost, healCost, gcfg } from '../src/logic/gauntlet.js';
import { pressureAt, campPressure } from '../src/logic/campaignPressure.js';

const data = withoutRoles(loadData());   // 역할 박자는 이긴 뒤 70%까지 채우므로, 난이도 곡선의 회복만 잴 때는 끔
const base = withoutRoles(loadData());
delete base.config.gauntlet.pressure;
const modes = [{},{hard:true},{tier:'hardcore'},{tier:'god'}];

function fight(d,stage,offset,opts={}) {
  const s = createGauntlet(d,stage,42,opts);
  s.enc = s.plan.length-offset;
  s.prelude = false;
  startEncounter(s,d);
  return s;
}

test('approach peaks on the last regular encounter in every campaign and tier', () => {
  for (const stage of data.stages) for (const opts of modes) {
    const s = createGauntlet(data,stage.id,33,opts);
    let prev = pressureAt(s,data,0);
    assert.equal(prev.hp,1);
    assert.equal(prev.attack,1);
    for (let i=1; i<s.plan.length-1; i++) {
      const next = pressureAt(s,data,i);
      assert.ok(next.hp >= prev.hp && next.attack >= prev.attack);
      assert.ok(next.recovery <= prev.recovery && next.gold <= prev.gold);
      assert.ok(next.extra >= prev.extra && next.medicine >= prev.medicine);
      prev = next;
    }
    assert.equal(prev.ramp,1);
    const final = fight(data,stage.id,1,opts);
    const boss = final.enemies.find(e=>e.id===stage.boss);
    assert.ok(boss.pressure.boss && boss.pressure.bossHp>1 && boss.pressure.bossAttack>1);
    assert.deepEqual(campPressure(final,data),prev);
  }
});

test('the actual penultimate fight, its payout, first aid and extra picks use the same ramp', () => {
  const old = fight(base,'forest-2',2);
  const s = fight(data,'forest-2',2);
  const p = pressureAt(s,data);
  assert.ok(s.enemies.every((e,i)=>e.maxHp>old.enemies[i].maxHp && e.attack>old.enemies[i].attack));
  const g = gcfg(data), idx = s.enc, before = s.gold;
  const u=s.field[0];
  u.hp=u.maxHp/2;
  const hp=u.hp;
  s.charging=false;
  for (const e of s.enemies) { e.hp=0; e.down=true; }
  tickGauntlet(s,data,.05);
  assert.equal(s.phase,'regroup');
  assert.equal(s.gold-before,Math.round((g.goldWin+idx*g.goldPerEnc)*p.gold));
  assert.ok(Math.abs((u.hp-hp)/u.maxHp-.03)<1e-8);
  assert.equal(extraCost(s,data),24);
  assert.ok(healCost(s,data,[u])>healCost(s,base,[u]));
  assert.equal(campPressure(s,data).ramp,1);
});

test('raid counter restores two ward layers once, telegraphs, and rewards only a perfect block', () => {
  for (const perfect of [true,false]) {
    const s=fight(data,'forest-1',1);
    const boss=s.enemies.find(e=>e.id===s.stage.boss);
    s.ward.left=0;
    boss.hp=boss.maxHp*.4;
    for (let i=0; i<150 && !s.bossWarn; i++) tickGauntlet(s,data,.05);
    assert.equal(s.bossWarn?.counter,true);
    assert.equal(s.ward.left,2);
    assert.ok(s.bossWarn.at-s.time>1);
    s.ward.left=0;
    const w=s.bossWarn;
    if (perfect) tickGauntlet(s,data,w.at-s.time-.45);
    assert.ok(tapShield(s,w.uids[0]).ok);
    tickGauntlet(s,data,w.at-s.time+.06);
    assert.equal(s.events.filter(e=>e.type==='bossCounter').length,1);
    assert.equal(s.events.some(e=>e.type==='counterParried'),perfect);
    if (perfect) assert.ok(boss.stunLeft>1.3);
    assert.equal(s.ward.left,0);
  }
});

test('daily, endless and duel battles keep independent rules and prices', () => {
  const s=fight(data,'forest-2',1);
  for (const opt of [{duel:{}},{daily:{}},{endless:true},{special:'daily'}]) {
    const other={...s,...opt};
    assert.equal(pressureAt(other,data),null);
    assert.equal(extraCost(other,data),extraCost(other,base));
  }
});

test('the 40% phase transition keeps the counter and a short ally shield can be extended for it', () => {
  const s=fight(data,'stage-7',1,{startUnits:6});
  const boss=s.enemies.find(e=>e.pressure);
  boss.raid.phase=1;
  boss.hp=boss.maxHp*.4;
  s.charging=false;
  tickGauntlet(s,data,.05);
  const w=s.bossWarn;
  assert.ok(w.counter);
  const target=s.field.find(u=>w.uids.includes(u.uid));
  target.shieldT=s.time+.3;
  assert.ok(tapShield(s,target.uid).ok);
  assert.ok(target.shieldT>w.at);
  assert.equal(tapShield(s,target.uid).ok,false);
  boss.hp-=1;
  tickGauntlet(s,data,.05);
  assert.equal(boss.raid.phase,2);
  assert.equal(s.bossWarn,w);
});

test('노멀 호수와 늪에서만 이른 결계 파괴에 첫 예고로 대응하고 방어 시간과 다음 주기를 지킨다',()=>{
  for (const id of ['stage-5','stage-8']) {
    const s = fight(data,id,1);
    const boss = s.enemies.find(e=>e.id===s.stage.boss);
    const start = boss.pressure.wardResponseFrom;
    assert.equal(start,2.5);
    assert.equal(fight(data,id,1,{hard:true}).enemies.find(e=>e.id===s.stage.boss).pressure.wardResponseFrom,undefined);
    s.charging=false;
    s.ward.left=0;
    s.encTime=start-.2;
    tickGauntlet(s,data,.05);
    assert.ok(!s.bossWarn);
    s.encTime=start;
    tickGauntlet(s,data,.05);
    assert.equal(s.bossWarn?.eid,boss.eid);
    assert.ok(Math.abs(s.bossWarn.at-s.time-gcfg(data).bossSkill.warn)<.001);
    assert.equal(boss.castCount,1);
    const next=boss.slamT;
    s.bossWarn=null;
    tickGauntlet(s,data,.05);
    assert.equal(boss.castCount,1);
    assert.ok(boss.slamT>0 && boss.slamT<next);
  }
  assert.equal(pressureAt(fight(data,'stage-9',1),data).wardResponseFrom,undefined);
});
