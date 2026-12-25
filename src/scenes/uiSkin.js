// UI 도트 그림을 게임 화면에 올리는 곳(2026-12-25). 그림 계산은 dotgen.js, 여기는 크기별로 한 번만 찍어 두고 나눠 쓰는 일.
// 한 칸(도트) 크기 DOT: 화면 배율이 1.5(폰)일 때는 4/3칸 → 화면에서 늘 정수 칸으로 떨어져 도트가 고르게 보임.
import Phaser from 'phaser';
import * as G from './dotgen.js';

const K = () => (typeof window !== 'undefined' && window.__K) || 1;
export const DOT = () => (Math.abs(K() - 1.5) < 0.01 ? 4 / 3 : 1);
const users = new Map();      // 그림 이름 → 쓰는 물건 수
const idle = [];              // 아무도 안 쓰는 그림(오래된 것부터 지움)
const IDLE_MAX = 90;

function toTexture(scene, key, D) {
  const tex = scene.textures.createCanvas(key, D.w, D.h);
  tex.context.putImageData(new ImageData(D.d, D.w, D.h), 0, 0);
  tex.refresh(); tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return tex;
}
const bits = new Map();       // 패널 부품 캔버스(모서리·띠·무늬)
function bit(name, make) {
  let c = bits.get(name);
  if (!c) { const D = make(); c = document.createElement('canvas'); c.width = D.w; c.height = D.h; c.getContext('2d').putImageData(new ImageData(D.d, D.w, D.h), 0, 0); bits.set(name, c); }
  return c;
}
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

/** 큰 패널: 모서리 장석 + 테 띠를 되풀이해 잇고 바탕은 줄마다 채움(칸마다 계산하지 않아 폰에서도 빠름) */
function paintPanel(ctx, w, h, { alpha = 1, plain = false, thin = false, mini = false, dark = false, r = 10, accent = null, dull = false } = {}) {
  const C = G.PANEL.corner, B = G.PANEL.band, frame = dull ? G.RAMP.dull : G.RAMP.brass, f = dull ? 'd' : 'b', inset = thin ? 3 : 7;
  ctx.save();
  // 바탕
  const N = G.RAMP.night, rows = Math.max(1, h - inset * 2), step = 2;
  for (let y = 0; y < rows; y += step) { const t = G.lacquer(y / rows, 99, 0, 0, dark) * N.length - 0.5, i = Math.max(0, Math.min(N.length - 2, Math.floor(t))), u = Math.max(0, Math.min(1, Math.round((t - i) * 8) / 8)), a = N[i], b = N[i + 1]; ctx.fillStyle = css([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], alpha); const k = Math.max(0, r - inset - 1), e = y < k ? k - y : 0, z = y + step > rows - k ? y + step - rows + k : 0, cut = Math.min(k, Math.max(e, z)) * 0.5; ctx.fillRect(inset + cut, inset + y, w - inset * 2 - cut * 2, Math.min(step, rows - y)); }
  if (w > 150 && h > 60) {      // 동화책 밤하늘: 드문드문 별가루, 아래에는 겹겹 뭉게구름
    const n = Math.round((w * h) / 5200), star = N[6];
    for (let i = 0; i < n; i++) { const x = 12 + Math.floor(G.hash(i, w, 1) * (w - 24)), y = 12 + Math.floor(G.hash(i, h, 2) * (h - 24)), k = G.hash(i, w + h, 5); ctx.fillStyle = css(star, 0.34 + 0.3 * k); ctx.fillRect(x, y, 1, 1); if (k > 0.72) { ctx.fillStyle = css(star, 0.24); ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } if (k > 0.93) { ctx.fillStyle = css(star, 0.16); ctx.fillRect(x - 3, y, 7, 1); ctx.fillRect(x, y - 3, 1, 7); } }
    if (h > 130) for (const [L, amp, col, al] of [[0, 30, N[4], 0.5], [1, 19, N[5], 0.42]]) {
      ctx.fillStyle = css(col, al * alpha);
      const puff = []; for (let x = -20, i = 0; x < w + 30; i++) { const r0 = amp * (0.55 + 0.6 * G.hash(i, L, 7)); puff.push([x, r0]); x += r0 * 1.15; }
      for (let x = inset; x < w - inset; x++) { let t = 0; for (const [cx, r0] of puff) { const q = x - cx; if (Math.abs(q) < r0) t = Math.max(t, Math.sqrt(r0 * r0 - q * q) * 0.82); } const y = Math.round(h - inset - 3 - t); ctx.fillRect(x, y, 1, h - inset - y); }
    }
  }
  // 안쪽 그늘
  for (let i = 0; i < 5; i++) { ctx.fillStyle = css(G.INK, 0.2 - i * 0.035); ctx.fillRect(inset + i, inset + i, w - (inset + i) * 2, 1); ctx.fillRect(inset + i, inset + i, 1, h - (inset + i) * 2); ctx.fillRect(w - inset - i - 1, inset + i, 1, h - (inset + i) * 2); }
  // 띠
  const pre = `${f}${thin ? 't' : ''}`, E = (s) => bit(`edge-${pre}-${s}`, () => G.dotEdge(s, { frame, thin })), q = Math.min(C, Math.floor(w / 2), Math.floor(h / 2)), q0 = Math.min(r, q);
  for (let x = q0; x < w - q0; x += 32) { const n = Math.min(32, w - q0 - x); ctx.drawImage(E('t'), 0, 0, n, B, x, 0, n, B); ctx.drawImage(E('b'), 0, 0, n, B, x, h - B, n, B); }
  for (let y = q0; y < h - q0; y += 32) { const n = Math.min(32, h - q0 - y); ctx.drawImage(E('l'), 0, 0, B, n, 0, y, B, n); ctx.drawImage(E('r'), 0, 0, B, n, w - B, y, B, n); }
  if (accent) { ctx.fillStyle = css(accent, 0.85); const a = inset + 2; ctx.fillRect(a + 4, a, w - a * 2 - 8, 1); ctx.fillRect(a + 4, h - a - 1, w - a * 2 - 8, 1); ctx.fillRect(a, a + 4, 1, h - a * 2 - 8); ctx.fillRect(w - a - 1, a + 4, 1, h - a * 2 - 8); }
  // 모서리
  const orn = !plain && w >= C * 2.2 && h >= C * 1.7;
  for (let c = 0; c < 4; c++) { const im = bit(`corner-${pre}-${c}-${orn ? 'o' : mini ? 'm' : 'p'}-${r}`, () => G.dotCorner(c, { frame, plain: !orn, thin, mini: mini && !orn, r })), sx = c & 1, sy = c >> 1; ctx.drawImage(im, sx ? C - q : 0, sy ? C - q : 0, q, q, sx ? w - q : 0, sy ? h - q : 0, q, q); }
  ctx.restore();
}

let VINE = null;
/** 패널 바깥 여백(칸): 덩굴이 테 밖으로 조금 나옴 */
export const VINE_PAD = 28;
function vine(ctx, w, h, P, bloom) {
  if (!VINE) return;
  const phone = DOT() > 1, S = phone ? 66 : 88, c = Math.round((20.4 / 64) * S), y0 = phone ? 176 + (bloom ? 0 : 66) : bloom ? 0 : 88;
  for (let k = 0; k < 4; k++) { const sx = k & 1, sy = k >> 1; ctx.drawImage(VINE, k * S, y0, S, S, sx ? P + w - (S - c) : P - c, sy ? P + h - (S - c) : P - c, S, S); }
}
/** 그림 이름(없으면 만듦). kind: 'btn' | 'panel' | 'card' */
export function skinKey(scene, kind, w, h, o = {}) {
  const d = DOT(), W = Math.max(8, Math.round(w / d)), H = Math.max(8, Math.round(h / d));
  const key = `skin|${kind}|${W}x${H}|${Object.keys(o).sort().map((k) => k + o[k]).join(',')}`;
  if (scene.textures.exists(key)) return key;
  if (kind === 'btn') toTexture(scene, key, G.dotButton(W, H, o.v, o.s));
  else if (kind === 'niche') toTexture(scene, key, G.dotNiche(W, H, rgb(o.rim), { seed: o.seed ?? 1, on: o.on !== false }));
  else if (kind === 'glow') toTexture(scene, key, G.dotGlow(W >> 1, rgb(o.rim)));
  else if (kind === 'pad') toTexture(scene, key, G.dotPad(W, H, rgb(o.rim)));
  else if (kind === 'card') toTexture(scene, key, G.dotCard(W, H, { ...o, rim: o.rim == null ? null : rgb(o.rim) }));
  else { if (!VINE && scene.textures.exists('ui-vine')) VINE = scene.textures.get('ui-vine').getSourceImage(); const P = o.vine ? VINE_PAD : 0, t = scene.textures.createCanvas(key, W + P * 2, H + P * 2); t.context.translate(P, P); paintPanel(t.context, W, H, { ...o, r: Math.max(3, Math.min(Math.round((o.r ?? 10) / d), Math.floor(H / 2) - 1)), accent: o.accent == null ? null : rgb(o.accent) }); t.context.setTransform(1, 0, 0, 1, 0, 0); if (o.vine) vine(t.context, W, H, P, o.vine === 'bloom'); t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST); }
  return key;
}
function hold(scene, key) { const i = idle.indexOf(key); if (i >= 0) idle.splice(i, 1); users.set(key, (users.get(key) ?? 0) + 1); }
function free(scene, key) {
  const n = (users.get(key) ?? 1) - 1; if (n > 0) { users.set(key, n); return; }
  users.delete(key); idle.push(key);
  const tm = scene.sys?.game?.textures ?? scene.textures;
  while (idle.length > IDLE_MAX) { const k = idle.shift(); if (!users.has(k) && tm?.exists(k)) tm.remove(k); }
}
/** 화면 좌표 (x, y)가 왼쪽 위인 그림. 물건 자리는 (0,0)이라 예전 그래픽스처럼 setPosition(옮긴 만큼)으로 움직임 */
export function skinImage(scene, kind, x, y, w, h, o = {}, pad = 0) {
  const im = scene.add.image(0, 0, skinKey(scene, kind, w, h, o)); let cur = null;
  im.skin = (o2) => {
    const key = skinKey(scene, kind, w, h, o2); if (key === cur) return im;
    if (cur) free(scene, cur); cur = key; hold(scene, key); im.setTexture(key);
    const d = DOT(), p = pad * d, dw = im.frame.realWidth * d, dh = im.frame.realHeight * d; im.setDisplaySize(dw, dh); im.sx0 = im.scaleX; im.sy0 = im.scaleY; im.setOrigin(-(x - p) / dw, -(y - p) / dh); return im;
  };
  im.skin(o); im.once('destroy', () => { if (cur) free(scene, cur); cur = null; });
  return im;
}
