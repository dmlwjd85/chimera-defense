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

// Follow a stable front in the nearest lane. Never follow an attacker's
// transient sprite position (lunge, rescue, dash or recoil).
export function followBreakthrough(items,side,shift=0) {
  const dir=side==='u'?1:-1;
  const team=items.filter(q=>q.side===side);
  const locked=team.filter(q=>q.clash);
  const front=locked.length?locked:team.filter(q=>q.leading);
  for(const q of team){
    if(q.special)continue;
    let nearest=null;
    for(const f of front)if(!nearest || Math.abs(f.y-q.y)<Math.abs(nearest.y-q.y))nearest=f;
    if(!nearest)continue;
    // A pushing pair moves a little beyond the shared line. After a break,
    // the whole group closes up behind its tank, even in the last lane.
    const lead=dir*(nearest.x-640-shift)+60;
    const step=locked.length?clamp(lead,-36,44):clamp(lead,0,260);
    q.x=clamp(q.x+dir*step,170,1110);
    q.y+=clamp((nearest.y-q.y)*.16,-18,18);
  }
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

// Work from feet: a jump or hit flash must not switch the kind of heal.
// Use the patient's near shoulder and leave the lane center for the attacker.
export function besidePatient(a,b){
  return Math.hypot(feetX(a)-feetX(b),feetY(a)-feetY(b))<=110;
}
export function careRoute(a,b,urgent,allies=[]){
  if(a.dive||a.dash||b.dive||b.dash||a.uRef?.stunLeft>0)return null;
  const dx=feetX(b)-feetX(a),dy=feetY(b)-feetY(a);
  if(Math.hypot(dx,dy)>(urgent?290:178))return null;
  const x=dx<0?65:-65, y=feetY(b);
  const preferred=Math.abs(dy)>35?-Math.sign(dy):y>430?-1:1;
  const group=[...allies].filter(v=>v!==a&&v!==b&&standing(v));
  const crowd=offset=>group.reduce((n,v)=>n+Math.max(0,102-Math.hypot(
    feetX(b)+x-feetX(v), (y+offset-feetY(v))*1.5
  )),0);
  // Pick once, before running, so moving teammates don't make the medic zigzag.
  const near=preferred*55;
  const swap=y-near>=283&&y-near<=524&&crowd(-near)+12<crowd(near);
  return {dx:x,dy:swap?-near:near};
}
