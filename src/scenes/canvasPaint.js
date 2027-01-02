// 그래픽 칩이 없는 화면(캔버스 방식)에서 그림 놓기(2026-12-29 "왜 이전 이미지들이 나오지"): 그래픽 칩이 있을 때와 같은 색으로, 더 가볍게.
//  ① 물들이기: Phaser의 캔버스 방식은 setTint·setTintFill을 그냥 넘어감 → 흙먼지가 흰 동그라미로, 성문 테두리가 샛노랗게 나왔음. 물들인 그림을 한 번 만들어 두고 다시 씀
//  ② 크기 맞춰 두기: 늘 같은 자리·같은 크기로 놓인 큰 그림(배경의 성문·차원문, 단추, 판)은 화면에 꼭 맞춘 한 장을 만들어 두고 그대로 찍음(장면마다 늘리고 줄이는 셈을 아낌)
import Phaser from 'phaser';
import { Kept, step5 } from '../logic/paintCache.js';
const WHITE = 0xffffff, STILL = 6;      // STILL = 몇 장면 동안 가만히 있으면 맞춰 둘지
export function canvasPaint(r, cap = (globalThis.navigator?.deviceMemory ?? 8) <= 4 ? 24e6 : 48e6) {
  if (!r || r.gl || r._painted) return; r._painted = true;
  const plain = r.batchSprite, K = new Kept(cap, 1.5e6), CT = Phaser.Textures.CanvasTexture, T = Phaser.GameObjects.Components.TransformMatrix, A = new T(), B = new T(); let ids = 0;
  r.on(Phaser.Renderer.Events.PRE_RENDER_CLEAR, () => K.turn());
  { const f = CT.prototype.refresh; CT.prototype.refresh = function () { this._rev = (this._rev ?? 0) + 1; return f.call(this); }; }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  /** 다시 써도 되는 그림인가: 받아 온 그림이거나, 고치면 refresh를 부르는 캔버스(캐릭터의 그림판 _live는 장마다 바뀌어서 ②는 안 함) */
  const steady = (f) => { const i = f.source.image; return f.texture instanceof CT || i instanceof HTMLImageElement || (typeof ImageBitmap !== 'undefined' && i instanceof ImageBitmap); };
  const nameOf = (f) => `${f._cid ??= ++ids}.${f.texture._rev ?? 0}`;
  /** 물들인 그림: { cv, sub } sub = 원래 칸 대신 넣을 칸 */
  const dyed = (f, tint, fill) => {
    const w = f.cutWidth, h = f.cutHeight; if (!(w > 0 && h > 0)) return null; const c5 = step5(tint);
    return K.get(`${nameOf(f)}|${fill ? 'f' : 't'}${c5}`, Math.ceil(w) * Math.ceil(h), () => {
      const cv = canvas(w, h), g = cv.getContext('2d'), d = f.canvasData, put = () => g.drawImage(f.source.image, d.x, d.y, w, h, 0, 0, w, h); g.imageSmoothingEnabled = false; put();
      g.globalCompositeOperation = fill ? 'source-in' : 'multiply'; g.fillStyle = '#' + c5.toString(16).padStart(6, '0'); g.fillRect(0, 0, cv.width, cv.height); if (!fill) { g.globalCompositeOperation = 'destination-in'; put(); }
      return { cv, sub: { source: { image: cv, resolution: 1, scaleMode: 0 }, canvasData: { x: 0, y: 0 }, cutWidth: w, cutHeight: h, x: 0, y: 0 } };
    });
  };
  r.batchSprite = function (sp, f, cam, parent) {
    // A scene restart may retire a temporary portrait after the draw list was built.
    if (!f?.source?.image) return;
    const alpha = cam.alpha * sp.alpha; if (alpha === 0) return; const src = f.source, text = sp.type === 'Text';
    // ① 물들이기
    const tint = sp.tintTopLeft ?? WHITE, fill = !!sp.tintFill; let q = f, dye = false;
    if ((fill || tint !== WHITE) && !text && !sp.isCropped && steady(f)) { const d = dyed(f, tint, fill); if (d) { const s = d.sub; s.source.resolution = src.resolution; s.source.scaleMode = src.scaleMode; s.x = f.x; s.y = f.y; s.realWidth = f.realWidth; s.realHeight = f.realHeight; s.customPivot = f.customPivot; q = s; dye = true; } }
    // ② 크기 맞춰 두기: 가만히 놓인 것만(움직이는 것은 그대로 그려야 매끄러움). 늘 그리던 것과 점 하나까지 같은 그림을 만들어 두고 옮겨 찍음
    // 제자리에 놓인 고해상도 한글도 매번 축소하지 않는다. 내용이 바뀌면 다시 6장을 기다림.
    if (src.scaleMode || (text && (src.resolution <= 1 || !sp.__sig)) || sp.rotation || sp.isCropped || sp.mask || cam.roundPixels || f.texture._live || !steady(f)) return plain.call(this, sp, q, cam, parent);
    B.applyITRS(sp.x, sp.y, 0, sp.scaleX * (sp.flipX ? -1 : 1), sp.scaleY * (sp.flipY ? -1 : 1)); A.copyFrom(cam.matrix);
    if (parent) { A.multiplyWithOffset(parent, -cam.scrollX * sp.scrollFactorX, -cam.scrollY * sp.scrollFactorY); B.e = sp.x; B.f = sp.y; } else { B.e -= cam.scrollX * sp.scrollFactorX; B.f -= cam.scrollY * sp.scrollFactorY; }
    A.multiply(B); const { a, d, e, f: v } = A, res = src.resolution, fw = f.cutWidth / res, fh = f.cutHeight / res, w = fw * Math.abs(a), h = fh * Math.abs(d);
    if (Math.abs(A.b) + Math.abs(A.c) > 1e-4 || w * h < 2500 || w * h > 4e6) return plain.call(this, sp, q, cam, parent);
    const o = sp._fit ??= { e: 0, v: 0, w: 0, h: 0, n: 0 }; if (Math.abs(o.e - e) + Math.abs(o.v - v) + Math.abs(o.w - w) + Math.abs(o.h - h) < .02) o.n++; else { o.e = e; o.v = v; o.w = w; o.h = h; o.n = 0; } if (o.n < STILL) return plain.call(this, sp, q, cam, parent);
    let x = -sp.displayOriginX + f.x, y = -sp.displayOriginY + f.y; if (sp.flipX && !f.customPivot) x += -f.realWidth + sp.displayOriginX * 2; if (sp.flipY && !f.customPivot) y += -f.realHeight + sp.displayOriginY * 2;
    const left = Math.min(e + a * x, e + a * (x + fw)), top = Math.min(v + d * y, v + d * (y + fh)), L = Math.floor(left), T0 = Math.floor(top), W = Math.ceil(left + w) - L, H = Math.ceil(top + h) - T0;
    const cv = K.get(`${nameOf(f)}|${dye ? (fill ? 'f' : 't') + step5(tint) : ''}|${(left - L).toFixed(2)},${(top - T0).toFixed(2)},${(a * 100).toFixed(1)}x${(d * 100).toFixed(1)}`, W * H, () => { const c = canvas(W, H), g = c.getContext('2d'), z = q.canvasData; g.setTransform(a, 0, 0, d, e - L, v - T0); g.drawImage(q.source.image, z.x, z.y, f.cutWidth, f.cutHeight, x, y, fw, fh); return c; });
    if (!cv) return plain.call(this, sp, q, cam, parent); const ctx = this.currentContext;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, L, T0); ctx.globalCompositeOperation = this.blendModes[sp.blendMode]; ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, 0, 0); ctx.restore();
  };
  // 입자(불티·눈송이·잎)도 제 색으로
  const PE = Phaser.GameObjects.Particles.ParticleEmitter.prototype, paint = PE.renderCanvas;
  PE.renderCanvas = function (rd, em, cam, parent) {
    const L = em.alive, back = []; for (const p of L) { const f = p.frame, t = p.tint ?? WHITE; if (!f || (t === WHITE && !em.tintFill) || !steady(f)) continue; const d = dyed(f, t, !!em.tintFill); if (!d) continue; const s = d.sub; s.canvasData.width = f.canvasData.width; s.canvasData.height = f.canvasData.height; s.halfWidth = f.halfWidth; s.halfHeight = f.halfHeight; s.source.scaleMode = f.source.scaleMode; back.push(p, f); p.frame = s; }
    paint.call(this, rd, em, cam, parent); for (let i = 0; i < back.length; i += 2) back[i].frame = back[i + 1];
  };
  return K;
}
