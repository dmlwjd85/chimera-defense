// 보스 값 자동 찾기(난이도 상향 2026-11-29). hard-sim.mjs --cache 로 저장한 '보스 직전 상태'를 읽어 보스전만 반복.
//  node tools/hard-tune.mjs --cache=폴더 --runs=48 --stage=forest-1 [--goal=50] [--hardGoal=30] [--set=...]
//  1) hpMult(×f)·atkMult(×√f)를 맞춘 덱 보통 승률이 goal%에 가깝게 반으로 나눠 찾기
//  2) hardHp를 맞춘 덱 하드 승률이 hardGoal%에 가깝게 찾기
//  --hpPow=1 --atkPow=0.5 : f를 체력·공격에 나눠 거는 지수 · --gap=1 : 상성 차이 좁히기(0~1) · --quick : 보통만
//  결과: 찾은 값과 그때 네 난이도 × 두 덱 승률(한 줄 JSON)
import { existsSync, readFileSync } from 'node:fs';
import { deserialize } from 'node:v8';
import { dataWith, fightFrom } from './hard-sim.mjs';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const D = dataWith(arg('set', ''));
const stage = arg('stage'), runs = arg('runs', '48'), dir = arg('cache');
const boss = D.stageById[stage].boss, R = D.raid.bosses[boss];
const load = (dk) => { const f = `${dir}/${stage}.${dk}.${runs}.bin`; if (!existsSync(f)) throw new Error('캐시 없음 ' + f); return deserialize(readFileSync(f)); };
const snaps = { good: load('good'), bad: load('bad') };
const base = { hpMult: R.hpMult ?? 1, atkMult: R.atkMult ?? 1, hardHp: R.hardHp ?? 1 };
const rate = (dk, tier) => { let w = 0; snaps[dk].forEach((s, i) => { w += fightFrom(s, D, 1000 + i * 31, tier) ? 1 : 0; }); return Math.round((w / snaps[dk].length) * 100); };
const hpPow = +arg('hpPow', 1), atkPow = +arg('atkPow', 0.5), gap = +arg('gap', 1);
// gap < 1 : 상성 차이(약점 weakX·강한 속성 resistX)를 1 쪽으로 좁힘 — 안 맞춘 덱이 너무 낮을 때
if (gap !== 1) { if (R.weakX) R.weakX = +(1 + (R.weakX - 1) * gap).toFixed(2); if (R.resist) R.resistX = +(1 - (1 - (R.resistX ?? 0.6)) * gap).toFixed(2); }
const setF = (f) => { R.hpMult = +(base.hpMult * f ** hpPow).toFixed(3); R.atkMult = +(base.atkMult * f ** atkPow).toFixed(3); };
const goal = +arg('goal', 50), hardGoal = +arg('hardGoal', 30);
const fixedF = arg('f', null);
let lo = 0.8, hi = +arg('maxF', 8), f = fixedF ? +fixedF : 1, best = null;
if (!fixedF) {
  for (let it = 0; it < 7; it++) {
    f = Math.sqrt(lo * hi); setF(f); const r = rate('good', 'normal');
    if (!best || Math.abs(r - goal) < Math.abs(best.r - goal)) best = { f, r };
    if (Math.abs(r - goal) <= 3) break;
    if (r > goal) lo = f; else hi = f;
  }
  f = best.f;
}
setF(f);
let hh = base.hardHp;
const fixedH = arg('hardHp', null), quick = process.argv.includes('--quick');
if (fixedH || quick) hh = fixedH ? +fixedH : base.hardHp;
else {
  let l = 0.8, h = 3.5, bh = null;
  for (let it = 0; it < 6; it++) {
    const x = (l + h) / 2; R.hardHp = +x.toFixed(2); const r = rate('good', 'hard');
    if (!bh || Math.abs(r - hardGoal) < Math.abs(bh.r - hardGoal)) bh = { x: R.hardHp, r };
    if (Math.abs(r - hardGoal) <= 3) break;
    if (r > hardGoal) l = x; else h = x;
  }
  hh = bh.x;
}
R.hardHp = hh;
const out = { stage, boss, hpPow, atkPow, gap, f: +f.toFixed(3), hpMult: R.hpMult, atkMult: R.atkMult, hardHp: R.hardHp, weakX: R.weakX, resistX: R.resistX, n: [snaps.good.length, snaps.bad.length] };
for (const t of quick ? ['normal'] : ['normal', 'hard', 'hardcore', 'god']) for (const dk of ['good', 'bad']) out[`${t}.${dk}`] = rate(dk, t);
console.log(JSON.stringify(out));
