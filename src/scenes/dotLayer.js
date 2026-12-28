// 선으로 그린 이펙트를 도트로(2026-12-28 그래픽 A급): 고리·빗금·별 같은 것은 그래픽 칩이 매끈한 도형으로 그려서 도트 세상에서 혼자 떠 보였음("도형 같다").
// 작은 판(점 하나 = 화면 2)에 한 번 그린 뒤 점 그대로 키워 보여 주면 저절로 도트가 됨. 옅은 것은 세 단계로 끊고, 둘레에는 동물과 같은 외곽선 색을 한 점 두름.
// 그릴 것이 있을 때만 켜고, 이펙트가 있는 네모만 칠함(온 화면을 한 겹 더 칠하지 않게). 기기가 버거워하면(화면 관리 1단계부터) 예전처럼 바로 그림
import Phaser from 'phaser';
const PX = 2, W = 1280 / PX, H = 720 / PX, NAME = 'DotEdge';
const FRAG = `precision mediump float; uniform sampler2D uMainSampler; varying vec2 outTexCoord;
vec4 g(float x, float y){ return texture2D(uMainSampler, outTexCoord + vec2(x / ${W.toFixed(1)}, y / ${H.toFixed(1)})); }
void main(){ vec4 c = g(0., 0.); float a = floor(c.a * 3. + .6) / 3.; if (a > 0.) { gl_FragColor = vec4(c.rgb / max(c.a, .01) * a, a); return; }
  float n = max(max(g(1., 0.).a, g(-1., 0.).a), max(g(0., 1.).a, g(0., -1.).a)); float o = n > .62 ? .72 : 0.; gl_FragColor = vec4(vec3(.16, .10, .12) * o, o); }`;
class DotEdge extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline { constructor(game) { super({ game, fragShader: FRAG }); } }
export const dotLayerOk = (sc) => !!sc.renderer?.gl && !globalThis.__light;
export class DotLayer {
  constructor(sc, depth) {
    this.sc = sc; this.gs = new Map(); this.on = false; this.near = false; const P = sc.renderer.pipelines; if (!P.has(NAME)) P.add(NAME, new DotEdge(sc.game));
    this.rt = sc.add.renderTexture(0, 0, W, H).setOrigin(0).setScale(PX).setDepth(depth).setVisible(false); this.rt.texture.setFilter(Phaser.Textures.FilterMode.NEAREST); this.rt.setPipeline(NAME); this.rt.texture.camera.setOrigin(0, 0).setZoom(1 / PX);
  }
  /** g = 화면에 바로 그리던 Graphics. 맡기면 이 층이 대신 보여 줌(그리는 쪽 코드는 그대로). r = 제자리에서 퍼지는 거리, null이면 flush의 box가 챙김 */
  add(g, r = null) { if (g.inkLayer && g.inkLayer !== this) g.inkLayer.gs.delete(g); g.inkLayer = this; this.gs.set(g, r); this.hush(g, !this.near); return g; }
  hush(g, on) { const id = this.sc.cameras.main.id; if (on) g.cameraFilter |= id; else g.cameraFilter &= ~id; }
  /** 버거울 때는 예전처럼 바로 */
  direct(on) { if (on === this.near) return; this.near = on; for (const g of this.gs.keys()) if (g.scene) this.hush(g, !on); if (on) this.hide(); }
  hide() { if (this.on) { this.on = false; this.rt.setVisible(false); } }
  /** box = [x0, y0, x1, y1] 늘 있는 이펙트가 차지하는 자리(게임 좌표) */
  flush(box) {
    this.direct((this.sc.stageLoad?.tier ?? 0) > 0 || !!globalThis.__light); if (this.near) return; const L = [], b = box ? [...box] : [1e9, 1e9, -1e9, -1e9];
    for (const [g, r] of this.gs) {
      if (!g.scene) { this.gs.delete(g); continue; } if (!g.visible || !(g.alpha > 0) || !g.commandBuffer.length) continue; if (r == null) { if (box) L.push(g); continue; } L.push(g);
      const q = g.x || g.y ? [g.x - r, g.y - r, g.x + r, g.y + r] : [0, 0, 1280, 720]; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]);
    }
    if (!L.length) return this.hide(); this.on = true; L.sort((p, q) => p.depth - q.depth);
    const x0 = Math.max(0, Math.floor(b[0] / PX)), y0 = Math.max(0, Math.floor(b[1] / PX)), x1 = Math.min(W, Math.ceil(b[2] / PX)), y1 = Math.min(H, Math.ceil(b[3] / PX));
    this.rt.clear(); this.rt.draw(L); this.rt.setCrop(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).setVisible(true);
  }
}
