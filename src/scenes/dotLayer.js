// 선으로 그린 이펙트를 도트로(2026-12-28 그래픽 A급): 고리·빗금·별 같은 것은 그래픽 칩이 매끈한 도형으로 그려서 도트 세상에서 혼자 떠 보였음("도형 같다").
// 작은 판(점 하나 = 화면 2)에 한 번 그린 뒤 점 그대로 키워 보여 주면 저절로 도트가 됨. 옅은 것은 세 단계로 끊고, 둘레에는 동물과 같은 외곽선 색을 한 점 두름.
// 그릴 것이 있을 때만 켜고, 이펙트가 있는 네모만 칠함(온 화면을 한 겹 더 칠하지 않게)
import Phaser from 'phaser';
const PX = 2, W = 1280 / PX, H = 720 / PX, NAME = 'DotEdge';
const FRAG = `precision mediump float; uniform sampler2D uMainSampler; varying vec2 outTexCoord;
vec4 g(float x, float y){ return texture2D(uMainSampler, outTexCoord + vec2(x / ${W.toFixed(1)}, y / ${H.toFixed(1)})); }
void main(){ vec4 c = g(0., 0.); float a = floor(c.a * 3. + .6) / 3.; if (a > 0.) { gl_FragColor = vec4(c.rgb / max(c.a, .01) * a, a); return; }
  float n = max(max(g(1., 0.).a, g(-1., 0.).a), max(g(0., 1.).a, g(0., -1.).a)); float o = n > .62 ? .72 : 0.; gl_FragColor = vec4(vec3(.16, .10, .12) * o, o); }`;
class DotEdge extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline { constructor(game) { super({ game, fragShader: FRAG }); } }
export class DotLayer {
  /** g = 원래 화면에 바로 그리던 Graphics. 여기에 맡기면 이 층이 대신 보여 줌 */
  constructor(sc, g) {
    this.g = g; g.setVisible(false).setScale(1 / PX); this.on = false; const P = sc.renderer.pipelines; if (!P.has(NAME)) P.add(NAME, new DotEdge(sc.game));
    this.rt = sc.add.renderTexture(0, 0, W, H).setOrigin(0).setScale(PX).setDepth(g.depth).setVisible(false); this.rt.texture.setFilter(Phaser.Textures.FilterMode.NEAREST); this.rt.setPipeline(NAME);
  }
  /** box = [x0, y0, x1, y1] 이펙트가 있는 자리(게임 좌표). null이면 그릴 것이 없음 */
  flush(box) {
    if (!box) { if (this.on) { this.on = false; this.rt.setVisible(false); } return; } this.on = true; const x0 = Math.max(0, Math.floor(box[0] / PX)), y0 = Math.max(0, Math.floor(box[1] / PX)), x1 = Math.min(W, Math.ceil(box[2] / PX)), y1 = Math.min(H, Math.ceil(box[3] / PX));
    this.rt.clear(); this.rt.draw(this.g, 0, 0); this.rt.setCrop(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)).setVisible(true);
  }
}
