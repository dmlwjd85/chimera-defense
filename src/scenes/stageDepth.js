// 앞뒤 깊이(2026-12-28 그래픽 A급 ④): 먼 산의 안개와 가장자리 그늘은 배경 그림 안에 구워 두고(tools/scenery/stage_5.py), 여기서는 화면 바로 앞에 서는 것만 놓음.
//  두 귀퉁이의 어두운 나무·바위(tools/scenery/hanta_front.py) + 눈앞을 스치는 그 땅의 알갱이 몇 개(눈송이·잎·불티 …, hantaLook.js DRIFT). 가벼운 화면에서는 둘 다 안 나옴
import META from './frontMeta.js';
import { DRIFT } from './hantaLook.js';
export const frontKey = (id) => 'hanta-front-' + id;
export function queueFront(sc, id) { if (META[id] && !globalThis.__light && !sc.textures.exists(frontKey(id))) sc.load.image(frontKey(id), `assets/hanta/front-${id}.webp`); }
const CELL = 4 / 3, snap = (v) => Math.round(v / 1.333) * 1.333;
export class StageDepth {
  constructor(sc) {
    const id = sc.stage.id, M = META[id], key = frontKey(id); this.sc = sc; this.objs = []; if (!M || window.__light || !sc.textures.exists(key)) return;
    const tex = sc.textures.get(key); tex.setFilter(1);
    for (const k of ['l', 'r']) { const [x, y, w, h, X, Y] = M[k]; if (!tex.has(k)) tex.add(k, 0, x * 2, y * 2, w * 2, h * 2); this.objs.push(sc.add.image(X * CELL, Y * CELL, key, k).setOrigin(0).setScale(CELL / 2).setDepth(1165)); }
    const K = this.K = DRIFT[id]; if (K) { this.g = sc.add.graphics().setDepth(1168); this.objs.push(this.g); this.bits = Array.from({ length: K.n }, (_, i) => ({ x: (i * 397 + 90) % 1280, y: (i * 211 + 40) % 610, d: 0.45 + ((i * 37) % 55) / 100, w: i * 1.7, c: K.c[i % K.c.length] })); }
  }
  /** 큰 알갱이: 가까운 것일수록 크고 빠름. 모두 도트 네모로만 */
  update(dt) {
    const calm = this.sc.state?.phase === 'regroup'; if (calm !== this.calm) { this.calm = calm; for (const o of this.objs) if (o.type === 'Image') o.setVisible(!calm); }      // 정비에서는 걷어 냄: 왼쪽 귀퉁이 나무가 대기석 첫 칸을 가렸음(2027-01-02)
    if (!this.g?.scene) return; const g = this.g.clear(), K = this.K; if ((this.sc.stageLoad?.tier ?? 0) > 1) return;
    for (const f of this.bits) {
      const k = 0.45 + 0.8 * f.d; f.w += dt; f.x += (K.v[0] * k + K.sway * Math.sin(f.w * 1.3)) * dt; f.y += (K.v[1] * k + (K.v[1] < 0 ? 6 * Math.sin(f.w * 2.1) : 0)) * dt;
      if (f.y > 610) { f.y = -12; f.x = (f.x + 531) % 1280; } else if (f.y < -14) { f.y = 606; f.x = (f.x + 531) % 1280; } if (f.x < -14) f.x += 1306; else if (f.x > 1294) f.x -= 1306;
      const s = f.d > 0.72 ? 2.67 : 2, x = snap(f.x), y = snap(f.y), a = 0.55 + 0.4 * f.d;
      if (K.dot === 'streak') g.fillStyle(f.c, 0.30 + 0.25 * f.d).fillRect(x, y - 15 * s * f.d, s * 0.67, 15 * s * f.d);
      else if (K.dot === 'leaf') { const r = Math.sin(f.w * 2.2); g.fillStyle(f.c, a).fillRect(x - s * 1.5, y - s * 0.5, s * 3, s).fillRect(x + (r > 0 ? 0 : -s), y + (Math.abs(r) > 0.5 ? s * 0.5 : -s * 1.5), s, s); }
      else if (K.dot === 'glow') { const b = 0.5 + 0.5 * Math.sin(f.w * 1.9 + f.d * 9); g.fillStyle(f.c, 0.16 * b).fillRect(x - s * 2, y - s * 2, s * 4, s * 4).fillStyle(f.c, 0.85 * b).fillRect(x - s * 0.5, y - s * 0.5, s, s); }
      else if (K.dot === 'bit') g.fillStyle(f.c, a * (0.7 + 0.3 * Math.sin(f.w * 5))).fillRect(x - s / 2, y - s / 2, s, s * (f.d > 0.8 ? 1.5 : 1));
      else g.fillStyle(f.c, a).fillRect(x - s, y - s / 2, s * 3, s).fillRect(x, y - s * 1.5, s, s * 3);
    }
  }
  off() { for (const o of this.objs) o.destroy(); this.objs = []; this.g = null; }
}

// Only the last battlefield has the split crystal. Draw behind the actors,
// below the HUD. One gem lights up per encounter, then the crown closes.
export function heartCrown(sc, s, calm) {
  if (s.stage.id !== 'stage-13' || !sc.hantaHere || s.special || sc.duelIn || window.__light) return;
  if (!sc.crown?.scene) {
    sc.crown = sc.add.graphics().setDepth(-11);
    sc.deco.push(sc.crown);
  }
  const g = sc.crown.clear(), last = s.plan[s.enc]?.boss;
  const gold = 0xffdb79, jade = 0x84ffe4;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 72; i++) {
      const t = i / 71, a = (t - .5) * 2.36;
      const x = 640 + side * snap(104 * Math.cos(a) + 36);
      const y = 178 + snap(85 * Math.sin(a));
      const hot = last || t < (s.enc + 1) / s.plan.length;
      g.fillStyle(0x22142c, .75).fillRect(x-3, y-3, 7, 7);
      g.fillStyle(hot ? jade : gold, hot ? .94 : .48).fillRect(x-1, y-1, 3, 3);
    }
    for (let i = 0; i < 6; i++) {
      const angle = (i/5 - .5)*2.36;
      const x = 640 + side * snap(104 * Math.cos(angle) + 36), y = 178 + snap(85 * Math.sin(angle));
      const lit = last || (2*i + Number(side > 0)) <= s.enc;
      if (lit) g.fillStyle(jade, .23).fillCircle(x,y,17);
      for (let j = -4; j <= 4; j++) {
        const half = 2 * (4 - Math.abs(j));
        g.fillStyle(0x22142c, .92).fillRect(x-half-2, y+j*3, half*2+4, 3);
        g.fillStyle(lit ? (j < 0 ? 0xe1fff8 : jade) : gold, lit ? 1 : .55).fillRect(x-half, y+j*3, half*2, 3);
      }
    }
  }
  sc.tweens.killTweensOf(g);
  g.setAlpha(1);
  if (!calm) sc.tweens.add({ targets:g, alpha:.62, duration:last ? 950 : 2100, ease:'Sine.inOut', repeat:-1, yoyo:true });
}
