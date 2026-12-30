// 스킬셋(kits.js) 재기: 같은 덱에 한 마리만 바꿔 넣어 등급마다 초당 피해·회복·버틴 힘을 견줌
//  node tools/kit-sim.mjs [교전 수 24] [스테이지 stage-6] [spirit|chimera|all] [kits.json에 덮을 JSON]
import { loadData } from './sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';

const [runs = 24, stage = 'stage-6', kind = 'spirit', over = '{}'] = process.argv.slice(2);
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] ?? {}, b[k]) : b[k]; return a; };
const D = loadData(); merge(D.kits, JSON.parse(over)); D.config.gauntlet.hanta.on = false; D.config.gauntlet.siege = { ...(D.config.gauntlet.siege ?? {}), on: false }; D.config.solo.on = false;   // 차원문을 깨서 일찍 끝나지 않게 · 혼자 센 동물을 누르는 규칙도 끔
const DECK = ['bear', 'dog', 'tiger', 'wolf', 'rooster'], IDS = process.env.IDS?.split(',') ?? D.units.map((u) => u.id);
/** 연습 상대(체력이 아주 많은 적)와 sec초: 그 동물의 초당 피해와 회복 */
export function trial(inst, seed, sec = 60) {
  const s = G.createGauntlet(D, stage, seed, { spells: [], pool: DECK });
  const me = s.field.find((u) => u.seat === (0)) ?? s.field[0];
  const u = makeUnit(s, D, { traits: [], ...inst }); const at = s.field.indexOf(me);
  Object.assign(u, { seat: me.seat, stance: null, build: null, gauge: 0, skillT: {}, temp: [], ultGauge: 0, ultUsed: 0, ultRevive: 0, hp: u.stats.hp, maxHp: u.stats.hp });
  s.field[at] = u; s.seats[me.seat] = u.uid; G.refreshMods(s, D);
  for (const e of s.enemies) { e.maxHp = e.hp = 1e7; e.attack *= 0.4; }
  const n = {}; let heal = 0, cast = {}; const t0 = s.time;
  for (let i = 0; i < sec * 12 && s.time - t0 < sec && s.phase === 'fight'; i++) { G.tickGauntlet(s, D, 0.1); for (const e of s.events) { if (e.type === 'act' && e.uid === u.uid && e.side === 'u') { n[e.move] = (n[e.move] ?? 0) + 1; if (e.kit) cast[e.kit.slot + ':' + e.kit.sp] = (cast[e.kit.slot + ':' + e.kit.sp] ?? 0) + 1; } if (e.type === 'aid' && e.kind === 'heal' && e.from === u.uid) heal += (e.amts ?? [e.amt ?? 0]).reduce((a, b) => a + b, 0); } s.events.length = 0; for (const e of s.enemies) if (e.hp > 0) e.hp = Math.max(e.hp, 5e6); for (const x of s.field) x.hp = Math.max(x.hp, x.maxHp * 0.6); }
  const T = s.time - t0; return { T, dps: (s.dmgWave?.[u.uid]?.dmg ?? 0) / T, heal: heal / T, n, cast };
}
if (process.argv[1]?.endsWith('kit-sim.mjs')) {
  const row = (label, inst) => { const L = Array.from({ length: +runs }, (_, i) => trial(inst, 900 + i * 37)); const avg = (f) => L.reduce((a, x) => a + f(x), 0) / L.length, N = {}; for (const x of L) for (const [k, v] of Object.entries(x.n)) N[k] = (N[k] ?? 0) + v / L.length; console.log(label.padEnd(20), 'dps', avg((x) => x.dps).toFixed(0).padStart(4), '회복', avg((x) => x.heal).toFixed(1).padStart(5), Object.entries(N).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' '), JSON.stringify(L[0].cast)); return avg((x) => x.dps); };
  const S = {};
  if (kind !== 'chimera') for (const id of IDS) for (const g of [1, 3, 5]) for (const on of [false, true]) { const u = { kind: 'base', speciesId: id, stage: 'spirit', parts: null, grade: g }; D.kits.on = on; (S[g + (on ? '켬' : '끔')] ??= []).push(row(`${id} ${g} ${on ? '켬' : '끔'}`, u)); }
  if (kind !== 'spirit') for (const r of [...D.recipes, ...D.crossRecipes].filter((_, i) => i % +(process.env.STEP ?? 9) === +(process.env.AT ?? 0))) for (const g of [1, 3, 5, 6]) for (const on of [false, true]) { D.kits.on = on; (S['키' + g + (on ? '켬' : '끔')] ??= []).push(row(`${r.parts.join('+')} ${g} ${on ? '켬' : '끔'}`, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], grade: g })); }
  for (const [k, v] of Object.entries(S)) console.log(k, '평균 dps', (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1));
  process.exit(0);
}
