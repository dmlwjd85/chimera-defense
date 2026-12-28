// 도형 대신 도트(2026-12-28 그래픽 A급): 발밑 고리·방패 거품·퍼지는 고리·흙먼지를 점으로 찍어 둔 그림. 한 번 만들어 두고 색만 물들여 씀.
// DotEllipse는 Phaser의 add.ellipse 자리에 그대로 끼울 수 있음(setStrokeStyle·setFillStyle)
import Phaser from 'phaser';
const PX = 2;
/** 점 그림 한 장: at(x, y) → 0(빈 칸) 또는 [밝기 0~255, 진하기 0~1] */
function stamp(sc, key, w, h, at) {
  if (sc.textures.exists(key)) return key; const t = sc.textures.createCanvas(key, w, h), c = t.getContext(), im = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = at(x, y); if (!q) continue; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = q[0]; im.data[i + 3] = Math.round(q[1] * 255); }
  c.putImageData(im, 0, 0); t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST); return key;
}
/** 타원 안쪽 깊이(1 밖, 0 한가운데)를 돌려주는 함수 */
const oval = (w, h) => (x, y) => Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - h / 2) / (h / 2));
const ringAt = (w, h, fill) => { const e = oval(w, h), inn = (x, y) => x >= 0 && y >= 0 && x < w && y < h && e(x, y) < 1, edge = (x, y) => !inn(x - 1, y) || !inn(x + 1, y) || !inn(x, y - 1) || !inn(x, y + 1); return (x, y) => (!inn(x, y) ? 0 : edge(x, y) ? [255, 1] : [255, fill]); };
/** 방패 거품: 테두리 한 점 + 왼쪽 위 반짝임 + 아래쪽 옅은 빛 */
const bubbleAt = (w, h) => { const r = ringAt(w, h, 0.10), e = oval(w, h); return (x, y) => { const q = r(x, y); if (!q || q[1] === 1) return q; const a = Math.atan2(y - h / 2, x - w / 2), d = e(x, y); return d > 0.80 && d < 0.90 && ((a > -2.75 && a < -2.0) || (a > -1.82 && a < -1.62)) ? [255, 0.95] : d > 0.82 && a > 0.4 && a < 1.7 ? [255, 0.34] : q; }; };

export class DotEllipse extends Phaser.GameObjects.Image {
  constructor(sc, x, y, w, h, kind = 'ring') {
    const nw = Math.max(8, Math.round(w / PX)), nh = Math.max(4, Math.round(h / PX)); super(sc, x, y, stamp(sc, `dot-${kind}-${nw}x${nh}`, nw, nh, kind === 'bubble' ? bubbleAt(nw, nh) : ringAt(nw, nh, 0.26))); sc.add.existing(this);
    this.sa = this.fa = 0; this.k = 1; this.setScale(1); this.setVisible(false);
  }
  /** 다른 곳에서 크기를 1 둘레로 주무르므로 점 크기를 곱해 받음 */
  setScale(x, y = x) { return super.setScale(x * PX, y * PX); }
  get scale() { return this.scaleX / PX; }
  set scale(v) { this.scaleX = this.scaleY = v * PX; }
  setStrokeStyle(w, c, a = 1) { this.sa = a; if (c != null && a > 0) this.setTint(c); return this.show(); }
  setFillStyle(c, a = 1) { this.fa = a; if (c != null && a > 0 && !(this.sa > 0)) this.setTint(c); return this.show(); }
  show() { return this.setVisible(this.sa > 0 || this.fa > 0); }
}
/** 타원 하나: 화면을 비운 전투(5스테이지)에서는 도트로, 다른 곳에서는 예전 그대로 */
export function ellipse(sc, x, y, w, h, fill, alpha, kind = 'ring') {
  if (!sc.hantaHere || !sc.renderer?.gl) return fill == null ? sc.add.ellipse(x, y, w, h) : sc.add.ellipse(x, y, w, h, fill, alpha);
  const o = new DotEllipse(sc, x, y, w, h, kind); if (fill != null) o.setFillStyle(fill, alpha ?? 1); return o;
}

// 퍼지는 고리: 너비 8점부터 160점까지 스무 장. 커지는 동안 점 크기는 그대로고 장만 바뀜
const N = 20, STEP = 8, FLAT = 0.55, WAVE = 'dot-wave';
function waves(sc) {
  if (sc.textures.exists(WAVE)) return; const H = Math.round(N * STEP * FLAT) + 2, W = (N * (N + 1) / 2) * STEP + N * 2, t = sc.textures.createCanvas(WAVE, W, H), c = t.getContext(); c.fillStyle = '#ffffff'; let X = 0;
  for (let i = 1; i <= N; i++) {
    const w = i * STEP, h = Math.max(4, Math.round(w * FLAT)), e = oval(w, h), th = 1 - Math.min(0.5, 4.4 / w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = e(x, y), dy = Math.abs(y + 0.5 - h / 2) / (h / 2); if (d < 1 && d > th - 0.10 * dy * (1 - th)) c.fillRect(X + x, y, 1, 1); }
    t.add(i, 0, X, 0, w, h); X += w + 2;
  }
  t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST);
}
/** size 1 = 너비 256. flat = 바닥에 눕는 정도(1이면 그대로) */
export function dotWave(sc, x, y, tint, size, dur, { depth = 1590, alpha = 0.95, flat = 1 } = {}) {
  waves(sc); const o = sc.add.image(x, y, WAVE, 1).setScale(PX, PX * flat).setDepth(depth).setTint(tint).setAlpha(alpha), q = { k: 0.1 }, top = Math.max(2, size * 256 / PX / STEP), z = Math.max(1, top / N);
  sc.tweens.add({ targets: q, k: 1, duration: dur, ease: 'Cubic.out', onUpdate: () => { if (!o.scene) return; const w = top * q.k / z; o.setFrame(Math.max(1, Math.min(N, Math.round(w)))).setScale(PX * z, PX * z * flat).setAlpha(alpha * Math.ceil((1 - q.k) * 4) / 4); }, onComplete: () => o.destroy() });
}

/** 흙먼지 한 덩이: 뭉게구름 세 겹, 위는 밝고 아래는 그늘 */
export function dotPuff(sc) {
  const L = [[6, 9.5, 5], [12, 6.5, 6.2], [17.5, 10, 4.6]], inn = (x, y) => L.some(([a, b, r]) => Math.hypot(x + 0.5 - a, y + 0.5 - b) < r);
  return stamp(sc, 'dot-puff', 23, 16, (x, y) => (!inn(x, y) ? 0 : !inn(x, y + 1) || !inn(x, y + 2) ? [150, 0.9] : !inn(x, y - 1) || !inn(x - 1, y) ? [255, 1] : [(x * 2 + y * 3) % 7 < 2 && y > 7 ? 190 : 226, 0.95]));
}
