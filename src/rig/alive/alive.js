// 살아 있는 도트를 Phaser 화면에 얹는 쪽. 캐릭터마다 제 크기만큼의 그림판(텍스처)을 하나씩 갖고, 보여 줄 장이 바뀔 때만 다시 찍음.
// 전투 코드는 예전 도트와 똑같이 다룸: aliveDot()이 만들어 주는 값이 dotData.js의 dot.json과 같은 모양.
import Phaser from 'phaser';
import { AliveGL } from './AliveGL.js';
import { aliveDot, bytes } from './aliveData.js';
export { aliveDot };
let E = null, dead = false, seq = 0;
const MIN_PX = .3;      // 아주 작게 보일 때도 이보다 더 줄여 찍지는 않음
/** 그림판에 찍느라 좁혀 둔 '자르기 네모'를 화면 전체로 되돌림. Phaser는 작은 화면을 가진 카메라가 하나도 없다고 셀 때 이걸 안 되돌려서, 화면 왼쪽 아래만 그려지는 일이 있었음(2026-12-25) */
const uncut = (r) => r.gl.scissor(0, r.drawingBufferHeight - r.height, r.width, r.height);
/** 그래픽 칩을 쓸 수 있으면 그리는 기계(게임에 하나). 못 쓰면 null → 예전 도트 그림으로 */
function engine(scene) {
  const r = scene.sys?.game?.renderer; if (dead || !r?.gl) return null; if (E?.r === r) return E;
  try {
    r.pipelines.clear(); const g = new AliveGL(r.gl); r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null); uncut(r); r.pipelines.rebind(); E = { r, g, wait: new Set() };
    const run = () => { if (!E?.wait.size) return; r.pipelines.clear(); let fresh = 0; for (const v of [...E.wait]) { if (!E.g.data.has(v.dot.alive.id) && ++fresh > 2) continue; E.wait.delete(v); try { v.paint(E.g); } catch (e) { if (!E.bad) console.error('alive 그리기', v.dot.alive.id, e); E.bad = (E.bad ?? 0) + 1; } }      // 한 마리에서 오류가 나도 화면 전체가 멈추지 않게 · 처음 나오는 종은 한 장면에 둘까지만 올림(한꺼번에 올리면 멈칫)
      r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null); r.currentFramebuffer = null; uncut(r); r.pipelines.rebind(); };
    r.on(Phaser.Renderer.Events.PRE_RENDER_CLEAR, run); r.on(Phaser.Renderer.Events.LOSE_WEBGL ?? 'losewebgl', () => { r.off(Phaser.Renderer.Events.PRE_RENDER_CLEAR, run); E = null; dead = true; });
    return E;
  } catch (e) { console.warn('alive', e); dead = true; try { r.pipelines.rebind(); } catch { /* */ } return null; }
}
export const aliveOn = (scene) => { try { if (new URLSearchParams(location.search).get('alive') === '0') return false; } catch { /* */ } return !!engine(scene); };
/** 가만히 선 그림 한 장(초상화용): 부위 그림을 제자리에 겹쳐 캔버스로 */
export function aliveStill(scene, dot) {
  if (scene.textures.exists(dot.sheet)) return true; const o = dot.alive, W = o.w, H = o.h, at = bytes(o.atlas), v = new Int16Array(bytes(o.vert).buffer), ix = new Uint16Array(bytes(o.idx).buffer), b = new Uint8Array(W * H).fill(255);
  for (const [s, n] of o.rng) for (let i = s; i < s + n; i += 6) { const p = ix[i] * 8, q = ix[i + 3] * 8; for (let y = v[p + 1], ty = v[p + 3]; y < v[q + 1]; y++, ty++) for (let x = v[p], tx = v[p + 2]; x < v[q]; x++, tx++) { const k = at[ty * o.aw + tx]; if (k !== 255 && x >= 0 && y >= 0 && x < W && y < H) b[y * W + x] = k; } }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H), on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && b[y * W + x] !== 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = b[y * W + x]; let c = k !== 255 ? o.pal[k] : null; if (!c) for (let dy = -2; dy <= 2 && !c; dy++) for (let dx = Math.abs(dy) - 2; dx <= 2 - Math.abs(dy); dx++) if (on(x + dx, y + dy)) { c = o.pal[0]; break; } if (c) im.data.set([...c, 255], (y * W + x) * 4); }
  g.putImageData(im, 0, 0); const t = scene.textures.addCanvas(dot.sheet, cv); t.setFilter(Phaser.Textures.FilterMode.NEAREST); t._dotReady = true; t.add(dot.sets[Object.keys(dot.sets)[0]].idle.frames[0], 0, 0, 0, W, H); return true;
}
/** 캐릭터 하나의 그림판 */
export class AlivePad {
  constructor(scene, dot) {
    this.e = engine(scene); this.dot = dot; this.light = null;      // light() = 지금 받는 빛(scenes/stageLight.js가 걸어 줌). 찍을 때마다 물어봄
    this.k = -1; this.s = this.px = 1; this.key = 'alive-pad-' + (++seq); const r = this.e.r; this.scene = scene;
    this.w = dot.mw; this.h = dot.mh; this.rt = new Phaser.Renderer.WebGL.RenderTarget(r, this.w, this.h, 1, 1, false, false); this.out = { f: this.rt.framebuffer.webGLFramebuffer, w: this.w, h: this.h };
    this.tex = scene.textures.addGLTexture(this.key, this.rt.texture); this.tex.setFilter(Phaser.Textures.FilterMode.NEAREST); this.fr = this.tex.add('now', 0, 0, 0, this.w, this.h);
  }
  /** 보여 줄 장을 고름: 다음 화면을 그리기 직전에 찍고, 칸(frame)은 그 장의 크기로 */
  show(name) { const k = this.dot.no[name], r = this.dot.rects[name]; if (k == null || k === this.k) return; this.k = k; this.r = r; this.size(); this.e.wait.add(this); }
  /** 화면에서 원화 한 칸이 몇 화소인지. 찍어 둔 크기와 어긋나면 다시 찍음(걸어서 앞뒤로 갈 때 조금씩 커지고 작아지므로 4%까지는 그대로 둠) */
  fit(px) { this.px = Math.max(MIN_PX, Math.min(1, px)); if (this.k >= 0 && Math.abs(this.px / this.s - 1) > .04) this.e.wait.add(this); }
  /** 칸 크기는 늘 원화 칸으로 적어 두고(거리 재기·반사·잔상이 그대로 맞음), 그림판에서 읽을 자리만 찍은 크기에 맞춤 */
  size() { const p = this.dot.alive.pad ?? 0, o = this.tex.source[0]; o.width = this.w / this.s; o.height = this.h / this.s; this.fr.setSize(this.r[2], this.r[3], p, p); }
  paint(g) { if (!this.rt) return; const gl = g.gl, d = g.add(this.dot.alive); if (this.s !== this.px) { this.s = this.px; this.size(); } gl.bindFramebuffer(gl.FRAMEBUFFER, this.out.f); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); g.draw(d, this.k, this.out, 0, 0, this.dot.line, this.s, this.light?.() ?? null); }
  /** 빛이 바뀌었으니 같은 장이라도 다시 찍기 */
  relight() { if (this.k >= 0 && this.rt) this.e.wait.add(this); }
  /** 잔상·흰 그림자가 같은 그림판을 잠깐 더 쓸 수 있어 조금 뒤에 치움 */
  destroy() { const sc = this.scene, kill = () => { if (!this.rt) return; this.e.wait.delete(this); const t = sc.sys?.textures; if (t?.exists(this.key)) t.remove(this.key); const rt = this.rt; this.rt = null; try { rt.destroy(); } catch { /* 이미 치워짐 */ } }; if (this.gone) return; this.gone = true; if (sc.sys?.isActive?.() && sc.time) { sc.time.delayedCall(2500, kill); sc.events.once('shutdown', kill); } else kill(); }
}
/** 스테이지 빛을 쓸 수 있는가. 쓸 수 있으면 칠하는 코드를 미리 만들어 둠(전투 중에 만들면 느린 기기가 멈칫함) */
export function lightReady(scene) {
  const E0 = engine(scene); if (!E0) return false; if (E0.g.lit) return true; const r = E0.r;
  try { r.pipelines.clear(); E0.g.lightUp(); return true; } catch (e) { console.warn('스테이지 빛', e); return false; } finally { r.gl.bindFramebuffer(r.gl.FRAMEBUFFER, null); r.currentFramebuffer = null; uncut(r); r.pipelines.rebind(); }
}
export function dropAlive(ids) { if (!E) return; for (const id of ids ?? [...E.g.data.keys()]) E.g.drop(id); }
