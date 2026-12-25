// 덱 대결(하늘섬) 균형 보기: node tools/pro-sim.mjs [판 수=300]
// 왼쪽 승률 · 길이 · 역전 · 종마다 승률과 하는 일 · 떨어짐·기습·필살기 횟수
import { readFileSync } from 'node:fs';
import { makeMatch, step, winProb, rnd } from '../src/logic/pro/sim.js';
import { KIT, SPECIES } from '../src/logic/pro/kit.js';
const N = +(process.argv[2] ?? 300), prey = JSON.parse(readFileSync(new URL('../public/data/config.json', import.meta.url))).duel.prey, R = { seed: +(process.argv[3] ?? 11) };
const team = () => { const by = (f) => { const L = SPECIES.filter(f); return L[Math.floor(rnd(R) * L.length)]; }, out = new Set(); out.add(by((s) => KIT[s].job === 'tank')); out.add(by((s) => KIT[s].job === 'aid')); while (out.size < 4) out.add(by((s) => KIT[s].job === 'deal')); while (out.size < 5) out.add(by(() => true)); return [...out]; };
const W = {}, C = {}, len = []; let left = 0, turn = 0, how = {}, swing = 0; for (const s of SPECIES) W[s] = { n: 0, w: 0, dmg: 0, tank: 0, aid: 0, k: 0, d: 0, lv6: 0 };
for (let g = 0; g < N; g++) {
  const picks = [team(), team()], S = makeMatch({ picks, seed: 1 + Math.floor(rnd(R) * 1e9), prey }); let lo = [1, 1], last = 0, sw = 0; S.first = {};
  while (step(S)) { if (S.tick % 40 === 0) { const p = winProb(S); lo[0] = Math.min(lo[0], p); lo[1] = Math.min(lo[1], 1 - p); const s = p > 0.55 ? 1 : p < 0.45 ? -1 : 0; if (s && last && s !== last) sw++; if (s) last = s; } for (const e of S.ev) { C[e.k] = (C[e.k] ?? 0) + 1; if (e.k === 'evolve') W[S.u[e.i].sp].lv6 += e.t; } S.ev.length = 0; }
  const w = S.over.win; left += w === 0; len.push(S.t); how[S.over.how] = (how[S.over.how] ?? 0) + 1; if (lo[w] < 0.3) turn++; swing += sw;
  for (const u of S.u) { const q = W[u.sp]; q.n++; q.w += u.side === w; for (const k of ['dmg', 'tank', 'aid', 'k', 'd']) q[k] += u.st[k]; }
}
len.sort((a, b) => a - b);
console.log(`왼쪽 ${Math.round(left / N * 100)}% · 길이 ${len[Math.floor(N * 0.1)]}/${len[N >> 1]}/${len[Math.floor(N * 0.9)]}초 · 끝 ${JSON.stringify(how)} · 역전(30% 아래에서) ${Math.round(turn / N * 100)}% · 앞선 쪽 바뀜 ${(swing / N).toFixed(1)}번`);
console.log('한 판에', ['kill', 'fight', 'gank', 'gankNear', 'dodge', 'cut', 'fall', 'evolve', 'orbDown', 'tower', 'ace', 'hook', 'init'].map((k) => `${k} ${((C[k] ?? 0) / N).toFixed(1)}`).join(' · '));
for (const [s, q] of Object.entries(W).sort((a, b) => b[1].w / b[1].n - a[1].w / a[1].n)) console.log(s.padEnd(12), KIT[s].role.padEnd(4), `${Math.round(q.w / q.n * 100)}%`.padStart(4), `n${q.n} 때림 ${Math.round(q.dmg / q.n)} 막음 ${Math.round(q.tank / q.n)} 도움 ${Math.round(q.aid / q.n)} 처치 ${(q.k / q.n).toFixed(1)} 쓰러짐 ${(q.d / q.n).toFixed(1)}`);
