import { fieldMap, drawUnits } from './fieldMap.js';
import { drawPaths, pathMarks, queueLabel } from './pathSignals.js';
import { opening, tunnelHint } from '../logic/tacticReport.js';
import { groundAt, groundTip, queueInfo } from '../logic/terrain.js';
import { ROUTES, bend, lean } from '../logic/routes.js';
import { style, button, panel, dimmer, hideTip } from './ui.js';
import { fitLine } from './readingUi.js';
import { styleOf, applyPlan, recommendSeats, faceoff, commandLane, commandLeft, gcfg } from '../logic/gauntlet.js';
import { LANES, PLANS, ORDERS, SHAPE_TIP, duty, planSeats, lane } from '../logic/lineup.js';
import { terrain, BREAKS } from '../logic/laneMaps.js';
import { lineSummary, mobilize, turningPoint, sealStatus } from '../logic/lanes.js';
import { hantaOn } from '../logic/hanta.js';
import { lookOf } from './hantaLook.js';

const gold='#ffe19b', ivory='#fff9eb', teal='#80ffe6', red='#ffb09e', light='#d5d6f0';
const title=u=>u.stats?.name??u.name??'친구';
const roles={bruiser:'방패',skirm:'돌격',support:'지원',ranged:'원거리','?':'?'};
const inRow=(cells,i)=>[i,i+3,i+6].map(k=>cells?.[k]).filter(Boolean);
const pct=r=>Math.round(100*Math.abs(r.pressure));
function verdict(r) {
  if (!r.allies&&!r.foes) return '비었음';
  if (r.break) return r.break>0?'돌파':'위험';
  if (Math.abs(r.pressure)<.18) return '접전';
  return r.pressure>0?'우세':'밀림';
}
/** 한타 전장(2026-12-30 모든 스테이지): 길이 없으므로 길 모양 대신 이기는 법을 알려 줌 */
const HANTA_SHAPE={eo:'가운데 선봉이 먼저 밀어요',hak:'양 날개가 옆구리를 덮쳐요',bang:'앞뒤가 서로 버텨 줘요',wing:'겹친 날개로 빠르게 덮쳐요'};
const HANTA_DUTY={bruiser:['앞에서 막기','적을 밀어내고, 성문을 털러 온 적을 막아요'],skirm:['옆구리 치기','돌격 때 덮치고, 빈집털이도 다녀와요'],
  ranged:['멀리서 쏘기','뒤에서 쏘고, 틈이 나면 차원문도 쳐요'],support:['응원하기','뒤에서 친구를 고쳐 주고 힘을 보태요']};
function hantaAdvice(s,D) {
  const fo=faceoff(s,D),us=s.field.filter(u=>!u.resting);
  if (!us.some(u=>styleOf(u)==='bruiser')) return '앞에서 막을 친구가 없어요. 성문이 금세 털려요';
  if (!us.some(u=>styleOf(u)==='skirm')) return '날쌘 친구가 있으면 빈집털이로 차원문을 털 수 있어요';
  if (fo?.boss) return '보스가 쓰러지면 차원문도 무너져요. 힘을 모을 때 돌격!';
  if (!s.bench.some(Boolean)) return '대기석에 친구를 두면 지친 친구와 바꿔 싸울 수 있어요';
  if (s.field.some(u=>u.stage==='young'&&styleOf(u)==='bruiser')) return '앞을 지킬 친구에게 먹이를 줘서 더 오래 버텨요';
  return '적이 뭉치거나 지쳤을 때 「돌격!」을 누르면 훨씬 세요';
}
export function laneAdvice(s,D) {
  if (hantaOn(gcfg(D),s.stage.id)&&!s.duel) return hantaAdvice(s,D);
  if(s.stage.id==='stage-11'&&s.plan?.[s.enc]?.boss)return '보스 잠복 때 샛굴 봉쇄! 가운데 방패와 위쪽 동료를 배치해요.';
  if(s.stage.id==='stage-11')return tunnelHint(groundAt(s.stage.id,0,D.battlefield));
  if(s.stage.id==='stage-13')return '가운데 다리가 7초에 이어져요. 양쪽으로 나눠 건너요.';
  const fo=faceoff(s,D);
  if (fo?.boss) return '보스 돌진은 방패로 막고, 합성한 친구로 반격해요';
  const hole=LANES.findIndex((_,i)=>inRow(fo?.cells,i).length&&!inRow(fo?.us,i).length);
  if (hole>=0) return LANES[hole]+'가 비었어요. 친구를 뽑아 지키거나 덫을 준비해요';
  if (s.field.some(u=>u.stage==='young'&&styleOf(u)==='bruiser')) return '앞을 지킬 친구에게 먹이를 줘서 더 오래 버텨요';
  if (s.field.some(u=>u.stage==='adult')) return '두 친구를 합치면 두 역할을 물려받아요';
  return '유물로 지원 속도나 길 지휘 횟수를 늘려요';
}
const mapText=m=>['gate','rift','grave'].includes(m.kind)?m.name:LANES[m.i]+' '+m.name;
function forecast(us,them,i,fo) {
  if (!fo?.cells) return '정찰 불가';
  if (!us.length) return them.length?'빈 길 주의':'빈 길';
  if (fo.u==='hak' && i!==1 && inRow(fo.cells,1).length) return i===0?'↘ 가운데 포위':'↗ 가운데 포위';
  if (!them.length) {
    const goal=[0,1,2].filter(k=>inRow(fo.cells,k).length).sort((a,b)=>Math.abs(i-a)-Math.abs(i-b))[0];
    return goal==null?'대기':(goal>i?'↘ ':'↗ ')+LANES[goal]+' 합류';
  }
  return them.length>us.length?'지원 필요':us.some(x=>styleOf(x)==='bruiser')?'방패로 저지':'정면 교전';
}

// HomeOverlay가 게임 시계와 뒤로 가기를 함께 관리한다. 손가락을 뗄 때만 확정한다.
export function openBoard(sc,fromLane=1,initialTab='main') {
  const s=sc.state, D=sc.D, fight=s.phase==='fight', open=!s.duel&&hantaOn(gcfg(D),s.stage.id);
  const ui=sc.scene.get('HomeOverlay'), key=sc.scene.key;
  if (s.duel||sc.live||sc.leaving||!ui||ui.ask||ui.guide||!ui.scene.isActive(key)) return;
  if (fight&&(!s.fronts||sc.cinema.shot||sc.opening||sc.lessonHold||sc.detailHold)) return;
  if (!fight&&s.phase!=='regroup') return;
  const f=s.fronts,m=fight?f.map:terrain(s);
  const ground=fight?f.ground:groundAt(s.stage.id,0,D.battlefield);
  let ahead=0;
  const items=[];
  const add=o=>{items.push(o);return o;};
  const clear=()=>items.splice(0).forEach(o=>o.destroy());
  const close=()=>{
    if (ui.guide?.close!==close) return;
    ui.guide=null;
    sc.events.off('shutdown',close);
    ui.events.off('shutdown',close);
    clear();
    if (ui.scene.isPaused(key)) ui.scene.resume(key);
  };
  hideTip(ui); hideTip(sc);
  ui.guide={close};
  ui.events.once('shutdown',close);
  sc.events.once('shutdown',close);
  ui.scene.pause(key);
  const label=(x,y,str,size=28,color=ivory,w=1100,ox=0)=>
    fitLine(add(ui.add.text(x,y,str,style(size,color,{fontStyle:'bold'})).setOrigin(ox,.5).setDepth(104)),w);
  const btn=(x,y,w,h,str,act,variant='ghost',size=30)=>{
    const b=add(button(ui,x,y,w,h,str,null,{variant,depth:106,size}));
    let pressed;
    b.zone.on('pointerdown',p=>{pressed=p;});
    b.zone.on('pointerout',()=>{pressed=null;});
    b.zone.on('pointerup',(p,x,y,ev)=>{
      ev?.stopPropagation();
      if (p===pressed && ui.guide?.close===close) { pressed=null; act(); }
    });
  };
  const strip=(x,y,w,h,c=0x302e50)=>add(ui.add.rectangle(x,y,w,h,c,.86).setOrigin(0,.5).setDepth(102));
  let tab=initialTab, selected=fromLane, plan=null, flip=false;
  function render() {
    clear();
    add(dimmer(ui,100,.84));
    add(panel(ui,36,18,1208,684,{depth:101,tone:'dark',alpha:1}));
    label(76,76,fight?'길 지휘':'전술판',43,gold,222);
    const links=[['main',fight?'전황':'배치'],['routes','길 모양'],['roles','내 동물'],['help','싸우는 법']].filter(([k])=>!open||k!=='routes');
    links.forEach(([k,name],j)=>btn(354+185*j,75,172,70,name,()=>{tab=k;render();},tab===k?'jade':'ghost'));
    btn(1120,75,172,70,'닫기 ×',close);
    if (tab==='routes') {
      const name=ROUTES[s.stage.id]?.[0]??'평지';
      label(84,159,name,33,gold,292);
      const time=fight?s.encTime:0;
      const layer=ahead?groundAt(s.stage.id,ground.until+(ahead-1)*ground.span,D.battlefield):ground;
      label(380,159,(ahead?Math.ceil(layer.until-ground.span-time)+'초 뒤 · ':'지금 · ')+layer.title,28,teal,474);
      btn(1010,158,324,62,ahead===2?'처음 보기':Math.ceil(layer.until-time)+'초 뒤 보기 ›',()=>{ahead=(ahead+1)%3;render()},'jade',27);
      strip(73,353,1130,304,0x10182a);
      const route=add(ui.add.graphics().setDepth(103));
      const slots=plan?planSeats(s.field,plan,styleOf,flip):s.seats;
      const fo=fight?null:faceoff(s,D,slots);
      const colors=[0x82ecd3,0xffd07a,0xc1b0ff];
      const Y=y=>264+(y-layer.ys[0])*176/(layer.ys[2]-layer.ys[0]);
      const y=(i,x)=>Y(layer.ys[i]+bend(s.stage.id,i,x));
      for(let j=0;j<2;j++)for(const x of layer.gates[j]){
        const a=y(j,x),b=y(j+1,x),way=Array.from({length:21},(_,n)=>({x:x+lean(s.stage.id,j,x,n/20),y:a+(b-a)*n/20}));
        route.lineStyle(17,0x6b4a34,.9).strokePoints(way).lineStyle(11,0xdaa26d,.9).strokePoints(way);
      }
      LANES.forEach((name,i)=>{
        const pts=Array.from({length:121},(_,n)=>({x:160+n*8,y:y(i,160+n*8)}));
        route.lineStyle(28,colors[i],.16).strokePoints(pts);
        route.lineStyle(4,colors[i],.85).strokePoints(pts);
        if(layer.closed===i){
          route.lineStyle(32,0x111729,1).strokePoints(pts.slice(53,68));
          const h=y(i,640);
          route.lineStyle(6,0xff857a,1).lineBetween(626,h-14,654,h+14).lineBetween(626,h+14,654,h-14);
        }
        const r=fight&&!ahead?f.rows[i]:null;
        const a=inRow(fo?.us,i).length,b=inRow(fo?.cells,i).length;
        for(let n=0;n<a;n++) {const x=198+n*38;route.fillStyle(0x63e5c8).fillCircle(x,y(i,x),12);}
        for(let n=0;n<b;n++) {const x=1084-n*38,h=y(i,x);route.fillStyle(0xff8978).fillTriangle(x-12,h,x+11,h+13,x+11,h-13);}
        if (r&&(r.allies||r.foes)&&layer.closed!==i&&layer.effect!=='mist') {
          const x=640+r.shift;
          route.fillStyle(0xffe599).fillRect(x-4,y(i,x)-17,8,34);
        }
        label(121,y(i,160),name,24,ivory,76,.5);
      });
      const queues=fight&&!ahead?queueInfo(s):[];
      pathMarks(route,y,layer,queues);
      if(fight&&!ahead)drawUnits(route,s,x=>x,Y,11);
      const hint=queueLabel(queues)||(fight&&!ahead&&sealStatus(s,styleOf)?.reason)||tunnelHint(layer)||(layer.type==='rift'?
        (layer.closed===1?'가운데가 끊겼어요. 위아래로 나눠 건너요.':'가운데가 이어졌어요. 다리가 붐비면 빈 길로 돌아가요.'):'');
      label(640,543,hint||groundTip(layer),28,ivory,1085,.5);
      label(640,582,layer.type==='wall'?'민트색 샛굴로 합류 · 보스 잠복 때 가운데 방패 + 열린 쪽 동료로 봉쇄':layer.type==='rift'?'다리 하나에 한 마리 · 금빛 점은 기다리는 친구 · 민트색은 빈 우회로':'금빛 통로로 이동  ·  × 통행 금지  ·  원숭이와 개구리는 던져서 공격',23,teal,1085,.5);
      label(640,626,fo?.hidden?'상대의 배치는 싸움이 시작되면 보여요':fight?(ahead?'지형 예측 · 동물 위치는 지금 지도에서 확인해요':'● 우리 팀     ◀ 상대 팀     ▌각 길의 전선     금테는 보스·대기 중'):'● 우리 팀     ▲ 상대 팀     ·     배치에서 진형을 고를 수 있어요',26,gold,1085,.5);
      return;
    }
    if (tab==='roles') {
      label(78,156,'동물을 합치면 두 역할을 물려받아요',31,gold);
      const slots=plan?planSeats(s.field,plan,styleOf,flip):s.seats;
      slots.map(id=>s.field.find(x=>x.uid===id)).filter(Boolean).forEach((x,j)=>{
        const y=215+j*54;
        const [role,tip]=open&&HANTA_DUTY[styleOf(x)]||duty(x);
        const i=fight?lane(s,x):slots.indexOf(x.uid)%3;
        if (j%2===0) strip(66,y,1148,51);
        label(84,y,x.resting?'휴식':x.down?'탈락':LANES[i]+(open?' 줄':''),26,light,90);
        label(188,y,title(x),29,ivory,223);
        label(427,y,role,28,teal,195);
        label(642,y,tip,27,light,552);
      });
      return;
    }
    if (tab==='help') {
      const boss=BREAKS[s.stage.boss]?.[0]??'돌파';
      const look=lookOf(s.stage.id);
      const lines=open?[
        ['이기는 법','적을 물리치고 차원문을 먼저 깨면 이겨요. 우리 성문도 지켜요!'],
        ['돌격!','뭉침 · 빈틈 · 앞섬 불이 많이 켜졌을 때 누르면 훨씬 세요.'],
        ['빈집털이','날쌘 친구가 몰래 차원문을 때려요. 초록일 때가 좋은 때!'],
        ['성문 막기','적이 우리 성문을 털러 오면 그 적을 톡! 탱커가 달려가요.'],
        ['보물','한타에서 앞서면 '+look.name+' 차지! '+look.u+'.'],
        ['교체','싸우는 중에도 대기석 친구를 누르면 지친 친구와 바꿔요.'],
        ['다음 준비',laneAdvice(s,D)]
      ]:[
        ['세 길','빈 길을 밀면 옆으로 돌아요. 밀리면 가까운 친구가 구하러 와요.'],
        ['한타','한 길에 모여 함께 싸워요. 맞붙은 방패는 자리를 지켜요.'],
        ['지휘','미니맵을 누르면 멈춰요. 전황에서 길을 골라 지휘해요.'],
        ['보스',boss+' 예고 때 방패로 막거나 위치 사수·후퇴를 써요.'],
        s.stage.id==='stage-11'?['샛굴 봉쇄','가운데 방패 + 열린 쪽 동료가 있으면 지휘 1회로 보스 잠복 해제!']:
          ['반격','보스와 맞붙은 친구의 필살기로 끊어도 돼요. 곧바로 공격해요!'],
        ['지형',mapText(m)+' · '+m.tip],
        ['다음 준비',laneAdvice(s,D)]
      ];
      lines.forEach(([a,b],i)=>{
        const y=161+i*67;
        label(80,y,a,29,teal,155);
        label(239,y,b,29,ivory,950);
      });
      label(640,642,open?'대치하다가 — 좋은 때에 돌격 — 차원문 깨기!':lineSummary(f)||'처음엔 함께 버티기, 뒷줄이 강한 적에겐 돌아서 공격!',29,gold,1110,.5);
      return;
    }
    if (fight) orders(); else prepare();
  }
  function prepare() {
    const slots=plan?planSeats(s.field,plan,styleOf,flip):s.seats;
    const fo=faceoff(s,D,slots);
    const names=gcfg(D).formation?.names;
    const name=names?.[fo?.u??'none']?.[1]??'자유 배치';
    const advice=open?HANTA_SHAPE[fo?.u]??'앞에서 막고 뒤에서 도와요':SHAPE_TIP[fo?.u]??'빈 길을 확인해요';
    const edge=fo?.adv?(fo.adv>0?'우리':'적')+' 피해 +'+gcfg(D).formation.adv+'%':'';
    label(80,154,name+'  ·  '+advice,31,gold,733);
    label(1190,154,edge||(open?'':mapText(m)),29,fo?.adv<0?red:teal,351,1);
    label(244,209,'우리 팀',25,teal); if(!open)label(624,209,'예상 움직임',25,light); label(933,209,'상대 팀',25,red);
    LANES.forEach((str,i)=>{
      const y=266+i*73;
      const us=inRow(slots,i).map(id=>s.field.find(x=>x.uid===id)).filter(x=>x&&!x.resting);
      const them=inRow(fo?.cells,i);
      strip(66,y,1148,65,!open&&i===m.i?0x324459:0x302e50);
      label(87,y,open?str+' 줄':str,27,!open&&i===m.i?gold:ivory,110);
      label(235,y,us.map(title).join(' · ')||'비었음',29,teal,343);
      if(!open)label(614,y,forecast(us,them,i,fo),28,ivory,248);
      label(914,y,fo?.cells?them.map(t=>roles[t.role]??'?').join(' · ')||'비었음':'?',28,red,279);
    });
    PLANS.forEach(([id,name],i)=>btn(180+i*230,502,217,72,name,()=>{plan=id;render();},plan===id?'jade':'ghost',28));
    const desc=PLANS.find(x=>x[0]===plan)?.[2];
    const tip=flip&&desc?desc.replace(/위|아래/g,x=>x==='위'?'아래':'위'):desc;
    label(80,571,open?laneAdvice(s,D):tip||(['wall','rift'].includes(ground.type)?laneAdvice(s,D):mapText(m)+' · '+m.tip),26,light,1100);
    const confirm=id=>{
      const result=id?applyPlan(s,D,id,flip):recommendSeats(s,D);
      close();
      if (result.ok) sc.showRegroup();
    };
    btn(207,637,267,74,'추천 배치',()=>confirm(null));
    if (plan) btn(521,637,314,74,'위아래 바꾸기',()=>{flip=!flip;render();});
    btn(995,637,417,76,plan?'이 배치로 준비':'현재 배치 유지',()=>plan?confirm(plan):close(),'primary');
  }
  function orders() {
    const left=commandLeft(s,D), cd=Math.ceil((s.cmdAt??-99)+gcfg(D).command.cd-s.time);
    const reason=s.charging?'첫 충돌 뒤에 지휘할 수 있어요':sc.tut?.wait==='cmd'?'이번엔 표적을 먼저 골라요':
      !left?'지휘를 다 썼어요. 다음 교전에 다시 채워져요':cd>0?cd+'초 뒤에 다시 지휘할 수 있어요':'길을 고른 뒤 한 가지를 눌러요  ·  전투 멈춤';
    label(81,155,reason,30,gold,813);
    label(1190,155,'표적과 함께 '+left+'회',30,teal,316,1);
    LANES.forEach((str,i)=>{
      const r=f.rows[i], y=250+i*115, danger=f.warning?.lanes.includes(i);
      btn(244,y,337,97,str+'  '+(m.closed===i?'통행 금지':danger?'돌진 예고':verdict(r)),()=>{selected=i;render();},i===selected?'jade':'ghost');
      label(446,y-21,'우리 '+r.allies+'  /  적 '+r.foes,29,ivory,290);
      label(446,y+20,danger?'방패로 막아요!':r.allies||r.foes?'전선 '+pct(r)+'%':'빈 길',25,danger||r.pressure<0?red:teal);
    });
    Object.entries(ORDERS).filter(([id])=>id!=='seal').forEach(([id,[name,tip]],j)=>{
      const y=226+j*77;
      const count=mobilize(s,selected,id,styleOf).length;
      const blocked=!count||m.closed===selected;
      btn(841,y,202,69,name,()=>{
        if (blocked) return;
        if (!left||cd>0||s.charging||sc.tut?.wait==='cmd') return;
        const result=commandLane(s,D,selected,id);
        if (!result.ok) return;
        close(); sc.cmdArmed=false;
        sc.toast(LANES[selected]+' 길 · '+name,gold);
      },!blocked&&left&&cd<=0&&!s.charging?'primary':'ghost');
      label(958,y,blocked?(m.closed===selected?'길이 닫혔어요':id==='call'||id==='shift'?'이동할 친구 없음':'우리 팀이 없어요'):tip,24,blocked?red:light,245);
    });
    const cut=sealStatus(s,styleOf);
    label(80,579,cut?.reason||queueLabel(queueInfo(s))||ground.title+' · '+Math.ceil(ground.until-s.encTime)+'초 뒤 '+ground.future.title,26,teal,628);
    label(80,641,lineSummary(f),27,ivory,665);
    if(cut){
      const ready=!!cut.boss&&left&&cd<=0&&!s.charging;
      btn(965,635,425,74,cut.boss?'샛굴 봉쇄 · 지휘 1회':'샛굴 봉쇄 대기',()=>{
        if(ready&&commandLane(s,D,cut.i,'seal').ok){
          sc.cmdArmed=false;close();
        }
      },ready?'jade':'ghost',30);
    }else label(775,641,'5초간 지시 · 맞붙은 친구는 자리 유지',25,gold,433);
  }
  try {render();} catch(e) {close();throw e;}
}

export function laneHud(sc,ys) {
  const mini=fieldMap(sc,i=>openBoard(sc,i,'routes'));
  const ink=sc.add.graphics().setDepth(145);
  const g=sc.add.graphics().setDepth(1792);
  const text=(n,d)=>sc.add.text(0,0,'',style(n,ivory,{fontStyle:'bold',stroke:'#131729',strokeThickness:4})).setOrigin(.5).setDepth(d);
  const note=text(29,1794).setPosition(640,139);
  const change=text(27,1795).setPosition(927,233).setBackgroundColor('#261a31').setPadding(10,5,10,5).setVisible(false);
  const seal=button(sc,867,235,308,65,'샛굴 봉쇄 · 1회',()=>{
    const cut=sealStatus(sc.state,styleOf);
    if(cut?.boss&&commandLane(sc.state,sc.D,cut.i,'seal').ok){
      sc.cmdArmed=false;
    }
  },{depth:1811,variant:'jade',size:29}).setVisible(false);
  const queue=text(25,1795).setPosition(640,573).setBackgroundColor('#212035').setPadding(12,4,12,4).setColor(gold).setVisible(false);
  const tags=ys.map((y,i)=>{
    const hit=sc.add.zone(81,y,152,70).setInteractive({useHandCursor:true}).setDepth(1794);
    hit.on('pointerdown',(p,x,y,e)=>{e.stopPropagation();openBoard(sc,i);});
    return {hit,txt:text(24,1793).setPosition(81,y-6)};
  });
  sc.laneMessages={note,change,queue,seal,tags:tags.map(t=>t.hit)};
  const btn=button(sc,293,661,186,62,'길 지휘',()=>openBoard(sc,sc.state.fronts?.warning?.lanes[0]??1),{depth:1802,variant:'jade',size:29});
  let shown;
  const show=on=>{
    if (on===shown) return;
    shown=on;
    ink.setVisible(on);g.setVisible(on);note.setVisible(on);
    btn.setVisible(on);
    tags.forEach(({txt,hit})=>{
      txt.setVisible(on);hit.setVisible(on);
      if (on) hit.setInteractive(); else hit.disableInteractive();
    });
  };
  show(false);
  return ()=>{
    const s=sc.state,f=s.fronts;
    show(!!(f&&s.phase==='fight'&&!s.duel&&!sc.live&&!sc.opening));
    if (!shown) {seal.setVisible(false);mini(false);change.setVisible(false);queue.setVisible(false);return;}
    const m=f.map, w=f.warning, t=s.encTime;
    const casting=sc.raidFx?.castRects?.length;
    const critical=w||m.warn!=null;
    if(sc.inRally&&(critical||s.bossWarn||casting))sc.dismissRally();
    const warning=f.ground.warn&&!sc.lessonHold&&!sc.tut?.wait;
    const side=opening(f.ground);
    const sealed=f.sealedUntil>t;
    const shortCut=side&&!warning&&!sc.lessonHold&&!sc.tut?.wait&&!w;
    const cut=sealStatus(s,styleOf);
    const ready=cut?.boss&&!sc.tut&&!sc.lessonHold&&!sc.detailHold&&!sc.cinema.shot&&!sc.cmdArmed&&
      !s.charging&&commandLeft(s,sc.D)>0&&s.time>=(s.cmdAt??-99)+gcfg(sc.D).command.cd;
    seal.setVisible(!!ready);
    if(ready){
      const sealY=casting?264:235;
      if(seal.zone.y!==sealY)seal.moveTo(867,sealY);
      const prompt='샛굴 봉쇄 · 1회 ('+Math.ceil(cut.left)+'초)';
      if(seal.text.text!==prompt)seal.set(prompt);
    }
    change.setPosition(866,casting?255:sc.inRally?245:235).setVisible(!ready&&!!(warning||shortCut||sealed));
    if(sealed){
      fitLine(change.setText('잠복 해제! 지금 공격해요!').setColor(gold),314);
    }else if(shortCut){
      change.setText(cut?.reason||side.name+' · 옆에서 협공!').setColor(teal);
      fitLine(change,314);
    }
    if(warning&&!sealed){
      change.setText(f.ground.future.title+'  '+Math.ceil(f.ground.until-t)+'초').setColor(f.ground.warn===2?'#ff997f':'#ffe3a0');
      fitLine(change,314);
    }
    const below=!!(s.bossWarn||casting);
    const msg=w?(below?'':w.name+'!  ')+w.lanes.map(i=>LANES[i]).join('·')+' 방어  '+Math.ceil(w.at-t)+'초':
      m.warn!=null?mapText(m)+'  '+Math.ceil(m.warn)+'초':
      f.message?.until>t?(f.message.whole?'':LANES[f.message.i]+'  ')+f.message.text:
      f.join?LANES[f.join.i]+' 한타!':t<3.4?mapText(m)+' · '+m.tip:'';
    const visible=!!msg&&!sc.tut?.wait&&!sc.lessonHold&&(critical||!below&&!sc.inRally&&!sealed&&!sc.stageFx?.busy);
    note.setText(msg).setColor(critical?red:gold).setVisible(!!visible);
    if(visible){
      note.setPosition(below?504:665,below?255:139);
      note.setDepth(critical?2790:1794);
      note.setBackgroundColor(critical?'#301524':null);
      fitLine(note,below?352:672);
    }
    g.clear();ink.clear();
    const queues=drawPaths(ink,s);
    mini(!sc.tut?.wait&&!sc.lessonHold&&!sc.cinema.shot&&!sc.detailHold,queues);
    queue.setVisible(!!queues.length&&!sc.lessonHold&&!sc.tut?.wait&&!w&&!s.bossWarn);
    if(queue.visible)fitLine(queue.setText(queueLabel(queues)),538);
    for (const r of f.rows) {
      const i=r.i,y=ys[i],p=r.pressure;
      const alert=w?.lanes.includes(i) || m.i===i&&m.warn!=null;
      const color=alert?0xff6559:f.join?.i===i?0xffd367:p<-.18?0xf09aa7:0x6fe7d0;
      const waiting=queues.some(q=>q.at===i);
      const sub=m.closed===i?'통제':f.ground.warn&&f.ground.future.closed===i?'곧 닫힘':alert?'주의':waiting?'다리 대기':f.order?.i===i?ORDERS[f.order.id][0]:f.join?.i===i?'한타':verdict(r);
      const {txt,hit}=tags[i];
      const busy=sc.liveMeter?.shown&&sc.liveMeter?.rect && y<sc.liveMeter.rect.y+sc.liveMeter.rect.h+32;
      txt.setVisible(!busy);
      hit.setVisible(!busy);
      if (!busy) {
        hit.setInteractive();
        g.fillStyle(0x18162f,.89).fillRoundedRect(9,y-29,144,57,13);
        g.lineStyle(2,color,.9).strokeRoundedRect(9,y-29,144,57,13);
        g.fillStyle(0x585a76,1).fillRoundedRect(23,y+13,116,6,3);
        g.fillStyle(color,1).fillRect(Math.min(81,81+p*58),y+13,Math.abs(p)*58+1,6);
        g.fillStyle(0xffffff,.9).fillRect(80,y+10,2,12);
        fitLine(txt.setText(LANES[i]+' '+sub).setColor(alert?red:ivory),131);
      } else hit.disableInteractive();
      if (alert) {
        const pts=Array.from({length:59},(_,j)=>({x:170+j*16,y:y+18+bend(s.stage.id,i,170+j*16)}));
        ink.lineStyle(48,0xff5241,.16+.05*Math.sin(t*9)).strokePoints(pts);
        ink.lineStyle(3,0xff8d53,.85).strokePoints(pts.map(a=>({x:a.x,y:a.y+22})));
      }
      if (!(r.allies+r.foes)||m.closed===i) continue;
      const x=640+(sc.lineShift??0)+r.shift, base=y+39+bend(s.stage.id,i,x), sign=p<0?-1:1;
      ink.fillStyle(0x101125,.57).fillEllipse(x,base,36,9);
      ink.lineStyle(3,0xffecb7,.86).lineBetween(x,base,x,base-27);
      ink.fillStyle(color,.96).fillTriangle(x,base-27,x+sign*24,base-20,x,base-12);
    }
  };
}

// 첫 안내보다 우선하지 않는다. 지휘를 하지 않아도, 별도의 확인 없이 계속 진행한다.
export function rallyChoice(sc) {
  // 양쪽 위 체력 창 사이에 맞춤
  const [L,R]=sc.hpFrames?sc.roleActs.frame.gap():[322,1021],W=R-L,tw=sc.hpFrames?Math.round(W*.27):194,bw=sc.hpFrames?(W-tw-48)/2:234,tx=L+(sc.hpFrames?14+tw/2:104);
  sc.rallyBox=[(L+R)/2,163,W+3,104];
  const plate=sc.add.graphics().setDepth(1813);
  const title=sc.add.text(tx,149,'',style(29,gold,{fontStyle:'bold'})).setOrigin(.5).setDepth(1814);
  const hint=sc.add.text(tx,180,'지휘 1회 사용',style(22,light)).setOrigin(.5).setDepth(1814); fitLine(hint,tw);
  let old, offered=false, pick, remaining=0;
  const actions=[0,1].map(j=>button(sc,sc.hpFrames?R-10-bw/2-(1-j)*(bw+12):650+j*249,161,bw,77,'',()=>{
    if (!pick||sc.state.fronts!==old||sc.state.phase!=='fight') return;
    const {i,id}=pick.choices[j];
    const res=commandLane(sc.state,sc.D,i,id);
    hide();
    if (res.ok) {
      sc.cmdArmed=false;
      sc.toast(LANES[i]+' · '+ORDERS[id][0],gold);
    } else sc.toast('전황이 바뀌었어요. 지휘 횟수는 그대로예요');
  },{depth:1815,variant:j?'ghost':'jade',size:sc.hpFrames?(sc.phone?25:28):31}));
  function hide() {
    pick=null;sc.inRally=false;
    title.setVisible(false); hint.setVisible(false); plate.clear();
    for(const b of actions)b.setVisible(false);
  }
  sc.dismissRally=hide;
  hide();
  return dt=>{
    const s=sc.state,f=s.fronts;
    if (f!==old) {hide();old=f;offered=false;}
    if (!f || s.phase!=='fight' || s.duel || sc.live || sc.tut || sc.opening || sc.lessonHold ||
        sc.detailHold || sc.cmdArmed || s.bossWarn || f.warning || f.map.warn!=null || f.order ||
        s.enemies.some(e=>e.hp>0&&e.raid?.cast) ||
        s.time<(s.cmdAt??-99)+gcfg(sc.D).command.cd || commandLeft(s,sc.D)<=0) {
      if (pick) hide();
      return 1;
    }
    if(pick?.sidePhase!=null&&(pick.sidePhase!==f.ground.n||f.ground.warn)){hide();return 1;}
    if (!offered && dt>0) {
      pick=turningPoint(s,styleOf);
      if (pick) {
        offered=true;sc.inRally=true;
        remaining=3.4;
        fitLine(title.setText(pick.title).setVisible(true),tw);
        hint.setVisible(true);
        actions.forEach((b,j)=>b.set(pick.choices[j].label).setVisible(true));
      }
    }
    if (!pick) return 1;
    remaining-=dt;
    if (remaining<=0) {hide();return 1;}
    plate.clear().fillStyle(0x16162e,.95).fillRoundedRect(L,114,W,98,20);
    plate.fillStyle(0x81f9cd).fillRoundedRect(L+17,204,(W-35)*remaining/3.4,4,2);
    return Math.min(1,.76/sc.speed);
  };
}
