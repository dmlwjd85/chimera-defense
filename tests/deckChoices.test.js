import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, takeReward, moveAnimal, mergeOddsG, rollRewards, buyExtraReward } from '../src/logic/gauntlet.js';
import { prepareChoices, featured, draftGoal, teamLinks, beginLinks, triggerLinks } from '../src/logic/deckChoices.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import { makeUnit } from '../src/logic/battle.js';
import { recoil } from '../src/scenes/frontline.js';

const D=loadData();
function round(enc,attrs={}) {
  const s=createGauntlet(D,'forest-2',351,{prelude:true,pool:['fox','crow','dog','rabbit','rooster','bighorn']});
  Object.assign(s,{prelude:false,enc,gold:9999},attrs);
  s.offer=rollRewards(s,D);
  prepareChoices(s,D,{boss:false});
  return s;
}
const adult=(s,speciesId)=>makeUnit(s,D,{kind:'base',stage:'adult',speciesId,parts:null});
test('첫 키메라 확정은 이어 하기에도 한 번만 적용하고 물약은 남긴다',()=>{
  const s=restoreRun(snapshotRun(round(1,{genePotion:1})),D);
  const from={where:'bench',index:0},to={where:'bench',index:1};
  s.rng=()=>.999;
  for(const first of [true,false]){
    s.bench[0]=adult(s,'fox'); s.bench[1]=adult(s,'crow');
    assert.equal(mergeOddsG(s,D,from,to).chance===100,first);
    assert.ok(moveAnimal(s,D,from,to).ok);
    assert.equal(s.bench[1].kind,first?'chimera':'weak');
    assert.equal(s.genePotion,first?1:0);
    assert.equal(s.firstFusion,false);
  }
});
test('특별 영입 미리보기와 지급 단계가 일치하고 추가 구매는 정상 단계다',()=>{
  const s=round(3,{firstFusion:true});
  s.field=[adult(s,'fox')];
  s.offer.globe[0]={speciesId:'rabbit',traits:[]};
  const goal=draftGoal(s,D,'rabbit',{});
  assert.equal(goal.cost,0); assert.equal(goal.chance,100);
  assert.equal(takeReward(s,D,'globe',0).unit.stage,'adult');
  assert.ok(buyExtraReward(s,D).ok);
  assert.equal(featured(s),false);
  assert.equal(takeReward(s,D,'globe',0).unit.stage,'young');
});
test('특별 먹이와 유물은 택일하며 일반 정비와 구분한다',()=>{
  const s=round(6);
  assert.equal(takeReward(s,D,'food',s.field[0].uid).unit.stage,'adult');
  assert.ok(!takeReward(s,D,'relic',s.offer.relic[0]).ok);
  for(const n of [2,3,6,9]){
    const r=round(n);
    assert.ok(takeReward(r,D,'relic',r.offer.relic[0]).ok);
    assert.equal(r.genePotion??0,n===2?0:1);
  }
});
test('대전·일일·무한·진화 튜토리얼은 제외하고 신계 6회차에 전용 유물을 제시한다',()=>{
  for(const flag of ['duel','daily','endless','tutorial'])assert.ok(!featured(round(3,{[flag]:true})));
  assert.ok(featured(round(6,{tutorial:true})));
  const r=round(6,{tier:'god'});
  if(r.offer.dropped!=='relic')assert.equal(r.offer.relic.filter(k=>k==='god_gene').length,1);
});
test('버티고 반격은 맞붙은 적에게만 적용되며 재사용 대기 및 동료 상태를 확인한다',()=>{
  const s=round(2), u=adult(s,'dog'), mate=adult(s,'ant');
  s.field=[u,mate];s.time=1;
  const t={hp:20,eid:10,gauge:.8};
  beginLinks(s);
  assert.equal(triggerLinks(s,u,t).length,0);
  s.clashes=[{uid:u.uid,eid:t.eid}];
  assert.equal(triggerLinks(s,u,t).length,1);
  assert.ok(t.gauge<.8);
  assert.equal(triggerLinks(s,u,t).length,0);
  s.time+=5;mate.down=true;
  assert.equal(triggerLinks(s,u,t).length,0);
  assert.equal(teamLinks(s,['iron_hoof']).length,1);
});
test('피격 반동은 초반에 정점에 도달하고 제자리로 돌아온다',()=>{
  assert.deepEqual([0,.29,1].map(recoil),[0,1,0]);
});
