// 붓글씨 큰 이름(2026-12-30): 두 빛깔이 이어지는 붓글씨 + 검은 먹 테 + 번지는 빛. 키메라 이름 · 합체기 이름 · 자연 반응 이름에만 씀(본문은 그대로)
// 글꼴은 게임에 나오는 이름의 글자만 담음(tools/cutin/font.py, 84 kB). 없는 글자가 있거나 아직 안 받았으면 보통 제목 글꼴로
import { BRUSH } from './brushChars.js';

let loaded = false, asked = null, n = 0;
/** 글꼴을 받아 둠. 돌려주는 값 = 다 받으면 끝나는 약속(이미 받았으면 null) */
export function loadBrush() { if (loaded || typeof document === 'undefined' || !document.fonts?.load) return null; return (asked ??= document.fonts.load('60px "CD Brush"', '가키').then((L) => { loaded = L.length > 0; }, () => { asked = null; })); }
export const brushReady = (text = '') => loaded && [...String(text)].every((c) => BRUSH.has(c));
const css = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);

/** 큰 이름 그림 한 장을 만듦(지우는 것은 쓰는 쪽). 돌려주는 값 = { key, k 화면 크기로 맞추는 배율, w1·h1 화면 너비·높이 } */
export function brushTex(sc, text, { size = 150, a = 0xffb23a, b = a, glow = 1, dark = '#16080e' } = {}) {
  const real = brushReady(text), q = globalThis.__artHalf ? 1 : 1.5, S = size * q * (real ? 1 : 0.66), font = `${Math.round(S)}px ${real ? '"CD Brush"' : '"CD Title", "CD Body", sans-serif'}`, cv = document.createElement('canvas'), c = cv.getContext('2d'); c.font = font;
  const w = c.measureText(text).width, pad = S * 0.34, sk = real ? -0.16 : -0.08, W = Math.ceil(w + pad * 2 + S * 0.2), H = Math.ceil(S * 1.42); cv.width = W; cv.height = H; c.font = font; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.setTransform(1, 0, sk, 1, -sk * H / 2, 0);
  const X = pad + S * 0.1, Y = H * 0.54, thick = real ? S * 0.035 : 0, A = css(a), B = css(b), gx = c.createLinearGradient(X, 0, X + w, H * 0.2); gx.addColorStop(0, A); gx.addColorStop(0.36, A); gx.addColorStop(0.64, B); gx.addColorStop(1, B);
  if (glow) { c.save(); c.shadowColor = A; c.shadowBlur = S * 0.17 * glow; c.strokeStyle = gx; c.globalAlpha = 0.75; c.lineWidth = S * 0.1; c.strokeText(text, X, Y); c.shadowColor = B; c.strokeText(text, X, Y); c.restore(); }
  c.strokeStyle = dark; c.lineWidth = S * (real ? 0.15 : 0.19); c.strokeText(text, X, Y); c.fillStyle = dark; c.fillText(text, X, Y + S * 0.05); c.strokeText(text, X, Y + S * 0.035);
  c.fillStyle = gx; c.strokeStyle = gx; c.lineWidth = thick; if (thick) c.strokeText(text, X, Y); c.fillText(text, X, Y);
  const top = c.createLinearGradient(0, Y - S * 0.46, 0, Y + S * 0.3); top.addColorStop(0, 'rgba(255,252,238,1)'); top.addColorStop(0.42, 'rgba(255,250,228,.72)'); top.addColorStop(0.86, 'rgba(255,245,215,0)'); c.fillStyle = top; c.strokeStyle = top; if (thick) c.strokeText(text, X, Y); c.fillText(text, X, Y);
  const key = 'brush-' + ++n; sc.textures.addCanvas(key, cv); return { key, k: 1 / q, w1: W / q, h1: H / q };
}
/** 그림 하나로 만든 큰 이름. a·b = 왼쪽·오른쪽 빛깔. 지우면 그림 기억도 함께 치움. 돌려주는 값 = Phaser 그림(가운데 기준) */
export function brushTitle(sc, text, { x = 640, y = 360, ...o } = {}) {
  const t = brushTex(sc, text, o), img = sc.add.image(x, y, t.key).setScale(t.k); Object.assign(img, { k: t.k, w1: t.w1, h1: t.h1 }); img.once('destroy', () => { const T = sc.textures; queueMicrotask(() => T?.exists?.(t.key) && T.remove(t.key)); }); return img;
}
export function dropBrush(sc) { for (const k of sc.textures.getTextureKeys()) if (k.startsWith('brush-')) sc.textures.remove(k); }
