// 자리 방식 비교(2026-12-04 진영 대치): 같은 적·같은 동물(성체 6마리), 자리만 바꿔 한 교전씩 싸움
// node tools/seat-sim.mjs [seeds=40] [--stage=forest-3] [--enc=4] [--stage2=...]
import { loadData } from './sim.mjs';
import { createGauntlet, nextEncounter, tickGauntlet, botArrange, formOfField } from '../src/logic/gauntlet.js';
import { bestDeck } from '../src/logic/matchup.js';
import { makeUnit } from '../src/logic/battle.js';
const D = loadData();
const args = process.argv.slice(2);
const seeds = +(args.find((a) => /^\d+$/.test(a)) ?? 40);
const stageId = args.find((a) => a.startsWith('--stage='))?.slice(8) ?? 'forest-3';
const encs = (args.find((a) => a.startsWith('--enc='))?.slice(6) ?? '3,6,9').split(',').map(Number);
const stage = args.find((a) => a.startsWith('--grow='))?.slice(7) ?? 'adult';
const deckMode = args.find((a) => a.startsWith('--deck='))?.slice(7) ?? 'best';
const all = D.units.map((u) => u.id);
const res = {};
for (const mode of ['auto', 'smart', 'random']) {
  let win = 0, hp = 0, n = 0, adv = { 1: 0, 0: 0, '-1': 0 };
  for (let s = 1; s <= seeds; s++) for (const enc of encs) {
    const pool = deckMode === 'best' ? bestDeck(D.stageById[stageId], D, all) : ['bear', 'dog', 'tiger', 'wolf', 'eagle', 'rooster'];
    const st = createGauntlet(D, stageId, s * 7919 + enc, { pool });
    st.field = pool.map((sp) => makeUnit(st, D, { kind: 'base', speciesId: sp, stage, parts: null, traits: [] }));
    st.bench = st.bench.map(() => null); st.enc = enc; st.phase = 'regroup';
    botArrange(st, D, mode);
    nextEncounter(st, D);
    adv[st.form?.adv ?? 0]++;
    const life0 = st.life;
    let g = 0; while (st.phase === 'fight' && g++ < 2000) { tickGauntlet(st, D, 0.5); st.events.length = 0; }
    const won = st.life === life0 && st.phase !== 'ended';
    if (won) win++;
    hp += st.field.reduce((a, u) => a + Math.max(0, u.hp) / u.maxHp, 0) / st.field.length; n++;
  }
  res[mode] = { win: Math.round(win / n * 100), hp: Math.round(hp / n * 100), adv };
}
console.log(stageId, 'enc', encs.join('/'), stage, deckMode, JSON.stringify(res));
