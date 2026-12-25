// 전술판과 전장에 같은 통로를 표시한다. 황금색은 대기, 민트색은 열린 길이다.
import { feet, queueInfo } from '../logic/terrain.js';
import { opening } from '../logic/tacticReport.js';

const mint=0x61ffdc, amber=0xffbf52;
function gate(g, y, j, x, color, alpha) {
  const top=y(j,x)+10, h=y(j+1,x)-top-10;
  g.lineStyle(10,0x102339,.81).strokeRoundedRect(x-20,top,40,h,8);
  g.lineStyle(5,color,alpha).strokeRoundedRect(x-20,top,40,h,8);
  return top+h/2;
}
export function pathMarks(g,y,layer,queues,t=0) {
  const side=opening(layer), glow=.84+.15*Math.cos(t*6);
  if(side&&!queues.some(q=>q.x===side.x&&q.j===side.j)){
    const {j,x}=side, cy=gate(g,y,j,x,mint,glow);
    // 두 방향으로 통행할 수 있는 샛굴
    for(const d of [-1,1]){
      const h=cy+d*(12+3*Math.sin(t*6));
      g.fillStyle(0x0b2932,.96).fillTriangle(x-14,h-d*8,x+14,h-d*8,x,h+d*10);
      g.fillStyle(mint,1).fillTriangle(x-10,h-d*5,x+10,h-d*5,x,h+d*6);
    }
  }
  for(const q of queues){
    if(q.alt!=null){
      gate(g,y,q.j,q.alt,mint,glow);
      const d=Math.sign(q.alt-q.x);
      for(let x=q.x+d*(28+(t*40)%21);(q.alt-x)*d>22;x+=d*21){
        const h=y(q.at,x)+10;
        g.fillStyle(0x0a2432,.94).fillCircle(x,h,7);
        g.fillStyle(mint,1).fillTriangle(x-d*4,h-5,x-d*4,h+5,x+d*6,h);
      }
    }
    const cy=gate(g,y,q.j,q.x,amber,glow);
    g.fillStyle(0x3c2224,.96).fillCircle(q.x,cy,16);
    for(const dx of [-6,6])g.fillStyle(amber).fillRect(q.x+dx-3,cy-9,6,18);
    for(let k=0;k<q.units.length;k++){
      const x=q.x+(k-(q.units.length-1)/2)*14,h=y(q.at,q.x);
      g.fillStyle(0x33192a).fillCircle(x,h,7);
      g.fillStyle(amber).fillCircle(x,h,5);
    }
  }
}
export function queueLabel(queues) {
  const count=queues.reduce((n,q)=>n+q.units.length,0);
  return count?'다리 대기 '+count+'마리'+(queues.some(q=>q.alt!=null)?' · 민트색 우회로':' · 차례로 건너요'):'';
}
export function drawPaths(ink,s) {
  const layer=s.fronts.ground, queues=queueInfo(s);
  pathMarks(ink,(i,x)=>feet(layer,i,x),layer,queues,s.encTime);
  return queues;
}
