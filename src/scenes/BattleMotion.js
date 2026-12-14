import { climates, roleInk, signature } from './combatStyle.js';
import { clamp, mix, edge, slash, sparks, shield, bolt, warm } from './stormInk.js';
import { styleOf } from '../logic/gauntlet.js';
import { style } from './ui.js';

const visible = v => v?.c?.scene && v.c.visible && v.c.alpha > .06;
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
    this.front = sc.add.graphics().setDepth(1170);
    this.bossBar = sc.add.graphics().setDepth(1802);
    this.name = sc.add.text(24, 620, '', style(17, '#ffe7ba')).setOrigin(0,.5).setDepth(1803);
    this.hp = sc.add.text(913, 620, '', style(17, '#fff1dd')).setOrigin(1,.5).setDepth(1803);
    this.effects = [];
    this.mirrors = [];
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
    this.effects.push({ kind, life, at: this.sc.time.now, ...fields });
  }
  launch(a, b, ev, u, kind) {
    if (!a || !b || a === b) return;
    const enemy = ev.side === 'e';
    const role = enemy ? 'enemy' : styleOf(u);
    const ink = enemy ? roleInk.enemy : ev.move === 'ult' ? signature(u, kind).ink : roleInk[role];
    const cast = !!ev.big || ev.move === 'skill' || ev.move === 'a2' || ev.boss;
    this.add('track', cast ? 450 : 272, { a, b, ink, cast });
  }
  connect(a, b, ev, heavy) {
    if (!visible(b) || ev.dodged) return;
    const enemy = ev.side === 'e';
    const u = !enemy && this.sc.state.field.find(o => o.uid === ev.uid);
    const ink = enemy ? roleInk.enemy : u ? roleInk[styleOf(u)] : warm;
    const dir = (a?.c?.x ?? 0) < b.c.x ? 1 : -1;
    const x = b.c.x - dir * 19, y = b.c.y - (ev.boss && !enemy ? 45 : 21);
    this.add('strike', heavy ? 362 : 222, { x, y, dir, ink, melee: ev.melee, heavy, cross: ev.move === 'ult' });
    if (heavy && visible(a) && this.sc.time.now - this.lastWind > 430) {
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
        const [x,y] = [[72,306],[231,331],[1038,377],[1253,351]][i-1];
        o.setPosition(x,y).setTint(0xffad52).setDisplaySize(95,125).setAlpha(.28 + .1*sin(11*t+i));
      } else {
        const fog = this.wet || theme === 'sand' || theme === 'ice';
        o.setPosition(((i*241+t*38)%1640)-150, 372+sin(i*9+t*.54)*54)
          .setDisplaySize(fog ? 540 : 95, fog ? 59 : 121).setAlpha(.09+.07*sin(i+t));
      }
    });
    if (this.wet && theme!=='mist') {
      for (let i=0;i<28;i++) {
        const p=(t*1.73+i*.617)%1, x=(i*347+Math.floor(t*1.73+i*.617)*233)%1280;
        g.lineStyle(1,color,.53*(1-p)).strokeEllipse(x,453+i*91%141,4+27*p,1+7*p,10);
      }
      const q=t%5.4;
      if (q<.33) {
        const x=400+Math.floor(t/5.4)*317%510;
        bolt(g,x-94,45,x,364,color,1-q/.33,Math.floor(t*31));
        g.fillStyle(0xabcaff,.105*(1-q/.33)).fillRect(0,0,1280,600);
      }
    }
    if (power > 1) g.fillStyle(color,.032*power).fillRect(0,0,1280,602);
    if (theme==='rift' || theme==='rupture') {
      for (let i=0;i<3;i++) {
        const r=(((t*.27+i/3)%1));
        g.lineStyle(2+i,color,.55*(1-r)).strokeEllipse(this.x,this.y,80+350*r,110+450*r,40);
      }
    }
    if (theme==='wisp' || theme==='moon') {
      for (let i=0;i<7;i++) {
        const x=111+i*164+22*sin(t+i*94), y=241+58*sin(t*.7+i);
        g.fillStyle(color,.14).fillCircle(x,y,13,14).fillStyle(this.dust,.72).fillCircle(x,y,4,8);
      }
    }
    if (theme==='sand') {
      for (let i=0;i<19;i++) {
        const x=(t*455+i*179)%1480-160, y=307+i*13+sin(i*86+t)*15;
        g.lineStyle(2,color,.25).lineBetween(x,y,x+116,y-9);
      }
    }
    if (theme==='crystal') {
      for(let i=0;i<12;i++){
        const x=43+i*109, y=168+sin(i*17+t)*51, r=10+7*sin(t*3+i*27);
        g.fillStyle(color,.45).fillTriangle(x-r*.46,y,x,y-r,x+r*.46,y);
        g.fillStyle(this.dust,.35).fillTriangle(x-r*.46,y,x,y+r,x+r*.46,y);
      }
    }
    if (hot || theme==='rift') {
      for(let i=0;i<4;i++){
        const x=[105,245,1015,1175][i], h=32+18*power;
        for(let j=0;j<10;j++){
          const X=x+j*9,Y=553+14*cos(i+j*.5);
          g.fillStyle(color,.22+.04*power).fillTriangle(X-10,Y,X+8,Y,X+7*sin(t*4+i),Y-h*(.56+.42*cos(j*59+t*7)));
        }
      }
    }
    for(let i=0;i<22+power*7;i++){
      const p=(i*.611+t*(.15+.046*(i%4)))%1;
      const x=30+(i*197)%1220+17*sin(p*5+i), y=theme==='ice' ? 157+400*p : 544-p*(116+i%7*43);
      g.fillStyle(i%3 ? color : warm,.75*sin(p*PI)).fillRect(x,y,2+i%3,hot ? 7 : 3);
    }
  }
  foot(v, unit, enemy, time) {
    const { c }=v, old=this.history.get(v);
    const lift = (v.arcHeight || 0) + (unit.flying ? this.sc.BF.flyLift : 0);
    const x=c.x, y=c.y+34*c.scaleY+lift;
    const w=(unit.boss ? 121 : 77)*c.scaleX;
    const ink=roleInk[enemy ? 'enemy' : styleOf(unit)] ?? warm;
    const g=this.ground;
    g.fillStyle(0x060817,.43*clamp(1-lift/155)).fillEllipse(x,y,w,14,16);
    if (!enemy && !unit.down) {
      // The stance tint follows changes made during regroup, including a hybrid.
      g.lineStyle(2,ink,.71).lineBetween(x-15,y,x+15,y);
    }
    const sprite=v.rig?.view?.sprite;
    if ((this.wet || this.theme==='ice') && sprite?.visible && y<585 && !v.dying) {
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
    const moving = v.walking || v.dash || v.dive || v.sortie || v.wind || v.kick;
    if (old && moving && Math.hypot(x-old.x,y-old.y)<110) {
      const landing=old.lift>5 && lift<=5;
      const rush=!!(v.dash || v.dive || v.wind || v.kick);
      if ((landing || (time>track.step && Math.abs(x-old.x)>1.2)) && lift<9 && !unit.flying) {
        this.add('step',landing ? 478 : 327,{x,y,ink:this.dust,land:landing,dir:x>=old.x?-1:1});
        track.step=time+144;
      }
      if (rush && Math.hypot(c.x-old.x,c.y-old.top)>2) {
        track.trail.push({x:c.x,y:c.y-19,time});
        if (track.trail.length>7) track.trail.shift();
      }
    }
    const trail=track.trail;
    while (trail.length && time-trail[0].time>126) trail.shift();
    for (let i=1;i<trail.length;i++){
      const a=trail[i-1], b=trail[i];
      if(b.time-a.time>62)continue;
      edge(g,a.x,a.y,b.x,b.y,ink,2+i*.95,.52*i/trail.length);
      g.lineStyle(2,ink,.48).lineBetween(a.x,a.y+12,b.x,b.y+12);
    }
    Object.assign(track,{x,y,top:c.y,lift});
    this.history.set(v,track);
  }
  paint(f, dt) {
    const g=this.front, p=clamp(dt/f.life), a=1-p, {ink, x, y}=f;
    switch(f.kind) {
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
        const b=f.b.c, dir=visible(f.a) ? (f.a.c.x<b.x?-1:1) : f.ink===roleInk.bruiser?1:-1, bx=b.x+dir*37, by=b.y-18;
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
      case 'strike':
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
        const r=f.land?55:29;
        if(this.wet) g.lineStyle(2,ink,.89*a).strokeEllipse(x,y,r*p*2,r*p*.41,14);
        for(let i=0;i<(f.land?15:6);i++){
          const dx=f.land?cos(i*3.8):f.dir, X=x+dx*p*r*(.4+i%5*.26), Y=y-(4*p*a)*r*(.26+i%4*.18);
          g.fillStyle(ink,.82*a).fillRect(X,Y,3,this.wet?6:3);
        }
      }
    }
  }
  drawBoss(boss, dt) {
    const show=!!boss && !this.sc.logText?.visible;
    const g=this.bossBar.clear();
    this.name.setVisible(show);this.hp.setVisible(show);
    if(!show)return;
    const pct=clamp(this.sc.clar.frac('e'+boss.eid,boss));
    if(this.boss!==boss){this.hpTrail=pct;this.boss=boss;}
    this.hpTrail=Math.max(pct,this.hpTrail-dt*.24);
    this.name.setText(`${boss.name}   ·   ${phase(boss)}단계`);
    this.hp.setText(`${Math.ceil(pct*boss.maxHp-1e-8)} / ${Math.ceil(boss.maxHp)}`);
    const x=this.name.x+this.name.width+18,w=this.hp.x-this.hp.width-x-18;
    g.fillStyle(0x140d17).fillRoundedRect(x-2,613,w+4,15,4);
    g.fillStyle(0xffbd66).fillRect(x,615,w*this.hpTrail,11);
    g.fillStyle(0xd9324a).fillRect(x,615,w*pct,11);
    g.fillStyle(0xff9182).fillRect(x,615,w*pct,3);
    for(let i=1;i<10;i++)g.fillStyle(0x350921,.65).fillRect(x+w*i/10,615,1,11);
  }
  update(dt) {
    const {sc}=this,s=sc.state, time=sc.time.now;
    const fight=s.phase==='fight';
    this.front.clear();this.ground.clear().setAlpha(1);
    this.used=0;
    const boss=fight && (s.enemies.find(e=>e.eid===s.raidBoss && e.hp>0) ?? s.enemies.find(e=>e.boss && e.hp>0));
    this.drawBoss(boss,dt);
    for(const o of this.lights)o.setVisible(fight);
    if(fight){
      this.terrain(time/1000,boss);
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
    for(let i=this.used;i<this.mirrors.length;i++)this.mirrors[i].setVisible(false);
  }
}
