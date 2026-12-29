// 구운 보스 자료의 장마다 "찍는 네모"를 게임의 찍는 셈(AliveSoft)으로 정확히 다시 잼(날개 끝·뿔 끝이 한두 칸 잘려 외곽선이 끊기지 않게).
// 쓰는 법: live.py로 구운 뒤  node tools/dotpaint/boss/rects.mjs en_boss_bat …   (이름을 안 적으면 보스 모두)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { AliveSoft } from '../../../src/rig/alive/AliveSoft.js';
import { CELL_MAX, COLORS } from '../../../src/rig/alive/AliveGL.js';
import { aliveDot } from '../../../src/rig/alive/aliveData.js';
const DIR = new URL('../../../public/data/alive/', import.meta.url), PAD = 5, INK = 2 * COLORS + 1, names = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(DIR).filter((f) => /^en_(boss_|overlord|destroyer|miniboss)/.test(f)).map((f) => f.replace('.json', ''));
for (const n of names) {
  const text = readFileSync(new URL(n + '.json', DIR), 'utf8'), o = JSON.parse(text), b = Buffer.from(o.rect, 'base64'), R = new Int16Array(new Uint8Array(b).buffer), big = R.slice(); let cut = 0, most = 0;
  for (let k = 0; k < o.nf; k++) { const e = Math.max(0, Math.min(70, CELL_MAX - Math.max(R[k * 4 + 2], R[k * 4 + 3]) >> 1)); big[k * 4] -= e; big[k * 4 + 1] -= e; big[k * 4 + 2] += 2 * e; big[k * 4 + 3] += 2 * e; }
  const q = { ...o, rect: Buffer.from(big.buffer).toString('base64') }; aliveDot(q, 'adult'); const g = new AliveSoft(2), d = g.add(q);
  for (let k = 0; k < o.nf; k++) {
    const { w, h, a } = g.draw(d, k, 1); let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = a[y * w + x]; if (!v || v === INK) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    if (x1 < 0) continue; const r = [big[k * 4] + x0 - PAD, big[k * 4 + 1] + y0 - PAD, x1 - x0 + 1 + 2 * PAD, y1 - y0 + 1 + 2 * PAD], lose = Math.max(R[k * 4] - r[0] - PAD + 1, R[k * 4 + 1] - r[1] - PAD + 1, r[0] + r[2] - R[k * 4] - R[k * 4 + 2] - PAD + 1, r[1] + r[3] - R[k * 4 + 1] - R[k * 4 + 3] - PAD + 1);
    if (lose > 0) { cut++; most = Math.max(most, lose); } R.set(r, k * 4);
  }
  writeFileSync(new URL(n + '.json', DIR), text.replace(o.rect, Buffer.from(R.buffer).toString('base64'))); console.log(n, '장', o.nf, '잘리던 장', cut, '가장 많이 잘린 칸', most);
}
