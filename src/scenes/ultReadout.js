import { PAL } from './tokens.js';
import { FONT } from '../text.js';
import { reducedMotion } from '../logic/gait.js';

const {gold,info:blue,magic:violet}=PAL, mint=0x80ffb5;
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const effects={
  interrupt:()=>['보스 기술 차단',blue], finish:()=>['결정타',gold],
  hold:()=>['밀림 방지',blue], bite:()=>['적 힘 절반',violet], push:()=>['힘 +40%',gold],
  heal:n=>['회복 +'+n,mint], revive:n=>[n+'명 부활',mint], cleanse:n=>[n+'명 정화',mint],
  healField:n=>['치유 장판 '+n+'초',mint], shield:n=>[n+'명 보호막',blue],
  guard:n=>['받는 피해 −'+n+'%',blue], taunt:n=>['도발 '+n+'초',blue],
  power:n=>['공격력 +'+n+'%',gold], mana:n=>['마력 +'+n,blue], hunt:n=>[n+'명 돌격',gold],
  snare:n=>['덫 설치',violet], sticky:n=>['끈끈이 '+n+'초',violet], launch:n=>[n+'명 날림',violet],
  stunLeft:n=>[n+'명 기절',violet], slowLeft:n=>[n+'명 둔화',violet],
  curseLeft:n=>[n+'명 저주',violet], burnLeft:n=>[n+'명 화상',PAL.warning],
  poisonLeft:n=>[n+'명 중독',violet]
};

export function resultLabels(report){
  const {damage,hits,strikes,kills}=report;
  const tags=[];
  const impacts=report.effects.filter(e=>e.kind!=='interrupt').map(e=>effects[e.kind]?.(e.n)).filter(Boolean);
  const interrupt=report.effects.some(e=>e.kind==='interrupt');
  if(damage>0)tags.push([(strikes>1?'총 피해 ':'피해 ')+damage,gold]);
  if(interrupt)tags.push(effects.interrupt());
  if(hits.length>1)tags.push([hits.length+'명 적중',gold]);
  else if(strikes>1)tags.push([strikes+'연타',gold]);
  if(kills)tags.push([kills+'명 처치',PAL.warning]);
  if(!interrupt&&!kills&&strikes===1&&impacts.length)tags.unshift(impacts.shift());
  return tags.concat(impacts).slice(0,3);
}

// Use the sky's existing collision map so boss casts and other skills stay visible.
export function showUltResult(sc,act,report){
  const tags=resultLabels(report);
  if(!tags.length||!sc.mid)return;
  const title=act.name||'필살기', edge=tags[0][1];
  const font=(n,c)=>({fontFamily:FONT,fontStyle:'bold',fontSize:n+'px',color:hex(c),stroke:'#150d24',strokeThickness:4});
  const cells=[[title,0xffffff],...tags];
  const w=Math.min(760,40+cells.reduce((w,[label],i)=>w+label.length*(i===1?32:25)+20,0));
  sc.mid.clearKind('ultTitle'+act.seq);
  const enc=sc.state.enc;
  sc.mid.place(w,53,640,({x,y})=>{
    if(sc.state.enc!==enc)return [];
    const plate=sc.add.container(x,y);
    const g=sc.add.graphics();
    const l=-w/2,r=w/2;
    g.fillStyle(PAL.ink,.97).fillPoints([{x:l,y:25},{x:l+14,y:-25},{x:r,y:-25},{x:r-14,y:25}],true);
    g.lineStyle(2,edge,1).lineBetween(l+14,-24,r,-24).lineBetween(l,24,r-14,24);
    for(const i of [0,1]){
      g.lineStyle(5,edge,1).lineBetween(l+3+i*7,21,l+16+i*7,-21).lineBetween(r-3-i*7,-21,r-16-i*7,21);
    }
    plate.add(g);
    const labels=cells.map(([str,c],i)=>sc.add.text(0,0,str,font(i===1?31:24,c)).setOrigin(0,.5));
    const total=labels.reduce((n,t)=>n+t.width,0)+16*(labels.length-1);
    const scale=Math.min(1,(w-64)/total);
    let left=-total*scale/2;
    for(const txt of labels){
      txt.setScale(scale).setX(left);
      left+=(txt.width+16)*scale;
      plate.add(txt);
    }
    if(!reducedMotion())sc.tweens.add({targets:plate,scale:{from:.81,to:1},duration:175,ease:'Back.out'});
    return [plate];
  },1440,'ultResult');
}

// One punchy number per enemy, including a final blow after its view vanishes.
export function ultNumber(sc,x,y,n,kill,hunt=false){
  const small=reducedMotion(), color=kill?PAL.warning:gold;
  const edge=hunt ? 132 : 68;
  const tx=Math.max(edge,Math.min(1280-edge,x+(x>1120?-55:55)));
  const text=sc.add.text(tx,Math.max(sc.inRally?304:256,y-51),(hunt?'천적 ':'')+'−'+n,{
    fontFamily:FONT,fontStyle:'bold',fontSize:kill?'44px':'39px',color:hex(color),stroke:'#2a1020',strokeThickness:7
  }).setOrigin(.5).setDepth(1842);
  if(!small){
    text.setAngle(-7);
    sc.tweens.add({targets:text,scale:{from:1.5,to:1},angle:0,duration:185,ease:'Quad.out'});
    const g=sc.add.graphics().setPosition(x,y-15).setDepth(1597);
    for(let i=0;i<10;i++){
      const a=Math.PI*i/5,dx=Math.cos(a),dy=Math.sin(a),r=i%2?48:72;
      g.fillStyle(i%2?0xfff9cc:color,1).fillTriangle(23*dx+4*dy,23*dy-4*dx,23*dx-4*dy,23*dy+4*dx,r*dx,r*dy);
    }
    sc.tweens.add({targets:g,scale:{from:.58,to:1.4},alpha:0,duration:235,onComplete:()=>g.destroy()});
  }
  sc.tweens.add({targets:text,alpha:0,y:text.y-(small?0:24),delay:540,duration:310,onComplete:()=>text.destroy()});
}
