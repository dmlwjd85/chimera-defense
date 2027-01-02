// node tools/story-play.mjs [mid|good] [seed] [--adapt] [--starter] [--roles]
// Continuous normal campaign. Fail closed on a locked or unwinnable stage.
// The player uses the existing input helpers, not the simulator's unlock fallback.
import assert from 'node:assert/strict';
import { D } from './journey-sim.mjs';
import { fight, growUp, SKILL } from './climb-sim.mjs';
import { bestDeck } from '../src/logic/matchup.js';
import { makeRng } from '../src/logic/rng.js';
import { flagDue, flagOf, learnOf, setFlag } from '../src/logic/climb.js';
import { forgeOptions, needsFusion } from '../src/logic/fusionForge.js';
import { storyPool } from '../src/logic/stageStory.js';
import * as G from '../src/logic/gauntlet.js';
import * as M from '../src/logic/meta.js';

import { respond, defend, tactics } from './story-defence.mjs';

import { arrangeRoles, usePlan } from './story-tactics.mjs';
const roles = process.argv.includes('--roles');
const adapt = process.argv.includes('--adapt');
const starter = process.argv.includes('--starter');
const save = M.defaultSave();
const skill = SKILL[process.argv[2] ?? 'mid'];
const base = Number(process.argv[3] ?? 42000);

function recruit(s, card) {
  const pick = G.takeReward(s, D, 'globe', card);
  if (!pick.ok) return false;
  const u = pick.unit, bench = s.bench.indexOf(u), seat = s.seats.indexOf(null);
  const mate = s.field.some(x => x.speciesId === u.speciesId && x.stage === 'adult');
  if (bench >= 0 && seat >= 0 && !mate)
    G.moveAnimal(s,D,{where:'bench',index:bench},{where:'seat',index:seat});
  return true;
}

function choose(s) {
  if (!s.offer || s.offer.taken) return;
  const cards = s.offer.globe;
  const guest = cards.findIndex(c => c.speciesId === s.offer.invited);
  if (guest >= 0 && !s.offer.bought && recruit(s, guest)) return;
  const recruitIndex = cards.findIndex(c => c.speciesId===s.offer.specialist);
  if(roles && recruitIndex>=0 && !G.stageStrategy(s)?.roles && recruit(s,recruitIndex))return;
  const want = s.storyAnimals.find(k => s.field.some(u => u.speciesId === k && u.kind === 'base' && u.stage !== 'spirit'));
  const target = s.field.find(u => u.speciesId === want && u.kind === 'base' && ['young','teen'].includes(u.stage));
  if (target && G.takeReward(s,D,'food',target.uid).ok) return;
  if (s.field.length < 4 && cards.length && recruit(s,0)) return;
  G.botPick(s,D);
}

function prepare(s) {
  if (!s.prelude) {
    choose(s);
    while (s.offer?.taken && G.freePicks(s)) {
      assert.ok(G.buyExtraReward(s,D).ok);
      choose(s);
    }
    G.botRegroup(s,D);
    const ready = forgeOptions(s,D).filter(o=>o.ready);
    const pair = ready.find(o => o.art?.stage === 'spirit' && s.storyAnimals.includes(o.art.speciesId))
      ?? ready.find(o => ![o.a,o.b].some(u => s.storyAnimals.includes(u?.speciesId)));
    if (pair && !(roles && s.plan[s.enc].boss && !needsFusion(s) && G.fusionRisk(s,D,pair))) G.forgeFusion(s,D,pair.key);
    if (needsFusion(s)) {
      const next = forgeOptions(s,D).find(o=>o.ready);
      if (next) G.forgeFusion(s,D,next.key);
    }
  }
  G.botArrange(s,D,skill.seat);
  if (adapt) respond(s,D);
  if (roles) arrangeRoles(s,D);
  const support=G.huntSupport(s,D);
  if (support) s.assists=(s.assists??0)+1;
  assert.ok(G.nextEncounter(s,D,support?.species).ok);
}

for (const [i, stage] of D.stages.entries()) {
  const { id } = stage;
  assert.ok(M.stageUnlocked(save, D, id));
  for (let t=0; t<24; t++) {
    const seed = base + i*100 + t, rng = makeRng(seed*37+17);
    let s;
    if (flagOf(save,id,'normal')) s = G.resumeFlag(save,D);
    else {
      const roster = M.rosterPool(save,D);
      save.deck = starter ? D.config.roster.starter.slice(0,D.config.soul.deckSize) : bestDeck(stage,D,roster);
      assert.ok(save.deck.every(k => roster.includes(k)));
      save.soulPet = save.deck[0];
      const bo = M.battleOptions(save,D,id);
      s = G.createGauntlet(D,id,seed,{
        ...bo, ...storyPool(bo.pool,D,id,D.config.soul.deckSize),
        ...M.takeOutForRun(save,D), learn:learnOf(save,id), prelude:true,
      });
    }
    let fights = 0, seconds = 0;
    const losses = [];
    while (s.phase === 'regroup' && fights < 40) {
      if (flagDue(s,D)) setFlag(save,s);
      const encounter=s.enc+1;
      prepare(s);
      if (adapt) defend(s);
      let [player, hooks] = adapt ? tactics(s,skill) : [skill,{}];
      if (roles) [player,hooks]=usePlan(s,player,hooks);
      fight(s,D,player,rng,hooks);
      if (!s.lastWin) losses.push({enc:encounter,key:s.why?.key});
      seconds += s.encTime;
      fights++;
    }
    assert.equal(s.phase,'ended');
    const report = M.settleRun(save,s,D);
    growUp(save,D,rng);
    console.log(JSON.stringify({id, seed, try:t+1, fights, losses:losses.length, defeats:losses, seconds:Math.round(seconds), result:s.result,
      ...(s.operation && {paired:s.operation.ready,held:Math.round(s.operation.held),live:s.operation.live}),
      assists:s.assists??0, why:s.why, strike:s.huntSeal?.struck, seal:!!save.stages[id]?.spiritSeal, lineup:s.field.map(u=>u.speciesId+'.'+u.stage)}));
    if (report.clear) break;
  }
  assert.ok(save.stages[id]?.cleared, id);
}
