// RUN_PATH=work/run node tools/world-play.mjs mid 82000
// 한 저장으로 네 세계 순회. 전투 시작·클리어·잠금은 실제 게임에서만 처리한다.
import { sealSteps, sealed, selectPath, pairReady, ARTS, grade } from '../src/logic/spellTree.js';
import {spellWhy} from '../src/logic/magic.js';
import {storeAction,training} from '../src/logic/soulStore.js';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {worldOpen,WORLD_KEYS,completed} from '../src/logic/worlds.js';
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
// 대조군도 같은 경로로 도전한다. 약한 주문 대조는 2등급이 처음 필요한 노멀 8장에서 시작한다.
const noMagic=process.argv.includes('--no-magic');
const weak=process.argv.includes('--weak-only');
const starter = process.argv.includes('--starter');
const path=process.env.RUN_PATH;
let save=path && existsSync(path+'.json')?M.parseSave(readFileSync(path+'.json','utf8')):M.defaultSave();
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
  if(recruitIndex>=0 && !G.stageStrategy(s)?.roles && recruit(s,recruitIndex))return;
  const want = s.storyAnimals.find(k => s.field.some(u => u.speciesId === k && u.kind === 'base' && u.stage !== 'spirit'));
  const target = s.field.find(u => u.speciesId === want && u.kind === 'base' && ['young','teen'].includes(u.stage));
  if (target && G.takeReward(s,D,'food',target.uid).ok) return;
  if (s.field.length < 4 && cards.length && recruit(s,0)) return;
  const small=s.field.filter(u=>u.hp>0&&!u.resting&&u.kind==='base'&&u.stage!=='spirit');
  if(small.length&&G.takeReward(s,D,'food',small[0].uid).ok)return;
  if(s.offer.relic?.length&&G.takeReward(s,D,'relic',s.offer.relic[0]).ok)return;
  if(cards.length)recruit(s,0);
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
    if (pair && !(s.plan[s.enc].boss && !needsFusion(s) && G.fusionRisk(s,D,pair))) G.forgeFusion(s,D,pair.key);
    if (needsFusion(s)) {
      const next = forgeOptions(s,D).find(o=>o.ready);
      if (next) G.forgeFusion(s,D,next.key);
    }
  }
  assert.ok(G.recommendSeats(s,D).ok);
  respond(s,D);
  arrangeRoles(s,D);
  const support=G.huntSupport(s,D);
  if (support) s.assists=(s.assists??0)+1;
  assert.ok(G.nextEncounter(s,D,support?.species).ok);
}

// 전령 표시와 마법 결계를 읽고 반응한다. 미리 정답을 입력하거나 전투 시계를 건너뛰지 않는다.
function guide(s,player,hooks) {
  let at=.8, marked=false;
  return [{...player,spell:0},{tick(...args) {
    hooks.tick?.(...args);
    if(s.charging||s.encTime<at)return;
    const rng=args[3];at=s.encTime+.55+rng()*.6;
    if(s.worldFight?.herald!=null&&!marked&&s.worldFight.rally===null) {
      marked=G.commandFocus(s,D,s.worldFight.herald)?.ok;
      if(marked)return;
    }
    if(noMagic)return;
    const ready=s.spells.filter(id=>!G.spellBlockG(s,D,id));
    if(sealed(s)) {
      const id=weak && s.spellSeal.need>1 ? ready.find(k=>grade(s.spellBook,k)<s.spellSeal.need)
        : sealSteps(s).find(k=>ready.includes(k));
      if(id)G.castG(s,D,id);
      return;
    }
    if(rng()>.68)return;
    const pair=ready.find(id=>pairReady(s,id));
    const front=s.field.some(u=>u.hp/u.maxHp<.38);
    const best=pair??(front&&ready.includes('guard')?'guard':null)??ready.find(id=>spellWhy(s,D,id));
    const options=ready.filter(k=>!['guard','snare'].includes(k));
    if(best)G.castG(s,D,best);
    else if(options.length&&s.encTime>2)G.castG(s,D,options[Math.floor(rng()*options.length)]);
  }}];
}
for (const [wi,w] of WORLD_KEYS.entries()) for (const [i, stage] of D.stages.entries()) {
  const { id } = stage;
  if(completed(save,w,id))continue;
  assert.ok(M.stageUnlocked(save,D,id)&&worldOpen(save,w,id));
  const tier=wi>=2?w:null;
  const control=noMagic || (weak && wi===0 && i===7);
  for (let t=0; t<(control?1:16); t++) {
    const seed = base + wi*2000 + i*100 + t, rng = makeRng(seed*37+17);
    let s;
    if(t>=2 && !save.soulStore?.assist && training(save,D).level)
      assert.equal(storeAction(save,{type:'assist'},()=>true,D),null);
    for(const id of ARTS)for(let k=0;k<3;k++)selectPath(save,id,k,(i+t+k)%2);
    if (flagOf(save,id,w)) s = G.resumeFlag(save,D);
    else {
      const roster = M.rosterPool(save,D);
      save.deck = starter ? D.config.roster.starter.slice(0,D.config.soul.deckSize) : bestDeck(stage,D,roster);
      assert.ok(save.deck.every(k => roster.includes(k)));
      save.soulPet = save.deck[0];
      const bo = M.battleOptions(save,D,id);
      s = G.createGauntlet(D,id,seed,{
        ...bo, ...storyPool(bo.pool,D,id,D.config.soul.deckSize),
        ...M.takeOutForRun(save,D), learn:learnOf(save,id,w), prelude:true,hard:wi>0,tier,trainingPct:training(save,D).reduction,
      });
    }
    assert.equal(s.tier??(s.hard?'hard':'normal'),w);
    let fights = 0, seconds = 0, good=0, bu=0,first=0,low=0;
    const spells={}, times=[], starts=[...s.spells];
    const events=s.events;
    events.push=function(...args){
      for (const e of args) {
        if(e.type==='spell'){const key=e.id??e.spell??e.name;spells[key]=(spells[key]??0)+1;times.push(Math.round(s.encTime));}
        if(e.type==='prize'&&e.side==='u')good++;
      }
      return Array.prototype.push.apply(this,args)
    }
    const losses = [];
    while (s.phase === 'regroup' && fights < 40) {
      if (flagDue(s,D)) setFlag(save,s);
      const encounter=s.enc+1;
      prepare(s);
      if (s.council) {assert.equal(s.field.length,6);assert.equal(s.enemies.length,3);}
      bu+=s.operation?.ready?1:0;
      const before=times.length;
      defend(s);
      let [player, hooks] = tactics(s,skill);
      [player,hooks]=usePlan(s,player,hooks);
      [player,hooks]=guide(s,player,hooks);
      fight(s,D,player,rng,hooks);
      if (!s.lastWin) losses.push({enc:encounter,key:s.why?.key});
      if(times.length===before)low++;else first+=times[before];
      seconds += s.encTime;
      fights++;
    }
    assert.equal(s.phase,'ended');
    const report = M.settleRun(save,s,D);
    growUp(save,D,rng);
    if(report.clear){
      assert.ok(s.spellSeal && !sealed(s));
      if(w==='god')assert.ok(s.arc.link);
    }
    if(i===12 && report.clear)assert.equal(s.council.defeats,3);
    if(path)writeFileSync(path+'.json',JSON.stringify(save));
    console.log(JSON.stringify({w,id,tries:t+1,spells,starts,bu,low,first,sealLeft:s.spellSeal?.left,need:s.spellSeal?.need,bossCasts:s.arc?.used,combo:s.arc?.link,bonus:report.spellPrize?.name,prizes:good,merit:s.worldMerit,deck:save.deck,animals:M.rosterPool(save,D).length, tr:training(save,D).level, trio:s.council?.defeats, rule:s.godRule, seed, try:t+1, fights, losses:losses.length, defeats:losses, seconds:Math.round(seconds), result:s.result,
      ...(s.operation && {paired:s.operation.ready,held:Math.round(s.operation.held),live:s.operation.live}),
      assists:s.assists??0, why:s.why, strike:s.huntSeal?.struck, seal:!!save.stages[id]?.spiritSeal, lineup:s.field.map(u=>u.speciesId+'.'+u.stage)}));
    if(control){
      assert.ok(!report.clear && sealed(s) && s.why?.magic);
      if(weak)assert.ok(s.arc.used.length && s.arc.used.every(k=>grade(s.spellBook,k)<s.spellSeal.need));
      process.exit(0);
    }
    if (report.clear) break;
  }
  assert.ok(completed(save,w,id), w+id);
}
