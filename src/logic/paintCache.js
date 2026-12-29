// 만들어 둔 그림을 다시 쓰는 창고(2026-12-29, scenes/canvasPaint.js). 셈만 있음(시험 tests/aliveSoft.test.js)
/** 색을 채널마다 32단계로 끊음: 서서히 바뀌는 물들이기가 그림을 끝없이 만들지 않게 */
export const step5 = (c) => { const f = (v) => Math.min(255, Math.round(Math.round((v & 255) / 255 * 31) / 31 * 255)); return f(c >> 16) << 16 | f(c >> 8) << 8 | f(c); };
/** 오래 안 쓴 것부터 버리는 창고. cap = 모아 둘 바이트, make = 한 장면에 새로 칠할 넓이(화소) */
export class Kept {
  constructor(cap, make) { this.cap = cap; this.make = make; this.M = new Map(); this.held = 0; this.left = make; }
  /** 새 장면 */
  turn() { this.left = this.make; }
  /** key의 그림. 없으면 make()로 만듦(px = 칠할 넓이). 이번 장면 몫을 다 썼으면 null(다음 장면에). 한 장면에 하나는 아무리 커도 됨 */
  get(key, px, make) {
    const q = this.M.get(key); if (q) { this.M.delete(key); this.M.set(key, q); return q.v; }
    if (px > this.left && this.left < this.make) return null; this.left -= px; const v = make(); this.M.set(key, { v, n: px * 4 }); this.held += px * 4;
    for (const [k, o] of this.M) { if (this.held <= this.cap || k === key) break; this.M.delete(k); this.held -= o.n; } return v;
  }
}
