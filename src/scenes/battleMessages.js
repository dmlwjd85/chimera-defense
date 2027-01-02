import { bodyPxOf } from '../logic/gait.js';

// 전투 화면 좌표(1280×720). 경고 → 지휘·전황 → 말풍선 순으로 한 프레임의 자리를 정한다.
export const box = (x,y,w,h) => ({x,y,x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2});
export const overlaps = (a,b,gap=4) =>
  a.x0<b.x1+gap && a.x1>b.x0-gap && a.y0<b.y1+gap && a.y1>b.y0-gap;
const fits = (area,busy) => !busy.some(b=>overlaps(area,b));
const bounds = o => box(o.x,o.y,o.displayWidth,o.displayHeight);
const active = o => o?.active && o.visible && o.alpha>0;

// 얼굴과 몸통, 탭해야 하는 적·아군을 비운다. 이펙트와 그림자를 포함하는 getBounds는 쓰지 않는다.
function protectUnits(sc,busy){
  for(const views of [sc.uViews,sc.eViews]){
    if(!views)continue;
    for(const v of views.values()){
      if(!active(v.c)||v.c.alpha<.3||v.onBench||v.dying)continue;
      const boss=v.eRef?.boss;
      const h=Math.max(boss?102:58,Math.min(boss?174:sc.big>1?176:112,bodyPxOf(v)));
      busy.push(box(v.c.x,v.c.y+23-h/2,Math.max(boss?106:54,h*.83),h));
    }
  }
}

// 지휘창·미터·윗길이 모두 붐비면 남은 가로 공간까지 확인한다.
// 빈 구간의 시작점은 화면의 왼쪽 끝이거나 이미 차지한 판의 오른쪽 끝이다.
function freeStrip(busy,w,h,preferred){
  for(const y of [245,158,195,270,571]){
    if(y-h/2<110||y+h/2>600)continue;
    const left=12+w/2,right=1268-w/2;
    let best=null;
    for(const b of [null,...busy]){
      const x=b?b.x1+6+w/2:left;
      if(x<left||x>right||!fits(box(x,y,w,h),busy))continue;
      if(best==null||Math.abs(x-preferred)<Math.abs(best-preferred))best=x;
    }
    if(best!=null)return [best,y];
  }
  return null;
}

// 한 번 고른 자리는 비어 있는 동안 유지해 글자가 튀지 않게 한다.
function dock(o,busy,spots,search=false){
  const w=o.displayWidth,h=o.displayHeight;
  const free=([x,y])=>fits(box(x,y,w,h),busy);
  const previous=spots[o.battleSlot];
  const i=previous&&free(previous)?o.battleSlot:spots.findIndex(free);
  let pos=spots[i];
  if(!pos&&search){
    const last=o.extraSpot;
    pos=last&&last[0]+w/2<=1268&&last[0]-w/2>=12&&free(last)?last:freeStrip(busy,w,h,spots[0][0]);
  }
  if(!pos)return false;
  o.extraSpot=i<0?pos:null;
  o.battleSlot=i;
  o.setPosition(...pos);
  busy.push(bounds(o));return true;
}

// 연속 공격 수는 미니맵이 오른쪽으로 옮겨지면 안쪽에 표시한다.
function combo(sc,busy){
  const n=sc.comboT,sub=sc.comboS;
  if(!n?.active||n.alpha<=0)return;
  const x=sc.minimapRect?.x0>640?sc.minimapRect.x0-10:1240;
  const w=Math.max(n.width*1.35,sub.width);
  const r=box(x-w/2,156,w,90);
  const show=fits(r,busy);
  n.setPosition(x,142).setVisible(show);
  sub.setPosition(x,185).setVisible(show);
  if(show)busy.push(r);
}

// 고정 안내와 말풍선부터 배치한 뒤 짧은 전투 효과 문구를 처리한다.
// 상승 애니메이션과 자리 보정은 분리해서 프레임마다 위치가 누적되지 않게 한다.
export function captionRise(sc,t,rise){
  if(!sc.mid||sc.state?.phase!=='fight')return {y:t.y-rise};
  (sc.combatCaptions??=[]).push({t,x:t.x,y:t.y});
  t.floatRise=0;
  return {floatRise:rise};
}

const captionSlots=[[0,0],[0,-48],[-58,0],[58,0],[0,-92],[-64,-48],[64,-48]];
export function layoutCaptions(sc,busy){
  if(!sc.combatCaptions?.length)return;
  sc.combatCaptions=sc.combatCaptions.filter(item=>item.t.active);
  for(const item of sc.combatCaptions){
    const {t,x,y}=item;
    if(t.alpha<=0)continue;
    const sin=Math.abs(Math.sin(t.rotation||0));
    const w=t.displayWidth+t.displayHeight*sin+6,h=t.displayHeight+t.displayWidth*sin+6;
    const cy=y-t.floatRise;
    const slot=i=>{
      const [dx,dy]=captionSlots[i];
      const r=box(Math.max(w/2+12,Math.min(1268-w/2,x+dx)),cy+dy,w,h);
      return r.y0>=109&&r.y1<601&&fits(r,busy)?r:null;
    };
    let r=item.slot==null?null:slot(item.slot);
    if(!r&&t.alpha>.45)for(let i=0;i<captionSlots.length;i++){
      r=slot(i);if(r){item.slot=i;break;}
    }
    t.setVisible(!!r);
    if(r){t.setPosition(r.x,r.y);busy.push(r);}
  }
}

export function urgent(sc) {
  const s=sc.state,f=s?.fronts;
  return !!(s?.bossWarn||f?.warning||f?.map?.warn!=null||f?.ground?.warn||
    sc.raidFx?.castRects?.length||sc.hantaStage?.word?.active||sc.inRally||sc.laneMessages?.seal?.zone?.visible);
}

// 각 표시가 자기 수명만큼만 자리를 사용한다. 알림보다 먼저 나타난 대사도 매 프레임 다시 검사한다.
export function reserveHud(sc) {
  const busy=[];
  const lane=sc.laneMessages;
  const warning=urgent(sc),lesson=sc.combatLesson;
  const showLesson=!!lesson&&(!warning||sc.lessonHold);
  if(lesson){
    for(const o of lesson.objs)o.setVisible(showLesson);
    if(showLesson)busy.push(box(lesson.x,lesson.y,lesson.w,lesson.h));
  }
  const danger=warning||showLesson;
  const meter=sc.liveMeter?.shown&&sc.liveMeter.rect;
  if(meter)busy.push(box(meter.x+meter.w/2,meter.y+meter.h/2,meter.w,meter.h));
  if(sc.minimapRect)busy.push(sc.minimapRect);
  for(const r of sc.roleActs?.frame.rects??[])if(r)busy.push(r);      // 두 체력 창(왼쪽 우리 · 오른쪽 적)
  for(const hit of lane?.tags??[])if(hit.visible)busy.push(bounds(hit));
  for(const b of sc.ultBtns??[])busy.push(box(b.x,b.y,2*b.r,2*b.r));
  for(const p of sc.hantaStage?.pills??[])if(active(p.tx))busy.push(box(p.x,p.tx.y,sc.hantaStage.W,sc.hantaStage.H));
  for(const b of sc.clashBars??[])busy.push(box(b.x,b.y,2*(b.hw??80),2*(b.hh??34)));
  for(const r of sc.raidFx?.castRects??[])busy.push(box(r.x+r.w/2,r.y+r.h/2,r.w+12,r.h+12));
  if(sc.state?.bossWarn)busy.push(box(565,161,560,86));
  for(const r of sc.relay?.rects()??[])busy.push(Object.assign(box(...r),{soft:!!r[4]}));      // 이어치기: 머리 위 표와 반응 이름. soft = 필살기 띠는 위에 떠도 됨(표는 다시 보임)
  if(sc.inRally)busy.push(box(...(sc.rallyBox??[670,163,702,104])));
  if(lane?.seal?.zone?.visible)busy.push(bounds(lane.seal.zone));
  protectUnits(sc,busy);
  const banner=sc.fx?._banner,cut=sc.fx?.cutBand;
  for(const o of banner??[])if(o.active)o.setVisible(!danger);
  if(cut?.active)cut.setVisible(!danger);
  const announcing=!!(banner?.some(o=>o?.active)||cut?.active);
  if(!danger&&announcing)busy.push(box(667,162,686,96));
  // 유물 점령 배너의 윗줄과 전선 아래의 작전 안내가 같은 높이에 온다.
  // 경고나 점령 효과를 우선하고, 남은 시간은 원래 전투 시계로 계속 센다.
  for(const t of [sc.fightHud?.word,sc.hantaStage?.signs?.status]){
    if(!active(t))continue;
    if(danger||announcing)t.setVisible(false);
    else busy.push(bounds(t));
  }

  const important=sc.state?.fronts?.warning||sc.state?.fronts?.map?.warn!=null;
  const word=sc.hantaStage?.word;
  if(word?.active){
    const under=!!(sc.state?.bossWarn||sc.raidFx?.castRects?.length);
    word.setScale(Math.min(1,672/word.width,70/word.height)*word.pulse);
    const y=under?263:159;
    word.setVisible(dock(word,busy,[[665,y],[665,under?264:201],[479,y],[850,y]],true));
  }
  if(important&&active(lane?.note)){
    const n=lane.note;
    if(!dock(n,busy,[[n.x,n.y],[504,243],[504,194],[665,139]],true))busy.push(bounds(n));
  }
  if(active(lane?.change)){
    const t=lane.change;
    if(!dock(t,busy,[[866,t.y],[866,192],[504,t.y],[665,139],[504,190],[665,245]],true))busy.push(bounds(t));
  }
  if(active(lane?.queue))lane.queue.setVisible(dock(lane.queue,busy,[[640,573],[407,573],[856,573],[667,193]]));
  const enr=sc.raidFx?.labels?.get('enr');
  if(enr?.active)enr.setVisible(dock(enr,busy,[[640,197],[456,139],[864,140],[457,235]]));

  // 위치가 같은 알림은 겹쳐 쌓지 않는다. 가려진 동안에도 타이머는 흘러간다.
  function optional(o,allowed){
    if(!o?.active||o.alpha<=0)return;
    const r=bounds(o);
    const show=allowed&&fits(r,busy);
    o.setVisible(show);
    if(show)busy.push(r);
  }
  const calm=!danger&&!sc.stageFx?.busy;
  optional(sc.toastT,calm);
  optional(sc.battleTicker,calm);
  if(!important&&active(lane?.note))optional(lane.note,!showLesson);
  if(!danger)combo(sc,busy);
  else if(sc.comboT?.active){sc.comboT.setVisible(false);sc.comboS.setVisible(false);}
  return busy;
}

// 한 동물은 다음 대사를 시작할 때 앞 대사를 끝낸다. 예약된 응답의 시작 시각은 그대로 둔다.
export function scheduleCall(calls,next) {
  for(const c of calls){
    if(c.v!==next.v)continue;
    if(c.start<=next.start)c.end=Math.min(c.end,next.start);
    else next.end=Math.min(next.end,c.start);
  }
  calls.push(next);
}

// 기술 외침은 나타날 때 가까운 빈 줄을 고른다. 한 번 보인 뒤에는 발동자와 멀어지지 않는다.
export function layoutShout(slot,busy){
  const {bubble:o,w,h}=slot;
  if(!o?.active)return;
  const width=w*1.35+16,height=h*1.35+36;
  const top=(y,x=o.x)=>box(x,y+6,width,height);
  const hard=slot.wide?busy.filter(b=>!b.soft):busy;      // 스킬 이름은 이어치기 표(곧 다시 보임) 위에는 떠도 됨
  const free=r=>r.x0>=4&&r.x1<=1276&&r.y0>=109&&r.y1<=600&&fits(r,hard);
  if(!slot.placed){
    // 스킬 이름(wide)은 머리 위가 막히면 제 뒤쪽 옆자리와 발밑까지 찾아봄: 꼭 읽혀야 하는 말
    const spots=[0,46,86].map(lift=>[0,lift]);
    if(slot.wide)for(const dx of [-70,-130,-195,70,130,195])for(const lift of [0,40,80,-60,-170])spots.push([dx,lift]);
    for(const [dx,lift] of spots){
      const x=dx?slot.x+dx:o.x;
      if(!free(top(slot.y-lift,x)))continue;
      if(dx)o.setX(x);
      o.setY(slot.y-lift);
      slot.placed=true;
      break;
    }
  }
  const r=top(o.y);
  const show=!!slot.placed&&free(r);
  o.setVisible(show);
  if(show)busy.push(r);
}

// 동물과 연결이 끊기지 않는 가까운 자리만 사용한다. 빈자리가 없으면 다음 프레임에 다시 본다.
export function nearSpeaker(x,y,width,busy,badge=false) {
  const h=badge?34:54;
  const offsets=badge?[0,-39,39,-73,73]:[0,-28,28,-52,52];
  for(const dy of badge?[0,-50]:[0,-59]){
    const cy=y+dy;
    if(cy-h/2<110||cy+h/2>600)continue;
    for(const dx of offsets){
      const cx=Math.min(1268-width/2,Math.max(12+width/2,x+dx));
      const r=box(cx,cy,width,h);
      if(fits(r,busy))return r;
    }
  }
  return null;
}

// 늦게 온 필살기 결과가 잡담으로 꽉 찬 대기열 뒤에서 사라지지 않게 한다.
export const priority = kind => kind==='ultResult'?4:kind==='notice'?3:
  kind?.startsWith('ultTitle')?2:kind==='guide'?1:0;
export function enqueue(wait,item,now) {
  if(item.expire<=now)return;
  for(let i=wait.length-1;i>=0;i--)if(wait[i].expire<=now)wait.splice(i,1);
  wait.push(item);
  wait.sort((a,b)=>priority(b.kind)-priority(a.kind));
  if(wait.length>3)wait.length=3;
}

// 높은 우선순위부터 검사하므로 새 경고가 켜진 프레임에도 기존 대사가 앞을 가리지 않는다.
export function layoutPanels(live,hud,now,quiet){
  const occupied=hud.slice();
  for(const l of live){
    const hide=(quiet&&priority(l.kind)<2)||!fits(l.rect,priority(l.kind)===2?occupied.filter(b=>!b.soft):occupied);
    // 가려진 대사가 수명을 거의 다 썼으면 다시 깜빡이지 않는다.
    l.hidden=hide||!!(l.hidden&&l.until-now<450);
    for(const o of l.objs)if(o.active)o.setVisible(!l.hidden);
    if(!l.hidden)occupied.push(l.rect);
  }
}
