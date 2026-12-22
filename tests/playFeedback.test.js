import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { clearBarLane } from '../src/logic/battlefield.js';
import { roleUlt } from '../src/logic/ultimates.js';
import { strikeWard } from '../src/logic/fusionForge.js';
import { raidTap } from '../src/logic/raid.js';
import { dashOffset } from '../src/logic/dashMotion.js';

const D = loadData();
const unit = (uid,seat,range) => ({ uid, seat, kind:'base', speciesId:range>1?'rooster':'dog',
  hp:20, stats:{range, role:range>1?'buffer':'bruiser'} });
function setup() {
  const field=[unit(1,0,1),unit(2,3,1),unit(3,4,1),unit(4,7,3)];
  const enemies=[{eid:11,hp:20},{eid:12,hp:20,flying:true}];
  return {stage:{id:'forest-2'}, enemies, field, seats:[1,null,null,2,3,null,null,4,null],
    clashes:[{uid:1,eid:11}], plan:[{}], enc:0};
}

test('공중 표적 참여 수는 힘싸움과 붙잡힘을 구분하고 부상과 쓰러짐을 제외한다',()=>{
  const s=setup(), [ground,air]=s.enemies;
  const p=G.commandPreview(s,air);
  assert.equal(p.label,'공중 1/4');
  assert.deepEqual(p.members.map(m=>m.block),['locked','air','air',null]);
  assert.equal(G.commandPreview(s,ground).count,4);
  s.field[1].down=true;
  s.field[2].resting=true;
  s.field[3].pinnedBy=11;
  assert.equal(G.commandPreview(s,air).label,'공중 0/2');
  ground.hp=0;
  assert.equal(G.commandPreview(s,air).count,1);
  air.awayLeft=2;
  assert.equal(G.commandPreview(s,air).count,0);
});

test('박쥐왕 대비 정보는 출전 동물과 앞줄 배치가 바뀌는 즉시 달라진다',()=>{
  const s=setup();
  assert.match(G.wetlandLine(s),/공중 공격 1마리.*앞줄 빈칸 2/);
  s.field[0].resting=true;
  assert.match(G.wetlandTip(s).advice,/앞줄/);
  s.field[3].down=true;
  assert.match(G.wetlandTip(s).advice,/공중/);
  s.stage.id='forest-1';
  assert.equal(G.wetlandTip(s),null);
});

test('같은 개 도발을 써도 영물과 키메라가 자신의 이름으로 기술을 알린다',()=>{
  for (const name of ['케르베로스','슬쩍멍']) {
    const u={uid:7,stats:{name},maxHp:100};
    const s={time:5,enemies:[]};
    const skill=roleUlt(s,D,u,'dog',{aliveE:()=>true,fighters:()=>[u],refOf:x=>x.uid,
      aid:()=>{},lowest:xs=>xs[0],healA:()=>0});
    assert.ok(skill.desc.startsWith(name));
    assert.equal(s.focus,u.uid);
    assert.equal(s.focusUntil,8);
    if(name==='슬쩍멍') assert.doesNotMatch(skill.desc,/케르베로스/);
  }
});

test('승패와 관계없이 호각과 열세는 승리 기여에 섞이지 않는다',()=>{
  for(const win of [true,false]) for(const [w,grade,word] of [[0,false,'밀림'],[1,null,'호각'],[2,true,'우세']]){
    const factors=G.encFactors({dstat:{clashW:w,clashL:1}},D);
    assert.equal(factors[0].good,grade);
    assert.ok(factors[0].text.includes(word));
    const [positive,rest]=G.factorColumns(factors,win);
    assert.equal(positive[0].length,grade?1:0);
    assert.equal(grade?positive[1]:rest[1],grade?(win?'승리 기여':'잘한 점'):'교전 기록');
  }
  assert.equal(G.factorColumns([{good:true},{good:false}],true)[1][1],'다음에 주의');
});

test('전열에서 체력 바 세 개가 겹치면 간격과 화면 경계를 지키고 복귀 동선은 달라진다',()=>{
  const slots=[];
  for(const y of [569,568,570]){
    const projected=y+clearBarLane(y,slots);
    assert.ok(projected<=599 && slots.every(p=>Math.abs(p.y-projected)>=19));
    slots.push({y:projected});
  }
  assert.equal(clearBarLane(440,slots,21),0);
  const dash={arrive:.25,leave:.75,dx:200,dy:0};
  assert.equal(dashOffset(dash,1).oy,0);
  assert.notEqual(dashOffset(dash,.05).ox,dashOffset(dash,.95).ox);
});

test('시전 중인 적이 둘이면 실제로 누른 막대에만 끊기를 적용한다',()=>{
  const s=G.createGauntlet(D,'forest-3',5,{});
  s.time=3;
  s.enemies=[1,2].map(eid=>({hp:50,eid,raid:{cast:{pid:'check',need:4,pts:0}}}));
  assert.equal(raidTap(s,D,{eid:999}).reason,'noCast');
  assert.ok(raidTap(s,D,{eid:2}).ok);
  assert.deepEqual(s.enemies.map(e=>e.raid.cast.pts),[0,1]);
  assert.equal(s.cheers,1);
});

test('까막 사제 전투만 집계하고 첫 결계를 깬 동물과 시간을 유지한다',()=>{
  const s=G.createGauntlet(D,'stage-6',45,{hard:true,tier:'hardcore'});
  assert.equal(s.bossReview,null);
  s.enc=s.plan.length-1;
  G.startEncounter(s,D);
  const r=s.bossReview;
  assert.equal(r.name,'까막 사제');
  assert.equal(r.damage,0);
  assert.ok(s.ward && r.wardSeen);
  const u={...unit(101,1,1),stage:'spirit',stats:{name:'케르베로스'}};
  s.encTime=3.25;
  while(s.ward.left) strikeWard(s,u);
  s.encTime=8;
  strikeWard(s,u);
  assert.equal(r.firstBreak,3.25);
  assert.equal(r.breaker,'케르베로스');
  s.enc=0;
  G.startEncounter(s,D);
  assert.equal(s.bossReview,null);
});
