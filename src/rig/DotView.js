import { SoulArt } from './soulArt.js';
import { drawFx } from './dotFx.js';
// DotInstance를 Phaser로 그리는 쪽. RigView와 같은 겉모양(update·sync·destroy·container)이라 전투 코드가 그대로 씀.
// 도트 1칸이 화면에서 늘 정수 픽셀이 되게 배율을 맞추고(NEAREST 필터), 번짐 없이 또렷하게 그림.
import Phaser from 'phaser';
import { DOT_PX } from './dotData.js';

/** 시트 그림에 칸(프레임) 이름을 한 번만 등록하고, 가장 가까운 점 복사(NEAREST)로 확대되게 함. */
export function ensureDotFrames(scene, dot) {
  const tex = scene.textures.get(dot.sheet);
  if (!tex || tex.key === '__MISSING') return false;
  if (!tex._dotReady) {
    // 동작 시트(rects)는 장마다 그림만 잘라 촘촘히 묶음: [x, y, w, h, 왼쪽, 위](왼쪽·위 = 기준점(가운데·발밑) 대비)
    if (dot.rects) for (const [name, r] of Object.entries(dot.rects)) { if (!tex.has(name)) tex.add(name, 0, r[0], r[1], r[2], r[3]); }
    else dot.frames.forEach((name, i) => { if (!tex.has(name)) tex.add(name, 0, (i % dot.cols) * dot.frameW, Math.floor(i / dot.cols) * dot.frameH, dot.frameW, dot.frameH); });
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    tex._dotReady = true;
  }
  return true;
}

export class DotView {
  /** opts: { parent(컨테이너), px(기본 도트 크기, 화면 px) } */
  constructor(scene, inst, opts = {}) {
    this.scene = scene; this.inst = inst; this.opts = opts; this.dot = inst.dot;
    ensureDotFrames(scene, this.dot);
    this.container = opts.parent ?? scene.add.container(0, 0);
    this.px = opts.px ?? DOT_PX;
    const d = this.dot, ax = d.anchorX ?? d.frameW / 2;
    this.sprite = scene.add.image(0, 0, d.sheet, d.frames[0]).setOrigin(ax / d.frameW, (d.foot + 1) / d.frameH);
    { const r = d.rects?.[d.frames[0]]; if (r) this.sprite.setOrigin(-r[4] / r[2], -r[5] / r[3]); }
    this.container.add(this.sprite);
    this.objs = { body: this.sprite };   // RigView와 같은 이름(전투 코드가 objs를 훑는 곳 대비)
    this.sync();
  }

  /** 지금 화면에서 도트 1칸이 몇 픽셀인지(정수)와, 그걸 위해 그림에 줄 배율. 부모 크기·카메라 확대까지 계산. */
  dotScale() {
    let ws = 1;
    try { const m = this.container.getWorldTransformMatrix(); ws = Math.hypot(m.a, m.b) || 1; } catch { ws = 1; }
    const z = this.scene.cameras?.main?.zoom || 1;
    const want = this.px * (this.inst.stageDef.scale ?? 1) * ws * z;
    // 정수로 맞추면 앞뒤로 움직일 때 도트 1칸이 1px↔2px로 툭 바뀌어 크기가 튐 → config.art.dotSmooth면 부드럽게(2026-11-25 크기 비교 뒤)
    const d = ((this.scene.data2 ?? this.scene.D)?.config?.art?.dotSmooth ?? this.scene.registry?.get('dotSmooth')) ? Math.max(0.5, want) : Math.max(1, Math.round(want));
    return { device: d, local: d / (ws * z) };
  }

  /** 그림 맨 위(머리·귀 끝)의 높이: 부모 안에서 발밑(0) 기준 y(위가 -). 세트에 top(가장 높은 점의 줄)이 있으면 그걸로. */
  topY() {
    const top = this.inst.set.top ?? 0;
    return -(this.dot.foot + 1 - top) * this.px * (this.inst.stageDef.scale ?? 1);
  }

  /** 스킨 입히기: 같은 장 이름을 가진 다시 칠한 시트로 바꾼다. 동작 상태(inst)는 그대로. fx = { kind, n } 둘레 알갱이 */
  wear(dot, fx = null, look = null) {
    this.dot = dot; this.skinLook = look; this.bare = true; this._face = null;
    this.sprite.setTexture(dot.sheet, this.inst.getPose().frame);
    this.fx = fx; this.fxT = this.fxT ?? (this.inst.dot.species.length * 0.7);
    if (fx && !this.fxG) { this.fxG = this.scene.add.graphics(); this.container.addAt(this.fxG, 0); }
    if (!fx) { this.fxG?.destroy(); this.fxG = null; }
    this.sync();
  }

  sync() {
    const p = this.inst.getPose(), o = this.sprite;
    if (o.frame.name !== p.frame || this._face !== p.facing) {
      if (o.frame.name !== p.frame) o.setFrame(p.frame);
      this._face = p.facing;
      // 잘라 묶은 장: 기준점이 칸 가운데가 아니라서, 좌우를 뒤집을 때 기준점도 거울처럼 옮김
      const r = this.dot.rects?.[p.frame];
      if (r) { const ox = -r[4] / r[2]; o.setOrigin(p.facing < 0 ? 1 - ox : ox, -r[5] / r[3]); }
    }
    const { local } = this.dotScale();
    // Fox-fire is emissive and independent of the original 16-colour sprite.
    // Positions use the same nine tail angles as the hand-drawn fan.
    if (this.dot.species==='fox_spirit') this.foxFire(p,local);
    o.setScale(local).setFlipX(p.facing < 0).setAlpha(p.alpha);
    o.setPosition(p.dx * local * p.facing, p.dy * local).setRotation((p.rotation||0)*p.facing);
    if(this.flames)this.flames.setPosition(o.x,o.y).setRotation(o.rotation);
    const f=this.inst.form;
    if(f && (this.soul || this.inst.cur.clip.form || (f.a!==f.b && f.pair.includes('S')))){
      this.soul??=new SoulArt(this);
      this.soul.render(this,p,local);
    }
    if (p.silhouette) o.setTintFill(0x0b0e12); else if (p.white) o.setTintFill(0xffffff); else if (this.tint) o.setTint(this.tint); else o.clearTint();   // tint: 적 등급 색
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
      if(this.bare) {   // 스킨·꾸미기 방: 몸과 같은 크기의 점으로 그린 여우불(스킨 빛깔)
        const c=this.skinLook, num=(h,d)=>h?parseInt(h.slice(1),16):d, tall=Math.round(9*k), lean=Math.round(w);
        for(const [col,grow] of [[num(c?.halo??c?.back,0x4a6cff),0],[num(c?.back&&c?.halo?c.back:c?.rim,0x4eeaff),1.4],[0xffffff,2.8]])
          for(let j=0;j<tall-grow*1.5;j++) { const r=Math.round((j<3?2+j*.5:3.4*(1-(j-3)/Math.max(1,tall-3)))-grow*.8); if(r>=0)g.fillStyle(col,1).fillRect(x-r+(j>4?lean:0),y+4-j,r*2+1,1); }
        continue;
      }
      g.fillStyle(0x7589ff,k*.44).fillCircle(x,y,9*k,8)
        .fillStyle(0x4eeaff,k).fillTriangle(x-4,y+2,x+4,y+2,x+2*w,y-11*k)
        .fillStyle(0xffffff,k).fillRect(x-1.5,y-2,3,4);
    }
  }
  update(dt) {
    const ev = this.inst.update(dt); this.sync();
    if (this.fxG) {
      this.fxT += dt;
      const { local } = this.dotScale(), r = this.dot.rects[this.dot.sets[this.inst.stageDef.set]?.idle?.frames?.[0]] ?? [0, 0, 60, 80];
      drawFx(this.fxG, this.fx, this.fxT, r[2] * local, r[3] * local, local);
      this.fxG.setVisible(!['down', 'respawn'].includes(this.inst.motion));
    }
    return ev;
  }
  destroy() { this.flames?.destroy(); this.fxG?.destroy(); if (!this.opts?.parent) this.container.destroy(); else this.sprite.destroy(); }
}
