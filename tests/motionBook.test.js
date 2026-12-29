import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData, foeDot } from './helpers.js';
import { motionBook } from '../src/logic/motionBook.js';
import { DotInstance } from '../src/rig/DotInstance.js';
import { attackClip, attackPose, exchangePath, guardChange, forms, foes, strikeFor, beginStroke, releaseStroke, applyStroke } from '../src/scenes/animalMotion.js';
import { createGauntlet, startEncounter, tickGauntlet, fighters, tapShield, laneOf, perfectWindow } from '../src/logic/gauntlet.js';
const D=loadData();
const sheet=key=>JSON.parse(readFileSync(new URL('../public/data/dotm/'+key+'.dot.json',import.meta.url)));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);

test('동작 도감은 기존 발견으로 열리고 새 계정에는 강아지만 공개한다',()=>{
  const save={codex:{}};
  assert.deepEqual(motionBook(D,save,new Set()).map(g=>g.count),[1,0,0,0,0,0]);
  const c=save.codex={units:['fox'], recipes:[D.crossRecipes[0].id],failedPairs:['a+b'],enemies:['boss_boar']};
  const old=JSON.stringify(c);
  const b=motionBook(D,save,new Set(['tiger']));
  assert.deepEqual(b.map(g=>g.count),[2,1,1,1,0,1]);
  assert.equal(b[1].rows[0].label,'산군');
  assert.equal(b[5].rows[0].key,'en_boss_boar');
  assert.equal(JSON.stringify(c),old);
  for(const g of b)assert.ok(g.rows.slice(g.count).every(r=>!r.unlocked && r.hint));
});

test('모든 동물, 영물, 키메라와 난이도별 보스의 공격은 실제 프레임에서 한 번만 닿는다',()=>{
  const data=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url))),foe=Object.keys(data('alive/index.json').ids).filter(k=>k.startsWith('en_')),keys=new Set([...data('dotm/index.json').species.filter(k=>!k.startsWith('en_')),...foe]);      // 적은 살아 있는 도트로
  for(const u of D.units)assert.ok(forms[u.id]);
  for(const e of D.enemies)assert.ok(foes[e.id]);
  const covered=new Set();
  for(const row of motionBook(D,{codex:{}},new Set()).flatMap(g=>g.rows)){
    for(const key of [row.key,row.key+'_t1',row.key+'_t2',row.key+'_king'].filter(k=>keys.has(k))){
      const d=key.startsWith('en_')?foeDot(key.slice(3)):sheet(key);
      covered.add(key);
      for(const stage of Object.keys(d.stages)){
        const inst=new DotInstance(d,{stage});
        for(let i=0;i<6;i++){
          const s=strikeFor(row.actor,i);
          const clip=attackClip(inst,s,i%2);
          inst.play(clip);
          const c=inst.cur.clip;
          assert.ok(c.frames.every(f=>d.rects[f]),key+' '+clip);
          assert.equal(c.frames.length,c.durs.length);
          assert.equal(c.events.filter(([,n])=>n==='hit').length,1,key+' '+clip);
          assert.ok(c.events[0][0]>0 && c.events[0][0]<inst.cur.dur,[key,stage,clip,c.events,inst.cur.dur].join(' '));
          for(const p of [-1,-.7,-.1,0,.6,1]){
            const pose=attackPose(s,p);
            for(const n of Object.values(pose)){
              assert.ok(Number.isFinite(n));
              if(Math.abs(p)===1)close(n,0);
            }
          }
        }
      }
    }
  }
  assert.deepEqual(covered,keys);
  for(const key of ['tiger_spirit','fox_spirit']){
    const d=sheet(key);
    assert.equal(new Set(d.sets.myth.ult.frames).size,25);
    assert.deepEqual(d.sets.myth.ult.events,[[.48,'hit']]);
  }
});

test('몸동작은 서로를 통과하지 않고 끝난 타격의 지연 신호는 다음 동작에 영향이 없다',()=>{
  const v={}, a=beginStroke(v,strikeFor({speciesId:'dog'},0),1,225,1);
  const b=beginStroke(v,strikeFor({speciesId:'wolf'},0),-1,200,1);
  releaseStroke(v,a);assert.equal(b.landed,false);
  releaseStroke(v,b);
  const body={y:30,angle:0};applyStroke(v,body,0,true);assert.ok(body.x<0);
  applyStroke(v,body,.6,true);assert.equal(v.stroke,null);assert.equal(body.x,0);
  const pos=(t)=>exchangePath(15,20,250,310,t);
  assert.deepEqual(pos(0),{x:15,y:20});close(pos(1).x,250);close(pos(1).y,310);
  const mid=pos(.5),other=exchangePath(250,310,15,20,.5);
  assert.ok(Math.hypot(mid.x-other.x,mid.y-other.y)>75);
});

test('보스 강타 직전 0.55초에 방어하면 원래 보호막 비용과 피해 감소는 유지하고 기절만 막는다',()=>{
  assert.equal(perfectWindow({time:3,bossWarn:{at:3.55}}),true);
  assert.equal(perfectWindow({time:3,bossWarn:{at:3.56}}),false);
  assert.equal(perfectWindow({time:3,bossWarn:{at:3}}),false);
  function slam(left){
    const s=createGauntlet(D,'stage-7',5,{startUnits:6});
    s.enc=s.plan.length-1;startEncounter(s,D);
    const e=s.enemies.find(e=>e.boss);
    const u=fighters(s)[0];
    s.charging=false;
    u.hp=u.maxHp=5000;u.stunLeft=0;
    s.bossWarn={at:s.time+left,eid:e.eid,lane:laneOf(u.seat),name:'강타'};
    assert.equal(tapShield(s,u.uid).ok,true);
    assert.equal(tapShield(s,u.uid).ok,false);
    assert.equal(s.taps,1);
    s.bossWarn.at=s.time+.02;
    tickGauntlet(s,D,.04);
    const hit=s.events.find(e=>e.type==='bossSlam').hits.find(h=>h.uid===u.uid);
    assert.ok(hit.shield);
    return {hit,stun:u.stunLeft};
  }
  const early=slam(1),late=slam(.33);
  assert.equal(early.hit.perfect,false);assert.ok(early.stun>0);
  assert.equal(late.hit.perfect,true);assert.equal(late.stun,0);
  assert.equal(early.hit.dmg,late.hit.dmg);
});

test('도발 성공 시 가까운 자유 탱커와 보호 대상만 서로 비켜서 엄호한다',()=>{
  const pair=[{x:506,y:320},{x:345,y:369}];
  const a=guardChange(pair,true,.335),b=guardChange(pair,false,.335);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>70);
  close(guardChange(pair,true,.85).x,345);
  close(guardChange(pair,false,.85).x,506);
  assert.equal(guardChange(pair,true,1.2),null);
  assert.equal(guardChange([pair[0],{x:100,y:555}],true,.5),null);
});
