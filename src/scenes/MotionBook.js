import { UltField } from './ultField.js';
import { ACTS, PACK, packKey, queueUltFx, dropUltFx } from './ultActs.js';
import { fsGap } from './fullscreenBtn.js';
import { bossArts, shapeNames } from '../logic/bossArts.js';
import { bloom, catastrophe, releaseTrail } from './lineageFX.js';
import { motionBook } from '../logic/motionBook.js';
import { DotInstance } from '../rig/DotInstance.js';
import { DotView } from '../rig/DotView.js';
import { queueMotionSheets, dropMotionSheets, motionDot } from './rigs.js';
import { style } from './ui.js';
import { signature } from './combatStyle.js';
import { motif } from './SignatureCut.js';
import { bossCast, attackClip, attackPose, strikeFor, drawContact, drawMyth, bossAura } from './animalMotion.js';
import { clamp, ease, edge } from './stormInk.js';
import { queueShots, muzzle, shotOf, SHOT_KEY } from './shots.js';
import { shotCount } from '../logic/shotKind.js';
import { SHOT_ROWS, SHOT_N } from './shotRows.js';

const gold='#ffdb8c', white='#fff3d8', grey='#acb9cd';
const PAGE=7;
const baseFrames=[
  ['idle','대기'],['move','이동'],['combo','평타'],['strong','강타'],
  ['skill','스킬'],['ult','필살기'],['hit','피격'],['victory','승리'],
];
/** 서포터는 버프·응원·시그니처 포즈를, 원거리는 쏘는 공격을 보여 줌(2026-12-25) */
const helpFrames=[['idle','대기'],['move','이동'],['combo','평타'],['strong','강타'],['buff','버프'],['ult','필살기'],['cheer','응원'],['sig','시그니처']];
/** 대기 단추: 숨쉬기 사이에 몸짓을 하나씩(2026-12-25 "기본 모션들 풍부하게") */
const idleBits=[['idle','대기'],['look','두리번'],['itch','몸 털기'],['taunt','으름장'],['jab','툭 치기'],['block','막기'],['dodge','피하기'],['leap','깡충'],['sweep','다리 걸기'],['grab','덥석']];
const step=(t,start,end)=>ease((t-start)/(end-start));

export class MotionBook {
  constructor(sc,from) {
    this.sc=sc;
    const D=sc.data2;
    this.groups=motionBook(D,sc.save,sc.madeSpiritSet(D,sc.save));
    this.rate=1;
    this.paused=false;
    this.choice='combo';
    this.index=new Set(sc.cache.json.get('dotmIndex')?.species);
    sc.cameras.main.setBackgroundColor('#0d1220');
    this.text(136 + fsGap(28),39,'동작 도감',32,gold,0);
    this.text(320,40,'캐릭터를 발견하면 동작이 열려요',19,grey,0);
    this.button(null,1154,40,172,46,'도감으로',false,()=>sc.scene.restart({tab:from}));
    this.nav=sc.add.container(0,0);
    this.list=sc.add.container(0,0);
    this.frame(385,143,861,377,0x151e30,0x826441,1);
    sc.add.image(815,331,'motion-grove').setDisplaySize(855,371);
    sc.add.rectangle(815,331,855,371,0x101122,.19);
    sc.add.rectangle(815,176,855,59,0x0a0f1e,.79);
    const mask=sc.make.graphics({add:false}).fillStyle(0xffffff).fillRect(388,205,855,310);
    const bounds=mask.createGeometryMask();
    sc.events.once('shutdown',()=>{bounds.destroy();mask.destroy();});
    this.ground=sc.add.graphics().setMask(bounds);
    this.ultLow=sc.add.container(0,0).setMask(bounds);
    this.box=sc.add.container(0,0).setMask(bounds);
    this.ultHigh=sc.add.container(0,0).setMask(bounds);
    this.ink=sc.add.graphics().setMask(bounds);
    this.name=this.text(412,176,'',25,white,0);
    this.caption=this.text(1216,176,'',19,gold,1);
    this.message=this.text(816,339,'',25,white);
    this.message.setStroke('#090d1a',6);
    this.controls=sc.add.container(0,0);
    const source=['units','spirits','chimeras','flops','enemies'].indexOf(from);
    this.tab(Math.max(0,source));
    sc.events.on('update',this.tick,this);
    sc.events.once('shutdown',()=>{
      this.closed=true;dropUltFx(sc);
      sc.events.off('update',this.tick,this);
      sc.load.off('complete',this.loaded,this);
    });
  }

  text(x,y,label,size,color,ax=.5){
    return this.sc.add.text(x,y,label,style(size,color)).setOrigin(ax,.5);
  }
  frame(x,y,w,h,bg,border,alpha) {
    return this.sc.add.graphics().fillStyle(bg,alpha).fillRoundedRect(x,y,w,h,10)
      .lineStyle(2,border,1).strokeRoundedRect(x,y,w,h,10);
  }
  button(group,x,y,w,h,label,on,fn,col) {
    const bg=this.frame(x-w/2,y-h/2,w,h,on?0x593a22:0x1b2639,on?0xffca72:0x384860,1);
    const t=this.text(x,y,label,20,col ?? (on?gold:white));
    t.setScale(Math.min(1,(w-18)/Math.max(t.width,1)));
    const hit=this.sc.add.zone(x,y,w,h).setInteractive({useHandCursor:true});
    hit.on('pointerup',fn);
    hit.on('pointerover',()=>bg.setAlpha(.79)).on('pointerout',()=>bg.setAlpha(1));
    group?.add([bg,t,hit]);
    return t;
  }

  tab(i) {
    this.section=i;
    this.nav.removeAll(true);
    this.groups.forEach((g,j)=>this.button(this.nav,133+j*203,103,193,48,
      g.title+'   '+g.count+' / '+g.rows.length,i===j,()=>this.tab(j)));
    this.select(0);
  }
  select(i) {
    const rows=this.groups[this.section].rows;
    this.selected=i;
    this.row=rows[i];
    if(this.choice==='form')this.choice='combo';
    const page=Math.floor(i/PAGE),pages=Math.ceil(rows.length/PAGE);
    this.list.removeAll(true);
    for (let j=0;j<PAGE;j++) {
      const n=page*PAGE+j,r=rows[n];
      if (!r) break;
      const label=r.unlocked?r.label:'미발견';
      this.button(this.list,201,171+j*55,331,49,
        String(n+1).padStart(2,'0')+'    '+label,i===n,()=>this.select(n),r.unlocked?undefined:grey);
    }
    this.button(this.list,95,564,120,48,'이전',false,()=>this.select(((page+pages-1)%pages)*PAGE));
    this.list.add(this.text(200,564,(page+1)+' / '+pages,20,gold));
    this.button(this.list,306,564,120,48,'다음',false,()=>this.select(((page+1)%pages)*PAGE));
    if(!this.row.unlocked)this.list.add(this.text(36,628,'잠긴 동작',21,grey,0));
    this.list.add(this.text(36,667,'한 판을 마치면 발견 기록이 반영돼요',17,grey,0));
    const r=this.row;
    this.versions=r.actor.stage==='adult' && r.actor.kind==='base' ? [['young','아기'],['teen','성장기'],['adult','성체']] :
      this.index.has(r.key+'_t1') ? [['','일반'],['_t1','하드'],['_t2','신계']] :
      r.key==='slime' ? [['','슬라임'],['_king','왕 슬라임']] : [];
    this.version=r.actor.kind==='base' && r.actor.stage==='adult'?2:0;
    this.request();
  }

  request() {
    this.view=null;this.ultNow=null;this.ultf?.clear();
    this.box.removeAll(true);
    this.ground.clear();this.ink.clear();this.controls.removeAll(true);
    const r=this.row;
    this.name.setScale(1).setText(r.unlocked?r.label:'미발견');
    this.caption.setText('');
    this.message.setText(r.unlocked?'동작 불러오는 중…':r.hint);
    const version=this.versions[this.version]?.[0] ?? '';
    this.key=r.key+(version.startsWith('_')?version:'');
    this.stage=r.actor.kind==='base' ? version||r.actor.stage : 'adult';
    this.paused=false;
    if(!this.loading)this.load();
  }
  load() {
    const sc=this.sc;
    // Serialize rapidly changing selections. Retain at most the one current
    // sheet and its small JSON descriptor in GPU memory.
    const existing=motionDot(sc,this.key,this.stage);
    if(this.row.unlocked && existing && this.ultKinds().every(k=>!PACK[k] || sc.textures.exists(packKey(PACK[k]))))return this.ready(existing);
    dropMotionSheets(sc);dropUltFx(sc);
    if(!this.row.unlocked)return;
    this.loading=this.key;
    queueMotionSheets(sc,[this.key],false);queueShots(sc);queueUltFx(sc,this.ultKinds());
    sc.load.once('complete',this.loaded,this);
    sc.load.start();
  }
  loaded() {
    const key=this.loading;
    this.loading=null;
    if(this.closed)return;
    if(key!==this.key || !this.row.unlocked){this.load();return;}
    const d=motionDot(this.sc,key,this.stage);
    if (d) this.ready(d);
    else {
      this.message.setText('동작을 불러오지 못했어요');
      this.button(this.controls,815,416,200,47,'다시 불러오기',false,()=>this.request());
    }
  }

  ready(d) {
    this.message.setText('');
    this.inst=new DotInstance(d,{stage:this.stage});
    this.view=new DotView(this.sc,this.inst,{parent:this.box,px:2});
    const {displayWidth:width,displayHeight:height}=this.view.sprite;
    this.scale=Math.min(2.6,178/Math.max(1,height),292/Math.max(1,width));
    if(this.inst.form){
      const snake=this.inst.form.pair.includes('S') && this.inst.form.a!==this.inst.form.b;
      this.scale=Math.min(this.scale,(snake?1.39:1.57)/(d.stages[this.stage].scale*2));
    }
    this.span=width*this.scale;
    this.buttons();
    this.reset();
  }
  /** 시그니처 필살기를 가진 영물·키메라의 종(키메라는 두 부위를 번갈아) */
  ultKinds() {
    const u=this.row.actor;
    return this.row.enemy || u.boss ? [] : u.kind==='chimera' ? u.parts ?? [] : this.stage==='spirit' ? [u.speciesId] : [];
  }
  /** 필살기를 이펙트까지: 전장판(ultField.js)을 과녁 앞에서 그대로 */
  startUlt(kind) {
    const sc=this.sc,K=1.5,ox=575,oy=446;
    for(const c of [this.ultLow,this.ultHigh])c.setPosition(ox,oy).setScale(K);
    const foe={c:{x:(978-ox)/K,y:-34,scene:sc}},me={c:{x:0,y:-34,scene:sc,depth:0},facing:1,rig:{inst:this.inst,view:this.view}};
    const zone={rabbit:0,monkey:'sticky',grasshopper:'flag'}[kind];
    this.stub??={add:sc.add,textures:sc.textures,time:sc.time};
    Object.assign(this.stub,{eViews:new Map([[1,foe]]),uViews:new Map([[1,me]]),
      state:{phase:'fight',enemies:[{eid:1,hp:1,pitLeft:kind==='rabbit'?9:0}],ultZones:zone?[{id:1,kind:zone,by:1,left:9}]:[]}});
    this.ultf??=new UltField(this.stub,{low:this.ultLow,high:this.ultHigh});
    this.ultf.clear();
    this.ultMe=me;this.ultMap=[ox,oy,K];
    this.ultf.start(kind,{uid:1},me,[foe],[me],false);
  }
  /** 이 캐릭터의 역할: 원거리(쏘는 동작 그림이 있을 때) · 서포터 */
  role() {
    const D=this.sc.data2,u=this.row.actor,q=D.recipeById?.[u.speciesId ?? u.id] ?? D.unitById?.[u.speciesId ?? u.id],set=this.inst?.set;
    const far=!!set?.shot && !!q && u.speciesId!=='frog' && (q.range>1 || q.role==='buffer');
    this.far=far;this.help=far && q.role==='buffer' && !!set.sig;
  }
  buttons() {
    const c=this.controls;
    c.removeAll(true);
    this.role();
    const frames=this.help?helpFrames:baseFrames;
    if(!frames.some(([key])=>key===this.choice) && this.choice!=='form')this.choice='combo';
    const n=this.far ? 0 : this.row.enemy ? 2 : 3;
    for(let i=0;i<n;i++) {
      const form=strikeFor(this.row.actor,i);
      const w=340/n;
      this.button(c,31+w*(i+.5),625,w-7,44,form.label,this.choice==='form' && this.form===i,()=>{
        this.choice='form';this.form=i;this.paused=false;this.buttons();this.reset();
      });
    }
    this.versions.forEach(([,label],i,all)=>{
      this.button(c,1177-112*(all.length-1-i),176,103,42,label,i===this.version,()=>{
        this.version=i;this.request();
      });
    });
    frames.forEach(([key,label],i)=>{
      const caption=this.row.actor.boss && ['skill','ult'].includes(key)?(key==='skill'?'필살기 Ⅰ':'필살기 Ⅱ'):label;
      this.button(c,439+108*i,555,101,48,caption,this.choice===key,()=>{
        this.choice=key;this.paused=false;this.buttons();this.reset();
      });
    });
    this.button(c,469,647,164,52,this.paused?'재생':'일시 정지',this.paused,()=>{
      this.paused=!this.paused;this.buttons();
    });
    this.button(c,645,647,164,52,'처음부터',false,()=>{this.paused=false;this.buttons();this.reset();});
    for (const [i,k] of [.5,1,1.5].entries())this.button(c,803+104*i,647,94,52,'×'+k,this.rate===k,()=>{
      this.rate=k;this.buttons();
    });
    this.button(c,1157,647,175,52,'다음 캐릭터',false,()=>this.select((this.selected+1)%this.groups[this.section].rows.length));
  }
  reset() {
    this.clock=0;this.turn=this.choice==='form'?this.form:0;this.freeze=0;
    this.start();
    this.tick(0,0);
  }
  start() {
    const k=this.choice,r=this.inst,u=this.row.actor;
    const strong=k==='strong', ult=k==='ult', combo=k==='combo';
    this.strike=strikeFor(u,strong?1:this.turn);
    this.sig=signature(u);
    this.spell=u.boss && (k==='skill'||ult) ? bossArts[u.id][ult?4:3] : null;
    const shoot=this.far && (combo || strong || k==='form' || k==='skill' && !!r.set?.shot3), tiered=!!r.dot?.alive?.clips?.b1;      // 네 단계 공격이 든 그림: 평타 단추는 평타만
    const bit=k==='idle' && r.anims.look ? idleBits[this.turn%idleBits.length] : null;
    const name=bit?bit[0]:shoot?(strong?'shot2':k==='skill'?'shot3':'shot'):this.spell?bossCast(r,u.id,ult?1:0):combo || strong || k==='form'?attackClip(r,this.strike,strong || !tiered && this.turn%2):
      ult && !r.anims.ult?'skill':k;
    r.play(name,{loop:['idle','move','victory'].includes(k) && (!bit || name==='idle')});
    const kinds=ult ? this.ultKinds() : [],kind=kinds[this.turn%Math.max(1,kinds.length)];
    this.ultNow=kind && r.ultClip?.(kind) && this.sc.textures.exists(packKey('base')) ? kind : null;
    if(this.ultNow)this.startUlt(kind);else this.ultf?.clear();
    this.shoot=shoot;this.bolts?.forEach(b=>b.setVisible(false));
    this.attack=k==='form'||combo||strong||k==='skill'||ult;
    const events=r.cur.clip.events ?? [];
    this.hitAt=(events.find(([,name])=>name==='hit') ?? events.find(([,name])=>name==='cast'))?.[0] ?? r.cur.dur*.48;
    this.cycle=bit?(name==='idle'?1.4:r.cur.dur+.3):['buff','cheer','sig'].includes(k)?r.cur.dur+.35:shoot?r.cur.dur+.5:this.attack?Math.max(r.cur.dur+.16,this.hitAt+(ult?.93:.55)):k==='hit'?1.15:3;
    if(this.ultNow){this.hitAt=ACTS[kind].hit;this.cycle=ACTS[kind].T+.35;}
    this.landed=false;
    this.label=this.ultNow?(this.sc.data2.ultimates?.species?.[kind]?.name ?? '필살기'):this.spell?this.spell[0]+'  ·  '+shapeNames[this.spell[1]]:
      ult && r.form?r.form.ultimate:bit?bit[1]:shoot?(strong?'강타':k==='skill'?'스킬  ·  모아 쏘기':'평타'):k==='form'?this.strike.label:combo?'평타  ·  '+this.strike.label:strong?'강타  ·  '+this.strike.label:
      ult && this.row.actor.boss ? (this.sc.data2.config.gauntlet.bossSkill.names[this.row.id] ?? '필살기') :
      [...baseFrames,...helpFrames].find(([key])=>key===k)[1];
    this.caption.setText(this.versions.length?'':this.label);
    this.name.setText(this.row.label+(this.versions.length?'    ·    '+this.label:''));
    this.name.setScale(Math.min(1,(this.versions.length?440:536)/this.name.width));
  }
  /** 투사체: 쏘는 순간 손·입·무기 끝에서 떠나 과녁까지 */
  fly(p,X,Y) {
    const sc=this.sc;if(!sc.textures.exists(SHOT_KEY))return;
    const strong=this.choice==='strong',row=shotOf(this.row.actor),k=SHOT_ROWS.indexOf(row),n=shotCount(row,strong);
    if(p<0){this.from=null;return;}
    this.from??=muzzle({rig:{inst:this.inst,view:this.view},c:this.box},this.inst.cur?.name);
    this.bolts??=[];
    for(let i=0;i<n;i++){
      const b=this.bolts[i]??=sc.add.image(0,0,SHOT_KEY,0).setMask(this.box.mask ?? null),q=(p-i*.08)/.34,[a,c]=this.from;
      b.setVisible(q>=0 && q<1);if(!b.visible)continue;
      const off=i?(i%2?-22:22):0,y=c+(Y-c)*q+off,spin=['peach','rock','star','cheese','moon','cone','potion','pollen'].includes(row);
      b.setFrame(k*SHOT_N+Math.floor(this.clock*22)%SHOT_N).setPosition(a+(X-40-a)*q,y).setScale(strong?1.5:1.15).setRotation(spin?q*6:Math.atan2(Y-c,X-a));
    }
  }
  tick(_time,ms) {
    if(!this.view || this.paused)return;
    const delta=Math.min(ms,60)*.001*this.rate;
    let dt=delta;
    if(this.freeze>0){dt=Math.max(0,delta-this.freeze);this.freeze-=delta;}
    this.clock+=dt;
    if(this.clock>=this.cycle){
      this.clock=0;dt=0;
      if(this.choice==='combo' || this.choice==='idle' || this.choice==='ult')this.turn++;
      this.start();
    }
    const r=this.inst,s=this.strike,g=this.ground.clear(),f=this.ink.clear(),t=this.clock;
    const k=this.choice,ult=k==='ult',p=t-this.hitAt;
    if(this.attack && !this.landed && p>=0){
      this.landed=true;this.freeze=ult?.095:.064;
    }
    const q=p<0?p/this.hitAt:p/s.seconds;
    const pose=attackPose(s,clamp((q+1)/2)*2-1);
    const ranged=(ult || k==='skill') && !['boss_boar','miniboss'].includes(this.row.id);
    const stride=step(t,0,this.hitAt)*(1-step(p,.08,this.cycle-this.hitAt));
    let x=815,y=442,tilt=0;
    if(this.shoot)x=575;
    else if(this.attack){
      const reach=312-Math.min(145,this.span*.43);
      x=658+stride*(ranged?23:reach)+pose.x*1.65;
      y+=pose.y*1.35;tilt=pose.tilt;
    }else if(k==='move'){
      const frac=t/this.cycle;
      x+=-157*Math.sin(2*Math.PI*frac);
      r.setFacing(-Math.cos(2*Math.PI*frac)<0?-1:1);
      y-=6*Math.sin(15*t)**2;
    }else if(k==='hit') {
      x-=34*Math.sin(Math.PI*step(t,0,.45));
      tilt=-15*Math.sin(Math.PI*step(t,0,.45));
    }
    if(this.ultNow){
      const [ox,oy,K]=this.ultMap,at=this.ultMe.dive?.path?.() ?? [0,-34];
      this.ultMe.c.x=at[0];this.ultMe.c.y=at[1];
      x=ox+K*at[0];y=oy-4+K*(at[1]+34);tilt=0;
    }
    if(k!=='move')r.setFacing(1);
    const hp=this.shoot?p-.33:p;      // 투사체는 날아가 닿을 때 과녁이 밀림
    const dx=this.attack && hp>0 ? s.knock*1.45*Math.sin(Math.PI*step(hp,0,.48)):0;
    const X=978+dx,Y=360-(hp>0 ? s.hop*Math.sin(Math.PI*step(hp,0,.36)):0);
    g.fillStyle(0x081024,.41).fillEllipse(x,446,238,32);
    if(s.boss)bossAura(g,this.row.id,x,446,this.version+1,ult?stride:0,t*1000,1.13);
    if(this.attack)target(g,X,Y,this.attack && hp>=0 && hp<.105);
    this.box.setPosition(x,y).setScale(this.ultNow?Math.min(this.scale,1.46):this.scale).setAngle(tilt);
    this.view.update(dt);
    if(this.ultNow){this.ultf.tick(dt);this.bar(f,t);return;}
    if(ult && this.stage==='spirit' && ['fox','tiger'].includes(this.row.id)){
      drawMyth(f,this.row.id,x+(this.row.id==='fox'?-38:72),y-115,X,Y,(p+.21)/.44,1.13);
    }
    if(this.spell){
      catastrophe(f,this.spell[2],X,Y,p<0?p/this.hitAt:p/.78,92,s.ink);
    } else if(r.form && this.attack && k!=='skill'){
      const bespoke=ult && this.stage==='spirit' && ['fox','tiger'].includes(this.row.id);
      if(!bespoke && (ult || p<0)) releaseTrail(g,r.form,x+31,y-79,X,Y,(t/this.hitAt-.3)/.75,ult?86:32);
      if(p>=0)bloom(f,r.form,X,Y,p/(ult?.68:.39),ult?97:57,!ult);
    } else if(this.row.actor.boss && this.attack && p>=0){
      catastrophe(f,bossArts[this.row.id][3+s.turn%2][2],X,Y,p/.48,60,s.ink);
    }
    if(this.shoot)this.fly(p,X,Y);
    else if(this.attack && p>=0 && p<.48 && !this.spell)drawContact(f,s,X,Y,1,p/.48,k!=='combo');
    if(ranged && !this.shoot && !this.spell && !(ult && r.form) && p>=0 && p<.8){
      const progress=p/.8;
      if(!this.row.enemy){
        const {echo,accent,motion,ink}=this.sig;
        if(ult && echo)motif(g,echo,accent,726,341,progress,3);
        if(this.stage!=='spirit' || !ult || !['fox','tiger'].includes(this.row.id)){
          motif(f,motion,ink,846,350,progress,Math.floor(t*24));
        }
      }else{
        edge(f,x+70,y-90,X,Y,s.ink,11,1-progress);
        f.lineStyle(5,s.ink,1-progress).strokeEllipse(X,Y,168*progress,204*progress);
      }
    }
    this.bar(f,t);
  }
  bar(f,t) {
    f.fillStyle(0x060e1f,.8).fillRect(388,475,855,40);
    f.fillStyle(0x4d5362).fillRect(411,493,808,4);
    f.fillStyle(0xffcf77).fillRect(411,493,808*t/this.cycle,4);
    f.fillStyle(0xfff4da).fillCircle(411+808*t/this.cycle,495,5);
    if(this.attack)f.fillStyle(0xff9954).fillRect(411+808*this.hitAt/this.cycle,486,3,18);
  }
}

// A carved training post with a brass bullseye.
function target(g,x,y,flash){
  g.fillStyle(0x090d1b,.46).fillEllipse(x,446,116,28);
  g.fillStyle(0x2e1a24).fillRect(x-15,y,30,448-y).fillRect(x-39,435,78,14);
  g.fillStyle(0x9d6038).fillRect(x-10,y,20,437-y).fillRect(x-31,436,62,7);
  for(const [i,c] of [0x2b1625,0xe7af58,0x6e3527,0xe76534,0x4a2530,0xffce68].entries())
    g.fillStyle(flash?0xfffadd:c).fillCircle(x,y,48-8*i,12);
}
