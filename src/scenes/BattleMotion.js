import { tierOf } from '../logic/blowTiers.js';
import { cell, strokeKind } from '../rig/actionFrames.js';
import { reducedMotion } from '../logic/gait.js';
import { bloom, catastrophe, releaseTrail } from './lineageFX.js';
import { drawAlpha, drawAlphaGround } from './alphaFx.js';
import { bossArts } from '../logic/bossArts.js';
import { formKey, repertoire } from '../rig/repertoire.js';
import { drawContact, bossAura } from './animalMotion.js';
import { facing } from './battleLine.js';
import { climates, roleInk, signature } from './combatStyle.js';
import { clamp, ease, crescent, mix, edge, slash, sparks, shield, bolt, warm } from './stormInk.js';
import { styleOf } from '../logic/gauntlet.js';
import { style } from './ui.js';
import { DotLayer, dotLayerOk } from './dotLayer.js';

const visible = v => v?.c?.scene && v.c.visible && v.c.alpha > .06;
// 쓰는 동물의 성장 단계만큼 크기가 달라지는 것(맞은 자리를 한가운데로). 우두머리 한 방(alpha)은 수치(plan.size)에 이미 들어 있음
const GROWS = new Set(['contact', 'strike', 'bloom', 'crash', 'catastrophe', 'hitStars']);
const { sin, cos, PI } = Math;
const phase = e => e?.raid ? e.raid.phase + 1 : e?.phase3 ? 3 : e?.phase2 ? 2 : 1;

// Only the unit views are tracked. No random draws from the combat generator.
export class BattleMotion {
  constructor(sc) {
    this.sc = sc;
    const [theme, color, dust, x, y] = climates[sc.art] ?? climates.arena;
    Object.assign(this, { theme, color, dust, x, y });
    this.wet = ['rain', 'storm', 'mist'].includes(theme);
    this.ground = sc.add.graphics().setDepth(-1);
    this.front = sc.add.graphics().setDepth(1170); this.clean = !!sc.hantaHere;      // clean = 화면을 비운 전투(5스테이지): 잇는 선·화살표는 안 그리고, 남은 것은 도트로
    if (this.clean && dotLayerOk(sc)) { this.layer = new DotLayer(sc, 1170); this.layer.add(this.front); this.floor = new DotLayer(sc, -1); this.floor.add(this.ground); }      // floor = 발밑 그늘·고리·바닥에 긋는 줄
    // 다른 곳에서 만드는 잠깐짜리 그림(skillfx·fx·areaFx)도 도트로: 땅에 깔리는 것(깊이 100 아래)은 바닥 층, 나머지는 앞 층
    sc.dotInk = this.layer ? (g, r = 260) => { (g.depth <= 100 ? this.floor : this.layer).add(g, r); return g; } : null;
    this.bossBar = sc.add.graphics().setDepth(1802);
    this.name = sc.add.text(24, 620, '', style(17, '#ffe7ba')).setOrigin(0,.5).setDepth(1803);
    this.hp = sc.add.text(913, 620, '', style(17, '#fff1dd')).setOrigin(1,.5).setDepth(1803);
    this.effects = [];
    this.mirrors = [];
    this.zoom = 0;
    this.ghosts = [];
    this.strokes = [];
    this.pixelHits = sc.textures.exists('action-strips') && !reducedMotion();
    if (this.pixelHits) sc.textures.get('action-strips').setFilter(1); // NEAREST
    this.flare = sc.textures.exists('fx-flare') ? sc.add.image(0,0,'fx-flare').setDepth(12).setBlendMode('ADD').setVisible(false) : null;
    this.history = new WeakMap();
    this.lastWind = -1000;
    this.lights = [];
    if (sc.textures.exists('fx-flare')) {
      for (let i = 0; i < 7; i++) {
        this.lights.push(sc.add.image(x,y,'fx-flare').setDepth(-2).setBlendMode('ADD').setTint(color));
      }
    }
  }
  reset() {
    this.effects.length = 0;
    this.engaged = false;
    this.zoom = 0;
    this.history = new WeakMap();
    this.lastPhase = 1;
    this.hpTrail = 1;
    this.boss = null;
  }
  add(kind, life, fields) {
    if (this.sc.state.phase !== 'fight') return;
    const cap = kind === 'track' ? 4 : kind === 'step' ? 10 : 7;
    const group = this.effects.filter(f => f.kind === kind);
    if (group.length >= cap) this.effects.splice(this.effects.indexOf(group[0]), 1);
    this.effects.push({ kind, life, at: this.sc.time.now, gk: this.sc.fx?.k ?? 1, ...fields });      // gk = 지금 쓰는 동물의 크기 배율(fx.sized)
  }
  launch(a, b, ev, u, kind) {
    if (!a || !b || a === b || this.clean) return;
    const enemy = ev.side === 'e';
    const role = enemy ? 'enemy' : styleOf(u);
    const ink = enemy ? roleInk.enemy : ev.move === 'ult' ? signature(u, kind).ink : roleInk[role];
    const cast = !!ev.big || ev.move === 'skill' || ev.move === 'a2' || ev.boss;
    this.add('track', cast ? 450 : 272, { a, b, ink, cast });
  }
  trace(sprite, species) {
    // Sample the real projectile so the tail can't arrive before the hit.
    this.add('comet', 850, {sprite, points:[], ink:signature({speciesId:species}).ink});
  }
  /** 기 모으기(2026-12-27): level 1 강타 = 짧은 고리와 흙먼지, 2 스킬 = 고리 둘과 몸으로 빨려 드는 빛 알갱이 */
  gather(v, ms, ink, level = 2) { if (ms > 90) this.add('gather', ms, { v, ink, level }); }
  windUp(a,b,drive) {
    this.add('load', drive.windup*1000+150, {a,b,drive,ink:roleInk.bruiser});
  }
  connect(a, b, ev, heavy, drive) {
    if (!visible(b) || ev.dodged) return;
    const enemy = ev.side === 'e';
    const u = !enemy && this.sc.state.field.find(o => o.uid === ev.uid);
    const ink = enemy ? roleInk.enemy : u ? roleInk[styleOf(u)] : warm;
    const dir = (a?.c?.x ?? 0) < b.c.x ? 1 : -1;
    const x = b.c.x - dir * 19, y = b.c.y - (ev.boss && !enemy ? 45 : 21);
    const role=u && styleOf(u);
    if (ev.alpha || drive || heavy || ev.melee) this.sc.fx.onHit?.(x, y, ev.ink ?? ev.strike?.ink ?? ink, { heavy: .95, skill: 1.2, ult: 1.4 }[ev.alpha?.tier ?? (drive || heavy ? 'heavy' : '')] ?? .5);      // 맞는 순간의 빛(stageLight.js): 평타는 은은하게, 셀수록 넓게
    // Replace the contact stroke, keeping the lineage motif on ranged shots.
    // Skills, boss attacks and charges retain their full choreography.
    const basic = !ev.boss && (ev.alpha ? ev.alpha.tier === 'basic'
      : !drive && !ev.big && tierOf(ev) === 'basic');
    if (this.pixelHits && basic && (ev.strike || ev.alpha)) {
      const strike = ev.strike, move = ev.alpha?.fx ?? strike?.k;
      if (!ev.alpha && strike?.lineage) {
        this.add('bloom', 357, { x, y, lineage: strike.lineage, reverse: true, r: 36 });
      }
      const kind = strokeKind(move, enemy, strike?.id);
      const size = ev.alpha ? ev.alpha.size / 33 : 1.72 * (this.sc.fx?.k ?? 1);
      this.add('pixels', ev.alpha?.life ?? 250, { x, y: kind === 'quake' ? b.c.y : y, dir, size, kindName: kind });
      return;
    }
    if (ev.alpha) {   // 우두머리 공격: 자잘한 별·긁힘 대신 큰 이펙트 하나(겹치면 난잡)
      const plan=ev.alpha, col=ev.ink ?? ev.strike?.ink ?? ink;
      this.zoom=Math.max(this.zoom,plan.zoom);
      this.add('alpha',plan.life,{x:x+dir*10,y:y-14,dir,ink:col,plan,seed:Math.floor(x+y)%97});
      return;
    }
    if((drive || heavy || ev.melee) && (b.lastStars??-1)<this.sc.time.now) {
      b.lastStars=this.sc.time.now+440;
      this.add('hitStars',365,{b,dir,ink,heavy});
    }
    const lineage=ev.strike?.lineage ?? (u && ev.move==='ult'?repertoire[formKey(u)]:null);
    if(lineage)this.add('bloom',ev.move==='ult'?575:357,{x,y,lineage,reverse:ev.move!=='ult',r:ev.move==='ult'?79:43});
    if(ev.strike?.boss) {
      const fx=bossArts[ev.strike.id]?.[3+ev.strike.turn%2]?.[2];
      if(fx)this.add('catastrophe',427,{x,y,fx,r:52,ink:ev.strike.ink});
    }
    if (ev.strike) {
      this.add('contact',heavy || ev.boss ? 385 : 290,{x,y,dir,heavy,s:ev.strike});
    } else {
      this.add('strike', heavy ? 368 : 285, { x, y, dir, ink, melee: ev.melee, heavy, role, cross: ev.move === 'ult' });
    }
    if (drive) this.add('crash', 482, { x, y:y-(drive.high?14:0), dir:drive.dir, ink, high:drive.high, heavy });
    if ((drive || heavy) && visible(a) && this.sc.time.now - this.lastWind > 430) {
      this.lastWind = this.sc.time.now;
      this.add('wind', 195, { x, y, ink });
    }
  }
  protect(attacker, guard, ally, enemy = false, delay = 0) {
    if (!guard || (!ally && this.effects.some(f => f.kind === 'guard' && f.b === guard))) return;
    this.add('guard', delay + 530, { a: attacker, b: guard, ally, delay, ink: enemy ? 0xde91ff : roleInk.bruiser });
  }
  aid(a, tos, kind) {
    const ink = ['shield','taken'].includes(kind) ? roleInk.bruiser : roleInk.support;
    for (const b of tos) if (b && a && b !== a) this.add('aid', 480, { a,b,ink });
  }
  terrain(t, boss) {
    const { ground:g, theme, color } = this;
    const power = phase(boss);
    if (power > this.lastPhase) this.add('phase', 720, { x: this.sc.eViews.get(boss.eid)?.c.x ?? 760, y: 433, ink:color });
    this.lastPhase = power;
    const hot = ['lava','heart','rupture'].includes(theme);
    const pulse = .5 + .5*sin(t*(hot ? 3.5 : 1.7));
    this.lights.forEach((o,i) => {
      if (!i) o.setPosition(this.x,this.y).setDisplaySize(480,330).setAlpha(.1 + .17*pulse + .055*power);
      else if (theme === 'rain' && i < 5) {
        const [x,y] = [[123,495],[320,496],[1037,503],[1173,548]][i-1];
        o.setPosition(x,y).setTint(0xffad52).setDisplaySize(95,125).setAlpha(.28 + .1*sin(11*t+i));
      } else {
        const fog = this.wet || theme === 'sand' || theme === 'ice';
        o.setPosition(((i*241+t*38)%1640)-150, 372+sin(i*9+t*.54)*54)
          .setDisplaySize(fog ? 540 : 95, fog ? 59 : 121).setAlpha(.09+.07*sin(i+t));
      }
    });
    if (theme==='grove') {
      // Slanted shafts of sunlight and individual turning leaves.
      for(let i=0;i<4;i++){
        const x=468+i*71+13*sin(t*.67+i), dx=-230+28*sin(t*.43+i);
        g.fillStyle(0xfff4bc,.028+.018*sin(i+t)).fillTriangle(x,79,x+dx,538,x+dx+50+i*15,538);
      }
      for(let i=0;i<18;i++){
        const p=(i*.618+t*(.103+i%4*.023))%1;
        const x=72+(i*157+293*p)%1150+43*sin(11*p+i), y=128+p*398+15*sin(15*p);
        const dx=(4+i%4)*cos(17*p+i),dy=4*sin(21*p+i);
        g.fillStyle([0xe4fe76,0x95d838,0xffcd59][i%3],.89*sin(p*PI))
          .fillTriangle(x-dx,y-dy,x+dx,y+dy,x-dy,y+dx*.56);
      }
    }
    if (this.wet && theme!=='mist') {
      // 빗방울 파문: 테두리 원 대신 양옆으로 벌어지는 짧은 물결 두 점(바닥이 어수선해지지 않게)
      for (let i=0;i<12;i++) {
        const p=(t*1.2+i*.617)%1, x=(i*347+Math.floor(t*1.2+i*.617)*233)%1280, y=345+i*91%240, r=2+8*p;
        g.fillStyle(color,.38*(1-p)).fillRect(x-r-2,y,4,1.3).fillRect(x+r-2,y,4,1.3);
      }
      const q=t%5.4;
      if (q<.33) {
        const x=400+Math.floor(t/5.4)*317%510;
        bolt(g,x-94,45,x,364,color,1-q/.33,Math.floor(t*31));
        g.fillStyle(0xabcaff,.105*(1-q/.33)).fillRect(0,0,1280,600);
      }
    }
    if (power > 1) g.fillStyle(color,.032*power).fillRect(0,0,1280,602);
    if (power>1 && (theme==='rift' || theme==='rupture')) {      // 우두머리가 거세질 때만
      for (let i=0;i<3;i++) {
        const r=(((t*.27+i/3)%1));
        g.lineStyle(2+i,color,.55*(1-r)).strokeEllipse(this.x,this.y,80+350*r,110+450*r,40);
      }
    }
    if (theme==='wisp' || theme==='moon') {
      for (let i=0;i<7;i++) {
        const x=111+i*164+22*sin(t+i*94), y=241+58*sin(t*.7+i);
        g.fillStyle(this.dust,.5+.3*sin(t*2+i)).fillRect(x-1.3,y-1.3,2.7,2.7);
      }
    }
    // 바닥 위에 세모로 솟던 불꽃·수정은 뺌: 용암과 수정은 이제 배경 그림 안에 있다
    for(let i=0;i<14+power*7;i++){
      const p=(i*.611+t*(.15+.046*(i%4)))%1;
      const x=30+(i*197)%1220+17*sin(p*5+i), y=theme==='ice' ? 157+400*p : 544-p*(116+i%7*43);
      g.fillStyle(i%3 ? color : warm,.75*sin(p*PI)).fillRect(x,y,2+i%3,hot ? 7 : 3);
    }
  }
  foot(v, unit, enemy, time) {
    const { c }=v, old=this.history.get(v);
    const lift = (v.arcHeight || 0) + (unit.flying ? this.sc.BF.flyLift : 0);
    const x=c.x, y=c.y+34*c.scaleY+lift;
    const lamp=this.sc.stageLight,w=(unit.boss ? 121 : 77)*c.scaleX*(enemy ? 1 : .55+.45*(this.sc.big ?? 1));
    const ink=roleInk[enemy ? 'enemy' : styleOf(unit)] ?? warm;
    const g=this.ground;
    g.fillStyle(0x060817,.43*clamp(1-lift/155)).fillEllipse(x,y,w,14,16);
    if (!enemy && !unit.down && !this.sc.fightHud?.on) {
      // The stance tint follows changes made during regroup, including a hybrid.
      g.lineStyle(2,ink,.71).lineBetween(x-15,y,x+15,y);
    }
    const sprite=v.rig?.view?.sprite;
    if (!lamp && (this.wet || this.theme==='ice') && sprite?.visible && y<585 && !v.dying) {      // 몸 모양 그림자가 있으면 반사는 안 그림(같은 자리에 겹쳐 지저분)
      let o=this.mirrors[this.used++];
      if (!o) {
        o=this.sc.add.image(0,0,sprite.texture.key).setDepth(-3).setFlipY(true);
        this.mirrors.push(o);
      }
      o.setTexture(sprite.texture.key,sprite.frame.name).setFlipX(sprite.flipX).setVisible(true)
        .setPosition(x+sin(time*.009+x)*2,y+2+lift*.35).setOrigin(.5,0)
        .setDisplaySize(Math.min(190,sprite.displayWidth*c.scaleX),Math.min(69,sprite.displayHeight*c.scaleY*.5))
        .setAlpha(.18*c.alpha);
    }
    const track=old ?? { trail:[], step:0, lift:0 };
    const moving = v.drive || v.lunge || v.walking || v.dash || v.dive || v.sortie || v.wind || v.kick;
    // Read the stride without consuming the footstep used for sound.
    const plant = v.gaitStride ? Math.floor(2 * (v.gaitDist || 0) / v.gaitStride) : 0;
    if (old && (moving || old.lift > 5) && Math.hypot(x-old.x,y-old.y)<110) {
      const landing=old.lift>5 && lift<=5;
      const rush=!!(v.drive || v.lunge || v.dash || v.dive || v.wind || v.kick);
      const dry = this.pixelHits && !this.wet && this.theme !== 'ice';
      const planted = plant > old.plant && v.gait === 'run';
      const stamp = dry && (landing || planted || rush && !v.kick);
      if ((landing || (time>track.step && (planted || Math.abs(x-old.x)>1.2))) && lift<9 && !unit.flying) {
        this.add('step',landing ? 478 : 327,{x,y,ink:this.dust,land:landing,dir:x>=old.x?-1:1,stamp});
        track.step=time+144;
      }
      const travel = Math.hypot(c.x-old.x,c.y-old.top);
      if (this.pixelHits && !v.kick && rush && travel > 2 && time > old.time) {
        const force = clamp((1000*travel/(time-old.time) - 165)/325);
        if (force > .05) {
          const dx = (x-old.x)/travel, dy = (c.y-old.top)/travel;
          // Thin speed strokes trail the moving body, never point at a
          // predicted target. Opponents can change direction mid-dash.
          for (const side of [-1,0,1]) {
            const X = x-dx*24-dy*side*13, Y = c.y-8-dy*24+dx*side*13;
            const len = (side ? 40 : 68)*force;
            this.ground.lineStyle(side ? 3 : 5, side ? ink : warm, force*.82)
              .lineBetween(X,Y,X-dx*len,Y-dy*len);
          }
        }
      }
      if (rush && travel>2) {
        track.trail.push({x:c.x,y:c.y-19,time});
        if (sprite?.visible && (v.drive || v.dash || v.dive || v.wind) && time>(track.echo ?? 0)) {
          track.echo=time+39;
          const m=sprite.getWorldTransformMatrix();
          this.add('ghost', 159, {tex:sprite.texture.key, frame:sprite.frame.name,
            x:m.tx, y:m.ty, sx:Math.hypot(m.a,m.b), sy:Math.hypot(m.c,m.d), angle:Math.atan2(m.b,m.a),
            ox:sprite.originX, oy:sprite.originY, flip:sprite.flipX, ink});
        }
        if (track.trail.length>7) track.trail.shift();
      }
    }
    // 우두머리 공격: 덮치고 휘두르는 짧은 순간만 몸 잔상
    if (sprite?.visible && time>(v.alphaFrom ?? Infinity) && time<(v.alphaUntil ?? 0) && time>(track.echo ?? 0)) {
      track.echo=time+34;
      const m=sprite.getWorldTransformMatrix();
      this.add('ghost', 170, {tex:sprite.texture.key, frame:sprite.frame.name,
        x:m.tx, y:m.ty, sx:Math.hypot(m.a,m.b), sy:Math.hypot(m.c,m.d), angle:Math.atan2(m.b,m.a),
        ox:sprite.originX, oy:sprite.originY, flip:sprite.flipX, ink:v.alphaInk ?? ink});
    }
    const trail=track.trail;
    while (trail.length && time-trail[0].time>126) trail.shift();
    for (let i=1;i<trail.length;i++){
      const a=trail[i-1], b=trail[i];
      if(b.time-a.time>62)continue;
      edge(g,a.x,a.y,b.x,b.y,ink,2+i*.95,.52*i/trail.length);
      g.lineStyle(2,ink,.48).lineBetween(a.x,a.y+12,b.x,b.y+12);
    }
    Object.assign(track,{x,y,top:c.y,lift,plant,time});
    this.history.set(v,track);
  }
  pixels(kind, x, y, dir, p, size) {
    const frame = cell(kind, p);
    let o = this.strokes[this.strokeCount++];
    if (!o) this.strokes.push(o = this.sc.add.image(x,y,'action-strips',frame));
    const depth = kind === 'dust' ? 2 : 1171;
    if (o.depth !== depth) o.setDepth(depth);
    o.setFrame(frame).setPosition(Math.round(x),Math.round(y)).setFlipX(dir < 0)
      .setScale(size).setAlpha(clamp((1-p)*3)).setVisible(true);
  }
  paint(f, dt) {
    const K=f.gk ?? 1, on=GROWS.has(f.kind) ? [this.front,this.ground] : [], X0=f.x ?? f.b?.c?.x, Y0=f.y ?? (f.b?.c ? f.b.c.y-51 : null);
    if (K === 1 || !on.length || X0 == null || Y0 == null) return this.draw(f, dt);
    for (const g of on) g.save().translateCanvas(X0*(1-K),Y0*(1-K)).scaleCanvas(K,K);
    this.draw(f, dt); for (const g of on) g.restore();
  }
  draw(f, dt) {
    const g=this.front, p=clamp(dt/f.life), a=1-p, {ink, x, y}=f;
    switch(f.kind) {
      case 'pixels':
        this.pixels(f.kindName,x,y,f.dir,p,f.size);
        break;
      case 'ghost': {
        if(!this.sc.textures.exists(f.tex))break;
        let o=this.ghosts[this.copies++];
        if(!o)this.ghosts.push(o=this.sc.add.image(x,y,f.tex).setDepth(26));
        o.setTexture(f.tex,f.frame).setOrigin(f.ox,f.oy).setScale(f.sx,f.sy).setPosition(x,y)
          .setFlipX(f.flip).setRotation(f.angle).setTintFill(ink).setAlpha(a*.39).setVisible(true);
        break;
      }
      case 'comet': {
        const path=f.points;
        if(f.sprite.scene)path.push({x:f.sprite.x,y:f.sprite.y,dt});
        while(path.length && dt-path[0].dt>142)path.shift();
        for(let i=1;i<path.length;i++){
          const u=path[i-1],v=path[i],k=1-(dt-v.dt)/142;
          edge(g,u.x,u.y,v.x,v.y,ink,7*k,k*.86);
          if(i%2)g.fillStyle(warm,k).fillCircle(u.x,u.y-9*sin(i*.7),2,6);
        }
        break;
      }
      case 'load': {
        if(!visible(f.a) || f.a.drive!==f.drive || f.drive.contact)break;
        const {dir,elapsed,windup}=f.drive, k=clamp(elapsed/windup), A=f.a.c;
        const X=A.x+dir*22, Y=A.y-13;
        this.zoom=Math.max(this.zoom,.61*ease(k));
        for(let i=0;i<8;i++){
          const dx=dir*(1-k)*(60+i*13)*(f.gk ?? 1),dy=sin(i*27)*(1-k)*63*(f.gk ?? 1);
          edge(this.ground,X-dx,Y+dy,X-dx*.63,Y+dy*.63,i%3?ink:warm,3,k);
        }
        this.ground.lineStyle(3,ink,.82).strokeEllipse(A.x,A.y+32,(133-63*k)*(f.gk ?? 1),(29-14*k)*(f.gk ?? 1),24);
        break;
      }
      case 'gather': {
        if(!visible(f.v))break;
        const o=f.v.c, m=f.v.rig?.view?.sprite?.getWorldTransformMatrix?.(), c={x:(m?mix(o.x,m.tx,.8):o.x)-13*facing(f.v),y:o.y}, big=f.level>1, k=ease(p), b=c.y+34, sz=(o.scaleX||1)*(f.gk ?? 1), R=(big?86:58)*sz;      // 뒤로 움츠린 몸을 따라감
        for(let i=0;i<(big?2:1);i++){      // 바닥 고리가 발밑으로 조여 듦(도트처럼 굵은 두 겹)
          const q=clamp(p*(big?1.5:1.15)-i*.42); if(q<=0)continue;
          this.ground.lineStyle(big?6:5,0x291a1f,.5*q).strokeEllipse(c.x,b,R*(2.3-1.35*q),R*(.62-.36*q),28);
          this.ground.lineStyle(big?3:2,ink,.35+.6*q).strokeEllipse(c.x,b,R*(2.3-1.35*q),R*(.62-.36*q),28);
        }
        if(big){
          this.ground.fillStyle(ink,.16+.16*k).fillEllipse(c.x,b,R*1.5,R*.42,24);
          for(let i=0;i<6;i++){      // 바닥에서 솟는 빛줄기: 모일수록 높아짐
            const u=i/6*2*PI+p*1.6, X=Math.round(c.x+R*.62*cos(u)), Y=b+R*.16*sin(u), h=(26+74*k)*sz*(.55+.45*sin(p*15+i*2.1)**2), w=Math.max(3,Math.round(4*sz));
            const lay=sin(u)<0?this.ground:g; lay.fillStyle(ink,.2+.4*k).fillRect(X-w,Y-h,w*2,h).fillStyle(warm,.3+.5*k).fillRect(X-w/2,Y-h*.72,w,h*.72);
          }
          for(let i=0;i<20;i++){      // 네모 알갱이: 둘레에서 소용돌이치며 가슴으로
            const q=(p*2.4+i/20)%1, r=R*1.75*(1-q)**1.4, u=i*2.4+q*2.6, s=Math.max(4,Math.round((4+6*q)*sz));
            const X=Math.round(c.x+r*cos(u)), Y=Math.round(c.y-18*sz+r*.72*sin(u));
            g.fillStyle(0x291a1f,.55*q).fillRect(X-s/2-1,Y-s/2-1,s+2,s+2);
            g.fillStyle(i%3?ink:warm,.35+.65*q).fillRect(X-s/2,Y-s/2,s,s);
          }
          if(p>.86){const q=(p-.86)/.14; g.lineStyle(4,warm,1-q).strokeCircle(c.x,c.y-18*sz,R*(.25+.8*q));}      // 다 모였다: 짧은 번쩍 고리
        }
        break;
      }
      case 'lock': case 'crash': {
        const hit=f.kind==='crash', blast=1-ease(p/.77), r=1-(1-p)**3;
        this.zoom=Math.max(this.zoom,blast*(hit?1:.72));
        if(this.flare) this.flare.setPosition(x,y).setTint(hit?ink:warm).setDisplaySize(400*(f.gk ?? 1),292*(f.gk ?? 1)).setAlpha(.94*blast).setVisible(true);
        this.ground.lineStyle(4,ink,.83*a).strokeEllipse(x,y+56,26+306*r,7+51*r,32);
        if(hit){
          crescent(g,x,y,f.dir,f.high,f.heavy?119:92,ink,p);
          g.lineStyle(3,warm,.94*blast).strokeEllipse(x+f.dir*37*r,y,21+57*r,23+136*r,28);
          for(let i=-4;i<=4;i++){
            const X=x+f.dir*(55+69*r)*cos(i*.29),Y=y+(47+58*r)*sin(i*.29);
            edge(g,X,Y,X+f.dir*(13+23*blast),Y+i*6,i%2?warm:ink,3,blast);
          }
        } else if (this.pixelHits) {
          // Two opposing arcs belong to the existing first clash, not a
          // second damage event. Keep the fighters' faces clear in the middle.
          this.pixels('slash', x-25, y, 1, p, 1.84);
          this.pixels('moon', x+25, y, -1, p, 1.84);
          break;
        }else{
          slash(g,x,y,-.6,79,ink,p,1);
          slash(g,x,y,.6,79,roleInk.enemy,p,1);
        }
        sparks(g,x,y,warm,p,126,17);
        sparks(g,x,y,ink,p,153,15);
        break;
      }
      case 'track': case 'aid': {
        if(!visible(f.a)||!visible(f.b))break;
        const A=f.a.c,B=f.b.c, support=f.kind==='aid';
        const k=clamp(p*1.36), h=support ? 57 : f.cast ? 27 : 12;
        const X=mix(A.x,B.x,k),Y=mix(A.y,B.y,k)-24-h*sin(PI*k);
        const q=Math.max(0,k-.39);
        const head=Math.min(1,a*3);
        edge(g,mix(A.x,B.x,q),mix(A.y,B.y,q)-24-h*sin(PI*q),X,Y,ink,support?4:2.4,head*.83);
        g.fillStyle(ink,head).fillCircle(X,Y,support ? 6 : 4,8);
        g.lineStyle(3,ink,a).strokeEllipse(A.x,A.y+32,66+p*36,15+p*6,18);
        if(!support) {
          const tx=B.x,ty=B.y-65;
          g.lineStyle(3,ink,head).lineBetween(tx-8,ty,tx,ty+6).lineBetween(tx,ty+6,tx+8,ty);
        }
        break;
      }
      case 'guard': {
        if(!visible(f.b))break;
        const b=f.b.c, dir=facing(f.b), bx=b.x+dir*37, by=b.y-18;
        const k=clamp((dt-f.delay)/530), alpha=clamp((1-k)*2);
        if(visible(f.ally)) {
          const u=f.ally.c;
          edge(g,b.x,b.y+26,u.x,u.y+26,ink,3,alpha*.68);
          g.lineStyle(3,ink,alpha).strokeEllipse(u.x,u.y+31,95,23,18);
        }
        if(visible(f.a)){
          const v=f.a.c;
          edge(g,v.x,v.y-19,bx,by,dir>0?roleInk.enemy:roleInk.skirm,3,.53*alpha);
        }
        shield(g,bx,by,dt<f.delay ? 21 : 42-k*9,ink,alpha);
        if(k>0)sparks(g,bx,by,ink,k,65);
        break;
      }
      case 'hitStars': {
        if(!visible(f.b))break;
        const b=f.b.c;
        for(let i=0;i<(f.heavy?5:3);i++){
          const angle=-1.57+(i-1)*.86;
          const X=b.x+f.dir*(8+cos(angle)*p*56),Y=b.y-51-36*Math.sin(2.55*p)+sin(angle)*p*27;
          const r=(f.heavy?10:7)*(1-p*p);
          g.fillStyle(i%2?ink:0xffed99,a);
          g.fillTriangle(X-r,Y,X,Y-r*.36,X+r,Y).fillTriangle(X-r,Y,X,Y+r*.36,X+r,Y);
          g.fillTriangle(X,Y-r,X-r*.35,Y,X,Y+r).fillTriangle(X,Y-r,X+r*.35,Y,X,Y+r);
        }
        break;
      }
      case 'mendPulse':
        if (visible(f.b)) this.pixels('mend', f.b.c.x, f.b.c.y+4, 1, p, 1.26);
        break;
      case 'blockPulse': {
        if(!visible(f.b))break;
        const b=f.b.c, dir=facing(f.b), X=b.x+dir*37, Y=b.y-17;
        if (this.pixelHits) { this.pixels(f.repel ? 'counter' : 'ward', X, Y, dir, p, 1.62); break; }
        shield(g,X,Y,35+14*Math.sin(p*PI),ink,a);
        g.lineStyle(3,0xe6ffff,a).strokeEllipse(X+dir*15,Y,24+28*p,76+70*p,18);
        sparks(g,X+dir*21,Y,ink,p,62,9);break;
      }
      case 'shatter': {
        if(!visible(f.b))break;
        const b=f.b.c, X=b.x, Y=b.y-32, progress=ease(p*4);
        if(visible(f.a)&&p<.4){
          const a=f.a.c;
          edge(g,a.x,a.y-22,mix(a.x,X,progress),mix(a.y-22,Y,progress),ink,4,1-p*2);
        }
        if(p>.15){
          const k=(p-.15)/.85,r=(f.final?125:69)*Math.sqrt(k);
          g.lineStyle(4,ink,a).strokeCircle(X,Y,r);
          for(let i=0;i<(f.final?14:7);i++){
            const u=i*2.4,dx=cos(u),dy=sin(u),x=X+dx*r,y=Y+dy*r+44*k*k;
            g.fillStyle(i%2?ink:warm,a).fillTriangle(x+dx*13,y+dy*13,x+dy*6,y-dx*6,x-dy*6,y+dx*6);
          }
        }
        break;
      }
      case 'catastrophe':
        catastrophe(g,f.fx,x,y,p,f.r,ink);
        break;
      case 'slimeEcho': {
        if(visible(f.origin) && p<.52) {
          const u=f.origin.c;
          releaseTrail(g,f.lineage,u.x,u.y-28,x,y,p/.52,52);
          g.lineStyle(3,ink,a).strokeEllipse(u.x,u.y+20,95*p+32,28*p+10);
        }
        if(p>.44)bloom(g,f.lineage,x,y,(p-.44)/.56,56);
        break;
      }
      case 'bloom':
        bloom(g,f.lineage,x,y,p,f.r,f.reverse);
        break;
      case 'alpha':
        drawAlphaGround(this.ground,f,p,this.dust);
        drawAlpha(g,f,p,this.dust);
        break;
      case 'contact':
        drawContact(g,f.s,x,y,f.dir,p,f.heavy);
        break;
      case 'strike':
        if (f.role==='skirm' && f.melee) crescent(g,x,y,f.dir,true,94,ink,p);
        if (f.role==='ranged' || f.role==='support') {
          const r=(f.role==='ranged'?49:27)*Math.sqrt(p);
          g.lineStyle(3,ink,a).strokeCircle(x,y,r);
          if(f.role==='ranged')slash(g,x,y,-.45*f.dir,51,ink,p,1);
        }
        if (f.melee || f.heavy) slash(g,x,y,-.65*f.dir,f.heavy?66:41,ink,p,f.heavy?3:1);
        if (f.cross) slash(g,x,y,.65*f.dir,69,0x58eaff,p);
        sparks(g,x,y,ink,p,f.heavy?76:35,f.heavy?12:6);
        break;
      case 'wind':
        for (let i=0;i<16;i++){
          const X=i%2?1260:20,Y=165+(i*199)%392;
          g.lineStyle(1+i%3,ink,.46*a).lineBetween(X,Y,mix(X,x,.14*a),mix(Y,y,.14*a));
        }
        break;
      case 'phase':
        this.ground.lineStyle(5,ink,a).strokeEllipse(x,y,1210*Math.sqrt(p),312*p,42);
        sparks(g,x,y,ink,p,320,25);
        break;
      case 'step': {
        if (f.stamp) {
          this.pixels('dust', x, y-3, -f.dir, p, f.land ? 1.36 : .97);
          break;
        }
        const r=f.land?55:29;
        if(this.wet) g.lineStyle(2,ink,.89*a).strokeEllipse(x,y,r*p*2,r*p*.41,14);
        for(let i=0;i<(f.land?15:6);i++){
          const dx=f.land?cos(i*3.8):f.dir, X=x+dx*p*r*(.4+i%5*.26), Y=y-(4*p*a)*r*(.26+i%4*.18);
          g.fillStyle(ink,.82*a).fillRect(X,Y,3,this.wet?6:3);
        }
      }
    }
  }
  /** 동물과 적이 서 있는 바닥 네모 */
  field() {
    const b=[1e9,1e9,-1e9,-1e9];for(const L of [this.sc.uViews,this.sc.eViews])for(const v of L.values()){if(!v.c?.visible||v.onBench)continue;const {x,y}=v.c,r=v.eRef?.boss?230:130;b[0]=Math.min(b[0],x-r);b[1]=Math.min(b[1],y-60);b[2]=Math.max(b[2],x+r);b[3]=Math.max(b[3],y+(v.eRef?.boss?130:96));}
    // 우두머리 한 방은 배경을 어둡게 하고 집중선을 화면 끝까지 그음(잘라 내면 어두운 네모의 가장자리가 보임)
    if(this.effects.some(f=>f.kind==='phase'||f.kind==='wind'||f.kind==='alpha'&&(f.plan?.dim||f.plan?.rays)))return [0,0,1280,720];
    return b[2]>b[0]?b:null;
  }
  /** 지금 그려진 이펙트가 차지하는 네모(넉넉히). 없으면 null */
  bounds() {
    const b=[1e9,1e9,-1e9,-1e9], put=(x,y,r)=>{b[0]=Math.min(b[0],x-r);b[1]=Math.min(b[1],y-r);b[2]=Math.max(b[2],x+r);b[3]=Math.max(b[3],y+r);};
    for(const f of this.effects){
      if(f.kind==='ghost')continue;
      if(f.kind==='wind'||f.kind==='phase')return [0,0,1280,720];
      if(f.x!=null)put(f.x,f.y,f.kind==='step'?70:230);
      for(const v of [f.a,f.b,f.v,f.ally,f.origin])if(v?.c?.scene)put(v.c.x,v.c.y,190);
      if(f.points)for(const q of f.points)put(q.x,q.y,30);
    }
    for(const q of this.sc.guardActs?.prey??[])if(q.b?.c?.scene)put(q.b.c.x,q.b.c.y-50,44);
    const w=this.sc.state?.ward;if(w){const v=this.sc.eViews.get(w.eid);if(v?.c?.scene)put(v.c.x,v.c.y,130);}
    return b[2]>b[0]?b:null;
  }
  drawBoss(boss, dt) {
    const show=!!boss && !this.sc.logText?.visible;
    const g=this.bossBar.clear();
    this.name.setVisible(show);this.hp.setVisible(show);
    if(!show){this.sc.relay?.taste(null);return;}
    const pct=clamp(this.sc.clar.frac('e'+boss.eid,boss))*(this.sc.awe?.fill??1);
    if(this.boss!==boss){this.hpTrail=pct;this.boss=boss;}
    this.hpTrail=Math.max(pct,this.hpTrail-dt*.24);
    const body=this.sc.eViews.get(boss.eid), warning=this.sc.state.bossWarn;
    const charge=warning?.eid===boss.eid?clamp(1-(warning.at-this.sc.state.time)/this.sc.D.config.gauntlet.bossSkill.warn):0;
    if (visible(body) && !this.sc.awe?.q) bossAura(this.ground,boss.id,body.c.x,body.c.y+30,phase(boss),charge,this.sc.time.now);
    const ward=this.sc.state.ward;
    const layers=ward?.eid===boss.eid&&!this.sc.awe?.q?ward.left:0;
    const top=!!this.sc.fightHud?.on, ph=this.sc.phone;      // 판이 없는 전투에서는 시간 아래 가운데에
    if(this.onTop!==top){
      this.onTop=top;
      this.name.setPosition(...(top?[ph?390:380,ph?62:50]:[24,620])).setFontSize(top&&ph?25:17);
      this.hp.setPosition(...(top?[ph?890:900,ph?62:50]:[913,620])).setFontSize(top&&ph?25:17);
    }
    this.name.setText(`${boss.name}   ·   ${phase(boss)}단계`+(layers?'   ◆ 결계 '+layers+'겹':''));
    if(layers){
      const v=this.sc.eViews.get(boss.eid);
      if(visible(v)){
        const X=v.c.x,Y=v.c.y-32;
        for(let i=0;i<layers;i++)this.front.lineStyle(2,0x89f6ff,.62-i*.13).strokeEllipse(X,Y,126+i*17,144+i*18,32);
      }
    }
    this.hp.setText(`${Math.ceil(pct*boss.maxHp-1e-8)} / ${Math.ceil(boss.maxHp)}`);
    const x=top?this.name.x:this.name.x+this.name.width+18,w=top?this.hp.x-x:this.hp.x-this.hp.width-x-18,y=top?(ph?84:67):615;
    this.sc.relay?.taste(top?boss:null,x+w+16,y+5,ph);      // 체력 막대 오른쪽: 약점 반응
    if(top)g.fillStyle(0x140c22,.92).fillRect(x-4,y-2,w+8,15).fillRect(x-2,y-4,w+4,19);
    else g.fillStyle(0x140d17).fillRoundedRect(x-2,y-2,w+4,15,4);
    g.fillStyle(0xffbd66).fillRect(x,y,w*this.hpTrail,11);
    g.fillStyle(0xd9324a).fillRect(x,y,w*pct,11);
    g.fillStyle(0xff9182).fillRect(x,y,w*pct,3);
    for(let i=1;i<10;i++)g.fillStyle(0x350921,.65).fillRect(x+w*i/10,y,1,11);
  }
  update(dt) {
    const {sc}=this,s=sc.state, time=sc.time.now;
    const fight=s.phase==='fight';
    this.front.clear();this.ground.clear().setAlpha(1);
    this.used=this.copies=this.strokeCount=0;
    this.flare?.setVisible(false);
    this.zoom=fight ? Math.max(0,this.zoom-dt*3.9) : 0;
    const boss=fight && (s.enemies.find(e=>e.eid===s.raidBoss && e.hp>0) ?? s.enemies.find(e=>e.boss && e.hp>0));
    this.drawBoss(boss,dt);
    for(const o of this.lights)o.setVisible(fight);
    if(fight){
      this.terrain(time/1000,boss);
      if(!this.engaged && !s.charging){
        const c=s.clashes?.[0], u=sc.uViews.get(c?.uid), e=sc.eViews.get(c?.eid);
        if(visible(u) && visible(e) && !u.sortie && !e.sortie && Math.abs(u.c.x-e.c.x)<121) {
          this.engaged=true;
          this.add('lock',477,{x:(u.c.x+e.c.x)/2,y:(u.c.y+e.c.y)/2-19,ink:roleInk.bruiser});
        }
      }
      for(const side of ['u','e']){
        const units=side==='u'?s.field:s.enemies, views=side==='u'?sc.uViews:sc.eViews;
        for(const o of units){
          if(o.down || o.resting || o.hp<=0)continue;
          const v=views.get(side==='u'?o.uid:o.eid);
          if(visible(v)&&!v.away)this.foot(v,o,side==='e',time);
        }
      }
      this.effects=this.effects.filter(f=>time-f.at<f.life);
      for(const f of this.effects)this.paint(f,time-f.at);
    }
    // Parallax stays behind the actors. The playing field and input camera
    // never move, even when the player taps a unit during the impact.
    if(sc.fieldBackdrop?.scene){
      const k=1+Math.max(.054*this.zoom,sc.awe?.push??0,sc.finale?.done?0:(sc.finale?.backdropZoom??0));
      sc.fieldBackdrop.setDisplaySize(1280*k,720*k).setY(360-6*this.zoom);
    }
    if(this.zoom>0)sc.stageShade.setAlpha(.38+.61*this.zoom);
    for(let i=this.strokeCount;i<this.strokes.length;i++)this.strokes[i].setVisible(false);
    for(let i=this.copies;i<this.ghosts.length;i++)this.ghosts[i].setVisible(false);
    if(this.layer){this.layer.flush(fight?this.bounds():null);this.floor.flush(fight?this.field():null);}
    for(let i=this.used;i<this.mirrors.length;i++)this.mirrors[i].setVisible(false);
  }
}
