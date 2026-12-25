// 전투 화면 좌표(1280×720). 경고 → 지휘·전황 → 말풍선 순으로 한 프레임의 자리를 정한다.
export const box = (x,y,w,h) => ({x,y,x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2});
export const overlaps = (a,b,gap=4) =>
  a.x0<b.x1+gap && a.x1>b.x0-gap && a.y0<b.y1+gap && a.y1>b.y0-gap;
const fits = (area,busy) => !busy.some(b=>overlaps(area,b));
const bounds = o => box(o.x,o.y,o.displayWidth,o.displayHeight);
const active = o => o?.active && o.visible && o.alpha>0;

export function urgent(sc) {
  const s=sc.state,f=s?.fronts;
  return !!(s?.bossWarn||f?.warning||f?.map?.warn!=null||f?.ground?.warn||
    sc.raidFx?.castRects?.length||sc.inRally||sc.laneMessages?.seal?.zone?.visible);
}

// 각 표시가 자기 수명만큼만 자리를 사용한다. 알림보다 먼저 나타난 대사도 매 프레임 다시 검사한다.
export function reserveHud(sc) {
  const busy=[];
  const lane=sc.laneMessages;
  const danger=urgent(sc);
  const meter=sc.liveMeter?.shown&&sc.liveMeter.rect;
  if(meter)busy.push(box(meter.x+meter.w/2,meter.y+meter.h/2,meter.w,meter.h));
  if(sc.minimapRect)busy.push(sc.minimapRect);
  for(const b of sc.clashBars??[])busy.push(box(b.x,b.y,2*(b.hw??80),2*(b.hh??34)));
  for(const r of sc.raidFx?.castRects??[])busy.push(box(r.x+r.w/2,r.y+r.h/2,r.w+12,r.h+12));
  if(sc.state?.bossWarn)busy.push(box(565,161,560,86));
  if(sc.inRally)busy.push(box(659,163,731,104));
  if(lane?.seal?.zone?.visible)busy.push(bounds(lane.seal.zone));
  if(active(lane?.change))busy.push(bounds(lane.change));
  if(active(lane?.queue))busy.push(bounds(lane.queue));
  const important=sc.state?.fronts?.warning||sc.state?.fronts?.map?.warn!=null;
  if(important&&active(lane?.note))busy.push(bounds(lane.note));

  const banner=sc.fx?._banner,cut=sc.fx?.cutBand;
  for(const o of banner??[])if(o.active)o.setVisible(!danger);
  if(cut?.active)cut.setVisible(!danger);
  if(!danger&&(banner||cut?.active))busy.push(box(640,191,1280,170));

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
  if(!important&&active(lane?.note))optional(lane.note,true);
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

// 동물과 연결이 끊기지 않는 가까운 자리만 사용한다. 빈자리가 없으면 다음 프레임에 다시 본다.
export function nearSpeaker(x,y,width,busy,badge=false) {
  const h=badge?34:54;
  const offsets=badge?[0,-39,39,-73,73]:[0,-28,28];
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
    const hide=(quiet&&priority(l.kind)<2)||!fits(l.rect,occupied);
    // 가려진 대사가 수명을 거의 다 썼으면 다시 깜빡이지 않는다.
    l.hidden=hide||!!(l.hidden&&l.until-now<450);
    for(const o of l.objs)if(o.active)o.setVisible(!l.hidden);
    if(!l.hidden)occupied.push(l.rect);
  }
}
