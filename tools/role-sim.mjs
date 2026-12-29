// 역할 박자 재기: 팀 구성(탱커·딜러·응원)만 바꿔 같은 교전을 한 판씩. 체력이 얼마나 오르내리고, 역할이 빠지면 얼마나 무너지나
//  node tools/role-sim.mjs [판 수 8] [스테이지 stage-4] [교전 번호(0부터) 7,9] [누르기 0~1: 번쩍일 때 누르는 비율] [config.gauntlet에 덮을 JSON]
//  예) 예전 규칙과 견주기: node tools/role-sim.mjs 8 stage-4 7,9 0 '{"roleBeats":{"on":false}}'
import { pathToFileURL } from 'node:url';
import { loadData } from './sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import { roleTaps } from '../src/logic/roleBeats.js';

const TANK = ['bear', 'bison', 'dog', 'bighorn'], CHEER = ['rooster', 'grasshopper', 'rabbit'], DEAL = ['wolf', 'tiger', 'eagle', 'fox', 'crow', 'monkey'];
export const TEAMS = { '고루 2·3·1': [2, 3, 1], '고루 2·2·2': [2, 2, 2], '응원 없이 2·4·0': [2, 4, 0], '탱커 없이 0·4·2': [0, 4, 2], '딜러 없이 4·0·2': [4, 0, 2] };
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] ?? {}, b[k]) : b[k]; return a; };
const team = ([t, d, s], r) => { const pick = (a, n) => { const b = [...a], o = []; while (o.length < n) o.push(b.splice(Math.floor(r() * b.length), 1)[0]); return o; }; return [...pick(TANK, t), ...pick(DEAL, d), ...pick(CHEER, s)]; };
/** 한 구성을 여러 판. 돌려주는 값: 합계 { n, win, t, hits, heal, dmg, dips, saves, downs, min, beats } */
export function trial({ stages, encs, runs, over = {}, comp, tap = 0, stage = 'adult' }) {
  const D = loadData(); D.config.gauntlet = merge(structuredClone(D.config.gauntlet), over);
  const X = { n: 0, win: 0, t: 0, hits: [], heal: 0, dmg: 0, dips: 0, saves: 0, downs: 0, min: 0, full: 0, ticks: 0, beats: {} };
  for (const id of stages) for (const enc of encs) for (let i = 0; i < runs; i++) {
    let q = i * 131 + enc * 17 + 7; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    const s = G.createGauntlet(D, id, (i + 1) * 7919 + enc, { spells: [], prelude: true, startUnits: comp[0] + comp[1] + comp[2], pool: team(comp, r) });
    if (stage !== 'young') for (const u of [...s.field]) G.tutorGrow(s, D, u.uid, stage);
    s.enc = enc; s.prelude = false; s.seats = G.autoSeat(s, s.field); for (const u of s.field) u.hp = u.maxHp;
    G.startEncounter(s, D);
    const low = new Map(), seen = new Set(), down = new Set(), won = s.wins, skip = new Set(), on = () => s.phase === 'fight' && s.enc === enc; let min = 1, last = 0;
    for (let k = 0; k < 4000 && on(); k++) {
      G.tickGauntlet(s, D, 0.05); s.events.length = 0; last = s.encTime || last; if (!on()) break;
      if (k % 10 === 0) {      // 사람이 늘 하는 것: 역전 찬스, 표적 찍기, 보스 예고 막기
        if (s.rally) G.useRally(s, D);
        if (!G.commandTarget(s) && s.encTime > 2 && G.commandLeft(s, D) > 0) { const es = s.enemies.filter((e) => e.hp > 0), h = es.filter((e) => e.heal || e.style === 'support'), e = (h.length ? h : es).sort((a, b) => a.hp - b.hp)[0]; if (e) G.commandFocus(s, D, e.eid); }
        if (s.bossWarn) for (const u of G.fighters(s)) G.tapShield(s, u.uid); for (const m of s.raidMarks ?? []) G.tapShield(s, m.uid);
        if (tap) for (const o of roleTaps(s, D, G.styleOf)) { const key = o.why + (s.rb.cast?.t0 ?? '') + o.id; if (skip.has(key)) continue; skip.add(key); if (r() < tap) G.tapRole(s, D, o.side, o.id); }
      }
      let h = 0, weak = 1; for (const u of s.field) { const f = u.down ? 0 : Math.max(0, u.hp / u.maxHp); h += f; if (!u.down) weak = Math.min(weak, f); if (f <= 0) down.add(u.uid); const l = low.get(u.uid); if (f > 0 && f < 0.35 && !l) { low.set(u.uid, true); X.dips++; } else if (l && f >= 0.5) { low.set(u.uid, false); X.saves++; } } min = Math.min(min, h / s.field.length); X.ticks++; if (weak > 0.8) X.full++;
      for (const x of s.hpLog ?? []) { if (x.side !== 'u' || seen.has(x.n)) continue; seen.add(x.n); const u = s.field.find((o) => o.uid === x.id); if (!u) continue; const f = x.d / u.maxHp; if (f < 0) { X.dmg -= f; if (x.kind !== 'dot') X.hits.push(-f); } else if (x.kind !== 'revive') X.heal += f; }
    }
    X.n++; if (s.wins > won) X.win++; X.t += last; X.downs += down.size; X.min += min; for (const k in s.rb?.n ?? {}) X.beats[k] = (X.beats[k] ?? 0) + s.rb.n[k];
  }
  X.hits.sort((a, b) => a - b); return X;
}
const p = (x) => (100 * x).toFixed(0) + '%';
export const line = (name, X) => `${name} | 이김 ${p(X.win / X.n)} | ${(X.t / X.n).toFixed(0)}초 | 한 대 ${[0.5, 0.9, 0.99].map((q) => p(X.hits[Math.floor(X.hits.length * q)] ?? 0)).join('/')} | 교전당 위기 ${(X.dips / X.n).toFixed(1)} 살아남 ${(X.saves / X.n).toFixed(1)} 쓰러짐 ${(X.downs / X.n).toFixed(1)} | 돌아온 체력 ${p(X.heal / X.dmg)} | 팀 최저 ${p(X.min / X.n)} | 모두 80% 위인 시간 ${p(X.full / X.ticks)} | ${Object.entries(X.beats).map(([k, v]) => k + ' ' + (v / X.n).toFixed(1)).join(' ')}`;
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [runs = 8, stages = 'stage-4', encs = '7,9', tap = 0, over = '{}', stage = 'adult', only] = process.argv.slice(2);
  for (const k in TEAMS) if (!only || k.includes(only)) console.log(line(k, trial({ stages: stages.split(','), encs: encs.split(',').map(Number), runs: +runs, tap: +tap, over: JSON.parse(over), comp: TEAMS[k], stage })));
  process.exit(0);
}
