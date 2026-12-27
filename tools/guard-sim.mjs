// 서로 지키기 재기: 탱커가 딜러·서포터를 몇 번 지키나, 힘싸움에 얼마나 묶이나, 피해가 누구에게 가나, 난이도
//  node tools/guard-sim.mjs [판 수 20] [스테이지 stage-4,stage-6] [config.gauntlet에 덮을 JSON]
//  예) 예전 규칙과 견주기: node tools/guard-sim.mjs 20 stage-5 '{"bodyguard":{"on":false}}'
import { loadData } from './sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import { bestDeck } from '../src/logic/matchup.js';

const [runs = 20, stages = 'stage-4,stage-6', over] = process.argv.slice(2);
const D = loadData();
if (over) D.config.gauntlet = { ...D.config.gauntlet, ...JSON.parse(over) };
const T = { fight: 0, tank: 0, clash: 0 }, n = { cover: 0, close: 0, pay: 0, repay: 0, prey: 0, back: 0 }, dmg = { tank: 0, ward: 0 };
let clear = 0, games = 0, enc = 0;
for (const id of stages.split(',')) {
  const spells = (D.config.spells?.list ?? []).slice(0, 1 + D.stages.findIndex((s) => s.id === id)).map((s) => s.id);
  for (let i = 1000; i < 1000 + +runs; i++) {
    const s = G.createGauntlet(D, id, i * 7919, { hard: false, spells, pool: bestDeck(D.stageById[id], D, D.units.map((u) => u.id)) }), ev = [];
    let last = 0;
    ev.push = function (...list) {
      for (const x of list) {
        if (s.phase === 'fight') {
          const dt = Math.max(0, Math.min(1, s.time - last)), tanks = s.field.filter((u) => !u.down && u.hp > 0 && !u.resting && G.styleOf(u) === 'bruiser'); last = s.time;
          T.fight += dt; T.tank += dt * tanks.length; T.clash += dt * tanks.filter((u) => (s.clashes ?? []).some((c) => c.uid === u.uid)).length;
          if (x.type === 'prey') n.prey++; else if (x.type === 'peel' && x.repay) n.repay++; else if (x.type === 'act' && x.pay) n.pay++;
          else if (x.type === 'act' && x.side === 'e') { const u = s.field.find((q) => q.uid === x.uid); if (u) { const k = G.styleOf(u) === 'bruiser' ? 'tank' : 'ward'; dmg[k] += x.dmg || 0; if (x.cover != null) { n.cover++; if (x.close) n.close++; } else if (k === 'ward' && !x.dodged) n.back++; } }
        }
        Array.prototype.push.call(this, x);
      }
      return this.length;
    };
    Object.defineProperty(s, 'events', { value: ev, writable: false, enumerable: true, configurable: true });
    G.autoRun(s, D); games++; enc += s.enc; if (s.result === 'clear') clear++;
  }
}
const E = enc + games, per = (k) => (n[k] / E).toFixed(1);
console.log(`교전당 ${(T.fight / E).toFixed(0)}초 · 노림 ${per('prey')} · 대신 막음 ${per('cover')}(아슬아슬 ${per('close')}) · 뒤가 맞음 ${per('back')} · 되갚기 ${per('pay')} · 탱커 구하기 ${per('repay')}`);
console.log(`탱커가 힘싸움에 묶인 시간 ${(100 * T.clash / T.tank).toFixed(0)}% · 받은 피해 탱커 ${(100 * dmg.tank / (dmg.tank + dmg.ward)).toFixed(0)}%`);
console.log(`클리어 ${clear}/${games} · 평균 교전 ${(enc / games).toFixed(2)}`);
process.exit(0);
