// 네 단계 공격(평타·강타·스킬·필살기) 재기: 단계마다 횟수 비율과 한 방 피해(평타 = 1)
//  node tools/beat-sim.mjs [판 수 20] [스테이지 stage-4,stage-6] [config.gauntlet에 덮을 JSON]
//  예) 박자를 끄고 견주기: node tools/beat-sim.mjs 20 stage-4 '{"beat":{"on":false}}'
import { loadData } from './sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import { bestDeck } from '../src/logic/matchup.js';
import { isStrong } from '../src/logic/beat.js';

const [runs = 20, stages = 'stage-4,stage-6', over] = process.argv.slice(2);
const D = loadData();
if (over) D.config.gauntlet = { ...D.config.gauntlet, ...JSON.parse(over) };
const sum = {}, chain = {};
let clear = 0, n = 0, enc = 0;
for (const id of stages.split(',')) {
  const spells = (D.config.spells?.list ?? []).slice(0, 1 + D.stages.findIndex((s) => s.id === id)).map((s) => s.id);
  for (let i = 1000; i < 1000 + +runs; i++) {
    const s = G.createGauntlet(D, id, i * 7919, { hard: false, spells, pool: bestDeck(D.stageById[id], D, D.units.map((u) => u.id)) });
    const last = {}, ev = [];
    ev.push = function (...list) {
      for (const x of list) {
        if (x.type === 'act' && s.phase === 'fight') {
          const tier = x.side === 'u' ? G.ultTier(s.field.find((u) => u.uid === x.uid) ?? { stage: 'adult' }) : x.boss ? 'boss' : 'foe';
          const hits = (x.hits ?? []).map((h) => h.dmg || 0), move = (x.style === 'support' ? '응원:' : '') + (x.move ?? '?') + (x.heavy ? '(강타)' : '');
          const b = ((sum[tier] ??= {})[move] ??= { n: 0, one: 0 });
          b.n++; b.one += Math.max(0, ...hits);
          if (x.side === 'u') { const c = (chain[tier] ??= { n: 0, twice: 0 }), st = isStrong(x.move); c.n++; if (st && last[x.uid]) c.twice++; last[x.uid] = st; }
        }
        Array.prototype.push.call(this, x);
      }
      return this.length;
    };
    Object.defineProperty(s, 'events', { value: ev, writable: false, enumerable: true, configurable: true });
    G.autoRun(s, D); n++; enc += s.enc; if (s.result === 'clear') clear++;
  }
}
for (const [tier, moves] of Object.entries(sum)) {
  const all = Object.values(moves).reduce((p, b) => p + b.n, 0), base = moves.a1 ? moves.a1.one / moves.a1.n : 1;
  const row = Object.entries(moves).sort((a, b) => b[1].n - a[1].n).map(([m, b]) => `${m} ${(100 * b.n / all).toFixed(0)}% ×${(b.one / b.n / base).toFixed(2)}`).join(' · ');
  console.log(tier.padEnd(6), row, chain[tier] ? `· 센 공격 연달아 ${(100 * chain[tier].twice / chain[tier].n).toFixed(0)}%` : '');
}
console.log(`클리어 ${clear}/${n} · 평균 교전 ${(enc / n).toFixed(2)}`);
process.exit(0);
