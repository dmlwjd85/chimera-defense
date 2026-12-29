// 전술판과 작은 지도에 같은 발 좌표·시야를 쓴다. 건너는 도중에도 순간이동하지 않는다.
import { feet, permanentGate, visible } from '../logic/terrain.js';
import { lean } from '../logic/routes.js';
import { post } from '../logic/lineup.js';
import { opening } from '../logic/tacticReport.js';

const mint=0x61ffdc, amber=0xffbf52, ink=0x0c1324;
export function mapUnits(s) {
  const live=u=>u.hp>0&&!u.down&&!u.resting&&post(s,u)&&!post(s,u).missing;
  const scout=s.field.find(live);
  const units=[];
  for(const u of [...s.field,...s.enemies]){
    if(!live(u))continue;
    const ally=u.uid!=null;
    if(!ally&&(!scout||!visible(s,scout,u)))continue;
    const p=post(s,u);
    if(!Number.isFinite(p.x+p.y))continue;
    units.push({x:p.x,y:p.y,ally,boss:!!u.boss,waiting:p.waiting});
  }
  return units;
}
export function drawUnits(g,s,X,Y,r) {
  const marked=[];
  for(const u of mapUnits(s)){
    const x=X(u.x);
    // 같은 자리에 선 표식은 조금씩 엇갈리게 해서 양쪽의 접전을 보여 준다.
    let y=Y(u.y);
    if(marked.some(v=>Math.abs(x-v.x)<r*1.7&&Math.abs(y-v.y)<r*1.5))y+=u.ally?-r:r;
    marked.push({x,y});
    const size=u.boss?r*1.33:r;
    if(u.boss||u.waiting)g.fillStyle(amber).fillCircle(x,y,size+4);
    g.fillStyle(ink).fillCircle(x,y,size+1.7);
    if(u.ally)g.fillStyle(mint).fillCircle(x,y,size);
    else g.fillStyle(0xff796d).fillTriangle(x-size,y,x+size*.8,y+size,x+size*.8,y-size);
  }
}

export function fieldMap(sc,open){
  const g=sc.add.graphics().setDepth(1793);
  const w=240,h=92;
  const hit=sc.add.zone(0,0,w,h).setOrigin(0).setDepth(1794);
  let last=-1,layer,prevX;
  hit.on('pointerdown',(p,x,y,e)=>{e.stopPropagation();open(Math.max(0,Math.min(2,Math.floor(3*y/h))));});
  return (on,queues=[])=>{
    const raid=on&&sc.roleActs?.frame.foeRect;   // 역할 박자: 오른쪽 위는 적 체력 창의 자리(길 지휘는 아래 단추로)
    if(!on||raid){
      sc.minimapRect=raid||null;
      g.setVisible(false);hit.disableInteractive();layer=null;
      return;
    }
    const s=sc.state,f=s.fronts,a=f.ground,t=s.encTime;
    const left=sc.liveMeter?.shown?1030:10,top=111;
    if(layer===a&&prevX===left&&t>=last&&t-last<.08)return;
    if(prevX!==left||!layer){
      sc.minimapRect={x0:left-4,x1:left+w+4,y0:top-4,y1:top+h+4};
      hit.setPosition(left,top).setInteractive({useHandCursor:true});
    }
    last=t;layer=a;prevX=left;
    const X=x=>left+13+(x-190)*(w-26)/900;
    const Y=y=>top+18+(y-a.ys[0])*(h-36)/(a.ys[2]-a.ys[0]);
    const line=(i,x)=>Y(feet(a,i,x));
    g.setVisible(true).clear().fillStyle(ink,.93).fillRoundedRect(left,top,w,h,11);
    g.lineStyle(2,0xdfbe7c,.92).strokeRoundedRect(left,top,w,h,11);
    // 대각선 확대 표시
    const corner=left+w-8;
    g.lineStyle(2.5,0xffdf9c).lineBetween(corner-9,top+16,corner,top+7)
      .lineBetween(corner-9,top+7,corner,top+7).lineBetween(corner,top+7,corner,top+16);
    const side=opening(a);
    for(let j=0;j<2;j++)for(const x of a.gates[j]){
      const active=side?.x===x&&side.j===j||queues.some(q=>q.j===j&&q.alt===x);
      const busy=queues.some(q=>q.x===x&&q.j===j);
      const closing=a.warn&&!permanentGate(a,x)&&a.future.gates[j]!==x;
      g.lineStyle(active||busy?6:4,busy?amber:active?mint:closing?0xff8065:0xad8962)
        .strokePoints(Array.from({length:9},(_,n)=>({x:X(x+lean(a.id,j,x,n/8)),y:line(j,x)+(line(j+1,x)-line(j,x))*n/8})));
    }
    for(let i=0;i<3;i++){
      const pts=Array.from({length:31},(_,n)=>({x:X(190+30*n),y:line(i,190+30*n)}));
      const danger=f.warning?.lanes.includes(i)||a.warn&&a.future.closed===i;
      const color=danger?0xff896a:f.order?.i===i?mint:0x8995b2;
      g.lineStyle(5,color).strokePoints(pts);
      if(i===a.closed){
        const x=X(640),y=line(i,640);
        g.lineStyle(10,ink).strokePoints(pts.slice(13,18));
        g.lineStyle(4,0xff796d).lineBetween(x-6,y-6,x+6,y+6).lineBetween(x-6,y+6,x+6,y-6);
      }
    }
    drawUnits(g,s,X,Y,5.5);
  };
}
