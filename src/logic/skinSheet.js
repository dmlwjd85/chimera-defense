// 동작 시트 한 장을 통째로 다시 칠해 새 시트로 묶는다. 순수 코드: 화면 뒤 일꾼(scenes/skinWorker.js)·일꾼이 안 될 때의 화면 쪽·시험이 함께 쓴다.
import { SPIRIT_PARTS, autoParts, skinKit, settleFill, paintFrame, rgbOf } from './skinPaint.js';

export const PAD = 3;   // 전설 스킨의 빛무리가 들어갈 둘레

/** 잘라 묶은 장들을 가로 줄로 다시 놓기: { w, h, rects }. 한 장은 원래보다 사방 PAD만큼 크다 */
export function layoutFrames(rects, gap = 1) {
  const list = Object.entries(rects).map(([name, r]) => ({ name, r, w: r[2] + PAD * 2, h: r[3] + PAD * 2 })).sort((a, b) => b.h - a.h || b.w - a.w || (a.name < b.name ? -1 : 1));
  const area = list.reduce((s, f) => s + (f.w + gap) * (f.h + gap), 0), widest = Math.max(1, ...list.map((f) => f.w));
  const W = Math.min(2048, Math.max(widest, Math.ceil(Math.sqrt(area) * 1.05)));
  const out = {}; let x = 0, y = 0, row = 0;
  for (const f of list) {
    if (x + f.w > W) { x = 0; y += row + gap; row = 0; }
    out[f.name] = [x, y, f.w, f.h, f.r[4] - PAD, f.r[5] - PAD];
    x += f.w + gap; row = Math.max(row, f.h);
  }
  return { w: W, h: y + row, rects: out };
}

const cut = (px, W, r) => { const o = new Uint8ClampedArray(r[2] * r[3] * 4); for (let y = 0; y < r[3]; y++) { const a = ((r[1] + y) * W + r[0]) * 4; o.set(px.subarray(a, a + r[2] * 4), y * r[2] * 4); } return o; };

/** 이 시트에 이 스킨을 칠할 준비. species = 'fox_spirit' · 'auto_ant_bear' …, frames = 색 수를 셀 첫 장 이름 */
export function sheetKit({ species, palette, rects, px, W, look, first }) {
  const hand = species.endsWith('_spirit') ? SPIRIT_PARTS[species.replace('_spirit', '')] : null;
  if (hand) return skinKit(palette, hand, look);
  const n = new Map(), f = cut(px, W, rects[first] ?? Object.values(rects)[0]);
  for (let i = 0; i < f.length; i += 4) if (f[i + 3]) { const k = (f[i] << 16) | (f[i + 1] << 8) | f[i + 2]; n.set(k, (n.get(k) ?? 0) + 1); }
  const kit = skinKit(palette, autoParts(palette, (h) => { const [r, g, b] = rgbOf(h); return n.get((r << 16) | (g << 8) | b) ?? 0; }), look);
  const all = Object.values(rects), step = Math.ceil(all.length / 6);
  return settleFill(kit, all.filter((_, i) => i % step === 0).map((r) => [cut(px, W, r), r[2], r[3]]));
}

/** 장마다 한 번씩 쉬어 갈 수 있는 칠하기(yield = 끝난 몫 0~1). 마지막 값 = { data, w, h, rects } */
export function* paintSheet(job) {
  const px = job.px instanceof Uint8ClampedArray ? job.px : new Uint8ClampedArray(job.px), at = layoutFrames(job.rects), kit = sheetKit({ ...job, px });
  const data = new Uint8ClampedArray(at.w * at.h * 4), names = Object.keys(job.rects);
  yield 0;
  for (let i = 0; i < names.length; i++) {
    const r = job.rects[names[i]], q = at.rects[names[i]];
    const f = paintFrame(cut(px, job.W, r), r[2], r[3], kit, Math.round(r[4]), Math.round(r[5]), PAD);
    for (let y = 0; y < q[3]; y++) data.set(f.subarray(y * q[2] * 4, (y + 1) * q[2] * 4), ((q[1] + y) * at.w + q[0]) * 4);
    yield (i + 1) / names.length;
  }
  return { data, w: at.w, h: at.h, rects: at.rects };
}
/** 멈추지 않고 끝까지 */
export function paintAll(job) { const g = paintSheet(job); let r; do r = g.next(); while (!r.done); return r.value; }
/** 몇 장만 골라 칠하기(상점 그림) */
export const paintSome = (job, names) => { const rects = Object.fromEntries(names.filter((n) => job.rects[n]).map((n) => [n, job.rects[n]])); const kit = sheetKit(job); return Object.fromEntries(Object.entries(rects).map(([n, r]) => [n, { data: paintFrame(cut(job.px, job.W, r), r[2], r[3], kit, Math.round(r[4]), Math.round(r[5]), PAD), w: r[2] + PAD * 2, h: r[3] + PAD * 2 }])); };
