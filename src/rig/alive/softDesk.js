// 그래픽 칩 없이 새 도트를 찍는 책상(2026-12-29): 찍을 차례를 기다리는 그림판을 모아 화면을 그리기 직전에 찍음.
//  · 한 장면에 쓸 시간을 정해 두고, 다 쓰면 나머지는 다음 장면으로 미룸(동작이 한 박자 늦을 뿐 게임은 안 멈칫함)
//  · 보스는 몸이 커서 한 장에 졸개 서넛의 몫이 듦. 느린 기기에서는 재 보고 보스만 조금 작게 찍어 늘려 보임(빠른 기기는 그대로)
//  · 찍은 장은 색 번호로 모아 두고 다시 씀: 걷기·숨쉬기처럼 되풀이되는 동작은 한 바퀴 돈 뒤로 거저. 등급·속성이 다른 같은 졸개도 같이 씀
// 화면도 Phaser도 모름(시험 tests/aliveSoft.test.js)
import { AliveSoft } from './AliveSoft.js';
import { CELL_MAX } from './AliveGL.js';

// 실제 그림만 촘촘히 찍고 프레임의 좌표, 피격 범위와 동작 시간은 보존한다.
export function rasterScale(dot, size, density) {
  return Math.min(size * density, CELL_MAX / Math.max(dot.mw || 1, dot.mh || 1));
}
export const STEP = 1.01;      // 크기는 1% 눈금으로 끊어서 찍음: 같은 줄에 선 캐릭터들이 찍은 장을 같이 쓰게
const BUDGET = 5, SIDE = 480;      // SIDE = 색을 입히는 종이의 처음 크기. 더 큰 장이 나오면 넓힘
export const HEAVY = 7, EASE = [1, .87, .76, .66, .58];      // 보스 한 장에 쓸 시간(ms)과 줄여 찍는 걸음
const cost = (e) => e ** 1.6;      // 줄여 찍을 때 드는 시간의 몫(재어 본 값)
export class SoftDesk {
  /** r = 화면을 그리는 기계(그림판이 물어봄), cap = 모아 둘 양(바이트) */
  constructor(r, { cap = null, now = () => performance.now(), density = 1 } = {}) { this.r = r; this.now = now; const m = globalThis.navigator?.deviceMemory; this.cap = cap ?? (m && m <= 4 ? 24e6 : 48e6); this.density = density; this.g = new AliveSoft(density === 2 ? 1 : 2); this.wait = new Set(); this.kept = new Map(); this.held = 0; this.tables = new Map(); this.im = null; this.ease = 1; this.full = 0; this.boss = 0; this.made = this.used = this.late = 0; }
  static snap(px) { return Math.min(1, STEP ** Math.round(Math.log(px) / Math.log(STEP))); }
  /** 찍을 크기 */
  size(v) { return rasterScale(v.dot, SoftDesk.snap(v.dot.alive.boss ? v.px * this.ease : v.px), this.density); }
  /** 보스 한 장에 든 시간을 모아(처음 서른 장은 브라우저가 몸을 푸는 동안이라 뺌) 아흔 장마다 크기를 다시 정함 */
  weigh(ms) { if (++this.boss <= 30) return; ms /= cost(this.ease); this.full = this.boss === 31 ? ms : this.full + (ms - this.full) * .06; if (this.boss % 90 === 0) this.ease = EASE.find((e) => this.full * cost(e) <= HEAVY) ?? EASE.at(-1); }
  key(v) { const o = v.dot.alive; return `${o.from?.id ?? o.id}|${v.k}|${this.size(v).toFixed(4)}`; }
  /** 기다리는 그림판을 차례로. 처음 나온 캐릭터는 시간이 다 됐어도 찍음(빈자리로 보이지 않게) */
  run() {
    if (!this.wait.size) return; const t0 = this.now(); let fresh = 0;
    for (const v of [...this.wait]) {
      const o = v.dot.alive, ready = this.kept.has(this.key(v)); if (!ready && v.done && this.now() - t0 > BUDGET) { this.late++; continue; } if (!this.g.data.has(o.id) && v.done && ++fresh > 2) continue;
      this.wait.delete(v); try { v.paint(this); } catch (e) { if (!this.bad) console.error('alive 찍기', o.id, e); this.bad = (this.bad ?? 0) + 1; }
    }
  }
  /** 그림판 v가 보여 줄 장. 찍어 둔 것이 있으면 그것 */
  frame(v) {
    const key = this.key(v), o = v.dot.alive; v.s = this.size(v); let f = this.kept.get(key); if (f) { this.used++; this.kept.delete(key); this.kept.set(key, f); return f; }
    const d = this.g.add(o), t = o.boss ? this.now() : 0; f = this.g.draw(d, v.k, v.s); if (o.boss) this.weigh(this.now() - t); this.made++; this.kept.set(key, f); this.held += f.a.length; for (const [k, q] of this.kept) { if (this.held <= this.cap || q === f) break; this.kept.delete(k); this.held -= q.a.length; } return f;
  }
  /** 색을 입혀 캔버스에 */
  put(ctx, f, dot, solid = null) {
    const o = dot.alive, name = `${o.id}|${solid ? 's' + solid : dot.line ?? ''}`; let t = this.tables.get(name); if (!t) this.tables.set(name, t = AliveSoft.table(this.g.add(o), dot.line ?? undefined, solid));
    const W = Math.max(SIDE, this.im?.width ?? 0, f.w), H = Math.max(SIDE, this.im?.height ?? 0, f.h); if (!this.im || this.im.width < W || this.im.height < H) { this.im = ctx.createImageData(W, H); this.out = new Uint32Array(this.im.data.buffer); }
    AliveSoft.color(f, t, this.out, this.im.width); ctx.putImageData(this.im, 0, 0, 0, 0, f.w, f.h);
  }
  drop(ids) { if (!ids) { this.g.data.clear(); this.kept.clear(); this.tables.clear(); this.held = 0; return; } for (const id of ids) { this.g.drop(id); for (const [k, q] of [...this.kept]) if (k.startsWith(id + '|')) { this.kept.delete(k); this.held -= q.a.length; } for (const k of [...this.tables.keys()]) if (k.startsWith(id + '|') || k.startsWith(id + '~')) this.tables.delete(k); } }
}
