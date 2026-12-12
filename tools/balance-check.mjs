// node tools/balance-check.mjs 30 1 3 6  (횟수, 스테이지 번호들)
// 마법·표적·응원 없이 정비만 자동으로 진행하는 노멀 난이도 비교.
import { loadData } from '../tests/helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { roleFromStyle } from '../src/logic/formation.js';

const D = loadData();
const [runs = 10, ...levels] = process.argv.slice(2).map(Number);
function median(values) {
  const v = values.sort((a,b) => a-b), n = v.length;
  return n ? +((v[Math.floor(n/2)] + v[Math.floor((n-1)/2)]) / 2).toFixed(2) : null;
}
for (const level of levels.length ? levels : [1]) {
  const times = [], bosses = [], first = [], damage = { dealer: [], bruiser: [], support: [] };
  let wins = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const s = G.createGauntlet(D, D.stages[level-1].id, seed, { prelude: true });
    G.nextEncounter(s, D);
    while (s.phase === 'fight') {
      const opening = s.enc === 0, boss = s.plan[s.enc].boss;
      const team = G.fighters(s).map(u => [u.uid, roleFromStyle(G.baseStyle(u)), s.dmgRun[u.uid]?.dmg ?? 0]);
      while (s.phase === 'fight') {
        G.tickGauntlet(s, D, 0.1);
        s.events.length = 0;
        if (s.encTime > 300) throw Error('교전 시간 초과 ' + seed);
      }
      (boss ? bosses : times).push(s.encTime);
      if (opening) first.push(s.encTime);
      for (const [uid, role, start] of team) damage[role].push((s.dmgRun[uid]?.dmg ?? 0) - start);
      if (s.phase !== 'regroup') break;
      G.botPick(s,D);
      G.botRegroup(s,D);
      G.nextEncounter(s,D);
    }
    if (s.result === 'clear') wins++;
  }
  console.log(JSON.stringify({level, runs, wins, first: median(first), normal: median(times), boss: median(bosses), bossCount: bosses.length,
    meanDamagePerUnit: Object.fromEntries(Object.entries(damage).map(([role,v]) => [role, v.length ? Math.round(v.reduce((a,b)=>a+b,0)/v.length) : null]))}));
}
