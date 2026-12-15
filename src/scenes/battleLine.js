import { laneFeet } from '../logic/battlefield.js';

const clamp = (n,lo,hi) => Math.max(lo, Math.min(hi,n));

// The HUD and the moving line use the same relative health, including losses.
export function battleShare(s) {
  const remaining = list => {
    let hp=0, max=0;
    for (const o of list) {
      if (o.resting) continue;
      hp+=Math.max(0,o.hp);
      max+=o.maxHp;
    }
    return hp/(max || 1);
  };
  const us=remaining(s.field), them=remaining(s.enemies);
  return us/(us+them || 1);
}

export function advanceLine(previous,s,dt) {
  if (s.phase!=='fight' || s.charging) return 0;
  const clashes=s.clashes ?? [];
  const push=clashes.reduce((n,c)=>n+clamp(c.push,-1,1),0)/(clashes.length || 1);
  const breach=Number(!!s.collapse?.e)-Number(!!s.collapse?.u);
  const lead=battleShare(s)*2-1;
  // The common push moves both armies. Each individual lane still has play.
  const goal=clamp(205*Math.tanh(lead*2.45)+push*53+breach*42,-204,204);
  const step=(goal-previous)*(1-Math.exp(-dt*2.9));
  return previous+clamp(step,-128*dt,128*dt);
}

// Keep the front pair together and leave room between the back row and gates.
// A monotone projection preserves order even near the retreating side's edge.
export function lineX(x,shift) {
  const side=Math.sign(x-640), dist=Math.abs(x-640);
  const gap=Math.min(112,dist);
  const room=460-shift*side-112;
  const compact=1-.19*Math.min(1,Math.abs(shift)/140);
  const tail=Math.max(0,dist-gap)*Math.min(compact,room/288);
  return 640+shift+side*(gap+tail);
}

// When the last opposing tank falls, keep the back line within supporting
// distance of the advancing tank. Deep strikes do not drag the army along.
export function followBreakthrough(items,side) {
  const dir=side==='u'?1:-1;
  const team=items.filter(q=>q.side===side);
  if(team.some(q=>q.clash))return;
  const distance=Math.max(0,...team.filter(q=>q.leading).map(q=>dir*(q.x-640)));
  const step=Math.min(171,distance*.74);
  for(const q of team)if(!q.special)q.x+=dir*step;
}

export function toward(x,target,fallback=1) {
  return Math.sign((target ?? x)-x) || fallback;
}
export function facing(v) {
  return v?.facing || v?.teamFace || v?.face || (v?.eRef ? -1 : 1);
}

const standing=v=>v?.c?.visible && !v.away && !v.dying && !v.onBench && !v.sortie;
const feetX=v=>v.bx ?? v.c.x;
const feetY=v=>v.by ?? v.c.y;

// Use feet, never a weapon tip, hit recoil or a jumping body's vertical offset.
export function wallSites(sc) {
  const {state:s,uViews,eViews}=sc;
  const [top,mid,bottom]=laneFeet(sc.BF,sc.art);
  const foot=sc.BF?.foot ?? 34;
  const sites=[];
  const add=(id,x,y)=>{
    const fy=clamp(y+foot,top,bottom);
    const fx=clamp(x,110,1170);
    if(!sites.some(p=>Math.abs(p.y-fy)<42 && Math.abs(p.x-fx)<56))
      sites.push({id,x:fx,y:fy,top,bottom});
  };
  for(const c of s.clashes ?? []){
    const a=uViews.get(c.uid), b=eViews.get(c.eid);
    if(!standing(a)||!standing(b))continue;
    // A temporary rescue should not transplant the wall to the back row.
    if (a.dash || b.dash || a.dive || b.dive) {
      add(c.uid,((a.baseX??feetX(a))+(b.baseX??feetX(b)))/2,(a.baseY??feetY(a)));
      continue;
    }
    add(c.uid,(feetX(a)+feetX(b))/2,(feetY(a)+feetY(b))/2);
  }
  if(sites.length)return sites;
  // With no grapple, screen the foremost standing defender, not a raider.
  const allies=s.field.filter(u=>u.hp>0&&!u.down&&!u.resting).map(u=>uViews.get(u.uid))
    .filter(v=>standing(v)&&!v.dash&&!v.dive);
  const tanks=allies.filter(v=>v.role==='bruiser');
  const front=(tanks.length?tanks:allies).sort((a,b)=>feetX(b)-feetX(a))[0];
  if(!front) add('line',640+(sc.lineShift??0),mid-foot);
  else {
    const x=feetX(front);
    const foe=s.enemies.filter(e=>e.hp>0).map(e=>eViews.get(e.eid))
      .filter(v=>standing(v)&&!v.dash&&!v.dive&&feetX(v)>x)
      .sort((a,b)=>feetX(a)-feetX(b))[0];
    add(front.uid,x+(foe?Math.min(54,(feetX(foe)-x)/2):48),feetY(front));
  }
  return sites;
}

// A short arc of golden ramparts planted across the depth of one lane.
export function rampart(site) {
  const {x,y,top,bottom}=site;
  const center=clamp(y,top+21,bottom-21);
  return [-2,-1,0,1,2].map(i=>{
    const base=center+i*10.5;
    const scale=.84+.19*(base-top)/(bottom-top);
    return {x:x-2*i*i-i*4,y:base,h:(i===0?72:Math.abs(i)===1?53:36)*scale,w:11*scale};
  });
}

export function drawRampart(g,site,rise,alpha,now){
  for(const [i,p] of rampart(site).entries()){
    const k=clamp(rise*1.5-Math.abs(i-2)*.24,0,1);
    if(!k)continue;
    const {x,y,w}=p, h=p.h*(1-(1-k)**3), top=y-h;
    g.fillStyle(0x261428,.32*alpha).fillEllipse(x-4,y,36,12);
    g.fillStyle(0x502919,.89*alpha).fillRoundedRect(x-w-2,top-2,w*2+4,h+4,3);
    g.fillStyle(0xd87d18,.95*alpha).fillRect(x-w,top,w*2,h);
    g.fillStyle(0xffd75c,alpha).fillRect(x-w,top,w*.85,h);
    g.fillStyle(0xfff1ad,alpha).fillRect(x-w-1,top,w*2+2,4);
    for(const d of [-1,1]){
      const left=x+d*(w-3)-3;
      g.fillStyle(0x572f20,alpha).fillRect(left-1,top-6*k,8,7*k);
      g.fillStyle(0xffdb64,alpha).fillRect(left,top-5*k,6,6*k);
    }
    for(let j=12;j<h-3;j+=13)g.lineStyle(2,0x884307,.82*alpha).lineBetween(x-w,top+j,x+w,top+j);
    if(i===2){
      g.lineStyle(2,0xfff09b,alpha).strokeEllipse(x,y,38,12);
      const cy=top+2+Math.sin(now/183)*1.8;
      g.fillStyle(0x884409,alpha).fillTriangle(x-10,cy,x+10,cy,x,cy+15);
      g.fillStyle(0xfff7c2,alpha).fillTriangle(x-6,cy+1,x+6,cy+1,x,cy+10);
    }
    const flicker=(now/940+i*.36)%1;
    g.fillStyle(0xffffc9,alpha*(1-flicker)).fillRect(x+(i%2?6:-7),top-18*flicker,3,4);
  }
}
