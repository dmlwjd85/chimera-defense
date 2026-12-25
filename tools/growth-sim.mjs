// 싸우며 크기 확인(2026-12-26): node tools/growth-sim.mjs [판 수=16] [--lv=1] [--stages=forest-1,stage-5] [--hard]
// 스테이지마다 클리어율 · 첫 성체가 나온 교전 · 판 끝의 영물/키메라 수 · 교전마다 얻는 경험치(일마다)
import { loadData } from './sim.mjs';
import { createGauntlet, autoRun, botPick } from '../src/logic/gauntlet.js';
const A = process.argv.slice(2), runs = +(A.find((a) => /^\d+$/.test(a)) ?? 16), opt = (k, d) => A.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const D = loadData(), lv = +opt('lv', 1), stages = opt('stages', D.stages.map((s) => s.id).join(',')).split(',');
const xp = opt('xp'); if (xp) D.config.gauntlet = { ...D.config.gauntlet, xp: { ...D.config.gauntlet?.xp, ...JSON.parse(xp) } };
const J = {}; let tot = 0;
for (const id of stages) {
  let clear = 0, enc = 0, first = 0, nf = 0, big = 0, withBig = 0, adults = 0, plan = 0;
  for (let i = 1; i <= runs; i++) {
    const spells = (D.config.spells?.list ?? []).slice(0, 1 + D.stages.findIndex((s) => s.id === id)).map((s) => s.id);
    const st = createGauntlet(D, id, i * 7919, { hard: A.includes('--hard'), spells, levels: Object.fromEntries(D.units.map((u) => [u.id, lv])) }); plan = st.plan.length;
    let seen = 0; const look = (s) => { if (!seen && [...s.field, ...s.bench].some((u) => u && (u.stage === 'adult' || u.stage === 'spirit' || u.kind === 'chimera'))) seen = s.enc; for (const r of s.xpLast ?? []) { const j = (J[r.job] ??= { n: 0, gain: 0, score: 0, amount: 0 }); if (r.done) continue; j.n++; j.gain += r.gain; j.score += r.score; } };
    autoRun(st, D, (s, d) => { look(s); botPick(s, d); });
    if (st.result === 'clear') clear++; enc += st.enc; if (seen) { first += seen; nf++; }
    const team = [...st.field, ...st.bench].filter(Boolean), b = team.filter((u) => u.kind === 'chimera' || u.stage === 'spirit').length; big += b; withBig += b > 0; adults += team.filter((u) => u.kind === 'base' && u.stage === 'adult').length;
  }
  tot += clear / runs;
  console.log(`${id.padEnd(9)} 클리어 ${String(Math.round(clear / runs * 100)).padStart(3)}%  교전 ${(enc / runs).toFixed(1)}/${plan}  첫 성체 ${nf ? (first / nf).toFixed(1) : '-'}교전 뒤(${Math.round(nf / runs * 100)}%)  끝 성체 ${(adults / runs).toFixed(1)}  영물·키메라 ${(big / runs).toFixed(1)}(${Math.round(withBig / runs * 100)}% 판)`);
}
console.log(`평균 클리어 ${Math.round(tot / stages.length * 100)}%`, Object.entries(J).map(([k, j]) => `${k} 한 교전 ${(j.gain / j.n).toFixed(0)}점(일 ${(j.score / j.n).toFixed(2)})`).join(' · '));
