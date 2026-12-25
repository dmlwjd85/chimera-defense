import test from 'node:test';
import assert from 'node:assert/strict';
import { box, overlaps, reserveHud, urgent, enqueue, layoutPanels, nearSpeaker, scheduleCall } from '../src/scenes/battleMessages.js';

function label(x=640,y=139,displayWidth=380,displayHeight=42) {
  return {x,y,displayWidth,displayHeight,active:true,visible:true,alpha:1,setVisible(on){this.visible=on;}};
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
