import { SoulArt } from './soulArt.js';
// DotInstance를 Phaser로 그리는 쪽. RigView와 같은 겉모양(update·sync·destroy·container)이라 전투 코드가 그대로 씀.
// 도트 1칸이 화면에서 늘 정수 픽셀이 되게 배율을 맞추고(NEAREST 필터), 번짐 없이 또렷하게 그림.
import Phaser from 'phaser';
import { DOT_PX } from './dotData.js';
import { alivePad, aliveStill } from './alive/alive.js';

/** 시트 그림에 칸(프레임) 이름을 한 번만 등록하고, 가장 가까운 점 복사(NEAREST)로 확대되게 함. */
export function ensureDotFrames(scene, dot) {
  if (dot.alive) return aliveStill(scene, dot);
  const tex = scene.textures.get(dot.sheet);
  if (!tex || tex.key === '__MISSING') return false;
  if (dot.still) return tex.has(dot.frames[0]);      // 멈춘 그림(stillArt.js): 여러 종이 한 장에 모여 있고 칸은 이미 등록됨
  if (!tex._dotReady) {
    // 동작 시트(rects)는 장마다 그림만 잘라 촘촘히 묶음: [x, y, w, h, 왼쪽, 위](왼쪽·위 = 기준점(가운데·발밑) 대비)
    if (dot.rects) for (const [name, r] of Object.entries(dot.rects)) { if (!tex.has(name)) tex.add(name, 0, r[0], r[1], r[2], r[3]); }
    else dot.frames.forEach((name, i) => { if (!tex.has(name)) tex.add(name, 0, (i % dot.cols) * dot.frameW, Math.floor(i / dot.cols) * dot.frameH, dot.frameW, dot.frameH); });
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    tex._dotReady = true;
  }
  return true;
}

const SHADE = [11, 14, 18], WHITE = [255, 255, 255];
export class DotView {
  /** opts: { parent(컨테이너), px(기본 도트 크기, 화면 px) } */
  constructor(scene, inst, opts = {}) {
    this.scene = scene; this.inst = inst; this.opts = opts; this.dot = inst.dot;
    ensureDotFrames(scene, this.dot);
    this.container = opts.parent ?? scene.add.container(0, 0);
    this.px = opts.px ?? DOT_PX;
    this.container.add(this.body());
    this.objs = { body: this.sprite };   // RigView와 같은 이름(전투 코드가 objs를 훑는 곳 대비)
    this.sync();
  }

  /** 몸 그림 하나를 만듦 */
  body() {
    const scene = this.scene, d = this.dot, ax = d.anchorX ?? d.frameW / 2;
    if (d.alive) { this.pad = alivePad(scene, d); this.sprite = scene.add.image(0, 0, this.pad.key, 'now'); if (this.pad.lazy) this.pad.seat = (name) => { if (this.sprite?.scene) { this.sprite.setFrame('now'); this.pivot(name); } }; }      // 살아 있는 도트: 제 그림판을 가짐
    else this.sprite = scene.add.image(0, 0, d.sheet, d.frames[0]).setOrigin(ax / d.frameW, (d.foot + 1) / d.frameH);
    if (!this.pad) { const r = d.rects?.[d.frames[0]]; if (r) this.sprite.setOrigin(-r[4] / r[2], -r[5] / r[3]); }
    return this.sprite;
  }

  /** 멈춘 그림으로 서 있다가 움직이는 그림이 도착하면 그 자리에서 갈아입음(rigs.js wear) */
  adopt(dot) {
    if (this.gone || !this.sprite?.scene || !ensureDotFrames(this.scene, dot)) return false;
    const old = this.sprite, at = this.container.getIndex(old); this.dot = dot; this.inst.adopt(dot); this.frameName = this._face = null;
    this.container.addAt(this.body(), Math.max(0, at)); this.sprite.setVisible(old.visible); this.objs.body = this.sprite; old.destroy(); this.sync(); return true;
  }

  /** 지금 화면에서 도트 1칸이 몇 픽셀인지(정수)와, 그걸 위해 그림에 줄 배율. 부모 크기·카메라 확대까지 계산. */
  dotScale() {
    let ws = 1;
    try { const m = this.container.getWorldTransformMatrix(); ws = Math.hypot(m.a, m.b) || 1; } catch { ws = 1; }
    const z = this.scene.cameras?.main?.zoom || 1;
    const want = this.px * (this.inst.stageDef.scale ?? 1) * ws * z;
    // 정수로 맞추면 앞뒤로 움직일 때 도트 1칸이 1px↔2px로 툭 바뀌어 크기가 튐 → config.art.dotSmooth면 부드럽게(2026-11-25 크기 비교 뒤)
    // 살아 있는 도트는 크기에 맞춰 새로 찍으므로 반 화소보다 작아도 됨(예전에는 화면이 성긴 기기에서 모두 반 화소로 커져 졸개가 1.6배까지 크게 보였음, 2026-12-29)
    const d = ((this.scene.data2 ?? this.scene.D)?.config?.art?.dotSmooth ?? this.scene.registry?.get('dotSmooth')) ? Math.max(this.pad ? 0.05 : 0.5, want) : Math.max(1, Math.round(want));
    return { device: d, local: d / (ws * z) };
  }

  /** 그림 맨 위(머리·귀 끝)의 높이: 부모 안에서 발밑(0) 기준 y(위가 -). 세트에 top(가장 높은 점의 줄)이 있으면 그걸로. */
  topY() {
    const top = this.inst.set.top ?? 0;
    return -(this.dot.foot + 1 - top) * this.px * (this.inst.stageDef.scale ?? 1);
  }

  /** 잘라 묶은 장: 기준점이 칸 가운데가 아니라서, 좌우를 뒤집을 때 기준점도 거울처럼 옮김 */
  pivot(name) { const r = this.dot.rects?.[name]; if (r) { const ox = -r[4] / r[2]; this.sprite.setOrigin(this._face < 0 ? 1 - ox : ox, -r[5] / r[3]); } }

  sync() {
    const p = this.inst.getPose(), o = this.sprite;
    const now = this.pad ? this.frameName : o.frame.name;
    if (now !== p.frame || this._face !== p.facing) {
      if (now !== p.frame) { if (this.pad) { this.pad.show(p.frame); this.frameName = p.frame; if (!this.pad.lazy) o.setFrame('now'); } else o.setFrame(p.frame); }
      this._face = p.facing;
      this.pivot(this.pad?.lazy ? this.pad.shown : p.frame);
    }
    const { local, device } = this.dotScale(); this.pad?.fit(device);
    // Fox-fire is emissive and independent of the original 16-colour sprite.
    // Positions use the same nine tail angles as the hand-drawn fan.
    if (this.dot.species==='fox_spirit' && !this.pad) this.foxFire(p,local);
    o.setScale(local).setFlipX(p.facing < 0).setAlpha(p.alpha);
    o.setPosition(p.dx * local * p.facing, p.dy * local).setRotation((p.rotation||0)*p.facing);
    if(this.flames)this.flames.setPosition(o.x,o.y).setRotation(o.rotation);
    const f=this.inst.form;
    if(f && (this.soul || this.inst.cur.clip.form || (f.a!==f.b && f.pair.includes('S')))){
      this.soul??=new SoulArt(this);
      this.soul.render(this,p,local);
    }
    // 화면을 크게 차지하는 보스는 통째로 하얘지면 그림이 사라져 보임 → 제 그림 위에 같은 장을 밝게 한 겹만 얹음(2026-12-25)
    const lit = p.white && !p.silhouette && !!this.inst.set?.bm_stagger;
    if (lit || this.glow) {
      if (!this.glow) { this.glow = this.scene.add.image(0, 0, this.dot.sheet, p.frame).setBlendMode(Phaser.BlendModes.ADD); this.container.addAt(this.glow, this.container.getIndex(o) + 1); }
      this.glow.setVisible(lit); if (lit) this.glow.setFrame(o.frame.name).setOrigin(o.originX, o.originY).setScale(o.scaleX, o.scaleY).setFlipX(o.flipX).setPosition(o.x, o.y).setRotation(o.rotation).setTintFill(0x5c4c40).setAlpha(this.inst.flashK ?? 1);      // flashK = 보스가 맞은 세기(logic/bossAwe.js flinch)
    }
    this.pad?.dye?.(p.silhouette ? SHADE : p.white && !lit ? WHITE : null);
    if (p.silhouette) o.setTintFill(0x0b0e12); else if (p.white && !lit) o.setTintFill(0xffffff); else if (this.tint) o.setTint(this.tint); else o.clearTint();   // tint: 적 등급 색
    if (!this.opts?.parent) this.container.setDepth(this.inst.y ?? 0);
  }

  foxFire(p,local) {
    this.flames?.clear();
    if (this.inst.motion!=='ult' || !p.frame.startsWith('fox_myth_ult_')) return;
    const t=2480+3200*Number(p.frame.slice(-2))/24;
    if(t<3430 || t>5080)return;
    if(!this.flames) {
      this.flames=this.scene.add.graphics();
      this.container.add(this.flames);
    }
    const g=this.flames.setScale(local*p.facing,local);
    for (let i=0;i<9;i++) {
      const w=Math.sin(t*.005+i*.91),a=(-39+16.6*i+2.2*w)*Math.PI/180;
      const x=Math.round(-7-(84+3*w)*Math.cos(a)), y=Math.round(-49-(70+2*w)*Math.sin(a));
      const k=Math.min(1,(t-3430)/300,(4160+106*i-t)/155);
      if(k<=0)continue;
      g.fillStyle(0x7589ff,k*.44).fillCircle(x,y,9*k,8)
        .fillStyle(0x4eeaff,k).fillTriangle(x-4,y+2,x+4,y+2,x+2*w,y-11*k)
        .fillStyle(0xffffff,k).fillRect(x-1.5,y-2,3,4);
    }
  }
  update(dt) { const ev = this.inst.update(dt); this.sync(); return ev; }
  destroy() { this.gone = true; this.flames?.destroy(); this.pad?.destroy(); if (!this.opts?.parent) this.container.destroy(); else this.sprite.destroy(); }
}
