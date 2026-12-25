import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData } from './helpers.js';
import { motionBook } from '../src/logic/motionBook.js';
import { createGauntlet, startEncounter, tickGauntlet, fighters, tapShield } from '../src/logic/gauntlet.js';
import { bossArts, chooseCast, marked, shapeNames } from '../src/logic/bossArts.js';
import { repertoire } from '../src/rig/repertoire.js';
import { DotInstance } from '../src/rig/DotInstance.js';
import { bossCast, strikeFor, attackClip } from '../src/scenes/animalMotion.js';

const D=loadData();
const read=name=>JSON.parse(readFileSync(new URL('../public/data/dotm/'+name+'.json',import.meta.url)));
const groups=motionBook(D,{codex:{}},new Set());
const playable=[...groups[1].rows,...groups[2].rows];

function trajectory(inst,name) {
  const path=[];
  for(let i=0;i<25;i++){
    inst.play(name);
    inst.update((i+.5)/25*inst.cur.dur);
    const {frame,dx,dy,rotation}=inst.getPose();
    assert.ok(inst.dot.rects[frame]);
    assert.ok([dx,dy,rotation].every(Number.isFinite));
    path.push([dx,dy,Math.round(rotation*1000)]);
  }
  return JSON.stringify(path);
}

test('영물과 키메라의 두 공격과 필살기는 각각 고유한 궤적을 그리며 한 번 맞고 복귀한다',()=>{
  assert.deepEqual(Object.keys(repertoire).sort(),playable.map(r=>r.key).sort());
  assert.equal(groups[2].rows.filter(r=>repertoire[r.key].pair.includes('S')).length,15);
  for(const field of ['normal','ultimate'])assert.equal(new Set(playable.map(r=>repertoire[r.key][field])).size,playable.length);
  const paths=new Set();
  for(const {key} of playable){
    const inst=new DotInstance(read(key+'.dot'),{stage:key.endsWith('_spirit')?'spirit':'adult'});
    assert.equal(inst.form.id,key);
    for(const [name,n] of [['attack',13],['attack2',15],['ult',25]]){
      const clip=inst.anims[name];
      assert.equal(clip.frames.length,n,key);
      assert.ok(clip.frames.every(f=>inst.dot.rects[f]),key);
      assert.ok(clip.durs.every(t=>t>0),key);
      const path=name+trajectory(inst,name);
      assert.ok(!paths.has(path),key+' '+name);
      paths.add(path);
      const events=inst.play(name).update(2);
      assert.equal(events.filter(e=>e.name==='hit').length,1,key);
      assert.equal(inst.motion,'idle');
    }
  }
});

test('난이도별 보스의 두 동작과 두 필살기가 유효한 프레임을 쓰고 예고한 대상만 공격한다',()=>{
  assert.deepEqual(Object.keys(bossArts).sort(),groups[5].rows.map(r=>r.id).sort());
  const keys=new Set(read('index').species),names=new Set();
  const live=Array.from({length:9},(_,seat)=>({uid:seat+5,seat,hp:50+seat,maxHp:100+2*seat*seat}));
  const role=u=>['ranged','support','skirm'][u.seat%3];
  for(const {key,id,actor} of groups[5].rows){
    for(const skin of [key,key+'_t1',key+'_t2',key+'_king'].filter(k=>keys.has(k))){
      const inst=new DotInstance(read(skin+'.dot'));
      const normals=[],skills=[];
      for(const turn of [0,1]){
        const way=c=>c.startsWith('bm_')?c:trajectory(inst,c);   // 직접 그린 장은 코드가 기울이지 않으니 장 이름으로 견줌
        normals.push(way(attackClip(inst,strikeFor(actor,turn),!!turn)));
        const clip=bossCast(inst,id,turn);
        // 멧돼지(2026-12-25)는 필살기도 직접 그린 장을 씀. 나머지는 걷기·공격 장을 이어 만든 25장
        if(clip.startsWith('bm_'))assert.ok(inst.anims[clip].frames.length>=15 && inst.anims[clip].events.some(e=>e[1]==='hit'),skin+clip); else assert.equal(inst.anims[clip].frames.length,25);
        skills.push(way(clip));
      }
      assert.notEqual(normals[0],normals[1],skin);
      assert.notEqual(skills[0],skills[1],skin);
    }
    for(const turn of [0,1]){
      const w=chooseCast(actor,live,turn,role,'기본기');
      assert.ok(w.fx && shapeNames[w.shape] && w.uids?.length,id);
      assert.ok(w.power*w.uids.length<=3);
      assert.deepEqual(new Set(live.filter(u=>marked(w,u)).map(u=>u.uid)),new Set(w.uids));
      assert.equal(new Set(w.uids).size,w.uids.length);
      assert.equal(marked(w,{uid:w.uids[0],seat:8}),true);
      assert.equal(marked(w,{uid:-1,seat:w.lane}),false);
      assert.ok(marked(chooseCast(actor,[live[4]],turn,role,'기본기'),live[4]));
      names.add(w.name);
    }
    // 기술 셋이 돌고 셋째는 제 바탕 기술, 멧돼지는 그 뒤에 넷째(가시덩굴 감옥)가 하나 더
    assert.equal(chooseCast(actor,live,2,role,'기본기').name,'기본기');
  }
  assert.equal(names.size,28);
});

test('실전 강타의 예고, 방어, 피해 대상은 전 스테이지에서 일치한다',()=>{
  for(const stage of D.stages)for(const turn of [0,1]){
    const s=createGauntlet(D,stage.id,5,{startUnits:6});
    s.enc=s.plan.length-1;
    startEncounter(s,D);
    const e=s.enemies.find(e=>e.boss);
    e.slamT=0;e.castCount=turn;s.charging=false;
    tickGauntlet(s,D,.04);
    const w=s.bossWarn;
    assert.equal(w.name,bossArts[e.id][turn+3][0]);
    const victims=fighters(s).filter(u=>marked(w,u)).map(u=>u.uid);
    assert.ok(victims.length);
    w.at=s.time+.02;
    assert.ok(tapShield(s,victims[0]).ok);
    tickGauntlet(s,D,.04);
    const slam=s.events.find(a=>a.type==='bossSlam');
    assert.equal(slam.fx,w.fx);
    assert.deepEqual(slam.hits.map(h=>h.uid),victims);
    assert.ok(slam.hits[0].perfect);
  }
});

test('보스 필살기는 예고와 타격을 모두 표시하고 타격 궤적이 서로 다르다',async()=>{
  const {catastrophe}=await import('../src/scenes/lineageFX.js');
  const drawings=new Set();
  for(const kit of Object.values(bossArts))for(const [name,,fx] of kit.slice(3)){
    const ops=[];
    const g=new Proxy({}, {get:(_,op)=>(...args)=>{
      assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),name);
      ops.push([op,...args]);return g;
    }});
    catastrophe(g,fx,110,220,-.3,80,0xfecca2);
    assert.ok(ops.length>0,name);
    ops.length=0;
    catastrophe(g,fx,110,220,.27,80,0xfecca2);
    assert.ok(ops.length>0,name);
    const result=JSON.stringify(ops);
    assert.ok(!drawings.has(result),name);
    drawings.add(result);
  }
  assert.equal(drawings.size,Object.values(bossArts).reduce((n,kit)=>n+kit.length-3,0));
});
