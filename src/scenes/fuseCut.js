// 얼굴 컷(2026-12-30 "트리플A" 시안 1): 두 부모의 얼굴이 양쪽에서 달려와 부딪힘 — 키메라가 태어날 때와 합체기.
//  영물이 깨어날 때는 한쪽만 들어오고 나머지는 이름 자리. 필살기는 화면을 안 가리게 얼굴 띠만(midstage.js)
// 그림: art-src/cut_in(제미나이 원본) → public/assets/cut(tools/cutin/build.py). 이번 덱에 있는 동물 것만 받음. 못 받았으면 예전 장면 그대로
// 쓰는 동안에만 캔버스 두 장을 만들고 바로 지움. 번쩍임은 부딪힐 때와 열릴 때 두 번뿐
import { CUT_H, CUT_W, FACE_ORDER, FACE_X, FACE_Y } from './cutMeta.js';
import { brushTitle, loadBrush } from './brushTitle.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';

const W = 1280, H = 720, TOP = 742, BOT = 538, K = 1.12, AT = { L: 395, R: 905 }, css = (n) => '#' + n.toString(16).padStart(6, '0'), cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const cutKey = (id) => 'cutface-' + id;
/** 이번에 나올 수 있는 동물의 얼굴 그림을 받음(이미 있으면 안 받음) */
export function queueCuts(sc, ids) {
  loadBrush(); let any = false; for (const id of new Set(ids)) if (FACE_Y[id] && !sc.textures.exists(cutKey(id)) && !(sc.cutAsked ??= new Set()).has(id)) { sc.cutAsked.add(id); any = true; sc.load.image(cutKey(id), `assets/cut/${globalThis.__artHalf ? 'm/' : ''}${id}.webp`); } return any;
}
/** 작은 동그란 얼굴 16칸(정비 화면의 운명의 짝). 큰 얼굴 그림과 같은 원본에서 잘라 냄 */
const FACES = 'cutfaces';
export const queueFaces = (sc) => { if (!sc.textures.exists(FACES)) sc.load.spritesheet(FACES, 'assets/cut/faces.webp', { frameWidth: 128, frameHeight: 128 }); };
export const faceImage = (sc, id, x, y, size) => { const i = FACE_ORDER.indexOf(id); return i < 0 || !sc.textures.exists(FACES) ? null : sc.add.image(x, y, FACES, i).setDisplaySize(size, size); };
export const cutsReady = (sc, ids) => ids.length > 0 && ids.every((id) => FACE_Y[id] && sc.textures.exists(cutKey(id)));
export function dropCuts(sc) { for (const k of sc.textures.getTextureKeys()) if (/^(cutface|cutpane)-/.test(k)) sc.textures.remove(k); }
const seamX = (y) => TOP + (BOT - TOP) * y / H;

let made = 0;
/** 사선으로 자른 얼굴 한쪽. side = 'L' 왼쪽 · 'R' 오른쪽(좌우로 뒤집음). ink = 사선에 번지는 빛 */
function pane(sc, id, side, ink) {
  const q = globalThis.__artHalf ? 0.75 : 1.25, L = side === 'L', x0 = L ? -30 : 506, w = 830, h = H + 40, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = Math.round(w * q); cv.height = Math.round(h * q); c.scale(q, q); c.translate(-x0, 20);
  const img = sc.textures.get(cutKey(id)).getSourceImage(), top = cl(364 - FACE_Y[id] * K, H + 20 - CUT_H * K, -20), X = AT[side], g = 5;
  c.save(); c.beginPath(); if (L) { c.moveTo(-40, -30); c.lineTo(seamX(-30) - g, -30); c.lineTo(seamX(H + 30) - g, H + 30); c.lineTo(-40, H + 30); } else { c.moveTo(seamX(-30) + g, -30); c.lineTo(W + 80, -30); c.lineTo(W + 80, H + 30); c.lineTo(seamX(H + 30) + g, H + 30); } c.closePath(); c.clip();
  c.fillStyle = '#140a10'; c.fillRect(-60, -40, W + 160, H + 80); c.save(); if (L) c.drawImage(img, X - FACE_X * K, top, CUT_W * K, CUT_H * K); else { c.translate(X, 0); c.scale(-1, 1); c.drawImage(img, -FACE_X * K, top, CUT_W * K, CUT_H * K); } c.restore();
  const line = (lw, col, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(seamX(-30), -30); c.lineTo(seamX(H + 30), H + 30); c.stroke(); };
  c.globalCompositeOperation = 'lighter'; for (const [lw, a] of [[120, 0.1], [84, 0.14], [52, 0.2], [30, 0.34]]) line(lw, css(ink), a); c.globalCompositeOperation = 'source-over'; line(16, '#fffbe8', 1); c.restore();
  const key = 'cutpane-' + ++made; sc.textures.addCanvas(key, cv); const o = sc.add.image(W / 2, H / 2, key).setOrigin((W / 2 - x0) / w, (H / 2 + 20) / h).setScale(1 / q); o.base = 1 / q; o.once('destroy', () => { const t = sc.textures; queueMicrotask(() => t?.exists?.(key) && t.remove(key)); }); return o;
}
/** 부딪힌 자리에서 튀는 빛 조각과 사선의 번개(한 그래픽에 매 프레임 그림) */
function sparks(sc, g, inks) {
  const P = Array.from({ length: 34 }, (_, i) => { const y = 40 + (i * 97) % 640, a = (i % 2 ? 0 : Math.PI) + ((i * 53) % 100 - 50) / 90, v = 420 + (i * 131) % 700; return { x: seamX(y), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 5 + (i * 7) % 11, c: inks[i % 2 ? 1 : 0] }; });
  return (t, bolt) => {
    g.clear(); if (bolt > 0) for (const [lw, col, a, amp] of [[16, inks[0], 0.35, 30], [7, 0xffffff, 0.9, 20]]) { const s = Math.floor(t * 22); g.lineStyle(lw, col, a * bolt).beginPath(); for (let i = 0; i <= 12; i++) { const y = -10 + i * 62, x = seamX(y) + (((i * 7919 + s * 104729) % 100) / 50 - 1) * amp; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokePath(); }
    const k = Math.max(0, 1 - t / 0.62); if (k > 0) for (const p of P) { const x = p.x + p.vx * t, y = p.y + p.vy * t + 520 * t * t, r = p.r * k, d = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / d, uy = p.vy / d; g.fillStyle(p.c, 1).fillTriangle(x + ux * r * 3, y + uy * r * 3, x - uy * r, y + ux * r, x + uy * r, y - ux * r).fillStyle(0xffffff, 0.9).fillCircle(x, y, r * 0.55); }
  };
}
const fitTo = (o, w) => { const k = Math.min(1, w / o.w1); o.k *= k; o.setScale(o.k); return o; };

/**
 * 얼굴 컷 한 번. ids = [왼쪽, 오른쪽](하나면 왼쪽만). o = { hold 부딪힌 뒤 머무는 ms, name 큰 이름, sub 작은 이름, tags 얼굴마다 이름, ink [왼, 오른], depth, onHit, onOpen 열리는 순간, onDone }
 * 누르면 바로 열림. 돌려주는 값 = 열릴 때까지 걸리는 ms
 */
export function faceClash(sc, ids, o = {}) {
  const inks = o.ink ?? [0xffce6e, 0x96deff], D = o.depth ?? 3010, two = ids.length > 1, SL = 200, hold = o.hold ?? 700, root = sc.add.container(0, 0).setDepth(D), T = sc.tweens, bg = sc.add.rectangle(W / 2, H / 2, W + 80, H + 80, 0x0a0610, 0), cover = sc.add.zone(W / 2, H / 2, W, H).setInteractive();
  const L = pane(sc, ids[0], 'L', inks[0]), R = two ? pane(sc, ids[1], 'R', inks[1]) : null, g = sc.add.graphics(), rays = two ? null : sc.add.graphics(), draw = sparks(sc, g, inks); root.add([cover, bg, rays, L, R, g].filter(Boolean)); L.x = W / 2 - 900; if (R) R.x = W / 2 + 900; const texts = [];
  T.add({ targets: bg, fillAlpha: two ? 0.7 : 0.94, duration: 140 }); sfx('gust', 3); let t0 = null, open = false, over = false;
  const flash = (a, ms) => { const f = sc.add.rectangle(W / 2, H / 2, W + 80, H + 80, 0xfff8e6, a).setDepth(D + 5); T.add({ targets: f, fillAlpha: 0, duration: ms, onComplete: () => f.destroy() }); };
  const step = () => { if (t0 == null) return; const t = (sc.time.now - t0) / 1000; draw(t, open ? 0 : Math.max(0, 1 - t / (hold / 1000 + 0.1)) * (two ? 1 : 0.7)); if (rays) { rays.clear().fillStyle(inks[0], 0.13); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + t * 0.5; rays.fillTriangle(930, 360, 930 + Math.cos(a - 0.07) * 900, 360 + Math.sin(a - 0.07) * 900, 930 + Math.cos(a + 0.07) * 900, 360 + Math.sin(a + 0.07) * 900); } } };
  sc.events.on('postupdate', step);
  const slam = (img, delay, k = 1) => { root.add(img); texts.push(img); img.setAlpha(0).setScale(img.k * 2.1); T.add({ targets: img, alpha: 1, scale: img.k, delay, duration: 120, ease: 'Cubic.in', onComplete: () => { if (!img.scene) return; if (k) { sc.cameras.main.shake(130, 0.007 * k); sfx('slam', 2); } T.add({ targets: img, scale: img.k * 1.05, duration: hold + 200 }); } }); };
  const hit = () => {
    t0 = sc.time.now; flash(0.72, 170); sc.cameras.main.shake(230, 0.012); sfx('aweBoom', 1); vibe([40, 20, 60]); ids.forEach((id, i) => sc.time.delayedCall(i * 110, () => sfx(`voice_${id}_appear`, 4))); T.add({ targets: [L, R].filter(Boolean), scale: L.base * 1.06, duration: hold + 260 });
    if (o.tags) ids.forEach((id, i) => slam(fitTo(brushTitle(sc, o.tags[i], { size: 118, a: inks[i], x: i ? 1096 : 184, y: 628 }), 330), 60 + i * 70, 0.4));
    if (o.name) { if (o.sub) slam(fitTo(brushTitle(sc, o.sub, { size: 66, a: inks[0], b: inks[1] ?? inks[0], x: two ? 640 : 930, y: two ? 470 : 236, glow: 0.6 }), 560), 210, 0); slam(fitTo(brushTitle(sc, o.name, { size: two ? 196 : 176, a: inks[0], b: inks[1] ?? inks[0], x: two ? 640 : 930, y: two ? 586 : 356 }), two ? 1180 : 640), 110, 1); }
    o.onHit?.(); timer = sc.time.delayedCall(hold, go);
  };
  let timer = null; const go = () => {
    if (open || t0 == null) return; open = true; timer?.remove?.(); cover.disableInteractive(); flash(0.6, 220); sfx('whoosh', 2); T.killTweensOf([L, R, ...texts].filter(Boolean)); T.add({ targets: L, x: W / 2 - 980, y: H / 2 - 40, duration: 190, ease: 'Cubic.in' }); if (R) T.add({ targets: R, x: W / 2 + 980, y: H / 2 + 40, duration: 190, ease: 'Cubic.in' }); T.add({ targets: [bg, rays, ...texts].filter(Boolean), alpha: 0, duration: 150 }); o.onOpen?.(); sc.time.delayedCall(240, end);
  };
  const end = () => { if (over) return; over = true; sc.events.off('postupdate', step); root.destroy(true); o.onDone?.(); };
  cover.on('pointerdown', () => { if (t0 != null && sc.time.now - t0 > 260) go(); }); sc.events.once('shutdown', () => { over = true; sc.events.off('postupdate', step); });
  T.add({ targets: [L], x: W / 2, duration: SL, ease: 'Cubic.in', onComplete: two ? undefined : hit }); if (R) T.add({ targets: R, x: W / 2, duration: SL, ease: 'Cubic.in', onComplete: hit }); return SL + hold;
}

/** 필살기 얼굴 띠(화면을 안 가리는 작은 판): 비스듬한 판 안에 얼굴, 옆에 붓글씨 이름. 돌려주는 값 = { w, h, make(at) → 그림들 } 또는 null */
export function faceBand(sc, id, name, who, ink, fromLeft = true) {
  if (!cutsReady(sc, [id])) return null; const ph = (sc.big ?? 1) > 1, h = ph ? 104 : 88, q = globalThis.__artHalf ? 1 : 1.5, title = brushTitle(sc, name, { size: ph ? 74 : 62, a: 0xffffff, b: ink, glow: 0.5, x: -900, y: -900 }), tw = Math.min(330, title.w1), tk = title.k * tw / title.w1, fw = h * 1.9, sl = 24, w = Math.round(fw + tw + 6);
  title.setScale(tk);
  return { w, h, title, make: (at) => {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), M = 8; cv.width = Math.round((w + M * 2) * q); cv.height = Math.round((h + M * 2) * q); c.scale(q, q); c.translate(M, M);
    const quad = (i) => { c.beginPath(); c.moveTo(sl + i, i); c.lineTo(w - i, i); c.lineTo(w - sl - i, h - i); c.lineTo(i, h - i); c.closePath(); }; quad(-5); c.fillStyle = '#120a1a'; c.fill(); quad(0); c.fillStyle = css(ink); c.fill(); quad(3); c.save(); c.clip(); c.fillStyle = '#1a1026'; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(fromLeft ? 0 : 1, css(ink)); g.addColorStop(0.5, 'rgba(26,16,38,.2)'); g.addColorStop(fromLeft ? 1 : 0, 'rgba(26,16,38,0)'); c.globalAlpha = 0.6; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 0.16; c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const y = (i * 37) % h, x = (i * 91) % w; c.fillRect(x, y, 90 + (i * 53) % 120, 2); } c.globalAlpha = 1;
    // 얼굴: 눈과 이빨이 다 들어오게 가까이. 이름 쪽으로 갈수록 사선으로 잘림
    const img = sc.textures.get(cutKey(id)).getSourceImage(), k = fw / 420, fx = fromLeft ? fw * 0.5 : w - fw * 0.5; c.save(); c.beginPath(); if (fromLeft) { c.moveTo(0, 0); c.lineTo(fw + 14, 0); c.lineTo(fw - 14, h); c.lineTo(0, h); } else { c.moveTo(w - fw + 14, 0); c.lineTo(w, 0); c.lineTo(w, h); c.lineTo(w - fw - 14, h); } c.closePath(); c.clip(); c.translate(fx, 0); if (!fromLeft) c.scale(-1, 1); c.drawImage(img, -FACE_X * k, h * 0.5 - (FACE_Y[id] + 6) * k, CUT_W * k, CUT_H * k); c.restore();
    c.strokeStyle = '#fffbe8'; c.lineWidth = 4; c.beginPath(); if (fromLeft) { c.moveTo(fw + 15, -2); c.lineTo(fw - 15, h + 2); } else { c.moveTo(w - fw + 15, -2); c.lineTo(w - fw - 15, h + 2); } c.stroke(); c.restore();
    const key = 'cutpane-' + ++made; sc.textures.addCanvas(key, cv); const o = sc.add.image(at.x, at.y, key).setScale(1 / q); o.once('destroy', () => { const t = sc.textures; queueMicrotask(() => t?.exists?.(key) && t.remove(key)); });
    const tx = fromLeft ? at.x - w / 2 + fw + tw / 2 - 2 : at.x + w / 2 - fw - tw / 2 + 2; title.setPosition(tx, at.y + (ph ? 13 : 11)); title.__z = 2; const t = sc.add.text(tx, at.y - h / 2 + (ph ? 19 : 16), who, { fontFamily: '"CD Body", sans-serif', fontStyle: 'bold', fontSize: (ph ? 20 : 15) + 'px', color: '#fff3d0', stroke: '#120a1a', strokeThickness: 4 }).setOrigin(0.5); t.__z = 2;
    const out = [o, title, t], dx = fromLeft ? -150 : 150; for (const b of out) { const x0 = b.x; b.x = x0 + dx; sc.tweens.add({ targets: b, x: x0, duration: 170, ease: 'Cubic.out' }); } sc.tweens.add({ targets: title, scale: { from: tk * 1.5, to: tk }, delay: 120, duration: 120, ease: 'Cubic.in' }); return out;
  } };
}
