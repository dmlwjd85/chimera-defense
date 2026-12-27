import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, frontSuggestion, swapStarter, recoverLineup, recoveryPlan, reviveUnit, healUnits, unitsIn } from '../src/logic/gauntlet.js';
import { legendDeparture } from '../src/logic/meta.js';

const D = loadData();
const pool = ['fox', 'crow', 'dog', 'rabbit', 'rooster', 'bighorn'];
const legend = { kind:'base', speciesId:'fox', name:'구미호' };
const camp = (opts = {}) => createGauntlet(D, 'forest-2', 21, { prelude:true, pool, ...opts });

test('다음 출전 모습과 실제 전설이 일치하고 키메라는 이름 유지', () => {
  const s = camp({legend});
  assert.equal(legendDeparture(legend, D), s.field.find(u => u.legend).stats.name);
  assert.equal(legendDeparture({kind:'chimera', name:'치즈 도둑'}, D), '치즈 도둑');
});

test('사연과 데려온 여우가 겹치면 일반 여우를 교체하도록 추천하고 직접 선택할 때만 바꿈', () => {
  const s = camp({legend});
  const before = s.field.slice();
  const q = frontSuggestion(s,D);
  assert.deepEqual(q, { uid:before[0].uid, from:'fox', to:'dog' });
  assert.deepEqual(s.field, before);
  assert.ok(swapStarter(s,D,q.uid,q.to).ok);
  assert.ok(s.field.includes(before[2]));
  assert.equal(frontSuggestion(s,D),null);
  assert.equal(new Set(s.pool).size, pool.length);
});

test('막기 역할이 이미 있거나 후보가 없으면 추천하지 않고 일일 도전도 제외', () => {
  assert.equal(frontSuggestion(camp(),D),null);
  assert.equal(frontSuggestion(camp({legend,pool:['fox','crow','rabbit']}),D),null);
  assert.equal(frontSuggestion({...camp({legend}),daily:true},D),null);
});

function injuries(n, feathers = 0) {
  const s=camp({startUnits:6});
  s.prelude=false;
  s.gold=250;
  s.feathers=feathers;
  for (const u of s.field.slice(0,n)) Object.assign(u,{resting:true, injured:2, hp:1});
  return s;
}

test('부상 네 마리 전원 복귀는 깃털과 인상분을 포함해 개별 치료와 동일', () => {
  for (const feathers of [0,1,5]) {
    const s=injuries(4,feathers), manual=injuries(4,feathers);
    const plan=recoveryPlan(s,D);
    assert.equal(plan.ready,2);
    assert.equal(plan.emergency,false);
    assert.equal(plan.feathers,Math.min(feathers,4));
    for (const u of unitsIn(manual)) if (u?.resting) assert.ok(reviveUnit(manual,D,u.uid).ok);
    assert.equal(plan.cost, s.gold-manual.gold);
    assert.ok(recoverLineup(s,D).ok);
    assert.equal(s.gold,manual.gold);
    assert.equal(s.revives,manual.revives);
    assert.equal(s.feathers,manual.feathers);
    assert.deepEqual(s.field,manual.field);
    assert.equal(recoveryPlan(s,D),null);
    assert.equal(recoverLineup(s,D).ok,false);
  }
});

test('금화가 부족하면 깃털과 금화를 모두 보존하고 출전 중인 친구만 회복 가능', () => {
  const s=injuries(4,1);
  s.gold=recoveryPlan(s,D).cost-1;
  const before = [s.gold, s.feathers, s.revives];
  assert.equal(recoverLineup(s,D).reason,'gold');
  assert.deepEqual([s.gold,s.feathers,s.revives],before);
  assert.equal(recoveryPlan(s,D).injured.length,4);
  s.field[5].hp--;
  assert.ok(healUnits(s,D).ok);
  assert.equal(recoveryPlan(s,D).injured.length,4);
});

test('긴급 출전은 한 마리 이하일 때만, 전투 도중과 다른 모드에는 복귀 버튼 없음', () => {
  const s=injuries(5);
  assert.equal(recoveryPlan(s,D).emergency,true);
  for (const opts of [{phase:'fight'},{daily:true},{endless:true},{duel:{}},{prelude:true}]) {
    assert.equal(recoveryPlan({...s,...opts},D),null);
  }
});

test('다음 판에 똑같은 카드를 중복 표시하지 않고 특성이 다른 친구는 남긴다', async () => {
  const { legendShown } = await import('../src/logic/meta.js');
  const c = { kind:'chimera', name:'치즈 도둑', traits:[], parts:['fox','mouse'] };
  const withTrait = { ...c, traits:[{id:'brave'}] };
  assert.deepEqual(legendShown([c,{ ...c },withTrait]),[c,withTrait]);
});

test('9스테이지 보스 재도전은 부상자 전원 치료를 못 해도 공방 복귀를 안내한다', async () => {
  const { forgeOptions } = await import('../src/logic/fusionForge.js');
  const { forgeFusion } = await import('../src/logic/gauntlet.js');
  const s = createGauntlet(D,'stage-9',17,{prelude:true,pool,legend});
  s.prelude=false;
  s.enc=s.plan.length-1;
  s.gold=0;
  for (const u of s.field) Object.assign(u,{resting:true,injured:1,hp:1});
  assert.equal(recoveryPlan(s,D).forgeReturn,false);
  const u=s.field.find(u=>!u.legend);
  u.stage='spirit';
  assert.equal(recoveryPlan(s,D).forgeReturn,true);
  const plan=forgeOptions(s,D).find(p=>p.deploy);
  assert.equal(plan.a.uid,u.uid);
  assert.ok(forgeFusion(s,D,plan.key).ok);
  assert.equal(s.gold,0);
  assert.equal(recoveryPlan(s,D).forgeReturn,false);
  assert.equal(recoveryPlan(s,D).emergency,true);
  assert.equal(recoveryPlan(s,D).ready,1);
});
