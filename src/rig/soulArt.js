// Pixel parts in foot-relative coordinates. Two transparent layers share one
// small texture. Expressions involving t use the animation clock, never RNG.
const {sin,cos,PI,round,abs}=Math;
const dark='#1b1227',ivory='#fff3c7',gold='#ffcb58',russet='#9a552d',white='#fffef2';
const cut=x=>Math.min(1,Math.max(0,x));
const palette={
 B:['#7ecb82','#d7ff87'],T:['#ff6921','#ffde48'],F:['#ff69a7','#7eefff'],R:['#ad82ff','#ffda81'],
 C:['#ff7043','#ffec79'],K:['#7951c4','#fda534'],O:['#3f9cff','#8afff9'],W:['#805afe','#96dfff'],
 E:['#37cce8','#fff697'],H:['#db8826','#ffe886'],A:['#7aca32','#ceffa1'],G:['#4dd19e','#ffefa5'],
 I:['#ec4947','#ffc656'],D:['#ff863e','#85faff'],M:['#f56645','#ffdb4d'],S:['#16c69d','#acf678'],
};
export const pigment=k=>palette[k]??palette.T;

// Rasterise solid pieces in horizontal runs. No subpixel blur on scales or eyes.
// 스킨을 입은 키메라: 덧그리는 뱀 머리와 목도 그 스킨의 색 띠로 바꿔 몸과 한 벌로 보이게 한다(가장 짙은 선은 그대로)
const dyes=new WeakMap();
export function dyeOf(look){
  if(!look)return null;
  if(!dyes.has(look)){
    const ramp=look.B??look.A,memo={};
    dyes.set(look,h=>memo[h]??=(()=>{
      if(!/^#[0-9a-f]{6}$/i.test(h))return h;
      const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),l=(r*.3+g*.59+b*.11)/255;
      return l<.13?h:ramp[Math.min(ramp.length-1,Math.floor((l-.13)/.87*ramp.length*1.12))];
    })());
  }
  return dyes.get(look);
}
function brushes(c,dye=null) {
  const box=(color,x,y,w=1,h=w)=>{c.fillStyle=dye?dye(color):color;c.fillRect(round(x),round(y),round(w),round(h));};
  const oval=(color,x,y,r,v=r)=>{
    r=Math.max(.55,r);v=Math.max(.55,v);
    for(let dy=-Math.floor(v);dy<=v;dy++){
      const w=round(Math.sqrt(1-(dy/(v+.3))**2)*r);
      box(color,x-w,y+dy,2*w+1,1);
    }
  };
  const poly=(color,...xy)=>{
    const ys=xy.filter((_,i)=>i%2);
    for(let y=Math.floor(Math.min(...ys));y<=Math.ceil(Math.max(...ys));y++){
      const xs=[];
      for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
        const a=xy[i+1],b=xy[j+1];
        if((y<a)!==(y<b))xs.push(round(xy[i]+(xy[j]-xy[i])*(y-a)/(b-a)));
      }
      xs.sort((a,b)=>a-b);
      for(let i=1;i<xs.length;i+=2)box(color,xs[i-1],y,1+xs[i]-xs[i-1],1);
    }
  };
  const jewel=(x,y,r,fill)=>{
    poly(dark,x,y-r-2,x+r+2,y,x,y+r+2,x-r-2,y);
    poly(gold,x,y-r-1,x+r+1,y,x,y+r+1,x-r-1,y);
    poly(fill,x,y-r+1,x+r-1,y,x,y+r-1,x-r+1,y);
    box(white,x-1,y-r*.5,2,2);
  };
  const strand=(points,width,col)=>{
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[X,Y]=points[i],n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));
      for(let j=0;j<=n;j++){
        const r=typeof width==='function'?width((i-1+j/n)/(points.length-1)):width;
        const k=Math.floor(r);
        box(col,x+(X-x)*j/n-k,y+(Y-y)*j/n-k,k*2+1);
      }
    }
  };
  return {box,oval,poly,jewel,strand};
}

// Each lineage has its own roots, resting heights and head count. The heads
// seek independently, then fold behind the shoulders during recovery.
const serpents={
 B:['#27483f','#488264','#b3e178',[[-57,-69],[-41,-94],[-16,-108]],'mane'],
 T:['#203958','#117f88','#55ffda',[[-61,-83],[-38,-111]],'fin'],
 F:['#462250','#a44387','#ffadcd',[[-80,-38],[-72,-73],[-57,-102],[-25,-116]],'tiara'],
 R:['#433a78','#8f6ad2','#ffcef4',[[-39,-121],[4,-124]],'ear'],
 C:['#67312b','#be4926','#ffca47',[[-56,-87]],'plume'],
 K:['#28225b','#5e4bb3','#82d9ff',[[-68,-73],[-44,-103]],'plume'],
 O:['#433127','#a25736','#ffd873',[[-49,-100],[3,-119]],'crown'],
 W:['#1e315e','#405ba5','#90f5ff',[[-64,-62],[-47,-90],[-20,-111]],'mane'],
 E:['#1b4454','#1d9992','#cfff77',[],'wing'],
 H:['#563327','#c87f36','#ffec94',[[-46,-112]],'horn'],
 A:['#254c42','#54a351','#edff70',[[-65,-74]],'hood'],
 G:['#1a544a','#21a87b','#ebff80',[],'wing'],
 I:['#51152b','#b3373c','#ff9c4b',[],'shell'],
 D:['#233b5a','#268599','#85fae9',[[-54,-76]],'guard'],
 M:['#4c2848','#b25562','#fed472',[[-59,-87],[-32,-110],[0,-105]],'tiara'],
};

function viper(p,roots,head,colors,open,bend,size,t) {
  const {box,oval,poly,strand}=p,[shade,body,light]=colors;
  const [x,y]=roots,[X,Y]=head,n=36,points=[];
  for(let i=0;i<=n;i++){
    const u=i/n;
    points.push([x+(X-x)*u+bend*sin(u*PI)+7*sin(u*PI*2),
      y+(Y-y)*u-7*sin(u*PI)+3*sin(PI*u)*cos(t)]);
  }
  const width=u=>size*(7-3*u+2*sin(PI*u));
  strand(points,u=>width(u)+1,dark);
  strand(points,width,shade);
  strand(points.map(([a,b])=>[a+1,b-1]),u=>width(u)*.7,body);
  strand(points.map(([a,b],i)=>[a+width(i/n)*.72,b]),1,gold);
  for(let i=2;i<=n-2;i+=4){
    const [a,b]=points[i];
    poly(light,a-3,b-2,a+2,b-2,a,b+1);
    box(shade,a-3,b+1,2,2);box(ivory,a+width(i/n)*.71,b,2,1);
  }
  const jaw=round(3*open);
  oval(dark,X,Y,10*size,8*size);oval(shade,X,Y,9*size,7*size);
  poly(dark,X-8,Y-3,X-14,Y-14,X,Y-7,X+9,Y-5,X+15,Y,X+12,Y+5,X-1,Y+6);
  poly(body,X-7,Y-2,X-12,Y-12,X-2,Y-6,X+6,Y-5,X+13,Y,X+12,Y+2,X,Y+4);
  poly(gold,X-11,Y-11,X-3,Y-6,X-6,Y-4);
  poly(light,X-7,Y-4,X-1,Y-7,X+9,Y-3,X+1,Y-3,X-4,Y);
  poly(dark,X-3,Y+3,X+13,Y+2,X+11,Y+7+jaw,X,Y+6+jaw);
  poly('#cf3152',X,Y+4,X+10,Y+3,X+9,Y+5+jaw);
  poly(ivory,X+7,Y+2,X+10,Y+2,X+9,Y+5+jaw);
  box(gold,X+2,Y+5+jaw,8,2);
  oval(dark,X+3,Y-1,3,2);box(gold,X+2,Y-2,3,3);box(white,X+3,Y-2);
  box(shade,X+11,Y,2,1);
  if(open>.52)strand([[X+11,Y+5],[X+18,Y+6],[X+22,Y+4]],0,'#fa4a65');
}

function serpentLayer(p,animal,front,t,charge,snap,base){
  const spec=serpents[animal];if(!spec)return;
  const [shade,body,light,heads,style]=spec;
  const {poly,box,oval,jewel,strand}=p;
  const [cx,cy]=base;
  if(!front){
    const fan=style==='wing'||style==='plume'||style==='fin'||style==='hood'||style==='shell';
    if(fan){
      const both=style==='wing'||style==='shell'||style==='hood';
      for(const dir of both?[-1,1]:[-1]){
        for(let i=0;i<6;i++){
          const angle=.19*i+.29+charge*.27+.06*sin(t*6.28+i);
          const r=(style==='shell'?45:62)+charge*14+(i%2?5:0);
          const x=cx+dir*(9+cos(angle)*r), y=cy-sin(angle)*r;
          const dx=dir*(6+i%3);
          poly(dark,cx-3,cy+11,x-dx,y+22,x,y-5,x+dx,y+19,cx+3,cy+14);
          poly(body,cx,cy,x-dx*.8,y+22,x,y,x+dx*.8,y+18,cx,cy+12);
          poly(light,x,y,x+dx*.7,y+19,cx,cy+8);
          poly(shade,x,y+7,x+dx*.43,y+20,cx,cy+8);
          box(gold,x-1,y+1,3,4);
          if(style==='wing'||style==='plume'){
            const X=x+(cx-x)*.22,Y=y+15;
            oval(dark,X,Y,4,6);oval(light,X,Y,3,5);oval(shade,X,Y,2,4);
            box(gold,X-1,Y-3,2,4);box(white,X-1,Y-3);
            strand([[X,Y+7],[(cx+X)*.5,(cy+Y)*.5+5],[cx,cy+5]],0,gold);
          }else if(style==='shell'){
            for(let j=1;j<=3;j++){
              const X=x+(cx-x)*j*.23,Y=y+(cy-y)*j*.23+10;
              poly(gold,X-3,Y,X,Y+2,X+3,Y,X,Y+4);
            }
          }
        }
      }
    }
    for(const [j,[x,y]] of heads.entries()){
      const h=j%2===0?1:-1,phase=2*PI*t+j*2;
      const X=x+3*sin(phase)+(13+j*5)*snap-h*5*charge;
      const Y=y+3*cos(phase)-7*charge+8*snap;
      viper(p,[cx-13+j*5,cy+9],[X,Y],spec,cut(snap*1.4+.22*sin(phase)),h*8-10,.92+.08*h,phase);
    }
    return;
  }
  // Mantles fall behind the shoulder. Each style articulates at a different joint.
  if(style==='mane' || style==='guard' || style==='fin'){
    const n=style==='guard'?3:5;
    for(let j=n-1;j>=0;j--){
      const x=cx+8-j*6,y=cy+6-j*2+sin(6*t+j);
      const X=x-6-j*(style==='fin'?2:1)-5*charge, Y=y+17-j*2-6*snap;
      poly(dark,x-8,y-7,x+7,y-6,x+4,y+7,X,Y,x-9,y+3);
      poly(body,x-7,y-5,x+5,y-5,x+3,y+6,X,Y-3,x-7,y+3);
      poly(light,x-6,y-5,x+4,y-5,X,Y-6);
      poly(shade,x-6,y-2,x+1,y,X,Y-5);
      strand([[x-6,y-5],[x-1,y-2],[x+4,y-5]],0,gold);
    }
    if(style==='guard'){
      const x=cx+10,y=cy+5;
      poly(dark,x-13,y-7,x,y-14,x+13,y-7,x+10,y+7,x,y+17,x-10,y+7);
      poly(gold,x-11,y-6,x,y-12,x+11,y-6,x+8,y+7,x,y+14,x-8,y+7);
      poly(shade,x-9,y-5,x,y-9,x+9,y-5,x+6,y+5,x,y+11,x-6,y+5);
    }
    jewel(cx+10,cy+5,6,light);return;
  }
  if(style==='wing' || style==='plume' || style==='hood'){
    const x=cx-(style==='plume'?11:8),y=cy+5;
    for(let j=0;j<3;j++){
      const X=x-26+j*8-4*charge, Y=y-8+11*j+3*sin(t*6.28+j);
      poly(dark,x-2,y-6,X+3,Y-8,X-6,Y,X+3,Y+8,x+3,y+6);
      poly(body,x-1,y-5,X+3,Y-6,X-4,Y,X+3,Y+6,x+1,y+5);
      poly(light,x,y,X+2,Y-4,X-3,Y);
      oval(shade,X+4,Y,4,4);oval(gold,X+4,Y,2,2);box(ivory,X+3,Y-1);
    }
    jewel(x,y,5,light);return;
  }
  // Scaled breastplate follows the shoulder, leaving eyes and muzzle clear.
  const r=style==='shell'?21:style==='guard'?18:style==='ear'?9:14;
  const center=style==='wing'||style==='shell'?cx-5:cx+5;
  for(let i=-2;i<=2;i++){
    const x=center+i*r*.56,y=cy+9-abs(i)*3;
    const end=y+r-abs(i)*2;
    poly(dark,x-7,y-3,x+7,y-3,x+5,end-5,x,end+2,x-6,end-6);
    poly(body,x-6,y-2,x+6,y-2,x+4,end-5,x,end,x-5,end-6);
    poly(light,x-5,y-2,x,y+1,x+5,y-2,x,end-3);
    poly(shade,x-5,y+1,x,y+4,x+5,y+1,x,end-2);
    box(gold,x-1,end-2,3,2);
  }
  for(let j=0;j<9;j++){
    const x=center+(j-4)*r*.32, y=cy+7-abs(j-4)*2.1;
    oval(dark,x,y,3,3);oval(gold,x,y,2,2);box(ivory,x-1,y-1,2,1);
  }
  jewel(center,cy+7,6,light);
  if(['horn','crown','tiara','ear'].includes(style)){
    for(let i=-1;i<=1;i++){
      const x=center+i*8-13,y=cy-23+abs(i)*3;
      poly(dark,x-6,y,x+i*5,y-15,x+5,y,x,y+5);
      poly(gold,x-4,y,x+i*5,y-11,x+3,y,x,y+3);
      box(light,x-1,y-3,3,3);
    }
  }
}

export { brushes, serpentLayer };

// Silhouettes live behind the actor. The second bloodline answers the first
// from the opposite shoulder, so the face is clear even on a narrow screen.
function mantle(p,kind,t,h,open,big,partner) {
  if (open<.04)return;
  const {box,oval,poly,jewel,strand}=p,[c,l]=palette[kind],edge=dark;
  const dir=partner?1:-1, reach=(big?1:.65)*open, pulse=sin(t*PI*2);
  const X=dir*(17+32*reach), Y=-48-35*reach;
  const line=(pts,w=2)=>{strand(pts,w,edge);strand(pts,w-1,c);};
  const feather=(x,y,xx,yy,w,fill)=>{
    const dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy)||1;
    const a=x+dx*.42,b=y+dy*.42,nx=-dy*w/len,ny=dx*w/len;
    poly(edge,x,y,a-nx,b-ny,xx,yy,a+nx,b+ny);
    poly(fill,x,y,a-nx*.82,b-ny*.82,xx-1,yy+1,a+nx*.79,b+ny*.79);
    poly(l,x,y,a+nx*.52,b+ny*.52,xx-1,yy+2);
  };
  switch(kind){
    case 'B': {
      // Sprouting branches with pairs of opening leaves.
      const pts=Array.from({length:9},(_,i)=>[dir*(12+i*6*reach+sin(i*.84)*6),-17-i*13*reach]);
      line(pts,3);
      pts.forEach(([x,y],i)=>{
        if(i<2)return;
        const d=i%2?dir:-dir;
        feather(x,y,x+d*(13+4*pulse)*open,y-16*open,6*open,c);
        if(i%3===2)jewel(x,y,3,l);
      });break;
    }
    case 'T':
      for(let j=0;j<5;j++){
        const x=dir*(14+j*9),y=-56+j*6;
        const high=(65+10*sin(t*19+j*4))*reach;
        poly(c,x-9,y,x+dir*7,y-high*.5,x+dir*21,y-high,x+dir*19,y-high*.48,x+8,y);
        poly(l,x-5,y,x+dir*16,y-high*.72,x+5,y);
        box(ivory,x+dir*20,y-high-8,3,4);
      }break;
    case 'F':
      for(let j=0;j<(big?5:3);j++){
        const u=(j-.8)*.46+sin(t*8+j)*.1;
        const x=dir*(12+65*cos(u)*reach),y=-54-67*reach*sin(u);
        oval(c,x,y,6,7);poly(c,x-6,y,x+5*pulse,y-19,x+5,y);
        oval(l,x,y,4,5);box(white,x-1,y-3,3,4);
      }break;
    case 'R':
      oval(edge,X,Y,24*reach,24*reach);oval(l,X,Y,22*reach,22*reach);
      oval('#603c87',X-dir*7,Y-6,18*reach,18*reach);
      for(let j=0;j<5;j++)jewel(X+dir*13*sin(j*1.7+t*5),Y+10+j*7,2,ivory);
      break;
    case 'C': case 'K': case 'E': case 'G': {
      const count=kind==='G'?3:kind==='K'?6:8;
      for(let j=count-1;j>=0;j--){
        const a=.22+j*(kind==='G'?.49:.2)+.26*pulse;
        const x=dir*(13+(55+11*sin(j*.7))*reach*sin(a)),y=-46-69*reach*cos(a);
        feather(dir*5,-37,x,y,(kind==='G'?17:10)*reach,j%2?c:kind==='K'?'#362061':kind==='C'?gold:'#60bfa4');
        if(kind==='E'&&j%2===0)line([[x,y],[x+dir*8,y-15],[x+dir*3,y-17],[x+dir*12,y-25]],1);
        if(kind==='K'&&j%2===1)jewel(x,y,3,c);
        if(kind==='C')oval(white,x,y,2,2);
      }
      if(kind==='G')for(let i=0;i<3;i++){
        const x=X+dir*10*sin(i+t*8),y=Y-5-i*12;
        oval(l,x,y,4,3);box(l,x+3,y-13,2,13);box(gold,x+5,y-13,5,3);
      }
      break;
    }
    case 'O': case 'H': {
      const n=kind==='O'?10:18;
      const pts=Array.from({length:n},(_,i)=>{
        const a=i/(n-1)*(kind==='H'?5.5:2.41),r=reach*(40-i*1.35);
        return [dir*(18+reach*28+r*sin(a-.75)),-64+cos(a-.75)*r-17*reach];
      });
      for(let i=1;i<n;i++){
        const r=1+(n-i)/n*9*reach;
        strand(pts.slice(i-1,i+1),r+1,edge);strand(pts.slice(i-1,i+1),r,i%2?gold:c);
        box(l,pts[i][0],pts[i][1]-r,3,3);
      }break;
    }
    case 'W':case 'D': {
      // Spectral jaws open and close independently of the main sprite.
      const x=X,y=Y-4,z=kind==='W'?c:'#cc4225',r=dir;
      poly(edge,x-22*r,y+36,x-20*r,y-8,x-13*r,y-24,x,y-11,x+17*r,y-20,x+14*r,y,x+29*r,y+4,x+10*r,y+20,x,y+14);
      poly(z,x-19*r,y+29,x-18*r,y-6,x-13*r,y-19,x,y-7,x+13*r,y-16,x+11*r,y,x+26*r,y+5,x+9*r,y+11,x,y+9);
      poly(edge,x-17*r,y-9,x-13*r,y-16,x-8*r,y-8);
      poly(edge,x+3*r,y-6,x+12*r,y-14,x+10*r,y-4);
      for(let j=0;j<3;j++){
        const X=x-(11+j*2)*r,Y=y-5+j*8;
        poly(edge,X,Y,X-15*r,Y+15,X+8*r,Y+2);
        poly(l,X,Y+2,X-10*r,Y+11,X+3*r,Y+3);
      }
      poly(edge,x-7*r,y-6,x+13*r,y,x+6*r,y+6);
      poly(l,x-4*r,y-5,x+12*r,y,x+6*r,y+3);
      box(white,x+5*r,y-1,3,2);oval(edge,x+24*r,y+4,3,2);
      poly(ivory,x+10*r,y+8,x+17*r,y+7,x+13*r,y+11+7*h);
      poly(gold,x-3*r,y+11,x+19*r,y+11+7*h,x+6*r,y+16+6*h);break;
    }
    case 'A':
      for(let i=0;i<7;i++){
        const x=dir*(9+reach*(i*9+5)),y=-11-52*reach*sin(i*.34)-16*pulse;
        const r=3+4*(i%3===1);
        oval(c,x,y,r,r);oval('#339ca6',x,y,r-2,r-2);box(white,x-2,y-3,3,2);
        feather(0,-9,x,y,6,c);
      }break;
    case 'I':
      for(let i=0;i<4;i++){
        const x=dir*(16+reach*i*15),y=-56-reach*(52-i*11);
        line([[dir*8,-9],[x,y]],2);feather(x-3*dir,y+9,x+dir*6,y-17,6,c);jewel(x,y,3,l);
      }break;
    case 'M':
      for(let i=0;i<5;i++){
        const a=t*PI*2+i*1.26,x=X+18*cos(a),y=Y+20*sin(a);
        oval(russet,x,y,12,9);oval(gold,x,y-3,11,8);oval(ivory,x-3,y-5,6,4);
      }
      line([[X+16*dir,-19],[X-13*dir,Y-47*reach]],4);
      jewel(X-13*dir,Y-47*reach,5,gold);break;
    case 'S':
      viper(p,[0,-23],[X+5*pulse,Y-25*reach],['#094851','#0da087',l],h,dir*27,1,t*8);
      break;
  }
}

const W=208,H=168,ox=104,oy=153;
let serial=0;
export class SoulArt {
  constructor(view) {
    const {scene,container,sprite}=view;
    const key='soul-ink-'+(++serial);
    this.texture=scene.textures.createCanvas(key,W*2,H);
    this.texture.setFilter(1);
    this.images=[0,1].map(i=>{
      this.texture.add('layer'+i,0,W*i,0,W,H);
      const im=scene.add.image(0,0,key,'layer'+i).setOrigin(ox/W,oy/H);
      if(i)container.add(im);else container.addAt(im,container.getIndex(sprite));
      return im;
    });
    sprite.once('destroy',()=>{
      for(const im of this.images)if(im.scene)im.destroy();
      if(scene.textures?.exists(key))scene.textures.remove(key);
    });
  }
  render(view,pose,scale) {
    const {inst,sprite}=view,f=inst.form,cur=inst.cur;
    const t=cur.t/cur.dur,big=!!cur.clip.big,phase=cur.clip.beat??.48;
    const active=!!cur.clip.form;
    const snake=f.a!==f.b && f.pair.includes('S') ? f.pair.replace('S','') : '';
    const show=!pose.silhouette && (active || (snake && !['down','fall'].includes(cur.name)));
    for(const im of this.images){
      im.setVisible(!!show);
      if(show)im.setScale(scale*pose.facing,scale).setRotation(sprite.rotation).setAlpha(pose.alpha)
        .setPosition(sprite.x,sprite.y);
    }
    if(!show)return;
    const frame=Math.floor(t*(active ? big?25:15:12));
    const code=cur.name+'_'+frame;
    if(this.prev===code && this.look===view.skinLook)return;
    this.look=view.skinLook;
    this.prev=code;
    const c=this.texture.context,p=brushes(c),ps=view.skinLook?brushes(c,dyeOf(view.skinLook)):p;
    c.clearRect(0,0,W*2,H);
    const charge=active?sin(PI*cut(t/phase)):0;
    const strike=active?Math.max(0,1-abs(t-phase)*5):0;
    const open=active?cut(t*4)*cut((1-t)*3):0;
    const [,,,h,left,top]=inst.dot.rects[pose.frame];
    const root=[Math.max(-8,Math.min(8,left+sprite.width*.5)),Math.max(-72,Math.min(-26,top+h*.59))];
    const [first,last]=cur.clip.second?[f.b,f.a]:[f.a,f.b];
    c.save();c.translate(ox,oy);
    if(active && !(big && (f.id==='fox_spirit'||f.id==='tiger_spirit'))){
      if(!(snake && first==='S'))mantle(p,first,t,strike,open,big,false);
      if((big || f.a!==f.b) && !(snake && last==='S')){
        mantle(p,last,t+.08,strike,open*cut((t-.1)*5)*(big?1:.67),big,true);
      }
    }
    if(snake)serpentLayer(ps,snake,false,t,charge,strike,root);
    c.translate(W,0);
    if(snake)serpentLayer(ps,snake,true,t,charge,strike,root);
    if(active){
      const [ink,shine]=palette[last];
      for(let i=0;i<(big?12:6);i++){
        const a=i*2.4+t*5,x=cos(a)*(37+23*open),y=-41+sin(a)*50*open-14*charge;
        if(x>5 && y<-36 && y>-85)continue;
        if(open>.25)p.box(i%2?ink:shine,x,y,2,2+round(3*strike));
      }
    }
    c.restore();
    if(view.scene.game.renderer.gl)this.texture.refresh();
  }
}
