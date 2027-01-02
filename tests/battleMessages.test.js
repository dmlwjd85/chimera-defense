import test from 'node:test';
import assert from 'node:assert/strict';
import { box, overlaps, reserveHud, urgent, enqueue, layoutPanels, nearSpeaker, scheduleCall, captionRise, layoutCaptions, layoutShout } from '../src/scenes/battleMessages.js';

function label(x=640,y=139,displayWidth=380,displayHeight=42) {
  return {
    x,y,width:displayWidth,height:displayHeight,displayWidth,displayHeight,active:true,visible:true,alpha:1,
    setPosition(x,y){this.x=x;this.y=y;return this;},
    setScale(s){this.displayWidth=this.width*s;this.displayHeight=this.height*s;return this;},
    setVisible(on){this.visible=on;return this;}
  };
}
function scene(){
  return {
    state:{phase:'fight',fronts:{map:{},ground:{}}},
    laneMessages:{note:label(665,139,550)},
    minimapRect:box(130,157,248,100),
  };
}
const panel=(kind,x=640,y=150)=>({kind,objs:[label(x,y,205)],rect:box(x,y,205,50),until:2100});

test('사격 안내가 켜지는 프레임에 기존 대사를 숨기고, 끝나기 직전에는 다시 띄우지 않는다',()=>{
  const sc=scene(), q=panel('quip');
  const layout=t=>layoutPanels([q],reserveHud(sc),t,urgent(sc));
  sc.laneMessages.note.visible=false;
  layout(0);assert.equal(q.objs[0].visible,true);
  sc.laneMessages.note.visible=true;
  layout(300);assert.equal(q.objs[0].visible,false);
  sc.laneMessages.note.visible=false;
  layout(800);assert.equal(q.objs[0].visible,true);
  sc.laneMessages.note.visible=true;
  layout(1200);
  sc.laneMessages.note.visible=false;
  layout(1800);assert.equal(q.objs[0].visible,false);
});

test('돌진과 지형 경고가 동시에 오면 두 안내를 남기고 자막·토스트·필살기 띠를 양보시킨다',()=>{
  const sc=scene(),f=sc.state.fronts;
  sc.battleTicker=label();sc.toastT=label();
  sc.fx={_banner:[label(),label()],cutBand:label()};
  sc.laneMessages.change=label(866,235,300);
  f.warning={lanes:[0,1]};f.ground.warn=2;
  const busy=reserveHud(sc);
  for(const o of [sc.laneMessages.note,sc.laneMessages.change]){
    assert.ok(o.visible&&busy.some(b=>b.x===o.x&&b.y===o.y));
  }
  for(const o of [sc.toastT,sc.battleTicker,...sc.fx._banner,sc.fx.cutBand])assert.equal(o.visible,false);
  f.warning=null;f.ground.warn=0;f.map.warn=0;
  assert.equal(urgent(sc),true);
  f.map.warn=null;sc.fx=null;
  reserveHud(sc);
  assert.equal(sc.toastT.visible,true);assert.equal(sc.battleTicker.visible,false);
  sc.toastT.alpha=0;reserveHud(sc);
  assert.equal(sc.battleTicker.visible,true);
});

test('보스 방어·시전 막대·봉쇄 버튼·지휘 중에는 잡담이 끼어들지 않는다',()=>{
  for(const setup of [
    sc=>sc.state.bossWarn={},
    sc=>sc.raidFx={castRects:[{x:698,y:112,w:320,h:112}]},
    sc=>sc.laneMessages.seal={zone:label(867,235,308,65)},
    sc=>sc.inRally=true
  ]){
    const sc=scene(), q=panel('portal',1150);
    setup(sc);
    assert.equal(urgent(sc),true);
    layoutPanels([q],reserveHud(sc),500,urgent(sc));
    assert.equal(q.objs[0].visible,false);
  }
});

test('동물 대사와 표적은 미니맵·미터·힘싸움·다리 대기판 주변 빈자리만 사용한다',()=>{
  const sc=scene();
  sc.minimapRect=box(1150,157,248,100);
  sc.liveMeter={shown:true,rect:{x:8,y:112,w:304,h:132}};
  sc.clashBars=[{x:1180,y:256,hw:80,hh:45}];
  sc.laneMessages.queue=label(640,573);
  const busy=reserveHud(sc);
  for(const pos of [[1150,140],[140,140],[1180,256]])assert.equal(nearSpeaker(...pos,148,busy),null);
  const call=nearSpeaker(640,573,156,busy);
  assert.ok(call&&call.y<550&&!busy.some(r=>overlaps(r,call)));
  const badge=nearSpeaker(call.x,call.y,58,[...busy,call],true);
  assert.ok(badge&&!overlaps(call,badge));
});

test('한 자리를 다툴 때 필살기 결과가 대사보다 먼저 보인다',()=>{
  const result=panel('ultResult'), q=panel('quip');
  layoutPanels([result,q],[],500,false);
  assert.ok(result.objs[0].visible&&!q.objs[0].visible);
  layoutPanels([result,q],[box(640,150,350,40)],600,true);
  assert.ok(!result.objs[0].visible&&!q.objs[0].visible);
});

test('대기열은 3개 이내로 유지하고 재시도해도 최초 만료 시각을 늘리지 않는다',()=>{
  const wait=[];
  for(const kind of ['quip','portal','guide','notice','ultResult'])enqueue(wait,{kind,expire:1600},500);
  assert.deepEqual(wait.map(e=>e.kind),['ultResult','notice','guide']);
  const item=wait.shift();
  enqueue(wait,item,1500);
  assert.equal(wait[0].expire,1600);
  enqueue(wait,{kind:'quip',expire:2800},1601);
  enqueue(wait,item,1601);
  assert.deepEqual(wait.map(e=>e.kind),['quip']);
});

test('같은 동물은 한 번에 한마디만 하고 다른 동물의 대답과 예약 시각을 유지한다',()=>{
  const calls=[], dog={},fox={};
  const say=(v,line,start)=>scheduleCall(calls,{v,line,start,end:start+1});
  const at=t=>calls.filter(c=>c.start<=t&&t<c.end).map(c=>c.line);
  say(dog,'지켜줄게!',0);
  say(dog,'지켜줄게!',0);
  say(fox,'도와줘!',0);
  say(dog,'고마워!',.7);
  say(dog,'나를 봐!',.3);
  assert.deepEqual(at(.1),['지켜줄게!','도와줘!']);
  assert.deepEqual(at(.3),['도와줘!','나를 봐!']);
  assert.deepEqual(at(.7),['도와줘!','고마워!']);
  assert.deepEqual(at(1.7),[]);
});

test('필살기 무대에서는 일반 자막이 쉬고 긴급한 길 경고는 계속 표시된다',()=>{
  const sc=scene();
  sc.stageFx={busy:true};sc.battleTicker=label();
  sc.state.fronts.warning={lanes:[1,2]};
  const result=panel('ultResult'), title=panel('ultTitle12',640,220);
  layoutPanels([result,title],reserveHud(sc),200,true);
  assert.ok(sc.laneMessages.note.visible&&!sc.battleTicker.visible);
  assert.ok(result.hidden&&!title.hidden);
  sc.state.fronts.warning=null;sc.laneMessages.note.visible=false;
  reserveHud(sc);assert.equal(sc.battleTicker.visible,false);
  sc.stageFx.busy=false;
  reserveHud(sc);assert.equal(sc.battleTicker.visible,true);
});

const area=o=>box(o.x,o.y,o.displayWidth,o.displayHeight);
const unit=(x,y,boss=false)=>({c:label(x,y),eRef:{boss}});

test('한타 돌격과 성문 경고를 상단에 표시하고 치료 대사와 동물 얼굴을 비운다',()=>{
  const sc=scene(),word=label(640,512,890,76);
  sc.state.fronts=null;sc.minimapRect=null;sc.laneMessages={};
  sc.liveMeter={shown:true,rect:{x:8,y:112,w:304,h:100}};
  sc.hantaStage={word,pills:[]};word.pulse=1;
  sc.toastT=label();
  sc.eViews=new Map([[1,unit(628,369,true)]]);
  const busy=reserveHud(sc);
  assert.ok(word.visible&&area(word).x0>312&&area(word).y1<=210);
  assert.ok(urgent(sc)&&!sc.toastT.visible);
  const q=nearSpeaker(638,349,148,busy);
  assert.ok(q===null||!busy.some(b=>overlaps(q,b)));
  assert.ok(busy.some(b=>b.x===628&&b.y0<300&&b.y1>369));
  word.active=false;
  reserveHud(sc);assert.ok(sc.toastT.visible);
});

test('전투 기록을 켜도 한타 지휘와 미니맵, 연속 공격 숫자가 서로 침범하지 않는다',()=>{
  const sc=scene();
  sc.liveMeter={shown:true,rect:{x:8,y:112,w:304,h:110}};
  sc.minimapRect=box(1150,157,248,100);
  sc.comboT=label(1236,150,110,40);sc.comboS=label(1236,178,65,20);
  sc.inRally=true;
  const hud=reserveHud(sc);
  assert.ok(!sc.comboT.visible&&!sc.comboS.visible);
  const rally=hud.find(r=>r.x===670);
  assert.ok(!overlaps(hud[0],rally)&&!overlaps(sc.minimapRect,rally));
  sc.inRally=false;sc.laneMessages.note.visible=false;
  reserveHud(sc);
  assert.ok(sc.comboT.visible&&sc.comboT.x<sc.minimapRect.x0);
  assert.ok(sc.comboT.y+sc.comboT.displayHeight/2<sc.comboS.y-sc.comboS.displayHeight/2);
});

test('윗길을 지나는 적 위로 지형 안내가 내려오면 빈자리로 옮기고 그대로 유지한다',()=>{
  const sc=scene();
  sc.laneMessages.change=label(866,235,250,46);
  sc.state.fronts.ground.warn=2;
  sc.eViews=new Map([[1,unit(858,268)]]);
  reserveHud(sc);
  const r=area(sc.laneMessages.change);
  assert.ok(!overlaps(r,box(858,255,66,66)));
  sc.eViews.clear();sc.laneMessages.change.setPosition(866,235);
  reserveHud(sc);
  assert.deepEqual(area(sc.laneMessages.change),r);
});

test('전투 효과 글자는 동물·버튼·기존 대사를 피하고 애니메이션을 누적하지 않는다',()=>{
  const sc=scene();sc.mid={};
  sc.ultBtns=[{x:1068,y:256,r:30}];
  sc.laneMessages.tags=[label(81,296,152,70)];
  const busy=reserveHud(sc);
  assert.ok(busy.some(r=>r.x===1068)&&busy.some(r=>r.x===81));
  const a=label(640,350,154,28),b=label(640,350,144,28);
  const fixed=box(640,355,145,52);
  for(const t of [a,b])assert.deepEqual(captionRise(sc,t,24),{floatRise:24});
  layoutCaptions(sc,[...busy,fixed]);
  assert.ok(a.visible&&b.visible&&!overlaps(area(a),area(b)));
  assert.ok(!overlaps(area(a),fixed)&&!overlaps(area(b),fixed));
  a.floatRise=8; b.active=false;
  layoutCaptions(sc,[...busy,fixed]);const y=a.y;
  layoutCaptions(sc,[...busy,fixed]);assert.equal(a.y,y);
  assert.equal(sc.combatCaptions.length,1);
  layoutCaptions(sc,[box(640,360,1280,720)]);assert.ok(!a.visible);
  assert.deepEqual(captionRise({},label(42,80),20),{y:60});
});

test('보스 얼굴에 겹친 기술명은 한 줄 위로 옮기고 다음 프레임에도 그 위치를 유지한다',()=>{
  const bubble=label(620,320,108,45);
  bubble.setY=y=>{bubble.y=y;};
  const slot={bubble,w:108,h:45,y:320};
  const boss=box(640,377,106,102);
  const busy=[boss];
  layoutShout(slot,busy);
  assert.ok(bubble.visible&&bubble.y<320&&!overlaps(boss,busy[1]));
  const y=bubble.y;
  layoutShout(slot,[]);assert.equal(bubble.y,y);
  layoutShout(slot,[box(650,y,430,112)]);assert.equal(bubble.visible,false);
});

test('튜토리얼과 상단 필살기 안내가 함께 생겨도 조작 안내와 보스 경고를 먼저 표시한다',()=>{
  const sc=scene(),btn=label(),band=label();
  sc.fx={cutBand:band};
  sc.combatLesson={x:667,y:154,w:686,h:80,objs:[btn]};
  const busy=reserveHud(sc);
  assert.ok(btn.visible&&!band.visible&&!sc.laneMessages.note.visible);
  assert.ok(busy[0].y0>106&&!overlaps(busy[0],sc.minimapRect));
  sc.state.bossWarn={};
  reserveHud(sc);assert.ok(!btn.visible&&!band.visible);
  sc.state.bossWarn=null;sc.combatLesson=null;reserveHud(sc);
  assert.equal(band.visible,true);
});

test('4스테이지에서 한타 지휘와 윗길 비행 적이 추천 자리를 전부 차지해도 모래바람을 예고한다',()=>{
  const sc=scene();
  sc.inRally=true;
  sc.liveMeter={shown:true,rect:{x:8,y:112,w:304,h:108}};
  sc.minimapRect=box(1150,157,248,100);
  sc.state.fronts.ground.warn=2;
  sc.laneMessages.note.visible=false;
  const change=sc.laneMessages.change=label(866,245,176,46);
  sc.eViews=new Map([503,665,807].map(x=>[x,unit(x,282)]));
  const busy=reserveHud(sc);
  assert.ok(change.visible&&change.extraSpot);
  const b=area(change);
  assert.ok(b.y0>=110&&b.y1<=600&&b.x0>=12&&b.x1<=1268);
  assert.ok(busy.slice(0,-1).every(r=>!overlaps(r,b)));
});

test('점령 보상과 전령 시계, 결전의 남은 보스 수가 같은 줄에 겹치지 않는다',()=>{
  for(const boss of [false,true]){
    const sc=scene(), timer=label(640,boss?123:101,218,32);
    if(boss)sc.hantaStage={signs:{status:timer}};
    else sc.fightHud={word:timer};
    sc.fx={_banner:[label(640,138,482,84)]};
    reserveHud(sc);
    assert.equal(timer.visible,false);
    assert.equal(sc.fx._banner[0].visible,true);
    sc.fx._banner=null;
    timer.setVisible(true);
    const busy=reserveHud(sc);
    assert.ok(busy.some(r=>r.x===640&&r.y===timer.y));
    assert.equal(timer.visible,true);
  }
});
