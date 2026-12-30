// 스테이지 난이도 맞추기(2026-12-30): 새로 시작해 차례로 올라온 사람들로, 첫 도전 성공률이 목표에 오는 적 체력(stageScale)과 보스 체력(pressure.bossHp)을 찾음.
//  첫 도전 목표(처음 하는 아이, 보통): 1스테이지 55·80%, 2스테이지 40·62%, 3스테이지 35·55%, 그 뒤 32·52%, 끝 두 스테이지 조금 낮게
//  node tools/climb-tune.mjs [--people=10] [--skills=child,mid] [--want=0.3,0.5] [--reach=0.65,0.85] [--stages=…] [--out=폴더] [--f=0.82,1.08] [--b=0.7,1,1.35]
//  ① 보스 앞까지 가 본 뒤 그 자리를 찍어 두고 ② 보스만 여러 체력으로 다시 쳐서(빠름) ③ 목표에 가장 가까운 값을 고르고 ④ 그 값으로 깰 때까지 도전시켜 다음 스테이지로 보냄(자란 만큼 들고)
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as M from '../src/logic/meta.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import { makeRng } from '../src/logic/rng.js';
import { SKILL, playRun, growUp } from './climb-sim.mjs';
import { flagOf } from '../src/logic/climb.js';
import * as G from '../src/logic/gauntlet.js';
import { dataWith } from './hard-sim.mjs';

const argv = process.argv.slice(2), arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, nums = (t) => t.split(',').map(Number);
const out = arg('out', '/tmp/climb-tune'), file = (sk, i) => `${out}/${sk}-${i}.json`;
function put(D, tune) { for (const [id, t] of Object.entries(tune)) { D.config.gauntlet.stageScale[id] = t.s; D.config.gauntlet.pressure.bossHp[id] = t.b; } }
const load = (sk, i) => (existsSync(file(sk, i)) ? JSON.parse(readFileSync(file(sk, i), 'utf8')) : { ...M.defaultSave(), tutorialDone: true });

/** 한 사람이 한 스테이지를 여러 세기로: 보스 앞까지 → 보스만 여러 체력으로 */
function probe(D, id, sk, i, F, B) {
  const base = D.config.gauntlet.stageScale[id], bh = D.config.gauntlet.pressure.bossHp[id], K = SKILL[sk], res = [];
  for (const f of F) {
    D.config.gauntlet.stageScale[id] = base * f; D.config.gauntlet.pressure.bossHp[id] = bh; const save = load(sk, i), o = M.battleOptions(save, D, id); o.pouch = save.pouch ?? 0; const rng = makeRng(i * 977 + 13 + Math.round(f * 1000)); let snap = null;
    const s = playRun(D, id, Math.floor(rng() * 1e9), o, K, rng, { atBoss: (st) => { snap = snapshotRun(st); return false; } }); if (!snap) { res.push({ f, reach: false, enc: s.enc, win: B.map(() => 0) }); continue; }
    const win = B.map((b) => { D.config.gauntlet.stageScale[id] = base * f; D.config.gauntlet.pressure.bossHp[id] = bh * b; let n = 0; for (let k = 0; k < 3; k++) { const st = restoreRun(snap, D), r2 = makeRng(i * 31 + k * 7 + 5); for (let q = 0; q < k * 3; q++) st.rng(); n += playRun(D, id, 0, {}, K, r2, {}, null, st).result === 'clear' ? 1 / 3 : 0; } return n; }); res.push({ f, reach: true, enc: s.enc, win });
  }
  D.config.gauntlet.stageScale[id] = base; D.config.gauntlet.pressure.bossHp[id] = bh; return res;
}
/** 고른 세기로 깰 때까지(8번) → 자란 기록을 남김 */
function climb(D, id, sk, i, tries = 8) {
  const save = load(sk, i), K = SKILL[sk], rng = makeRng(i * 977 + 13 + D.stages.findIndex((s) => s.id === id) * 101), log = []; let ok = false;
  for (let t = 0; t < tries && !ok; t++) { const o = M.battleOptions(save, D, id); o.pouch = save.pouch ?? 0; save.pouch = 0; const back = flagOf(save, id, 'normal') ? G.resumeFlag(save, D) : null, s = playRun(D, id, Math.floor(rng() * 1e9), o, K, rng, {}, save, back); ok = s.result === 'clear'; log.push({ enc: s.enc, win: ok, n: s.fightsNow }); M.settleRun(save, s, D); growUp(save, D, rng); }
  if (!ok) save.stages[id] = { ...(save.stages[id] ?? {}), cleared: true, stars: 1 }; writeFileSync(file(sk, i), JSON.stringify(save)); return log;
}
if (arg('job')) { const j = JSON.parse(arg('job')), D = dataWith(''); put(D, j.tune); console.log(JSON.stringify(j.kind === 'probe' ? probe(D, j.id, j.sk, j.i, j.F, j.B) : climb(D, j.id, j.sk, j.i))); process.exit(0); }

const run = async (jobs) => { const Q = jobs.map((j, k) => [j, k]), R = []; await Promise.all(Array.from({ length: +arg('jobs', cpus().length) }, async () => { while (Q.length) { const [j, k] = Q.shift(); R[k] = await new Promise((ok, no) => { let o = ''; const p = spawn(process.execPath, [fileURLToPath(import.meta.url), `--job=${JSON.stringify(j)}`, `--out=${out}`], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => (o += d)); p.on('close', (c) => (c ? no(new Error('끝남 ' + c)) : ok(JSON.parse(o)))); }); } })); return R; };
const lerp = (X, Y, x) => { if (x <= X[0]) return Y[0] + (X.length > 1 ? (Y[1] - Y[0]) / (X[1] - X[0]) * (x - X[0]) : 0); for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); const n = X.length; return n > 1 ? Y[n - 1] + (Y[n - 1] - Y[n - 2]) / (X[n - 1] - X[n - 2]) * (x - X[n - 1]) : Y[0]; };
const D0 = dataWith(''), ids = D0.stages.map((s) => s.id).filter((x) => x !== 'arena'), want = arg('stages', ids.join(',')).split(','), skills = arg('skills', 'child,mid').split(','), WANT = { 'forest-1': [0.55, 0.8], 'forest-2': [0.4, 0.62], 'forest-3': [0.35, 0.55], 'stage-12': [0.27, 0.47], 'stage-13': [0.25, 0.42] }, goalOf = (id) => (arg('want') ? nums(arg('want')) : WANT[id] ?? [0.32, 0.52]), reach = nums(arg('reach', '0.75,0.9')), N = +arg('people', 10), F = nums(arg('f', '0.8,1.1')), B = nums(arg('b', '0.65,1,1.45')), tune = existsSync(`${out}/tune.json`) ? JSON.parse(readFileSync(`${out}/tune.json`, 'utf8')) : {};
if (argv.length || !arg('job')) mkdirSync(out, { recursive: true });
for (const id of want) {
  const goal = goalOf(id), t0 = Date.now(), people = skills.flatMap((sk) => Array.from({ length: N }, (_, i) => ({ sk, i: i + 1 }))), base = { s: tune[id]?.s ?? D0.config.gauntlet.stageScale[id], b: tune[id]?.b ?? D0.config.gauntlet.pressure.bossHp[id] ?? D0.config.gauntlet.pressure.defaultBossHp }; tune[id] = base;
  const R = await run(people.map((p) => ({ kind: 'probe', id, ...p, F, B, tune }))), rate = (sk, fi, fn) => { const L = R.filter((_, k) => people[k].sk === sk); return L.reduce((a, r) => a + fn(r[fi]), 0) / L.length; };
  // 목표에 가장 가까운 (f, b): 보스 앞까지 가는 비율과 깨는 비율을 함께 봄
  let best = null; for (let f = F[0] * 0.8; f <= F.at(-1) * 1.2; f += 0.01) for (let b = B[0] * 0.85; b <= B.at(-1) * 1.15; b += 0.02) { let e = 0; skills.forEach((sk, q) => { const re = Math.max(0, Math.min(1, lerp(F, F.map((_, fi) => rate(sk, fi, (r) => (r.reach ? 1 : 0))), f))), w = Math.max(0, Math.min(re, lerp(F, F.map((_, fi) => lerp(B, B.map((__, bi) => rate(sk, fi, (r) => r.win[bi])), b)), f))); e += (w - goal[q]) ** 2 * 3 + (re - reach[q]) ** 2; }); e += 0.02 * Math.log(f) ** 2 + 0.01 * Math.log(b) ** 2; if (!best || e < best.e) best = { e, f, b }; }
  const show = skills.map((sk) => `${sk} ${F.map((f, fi) => `[적×${f} 보스앞 ${Math.round(100 * rate(sk, fi, (r) => (r.reach ? 1 : 0)))}% → ${B.map((b, bi) => `×${b}:${Math.round(100 * rate(sk, fi, (r) => r.win[bi]))}`).join(' ')}]`).join(' ')}`).join(' | ');
  tune[id] = { s: +(base.s * best.f).toFixed(3), b: +(base.b * best.b).toFixed(3) }; writeFileSync(`${out}/tune.json`, JSON.stringify(tune, null, 1));
  const C = await run(people.map((p) => ({ kind: 'climb', id, ...p, tune }))), at = (sk, k) => { const L = C.filter((_, q) => people[q].sk === sk); return Math.round(100 * L.filter((l) => l.findIndex((t) => t.win) >= 0 && l.findIndex((t) => t.win) < k).length / L.length); };
  console.log(`${id.padEnd(9)} ${show}\n          고름 적×${best.f.toFixed(2)} 보스×${best.b.toFixed(2)} → stageScale ${tune[id].s} bossHp ${tune[id].b} | 깸 ${skills.map((sk) => `${sk} 1번 ${at(sk, 1)} · 2번 ${at(sk, 2)} · 3번 ${at(sk, 3)} · 5번 ${at(sk, 5)} · 8번 ${at(sk, 8)}`).join(' | ')} (${Math.round((Date.now() - t0) / 1000)}초)`);
}
