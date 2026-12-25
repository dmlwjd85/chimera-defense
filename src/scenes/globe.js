// 소환 지구본: 실제 대륙 모양(Natural Earth)을 도트 지도(assets/ui/globe-map.png)로 만들어 둥근 면에 한 칸씩 찍는다(globeDots.js, 2026-12-25). 천천히 돌다가, 소환하면 빠르게 돌아 뽑힌 대륙에서 멈춘다.
import Phaser from 'phaser';
import { paintGlobe, dotStand, dotPin, discSize, CONT_ID } from './globeDots.js';
import { DOT, skinImage } from './uiSkin.js';

const RAD = Math.PI / 180;
/** Where on the map each habitat of a continent sits (lon, lat). */
export const HAB_SPOT = {
  'eurasia:forest': [100, 58], 'eurasia:field': [45, 48], 'eurasia:village': [127, 37],
  'america:plains': [-100, 42], 'america:mountain': [-112, 50], 'america:wetland': [-60, -5],
  'africa:plains': [25, -5],
};

let MAPDATA = null;   // 지도 그림의 칸 값(한 번만 읽음)
function mapData(scene) {
  if (MAPDATA) return MAPDATA;
  const im = scene.textures.exists('globe-map') ? scene.textures.get('globe-map').getSourceImage() : null;
  if (!im) return { w: 1, h: 1, d: new Uint8ClampedArray([0 * 16 + 8, 0, 0, 255]) };
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  return (MAPDATA = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data });
}
let SERIAL = 0;
const near = (tex) => { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); return tex; };
function dotsTex(scene, key, D) { if (!scene.textures.exists(key)) { const t = scene.textures.createCanvas(key, D.w, D.h); t.context.putImageData(new ImageData(D.d, D.w, D.h), 0, 0); t.refresh(); near(t); } return key; }

export class Globe {
  constructor(scene, x, y, R, map, opts = {}) {
    Object.assign(this, { scene, x, y, R, map, lon: 100, tilt: 18, highlight: null, pin: null, spinning: false, acc: 0, streak: 0, drift: 0 });
    // depth: 바닥 깊이(기본 2 — 예전 소환판). 정비 화면 보상 카드 위에 올릴 땐 2001처럼 크게
    const d = opts.depth ?? 2, o = (x0) => { this.objs.push(x0); return x0; };
    this.objs = [];
    // 한 칸 크기: 작은 지구본은 화면 한 칸(가장 곱게), 큰 지구본은 두 칸(도트가 보이게)
    this.R0 = R; this.dot = DOT() * (R >= 90 ? 2 : 1) * (R >= 90 && DOT() > 1 ? 0.75 : 1); this.rd = Math.round(R / this.dot);
    if (!opts.bare) {
      const st = dotStand(this.rd), key = dotsTex(scene, `globe-stand-${this.rd}`, st.D);
      if (R >= 60) { const gr = R * 1.75; o(skinImage(scene, 'glow', x - gr, y - gr, gr * 2, gr * 2, { rim: 0x8fc4ff }).setDepth(d - 0.1)); }
      this.stand = o(scene.add.image(x, y, key).setOrigin(st.cx / st.D.w, st.cy / st.D.h).setScale(this.dot).setDepth(d));
    }
    const S = discSize(this.rd); this.key = `globe-live-${++SERIAL}`;
    this.tex = near(scene.textures.createCanvas(this.key, S, S)); this.im = this.tex.context.createImageData(S, S);
    this.g = o(scene.add.image(x, y, this.key).setScale(this.dot).setDepth(d + 1));
    this.over = o(scene.add.graphics().setDepth(d + 3));
    const pk = Math.max(3, Math.round(this.rd * 0.085)), P = dotPin(pk);
    this.pinIm = o(scene.add.image(x, y, dotsTex(scene, `globe-pin-${pk}`, P)).setOrigin(0.5, (P.h - 1) / P.h).setScale(this.dot).setDepth(d + 4).setVisible(false));
    this.label = o(scene.add.text(x, y + R - 14, '', { fontFamily: 'sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#ffffff', stroke: '#0b1a2b', strokeThickness: 4, backgroundColor: '#1c1222dd', padding: { x: 8, y: 3 } }).setOrigin(0.5).setDepth(d + 6).setAlpha(0));
    this.speedK = opts.speed ?? 1;
    this.bye = () => { if (scene.textures.exists(this.key)) scene.textures.remove(this.key); };
    this.g.once('destroy', () => { this.dead = true; this.bye(); });
    this.draw();
  }

  /** 지우기(정비 화면이 닫힐 때). */
  destroy() { if (this.dead) return; this.dead = true; this.reset(); this.objs.forEach((x0) => x0.destroy()); }

  /** 숨기기·보이기(2026-12-05 "진영 보기 누르면 지구본이 안 사라짐": 대치 화면이 정비 UI를 setVisible로 가릴 때 함께 숨음). */
  get visible() { return !this.hidden; }
  setVisible(v) { this.hidden = !v; if (!this.dead) this.objs.forEach((x0) => x0.setVisible(v && (x0 !== this.pinIm || !!this.pin))); return this; }

  /** Orthographic projection → [sx, sy, z]. */
  proj(lon, lat) {
    const l = (lon - this.lon) * RAD, p = lat * RAD, t = this.tilt * RAD;
    const cx = Math.cos(p) * Math.sin(l), cz0 = Math.cos(p) * Math.cos(l), sy = Math.sin(p);
    const y = Math.cos(t) * sy - Math.sin(t) * cz0, z = Math.sin(t) * sy + Math.cos(t) * cz0;
    return [cx, y, z];
  }

  draw() {
    if (this.dead || !this.g.scene) return;
    const { x, y, R } = this, k = R / this.R0;
    paintGlobe(this.im.data, this.rd, mapData(this.scene), { lon: this.lon, tilt: this.tilt, hl: this.highlight ? CONT_ID[this.highlight] ?? 0 : 0, pulse: 0.5 + 0.5 * Math.sin(this.scene.time.now / 140), drift: this.drift, streak: this.streak });
    this.tex.context.putImageData(this.im, 0, 0); this.tex.refresh();
    this.g.setPosition(x, y).setScale(this.dot * k); this.stand?.setPosition(x, y).setScale(this.dot * k);
    // 핀
    const o = this.over; o.clear(); let on = false;
    if (this.pin) {
      const [px, py, z] = this.proj(this.pin.lon, this.pin.lat);
      if (z > 0) {
        on = !this.hidden; const sx = x + px * R, sy = y - py * R, pr = this.pin.ring ?? 0, u = this.dot;
        if (pr > 0) { o.fillStyle(0xffe594, 1 - pr); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; o.fillRect(Math.round((sx + Math.cos(a) * 30 * pr) / u) * u, Math.round((sy + Math.sin(a) * 14 * pr) / u) * u, u, u); } }
        o.fillStyle(0x120a18, 0.45).fillRect(sx - 3 * u, sy - u, 6 * u, 2 * u);
        this.pinIm.setPosition(sx, sy - (this.pin.drop ?? 0));
      }
    }
    this.pinIm.setVisible(on);
  }

  /** Slow idle turn; repaint ~20 times a second. */
  update(dt) {
    if (this.dead) return;
    if (!this.spinning && !this.hold) this.lon = (this.lon + dt * 7 * (this.speedK ?? 1)) % 360;
    this.drift = (this.drift + dt * 2.2) % 360;
    this.acc += dt;
    if (this.acc > (this.spinning || this.pin ? 0.03 : this.R0 > 60 ? 0.045 : 0.055)) { this.acc = 0; if (!this.hidden) this.draw(); }
  }

  /** Face a continent without the show (designation). */
  face(cont) {
    this.reset();
    if (!cont) return;
    const c = this.map.centers[cont]; if (!c) return;
    this.hold = true;
    let d = ((c[0] - this.lon + 540) % 360) - 180;
    this.scene.tweens.add({ targets: this, lon: this.lon + d, tilt: Math.max(-10, Math.min(30, c[1] * 0.5)), duration: 500, ease: 'Cubic.out' });
  }

  reset() { this.tw?.forEach((t) => t.remove()); this.tw = []; this.highlight = null; this.pin = null; this.spinning = false; this.hold = false; this.streak = 0; this.label.scene && this.label.setAlpha(0); }

  /**
   * The summon show: whirl → brake on the continent → latitude ring sweep → pin drops on the habitat.
   * steps: { onStop, onPin } callbacks; total time ≈ dur * 2.
   */
  spinTo(cont, spot, dur, names, steps = {}) {
    this.reset();
    const sc = this.scene, c = this.map.centers[cont] ?? [0, 20];
    const target = spot?.[0] ?? c[0];
    const from = this.lon, turns = dur > 400 ? 3 : 1;
    const to = from + ((target - from + 540) % 360) - 180 + 360 * turns;
    this.spinning = true; this.streak = 1;
    this.tw.push(sc.tweens.add({ targets: this, lon: to, tilt: Math.max(-12, Math.min(32, (spot?.[1] ?? c[1]) * 0.55)), duration: dur, ease: 'Cubic.out' }));
    this.tw.push(sc.tweens.add({ targets: this, streak: 0, duration: dur, ease: 'Quad.in' }));
        this.tw.push(sc.time.delayedCall(dur, () => {
      this.spinning = false; this.hold = true; this.lon = ((to % 360) + 360) % 360; this.highlight = cont;
      this.label.setText(names.cont).setAlpha(1).setScale(0.4);
      this.tw.push(sc.tweens.add({ targets: this.label, scale: 1, duration: 220, ease: 'Back.out' }));
      steps.onStop?.();
      if (!spot) return;
      this.pin = { lon: spot[0], lat: spot[1], drop: 120, ring: 0 };
      this.tw.push(sc.tweens.add({ targets: this.pin, drop: 0, duration: Math.max(160, dur * 0.55), ease: 'Bounce.out', onComplete: () => {
        steps.onPin?.();
        this.label.setText(`${names.cont} · ${names.hab}`);
        this.tw.push(sc.tweens.add({ targets: this.pin, ring: 1, duration: 500, repeat: 1 }));
      } }));
    }));
  }

  /** Screen position of the current pin (for beams). */
  pinXY() { if (!this.pin) return [this.x, this.y]; const [px, py] = this.proj(this.pin.lon, this.pin.lat); return [this.x + px * this.R, this.y - py * this.R - 14]; }
}
