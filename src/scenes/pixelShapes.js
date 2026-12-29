// 둥근 네모를 모두 도트 네모로(2026-12-25 UI 도트 개편). 화면 파일마다 적힌 fillRoundedRect·strokeRoundedRect 100여 곳을 한 곳에서 바꿈:
// 모서리는 계단으로 깎고, 테두리는 위가 밝고 아래가 어두운 쇠 테로, 남색 바탕은 옻칠(자두빛 먹색)로 맞춤.
const STEP = { 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1], 5: [5, 3, 2, 1, 1], 6: [6, 4, 3, 2, 1, 1], 7: [7, 5, 3, 2, 2, 1, 1], 8: [8, 6, 4, 3, 2, 2, 1, 1] };
const pick = (r, w, h) => STEP[Math.max(1, Math.min(8, Math.round(r), Math.floor(h / 2) - 1, Math.floor(w / 2) - 1))] ?? STEP[1];
/** 계단 모서리 네모를 fillRect로 채움. c = {tl,tr,bl,br} 깎을지 */
export function stepBox(rect, x, y, w, h, r, c = null) {
  if (w < 4 || h < 4) { rect(x, y, w, h); return; }
  const s = pick(r, w, h), n = s.length;
  for (let i = 0; i < n; i++) {
    const tl = !c || c.tl ? s[i] : 0, tr = !c || c.tr ? s[i] : 0, bl = !c || c.bl ? s[i] : 0, br = !c || c.br ? s[i] : 0;
    rect(x + tl, y + i, w - tl - tr, 1); rect(x + bl, y + h - 1 - i, w - bl - br, 1);
  }
  rect(x, y + n, w, h - n * 2);
}
/** 남색·청회색 어두운 바탕 → 옻칠 바탕(밝기는 그대로) */
export function lacquerTone(c) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx > 92 || mx - mn < 6 || b !== mx || g < r - 2) return c;      // 어둡고 푸른 것만
  const l = (mx + mn) / 2, k = l / 40; return (Math.min(255, Math.round(41 * k)) << 16) | (Math.min(255, Math.round(27 * k)) << 8) | Math.min(255, Math.round(56 * k));
}
const mul = (c, k, add = 0) => { const f = (v) => Math.max(0, Math.min(255, Math.round(v * k + add))); return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };

/** 위에서 아래로 짙어지는 띠. 그래픽 가속이 없는 화면(캔버스)은 그라데이션 채우기를 못 해 앞에서 쓴 색으로 꽉 칠해지므로 얇은 줄로 나눠 그림 */
export function fadeBand(g, x, y, w, h, c, a0, a1, n = 24) {
  if (g.scene.sys.renderer.gl) return g.fillGradientStyle(c, c, c, c, a0, a0, a1, a1).fillRect(x, y, w, h);
  for (let i = 0; i < n; i++) { const p = Math.round(y + h * i / n), q = Math.round(y + h * (i + 1) / n); g.fillStyle(c, a0 + (a1 - a0) * (i + 0.5) / n).fillRect(x, p, w, q - p); }
  return g;
}

export function installPixelShapes(Phaser) {
  const P = Phaser.GameObjects.Graphics.prototype;
  if (P.__px) return; P.__px = true;
  const { fillStyle, lineStyle, fillRect } = P;
  P.fillStyle = function (c, a = 1) { this.__f = [c, a]; return fillStyle.call(this, c, a); };
  P.lineStyle = function (w, c, a = 1) { this.__l = [w, c, a]; return lineStyle.call(this, w, c, a); };
  P.fillRoundedRect = function (x, y, w, h, r = 20) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const f = this.__f ?? [0, 1], to = lacquerTone(f[0]);
    if (to !== f[0]) fillStyle.call(this, to, f[1]);
    const obj = typeof r === 'object' ? r : null, R = obj ? Math.max(obj.tl || 0, obj.tr || 0, obj.bl || 0, obj.br || 0) : r;
    if (R < 1) fillRect.call(this, x, y, w, h); else stepBox((a, b, c, d) => fillRect.call(this, a, b, c, d), x, y, w, h, Math.min(7, 1 + R * 0.45), obj);
    if (h >= 9 && h <= 18 && w > h * 2.4 && f[1] > 0.7) { const m = Math.max(1, Math.round(h * 0.2)); fillStyle.call(this, 0xffffff, 0.28); fillRect.call(this, x + 3, y + 2, w - 6, m); fillStyle.call(this, 0x120a18, 0.3); fillRect.call(this, x + 3, y + h - 2 - m, w - 6, m); }   // 막대: 윤기와 그늘
    if (to !== f[0] || f[1] > 0) fillStyle.call(this, f[0], f[1]);
    return this;
  };
  P.strokeRoundedRect = function (x, y, w, h, r = 20) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const [lw, c, a] = this.__l ?? [1, 0xffffff, 1], t = Math.max(1, Math.round(lw)), R = typeof r === 'object' ? Math.max(r.tl || 0, r.tr || 0, r.bl || 0, r.br || 0) : r;
    if (w < 6 || h < 6) return this;
    const s = R < 1 ? [0] : pick(Math.min(7, 1 + R * 0.45), w, h), n = s.length, q = (a1, b1, c1, d1) => fillRect.call(this, a1, b1, c1, d1), keep = this.__f;
    for (let k = 0; k < t; k++) {      // k = 바깥에서 몇 번째 줄
      const X = x + k, Y = y + k, W = w - k * 2, H = h - k * 2; if (W < 4 || H < 4) break;
      fillStyle.call(this, t > 1 && k === 0 ? mul(c, 1.08, 26) : c, a); q(X + s[0], Y, W - s[0] * 2, 1);
      fillStyle.call(this, t > 1 ? mul(c, k === 0 ? 0.62 : 0.8) : c, a); q(X + s[0], Y + H - 1, W - s[0] * 2, 1);
      fillStyle.call(this, c, a); q(X, Y + n, 1, H - n * 2); q(X + W - 1, Y + n, 1, H - n * 2);
      for (let i = 1; i < n; i++) { const len = Math.max(1, s[i - 1] - s[i]); q(X + s[i], Y + i, len, 1); q(X + W - s[i] - len, Y + i, len, 1); q(X + s[i], Y + H - 1 - i, len, 1); q(X + W - s[i] - len, Y + H - 1 - i, len, 1); }
    }
    if (keep) fillStyle.call(this, keep[0], keep[1]);
    return this;
  };
}
