import {CombatClarity} from '../src/scenes/clarity.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadData} from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import {defaultSave,parseSave,battleOptions} from '../src/logic/meta.js';
import {damageGate} from '../src/logic/bases.js';
import {snapshotRun,restoreRun} from '../src/logic/runSave.js';
import {WORLD_IDS,WORLD_KEYS} from '../src/logic/worlds.js';
import {ARTS,TREE,LINKS,EFFECT,grade,branches,prizeFor,spellBook,selectPath,
  sealPreview,sealSteps,sealed,cracks,magicWard,pairReady,linkRequired} from '../src/logic/spellTree.js';

const D=loadData();
const pass=(S,i)=>{(S.stages[WORLD_IDS[i%13]]??={})[i<13?'cleared':WORLD_KEYS[Math.floor(i/13)]]=true;};
function cleared(n) {
  const S=defaultSave();
  for(let i=0;i<n;i++)pass(S,i);
  return S;
}
function stage(n,S=cleared(n-1),extra={}){
  const wi=Math.floor((n-1)/13),id=WORLD_IDS[(n-1)%13];
  const {spells,spellBook}=battleOptions(S,D,id);
  return G.createGauntlet(D,id,3353,{prelude:true,pool:['dog','rabbit','fox','rooster','crow','bear'],
    hard:wi>0,tier:wi>=2?WORLD_KEYS[wi]:null,godRule:'heroes',spells,spellBook,...extra});
}
function start(s,boss=true) {
  s.prelude=false;
  if(boss)s.enc=s.plan.length-1;
  G.startEncounter(s,D);
  return s;
}
// 단위 테스트용으로 주문 간격과 마력만 초기화한다. 순회 테스트에서는 실제 비용과 대기 시간을 쓴다.
function cast(s,id) {
  s.spellCd=0;s.spellCds={};s.mana=D.config.spells.max;
  assert.ok(G.castG(s,D,id).ok,id);
  return s.events.findLast(e=>e.type==='spell');
}
test('52장 모두 첫 승 보상이 다르고 세 갈래 선택을 독립 저장한다',()=>{
  const S=defaultSave(),names=new Set();
  for(let n=1;n<=52;n++){
    const p=prizeFor(n,D);
    assert.ok(p.name&&p.desc);
    names.add(p.name);
    if(p.k!=null)assert.equal(selectPath(S,p.id,p.k,true),false);
    pass(S,n-1);
    assert.equal(spellBook(S).earned.length,n);
    if(p.k!=null){
      assert.equal(grade(spellBook(S),p.id),2+p.k);
      if(p.k<3)assert.ok(selectPath(S,p.id,p.k,true));
    }
  }
  assert.equal(names.size,52);
  const after=parseSave(JSON.stringify(S));
  for(const id of ARTS){
    assert.equal(grade(spellBook(after),id),5);
    assert.ok(selectPath(after,id,1,false));
    const tree=branches(spellBook(after),id);
    assert.deepEqual(tree.map(p=>p.key),TREE[id].map((pair,i)=>pair[i%2?1:3]));
    assert.ok(tree.every(p=>EFFECT[p.key]));
  }
});
test('52장 봉인은 그때까지 획득한 주문으로 해제하고 직전 장의 연계기를 바로 시험한다',()=>{
  for(let n=1;n<=52;n++){
    const s=stage(n);
    assert.equal(sealPreview(s),null);
    s.enc=s.plan.length-1;
    const q=sealPreview(s);
    assert.equal(q.count,[1,2,3,3][Math.floor((n-1)/13)]);
    assert.ok(q.choices.every(id=>s.spells.includes(id)&&grade(s.spellBook,id)>=q.need));
    if(n>=40)assert.equal(q.pairs[0][2],prizeFor(n-1,D).name);
    start(s);
    assert.deepEqual(s.spellSeal,q);
    for(let k=0;k<q.count;k++)cast(s,sealSteps(s)[0]);
    assert.ok(!sealed(s),'장 '+n);
    assert.equal(new Set(s.spellSeal.used).size,q.count);
  }
});
test('봉인 중 과잉 피해도 차원문을 파괴하지 못하고, 약한 주문이나 중복 주문은 통하지 않는다',()=>{
  const s=start(stage(18)),q=s.spellSeal;
  const weak=s.spells.find(k=>grade(s.spellBook,k)<q.need);
  assert.ok(weak);
  const hit=()=>damageGate(s,{uid:1,hp:1},1e9,'melee');
  hit();
  assert.equal(s.hanta.gate.e.hp,1);
  assert.ok(G.lossWhy(s,D).magic);
  assert.ok(!cracks(s,weak));
  cast(s,weak);
  assert.equal(q.left,2);
  cast(s,q.choices[0]);cast(s,q.choices[0]);
  assert.equal(q.left,1);
  hit();assert.equal(s.hanta.gate.e.hp,1);
  cast(s,q.choices[1]);hit();
  assert.equal(s.hanta.gate.e.hp,0);
});
test('노멀 첫 보스는 별똥별로 봉인을 풀며 마력과 재사용 대기 시간을 적용한다',()=>{
  const s=start(stage(1));
  assert.deepEqual(s.spells,['meteor']);
  const before=s.mana;
  assert.ok(G.castG(s,D,'meteor').ok);
  assert.equal(s.mana,before-40+10);
  assert.equal(G.castG(s,D,'meteor').reason,'cooldown');
  assert.equal(sealed(s),false);
  assert.match(s.events.findLast(e=>e.type==='spell').crack,/해제/);
});
test('신계는 직전 두 주문의 순서와 제한 시간을 지켜야 한다. 연계 후에는 다른 종류로 마무리한다',()=>{
  const s=start(stage(40));
  assert.ok(linkRequired(s.spellSeal));
  cast(s,'meteor');cast(s,'wall');
  s.time+=14.01;cast(s,'meteor');
  assert.equal(s.spellSeal.left,3);
  cast(s,'wall');s.time+=14;
  assert.ok(pairReady(s,'meteor'));
  assert.equal(cast(s,'meteor').link,'가시 화산');
  assert.equal(s.spellSeal.left,1);
  assert.equal(cast(s,'wall').link,undefined);
  assert.equal(s.spellSeal.left,1);
  cast(s,sealSteps(s)[0]);
  assert.ok(!sealed(s));
});
test('모든 연계기의 실제 추가 효과는 교전당 한 번만 터진다',()=>{
  for(const [a,b,name,fx] of LINKS){
    const s=start(stage(52,cleared(52)),false);
    cast(s,a);
    const hit=cast(s,b);
    assert.equal(hit.link,name);
    assert.ok(hit.effects.includes(fx));
    cast(s,a);assert.equal(cast(s,b).link,undefined);
  }
});
test('하드코어 이상 방어 해제는 7초, 각성은 주문별 첫 시전에만 발동한다',()=>{
  const s=start(stage(40),false);
  assert.equal(magicWard(s),4);
  for(const k of ARTS){
    const first=cast(s,k);
    assert.ok(first.awaken);
    assert.equal(magicWard(s),0);
    assert.equal(cast(s,k).awaken,false);
    s.time+=7;
    assert.equal(magicWard(s),4);
  }
  const saved=restoreRun(snapshotRun(s),D);
  assert.deepEqual(saved.spellBook,s.spellBook);
});
test('옛 기록에 각성만 있는 경우에도 첫 시전만 적용하고 별도 전투에 봉인을 추가하지 않는다',()=>{
  const S=defaultSave();pass(S,30);pass(S,0);
  const s=start(stage(1,S));
  assert.equal(cast(s,'meteor').awaken,true);
  assert.equal(cast(s,'meteor').awaken,false);
  for(const extra of [{spellBook:null},{lesson:true},{plan:[{boss:true,ids:['slime']}]}]){
    assert.equal(stage(1,S,extra).spellBook,undefined);
  }
});
test('별똥별의 본타와 각성 피해는 충돌 시점에 대상별 실제 감소량으로 표시한다',()=>{
  const s=start(stage(52,cleared(52)),false);
  const c=new CombatClarity({state:s,time:{now:0},add:{graphics:()=>({setDepth(){}})}});
  c.reset();
  const shown=[];
  c.show=(r,opt)=>{if(r.side==='e'&&r.kind==='magic')shown.push([r.id,r.d,opt?.ultimate]);};
  const ev=cast(s,'meteor');
  assert.ok(Number.isInteger(ev.seq));
  c.waitSpell(ev.seq);
  c.pull();
  assert.equal(shown.length,0);
  const sums=new Map();
  for(const r of s.hpLog.filter(r=>r.seq===ev.seq&&r.kind==='magic'&&r.side==='e'&&r.d<0))sums.set(r.id,(sums.get(r.id)??0)+r.d);
  assert.ok(sums.size);
  const first=sums.keys().next().value;
  assert.equal(c.pending('e'+first),sums.get(first));
  c.spellHit(ev.seq,new Set([first]));
  assert.deepEqual(shown,[[first,sums.get(first),true]]);
  assert.equal(c.pending('e'+first),0);
  c.release(ev.seq);
  assert.equal(c.holds.size,0);
  assert.deepEqual(shown,[...sums].map(([id,d])=>[id,d,true]));
});
