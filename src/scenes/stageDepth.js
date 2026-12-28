// 앞뒤 깊이(2026-12-28 그래픽 A급 ④): 먼 산의 안개와 가장자리 그늘은 배경 그림 안에 구워 두고(tools/scenery/stage_5.py), 여기서는 화면 바로 앞에 서는 것만 놓음.
//  두 귀퉁이의 어두운 나무(tools/scenery/hanta_front.py) + 눈앞을 스치는 큰 눈송이 몇 개. 가벼운 화면에서는 둘 다 안 나옴
import META from './frontMeta.js';
export const frontKey = (id) => 'hanta-front-' + id;
export function queueFront(sc, id) { if (META[id] && !globalThis.__light && !sc.textures.exists(frontKey(id))) sc.load.image(frontKey(id), `assets/hanta/front-${id}.webp`); }
const CELL = 4 / 3, SNOW = { 'stage-5': 9 };
export class StageDepth {
  constructor(sc) {
    const id = sc.stage.id, M = META[id], key = frontKey(id); this.sc = sc; this.objs = []; if (!M || window.__light || !sc.textures.exists(key)) return;
    const tex = sc.textures.get(key); tex.setFilter(1);
    for (const k of ['l', 'r']) { const [x, y, w, h, X, Y] = M[k]; if (!tex.has(k)) tex.add(k, 0, x * 2, y * 2, w * 2, h * 2); this.objs.push(sc.add.image(X * CELL, Y * CELL, key, k).setOrigin(0).setScale(CELL / 2).setDepth(1165)); }
    const n = SNOW[id] ?? 0; if (n) { this.g = sc.add.graphics().setDepth(1168); this.objs.push(this.g); this.flakes = Array.from({ length: n }, (_, i) => ({ x: (i * 397 + 90) % 1280, y: (i * 211 + 40) % 720, d: 0.45 + ((i * 37) % 55) / 100, w: i * 1.7 })); }
  }
  /** 큰 눈송이: 가까운 것일수록 크고 빠름. 네모 두 개를 겹친 도트 십자 */
  update(dt) {
    if (!this.g?.scene) return; const g = this.g.clear(); if ((this.sc.stageLoad?.tier ?? 0) > 1) return;
    for (const f of this.flakes) {
      f.w += dt; f.x -= (46 + 74 * f.d + 16 * Math.sin(f.w * 1.3)) * dt; f.y += (92 + 120 * f.d) * dt; if (f.y > 610) { f.y = -12; f.x = (f.x + 531) % 1280; } if (f.x < -12) f.x += 1300;
      const s = f.d > 0.72 ? 2.67 : 2, x = Math.round(f.x / 1.333) * 1.333, y = Math.round(f.y / 1.333) * 1.333; g.fillStyle(0xffffff, 0.55 + 0.4 * f.d).fillRect(x - s, y - s / 2, s * 3, s).fillRect(x, y - s * 1.5, s, s * 3);
    }
  }
  off() { for (const o of this.objs) o.destroy(); this.objs = []; this.g = null; }
}
