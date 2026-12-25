import { pigment } from '../rig/soulArt.js';
import { edge, clamp, ease, slash, bolt, warm } from './stormInk.js';
const {PI,cos,sin,sqrt}=Math;
const tau=2*PI;
const swatch=new Map();
function colors(k) {
  if (!swatch.has(k))swatch.set(k,pigment(k).map(hex=>parseInt(hex.slice(1),16)));
  return swatch.get(k);
}
function shard(g,x,y,angle,r,w,c,a){
  const u=cos(angle),v=sin(angle);
  g.fillStyle(c,a).fillTriangle(x+r*u,y+r*v,x-w*v,y+w*u,x+w*v,y-w*u);
  g.fillStyle(warm,a*.95).fillTriangle(x+.84*r*u,y+.84*r*v,x-w*v*.71,y+w*u*.71,x,y);
}
function orbit(g,x,y,r,w,c,a){
  g.lineStyle(w+5,c,a*.2).strokeEllipse(x,y,r*2,r*.68,32);
  g.lineStyle(w,c,a).strokeEllipse(x,y,r*2,r*.68,32);
}
// The lead determines how force travels. The second animal determines
// how it breaks at the target. No damage or targeting in these draw calls.
export function releaseTrail(g,form,x,y,X,Y,p,r) {
  if(!form || p<=0 || p>=1)return;
  const kind=form.a,[ink]=colors(kind),[,a]=colors(form.b);
  const n=['G','K','E','I'].includes(kind)?5:kind==='W'||kind==='D'?2:3;
  const dir=X<x?-1:1;
  const at=(t,i)=>{
    const u=ease(t),m=i-(n-1)*.5,h=sin(PI*u),w=r*h;
    let dx=0,dy=0;
    switch(kind){
      case 'B':dy=-w*(1.2+m*.45);break;
      case 'T':dy=m*r*.22;dx=14*m*h;break;
      case 'F':dy=w*sin(t*8+i*2)*.66;break;
      case 'R':dy=-Math.abs(sin(t*PI*2))*r*(1+m*.38);break;
      case 'C':dy=-w*(1.1+cos(t*5+i)*.5);break;
      case 'K':dy=-r*(1-u)*(.65+i*.2);dx=m*w*.44;break;
      case 'O':dy=m*w*.16+w*.3;break;
      case 'W':dy=w*m*1.55;break;
      case 'E':dy=-w*1.34;dx=m*w*.23;break;
      case 'H':dx=dir*w*cos(t*tau)*.52;dy=w*sin(t*tau+i)*.8;break;
      case 'A':dy=-w*(1.62+m*.43);dx=w*m*.43;break;
      case 'G':dy=w*(m*.3+sin(t*14+i)*.23);break;
      case 'I':dy=-(1-u)*r*.25*i;dx=.26*m*w;break;
      case 'D':dy=m*r*.79*(1-u);break;
      case 'M':dy=sin(t*11)*w*.45;dx=m*w*.49;break;
      case 'S':dy=sin(t*9-i)*w*.64;dx=cos(t*9-i)*w*.24;break;
    }
    return [x+(X-x)*u+dx,y+(Y-y)*u+dy];
  };
  for(let i=0;i<n;i++){
    const t=clamp((p-.18*i/n)/.83);
    if(t===0||t>=1)continue;
    const alpha=sin(PI*t)**.5;
    let prev=at(Math.max(0,t-.26),i);
    for(let j=1;j<=5;j++){
      const next=at(Math.max(0,t-.26+j*.052),i);
      edge(g,...prev,...next,i%2?ink:a,j*.013*r,alpha*j/5);
      prev=next;
    }
    const [u,v]=prev;
    shard(g,u,v,Math.atan2(v-y,u-x),r*.21,r*.073,a,alpha);
    g.fillStyle(0xffffff,alpha).fillCircle(u,v,r*.036);
  }
}

export function bloom(g,form,x,y,p,r,reverse=false) {
  if(!form || p<0 || p>=1)return;
  const k=reverse?form.a:form.b,[color,l]=colors(k),[accent]=colors(reverse?form.b:form.a);
  const a=1-ease((p-.25)/.75),q=ease(p*2.6),h=sin(PI*sqrt(p)),d=(.27+.73*q)*r;
  const ray=(angle,length,strength=1,w=.095)=>{
    const X=x+cos(angle)*d*.23,Y=y+sin(angle)*d*.23;
    shard(g,X,Y,angle,length*d,w*r,accent,a*strength);
  };
  switch(k){
    case 'B':
      for(let i=-2;i<=2;i++){
        const X=x+i*d*.34,Y=y+r*.35;
        const b=(1.54-Math.abs(i)*.35)*h*r;
        edge(g,X,Y,X-i*5,Y-b,color,r*.056,a);
        for(const v of [-1,1])shard(g,X-i*4,Y-b*.61,v<0?-2.44:-.7,b*.4,b*.09,l,a);
      }break;
    case 'T':
      for(let i=-1;i<=1;i++)slash(g,x+i*r*.22,y+i*r*.12,-.84,d*.92,i?color:l,p,1);
      break;
    case 'F':
      for(let i=0;i<9;i++){
        const ang=i*tau/9+4*p,X=x+d*.8*cos(ang),Y=y+d*.69*sin(ang);
        shard(g,X,Y,ang+1.1,r*.32,r*.07,color,a);
        g.fillStyle(l,a).fillCircle(X,Y,.046*r);
      }break;
    case 'R':
      for(let i=0;i<3;i++){
        const X=x+(i-1)*d*.36,Y=y-(i%2)*d*.28;
        g.lineStyle(Math.max(2,r*.068),i?l:color,a).beginPath().arc(X,Y,d*.56,0,4.1).strokePath();
      }break;
    case 'C':
      for(let j=0;j<12;j++)ray(j*tau/12+p*.86,j%2?.58:1,1,.064);
      g.lineStyle(4,l,a).strokeCircle(x,y,d*.64);break;
    case 'K':
      g.fillStyle(0x1c103d,.69*a).fillCircle(x,y,d*.56);
      g.lineStyle(5,l,a).strokeCircle(x,y,d*.57);
      for(let i=0;i<3;i++)ray(i*tau/3+p*5,.9,1,.17);break;
    case 'O':
      for(const s of [-1,1]){
        const X=x+s*d*.69;
        edge(g,X,y+d*.37,X-s*d*.2,y-d*.19,color,r*.12,a);
        shard(g,X-s*d*.2,y-d*.19,-PI/2+s*.4,d*.74,d*.16,l,a);
      }orbit(g,x,y+r*.33,d,3,accent,a);break;
    case 'W':case 'D':
      for(const side of [-1,1])for(let j=-2;j<=2;j++){
        const b=(.65+.34*(1-q)-.06*Math.abs(j))*r;
        shard(g,x+j*.27*r,y+side*b,-side*PI/2,(j%2?.48:.26)*r,r*.113,k==='W'?l:accent,a);
      }
      if(k==='D')g.lineStyle(3,color,a).strokeCircle(x,y,d*.88);break;
    case 'E':
      for(let j=-1;j<=1;j++)bolt(g,x+j*r*.86,y-r*1.34,x+j*.22*r,y+r*.49,j?color:l,a,Math.floor(p*13)+j);break;
    case 'H':
      for(const side of [-1,1]){
        for(let i=0;i<14;i++){
          const b=i*.34,r0=d*(.26+i*.035);
          shard(g,x+side*(.35*d+r0*cos(b)),y+r0*sin(b),side>0?b+1.57:1.57-b,r*.22,.07*r,i%2?color:l,a);
        }
      }break;
    case 'A':
      for(let j=0;j<3;j++)orbit(g,x,y+r*(.4-j*.2),d*(1-j*.18),3,color,a);
      for(let j=0;j<7;j++)g.fillStyle(l,a).fillCircle(x+cos(j*3)*d*.8,y-h*r*(.4+j*.09),r*(.02+j*.009));break;
    case 'G':
      for(let i=-2;i<=2;i++){
        const X=x+i*d*.37,Y=y+sin(i*4+p*6)*d*.48;
        edge(g,X,Y,X,Y-d*.48,l,3,a);
        g.fillStyle(color,a).fillEllipse(X-d*.07,Y,r*.26,r*.17).fillTriangle(X,Y-d*.48,X+d*.2,Y-d*.38,X,Y-d*.28);
      }break;
    case 'I':
      for(let j=0;j<6;j++)shard(g,x+cos(j*PI/3)*d,y+sin(j*PI/3)*d,j*PI/3+PI,.86*d,.12*r,color,a);
      break;
    case 'M':
      for(let j=0;j<3;j++)slash(g,x,y,p*4+PI*j/3,d,j===0?l:color,p,1);
      break;
    case 'S':
      for(let j=0;j<5;j++){
        const X=x+sin(j*1.48+p*5)*d*.2,Y=y+(j-2)*d*.29;
        orbit(g,X,Y,d*(.49+.16*sin(j+p*6)),3,j%2?color:accent,a);
        g.fillStyle(l,a).fillCircle(X+d*.5*cos(p*8+j),Y,3);
      }break;
  }
}

// Boss tells and hits use the same symbol, including in the motion book.
// p < 0 is the warning. Each hit is drawn at a marked fighter's actual feet.
const DRAWN_KINDS=new Set(['briar','cage','chain','cross','crown','eclipse','eruption','fang','feather','gate','hail','ice','meteor','mirror','mist','moon','mushroom','nova','pit','quake','ranks','rift','shade','skull','strata','thorn','tusk','vine','wave']);
export function catastrophe(g,kind,x,y,p,r,c) {
  if(!kind || p<=-1 || p>=1)return;
  const wind=p<0, t=clamp(p), a=wind?.26+.55*(1+p):1-ease((t-.28)/.72);
  const q=wind?.94-.54*(1+p):.25+.75*ease(t*2.6);
  const d=q*r,h=wind?r*(.17+.11*sin(10*p)):r*sin(PI*sqrt(t));
  const stroke=(X,Y,U,V,w=4,ink=c)=>edge(g,x+X,y+Y,x+U,y+V,ink,w,a);
  const spike=(X,Y,ang,len,w,ink=c)=>shard(g,x+X,y+Y,ang,len,w,ink,a);
  const disk=(X,Y,s,ink=c)=>g.fillStyle(ink,a).fillCircle(x+X,y+Y,s,12);
  const ring=(X,Y,s,ink=c)=>g.lineStyle(3,ink,a).strokeCircle(x+X,y+Y,s);
  if (wind){
    orbit(g,x,y+r*.38,d,2,c,a);
    // The ring is shared, but the edges hint at the direction of impact.
    if(['hail','feather','meteor','crown','nova'].includes(kind)){
      for(let j=-1;j<=1;j++)spike(j*d*.8,-r*(.92+.2*cos(j+p*7)),1.57,r*.36,5);
    }else if(['quake','pit','strata','ice','eruption','ranks','cage','vine','briar','thorn'].includes(kind)){
      for(let j=-1;j<=1;j++)spike(j*d*.8,r*.42,-1.57,h*(j?.91:1.25),r*.08);
    }else if(['moon','mirror','rift','cross'].includes(kind)){
      for(let v of [-1,1])stroke(d*v*.85,r*.15,-d*v*.85,r*.6,2);
    }else if(['gate','tusk','chain','fang'].includes(kind)){
      for(let j of [-1,1])spike(j*(d+8),r*.28,j>0?PI:0,r*.24,7);
    }else{
      for(let i=0;i<3;i++){
        const angle=i*tau/3+p*2;
        spike(cos(angle)*d,sin(angle)*d*.32+r*.38,angle+PI,r*.18,r*.07);
      }
    }
    return;
  }
  if(!DRAWN_KINDS.has(kind)){   // 나중에 더한 필살기(직접 그린 보스의 넷째 기술)는 이름마다 다른 꽃살 무늬로
    const h0=[...kind].reduce((n,ch)=>(n*31+ch.charCodeAt(0))%997,7), petals=5+h0%6;
    for(let i=0;i<petals;i++){const u=tau*(i+h0/997)/petals+t*2;spike(cos(u)*d*.35,sin(u)*d*.35,u,d*(.7+(h0%5)*.08),r*.1,i%2?c:warm);}
    ring(0,0,d*(.45+(h0%7)*.06));return;
  }
  switch(kind){
    case 'vine':case 'briar':
      for(let i=-2;i<=2;i++){
        const X=i*d*.41, Y=.32*r-h*(i%2?1.35:.96);
        const b=sin(8*t+i)*r*.19;
        stroke(X,r*.32,X+b,Y,6);spike(X+b,Y,-1.36,h*.37,r*.095,warm);
        spike(X+b,Y+h*.27,kind==='vine'?.4:2.96,r*.28,r*.075);
      }break;
    case 'thorn':   // 둘레에서 가시덩굴이 안으로 휘어 듦
      for(let i=0;i<7;i++){
        const u=PI*(i+.5)/7+PI, X=cos(u)*r*.95, Y=r*.4+sin(u)*r*.22, bend=-X*.42*q;
        stroke(X,Y,X+bend*.4,Y-h*.6,5);stroke(X+bend*.4,Y-h*.6,X+bend,Y-h*1.05,4);
        spike(X+bend,Y-h*1.05,X>0?PI*.86:PI*.14,r*.3,r*.08,warm);
      }break;
    case 'tusk':case 'fang':
      for(const dir of [-1,1]){
        const X=dir*r*(1-.46*q);
        spike(X,r*.51,-PI/2-dir*.38,h*1.58,r*.22);
        if(kind==='fang')spike(X,-r*.66,PI/2+dir*.4,h*.94,r*.22,warm);
      }break;
    case 'strata':
      for(let j=-2;j<=2;j++){
        const X=d*j*.41,Y=r*.44-h*(1.02-.27*Math.abs(j)),tilt=j*r*.06;
        const width=r*.19;
        g.fillStyle(0x4c3042,a).fillTriangle(x+X-width,y+Y-tilt,x+X+width,y+Y+tilt,x+X,y+r*.48);
        for(let k=0;k<3;k++){
          const level=Y+k*h*.14,w=width*(1-.15*k);
          stroke(X-w,level-tilt,X+w,level+tilt,k?4:7,k?c:warm);
        }
        disk(X+tilt,Y-h*.23,3);
      }break;
    case 'quake':case 'pit':case 'eruption':
      g.fillStyle(0x1a0e22,a*.86).fillEllipse(x,y+r*.38,d*2,d*.61);
      for(let i=0;i<8;i++){
        const u=i*2.4;
        const X=cos(u)*d,Y=r*.38+sin(u)*d*.29;
        stroke(0,r*.38,X,Y,3);
        if(kind==='eruption')spike(X,Y,-1.52,h*(.76+i%3*.48),r*.13);
        else disk(X,Y+(kind==='pit'?1:-1)*h*(.22+i%4*.17),r*.087,i%2?c:warm);
      }break;
    case 'wave':
      for(let j=0;j<4;j++)ring(0,0,d*(.3+j*.28),j%2?c:warm);break;
    case 'eclipse':case 'skull':case 'shade':
      disk(0,0,d*.73,0x200e35);ring(0,0,d*.74);
      if(kind==='eclipse')disk(d*.21,0,d*.54,0x92284d);
      for(const j of [-1,1])spike(j*d*.4,-d*.2,j>0?2.5:.65,d*.34,d*.12,warm);
      if(kind==='skull')for(let i=-2;i<=2;i++)spike(i*d*.2,d*.38,1.57,h*.4,r*.07);break;
    case 'mirror':case 'cross':case 'rift':case 'moon':
      for(const s of [-1,1]){
        if(kind==='moon')g.lineStyle(7,c,a).beginPath().arc(x,y,d*(s===1?1:.69),-.98+s*t*5,2.2+s*t*5).strokePath();
        else if(kind==='rift')bolt(g,x+s*d*.79,y-r,x-s*d*.7,y+r,c,a,roundPhase(t));
        else slash(g,x+(kind==='mirror'?s*r*.49:0),y,.87*s,r,c,t,kind==='cross'?1:3);
      }break;
    case 'ranks':case 'cage':case 'ice':case 'hail':case 'meteor':case 'feather':
      for(let i=-2;i<=2;i++){
        const X=i*d*.39, fall=['hail','meteor','feather'].includes(kind);
        const Y=fall?-h*(1.26+.31*i):r*.39;
        if (kind==='meteor'){
          stroke(X+28,Y-h*.86,X,Y,10);disk(X,Y,12);disk(X-2,Y,6,warm);
        }else if(kind==='ranks'||kind==='cage'){
          const Z=Y-h*(kind==='cage'?1.5:.97);
          stroke(X,Y,X,Z,6);disk(X-4,Z,6);disk(X+4,Z,6);
          if(kind==='cage')stroke(-d*.9,Z+15,d*.9,Z+15,2,warm);
        }else spike(X,Y,fall?1.93:-1.57+i*.14,h*(1.5-.19*Math.abs(i)),kind==='feather'?5:r*.17);
      }break;
    case 'mushroom':case 'mist':
      for(let j=0;j<9;j++){
        const X=d*cos(2.4*j),Y=r*.28-h*(j%3+.45)*.51;
        if(kind==='mushroom')stroke(X,Y,X,Y+18,4,warm);
        g.fillStyle(c,a*(kind==='mist'?.44:.79)).fillEllipse(x+X,y+Y,36,22);
        disk(X-6,Y-4,3,warm);
      }break;
    case 'gate':case 'chain':
      for(let i=-1;i<=1;i+=2){
        const X=i*r*(1-.78*q);
        if(kind==='gate'){
          g.fillStyle(0x251c41,a).fillRect(x+X-(i<0?36:0),y-r,36,1.44*r);
          stroke(X,-r,X,r*.44,8);spike(X,-r*.2,i>0?PI:0,24,9);
        }else for(let j=1;j<=6;j++)ring(i*d*j*.18,(-.7+j*.2)*d,r*.091);
      }break;
    case 'crown':case 'nova':
      for(let j=0;j<12;j++){
        const u=tau*j/12+2*t;
        if(kind==='crown')spike((j-5.5)*d*.16,-h*.57,-1.57,r*(j%2?.48:.26),d*.095,warm);
        else spike(cos(u)*10,sin(u)*10,u,d*(j%2?1.27:.79),r*.09,j%2?c:warm);
      }
      ring(0,0,d*.71);break;
  }
}
const roundPhase=t=>Math.floor(t*13);
