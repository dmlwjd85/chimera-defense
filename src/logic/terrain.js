// 지형의 좌표는 발밑 기준. 가운데 길은 i=1. 두 골짜기는 각각 i=0,1이다.
// 바깥쪽 두 통로는 항상 남겨 두고 안쪽 통로와 길목만 바뀐다.
import { newTactics } from './tacticReport.js';
import { bend } from './routes.js';
import { laneFeet } from './battlefield.js';
import { post, key, home, has } from './lineup.js';
import { reachOf, foeReach, reachPx } from './reach.js';

// 한 단계의 시간, 골짜기 종류, 두 골짜기의 지름길 x, 바뀌는 길목, 특수 상황
const STAGES = {
  'forest-1': [6,'brush',[
    ['숲길 진입',540,748],['수풀 샛길 개방',640,640],['수풀에 숨어요',756,526,null,'mist']]],
  'forest-2': [8,'water',[
    ['여울을 건너요',584,738],['윗길 침수',0,576,0],['물이 빠져요',713,0]]],
  'forest-3': [7,'rock',[
    ['바위 뒤 엄폐',452,820],['바위 틈 사격',640,640],['능선 우회',814,470]]],
  'stage-4': [6,'sand',[
    ['직선 돌진',610,670],['모래바람',0,810,null,'gust'],['바람 뒤 역습',460,540]]],
  'stage-5': [7,'ice',[
    ['얼음길 분산',580,728],['아랫길 균열',714,0,2],['얼음다리 생성',650,568]]],
  'stage-6': [6,'chasm',[
    ['벼랑길 진입',488,790],['돌풍 · 비행 우회',0,0,null,'gust'],['번개 뒤 합류',644,644]]],
  'stage-7': [6,'lava',[
    ['식은 돌길',760,506],['용암 분출',0,0,0,'fire'],['용암이 굳어요',588,698]]],
  'stage-8': [7,'bog',[
    ['안개 속 매복',730,492,null,'mist'],['안개가 걷혀요',574,670],['다시 짙은 안개',0,770,null,'mist']]],
  'stage-9': [7,'grave',[
    ['묘비 뒤 엄폐',486,795],['묘비 사이 통로',720,536],['퇴로 방어',0,620]]],
  'stage-10': [6,'void',[
    ['윗 관문 개방',612,0],['아랫 관문 개방',0,685],['두 관문 연결',746,534]]],
  'stage-11': [7,'wall',[
    ['좁은 굴 진입',0,0],['윗 샛굴 개방',570,0],['아랫 샛굴 개방',0,716]]],
  'stage-12': [6,'crystal',[
    ['맥동 대기',0,0],['윗길 횡단',650,0],['아랫길 횡단',0,624]]],
  'stage-13': [7,'rift',[
    ['섬으로 분산',0,0,1],['가운데 다리 연결',632,664],['섬 재분리',476,794,1]]]
};
const cap=(v,l,h)=>Math.min(h,Math.max(l,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const feet=(g,i,x)=>g.ys[i]+bend(g.id,i,x);
export const ROAD=22;
const SIDE=[362,918];
// 중앙이 끊겨도 각 둑에서 두 곳 중 하나를 선택할 수 있다. 가운데 임시 다리와 겹치지 않게 둔다.
const RIFT_BANKS=[362,548,732,918];
export const permanentGate=(g,x)=>(g.type==='rift'?RIFT_BANKS:SIDE).includes(x);
const GAP=58;
const SOLID=new Set(['rock','wall','grave','crystal']);
export const airborne=x=>!!(x?.flying||x?.stats?.flyer||has(x,'eagle')||has(x,'crow'));
export const canFly=(g,x)=>airborne(x)&&!['gust','fire'].includes(g.effect);
export const highWall=g=>g.type==='wall'||g.type==='crystal';
// 열기둥과 돌풍 예고 뒤에는 새 직항을 시작하지 않는다. 이미 이륙했다면 착지를 마친다.
export const canSoar=(g,x,t=0)=>canFly(g,x)&&!highWall(g)&&
  !(groundWarning(g,t)&&['fire','gust'].includes(g.future.effect));
export const narrow=g=>['water','ice','wall','rift','lava','chasm','crystal'].includes(g.type);
export function groundAt(id,t=0,bf) {
  const [span,type,steps]=STAGES[id]??STAGES['forest-1'];
  const n=Math.floor((t+1e-7)/span), idx=n%steps.length;
  const [title,a,b,closed=null,effect=null]=steps[idx], next=steps[(idx+1)%steps.length];
  return {id,type,idx,n,span,until:(n+1)*span,title,closed,effect,ys:laneFeet(bf,id),
    gates:[a,b].map(v=>type==='rift'?(v?[...RIFT_BANKS,v].sort((l,r)=>l-r):[...RIFT_BANKS]):
      v?[SIDE[0],v,SIDE[1]]:[...SIDE]),
    future:{title:next[0],gates:next.slice(1,3),closed:next[3]??null,effect:next[4]??null}};
}
export function groundTip(g) {
  if(g.effect==='gust')return '돌풍이 불면 비행도 통로를 이용해요';
  if(g.effect==='fire')return '열기둥이 사격과 비행을 막아요';
  if(g.effect==='mist')return '가까이 가거나 비행으로 정찰해요';
  if(SOLID.has(g.type))return '길 사이 바위는 직선 사격과 치료를 막아요 · 곡사는 통과';
  if(g.type==='lava')return '용암이 식을 때 건너고 분출 전에 빠져요';
  if(g.type==='brush')return '수풀 통로로 돌아가면 뒷줄을 노릴 수 있어요';
  return '지상은 다리로 · 비행은 직행 · 좁은 다리는 한 번에 한 마리';
}
export function groundWarning(g,t) {
  const left=g.until-t;
  return left<=1?2:left<=2.5?1:0;
}
export function onRoad(g,i,x) {
  return i!==g.closed || Math.abs(x-640)>=GAP;
}
function across(g,i,x,to) {
  return i!==g.closed || Math.max(x,to)<=640-GAP || Math.min(x,to)>=640+GAP;
}
export function gateAt(g,j,x) {
  return g.gates[j].some(v=>Math.abs(v-x)<=19);
}
export function walkable(g,x,y) {
  for(let i=0;i<3;i++){
    const dy=y-feet(g,i,x);
    if(Math.abs(dy)<=ROAD && onRoad(g,i,x))return true;
    if(i<2&&dy>0&&y<feet(g,i+1,x)&&gateAt(g,i,x))return true;
  }
  return false;
}
// 곡사는 엄폐물만 넘고 안개 속 보이지 않는 표적은 고를 수 없다.
export function sight(g,a,b,arc=false) {
  if((arc&&g.effect!=='fire')||(!SOLID.has(g.type)&&g.effect!=='fire'&&g.effect!=='gust'))return true;
  const n=Math.max(1,Math.ceil(distance(a,b)/5));
  for(let k=1;k<n;k++){
    const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n;
    if(g.effect==='fire' && Math.abs(x-640)<GAP && y<feet(g,0,x)+ROAD)return false;
    for(let j=0;j<2;j++){
      if(y>feet(g,j,x)+ROAD&&y<feet(g,j+1,x)-ROAD&&!gateAt(g,j,x))return false;
    }
  }
  return true;
}
export function visible(s,source,target) {
  const g=s.fronts?.ground,a=post(s,source),b=post(s,target);
  if(g?.effect!=='mist'||!a||!b||target.boss||distance(a,b)<190)return true;
  const friends=source.uid!=null?s.field:s.enemies;
  return friends.some(x=>{
    const p=post(s,x);
    return x.hp>0&&!x.down&&!x.resting&&p&&!p.missing&&distance(p,b)<(canFly(g,x)?390:190);
  });
}
export function clearLine(s,source,target,arc=false) {
  if(!s.fronts?.ground||!source||!target||source===target)return true;
  const a=post(s,source),b=post(s,target);
  return !a||!b||sight(s.fronts.ground,a,b,arc);
}

export function initGround(s,data) {
  const f=s.fronts;
  f.ground=groundAt(s.stage.id,0,data.battlefield);
  f.traffic={};
  f.tactics=newTactics();
  f.map.closed=f.ground.closed;
  f.report.detours=0; f.report.blocked=0; f.report.waited=0;
}
function spanKey(j,x){return j+':'+x}
const dir=x=>x.uid!=null?1:-1;
export function placeOnGround(s,x) {
  const f=s.fronts,p=f.posts[key(x)]??={at:home(x),to:null,free:0};
  if(p.x!=null)return p;
  const g=f.ground;
  p.range=reachPx(x.uid!=null?reachOf(x,s.dataRef):foeReach(x,s.dataRef),s.dataRef);
  p.ranged=x.uid!=null?x.stats.range>1:!!x.ranged;
  p.x=640-dir(x)*(p.ranged?cap(p.range-96,100,226):78);
  if(!onRoad(g,p.at,p.x))p.x=640-dir(x)*(GAP+14);
  p.y=feet(g,p.at,p.x);
  return p;
}
// 다리가 비는 시각을 추정한다. 이미 건너는 동물과 나보다 먼저 입구에 닿을 동물을
// 양쪽에서 모두 세되, 아직 다리에 진입하지 않은 동물이 통행권을 선점하지는 않는다.
function crossingDelay(f,p,token,gx,climb,eta){
  const g=f.ground;
  let free=0;
  const ahead=[];
  for(const q of Object.values(f.posts)){
    if(q===p||q.missing||q.to==null)continue;
    const rate=q.rate||238;
    if(q.bridge?.token===token){
      free=Math.abs(feet(g,q.bridge.to,gx)-q.y)/rate;
    }else if(!q.bridge&&q.legs?.[0]?.token===token){
      const at=Math.abs(gx-q.x)/rate;
      if(at<=eta+.04)ahead.push({at,span:climb/rate});
    }
  }
  for(const q of ahead.sort((a,b)=>a.at-b.at))free=Math.max(free,q.at)+q.span;
  return Math.max(0,free-eta);
}

// 길을 한 개 또는 두 개 건널 때 가능한 통로 조합을 모두 비교. 수직 통로 대기와
// 곧 잠기는 여울까지 반영한다. 길마다 성문 가까운 두 통로는 항상 남는다.
export function route(s,x,to,alternate=false,rate=post(s,x)?.rate||238) {
  const f=s.fronts,g=f?.ground,p=post(s,x);
  if(!g||!p||to===g.closed||to<0||to>2)return null;
  if(to===p.at)return [];
  if(canSoar(g,x,s.encTime))return [{to,x:cap(p.x,255,1025),air:true}];
  const step=Math.sign(to-p.at);
  const rift=g.type==='rift';
  let shortest=Infinity,best=null,direct=Infinity,preferred=null;
  function visit(i,px,cost,legs,bare=0){
    if(i===to){
      const exit=Math.abs(px-(640-dir(x)*80+f.rows[i].shift))*(rift?.15:.42);
      const total=cost+exit;
      if(rift&&bare+exit<direct){direct=bare+exit;preferred=legs;}
      if(total<shortest){best=legs;shortest=total}
      return;
    }
    const j=Math.min(i,i+step);
    for(const gx of g.gates[j]){
      if(!across(g,i,px,gx)||!onRoad(g,i+step,gx))continue;
      const token=spanKey(j,gx),queue=f.traffic[token];
      const climb=feet(g,j+1,gx)-feet(g,j,gx), run=Math.abs(gx-px);
      const closing=!permanentGate(g,gx)&&g.future.gates[j]!==gx;
      if(alternate&&(queue||(!legs.length&&token===p.legs?.[0]?.token)||
        (closing&&s.encTime+(cost+run+climb)/rate>=g.until)))continue;
      const delay=rift?crossingDelay(f,p,token,gx,climb,(cost+run)/rate)*rate:
        queue&&queue!==key(x)?165:0;
      if(rift&&alternate&&delay>0)continue;
      if(rift&&closing&&s.encTime+(cost+run+climb+delay)/rate>=g.until-.05)continue;
      const risk=closing&&groundWarning(g,s.encTime)?530:0;
      const base=run+climb+risk;
      const score=cost+base+delay;
      if(rift||score<shortest)visit(i+step,gx,score,[...legs,{to:i+step,x:gx,token,j}],bare+base);
    }
  }
  visit(p.at,p.x,0,[]);
  if(rift&&best&&!alternate&&preferred) {
    for(let k=0;k<best.length;k++)if(best[k].token!==preferred[k].token)best[k].divert=true;
  }
  return best;
}
// 현재 다리와 이미 점유된 다리를 제외하고, 목적지까지 안전하게 연결되는 길만 보여 준다.
export function queueInfo(s) {
  const f=s.fronts;
  if(!f?.ground||!narrow(f.ground))return [];
  const bridges=new Map();
  for(const x of s.field){
    const p=post(s,x),leg=p?.legs?.[0];
    if(!p?.waiting||p.missing||!leg?.token||!f.traffic[leg.token]||x.hp<=0||x.down||x.resting)continue;
    let q=bridges.get(leg.token);
    if(!q){
      const alt=route(s,x,p.to,true)?.[0];
      q={j:leg.j,x:leg.x,at:p.at,alt:alt?.x??null,units:[]};
      bridges.set(leg.token,q);
    }
    q.units.push(x.uid);
  }
  return [...bridges.values()];
}
export function beginTrip(s,x,to,rate) {
  const p=post(s,x);
  if(p.bridge||p.at===to)return false;
  const legs=route(s,x,to,false,rate);
  if(!legs?.length)return false;
  p.waiting=false;
  p.to=to;p.legs=legs;p.start=s.encTime;p.rate=rate;
  p.end=p.start+legs.length*.8;
  if(!legs[0].air)s.fronts.report.detours++;
  return true;
}
export function haltTrip(s,x) {
  const p=post(s,x);
  if(!p)return;
  // 다리 한가운데서 다른 지시가 들어와도 물 위에서 방향을 바꾸지 않는다.
  if(p.bridge){p.to=p.bridge.to;p.legs=[p.bridge];return}
  p.to=null;p.legs=null;p.waiting=false;
}
function release(f,p){
  if(p.bridge?.token)delete f.traffic[p.bridge.token];
  p.bridge=null;
}
function weather(s,g,us,es){
  const f=s.fronts;
  const next=groundAt(g.id,s.encTime,s.dataRef?.battlefield);
  f.ground=next;
  f.map.closed=next.closed;
  f.map.warn=null;
  f.message={i:next.closed??1,whole:true,text:next.title,until:s.encTime+1.6};
  s.events.push({type:'lanePlay',i:1,text:next.title});
  for(const a of [...us,...es]){
    const p=post(s,a);
    if(!p)continue;
    if(p.bridge){
      // 폐쇄 전 경고 때 이미 퇴로를 확보. 남은 유닛은 양쪽 중 가까운 안전지점에 대피.
      const leg=p.bridge;
      if(leg.air?canSoar(next,a)&&onRoad(next,leg.to,p.x):
        next.gates[leg.j].includes(leg.x)&&onRoad(next,leg.to,p.x)&&onRoad(next,p.at,p.x))continue;
      if(Math.abs(p.y-feet(next,p.at,p.x))>Math.abs(p.y-feet(next,leg.to,p.x)))p.at=leg.to;
      release(f,p);
    }
    if(!onRoad(next,p.at,p.x))p.x=640+Math.sign(p.x-640||-dir(a))*(GAP+4);
    p.y=feet(next,p.at,p.x);
    if(p.to!=null){
      const legs=route(s,a,p.to);
      if(legs?.length){
        if(legs[0].token!==p.legs?.[0]?.token)p.waiting=false;
        p.legs=legs;
      }
      else haltTrip(s,a);
    }
  }
  // 장외로 밀려난 동물도 복귀 시점 전에 발 디딜 곳을 갱신한다. 다리 점유는 복원하지 않는다.
  for(const x of [...s.field,...s.enemies]){
    const p=post(s,x);
    if(!p?.missing)continue;
    if(!onRoad(next,p.at,p.x))p.x=640+Math.sign(p.x-640||-dir(x))*(GAP+4);
    p.y=feet(next,p.at,p.x);
  }
  if(next.closed!=null)s.clashes=s.clashes.filter(c=>c.lane!==next.closed);
}
function march(g,p,goal,d){
  const dx=goal-p.x;
  const x=cap(p.x+cap(dx,-d,d),216,1064);
  p.x=across(g,p.at,p.x,x)?x:640+Math.sign(p.x-640)*(GAP+1);
  p.y=feet(g,p.at,p.x);
}
function travel(s,x,p,d,arrive,dt) {
  const f=s.fronts,g=f.ground;
  let leg=p.bridge??p.legs?.[0];
  if(!leg){haltTrip(s,x);return}
  if(!p.bridge){
    if(leg.air?!canSoar(g,x,s.encTime):!g.gates[leg.j].includes(leg.x)||!across(g,p.at,p.x,leg.x)||!onRoad(g,leg.to,leg.x)){
      p.legs=route(s,x,p.to);leg=p.legs?.[0];
      if(!leg){haltTrip(s,x);return}
    }
    if(!leg.air){
      // 출발 뒤에 막힌 경우도 입구에서 기다리기 전에 다시 본다. 같은 구간에서 방향 전환은 한 번뿐이다.
      if(g.type==='rift'&&!leg.rechecked&&f.traffic[leg.token]){
        const alt=route(s,x,p.to);
        if(alt?.length&&alt[0].token!==leg.token){
          alt[0].rechecked=true;
          alt[0].divert=true;
          p.legs=alt;p.waiting=false;leg=alt[0];
        }
      }
      const dx=Math.abs(leg.x-p.x);
      march(g,p,leg.x,d);
      if(dx>=d)return;
      d-=dx;
      if(narrow(g)){
        if(f.traffic[leg.token]&&f.traffic[leg.token]!==key(x)) {
          if(!p.waiting){
            f.report.waited++;
            if(x.uid!=null)f.tactics.waits++;
          }
          p.waiting=true;
          if(x.uid!=null)f.tactics.seconds+=Math.min(dt,d/(p.rate||238));
          return;
        }
        f.traffic[leg.token]=key(x);
      }
    }
    p.bridge=leg;p.waiting=false;
  }
  const target=feet(g,leg.to,p.x);
  p.y+=cap(target-p.y,-d,d);
  if(Math.abs(p.y-target)>.01)return;
  if(x.uid!=null){
    if(g.type==='wall'&&!SIDE.includes(leg.x))f.tactics.tunnel++;
    if(leg.divert)f.tactics.bypass++;
  }
  release(f,p);
  p.legs.shift();
  if(p.legs.length){
    p.at=leg.to;
    if(p.to===g.closed)haltTrip(s,x);
    return;
  }
  if(leg.to===p.to)arrive(x,p);
  else haltTrip(s,x);
}
export function roadTick(s,dt,us,es,move,arrive,style) {
  const f=s.fronts,g0=f.ground;
  const all=[...us,...es];
  for(const x of all){
    const p=placeOnGround(s,x);
    // 공중 제어에서 복귀하거나 부활한 동물은 최신 통로 위에서 다시 출발한다.
    if(p.missing){
      p.missing=false;p.bridge=null;haltTrip(s,x);
      if(!onRoad(g0,p.at,p.x))p.x=640-dir(x)*(GAP+10);
      p.y=feet(g0,p.at,p.x);
    }
  }
  for(const x of [...s.field,...s.enemies])if(!all.includes(x)){
    const p=post(s,x);
    if(p)p.missing=true;
  }
  for(const k of Object.keys(f.traffic)){
    if(!all.some(x=>key(x)===f.traffic[k]))delete f.traffic[k];
  }
  if(s.encTime+1e-7>=g0.until)weather(s,g0,us,es);
  const g=f.ground;
  const warning=groundWarning(g,s.encTime);
  if(warning!==g.warn){
    g.warn=warning;
    if(warning)s.events.push({type:'lanePlay',i:g.future.closed??1,text:g.future.title});
  }
  for(const x of all){
    const p=post(s,x),ally=x.uid!=null,sign=dir(x);
    if(!p.bridge&&(x.stunLeft>0||x.down))continue;
    const step=dt*(p.rate||238);
    if(p.to!=null||p.bridge){travel(s,x,p,step,arrive,dt);continue}
    const i=p.at,clash=s.clashes.find(c=>ally?x.uid===c.uid:x.eid===c.eid||c.helpers.includes(x.eid));
    const role=ally?style(x):x.style;
    const order=ally&&f.order?.i===i?f.order.id:null;
    const job=ally&&s.teamwork?.aid?.from===x.uid?s.teamwork.aid:null;
    const taunt=!ally&&x.chase?.result==='success'?x.chase.uid:null;
    const seek=job?us.find(u=>u.uid===job.to):taunt?us.find(u=>u.uid===taunt):
      p.seekUntil>s.encTime?all.find(a=>key(a)===p.seek):null;
    const target=seek&&post(s,seek);
    if(i===g.closed){
      p.locked=false;
      move(s,x,i===1?(p.x<640?0:2):1,true);
      continue;
    }
    if (!clash && !taunt && !job && !order && f.bases?.runners[ally?'u':'e']===key(x)) {
      // 같은 길이 뚫린 동안만 본진까지 전진한다. 길이 닫히면 위의 우회 규칙이 우선한다.
      const end=ally?1110:170, reach=Math.min(p.range*.8,p.ranged?244:78);
      const gate={x:end,y:feet(g,i,end)};
      const far=p.ranged && sight(g,p,gate);
      march(g,p,end-sign*(far?reach:Math.min(70,reach)),dt*(role==='skirm'?273:222));
      continue;
    }
    const other=ally?es:us;
    let goal=640+f.rows[i].shift-sign*(p.ranged?cap(p.range-95,110,219):76);
    if(clash)goal=640+f.rows[i].shift+clash.push*91-sign*(x.boss?74:46);
    else if(order==='back')goal-=sign*88;
    else if(order!=='guard'){
      if(target&&target.at!==i&&!p.bridge&&!clash&&(job||taunt||!order&&p.free<=s.encTime)){
        if(!clearLine(s,x,seek)||!p.ranged||job||taunt||!visible(s,x,seek)||distance(p,target)>p.range+22){
          move(s,x,target.to??target.at,true,true);
          if(p.to!=null)continue;
        }
      }
      let mark=target?.at===i?target:null;
      if(!mark)for(const y of other){
        const q=post(s,y);
        if(q.at===i&&!q.bridge&&(!mark||Math.abs(q.x-p.x)<Math.abs(mark.x-p.x)))mark=q;
      }
      if(mark){
        const stop=job&&mark===target?46:target===mark&&!clearLine(s,x,seek,lob(x))?59:p.ranged&&!taunt?cap(p.range-28,85,280):x.boss?90:69;
        const side=Math.sign(mark.x-p.x)||sign;
        const aim=mark.x-side*(g.effect==='mist'&&p.seekUntil>s.encTime?Math.min(139,stop):stop);
        if(!p.ranged||job||target||Math.abs(mark.x-p.x)>p.range)goal=aim;
      }
    }
    // 같은 길에서 겹치지 않게 뒷줄에 서되, 공격할 수 있는 거리까지 접근한다.
    const allies=ally?us:es;
    let rank=0;
    for(const y of allies){
      if(y===x)break;
      const q=post(s,y);
      if(q.at===i&&q.ranged===p.ranged&&!q.bridge)rank++;
    }
    if(!clash&&!job&&rank)goal-=sign*Math.min(130,rank*43)*(target?.at===i ? .18 : 1);
    if(warning&&g.future.closed===i&&Math.abs(p.x-640)<GAP+25)goal=640+(Math.sign(p.x-640)||-sign)*(GAP+18);
    // 손이 빈 탱커는 맡은 친구 앞에 선다(bodyguard.js). 이미 상대가 더 가까이 와 있으면 그 사이로.
    if(ally&&role==='bruiser'&&!clash&&!job&&!order&&x.wardUid!=null&&s.bg){
      const w=us.find(u=>u.uid===x.wardUid),q=w&&post(s,w);
      if(q&&q.at===i&&!q.bridge)goal=Math.min(goal,q.x+104);
    }
    const pace=role==='skirm'?273:role==='bruiser'?190:222;
    march(g,p,goal,dt*(job?282:pace));
  }
}

// 개구리의 포물선과 원숭이의 투척은 사거리는 같아도 낮은 엄폐물을 넘긴다.
export const lob=x=>!!(x?.stats?.range>1&&(has(x,'frog')||has(x,'monkey')));
export function contact(s,x,y,range=145) {
  const a=post(s,x),b=post(s,y);
  if(!s.fronts?.ground||!a||!b)return true;
  return a.at===b.at&&!a.bridge&&!b.bridge&&a.at!==s.fronts.ground.closed&&distance(a,b)<=range;
}
export function canStrike(s,x,y) {
  const g=s.fronts?.ground,a=post(s,x),b=post(s,y);
  if(!g||!a||!b)return true;
  if(a.bridge||!visible(s,x,y))return false;
  if(!a.ranged)return contact(s,x,y,Math.max(a.range+28,x.boss||y.boss?158:119))&&clearLine(s,x,y);
  return distance(a,b)<=a.range+24 && clearLine(s,x,y,lob(x));
}
/** 서로 지키기: 이 적이 저 친구에게 달려들 수 있나(지금 닿거나, 같은 길에서 달려갈 만한 거리) */
export function canCharge(s,x,y,far=430) {
  const a=post(s,x),b=post(s,y);
  if(!s.fronts?.ground||!a||!b)return true;
  return canStrike(s,x,y)||a.at===b.at&&a.to==null&&b.to==null&&!a.bridge&&!b.bridge&&!a.locked&&distance(a,b)<=far&&clearLine(s,x,y);
}
/** 서로 지키기: 탱커가 노려진 친구 앞(적 쪽)으로 뛰어든 자리로 옮겨 섬. 길이 없는 전장이면 아무것도 안 함 */
export function stepBefore(s,tank,ward,foe,gap=78) {
  const g=s.fronts?.ground,a=post(s,tank),b=post(s,ward),c=post(s,foe);
  if(!g||!a||!b||a.bridge||b.bridge||a.at!==b.at)return;
  const side=Math.sign((c?.x??b.x+1)-b.x)||1;
  for(const k of [gap,gap*.6,gap*.3])if(onRoad(g,b.at,b.x+side*k)){
    a.x=b.x+side*k;a.y=feet(g,b.at,a.x);a.seek=null;
    // 막아선 몸에 부딪힌 적은 그 앞까지 밀려남
    if(c&&!c.bridge&&c.at===b.at&&!foe.boss&&!c.ranged&&(c.x-a.x)*side<86&&onRoad(g,b.at,a.x+side*86)){c.x=a.x+side*86;c.y=feet(g,b.at,c.x);}
    return;
  }
}
// 행동할 수 없다면 게이지·필살기·보스 순서를 보존하고 다음 틱에 접근한다.
export function strikeTarget(s,x,wanted,choices,forced) {
  const f=s.fronts,a=post(s,x);
  if(!wanted||!f?.ground||!a)return wanted;
  if(canStrike(s,x,wanted)){
    a.seek=null; a.blockedCycle=false;
    return wanted;
  }
  const blocked = !clearLine(s,x,wanted,lob(x));
  if (blocked) f.report.blocked++;
  const b = post(s,wanted);
  // 같은 행동에서 바로 표적을 바꿔 공격한 경우에는 지연도 엄폐 경고도 없다.
  const shot = blocked && x.uid!=null && a.ranged && !a.bridge && !a.blockedCycle &&
    b && distance(a,b)<=a.range+24 && visible(s,x,wanted);
  if(!forced||a.locked&&!x.diveMark&&!x.chase){
    const alt=choices.find(v=>v!==wanted && v.hp>0 && canStrike(s,x,v) &&
      (x.uid==null||!v.flying||x.stats.canHitFlying||a.ranged));
    if(alt){
      if (shot) f.tactics.retargeted = (f.tactics.retargeted ?? 0) + 1;
      a.seek=null; a.blockedCycle=false;
      return alt;
    }
  }
  // 한 번 채운 게이지마다 한 건. 이동·사거리 부족·안개 탐색·적의 재시도는 제외한다.
  if (shot) {
    f.tactics.denied++;
    a.blockedCycle=true;
    if ((f.coverUntil??0)<s.encTime) {
      f.coverUntil=s.encTime+1.8;
      f.message={i:a.at,text:'엄폐! 사선 변경',until:s.encTime+1};
    }
  }
  a.seek=key(wanted);a.seekUntil=s.encTime+2.5;
  a.retry=s.encTime+.16;
  return null;
}
