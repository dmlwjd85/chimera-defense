import { D, attempt } from './journey-sim.mjs';
import * as G from '../src/logic/gauntlet.js';
import * as A from '../src/logic/achievements.js';
import * as P from '../src/logic/garden.js';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const s = JSON.parse(readFileSync(process.argv[2]));
function record(key) {
  A.checkAchievements(s, D);
  console.log(key, s.achievements.length, s.stats.daily, s.stats.bosses, s.stats.essence, s.endless?.best);
  writeFileSync(process.argv[3], JSON.stringify(s));
}
if (!s.garden?.animals?.length) {
  const choices = P.gardenChoices(s, D)
    .filter((x) => x.stage === 'young')
    .sort((a, b) => s.speciesXp[a.id] - s.speciesXp[b.id]);
  for (const a of choices.slice(0, 10)) assert.ok(P.addGardenAnimal(s, D, a).ok);
  for (let i = 0; i < 40; i++)
    assert.ok(P.addProp(s, D, P.GARDEN_PROPS[i % 6], 100 + (i % 10) * 110, 300 + Math.floor(i / 10) * 90).ok);
  for (const id of P.THEMES) assert.ok(P.useTheme(s, D, id).ok);
  for (const id of P.SEASONS) assert.ok(P.useSeason(s, D, id).ok);
  while (P.buyPage(s, D).ok) {}
  for (let n = 0; n < 30; n++) {
    for (const a of s.garden.animals)
      for (let k = 0; k < 10; k++)
        P.petAnimal(s, D, a, new Date(Date.UTC(2026, 0, n + 1)).toISOString().slice(0, 10));
  }
  record('garden');
}
for (let n = 0; n < 75 && ((s.stats.daily ?? 0) < 30 || s.stats.bestStreak < 7); n++) {
  const daily = G.dailyOf(Date.UTC(2026, 0, n + 1), D, D.stages.length);
  const stage = D.stageById[daily.stageId];
  for (let i = 0; i < 4; i++) {
    const deck = [
      undefined,
      ['dog', 'rabbit', 'fox', 'rooster', 'bison', 'crow'],
      ['wolf', 'bear', 'eagle', 'bison', 'fox', 'tiger'],
      ['bighorn', 'dog', 'monkey', 'ant', 'fox', 'rooster'],
    ][i];
    if (attempt(s, stage, 'hard', daily.seed, { daily, deck }).clear) break;
  }
  record('day' + n);
}
for (let n = 0; n < 15 && (s.endless?.best ?? 0) < 20; n++) {
  attempt(s, D.stages[0], 'normal', 990000 + n, { endless: true });
  record('endless');
}
for (let i = 0; i < 150 && (s.stats.essence < 20000 || s.stats.bosses < 100); i++) {
  attempt(s, D.stages[6], 'god', 810000 + i);
  record('god');
}
console.log(
  A.achList(s, D)
    .filter((a) => !a.done)
    .map((a) => a.id + ' ' + a.value + '/' + a.target),
);
