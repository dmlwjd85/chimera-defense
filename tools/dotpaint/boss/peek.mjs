// 덧칠 검수: 팔·머리가 움직일 때 드러나는 덧칠이 많은 장을 찾거나(기본), 그 장을 그림으로 뽑음(아랫줄은 덧칠한 자리를 분홍으로).
// 먼저 마스크를 함께 굽기:  MASK=/tmp/mask python3 tools/dotpaint/boss/live.py bat
//   node tools/dotpaint/boss/peek.mjs en_boss_bat /tmp/mask                      → 동작마다 가장 많이 드러나는 장(윤곽에 닿은 칸, 몸에서 차지하는 %)
//   node tools/dotpaint/boss/peek.mjs en_boss_bat /tmp/mask /tmp/out claw:10 run:0 → /tmp/out/claw_10.rgba … (너비×높이는 이름 끝에)
import fs from 'node:fs';
import { AliveSoft } from '../../../src/rig/alive/AliveSoft.js';
import { aliveDot } from '../../../src/rig/alive/aliveData.js';
import { COLORS } from '../../../src/rig/alive/AliveGL.js';
const [id, maskDir, out, ...want] = process.argv.slice(2), root = new URL('../../../public/data/alive/', import.meta.url);
const o = JSON.parse(fs.readFileSync(new URL(`${id}.json`, root))), mask = fs.readFileSync(`${maskDir}/mask_${id}.bin`); aliveDot(o, 'adult');
const PINK = 63, LINE = 2 * COLORS + 1, soft = new AliveSoft(2), plain = soft.add(o), marked = soft.add({ ...o, id: `${id}~`, _dot: null });
if (mask.length !== marked.atlas.length) throw new Error('마스크와 그림판의 크기가 다름: MASK를 켜고 같은 자료를 다시 구울 것');
marked.atlas = Uint8Array.from(marked.atlas, (v, i) => (mask[i] && v !== 255 ? PINK : v));
if (!out) {
  const rows = [];
  for (const [m, c] of Object.entries(o.clips)) for (let i = 0; i < c.n; i++) {
    const { w, h, a } = soft.draw(marked, c.f + i, .5); let edge = 0, area = 0, body = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1, p = y * w + 1; x < w - 1; x++, p++) { const q = a[p]; if (!q || q === LINE) continue; body++; if (q !== PINK + 1 && q !== PINK + 1 + COLORS) continue; area++; if ([a[p - 1], a[p + 1], a[p - w], a[p + w]].some((v) => !v || v === LINE)) edge++; }
    rows.push({ m, i, edge, pc: +(100 * area / Math.max(1, body)).toFixed(1) });
  }
  const best = (k) => { const seen = new Set(); return [...rows].sort((a, b) => b[k] - a[k]).filter((r) => !seen.has(r.m) && seen.add(r.m)).slice(0, 8).map((r) => `${r.m}:${r.i}(${r[k]})`).join(' '); };
  console.log(id, '\n  윤곽에 닿은 칸', best('edge'), '\n  몸에서 차지하는 %', best('pc'));
} else {
  fs.mkdirSync(out, { recursive: true }); const t = AliveSoft.table(plain), p = t.slice(); p[PINK + 1] = 0xffff30ff; p[PINK + 1 + COLORS] = 0xffc020c0;
  for (const q of want) { const [m, i] = q.split(':'), k = o.clips[m].f + +i, a = soft.draw(plain, k, 1), b = soft.draw(marked, k, 1), px = new Uint32Array(a.w * a.h * 2); AliveSoft.color(a, t, px); AliveSoft.color(b, p, px.subarray(a.w * a.h)); const f = `${out}/${m}_${i}_${a.w}x${a.h * 2}.rgba`; fs.writeFileSync(f, Buffer.from(px.buffer)); console.log(f); }
}
