import { bloom, releaseTrail } from './lineageFX.js';
import { drawMyth } from './animalMotion.js';
import { openingPair, frontPair, faceBeat } from './engagement.js';
import { styleOf } from '../logic/gauntlet.js';
// A screen-space mini stage. The cast is reconstructed from the actual combat
// event and live rigs; no simulation state or attack results are written here.
import { PortraitBank, opening, reveal } from './PortraitCut.js';
import { unitRig, enemyRig, enemyFaceRig } from './rigs.js';
import { titleStyle, style } from './ui.js';
import { openAct } from './ultActs.js';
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
  const b=rig.view.sprite?.getBounds() ?? box.getBounds();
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
  // This is a cutaway DURING the gate run, never a replay after collision.
  clearEntry() {
    this.entry?.root.destroy();
    this.entry=null;
  }

  beginEntry(title,sub) {
    const sc=this.sc,s=sc.state;
    if(sc.live || s.duel || !s.charging || s.phase!=='fight')return;
    const pair=openingPair(s) ?? frontPair(s,styleOf);   // 2026-12-26 "처음에 가운데 탱커들끼리 클로즈업 vs 뜨는거 매번 나오게": 첫 교전만 나오던 것을 교전마다
    if(!pair)return;
    const {hero:u,foe:e}=pair;
    if(sc.D.enemyById[e.id]?.animal || sc.D.enemyById[e.id]?.chimera)return;
    const root=sc.add.container(0,0).setDepth(3220).setVisible(false);
    try {
      const back=sc.add.graphics(),stage=sc.add.container(0,0),ink=sc.add.graphics();
      const bg=sc.textures.exists(backdrop(sc)) ? sc.add.image(640,360,backdrop(sc)).setDisplaySize(1450,820) : null;
      root.add([bg,back,stage,ink].filter(Boolean));
      const hero=actor(sc,stage,u,false,400), foe=actor(sc,stage,e,true,400);
      if(!hero || !foe){root.destroy();return;}
      for(const a of [hero,foe]){
        const bounds=a.rig.view.sprite?.getBounds() ?? a.box.getBounds();
        a.crop={cx:bounds.centerX,top:bounds.top,width:bounds.width,scale:Math.min(584/Math.max(1,bounds.width),622/Math.max(1,bounds.height))};
      }
      const name=(x,label,color,anchor)=>{
        const text=sc.add.text(x,641,label,titleStyle(38,color,{stroke:'#080d20',strokeThickness:6})).setOrigin(anchor,.5);
        text.setScale(Math.min(1,430/text.width));
        root.add(text);
        return text;
      };
      const left=name(86,u.stats.name,'#c2f8ff',0);
      const right=name(1194,e.name??sc.D.enemyById[e.id]?.name??'','#ffe0ac',1);
      const caption=sc.add.text(640,42,sub ? `${title}   ·   ${sub}` : title,titleStyle(30,'#fff2cd')).setOrigin(.5);
      root.add(caption.setScale(Math.min(1,670/caption.width)));
      root.add(sc.add.text(1240,42,'탭하여 건너뛰기  〉',style(23,'#c9d6ed')).setOrigin(1,.5));
      const tap=sc.add.rectangle(640,360,1280,720,0,0).setInteractive();
      root.add(tap);
      const q=this.entry={root,bg,back,ink,hero,foe,left,right,pair};
      tap.on('pointerdown',(_p,_x,_y,event)=>event.stopPropagation());
      tap.on('pointerup',(_p,_x,_y,event)=>{event.stopPropagation();q.skipped=true;root.setVisible(false);});
    } catch(err) {
      root.destroy();this.entry=null;console.warn('entry fallback',err);
    }
  }

  updateEntry(progress,dt) {
    const q=this.entry;
    if(!q)return;
    if(this.sc.state.phase!=='fight' || this.sc.leaving){this.clearEntry();return;}
    if(q.skipped)return;
    const {enter,exit,alpha,push}=faceBeat(progress);
    if(!alpha){q.root.setVisible(false);return;}
    if(!q.started){q.started=true;sfx('gust');}
    const {back:g,ink:f,hero,foe}=q;
    q.root.setVisible(true).setAlpha(alpha);
    g.clear();f.clear();
    const blue=0x54e9ff, gold=0xffad39;
    const y0=83, y1=582, big=!!q.pair.foe.boss, cut=big?-168*ease((progress-.10)/.2):0;      // 보스와 맞설 때는 가르는 줄이 우리 쪽으로 밀려와 보스가 화면을 더 차지함(2026-12-28)
    const L0=733+cut, L1=548+cut;
    q.bg?.setDisplaySize(1480+270*push,840+153*push);
    g.fillStyle(steel,.68).fillRect(0,0,1280,720);
    g.fillStyle(0x005a92,.55).fillPoints([{x:0,y:y0},{x:L0,y:y0},{x:L1,y:y1},{x:0,y:y1}],true);
    g.fillStyle(0x943020,.54).fillPoints([{x:L0,y:y0},{x:1280,y:y0},{x:1280,y:y1},{x:L1,y:y1}],true);
    // Converging streaks recede behind the two animated faces.
    for(let i=0;i<54;i++){
      const sign=i%2?1:-1, col=sign>0?gold:blue;
      const r=66+(i*173+progress*1020)%632;
      const x=640+sign*r,y=345+((i*137)%590-295)*r/500;
      edge(g,x,y,x+sign*(120+i%8*31),y+(y-345)*.45,col,i%5+1,.22+.26*push);
    }
    for(const [a,dir] of [[hero,1],[foe,-1]]){
      const crop=a.crop, boss=big&&dir<0, scale=crop.scale*(1.12+.32*push+.06*exit)*(boss?1.34:big?.86:1);
      // Anchor the inward edge so the camera can crop tails and shoulders
      // without pushing a snout through the diagonal split.
      const overhang=Math.max(0,crop.width*scale-584)/2;
      const x=640+(boss?cut*.42:cut)-dir*(356-32*push+overhang+142*(1-enter))+(boss?2.4*sin(progress*160)*push:0);
      const y=(big&&!boss?150:92)-100*push+5*sin(progress*16);
      a.box.setScale(scale).setPosition(x-crop.cx*scale,y-crop.top*scale);
      a.rig.view.update(dt*.82);
    }
    // A split of gold light leads straight into the actual contact.
    const t=ease((progress-.18)/.31), X=L0-185*t,Y=y0+(y1-y0)*t;
    edge(f,L0,y0,L1,y1,steel,23,1);
    edge(f,L0-8,y0,L1-8,y1,blue,5,.96);
    edge(f,L0+8,y0,L1+8,y1,gold,5,.96);
    edge(f,L0,y0,L1,y1,warm,5,1);
    sparks(f,X,Y,warm,(progress*4)%1,112,16);
    f.fillStyle(0xffffff,.96).fillTriangle(X-115,Y+8,X+5,Y-6,X+126,Y-7);
    f.fillStyle(steel,1).fillRect(0,0,1280,y0).fillRect(0,y1,1280,720-y1);
    for(const y of [y0,y1]){
      edge(f,0,y,640,y,blue,3,.9);
      edge(f,640,y,1280,y,gold,3,.9);
    }
    for(let i=0;i<3;i++){
      const x=27+i*14;
      edge(f,x,660,x+13,620,blue,7,1);
      edge(f,1280-x,620,1267-x,660,gold,7,1);
    }
    q.left.x=86-42*(1-enter);
    q.right.x=1194+42*(1-enter);
  }

  contact(pairs) {
    const q=this.entry;
    if(!q)return false;
    this.clearEntry();
    if(q.skipped || !pairs.some(p=>p.uid===q.pair.hero.uid && p.eid===q.pair.foe.eid))return false;
    const sc=this.sc, a=sc.uViews.get(q.pair.hero.uid),b=sc.eViews.get(q.pair.foe.eid);
    if(!a || !b)return false;
    const x=(a.c.x+b.c.x)/2, y=Math.max(182,Math.min(284,(a.c.y+b.c.y)/2-185));
    const mark=sc.add.container(x,y).setDepth(1770).setAngle(-6);
    const ink=sc.add.graphics();
    mark.add(ink);
    for(const dir of [-1,1])for(let i=0;i<4;i++){
      const X=dir*(115+i*15),Y=-25+i*17;
      ink.fillStyle(dir<0?0x5cf4ff:0xff9633,.93).fillTriangle(X,Y-5,X+dir*(152-i*24),Y-5,X,Y+6);
    }
    const label=(dy,col,stroke,size)=>{
      const word=sc.add.text(0,dy,'FIGHT!',{fontFamily:'Arial, sans-serif',fontStyle:'bold italic',fontSize:'96px',
        color:col,stroke,strokeThickness:size,padding:{x:16,y:5}}).setOrigin(.5);
      mark.add(word);
    };
    label(9,'#842500','#120d23',18);
    label(3,'#ffae23','#7f280d',11);
    label(-2,'#fff7c1','#ffb947',3);
    mark.setScale(1.68);
    sc.tweens.add({targets:mark,scale:1,duration:120,ease:'Cubic.out'});
    sc.tweens.add({targets:mark,alpha:0,y:y-36,delay:280,duration:180,ease:'Quad.in',onComplete:()=>mark.destroy()});
    return true;
  }
  start(u,ev,kind,finish) {
    const sc=this.sc, s=sc.state;
    if(this.shot || sc.time.paused || sc.live || sc.sangun || sc.closing || sc.detailHold || sc.lessonHold ||
       sc.leaving || sc.finaleOn() || s.phase!=='fight' || sc.time.now<this.next) return false;
    const clash=ev.type==='clashUlt';
    const growing=u.kind==='base' && ['young','teen','adult'].includes(u.stage);
    if(!clash && !growing && u.kind!=='chimera' && u.stage!=='spirit')return false;
    if(clash && !ev.join?.length && !ev.finish && ev.auto && (!growing || this.seen.size))return false;
    const target=s.enemies.find(e=>e.eid===ev.eid) ?? sc.eViews.get(ev.eid)?.eRef;
    if(!target || sc.D.enemyById[target.id]?.animal || sc.D.enemyById[target.id]?.chimera)return false;
    const crew=partners(s,u,ev);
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
      // 영물·키메라: 종마다 다른 시그니처 무대(ultActs.js). 이펙트 그림을 못 받았으면 예전 연출
      const act=crew.length || growing ? null : openAct(sc,root,(parent,unit,enemy,size)=>actor(sc,parent,unit,enemy,size),{
        kind:sig.id,unit:u,target,bgKey:bg?bgKey:null,
        foes:s.enemies.filter(e=>e.hp>0 && !(e.awayLeft>0)),pals:s.field.filter(x=>x.uid!==u.uid && x.seat!=null && !x.resting && x.kind!=='weak')});
      if(act){
        back.destroy();stage.destroy();glow?.destroy();bg?.destroy();root.bringToTop(ink);
        this.openShot({root,curtain,ink,act,u,ev,clash,key,sig});
        this.shot.finish=finish;
        return true;
      }
      const foe=actor(sc,stage,target,true,target.boss?281:216), hero=actor(sc,stage,u,false,213);
      if(!foe || !hero){root.destroy();return false;}
      const mates=crew.map(o=>({...o, actor:actor(sc,stage,o.unit,false,170)})).filter(o=>o.actor);
      const title=sc.add.text(640,89,ev.name || '필살 일격',titleStyle(47,'#fff4d3',{stroke:'#110716',strokeThickness:8})).setOrigin(.5);
      const bond=mates.map(o=>o.name).join(' · ');
      const tag=sc.add.text(640,37,bond || (u.kind==='chimera'?'키메라 필살기':clash?'힘싸움 필살기':growing?'필살기':'영물 필살기'),style(20,'#ffda86')).setOrigin(.5);
      const cast=[u.stats.name,...mates.map(o=>o.unit.stats.name)].join('  ×  ');
      const caption=sc.add.text(640,659,cast+(hero.rig.inst.form && !mates.length?'   ·   '+hero.rig.inst.form.ultimate:''),style(28,'#fff2d7',{stroke:'#050913',strokeThickness:4})).setOrigin(.5);
      const victim=sc.add.text(965,578,target.name ?? sc.D.enemyById[target.id]?.name ?? '',style(21,'#ffc6b9',{stroke:'#050913',strokeThickness:5})).setOrigin(.5);
      caption.setScale(Math.min(1,855/caption.width));
      root.add([title,tag,caption,victim]);
      const art = opening(sc, root, this.portraits, u, mates, ink);
      const shot=this.shot={root,bg,back,ink,glow,stage,hero,foe,mates,sig,title,tag,victim,caption,finish,art,started:sc.time.now,clock:0,beat:0,
        duration:((mates.length?2.14:growing?1.26:1.68) + (art ? .56 : 0))/Math.sqrt(sc.speed || 1)};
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
  /** 시그니처 무대: 초상화 한 컷 → 종마다 다른 한 편 */
  openShot({root,curtain,ink,act,u,ev,clash,key,sig}) {
    const sc=this.sc;
    const title=sc.add.text(640,83,ev.name || '필살 일격',titleStyle(47,'#fff4d3',{stroke:'#110716',strokeThickness:8})).setOrigin(.5);
    const tag=sc.add.text(640,33,u.kind==='chimera'?'키메라 필살기':clash?'힘싸움 필살기':'영물 필살기',style(20,'#ffda86')).setOrigin(.5);
    const caption=sc.add.text(640,659,u.stats.name,style(28,'#fff2d7',{stroke:'#050913',strokeThickness:4})).setOrigin(.5);
    root.add([title,tag,caption]);
    const art=opening(sc,root,this.portraits,u,[],ink);
    const intro=art?.86:.16, rate=Math.sqrt(sc.speed || 1);
    const shot=this.shot={root,ink,act,title,tag,caption,art,intro,rate,s:-intro,hold:0,held:false,sig,finish:null,started:sc.time.now,clock:0,duration:(intro+act.T+act.stop[1])/rate};
    curtain.on('pointerdown',(_p,_x,_y,event)=>event.stopPropagation());
    curtain.on('pointerup',(_p,_x,_y,event)=>{event.stopPropagation();shot.skip=true;});
    root.add(sc.add.text(1238,668,'건너뛰기  〉',style(18,'#d4cfe2')).setOrigin(1,.5));
    this.next=sc.time.now+shot.duration*1000+3850;
    this.seen.set(key,this.next+4900);
    sfx('hold');
    this.paintAct(shot,0);
    sc.time.paused=true;
    return true;
  }
  paintAct(q,dt) {
    const f=q.ink,{act,art}=q;
    if(q.hold>0)q.hold-=dt;      // 닿는 순간 멈칫
    else{
      const was=q.s;
      q.s+=dt*q.rate;
      if(!q.held && act.stop[1] && was<act.stop[0]+.02 && q.s>=act.stop[0]+.02){q.held=true;q.s=act.stop[0]+.02;q.hold=act.stop[1];}
    }
    const s=q.s, p=clamp((s+q.intro)/q.intro);
    f.clear();
    act.paint(s,s<0?dt*q.rate:0);
    if(art)reveal(art,f,p);
    q.root.setAlpha(1-ease((s-act.T+.13)/.13));
    f.fillStyle(steel,.97).fillRect(0,0,1280,125).fillRect(0,608,1280,112);
    for(const Y of [123,608])edge(f,0,Y,1280,Y,q.sig.ink,2,.85);
    const a=ease(p/.12);
    q.title.setScale(Math.min(1,1100/q.title.width)*(1+.25*(1-a))).setAlpha(a);
    for(const dir of [-1,1]){
      const x=640+dir*(q.tag.width/2+22);
      f.fillStyle(warm,a).fillTriangle(x,27,x,39,x+dir*8,33);
      edge(f,x+dir*12,33,x+dir*126,33,q.sig.ink,2,a*.8);
    }
  }
  tick(dt) {
    const q=this.shot;
    if(!q)return false;
    if(q.act){
      if(!q.skip && q.s<q.act.T){
        try{this.paintAct(q,dt);return true;}catch(e){console.warn('signature act',e);}
      }
      return this.close(q);
    }
    q.clock+=dt;
    if(!q.skip && q.clock<q.duration){
      try {this.paint(q,dt);return true;} catch(e){console.warn('signature fallback',e);}
    }
    return this.close(q);
  }
  close(q) {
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
    const featuredSpirit=hero.unit.stage==='spirit' && ['fox','tiger'].includes(hero.unit.speciesId);
    const melee=!featuredSpirit && close.has(sig.motion), guardCast=guard.has(sig.motion), heal=support.has(sig.motion);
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
      if(hero.rig.inst.form) hero.rig.inst.timeScale=1/((1-extra)*q.duration*.54);
      for(const m of mates)m.actor.play(m.kind==='chorus'?'skill':'ult','attack');
    }
    if(t>.55&&q.beat<3){q.beat=3;sfx(guardCast?'shield':'slash');}
    if(t>=.69&&q.beat<4){
      q.beat=4;foe.play('hit');sfx(guardCast?'guard':heal?'heal':'slam');vibe(21);
    }
    // Diagonal travelling panels and a camera push, independent of the HUD and the input camera.
    const open=1-ease((t-.195)/.135);
    const split=open;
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
    if(!q.art && open>0)for(const side of (mates.length ? [0,1] : [0])){
      const X=(side?748:86)+(side?1:-1)*99*(1-charge), tone=side?accent:col;
      g.fillStyle(tone,.27*open).fillPoints([{x:X,y:136},{x:X+662,y:136},{x:X+469,y:604},{x:X-179,y:604}],true);
      edge(g,X+662,136,X+469,604,tone,5,open);
    }
    for(let i=0;i<30;i++){
      const X=((i*337+q.clock*1880)%1640)-270, Y=146+(i*107)%435;
      g.lineStyle(i%3+1,i%4?col:warm,.27*(1-impact)).lineBetween(X,Y,X+84+i%6*33,Y-8);
    }
    for(const xx of [x,tx])g.fillStyle(0x020519,.61*(1-open)).fillEllipse(xx,536,297,45,32);
    if(t<.68) {
      g.lineStyle(4,col,.86).strokeEllipse(x,530,64+252*charge,49,32);
      for(let i=0;i<22;i++){
        const a=i*2.4+t*6,r=44+142*((i*.67+t*3)%1);
        g.fillStyle(i%2?col:alt,.84).fillRect(x+r*cos(a),y-91+r*sin(a),5,5);
      }
    }
    const delta=hit?0:dt;
    if (q.art) hero.box.setAlpha(1-open);
    hero.pose(delta,x+(!mates.length && !q.art ? (640-x)*open : -86*(1-charge)*open),y+32*open,1+.81*open+.13*lift);
    if(featuredSpirit) drawMyth(f,sig.id,x+(sig.id==='fox'?-68:86),y-138,tx,ty-115,(t-.56)/.235,1.5);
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
    const lineage=hero.rig.inst.form;
    if(lineage && !featuredSpirit && t>.45 && t<.74){
      releaseTrail(g,lineage,x,y-111,guardCast||heal?x+50:tx,ty-98,(t-.45)/.29,129);
    }
    if(lineage && t>.68) bloom(f,lineage,strikeX,410,(t-.68)/.32,157);
    if(sig.echo && !lineage && t>.37&&t<.71)motif(g,sig.echo,alt,x,y-102,(t-.37)/.34,4);
    if(!lineage && t>.51 && !melee && !guardCast && !heal)edge(g,x+51,y-71,mix(x+51,tx,dash*spring),ty-96,col,8,1-impact);
    if(t>=.63){
      const p=clamp((t-.63)/.37), cx=strikeX;
      if(!lineage || guardCast || heal)motif(f,sig.motion,col,cx,guardCast||heal?404:426,p,Math.floor(q.clock*22));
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
