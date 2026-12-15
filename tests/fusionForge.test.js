import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from './helpers.js';
import {createGauntlet,tutorGrow,nextEncounter,forgeFusion,moveAnimal,tickGauntlet} from '../src/logic/gauntlet.js';
import {needsFusion,forgeOptions,wardLayers,trainFusions} from '../src/logic/fusionForge.js';
import {prepareChoices} from '../src/logic/deckChoices.js';
import {snapshotRun,restoreRun} from '../src/logic/runSave.js';
const d=loadData();
function camp(options={}) {
 const s=createGauntlet(d,'forest-2',351,{prelude:true,pool:['dog','crow','rabbit','fox'],...options});
 s.prelude=false;s.enc=s.plan.length-1;s.firstFusion=true;
 return s;
}
test('모든 일반 스테이지에서 성체만으로 보스에 진입 불가, 뒤로 가도 보상과 생명 보존',()=>{
 for(const stage of d.stages.filter(x=>x.boss && x.id!=='arena')){
  const s=createGauntlet(d,stage.id,133,{prelude:true});
  s.enc=s.plan.length-1;s.prelude=false;
  for(const u of [...s.field])tutorGrow(s,d,u.uid);
  const before=snapshotRun(s);
  assert.equal(nextEncounter(s,d).reason,'fusionRequired');
  assert.equal(snapshotRun(s),before);
 }
});
test('첫 합성 후에는 연성석으로 결과가 보장되며 중복 지급이나 물약 차감이 없다',()=>{
 let s=camp({startUnits:4});
 for(const u of [...s.field])tutorGrow(s,d,u.uid);
 s.enc=3;s.offer={taken:'food'};s.genePotion=1;
 prepareChoices(s,d,{});prepareChoices(s,d,{});
 assert.equal(s.stones,1);
 const p=forgeOptions(s,d).find(x=>x.a.speciesId==='dog'&&x.b.speciesId==='rabbit');assert.equal(forgeFusion(s,d,p.key).kind,'chimera');
 assert.equal(forgeFusion(s,d,p.key).ok,false);
 assert.equal(s.stones,1);
 s=restoreRun(snapshotRun(s),d);
 const q=forgeOptions(s,d).find(x=>x.odds.stone);
 assert.ok(q);s.rng=()=>.999;
 assert.equal(forgeFusion(s,d,q.key).kind,'chimera');
 assert.equal(s.stones,0);assert.equal(s.genePotion,1);
});
test('재료 부족 시에도 보스 정비에서 두 친구를 합성하고 결계를 직접 부순다',()=>{
 const s=camp();
 const p=forgeOptions(s,d)[0];assert.ok(p.ready && p.assist);
 const r=forgeFusion(s,d,p.key);
 assert.equal(r.kind,'chimera');assert.equal(s.field.length,2);
 assert.equal(needsFusion(s),false);assert.equal(nextEncounter(s,d).ok,true);
 assert.equal(s.ward.left,3);
 for(let i=0;i<300&&s.ward.left>0&&s.phase==='fight';i++)tickGauntlet(s,d,.05);
 assert.ok(s.events.some(e=>e.type==='wardHit' && e.uid===r.unit.uid));
 assert.equal(s.ward.left,0);
});
test('대기석은 결계를 못 깨며 실제 출전해 먼저 이긴 만큼 두 겹까지 줄인다',()=>{
 const s=camp(),r=forgeFusion(s,d,forgeOptions(s,d)[0].key);
 s.enc=4;trainFusions(s);trainFusions(s);trainFusions(s);
 assert.equal(wardLayers(s),1);
 const to={where:'bench',index:0};moveAnimal(s,d,r.to,to);
 s.enc=s.plan.length-1;
 assert.ok(needsFusion(s));
 const p=forgeOptions(s,d).find(x=>x.deploy);assert.ok(p);
 assert.equal(forgeFusion(s,d,p.key).unit.uid,r.unit.uid);
 nextEncounter(s,d);assert.equal(s.ward.left,1);
});
test('한 마리만 남은 판도 영물 복구 가능, 특수 모드는 영향 없음',()=>{
 const s=camp({startUnits:1});const n=s.bench.length;
 assert.equal(forgeFusion(s,d,forgeOptions(s,d)[0].key).kind,'spirit');
 assert.equal(s.bench.length,n);assert.equal(s.field.length,1);
 assert.equal(needsFusion(s),false);
 for(const flag of ['endless','daily','duel']){
  const st=camp();st[flag]={};
  assert.equal(needsFusion(st),false);
  assert.deepEqual(forgeOptions(st,d),[]);
 }
});

test('출발 때 가져온 전설은 새 합성으로 계산하지 않고, 혼자 남아도 원래 짝으로 재합성한다',()=>{
 const r=d.recipeByPair['crow+fox'];
 const s=camp({startUnits:1,legend:{kind:'chimera',speciesId:r.id,parts:r.parts}});
 assert.equal(s.field.length,1);assert.ok(needsFusion(s));
 const p=forgeOptions(s,d)[0];assert.equal(p.rebind,true);
 const result=forgeFusion(s,d,p.key);
 assert.equal(result.kind,'chimera');assert.equal(result.unit.speciesId,r.id);
 assert.equal(needsFusion(s),false);
});
