// Mana spells share the gold edging of the bestiary. Two bounded layers put
// sigils under the fighters and only the moving tips in front of them.
const TAU=Math.PI*2, WHITE=0xfffce3, GOLD=0xffdc79, INK=0x211331;
const clamp=x=>Math.min(1,Math.max(0,x));
const snap=x=>Math.round(x/3)*3;
const palettes={
  meteor:[0xff5227,0xffbe46],chain:[0x7965ff,0x81edff],wall:[0x18a365,0xd5ff73],
  drum:[0xf03c74,0xffca56],guard:[0x40acff,0x86ffea],hourglass:[0x9254fc,0xffd386],
  snare:[0x429a86,0x96ff97],gust:[0x14bdb2,0xbdfffe],
};
export const spellColor=id=>palettes[id]?.[1] ?? GOLD;

function kite(g,x,y,dx,dy,width,color,alpha=1) {
  const k=width/(Math.hypot(dx,dy)||1),a=snap(x),b=snap(y);
  const p=snap(x+.3*dx-dy*k),q=snap(y+.3*dy+dx*k);
  const u=snap(x+.3*dx+dy*k),v=snap(y+.3*dy-dx*k);
  g.fillStyle(color,alpha).fillTriangle(a,b,p,q,u,v).fillTriangle(p,q,u,v,snap(x+dx),snap(y+dy));
}
function star(g,x,y,r,c) {
  if (r<2) return;
  x=snap(x);y=snap(y);
  g.fillStyle(c,.24).fillCircle(x,y,r*.62);
  kite(g,x,y-r,0,2*r,r*.22,c);
  kite(g,x-r,y,2*r,0,r*.22,c);
  g.fillStyle(WHITE,1).fillRect(x-3,y-r*.54,6,r*1.08).fillRect(x-r*.48,y-3,r*.96,6);
}
function orbit(g,x,y,r,flat,phase,color,n=12) {
  g.lineStyle(7,INK,.64).strokeEllipse(x,y,2*r,2*r*flat,40)
    .lineStyle(3,color,.94).strokeEllipse(x,y,2*r,2*r*flat,40)
    .lineStyle(2,GOLD,.85).strokeEllipse(x,y,r*1.77,r*1.77*flat,36);
  for (let i=0;i<n;i++) {
    const a=i*TAU/n+phase,dx=Math.cos(a),dy=Math.sin(a)*flat;
    const px=x+r*dx,py=y+r*dy;
    kite(g,px-8*dx,py-8*dy,dx*23,dy*23,6,i%3?color:GOLD);
    g.fillStyle(WHITE,.94).fillRect(snap(px)-2,snap(py)-2,4,4);
  }
}
function ray(g,x,y,X,Y,c,w) {
  g.lineStyle(w+6,INK,.56).lineBetween(x,y,X,Y)
    .lineStyle(w,c,.98).lineBetween(x,y,X,Y)
    .lineStyle(Math.max(2,w*.3),WHITE,.96).lineBetween(x,y,X,Y);
}

// The scene owns the tween. Stop drawing on a change of encounter, even
// when a finisher immediately opens the reward screen.
function animate(sc,ms,draw) {
  const h=sc.state.hanta,enc=sc.state.enc;
  const back=sc.add.graphics().setDepth(505),front=sc.add.graphics().setDepth(1598);
  const drop=()=>{back.destroy();front.destroy();};
  sc.tweens.addCounter({from:0,to:ms,duration:ms,onComplete:drop,onUpdate:tw=>{
    if (sc.state.enc!==enc || h!==sc.state.hanta || sc.state.phase!=='fight') {
      tw.stop();drop();return;
    }
    const t=tw.getValue(),a=clamp((ms-t)/260)*clamp(t/85);
    back.clear().setAlpha(a);front.clear().setAlpha(a);
    draw(back,front,t);
  }});
}

export function wardArt(sc,x,y) {
  animate(sc,760,(b,g,t)=>{
    const q=clamp(t/210),r=38+33*(1-(1-q)**3),p=Math.min(1,t/640);
    const points=[[-1,-.66],[0,-1],[1,-.66],[.88,.22],[.56,.75],[0,1.2],[-.56,.75],[-.88,.22]]
      .map(([i,j])=>({x:x+r*i,y:y+r*j}));
    b.fillStyle(0x228aad,.5).fillCircle(x,y,r*1.22);
    g.fillStyle(0x075981,.64).fillPoints(points,true).lineStyle(10,INK,.9).strokePoints(points,true)
      .lineStyle(6,GOLD,1).strokePoints(points,true).lineStyle(2,WHITE,1).strokePoints(points,true);
    star(g,x,y,r*.68,0x70ffee);
    for (let i=0;i<7;i++) {
      const a=i*TAU/7;
      star(g,x+Math.cos(a)*(r+55*p),y+Math.sin(a)*(r+35*p),11*(1-p),0x72ffef);
    }
  });
}

export function manaArt(sc,id,views) {
  if (!palettes[id] || !views.length || sc.skfx?.motion===false) return;
  const [deep,light]=palettes[id];
  const pts=views.slice(0,9).map(v=>({x:v.c.x,y:v.c.y-16}));
  const x=pts.reduce((a,p)=>a+p.x,0)/pts.length;
  const y=Math.max(292,Math.min(470,pts.reduce((a,p)=>a+p.y,0)/pts.length));
  const beat=id==='meteor'?700:id==='hourglass'?520:240;
  const duration=id==='hourglass'?2010:id==='drum'?1490:beat+910;
  animate(sc,duration,(b,g,t)=>{
    const charge=clamp(t/beat),p=clamp((t-beat)/820),burst=Math.sin(Math.PI*p);
    const r=128+48*charge+28*burst,phase=t*.0017;
    b.fillStyle(deep,.18).fillEllipse(x,y+44,r*2.06,r*.66);
    orbit(b,x,y+44,r,.32,phase,light);
    // A different silhouette, timing and direction for each spell.
    switch (id) {
      case 'meteor': {
        if (t<beat) {
          const k=clamp((t-220)/480)**2, a=x-260*(1-k),d=-90+(y+80)*k;
          for (let i=-2;i<=2;i++) {
            const j=i*16;
            kite(g,a+j,d-j*.5,-142-j,-216+j,21,deep,.85);
            kite(g,a+j,d-j*.5,-86-j,-135+j,11,light,.93);
          }
          star(g,a,d,56,WHITE);
        } else {
          for(let i=0;i<11;i++){
            const a=i*TAU/11,dx=Math.cos(a),dy=Math.sin(a);
            kite(g,x+dx*p*184,y+dy*p*105,dx*burst*115,dy*burst*113,8,light,.85);
          }
          for (const [i,a] of pts.entries()) {
            const u=clamp((t-beat-45*i)/540),k=Math.sin(Math.PI*u);
            if (!k) continue;
            kite(g,a.x,a.y+45,12,-k*176,26,deep,.84);
            kite(g,a.x,a.y+42,9,-k*132,14,WHITE,.94);
            star(g,a.x,a.y,25*k,light);
          }
        }
        break;
      }
      case 'chain': {
        let from={x:pts[0].x-114,y:132};
        for(const [i,a] of pts.entries()) {
          const dt=t-230-i*130;
          if (dt<0) break;
          if(dt<455) {
            let ox=from.x,oy=from.y;
            for (let j=1;j<=7;j++) {
              const k=j/7,off=j===7?0:Math.sin(j*8+Math.floor(t/66))*19;
              const u=snap(from.x+(a.x-from.x)*k+off),v=snap(from.y+(a.y-from.y)*k-off*.6);
              ray(g,ox,oy,u,v,light,11-8*dt/455);ox=u;oy=v;
            }
            star(g,a.x,a.y,55*(1-dt/455),light);
            orbit(b,a.x,a.y,38+dt*.09,1,-phase,deep,6);
          }
          from=a;
        }
        break;
      }
      case 'wall': {
        for(const [i,a] of pts.entries()) {
          const k=clamp((t-200-i*60)/300);
          if(!k) continue;
          for(const j of [-1,1]) {
            const px=a.x+j*48,py=a.y+52;
            const height=(112+28*Math.sin(i+j))*k;
            kite(g,px,py,j*22,-height,19,deep);
            kite(g,px,py,j*22,-height,8,light);
            for(const l of [1,2,3]) kite(g,px+j*l*5,py-height*l*.21,-j*38,-34*k,9,l%2?GOLD:light);
            star(g,px+j*22,py-height,14*k,light);
          }
        }
        break;
      }
      case 'drum': {
        for (let i=0;i<3;i++) {
          const k=clamp((t-beat-i*240)/630);
          if(!k||k===1)continue;
          g.lineStyle(8*(1-k)+1,light,1-k).strokeEllipse(x,y,590*k,305*k,36);
          for(let j=0;j<9;j++){
            const a=j*TAU/9+i*.3,px=x+Math.cos(a)*255*k,py=y+Math.sin(a)*116*k;
            g.fillStyle(j%2?deep:light,1-k*.6).fillEllipse(px,py,19,14)
              .fillRect(px+6,py-27,5,27).fillRect(px+10,py-27,12,7);
          }
        }
        break;
      }
      case 'guard': {
        const k=clamp((t-120)/350);
        for(const dir of [-1,1]) for(let i=0;i<7;i++){
          const a=x+dir*(25+i*8),h=y-70+i*11;
          const dx=dir*(185-14*i)*k,dy=(-118+17*i)*k;
          kite(g,a,h,dx,dy,15,deep,.9);
          kite(g,a,h-4,dx*.97,dy*.93,10,WHITE);
          kite(g,a,h,dx*.74,dy*.76,5,light);
        }
        star(g,x,y-69,53*k,GOLD);
        break;
      }
      case 'hourglass': {
        const cy=y-26,rad=135*clamp(t/430);
        orbit(b,x,cy,rad,1,-phase,light);
        for (let j=0;j<2;j++) {
          const a=-Math.PI/2-phase*(j?2:.5),len=rad*(j ? .9 : .65);
          ray(b,x,cy,x+Math.cos(a)*len,cy+Math.sin(a)*len,GOLD,6);
        }
        for (const a of pts) star(g,a.x+Math.sin(phase)*38,a.y-40-(t%540)*.1,10,light);
        break;
      }
      case 'snare': {
        for (const a of pts) {
          const k=clamp((t-180)/480);
          if(!k)continue;
          for (let j=0;j<2;j++){
            let ox=a.x,oy=a.y+48;
            for(let i=1;i<=12;i++){
              const q=i*k/12,angle=q*TAU*1.5+j*Math.PI;
              const px=a.x+Math.cos(angle)*54,py=a.y+48-88*q+Math.sin(angle)*12;
              const layer=Math.sin(angle)>0?g:b;
              layer.lineStyle(6,deep,.95).lineBetween(ox,oy,px,py)
                .lineStyle(2,light,1).lineBetween(ox,oy,px,py);
              if(i%3===0)kite(layer,px,py,Math.cos(angle)*26,-15,8,light);
              ox=px;oy=py;
            }
          }
        }
        break;
      }
      case 'gust': {
        const k=clamp((t-140)/875),cx=x-460+k*790;
        for(let i=0;i<7;i++) {
          const cy=y+74-i*30,r=30+i*19;
          for(let j=0;j<12;j++){
            const a=phase*4+i*.46+j*.25;
            const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*.28;
            const layer=Math.sin(a)>0?g:b;
            layer.lineStyle(2+j*.6,j%3?light:WHITE,.78)
              .lineBetween(px,py,cx+Math.cos(a+.28)*r,cy+Math.sin(a+.28)*r*.28);
          }
        }
        break;
      }
    }
  });
}

// 첫 각성과 연계기만 큰 궤도를 쓴다. 연계는 먼저 쓴 주문의 색을 안쪽 고리에 남긴다.
export function runeArt(sc,ev) {
  if(!(ev.crack||ev.rune)||sc.skfx?.motion===false)return;
  const c=spellColor(ev.id),second=ev.link?spellColor(ev.source):GOLD;
  const targets=[...new Set([...(ev.extra??[]),...(ev.hits??[]).map(e=>e.eid)])]
    .map(id=>sc.eViews.get(id)?.c).filter(v=>v?.visible).slice(0,4);
  const enemy=[...sc.eViews.values()].find(v=>v.c?.visible&&!v.dying)?.c;
  const friends=[...sc.uViews.values()].filter(v=>v.c?.visible&&!v.dying&&!v.onBench).map(v=>v.c);
  const ally=['guard','drum','wall'].includes(ev.id);
  const vs=targets.length?targets:ally?friends.slice(0,4):enemy?[enemy]:[];
  if(!vs.length)return;
  const pts=vs.map(v=>[v.x,Math.max(260,Math.min(494,v.y-27))]);
  const x=pts.reduce((q,p)=>q+p[0],0)/pts.length,y=pts.reduce((q,p)=>q+p[1],0)/pts.length;
  const big=ev.link||ev.awaken, light=!!globalThis.__light;
  const rays=light?6:big?16:9;
  animate(sc,big?1010:725,(back,fx,t)=>{
    const p=clamp(t/330),z=clamp((t-288)/(big?629:386)),fade=Math.sin(Math.PI*z);
    const radius=(big?121:68)*(p+.4*fade);
    if(ev.crack&&enemy){
      const X=enemy.x,Y=enemy.y-38;
      for(let k=0;k<6;k++){
        const a=TAU*k/6, r=50+z*z*108;
        const px=X+Math.cos(a)*r,py=Y+Math.sin(a)*r*.81;
        kite(fx,px,py,Math.cos(a)*22,Math.sin(a)*22,7,second,1-z);
      }
      if(z<.17)fx.lineStyle(3,GOLD,.74).strokeCircle(X,Y,54);
    }
    if(!big){
      for(const [X,Y] of pts)star(fx,X,Y-39-p*28,12*p*(1-z),c);
      return;
    }
    orbit(back,x,y+34,radius,.42,t*.0033,c,rays);
    if(ev.link)orbit(back,x,y+34,radius*.71,.44,-t*.004,second,8);
    for(let k=0;k<rays;k++){
      const a=TAU*k/rays+t*.002;
      const dx=Math.cos(a),dy=Math.sin(a),r=radius*(1+z*.66);
      const px=x+r*dx,py=y+34+r*dy*.46;
      kite(back,px,py,dx*(8+40*fade),dy*19-18-46*fade,6+fade*3,k%2?second:c);
      if(k%2===0)star(fx,px,py-110*z,13*fade,k%4?c:second);
    }
    if(!light)for(const [i,[X,Y]] of pts.entries()){
      const f=clamp((t-145-i*57)/318);
      if(f>0&&f<1){
        if(ally){
          for(const dir of [-1,1])kite(back,X+dir*10,Y+26,dir*64*f,-84*f,13,c,1-f*.58);
        }else ray(back,X-52*(1-f),Y-108*(1-f),X,Y,c,4);
      }else if(f===1)star(fx,X,Y-12-40*z,19*fade,i%2?second:c);
    }
  });
}
