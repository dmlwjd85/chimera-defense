// 새 저장에서 출발한다. 스테이지 개방, 자원 구매, 결산은 게임과 같은 함수를 쓴다.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { loadData } from '../tests/helpers.js';
import * as M from '../src/logic/meta.js';
import * as G from '../src/logic/gauntlet.js';
import { storyPool } from '../src/logic/stageStory.js';
import { checkAchievements } from '../src/logic/achievements.js';
import { training, storeAction } from '../src/logic/soulStore.js';
import { bestDeck } from '../src/logic/matchup.js';
import { pathToFileURL } from 'node:url';
export const D = loadData();
D.achievements = JSON.parse(readFileSync(new URL('../public/data/achievements.json', import.meta.url)));
export function advance(save) {
  while (M.unlockGauge(save, D).pending && M.unlockCandidates(save, D).length) {
    assert.ok(M.pickUnlock(save, D, M.unlockCandidates(save, D)[0]).ok);
  }
  for (const k of ['startGold', 'bench']) while (M.buyUnlock(save, D, k).ok) {}
  const nodes = Object.keys(D.talentById);
  for (;;) {
    const id = nodes
      .filter((x) => M.talentState(save, D, x).ok)
      .sort(
        (a, b) =>
          M.talentRank(save, a) - M.talentRank(save, b) ||
          M.talentState(save, D, a).cost - M.talentState(save, D, b).cost,
      )[0];
    if (!id) break;
    assert.ok(M.buyTalent(save, D, id).ok);
  }
  for (const id of M.rosterPool(save, D)) if (save.essence > 500) M.buyFavor(save, D, id);
  checkAchievements(save, D);
}
export function attempt(save, stage, tier, seed, options = {}) {
  assert.ok(M.stageUnlocked(save, D, stage.id));
  const need = { hard: 'cleared', hardcore: 'hard', god: 'hardcore' }[tier];
  if (need) assert.ok(save.stages[stage.id]?.[need]);
  const available = M.rosterPool(save, D);
  save.deck = options.deck ?? bestDeck(stage, D, available);
  assert.ok(save.deck.every((x) => available.includes(x)));
  save.soulPet = save.deck[0];
  if (!save.soulStore?.assist && training(save, D).level)
    assert.equal(
      storeAction(save, { type: 'assist' }, () => true, D),
      null,
    );
  const bo = M.battleOptions(save, D, stage.id);
  if (!options.daily && !options.endless)
    Object.assign(bo, storyPool(bo.pool, D, stage.id, D.config.soul.deckSize));
  const bag = options.daily ? {} : M.takeOutForRun(save, D);
  // 신계 주간 규칙을 고정해 다음 주에도 같은 전투를 재현한다.
  const s = G.createGauntlet(D, stage.id, seed, {
    ...bo,
    ...bag,
    godRule: tier === 'god' ? 'heroes' : undefined,
    hard: !!need,
    tier: ['hardcore', 'god'].includes(tier) ? tier : null,
    trainingPct: training(save, D).reduction,
    prelude: true,
    daily: options.daily,
    endless: options.endless,
  });
  s.botSeat = 'smart';
  s.cheerBot = G.gcfg(D).clashHold?.on !== false;
  G.autoRun(s, D, options.pick);
  assert.equal(s.phase, 'ended', JSON.stringify([s.phase, s.enc, s.prelude, s.result]));
  const r = M.settleRun(save, s, D);
  if (s.special) assert.equal(s.trainingPct, 0);
  if (!s.endless) assert.equal(s.bossCount ?? 0, Number(!!s.bossKilled));
  if (r.legends.length && !options.daily && !options.endless) {
    const next = M.legendShown(r.legends).find((x) => x.kind === 'chimera');
    if (next) M.setLegend(save, next);
  }
  const row = {
    assist: s.trainingPct,
    stage: stage.id,
    tier,
    seed,
    rule: s.godRule,
    deck: save.deck.join('+'),
    clear: r.clear,
    boss: !!s.bossKilled,
    enc: s.enc,
    total: s.plan.length,
    downs: s.downs,
    losses: s.losses,
    life: s.life,
    max: s.maxLife,
    stars: r.stars,
    seconds: Math.round(s.time),
    new: r.achievements,
    why: s.why,
    recipes: s.finds.recipes,
    flops: s.finds.flops,
  };
  if (r.clear) assert.ok(s.bossKilled, stage.id);
  advance(save);
  return row;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const save = M.defaultSave(),
    campaign = Number(process.argv[2] ?? 1);
  let n = 0;
  for (const tier of ['normal', 'hard', 'hardcore', 'god'])
    for (const stage of D.stages) {
      let won = false;
      for (let i = 0; i < 24 && !won; i++) {
        const row = attempt(save, stage, tier, campaign * 1000000 + ++n * 7919);
        console.log(JSON.stringify({ campaign, ...row }));
        won = row.clear;
        if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(save));
      }
      assert.ok(won, stage.id + ' ' + tier);
    }
}
