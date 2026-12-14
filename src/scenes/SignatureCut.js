// A screen-space mini stage. The cast is reconstructed from the actual combat
// event and live rigs; no simulation state or attack results are written here.
import { PortraitBank, opening, reveal } from './PortraitCut.js';
import { activeBonds } from '../logic/mods.js';
import { unitRig, enemyRig, enemyFaceRig } from './rigs.js';
import { titleStyle, style } from './ui.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';
import { signature, partners, backdrop } from './combatStyle.js';
import { mix, ease, clamp, edge, slash, shield, bolt, sparks, warm } from './stormInk.js';

const { sin, cos, PI } = Math;
const roleInkGreen = 0x7bffbf;
const steel = 0x050c21;
const close = new Set(['pounce','fang','rush','quake','lances']);
const guard = new Set(['bastion','ward','wall']);
const support = new Set(['dawn','anthem']);

// Use an actual pose rather than an icon, including the current tier of the enemy.
function actor(sc, parent, unit, enemy, size) {
  const box=sc.add.container(0,0);
  parent.add(box);
  const rig=enemy ? enemyRig(sc,unit,box,220,.68) : unitRig(sc,unit,box,.64);
  if(!rig){box.destroy();return null;}
  const r=rig.inst;
  r.setFacing?.(enemy ? enemyFaceRig(rig,rig.faceId ?? unit.id) : 1);
  r.play('idle',{loop:true});
  rig.view.update(0);
  const b=box.getBounds();
  const base=Math.min(size/Math.max(20,b.height),size*1.64/Math.max(20,b.width),2.6);
  return {
    unit, box, rig, base,
    play(...names) { r.play(names.find(name=>r.anims[name]) ?? 'idle'); },
    pose(dt,x,y,k=1) { box.setPosition(x,y).setScale(base*k);rig.view.update(dt); },
  };
}

// All sixteen animal lineages have a signature. A chimera layers the second
// motif behind the primary used by teamUlt on this particular activation.
export function motif(g, motion, ink, x, y, p, phase) {
  const a=1-ease((p-.4)/.6), d=ease(p*2.7), r=35+126*d;
  switch(motion) {
    case 'bolt':
      for(let i=-1;i<=1;i++)bolt(g,x+i*137,y-340,x+i*55,y+55,ink,a,phase+i);
      break;
    case 'ray':
      for(let i=-1;i<=1;i++)edge(g,x-532,y+i*16,x+272*d,y+i*12,ink,i?3:18,a);
      break;
    case 'vortex': case 'coil':
      for(let i=0;i<11;i++){
        const angle=p*9+i*2.4, size=motion==='vortex'?175-i*8:123;
        const X=x+cos(angle)*size, Y=y+sin(angle)*45+(i-5)*18;
        g.fillStyle(ink,a*.7).fillCircle(X,Y,14,9).fillStyle(warm,a).fillCircle(X,Y,6,7);
        if(motion==='coil')g.lineStyle(4,ink,a*.6).strokeEllipse(x,Y,size*2,45,22);
        else edge(g,X,Y,X+sin(angle)*54,Y-cos(angle)*28,ink,6,a);
      }
      break;
    case 'ward': case 'wall': case 'bastion':
      shield(g,x,y,84+24*d,ink,a);
      if(motion==='wall')for(const side of [-1,1])shield(g,x+side*124,y+22,69,ink,a);
      if(motion==='bastion')g.lineStyle(6,ink,a).strokeEllipse(x,y,r*2.4,r*2.4,42);
      if(motion==='ward')for(const side of [-1,1])edge(g,x+side*47,y-16,x+side*145,y-99*d,ink,10,a);
      break;
    case 'dawn': case 'anthem':
      for(let i=0;i<9;i++){
        const X=x+cos(i*2.4+p)*191, Y=y+84-(i%4*28)-133*d;
        if(motion==='dawn'){
          g.fillStyle(ink,a).fillRect(X-4,Y-14,8,28).fillRect(X-14,Y-4,28,8);
        }else{
          g.fillStyle(ink,a).fillEllipse(X,Y,24,16,12).fillRect(X+9,Y-35,4,36).fillTriangle(X+9,Y-35,X+30,Y-21,X+9,Y-25);
        }
      }
      g.lineStyle(6,ink,a).strokeEllipse(x,y+92,3*r,77,36);
      break;
    case 'moon': case 'snare':
      g.fillStyle(steel,a*.9).fillEllipse(x,y+75,2*r,.58*r,32);
      for(let i=0;i<5;i++){
        g.lineStyle(4,ink,a*.74).strokeEllipse(x,y+74-i*14,2*r-i*11,.62*r,32);
        if(motion==='snare')edge(g,x-124+i*57,y+76,x+102-i*46,y-131*d,ink,4,a);
      }
      break;
    case 'lances':
      for(let i=-2;i<=2;i++)edge(g,x-151+i*43,y+116,x+93*d+i*43,y-133*d,ink,8,a);
      break;
    case 'quake': case 'rush':
      for(let i=0;i<15;i++){
        const h=(.3+.7*Math.abs(sin(i*37)))*173*sin(PI*p);
        const X=x+(i-7)*24,Y=y+100-Math.abs(i-7)*3;
        g.fillStyle(ink,.76*a).fillTriangle(X-14,Y,X+14,Y,X+(motion==='rush'?94:8),Y-h);
      }
      g.lineStyle(6,ink,a).strokeEllipse(x,y+88,r*3,r*.67,36);
      break;
    case 'pounce': case 'fang':
      slash(g,x,y,-.65,210,ink,p);
      if(motion==='fang')slash(g,x-44,y+32,.59,151,ink,p,1);
      break;
  }
}

export class SignatureCut {
  constructor(sc) {
    this.sc=sc;
    this.next=0;
    this.seen=new Map();
    this.portraits = new PortraitBank();
  }
  start(u,ev,kind,finish) {
    const sc=this.sc, s=sc.state;
    if(this.shot || sc.time.paused || sc.live || sc.sangun || sc.closing || sc.detailHold || sc.lessonHold ||
       sc.leaving || sc.finaleOn() || s.phase!=='fight' || sc.time.now<this.next) return false;
    const clash=ev.type==='clashUlt';
    if(!clash && u.kind!=='chimera' && u.stage!=='spirit')return false;
    if(clash && !ev.join?.length && !ev.finish && ev.auto)return false;
    const target=s.enemies.find(e=>e.eid===ev.eid) ?? sc.eViews.get(ev.eid)?.eRef;
    if(!target || sc.D.enemyById[target.id]?.animal || sc.D.enemyById[target.id]?.chimera)return false;
    const crew=partners(s,u,ev,activeBonds(s,sc.D));
    const sig=signature(u,kind);
    const key=[u.speciesId,sig.id,...crew.map(o=>o.unit.speciesId)].join('/');
    if(sc.time.now<(this.seen.get(key) ?? 0))return false;

    const root=sc.add.container(0,0).setDepth(3220);
    try {
      const curtain=sc.add.rectangle(640,360,1280,720,steel,1).setInteractive();
      root.add(curtain);
      const bgKey=backdrop(sc);
      const bg=sc.textures.exists(bgKey)?sc.add.image(640,360,bgKey).setAlpha(.54):null;
      if(bg)root.add(bg);
      const back=sc.add.graphics(), stage=sc.add.container(0,0), ink=sc.add.graphics();
      root.add([back,stage]);
      const glow = sc.textures.exists('fx-flare') ? sc.add.image(0,0,'fx-flare').setBlendMode('ADD') : null;
      if(glow)root.add(glow);
      root.add(ink);
      const foe=actor(sc,stage,target,true,target.boss?281:216), hero=actor(sc,stage,u,false,213);
      if(!foe || !hero){root.destroy();return false;}
      const mates=crew.map(o=>({...o, actor:actor(sc,stage,o.unit,false,170)})).filter(o=>o.actor);
      const title=sc.add.text(640,89,ev.name || '필살 일격',titleStyle(47,'#fff4d3',{stroke:'#110716',strokeThickness:8})).setOrigin(.5);
      const bond=mates.map(o=>o.name).join(' · ');
      const tag=sc.add.text(640,37,bond || (u.kind==='chimera'?'키메라 필살기':clash?'힘싸움 필살기':'영물 필살기'),style(20,'#ffda86')).setOrigin(.5);
      const cast=[u.stats.name,...mates.map(o=>o.unit.stats.name)].join('  ×  ');
      const caption=sc.add.text(640,659,cast,style(28,'#fff2d7',{stroke:'#050913',strokeThickness:4})).setOrigin(.5);
      const victim=sc.add.text(965,578,target.name ?? sc.D.enemyById[target.id]?.name ?? '',style(21,'#ffc6b9',{stroke:'#050913',strokeThickness:5})).setOrigin(.5);
      caption.setScale(Math.min(1,855/caption.width));
      root.add([title,tag,caption,victim]);
      const art = opening(sc, root, this.portraits, u, mates, ink);
      const shot=this.shot={root,bg,back,ink,glow,stage,hero,foe,mates,sig,title,tag,victim,caption,finish,art,started:sc.time.now,clock:0,beat:0,
        duration:((mates.length?2.14:1.68) + (art ? .56 : 0))/Math.sqrt(sc.speed || 1)};
      curtain.on('pointerdown',(_p,_x,_y,event)=>event.stopPropagation());
      curtain.on('pointerup',(_p,_x,_y,event)=>{event.stopPropagation();shot.skip=true;});
      root.add(sc.add.text(1238,668,'건너뛰기  〉',style(18,'#d4cfe2')).setOrigin(1,.5));
      this.next=sc.time.now+shot.duration*1000+3850;
      this.seen.set(key,this.next+4900);
      sfx('hold');
      this.paint(shot,0);
      sc.time.paused=true;
      return true;
    } catch(e) {
      this.shot=null;root.destroy();console.warn('signature fallback',e);return false;
    }
  }
  tick(dt) {
    const q=this.shot;
    if(!q)return false;
    q.clock+=dt;
    if(!q.skip && q.clock<q.duration){
      try {this.paint(q,dt);return true;} catch(e){console.warn('signature fallback',e);}
    }
    this.shot=null;
    q.root.destroy();
    this.sc.time.paused=false;
    // Phaser pauses timer events but still advances Clock.now. Preserve the
    // remaining time of damage indicators and delayed knockouts, even on skip.
    const ms=this.sc.time.now-q.started;
    this.sc.clar.deferHits(ms);
    for (const view of this.sc.eViews.values()) if(view.holdDeath>q.started)view.holdDeath+=ms;
    if(!this.sc.leaving && this.sc.state.phase==='fight')q.finish();
    return true;
  }
  paint(q,dt) {
    const {bg,back:g,ink:f,hero,foe,mates,sig}=q;
    // Only extend the opener. Preserve every attack and hit-stop interval.
    const raw=q.clock/q.duration;
    const extra=q.art ? .56 / ((mates.length ? 2.14 : 1.68) + .56) : 0;
    const intro=.32 + extra * .68;
    const t=raw<intro ? .32*raw/intro : (raw-extra)/(1-extra);
    const col=sig.ink, alt=sig.accent;
    const join=mates.find(o=>o.kind!=='chorus');
    const charge=ease(t/.2), dash=ease((t-.32)/.225), spring=ease((t-.55)/.135);
    const impact=clamp((t-.69)/.31), retreat=ease((t-.795)/.2), lift=sin(PI*spring);
    const melee=close.has(sig.motion), guardCast=guard.has(sig.motion), heal=support.has(sig.motion);
    const accent=join ? signature(join.unit).ink : alt;
    const air=melee && sig.motion!=='rush' && (join || sig.motion==='pounce' || sig.motion==='quake');
    const x=320+20*charge+dash*(melee?370:133)+spring*(melee?98:37)-retreat*81;
    const y=528-(air ? 114*lift+71*sin(PI*dash):0);
    const tx=942+86*ease(impact*3),ty=527-(air ? 91*lift : 0);
    const k=1+.067*charge+.079*dash-.1*retreat;
    if(bg)bg.setDisplaySize(1344*k,756*k).setPosition(640-81*dash,360+24*spring);
    q.root.setAlpha(1-ease((t-.925)/.075));
    g.clear();f.clear();
    const hit=t>=.688&&t<.731;
    if(t>.18&&q.beat<1){q.beat=1;hero.play('move','skill');sfx('gust');}
    if(t>.41&&q.beat<2){
      q.beat=2;
      hero.play('ult','skill','attack');
      for(const m of mates)m.actor.play(m.kind==='chorus'?'skill':'ult','attack');
    }
    if(t>.55&&q.beat<3){q.beat=3;sfx(guardCast?'shield':'slash');}
    if(t>=.69&&q.beat<4){
      q.beat=4;foe.play('hit');sfx(guardCast?'guard':heal?'heal':'slam');vibe(21);
    }
    // Diagonal travelling panels and a camera push, independent of the HUD and the input camera.
    const open=1-ease((t-.195)/.135);
    const split=mates.length>0 ? open : 0;
    const blast=Math.max(0,1-Math.abs(t-.704)*10);
    const strikeX=guardCast?x+113:heal?x:918;
    if(q.glow)q.glow.setTint(col).setPosition(strikeX,419).setDisplaySize(635,535).setAlpha(blast);
    if(blast>0){
      g.fillStyle(steel,blast*.53).fillRect(0,120,1280,492);
      for(let i=0;i<22;i++){
        const a=i*2.4, r=175+i%5*32;
        const X=strikeX+cos(a)*r, Y=408+sin(a)*r;
        g.fillStyle(i%2?col:accent,blast*.78).fillTriangle(X,Y,X+sin(a)*11,Y-cos(a)*11,X+cos(a)*490,Y+sin(a)*490);
      }
    }
    if(!q.art && open>0)for(const side of [0,1]){
      const X=(side?748:86)+(side?1:-1)*99*(1-charge), tone=side?accent:col;
      g.fillStyle(tone,.27*open).fillPoints([{x:X,y:136},{x:X+662,y:136},{x:X+469,y:604},{x:X-179,y:604}],true);
      edge(g,X+662,136,X+469,604,tone,5,open);
    }
    for(let i=0;i<30;i++){
      const X=((i*337+q.clock*1880)%1640)-270, Y=146+(i*107)%435;
      g.lineStyle(i%3+1,i%4?col:warm,.27*(1-impact)).lineBetween(X,Y,X+84+i%6*33,Y-8);
    }
    for(const [xx,yy] of [[x,536],[tx,536]])g.fillStyle(0x020519,.61).fillEllipse(xx,yy,297,45,32);
    if(t<.68) {
      g.lineStyle(4,col,.86).strokeEllipse(x,530,64+252*charge,49,32);
      for(let i=0;i<22;i++){
        const a=i*2.4+t*6,r=44+142*((i*.67+t*3)%1);
        g.fillStyle(i%2?col:alt,.84).fillRect(x+r*cos(a),y-91+r*sin(a),5,5);
      }
    }
    const delta=hit?0:dt;
    if (q.art) hero.box.setAlpha(1-open);
    hero.pose(delta,x-86*(1-charge)*open,y+32*open,1+.81*open+.13*lift);
    foe.pose(delta,tx,ty,1-.24*open);
    foe.box.setAlpha((.5+.5*charge)*(1-split));
    for(const m of mates){
      const follow=m.kind!=='chorus', cross=ease((t-.46)/.25);
      const X=follow?142+919*cross:156+96*charge;
      const Y=follow?365-104*sin(PI*cross)+62*cross:523;
      const featured=m===(join ?? mates[0]);
      if(featured)m.actor.rig.inst.setFacing?.(t<.235 || (follow && t>.695)?-1:1);
      // A hard angle change between the close-up and the tracking shot.
      if(featured && t<.255) m.actor.pose(delta,928+101*(1-charge),556,1.9+.24*charge);
      else m.actor.pose(delta,X,Y,.94+.13*open);
      m.actor.box.setAlpha((!q.art || q.art.arts.length===1) && featured && t<.255 ? 1-ease((t-.205)/.05) : 1-open);
      if(t<.48 && t>.305) {
        edge(g,X,Y-59,x,y-57,follow?accent:roleInkGreen,4,.75);
      } else if(!follow && t>=.48) {
        motif(g,'anthem',roleInkGreen,x,y-44,clamp((t-.48)/.52),0);
      }
    }
    if(t>.46 && t<.75 && join){
      const k=ease((t-.46)/.25);
      edge(g,142+919*k-194,230+133*k,142+919*k,236+133*k,accent,9,.6);
    }
    if(sig.echo && t>.37&&t<.71)motif(g,sig.echo,alt,x,y-102,(t-.37)/.34,4);
    if(t>.51 && !melee && !guardCast && !heal)edge(g,x+51,y-71,mix(x+51,tx,dash*spring),ty-96,col,8,1-impact);
    if(t>=.63){
      const p=clamp((t-.63)/.37), cx=strikeX;
      motif(f,sig.motion,col,cx,guardCast||heal?404:426,p,Math.floor(q.clock*22));
      if(join){
        slash(f,907,407,.55,264,accent,p);
        slash(f,907,407,-.55,264,col,p);
      }
      if(t>=.69){
        sparks(f,cx,422,col,impact,249,33);
        if(air)g.lineStyle(6,alt,1-impact).strokeEllipse(902,533,800*Math.sqrt(impact),126*impact,46);
      }
    }
    if(q.art) reveal(q.art, f, raw/intro);
    f.fillStyle(steel,.97).fillRect(0,0,1280,125).fillRect(0,608,1280,112);
    for(const Y of [123,608])edge(f,0,Y,1280,Y,col,2,.85);
    const titleIn = q.art ? ease(raw/.075) : charge;
    q.title.setScale(Math.min(1,1100/q.title.width)*(1+.25*(1-titleIn))).setAlpha(titleIn);
    if(q.art){
      for (const dir of [-1,1]) {
        const x = 640 + dir*(q.tag.width/2+22);
        f.fillStyle(warm,titleIn).fillTriangle(x,31,x,43,x+dir*8,37);
        edge(f,x+dir*12,37,x+dir*126,37,dir<0?col:accent,2,titleIn*.8);
      }
    }
    q.victim.setX(tx).setAlpha(1-split);
  }
}
