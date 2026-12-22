import { D, attempt } from './journey-sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import * as M from '../src/logic/meta.js';
import * as A from '../src/logic/achievements.js';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const s = JSON.parse(readFileSync(process.argv[2]));
const targets = [
  'fox+rabbit',
  'bison+eagle',
  'eagle+frog',
  'ant+monkey',
  'ant+bear',
  'eagle+monkey',
  'fox+grasshopper',
];
let n = 0;
for (let j = 0; j < 18; j++)
  for (const key of targets) {
    const [a, b] = key.split('+'),
      c = s.codex;
    const legend = !!D.config.genes.legends[key];
    const id = D.recipeByPair[key].id;
    if (
      (legend ? c.legends.includes(key) : c.recipes.includes(id)) &&
      (!legend || c.miracles.length >= 5 || c.miracles.includes(id)) &&
      (!legend || c.failedPairs.length >= 5 || c.failedPairs.includes(key))
    )
      continue;
    const deck = [...new Set([a, b, 'tiger', 'dog', 'rooster', 'bison', 'fox', 'rabbit'])].slice(0, 6);
    for (let i = 0; i < 2; i++) {
      const shop = M.shopOffers(s, D);
      if (
        !M.buyShop(
          s,
          D,
          shop.items.findIndex((x) => x.kind === 'food'),
        ).ok
      )
        break;
      if (!i) M.rerollShop(s, D);
    }
    const pick = (st) => {
      const unit = (id) => st.field.find((x) => x.speciesId === id);
      const ref = (id) => ({ where: 'seat', index: st.seats.indexOf(unit(id)?.uid) });
      const needs = [unit(a), unit(b)].find((u) => u && u.stage !== 'adult');
      if (needs) G.takeReward(st, D, 'food', needs.uid);
      if (
        unit(a)?.stage === 'adult' &&
        unit(b)?.stage === 'adult' &&
        (!legend || st.finds.legendShards?.includes(key))
      ) {
        G.moveAnimal(st, D, ref(a), ref(b));
      }
      if (!st.offer.taken) G.botPick(st, D);
    };
    attempt(s, D.stages[0], 'normal', 912000 + ++n, { deck, endless: true, pick });
    console.log(
      key,
      n,
      s.pouch,
      s.legendShards?.[key],
      s.endless.last,
      s.endless.best,
      c.miracles.length,
      c.failedPairs.length,
      s.achievements.length,
    );
    writeFileSync(process.argv[3], JSON.stringify(s));
  }
// 저장 후 실제 마이그레이션과 재진입 검사를 거쳐도 빠지거나 두 번 지급되는 업적이 없어야 한다.
const loaded = M.parseSave(readFileSync(process.argv[3], 'utf8'));
const missing = A.achList(loaded, D)
  .filter((a) => !a.done)
  .map((a) => a.id + ' ' + a.value + '/' + a.target);
assert.deepEqual(missing, []);
assert.deepEqual(A.checkAchievements(loaded, D), []);
assert.equal(new Set(loaded.achievements).size, D.achievements.list.length);
console.log('complete', loaded.achievements.length, loaded.stats, loaded.endless.best);
