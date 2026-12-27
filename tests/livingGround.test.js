import {queueInfo} from '../src/logic/terrain.js';
import {mapUnits} from '../src/scenes/fieldMap.js';
import {raidHitMult} from '../src/logic/raid.js';
import {turningPoint,sealStatus} from '../src/logic/lanes.js';
import {tunnelHint, opening, finishTactics, tacticLines, tacticHeadline} from '../src/logic/tacticReport.js';
import {restoreRun, snapshotRun} from '../src/logic/runSave.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLaneData} from './helpers.js';
import {createGauntlet, nextEncounter, startEncounter, tickGauntlet, commandLane, commandLeft, styleOf} from '../src/logic/gauntlet.js';
import {post,key} from '../src/logic/lineup.js';
import {groundAt, groundWarning, initGround, feet, route, placeOnGround, walkable,
  narrow, beginTrip, roadTick, clearLine, sight, visible, canStrike, strikeTarget, haltTrip, contact,canSoar} from '../src/logic/terrain.js';

const D=loadLaneData();
function scene(id,t=0){
  const s=createGauntlet(D,id,351,{pool:['dog','fox','eagle','monkey','rabbit','bear'],startUnits:5});
  s.clashes=[];s.charging=false;s.encTime=s.time=t;
  const f=s.fronts;
  f.ground=groundAt(id,t,D.battlefield);
  f.map.closed=f.ground.closed;
  return s;
}
function put(s,a,i,x){
  return Object.assign(placeOnGround(s,a),{at:i,x,y:feet(s.fronts.ground,i,x),to:null,locked:false});
}
function walk(s,us,d=.05){
  s.time+=d;s.encTime+=d;
  roadTick(s,d,us,[],()=>false,(_x,p)=>{p.at=p.to;haltTrip(s,_x)},styleOf);
}
test('13개 지도에서 3단계 주기, 2회 사전 신호, 모든 진영의 지상 우회로',()=>{
  for(const stage of D.stages){
    const s=scene(stage.id),f=s.fronts;
    const first=f.ground,span=first.span;
    const names=new Set();
    for(let i=0;i<3;i++){
      s.encTime=i*span;
      const g=f.ground=groundAt(stage.id,s.encTime,D.battlefield);
      names.add(g.title);
      assert.equal(groundWarning(g,g.until-3),0);
      assert.equal(groundWarning(g,g.until-2),1);
      assert.equal(groundWarning(g,g.until-.7),2);
      assert.equal(g.future.title,groundAt(stage.id,g.until).title);
      for(const x of [290,987]){
        for(const from of [0,1,2]){
          put(s,s.field[0],from,x);
          const to=g.closed===1?0:1;
          assert.ok(route(s,s.field[0],to),stage.id+' '+i);
        }
      }
    }
    assert.equal(names.size,3);
    assert.equal(groundAt(stage.id,span*3).title,first.title);
  }
});
test('습지에서 두 다리로 우회하고 비행은 직행, 좁은 굴과 분출·돌풍 때 비행 제한',()=>{
  const s=scene('forest-2'),[dog,,bird]=s.field;
  put(s,dog,0,550);put(s,bird,0,550);
  const path=route(s,dog,2);
  assert.equal(path.length,2);
  assert.ok(path.every(leg=>leg.token));
  assert.deepEqual(route(s,bird,2),[{to:2,x:550,air:true}]);
  assert.equal(canSoar(groundAt('stage-11'),bird),false);
  assert.equal(canSoar(groundAt('stage-7',6),bird),false);
  assert.equal(canSoar(groundAt('stage-6',6),bird),false);
  for(const x of [dog,bird])assert.ok(beginTrip(s,x,2,231));
  let first=null;
  for(let i=0;i<65;i++){
    walk(s,[dog,bird]);
    const p=post(s,dog);
    assert.ok(walkable(s.fronts.ground,p.x,p.y));
    if(post(s,bird).at===2)first??='bird';
    if(p.at===2)first??='dog';
  }
  assert.equal(first,'bird');
  assert.equal(post(s,dog).at,2);
});
test('분출과 돌풍 예고 직전엔 직행하고, 예고부터 새 비행은 통로로 돌린다',()=>{
  for(const stage of ['stage-6','stage-7']){
    const s=scene(stage,3.4),bird=s.field[2];
    put(s,bird,1,610);
    assert.ok(route(s,bird,2)[0].air);
    s.encTime=3.5;
    assert.ok(route(s,bird,2).every(leg=>leg.token&&!leg.air));
    assert.ok(beginTrip(s,bird,2,238));
    walk(s,[bird]);
    assert.ok(!post(s,bird).bridge?.air);
    assert.ok(canSoar(groundAt(stage,12),bird,12));
  }
});
test('다리 하나에 지상 한 마리, 다른 동물은 대기하고 명령 취소 후에도 안전하게 내린다',()=>{
  const s=scene('forest-2'),[a,b]=s.field;
  assert.ok(narrow(s.fronts.ground));
  for(const x of [a,b]){put(s,x,1,584);beginTrip(s,x,0,140)}
  walk(s,[a,b]);assert.ok(post(s,a).bridge);assert.ok(post(s,b).waiting);
  haltTrip(s,a);
  for(let i=0;i<45;i++){
    walk(s,[a,b]);
    assert.ok(!post(s,a).bridge||!post(s,b).bridge);
  }
  assert.equal(post(s,b).at,0);
  assert.deepEqual(s.fronts.traffic,{});
});
test('물이 차면 다리 한가운데서도 안전한 강둑으로 대피, 닫힌 길은 횟수를 보존',()=>{
  const s=scene('forest-2',7.88),a=s.field[0];
  put(s,a,1,584);
  beginTrip(s,a,0,50);
  // 경고 전에 진입한 다리 도중에 침수되는 상황
  const p=post(s,a);
  p.legs=[{x:584,to:0,j:0,token:'0:584'}];
  walk(s,[a]);assert.ok(p.bridge);
  walk(s,[a]);walk(s,[a]);
  assert.equal(s.fronts.map.closed,0);
  assert.equal(p.bridge,null);
  assert.ok(walkable(s.fronts.ground,p.x,p.y));
  const n=commandLeft(s,D);
  for(const id of ['guard','call','press','shift','back'])assert.ok(!commandLane(s,D,0,id).ok);
  assert.equal(commandLeft(s,D),n);
  assert.equal(s.fronts.traffic['0:584'],undefined);
  startEncounter(s,D);assert.equal(s.fronts.ground.n,0);
});
test('산길 사격과 치료는 같은 벽에 막히고 열린 바위 틈과 투척은 통과한다',()=>{
  const s=scene('forest-3');
  const [,fox,,monkey,rabbit]=s.field,b=s.enemies[0];
  for(const a of [fox,monkey,rabbit])put(s,a,0,640);
  put(s,b,1,640);put(s,s.field[0],1,640);
  assert.equal(clearLine(s,rabbit,s.field[0]),false);
  assert.equal(canStrike(s,fox,b),false);
  assert.equal(strikeTarget(s,fox,b,[b],true),null);
  assert.equal(s.fronts.report.blocked,1);
  assert.equal(canStrike(s,monkey,b),true);
  assert.equal(contact(s,rabbit,s.field[0]),false);
  s.fronts.ground=groundAt('forest-3',7,D.battlefield);
  assert.equal(clearLine(s,rabbit,s.field[0]),true);
  assert.equal(canStrike(s,fox,b),true);
  const g=groundAt('forest-2');
  assert.ok(sight(g,{x:642,y:310},{x:646,y:522}));
  const hot=groundAt('stage-7',6);
  assert.ok(!sight(hot,{x:565,y:feet(hot,0,565)},{x:708,y:feet(hot,0,708)}));
});
test('안개 속 비행 정찰 거리와 근접 감지, 안개가 걷힌 뒤 시야 회복',()=>{
  const s=scene('stage-8'),[dog,,bird]=s.field,b=s.enemies[0];
  b.boss=false;
  s.field.forEach(x=>put(s,x,1,250));put(s,b,1,860);
  assert.ok(!visible(s,dog,b));
  put(s,bird,1,560);assert.ok(visible(s,dog,b));
  put(s,bird,1,250);put(s,dog,1,774);assert.ok(visible(s,dog,b));
  put(s,dog,1,250);s.fronts.ground=groundAt('stage-8',7);
  assert.ok(visible(s,dog,b));
});
test('13개 전장 실전에서 매 틱 통행 가능 지점과 다리 점유, 양 진영 이동 유한성 확인',()=>{
  for(const st of D.stages){
    const s=scene(st.id);
    initGround(s,D);
    for(const x of [...s.field,...s.enemies]){x.maxHp=x.hp=1000000}
    for(let k=0;k<370&&s.phase==='fight';k++){
      tickGauntlet(s,D,.05);
      if(k===39||k===226)commandLane(s,D,k===39?0:2,'shift');
      const f=s.fronts,seen=new Set();
      for(const a of [...s.field,...s.enemies]){
        if(a.down||a.hp<=0||a.resting)continue;
        const p=post(s,a);
        if(!p)continue;
        const msg=st.id+' '+key(a)+' '+s.encTime;
        assert.ok(Number.isFinite(p.x+p.y),msg);
        if(p.bridge?.air){assert.ok(canSoar(f.ground,a));continue}
        assert.ok(walkable(f.ground,p.x,p.y),msg);
        if(p.bridge&&narrow(f.ground)){
          assert.ok(!seen.has(p.bridge.token),msg);
          seen.add(p.bridge.token);
        }
      }
      s.events.length=0;
    }
    assert.ok(s.fronts.ground.n>=2,st.id);
  }
});

test('엄폐 중인 적에겐 공격 횟수를 쓰지 않고 사선이 열리면 같은 게이지로 발사한다',()=>{
  const s=scene('forest-3',2),[,fox]=s.field,target=s.enemies[0];
  s.field=[fox];s.enemies=[target];s.clashes=[];
  const a=put(s,fox,0,640),b=put(s,target,1,640);
  fox.gauge=1;target.stunLeft=4;
  s.events=[];
  tickGauntlet(s,D,.05);
  assert.equal(fox.gauge,1);
  assert.ok(!s.events.some(e=>e.type==='act'));
  assert.ok(a.retry>s.encTime);
  assert.equal(a.seek,key(target));
  assert.equal(s.fronts.report.blocked,1);
  s.encTime=s.time=7;
  tickGauntlet(s,D,.05);
  assert.equal(s.fronts.ground.idx,1);
  assert.ok(s.events.some(e=>e.type==='act'&&e.uid===fox.uid));
  assert.equal(fox.gauge,0);
  assert.equal(b.at,1);
});

test('벽 너머 응급처치가 선적용되지 않으며 의무병이 다가온 뒤 실제 회복한다',()=>{
  const s=scene('stage-11',2);
  const dog=s.field.find(a=>styleOf(a)==='bruiser'),medic=s.field.find(a=>styleOf(a)==='support');
  assert.ok(dog&&medic);
  s.field=[dog,medic];s.clashes=[];
  for(const foe of s.enemies)foe.stunLeft=20;
  dog.hp=dog.maxHp*.6;dog.stunLeft=10;
  put(s,dog,1,662);put(s,medic,0,627);
  assert.equal(clearLine(s,dog,medic),false);
  s.teamwork.aid={from:medic.uid,to:dog.uid,at:s.time};
  s.events=[];
  tickGauntlet(s,D,.05);
  assert.ok(!s.events.some(e=>e.type==='firstAid'));
  for(let k=0;k<80&&s.teamwork.aid;k++)tickGauntlet(s,D,.05);
  assert.ok(s.events.some(e=>e.type==='firstAid'&&e.amt>0));
  assert.ok(contact(s,dog,medic,109));
  assert.equal(s.fronts.tactics.aid,1);
  assert.match(s.fronts.tactics.support,/응급처치/);
  assert.ok(clearLine(s,dog,medic));
});

test('좁은 굴에서 양쪽이 상대의 출발지만 쫓아 다리를 반복해서 바꾸지 않는다',()=>{
  const s=scene('stage-11',2);
  const a=s.field[0],b=s.enemies[0];
  s.field=[a];s.enemies=[b];s.clashes=[];
  a.maxHp=a.hp=b.maxHp=b.hp=50000;
  a.gauge=b.gauge=1;
  put(s,a,0,548);put(s,b,2,765);
  s.events=[];
  let met=false;
  for(let i=0;i<170;i++){
    tickGauntlet(s,D,.05);
    if(s.events.some(e=>e.type==='act')){met=true;break}
  }
  assert.ok(met);
});

test('쌍고리에서는 줄 서기 전부터 분산하고 가까운 다리가 더 빠르면 차례를 지킨다',()=>{
  for(const [time,x] of [[7,632],[1,362],[1,918],[14,476],[13.6,632]]){
    const s=scene('stage-13',time),f=s.fronts;
    const friends=s.field.filter(u=>!canSoar(f.ground,u));
    assert.equal(friends.length,4);
    for(const u of friends){
      put(s,u,1,x);
      assert.ok(beginTrip(s,u,0,238));
    }
    const gates=friends.map(u=>post(s,u).legs[0].x);
    assert.ok(new Set(gates).size>=2);
    if(f.ground.closed===1)assert.ok(gates.every(v=>(v-640)*(x-640)>0));
    if(time===13.6)assert.ok(!gates.includes(632),'곧 닫히는 다리로 진입하지 않는다');
    for(let k=0;k<42;k++){
      walk(s,friends);
      if(!k&&time===7){
        const [q]=queueInfo(s);
        assert.equal(q.x,632);
        assert.equal(q.units.length,2);
        assert.ok(q.alt!=null&&q.alt!==q.x);
        assert.equal(f.tactics.waits,2);
      }
      const occupied=new Set();
      for(const u of friends){
        const p=post(s,u);
        assert.ok(walkable(f.ground,p.x,p.y));
        if(!p.bridge)continue;
        assert.ok(!occupied.has(p.bridge.token));
        assert.equal(f.traffic[p.bridge.token],key(u));
        occupied.add(p.bridge.token);
      }
      if(friends.every(u=>post(s,u).at===0))break;
    }
    assert.ok(friends.every(u=>post(s,u).at===0));
    assert.ok(f.tactics.bypass>0);
    assert.ok(f.tactics.seconds<1.3);
    assert.deepEqual(queueInfo(s),[]);
    assert.deepEqual(f.traffic,{});
  }
});

test('출발 후 반대 방향부터 다리에 들어오면 더 빠른 우회로로 한 번만 갈아탄다',()=>{
  const s=scene('stage-13',7),[a,b]=s.field;
  const pa=put(s,a,1,362),pb=put(s,b,0,362);
  beginTrip(s,a,0,238);beginTrip(s,b,1,90);
  assert.equal(pa.legs[0].x,pb.legs[0].x);
  walk(s,[b,a]);
  assert.equal(pb.bridge.x,362);
  const via=pa.legs[0].x;
  assert.notEqual(via,362);
  for(let t=0;t<48;t++){
    walk(s,[b,a]);
    if(pa.to!=null)assert.equal(pa.legs[0].x,via);
  }
  assert.equal(pa.at,0);
  assert.equal(pb.at,1);
  assert.equal(s.fronts.tactics.waits,0);
  assert.equal(s.fronts.tactics.bypass,1);
});

test('산길 중앙 선봉 강아지는 혼자 윗길을 쫓지 않고 먼저 이동한 동료와 합류한다',()=>{
  const start=()=>{
    const s=createGauntlet(D,'forest-3',22,{pool:['dog','fox','rooster','monkey','bear','tiger'],prelude:true});
    nextEncounter(s,D);
    assert.equal(s.field[0].seat,1);
    assert.equal(s.field[0].speciesId,'dog');
    return s;
  };
  const s=start(),dog=s.field[0];
  let left=false;
  for(let n=0;n<120;n++){
    tickGauntlet(s,D,.05);
    const p=post(s,dog);
    if(p.to==null){assert.equal(p.at,1);continue;}
    assert.ok(s.encTime>=3.5);
    assert.equal(p.to,2);
    assert.ok(s.field.slice(1).some(a=>(post(s,a).to??post(s,a).at)===p.to));
    left=true;break;
  }
  assert.ok(left);
  const manual=start();
  for(let n=0;n<30;n++)tickGauntlet(manual,D,.05);
  assert.ok(commandLane(manual,D,0,'shift').ok);
  for(let n=0;n<10;n++)tickGauntlet(manual,D,.05);
  assert.equal(post(manual,manual.field[0]).to,0,'직접 지시한 전군 이동은 우선한다');
});

test('미니맵과 확대 지도에서 안개, 정찰, 쓰러짐, 장외, 실제 통로 위치를 함께 반영한다',()=>{
  const s=scene('stage-8',1),[a,b]=s.field,[e]=s.enemies;
  s.field=[a,b];s.enemies=[e];
  const p=put(s,a,1,290),q=put(s,b,1,950);
  put(s,e,1,970);q.missing=true;
  assert.equal(mapUnits(s).length,1);
  q.missing=false;
  assert.equal(mapUnits(s).length,3);
  b.down=true;
  assert.equal(mapUnits(s).length,1);
  p.y-=30;
  assert.equal(mapUnits(s)[0].y,p.y);
  e.boss=true;
  assert.ok(mapUnits(s).some(u=>u.boss&&!u.ally));
  e.hp=0;
  assert.equal(mapUnits(s).length,1);
});

test('실제 두더지 잠복 중 가운데 방패와 열린 쪽 동료로 이번 잠복만 끊고 지휘 한 번을 사용한다',()=>{
  const s=scene('stage-11');
  s.enc=s.plan.length-1; startEncounter(s,D);
  const e=s.enemies.find(x=>x.id==='boss_mole');
  const before=commandLeft(s,D);
  for(let n=0;n<120;n++)tickGauntlet(s,D,.05);
  assert.ok(e.raid.hide>s.time);
  assert.ok(!commandLane(s,D,0,'seal').ok);
  for(let n=0;n<22;n++)tickGauntlet(s,D,.05);
  const cut=sealStatus(s,styleOf);
  assert.equal(cut.i,0,cut.reason);
  assert.ok(!commandLane(s,D,2,'seal').ok);
  const dog=s.field[0],timer=e.raid.pats.burrow.t;
  dog.stunLeft=1;
  assert.ok(!commandLane(s,D,0,'seal').ok);
  dog.stunLeft=0;
  assert.equal(commandLeft(s,D),before);
  const low=raidHitMult(s,e,dog);
  assert.ok(commandLane(s,D,0,'seal').ok);
  assert.equal(e.raid.hide,0);
  assert.equal(e.raid.pats.burrow.t,timer);
  assert.ok(Math.abs(raidHitMult(s,e,dog)-low*10)<1e-9);
  assert.ok(s.events.some(evt=>evt.type==='raidHideEnd'&&evt.eid===e.eid));
  assert.equal(s.fronts.tactics.cuts,1);
  assert.ok(!commandLane(s,D,0,'seal').ok);
  assert.equal(commandLeft(s,D),before-1);
});

test('수정 병목의 반대편 샛굴 개방과 지원 지시, 실제 통과 기록',()=>{
  const s=scene('stage-11',7.1),f=s.fronts;
  assert.equal(opening(groundAt('stage-11',0)),null);
  assert.deepEqual(opening(f.ground),{i:0,j:0,x:570,name:'위 샛굴'});
  assert.equal(opening(groundAt('stage-11',14)).i,2);
  const [a,b]=s.field;s.field=[a,b];put(s,a,1,570);put(s,b,0,570);
  f.rows[1].allies=f.rows[1].foes=f.rows[0].allies=1;
  const pick=turningPoint(s,styleOf);
  assert.ok(pick.title.includes('위 샛굴'));
  assert.deepEqual(pick.choices.map(x=>x.id),['call','guard']);
  assert.ok(beginTrip(s,b,1,260));
  for(let i=0;i<16;i++)walk(s,[b]);
  assert.equal(f.tactics.tunnel,1);
  assert.equal(post(s,b).at,1);
  assert.match(tunnelHint(groundAt('stage-11',14)),/아랫샛굴/);
});

test('전술 분석은 조준 재시도와 적 공격을 제외하고 한 교전씩 누적·저장한다',()=>{
  const s=scene('forest-3',2),[,fox]=s.field,target=s.enemies[0];
  put(s,fox,0,640);put(s,target,1,640);
  for(let n=0;n<12;n++)strikeTarget(s,fox,target,[target],true);
  strikeTarget(s,target,fox,[fox],true);
  assert.equal(s.fronts.tactics.denied,1);
  s.fronts.ground=groundAt('forest-3',7,D.battlefield);
  assert.equal(strikeTarget(s,fox,target,[target],true),target);
  s.fronts.ground=groundAt('forest-3',14,D.battlefield);
  strikeTarget(s,fox,target,[target],true);
  finishTactics(s,true);finishTactics(s,true);
  assert.equal(s.lastTactics.denied,2);
  assert.equal(s.tacticTotals.fights,1);
  assert.match(tacticLines(s.lastTactics).join(' '),/사격 기회 2번/);
  startEncounter(s,D);
  finishTactics(s,false);
  assert.equal(s.lastTactics.denied,0);
  assert.equal(s.tacticTotals.fights,2);
  assert.equal(s.tacticTotals.wins,1);
  assert.equal(s.tacticTotals.denied,2);
  const restored=restoreRun(snapshotRun(s),D);
  assert.deepEqual(restored.tacticTotals,s.tacticTotals);
  assert.deepEqual(tacticLines(null),[]);
});

test('쌍고리가 끊어질 때 장외로 밀려난 적의 복귀 지점도 안전한 둑으로 옮긴다',()=>{
  const s=scene('stage-13',13.97), ghost=s.enemies[0];
  const p=put(s,ghost,1,660);
  walk(s,s.field);
  assert.equal(p.missing,true);
  assert.equal(s.fronts.ground.closed,1);
  assert.ok(walkable(s.fronts.ground,p.x,p.y));
  assert.ok(p.x>698);
  roadTick(s,.05,s.field,[ghost],()=>false,()=>{},styleOf);
  assert.equal(p.missing,false);
  assert.ok(walkable(s.fronts.ground,p.x,p.y));
});

test('두더지의 두 번째 잠복은 아랫샛굴로만 끊을 수 있고 이동 중에는 지휘를 낭비하지 않는다',()=>{
  const s=scene('stage-11');
  s.enc=s.plan.length-1;startEncounter(s,D);
  s.charging=false;s.time=s.encTime=17;
  s.fronts.ground=groundAt(s.stage.id,s.encTime,D.battlefield);
  const boss=s.enemies.find(e=>e.id==='boss_mole');
  boss.raid.hide=20;
  const [guard,other]=s.field;
  s.field=[guard,other];put(s,guard,1,600);put(s,other,0,560);
  const before=commandLeft(s,D);
  assert.ok(!commandLane(s,D,0,'seal').ok);
  assert.ok(!commandLane(s,D,2,'seal').ok);
  const p=put(s,other,2,716);p.to=1;
  assert.ok(!commandLane(s,D,2,'seal').ok);
  assert.equal(commandLeft(s,D),before);
  p.to=null;
  assert.ok(commandLane(s,D,2,'seal').ok);
  assert.equal(boss.raid.hide,0);
  assert.equal(commandLeft(s,D),before-1);
});

test('엄폐 때 즉시 다른 적에게 쏜 것은 사격 지연이나 경고에 넣지 않는다', () => {
  const s = scene('forest-3', 2), [,fox] = s.field, [target,alt] = s.enemies;
  put(s,fox,0,640);
  put(s,target,1,640);
  put(s,alt,0,700);
  assert.equal(strikeTarget(s,fox,target,[target,alt],false),alt);
  assert.equal(s.fronts.tactics.denied,0);
  assert.equal(s.fronts.tactics.retargeted,1);
  assert.ok(!s.fronts.coverUntil);
  // 강제 표적은 지연된 뒤 다른 표적을 찾아도 두 번 세지 않는다.
  assert.ok(!strikeTarget(s,fox,target,[target,alt],true));
  assert.equal(strikeTarget(s,fox,target,[target,alt],false),alt);
  assert.equal(s.fronts.tactics.denied,1);
  assert.equal(s.fronts.tactics.retargeted,1);
  finishTactics(s,true);
  assert.match(tacticLines(s.lastTactics).join(' '), /바로 표적 변경 1번/);
  assert.equal(s.tacticTotals.retargeted,1);
});

test('다리 앞에서 짧게 양보한 기록이 보스 대응 조언과 우회 성과를 가리지 않는다',()=>{
  const r={fights:12,wins:12,waits:18,seconds:3.6,aid:9,misses:1,blocks:2};
  assert.equal(tacticHeadline(r),'응급처치 9번');
  assert.match(tacticLines(r).join(' '),/대기 18번 · 아군 합계 3.6초/);
  assert.match(tacticLines(r).at(-1),/보스/);
  assert.equal(tacticHeadline({...r,seconds:16.12}),'대기 합계 16.1초');
  assert.equal(tacticHeadline({...r,seconds:16.12,bypass:3}),'다리 우회 3번');
});
