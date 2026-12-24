// 덱 대결 시뮬레이션(2026-12-25). 화면(GauntletScene.beginDuel)과 같은 설정으로 봇끼리 3판 2선승.
//  node tools/duel-sim.mjs [--decks=20] [--runs=1] [--set=config.duel.planAdv=20,...]
//  나오는 것: 왼쪽 승률(50 안팎이어야 공정) · 3라운드까지 · 역전 · 앞선 쪽 바뀜 · 시간 끝 · 덱끼리 물고 물림 · 작전 3×3(왼쪽 승률) · 같은 덱끼리
//  종 균형(config.duel.tune %, 양쪽 같이)과 오른쪽 보정(config.duel.foe 배수, '적 규칙'으로 싸우는 손해 메우기)은 무작위 덱 수천 판을
//  로지스틱 회귀로 맞춰 정함(종마다 왼쪽·오른쪽 힘을 따로 재서 둘 다 0에 가깝게). 전투 규칙을 크게 바꾸면 이것부터 다시 잴 것.
import { fileURLToPath } from 'node:url';
import { dataWith } from './hard-sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import * as Rl from '../src/logic/duelRules.js';
import { duelData, DUEL } from '../src/logic/duel.js';

const argv = process.argv.slice(2), arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
export const D0 = dataWith(arg('set', ''));
export const ALL = D0.units.map((u) => u.id);
const adultAt = G.gcfg(D0).growLv?.adult ?? 99;
export const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
/** a·b = { deck:[6], bench:[2] }. pa·pb = 'mix' | 고정 작전. shout·swap 켜고 끄기 */
export function duel({ a, b, pa = 'mix', pb = 'mix', seed = 1, data = D0, shoutU = true, swapU = true, swapE = true, comp = null, foeComp = null, one = false, seat = 'auto', trace = false }) {
  const dd = duelData(data, { deck: b.deck.map((id) => ({ id, stage: 'adult', build: null })), bench: swapE ? b.bench ?? [] : [], plan: pb === 'mix' ? 'front' : pb, companion: foeComp });
  const pool = a.deck, r = rng(seed * 7 + 13), P = Rl.DUEL_PLANS;
  const lv = Object.fromEntries([...a.deck, ...(a.bench ?? [])].map((x) => [x, adultAt]));
  const st = G.createGauntlet(dd.data, 'arena', seed, { pool, levels: lv, builds: {}, spells: [], plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: DUEL.need, foePlan: dd.foePlan, foeBench: dd.foeBench, bench: swapU ? a.bench ?? [] : [] }, prelude: true, companion: comp });
  const out = { rounds: [] }; let guard = 0;
  // 오른쪽 작전 고정이면 '실시간'처럼 다뤄 cpuPlan을 끔(함성·교체는 같은 규칙으로 여기서 돌림)
  const fixed = true; st.duel.live = fixed;
  while (st.phase !== 'ended' && guard++ < 6) {
    if (guard > 1 && st.duel.swap) {
      const mine = () => st.field.filter((u) => !u.companion), foes = st.plan[st.enc].ids.filter((id) => !dd.data.enemyById[id].companion).map((id) => dd.data.enemyById[id].animal);
      if (st.duel.swap.u > 0) { let best = null, bs = .35; const rep = st.duel.last.mine, tot = rep.reduce((x, m) => x + m.dmg, 0) || 1; const sty = (u) => G.styleOf(u);
        const pr = (sp) => foes.reduce((x, f) => x + Rl.preyTag(dd.data, [sp], [f]), 0);
        for (const o of mine()) st.bench.forEach((i, bi) => { if (!i) return; const same = sty(o) === sty(i) ? .4 : sty(o) === 'bruiser' ? -1.2 : 0; const share = (rep.find((m) => m.uid === o.uid)?.dmg ?? 0) / tot; const sc = pr(i.speciesId) - pr(o.speciesId) + same + (['support', 'bruiser'].includes(sty(o)) ? 0 : (1 / 6 - share) * 3); if (sc > bs) { bs = sc; best = [bi, o.seat]; } });
        if (best) { const q = G.moveAnimal(st, dd.data, { where: 'bench', index: best[0] }, { where: 'seat', index: best[1] }); if (q.ok) out.sw = (out.sw ?? 0) + 1; } }
      if (st.duel.swap.e > 0) { const s = Rl.cpuSwapPick(st, dd.data, (id) => dd.data.config.gauntlet.enemyRole[id]); if (s && Rl.foeSwap(st, dd.data, s.out, s.in)) out.sw = (out.sw ?? 0) + 1; }
    }
    if (seat === 'auto') G.recommendSeats(st, dd.data); else G.botArrange(st, dd.data, seat);
    G.setPlan(st, dd.data, pa === 'mix' ? P[Math.floor(r() * 3)] : pa); st.duel.foePlan = pb === 'mix' ? P[Math.floor(r() * 3)] : pb;
    if (!G.nextEncounter(st, dd.data).ok) { out.err = 1; break; }
    const w0 = st.wins, S = dd.data.config.duel.shout; let lead = 0, sw = 0, worst = 0, best = 0, t = 0, u = 1, e = 1; const tr = [];
    while (st.phase === 'fight') {
      G.tickGauntlet(st, dd.data, 0.25); st.events.length = 0;
      if (st.phase !== 'fight') break;
      if (Rl.cpuShout(st, dd.data)) G.duelShout(st, dd.data, 'e');
      const f = Rl.duelFracs(st);
      if (shoutU && Rl.canShout(st, dd.data, 'u') && ((f.e - f.u > S.cpuGap && f.u < S.cpuBelow) || st.encTime > S.cpuLate)) G.duelShout(st, dd.data, 'u');
      const d = f.u - f.e; worst = Math.min(worst, d); best = Math.max(best, d); const s = d > .05 ? 1 : d < -.05 ? -1 : 0; if (s && s !== lead) { if (lead) sw++; lead = s; }
      t = st.encTime; u = f.u; e = f.e; if (trace && t % 2 < .25) tr.push([t, d]);
    }
    const win = st.wins > w0;
    out.rounds.push({ win, t, sw, cb: win ? worst < -.15 : best > .15, to: !!st.timeUp, m: Math.abs(u - e), adv: st.duel.adv, tr });
    if (one) { out.win = win; return out; }
  }
  out.win = st.wins > st.losses; out.w = st.wins; out.l = st.losses; return out;
}
export function decks(n, seed, bench = 2) { const r = rng(seed), out = []; while (out.length < n) { const s = ALL.map((x) => [r(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]); out.push({ deck: s.slice(0, 6), bench: s.slice(6, 6 + bench) }); } return out; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +arg('decks', 20), runs = +arg('runs', 1), ds = decks(n, 4242), all = [], W = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) for (let k = 1; k <= runs; k++) { const o = duel({ a: ds[i], b: ds[j], seed: k * 131 + i * 7 + j }); all.push(o); W[i][j] += o.win; W[j][i] += !o.win; }
  const rs = all.flatMap((o) => o.rounds), pc = (l, f) => Math.round((l.filter(f).length / Math.max(1, l.length)) * 100);
  let cyc = 0, tri = 0;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) { const s = [W[a][b] - W[b][a], W[b][c] - W[c][b], W[c][a] - W[a][c]]; if (s.includes(0)) continue; tri++; cyc += s.every((x) => x > 0) || s.every((x) => x < 0); }
  console.log(JSON.stringify({ 대결: all.length, 왼쪽승: pc(all, (o) => o.win), 삼라운드: pc(all, (o) => o.w + o.l === 3), 역전라운드: pc(rs, (r) => r.cb), 앞선쪽바뀜: +(rs.reduce((x, r) => x + r.sw, 0) / rs.length).toFixed(2), 시간끝: pc(rs, (r) => r.to), 물고물림: Math.round((cyc / Math.max(1, tri)) * 100) }));
  const mir = decks(24, 909), P = Rl.DUEL_PLANS;
  for (const pa of P) console.log(pa, Object.fromEntries(P.map((pb) => [pb, pc(mir.map((d, i) => duel({ a: d, b: mir[(i * 7 + 3) % mir.length], pa, pb, seed: i * 131 + 5, one: true })), (o) => o.win)])));
  console.log('같은 덱', pc(mir.flatMap((d) => [1, 2, 3, 4].map((k) => duel({ a: d, b: d, seed: k * 131 }))), (o) => o.win));
}
