// 살아 있는 도트를 Phaser 화면에 얹는 쪽. 캐릭터마다 제 크기만큼의 그림판(텍스처)을 하나씩 갖고, 보여 줄 장이 바뀔 때만 다시 찍음.
// 그래픽 칩이 있으면 AliveGL이, 없으면 AliveSoft(softDesk.js)가 찍음. 어느 쪽이든 같은 그림이라 예전 도트로 돌아가는 일이 없음(2026-12-29)
// 전투 코드는 예전 도트와 똑같이 다룸: aliveDot()이 만들어 주는 값이 dotData.js의 dot.json과 같은 모양.
import Phaser from 'phaser';
import { AliveGL } from './AliveGL.js';
import { SoftDesk, rasterScale } from './softDesk.js';
import { aliveDot, bytes } from './aliveData.js';
export { aliveDot };
let E = null, D = null, dead = false, seq = 0;
// 전투 부하 감지기가 절전 모드로 바꾸면 재접속 전에도 도트만 가볍게 찍는다.
const density = () => globalThis.__dotDensity === 2 && !globalThis.__light ? 2 : 1;
const MIN_PX = .3;      // 아주 작게 보일 때도 이보다 더 줄여 찍지는 않음
/** 그림판에 찍느라 좁혀 둔 '자르기 네모'를 화면 전체로 되돌림. Phaser는 작은 화면을 가진 카메라가 하나도 없다고 셀 때 이걸 안 되돌려서, 화면 왼쪽 아래만 그려지는 일이 있었음(2026-12-25) */
const uncut = (r) => r.gl.scissor(0, r.drawingBufferHeight - r.height, r.width, r.height);
/** 그래픽 칩으로 그리는 기계(게임에 하나). 못 쓰면 null → 셈으로 찍는 쪽(desk)이 맡음 */
function engine(scene) {
  const r = scene.sys?.game?.renderer; if (dead || !r?.gl || r.contextLost) return null; if (E?.r === r) return E;
  try {
    r.pipelines.clear(); const g = new AliveGL(r.gl, density() === 2); r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null); uncut(r); r.pipelines.rebind(); E = { r, g, wait: new Set() };
    const run = () => { if (!E?.wait.size) return; r.pipelines.clear(); let fresh = 0; for (const v of [...E.wait]) { if (!E.g.data.has(v.dot.alive.id) && ++fresh > 2) continue; E.wait.delete(v); try { v.paint(E.g); } catch (e) { if (!E.bad) console.error('alive 그리기', v.dot.alive.id, e); E.bad = (E.bad ?? 0) + 1; } }      // 한 마리에서 오류가 나도 화면 전체가 멈추지 않게 · 처음 나오는 종은 한 장면에 둘까지만 올림(한꺼번에 올리면 멈칫)
      r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null); r.currentFramebuffer = null; uncut(r); r.pipelines.rebind(); };
    r.on(Phaser.Renderer.Events.PRE_RENDER_CLEAR, run); r.once(Phaser.Renderer.Events.LOSE_WEBGL, () => { r.off(Phaser.Renderer.Events.PRE_RENDER_CLEAR, run); E = null; });      // 곧 main.js가 화면을 다시 부름. 그 사이에 새로 나오는 캐릭터는 셈으로 찍음
    return E;
  } catch (e) { console.warn('alive', e); dead = true; try { r.pipelines.rebind(); } catch { /* */ } return null; }
}
/** 그래픽 칩을 못 쓸 때(브라우저의 그래픽 가속이 꺼짐 · 오래된 기기) 셈으로 찍는 쪽. 어디서나 새 도트가 나오게(2026-12-29) */
function desk(scene) {
  const r = scene.sys?.game?.renderer; if (!r) return null; if (D?.r === r) return D;
  D = new SoftDesk(r, { density: density() }); const run = () => { D.density = density(); D.run(); }; r.on(Phaser.Renderer.Events.PRE_RENDER_CLEAR, run); return D;
}
export const aliveOn = (scene) => { try { if (new URLSearchParams(location.search).get('alive') === '0') return false; } catch { /* */ } return !!(engine(scene) ?? desk(scene)); };
/** 캐릭터 하나의 그림판 */
export const alivePad = (scene, dot) => (engine(scene) ? new AlivePad(scene, dot) : new SoftPad(scene, dot, desk(scene)));
/** 가만히 선 그림 한 장(초상화용): 부위 그림을 제자리에 겹쳐 캔버스로 */
export function aliveStill(scene, dot) {
  if (scene.textures.exists(dot.sheet)) return true;
  if (dot.alive.boss) { const c = document.createElement('canvas'); c.width = c.height = 2; const t = scene.textures.addCanvas(dot.sheet, c); t._dotReady = true; t.add(dot.sets[Object.keys(dot.sets)[0]].idle.frames[0], 0, 0, 0, 2, 2); return true; }      // 보스는 멈춘 한 장을 쓰는 화면이 없음(칸이 많아 만들려면 느린 기기에서 오래 걸림)
  const o = dot.alive, W = o.w, H = o.h, at = bytes(o.atlas), v = new Int16Array(bytes(o.vert).buffer), ix = new Uint16Array(bytes(o.idx).buffer), b = new Uint8Array(W * H).fill(255);
  for (const [s, n] of o.rng) for (let i = s; i < s + n; i += 6) { const p = ix[i] * 8, q = ix[i + 3] * 8; for (let y = v[p + 1], ty = v[p + 3]; y < v[q + 1]; y++, ty++) for (let x = v[p], tx = v[p + 2]; x < v[q]; x++, tx++) { const k = at[ty * o.aw + tx]; if (k !== 255 && x >= 0 && y >= 0 && x < W && y < H) b[y * W + x] = k; } }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && b[y * W + x] !== 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = b[y * W + x]; let c = k !== 255 ? o.pal[k] : null; if (!c) for (let dy = -2; dy <= 2 && !c; dy++) for (let dx = Math.abs(dy) - 2; dx <= 2 - Math.abs(dy); dx++) if (on(x + dx, y + dy)) { c = o.pal[0]; break; } if (c) im.data.set([...c, 255], (y * W + x) * 4); }
  g.putImageData(im, 0, 0); const t = scene.textures.addCanvas(dot.sheet, cv); t.setFilter(Phaser.Textures.FilterMode.NEAREST); t._dotReady = true; t.add(dot.sets[Object.keys(dot.sets)[0]].idle.frames[0], 0, 0, 0, W, H); return true;
}
/** 그래픽 칩으로 찍는 그림판 */
class AlivePad {
  constructor(scene, dot) {
    this.e = engine(scene); this.dot = dot; this.light = null;      // light() = 지금 받는 빛(scenes/stageLight.js가 걸어 줌). 찍을 때마다 물어봄
    this.k = -1; this.s = this.px = 1; this.key = 'alive-pad-' + (++seq); const r = this.e.r; this.scene = scene;
    this.density = density();
    const max = rasterScale(dot, 1, this.density);
    this.w = Math.ceil(dot.mw * max); this.h = Math.ceil(dot.mh * max); this.rt = new Phaser.Renderer.WebGL.RenderTarget(r, this.w, this.h, 1, 1, false, false); this.out = { f: this.rt.framebuffer.webGLFramebuffer, w: this.w, h: this.h };
    this.tex = scene.textures.addGLTexture(this.key, this.rt.texture); this.tex.setFilter(this.density === 2 ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST); this.fr = this.tex.add('now', 0, 0, 0, this.w, this.h);
  }
  /** 보여 줄 장을 고름: 다음 화면을 그리기 직전에 찍고, 칸(frame)은 그 장의 크기로 */
  show(name) { const k = this.dot.no[name], r = this.dot.rects[name]; if (k == null || k === this.k) return; this.k = k; this.r = r; this.size(); this.e.wait.add(this); }
  /** 화면에서 원화 한 칸이 몇 화소인지. 찍어 둔 크기와 어긋나면 다시 찍음(걸어서 앞뒤로 갈 때 조금씩 커지고 작아지므로 4%까지는 그대로 둠) */
  fit(px) { this.px = rasterScale(this.dot, Math.max(MIN_PX, Math.min(1, px)), Math.min(this.density, density())); if (this.k >= 0 && Math.abs(this.px / this.s - 1) > .04) this.e.wait.add(this); }
  /** 칸 크기는 늘 원화 칸으로 적어 두고(거리 재기·반사·잔상이 그대로 맞음), 그림판에서 읽을 자리만 찍은 크기에 맞춤 */
  size() { const p = this.dot.alive.pad ?? 0, o = this.tex.source[0]; o.width = this.w / this.s; o.height = this.h / this.s; this.fr.setSize(this.r[2], this.r[3], p, p); }
  paint(g) { if (!this.rt) return; const gl = g.gl, d = g.add(this.dot.alive); if (this.s !== this.px) { this.s = this.px; this.size(); } gl.bindFramebuffer(gl.FRAMEBUFFER, this.out.f); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); g.draw(d, this.k, this.out, 0, 0, this.dot.line, this.s, this.light?.() ?? null); }
  /** 빛이 바뀌었으니 같은 장이라도 다시 찍기 */
  relight() { if (this.k >= 0 && this.rt) this.e.wait.add(this); }
  /** 잔상·흰 그림자가 같은 그림판을 잠깐 더 쓸 수 있어 조금 뒤에 치움 */
  destroy() { const sc = this.scene, kill = () => { if (!this.rt) return; this.e.wait.delete(this); const t = sc.sys?.textures; if (t?.exists(this.key)) t.remove(this.key); const rt = this.rt; this.rt = null; try { rt.destroy(); } catch { /* 이미 치워짐 */ } }; if (this.gone) return; this.gone = true; if (sc.sys?.isActive?.() && sc.time) { sc.time.delayedCall(2500, kill); sc.events.once('shutdown', kill); } else kill(); }
}
/** 셈으로 찍는 그림판: 제 캔버스 하나. 쓰는 법은 AlivePad와 같음.
 * 찍는 일이 다음 장면으로 밀릴 수 있어서(softDesk.js), 크기와 기준점은 바랐을 때가 아니라 정말 찍었을 때 seat로 알림 → 몸이 덜컥 옮겨지지 않게 */
class SoftPad {
  constructor(scene, dot, e) {
    this.lazy = true; this.seat = null; this.e = e; this.dot = dot; this.light = null; this.scene = scene; this.k = -1; this.s = this.px = this.at = 1; this.key = 'alive-pad-' + (++seq); this.low = Infinity; this.want = this.shown = null;
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 1; this.tex = scene.textures.addCanvas(this.key, this.cv); this.tex.setFilter(e.density === 2 ? Phaser.Textures.FilterMode.LINEAR : Phaser.Textures.FilterMode.NEAREST); this.tex._live = true; this.ctx = this.tex.context; this.fr = this.tex.add('now', 0, 0, 0, 1, 1);
  }
  show(name) { const k = this.dot.no[name]; if (k == null || k === this.k) return; this.k = k; this.want = name; this.e.wait.add(this); if (!this.shown) { this.shown = name; this.size(); this.seat?.(name); } }      // 처음에는 찍기 전이라도 크기부터 알려 줌(동작 도감처럼 크기를 재서 맞추는 곳)
  fit(px) { this.at = px; this.px = Math.max(MIN_PX, Math.min(1, px)); if (this.k < 0) return; if (Math.abs(this.e.size(this) / this.s - 1) > .04) this.e.wait.add(this); this.snap(); }
  /** 칸 크기는 원화 칸으로(AlivePad와 같음), 캔버스에서 읽을 자리는 화소로 */
  size() {
    const r = this.dot.rects[this.shown]; if (!r) return; const p = this.dot.alive.pad ?? 0, s = this.s, f = this.fr, o = this.tex.source[0]; if (this.e.r.gl) { o.width = this.cv.width / s; o.height = this.cv.height / s; f.setSize(r[2], r[3], p, p); return; }
    f.setSize(r[2], r[3], 0, 0); f.cutWidth = r[2] * s; f.cutHeight = Math.min(r[3], this.low) * s; f.data.drawImage.x = f.data.drawImage.y = p * s; this.snap();
  }
  /** 화면 화소와 찍은 화소가 거의 같으면 꼭 하나에 하나로 놓음(줄이 빠져 외곽선이 끊기지 않게) */
  snap() { if (!this.e.r.gl) this.tex.source[0].resolution = Math.abs(this.at / this.s - 1) < .045 ? this.at : this.s; }
  paint(e) {
    if (!this.cv) return; const f = e.frame(this), { w, h } = f; if (this.cv.width < w || this.cv.height < h) { this.cv.width = Math.max(this.cv.width, w); this.cv.height = Math.max(this.cv.height, h); }
    e.put(this.ctx, f, this.dot, this.solid); this.shown = this.want; this.size(); if (e.r.gl) this.tex.refresh(); else this.tex._rev = (this.tex._rev ?? 0) + 1;      // _rev = 그림이 바뀐 횟수(canvasPaint.js가 물들인 분신을 새로 만들지 봄)
    this.done = true; this.seat?.(this.shown);
  }
  /** 아래쪽을 땅에 묻기: 위에서 h칸까지만 보임(0 = 다 보임) */
  bury(h) { this.low = h || Infinity; this.size(); }
  /** 한 색으로 칠하기(맞는 순간의 흰빛 · 검은 그림자): 색표만 바꿔 다시 칠함 */
  dye(c) { if (c === this.solid) return; this.solid = c; if (this.k >= 0) this.e.wait.add(this); }
  relight() { /* 스테이지 빛은 그래픽 칩에서만 */ }
  destroy() { const sc = this.scene, kill = () => { if (!this.cv) return; this.e.wait.delete(this); const t = sc.sys?.textures; if (t?.exists(this.key)) t.remove(this.key); this.cv = this.ctx = this.seat = null; }; if (this.gone) return; this.gone = true; if (sc.sys?.isActive?.() && sc.time) { sc.time.delayedCall(2500, kill); sc.events.once('shutdown', kill); } else kill(); }
}
/** 스테이지 빛을 쓸 수 있는가. 쓸 수 있으면 칠하는 코드를 미리 만들어 둠(전투 중에 만들면 느린 기기가 멈칫함) */
export function lightReady(scene) {
  const E0 = engine(scene); if (!E0) return false; if (E0.g.lit) return true; const r = E0.r;
  try { r.pipelines.clear(); E0.g.lightUp(); return true; } catch (e) { console.warn('스테이지 빛', e); return false; } finally { r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null); r.currentFramebuffer = null; uncut(r); r.pipelines.rebind(); }
}
/** 셈으로 찍는 책상의 지금 모습(점검용) */
export const deskNow = () => D;
export function dropAlive(ids) { if (E) for (const id of ids ?? [...E.g.data.keys()]) E.g.drop(id); if (D) D.drop(ids); }
