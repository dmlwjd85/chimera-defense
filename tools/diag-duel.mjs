import { dataWith } from './hard-sim.mjs';
import { createGauntlet, autoRun, swapUnit } from '../src/logic/gauntlet.js';
import { duelData, DUEL, myDuelDeck } from '../src/logic/duel.js';
import { defaultSave } from '../src/logic/meta.js';
const argv = process.argv.slice(2); const arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const D = dataWith(arg('set', '')); const runs = +arg('runs', 30), s0 = +arg('seed0', 0), v = arg('v', 'normal'), cid = arg('c', 'tiger');
const good = myDuelDeck(defaultSave(D), D);
let w = 0, gw = 0, gl = 0, ends = {}, compAlive = 0, encs = 0;
for (let i = 1; i <= runs; i++) {
  const dd = duelData(D, { deck: good, plan: 'front' });
  const st = createGauntlet(dd.data, 'arena', i * 131 + s0 * 100003, { pool: good.map((x) => x.id), levels: Object.fromEntries(good.map((x) => [x.id, x.stage === 'teen' ? (D.config.gauntlet?.growLv?.teen ?? 4) : 1])), spells: [], plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: DUEL.need, foePlan: dd.foePlan }, companion: v === 'none' ? null : { kind: 'spirit', id: cid } });
  const cu = st.field.find((u) => u.companion);
  const SW = { dog: ['dog', 'young'], ytiger: ['tiger', 'young'], atiger: ['tiger', 'adult'], yfox: ['fox', 'young'] };
  if (cu && SW[v]) swapUnit(st, dd.data, cu, { kind: 'base', speciesId: SW[v][0], stage: SW[v][1], traits: [] });
  autoRun(st, dd.data);
  if (i <= 2 && cu) { const tot = Object.values(st.dmgRun ?? {}).reduce((a, r) => a + (r.dmg ?? 0), 0); console.error(JSON.stringify({ comp: st.dmgRun?.[cu.uid], tot, maxHp: cu.maxHp, hp: cu.stats.hp, dmg: cu.stats.damage, mods: cu.mods && { hp: cu.mods.hp, dmg: cu.mods.dmg }, extra: cu.extraMods, compK: cu.compK, ult: cu.ultUsed, othersUlt: st.field.filter((u) => !u.companion).map((u) => u.ultUsed ?? 0), others: st.field.filter((u) => !u.companion).map((u) => [u.speciesId, u.maxHp, Math.round(st.dmgRun?.[u.uid]?.dmg ?? 0)]) })); }
  w += st.wins > st.losses; gw += st.wins; gl += st.losses;
}
console.log(JSON.stringify({ v, c: cid, n: runs, w, gw, gl }));
