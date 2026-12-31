import { reducedMotion } from '../logic/gait.js';
import { repertoire, formKey } from '../rig/repertoire.js';
import { bossArts } from '../logic/bossArts.js';
// No simulation RNG. A visual sequence can be replayed in the collection.
import { signature } from './combatStyle.js';
import { clamp, ease, edge, slash, sparks, crescent, warm } from './stormInk.js';

export const forms = {
  slime: ['dive','push','slam'],
  bear: ['sweep','slam','push'], tiger: ['claw','bite','slam'], fox: ['claw','bite','kick'],
  rabbit: ['kick','dive','slam'], rooster: ['dive','kick','sweep'], crow: ['dive','claw','sweep'],
  bison: ['push','slam','sweep'], wolf: ['bite','claw','dive'], eagle: ['dive','claw','sweep'],
  bighorn: ['push','sweep','slam'], frog: ['dive','slam','kick'], grasshopper: ['kick','dive','sweep'],
  ant: ['bite','push','slam'], dog: ['sweep','push','bite'], monkey: ['sweep','kick','slam'], snake: ['bite','sweep','dive'],
};
export const foes = {
  normal: ['sweep','slam',0xe183ff], fast: ['claw','dive',0xff7988], tough: ['push','slam',0xb4d686],
  swarm: ['bite','dive',0x99e347], flying: ['dive','sweep',0xf381d9], healer: ['sweep','push',0x89ffc9],
  bat: ['dive','bite',0xcb89ff], skeleton: ['sweep','push',0xffe18b], ghost: ['dive','claw',0x7feffb],
  zombie: ['bite','push',0xa3c165], wisp: ['dive','sweep',0x70f5eb],
  burr: ['push','sweep',0xd9a35c], pinecone: ['sweep','slam',0xe0b070], mud: ['push','slam',0xb98a5e], toad: ['sweep','push',0x9be34a],
  pumpkin: ['sweep','push',0xffa040], cactus: ['sweep','kick',0x9cff6b], scorpion: ['claw','dive',0xffc46a], snowman: ['sweep','slam',0xcdeeff],
  gargoyle: ['dive','claw',0xb8c4e0], salamander: ['bite','dive',0xff8a3a], imp: ['sweep','push',0xc79bff], miner: ['sweep','dive',0xffd08a],
  miniboss: ['push','bite',0xaff35d], boss_boar: ['push','slam',0xff982f], boss_bat: ['dive','bite',0xd480ff],
  boss_shadow: ['claw','dive',0xb171ff], boss_bone: ['sweep','slam',0xffe3ab], boss_frost: ['dive','sweep',0x71eeff],
  boss_lich: ['sweep','claw',0xcf71ff], boss_lava: ['slam','push',0xff591c], boss_witch: ['sweep','dive',0x62fda7],
  boss_knight: ['sweep','push',0x91a8ff], boss_gate: ['push','sweep',0xe678ff], boss_mole: ['slam','claw',0x6fd2ff],
  overlord: ['bite','sweep',0xff8141], destroyer: ['claw','slam',0xff384d],
};
export const actions = {
  // draw back, reach, elevation, pitch on contact, recovery seconds, horizontal knock, vertical knock
  sweep: ['앞발 후리기',9,13,7,10,.26,23,8],
  slam: ['내려찍기',8,8,26,14,.34,13,20],
  push: ['밀어붙이기',13,17,2,7,.32,34,5],
  bite: ['물어채기',6,15,5,4,.25,12,6],
  claw: ['할퀴기',7,12,11,9,.21,19,11],
  dive: ['덮치기',10,15,26,12,.3,24,12],
  kick: ['뛰어차기',7,11,21,-9,.26,27,16],
  shot: ['원거리 공격',6,4,7,-4,.23,12,6],
};

export function strikeFor(unit, turn, ev = {}) {
  const enemy = foes[unit.id];
  const parts = unit.parts?.length ? unit.parts : [unit.speciesId];
  const id = unit.kind==='weak'?'slime':parts[turn % parts.length];
  const form = forms[id] ?? forms.bear;
  // Ranged casters keep their distance. Alternate the predator's finishing
  // swipe and snap on return hunts, without changing which turn is a shot.
  let k = ev.technique || (ev.melee === false ? 'shot' : enemy ? enemy[turn % 2] : form[turn % form.length]);
  if (turn%3===2 && (ev.technique==='bite' || ev.technique==='claw')) k=k==='bite'?'claw':'bite';
  const [label,back,reach,arc,angle,seconds,knock,hop] = actions[k];
  const sig = signature(unit, id);
  const lineage=repertoire[formKey(unit)], kit=unit.boss && bossArts[unit.id];
  const move=kit?kit[1+turn%2]:lineage && turn%3===0?lineage.normal:label;
  return { k, label:move, lineage, turn, id:enemy?unit.id:id, back, reach, arc, angle, seconds, knock, hop,
    boss:!!unit.boss, ink:enemy?.[2] ?? sig.ink, accent:enemy ? warm : sig.accent };
}

// -1..0 preparation / 0..1 recovery. The two curves meet at the hit frame.
// Keep the supporting foot planted while the shoulders load, then follow through.
export function attackPose(s,p) {
  // A short negative step, a fast acceleration to contact, then a single
  // settling step. A hand-animated boss with a zero stroke stays planted.
  const chase = s.k==='claw' || s.k==='bite' || s.k==='dive';
  const weighty = s.k==='push' || s.k==='slam';
  const wind = Math.sin(Math.PI * ease((p+1)/(weighty ? .77 : .66)));
  const snap = Math.sin(Math.PI * ease((p+.42)/.42));
  const follow = Math.sin(Math.PI * ease((p-.04)/.96));
  const hit = ease((p+.56)/.56) * (1-ease((p-.1)/.9));
  const lift = Math.sin(Math.PI * ease((p+.86)/(.86+(s.k==='kick'?.46:s.k==='dive'?.21:0))));
  const recoil = Math.sin(Math.PI * ease(p));
  const pull = (s.k==='bite' ? 12*recoil : s.k==='shot' ? 7*recoil : 0) * Math.min(1,s.reach/5);
  const plant = (s.k==='slam' ? 5 : s.k==='push' ? 3 : 0) * Math.min(1,s.arc/2);
  const weight = s.boss ? 1.28 : 1;
  return {
    x:(s.reach*(hit+snap*.17-follow*.13)-s.back*wind*(chase?1.48:1.24)-pull)*weight,
    y:(wind*Math.min(6,s.back)-lift*s.arc*(chase?1.23:1)+plant*hit)*weight,
    tilt: s.angle*(hit-.94*wind-.31*recoil+.23*snap) - lift*Math.min(s.arc,s.k==='slam'?13:4),
  };
}
export function beginStroke(v,s,dir,ms,speed) {
  const wait = Math.max(0,ms)/1000;
  return v.stroke = {s,dir,wait,elapsed:0,speed,weight:reducedMotion() ? .45 : 1,wind:Math.min(wait,.32/speed),landed:false};
}
export function releaseStroke(v,stroke) {
  if (stroke && v.stroke===stroke) { stroke.landed=true; stroke.elapsed=0; }
}
// The rig already plays the hit drawing. Tilt the whole drawing away from
// the blow, then settle it over the feet. Never advance the knockback clock.
export function recoilOf(kick) {
  const p = clamp(kick.t / kick.dur);
  if (p >= 1 || !kick.px) return 0;
  const force = Math.min(1, Math.abs(kick.px) / 30);
  return Math.sign(kick.px) * (3 + 4 * force) *
    (1 - ease(p / .52) - .24 * Math.sin(Math.PI * ease((p - .28) / .72)));
}
export function applyStroke(v,body,dt,active) {
  const a = v.stroke;
  if (!active) v.stroke = null;
  body.x = 0;
  if (!active) return;
  if (v.kick?.dur && !v.eRef?.boss && !v.dive &&
      (v.rig?.inst?.motion === 'hit' || v.rig?.inst?.motion === 'stagger') && !reducedMotion()) {
    const lean = recoilOf(v.kick);
    body.x += lean;
    body.angle += lean * 1.24;
  }
  if (!a) return;
  a.elapsed += dt;
  const p = a.landed ? a.elapsed*a.speed/a.s.seconds : Math.min(0,(a.elapsed-a.wait)/Math.max(.001,a.wind));
  if (p>=1 || a.elapsed>a.wait+1) {v.stroke=null;return;}
  if (p<=-1) return;
  const pose = attackPose(a.s,p);
  body.x += pose.x*a.dir*a.weight;
  body.y += pose.y*a.weight;
  body.angle += pose.tilt*a.dir*a.weight;
}

// Seats still belong to the simulation. Both animals walk opposite arcs about
// the same segment and land exactly at their new feet, even across rows.
export function exchangePath(x,y,tx,ty,t) {
  const d=Math.max(1,Math.hypot(tx-x,ty-y));
  const u=ease(t), side=Math.min(42,d*.27)*Math.sin(Math.PI*u);
  return {x:x+(tx-x)*u+(ty-y)*side/d,y:y+(ty-y)*u-(tx-x)*side/d};
}

export function drawContact(g,s,x,y,dir,p,heavy=false) {
  const {ink,accent,k}=s, a=1-p, r=heavy || s.boss ? 82 : 55;
  const q=ease(p*2.1);
  if (k==='bite') {
    const gap=(.23+.34*(1-ease(p*4)))*r;
    for(const side of [-1,1])for(const j of [-1,0,1]){
      const X=x+j*r*.28, Y=y+side*gap, tip=Y-side*r*(j===0?.21:.31);
      g.fillStyle(ink,a).fillTriangle(X-8,Y,X+8,Y,X+dir*4,tip);
      edge(g,X-dir*6,Y,X+dir*4,tip,accent,2,a);
    }
  } else if (k==='slam') {
    const b=y+28;
    edge(g,x,y-r*a,x,b,ink,8,a*a);
    g.lineStyle(4,ink,a).strokeEllipse(x,b,2*r*(.3+q),r*.42);
    for(const side of [-1,1])for(let i=1;i<=3;i++){
      const X=x+side*i*r*.32*q;
      const h=r*(1-i*.18)*Math.sin(Math.PI*Math.sqrt(p));
      g.fillStyle(i%2?ink:accent,a).fillTriangle(X-8,b,X+8,b,X+side*13,b-h);
    }
  } else if (k==='push') {
    for (let i=0;i<3;i++) {
      const X=x+dir*(q*r-18*i);
      for (const side of [-1,1]) edge(g,X-dir*22,y+side*r*.52,X,y,ink,5-i,a);
    }
  } else if (k==='sweep'||k==='kick') {
    crescent(g,x,y,dir,k==='kick',r*1.5,ink,p);
    slash(g,x,y,(k==='kick'?-.61:.21)*dir,r,accent,p,1);
  } else if(k==='shot'){
    g.lineStyle(3,ink,a).strokeCircle(x,y,6+q*r*.57);
    slash(g,x,y,.65*dir,r*.53,ink,p,1);
  } else slash(g,x,y,(k==='claw'?-.85:1.1)*dir,r*1.13,ink,p,3);
  sparks(g,x,y,ink,p,r,heavy ? 12 : 7);
}

// Nine independently arcing fox-fires or expanding sound fronts from the jaw.
export function drawMyth(g,id,x,y,X,Y,p,scale=1) {
  if(p<=0 || p>=1) return;
  const fox=id==='fox';
  for(let i=0;i<(fox?9:4);i++){
    const t=clamp((p-i*(fox?.035:.08))/.71);
    if(!t || t>=1) continue;
    const u=ease(t), a=Math.sin(Math.PI*t);
    const xx=x+(X-x)*u, yy=y+(Y-y)*u;
    if(fox){
      const h=scale*(i-4)*20;
      const dx=32*scale, dy=h*Math.sin(Math.PI*u);
      edge(g,xx-dx,yy+dy-h*.16*Math.cos(Math.PI*u),xx,yy+dy,i%2?0xff83d2:0x58f6ff,6*scale,a);
      g.fillStyle(0xffffff,a).fillCircle(xx,yy+dy,4*scale);
    } else {
      const h=scale*(16+70*u);
      g.lineStyle(6*scale,0xffaf26,a).strokeEllipse(xx,yy,h*.8,2*h);
      g.lineStyle(2*scale,0xfff5ad,a).strokeEllipse(xx+3,yy,h*.8,2*h);
    }
  }
}

// A sustained wrestling pose has no hit event. Make a one-shot copy only for
// offensive use, leaving the original loop intact for the push contest.
// Bosses drawn with a full set of their own blows (bm_*, 2026-12-25 boar).
const BM = (inst) => Object.keys(inst.set).filter((k) => k.startsWith('bm_') && inst.set[k].events?.some((e) => e[1] === 'hit'));
export const drawnBoss = (inst) => !!inst?.set?.bm_stagger;
// The picture already lunges and leans. The code must not tilt it again.
export const stillStroke = (s) => ({ ...s, back: 0, reach: 0, arc: 0, angle: 0 });
/** When the picture of a cast lands (seconds from its first frame). */
export const castBeat = (inst, key) => inst?.set?.[key]?.events?.[0]?.[0] ?? .48;
export function attackClip(inst, s, second = false) {
  if (!inst?.set) return 'attack';
  if (s.boss && drawnBoss(inst)) { const all = BM(inst); return s.clip && inst.set[s.clip] ? s.clip : all[(s.turn ?? 0) % all.length]; }
  if (s.k === 'shot' && inst.set.shot) return second ? 'shot2' : 'shot';      // 원거리: 쏘는 동작
  if (inst.form || inst.dot?.alive?.clips?.b1) return second?'attack2':'attack';      // 살아 있는 도트: 평타 묶음 · 강타 묶음이 차례로 돎
  if (s.boss && inst.set.move && (inst.set.skill || inst.set.attack)) {
    // Preload with claws on the ground, bound off the moving frames, then
    // use the actual contact and recoil frames of this boss and difficulty.
    const key='boss_'+s.k+(s.turn%2?'_alt':'');
    if(!inst.anims[key])inst.anims[key]=bossSequence(inst.set,s.k,s.id,s.turn%2);
    return key;
  }
  if ((s.k==='push' || s.k==='sweep') && inst.set[s.k]) {
    const key='strike_'+s.k;
    const clip=inst.set[s.k];
    if (!inst.anims[key]) inst.anims[key]={...clip,loop:false,events:[[clip.durs.slice(0,Math.floor(clip.frames.length*.52)).reduce((a,b)=>a+b,0),'hit']]};
    return key;
  }
  return second && inst.set.attack2 ? 'attack2' : 'attack';
}

// The crown rises with each phase. Draw it behind the silhouette, with the
// same three facets on the boss and on the marked lane during a charge.
export function bossAura(g,id,x,y,phase,charge,clock,size=1) {
  const ink=foes[id]?.[2] ?? 0xff9153, n=phase+2;
  const r=size*(68+phase*6+charge*23);
  const power=.28+phase*.07+charge*.39;
  g.lineStyle(2,ink,power).strokeEllipse(x,y,r*2,r*.49);
  for (let i=0;i<2*n;i++) {
    const t=clock*.0013+i*Math.PI/n;
    const X=x+r*Math.cos(t), Y=y+.24*r*Math.sin(t);
    const h=(i%2?14:24)*(1+charge*2)*size;
    g.fillStyle(ink,power).fillTriangle(X-5,Y,X+5,Y,X+Math.cos(t)*10,Y-h);
    g.fillStyle(warm,power).fillRect(X-1,Y-h,3,4);
  }
  if (charge>0) {
    const c=y-r*.92;
    g.lineStyle(4,ink,charge*.72).strokeCircle(x,c,r);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+clock*.002;
      const X=x+r*Math.cos(a), Y=c+r*Math.sin(a);
      edge(g,X,Y,X+Math.cos(a)*r*.2,Y+Math.sin(a)*r*.2,ink,4,charge);
    }
  }
}

export function bossSequence(set,kind,id,second=false) {
  const charge=kind==='push', leap=kind==='dive', crush=kind==='slam';
  const step=set.move.frames, cast=(set.skill ?? set.attack).frames;
  const attack=(set.attack ?? set.skill).frames;
  const wind=charge ? [cast[0],cast[2],cast[1],cast[2],step[0],step[Math.floor(step.length/2)]] :
    leap ? [step[0],step[1],cast[0],cast[2]] :
    crush ? [cast[0],cast[1],cast[2],cast[3]] : attack.slice(0,Math.ceil(attack.length*.44));
  // Four-frame higher tier skins still need a contact and a recovery.
  const release=charge || crush?cast.slice(Math.floor(cast.length/2)):attack.slice(Math.floor(attack.length*.46));
  const gait=bossArts[id]?.[0] ?? 'jc';
  if(second && wind.length>2)wind.splice(1,0,step[0],step[1]);
  const hit=charge?.39:crush?.37:leap?.28:kind==='bite'?.21:.25;
  const frames=[...wind,...release];
  const durs=frames.map((_,i)=>i<wind.length?hit/wind.length:i===wind.length?.106:.062);
  return {frames,durs,events:[[hit,'hit']],form:{gait},second:!!second,beat:hit/durs.reduce((a,b)=>a+b)};
}

// Distinct windups and exits for the two casts. They are clocked by bossWarn,
// not by the normal attack event queue, so they cannot release a queued hit.
export function bossCast(inst,id,index) {
  const s=inst?.set;
  if(drawnBoss(inst))return typeof index==='string' && s['bm_'+index]?'bm_'+index:BM(inst)[index?1:0];
  if(!s || !bossArts[id])return 'skill';
  const key=index?'boss_spell_b':'boss_spell_a';
  if(inst.anims[key])return key;
  const phase=(s.skill??s.attack).frames, main=(s.attack??s.skill).frames;
  const prep=index?main:s.move.frames, tail=index?s.move.frames:main;
  const pick=(cells,q)=>cells[Math.round(q*(cells.length-1))];
  const frames=Array.from({length:25},(_,j)=>{
    if(j<5)return pick(prep,j*.115);
    if(j>19)return pick(tail,.6+.4*(j-20)/4);
    const t=(j-5)/14;
    return pick(phase,index?t**1.35:t**.72);
  });
  inst.anims[key]={frames,durs:frames.map(()=>.04),beat:.48,big:true,second:!!index,form:{gait:bossArts[id][0]}};
  return key;
}

// A free tank intercepts on the low side, the former target springs past on
// the high side. walkTo still limits velocity. Don't pull distant lanes apart.
export function guardChange([front,rear],tank,elapsed) {
  const d=Math.hypot(front.x-rear.x,front.y-rear.y);
  if(elapsed<0 || elapsed>1.12 || d>265 || d<36)return null;
  const [a,b]=tank?[front,rear]:[rear,front];
  return exchangePath(a.x,a.y,b.x,b.y,Math.min(1,elapsed/.67));
}
