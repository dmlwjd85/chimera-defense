// 통로의 넓이와 발 위치를 전투 판정에서 그대로 받아 그린다. 지형이 바뀔 때만 캔버스를 갱신.
import { feet, groundAt, ROAD, airborne, visible, onRoad, permanentGate } from '../logic/terrain.js';
import { post } from '../logic/lineup.js';
const palettes={
  brush:['#26332b','#4d6831','#a3b65a','#d8d87c'],
  water:['#172d44','#22668b','#47acbf','#a9ede1'],
  bog:['#122f36','#24595c','#53a796','#93ccac'],
  ice:['#182544','#38629e','#82d1eb','#ddffff'],
  lava:['#361523','#b6301b','#f96b1c','#ffdd69'],
  sand:['#4f3027','#9b633f','#c58c55','#f3c487'],
  wall:['#141126','#463259','#815e93','#d79ada'],
  rock:['#162033','#364862','#6c829a','#9ebcc7'],
  grave:['#171527','#37314b','#636883','#9692ab'],
  crystal:['#1f122d','#563071','#b6459c','#efa8de'],
  void:['#1a1033','#421963','#8533be','#e4a5f5'],
  chasm:['#131422','#2b344a','#666592','#b0bce4'],
  rift:['#1d0f2a','#4d245a','#9a3275','#f597ad']
};
function paint(ctx,g){
  const colors=palettes[g.type];
  const solid=['rock','grave','wall','crystal'].includes(g.type);
  const brush=g.type==='brush';
  let seed=739;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  ctx.clearRect(0,0,1280,720);
  for(let j=0;j<2;j++){
    // 바닥 무늬를 양쪽 길의 가장자리에서 잘라 발·그림자를 가리지 않는다.
    ctx.save();
    ctx.beginPath();
    for(let x=190;x<=1090;x+=4)ctx.lineTo(x,feet(g,j,x)+ROAD);
    for(let x=1090;x>=190;x-=4)ctx.lineTo(x,feet(g,j+1,x)-ROAD);
    ctx.closePath();ctx.clip();
    for(let x=190;x<1090;x+=4){
      const top=feet(g,j,x)+ROAD,bot=feet(g,j+1,x)-ROAD;
      const w=Math.min(1,(x-190)/86,(1090-x)/86);
      const h=Math.max(0,(bot-top)*w-3*rand());
      if(h<3)continue;
      const y=(top+bot-h)/2;
      if(solid||brush){
        // 사선이 있는 띠는 직선 사격을 가리는 구역, 초록 잎은 수풀.
        rect(x,y,4,h,colors[0]+'ad');
        rect(x,y+3,4,h-6,colors[1]+'99');
        if(solid){
          if((x-190)%24<14){
            rect(x,y+2,4,3,colors[3]);
            rect(x,y+h-5,4,3,colors[3]);
          }
          for(let t=6+(24-(x-190)%24);t<h-6;t+=24)rect(x,y+t,4,5,colors[2]+'99');
        }else if(rand()<.55){
          const t=y+rand()*h;
          rect(x,t,9,3,colors[2]+'99');rect(x+6,t-2,6,2,colors[3]+'88');
        }
        continue;
      }
      rect(x,y-2,4,h+4,colors[0]);
      rect(x,y+2,4,h-3,colors[1]);
      const fluid=['water','bog','ice','lava'].includes(g.type);
      const tide=Math.sin(x*.026+j*1.7)*.12+Math.sin(x*.067)*.065;
      rect(x,y+Math.min(9,h*.22),4,h*(.45+tide),colors[2]);
      if(fluid&&h>14){
        rect(x,y+h*(.36+tide),4,h*.29,g.type==='lava'?'#c83f1d99':'#18476555');
        if(rand()<.5)rect(x,y+h*(.52+tide),6+rand()*10,2,colors[2]);
        if(rand()<.29)rect(x,y+4+rand()*3,4+rand()*9,2,colors[3]);
        if(rand()<.35){
          const high=y+h-2;
          rect(x-1,high,7,4,colors[0]);
          rect(x,high,4,2,colors[2]);
          if(g.type==='water'||g.type==='bog'){
            for(let z=0;z<3;z++){
              const t=high-3-9*rand();
              rect(x+z*3,t,2,high-t,z%2?'#638357':'#34534c');
              rect(x+z*3,t,2,2,'#b8bb77');
            }
          }
        }
      }
      if(rand()<.72)rect(x,y+h-3,4,2,colors[3]);
      if(rand()<.35)rect(x,y+2+rand()*(h-5),5+rand()*11,2,colors[3]);
    }
    ctx.restore();
    for(const x of g.gates[j]){
      const top=feet(g,j,x)+ROAD-6,bot=feet(g,j+1,x)-ROAD+6;
      const mid=!permanentGate(g,x);
      rect(x-25,top+3,49,bot-top+4,'#12102466');
      if(brush||solid||g.type==='sand'){
        rect(x-21,top-3,42,bot-top+10,colors[0]);
        rect(x-19,top-6,38,bot-top+15,brush?'#978352':'#817269');
        for(let t=top-3;t<bot+3;t+=8)rect(x-17+rand()*18,t,10,2,'#bcab87');
      }else{
        rect(x-23,top+2,46,bot-top+4,'#221725');
        for(let y=top;y<bot;y+=8){
          rect(x-21,y,42,7,mid?'#b06c41':'#865236');
          rect(x-20,y,40,2,mid?'#f1bb77':'#d6a469');
          rect(x-12+rand()*12,y+4,12,1,'#5d402d');
          for(const dx of [-17,16])rect(x+dx,y+3,2,2,'#352332');
        }
      }
      if(brush||solid)continue;
      for(const dx of [-20,20])for(const y of [top,bot]){
        rect(x+dx-4,y-9,8,13,'#342029');
        rect(x+dx-3,y-9,6,4,mid?'#ffdf93':'#c2b3a0');
      }
    }
  }
  if(g.closed!=null){
    const i=g.closed;
    for(let x=582;x<698;x+=4){
      const top=feet(g,i,x)-ROAD-6;
      rect(x,top,4,2*ROAD+12,colors[0]);
      rect(x,top+3,4,2*ROAD+6,colors[1]);
      for(let k=0;k<3;k++)rect(x,top+rand()*44,4,3+rand()*10,colors[k+1]);
    }
    for(const x of [581,699]){
      const y=feet(g,i,x);
      rect(x-3,y-23,6,46,'#381e2b');
      for(let k=-22;k<22;k+=10)rect(x-2,y+k,4,6,'#ff8767');
    }
  }
}
export function groundLayer(sc) {
  // 세 단계 그림을 전장을 열 때 한 번만 그려 둔다. 교전 중에는 그림을 바꿔 끼우기만 하고,
  // 길이 있는 자리만큼만 겹쳐 그린다(1280×720을 통째로 다시 올리면 느린 기기가 그때마다 멈칫).
  const pages=new Map(), box={x:150,y:232,w:980,h:420}, id=sc.stage.id;
  const page=g=>{
    if(pages.has(g.idx))return pages.get(g.idx);
    const key='lane-water-'+id+'-'+g.idx;
    if(sc.textures.exists(key))sc.textures.remove(key);
    const canvas=sc.textures.createCanvas(key,box.w,box.h),ctx=canvas.getContext();
    ctx.setTransform(1,0,0,1,-box.x,-box.y);
    paint(ctx,g);canvas.refresh();
    pages.set(g.idx,key);
    return key;
  };
  if(!sc.duelIn)for(let k=0,g=groundAt(id,0,sc.D.battlefield);k<3;k++)page(groundAt(id,k*g.span,sc.D.battlefield));
  const sprite=sc.add.image(box.x,box.y,pages.get(0)??'__DEFAULT').setOrigin(0).setDepth(-11).setVisible(false);
  sc.groundSprite=sprite;
  const fx=sc.add.graphics().setDepth(80);
  sc.events.once('shutdown',()=>{for(const key of pages.values())sc.textures.remove(key);pages.clear();sc.groundSprite=null;});
  let last;
  return ()=>{
    const s=sc.state,g=s.fronts?.ground;
    fx.clear();sprite.setVisible(!!g&&s.phase==='fight');
    if(!sprite.visible)return;
    if(last!==g){sprite.setTexture(page(g)).setOrigin(0);last=g}
    const t=s.encTime;
    if(g.effect==='mist'||g.effect==='gust'){
      const fog=g.effect==='mist';
      fx.fillStyle(fog?0xbdcede:0xffdb9b,.13);
      for(let i=0;i<14;i++)fx.fillEllipse(154+(i*273+t*(fog?26:158))%940,320+(i*99)%228,fog?238:106,fog?51:8);
    }
    if(['water','bog','ice','lava'].includes(g.type)){
      for(let k=0;k<28;k++){
        const x=246+(t*36+k*97)%772,j=k%2;
        const gap=feet(g,j+1,x)-feet(g,j,x)-ROAD*2;
        if(gap<10||g.gates[j].some(v=>Math.abs(v-x)<36))continue;
        const y=feet(g,j,x)+ROAD+gap*(.45+.25*Math.sin(k*3.47));
        fx.fillStyle(g.type==='lava'?0xffe481:0xb9ecff,.28+.27*Math.sin(t*4+k)).fillRect(x,y,7+k%9,2);
      }
    }
    if(g.warn){
      const closing=g.future.closed;
      const alpha=.40+.33*Math.cos(t*(g.warn===1?6:12));
      if(closing!=null&&closing!==g.closed){
        fx.lineStyle(50,0xff6937,alpha*.65);
        fx.strokePoints(Array.from({length:17},(_,i)=>({x:576+i*8,y:feet(g,closing,576+i*8)})));
      }
      for(let j=0;j<2;j++){
        for(const x of g.gates[j]){
          if(permanentGate(g,x)||g.future.gates[j]===x)continue;
          fx.lineStyle(4,0xffbc65,alpha+.24).strokeRoundedRect(x-24,feet(g,j,x)+9,48,feet(g,j+1,x)-feet(g,j,x)-18,7);
        }
        const x=g.future.gates[j];
        if(x&&!g.gates[j].includes(x)){
          for(let y=feet(g,j,x)+18;y<feet(g,j+1,x)-10;y+=11)fx.fillStyle(0xadffe5,alpha).fillRect(x-12,y,24,5);
        }
      }
    }
  };
}

// 구르기와 반동은 허용하되 실제 발은 강둑과 통로에서 벗어나지 않는다.
export function groundPose(sc,v,x) {
  const s=sc.state,p=post(s,x),g=s.fronts?.ground;
  if(!g||s.phase!=='fight'||!p||!Number.isFinite(p.x)||x.down||x.hp<=0||x.resting||v.dying||v.dragging)return;
  const foot=sc.BF.foot;
  const t=s.encTime;
  if(v.sortie){
    const e=v.sortie;
    const pct=Math.max(0,Math.min(1,(sc.opening?.progress??1)-e.delay)/(1-e.delay));
    const xx=e.x+(p.x-e.x)*pct;
    const yy=feet(g,p.at,xx)-foot;
    v.c.x=xx;
    v.c.y=e.y+(yy-e.y)*Math.min(1,Math.abs(xx-e.x)/76);
    return;
  }
  const walk=Math.hypot(p.x-(v.roadX??p.x),p.y-(v.roadY??p.y));
  const dx=p.x-(v.roadX??p.x);
  v.roadX=p.x;v.roadY=p.y;
  if(walk>0.1){
    v.marchUntil=t+.085;
    if(Math.abs(dx)>.05)v.walkDir=Math.sign(dx);
    sc.markGait(v,walk,Math.max(walk,54),false);
  }
  const inMotion=t<v.marchUntil;
  v.walking=inMotion&&!v.hop;
  const bias=p.bridge||inMotion?0:Math.max(-26,Math.min(26,v.ox||0));
  const xx=onRoad(g,p.at,p.x+bias)?p.x+bias:p.x;
  const y=p.bridge?p.y:feet(g,p.at,xx);
  const lift=airborne(x)?(p.bridge?.air?30:10)+Math.sin(t*6)*4:0;
  v.bx=p.x;v.by=p.y-foot;
  v.c.setPosition(xx,y-foot-lift+(p.bridge?0:Math.max(-12,Math.min(12,v.oy||0))));
  if(x.uid==null){
    const hidden=g.effect==='mist'&&!visible(s,s.field.find(u=>!u.down&&!u.resting)??x,x);
    if(hidden)v.c.setAlpha(.28);
    else if(v.inMist)v.c.setAlpha(1);
    v.inMist=hidden;
  }
}
