// 강·다리·바위 같은 바닥은 배경 그림 안에 함께 그려져 있다(tools/scenery/floor.py, 자리는 routes.js·terrain.js와 같은 숫자).
// 여기서는 단계마다 열리고 닫히는 건널목·막힌 길 조각만 배경과 같은 도트로 갈아 끼운다(floorMeta.js).
import { feet, ROAD, airborne, visible, onRoad } from '../logic/terrain.js';
import { lean } from '../logic/routes.js';
import { post } from '../logic/lineup.js';
import { FLOOR } from './floorMeta.js';

const CELL=4/3, FADE=.55, FLUID=['water','bog','ice','lava'];
const ease=t=>t*t*(3-2*t);

export function groundLayer(sc) {
  const id=sc.stage.id, meta=FLOOR[id], tex='floor-'+id;
  if(!meta||!sc.textures.exists(tex))return ()=>{};
  const sheet=sc.textures.get(tex), k=sheet.getSourceImage().width/meta.w;
  const add=(p,n)=>{
    const [ax,ay,w,h]=p.a, name='p'+n;
    if(!sheet.has(name))sheet.add(name,0,ax*k,ay*k,w*k,h*k);
    return sc.add.image(0,0,tex,name).setOrigin(0).setDisplaySize(w*CELL,h*CELL).setVisible(false);
  };
  // 조각은 처음 한 번만 만들어 두고 보이기·옅기만 바꾼다.
  const parts=[], clouds=[];
  meta.pieces.forEach((p,n)=>{
    if(p.fx){for(let i=0;i<(p.fx==='mist'?4:3);i++)clouds.push({im:add(p,n).setDepth(80),fx:p.fx,i:clouds.length,w:p.a[2]*CELL});return}
    parts.push({p,im:add(p,n).setPosition(p.x*CELL,p.y*CELL).setDepth(p.c==null?-10.9:-11),on:0});
  });
  const glint=FLUID.includes(meta.kind)?Array.from({length:9},(_,i)=>sc.add.rectangle(0,0,7+i%3*4,1.6,meta.kind==='lava'?0xffc46a:0xd8f4ff).setDepth(-10.8).setVisible(false)):[];
  sc.groundSprites=parts.map(x=>x.im);
  if(sc.fieldBackdrop)for(const im of sc.groundSprites)im.setTint(sc.fieldBackdrop.tintTopLeft);
  sc.events.once('shutdown',()=>{sc.groundSprites=null});
  const hide=()=>{for(const x of [...parts,...clouds])x.im.setVisible(false);for(const g of glint)g.setVisible(false)};
  let prev=null, start=0, was=0, shown=false;
  return ()=>{
    const s=sc.state,g=s?.fronts?.ground;
    if(!g||s.phase!=='fight'){
      if(shown){hide();shown=false;prev=null;for(const x of parts)x.on=0}
      return;
    }
    const t=s.encTime, dt=Math.max(0,Math.min(.1,t-was));was=t;
    if(!shown||t<start){prev=null;shown=true}
    if(prev!==g.idx){if(prev===null)for(const x of parts)x.on=x.p.s===g.idx?1:0;prev=g.idx;start=t}
    const next=(g.idx+1)%3;
    // 같은 자리에 다음 단계에도 남는 조각은 깜빡이지 않는다.
    const stays=(p,step)=>parts.some(q=>q.p.s===step&&q.p.j===p.j&&q.p.g===p.g&&q.p.c===p.c);
    for(const x of parts){
      const {p,im}=x, live=p.s===g.idx;
      x.on=Math.max(0,Math.min(1,x.on+(live?dt:-dt)/FADE));
      let a=ease(x.on);
      if(g.warn){
        const beat=.5+.5*Math.cos(t*(g.warn===1?5:9));
        if(live&&!stays(p,next))a*=.45+.55*beat;          // 곧 사라짐: 옅어졌다 돌아옴
        else if(p.s===next&&!stays(p,g.idx))a=Math.max(a,.14+.40*beat);                  // 곧 생김: 흐릿하게 비침
      }
      if(im.visible!==a>.02)im.setVisible(a>.02);
      if(im.alpha!==a)im.setAlpha(a);
      if(im.visible)im.y=p.y*CELL+(p.c==null?(1-ease(x.on))*(live?7:4):0);
    }
    for(const c of clouds){
      const on=g.effect===c.fx, fog=c.fx==='mist', span=1240;
      c.on=Math.max(0,Math.min(1,(c.on??0)+(on?dt:-dt)/.9));
      if(c.im.visible!==c.on>.01)c.im.setVisible(c.on>.01);
      if(!c.im.visible)continue;
      c.im.setAlpha(c.on*(fog?.9:.8)).setScale(CELL/k*(fog?2.1+c.i%3*.35:1.7));
      c.im.x=60+(c.i*331+t*(fog?17+c.i%3*5:240+c.i%3*50))%span-c.w; c.im.y=(fog?300:312)+(c.i*97)%230;
    }
    for(let i=0;i<glint.length;i++){
      // 잔물결은 제자리에서 천천히 떠올랐다 사라진다(전투보다 눈에 띄지 않게).
      const u=t/2.6+i*.37, n=Math.floor(u), f=u-n, j=(n+i)%2, x=250+(n*283+i*147)%760, o=glint[i];
      const top=feet(g,j,x)+ROAD, gap=feet(g,j+1,x)-ROAD-top;
      const ok=gap>22&&!g.gates[j].some(v=>Math.abs(v-x)<62)&&!(g.closed!=null&&Math.abs(x-640)<100);
      o.setVisible(ok);
      if(ok)o.setPosition(x,top+gap*(.42+.3*((n*7+i*3)%5)/4)).setAlpha(.34*Math.sin(Math.PI*f));
    }
  };
}

// 구르기와 반동은 허용하되 실제 발은 강둑과 통로에서 벗어나지 않는다.
export function groundPose(sc,v,x) {
  const s=sc.state,p=post(s,x),g=s.fronts?.ground;
  if(!g||s.phase!=='fight'||!p||!Number.isFinite(p.x)||x.down||x.hp<=0||x.resting||v.dying||v.dragging){v.onRoad=false;return;}
  const foot=sc.BF.foot;
  if(v.dive?.hero){v.bx=v.c.x;v.by=v.c.y;v.onRoad=true;v.going=false;return;}      // 친구 앞으로 뛰어드는 탱커(guardActs.js)는 뛰는 길 그대로
  const t=s.encTime;
  if(v.sortie){
    if(sc.awe?.q)return;      // 보스가 나오는 장면의 자리는 bossAwe.place가 정함
    const e=v.sortie;
    const pct=Math.max(0,Math.min(1,(sc.opening?.progress??1)-e.delay)/(1-e.delay));
    const xx=e.x+(p.x-e.x)*pct;
    const yy=feet(g,p.at,xx)-foot;
    v.c.x=xx;
    v.c.y=e.y+(yy-e.y)*Math.min(1,Math.abs(xx-e.x)/76);
    return;
  }
  // 규칙이 정한 자리로 발걸음만큼 다가간다(2026-12-26: 자리를 바로 옮기면 때리거나 맞는 동안 미끄러졌음).
  if(!v.onRoad&&t<.2){v.bx=p.x;v.by=p.y-foot;}
  v.onRoad=true;
  // 상대와 겹치면 길을 따라 앞뒤로 걸어서 비켜선다.
  const room=Math.max(-44,Math.min(44,v.room||0)), px=!p.bridge&&room&&onRoad(g,p.at,p.x+room)?p.x+room:p.x;
  sc.roadStep(v,px,p.y-foot);
  const inMotion=!!v.going;
  v.walking=inMotion&&!v.hop;
  const bias=p.bridge||inMotion?0:Math.max(-26,Math.min(26,v.ox||0));
  // 다리·샛길은 비스듬히 굽어 있으므로 걷는 모습도 그 곡선을 따라간다(판정 자리는 그대로).
  const j=p.bridge&&!p.bridge.air?p.bridge.j:null;
  const sway=j==null?0:lean(g.id,j,Math.round(p.bridge.x),(p.y-feet(g,j,p.x))/(feet(g,j+1,p.x)-feet(g,j,p.x)));
  const at=v.bx, off=Math.hypot(px-at,p.y-foot-v.by);
  const xx=onRoad(g,p.at,at+bias)?at+bias+sway:at+sway;
  // 길 위에서는 길의 굽이를, 다리·샛길에서 따라붙는 동안에는 걸어온 자리를 따른다.
  const y=p.bridge?v.by+foot:Math.abs(v.by+foot-feet(g,p.at,at))>14&&off>1?v.by+foot:feet(g,p.at,xx);
  const lift=airborne(x)?(p.bridge?.air?30:10)+Math.sin(t*6)*4:0;
  v.c.setPosition(xx,y-foot-lift+(p.bridge?0:Math.max(-12,Math.min(12,v.oy||0))));
  if(x.uid==null){
    const hidden=g.effect==='mist'&&!visible(s,s.field.find(u=>!u.down&&!u.resting)??x,x);
    if(hidden)v.c.setAlpha(.28);
    else if(v.inMist)v.c.setAlpha(1);
    v.inMist=hidden;
  }
}
