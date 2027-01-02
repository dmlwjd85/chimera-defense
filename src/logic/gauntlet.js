import { startMagic, magicCast, sealed, sealTip, breakSeal, magicWard } from './spellTree.js';
import { worldPlan } from './worlds.js';
import { councilTeam, releaseTeam, prepareCouncil, beginWorldBattle, tickWorldBattle, worldNote, bannerTarget, worldPace, crossingTide } from './worldBattle.js';
import { fieldCards, assessment, classTags, beginOperation, tickOperation, tacticalPick, attackFactor, incomingFactor, operationLoss, stageBrief } from './stageTactics.js';
import { activeJobs, cadence, coverArea, protect, supportCast, tankUltimate, weaponHit, weight } from './professions.js';
import { volleyPlan, armVolley, volleyLoss, counterDamage, breakSalvo } from './siegeVolley.js';
import { planStoryFights, draftGuest, rallyDraft, inviteNow } from './storyFights.js';
import { josa } from './josa.js';
import { beginRoles, tickRoles, roleHit, roleTap, restTo, chipOf, songOf } from './roleBeats.js';   // 역할 박자(2026-12-29)
import { climbOn, beginLearn, learnTaken, learnDmg, learnGold, rankFight, rootCause, fromFlag, flagAid } from './climb.js';   // 배움 · 교전 평가(2026-12-30)
import { beginRelay, tickRelay, relayTap, relayOpen, relayAim, relayPicks, relayBest, relayGainOf, relayOn, relayCfg } from './relay.js';   // 이어치기(2026-12-30)
import { clearLine, contact, visible, strikeTarget, canStrike, canCharge, stepBefore, lob } from './terrain.js';
import { chooseCast, marked } from './bossArts.js';
// 연전(2026-11-26): 지도 이동 없이 내가 짠 덱이 교전을 연달아 치름. 교전은 실시간 자동(행동 게이지가 차면 공격),
// 이기면 정비(체력 일부 회복 · 보상 3개 중 1개 · 자리 바꾸기 · 합성), 마지막은 보스.
// 자리: 아군·적 모두 앞줄 3칸(0~2) + 뒷줄 3칸(3~5). 다키스트 던전처럼 앞줄이 먼저 맞고, 근접은 앞줄에서 제 힘을 냄.
// 난이도: 노멀 = 생명이 있어 지면 생명 -1 / 하드 = 한 번 지면 끝(보상 더 큼).
import { pressureAt, campPressure, beginCounter, normalTune } from './campaignPressure.js';
import { beginWard, strikeWard, trainFusions, forgeOptions, needsFusion, fused } from './fusionForge.js';
import { campaign, arrivalStage, featured, prepareChoices, beginLinks, triggerLinks } from './deckChoices.js';
import { makeRng } from './rng.js';
import { xpCfg, xpOf, xpNeed, xpGain, jobOf } from './growth.js';
import { makeUnit, merge as mergeAny } from './battle.js';
import { fuseNow, splitNow, tickFuse, tasteStart } from './fuse.js';
import { makeEnemy } from './waves.js';
import { recordBonds, tileDistance, computeMods, effDamage, effInterval, effBlock, emptyMods } from './mods.js';
import { hitDamage } from './combat.js';
import { findEffect, effectsOf } from './effects.js';
import { movesOf, a2Of, chargeUlt, ultName } from './moves.js';
import { rollTraits, inheritEvolve } from './traits.js';
import { lane, post, planSeats, ORDERS, LANES } from './lineup.js';
import { finishTactics, supportEvent } from './tacticReport.js';
import { gateLost, damageGate } from './bases.js';
import { beginLaneBases, inGateRange, raidingBase } from './laneBases.js';
import { beginSiege, tickSiege, siegeOn, sieging, hitGate, siegeEnd, siegeLimit, gateFrac, restoreRoster, swapIn, sneaking, inSight, sendSneak, callTank, guarding, eyeTarget, eyeTaken } from './siege.js';
import { beginHanta, hantaOn, PERKS as HANTA_PERKS, tickHanta, hantaPace, hantaTaken, hantaCalm, holdsBack, inReach } from './hanta.js';
import { beginFronts, tickFronts, laneTarget, lanePatient, giveOrder, mobilize, linePush, laneSpeed, defendLane } from './lanes.js';
import { interruptLine } from './laneMaps.js';
import { eco, rollOffer, chooseRelic } from './relics.js';
import { spellDef, spellCost } from './spells.js';
import { beforeUlt, ultEffects } from './ultResult.js';
import { roleUlt, tickUlt, ultDmgMul, ultInfo, isAway } from './ultimates.js';   // 역할별 필살기(ultimates.json)
import { mergeKind, mergeOdds } from './merge.js';
import { geneCtx } from './genes.js';
import { formationInfo, roleFromStyle, rolesOf } from './formation.js';
import { guardCfg, beginGuard, tickGuard, coverFor, partClash, tiredClash, resting, staysHome } from './bodyguard.js';   // 서로 지키기(2026-12-27)
import { fightKit, pickKit, castKit, restKit, kitPower, kitTick, kitCfg } from './kits.js';   // 영물·키메라 스킬셋(등급마다 열리는 칸)
import { beatOf, beatMove, countBeat, powOf, ultTurn } from './beat.js';   // 평타·강타·스킬·필살기의 박자와 위력
import { hyOf, isHybrid, jobsOf, hybridStyle, dutyOf, sideTurn, wantJob, ultNeedOf, pickUltPart, parentJobs } from './hybrid.js';   // 하이브리드 키메라: 두 부모의 일과 필살기
import { shapeOf, shapeAdv, pickShape, shapeSeats, laneDuel, laneScore, isBraceSeat, isVanguardSeat, counterOf } from './faceoff.js';   // 진영 대치(2026-12-04)
import { duelStart, duelHit, duelHeal, duelHeat, duelRoundEnd, swapAllowed, foeSwap, cpuSwapPick, cpuPlan, cpuShout, canShout, shoutHeal, dcfg, preyTag, BENCH_MAX } from './duelRules.js';
import { startOrders, markTarget, notePressure, pressureLoss, campaignStage } from './enemyOrders.js';
import { huntMode, requiredPrey, fieldHunter, predatorIds, huntRoster } from './predators.js';
import { mcfg, elemMult, enemyElement, foodChain, huntMatch, hitsOf, bodyOf, hitMult } from './matchup.js';
import { castEncounters, foeLooks, kinOf, lookName, lookSize } from './enemyKin.js';
import { nextBossMove, splashOf } from './bossMoves.js';
import { setRaidApi, raidEncStart, raidTick, raidBusy, raidHitMult, raidTakenMult, raidUlt, raidMarkOf, raidTapMax, raidHoldTime, raidBossDown, moveMiniboss, raidSlamFx, raidTap, bossFit, raidSpellCut } from './raid.js';
import { spellCdLeft, spellStartCd } from './magic.js';
import { slimePaths, readySlime, memoryBlock, pinParent, swallowProfile, slimeCfg, gradeOf, maxGens, splitShare, swallowCd, canSwallow, copyPower, growPct } from './slime.js';   // 슬라임 반전(slime.json)   // 마법 개편: 마법별 재사용 대기

// 3×3 자리: seat = 열×3 + 라인. 열 0 = 1열(브루저), 1 = 2열(딜러), 2 = 3열(응원·원거리). 라인 0 위 · 1 가운데 · 2 아래
export const SEATS = 9;
const FRONT = [0, 1, 2], MID = [3, 4, 5], BACK = [6, 7, 8];
export const colOf = (seat) => Math.floor((seat ?? 1) / 3);
export const laneOf = (seat) => (seat ?? 1) % 3;
// 원거리도 '딜러'라 2열 먼저(2026-11-27: 어린 여우가 응원 칸에 서던 문제)
const COL_ORDER = { bruiser: [0, 1, 2], skirm: [1, 0, 2], ranged: [1, 2, 0], support: [2, 1, 0] };
const LANE_ORDER = [1, 0, 2];
/** 역할에 맞는 추천 자리 순서(열 우선, 라인은 가운데 → 위 → 아래) */
export const seatOrder = (style) => (COL_ORDER[style] ?? COL_ORDER.skirm).flatMap((c) => LANE_ORDER.map((l) => c * 3 + l));
const isFront = (seat) => colOf(seat) === 0;
const NEXT = { young: 'teen', teen: 'adult' };
const fail = (reason) => ({ ok: false, reason });

/** Settings with defaults (config.gauntlet). */
// 공격 주기와 별도로 관리하는 연전 밸런스. 배율 1은 원래 수치를 유지한다.
const BALANCE = {
  stage: { young: 0.41, teen: 0.68, adult: 1, spirit: 1.32 },
  dealer: { young: 0.53, teen: 0.78 },
  enemyHp: 0.42, bossHp: 0.50, openingHp: 0.53, openingBossHp: 0.63, enemyAttack: 0.85,
  tankDefense: 8, clashHit: 0.62, clashUlt: 0.72, fixedSkill: 0.45, bonusKnee: 40,
  chimera: { dealer: 126, bruiser: 82, support: 58 }, slime: 0.55,
};
const balanceOf = data => data.config.gauntlet?.balance ?? BALANCE;
export const balanceDefaults = () => structuredClone(BALANCE);
// 한 번의 동기 전투 갱신 중에는 같은 설정을 사용한다. 매 유닛·타격마다
// 큰 기본 설정을 새로 만들지 않고, 다음 갱신에서는 변경된 설정을 다시 읽는다.
let tickingData, tickingConfig;
/** 화면 한 장을 그리는 동안에도 같은 설정을 씀(장마다 수십 번 새로 만들던 것) */
export function withConfig(data, run) {
  const d = tickingData, c = tickingConfig; tickingData = null; tickingConfig = gcfg(data); tickingData = data;
  try { return run(); } finally { tickingData = d; tickingConfig = c; }
}
export function gcfg(data) {
  if (data === tickingData && tickingConfig) return tickingConfig;
  return {
    encounters: 12, startUnits: 3, squadMin: 2, squadMax: 6, timeLimit: 60, healPct: 30, restBackPct: 50, life: 5,
    stagger: 0.15, enemyHp: 20, enemyAtk: 1.5, bossHp: 4, bossAtk: 1, growth: 0.05, atkGrowth: 0.04, squash: 0.55, summonCap: 2, bossBase: 6000, bossTune: { boss_bone: { hp: 0.45, atk: 0.55 } }, minionHp: 0.5, summonerHp: 0.7, bossSquad: 3, healMult: 0.3, hardHp: 1, lossRevive: 80, mvpGrow: true, stageHpPow: 0.5, stageAtkPow: 0.4, zeroAttack: 4, zeroInterval: 1.3,
    backMelee: 0.5, frontRanged: 0.75, supportDmg: 0.6, rangedDmg: 0.8, multCap: 1.85, taunt: 2, startStage: 'young', manaRegen: 0.6,
    hardEssence: 1.5, hardShards: 2, lowStars: 5,
    // 지휘·지구본 찜·무제한 도전·일일 도전(2026-11-28)
    command: { on: true, uses: 2, dur: 6, cd: 2, bonus: 15 }, globeWish: 2,
    endless: { first: [0, 1, 3, 5, 8, 11], pick: [5, 8, 11], segHp: 0.12, segAtk: 0.08, loopTier: ['normal', 'hard', 'hardcore', 'god'] },
    daily: { tier: 'hard', shards: 12 },
    clashRate: 0.5, clashNoise: 1, clashLean: 0.6, clashBoss: 0.6, gangMax: 2, gangPower: 0.5, charge: 1.1, protectCd: 3,
    // 적 역할(우리와 같은 문법): bruiser 힘겨루기 / skirm 뒷줄 노리고 치고 빠지기 / ranged 뒤에서 쏨 / support 자기 편 거들기
    enemyRole: { normal: 'bruiser', tough: 'bruiser', zombie: 'bruiser', swarm: 'bruiser', skeleton: 'bruiser', miniboss: 'bruiser',
      fast: 'skirm', ghost: 'skirm', flying: 'ranged', bat: 'ranged', wisp: 'ranged', healer: 'support',
      boss_boar: 'bruiser', boss_shadow: 'bruiser', boss_bone: 'bruiser', boss_frost: 'bruiser', boss_bat: 'ranged', boss_lich: 'support' }, guardChance: 0.6, guardTaken: 0.6, peelChance: 0.7, peelDmg: 0.8, peelStun: 0.6, clashBonus: 1.5, clashStun: 1, clashEnemy: 1, assistPush: 0.05, cheerPush: 0.12, goldWin: 8, goldPerEnc: 2, goldLose: 5, reviveCost: 15, reviveUp: 0.5, releaseGold: 3, collapseTaken: 35, collapseStun: 0.8, growLv: { teen: 4, adult: 99 }, relicAll: 4, skirmBack: 0.4, supDmg: 30, supTaken: 20,
    // 적 등급(색): 뒤 스테이지일수록 푸른·붉은·검은 적이 섞여 나옴(체력·공격 ↑) — 긴장감
    ranks: [null, { prefix: '푸른', tint: 0x7fb8ff, hp: 1.25, atk: 1.15 }, { prefix: '붉은', tint: 0xff7a6a, hp: 1.55, atk: 1.3 }, { prefix: '검은', tint: 0x9a7cff, hp: 1.9, atk: 1.5 }],
    rankChance: [[0, 0, 0], [0, 0, 0], [0.08, 0, 0], [0.15, 0.04, 0], [0.18, 0.07, 0], [0.22, 0.1, 0.02], [0.25, 0.12, 0.03], [0.26, 0.14, 0.05], [0.28, 0.16, 0.06], [0.3, 0.18, 0.08], [0.3, 0.2, 0.1], [0.3, 0.22, 0.12]],
    // 신화·키메라 필살기(2026-11-26): 피해만이 아니라 동물 특성에 맞게 판을 바꿈. 게이지 ×ultSlow, 교전마다 한 마리 ultMax번
    // 2026-11-27 사용자 "보는 맛이 있게 적당히 하고 위력을 낮춰서 여러가지 기술 자주": 게이지 2배 빠르게(ultSlow 2→1), 교전마다 3번(1→3), 피해 1.2→0.7, 부가 효과 ×0.6
    // 2026-11-27 밤 "필살기 더 자주": 게이지 절반에서 발동(ultSlow 1→0.5), 교전당 3→6번
    ultSlow: 0.5, ultMax: 6, ultDmg: 0.7, ultPow: 0.6,
    // 2026-12-06 "캐릭터들 게이지 모이면 필살기": 모든 동물이 필살기 게이지를 모음. 차면 머리 위 ⚡, 동물을 톡 누르면 다음 공격이 필살기(auto초 뒤엔 저절로).
    // 단계가 낮을수록 게이지가 느리고(need ×) 약하고(pow ×) 교전당 횟수(max)가 적음. 신화·키메라(myth)는 예전 값 그대로(누르기만 생김).
    allUlt: { on: true, auto: 5, need: { young: 2.6, teen: 2.2, adult: 2, myth: 1 }, pow: { young: 0.3, teen: 0.4, adult: 0.5, myth: 1 }, max: { young: 1, teen: 1, adult: 2, myth: 6 } },
    // growLv.adult 99: 레벨로는 성장기까지만 출전(성체로 시작하면 바로 신화급·키메라가 태어나서)
    // 종마다 장점·단점(연전): hp·dmg·interval·taken %, dodge(피하기 더함), heal(응원 회복 배수), push(힘싸움 미는 힘 배수)
    speciesTune: {
      // mul = 피해 배수(곱). 2026-11-29 역할 균형: 딜러는 탱커의 두 배 반~세 배, 탱커는 맞는 몫, 응원은 살리고 북돋는 몫(같은 덱 안에서 한 마리당 넣은 피해 기준, 봇 측정)
      // 🛡 탱커
      bear: { mul: 0.49, hp: 20, interval: 25, pro: '가장 튼튼한 벽. 셋까지 붙잡고, 쓰러질 듯하면 버텨요', con: '느리고 피해가 약함' },
      bison: { mul: 0.53, push: 1.15, taken: 10, pro: '힘싸움 최강. 들이받아 밀어붙여요', con: '맞으면 더 아픔' },
      dog: { mul: 0.36, interval: -15, hp: 5, dodge: 0.08, pro: '빠르게 물고 늘어지고 날쌔게 피해요. 브루저 가운데 가장 많이 때려요', con: '탱커 가운데 몸이 약함' },
      ant: { mul: 0.57, taken: -15, interval: -15, pro: '작지만 단단한 껍질·빠른 집게, 떼로 낚아챔', con: '체력이 낮음' },
      frog: { mul: 0.72, interval: 5, hp: 25, push: 1.1, pro: '뛰어드는 적을 혀로 낚는 방해꾼', con: '느리고 피해가 약함' },
      bighorn: { mul: 0.59, taken: -15, dmg: 0, push: 1.2, pro: '박치기로 밀치고 기절시켜요. 단단해요', con: '피해가 가장 약함' },
      // ⚔ 딜러
      tiger: { mul: 0.68, hp: -5, pro: '근접 한 방이 가장 세요. 한 놈씩 확실히', con: '탱커에게 잘 붙잡힘' },
      wolf: { mul: 0.8, pro: '무리 사냥꾼. 친구들 피해를 올리고 표적을 약하게 해요', con: '혼자일 땐 평범' },
      eagle: { mul: 0.64, interval: 10, pro: '느리지만 큰 한 방, 날아서 안 붙잡힘', con: '아주 느림' },
      crow: { mul: 0.5, hp: 15, interval: -20, pro: '멀리서 콕콕 빠르게 쪼아요. 같은 적을 쫄수록 아프고, 날아서 안 붙잡혀요', con: '한 방이 약함 · 표적이 바뀌면 처음부터' },
      fox: { mul: 1.13, hp: 30, dodge: 0.15, pro: '독을 묻히고 잘 피하는 재주꾼', con: '맞으면 금방 쓰러짐' },
      monkey: { mul: 1.47, hp: 30, dodge: 0.1, interval: 10, pro: '한 번에 둘을 맞히고 꼬리로 낚아챔', con: '한 방은 약함' },
      // 뱀(2026-12-13 추가, 메두사 쪽 딜러): 새 기준(2026-12-13 역할별 공격력 조정)에서 원거리 딜러 평균(성체 약 64)에 맞춤, 독 + 돌 눈빛으로 굳힘
      snake: { mul: 0.83, pro: '멀리서 독을 묻히고 눈빛으로 적을 굳혀요', con: '느리고 몸이 약함' },
      // ✚ 응원
      rabbit: { mul: 0.42, heal: 0.75, dodge: 0.15, dmg: 10, hp: 20, pro: '엄청 빠르게 치며 적을 늦추고 잘 피함', con: '회복은 약함' },
      rooster: { mul: 0.42, heal: 2.0, hp: 10, pro: '회복이 가장 커요. 모두를 빠르게 치료해요', con: '몸이 약함' },
      grasshopper: { mul: 0.65, push: 1.6, hp: 20, heal: 1.0, pro: '노래로 힘싸움을 크게 밀어 줌', con: '몸이 아주 약함' },
    },
    // 잡아채기: 후열을 노리고 들어오는 딜러를 낚아채는 동물(우리: 개구리 혀·원숭이 꼬리·개미 떼 / 적: 좀비 손·해골 손·뼈 보스)
    catchers: { frog: 'tongue', monkey: 'tail', ant: 'swarm' }, eCatchers: { zombie: 'hand', skeleton: 'bone', boss_bone: 'bone', boss_lich: 'shadow' },
    snatchCd: 7, snatchChance: 0.75, eSnatchChance: 0.5, snatchStun: 1.2, snatchPin: 2.5, deepT: 3, deepTaken: 20, backstab: 1.3, deepFocus: 0.45, sellWeak: 25, extraCost: 15, extraUp: 1, extraMax: 2, globeReroll: 8, globeRerollUp: 6, globeRerollMax: 3, squadMaxTier: { normal: 6, hard: 7, hardcore: 8, god: 9 }, bossSquadTier: { normal: 3, hard: 4, hardcore: 5, god: 6 }, tierMul: { hard: { hp: 1, atk: 1 }, hardcore: { hp: 1, atk: 1 }, god: { hp: 1, atk: 1 } }, reviveSkill: { hp: 35, delay: 1.2, perEnc: 1, shield: 2 }, cleanseCd: 6, pouchMax: 150, pouchTake: 40, potionCost: 10, potionHeal: 35, trainCost: 20, trainDmg: 10, trainMax: 3,
    // 붙잡기: 남는 정원이 있는 탱커는 같은 라인 딜러에게 붙어 후열 노리기를 막음. 고급 딜러(나는 동물·신화·키메라·날쌘 종 성장기 이상)는 빠져나감
    slippery: ['fox', 'monkey', 'rabbit'], eSlippery: ['ghost', 'bat', 'boss_bat'], enemyCap: { bruiser: 2, boss: 3 },
    // 역전 각성(약할수록 큼), 주인공(선택과 집중), 무쌍 견제(한 마리가 피해를 독식하면 적이 집중)
    awakenHp: 0.35, awakenAllies: 0.5, awakenBase: 30, awakenWeak: 70, awakenSpeed: 25, awakenHeal: 0.5,
    starDmg: 30, starHp: 20, starOthers: -10, focusShare: 0.55, focusAfter: 8, focusTaken: 15, focusChance: 0.5,
    // 수싸움 배우기: 스테이지별 단계 0 = 앞라인 힘싸움만(돌파 없음), 1 = 수업(교전 번호별 'wall' 앞이 안 뚫림 → 후열 노리기 / 'dive' 우리가 당함 → 지키기), 2 = 자유
    tacticLevel: { 'forest-1': 0, 'forest-2': 1 }, lessons: { 'forest-2': { 2: 'wall', 4: 'dive' } }, lessonWallHp: 1.5, globeTeenAt: 5, adultMeals: 2, diveMarkAt: 0.55, diveGap: 5, interceptChance: 0.6, diveBonus: 1.6, diveStun: 0.8, holdGuardPush: 0.3, holdGuardChance: 0.5, interceptStun: 0.7, guardFreePush: 0.5, isolateTaken: 20, isolatePush: 0.7,
    // 수싸움: 우리 쪽 돌파꾼(사냥)·요격꾼 기본값, 적 돌파꾼, 도발(지키면서 힘싸움을 안 놓침), 벽 통과(지키기 무시)
    // 돌파 몸놀림(2026-11-27): 순간이동 대신 달려들기(dash)·점프(jump)·날아들기(fly). 막는 쪽은 막아서기(block)·다리걸기(trip)·발목잡기(grab)
    //  달려들기 → 막아서기 또는 다리걸기(넘어짐) · 점프 → 발목잡기(끌려 떨어짐) · 날아들기 → 발목잡기만(반은 빠져나감)
    diveJump: ['fox', 'rabbit', 'monkey', 'frog', 'grasshopper'], diveFly: ['crow', 'eagle', 'bat', 'boss_bat', 'flying', 'ghost', 'wisp'],
    tripChance: 0.5, flyEscape: 0.5, tripStun: 1.1, tripHurt: 0.06,
    hunters: ['tiger', 'wolf', 'monkey', 'eagle', 'fox'], interceptors: ['rabbit', 'bighorn', 'ant'], taunters: ['bear', 'bison'], teamwork: true, tauntChance: .8, tauntImmunity: .2,
    enemyDivers: ['fast', 'ghost', 'bat', 'boss_bat'], phasers: ['ghost'], enemyGuards: ['skeleton', 'tough'],
    temper: { dive: { diveChance: 0.9, guard: 0.15 }, wall: { diveChance: 0.4, guard: 0.5 }, mixed: { diveChance: 0.65, guard: 0.3 }, lessonWall: { diveChance: 0, guard: 0.15 }, lessonDive: { diveChance: 1, guard: 0.3 } }, hardHeal: 15, clashHold: { on: false /* 2026-12-13 "힘싸움 돕는 기능 없애줘": 꾹 누르기 끔(필살기 줄은 저절로 참) */, rate: 0.2, pool: 6, charge: 0.22, idle: 0.05, push: 0.4, stun: 0.6, dmg: 1.2, auto: 4 }, lineGimmick: { brace: 10, beat: 30, gap: 1.15, gapSharp: 1.3 }, eliteChance: 0.35, eliteHp: 1.3, bossPhase2: true, stanceEvery: 2.5, stancePref: 0.45, stanceNative: 0.15, cheerHeal: 3, dodge: 0.25, ...(data.config.gauntlet ?? {}),
  };
}

const aliveU = (u) => u && !u.down && !u.resting;
const aliveE = (e) => e && e.hp > 0;
export const unitsIn = (state) => state.seats.map((uid) => state.field.find((u) => u.uid === uid) ?? null);
export const fighters = (state) => unitsIn(state).filter(aliveU);
export const enemiesIn = (state) => state.eSeats.map((eid) => state.enemies.find((e) => e.eid === eid) ?? null);
/** 싸움 모양: 브루저 = 힘겨루기, 근접 딜러·기술 = 치고 빠지기, 원거리·응원 = 뒤에서 거들기 */
export const roleOfEnemy = (g, id, def) => g.enemyRole?.[id] ?? def?.role ?? g.enemyRole?.[def?.like] ?? (def?.flying ? 'ranged' : def?.heal ? 'support' : 'bruiser');
/** 원래 싸움 모양(태세 없이) */
/** 빌드(고급자 전용, 기본은 추천=null): 역할 모양(style)과 덤·벌. 근접 동물은 melee, 원거리는 ranged 목록에서 고름
 *  dodge = 맞붙어 있어도 피하는 확률, heal = 응원 회복 배수 */
export const BUILDS = {
  tank: { icon: '🛡', name: '탱커', style: 'bruiser', hp: 25, dmg: -15, tip: '튼튼하게 앞에서 버팀' },
  tankdeal: { icon: '🛡⚔', name: '탱딜', style: 'bruiser', hp: 5, dmg: 15, taken: 10, tip: '앞에서 버티며 세게 침' },
  dodgetank: { icon: '💨', name: '회피탱', style: 'bruiser', hp: -15, dodge: 0.35, tip: '앞에서 요리조리 피함' },
  dealtank: { icon: '⚔🛡', name: '딜탱', style: 'skirm', hp: 20, dmg: -5, taken: -15, dodge: 0, tip: '덜 피하지만 잘 안 쓰러짐' },
  deal: { icon: '⚔', name: '딜러', style: 'skirm', hp: -15, dmg: 20, tip: '치고 빠지며 세게' },
  ranged: { icon: '🏹', name: '원딜', style: 'ranged', tip: '뒤에서 쏨' },
  sniper: { icon: '🎯', name: '저격', style: 'ranged', dmg: 45, interval: 35, tip: '느리지만 한 방이 큼' },
  support: { icon: '✚', name: '응원', style: 'support', dmg: -45, heal: 1.1, tip: '앞 친구를 살림' },
  battlecheer: { icon: '✚⚔', name: '전투응원', style: 'support', dmg: -15, heal: 0.5, tip: '응원하며 같이 싸움' },
};
/** 작은 몸 피하기(2026-11-27): 몸이 작을수록(기본 체력이 낮을수록) 잘 피함 — 체력 차이를 다른 장점으로 메움. 힘싸움 중엔 반만 */
export function smallDodge(u, data) {
  const sc = data?.config?.gauntlet?.smallBody;
  if (!sc || !u || u.kind === 'weak') return 0;
  const ids = u.kind === 'chimera' ? u.parts ?? [] : [u.speciesId];
  const hp = ids.reduce((a, id) => a + (data.unitById[id]?.hp ?? sc.ref), 0) / Math.max(1, ids.length);
  return Math.max(0, Math.min(sc.max, (sc.ref - hp) / sc.span));
}
/** 화면용 수치: ❤ 체력 · ⚔ 공격(한 번) · ⚡ 빠르기(1초에 몇 번) · 🛡 막기(받는 피해 줄임 %) · 💨 피하기 % */
export function statLine(u, data) {
  const g = gcfg(data);
  const def = -((styleOf(u) === 'bruiser' ? -balanceOf(data).tankDefense : 0) + (u.mods?.taken ?? 0) + (u.stance === 'tank' ? (isNative(u, 'tank') ? -35 : -25) : 0) + sideGuard(u, data));
  const bd = u.kind === 'base' && u.build ? BUILDS[u.build]?.dodge : undefined;
  const dodge = Math.max(0, Math.min(0.6, (bd != null ? bd : styleOf(u) === 'skirm' ? g.dodge : 0) + (tuneOf(u, g)?.dodge ?? 0) + smallDodge(u, data) + (findEffect(u,'evade')?.percent ?? 0)/100 + (u.mods?.dodge ?? 0)/100));
  return { hp: Math.round(u.maxHp ?? u.stats.hp), atk: Math.round(effDamage(u)), spd: Math.round((1 / effInterval(u)) * 10) / 10, def: Math.round(def), dodge: Math.round(dodge * 100) };
}
/** 덱 화면용: 종·단계·빌드의 기본 수치(전투 덤 제외) */
export function previewAnimal(data, speciesId, stage = 'young', build = null, grade = null) {
  const r = stage === 'chimera' ? data.recipeById?.[speciesId] : null;   // 동행 키메라: stage 'chimera'
  const u = makeUnit({ nextUid: 1, talents: [], favor: {}, levels: {}, relics: [] }, data, r ? { kind: 'chimera', speciesId, stage: 'adult', parts: [...r.parts], traits: [], ...(grade ? { grade } : {}) } : { kind: 'base', speciesId, stage, parts: null, traits: [], ...(grade ? { grade } : {}) });
  u.build = build; applyBuild(u);
  const m = { ...(u.extraMods ?? {}) };
  const tn = tuneOf(u, gcfg(data));
  setAttack(u, tn, data);
  if (tn) for (const k of ['hp', 'dmg', 'interval', 'taken']) if (tn[k]) m[k] = (m[k] ?? 0) + tn[k];
  u.maxHp = Math.round(u.stats.hp * (1 + (m.hp ?? 0) / 100));
  u.mods = { ...emptyMods(), dmg: m.dmg ?? 0, taken: m.taken ?? 0, interval: m.interval ?? 0 };
  u.hp = u.maxHp;
  return u;
}
export function previewStats(data, ...args) {
  return statLine(previewAnimal(data, ...args), data);
}
export const BUILD_SETS = { melee: ['tank', 'tankdeal', 'dodgetank', 'dealtank', 'deal'], ranged: ['ranged', 'sniper', 'support', 'battlecheer'] };
export const buildSet = (u) => (u.kind !== 'base' ? null : u.stats.range > 1 || u.stats.role === 'buffer' ? 'ranged' : 'melee');
/** 빌드의 덤·벌을 mods에 넣을 꼴로(u.extraMods) */
export function applyBuild(u) {
  const b = u.kind === 'base' && u.build ? BUILDS[u.build] : null;
  u.buildMods = b ? { hp: b.hp ?? 0, dmg: b.dmg ?? 0, taken: b.taken ?? 0, interval: b.interval ?? 0 } : null;
  u.extraMods = u.buildMods;
  return u;
}
/** 종 장단점(키메라는 첫 부위 종을 따름) */
export const tuneOf = (u, g) => u.kind === 'chimera' ? null : g.speciesTune?.[u.speciesId] ?? null;

// 연전과 덱에서 같은 한 방 수치를 쓴다. 키메라는 첫 재료의 배율 대신 자신의 역할과 공격 간격을 쓴다.
function setAttack(u, tune, data) {
  const balance = balanceOf(data);
  u.bonusKnee = balance.bonusKnee;
  u.dmgK = attackScale(u, tune, balance);
}
function attackScale(u, tune, balance) {
  if (u.kind === 'chimera') {
    const role = roleFromStyle(baseStyle(u));
    const power = balance.chimera[role];
    const pace = Math.max(0.75, Math.min(1.2, u.stats.interval / 1.4));
    const grade = 1 + 0.085 * ((u.stats.grade ?? 1) - 1);
    const hit = power * pace * grade * (u.stats.cross ? 1.13 : 1);
    return hit / Math.max(1, u.stats.damage);
  }
  if (u.kind !== 'base') return balance.slime;
  const role = roleFromStyle(baseStyle(u));
  const stage = (role === 'dealer' ? balance.dealer[u.stage] : null) ?? balance.stage[u.stage] ?? 1;
  // 영물 등급 배수는 원래 능력치에 포함돼 있다. 높은 등급에서 한 방만 급증하지 않도록 완화한다.
  const grade = u.stage === 'spirit' ? (u.stats.grade ?? 1) : 1;
  const growth = stage * (1 - (grade - 1) * 0.055);
  let mul = tune?.mul ?? 1;
  if (u.build && role !== roleFromStyle(baseStyle({ ...u, build: null }))) {
    // 다른 역할로 바꿨을 때도 그 역할의 초당 피해 범위에 맞춘다. 빌드 자체 보너스는 mods에서 적용.
    const pace = u.stats.interval * (1 + (tune?.interval ?? 0) / 100);
    const base = { dealer: 71, bruiser: 31, support: 29 }[role] * pace;
    const adult = { young: 1 / 1.65, teen: 1.3 / 1.65, adult: 1 }[u.stage] ?? (0.97 + 0.16 * (grade - 1));
    mul = base * adult / Math.max(1, u.stats.damage);
  }
  return mul * growth;
}
/** 주인공(선택과 집중): 정비 때 한 마리를 고르면 그 동물만 세지고 나머지는 조금 약해짐. 같은 동물을 다시 누르면 해제 */
export function setStar(state, data, uid) {
  const u = [...state.field, ...state.bench].find((x) => x && x.uid === uid);
  if (!u) return fail('notFound');
  state.star = state.star === uid ? null : uid;
  refreshMods(state, data);
  return { ok: true, star: state.star };
}
/** 빌드 고르기: 추천(null) → 목록 차례로 → 추천 */
export function cycleBuild(state, data, uid) {
  const u = [...state.field, ...state.bench].find((x) => x && x.uid === uid);
  if (!u) return fail('notFound');
  const set = buildSet(u);
  if (!set) return fail('noBuild');
  const list = [null, ...BUILD_SETS[set]];
  u.build = list[(list.indexOf(u.build ?? null) + 1) % list.length];
  u.tactic = null;
  state.builds[u.speciesId] = u.build;
  applyBuild(u); refreshMods(state, data);
  return { ok: true, build: u.build };
}
// 종마다 어울리는 싸움 모양(사거리보다 먼저): 개구리는 긴 혀를 가진 브루저
const SPECIES_STYLE = { frog: 'bruiser' };
const naturalStyle = (u) => (u.kind === 'base' && u.build && BUILDS[u.build] ? BUILDS[u.build].style : SPECIES_STYLE[u.kind === 'chimera' ? null : u.speciesId] ?? (u.stats.role === 'buffer' ? 'support' : u.stats.range > 1 ? 'ranged' : u.stats.role === 'bruiser' ? 'bruiser' : u.stats.role === 'buffer' ? 'support' : u.stats.role === 'weak' ? 'support' : 'skirm'));
export const baseStyle = (u) => hybridStyle(u, naturalStyle(u));
/** 작전(정비 때 고름): 브루저 버티기/지키기, 딜러 사냥/요격, 응원 앞/뒤. 없는 역할은 null */
export const TACTICS = { bruiser: ['hold', 'guard'], skirm: ['help', 'hunt', 'intercept'], support: ['front', 'back'], ranged: ['hold', 'hunt'] };
/** 작전 이름(한 단어)·아이콘: 화면과 안내에 씀 */
export const TACTIC_LABEL = { hold: '💪 버티기', guard: '🛡 지키기', help: '🤝 돕기', hunt: '🎯 사냥', intercept: '✋ 요격', front: '📣 앞', back: '🧿 뒤' };
export function defaultTactic(u, g) {
  const st = baseStyle(u), ids = u.kind === 'chimera' ? u.parts ?? [] : [u.speciesId];
  if (st === 'skirm') return ids.some((id) => g.interceptors.includes(id)) ? 'intercept' : 'hunt';
  if (st === 'ranged') return ids.some((id) => g.hunters.includes(id)) ? 'hunt' : 'hold';
  return TACTICS[st]?.[0] ?? null;
}
export const tacticOf = (u, g) => { const opts = TACTICS[styleOf(u)]; if (!opts) return null; return opts.includes(u.tactic) ? u.tactic : defaultTactic(u, g); };
export function cycleTactic(state, data, uid) {
  const u = [...state.field, ...state.bench].find((x) => x && x.uid === uid);
  if (!u) return fail('notFound');
  if (state.tLevel === 0) return fail('locked');
  const g = gcfg(data), opts = TACTICS[styleOf(u)];
  if (!opts) return fail('noTactic');
  const cur = tacticOf(u, g);
  u.tactic = opts[(opts.indexOf(cur) + 1) % opts.length];
  return { ok: true, tactic: u.tactic };
}
/** 난이도 사다리: 노멀 → 하드 → 하드코어(정예 2배·짐작 없음·회복 ↓) → 신계(하드코어 + 매주 바뀌는 신의 규칙) */
export const GOD_RULES = {
  giants: { name: '거인의 주간', desc: '적이 모두 🛡 벽이에요. 힘싸움으로 밀어야 해요' },
  swarm: { name: '날쌘 주간', desc: '적 ⚔ 돌파꾼이 두 배로 자주 노림' },
  noTaunt: { name: '도발 금지', desc: '도발이 안 듦, 지키기만 남음' },
  heroes: { name: '영웅의 주간', desc: '역전 각성이 두 번, 더 크게' },
  myth: { name: '신화의 주간', desc: '신화급·키메라 피해 +40%, 나머지 -15%' },
  glass: { name: '유리 주간', desc: '양쪽 다 피해 1.5배' },
};
/** 이번 주 신의 규칙(월요일마다 바뀜, 모두 같음) */
export function godRuleOf(ms) { const keys = Object.keys(GOD_RULES); const week = Math.floor((ms / 86400000 + 3) / 7); return keys[week % keys.length]; }
export const weekKey = (ms) => `w${Math.floor((ms / 86400000 + 3) / 7)}`;
const rule = (state, k) => state.godRule === k;

/**
 * 일일 도전(2026-11-28 "일일도전도 추가해줘(특별한 미션, 어려운)"): 날마다 스테이지 하나 + 특별한 미션 하나. 한 번 지면 끝(하드 바탕), 적은 날짜로 정해져 모두 같음.
 * 미션은 신계 규칙과 같은 자리(state.godRule)에 실림.
 */
export const DAILY_RULES = {
  trio: { name: '삼총사', desc: '처음 세 마리로 끝까지 가요. 새 친구를 뽑을 수 없어요' },
  bare: { name: '맨몸', desc: '유물을 얻을 수 없어요. 들고 온 유물도 두고 가요' },
  famine: { name: '흉년', desc: '먹이가 없어요. 합치거나 활약해야 자라요' },
  rush: { name: '번개 작전', desc: '교전 시간이 절반이에요. 못 끝내면 남은 체력으로 정해요' },
  giants: { name: '거인의 날', desc: '적이 모두 🛡 벽이에요. 힘싸움으로 밀어야 해요' },
  swarm: { name: '날쌘 날', desc: '적 ⚔ 돌파꾼이 두 배로 자주 뒷줄을 노림' },
  glass: { name: '유리의 날', desc: '양쪽 다 피해가 1.5배예요. 먼저 맞으면 져요' },
};
/** 한국 시간 기준 날짜 번호(자정에 바뀜) */
export const dayKey = (ms) => Math.floor((ms + 9 * 3600000) / 86400000);
/** 오늘의 도전: 미션·스테이지·시드. open = 고를 수 있는 스테이지 수(깬 데까지) */
export function dailyOf(ms, data, open = 12) {
  const day = dayKey(ms), keys = Object.keys(DAILY_RULES), stages = data.stages.filter((x) => x.boss && x.id !== 'arena');
  const n = Math.max(1, Math.min(stages.length, open));
  const mix = (day * 2654435761) >>> 0;
  return { day, rule: keys[day % keys.length], stageId: stages[(mix >>> 7) % n].id, seed: 100000 + (mix % 900000) };
}


/**
 * 지휘: 표적 찍기(2026-11-28 "교전 중 지휘 버튼 하나"). 적 하나를 찍으면 dur초 동안 힘싸움 중이 아닌 우리 동물이 그 적부터 치고,
 * 그 적이 받는 피해 +bonus%. 교전마다 uses번, 한 번 쓰면 cd초 뒤에 다시.
 */
export const commandLeft = (state, data) => { const C = gcfg(data).command; return C?.on && !state.duel && !state.hanta ? Math.max(0, C.uses + (eco(state, data, 'cmdPlus') ?? 0) - (state.cmdUsed ?? 0)) : 0; };
export const commandTarget = (state) => { const c = state.cmd; if (!c || state.time >= c.until) return null; const e = findE(state, c.eid); return aliveE(e) && !isAway(e) ? e : null; };
// The preview and the attack chooser use the same targeting constraints.
function forcedTarget(state, u) {
  for (const id of [u.diveMark?.eid, u.pinnedBy]) {
    if (id == null) continue;
    const e = findE(state, id);
    if (aliveE(e) && !isAway(e)) return e;
  }
  return null;
}
export const reachesAir = u => !!u.stats.canHitFlying || u.stats.range > 1;
export function focusBlock(state, u, e) {
  if (!aliveE(e) || isAway(e)) return 'away';
  if (!visible(state,u,e)) return 'hidden';
  const fixed = forcedTarget(state, u);
  if (fixed) return fixed.eid === e.eid ? null : 'locked';
  const clash = styleOf(u) === 'bruiser' && clashOfU(state, u.uid);
  if (clash && clash.eid !== e.eid) return 'locked';
  if (e.flying && !reachesAir(u)) return 'air';
  return null;
}
export function wetlandLine(s) {
  const team=fighters(s);
  const air=team.filter(reachesAir).length;
  const front=team.filter(u=>Math.floor(u.seat/3)===0).length;
  return '박쥐왕 대비 · 공중 공격 '+air+'마리 · 앞줄 빈칸 '+Math.max(0,3-front);
}

export function wetlandTip(s) {
  if(s.stage?.id!=='forest-2' || s.special || s.duel) return null;
  const team=fighters(s);
  if(!team.some(reachesAir)) return {advice:'공중 공격이 필요해요. 사정거리 2칸 이상인 친구를 영입하세요.'};
  if(!team.some(u=>Math.floor(u.seat/3)===0)) return {advice:'앞줄이 비었어요. 막기 역할의 친구를 앞에 놓으세요.'};
  if(team.filter(reachesAir).length<2) return {advice:'공중 공격은 한 마리뿐이에요. 사정거리 2칸 이상인 친구를 한 마리 더 준비해요.'};
  if(team.length < (s.plan[s.enc]?.ids?.length ?? 0)) return {advice:'적이 더 많아요. 영입 후 빈자리를 채우세요.'};
  return null;
}
export function commandPreview(state, e) {
  const members = fighters(state).map(u => ({ uid:u.uid, block:focusBlock(state,u,e) }));
  const count = members.filter(x => !x.block).length;
  return { members, count, label:(e.flying ? '공중 ' : '집중 ') + count + '/' + members.length };
}

export function commandBlockG(state, data, eid) {
  const C = gcfg(data).command;
  if (!C?.on || state.duel || state.hanta) return 'off';   // 한타 전장의 지휘는 돌격 하나(hanta.js)
  if (state.phase !== 'fight' || state.charging) return 'notFight';
  const e = findE(state, eid);
  if (!aliveE(e) || isAway(e)) return 'noTarget';
  if (state.fronts && !fighters(state).some(u=>visible(state,u,e))) return 'hidden';
  if (commandLeft(state, data) <= 0) return 'noUses';
  if (state.time < (state.cmdAt ?? -99) + C.cd) return 'cd';
  return null;
}

export function commandLane(state,data,i,id) {
  const C=gcfg(data).command;
  if (!state.fronts || state.duel || !C?.on) return fail('off');
  if (state.phase!=='fight'||state.charging) return fail('notFight');
  if (!Number.isInteger(i)||!LANES[i]||!Object.hasOwn(ORDERS,id)) return fail('noTarget');
  if (!commandLeft(state,data)) return fail('noUses');
  if (state.time < (state.cmdAt??-99)+C.cd) return fail('cd');
  const targets=mobilize(state,i,id,styleOf);
  if (!targets.length) return fail('noTarget');
  state.cmdUsed=(state.cmdUsed??0)+1;
  state.cmdAt=state.time;
  giveOrder(state,i,id,targets);
  dstat(state,'command');
  say(state,LANES[i]+' 길 · '+ORDERS[id][0]);
  return {ok:true,left:commandLeft(state,data)};
}

export function commandFocus(state, data, eid) {
  const why = commandBlockG(state, data, eid);
  if (why) return fail(why);
  const C = gcfg(data).command, e = findE(state, eid);
  state.cmdUsed = (state.cmdUsed ?? 0) + 1; state.cmdAt = state.time;
  state.cmd = { eid, until: state.time + C.dur };
  dstat(state, 'command');
  state.events.push({ type: 'command', eid, dur: C.dur, left: commandLeft(state, data) });
  say(state, `🎯 ${e.name}부터!`);
  // 슬라임 변신 지정: 아직 변신 안 한 슬라임은 찍은 적의 모습으로
  if (slimeCfg(data)) for (const u of fighters(state)) if (u.kind === 'weak' && !u.copyTried) slimeCopy(state, data, u, e);
  return { ok: true, left: commandLeft(state, data) };
}

/** 손맛: 빨간 화살표로 노려진 우리 동물을 톡 누르면 1.2초 보호막(한 번 노릴 때 한 번, 교전마다 3번까지) */
/** 필살기 단계(2026-12-06): 신화급·키메라 = myth, 그 밖은 자기 단계(young·teen·adult) */
export const ultTier = (u) => (u.kind === 'chimera' || u.stage === 'spirit' ? 'myth' : u.kind === 'weak' ? 'young' : u.stage ?? 'adult');
const AU = (data) => gcfg(data).allUlt ?? {};
/** 이 동물이 필살기를 쓰는가(연전) */
export function hasUltG(u, data) {
  if (!u || u.companion) return movesOf(u, data.config, true).includes('ult');
  if (AU(data).on) return true;
  return movesOf(u, data.config, true).includes('ult');
}
/** 필살기 게이지가 다 찼다고 보는 양 */
export function ultNeed(state, u, data) {
  const m = data.config.moves; if (!m) return Infinity;
  const t = ultTier(u), k = AU(data).on ? AU(data).need?.[t] ?? 1 : 1;
  const B = beatOf(data);
  return m.ult.gauge * (state.ultSlow ?? 1) * k * (B.on ? B.ultNeed?.[t] ?? 1 : 1);
}
export const ultMaxOf = (state, u, data) => (AU(data).on ? Math.min(state.ultMax ?? 99, AU(data).max?.[ultTier(u)] ?? 99) : state.ultMax ?? 99);
/** 필살기 준비됐나(게이지 가득 + 이번 교전 횟수 남음) */
export const ultReady = (state, u, data) => hasUltG(u, data) && (u.ultGauge ?? 0) >= ultNeed(state, u, data) && (u.ultUsed ?? 0) < ultMaxOf(state, u, data);
/** 게이지 채우기(연전): 모든 동물. 신화·키메라 밖은 hasUltG가 열어 줌 */
export function chargeUltG(u, data, kind, amount = 1) {
  if (!hasUltG(u, data)) return;
  const m = data.config.moves; if (!m) return;
  const was = u.ultGauge ?? 0;
  if (movesOf(u, data.config, true).includes('ult')) chargeUlt(u, data.config, kind, amount, true);
  else { const add = kind === 'hit' ? m.ult.perHit : kind === 'kill' ? m.ult.perKill : kind === 'hurt' ? m.ult.perHurtPct * amount : 0; u.ultGauge = Math.min(m.ult.gauge * 3, was + add * (u.stats?.ultCharge ?? 1)); }
}
/** 동물을 톡 → 준비된 필살기를 다음 공격에 씀 */
export function armUlt(state, uid, data) {
  if (state.phase !== 'fight') return fail('noFight');
  const u = findU(state, uid);
  if (!u || !aliveU(u)) return fail('notFound');
  if (!ultReady(state, u, data)) return fail('notReady');
  if (u.ultGo) return fail('already');
  u.ultGo = true; state.events.push({ type: 'ultArm', uid });
  return { ok: true };
}

// Bound to this warning, never to a persistent unit. Breaking the cast
// discards the timing bonus, and an early shield cannot be refreshed for free.
export function perfectWindow(state) {
  const left=state.bossWarn?.at-state.time;
  return left>0 && left<=.55+1e-8;
}
export function tapShield(state, uid) {
  if (state.phase !== 'fight') return fail('noFight');
  const u = findU(state, uid);
  if (!u || !aliveU(u)) return fail('notFound');
  const warned = marked(state.bossWarn,u);
  const rmark = raidMarkOf(state, uid);   // 레이드 표식(🎯)도 눌러서 막음
  if (!warned && !rmark && !state.enemies.some((e) => aliveE(e) && e.diveMark?.uid === uid)) return fail('notMarked');
  if ((state.taps ?? 0) >= raidTapMax(state, state.dataRef, 3)) return fail('noTaps');
  // A short ally shield may expire before the warned attack actually lands.
  if ((u.shieldT ?? 0) > (warned ? state.bossWarn.at ?? state.time : state.time)) return fail('already');
  state.taps = (state.taps ?? 0) + 1;
  u.shieldT = Math.max(state.time + 1.2, warned ? state.bossWarn.at + 0.3 : 0, rmark ? rmark.at + 0.3 : 0); u.shieldBy = null;
  noteStatus(state, 'buff', null, [u], 'shield', 'tapShield', u.shieldT - state.time);
  const perfect=!!warned && perfectWindow(state);
  if (perfect) (state.bossWarn.perfect ??= []).push(uid);
  state.events.push({ type: 'tapShield', uid, perfect });
  return { ok: true };
}
/** 한 번에 바꾸기(수업 버튼·초보용): plan 'hunt' = 딜러 사냥, 'guard' = 브루저 지키기 + 딜러 요격 + 응원 뒤, 'front' = 모두 기본(앞라인) */
export function setPlan(state, data, plan) {
  const g = gcfg(data);
  for (const u of [...state.field, ...state.bench]) {
    if (!u) continue;
    const st = styleOf(u);
    if (plan === 'hunt' && (st === 'skirm' || st === 'ranged')) u.tactic = 'hunt';
    else if (plan === 'guard') u.tactic = { bruiser: 'guard', skirm: 'intercept', support: 'back' }[st] ?? u.tactic;
    else if (plan === 'front') u.tactic = TACTICS[st]?.[0] ?? null;
  }
  if (state.duel) state.duel.myPlan = plan;   // 덱 대결: 싸움이 시작될 때 상대 작전과 맞대어 봄(duelRules.js)
  state.events.push({ type: 'plan', plan });
  return { ok: true };
}
// ---------- 체력 장부(2026-11-27 선생님 "데미지가 들어가는게 직관적이지 않음… 막 회복도 되는데 이해가 안돼") ----------
//  교전 중 체력이 실제로 바뀔 때마다 한 줄씩 적음: 누가(by) → 누구(side·id)에게, 얼마나(d = 실제 체력 변화, 깎이면 −), 무엇으로(kind·cause).
//  화면은 이 장부로만 숫자를 띄움(뜨는 숫자 = 실제 줄어든·찬 체력). 막힌 양(blocked)은 따로. 밸런스 계산은 바꾸지 않음.
//  kind: hit(맞음) dot(독·불) heal(회복) regen(스스로 재생) drain(흡혈) revive(일어남) reflect(가시) env(지형·매복·붕괴)
//        buff·debuff(체력 변화 없음, d 0: 누가 누구에게 무엇을 걸었나 → 연결 이펙트·머리 위 아이콘용)
const HPLOG_MAX = 400;
const refOf = (x) => (x ? (x.eid != null ? { side: 'e', id: x.eid } : x.uid != null ? { side: 'u', id: x.uid } : null) : null);
export function hpNote(state, entry) {
  state.hpLog ??= []; state.hpN = (state.hpN ?? 0) + 1;
  notePressure(state,entry);
  if (state.worldFight?.links) worldNote(state,entry,styleOf);
  const row = { n: state.hpN, seq: state.curSeq ?? null, t: state.time, ...entry };
  state.hpLog.push(row);
  if (state.hpLog.length > HPLOG_MAX) state.hpLog.splice(0, state.hpLog.length - HPLOG_MAX);
  // 교전 요약: 우리 동물마다 때린 양·받은 양·막은 양·고친 양
  const B = (state.clBook ??= {});
  const bk = (r) => (r && r.side === 'u' ? (B[r.id] ??= { dmg: 0, taken: 0, block: 0, heal: 0, buff: 0 }) : null);
  if (entry.d < 0 && entry.side === 'e') { const b = bk(entry.by); if (b) { b.dmg += -entry.d;
    for (const f of state.allyBuffs ?? []) if (f.by != null && f.by !== entry.by.id) { const k = f.stat === 'dmg' ? f.percent : f.stat === 'interval' ? -f.percent : 0; if (k > 0) helped(state, f.by, -entry.d * k / (100 + k)); } } }   // 북돋운 덕에 더 때린 몫 → 북돋운 동물의 도운 양
  if (entry.d < 0 && entry.side === 'u') { const b = bk({ side: 'u', id: entry.id }); if (b) b.taken += -entry.d; }
  if (entry.blocked > 0 && entry.side === 'u') { const b = bk(entry.shieldBy ?? { side: 'u', id: entry.id }); if (b) b.block += entry.blocked; }
  if (entry.d > 0 && entry.side === 'u' && entry.kind !== 'regen') { const b = bk(entry.by) ?? null; if (b) b.heal += entry.d; }
  return row;
}
/** 모두 덜 아프게 해 준 동물(보호막이 없을 때 막은 양의 임자) */
function wardBy(state) { const b = state.allyBuffs?.find((x) => x.stat === 'taken' && x.percent < 0 && x.by != null); return b ? { side: 'u', id: b.by } : null; }
/** 도운 양(버프·밀어주기)을 장부에 더함 — 경험치에만 씀 */
function helped(state, uid, amt) { const b = ((state.clBook ??= {})[uid] ??= { dmg: 0, taken: 0, block: 0, heal: 0, buff: 0 }); b.buff = (b.buff ?? 0) + amt; }
/** 체력을 바꾸고 장부에 적음(계산식은 부르는 쪽 그대로) */
function setHp(state, x, hp, kind, by, cause) {
  const h0 = x.hp; x.hp = hp; const d = x.hp - h0;
  if (Math.abs(d) > 1e-9) hpNote(state, { side: x.eid != null ? 'e' : 'u', id: x.eid ?? x.uid, d, kind, by: refOf(by), cause });
  return d;
}
// 역할 박자가 도는 싸움은 회복을 덜지 않음: 크게 깎고 크게 채우는 짝이라(사용자 "여기서 한걸 기준으로 하자")
const fieldHeal = (s,x) => x.uid != null && campaign(s) && !s.special && !s.rb
  ? s.dataRef?.config?.gauntlet?.pressure?.fieldHeal ?? 1 : 1;
const healTo = (state, x, amt, by, cause, kind = 'heal') => kind==='heal' && !clearLine(state,by,x) ? 0 : setHp(state, x, Math.min(x.maxHp, x.hp + amt * fieldHeal(state,x) * (state.duel && kind === 'heal' ? duelHeal(state, state.dataRef) : 1) * (x.uid != null && kind === 'heal' ? 1 + (state.formation?.heal ?? 0) / 100 : 1)), kind, by, cause);   // 서포터 3마리 이상이면 회복량 +(formation.json trio.support.heal)
/** 도움 효과(aid 사건)로 그려지는 회복: 장부에 적되 aid 표시(화면 숫자는 #97 도움 효과가 띄움). 반환 = 찬 체력(반올림, 이전 healU와 같음) */
const healA = (state, x, amt, by, cause) => { const d = healTo(state, x, amt, by, cause); if (d > 1e-9) state.hpLog[state.hpLog.length - 1].aid = true; return Math.round(d); };
/** 버프·디버프를 걸었다는 기록(체력 변화 없음) */
// aid = true: 차분한 전투(#97)의 도움 효과(aid 사건 → 빛 구슬·+숫자)가 이미 그리는 줄 → 화면 장부(clarity)는 숫자·빛줄기를 겹쳐 그리지 않음
function noteStatus(state, kind, by, to, icon, cause, dur = 0, aidFx = false) { const t = to.filter(Boolean).map(refOf).filter(Boolean); if (t.length) hpNote(state, { kind, d: 0, by: refOf(by), to: t, icon, cause, dur, ...(aidFx ? { aid: true } : {}) }); }
/** 한 동작(공격·기술·힘싸움 결판 등)에 번호를 붙여, 그 사이 생긴 이벤트·장부 줄을 묶음 → 화면이 맞는 순간에 함께 보여 줌 */
function inSeq(state, fn) {
  const n0 = state.events.length, prev = state.curSeq;
  state.seqN = (state.seqN ?? 0) + 1; state.curSeq = state.seqN;
  try { return fn(); } finally { for (let i = n0; i < state.events.length; i++) if (state.events[i] && state.events[i].seq == null) state.events[i].seq = state.curSeq; state.curSeq = prev; }
}
const dstat = (state, k) => { state.dstat ??= {}; state.dstat[k] = (state.dstat[k] ?? 0) + 1; };
const isBack = (u) => ['ranged', 'support'].includes(styleOf(u));
/** 돌파 몸놀림: 'dash' 달려들기 · 'jump' 점프 · 'fly' 날아들기 (키메라는 재료 중 하나라도 해당하면) */
export function diveMove(x, g) {
  const ids = x.eid != null ? [x.id] : x.kind === 'chimera' || x.kind === 'weak' ? x.parts ?? [] : [x.speciesId];
  if (x.eid != null ? x.flying || (g.diveFly.includes(x.like ?? x.id) && x.ranged !== true) : x.stats?.flyer || ids.every((id) => g.diveFly.includes(id))) return 'fly';
  return ids.some((id) => g.diveJump.includes(id)) ? 'jump' : 'dash';
}
/** 막는 기술: 달려들기 → 막아서기/다리걸기, 점프·날기 → 발목잡기. 날아들기는 반은 빠져나감(null) */
function stopKind(state, mv, g) {
  if (mv === 'dash') return state.rng() < g.tripChance ? 'trip' : 'block';
  if (mv === 'fly' && state.rng() < g.flyEscape) return null;
  return 'grab';
}
/** 돌파꾼인가(후열을 노림) */
function divesU(u, g) { return (styleOf(u) === 'skirm' || styleOf(u) === 'ranged') && tacticOf(u, g) === 'hunt'; }
const isDiverE = (e, g) => !!e.diver || g.enemyDivers.includes(e.like ?? e.id) || e.style === 'skirm';
function divesE(state, e, g) { return isDiverE(e, g) && (state.temper?.diveChance ?? 0.65) > 0; }

/** 신화급·키메라는 태세(탱·딜·서폿)를 넘나듦 */
export const canStance = (u) => !!u && (u.kind === 'chimera' || (u.kind === 'base' && u.stage === 'spirit'));
/** 교전을 시작하는 태세: 골라 둔 것(하이브리드는 부모의 일일 때만) → 타고난 것 */
export const startStance = (u) => (!canStance(u) ? null : isHybrid(u) && !jobsOf(u).includes(u.prefStance) ? nativeStance(u) : u.prefStance ?? nativeStance(u));
export const prepStyle = u => styleOf({...u,stance:startStance(u)});
export const stageStrategy = s => stageBrief(s,prepStyle);
// 공방에서 재료를 소모하기 전에 결과물의 직업과 남은 출전 동물만으로 작전을 지킬 수 있는지 판정한다.
export function fusionRisk(s,data,plan) {
  if(!plan?.art || plan.deploy || plan.truth || plan.assist)return null;
  const op=stageStrategy(s);
  if(!op?.roles)return null;
  const {a,b,art}=plan;
  const cards=fieldCards(s,prepStyle).filter(c=>c.id!==a.uid && c.id!==b?.uid);
  const child=previewAnimal(data,art.speciesId,art.kind==='chimera'?'chimera':art.stage);
  cards.push({tags:classTags(child,prepStyle)});
  if(assessment(s.stage.id,cards).roles)return null;
  return op.name+' · 합성 후 직업 보강 필요';
}
export const nativeStance = (u) => ({ bruiser: 'tank', skirm: 'deal', ranged: 'deal', support: 'support' })[baseStyle(u)];
/** 타고난 일인가: 하이브리드 키메라는 두 부모의 일이 다 타고난 일 */
const isNative = (u, st) => nativeStance(u) === st || jobsOf(u).includes(st);
export const styleOf = (u) => (u.stance === 'tank' ? 'bruiser' : u.stance === 'deal' ? (u.stats.range > 1 ? 'ranged' : 'skirm') : u.stance === 'support' ? 'support' : baseStyle(u));
const findU = (state, uid) => state.field.find((u) => u.uid === uid);
const findE = (state, eid) => state.enemies.find((e) => e.eid === eid);
export const clashOfU = (state, uid) => (state.clashes ?? []).find((c) => c.uid === uid) ?? null;
export const clashOfE = (state, eid) => (state.clashes ?? []).find((c) => c.eid === eid || (c.helpers ?? []).includes(eid)) ?? null;
const isRangedEnemy = (e) => e.flying || !!e.heal || e.id === 'wisp' || e.id === 'boss_lich' || e.id === 'skeleton' || e.role === 'ranged';

/** Which stage waves become the encounters: spread evenly, the last one is the boss wave. */
/** 난이도 이름: normal · hard · hardcore · god */
export const tierKey = (x) => x?.tier ?? (x?.hard ? 'hard' : 'normal');
/** 난이도별 적 무리 크기(2026-11-28 "난이도가 올라가면 상대방 인원은 6에서 9까지"): 마지막 일반 교전의 마릿수 · 보스 교전 마릿수 */
export const squadSizes = (data, tier = 'normal') => { const g = gcfg(data); return { max: g.squadMaxTier?.[tier] ?? g.squadMax, boss: g.bossSquadTier?.[tier] ?? g.bossSquad }; };
/** 스테이지마다 교전 수(gauntlet.encountersBy, 없으면 encounters). 2026-12-01: 1스테이지는 따라 하기 판이라 8번 */
export const encCount = (stage, data) => { const g = gcfg(data); return g.encountersBy?.[stage?.id] ?? g.encounters; };
export function planEncounters(stage, data, rng, tier = 'normal', count = null) {
  const g = gcfg(data), W = stage.waves.length, N = Math.min(count ?? encCount(stage, data), W), SQ = squadSizes(data, tier);
  const out = [];
  for (let i = 0; i < N; i++) {
    const wi = N === 1 ? W - 1 : Math.round((i * (W - 1)) / (N - 1));
    const spec = stage.waves[wi];
    const boss = i === N - 1 ? stage.boss ?? null : null;
    // 난이도로 늘어나는 마릿수는 뒤로 갈수록 붙음(제곱): 앞 교전은 노멀과 비슷하고 마지막 일반 교전에서 SQ.max에 닿음
    const tt = i / Math.max(1, N - 2), baseMax = Math.min(SQ.max, g.squadMax);
    const size = boss ? SQ.boss + (tier === 'god' && stage.id === g.godFinal?.stage ? g.godFinal?.squad ?? 0 : 0) : Math.round(g.squadMin + (baseMax - g.squadMin) * tt + (SQ.max - baseMax) * tt * tt);
    const ids = [];
    if (boss) ids.push(boss);
    for (const x of spec.extra ?? []) if (x !== boss && ids.length < size) ids.push(x);
    const mix = Object.entries(spec.mix).filter(([id]) => data.enemyById[id]);
    const total = mix.reduce((s, [, w]) => s + w, 0);
    while (ids.length < size) {
      let t = rng() * total, pick = mix[0][0];
      for (const [id, w] of mix) { if ((t -= w) < 0) { pick = id; break; } }
      // 튼튼한 적·힐러는 한 무리에 둘까지
      if (['tough', 'healer', 'zombie'].includes(pick) && ids.filter((x) => x === pick).length >= 2) pick = mix.find(([id]) => !['tough', 'healer', 'zombie'].includes(id))?.[0] ?? pick;
      ids.push(pick);
    }
    // 역할 고르게: 무리에 브루저(힘겨루기)만 몰리지 않게 — 브루저는 절반까지, 넷 이상이면 돌격·궁수/지원을 하나씩
    if (!boss) balanceRoles(ids, stage, data, rng, g);
    // 보름달 교전: 스테이지마다 한 번(보스 전), 이긴 뒤 정비에서 합성 +10%
    const sn = +(String(stage.id).match(/\d+/)?.[0] ?? 1);
    const moon = !boss && N >= 4 && i === 1 + ((sn * 2) % Math.max(1, N - 2));
    out.push({ wave: wi + 1, ids, boss: !!boss, moon });
  }
  return castEncounters(moveMiniboss(out, data), stage, data, stage.id === 'forest-1' ? 2 : 1, tier);   // 미니보스 자리: raid.json common.minibossAt(없으면 그대로)
}

/**
 * 무제한 스테이지 도전(2026-11-28): 스테이지 1부터 차례로, 스테이지마다 교전 몇 개(마지막은 보스)만 뽑아 끝없이 이어 감.
 * 스테이지를 넘을 때마다 적 체력·공격이 곱으로 세지고(segHp·segAtk), 12스테이지를 다 돌면 다음 바퀴(loop): 적 마릿수가 난이도 사다리만큼 늚.
 * 계획 칸: { ...교전, stageId, gi(그 스테이지에서 몇 번째 교전이었나 — 적 성장에 씀), loop, seg }
 */
export const endlessStages = (data) => data.stages.filter((x) => x.boss && x.id !== 'arena');
export function endlessSegment(state, data, seg) {
  const E = gcfg(data).endless, stages = endlessStages(data);
  const loop = Math.floor(seg / stages.length), stage = stages[seg % stages.length];
  const tier = E.loopTier[Math.min(loop, E.loopTier.length - 1)];
  const full = planEncounters(stage, data, state.rng, tier, gcfg(data).encounters), last = full.length - 1;   // 무제한은 따라 하기 판(1스테이지 8교전)과 상관없이 12교전에서 고름
  const pick = [...new Set((seg === 0 ? E.first : E.pick).map((i) => Math.min(i, last)))];
  return pick.map((i) => ({ ...full[i], stageId: stage.id, gi: i, loop, seg }));
}
/** 무제한 도전에서 지금 몇 층인가(1부터) · 이긴 층 수 */
export const endlessFloor = (state) => (state.enc ?? 0) + 1;

function balanceRoles(ids, stage, data, rng, g) {
  const role = (id) => roleOfEnemy(g, id, data.enemyById[id]);
  const pool = [...new Set(stage.waves.flatMap((w) => Object.keys(w.mix)))].filter((id) => data.enemyById[id] && !data.enemyById[id].boss);
  const of = (r) => pool.filter((id) => role(id) === r);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const swapIn = (want) => { const cand = want.flatMap(of); if (!cand.length) return false; const i = ids.findIndex((id) => role(id) === 'bruiser' && !data.enemyById[id].boss && id !== 'miniboss'); if (i < 0) return false; ids[i] = pick(cand); return true; };
  const count = (r) => ids.filter((id) => role(id) === r).length;
  if (ids.length >= 3 && count('skirm') === 0) swapIn(['skirm']);
  if (ids.length >= 4 && count('ranged') + count('support') === 0) swapIn(['ranged', 'support']);
  let guard = 0;
  while (count('bruiser') > Math.ceil(ids.length / 2) && guard++ < 6) if (!swapIn(['skirm', 'ranged', 'support'])) break;
}

/** Seat for a unit by its natural role: melee and bruisers in front, ranged and cheerers behind. */
export function prefersFront(u) {
  if (u.stats.range > 1) return false;
  return u.stats.role !== 'buffer' || u.stats.range <= 1;
}

const STRICT_COLS = { bruiser: [0, 1, 2], skirm: [1, 2, 0], ranged: [1, 2, 0], support: [2, 1, 0] };
const strictOrder = (style) => (STRICT_COLS[style] ?? STRICT_COLS.skirm).flatMap((c) => LANE_ORDER.map((l) => c * 3 + l));
/** 추천 배치: 브루저 1열, 딜러 2열, 응원·원거리 3열(넘치면 옆 열). 9칸에 6마리 */
export function autoSeat(state, units) {
  const seats = Array(SEATS).fill(null);
  const put = (u, order) => { const i = order.find((k) => seats[k] == null); if (i == null) return false; seats[i] = u.uid; u.seat = i; return true; };
  // 자리 꼭 지키기(2026-11-29): 딜러·서포터는 1열(앞줄)로 넘치지 않고 2·3열만 씀(6마리까지 2·3열 6칸에 다 들어감).
  // 브루저만 앞줄 3칸을 먼저 쓰고, 넘치면 2열로. 칸이 모자랄 때만 마지막으로 앞줄.
  for (const st of ['bruiser', 'support', 'skirm', 'ranged']) for (const u of units.filter((x) => baseStyle(x) === st)) put(u, strictOrder(st));
  for (const u of units) if (!seats.includes(u.uid)) put(u, strictOrder('skirm'));
  return seats;
}

/** 동행 힘 상한(config.companion.cap): 동행 한 마리의 힘(체력 × 초당 피해)이 덱 평균 한 마리의 cap배를 넘으면
 *  체력·피해를 같은 비율로 눌러 cap배로 맞춤. 신화급 등급이 높으면 상한도 그 등급 피해 배수만큼 높음 → 등급 차이는 남고, 산군 같은 센 종도 혼자 다 못 함 */
const powerOf = (st) => (st?.hp ?? 0) * (st?.damage ?? 0) / Math.max(0.1, st?.interval ?? 1);
export function companionScale(data, comp, deck, grade = null) {
  const C = data.config.companion ?? {};
  if (!C.cap || !deck?.length) return 1;
  const avg = deck.reduce((a, x) => a + powerOf(x), 0) / deck.length;
  const gc = data.config.spiritGrade && data.config.spiritGrade.on !== false ? data.config.spiritGrade : null;
  const gk = grade && gc ? gc.grades.find((x) => x.g === grade)?.dmg ?? 1 : 1;
  const own = powerOf(comp), lim = avg * C.cap * gk;
  return own > lim && own > 0 ? Math.sqrt(lim / own) : 1;
}

/** 동행 몫: 동행을 데려간 쪽 덱 동물의 체력·피해 % (config.companion.deck, 종마다 따로는 deckBy[종 또는 키메라 id] = 같은 %로 둘 다) */
export function companionDeckCut(data, speciesId) {
  const C = data.config.companion ?? {}, own = C.deckBy?.[speciesId], ps = own == null ? data.recipeById?.[speciesId]?.parts : null;
  const base = C.deck?.hp ?? 0, by = own ?? (ps?.some((p) => C.deckBy?.[p] != null) ? Math.round(ps.reduce((a, p) => a + (C.deckBy[p] ?? base), 0) / ps.length) : null);   // 키메라는 두 재료의 평균
  return by != null ? { hp: by, dmg: by } : C.deck ?? null;
}

/** 동행 카드 { kind: 'spirit' | 'chimera', id } → 유닛 꼴. 모르는 동물·레시피면 null */
export function companionInst(data, c) {
  if (!c) return null;
  if (c.kind === 'spirit' && data.unitById[c.id]) return { kind: 'base', speciesId: c.id, stage: 'spirit', parts: null, traits: [], ...(c.grade ? { grade: c.grade } : {}) };   // 동행 신화급 등급 = 도감의 그 종 최고 등급
  const r = c.kind === 'chimera' ? data.recipeById?.[c.id] : null;
  if (r && r.parts?.every((p) => data.unitById[p])) return { kind: 'chimera', speciesId: c.id, stage: 'adult', parts: [...r.parts], traits: [], ...(c.grade ? { grade: c.grade } : {}) };
  return null;
}

/** 전투에 나갈 수 있는 마릿수: 기본 config.maxDeployed(6). 리더 스킬 '출전 인원 +1'(eco.fieldPlus)이면 그만큼 더(덱 대결은 같은 조건이라 그대로) */
export const fieldMax = (state, data) => state.plan?.[state.enc]?.trio ? 6 : (data.config.maxDeployed ?? 6) + (state.duel ? 0 : eco(state, data, 'fieldPlus') ?? 0);

/** New run of one stage. opts: battleOptions(...) plus { hard }. */
export function createGauntlet(data, stageId, seed = 1, opts = {}) {
  const stage = data.stageById[stageId];
  if (!stage) throw new Error('createGauntlet: unknown stage ' + stageId);
  const cfg = data.config, g = gcfg(data);
  const state = {
    trainingPct: opts.daily || opts.endless || opts.duel || opts.lesson || stageId === 'arena' ? 0 : Math.max(0, Math.min(40, opts.trainingPct || 0)),
    mode: 'gauntlet', stage, rng: makeRng(seed), hard: !!opts.hard || !!opts.tier, tier: opts.tier ?? null, godWeek: opts.tier === 'god' ? weekKey(Date.now()) : null, godRule: opts.daily ? opts.daily.rule : opts.tier === 'god' ? opts.godRule ?? godRuleOf(Date.now()) : null, special: opts.endless ? 'endless' : opts.daily ? 'daily' : null, endless: !!opts.endless, daily: opts.daily ? { ...opts.daily } : null, phase: 'fight', result: null,
    enc: 0, encTime: 0, time: 0, actGap: 0, life: opts.hard ? 1 : g.life, field: [], bench: Array(cfg.benchSize + (opts.benchBonus ?? 0)).fill(null),
    seats: Array(SEATS).fill(null), enemies: [], eSeats: Array(SEATS).fill(null), nextUid: 1, nextEid: 1, events: [], log: [],
    known: { recipes: new Set(opts.known?.recipes ?? []), failed: new Set(opts.known?.failed ?? []) },
    levels: { ...(opts.levels ?? {}) }, builds: { ...(opts.builds ?? {}) }, allyBuffs: [], kills: 0, relics: [], relicOffer: null, talents: [...(opts.talents ?? [])],
    finds: { recipes: [], flops: [], species: [], bonds: [] }, foundRelics: new Set(opts.foundRelics ?? []), seenSpecies: new Set(opts.seenSpecies ?? []), seenBonds: new Set(opts.seenBonds ?? []),
    favor: { ...(opts.favor ?? {}) }, spiritGrades: { ...(opts.spiritGrades ?? {}) }, pool: opts.pool ? [...opts.pool] : data.config.roster?.starter ?? data.units.map((u) => u.id),
    spells: [...(opts.spells ?? [])], soul: opts.soul && data.unitById[opts.soul.id] ? { ...opts.soul } : null,
    dmgWave: {}, dmgRun: {}, mana: cfg.spells?.start ?? 0, spellCd: 0, weakBonus: cfg.weakBonus ?? 30, downs: 0, wins: 0, losses: 0,
    summonCount: 0, offer: null, seenEnemies: new Set(), gold: opts.pouch ?? 0, extraBuys: 0, revives: 0, collapse: { u: false, e: false },
  };
  state.reactN = { ...(opts.reacts ?? {}) }; state.knowWeak = !!opts.knowWeak; state.knownTastes = opts.tastes ?? {};   // 이어치기: 지금까지 써 본 반응의 횟수(별 · 첫 발견)
  state.learn = opts.learn && climbOn(state, data) ? { ...opts.learn } : null; if (state.learn) state.gold += learnGold(state.learn, data);
  state.life += eco(state, data, 'life') ?? 0;
  state.maxLife = state.life;
  state.mana = Math.min(cfg.spells?.max ?? 0, state.mana + (eco(state, data, 'manaStart') ?? 0));
  state.gold += eco(state, data, 'startGold') ?? 0;   // 특성 '씨앗 주머니'
  state.plan = opts.plan ?? (state.endless ? endlessSegment(state, data, 0) : planEncounters(stage, data, state.rng, tierKey(state)));
  if (opts.duel) { state.duel = { ...opts.duel, basePlan: opts.duel.basePlan ?? opts.duel.foePlan ?? 'front', myPlan: opts.duel.myPlan ?? 'front', foeBench: [...(opts.duel.foeBench ?? [])] }; state.life = state.maxLife = 99; }
  // The earlier three-road rules keep their own targeting and damage model.
  state.huntBattle=hantaOn(g,stageId);
  state.campaignOrders = state.huntBattle && !!opts.prelude && !opts.plan && !opts.lesson && !state.special && !opts.duel && g.deckChoices !== false;
  state.storyAnimals = (opts.story ?? []).filter((id) => data.unitById[id]);   // 이 판의 사연 동물(체력·피해 +storyBuff%)
  if (!opts.plan && !opts.lesson && opts.prelude) planStoryFights(state, data);
  if(state.campaignOrders && opts.spellBook && state.spells.length)state.spellBook=opts.spellBook;
  worldPlan(state,data);
  // 처음 출전: 덱 전부(어린 단계). 소울펫이 있으면 왕관.
  // 출전 단계: 종 레벨이 오르면 성장기(Lv3)·성체(Lv6)로 시작. 신화급은 혼자 못 됨(합성만)
  const lvStage = (id) => startStageOf(state, data, id);
  const legend = opts.legend ?? null;
  // 2026-11-27 사용자 "초반엔 3마리로 시작": 덱 앞에서부터 startUnits마리만 먼저 출전, 나머지는 보상(지구본)으로 합류
  // (덱 대결은 상대와 같은 조건이라 덱 6마리 그대로, 시험용으로 opts.startUnits로 바꿀 수 있음)
  // 리더 스킬 '출전 인원 +1'(2026-12-17 사용자 "호랑이를 고르면 출전 인원+1"): 처음부터 한 마리 더
  const plusN = opts.duel ? 0 : eco(state, data, 'fieldPlus') ?? 0;
  const startN = Math.max(1, Math.min(6 + plusN, (opts.startUnits ?? (opts.duel ? 6 : g.startUnits ?? 6)) + plusN));
  let deckIds = state.pool.filter((id) => data.unitById[id]).slice(0, legend ? startN - 1 : startN);
  // 첫 스테이지(2026-12-02 사용자 "첫 스테이지에 무조건 막기 때리기 응원하기 한 종씩은 주고 시작"): 1열 막기·2열 때리기·3열 응원하기를 한 종씩 먼저.
  //  덱에 없는 역할은 처음 동물(roster.starter)에서, 그래도 없으면 아무 동물에서 데려와 덱 앞에 넣음
  if (opts.prelude && !opts.duel && !state.endless && !opts.daily && stage?.id === (data.stages?.[0]?.id ?? 'forest-1')) {   // 실제 판(장면이 prelude로 엶)만 — 시험은 덱 그대로
    const laneOfSp = (id) => { const st = baseStyle({ kind: 'base', speciesId: id, stats: data.unitById[id], build: null }); return st === 'bruiser' ? 0 : st === 'support' ? 2 : 1; };
    const src = [...state.pool, ...(data.config.roster?.starter ?? []), ...data.units.map((u) => u.id)].filter((id, i, a) => data.unitById[id] && a.indexOf(id) === i);
    const pick = [0, 1, 2].map((l) => src.find((id) => laneOfSp(id) === l)).filter(Boolean);
    const want = Math.max(pick.length, legend ? startN - 1 : startN);
    deckIds = [...pick, ...state.pool.filter((id) => data.unitById[id] && !pick.includes(id))].slice(0, want);
    state.pool = [...pick, ...state.pool.filter((id) => !pick.includes(id))];
  }
  // 리더는 처음부터 출전(2026-12-17 리더 스킬): 덱 뒤 칸에 있어도 첫 출전 명단에 듦. 사연 동물 칸은 그대로 두고, 되도록 같은 줄(막기·때리기·응원) 동물과 바꿈
  if (state.soul && !opts.duel && deckIds.length && !deckIds.includes(state.soul.id) && state.pool.includes(state.soul.id)) {
    const laneOfId = (id) => { const st = baseStyle({ kind: 'base', speciesId: id, stats: data.unitById[id], build: null }); return st === 'bruiser' ? 0 : st === 'support' ? 2 : 1; };
    const free = deckIds.map((id, i) => i).filter((i) => !state.storyAnimals.includes(deckIds[i]));
    const at = free.filter((i) => laneOfId(deckIds[i]) === laneOfId(state.soul.id)).at(-1) ?? free.at(-1);
    if (at != null) deckIds[at] = state.soul.id;
  }
  const units = deckIds.map((id) => newAnimal(state, data, id, lvStage(id)));
  // 전설 카드: 덱 한 칸을 차지하고 성체로 출전(같은 종 성체와 합치면 다시 신화급). 키메라는 키메라 그대로
  if (legend) {
    const inst = legend.kind === 'chimera'
      ? { kind: 'chimera', speciesId: legend.speciesId, stage: 'adult', parts: [...legend.parts], traits: (legend.traits ?? []).map((t) => ({ ...t })) }
      : { kind: 'base', speciesId: legend.speciesId, stage: 'adult', parts: null, traits: (legend.traits ?? []).map((t) => ({ ...t })) };
    if (data.unitById[inst.speciesId] || data.recipeById?.[inst.speciesId]) { const u = prep(makeUnit(state, data, inst)); u.legend = true; units.push(u); }
  }
  // 동행(덱 대결, 2026-11-29 선생님 "해금한 신화나 키메라급 한마리는 동행"): 덱 6마리와 따로 한 마리 더. 힘은 config.companion 보정
  { const inst = opts.companion ? companionInst(data, opts.companion) : null;
    if (inst) { const u = prep(makeUnit(state, data, inst)); u.companion = true; u.compK = companionScale(data, u.stats, units.map((x) => x.stats), inst.grade); units.push(u); state.hasCompanion = inst.speciesId; } }
  for (const u of units) if (state.soul && u.speciesId === state.soul.id) { u.soul = true; u.soulKills = 0; }
  state.field = units;
  state.seats = autoSeat(state, units);
  // 덱 대결 후보(2026-12-25): 라운드를 지면 한 마리를 바꿔 넣을 수 있는 대기 동물
  if (state.duel) (opts.duel.bench ?? []).filter((id) => data.unitById[id] && !deckIds.includes(id)).slice(0, BENCH_MAX).forEach((id, i) => { if (i < state.bench.length) state.bench[i] = newAnimal(state, data, id, lvStage(id)); });
  // 상점에서 미리 산 것: 유물(바로 지님) · 먹이(가장 어린 동물이 한 단계) · 깃털(첫 부활 공짜)
  if (!rule(state, 'bare')) for (const id of opts.prep?.relics ?? []) if (data.relicById[id] && !state.relics.includes(id)) state.relics.push(id);
  for (let i = 0; i < (opts.prep?.food ?? 0); i++) { const kid = state.field.filter((u) => u.kind === 'base' && NEXT[u.stage]).sort((a, b) => (a.stage === 'young' ? 0 : 1) - (b.stage === 'young' ? 0 : 1))[0]; if (kid) grow(state, data, kid); }
  state.feathers = opts.prep?.feathers ?? 0;
  state.genePotion = opts.prep?.gene ?? 0; state.genePity = { ...(opts.genePity ?? {}) }; state.moonNow = false;
  state.spiritPity = opts.spiritPity ?? 0;   // 신화급 등급: 햇빛 밑 연속 횟수
  if (state.relics.length) refreshMods(state, data);
  // 첫 교전도 정비 화면부터(자리·작전을 먼저 보고 출발): prelude
  if (opts.prelude) { state.phase = 'regroup'; state.prelude = true; state.offer = null; refreshMods(state, data); state.events.push({ type: 'regroup', prelude: true }); return state; }
  startEncounter(state, data);
  return state;
}

/** 처음 출전 단계: 종 레벨이 오르면 성장기(Lv3)·성체(Lv6)로 시작 */
/** 출전 단계: 늘 어린 동물부터(2026-12-26 "어린부터 시작해서 … 성장하는거지"). 종 레벨은 대신 경험치를 더 빨리 쌓음(xp.level). 덱 대결만 성체(growLv.adult) */
export function startStageOf(state, data, id) { const g = gcfg(data), lv = state.levels?.[id] ?? 1; return lv >= g.growLv.adult ? 'adult' : g.startStage; }

/**
 * 첫 출전 고르기(2026-12-05 선생님 "첫 웨이브에 출전할 3마리 고를 수 있게, 그래야 져도 덜 억울"):
 * 첫 정비(prelude, 교전 1 전)에만. 덱(pool)에서 아직 안 나온 동물과 출전 중인 동물을 맞바꿈. 전설·동행 카드는 그대로.
 */
export function starterChoices(state, data) {
  if (!state?.prelude || state.enc !== 0 || state.duel || state.phase !== 'regroup') return null;
  const swappable = state.field.filter((u) => u.kind === 'base' && !u.legend && !u.companion);
  const onField = new Set(state.field.map((u) => u.speciesId));
  const rest = state.pool.filter((id, i, a) => data.unitById[id] && a.indexOf(id) === i && !onField.has(id));
  if (!swappable.length || !rest.length) return null;
  return { field: swappable.map((u) => ({ uid: u.uid, speciesId: u.speciesId })), rest };
}
// 사연 친구와 전설이 겹치면 막기 역할이 하나도 없을 수 있다. 실제 교체는 플레이어가 고른다.
export function frontSuggestion(state, data) {
  const choices = starterChoices(state, data);
  if (!choices || !campaign(state) || state.field.some(u => styleOf(u) === 'bruiser')) return null;
  const id = choices.rest.find(speciesId => baseStyle({
    kind: 'base', speciesId, stats: data.unitById[speciesId], build: state.builds?.[speciesId],
  }) === 'bruiser');
  if (!id) return null;
  const field = state.field;
  const role = u => styleOf(u) === 'support' ? 'support' : 'attack';
  const free = field.filter(u => choices.field.some(q => q.uid === u.uid));
  const duplicate = free.find(u => field.some(v => v !== u && v.speciesId === u.speciesId));
  const out = duplicate ?? free.find(u => field.some(v => v !== u && role(v) === role(u)));
  return out ? { uid: out.uid, from: out.speciesId, to: id } : null;
}

export function swapStarter(state, data, uid, speciesId) {
  const ch = starterChoices(state, data);
  if (!ch) return fail('notPrelude');
  if (!ch.field.some((f) => f.uid === uid)) return fail('notSwappable');
  if (!ch.rest.includes(speciesId)) return fail('notInDeck');
  const i = state.field.findIndex((u) => u.uid === uid), old = state.field[i];
  const untouched = JSON.stringify(autoSeat(state, state.field)) === JSON.stringify(state.seats);   // 자리를 안 바꿨으면 바꾼 뒤에도 추천 자리로
  const u = newAnimal(state, data, speciesId, startStageOf(state, data, speciesId));
  state.summonCount = Math.max(0, state.summonCount - 1);   // 바꾸기는 새로 부른 것으로 안 셈
  if (state.soul && u.speciesId === state.soul.id) { u.soul = true; u.soulKills = 0; }
  state.field[i] = u;
  const k = state.seats.indexOf(old.uid);
  if (untouched) state.seats = autoSeat(state, state.field);
  else if (k >= 0) state.seats[k] = u.uid;
  // 덱 순서도 출전 동물이 앞에 오게(지구본·저장이 덱 앞을 출전으로 봄)
  const starters = state.field.filter(x => x.kind === 'base' && state.pool.includes(x.speciesId)).map(x => x.speciesId);
  state.pool = [...new Set([...starters, ...state.pool])];
  state.formation = null; refreshMods(state, data);
  return { ok: true, uid: u.uid, out: old.speciesId };
}

function newAnimal(state, data, speciesId, stage = 'young') {
  const u = makeUnit(state, data, { kind: 'base', speciesId, stage, parts: null, traits: rollTraits(speciesId, data, state.rng) });
  if (!state.seenSpecies.has(speciesId)) { state.seenSpecies.add(speciesId); state.finds.species.push(speciesId); }
  state.summonCount += 1;
  u.build = state.builds?.[speciesId] ?? null; applyBuild(u);
  return prep(u);
}
const prep = (u) => Object.assign(u, { tactic: u.tactic ?? null, gauge: u.gauge ?? ((u.uid ?? 0) * 0.6180339887 % 1) * 0.3,   /* 무작위 대신 번호로(실시간 대결에서 두 기기가 같게) */ ultGauge: u.ultGauge ?? 0, elCd: 0, skillT: {}, statusT: {} });

/** 교전마다 처음으로 돌리는 것 */
function resetFight(u) { u.vanguardUsed = false; u.copyTried = false; u.swallowAt = -99; if(u.slimeRole)u.slimeSpent=false; u.ultUsed = 0; u.ultGo = false; u.ultReadyAt = null; u.ultPick = null; u.ultLast = null; u.hyN = 0; delete u.beatN; u.ultRevive = 0; u.reviveUsed = 0; u.cleanseAt = -99; u.awake = null; u.advance = false; u.suppressed = false; u.pinnedBy = null; u.slipNote = false; u.clutchOn = false; u.wobbly = false; }
/** 싸우는 중에 대기열에서 나온 친구(성문 대 차원문, siege.js) */
function joinFight(state, data, u) {
  u.firstClashUsed = false; u.lastHitAt = state.time; u.skillT = {}; u.temp = []; Object.assign(u, KIT_FRESH()); u.stunLeft = 0; u.deepT = 0; u.pinUntil = 0; u.diveMark = null; u.stance = startStance(u); u.stanceT = 0.5; u.maxHp ??= u.stats.hp;
  resetFight(u); if (state.tLevel < 2 && u.tactic == null) u.tactic = TACTICS[styleOf(u)]?.[0] ?? null; refreshMods(state, data);
  if (state.collapse && styleOf(u) === 'bruiser') { state.collapse.u = false; if (state.hadTank) state.hadTank.u = true; } if (state.isolated) state.isolated.u = false;
}
/** 싸우는 중에 대기열 i번과 지친 친구를 맞바꿈 */
/** 빈집털이 보내기 */
export const sneakOut = (state) => sendSneak(state, styleOf);
export const guardGate = (state) => callTank(state, styleOf);      // 우리 문을 터는 적에게 탱커를 부름
/** 시안 3: 전투 중 합체 */
export const fuseFight = (state, data) => fuseNow(state, data, (inst) => prep(makeUnit(state, data, inst)), (u) => joinFight(state, data, u));
export const swapBench = (state, data, i) => swapIn(state, i, (u) => joinFight(state, data, u));

/** Put the encounter's enemies on their seats. */
export function startEncounter(state, data, siegePlan=volleyPlan(state), brief=stageStrategy(state)) {
  const g = gcfg(data), spec = state.plan[state.enc];
  if (state.endless && spec.stageId && spec.stageId !== state.stage.id && data.stageById[spec.stageId]) { state.stage = data.stageById[spec.stageId]; state.events.push({ type: 'stageChange', stageId: spec.stageId, loop: spec.loop ?? 0 }); }
  state.council = null;
  if (spec.trio) councilTeam(state, speciesId => {
    const u=prep(makeUnit(state,data,{kind:'base',speciesId,stage:'adult',parts:null,traits:[]}));
    u.councilGuest=true;
    return u;
  },fieldHunter(state,data)?.uid);
  state.bossReview = null;
  state.enemies = []; state.eSeats = Array(SEATS).fill(null);
  { const lay = enemyLayout(state, data, spec); const looks = encLooks(state, data); spec.ids.forEach((id, i) => addEnemy(state, data, id, spec.wave, lay.seats[i] ?? null, looks[i])); }   // 적 대열은 정비 때 미리 보인 그대로(enemyLayout)
  if (spec.boss && !state.duel) {
    const main = state.enemies.find(e=>e.id===state.stage.boss);
    if (main) state.bossReview = { eid:main.eid, name:main.name, summons:0, damage:0, firstBreak:null };
  }
  raidEncStart(state, data);   // 보스 레이드 패턴(raid.json, 비면 아무것도 안 함)
  // 레이드와 리더 보정의 반올림까지 끝난 최종 보스에만 적용한다.
  if (spec.boss) {
    const boss = state.enemies.find(e => e.id === state.stage.boss);
    const factor = boss?.pressure?.finalHp ?? 1;
    if (factor !== 1) boss.hp = boss.maxHp = Math.round(boss.maxHp * factor);
  }
  // 쉬던 동물: 혼자 남지 않게, 싸울 동물이 둘보다 적으면 쉬던 동물도 나옴
  if (spec.trio) prepareCouncil(state);
  if (fighters(state).length < 2) for (const u of unitsIn(state)) if (u?.resting) { u.resting = false; u.hp = Math.max(u.hp, u.maxHp * 0.3); }
  for (const u of state.field) {
    u.firstClashUsed = false;
    u.lastHitAt = state.time;
  }
  for (const u of state.field) { u.gauge = state.rng() * 0.35; u.skillT = {}; u.temp = []; Object.assign(u, KIT_FRESH()); u.stance = startStance(u); u.stanceT = 0.3 + state.rng() * 0.6; }
  state.teamwork = g.teamwork && !state.duel ? { callAt:0, aidAt:0 } : null;
  state.encTime = 0; state.actGap = 0; state.phase = 'fight'; state.allyBuffs = []; state.ultZones = []; state.spellCds = {}; state.clashes = []; state.clBook = {};
  state.collapse = { u: false, e: false }; state.isolated = { u: false, e: false }; state.diveAt = { u: -99, e: -99 }; state.cmd = null; state.cmdUsed = 0; state.cmdAt = -99; state.noWall = false; state.timeUp = false; state.taps = 0; state.awoke = false; state.awoke2 = false; state.focus = null; state.tempo = g.tempo ?? 1; state.ultSlow = g.ultSlow ?? 1; state.ultMax = g.ultMax ?? 99; state.snareT = 0; state.cheers = 0; state.phoenixUsed = false; state.dataRef = data; legendCheck(state, data); state.cheerAt = -9; state.holdLeft = g.clashHold?.on === false ? 0 : (g.clashHold?.pool ?? 6) + (eco(state, data, 'cheerTaps') ?? 0) * 0.75; state.cheerQ = { perfect: 0, good: 0, miss: 0 }; state.encStat = { ...(state.dstat ?? {}) };
  state.skillRevives = 0;   // 기술 되살리기는 한 교전에 reviveCap번까지(2026-11-29 "스킬 부활이 전투에서 2번 이상은 나오지 않게")
  for (const u of state.field) resetFight(u);
  // 역전: 투지(지는 쪽이 세짐) · 역전 찬스(한 번) · 동물마다 역전 특성
  // 진형 상성(2026-12-04 칸 모양): 🦅학익진 > 🐟어린진 > 🧱방진 > 🦅학익진 — 1열 모양으로 정함(faceoff.js). 유리한 쪽 피해 +adv%
  { const fc = g.formation; if (fc) { const fu = formOfField(state), fe = shapeOf(state.eSeats); const adv = shapeAdv(fu, fe, fc.beats); state.form = { u: fu, e: fe, adv }; state.events.push({ type: 'formation', u: fu, e: fe, adv }); } }
  state.routed = { u: false, e: false }; state.bossWarn = null; state.hazardT = (g.hazards?.[state.stage?.id]?.every ?? 0) * (0.5 + state.rng() * 0.4);
  for (const e of state.enemies) if (e.boss) e.slamT = (g.bossSkill?.every?.[stageTier(state)] ?? 0) * 0.7 * (e.pressure?.skillDelay ?? 1);
  state.grit = { u: 0, e: 0 }; state.reinforced = false; state.eRallyUsed = false; state.eRallyBuff = 0; state.rally = null; state.rallyUsed = false; state.rallyCount = 0; state.rallyBuff = 0; state.roosterCalled = false; state.moonNow = false;
  // 기적의 키메라는 불안정: 교전 시작 때 가끔 흐물흐물(이번 교전 피해 반)
  { const mc = data.config.genes?.miracle; if (mc) for (const u of state.field) if (u.stats?.cross && !u.resting && state.rng() < mc.wobble) { u.wobbly = true; state.events.push({ type: 'wobble', uid: u.uid }); say(state, `${u.stats.name} 흐물흐물…`); } }
  // 적 무리 성향(숨김): 돌파형·철벽형·섞임
  // 무리 성향은 숨기지만 적 구성을 보면 짐작 가능: 돌파꾼(⚔)이 많으면 돌파형, 브루저(🛡)가 많으면 철벽형(20%는 엉뚱하게)
  state.tLevel = state.hard || state.endless ? 2 : (g.tacticLevel?.[state.stage.id] ?? 2);
  state.lesson = state.tLevel === 1 ? g.lessons?.[state.stage.id]?.[state.enc] ?? null : null;
  state.lessonShown = false;
  // 배우는 단계(0·1)에서는 모두 앞라인 작전으로 시작(직접 바꾸거나 수업 버튼을 누르기 전까지)
  if (state.tLevel < 2) for (const u of state.field) if (u.tactic == null) u.tactic = TACTICS[styleOf(u)]?.[0] ?? null;
  beginGuard(state, data); beginRoles(state, data); beginRelay(state, data);
  {
    const es = state.enemies.filter(aliveE), dv = es.filter((e) => isDiverE(e, g)).length, br = es.filter((e) => e.style === 'bruiser').length;
    let k = dv >= 2 ? 'dive' : br >= 2 && dv <= 1 ? 'wall' : 'mixed';
    if (state.rng() < 0.2) k = ['dive', 'wall', 'mixed'][Math.floor(state.rng() * 3)];
    if (state.lesson === 'wall') { k = 'lessonWall'; for (const e of es) if (e.style === 'bruiser') { e.maxHp = Math.round(e.maxHp * g.lessonWallHp); e.hp = e.maxHp; } }
    if (state.lesson === 'dive') k = 'lessonDive';
    if (state.duel) {
      if (!state.duel.live) state.duel.foePlan = cpuPlan(state, data);   // 컴퓨터 덱: 라운드마다 작전을 새로 고름(싸움이 시작될 때 공개)
      duelStart(state, data);
      k = { hunt: 'dive', guard: 'wall', front: 'mixed' }[state.duel.foePlan] ?? 'mixed';
      for (const e of state.enemies) e.diver = state.duel.foePlan === 'hunt' && e.style === 'skirm';
    }
    state.temperName = k; state.temper = g.temper[k];
  }
  for (const u of state.field) u.diveMark = null;
  // 돌격: 처음 charge초 동안 양쪽이 가운데로 달려와 쾅 부딪힌 뒤 싸움이 시작됨
  beginHanta(state,g,{ banner: eco(state,data,'cmdPlus') ?? 0, ...Object.fromEntries(HANTA_PERKS.map((k) => [k, !!eco(state,data,'lane_'+k)])) }); if (!spec.trio) beginSiege(state);
  startOrders(state,styleOf);
  beginWorldBattle(state);
  startMagic(state,data);
  beginOperation(state,brief);
  if(!spec.trio) armVolley(state,siegePlan);
  const prey=requiredPrey(state);
  state.huntSeal=prey ? {id:prey, struck:false} : null;
  beginFronts(state,data);
  beginLaneBases(state,g.hanta?.siege);
  beginLinks(state);
  beginLearn(state, data);
  beginWard(state);
  if (state.bossReview) state.bossReview.wardSeen=!!state.ward;
  state.charging = g.charge > 0;
  pairUp(state, g);
  state.hadTank = { u: fighters(state).some((u) => styleOf(u) === 'bruiser'), e: state.enemies.some((e) => aliveE(e) && e.style === 'bruiser') };
  // 벽 없음: 우리 쪽에 브루저(탱 태세 포함)가 하나도 없이 시작하면 처음부터 진형 붕괴 상태(적 브루저가 그냥 밀고 들어옴)
  if (!state.hadTank.u && state.hadTank.e && !fighters(state).some(canStance)) { state.collapse.u = true; state.noWall = true; state.events.push({ type: 'collapse', side: 'u', noWall: true }); }
  // 꼬끼오(성체 수탉): 교전이 시작되면 잠깐 모두 빨라짐
  for (const u of fighters(state)) for (const fx of effectsOf(u, 'waveStartBuff')) { state.allyBuffs.push({ stat: fx.stat, percent: fx.percent, left: fx.dur + g.charge, by: u.uid }); state.events.push({ type: 'sig', uid: u.uid, name: findSkillName(u, 'waveStartBuff') ?? '꼬끼오', kind: 'buff', all: true }); }
  tasteStart(state, data, (inst) => prep(makeUnit(state, data, inst)), (u) => joinFight(state, data, u));   // 시안 2 「맛보기」
  recordBonds(state,refreshMods(state, data));
  state.events.push({ type: 'encStart', enc: state.enc, boss: spec.boss });
  return g;
}

/**
 * 적 대열(2026-12-04 정찰): 교전 전에 칸을 정해 둠 → 정비 화면 미리 보기와 실제 자리가 늘 같음(무작위 없음).
 * 보스 교전·덱 대결(spec.seats)·진형 끔은 예전 자리(역할대로 앞에서부터), 그 밖은 칸 모양 진형(faceoff.js pickShape · shapeSeats).
 * 돌려주는 값: { seats: ids 순서대로 자리, shape }
 */
export function enemyLayout(state, data, spec) {
  const g = gcfg(data), ids = spec?.ids ?? [];
  const styleE = (id) => { const def = data.enemyById[id]; return rule(state, 'giants') && !def?.boss ? 'bruiser' : roleOfEnemy(g, id, def); };
  const legacy = spec?.seats || ids.some((id) => data.enemyById[id]?.boss) || g.formation?.shapes === false || !g.formation;
  let seats;
  if (spec?.storySeats && spec.storySeats.length === ids.length) {
    seats = spec.storySeats.slice();
  } else if (!legacy && campaignStage(state) && state.stage.id==='stage-7') {
    seats=[1,4,7,0,2,3,5,6,8].slice(0,ids.length);
  } else if (g.teamwork && !state.duel && !spec?.seats && spec?.boss && ids[0]==='boss_boar') {
    seats=[1,0,2,4,3,5,7,6,8].slice(0,ids.length);
  } else if (legacy) {
    const used = new Set();
    seats = ids.map((id) => {
      const want = spec.seats?.[id];
      const k = want != null && !used.has(want) ? want : seatOrder(data.enemyById[id]?.boss ? 'bruiser' : styleE(id)).find((x) => !used.has(x));
      if (k != null) used.add(k);
      return k ?? null;
    });
  } else {
    const roles = ids.map(styleE);
    seats = shapeSeats(pickShape(roles, state.enc ?? 0), roles);
  }
  const occ = Array(SEATS).fill(null); seats.forEach((k, i) => { if (k != null) occ[k] = ids[i]; });
  return { seats, shape: shapeOf(occ), occ };
}

/** 이 교전 졸개들의 변종(색·속성·덩치, enemyKin.js). 정비 때 미리 보기와 교전 시작이 같은 값 */
export function encLooks(state, data, enc = state.enc) {
  const spec = state.plan?.[enc]; if (!spec) return []; if (state.duel || state.special || state.lesson) return spec.ids.map(() => null);
  const E = gcfg(data).endless, tier = state.endless ? E.loopTier[Math.min(spec.loop ?? 0, E.loopTier.length - 1)] : tierKey(state);
  return foeLooks(data, data.stageById[spec.stageId] ?? state.stage, tier, spec.gi ?? enc, spec.ids);
}

function addEnemy(state, data, id, wave, seatWant = null, look = null) {
  const g = gcfg(data), def = data.enemyById[id];
  const style = rule(state, 'giants') && !def.boss ? 'bruiser' : roleOfEnemy(g, id, def);
  const ranged = style === 'ranged' || style === 'support';
  const order = seatOrder(def.boss ? 'bruiser' : style);
  const seat = seatWant != null && state.eSeats[seatWant] == null ? seatWant : order.find((k) => state.eSeats[k] == null);
  if (seat == null) return null;
  // 웨이브 성장 대신 교전 번호로 성장(1교전 1배 → 마지막 1+growth×(N-1)배).
  // 길 디펜스용 숫자(튼튼한 적 5배, 보스 200배)는 차이가 너무 커서 0.6제곱으로 눌러 씀.
  const e = makeEnemy(id, 1, state.stage, data, state.nextEid++);
  const here = state.plan?.[state.enc], gi = here?.gi ?? state.enc, sg = here?.seg ?? 0;   // 무제한 도전: 그 스테이지에서의 교전 번호 · 몇 번째 스테이지째인가
  // 무제한 도전은 키운 동물·유물을 그대로 들고 다음 스테이지로 가므로, 스테이지를 넘을 때마다 적이 곱으로 세짐
  const up = (1 + g.growth * gi) * Math.pow(1 + (g.endless?.segHp ?? 0), sg), upA = (1 + g.atkGrowth * gi) * Math.pow(1 + (g.endless?.segAtk ?? 0), sg);
  const sm = Math.pow(state.stage.mult ?? 1, g.stageHpPow) * (data.config.difficulty?.enemyHp ?? 1);
  const pack = def.spawnCount > 1 ? def.spawnCount * 0.8 : 1;
  const hp = def.boss ? 30 * Math.pow((def.miniboss || def.hp < 3000 ? def.hp : g.bossBase) / 30, g.squash) * g.bossHp * (def.pattern?.type === 'summon' ? g.summonerHp : 1) * (g.bossTune?.[id]?.hp ?? 1) : 30 * Math.pow((def.hp * pack) / 30, g.squash) * g.enemyHp;
  const tune = normalTune(state, data)?.[0] ?? g.stageScale?.[state.stage.id] ?? 1;
  const TM = g.tierMul?.[tierKey(state)] ?? null;   // 난이도 배율(특성이 받쳐 줘야 깨지게)
  // 첫 스테이지는 기존 적 체력이 낮아 성장·마법을 쓸 시간이 조금 더 필요하다.
  const opening = state.stage.id === 'forest-1' && !state.endless;
  const balance = balanceOf(data);
  const pressure = pressureAt(state,data);
  const mainBoss = pressure?.boss && id === state.stage.boss;
  if (mainBoss) e.pressure = pressure;
  const healthScale = def.boss ? (opening ? balance.openingBossHp : balance.bossHp) : (opening ? balance.openingHp : balance.enemyHp);
  // 난이도 올림(2026-12-17 사용자 "전체적으로 어렵게 … 머리 쓰면서 깨는 맛"): difficulty.enemyHp·enemyAttack을 올리되
  //  보스는 bossHp·bossAttack배만(봇이 보스의 막기 타이밍을 못 맞춰 잴 수 없어 덜 올림), 첫 스테이지 보통 난이도는 firstStage배(처음 하는 사람의 첫 판은 그대로)
  const DF = data.config.difficulty ?? {}, ease = state.hard || state.special || state.duel ? null : opening ? DF.firstStage : DF.earlyNormal?.[state.stage.id];
  const dHp = (def.boss ? DF.bossHp ?? 1 : 1) * (ease?.hp ?? 1), dAtk = (def.boss ? DF.bossAttack ?? 1 : 1) * (ease?.attack ?? 1);
  // 이어치기가 생기며 우리가 세진 만큼, 하드부터는 적도 그만큼 단단하게(노멀은 normalTune이 맡음)
  const met = state.hard && relayOn(state, data) ? relayCfg(data).tough : 1;
  e.hp = e.maxHp = Math.max(1, Math.round(hp * healthScale * sm * dHp * up * tune * met * (state.hard ? g.hardHp : 1) * (TM?.hp ?? 1) * (mainBoss ? pressure.bossHp : pressure?.hp ?? 1)));
  const atk0 = def.attack || g.zeroAttack;
  const atk = 5 * Math.pow((atk0 * (def.spawnCount > 1 ? def.spawnCount * 0.5 : 1)) / 5, g.squash) * (def.boss ? g.bossAtk * (g.bossTune?.[id]?.atk ?? 1) : g.enemyAtk);
  e.attack = Math.max(1, Math.round(atk * balance.enemyAttack * Math.pow(state.stage.mult ?? 1, g.stageAtkPow) * (data.config.difficulty?.enemyAttack ?? 1) * dAtk * upA * (TM?.atk ?? 1) * (mainBoss ? pressure.bossAttack : pressure?.attack ?? 1)));
  // 신계 마지막 보스(2026-12-07 사용자 "신계 마지막 보스는 난이도 더 올려줘"): 그 스테이지 보스만 더 단단·아프게, 필살기 자주, 2단계도 켬
  const GF = g.godFinal;
  if (GF && def.boss && !def.miniboss && tierKey(state) === 'god' && state.stage.id === GF.stage && !state.endless) {
    e.godFinal = true;
    e.hp = e.maxHp = Math.round(e.maxHp * (GF.hp ?? 1)); e.attack = Math.round(e.attack * (GF.atk ?? 1));
    if (GF.interval) e.interval = (e.interval || g.zeroInterval) * GF.interval;
  }
  // 대결: 친구 동물은 계산한 수치 그대로(스테이지 배율·성장 없음)
  if (def.raw) { e.hp = e.maxHp = def.hp; e.attack = def.attack; e.interval = def.interval; e.animal = def.animal; e.animalStage = def.stage; if (def.chimera) e.chimera = { ...def.chimera }; if (def.companion) e.companion = true; }
  // 리더 스킬 '적 약화'(2026-12-17 사용자 "상대방을 너프한다거나"): 적 공격·체력 −%(보스는 leader.bossCut배만). 덱 대결의 친구 동물(raw)은 그대로
  if (!def.raw && !state.duel) {
    const cut = (key) => 1 - Math.min(60, eco(state, data, key) ?? 0) / 100 * (def.boss ? data.config.leader?.bossCut ?? 1 : 1);
    const kh = cut('foeHp'), ka = cut('foeAtk');
    if (kh < 1) e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * kh));
    if (ka < 1) e.attack = Math.max(1, Math.round(e.attack * ka));
  }
  if (e.heal) e.heal = { ...e.heal, percent: e.heal.percent * g.healMult };
  e.interval = e.interval || g.zeroInterval;
  Object.assign(e, { ...(def.like && { like: def.like }), ...(def.role && { role: def.role }), skin: def.skin, tint: def.tint, seat, gauge: state.rng() * 0.3, name: def.name, ranged, style, element: enemyElement(data, state.stage, id, state.rng()), shieldLeft: 0, patternT: def.pattern?.every ?? 0, healT: def.heal?.every ?? 0, burnDps: 0, burnLeft: 0, curseLeft: 0, pos: 0 });
  // 등급(색): 스테이지 번호에 따라 푸른(1)·붉은(2)·검은(3)
  if (!def.boss && !state.lesson && !def.raw) {
    const si = Math.max(0, data.stages.findIndex((x) => x.id === state.stage.id)), ch = g.rankChance[Math.min(si, g.rankChance.length - 1)] ?? [0, 0, 0];
    const r = state.rng(); const rank = r < ch[2] ? 3 : r < ch[2] + ch[1] ? 2 : r < ch[2] + ch[1] + ch[0] ? 1 : 0;
    if (rank) { const R = g.ranks[rank]; e.rank = rank; e.name = `${R.prefix} ${e.name}`; e.hp = e.maxHp = Math.round(e.maxHp * R.hp); e.attack = Math.round(e.attack * R.atk); }
  }
  // 변종(enemyKin.foeLooks): 속성(색)과 덩치. 등급(푸른·붉은·검은)이 붙은 적은 색이 겹치니 덩치만
  if (look && !def.raw && !def.boss) {
    const lk = { el: e.rank ? null : look.el, size: look.size }, Z = lookSize(data, lk);
    if (lk.el) { e.element = lk.el; e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * (g.foeMix?.look?.elHp ?? 1))); }
    if (Z) { e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * Z.hp)); e.attack = Math.max(1, Math.round(e.attack * Z.atk)); e.interval *= Z.tempo; }
    if (lk.el || lk.size) { e.look = { ...lk, scale: Z?.scale ?? 1 }; e.name = e.rank ? `${g.ranks[e.rank].prefix} ${lookName(data, lk, id)}` : lookName(data, lk, id); }
  }
  // 하드: 정예(방패·분노·재생·가시) — 이름 옆에 표시
  if (state.hard && !def.boss && state.rng() < g.eliteChance * (state.tier ? 2 : 1)) {
    e.elite = ['shield', 'rage', 'regen', 'thorns'][Math.floor(state.rng() * 4)];
    e.hp = e.maxHp = Math.round(e.maxHp * g.eliteHp);
  }
  if (state.trainingPct && !def.raw && !state.duel && !state.special) {
    const k = 1 - state.trainingPct / 100;
    e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * k));
    e.attack = Math.max(1, Math.round(e.attack * k));
  }
  state.eSeats[seat] = e.eid;
  e.tempo = g.tempo ?? 1;
  if (state.bossReview && e.id !== state.stage.boss) state.bossReview.summons++;
  state.enemies.push(e);
  state.seenEnemies.add(id);
  return e;
}

/** 배치·역할 구성 보너스(formation.json). 정비 중엔 자리를 바꿀 때마다 새로 계산, 교전 중엔 시작할 때 값을 고정(줄이 당겨져도 갑자기 감소가 붙지 않게). 결과는 state.formation */
function formationOf(state, data) {
  const cfg = data.formation;
  if (state.phase === 'fight' && state.formation && state.formation.enc === state.enc) return state.formation;
  const ss = seatStyles(state);
  const units = state.field.filter((u) => !u.resting && u.seat != null).map((u) => { const role = roleFromStyle(styleOf(u)); return { uid: u.uid, seat: u.seat, role, roles: rolesOf(u, role, cfg, data.unitById, u.kind === 'chimera' ? data.recipeById?.[u.speciesId]?.role : null), vanguard: isVanguardSeat(ss, u.seat), brace: isBraceSeat(ss, u.seat) }; });
  for (const u of state.field) { const x = units.find((y) => y.uid === u.uid); u.vanguard = !!x?.vanguard; u.braceSeat = !!x?.brace; }   // 선봉 표시(교전 첫 공격 덤은 unitAct)
  return (state.formation = { ...formationInfo(units, cfg), enc: state.enc });
}

export function refreshMods(state, data) {
  for (const u of state.field) u.pos = 0;
  const fm = formationOf(state, data);
  { const g = gcfg(data), on = state.star != null && state.field.some((x) => x.uid === state.star);
    for (const u of state.field) {
      if (u.kind === 'chimera' && u.stats && u.stats.jobs === undefined) u.stats.jobs = parentJobs(u.parts, data);   // 예전에 저장한 판의 키메라도 하이브리드로
      const m = { ...(u.buildMods ?? {}) };
      const tn = tuneOf(u, g);
      setAttack(u, tn, data);
      if (tn) for (const k of ['hp', 'dmg', 'interval', 'taken']) if (tn[k]) m[k] = (m[k] ?? 0) + tn[k];
      if (u.trained) m.dmg = (m.dmg ?? 0) + u.trained * g.trainDmg;
      // 사연 동물(2026-11-30 "해당 스테이지에서 그 동물을 뽑으면 10프로 버프"): 그 판의 주인공 종은 체력·피해 +storyBuff%
      if (u.kind === 'base' && state.storyAnimals?.includes(u.speciesId)) { const sb = g.storyBuff ?? 10; m.dmg = (m.dmg ?? 0) + sb; m.hp = (m.hp ?? 0) + sb; }
      { const f = fm.byUid[u.uid]; if (f) for (const k of ['dmg', 'taken', 'interval']) if (f[k]) m[k] = (m[k] ?? 0) + f[k]; }
      if (state.duel) m.hp = (m.hp ?? 0) + (state.duel.hpMul - 1) * 100;
      if (u.kind === 'weak') { const up = (u.copy?.power ?? 0) + growPct(state, data, u); if (up) { m.hp = (m.hp ?? 0) + up; m.dmg = (m.dmg ?? 0) + up; } }   // 슬라임: 변신한 힘 + 자람
      if (on) { if (u.uid === state.star) { m.dmg = (m.dmg ?? 0) + g.starDmg; m.hp = (m.hp ?? 0) + g.starHp; } else m.dmg = (m.dmg ?? 0) + g.starOthers; }
      // 큰 한 마리 보정(config.solo.hp·dmg)과 동행 보정(config.companion): 다른 덤(덱 대결 체력 ×6 등)에 곱해서 — 더하면 묻혀 버림
      { const S = data.config.solo, C = data.config.companion ?? {}, mul = (k) => (S?.on && isBig(u) ? 1 + (S[k] ?? 0) / 100 : 1) * (u.companion ? (1 + (C[k] ?? 0) / 100) * (u.compK ?? 1) : 1);
        const dt = state.duel && !u.companion && u.kind === 'base' ? 1 + (dcfg(data).tune?.[u.speciesId] ?? 0) / 100 : 1;   // 덱 대결 종 균형(양쪽 똑같이, duel.tune %): 체력은 여기서, 피해는 덤 상한에 묻히지 않게 duelHit에서 곱함
        for (const k of ['hp', 'dmg']) { const f = mul(k) * (k === 'hp' ? dt : 1); if (f !== 1) m[k] = (100 + (m[k] ?? 0)) * f - 100; }
        if (u.companion && C.taken) m.taken = (m.taken ?? 0) + C.taken;
        // 동행 몫(2026-11-29 선생님 "동행 없는 같은 덱 상대로 60% 안쪽"): 동행을 데려간 쪽 덱 동물은 힘을 조금 나눠 씀(config.companion.deck) — 몸 하나 더의 덤을 메움
        { const dk = state.hasCompanion ? companionDeckCut(data, state.hasCompanion) : null;
          if (!u.companion && dk?.hp) m.hp = (100 + (m.hp ?? 0)) * (1 + dk.hp / 100) - 100; } }   // 피해 몫은 덤 상한에 묻히지 않게 duelHit에서(2026-12-25)
      u.extraMods = Object.keys(m).length ? m : null;
    } }
  const hpBefore = state.phase === 'fight' ? state.field.map((u) => [u, u.hp]) : null;
  const { bonds } = computeMods(state,data);
  // 최대 체력이 바뀌면(동료가 쓰러져 특성이 꺼짐 등) 체력도 같은 비율로 바뀜 → 장부에 'scale'(체력바 비율은 그대로라 화면엔 숫자 없음)
  if (hpBefore) for (const [u, h] of hpBefore) if (Math.abs(u.hp - h) > 1e-9) hpNote(state, { side: 'u', id: u.uid, d: u.hp - h, kind: 'scale', by: null, cause: 'maxHp' });
  // 유물 공명: 연전에서 유물 하나마다 모든 동물 피해 +relicAll%
  const n = (state.relics ?? []).length, k = gcfg(data).relicAll ?? 0;
  if (n && k) for (const u of state.field) if (u.mods) u.mods.dmg = (u.mods.dmg ?? 0) + n * k;
  for (const u of state.field) { if (u.maxHp == null) u.maxHp = u.stats.hp; if (u.hp > u.maxHp) { if (state.phase === 'fight') setHp(state, u, u.maxHp, 'scale', null, 'maxHp'); else u.hp = u.maxHp; } }
  return bonds;
}

// ---------- the fight ----------
const say = (state, line) => { state.log.push(josa(line)); if (state.log.length > 6) state.log.shift(); };

/** 앞줄이 비면 뒷줄 근접이 한 칸 앞으로(다키스트 던전처럼 줄이 당겨짐). 적도 같음. */
export function closeRanks(state) {
  const pull = (seats, get, alive, wantsFront) => {
    for (const f of FRONT) {
      const cur = get(seats[f]);
      if (cur && alive(cur)) continue;
      // 뒷줄에서 앞줄로 나올 친구: 근접 먼저, 없으면 아무나(앞줄이 통째로 비었을 때만)
      const frontAlive = FRONT.some((k) => alive(get(seats[k])));
      const cands = BACK.map((b) => [b, get(seats[b])]).filter(([, x]) => x && alive(x));
      const pick = cands.find(([, x]) => wantsFront(x)) ?? (frontAlive ? null : cands[0]);
      if (!pick) continue;
      const [b, x] = pick;
      [seats[f], seats[b]] = [seats[b], seats[f]];
      x.seat = f;
      const other = get(seats[b]); if (other) other.seat = b;
      state.events.push({ type: 'step', who: x.uid ? 'u' : 'e', id: x.uid ?? x.eid, from: b, to: f });
    }
  };
  pull(state.seats, (id) => state.field.find((u) => u.uid === id), aliveU, prefersFront);
  pull(state.eSeats, (id) => state.enemies.find((e) => e.eid === id), aliveE, (e) => !e.ranged);
}

const buffSum = (state, stat) => state.allyBuffs.reduce((s, b) => s + (b.stat === stat ? b.percent : 0), 0);
const uInterval = (state, u) => effInterval(u) * (activeJobs(state) ? cadence(u,styleOf(u)) : 1) * (state.tempo ?? 1) * (1 - (clutchOf(state, u)?.speed ?? 0) / 100) * Math.max(0.3, 1 + buffSum(state, 'interval') / 100) * (u.awake?.speed ?? 1) * (u.suppressed ? 1.3 : 1);
const eInterval = (e) => e.interval * (e.tempo ?? 1) * (e.slowLeft > 0 ? 1 / Math.max(0.2, 1 - e.slowPct / 100) : 1) * (e.suppressed ? 1.3 : 1);

/** Advance the current encounter by dt seconds. */
export function tickGauntlet(state, data, dt) {
  if (state.phase !== 'fight') return;
  const g = gcfg(data);
  const prevData = tickingData, prevConfig = tickingConfig;
  tickingData = data;
  tickingConfig = g;
  try {
    const max = 0.05;
    for (let left = dt; left > 1e-9 && state.phase === 'fight'; left -= max) sub(state, data, Math.min(max, left), g);
  } finally {
    tickingData = prevData;
    tickingConfig = prevConfig;
  }
}

// A rescue is earned by taking an actual hit. One enemy keeps its next
// target through the wind-up, even when the attempt fails.
/** 서로 지키기(bodyguard.js)가 전장을 보는 눈: 싸움 방식 · 문 일로 자리를 비웠나 · 닿나 · 지켜 줄 수 있나 */
const guardView = (s, g) => ({ style: styleOf, away: (x) => siegeOn(s) && (sneaking(s, x) || guarding(s, x)), can: (e, u) => canCharge(s, e, u), near: (t, u) => contact(s, t, u, guardCfg(s.dataRef).reach) && clearLine(s, t, u), guard: (u) => tacticOf(u, g) === 'guard' });
export function rollTaunt(rng, chance = .8, immunity = .2) {
  if (rng() < immunity) return 'immune';
  return rng() < chance ? 'success' : 'miss';
}
function callGuard(s, g, e, victim, covering = null) {
  const team = s.teamwork;
  if (!team || team.aid || s.time < team.callAt || !aliveE(e) || !aliveU(victim)
      || styleOf(victim) === 'bruiser' || clashOfE(s,e.eid) || e.chase) return;
  const guards = fighters(s).filter(x => styleOf(x) === 'bruiser' && !(x.stunLeft > 0)
    && (x.protectAt ?? -99) + g.protectCd <= s.time);
  const tank = covering ?? guards.find(x => tacticOf(x,g) === 'guard') ?? guards[0];
  if (!tank) return;
  tank.protectAt = s.time;
  team.callAt = s.time + 5;
  e.chase = { uid:tank.uid, victim:victim.uid, at:s.time+.85, until:s.time+5 };
  s.events.push({type:'helpCall', uid:tank.uid, for:victim.uid, eid:e.eid});
}
function tickTeamwork(s,g) {
  const team = s.teamwork;
  if (!team) return;
  const us = fighters(s);
  const available = (id,style) => us.find(u => u.uid===id && styleOf(u)===style && !(u.stunLeft>0));
  for (const e of s.enemies) {
    const p = e.chase;
    if (!p) continue;
    const guard = us.find(u=>u.uid===p.uid && styleOf(u)==='bruiser' && (p.result || !(u.stunLeft>0)));
    if (!aliveE(e) || isAway(e) || s.time>=p.until || !guard || (p.result!=='success' && !us.some(x=>x.uid===p.victim))) {
      e.chase = null; continue;
    }
    if (!p.result && s.time>=p.at) {
      const immune = rule(s,'noTaunt') || e.boss || g.phasers.includes(e.like ?? e.id);
      p.result = rollTaunt(s.rng, guard.stats.tauntChance ?? g.tauntChance, immune ? 1 : e.tauntImmunity ?? g.tauntImmunity);
      if (p.result==='success') {
        e.deepT=0; e.deepUid=null; e.diveMark=null;
        dstat(s,'taunt');
      }
      s.events.push({type:'tauntRoll', uid:p.uid, for:p.victim, eid:e.eid, result:p.result});
    }
  }
  const job = team.aid;
  if (job) {
    const a = available(job.from,'support');
    // The patient can still receive care while stunned or knocked back.
    const b = us.find(u=>u.uid===job.to && styleOf(u)==='bruiser');
    if (!a || !b) { team.aid=null; return; }
    if (s.time < job.at) return;
    if(!contact(s,a,b,109)||!clearLine(s,a,b)) {
      if(s.time-job.at<4)return;
      team.aid=null;
      return;
    }
    team.aid = null;
    const amt = healA(s,b,b.maxHp*.06,a,'응급처치');
    if(amt>0) supportEvent(s.fronts,a,b,'aid');
    s.events.push({type:'firstAid', uid:a.uid, to:b.uid, amt});
    team.song = {uid:a.uid, at:s.time+.8};
    return;
  }
  if (team.song && s.time>=team.song.at) {
    const a = available(team.song.uid,'support');
    team.song = null;
    if (a) {
      s.allyBuffs.push({stat:'dmg', percent:5, left:2.5, by:a.uid});
      aid(s,'buff',a,us,{stat:'dmg',dur:2.5,song:true});
    }
  }
  if (s.time < team.aidAt || s.enemies.some(e=>e.chase && s.time<e.chase.at+.75) || s.encTime < g.charge+1 || !s.enemies.some(aliveE)) return;
  const tank = lowest(us.filter(u=>styleOf(u)==='bruiser' && u.hp < u.maxHp*.97 && !(u.stunLeft>0)));
  const medic = tank && us.find(u=>styleOf(u)==='support' && !(u.stunLeft>0) && !(u.pinUntil>s.time));
  if (!medic) return;
  const dealer = us.find(u=>['skirm','ranged'].includes(styleOf(u)) && !(u.stunLeft>0));
  team.aidAt = s.time+10;
  const threat = s.enemies.find(e=>aliveE(e) && e.chase?.uid===tank.uid)
    ?? findE(s,clashOfU(s,tank.uid)?.eid);
  team.aid = {from:medic.uid,to:tank.uid,at:s.time+1.14,dealer:dealer?.uid,threat:threat?.eid};
  s.events.push({type:'medicCall',uid:tank.uid,medic:medic.uid,dealer:dealer?.uid});
}

/** 역할 박자(roleBeats.js)가 전장을 만지는 손 */
const roleView = (s, data, g) => ({
  fighters: () => fighters(s), styleOf, busy: () => raidBusy(s), clashOfE: (e) => +!!clashOfE(s, e.eid), far: (a, b) => Math.abs(laneOf(a.seat) - laneOf(b.seat)) * 10 + Math.abs(colOf(a.seat) - colOf(b.seat)),
  part: (e) => { const c = clashOfE(s, e.eid); if (c && s.bg) partClash(s, c, guardCfg(data).clash.part, 'role'); },
  canAid: (by,x) => clearLine(s,by,x),
  localHeal: (x,n,by,kind) => healA(s,x,n,by,kind),
  // 시전 시 확인한 지속 효과·직전 대상에서 이어지는 연쇄는 시전자의 새 위치로 다시 검사하지 않는다.
  pulseHeal: (x,n,by,kind) => {
    const got = setHp(s,x,Math.min(x.maxHp,x.hp+n*(1+(s.formation?.heal??0)/100)),'heal',by,kind);
    if (got>1e-9) s.hpLog.at(-1).aid=true;
    return Math.round(got);
  },
  healFactor: () => 1+((s.formation?.heal ?? 0)+(eco(s,data,'cheerPlus') ?? 0))/100,
  venom: (by,e,p) => {
    const k = matchK(s,data,by,e);
    const dmg = hurtEnemy(s,data,e,p.base*k.mult,null,false,{kind:'dot',credit:by,hunt:k.hunt,cause:'독니'});
    if (dmg>0) s.events.push({type:'profession',kind:'venom',by:by.uid,eid:e.eid,amt:dmg});
  },
  /** 외침처럼 온 전장에 닿는 회복(지형에 안 막힘). 화면 숫자는 roleActs가 띄움 */
  healA: (u, amt, by, cause) => { const v = amt * (1 + ((s.formation?.heal ?? 0) + (by ? eco(s, data, 'cheerPlus') ?? 0 : 0)) / 100), got = setHp(s, u, Math.min(u.maxHp, u.hp + v), 'heal', by, cause); if (got > 1e-9) s.hpLog[s.hpLog.length - 1].aid = true; return Math.round(got); },
  hurt: (u, amt, src, info) => { const n = s.hpN; hurtUnit(s, data, u, amt, src, info); if (s.hpN > n && info?.kind === 'dot') s.hpLog[s.hpLog.length - 1].aid = true; },
  mend: (e, amt) => healTo(s, e, amt, e, 'mend', 'regen'),
  /** 탱커 u가 t 앞에서 큰 한 방을 받아 냄(t가 없으면 u를 노린 것) */
  block: (e, t, u, amt, tap) => {
    const c = clashOfU(s, u.uid), close = !!t && t.hp / t.maxHp < 0.34; if (c) partClash(s, c, guardCfg(data).clash.part, 'cover');
    u.coverAt = s.time; u.advance = false; u.pinnedBy = null; if (t) stepBefore(s, u, t, e);
    hurtUnit(s, data, u, amt, e, { big: true, role: true, cause: 'smash' }); const dmg = Math.round(s.lastLost ?? 0);
    if (t) { t.guarded = (t.guarded ?? 0) + 1; t.payTo = e.eid; t.payUntil = s.time + 4; if (s.bg) s.bg.saved++; }
    s.events.push({ type: 'act', side: 'e', eid: e.eid, uid: u.uid, dmg, melee: !e.ranged, boss: e.boss, clash: false, style: e.style, heavy: true, smash: true, brace: !!tap, ...(t && { cover: t.uid, raid: true, close }) });
  },
  strike: (e, t, amt) => { hurtUnit(s, data, t, amt, e, { big: true, role: true, cause: 'smash' }); s.events.push({ type: 'act', side: 'e', eid: e.eid, uid: t.uid, dmg: Math.round(s.lastLost ?? 0), melee: !e.ranged, boss: e.boss, clash: false, style: e.style, heavy: true, smash: true }); },
});
/** 번쩍이는 친구(또는 힘 모으는 적)를 누름 */
export const tapRole = (state, data, side, id) => { const r = state.phase === 'fight' && state.rb ? roleTap(state, data, side, id, roleView(state, data, gcfg(data))) : { ok: false }; if (r.ok) relayGainOf(state, data, 'tap'); return r; };
/** 이어치기(relay.js)가 전장을 만지는 손 */
const relayView = (s, data, g) => ({
  free: (u) => !(siegeOn(s) && (sneaking(s, u) || guarding(s, u))), busy: () => raidBusy(s),
  strike: (u, e, k) => unitAct(s, data, u, g, { t: e, k }),
  hurt: (e, amt, u, name) => { const n = s.hpN, d = hurtEnemy(s, data, e, amt, u, false, { big: true, cause: name }); if (s.hpN > n) s.hpLog[s.hpLog.length - 1].aid = true; return d; },          // 숫자는 반응 그림이 띄움(relayStage)
  healA: (u, amt, by, cause) => { const got = setHp(s, u, Math.min(u.maxHp, u.hp + amt * (1 + (s.formation?.heal ?? 0) / 100)), 'heal', by, cause); if (got > 1e-9) s.hpLog[s.hpLog.length - 1].aid = true; return Math.round(got); },
  shield: (u, sec, by, name) => { u.shieldT = Math.max(u.shieldT ?? 0, s.time + sec); u.shieldBy = refOf(by); noteStatus(s, 'buff', by, [u], 'shield', name, sec, true); },
  ult: (u, n) => { for (let i = 0; i < n; i++) chargeUltG(u, data, 'hit'); }, line: (v) => { for (const c of s.clashes ?? []) c.push = Math.min(0.95, c.push + v); },
});
/** 이어치기: 빛나는 친구를 누름. opts = { just } (시험·연습 상대) */
export const tapRelay = (state, data, uid, opts = {}) => (state.phase === 'fight' && state.relay ? inSeq(state, () => relayTap(state, data, uid, relayView(state, data, gcfg(data)), opts)) : { ok: false });
export const relayChoices = (state, data) => (state.relay ? relayPicks(state, data, relayView(state, data, gcfg(data))) : []);
export const relayAdvice = (state, data, know = false) => (state.relay ? relayBest(state, data, relayView(state, data, gcfg(data)), know) : null);
export { relayAim };
function sub(state, data, d, g) {
  state.curSeq = null;
  state.time += d; state.encTime += d; state.actGap -= d;
  if (state.charging) {
    if (state.encTime < g.charge) return;
    state.charging = false;
    state.events.push({ type: 'collide', pairs: state.clashes.map((c) => ({ uid: c.uid, eid: c.eid })) });
    { const op = eco(state, data, 'openPush') ?? 0; if (op) for (const c of state.clashes) c.push = Math.min(0.95, c.push + op / 100); }
  }
  if (state.worldFight) tickWorldBattle(state,styleOf);
  tickOperation(state);
  // A single opening strike, including the normal shield and raid modifiers.
  // Wait through invulnerability. An untouched seal also blocks portal wins.
  if (state.huntSeal && !state.huntSeal.struck) {
    const hunter=fieldHunter(state,data), boss=state.enemies.find(e=>e.id===state.huntSeal.id && aliveE(e));
    if (hunter && boss && !isAway(boss) && !(hunter.stunLeft>0)) {
      const k=matchK(state,data,hunter,boss);
      const dealt=hurtEnemy(state,data,boss,effDamage(hunter)*k.mult,hunter,false,{cause:'천적 선제타',hunt:k.hunt,eff:k.tag});
      if (dealt>0) {
        state.huntSeal.struck=true;
        state.events.push({type:'hunterStrike',uid:hunter.uid,eid:boss.eid});
      }
    }
  }
  if (state.fronts) tickFronts(state,d,fighters(state),state.enemies.filter(e=>aliveE(e)&&!isAway(e)),{
    styleOf,healA,aid,spawn:(id,seat)=>addEnemy(state,data,id,state.plan[state.enc].wave,seat)
  });
  tickHanta(state,d,styleOf);
  tickFuse(state, data, (u) => joinFight(state, data, u));
  tickSiege(state,d,{ cut: (x, to) => setHp(state, x, to, 'hit', null, 'sneakCaught'), style: styleOf, tier: state.tier ? 2 : state.hard ? 1 : 0, atk: (x) => (x.uid != null ? effDamage(x) * (1 + buffSum(state, 'dmg') / 100) : x.attack), enter: (u) => joinFight(state,data,u), boss: (id) => !!data.enemyById[id]?.boss, spawn: (id) => addEnemy(state,data,id,state.plan[state.enc].wave) });
  if (gateLost(state)) return checkEnd(state,data,g);
  tickTeamwork(state,g);
  tickGuard(state,data,d,guardView(state,g));
  if (state.rb) inSeq(state, () => tickRoles(state,data,d,roleView(state,data,g)));
  if (state.relay) inSeq(state, () => tickRelay(state,data,d,relayView(state,data,g)));
  if (state.spellCd > 0) state.spellCd -= d;
  const sp = data.config.spells;
  if (sp && state.spells.length) state.mana = Math.min(sp.max, state.mana + (state.arc ? 1.65 : g.manaRegen) * (1 + (eco(state, data, 'manaRegen') ?? 0) / 100 + (state.formation?.mana ?? 0) / 100) * d);
  for (const b of state.allyBuffs) b.left -= d;
  state.allyBuffs = state.allyBuffs.filter((b) => b.left > 0);
  inSeq(state, () => updateSuppress(state, g));
  if (!state.charging) updatePins(state, g);
  tickUlt(state, data, d, { aliveE, fighters, healA, aid });   // 역할별 필살기: 날아간 적 복귀 · 함정·장판·깃발
  // 상태: 독·불·둔화·기절·저주
  for (const e of state.enemies) {
    if (!aliveE(e)) continue;
    if (e.poisonLeft > 0) { e.poisonLeft -= d; hurtEnemy(state, data, e, e.poisonDps * d, null, true, { kind: 'dot', cause: 'poison', credit: findU(state, e.poisonBy) }); }
    if (e.burnLeft > 0) { e.burnLeft -= d; hurtEnemy(state, data, e, e.burnDps * d, null, true, { kind: 'dot', cause: 'burn', credit: findU(state, e.burnBy) }); }
    if (e.markLeft > 0) { e.markLeft -= d; if (e.markLeft <= 0) e.markPct = 0; }   // 사냥 신호(늑대)
    if (e.charmLeft > 0) e.charmLeft -= d;   // 홀림(여우)
    if (e.slowLeft > 0) e.slowLeft -= d;
    if (e.curseLeft > 0) e.curseLeft -= d;
    if (e.elite === 'regen') setHp(state, e, Math.min(e.maxHp, e.hp + e.maxHp * 0.015 * d), 'regen', e, 'regen');
    // 하드 보스 2단계: 체력 절반 아래에서 더 세지고 기술이 잦아짐
    // 보스 단계(2026-11-27): 2단계 보스부터 노멀도 체력 절반에서 2단계, 3단계 보스부터 25%에서 광폭화
    if (!e.raid && (!state.hard || e.godFinal) && e.boss && g.bossSkill && stageTier(state) >= 2 && !e.phase2 && e.hp < e.maxHp / 2) { e.phase2 = true; e.attack = Math.round(e.attack * g.bossSkill.phase2Atk); if (e.pattern) e.pattern = { ...e.pattern, every: e.pattern.every * 0.75 }; state.events.push({ type: 'phase2', eid: e.eid }); say(state, `${e.name} 2단계!`); }
    if (!e.raid && e.boss && g.bossSkill && stageTier(state) + (state.hard ? 1 : 0) >= 3 && !e.phase3 && e.hp < e.maxHp * g.bossSkill.phase3At) { e.phase3 = true; e.attack = Math.round(e.attack * g.bossSkill.phase3Atk); e.interval *= g.bossSkill.phase3Speed; if (e.slamT > 2) e.slamT = 2; state.events.push({ type: 'phase3', eid: e.eid }); say(state, `${e.name} 광폭화!`); }
    if (!e.raid && state.hard && g.bossPhase2 && e.boss && !e.phase2 && e.hp < e.maxHp / 2) { e.phase2 = true; e.attack = Math.round(e.attack * 1.4); if (e.pattern) e.pattern = { ...e.pattern, every: e.pattern.every * 0.6, count: (e.pattern.count ?? 1) + 1 }; state.events.push({ type: 'phase2', eid: e.eid }); say(state, `${e.name}: 2단계!`); }
    if (e.shieldLeft > 0) e.shieldLeft -= d;
    if (e.raid) inSeq(state, () => raidTick(state, data, e, d));   // 돌진 피해가 들이받는 순간에 보이게 번호로 묶음
    if (e.pressure) beginCounter(state,e,e.pressure);
    if (e.stunLeft > 0) { e.stunLeft -= d; continue; }
    e.gauge = Math.min(1, e.gauge + d * laneSpeed(state,e) * hantaPace(state,e) * worldPace(state,e) / eInterval(e));
    inSeq(state, () => bossTimers(state, data, e, d));
  }
  for (const u of fighters(state)) {
    // 연전에는 기본 자연 회복이 없다. 인연으로 추가되는 회복분만 적용한다.
    if (g.formationBonds!==false && u.mods?.regen>0 && u.hp<u.maxHp && state.time-u.lastHitAt>=data.config.regen.delay) {
      healTo(state,u,u.maxHp*data.config.regen.percentPerSec*u.mods.regen*d/10000,u,'꿀 나눠 먹기','regen');
    }
    if (u.elCd > 0) u.elCd -= d;
    if (u.stunLeft > 0) { u.stunLeft -= d; continue; }
    u.gauge = Math.min(1, u.gauge + d * laneSpeed(state,u) * hantaPace(state,u) * worldPace(state,u) / uInterval(state, u));
    inSeq(state, () => timerSkills(state, data, u, d));
    inSeq(state, () => sigTick(state, data, u, d, g));
  }
  updateStances(state, data, d, g);
  inSeq(state, () => updateClashes(state, data, d, g));
  // 진형 붕괴: 한쪽 브루저(탱 태세 포함)가 모두 쓰러지면 그쪽은 받는 피해 +collapseTaken%, 상대가 뒷줄로 밀고 들어옴
  if (!state.collapse.u && state.hadTank?.u && !fighters(state).some((u) => styleOf(u) === 'bruiser')) { state.collapse.u = true; state.events.push({ type: 'collapse', side: 'u' }); say(state, '우리 진형 붕괴!'); }
  if (!state.collapse.e && state.hadTank?.e && !state.enemies.some((e) => aliveE(e) && e.style === 'bruiser')) {
    state.collapse.e = true;
    for (const e of state.enemies) if (aliveE(e)) e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? 0.3 : g.collapseStun);
    state.events.push({ type: 'collapse', side: 'e' }); say(state, '적 진형 붕괴!');
  }
  inSeq(state, () => comebackTick(state, data, g));
  if (state.duel) { duelHeat(state, data); if (!state.duel.live && cpuShout(state, data)) duelShout(state, data, 'e'); }
  inSeq(state, () => reviveTick(state, data, g));
  inSeq(state, () => hazardTick(state, data, g, d));
  if (state.bossWarn && state.time >= state.bossWarn.at) inSeq(state, () => bossSlam(state, data, g));
  // 역전 각성: 동료가 절반 넘게 쓰러지고 체력이 낮은 동물 하나가 깨어남(교전마다 한 번). 약할수록(어린·약체) 크게
  if ((state.awoke ? 1 : 0) + (state.awoke2 ? 1 : 0) < (rule(state, 'heroes') ? 2 : 1)) {
    const all = state.field.filter((u) => !u.resting), live = fighters(state);
    if (all.length >= 2 && live.length <= all.length * g.awakenAllies) {
      const RK = { young: 1, teen: 0.75, adult: 0.5, spirit: 0.25 };
      const cand = live.filter((u) => !u.awake && u.hp / u.maxHp < g.awakenHp).sort((a, b) => (RK[b.stage] ?? 0.3) + (b.kind === 'weak' ? 0.5 : 0) - (RK[a.stage] ?? 0.3) - (a.kind === 'weak' ? 0.5 : 0))[0];
      if (cand) {
        const weak = Math.min(1.5, (RK[cand.stage] ?? 0.3) + (cand.kind === 'weak' ? 0.5 : 0));
        if (state.awoke) state.awoke2 = true; else state.awoke = true;
        cand.awake = { dmg: 1 + (g.awakenBase + g.awakenWeak * weak) * (rule(state, 'heroes') ? 1.5 : 1) / 100, speed: 1 - g.awakenSpeed / 100 };
        setHp(state, cand, Math.max(cand.hp, cand.maxHp * g.awakenHeal), 'heal', cand, 'awaken'); cand.stunLeft = 0; cand.gauge = 1;
        for (const e of state.enemies) if (aliveE(e)) e.stunLeft = Math.max(e.stunLeft ?? 0, 0.8);
        // 약점 극복: 각성하면 약점 하나가 강점으로 뒤집힘(이번 판 내내). 처음 본 뒤집힘은 도감 특성 탭에 기록
        const flip = flipOneWeak(state, data, cand);
        state.events.push({ type: 'awaken', uid: cand.uid, weak, flip }); say(state, `${cand.stats.name} 각성!${flip ? ` 약점 극복: ${flip.from} → ${flip.to}` : ''}`);
        dstat(state, 'awaken');
      }
    }
  }
  // 무쌍 견제: 한 마리가 피해의 절반 넘게 넣으면 적이 그 동물을 집중(표식)
  if (state.focus == null && state.encTime > g.focusAfter) {
    const ent = Object.entries(state.dmgWave), tot = ent.reduce((a, [, r]) => a + r.dmg, 0);
    const top = ent.sort((a, b) => b[1].dmg - a[1].dmg)[0];
    if (top && tot > 0 && top[1].dmg / tot > g.focusShare && ent.length >= 3) { const u = findU(state, +top[0]); if (aliveU(u)) { state.focus = u.uid; state.events.push({ type: 'focus', uid: u.uid }); say(state, `적이 ${u.stats.name}을(를) 노림!`); } }
  }
  // 고립: 후열이 다 쓰러지고 브루저만 남으면 받는 피해 +, 미는 힘 −
  if (!state.isolated.u && state.field.some((u) => isBack(u)) && !fighters(state).some(isBack) && fighters(state).some((u) => styleOf(u) === 'bruiser')) { state.isolated.u = true; state.events.push({ type: 'isolate', side: 'u' }); say(state, '우리 브루저 고립!'); }
  if (!state.isolated.e && state.enemies.some((e) => e.style === 'ranged' || e.style === 'support') && !state.enemies.some((e) => aliveE(e) && (e.style === 'ranged' || e.style === 'support')) && state.enemies.some((e) => aliveE(e) && e.style === 'bruiser')) { state.isolated.e = true; state.events.push({ type: 'isolate', side: 'e' }); say(state, '적 브루저 고립!'); }
  // 돌파 예고: 돌파꾼의 게이지가 diveMarkAt을 넘으면 노릴 후열을 정하고 빨간 화살표로 알림(한 번에 하나만 보이게 화면이 고름)
  // 한 쪽당 diveGap초에 한 번만 돌파 예고(교전당 2~4번)
  state.diveAt ??= { u: -99, e: -99 };
  // 수업: 앞이 안 뚫리는 교전 5초째 → '후열을 노려 봐' 안내
  if (state.lesson === 'wall' && !state.lessonShown && state.encTime > 5) { state.lessonShown = true; state.events.push({ type: 'lesson', kind: 'wall' }); }
  const facing = state.hanta?.beat === 'face';   // 한타 전장의 대치: 아직 아무도 뛰어들지 않음
  if (state.tLevel > 0 && !facing) for (const u of fighters(state)) {
    if (state.time - state.diveAt.u < g.diveGap) break;
    if (raidingBase(state,u) || u.diveMark || u.pinnedBy != null || (u.gauge ?? 0) < g.diveMarkAt || !divesU(u, g)) continue;
    const back = state.enemies.filter((e) => aliveE(e) && (e.style === 'ranged' || e.style === 'support') && (!e.flying || u.stats.canHitFlying || u.stats.flyer));
    if (!back.length) continue;
    const t = lowest(back); u.diveMark = { eid: t.eid }; state.diveAt.u = state.time;
    dstat(state, 'uMark'); state.events.push({ type: 'diveMark', side: 'u', from: u.uid, to: t.eid });
  }
  if (state.tLevel > 0 && !facing) for (const e of state.enemies) {
    if (state.time - state.diveAt.e < (state.lesson === 'dive' || rule(state, 'swarm') ? 2.5 : g.diveGap)) break;
    if (!aliveE(e) || raidingBase(state,e) || e.chase || e.raidFor != null || e.diveMark || e.pinnedBy != null || (e.gauge ?? 0) < g.diveMarkAt || !divesE(state, e, g) || clashOfE(state, e.eid)) continue;
    if (state.rng() > (state.temper?.diveChance ?? 0.65)) { e.diveMark = { skip: true }; state.diveAt.e = state.time - g.diveGap / 2; continue; }
    const back = fighters(state).filter(isBack);
    if (!back.length) continue;
    const t = markTarget(state,e,back,styleOf) ?? lowest(back); e.diveMark = { uid: t.uid }; state.diveAt.e = state.time;
    dstat(state, 'eMark'); state.events.push({ type: 'diveMark', side: 'e', from: e.eid, to: t.uid });
  }
  // 한 번에 하나: 게이지가 가득 찬 쪽 중 가장 오래 기다린 하나만, stagger 간격으로
  if (state.actGap <= 0 && !relayOpen(state)) {          // 이어치기 동안에는 다른 동물이 끼어들지 않음
    const gate = siegeOn(state), foes = !gate || state.enemies.some(aliveE), pals = !gate || fighters(state).length > 0;   // 상대가 하나도 없으면 문을 칠 친구만 움직임
    const ready = [
      ...fighters(state).filter(u => !(gate && (sneaking(state,u) || guarding(state,u))) && (foes || sieging(state,u)) && u.uid !== state.teamwork?.aid?.from && u.gauge >= 1 && !crossingTide(state,u) && !holdsBack(state,u,styleOf(u)) && !(post(state,u)?.retry>state.encTime) && !(u.stunLeft > 0)).map(u => ({ u })),
      ...state.enemies.filter(e => aliveE(e) && !(gate && (sneaking(state,e) || guarding(state,e))) && (pals || sieging(state,e)) && (e.raidFor != null ? state.time >= e.raidAt : !holdsBack(state,e,e.style)) && (!e.chase || (e.chase.result && state.time >= e.chase.at + .44))
        && e.gauge >= 1 && !crossingTide(state,e) && !(post(state,e)?.retry>state.encTime) && !(e.stunLeft > 0)).map(e => ({ e })),
    ];
    if (state.fronts?.bases) {
      for (let i=ready.length-1;i>=0;i--) {
        const x=ready[i].u ?? ready[i].e;
        if (raidingBase(state,x) && !inGateRange(state,x)) ready.splice(i,1);
      }
    }
    if (ready.length) {
      const r = ready[Math.floor(state.rng() * ready.length)];
      inSeq(state, () => {
        const x = r.u ?? r.e;
        if ((gate && sieging(state,x)) || inGateRange(state,x)) {
          const style = r.u ? styleOf(x) : x.style;
          const atk = r.u ? effDamage(x) * (1 + buffSum(state, 'dmg') / 100) : x.attack;
          if (gate) hitGate(state,x,atk,style);
          else damageGate(state,x,atk * (g.hanta.siege.role[style] ?? 1),style);
        } else if (r.u) unitAct(state, data, r.u, g);
        else enemyAct(state, data, r.e, g);
      });
      // 길을 찾는 동안 다른 동물의 행동 순서를 빼앗지 않는다.
      state.actGap = post(state,r.u??r.e)?.retry>state.encTime ? 0 : activeJobs(state) ? Math.min(g.stagger,.22) : g.stagger;
    }
  }
  if (gateLost(state)) return checkEnd(state,data,g);
  if (slimeCfg(data)) slimeTick(state, data, d, g);
  if (state.time - (state.modsAt ?? -9) > 0.5) { state.modsAt = state.time; recordBonds(state,refreshMods(state, data)); }
  checkEnd(state, data, g);
}

// ---------- 힘겨루기: 앞줄 브루저가 적 근접과 맞붙어 서로 밀고 당김 ----------
/** 태세 고르기: 상황 점수 + 선호 태세(정비 때 찍음) + 원래 역할 */
function updateStances(state, data, d, g) {
  const us = fighters(state);
  const es = state.enemies.filter(aliveE);
  const avgHp = us.reduce((s, x) => s + x.hp / x.maxHp, 0) / Math.max(1, us.length);
  const losing = (state.clashes ?? []).some((c) => c.push < -0.2);
  const freeBrute = es.some((e) => e.style === 'bruiser' && !clashOfE(state, e.eid));
  const raid = es.some((e) => e.style === 'skirm' && !clashOfE(state, e.eid));
  const weakFoe = es.some((e) => e.hp / e.maxHp < 0.4) || es.some((e) => e.boss);
  for (const u of us) {
    if (!canStance(u)) continue;
    if (isHybrid(u)) { hybridStance(state, data, u, us, es, d); continue; }
    u.stanceT -= d;
    if (u.stanceT > 0) continue;
    u.stanceT = g.stanceEvery;
    const sc = { tank: losing || freeBrute || raid ? 1 : 0.2, deal: weakFoe ? 0.9 : 0.5, support: avgHp < 0.55 ? 1 : 0.2 };
    if (u.prefStance) sc[u.prefStance] += g.stancePref;
    sc[nativeStance(u)] += g.stanceNative;
    // 역할이 한눈에(2026-12-25 "서포터는 맨 뒤에서 · 딜러는 원거리와 근접을 구분"): 태세를 따로 골라 주지 않았으면
    //  타고난 서포터는 늘 뒤에서 응원하고, 원거리 딜러는 막아 줄 브루저가 하나도 없을 때만 앞으로 나섬
    if (!u.prefStance && g.stanceRole !== false) {
      if (nativeStance(u) === 'support') sc.tank = sc.deal = -9;
      else if (baseStyle(u) === 'ranged' && us.some((x) => x !== u && styleOf(x) === 'bruiser')) sc.tank = -9;
    }
    const pick = Object.entries(sc).sort((a, b) => b[1] - a[1])[0][0];
    // 힘싸움 중인 탱 태세는 그 힘싸움이 끝날 때까지 유지(2026-11-29 "다음 웨이브로 가면 힘싸움 게이지가 없어지거나 바뀜" — 신화·키메라가 태세를 오가며 막대가 사라졌다 생김)
    //  단, 거의 지고(밀림 −0.6 아래) 체력도 30% 아래면 물러나 응원으로 바꿀 수 있음
    if (pick !== u.stance && u.stance === 'tank') { const c0 = clashOfU(state, u.uid); if (c0 && !(pick === 'support' && c0.push < -0.6 && u.hp / u.maxHp < 0.3)) continue; }
    if (pick !== u.stance) {
      if (u.stance === 'tank') { const c = clashOfU(state, u.uid); if (c) { state.clashes = state.clashes.filter((x) => x !== c); state.events.push({ type: 'clashEnd', uid: c.uid, eid: c.eid }); } }
      u.stance = pick;
      state.events.push({ type: 'stance', uid: u.uid, stance: pick });
    }
  }
}

/** 하이브리드 키메라의 일 바꾸기: 서포터 일은 자리를 안 옮기고 곁일로 하므로, 자리를 바꾸는 건 막기 ↔ 때리기뿐 */
function hybridStance(state, data, u, us, es, d) {
  const H = hyOf(data), jobs = jobsOf(u), main = nativeStance(u), pref = jobs.includes(u.prefStance) ? u.prefStance : null;
  if (!u.ultPick && ultReady(state, u, data)) planUlt(state, data, u);
  u.stanceT -= d;
  if (u.stanceT > 0) return;
  const clash = !!clashOfU(state, u.uid);
  let pick = pref ?? main;
  if (!pref && jobs.includes('tank') && jobs.includes('deal')) {
    const brutes = es.filter((e) => e.style === 'bruiser' && !e.flying && !isAway(e));
    pick = wantJob(main, { clash: clash && u.stance === 'tank', foes: brutes.length, freeFoe: brutes.filter((e) => !clashOfE(state, e.eid)).length, walls: us.filter((x) => x !== u && styleOf(x) === 'bruiser' && !(x.stunLeft > 0)).reduce((n, x) => { const c = clashOfU(state, x.uid); return n + Math.max(0, clashCap(x) - (c ? 1 + c.helpers.length : 0)); }, 0), hp: u.hp / u.maxHp, mate: us.some((x) => x !== u && styleOf(x) === 'bruiser') }, H);
  }
  if (pick === u.stance) { u.stanceT = 0.5; return; }
  if (clash) { u.stanceT = 0.5; return; }   // 힘싸움은 끝까지
  u.stance = pick; u.stanceT = H.hold; u.advance = false;
  state.events.push({ type: 'stance', uid: u.uid, stance: pick, part: dutyOf(u, pick)?.mainPart ?? null });
}
/** 곁일 막기(때리는 중인 막기 키메라): 늘 조금 덜 아픔 */
const sideGuard = (u, data) => (isHybrid(u) && u.stance && u.stance !== 'tank' && u.stats.jobs.includes('tank') ? hyOf(data).taken : 0);
/** 다음에 쓸 부모 필살기를 정해 둠(화면이 ⚡ 옆에 보여 줌). 게이지가 찬 순간 한 번 정하고 쓸 때까지 안 바꿈 */
export function planUlt(state, data, u) {
  if (!isHybrid(u)) return null;
  if (u.ultPick) return u.ultPick;
  const us = fighters(state), es = state.enemies.filter(aliveE), R = data.ultimates?.species ?? {};
  const ctx = { avgHp: us.reduce((a, x) => a + x.hp / x.maxHp, 0) / Math.max(1, us.length), down: state.field.some((x) => x.down && !x.resting), losing: (state.clashes ?? []).some((c) => c.push < -0.2), raid: es.some((e) => e.style === 'skirm' && !clashOfE(state, e.eid)), warn: !!state.bossWarn, foes: es.length, boss: es.some((e) => e.boss), weak: es.some((e) => e.hp / e.maxHp < 0.4) };
  return (u.ultPick = pickUltPart(u, (id) => ultNeedOf(R[id]?.role, id, ctx), dutyOf(u, u.stance ?? nativeStance(u))?.mainPart));
}

/** 정비 때 선호 태세 바꾸기: 자동 → 탱 → 딜 → 서폿 → 자동 (하이브리드 키메라는 자동 → 두 부모의 일) */
export function cyclePrefStance(state, uid) {
  const u = [...state.field, ...state.bench].find((x) => x && x.uid === uid);
  if (!canStance(u)) return fail('noStance');
  const order = isHybrid(u) ? [null, ...jobsOf(u)] : [null, 'tank', 'deal', 'support'];
  u.prefStance = order[(order.indexOf(u.prefStance ?? null) + 1) % order.length];
  return { ok: true, pref: u.prefStance };
}

/** 힘싸움 정원: 탱커 능력치(막기)·특성·기술에 따라 동시에 붙잡는 적 수(1~4). 탱 태세·탱커 빌드 +1 */
export function clashCap(u) {
  const b = effBlock(u) || 1;
  return Math.max(1, Math.min(4, b + (u.stance === 'tank' ? 1 : 0) + (u.kind === 'base' && u.build === 'tank' ? 1 : 0)));
}
const laneDist = (a, b) => Math.abs(laneOf(a) - laneOf(b));
/** 받침: 1열 브루저 u 바로 뒤(같은 줄 2열)에 선, 힘싸움 안 하는 우리 브루저(없으면 null) */
function braceOf(state, u) { const b = state.field.find((x) => x.seat === 3 + laneOf(u.seat) && !x.resting && aliveU(x) && styleOf(x) === 'bruiser'); return b && !clashOfU(state, b.uid) ? b : null; }
/** 이 동물이 받침인가: 2열 브루저이고 같은 줄 1열 브루저가 힘싸움 중 */
function isBraceU(state, u) { if (colOf(u.seat) !== 1 || styleOf(u) !== 'bruiser' || clashOfU(state, u.uid)) return false; const f = state.field.find((x) => x.seat === laneOf(u.seat) && aliveU(x) && !x.resting && styleOf(x) === 'bruiser'); return !!(f && clashOfU(state, f.uid)); }
/** 짝 짓기(라인): 적 브루저는 같은 라인 우리 브루저와 맞붙고, 없으면 가까운 라인 브루저에 합류(정원까지).
 *  정원이 차거나 막을 브루저가 없으면 적 브루저는 우리 후열로 밀고 들어옴(advance → 제압).
 *  맞붙을 적 브루저가 없는 우리 브루저는 적 후열로 전진. */
function pairUp(state, g) {
  const freeE = () => state.enemies.filter((e) => aliveE(e) && !isAway(e) && e.style === 'bruiser' && !e.flying && !clashOfE(state, e.eid) && !guarding(state, e) && !resting(state, e) && e.raidFor == null);
  const walls = fighters(state).filter((u) => styleOf(u) === 'bruiser' && !guarding(state, u) && !resting(state, u)), home = staysHome(state, guardView(state, g));
  const room = (u) => { const c = clashOfU(state, u.uid); return clashCap(u) - (c ? 1 + c.helpers.length : 0); };
  for (const e of freeE().sort((a, b) => lane(state,a) - lane(state,b))) {
    // 옆 라인까지만 막을 수 있음(lineup.reach): 두 칸 떨어진 라인이 비면 적 브루저가 그 틈으로 밀고 들어옴
    const reach = state.hanta ? 2 : g.lineup?.reach ?? 2, facing = state.hanta?.beat === 'face';   // 한타 전장은 한 덩어리라 어느 줄이든 막으러 감
    const cand = walls.filter((u) => room(u) > 0 && contact(state,u,e,200) && Math.abs(lane(state,u)-lane(state,e)) <= reach).sort((a, b) => Math.abs(lane(state,a)-lane(state,e)) - Math.abs(lane(state,b)-lane(state,e)) || colOf(a.seat) - colOf(b.seat))[0];
    if (!cand) { e.advance = !facing; continue; }
    e.advance = false;
    const c = clashOfU(state, cand.uid);
    if (c) { c.helpers.push(e.eid); state.events.push({ type: 'gang', uid: c.uid, eid: e.eid }); }
    else { state.clashes.push({ uid: cand.uid, eid: e.eid, push: 0, ult: cand.clashKeep || 0, helpers: [], lane: lane(state,cand) }); state.events.push({ type: 'clashStart', uid: cand.uid, eid: e.eid }); }
    cand.advance = false;
  }
  // 힘싸움이 끝났거나 상대가 없는 우리 브루저: 적 후열로 전진
  for (const u of walls) if (!clashOfU(state, u.uid)) {
    if (isBraceU(state, u) || state.hanta?.beat === 'face' || home) { u.advance = false; continue; }   // 받침은 앞 브루저 뒤에서 버티며 뒤를 막음(전진 안 함)
    const any = state.enemies.some((e) => aliveE(e) && e.style === 'bruiser' && !e.flying && e.advance === false && clashOfE(state, e.eid));
    if (!u.advance) { u.advance = true; if (!state.charging) state.events.push({ type: 'advance', side: 'u', uid: u.uid, any }); }
  }
  for (const e of state.enemies) if (aliveE(e) && e.style === 'bruiser' && e.advance && !e.advNote) { e.advNote = true; if (!state.charging) state.events.push({ type: 'advance', side: 'e', eid: e.eid }); }
}

/** 진형 맞수 자리(2026-12-04): 적 진형을 이기는 칸 모양 + 줄 대결이 가장 좋은 자리. 후보 = 추천 배치 + 진형 세 가지(앞 칸부터 브루저 → 딜러 → 응원) */
export function counterSeatsFor(state, data) {
  const fc = gcfg(data).formation ?? {};
  const p = nextPreview(state, data);
  const act = state.field.filter((u) => !u.resting), rest = state.field.filter((u) => u.resting);
  const fill = (seats) => { for (const u of rest) { const k = seats.findIndex((x) => x == null); if (k >= 0) seats[k] = u.uid; } return seats; };
  const cands = [autoSeat({ ...state }, state.field)];
  for (const sh of ['hak', 'eo', 'bang']) { const roles = act.map((u) => styleOf(u)); const ss = shapeSeats(sh, roles); const seats = Array(SEATS).fill(null); act.forEach((u, i) => { if (ss[i] != null) seats[ss[i]] = u.uid; }); cands.push(fill(seats)); }
  if (!p?.cells) return cands[0];
  const them = p.cells.map((c) => (c ? c.role : null));
  let best = cands[0], bs = -1e9;
  for (const seats of cands) {
    if (state.field.some((u) => !seats.includes(u.uid))) continue;
    const us = seatStyles(state, seats);
    const sc = shapeAdv(shapeOf(us), p.shape, fc.beats) * 10 + laneScore(laneDuel(us, them));
    if (sc > bs + 1e-9) { bs = sc; best = seats; }
  }
  return best;
}
export function botArrange(state, data, mode) {
  if (state.phase !== 'regroup') return;
  let seats;
  if (mode === 'smart') seats = counterSeatsFor(state, data);
  else if (mode === 'random') { const ks = [...Array(SEATS).keys()]; for (let i = ks.length - 1; i > 0; i--) { const j = Math.floor(state.rng() * (i + 1)); [ks[i], ks[j]] = [ks[j], ks[i]]; } seats = Array(SEATS).fill(null); state.field.forEach((u, i) => { seats[ks[i]] = u.uid; }); }
  else seats = autoSeat(state, state.field);
  state.seats = seats;
  for (const u of state.field) u.seat = seats.indexOf(u.uid);
  refreshMods(state, data);
}

/** 추천 배치로 되돌리기(정비): 출전 중인 동물을 역할대로 다시 앉힘 */
export function applyPlan(state,data,id,flip=false) {
  if (state.phase!=='regroup'||state.duel) return fail('notRegroup');
  const seats=planSeats(state.field,id,styleOf,flip);
  if (!seats) return fail('noTarget');
  state.seats=seats;
  for (const u of state.field) u.seat=seats.indexOf(u.uid);
  refreshMods(state,data);
  state.events.push({type:'moved'});
  return {ok:true};
}
export function recommendSeats(state, data) {
  if (state.phase !== 'regroup') return fail('notRegroup');
  state.seats = autoSeat(state, state.field);
  refreshMods(state, data);
  state.events.push({ type: 'moved' });
  return { ok: true };
}
/** 응원 톡: 교전 중 힘싸움 막대를 누르면 우리 브루저 쪽으로 조금 밀림(교전마다 8번, 0.35초 간격) */
/**
 * 응원(톡톡) — 타이밍 놀이(2026-11-29 "힘싸움 게이지 타이밍 맞춰 누르는 미니게임처럼, 조금 도움 되는 정도로 · 구경하기 심심하지 않게").
 * 화면이 막대 아래 바늘이 좌우로 오가는 줄을 보여 주고, 누른 순간 바늘이 과녁 안이면 quality = 'perfect' · 'good' · 'miss'.
 * 미는 양(gauntlet.cheerTiming): 완벽 0.08 · 좋아 0.045 · 빗나감 0.015. 예전(누를 때마다 0.07)보다 평균이 낮거나 비슷해 승부를 뒤집지는 않음.
 * quality를 안 주면(봇·예전 호출) 'good'.
 */
export function cheerClash(state, uid, data = null, quality = 'good') {
  if (state.phase !== 'fight') return fail('noFight');
  const c = clashOfU(state, uid);
  if (!c) return fail('noClash');
  if ((state.cheers ?? 0) >= 8 + (eco(state, data, 'cheerTaps') ?? 0)) return fail('noCheers');
  if (state.time - (state.cheerAt ?? -9) < 0.35) return fail('cooldown');
  state.cheers = (state.cheers ?? 0) + 1; state.cheerAt = state.time;
  const extra = data ? eco(state, data, 'cheerTaps') ?? 0 : 0;
  const T = { perfect: 0.08, good: 0.045, miss: 0.015, ...(data ? gcfg(data).cheerTiming ?? {} : {}) };
  const q = T[quality] != null ? quality : 'good';
  // 결정타(2026-11-30 "힘싸움 게이지 좀 더 살리기"): 막대가 finisher.at 이상일 때 톡 하면(빗나감 빼고) 바로 밀어붙여 끝냄 — 이긴 적 뒤에 선 적도 부딪혀 잠깐 비틀
  const fin = data ? gcfg(data).finisher ?? null : null;
  if (fin && c.push >= fin.at && q !== 'miss') { c.finisher = true; c.push = 1.5; }
  else c.push = Math.min(0.95, c.push + T[q] * (extra ? 1.5 : 1));
  state.cheerQ ??= { perfect: 0, good: 0, miss: 0 }; state.cheerQ[q] = (state.cheerQ[q] ?? 0) + 1;
  state.events.push({ type: 'tapCheer', uid, left: 8 + extra - state.cheers, q });
  return { ok: true, left: 8 + extra - state.cheers, q };
}
/**
 * 힘싸움 누르고 있기(2026-12-05 "키보드와 멀티 터치로 힘싸움 게이지 누르고 있기"): 누르는 동안 dt만큼 우리 쪽으로 계속 밀고 필살기 줄을 채움.
 * 교전마다 쓸 수 있는 힘 = clashHold.pool초(특성 '큰 목청' cheerTaps 하나당 +0.75초). 결정타 구간(finisher.at)에서 누르면 바로 날려 보냄.
 */
/** 3열 박자 응원(2026-12-05): 같은 줄 3열에 기운·던지기 동물이 서 있으면 힘싸움 필살기 줄이 빨리 참(lineGimmick.beat%) */
function beatK(state, data, u) {
  if (!u || u.seat == null) return 1;
  const lane = laneOf(u.seat);
  const on = state.field.some((x) => aliveU(x) && !x.resting && x.seat != null && x.seat < SEATS && colOf(x.seat) === 2 && laneOf(x.seat) === lane && (x.hits ?? hitsOf(x, data)).some((h) => h === 'spirit' || h === 'throw'));
  return on ? 1 + (gcfg(data).lineGimmick?.beat ?? 30) / 100 : 1;
}
export function holdClash(state, uid, data, dt) {
  if (state.phase !== 'fight' || state.charging) return fail('noFight');
  const c = clashOfU(state, uid);
  if (!c) return fail('noClash');
  if (gcfg(data).clashHold?.on === false) return fail('off');
  if ((state.holdLeft ?? 0) <= 0) return fail('noHold');
  const H = gcfg(data).clashHold ?? {}, d = Math.min(dt, state.holdLeft);
  state.holdLeft -= d; c.held = state.time;
  c.ult = Math.min(1, (c.ult ?? 0) + (H.charge ?? 0.22) * d * beatK(state, data, findU(state, uid)));
  const fin = gcfg(data).finisher ?? null;
  if (fin && c.push >= fin.at) { if (!c.finisher) { c.finisher = true; c.push = 1.5; state.events.push({ type: 'holdFin', uid }); } }
  else c.push = Math.min(0.95, c.push + (H.rate ?? 0.2) * d);
  return { ok: true, left: state.holdLeft };
}
/**
 * 힘싸움 필살기(2026-12-05 "캐릭터마다 특성 있는 필살기"): 맞붙은 우리 동물의 종에 따라 다름. 키메라는 두 재료 기술을 다 씀, 영물(신화급)은 1.25배.
 * 공통: 피해(clashHold.dmg × 공격력 × 상성) + 밀기(종마다) + 잠깐 비틀. 결정타 구간을 넘기면 바로 날려 보냄.
 * 합동기: 같은 줄 2열(때리기)은 바로 따라 때리고(추격), 3열(응원하기)은 밀기 +0.1·체력 조금 회복(합창).
 */
export const CLASH_ULT = {
  bear: { name: '곰 껴안기', desc: '2초 동안 안 밀리고 꽉 껴안음', push: 0.3 },
  bison: { name: '들이받기', desc: '맞붙은 적과 그 뒤의 적까지 넘어뜨림', push: 0.45 },
  bighorn: { name: '박치기 3연타', desc: '작게 세 번 밀고 마지막에 비틀', push: 0.1 },
  dog: { name: '물고 안 놓기', desc: '3초 동안 상대 힘이 절반', push: 0.25 },
  ant: { name: '개미떼', desc: '개미 친구들이 4초 동안 같이 밂', push: 0.25 },
  frog: { name: '끈끈이 혀', desc: '끌어당기고, 날아다니는 적 하나를 떨어뜨림', push: 0.4 },
  tiger: { name: '할퀴기 연타', desc: '피해가 아주 큼', push: 0.25, dmg: 2.2 },
  wolf: { name: '무리 울음', desc: '다른 힘싸움도 모두 조금씩 밂', push: 0.3 },
  eagle: { name: '낚아채기', desc: '들어 올렸다 떨어뜨려 오래 비틀', push: 0.35, dmg: 1.5, stun: 1.5 },
  crow: { name: '깃털 폭풍', desc: '눈앞이 깜깜! 적 모두의 행동 줄을 깎음', push: 0.3 },
  fox: { name: '여우불', desc: '불이 붙어 계속 아픔(넋에 강함)', push: 0.3 },
  rabbit: { name: '뒷발 두 번 차기', desc: '두 번 연달아 크게 밂', push: 0.25 },
  rooster: { name: '새벽 울음', desc: '우리 다른 힘싸움 필살기 줄을 채워 줌', push: 0.3 },
  grasshopper: { name: '응원가', desc: '맞붙은 적을 밀어내요', push: 0.3 },
  monkey: { name: '바나나 던지기', desc: '쭈욱 미끄러져 오래 비틀', push: 0.3, stun: 1.6 },
  snake: { name: '돌 눈빛', desc: '눈이 마주친 상대가 돌처럼 굳어 오래 비틀', push: 0.3, stun: 1.8 },
};
export const clashUltKinds = (u) => (u ? (u.kind === 'chimera' || u.kind === 'weak' ? u.parts ?? [] : [u.speciesId]).filter((k) => CLASH_ULT[k]) : []);
export const clashUltName = (u) => { const ks = clashUltKinds(u); return ks.length ? ks.map((k) => CLASH_ULT[k].name).join(' + ') : '힘싸움 필살기'; };

export function clashUlt(state, uid, data, auto = false) {
  if (state.phase !== 'fight' || state.charging) return fail('noFight');
  const c = clashOfU(state, uid);
  if (!c) return fail('noClash');
  if ((c.ult ?? 0) < 1) return fail('notReady');
  // Auto casts can share a tick. Each lane needs its own impact and HP rows.
  return inSeq(state, () => fireClashUlt(state,c,data,auto));
}
function fireClashUlt(state,c,data,auto) {
  const before=beforeUlt(state);
  const u = findU(state, c.uid), e = findE(state, c.eid), g = gcfg(data), H = g.clashHold ?? {};
  tankUltimate(state,u,styleOf(u));
  c.ult = 0; c.ultAt = null;
  const kinds = clashUltKinds(u), K = u.stage === 'spirit' ? 1.25 : 1, now = state.time;
  const defs = kinds.map((k) => CLASH_ULT[k]);
  const mk = matchK(state, data, u, e);
  const dmgK = Math.max(H.dmg ?? 1.2, ...defs.map((d) => d.dmg ?? 0));
  const mainPower = effDamage(u) * balanceOf(data).clashUlt * dmgK * mk.mult * K;
  const a = hurtEnemy(state, data, e, mainPower, u, false, { big: true, cause: 'clashUlt', eff: mk.tag, hunt:mk.hunt });
  const stunOf = (t, sec) => { if (aliveE(t)) t.stunLeft = Math.max(t.stunLeft ?? 0, sec * K * (t.boss ? 0.4 : 1)); };
  stunOf(e, Math.max(H.stun ?? 0.6, ...defs.map((d) => d.stun ?? 0)));
  let push = (defs.length ? Math.max(...defs.map((d) => d.push ?? 0.3)) : H.push ?? 0.4) * K;
  const extra = [];
  for (const k of kinds) switch (k) {
    case 'bear': c.guardT = now + 2 * K; break;
    case 'bison': { const behind = state.enemies.filter((x) => aliveE(x) && x !== e && lane(state,x) === lane(state,e) && colOf(x.seat) > colOf(e.seat)).sort((p, q) => colOf(p.seat) - colOf(q.seat))[0]; if (behind) { stunOf(behind, 1); extra.push(behind.eid); } break; }
    case 'bighorn': c.taps = [{ at: now + 0.35, push: 0.12 * K }, { at: now + 0.7, push: 0.12 * K }, { at: now + 1.05, push: 0.12 * K, stun: 0.9 }]; break;
    case 'dog': c.biteT = now + 3 * K; break;
    case 'ant': c.antT = now + 4 * K; break;
    case 'frog': { const f = state.enemies.filter((x) => aliveE(x) && x.flying && !x.boss).sort((p, q) => p.hp - q.hp)[0]; if (f) { stunOf(f, 1.5); hurtEnemy(state, data, f, effDamage(u) * K, u, false, { cause: '끈끈이 혀' }); extra.push(f.eid); } break; }
    case 'wolf': for (const o of state.clashes) if (o !== c) o.push = Math.min(0.95, o.push + 0.15 * K); break;
    case 'crow': for (const x of state.enemies) if (aliveE(x)) x.gauge = Math.max(0, (x.gauge ?? 0) - 0.5 * K); break;
    case 'fox': if (aliveE(e)) { e.burnDps = effDamage(u) * 0.6 * K * mk.mult; e.burnLeft = 4; e.burnBy = u.uid; } break;
    case 'rabbit': c.taps = [...(c.taps ?? []), { at: now + 0.3, push: 0.2 * K }]; break;
    case 'rooster': for (const o of state.clashes) if (o !== c) o.ult = Math.min(1, (o.ult ?? 0) + 0.5 * K); break;
    case 'grasshopper': state.holdLeft = (state.holdLeft ?? 0) + 2 * K; break;
    default: break;
  }
  // 합동기: 같은 줄 뒤(2열·3열)에 선 친구가 덧붙음
  const rowIndex = lane(state,u), mates = state.field.filter((x) => x !== u && aliveU(x) && !x.resting && x.seat != null && x.seat < SEATS && lane(state,x) === rowIndex && colOf(x.seat) > 0);
  const join = [];
  for (const m of mates) {
    if (colOf(m.seat) === 1 && aliveE(e)) { const k2 = matchK(state, data, m, e); const d2 = hurtEnemy(state, data, e, effDamage(m) * k2.mult, m, false, { cause: '추격', eff: k2.tag, hunt:k2.hunt }); join.push({ uid: m.uid, kind: 'chase', dmg: Math.round(d2) }); }
    else if (colOf(m.seat) === 2) { push += 0.1; const h = healA(state, u, u.maxHp * 0.05, m, 'cheer'); join.push({ uid: m.uid, kind: 'chorus', heal: Math.round(h ?? 0) }); }
  }
  // 1열 버팀목: 보스 필살기 예고 중에 그 보스와 힘싸움하던 동물이 필살기를 쓰면 보스 필살기가 끊김
  let broke = false;
  if (state.bossWarn && state.bossWarn.eid === e.eid) { state.bossWarn = null; broke = true; stunOf(e, 1.5); dstat(state, 'bossBreak'); }
  if (interruptLine(state,e)) { broke=true; stunOf(e,1.5); dstat(state,'bossBreak'); }
  const fin = g.finisher ?? null, to = c.push + push;
  const finish = !!fin && to >= fin.at && !c.taps?.length;
  if (finish) { c.finisher = true; c.push = 1.5; } else c.push = Math.min(0.95, to);
  dstat(state, 'clashUlt');
  const result=ultEffects(state,before,null);
  if(c.guardT>now)result.unshift({kind:'hold',n:1});
  if(c.biteT>now)result.unshift({kind:'bite',n:1});
  if(c.antT>now)result.unshift({kind:'push',n:1});
  if(finish)result.unshift({kind:'finish',n:1});
  if(broke)result.unshift({kind:'interrupt',n:1});
  const echo=a>0 && slimeEcho(state,data,u,clashUltName(u),[[e,mainPower]]);
  state.events.push({ type: 'clashUlt', ultEffects:result, ...(echo && {echo}), uid: c.uid, eid: c.eid, dmg: Math.round(a), finish, auto, kinds, name: clashUltName(u), extra, join, broke, eff: mk.tag, hunt:mk.hunt, hit: mk.hit });
  say(state, `${u.stats.name} ${clashUltName(u)}! → ${e.name} ${Math.round(a)}`);
  return { ok: true, finish };
}
/** 이번 교전의 승패 요인(정비 화면용): 좋은 것 ✔ / 나쁜 것 ✘ 가장 큰 셋 */
export function factorColumns(factors,win) {
  const positive=factors.filter(x=>x.good===true);
  const other=factors.filter(x=>x.good!==true);
  return [
    [positive, win?'승리 기여':'잘한 점'],
    [other, positive.length && other.some(x=>x.good===false)?'다음에 주의':'교전 기록'],
  ];
}

export function encFactors(state, data) {
  const now = state.dstat ?? {}, was = state.encStat ?? {};
  const d = (k) => (now[k] ?? 0) - (was[k] ?? 0);
  const name = (uid) => state.field.find((u) => u.uid === uid)?.stats.name ?? '';
  const f = [];
  const cw = d('clashW'), cl = d('clashL');
  if (cw && cw === cl) f.push({ good: null, w: 1, text: `힘싸움 ${cw}:${cl} 호각` });
  else if (cw + cl) f.push(cw > cl ? { good: true, w: cw - cl + 1, text: `💪 힘싸움 ${cw}:${cl} 우세` } : { good: false, w: cl - cw + 1, text: `😣 힘싸움 ${cw}:${cl} 밀림` });
  if (d('uBreach')) f.push({ good: true, w: d('uBreach') * 1.5, text: `🎯 뒤 노리기 성공 ${d('uBreach')}번` });
  if (d('eBreach')) f.push({ good: false, w: d('eBreach') * 1.5, text: `💥 뒷줄이 뚫림 ${d('eBreach')}번` });
  if (d('eSup')) f.push({ good: true, w: d('eSup') * 2, text: `⛓ 적 후열 제압 ${d('eSup')}번` });
  if (d('uSup')) f.push({ good: false, w: d('uSup') * 2, text: `⛓ 우리 후열 제압당함 ${d('uSup')}번 (그 라인에 브루저 없음)` });
  if (d('intercept') + d('guard') + d('taunt')) f.push({ good: true, w: (d('intercept') + d('guard') + d('taunt')) * 1.2, text: `🛡 막아 냄 ${d('intercept') + d('guard') + d('taunt')}번` });
  if (d('uPin')) f.push({ good: false, w: d('uPin'), text: `✋ 딜러가 적 탱커에 붙잡힘 ${d('uPin')}번` });
  if (d('awaken')) f.push({ good: true, w: 2, text: '🔥 역전 각성!' });
  const top = Object.entries(state.dmgLast ?? {}).sort((a, b) => b[1].dmg - a[1].dmg)[0];
  if (top) f.push({ good: true, w: 1, text: `⭐ 최고 활약 ${top[1].name}` });
  return f.sort((a, b) => b.w - a.w).slice(0, 4);
}
/** 잡아채기: 낚아챈 쪽이 기절시키고 자기 곁에 붙잡아 둠(snatchPin초) */
function snatchU(state, data, c, e, kind) {
  const g = gcfg(data);
  c.snatchAt = state.time;
  const a = hurtEnemy(state, data, e, effDamage(c) * 1.2, c, false, { big: true, cause: 'snatch' });
  if (aliveE(e)) { e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? 0.4 : g.snatchStun); e.gauge = 0; e.pinnedBy = c.uid; e.pinUntil = state.time + g.snatchPin; e.deepT = 0; }
  dstat(state, 'snatch'); state.events.push({ type: 'snatch', side: 'u', uid: c.uid, eid: e.eid, kind, dmg: Math.round(a) });
  say(state, `${c.stats.name} 낚아챔!`);
}
function snatchE(state, data, c, u, kind) {
  const g = gcfg(data);
  c.snatchAt = state.time;
  hurtUnit(state, data, u, c.attack * 1.2, c, { big: true, cause: 'snatch' }); const a = state.lastLost;
  if (aliveU(u)) { u.stunLeft = Math.max(u.stunLeft ?? 0, g.snatchStun); u.gauge = 0; u.pinnedBy = c.eid; u.pinUntil = state.time + g.snatchPin; u.deepT = 0; }
  dstat(state, 'eSnatch'); state.events.push({ type: 'snatch', side: 'e', eid: c.eid, uid: u.uid, kind, dmg: Math.round(a) });
  say(state, `${c.name}이(가) ${u.stats.name}을(를) 낚아챔!`);
}
/** 신화·키메라 필살기: 종(키메라는 첫 부위)마다 팀을 돕는 기술. 반환 { kind, name, desc } */
export const ULTS = {
  bear: { name: '대지의 포효', desc: '5초 동안 우리 모두 받는 피해 -30%, 적이 곰만 노림' },
  bison: { name: '대돌진', desc: '모든 힘싸움이 우리 쪽으로 크게 기움, 적 앞줄 기절' },
  dog: { name: '충견의 외침', desc: '가장 약한 동료 체력 40% 회복 + 보호막' },
  ant: { name: '개미 군단', desc: '적 모두 4초 느려지고 날쌘 적이 붙잡힘' },
  frog: { name: '단비', desc: '모두 체력 20% 회복, 제압·기절이 풀림' },
  tiger: { name: '산군의 포효', desc: '적 행동 게이지가 0, 5초 동안 우리 피해 +20%' },
  fox: { name: '여우불 홀림', desc: '적 셋이 2초 동안 홀려 멈춤' },
  snake: { name: '메두사의 눈', desc: '적 셋이 2.5초 동안 돌처럼 굳음' },
  rabbit: { name: '달토끼 방아', desc: '우리 모두 행동 게이지 +50%, 4초 동안 잘 피함' },
  rooster: { name: '새벽 울음', desc: '쓰러진 동료 하나가 일어나고 모두 체력 15% 회복' },
  crow: { name: '까마귀 떼', desc: '적 후열이 6초 동안 받는 피해 +30%' },
  wolf: { name: '늑대 무리 사냥', desc: '우리 딜러 모두 적 후열을 노림(막기 무시)' },
  eagle: { name: '하늘의 눈', desc: '적 응원·원거리 3초 기절, 보호막 깨짐' },
  bighorn: { name: '뿔 방벽', desc: '우리 후열 4초 받는 피해 -50%, 들어온 적 브루저를 밀어냄' },
  grasshopper: { name: '축제의 노래', desc: '마력 회복 · 보스 끊기 기회 +2회' },
  monkey: { name: '분신술', desc: '6초 동안 뒤를 노리는 적을 모두 낚아챔, 금화 +8' },
};
// 필살기가 우리를 돕는지(buff) 적을 묶는지(debuff): 연결 이펙트 색(금빛·보라)만 정함. 회복·버프 수치를 직접 적는 곰·호랑이·토끼·개·개구리·수탉은 위에서 따로 적음
const ULT_FX = { snake: 'debuff', bison: 'debuff', ant: 'debuff', fox: 'debuff', crow: 'debuff', eagle: 'debuff', wolf: 'buff', bighorn: 'buff', grasshopper: 'buff', monkey: 'buff' };
const ULT_ICON = { snake: 'stun', bison: 'stun', ant: 'slow', fox: 'stun', crow: 'curse', eagle: 'stun', wolf: 'atk', bighorn: 'shield', grasshopper: 'mana', monkey: 'snare' };
function teamUlt(state, data, u, t, g) {
  // 키메라는 두 부모의 필살기를 다 씀: 지금 더 필요한 쪽부터, 다음은 꼭 다른 쪽(hybrid.js)
  const id = isHybrid(u) ? u.ultLast : u.kind === 'chimera' ? (u.parts ?? [])[((u.ultUsed ?? 1) - 1) % Math.max(1, (u.parts ?? []).length)] : u.speciesId;
  const RU = AU(data).on && ultTier(u) !== 'myth' ? null : roleUlt(state, data, u, id, { aliveE, fighters, healA, aid, noteStatus, setHp, lowest, refOf, target: t, base: u.lastUltBase ?? 0 });   // 역할별 새 규칙(없으면 null)
  const U = RU ? { name: RU.name, desc: RU.desc } : ULTS[id] ?? { name: '필살 일격', desc: '큰 피해' };
  const es = state.enemies.filter(aliveE), us = fighters(state);
  const buff = (stat, percent, left) => { state.allyBuffs.push({ stat, percent, left, by: u.uid }); noteStatus(state, 'buff', u, us, stat === 'taken' ? 'shield' : stat === 'dmg' ? 'atk' : 'haste', U.name, left, true); };
  // 위력 낮춤(2026-11-27 "위력을 낮춰서 여러가지 기술 자주 보게"): 수치·시간 × P(ultPow), 대신 게이지 빠르고 교전마다 여러 번
  const P = g.ultPow ?? 1, T = (x) => x * P, Pc = (x) => Math.round(x * P);
  switch (RU?.done ? '' : id) {
    case 'bear': buff('taken', -Pc(30), T(5)); aid(state, 'buff', u, us, { stat: 'taken', dur: T(5) }); state.focus = u.uid; state.focusUntil = state.time + T(3); break;
    case 'bison': for (const c of state.clashes ?? []) c.push = Math.min(0.95, c.push + T(0.6)); for (const e of es.filter((x) => isFront(x.seat) && !x.boss)) e.stunLeft = Math.max(e.stunLeft ?? 0, T(1)); break;
    case 'dog': { const w = lowest(us); if (w) { aid(state, 'heal', u, w, { amt: healA(state, w, w.maxHp * T(0.4), u, U.name) }); w.shieldT = state.time + T(3); w.shieldBy = refOf(u); noteStatus(state, 'buff', u, [w], 'shield', U.name, T(3), true); aid(state, 'shield', u, w, { dur: T(3) }); } break; }
    case 'ant': for (const e of es) { e.slowPct = Pc(40); e.slowLeft = T(4); if (e.style === 'skirm' && !e.boss) { e.pinnedBy = u.uid; e.pinUntil = state.time + T(4); e.diveMark = null; } } break;
    case 'frog': { const sick = us.filter((x) => (x.stunLeft ?? 0) > 0 || x.suppressed); const amts = us.map((x) => healA(state, x, x.maxHp * T(0.2), u, U.name)); for (const x of us) { x.stunLeft = 0; x.suppressed = false; } aid(state, 'heal', u, us, { amts }); aid(state, 'cleanse', u, sick, { what: ['stun'] }); break; }
    case 'tiger': for (const e of es) e.gauge = Math.max(0, (e.gauge ?? 0) - T(1)); buff('dmg', Pc(20), T(5)); aid(state, 'buff', u, us, { stat: 'dmg', dur: T(5) }); break;
    case 'fox': for (const e of [...es].sort(() => state.rng() - 0.5).slice(0, 3)) if (!e.boss) e.stunLeft = Math.max(e.stunLeft ?? 0, T(2)); break;
    case 'snake': for (const e of [...es].sort(() => state.rng() - 0.5).slice(0, 3)) if (!e.boss) e.stunLeft = Math.max(e.stunLeft ?? 0, T(2.5)); break;   // 돌 눈빛(메두사)
    case 'rabbit': for (const x of us) x.gauge = Math.min(1, (x.gauge ?? 0) + T(0.5)); buff('taken', -Pc(15), T(4)); aid(state, 'haste', u, us); aid(state, 'buff', u, us, { stat: 'taken', dur: T(4) }); break;
    case 'rooster': { const d = state.field.find((x) => x.down && !x.resting && skillRevivable(state, data, x)); if (d && (u.ultRevive ?? 0) < 1) { u.ultRevive = (u.ultRevive ?? 0) + 1; state.skillRevives = (state.skillRevives ?? 0) + 1; d.down = false; setHp(state, d, d.maxHp * T(0.4), 'revive', u, U.name); state.events.push({ type: 'revive', uid: d.uid }); } aid(state, 'heal', u, us, { amts: us.map((x) => healA(state, x, x.maxHp * T(0.15), u, U.name)) }); break; }
    case 'crow': for (const e of es.filter((x) => x.style === 'ranged' || x.style === 'support')) e.curseLeft = T(6); break;
    case 'wolf': { const back = es.filter((x) => x.style === 'ranged' || x.style === 'support'); for (const x of us.filter((y) => styleOf(y) === 'skirm')) { const v = lowest(back.length ? back : es); if (v) { x.pinnedBy = null; x.deepT = state.time + T(2); x.deepEid = v.eid; x.gauge = Math.min(1, (x.gauge ?? 0) + T(1)); } } break; }
    case 'eagle': for (const e of es.filter((x) => x.style === 'ranged' || x.style === 'support')) { if (!e.boss) e.stunLeft = Math.max(e.stunLeft ?? 0, T(3)); e.shieldLeft = 0; } break;
    case 'bighorn': for (const x of us.filter(isBack)) x.shieldT = state.time + T(4); aid(state, 'shield', u, us.filter(isBack), { dur: T(4) }); for (const e of es.filter((x) => x.advance)) { e.advance = false; e.stunLeft = Math.max(e.stunLeft ?? 0, T(1.5)); } break;
    case 'grasshopper': aid(state, 'mana', u, [], { amt: Pc(30) }); state.mana = Math.min(data.config.spells?.max ?? 100, (state.mana ?? 0) + Pc(30)); state.cheers = Math.max(-3, (state.cheers ?? 0) - 2); break;
    case 'monkey': state.snareT = Math.max(state.snareT ?? 0, state.time + T(6)); state.gold += 3; break;
    default: break;
  }
  raidUlt(state, data, id);   // 필살기가 끊기·보호막·독과 맞물림
  { const k = ULT_FX[id]; if (k) noteStatus(state, k, u, k === 'debuff' ? state.enemies.filter(aliveE) : fighters(state), ULT_ICON[id] ?? (k === 'debuff' ? 'curse' : 'atk'), U.name, 3, id === 'bighorn' || id === 'grasshopper'); }
  say(state, `${u.stats.name} · ${U.name}!`);
  void t; void g;
  return { kind: id, name: U.name, desc: U.desc, hits: RU?.hits ?? [], fx: RU?.fx ?? null, dmgMul: ultDmgMul(data, id), after: RU?.after ?? null };
}

/** 추천 보상(안내용): { kind, why } */
/** 진화까지 남은 경험치와 고기 수(고기 하나 = config.gauntlet.xp.meat). 다 자랐으면 null */
export function mealInfo(u, data) {
  if (!u || u.kind !== 'base' || !NEXT[u.stage]) return null;
  const meat = xpCfg(data).meat, full = xpNeed(u, data), xp = Math.min(full, xpOf(u, data)), need = Math.ceil(full / meat), left = Math.max(1, Math.ceil((full - xp) / meat));
  return { meals: need - left, need, left, next: NEXT[u.stage], xp, full, pct: Math.min(1, xp / full) };   // xp·full = 경험치 막대
}

/** 세 열의 이름(화면 공통): 1열 막기 · 2열 때리기 · 3열 응원하기 */
export const COL_NAMES = ['1열 막기', '2열 때리기', '3열 응원하기'];
export const COL_ICONS = ['🛡', '⚔', '✚'];
/** 그 동물이 설 열(0·1·2): 추천 배치(autoSeat)가 먼저 세우는 열 */
export const homeCol = (u) => (STRICT_COLS[baseStyle(u)] ?? STRICT_COLS.skirm)[0];
// The cave scout is an explicit deploy action on the card. Prefer an
// empty spot on the upper tunnel. Never replace or merge another unit.
export function scoutSeat(s, data) {
  if (s.stage?.id !== 'stage-11' || inviteNow(s,data)?.id !== 'crow' ||
      s.field.length >= fieldMax(s,data) || s.field.some(u => !u.resting && u.stats?.flyer)) return -1;
  return [3,6,0,5,8,2,4,7,1].find(i => s.seats[i] === null) ?? -1;
}

function guestPick(s, data) {
  const sp = inviteNow(s,data);
  if (!sp || s.offer.dropped === 'globe') return null;
  const team = [...s.field, ...s.bench].filter(Boolean);
  const mate = team.some(u => u.kind === 'base' && !u.resting && u.speciesId === sp.id && u.stage !== 'spirit');
  const why = scoutSeat(s,data) >= 0 ? '두더지가 숨어도 공격해요' :
    mate ? '성체 둘로 '+sp.stageNames.spirit+' 만들기' : null;
  return why ? { kind:'globe', index:s.offer.globe.findIndex(c=>c.speciesId===sp.id), why } : null;
}

/**
 * 지구본 후보 가운데 누구를 데려올까(2026-11-30 "추천도 해줘. 없거나 약한 라인쪽으로").
 * 우리 편(싸우는 동물 + 대기 케이지)을 열마다 세어, 비었거나(마릿수 0) 가장 약한(힘 = 체력 × 초당 피해 합) 열을 채우는 후보를 고름.
 * { index, col, why, cols: 후보마다 설 열, count: 열마다 마릿수 } · 후보가 없으면 null
 */
export function globeAdvice(state, data) {
  const cands = state.offer?.globe ?? [];
  if (!cands.length) return null;
  const team = [...state.field, ...(state.bench ?? [])].filter(Boolean);
  const count = [0, 0, 0], power = [0, 0, 0];
  for (const u of team) { const c = homeCol(u); count[c]++; power[c] += powerOf(u.stats); }
  const cols = cands.map((c) => homeCol({ kind: 'base', speciesId: c.speciesId, stats: data.unitById[c.speciesId] }));
  let best = 0;
  for (let i = 1; i < cands.length; i++) {
    const a = cols[i], b = cols[best];
    if (count[a] < count[b] || (count[a] === count[b] && power[a] < power[b])) best = i;
  }
  const guest = guestPick(state,data);
  const op=state.offer.specialist && stageStrategy(state);
  const need=op && !op.roles && !op.help.length ? cands.findIndex(c=>c.speciesId===state.offer.specialist) : -1;
  if (guest) best = guest.index;
  else if(need>=0) best=need;
  const col = cols[best], sp = data.unitById[cands[best].speciesId];
  const weakest = [0, 1, 2].every((c) => c === col || count[col] < count[c] || (count[col] === count[c] && power[col] <= power[c]));
  const why = count[col] === 0 ? `${COL_NAMES[col]} 자리가 비었어요` : weakest ? `${COL_NAMES[col]} 쪽이 가장 약해요` : `${COL_NAMES[col]} 쪽을 채워요`;
  return { index: best, col, name: sp?.name ?? '', why:guest?.why ?? (need>=0 ? op.name+' 작전 추천' : why), cols, count };
}

export function recommendReward(state, data) {
  const o = state.offer;
  if (!o || o.taken) return null;
  const ok = (k) => o[k] && o.dropped !== k;
  const guest = guestPick(state, data);
  if (guest && (state.bench.includes(null) || (state.field.length < fieldMax(state,data) && state.seats.includes(null)))) return guest;
  const g = gcfg(data);
  const half = state.field.filter((u) => u.kind === 'base' && u.stage === 'teen' && mealInfo(u, data)?.left === 1).sort((a, b) => xpOf(b, data) - xpOf(a, data))[0];
  if (half && ok('food')) return { kind: 'food', uid: half.uid, why: josa(`${half.stats.name}이(가) 고기 하나만 더 먹으면 어른이 돼요`) };
  const lanes = new Set(fighters(state).filter((u) => styleOf(u) === 'bruiser').map((u) => laneOf(u.seat)));
  if (lanes.size < 2 && ok('globe') && (state.bench.includes(null) || state.seats.includes(null))) {
    const idx = (o.globe ?? []).findIndex((c) => baseStyle({ kind: 'base', speciesId: c.speciesId, stats: data.unitById[c.speciesId] }) === 'bruiser');
    if (idx >= 0) return { kind: 'globe', index: idx, why: '브루저가 모자라요. 막는 동물을 데려와요' };
  }
  // 유물을 하나도 안 가졌거나 교전 3번마다 하나보다 적으면 유물 먼저(2026-11-27 "유물 선택률이 낮아")
  if (ok('relic') && state.enc >= 1 && (state.relics ?? []).length < Math.ceil((state.enc + 1) / 3)) return { kind: 'relic', why: '💎 유물은 이번 판 끝까지 팀 전체가 세져요' };
  // 🎯 보스 대비(보스 레이드): 보스가 가까우면 보스 카드 추천 동물을 데려오라고 권함(raid.json이 비면 bossFit = 0이라 그대로)
  if (ok('globe') && state.enc >= state.plan.length - 4 && (state.bench.includes(null) || state.seats.includes(null))) {
    const idx = (o.globe ?? []).findIndex((c) => bossFit(data, state.stage, c.speciesId) > 0 && !state.field.some((u) => u.speciesId === c.speciesId));
    if (idx >= 0) return { kind: 'globe', index: idx, tag: 'bossFit', why: '', whyKey: 'raid.reward.bossFitWhy', whyVars: { name: data.unitById[o.globe[idx].speciesId]?.name ?? '', boss: data.enemyById[state.stage.boss]?.name ?? '' } };
  }
  const top = Object.entries(state.dmgLast ?? {}).sort((a, b) => b[1].dmg - a[1].dmg).map(([uid]) => state.field.find((u) => u.uid === +uid)).find((u) => u && u.kind === 'base' && NEXT[u.stage]);
  if (top && ok('food')) return { kind: 'food', uid: top.uid, why: josa(`가장 잘 싸운 ${top.stats.name}을(를) 키워요`) };
  if (ok('relic') && (state.relics ?? []).length < Math.ceil((state.enc + 1) / 3)) return { kind: 'relic', why: '유물은 이번 판 내내 효과가 있어요' };
  if (ok('globe') && (state.bench.includes(null) || state.seats.includes(null))) return { kind: 'globe', index: 0, why: '같은 동물을 모아 겹치면 진화해요' };
  return ok('relic') ? { kind: 'relic', why: '유물로 팀 전체를 강하게' } : ok('food') ? { kind: 'food', why: '한 마리를 키워요' } : null;
  void g;
}
/** 고급 딜러: 탱커가 붙어도 빠져나감 */
export function canSlip(u, g, state = null, data = null) { if (state && data && styleOf(u) === 'skirm' && eco(state, data, 'slipAll')) return true; return !!u.stats.flyer || u.stage === 'spirit' || u.kind === 'chimera' || (g.slippery.includes(u.speciesId) && u.stage !== 'young'); }
const eCap = (e, g) => (e.boss ? g.enemyCap.boss : g.enemyCap.bruiser);
/** 붙잡기: 남는 정원이 있는 탱커가 같은 라인(없으면 가까운 라인)의 날쌘 딜러에게 붙음 → 그 딜러는 후열을 못 노리고 탱커와 싸움 */
function openingRaid(state,e) {
  return state.teamwork && !state.endless && state.enc===0 && state.stage.id==='forest-1'
    && !state.teamwork.opened && !e.boss && e.attack>0 && fighters(state).some(isBack)
    && fighters(state).some(u=>styleOf(u)==='bruiser');
}
function updatePins(state, g) {
  for (const x of [...state.field, ...state.enemies]) if (x.pinUntil && x.pinUntil <= state.time) { x.pinUntil = 0; x.pinnedBy = null; }
  if (state.hanta?.beat === 'face') { for (const x of [...state.field, ...state.enemies]) if (!x.pinUntil) x.pinnedBy = null; return; }   // 한타 전장의 대치: 옆구리에서 기다리는 중이라 붙잡을 일이 없음
  // 우리 탱커 → 적 딜러
  const uWalls = fighters(state).filter((u) => styleOf(u) === 'bruiser');
  const uLoad = new Map(uWalls.map((u) => { const c = clashOfU(state, u.uid); return [u.uid, c ? 1 + c.helpers.length : 0]; }));
  // 이미 붙어 있으면 그대로(탱커가 쓰러지거나 기절할 때까지)
  for (const e of state.enemies) if (aliveE(e) && e.pinnedBy != null) { if (uLoad.has(e.pinnedBy) && !clashOfE(state, e.eid)) uLoad.set(e.pinnedBy, uLoad.get(e.pinnedBy) + 1); else e.pinnedBy = null; }
  for (const e of state.enemies) {
    if (e.pinnedBy != null || e.chase || e.raidFor != null || openingRaid(state,e)) continue;
    if (!aliveE(e) || !(e.style === 'skirm' || g.enemyDivers.includes(e.like ?? e.id)) || clashOfE(state, e.eid)) { e.pinnedBy = null; continue; }
    const slip = g.eSlippery.includes(e.like ?? e.id) || e.boss;
    const t = slip ? null : uWalls.filter((u) => uLoad.get(u.uid) < clashCap(u)).sort((a, b) => Math.abs(lane(state,a)-lane(state,e)) - Math.abs(lane(state,b)-lane(state,e)))[0];
    if (t && contact(state,t,e) && Math.abs(lane(state,t)-lane(state,e)) <= 1) { if (state.time - (e.pinAt ?? -99) > 3) { state.events.push({ type: 'pin', side: 'e', by: t.uid, eid: e.eid }); dstat(state, 'ePin'); } e.pinAt = state.time; e.pinnedBy = t.uid; uLoad.set(t.uid, uLoad.get(t.uid) + 1); e.diveMark = null; }
    else { if (slip && !e.slipNote && uWalls.some((u) => Math.abs(lane(state,u)-lane(state,e)) === 0)) { e.slipNote = true; state.events.push({ type: 'slip', side: 'e', eid: e.eid }); } e.pinnedBy = null; }
  }
  // 적 탱커 → 우리 딜러
  const eWalls = state.enemies.filter((e) => aliveE(e) && e.style === 'bruiser' && !e.advance);
  const eLoad = new Map(eWalls.map((e) => [e.eid, clashOfE(state, e.eid) ? 1 : 0]));
  for (const u of fighters(state)) if (u.pinnedBy != null) { if (eLoad.has(u.pinnedBy)) eLoad.set(u.pinnedBy, eLoad.get(u.pinnedBy) + 1); else u.pinnedBy = null; }
  for (const u of fighters(state)) {
    if (u.pinnedBy != null) continue;
    const st = styleOf(u);
    if (!(st === 'skirm' || (st === 'ranged' && tacticOf(u, g) === 'hunt'))) { u.pinnedBy = null; continue; }
    const slip = canSlip(u, g, state, state.dataRef);
    const t = slip ? null : eWalls.filter((e) => eLoad.get(e.eid) < eCap(e, g)).sort((a, b) => Math.abs(lane(state,a)-lane(state,u)) - Math.abs(lane(state,b)-lane(state,u)))[0];
    if (t && contact(state,t,u) && Math.abs(lane(state,t)-lane(state,u)) <= 1) { if (state.time - (u.pinAt ?? -99) > 3) { state.events.push({ type: 'pin', side: 'u', by: t.eid, uid: u.uid }); dstat(state, 'uPin'); } u.pinAt = state.time; u.pinnedBy = t.eid; eLoad.set(t.eid, eLoad.get(t.eid) + 1); u.diveMark = null; }
    else { if (slip && divesU(u, g) && !u.slipNote && eWalls.some((e) => Math.abs(lane(state,e)-lane(state,u)) === 0)) { u.slipNote = true; state.events.push({ type: 'slip', side: 'u', uid: u.uid }); dstat(state, 'uSlip'); } u.pinnedBy = null; }
  }
}

/** 제압: 전진한 브루저가 들어온 라인에 그 편 브루저가 없으면, 그 라인의 후열(브루저가 아닌 동물)이 제압됨(능력치 ↓) */
function updateSuppress(state, g) {
  if (state.hanta) { for (const x of [...state.field, ...state.enemies]) x.suppressed = false; return; }   // 한타 전장에는 줄이 없어 '그 줄이 비었다'는 벌도 없음
  const wallLanes = (list, styleFn) => new Set(list.filter((x) => styleFn(x) === 'bruiser').map((x) => lane(state,x)));
  const uw = wallLanes(fighters(state), styleOf), ew = wallLanes(state.enemies.filter(aliveE), (e) => e.style);
  const eAdv = state.enemies.filter((e) => aliveE(e) && e.style === 'bruiser' && e.advance && !(e.stunLeft > 0));
  const uAdv = fighters(state).filter((u) => styleOf(u) === 'bruiser' && u.advance && !(u.stunLeft > 0));
  // 전진한 브루저가 노리는 라인 = 가까운 라인 중 막는 브루저가 없는 곳
  const lanesHit = (adv, walls) => new Set(adv.map((a) => [0, 1, 2].filter((l) => !walls.has(l)).sort((x, y) => Math.abs(x - lane(state,a)) - Math.abs(y - lane(state,a)))[0]).filter((l) => l != null));
  const uHit = lanesHit(eAdv, uw), eHit = lanesHit(uAdv, ew);
  for (const u of fighters(state)) {
    const on = styleOf(u) !== 'bruiser' && uHit.has(lane(state,u));
    if (on && !u.suppressed) { state.events.push({ type: 'suppress', side: 'u', uid: u.uid }); dstat(state, 'uSup'); u.supSince = state.time; }
    u.suppressed = on;
    // 후열 붕괴: 적 브루저가 우리 뒷줄에 오래(rout.after초) 눌러앉으면 치명타 + 우리 편 전체 피해 −
    if (on && g.rout && !u.routed && state.time - (u.supSince ?? state.time) >= g.rout.after) {
      u.routed = true; state.routed.u = true;
      hurtUnit(state, state.dataRef, u, u.maxHp * g.rout.hit / 100, null, { kind: 'env', big: true, cause: 'rout' }); u.stunLeft = Math.max(u.stunLeft ?? 0, g.rout.stun);
      state.events.push({ type: 'rout', side: 'u', uid: u.uid }); say(state, `💥 후열 붕괴! ${u.stats.name}`); dstat(state, 'uRout');
    }
  }
  for (const e of state.enemies.filter(aliveE)) {
    const on = e.style !== 'bruiser' && eHit.has(lane(state,e));
    if (on && !e.suppressed) { state.events.push({ type: 'suppress', side: 'e', eid: e.eid }); dstat(state, 'eSup'); e.supSince = state.time; }
    e.suppressed = on;
    if (on && g.rout && !e.routed && state.time - (e.supSince ?? state.time) >= g.rout.after) {
      e.routed = true; state.routed.e = true;
      hurtEnemy(state, state.dataRef, e, e.maxHp * g.rout.hit / 100, null, true, { kind: 'env', big: true, cause: 'rout' }); e.stunLeft = Math.max(e.stunLeft ?? 0, g.rout.stun);
      state.events.push({ type: 'rout', side: 'e', eid: e.eid }); say(state, `💥 적 후열 붕괴! ${e.name}`); dstat(state, 'eRout');
    }
  }
}

function updateClashes(state, data, d, g) {
  // 정리: 우리 브루저가 쓰러지면 끝, 맞붙은 적이 쓰러지면 거들던 적이 대신 맞붙음
  state.clashes = (state.clashes ?? []).filter((c) => {
    const u = findU(state, c.uid);
    c.helpers = (c.helpers ?? []).filter((id) => aliveE(findE(state, id)));
    if (!aliveE(findE(state, c.eid)) && c.helpers.length) { c.eid = c.helpers.shift(); state.events.push({ type: 'clashSwap', uid: c.uid, eid: c.eid }); }
    const ok = u && aliveU(u) && aliveE(findE(state, c.eid));
    if (!ok) state.events.push({ type: 'clashEnd', uid: c.uid, eid: c.eid });
    return ok;
  });
  for (const c of state.clashes.filter((x) => tiredClash(state, data, x))) partClash(state, c, guardCfg(data).clash.rest, 'time');
  pairUp(state, g);
  for (const c of state.clashes) {
    const u = findU(state, c.uid), e = findE(state, c.eid);
    // 들이받기(성체 들소): 힘싸움을 시작하며 한 번 들이받고 한 발 앞서 감
    if (!c.burst && !state.charging) { c.burst = true; const hb = findEffect(u, 'holdBurst'); if (hb) { const a = hurtEnemy(state, data, e, effDamage(u) * (g.burstDmg ?? 1.5), u, false, { big: true, cause: '들이받기' }); c.push = Math.min(0.95, c.push + (g.burstPush ?? 0.3)); state.events.push({ type: 'sig', uid: u.uid, name: '들이받기', eids: [e.eid], kind: 'burst', dmg: Math.round(a) }); } }
    // 힘 = √(초당 피해 × 최대 체력) × 남은 체력 — 아군은 세게 치고 약하고 적은 질기고 약하게 쳐서, 둘을 섞어야 맞먹음
    // 자리(체스처럼): 1열이 아닌 브루저는 늦게 합류해 힘이 약함(열마다 −lineup.backPush), 다른 라인 적을 막으면 −lineup.stretch
    const lu = g.lineup ?? {}, seatK = 1 - (lu.backPush ?? 0) * colOf(u.seat) - (lu.stretch ?? 0) * Math.abs(lane(state,u)-lane(state,e));
    // 한 라인을 비우면 나머지 라인에 힘이 모임(lineup.focus) — 대신 그 라인이 뚫린 길이 됨
    const focusU = emptyLanes(state, 'u').size ? 1 + (lu.focus ?? 0) : 1, focusE = emptyLanes(state, 'e').size ? 1 + (lu.focus ?? 0) : 1;
    // 받침(2026-12-04): 같은 줄 바로 뒤(2열)에 힘싸움 안 하는 우리 브루저가 서 있으면 앞 브루저 힘 +lineup.brace%
    const braceK = colOf(u.seat) === 0 && braceOf(state, u) ? 1 + (lu.brace ?? 0) / 100 : 1;
    let su = braceK * focusU * Math.max(0.4, seatK) * (u.stunLeft > 0 ? 0.6 : 1) * (tuneOf(u, g)?.push ?? 1) * (1 + (eco(state, data, 'clashPow') ?? 0) / 100) * (state.isolated?.u ? g.isolatePush : 1) * Math.sqrt((effDamage(u) / uInterval(state, u)) * u.maxHp) * (0.4 + 0.6 * u.hp / u.maxHp);
    let se = focusE * (e.stunLeft > 0 ? 0.6 : 1) * (state.isolated?.e ? g.isolatePush : 1) * Math.sqrt((e.attack / eInterval(e)) * e.maxHp) * g.clashEnemy * (e.boss ? g.clashBoss : 1) * (0.4 + 0.6 * e.hp / e.maxHp);
    let sh = 0;
    for (const id of c.helpers) { const h = findE(state, id); if (h) sh += (h.stunLeft > 0 ? 0.6 : 1) * Math.sqrt((h.attack / eInterval(h)) * h.maxHp) * g.clashEnemy * g.gangPower * (0.4 + 0.6 * h.hp / h.maxHp); }
    // 힘싸움 필살기 남은 효과: 개미떼(우리 힘 +40%) · 물고 안 놓기(상대 힘 절반) · 1열 버팀목(주먹·뿔이 1열에서 힘 +10%)
    const tNow = state.time;
    if ((c.antT ?? 0) > tNow) su *= 1.4;
    if ((c.biteT ?? 0) > tNow) { se *= 0.5; sh *= 0.5; }
    if (colOf(u.seat) === 0 && (u.hits ?? hitsOf(u, data)).some((h) => h === 'fist' || h === 'horn')) su *= 1 + (g.lineGimmick?.brace ?? 10) / 100;
    if (c.taps?.length) { const due = c.taps.filter((q) => q.at <= tNow); c.taps = c.taps.filter((q) => q.at > tNow); for (const q of due) { c.push = Math.min(0.95, c.push + q.push); if (q.stun) e.stunLeft = Math.max(e.stunLeft ?? 0, q.stun * (e.boss ? 0.4 : 1)); state.events.push({ type: 'clashTap', uid: c.uid, eid: c.eid }); } }
    if (!c.started) {
      c.started=true;
      c.firstHold = !u.firstClashUsed && g.formationBonds!==false ? (u.mods?.firstHoldDur ?? 0) : 0;
      u.firstClashUsed=true;
    }
    const lean = su + se + sh > 0 ? (su - se - sh) / (su + se + sh) : 0;
    // 힘 차이는 절반만 반영하고 흔들림을 크게: 강한 쪽이 이기는 편이지만 엎치락뒤치락함
    // 기세(surge): 0.5~1.3초마다 바뀌는 밀고 당김 — 순간순간 엎치락뒤치락
    // 필살기 줄: 저절로도 조금씩 참(clashHold.idle/초). 다 차고 auto초 동안 안 누르면 저절로 발동
    { const H = g.clashHold ?? {}; c.ult = Math.min(1, (c.ult ?? 0) + (H.idle ?? 0.05) * d * beatK(state, data, u));
      if (c.ult >= 1 && !state.charging) { c.ultAt ??= state.time; if (state.time - c.ultAt >= (H.auto ?? 4)) clashUlt(state, c.uid, data, true); } }
    c.surgeT = (c.surgeT ?? 0) - d;
    if (c.surgeT <= 0) { c.surge = (state.rng() * 2 - 1) * g.clashNoise; c.surgeT = 0.5 + state.rng() * 0.8; }
    const dp = linePush(state,c,d * g.clashRate * (lean * g.clashLean + c.surge));
    const resist = c.firstHold && u.mods?.firstHoldDur ? 1+c.firstHold/100 : 1;
    c.push += dp>=0 ? dp : (c.guardT ?? 0)>state.time ? 0 : dp/resist;   // 곰 껴안기: 안 밀림
    if (c.push >= 1) {
      c.push = 0;
      const match = matchK(state,data,u,e);
      const a = hurtEnemy(state, data, e, effDamage(u) * balanceOf(data).clashHit * g.clashBonus * match.mult, u, false, { big: true, cause: 'clash', hunt:match.hunt });
      if (aliveE(e)) { e.stunLeft = Math.max(e.stunLeft ?? 0, (e.boss ? g.clashStun * 0.4 : g.clashStun) + (eco(state, data, 'clashStun') ?? 0)); e.gauge = 0; }
      let fin2 = null;
      if (c.finisher) {   // 결정타: 날아간 적이 같은 줄 뒤에 선 적과 부딪힘(잠깐 비틀)
        c.finisher = false;
        const behind = state.enemies.filter((x) => aliveE(x) && x !== e && lane(state,x) === lane(state,e) && colOf(x.seat) > colOf(e.seat)).sort((p, q2) => colOf(p.seat) - colOf(q2.seat))[0];
        if (behind) behind.stunLeft = Math.max(behind.stunLeft ?? 0, (g.finisher?.stun ?? 0.3) * (behind.boss ? 0.4 : 1));
        fin2 = { bump: behind?.eid ?? null };
        dstat(state, 'finisher');
      }
      dstat(state, 'clashW'); state.events.push({ type: 'clashWin', uid: u.uid, eid: e.eid, dmg: Math.round(a), ...(fin2 ? { finisher: fin2 } : {}) });
      say(state, `${u.stats.name} 힘겨루기 승! → ${e.name} ${Math.round(a)}`);
    } else if (c.push <= -1) {
      c.push = 0;
      hurtUnit(state, data, u, e.attack * g.clashBonus, e, { big: true, cause: 'clash' }); const a = state.lastLost;
      if (aliveU(u)) { u.stunLeft = Math.max(u.stunLeft ?? 0, g.clashStun * 0.8); u.gauge = 0; }
      dstat(state, 'clashL'); state.events.push({ type: 'clashLose', uid: u.uid, eid: e.eid, dmg: Math.round(a) });
      say(state, `${e.name}에게 밀림 · ${u.stats.name} ${Math.round(a)}`);
    }
  }
}

/** 힘겨루기를 거드는 한 방: 같은 편이 밀리는 쪽을 받쳐 줌 */
function assist(state, side, id, amount) {
  const c = side === 'e' ? clashOfE(state, id) : clashOfU(state, id);
  if (!c) return;
  c.push = Math.max(-0.95, Math.min(0.95, c.push + (side === 'e' ? amount : -amount)));
}

function frontTargets(list) {
  const f = list.filter((x) => x && isFront(x.seat) && (x.hp > 0) && !x.down && !x.resting);
  return f.length ? f : list.filter((x) => x && x.hp > 0 && !x.down && !x.resting);
}
/** 도움 사건(2026-11-28 "서포트 스킬이 어떤 영향을 주는지 체감되게"): kind = heal · buff(stat) · shield · cleanse · haste · mana. 장면이 누가 누구에게 무엇을 줬는지 그림 */
const aid = (state, kind, from, to, x = {}) => { const ids = (Array.isArray(to) ? to : [to]).filter(Boolean).map((u) => u.uid); if (ids.length || kind === 'mana') state.events.push({ type: 'aid', ...(state.kitNow && { kit: true }), kind, from: from?.uid ?? null, to: ids, ...x }); };
/** 부활(2026-11-28 "부활 스킬도 서포터 신화나 키메라에는"): 타고난 응원 역할의 신화급·키메라는 교전마다 perEnc번, 쓰러진 친구를 일으킴(체력 hp%, 잠깐 보호막) */
/**
 * 기술로 되살릴 수 있나(2026-11-29 선생님): 슬라임은 본체·조각 모두 기술로 못 살림(쪼개짐이 슬라임의 '다시 일어남')
 * + 한 교전에 기술 되살리기는 모두 합쳐 gauntlet.reviveCap번(기본 1)까지. 정비 때 금화 치료는 따로(그대로)
 */
export function skillRevivable(state, data, u) {
  if (!u || u.kind === 'weak') return false;
  return (state.skillRevives ?? 0) < (gcfg(data).reviveCap ?? 1);
}
export const canReviveSkill = (u) => !!u && canStance(u) && baseStyle(u) === 'support';
function reviveTick(state, data, g) {
  const R = g.reviveSkill; if (!R) return;
  const d = unitsIn(state).find((x) => x && x.down && !x.resting && skillRevivable(state, data, x) && state.time - (x.downAt ?? -99) >= R.delay);   // 조각이 싸우는 중인 슬라임은 아직 안 쓰러진 셈(살리기 대상 아님)
  if (!d) return;
  const by = fighters(state).find((u) => canReviveSkill(u) && (u.reviveUsed ?? 0) < R.perEnc && !(u.stunLeft > 0));
  if (!by) return;
  by.reviveUsed = (by.reviveUsed ?? 0) + 1; by.gauge = 0; state.skillRevives = (state.skillRevives ?? 0) + 1;
  d.down = false; if (setHp(state, d, d.maxHp * Math.min(90, R.hp + (eco(state, data, 'reviveHp') ?? 0)) / 100, 'revive', by, 'reviveSkill') > 1e-9) state.hpLog[state.hpLog.length - 1].aid = true;   // 부활 숫자는 #97 부활 효과가 띄움 d.gauge = 0; d.stunLeft = 0; d.pinnedBy = null; d.suppressed = false; d.shieldT = state.time + R.shield;
  dstat(state, 'revive');
  state.events.push({ type: 'reviveSkill', uid: by.uid, to: d.uid, hp: Math.round(d.hp) });
  say(state, `${by.stats.name} · 부활! ${d.stats.name} 일어남`);
  void data;
}
const lowest = (list) => list.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a), list[0]);

function pickUnitTarget(state, u) {
  const es = inReach(state, inSight(state, state.enemies.filter((e) => aliveE(e) && !isAway(e))), (e) => e.style);   // 화면 밖으로 날아간 적은 못 노림
  if (!es.length) return null;
  const st = styleOf(u);
  const fixed = forcedTarget(state,u);
  if (fixed) return fixed;
  if (u.payTo != null) { const e = state.time < (u.payUntil ?? 0) ? es.find((x) => x.eid === u.payTo) : null; if (e && (!e.flying || u.stats.canHitFlying || u.stats.range > 1)) return e; u.payTo = null; }      // 지켜 준 친구의 되갚기
  if (!(st === 'bruiser' && clashOfU(state, u.uid))) { const eyed = eyeTarget(state, u, (e) => !e.flying || u.stats.canHitFlying || u.stats.range > 1); if (eyed) return eyed; }      // 문을 터는 적: 모두 그쪽을 봄
  // 지휘(표적 찍기): 힘싸움에 묶인 브루저만 빼고 모두 찍힌 적부터
  { const cm = commandTarget(state); if (cm && !focusBlock(state,u,cm)) return cm; }
  const herald=bannerTarget(state,u,es,st);
  if (herald)return herald;
  const cover = state.teamwork?.aid;
  if (cover?.dealer === u.uid && cover.threat != null) {
    const threat = es.find(e=>e.eid===cover.threat);
    if (threat && (!threat.flying || u.stats.canHitFlying || u.stats.range>1)) return threat;
  }
  { const local=laneTarget(state,u,es,styleOf); if (local) return local; }
  { const deep = es.filter((e) => (e.deepT ?? 0) > state.time); if (deep.length && st !== 'bruiser' && state.rng() < 0.6) return deep[0]; }
  if (state.duel && st !== 'bruiser' && state.rng() < (dcfg(state.dataRef).preySeek ?? 0)) {   // 덱 대결: 천적이 닿는 데 있으면 먼저 노림(앞줄이 서 있으면 근접은 뒷줄 못 감)
    const wall = u.stats.range <= 1 && es.some((e) => e.style === 'bruiser'), prey = es.filter((e) => (!e.flying || u.stats.canHitFlying || u.stats.range > 1) && (!wall || !['ranged', 'support'].includes(e.style)) && preyTag(state.dataRef, u, e) > 0);
    if (prey.length) return lowest(prey);
  }
  if (st === 'bruiser') {
    const c = clashOfU(state, u.uid); const e = c && findE(state, c.eid); if (e && aliveE(e)) return e;
    // 전진: 적 후열(브루저가 아닌 적) 중 가까운 라인 → 없으면 남은 적
    if (u.advance) { const back = es.filter((x) => x.style !== 'bruiser' && (!x.flying || u.stats.canHitFlying)); const pool = back.length ? back : es; return [...pool].sort((a, b) => laneDist(a.seat, u.seat) - laneDist(b.seat, u.seat) || a.hp - b.hp)[0]; }
  }
  // 거들기: 밀리는 힘겨루기가 있으면 원거리·응원은 그 적을 먼저
  if (st === 'ranged' || st === 'support') {
    const losing = (state.clashes ?? []).filter((c) => c.push < -0.25).map((c) => findE(state, c.eid)).filter(aliveE);
    if (losing.length && state.rng() < 0.6 && (st === 'ranged' || isFront(u.seat))) return losing[0];
  }
  // 치고 빠지기: 힘겨루기에 묶이지 않은 적, 뒷줄·약한 적을 노림
  if (st === 'skirm') {
    // 2026-12-12 "원거리 능력이 없으면 탱커를 같이 뚫어야": 적 탱커가 서 있는 동안 근접 딜러는 뒷줄(원거리·응원)을 그냥은 못 노림.
    //  뒷줄로 가려면 돌파(사냥 작전 — 빙 돌아 뛰거나 점프, 탱커가 막을 수 있음)·지휘. 우리 쪽으로 넘어온 적은 그대로 칠 수 있음
    const wallUp = u.stats.range <= 1 && es.some((e) => e.style === 'bruiser');
    const open = (e) => !wallUp || !(e.style === 'ranged' || e.style === 'support') || (e.deepT ?? 0) > state.time || !!e.advance;
    // 같은 라인과 맞붙음: 같은 라인 적 먼저(없으면 가까운 라인)
    const reach = es.filter((e) => (!e.flying || u.stats.canHitFlying) && open(e));
    const near = Math.min(...reach.map((e) => laneDist(e.seat, u.seat)));
    const lane = reach.filter((e) => laneDist(e.seat, u.seat) === near);
    if (lane.length && state.rng() < 0.75) { const loose0 = lane.filter((e) => !clashOfE(state, e.eid)); const p0 = loose0.length ? loose0 : lane; return state.rng() < 0.55 ? lowest(p0) : p0[Math.floor(state.rng() * p0.length)]; }
    const loose = es.filter((e) => !clashOfE(state, e.eid) && (!e.flying || u.stats.canHitFlying) && open(e));
    // 떼어 내기: 2대1로 끼어든 적을 먼저
    const gang = es.filter((e) => (state.clashes ?? []).some((c) => c.helpers.includes(e.eid)));
    const pool = loose.length ? loose : gang.length ? gang : reach.length ? reach : es;
    return state.rng() < 0.55 ? lowest(pool) : pool[Math.floor(state.rng() * pool.length)];
  }
  if (u.stats.range > 1) {
    // 원거리: 나는 적·뒷줄을 먼저 노리고, 그중 체력 낮은 놈
    const fly = es.filter((e) => e.flying || !isFront(e.seat));
    if (fly.length && state.rng() < 0.4) return lowest(fly);
    const near = Math.min(...es.map((e) => laneDist(e.seat, u.seat)));
    return lowest(es.filter((e) => laneDist(e.seat, u.seat) === near));
  }
  const f = frontTargets(es).filter((e) => !e.flying || u.stats.canHitFlying);
  const pool = f.length ? f : es;
  return state.rng() < 0.6 ? lowest(pool) : pool[Math.floor(state.rng() * pool.length)];
}

function pickEnemyTarget(state, e, g) {
  const us = inReach(state, inSight(state, fighters(state)), styleOf);
  if (e.chase?.result) {
    const target = us.find(u=>u.uid===(e.chase.result==='success'?e.chase.uid:e.chase.victim));
    e.chase=null;
    if (target) return target;
  }
  if (!us.length) return null;
  if (e.raidFor != null) { const u = us.find((x) => x.uid === e.raidFor); if (u) return u; }      // 콕 집어 노린 친구
  { const c = clashOfE(state, e.eid); const u = c && findU(state, c.uid); if (u && aliveU(u)) return u; }
  { const eyed = eyeTarget(state, e); if (eyed) return eyed; }      // 문을 터는 우리 친구: 모두 그쪽을 봄
  // Let the first free attacker threaten the starter back line once.
  if (openingRaid(state,e) && !e.pinnedBy) {
    state.teamwork.opened=true;
    const back=us.find(u=>styleOf(u)==='support') ?? us.find(isBack);
    if (back) return back;
  }
  if (e.diveMark?.uid != null) { const u = findU(state, e.diveMark.uid); if (aliveU(u)) return u; }
  if (e.pinnedBy != null) { const u = findU(state, e.pinnedBy); if (aliveU(u)) return u; }
  const markedUnit=markTarget(state,e,us,styleOf);
  if (markedUnit) return markedUnit;
  if (state.focusUntil && state.time > state.focusUntil) { state.focus = null; state.focusUntil = 0; }
  if (state.focus != null && state.rng() < g.focusChance) { const u = findU(state, state.focus); if (aliveU(u)) return u; }
  { const local=laneTarget(state,e,us,styleOf); if (local) return local; }
  { const deep = us.filter((u) => (u.deepT ?? 0) > state.time); if (deep.length && state.rng() < g.deepFocus) return deep[0]; }
  if (state.duel && e.style !== 'bruiser' && state.rng() < (dcfg(state.dataRef).preySeek ?? 0)) {   // 덱 대결: 오른쪽도 똑같이 천적을 먼저
    const wall = !e.ranged && us.some((u) => styleOf(u) === 'bruiser'), prey = us.filter((u) => (!wall || !['ranged', 'support'].includes(styleOf(u))) && preyTag(state.dataRef, e, u) > 0);
    if (prey.length) return lowest(prey);
  }
  // 적 돌격대: 우리 뒷줄(원거리·응원)을 노림 → 우리 쪽 지켜 주기·떼어 내기가 나옴
  // 배우는 단계 0(1스테이지)은 앞라인 싸움만: 적 돌격대도 앞줄·딜러를 침. 그 뒤로는 예고 없는 후열 공격이 가끔(0.4) — 큰 돌파는 예고(빨간 화살표)로
  if (e.style === 'skirm') {
    const back = us.filter((u) => ['ranged', 'support'].includes(styleOf(u)));
    if (back.length && state.tLevel !== 0 && state.rng() < g.skirmBack) return lowest(back);
    if (state.tLevel === 0) { const fr = us.filter((u) => !['ranged', 'support'].includes(styleOf(u))); if (fr.length) return fr[Math.floor(state.rng() * fr.length)]; }
  }
  // 전진한 적 브루저: 막는 브루저가 없는 라인의 후열을 침(제압)
  if (e.style === 'bruiser' && e.advance) { const sup = us.filter((u) => u.suppressed); const back = sup.length ? sup : us.filter((u) => styleOf(u) !== 'bruiser'); const pool = back.length ? back : us; return [...pool].sort((a, b) => laneDist(a.seat, e.seat) - laneDist(b.seat, e.seat) || a.hp - b.hp)[0]; }
  const nearLane = (list) => { const m = Math.min(...list.map((u) => laneDist(u.seat, e.seat))); return list.filter((u) => laneDist(u.seat, e.seat) === m); };
  if (e.ranged) return state.rng() < 0.5 ? lowest(nearLane(us)) : us[Math.floor(state.rng() * us.length)];
  // 근접 적: 같은(가까운) 라인 우리 브루저가 벽. 브루저가 다 쓰러지면(진형 붕괴) 뒷줄로 밀고 들어옴
  const wall = us.filter((u) => styleOf(u) === 'bruiser');
  if (wall.length) return lowest(nearLane(wall));
  const back = us.filter((u) => ['ranged', 'support'].includes(styleOf(u)));
  const pool = back.length && state.tLevel !== 0 && state.rng() < 0.7 ? back : us;
  return pool[Math.floor(state.rng() * pool.length)];
}

function pickMoveG(state, u, target, cfg) {
  const m = cfg.moves, have = movesOf(u, cfg, true);   // 연전: 산군은 장면이 전용 v6 연출로 필살기를 보여 줌
  const D0 = state.dataRef;
  if (m && D0 && ultReady(state, u, D0)) {   // 2026-12-06 모든 동물: 준비되면 톡(ultGo)으로 바로, 안 누르면 allUlt.auto초 뒤 저절로
    u.ultReadyAt ??= state.time;
    const au = AU(D0);
    const BU = beatOf(D0);
    if ((!au.on || u.ultGo || state.time - u.ultReadyAt >= (au.auto ?? 5)) && (!BU.on || ultTurn(state, u, BU))) { state.ultLastAt = state.encTime ?? 0; return 'ult'; }
  }
  if (!m || have.length === 1) return 'a1';
  const B = D0 ? beatOf(D0) : null;
  const kit = D0 && B?.on ? fightKit(state, D0, u) : null, KB = kit ? { ...B, ...(styleOf(u) === 'bruiser' ? kitCfg(D0).tankBeat : null), ...(kit.grade >= (kitCfg(D0).every3 ?? 99) && { chance: 1 }) } : B;   // 스킬이 많은 등급은 센 차례가 늘 꼬박꼬박, 느린 탱커는 평타 한두 번마다
  if (B?.on) return beatMove(u, have, state.rng, KB, { hybrid: isHybrid(u), low: target.hp / target.maxHp < m.rules.a2.lowHp, el: !((u.elCd ?? 0) > 0), bonus: u.mods?.elemChance ?? 0, boss: target.boss, bossMult: m.rules.el.bossMult });
  const w = {};
  for (const k of have) if (k !== 'ult') w[k] = m.weights[k] ?? 0;
  if (w.a2 != null && target.hp / target.maxHp < m.rules.a2.lowHp) w.a2 *= m.rules.a2.lowHpMult;
  if (w.el != null) { if ((u.elCd ?? 0) > 0) w.el = 0; else { w.el += u.mods?.elemChance ?? 0; if (target.boss) w.el *= m.rules.el.bossMult; } }
  const total = Object.values(w).reduce((s, v) => s + v, 0);
  let roll = state.rng() * total;
  for (const [k, v] of Object.entries(w)) { if (roll < v) return k; roll -= v; }
  return 'a1';
}

/** Damage to an enemy (shield takes most of it). Returns damage dealt. */
/** 큰 한 마리: 신화급·키메라·동행 */
export const isBig = (u) => !!u && (u.stage === 'spirit' || u.kind === 'chimera' || !!u.companion);
/** 한 마리 독식 막기(2026-11-29 선생님 "한마리에 전부 몰살당하거나 전멸시키면 재미 없으니까", "신화만 뜨우면 끝?! 아니지"):
 *  큰 한 마리가 이번 교전 피해의 share를 넘게 혼자 넣으면, 넘은 몫 × k만큼 그 동물 피해가 줄어듦(min까지).
 *  동료가 쓰러질수록(lonely) 기가 꺾임. 값은 config.solo. 동료가 잘 싸우면 몫이 낮아 거의 안 줄어듦 → 덱을 잘 짜야 신화도 산다 */
export function soloMult(state, data, who, book, key, allies) {
  const S = who?.companion && data.config.solo ? { ...data.config.solo, ...(data.config.companion?.solo ?? {}) } : data.config.solo;   // 동행은 더 빨리 줄어듦(config.companion.solo)
  if (!S?.on || !isBig(who) || (state.encTime ?? 0) < (S.after ?? 0)) return 1;
  let tot = 0; for (const r of Object.values(book ?? {})) tot += r.dmg;
  const share = tot > 0 ? (book[key]?.dmg ?? 0) / tot : 0;
  const down = allies ? allies.filter((x) => x !== who && x.down).length : 0;
  return Math.max(S.min ?? 0.5, (1 - (S.k ?? 0) * Math.max(0, share - (S.share ?? 1))) * (1 - Math.min(S.lonelyMax ?? 0, down * (S.lonely ?? 0)) / 100) * teamPace(data, who, allies));
}
const PACE_RANK = { young: 0, teen: 1, adult: 2, spirit: 3 };
/** 발맞춤(config.solo.pace): 동료들이 아직 어리면 큰 한 마리도 제힘을 다 못 냄. 동료 평균 단계(어린 0·성장기 1·성체 2·신화 3)로
 *  base + per × 평균, 최대 1. 동료를 함께 키워야 신화가 산다 */
export function teamPace(data, who, allies) {
  const P = data.config.solo?.pace;
  if (!P || !allies) return 1;
  const mates = allies.filter((x) => x && x !== who && !x.resting && x.stats);
  if (!mates.length) return P.base ?? 1;
  const avg = mates.reduce((a, x) => a + (x.kind === 'chimera' ? 2 : x.kind === 'weak' ? 1 : PACE_RANK[x.stage] ?? 1), 0) / mates.length;
  return Math.min(1, (P.base ?? 1) + (P.per ?? 0) * avg);
}
/** 큰 한 마리가 더 맞음(config.solo.taken: 적이 가장 센 놈을 노림) + 동료가 쓰러질수록 더(lonelyTaken, lonelyMax까지) */
export function bigTaken(state, data, u) {
  const S = data.config.solo;
  if (!S?.on || !isBig(u)) return 0;
  const down = state.field.filter((x) => x !== u && x.down && !x.resting).length;
  return (S.taken ?? 0) + Math.min(S.lonelyMax ?? 0, down * (S.lonelyTaken ?? 0)) + (1 - teamPace(data, u, state.field)) * (S.pace?.taken ?? 0);
}
function hurtEnemy(state, data, e, amount, src, quiet = false, info = null) {
  if (!aliveE(e) || isAway(e)) return 0;   // 날아가 있는 동안은 맞지 않음
  if (state.hanta) amount *= hantaCalm(state) * eyeTaken(state, e, src);
  if (src && src.uid != null) amount *= upMult(state, src) * soloMult(state, data, src, state.dmgWave, src.uid, state.field);
  if (state.learn && (src ?? info?.credit)?.uid != null) amount *= learnDmg(state, data, e);
  const who = src ?? (info?.credit && info.credit.uid != null ? info.credit : null);   // 독·불·홀림: 직접 친 건 아니지만 그 동물 몫(딜 미터)
  if (state.duel) amount *= duelHit(state, data, 'u', who, e) * (state.hasCompanion && who && !who.companion ? 1 + (companionDeckCut(data, state.hasCompanion)?.dmg ?? 0) / 100 : 1);
  if (who && who.uid != null && state.cmd && state.cmd.eid === e.eid && state.time < state.cmd.until) amount *= 1 + (gcfg(data).command?.bonus ?? 0) / 100;   // 찍힌 표적(독·불도)
  let a = amount * (e.shieldLeft > 0 ? 0.3 : 1) * (e.elite === 'shield' ? 0.65 : 1) * (state.collapse?.e ? 1 + gcfg(data).collapseTaken / 100 : 1) * (e.suppressed ? 1 + (gcfg(data).supTaken + (eco(state, data, 'supPlus') ?? 0)) / 100 : 1) * ((e.deepT ?? 0) > state.time ? 1 + gcfg(data).deepTaken / 100 : 1);
  if (state.ward?.eid===e.eid && state.ward.left>0) a *= .45;
  if (e.raid) a *= raidHitMult(state, e, src);   // 보호막·껍질·숨기(raid.js)
  // 보호막(보스 보호막 ×0.3, 방패 정예 ×0.65)이 막은 양: 장부에 따로(화면 파란 '막음')
  const shK = (e.shieldLeft > 0 ? 0.3 : 1) * (e.elite === 'shield' ? 0.65 : 1);
  const hp0 = e.hp, blocked = shK < 1 ? Math.max(0, Math.min(a / shK, hp0) - Math.min(a, hp0)) : 0;
  if (state.operation) {
    const k=attackFactor(state,e,who);
    if(k<1)state.operation.held+=Math.max(0,Math.min(a,e.hp)-Math.min(a*k,e.hp));
    a*=k;
  }
  if(magicWard(state))a*=.65;
  a = Math.min(counterDamage(state,e,a,!!info?.hunt), e.hp);
  if(e.boss && sealed(state))a=Math.min(a,Math.max(0,e.hp-1));
  e.hp -= a; if (state.rb?.cast) roleHit(state, data, who, e, a, styleOf);
  if (state.bossReview && state.bossReview.eid === e.eid) state.bossReview.damage += a;
  if (a>0 && src?.kind==='base' && src.speciesId==='wolf' && data.config.gauntlet?.formationBonds!==false) e.wolfHitAt=state.time;
  if (who && who.uid != null) for (const book of [state.dmgWave, state.dmgRun]) { const r = (book[who.uid] ??= { name: who.stats.name, speciesId: who.speciesId, soul: !!who.soul, dmg: 0 }); r.dmg += a; r.name = who.stats.name; }
  if (src) chargeUltG(src, data, 'hit', 1);
  if (e.hp <= 0.001) {
    e.hp = 0; state.kills += 1; state.eSeats[state.eSeats.indexOf(e.eid)] = null;
    if (src) { chargeUltG(src, data, 'kill', 1); if (src.soul) src.soulKills = (src.soulKills ?? 0) + 1; }
    // 반짝이 줍기·곳간 채우기: 그 동물이 쓰러뜨리면 금화
    { const gb = who && who.uid != null && who.stats ? findEffect(who, 'goldBonus') : null; if (gb && !state.duel) { state.gold += gb.amount; state.events.push({ type: 'sig', uid: who.uid, name: `💰 +${gb.amount}`, kind: 'gold' }); } }
    if (e.boss && !e.miniboss && (state.council ? !state.enemies.some(aliveE) : e.id === state.stage.boss) && state.plan?.[state.enc]?.boss &&
        state.lastBossEncounter !== state.enc) {
      // 한 교전에서 부활하거나 같은 보스에 재도전해도 토벌은 한 번만 센다.
      state.lastBossEncounter = state.enc;
      state.bossKilled = true;
      state.bossCount = (state.bossCount ?? 0) + 1;
    }
    relayGainOf(state, data, 'kill');
    state.events.push({ type: 'kill', eid: e.eid, boss: e.boss, by: src?.uid ?? null });
  } else if (quiet && a > 0.5 && state.rng() < 0.15) state.events.push({ type: 'dot', eid: e.eid, dmg: a });
  if (e.hp - hp0 < -1e-9 || blocked > 0) hpNote(state, { side: 'e', id: e.eid, d: e.hp - hp0, kind: info?.kind ?? (quiet ? 'dot' : 'hit'), by: refOf(who), blocked, ...(info?.hunt && {hunt:info.hunt}), ...(info?.weapon && {weapon:true}), eff: info?.eff ?? null, crit: !!info?.crit, big: !!info?.big, cause: info?.cause ?? null, kill: e.hp <= 0 });
  return a;
}

function hurtUnit(state, data, u, amount, src, info = null) {
  if (!aliveU(u)) return 0;
  if (src?.eid!=null) amount=defendLane(state,u,amount)*hantaTaken(state)*hantaCalm(state)*eyeTaken(state,u,src);
  if (state.operation && src?.eid!=null) amount*=incomingFactor(state,u,styleOf);
  if (state.rb && src?.eid != null && !info?.role) amount *= chipOf(state, data);
  if (state.learn) amount *= learnTaken(state, data, styleOf(u) === 'bruiser', src);
  // 역전: 지는 쪽 적의 투지(피해 +), 우리 투지(받는 피해 −), 동물 역전 특성(받는 피해)
  const cb = cbCfg(state);
  if (src && src.eid != null) amount *= (state.form?.adv < 0 ? 1 + (cbForm(state)?.adv ?? 0) / 100 : 1) * (state.routed?.e ? 1 - (state.dataRef?.config?.gauntlet?.rout?.teamDmg ?? 0) / 100 : 1) * (1 + (state.grit?.e ?? 0) / 100) * ((state.eRallyBuff ?? 0) > state.time ? 1 + (cb?.rally?.eDmg ?? 0) / 100 : 1);
  amount *= 1 - ((state.grit?.u ?? 0) > 0 ? (state.duel ? 0 : cb?.grit?.taken ?? 0) * (state.grit.u / (cb?.grit?.uMax || 1)) : 0) / 100;
  { const c = clutchOf(state, u); if (c?.taken) amount *= 1 + c.taken / 100; }
  amount *= raidTakenMult(state, u);   // 레이드 저주
  if (state.duel) amount *= duelHit(state, data, 'e', src && src.eid != null ? src : null, u);
  if (src && src.eid != null && src.companion) amount *= soloMult(state, data, src, state.eBook, src.eid, state.enemies.map((x) => ({ down: !aliveE(x) })));   // 친구 덱 동행도 똑같이
  const lu0 = state.dataRef?.config?.gauntlet?.lineup;
  const taken = (styleOf(u) === 'bruiser' ? -balanceOf(data).tankDefense : 0) + (lu0 && styleOf(u) !== 'bruiser' && colOf(u.seat) === 0 ? lu0.exposed : 0) + (u.mods?.taken ?? 0) + buffSum(state, 'taken') + (state.collapse?.u ? gcfg(data).collapseTaken : 0) + (state.isolated?.u && styleOf(u) === 'bruiser' ? gcfg(data).isolateTaken : 0) + (state.focus === u.uid ? gcfg(data).focusTaken : 0) + (u.suppressed ? gcfg(data).supTaken : 0) + ((u.deepT ?? 0) > state.time ? gcfg(data).deepTaken : 0) + (u.stance === 'tank' ? (isNative(u, 'tank') ? -35 : -25) : 0) + sideGuard(u, data);
  const bigT = bigTaken(state, data, u);
  let a = Math.max(1, amount * Math.max(0.2, 1 + (taken + bigT) / 100) * ((u.shieldT ?? 0) > state.time ? ((u.wallT ?? 0) > state.time ? 0.4 : 0.6) : 1));
  // 한 방 상한(config.solo.hitCap): 적 한 번 공격으로 최대 체력의 hitCap보다 많이 잃지 않음 → 센 적·보스도 한 방에 우리 편을 쓸어버리지 못함
  { const cap = data.config.solo?.on ? data.config.solo.hitCap : null; if (cap && src && src.eid != null) a = Math.min(a, Math.max(1, u.maxHp * cap)); }
  if (info?.keep) a = Math.min(a, Math.max(0, u.hp - u.maxHp * info.keep));   // 큰 공격에 간신히 버팀(roleBeats hold)
  if (state.duel && src && src.eid != null) { const r = ((state.eBook ??= {})[src.eid] ??= { dmg: 0 }); r.dmg += Math.min(a, Math.max(0, u.hp)); }
  // 막은 양 = 보호막(🧿 눌러 막기·응원 보호막 ×0.6)과 '받는 피해 −' 버프(곰 필살기·마법 방패 등)가 없었을 때와의 차이
  const negBuff = state.allyBuffs.reduce((s, b) => s + (b.stat === 'taken' && b.percent < 0 ? b.percent : 0), 0), shOn = (u.shieldT ?? 0) > state.time;
  const amtFull = info?.fullAmount ?? amount;   // 보스 필살기는 🧿 막기가 피해 자체도 줄임(bossSkill.shield) → 그만큼도 '막음'
  const beforeWard = a;
  if (activeJobs(state) && a>0) a=protect(state,u,a,info?.wall,(by,blocked,cause)=>{
    hpNote(state,{side:'u',id:u.uid,d:0,raw:0,kind:'guard',by:refOf(src),blocked,cause,shieldBy:{side:'u',id:by}});
  });
  const full = negBuff < 0 || shOn || amtFull !== amount ? Math.max(1, amtFull * Math.max(0.2, 1 + (taken - negBuff) / 100)) : beforeWard;
  const hp0 = u.hp, lost = Math.min(a, Math.max(0, hp0)), blocked = Math.max(0, Math.min(full, Math.max(0, hp0)) - Math.min(hp0,beforeWard));
  state.lastLost = lost;
  hpNote(state, { side: 'u', id: u.uid, d: -lost, kind: info?.kind ?? 'hit', by: refOf(src), blocked, eff: info?.eff ?? null, crit: !!info?.crit, big: !!info?.big, cause: info?.cause ?? null, shieldBy: shOn ? u.shieldBy ?? null : wardBy(state), kill: hp0 - a <= 0, raw: a });
  u.hp -= a;
  if (a>0) u.lastHitAt=state.time;
  chargeUltG(u, data, 'hurt', (a / u.maxHp) * 100);
  if (u.hp <= 0 && !state.phoenixUsed && state.dataRef && eco(state, state.dataRef, 'phoenix')) { state.phoenixUsed = true; u.hp = 0; setHp(state, u, u.maxHp * 0.3, 'revive', u, 'phoenix'); state.events.push({ type: 'phoenix', uid: u.uid }); say(state, `${u.stats.name} 불사조 깃털로 일어남!`); return a; }
  if (u.hp <= 0) { u.hp = 0; u.down = true; u.downAt = state.time; state.downs += 1; state.firstDown ??= styleOf(u); state.events.push({ type: 'down', uid: u.uid }); say(state, `${u.stats.name} 쓰러짐`); if (u.kind === 'weak') slimeLastPiece(state, data, u, slimeSplit(state, data, u)); }
  return a;
}

/** 상성 배수: 속성(×1.5/×0.6) × 먹이사슬(×1.3/×0.8). tag는 화면 글자용. */
function matchK(state, data, u, e) {
  const m = mcfg(data);
  const em = elemMult(u.stats.element, e.element, m);
  const fc = huntMatch(u, e.id, data, huntMode(state));
  // 천적은 피해 숫자 옆에 표시한다. 타격 유형과 속성 판정은 유지한다.
  const hm = hitMult(u.hits ?? hitsOf(u, data), e.body ?? bodyOf(data, e.id), data);
  const tag = fc.hunt ? 'prey' : hm.tag ?? (fc.tag === 'prey' ? 'prey' : em > 1 ? 'strong' : em < 1 ? 'weak' : fc.tag);
  if (hm.mult > 1 || em > 1 || fc.tag === 'prey') state.matchHits = (state.matchHits ?? 0) + 1;
  return { mult: em * fc.mult * hm.mult, tag, hit: hm.hit, hunt:fc.hunt };
}

/** 등 뒤 공격(2026-11-27 사용자 "뒤에서 공격하면 멘트와 이펙트와 추가 데미지"): 근접으로
 *  ① 적진 깊이 뛰어든 녀석(자기가 노린 상대만 보고 있음)을 다른 쪽이 침  ② 뛰어든 녀석이 상대 앞줄(1열)을 뒤에서 침 */
function isBackstab(state, atk, atkTarget, tgt, tgtTarget, melee) {
  if (!melee) return false;
  const now = state.time;
  return ((tgt.deepT ?? 0) > now && tgtTarget !== atk) || ((atk.deepT ?? 0) > now && atkTarget !== tgt && colOf(tgt.seat) === 0);
}

/** 우리 동물의 한 번. relay = 이어치기로 부름({ t: 노리는 적, k: 위력 배수 }): 제 차례와 따로 덤으로 치고, 다 식은 스킬이 있으면 그 스킬을, 없으면 속성 스킬을 씀 */
function unitAct(state, data, u, g, relay = null) {
  const cfg = data.config, mine = u.gauge;
  const wanted=relay && (!relay.t.flying || reachesAir(u)) ? relay.t : pickUnitTarget(state,u);
  const t=relay ? wanted : strikeTarget(state,u,wanted,state.enemies.filter(e=>aliveE(e)&&!isAway(e)),u.diveMark?.eid===wanted?.eid||state.cmd?.eid===wanted?.eid);
  if (!t) return null;
  u.gauge = 0;
  if (!relay && u.kind === 'weak' && slimeSwallow(state, data, u, t)) return;   // 꿀꺽: 약해진 적을 통째로 삼킴(보스 빼고)
  strikeWard(state,u);
  let move = relay ? (u.stats.element && cfg.elements?.defs?.[u.stats.element] ? 'el' : 'a2') : pickMoveG(state, u, t, cfg);
  // 하이브리드: every번째 공격은 곁일 차례 — 다른 부모의 기술을 쓰고 그 부모의 일을 함
  const H = isHybrid(u) ? hyOf(data) : null, duty = H ? dutyOf(u, u.stance ?? nativeStance(u)) : null, BT = beatOf(data), sideNow = !relay && !!duty && (BT.on ? (move === 'a2' || move === 'el') && (u.hyN = (u.hyN ?? 0) + 1) % 2 === 1 : move !== 'ult' && sideTurn(u, H));   // 박자가 켜져 있으면 센 공격 차례를 두 부모가 번갈아
  if (sideNow) move = 'a2';
  // 스킬셋(2026-12-30): 센 차례에 다 식은 스킬이 있으면 강타·속성 스킬 대신 그것을 씀(하이브리드는 이번 차례 부모 것부터)
  const kit = BT.on ? fightKit(state, data, u) : null, KH = kit ? kitHands(state, data, u) : null;
  const ks = kit && (move === 'a2' || move === 'el') ? pickKit(state, u, kit, { part: duty && !relay ? (sideNow ? duty.sidePart : duty.mainPart) : null, hurt: fighters(state).some((x) => x.hp / x.maxHp < 0.82) }) : null;
  if (ks) move = 'kit';
  if (!relay) countBeat(u, ks ? 'skill' : move);
  const part = duty ? (sideNow ? duty.sidePart : duty.mainPart) : null, sideJob = sideNow ? duty.side : null;
  const melee = u.stats.range <= 1;
  const st = styleOf(u);
  let mult = melee && st !== 'skirm' && colOf(u.seat) === 2 ? g.backMelee : !melee && isFront(u.seat) ? g.frontRanged : 1;
  if (u.suppressed) mult *= 1 - g.supDmg / 100;
  mult *= 1 + buffSum(state, 'dmg') / 100;
  if (u.stance === 'deal') mult *= isNative(u, 'deal') ? 1.35 : 1.25;
  if (t.curseLeft > 0) mult *= 1.2;
  // 역할별 화력(2026-12-13 "서포터는 약한 원거리 공격과 버프·회복에 집중, 원거리 딜러 공격력은 줄여"): 응원꾼 ×supportDmg, 원거리 딜러 ×rangedDmg
  if (st === 'support') mult *= sideJob === 'deal' ? 1 : g.supportDmg ?? 0.6;
  else if (st === 'ranged' && !melee) mult *= g.rangedDmg ?? 0.8;
  // 선봉(2026-12-04 노림수 자리): 1열에 선 근접 딜러는 교전 첫 공격이 셈(어린진 끝 = 1열 가운데면 더) — 대신 많이 맞음(lineup.exposed)
  if (!relay && u.vanguard && !u.vanguardUsed) { u.vanguardUsed = true; const lu = g.lineup ?? {}; const tip = u.seat === 1 && state.form?.u === 'eo'; mult *= 1 + ((tip ? lu.vanguardTip : lu.vanguard) ?? 0) / 100; state.events.push({ type: 'vanguard', uid: u.uid, eid: t.eid, tip }); dstat(state, 'vanguard'); }
  const pay = u.payTo === t.eid; u.payTo = null; if (pay) mult *= 1 + guardCfg(data).pay / 100;      // 지켜 준 보답(서로 지키기)
  mult = Math.min(mult, g.multCap ?? 1.85);   // 배수 쌓임 한도(자세·버프·저주·선봉이 겹쳐도 1.85배까지 — 피해 부풀기 막기)
  const base = hitDamage(state, u, t) * mult * (sideJob === 'deal' && !ks ? H.deal : 1) * powOf(BT, ultTier(u), move) * (kit ? kitPower(state, data, u, t, kit, KH) : 1) * (relay?.k ?? 1);   // 곁일 때리기: 센 한 방 · 스킬셋 패시브
  // 같은 적을 이어서 치면 쌓임(까마귀 '쪼고 또 쪼기' — hitDamage가 sameTargetN을 읽음)
  u.sameTargetN = u.lastTargetEid === t.eid ? (u.sameTargetN ?? 0) + 1 : 0; u.lastTargetEid = t.eid;
  const hits = [];
  let name = null, big = false, el = null, ultAfter = null, result = null, area = null, cast = null;
  const row = (e) => state.enemies.filter((x) => aliveE(x) && colOf(x.seat) === colOf(e.seat));
  if (move === 'a1') {
    hits.push([t, base]);
    const radius = u.mods?.flags?.aoeSet;
    if (radius && g.formationBonds!==false) {
      for (const e of state.enemies) if (e!==t && aliveE(e) && tileDistance(t.seat,e.seat)<=radius) hits.push([e,base]);
    }
    const ms = u.stats.effects.find((x) => x.type === 'multiShot');
    if (ms) for (const o of state.enemies.filter((x) => aliveE(x) && !hits.some(([e])=>x===e)).slice(0, ms.count - 1)) hits.push([o, base * 0.7]);
  } else if (move === 'a2') {
    const a2 = a2Of(u, cfg, part); name = a2.name;
    if (a2.aoe) {
      const targets = row(t);
      area = attackArea('column', targets);
      for (const o of targets) hits.push([o, base * a2.mult * (o === t ? 1 : 0.6)]);
    }
    else for (let i = 0; i < (a2.hits ?? 1); i++) hits.push([t, base * a2.mult]);
    if (a2.stun) t.stunLeft = Math.max(t.stunLeft ?? 0, a2.stun);
    if (a2.push) t.gauge = Math.max(0, t.gauge - a2.push);
    if (a2.healAlly) { const al = lowest(fighters(state)); aid(state, 'heal', u, al, { amt: healA(state, al, al.maxHp * a2.healAlly / 100, u, a2.name) }); }
    // 종 특기 덤(2026-11-29): 독 · 약점 표시 · 느려짐 · 모두 북돋움
    if (a2.poison) { t.poisonDps = Math.max(t.poisonLeft > 0 ? t.poisonDps : 0, (base * a2.mult * a2.poison) / 100 / 3); t.poisonLeft = 3; t.poisonBy = u.uid; }
    if (a2.mark) { t.markPct = Math.max(t.markPct ?? 0, a2.mark.percent); t.markLeft = a2.mark.dur; }
    if (a2.slow) { t.slowPct = Math.max(t.slowLeft > 0 ? t.slowPct : 0, a2.slow.percent); t.slowLeft = a2.slow.dur; }
    if (a2.buff) { state.allyBuffs.push({ stat: a2.buff.stat, percent: a2.buff.percent, left: a2.buff.dur, by: u.uid }); noteStatus(state, 'buff', u, fighters(state), a2.buff.stat === 'dmg' ? 'atk' : 'haste', a2.name, a2.buff.dur); }
  } else if (move === 'el') {
    el = u.stats.element; const def = cfg.elements.defs[el] ?? {}; name = `${def.icon ?? ''} ${def.skill ?? `${def.name ?? ''} 공격`}`.trim(); big = true;
    u.elCd = cfg.moves.rules.el.cooldown;
    hits.push([t, base * (cfg.moves.el?.mult ?? 1)]);
    if (el === 'fire') { t.burnDps = base * (def.burnPct ?? 19) / 100; t.burnLeft = def.dur ?? 3; t.burnBy = u.uid; }
    if (el === 'water') { t.slowPct = def.slow ?? 30; t.slowLeft = def.dur ?? 2; for (const o of row(t)) if (o !== t) hits.push([o, base * (def.splashPct ?? 40) / 100]); }
    if (el === 'wind') for (const o of row(t)) o.gauge = Math.max(0, o.gauge - (def.push ?? 0.45));
    if (el === 'earth') for (const o of row(t)) o.stunLeft = Math.max(o.stunLeft ?? 0, def.stun ?? 0.6);
    if (el === 'thunder') for (const o of state.enemies.filter((x) => aliveE(x) && x !== t).slice(0, def.chain ?? 2)) hits.push([o, base * (def.chainPct ?? 55) / 100]);
    if (el === 'moon') { t.curseLeft = def.dur ?? 3; }
    if (el === 'grass') t.stunLeft = Math.max(t.stunLeft ?? 0, def.root ?? 0.8);
    if (el === 'light') hits[0][1] *= 1.3;
    if (['water', 'wind', 'earth'].includes(el)) area = attackArea('column', row(t));
    if (el === 'thunder') area = attackArea('chain', hits.map(([e]) => e));
  } else if (move === 'kit') {
    big = true; state.kitNow = true;      // 이 사이에 생긴 도움은 스킬 장면이 보여 줌(aid에 kit 표시)
    try { cast = castKit(state, data, u, t, kit, ks, base, KH); } finally { state.kitNow = false; } restKit(state, data, u, ks); name = cast.name;
    hits.push(...cast.hits);
    dstat(state, 'kit');
  } else if (move === 'ult') {
    big = true; u.ultGauge = 0;
    if (isHybrid(u)) { u.ultLast = planUlt(state, data, u); u.ultPick = null; if ((u.ultUsed ?? 0) % 2 === 0) u.ultGauge = ultNeed(state, u, data) * (kit?.both ? kitCfg(data).trueCarry : hyOf(data).carry); }
    u.ultUsed = (u.ultUsed ?? 0) + 1; u.ultGo = false; u.ultReadyAt = null;
    const uM = BT.on ? BT.ultMulti : 1; u.lastUltBase = base * uM;
    const pw = (AU(data).on ? AU(data).pow?.[ultTier(u)] ?? 1 : 1) * (kit ? kitCfg(data).ult[kit.ult - 1] ?? 1 : 1);   // 필살기 등급(Ⅰ Ⅱ Ⅲ)
    const gU = pw === 1 ? g : { ...g, ultDmg: g.ultDmg * pw, ultPow: (g.ultPow ?? 1) * pw };
    const before = beforeUlt(state);
    const sk = teamUlt(state, data, u, t, gU);
    tankUltimate(state,u,st);
    result = ultEffects(state, before, sk.fx);
    name = sk.name;
    const shape = { beam: 'lane', whirl: 'all', thunder: 'chain' }[sk.fx?.kind];
    if (shape) area = attackArea(shape, sk.hits.map(([e]) => e));
    hits.push([t, base * (BT.on ? (BT.ult[ultTier(u)] ?? 1) * Math.max(sk.dmgMul, BT.ultHelp) : gU.ultDmg * sk.dmgMul)]);
    ultAfter = sk.after;   // 날려 보내기는 피해를 준 다음에 적용(맞는 순간엔 그 자리에 있어야 함)
    for (const [e2, m2] of sk.hits) hits.push([e2, base * uM * m2]);   // 딜러 필살기: 연속 베기·낙뢰·광선·회오리 피해
    state.events.push({ type: 'ultFx', uid: u.uid, kind: sk.kind, name: sk.name, desc: sk.desc, fx: sk.fx });
  }
  // 기본기 상태 효과(독·둔화·밀치기·묶기)
  for (const fx of u.stats.effects) {
    // 독: 정해진 양과 '때린 피해의 pct%를 duration초에 나눠' 가운데 큰 쪽(자랄수록 독도 세짐). 독 피해는 그 동물 몫
    if (fx.type === 'poison') { t.poisonDps = Math.max(t.poisonLeft > 0 ? t.poisonDps : 0, fx.dps * (cfg.tempo?.unitDamage ?? 1) * balanceOf(data).fixedSkill, (base * (fx.pct ?? 0)) / 100 / fx.duration); t.poisonLeft = fx.duration; t.poisonBy = u.uid; }
    if (fx.type === 'slow') { t.slowPct = Math.max(t.slowLeft > 0 ? t.slowPct : 0, fx.percent); t.slowLeft = fx.duration; }
    if (fx.type === 'knockback') { u.kbN = (u.kbN ?? 0) + 1; if (u.kbN % (fx.every ?? 4) === 0) { t.gauge = Math.max(0, t.gauge - 0.5); const kst = fx.stun || (findEffect(u, 'knockbackStun')?.stun ?? 0); state.events.push({ type: 'sig', uid: u.uid, name: kst ? '쿵! 기절' : '밀쳐냄', eids: [t.eid], kind: 'push' }); if (kst) t.stunLeft = Math.max(t.stunLeft ?? 0, kst); } }
    if (fx.type === 'hold' && (u.skillT.hold ?? 0) <= state.time) {
      u.skillT.hold = state.time + fx.cooldown;
      for (const o of frontTargets(state.enemies.filter(aliveE)).slice(0, fx.count)) if (!o.boss) o.stunLeft = Math.max(o.stunLeft ?? 0, fx.duration * 0.5);
      state.events.push({ type: 'skill', uid: u.uid, name: '막아서기' });
    }
  }
  // 우리 돌파: 적 후열을 노렸을 때 적 브루저가 막을 수 있음(무리 성향에 따라, 넋 없음). 막으면 그 브루저가 맞고 힘싸움을 우리가 밀어붙임
  const dived = !relay && u.diveMark?.eid === t.eid; if (!relay) u.diveMark = null;
  // 예고 없이 돌아 들어감(지휘로 뒷줄을 찍었을 때 등, 2026-12-12): 근접 딜러가 탱커 줄 뒤를 치러 가면 똑같이 막힐 수 있음(급소 보너스는 없음)
  const sneak = !relay && !dived && melee && st === 'skirm' && !((t.deepT ?? 0) > state.time) && !t.advance && state.enemies.some((x) => aliveE(x) && x.style === 'bruiser' && x !== t);
  if ((dived || sneak) && (t.style === 'ranged' || t.style === 'support')) {
    // 빈 라인(2026-11-27): 적이 비워 둔 라인으로 파고들면 막기·낚아채기를 반쯤 피하지만, 옆 라인 적에게 옆구리를 맞음(매복)
    const lg = gcfg(data).lineup ?? {}, openE = emptyLanes(state, 'e').has(lane(state,u));
    if (openE) { flankHit(state, data, 'e', u, lane(state,u)); if (!aliveU(u)) return; }
    if (openE && state.rng() < (lg.openRun ?? 0)) { state.events.push({ type: 'openRun', side: 'u', uid: u.uid }); }
    else {
    // 스킬셋의 스킬로 뛰어들면 낚이거나 막히지 않음(이미 여러 적에게 걸린 효과가 있어서)
    // 위험 부담 ①: 적 잡아채는 녀석(좀비·해골 손)이 있으면 낚아채여 기절 + 붙잡힘
    const ec = ks ? null : state.enemies.find((x) => aliveE(x) && clearLine(state,x,u) && g.eCatchers[x.like ?? x.id] && !(x.stunLeft > 0) && state.time - (x.snatchAt ?? -99) >= g.snatchCd && x !== t);
    if (ec && state.rng() < g.eSnatchChance) { snatchE(state, data, ec, u, g.eCatchers[ec.like ?? ec.id]); return; }
    const eg = ks ? null : state.enemies.find((x) => aliveE(x) && contact(state,x,t,162) && clearLine(state,u,x) && x.style === 'bruiser' && !(x.stunLeft > 0) && (x.protectAt ?? -99) + g.protectCd <= state.time && (g.enemyGuards.includes(x.like ?? x.id) ? state.rng() < 0.7 : state.rng() < (state.temper?.guard ?? 0.3)));
    const mv = diveMove(u, g), sk = eg ? stopKind(state, mv, g) : null;
    if (eg && sk) {
      eg.protectAt = state.time;
      const a = hurtEnemy(state, data, eg, hits[0][1] * g.guardTaken * (sk === 'block' ? 1 : 0.5), u, false, { cause: 'eguard' });
      const c = clashOfE(state, eg.eid); if (c) c.push = Math.min(0.95, c.push + g.guardFreePush);
      // 다리걸기·발목잡기: 뛰어든 딜러가 넘어지거나 끌려 떨어짐(잠깐 기절 + 조금 다침)
      let fallDmg = 0;
      if (sk !== 'block') { u.stunLeft = Math.max(u.stunLeft ?? 0, g.tripStun); u.gauge = 0; hurtUnit(state, data, u, u.maxHp * g.tripHurt, eg, { cause: 'trip' }); fallDmg = Math.round(state.lastLost); }
      dstat(state, 'eGuard'); state.events.push({ type: 'eguard', eid: eg.eid, for: t.eid, uid: u.uid, dmg: Math.round(a), kind: sk, mv, fallDmg });
      state.events.push({ type: 'act', side: 'u', uid: u.uid, eid: eg.eid, move, name, big, el, melee, style: st, hits: [{ eid: eg.eid, dmg: Math.round(a) }], ...(result && {ultEffects:result}) });
      return;
    }
    }
    if (dived) {
    // 뚫었다: 급소 공격(피해 ↑) + 잠깐 기절(응원·사격이 멈춤)
    for (const h of hits) if (h[0] === t) h[1] *= g.diveBonus * (1 + (eco(state, data, 'diveBonus') ?? 0) / 100);
    t.stunLeft = Math.max(t.stunLeft ?? 0, g.diveStun); t.gauge = 0;
    // 위험 부담 ②: 뚫고 들어간 딜러는 잠깐 적진 깊숙이(집중 공격, 받는 피해 +)
    u.deepT = state.time + g.deepT; u.deepEid = t.eid;
    dstat(state, 'uBreach'); state.events.push({ type: 'breach', side: 'u', uid: u.uid, eid: t.eid, deep: true, mv: diveMove(u, g) });
    }
  }
  // 적 돌격대도 요리조리: 맞붙지 않았으면 평타를 가끔 피함
  if ((move === 'a1' || move === 'a2') && t.style === 'skirm' && !clashOfE(state, t.eid) && state.rng() < g.dodge) {
    for (const h of hits) if (h[0] === t) h[1] = 0;
    state.events.push({ type: 'edodge', eid: t.eid, uid: u.uid });
  }
  const back = aliveE(t) && isBackstab(state, u, u.deepEid != null ? findE(state, u.deepEid) : null, t, t.deepUid != null ? findU(state, t.deepUid) : null, melee);
  if (back) { for (const h of hits) if (h[0] === t) h[1] *= g.backstab ?? 1.3; dstat(state, 'uBackstab'); }
  // 2열 빈틈 찌르기(2026-12-05): 2열이 비틀거리는 적을 치면 치명타 — 발톱·이빨·침은 ×1.3, 나머지 ×1.15
  let gap = false;
  if (colOf(u.seat) === 1 && aliveE(t) && (t.stunLeft ?? 0) > 0) { const sharp = (u.hits ?? hitsOf(u, data)).some((h) => h === 'claw' || h === 'fang' || h === 'sting'); for (const h of hits) if (h[0] === t) h[1] *= sharp ? (g.lineGimmick?.gapSharp ?? 1.3) : (g.lineGimmick?.gap ?? 1.15); gap = true; dstat(state, 'gapHit'); }
  const aw = (u.awake?.dmg ?? 1) * (rule(state, 'myth') ? (u.kind === 'chimera' || u.stage === 'spirit' ? 1.4 : 0.85) : 1) * (rule(state, 'glass') ? 1.5 : 1);
  const direct = move==='ult' && u.kind==='chimera' ? [] : null;
  let weapon = null;
  if (activeJobs(state) && !relay && u.kind!=='weak' && move!=='ult' && move!=='kit' &&
      (sideJob === 'deal' || (!sideJob && (st==='skirm' || st==='ranged')))) {
    const main = hits.find(([e,a])=>a>0 && aliveE(e) && !isAway(e) && clearLine(state,u,e,lob(u)));
    if (main) {
      const [first] = main;
      const w = weight(cadence(u,st));
      for (const hit of hits) hit[1]*=w;
      const {key,k,extra,proc}=weaponHit(state,u,first,main[1],()=>state.enemies.filter(e=>
        aliveE(e) && !isAway(e) && (!e.flying || reachesAir(u)) && !hits.some(([x])=>x===e)
        && tileDistance(e.seat,first.seat)<=2 && clearLine(state,u,e,lob(u)))
        .sort((x,y)=>tileDistance(x.seat,first.seat)-tileDistance(y.seat,first.seat)),aw);
      main[1]*=k;
      hits.push(...extra);
      weapon={key,proc,eid:first.eid};
    }
  }
  const dealt = hits.filter(([e, a]) => a > 0 && (move==='ult'||move==='kit'||clearLine(state,u,e,lob(u)))).map(([e, a]) => {
    const k=matchK(state,data,u,e), power=a*k.mult*aw;
    const dmg=hurtEnemy(state,data,e,power,u,false,{eff:k.tag,hunt:k.hunt,weapon:weapon?.eid===e.eid,crit:(back || dived || gap) && e===t,big,cause:name ?? move});
    if(dmg>0)direct?.push([e,power]);
    return {eid:e.eid,dmg:Math.round(dmg),eff:k.tag,hit:k.hit,hunt:k.hunt,gap:gap && e===t};
  });
  const echo=direct && slimeEcho(state,data,u,name,direct);
  if (ultAfter) {
    const start=state.events.length;
    ultAfter();
    const launched=state.events.slice(start).filter(e=>e.type==='ultAway').length;
    if(launched)result.unshift({kind:'launch',n:launched});
  }
  if (cast?.after) cast.after(dealt);
  // 사냥 신호(늑대): 맞은 적은 잠깐 모두에게 더 아프게 맞음
  { const mk = findEffect(u, 'mark'); if (mk) for (const h of dealt) { const e = findE(state, h.eid); if (e && aliveE(e) && h.dmg > 0) { if (!(e.markLeft > 0)) state.events.push({ type: 'sig', uid: u.uid, name: '사냥 신호', eids: [e.eid], kind: 'mark' }); e.markPct = Math.max(e.markPct ?? 0, mk.percent); e.markLeft = mk.dur; } } }
  // 가시 정예: 근접으로 때리면 20%를 되돌려 받음
  if (melee) for (const h of dealt) { const e = findE(state, h.eid); if (e?.elite === 'thorns' && h.dmg > 0) { hurtUnit(state, data, u, h.dmg * 0.2, e, { kind: 'reflect', cause: 'thorns' }); state.events.push({ type: 'thorns', uid: u.uid, eid: e.eid }); } }
  // 거들기: 힘겨루기 중인 적을 다른 동물이 때리면 우리 브루저 쪽으로 기움
  if (st !== 'bruiser') for (const h of dealt) assist(state, 'e', h.eid, g.assistPush * (big ? 2 : 1));
  // 응원: 응원 동물은 칠 때마다 가장 밀리는 브루저를 북돋움(체력 조금 + 힘겨루기 쪽으로)
  let cheer = null;
  if (st === 'support' && tacticOf(u, g) === 'back') {
    // 응원 '뒤': 노려지는(돌파 예고된) 후열 → 없으면 가장 약한 후열에 보호막(2초, 받는 피해 −40%)
    const marked = state.enemies.filter((e) => e.diveMark?.uid).map((e) => findU(state, e.diveMark.uid)).filter(aliveU);
    const to = marked[0] ?? lowest(fighters(state).filter(isBack).length ? fighters(state).filter(isBack) : fighters(state));
    if (to) { to.shieldT = Math.max(to.shieldT??0,state.time+2); to.shieldBy = refOf(u); noteStatus(state, 'buff', u, [to], 'shield', 'cheerShield', 2, true); cheer = to.uid; state.events.push({ type: 'cheer', uid: u.uid, to: to.uid, shield: true }); aid(state, 'shield', u, to, { dur: 2 }); }
  } else if (st === 'support' || sideJob === 'support') {
    const patient=lanePatient(state,u,fighters(state));
    const c = patient ? clashOfU(state,patient.uid) : [...(state.clashes ?? [])].sort((a, b) => a.push - b.push)[0];
    const lead = patient ?? (c ? findU(state,c.uid) : lowest(fighters(state)));
    const to = activeJobs(state) && (!lead || lead.hp>=lead.maxHp || !clearLine(state,u,lead))
      ? lowest(fighters(state).filter(x=>x.hp<x.maxHp && clearLine(state,u,x))) ?? lead : lead;
    if (to && aliveU(to) && clearLine(state,u,to)) {
      const sk = sideJob === 'support' ? (g.cheerNative ?? 1.7) * H.cheer : u.stance === 'support' ? (isNative(u, 'support') ? (g.stanceRole === false ? 2.5 : g.cheerNative ?? 1.7) : 2) : 1;
      // 응원은 여럿이 겹치면 덜 듦(1/√응원 수): 응원만 잔뜩은 약함
      const nSup = fighters(state).filter((x) => styleOf(x) === 'support').length;
      const cp = 1 + (eco(state, data, 'cheerPlus') ?? 0) / 100;   // 특성 '큰 목청'
      const hb = cp * (u.kind === 'base' && u.build ? BUILDS[u.build]?.heal ?? 1 : 1) * (tuneOf(u, g)?.heal ?? 1) / Math.sqrt(Math.max(1, nSup));
      const rate = g.cheerHeal*sk*hb*songOf(state,data)/100;
      const amt = activeJobs(state) && u.kind!=='weak'
        ? supportCast(state,u,to,rate*.63,roleView(state,data,g))
        : healA(state,to,to.maxHp*rate,u,'cheer');
      if (c) { c.push = Math.min(0.95, c.push + g.cheerPush * cp * sk * (tuneOf(u, g)?.push ?? 1) / Math.sqrt(Math.max(1, nSup))); helped(state, u.uid, to.maxHp * 0.012 * sk); }   // 힘싸움 밀어주기도 도운 양
      cheer = to.uid;
      state.events.push({ type: 'cheer', uid: u.uid, to: to.uid, heal: amt, push: !!c, ...(sideJob && { side: true }) });
    }
    // 정신 차려!(이상 해제): 기절한 친구 하나를 깨움(응원 동물마다 cleanseCd초에 한 번)
    if (state.time - (u.cleanseAt ?? -99) >= Math.max(2, (g.cleanseCd ?? 6) - (eco(state, data, 'cleanseCut') ?? 0))) {
      // 기절만 풂(낚아채여 함께 걸린 붙잡힘도). 탱커에게 붙잡힌 것(자리 싸움)은 규칙이 매번 다시 정하므로 건드리지 않음
      const sick = fighters(state).find((x) => x !== u && (x.stunLeft ?? 0) > 0.3);
      if (sick) { const snatched = (sick.pinUntil ?? 0) > state.time; sick.stunLeft = 0; if (snatched) { sick.pinnedBy = null; sick.pinUntil = 0; } u.cleanseAt = state.time; dstat(state, 'cleanse'); aid(state, 'cleanse', u, sick, { what: snatched ? ['stun', 'pin'] : ['stun'] }); }
    }
  }
  const links = dealt.some(h => h.eid === t.eid && h.dmg > 0)
    ? triggerLinks(state, u, t, mate => chargeUltG(mate, data, 'hit'), cfg.spells?.max ?? 100) : [];
  if (relay) u.gauge = mine;
  if (ks) say(state, `${u.stats.name} · ${name}`);
  state.events.push({ type: 'act', side: 'u', uid: u.uid, eid: t.eid, move: ks ? 'skill' : move, name, big, el, melee, style: st, cheer, ...(weapon && {weapon}), hits: ks ? sumHits(dealt) : dealt, back, area, links, ...(ks && { kit: { sp: ks.sp, slot: ks.slot, rank: ks.rank, fuse: ks.fuse?.map((f) => f.sp) ?? null, eids: cast.eids, uids: cast.uids } }), ...(sideNow && { hy: { job: sideJob, part } }), ...(result && {ultEffects:result}), ...(echo && {echo}), ...(pay && {pay}), ...(relay && { relay: true }) });
  const tot = dealt.reduce((s, h) => s + h.dmg, 0);
  { const ls = eco(state, data, 'lifesteal') ?? 0; if (ls && st === 'skirm' && tot > 0) setHp(state, u, Math.min(u.maxHp, u.hp + tot * ls / 100 * fieldHeal(state,u)), 'drain', t, 'lifesteal'); }
  if (name || big) say(state, `${u.stats.name} · ${name ?? '공격'} → ${t.name} ${tot}`);
  return { t, base, dmg: tot };
}

/** 보스 기본 공격(2026-12-25): 단일·범위 기술을 번갈아 씀. 맞는 규칙(막아서기·피하기·상성)은 단일 공격과 같고, 범위는 둘레 친구에게 나눠 줌 */
function enemyAct(state, data, e, g) {
  if (e.charmLeft>0) return enemyActOne(state,data,e,g);
  const target=strikeTarget(state,e,pickEnemyTarget(state,e,g),fighters(state),!!(e.chase?.result||e.diveMark?.uid||e.raidFor!=null));
  if (!target) return;
  const mv = e.boss ? nextBossMove(data, e) : null, raid = e.raidFor === target.uid; e.raidFor = null;
  const hero = mv?.area ? null : coverFor(state, data, e, target, guardView(state, g), raid), one = (wall) => (hero ? coverHit(state, data, e, g, target, hero, raid) : repayTank(state, data, e, g, target) || enemyActOne(state, data, e, g, target, wall));
  if (!mv) {
    const B = beatOf(data); if (!B.on || e.boss) return one();
    // 졸개도 툭, 툭, 쾅: 셋째 공격은 강타(평타를 그만큼 낮춰 넣는 피해의 합은 같음)
    e.beatN = (e.beatN ?? (e.eid ?? 0) % 3) + 1; const heavy = e.beatN % 3 === 0, k0 = state.events.length;
    e.mvK = (heavy ? B.foe.heavy : B.foe.basic) * (raid ? guardCfg(data).raid.power : 1);      // 콕 집어 노린 한 방은 더 아픔
    try { one(); } finally { e.mvK = 1; }
    if (heavy) for (const x of state.events.slice(k0)) if (x?.type === 'act' && x.side === 'e' && x.eid === e.eid) x.heavy = true;
    return;
  }
  const n0 = state.events.length;
  const wall = mv.area ? coverArea(state,fighters(state),styleOf) : null;
  e.mvK = mv.dmg ?? 1;
  try { one(wall); } finally { e.mvK = 1; }
  const ev = state.events.slice(n0).find((x) => x?.type === 'act' && x.side === 'e' && x.eid === e.eid);
  if (!ev) return;
  ev.bm = mv.id; ev.bmName = mv.name;
  const main = findU(state, ev.uid);
  if (mv.stun && main && aliveU(main) && ev.dmg > 0 && !((main.shieldT ?? 0) > state.time)) main.stunLeft = Math.max(main.stunLeft ?? 0, mv.stun);
  if (!mv.area) return;
  ev.splash = [];
  const m = mcfg(data);
  for (const { u, k } of splashOf(mv, main, fighters(state), u=>lane(state,u))) {
    if(mv.area!=='all'&&!clearLine(state,e,u)) continue;
    hurtUnit(state, data, u, e.attack * k * elemMult(e.element, u.stats.element, m, m.eStrong, m.eWeak), e, { big: true, wall, cause: mv.name });
    ev.splash.push({ uid: u.uid, dmg: Math.round(state.lastLost ?? 0) });
  }
  dstat(state, 'bossArea');
}
/** 대신 맞기(서로 지키기): 탱커 u가 t 앞으로 뛰어들어 막음 → 온 적은 튕기고 다음 한 방은 탱커에게, t는 바로 되갚을 채비 */
function coverHit(state, data, e, g, t, u, raid) {
  const B = guardCfg(data), m = mcfg(data), c = clashOfU(state, u.uid), close = t.hp / t.maxHp < B.close || t.hp <= e.attack * (e.mvK ?? 1) * 1.1;
  if (c) partClash(state, c, B.clash.part, 'cover');
  e.gauge = 0; u.coverAt = state.time; u.advance = false; u.pinnedBy = null; stepBefore(state, u, t, e);
  hurtUnit(state, data, u, e.attack * (e.mvK ?? 1) * (e.style === 'support' ? 0.6 : 1) * (e.suppressed ? 1 - g.supDmg / 100 : 1) * elemMult(e.element, u.stats.element, m, m.eStrong, m.eWeak) * B.taken, e, { big: true, cause: 'cover' });
  const dmg = Math.round(state.lastLost ?? 0);
  if (!e.ranged && aliveE(e)) e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? B.bossBounce : B.bounce);
  if (state.teamwork && aliveE(e) && !e.boss && !g.phasers.includes(e.like ?? e.id)) e.chase = { uid: u.uid, victim: t.uid, at: state.time - 1, until: state.time + B.hold, result: 'success' };
  t.guarded = (t.guarded ?? 0) + 1; t.payTo = e.eid; t.payUntil = state.time + 4; t.gauge = Math.min(1, (t.gauge ?? 0) + B.payGauge); state.bg.saved++;
  dstat(state, 'cover'); say(state, `${u.stats.name} → ${t.stats.name} 지킴!`);
  state.events.push({ type: 'act', side: 'e', eid: e.eid, uid: u.uid, dmg, melee: !e.ranged, boss: e.boss, clash: false, style: e.style, cover: t.uid, raid, close });
}
/** 이번엔 내가(서로 지키기): 지친 탱커를 때리려는 적을, 지켜진 적 있는 딜러가 달려들어 떼어 냄 */
function repayTank(state, data, e, g, t) {
  const R = guardCfg(data).repay; if (!state.bg || e.boss || styleOf(t) !== 'bruiser' || t.hp / t.maxHp > R.hp || (e.charmLeft ?? 0) > 0) return false;
  const u = fighters(state).find((x) => x !== t && x.guarded > 0 && ['skirm', 'ranged'].includes(styleOf(x)) && !(x.stunLeft > 0) && !(siegeOn(state) && sneaking(state, x)) && state.time - (x.repayAt ?? -99) >= R.cd && canStrike(state, x, e) && (!e.flying || x.stats.canHitFlying || x.stats.range > 1));
  if (!u || state.rng() >= R.chance) return false;
  u.repayAt = state.time; u.gauge = 0; const hit = hurtEnemy(state, data, e, effDamage(u) * R.dmg, u, false, { big: true, cause: 'repay' });
  if (aliveE(e)) { e.stunLeft = Math.max(e.stunLeft ?? 0, R.stun); e.gauge = 0; e.chase = null; }
  dstat(state, 'repay'); state.events.push({ type: 'peel', uid: u.uid, for: t.uid, eid: e.eid, dmg: Math.round(hit), hurt: 0, repay: true, melee: u.stats.range <= 1 }); say(state, `${u.stats.name} → ${t.stats.name} 도움!`);
  return true;
}
function enemyActOne(state, data, e, g, t, wall = null) {
  // 홀림(여우 '홀리기'): 이번 한 번은 제 편을 침(없으면 멍하니 넘김). 피해는 홀린 여우 몫
  if ((e.charmLeft ?? 0) > 0) {
    e.gauge = 0; e.charmLeft = 0;
    const by = findU(state, e.charmBy), others = state.enemies.filter((x) => aliveE(x) && x !== e && clearLine(state,e,x));
    if (others.length && by) {
      const v = others[Math.floor(state.rng() * others.length)];
      const a = hurtEnemy(state, data, v, effDamage(by) * (g.charmDmg ?? 1.6), null, false, { big: true, cause: '홀리기', credit: by });
      state.events.push({ type: 'charmHit', eid: e.eid, to: v.eid, dmg: Math.round(a), uid: by.uid });
    }
    return;
  }
  const chasing = e.chase?.result;
  e.gauge = 0;
  if (!t) return;
  let dmg = e.attack * (e.mvK ?? 1) * (rule(state, 'glass') ? 1.5 : 1) * (e.suppressed ? 1 - g.supDmg / 100 : 1);
  if (e.chargeLeft > 0) dmg *= 1.6;
  if (e.elite === 'rage' && e.hp < e.maxHp / 2) dmg *= 1.6;
  { const m = mcfg(data); dmg *= elemMult(e.element, t.stats.element, m, m.eStrong, m.eWeak); }
  // 천적 앞에서는 벌벌: 더 아프게 맞음
  const fearful = foodChain(t, e.id, data).tag === 'fear';
  if (fearful) { dmg *= 1.2; if (state.rng() < 0.5) state.events.push({ type: 'fear', uid: t.uid, eid: e.eid }); }
  const clash = clashOfE(state, e.eid);
  // 요리조리: 치고 빠지는 동물은 맞붙지 않은 적의 공격을 가끔 피함
  const bd = t.kind === 'base' && t.build ? BUILDS[t.build]?.dodge : undefined;
  const td = tuneOf(t, g)?.dodge ?? 0;
  const cdg = clutchOf(state, t)?.dodge ?? 0;
  if (cdg && state.rng() < cdg / 100) { state.events.push({ type: 'act', side: 'e', eid: e.eid, uid: t.uid, dmg: 0, dodged: true, melee: !e.ranged, boss: e.boss, clutch: true }); return; }
  // 피하기 = 빌드(고급) 또는 돌격 딜러 기본 + 종 보정 + 작은 몸(힘싸움 중엔 반). 최대 60%
  const ev = (findEffect(t, 'evade')?.percent ?? 0) / 100;   // 약 올리기(토끼)·나무 타기(원숭이)
  const dch = (bd != null ? bd : !clash && styleOf(t) === 'skirm' ? g.dodge : 0) + td + ev + (g.formationBonds===false ? 0 : (t.mods?.dodge ?? 0)/100) + smallDodge(t, data) * (clash ? 0.5 : 1);
  if (dch > 0 && state.rng() < Math.min(0.6, dch)) {
    state.events.push({ type: 'act', side: 'e', eid: e.eid, uid: t.uid, dmg: 0, dodged: true, melee: !e.ranged, boss: e.boss });
    // 반격(토끼): 피할 때마다 한 대
    if (findEffect(t, 'counter') && aliveE(e)) { const a = hurtEnemy(state, data, e, effDamage(t) * (g.counterDmg ?? 1.2), t, false, { cause: '반격' }); state.events.push({ type: 'sig', uid: t.uid, name: '반격!', eids: [e.eid], kind: 'counter', dmg: Math.round(a) }); }
    return;
  }
  // 돌파 막기(우리 후열이 노려질 때): ① 요격(요격 작전 딜러) ② 도발(탱커 지키기 — 힘싸움을 안 놓음) ③ 지키기(브루저가 빠져서 막음 → 그 힘싸움은 공짜로 밀림)
  //  넋(벽 통과)은 지키기·도발을 무시. 아무도 안 막으면 '뚫렸다'
  // 예고 없이 근접 적이 후열을 치러 와도 똑같이 막기 판정(연출 '뚫렸다'는 예고된 돌파만)
  const marked = !!(e.diveMark && !e.diveMark.skip);
  const dove = marked || (!e.ranged && !clash);
  e.diveMark = null;
  // 빈 라인: 우리가 비워 둔 라인으로 적이 파고들면 옆 라인 동물이 옆구리를 침(매복), 대신 막기·낚아채기는 반쯤 못 함
  const openU = dove && isBack(t) && emptyLanes(state, 'u').has(lane(state,e));
  if (openU) { flankHit(state, data, 'u', e, lane(state,e)); if (!aliveE(e)) return; }
  const freeRun = openU && state.rng() < (g.lineup?.openRun ?? 0);
  if (freeRun) state.events.push({ type: 'openRun', side: 'e', eid: e.eid });
  if (!chasing && dove && isBack(t) && !freeRun) {
    const ready = (x) => aliveU(x) && contact(state,x,t,162) && clearLine(state,e,x) && !(x.stunLeft > 0) && (x.protectAt ?? -99) + g.protectCd <= state.time && x !== t;
    // 잡아채기(먼저): 덫 마법이 깔려 있거나, 개구리 혀·원숭이 꼬리·개미 떼가 준비돼 있으면
    if (marked && (state.snareT ?? 0) > state.time) { const c0 = fighters(state).find((x) => x !== t) ?? t; snatchU(state, data, c0, e, 'snare'); return; }
    const cat = marked && fighters(state).find((x) => clearLine(state,x,e) && (x.kind === 'chimera' ? x.parts ?? [] : [x.speciesId]).some((id) => g.catchers[id]) && !(x.stunLeft > 0) && state.time - (x.snatchAt ?? -99) >= g.snatchCd && x !== t);
    if (cat && state.rng() < g.snatchChance) { const id = (cat.kind === 'chimera' ? cat.parts : [cat.speciesId]).find((x) => g.catchers[x]); snatchU(state, data, cat, e, g.catchers[id]); return; }
    const icp = (marked || state.rng() < 0.35) && fighters(state).find((x) => styleOf(x) === 'skirm' && tacticOf(x, g) === 'intercept' && ready(x) && state.rng() < g.interceptChance * (1 + (eco(state, data, 'intercept') ?? 0) / 100));
    if (icp) {
      icp.protectAt = state.time;
      const hit = hurtEnemy(state, data, e, effDamage(icp) * 0.7, icp, false, { big: true, cause: 'intercept' });
      if (aliveE(e)) { e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? 0.3 : g.interceptStun); e.gauge = 0; }
      state.events.push({ type: 'peel', uid: icp.uid, for: t.uid, eid: e.eid, dmg: Math.round(hit), hurt: 0, intercept: true });
      dstat(state, 'intercept'); say(state, `${icp.stats.name} 요격!`);
      return;
    }
    const phase = g.phasers.includes(e.like ?? e.id);
    // 지키기 작전 브루저 + (기본) 힘싸움을 크게 이기고 있는 버티기 브루저도 가끔 손을 뻗음
    const guards = fighters(state).filter((x) => styleOf(x) === 'bruiser' && ready(x) && (tacticOf(x, g) === 'guard' || isBraceU(state, x) || ((clashOfU(state, x.uid)?.push ?? 0) > g.holdGuardPush && state.rng() < g.holdGuardChance)));   // 받침은 늘 뒤를 막음
    const taunt = !phase && !e.boss && !rule(state, 'noTaunt') && !state.teamwork && guards.find((x) =>
      (x.kind === 'chimera' ? x.parts ?? [] : [x.speciesId]).some((id) => g.taunters.includes(id)));
    const guard = !phase && (taunt || guards[0]);
    const emv = diveMove(e, g), esk = guard ? (taunt ? 'block' : stopKind(state, emv, g)) : null;
    if (guard && esk) {
      guard.protectAt = state.time;
      hurtUnit(state, data, guard, dmg * g.guardTaken * (esk === 'block' ? 1 : 0.5), e, { cause: 'guard' }); const a = state.lastLost;
      if (!taunt) { const c = clashOfU(state, guard.uid); if (c) c.push = Math.max(-0.95, c.push - g.guardFreePush); }
      let fallDmg = 0;
      if (esk !== 'block' && aliveE(e)) { e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? 0.4 : g.tripStun); e.gauge = 0; fallDmg = Math.round(hurtEnemy(state, data, e, e.maxHp * g.tripHurt, guard, false, { cause: 'trip' })); }
      state.events.push({ type: 'guard', uid: guard.uid, for: t.uid, eid: e.eid, dmg: Math.round(a), taunt: !!taunt, kind: esk, mv: emv, fallDmg });
      if (state.teamwork && aliveU(guard) && aliveE(e) && state.time>=state.teamwork.callAt)
        callGuard(state,g,e,t,guard);
      dstat(state, taunt ? 'taunt' : 'guard'); say(state, `${guard.stats.name} ${taunt ? '도발' : '막았다'}!`);
      return;
    }
    if (marked) { e.deepT = state.time + g.deepT; e.deepUid = t.uid; dstat(state, 'eBreach'); state.events.push({ type: 'breach', side: 'e', eid: e.eid, uid: t.uid, deep: true, mv: diveMove(e, g) }); }
    if (marked && state.lesson === 'dive' && !state.lessonShown) { state.lessonShown = true; state.events.push({ type: 'lesson', kind: 'dive' }); }
  }
  const back = isBackstab(state, e, e.deepUid != null ? findU(state, e.deepUid) : null, t, t.deepEid != null ? findE(state, t.deepEid) : null, !e.ranged);
  if (back) { dmg *= g.backstab ?? 1.3; dstat(state, 'eBackstab'); }
  // 속성 상성 표시용(유리·불리 반응)
  const eff = e.element && t.stats.element ? (() => { const m = mcfg(data), k = elemMult(e.element, t.stats.element, m, m.eStrong, m.eWeak); return k > 1 ? 'strong' : k < 1 ? 'weak' : null; })() : null;
  const a = hurtUnit(state, data, t, dmg * (e.style === 'support' ? 0.6 : 1), e, { eff, crit: back, big: !!e.boss, wall }), lostA = state.lastLost ?? a;
  { const th = eco(state, data, 'thornsU') ?? 0; if (th && styleOf(t) === 'bruiser' && !e.ranged && a > 0) hurtEnemy(state, data, e, a * th / 100, t, true, { kind: 'reflect', cause: 'thorns' }); }
  if (!clash) assist(state, 'u', t.uid, g.assistPush * 1.5);
  // 적 지원: 칠 때마다 자기 편 중 가장 밀리는 브루저를 북돋움(체력 조금 + 힘겨루기 쪽으로)
  let cheer = null;
  if (e.style === 'support') {
    const c = [...(state.clashes ?? [])].sort((x, y) => y.push - x.push)[0];
    const to = c ? findE(state, c.eid) : lowest(state.enemies.filter(aliveE));
    if (to && aliveE(to) && clearLine(state,e,to)) {
      healTo(state, to, to.maxHp * g.cheerHeal / 100, e, 'echeer');
      if (c) c.push = Math.max(-0.95, c.push - g.cheerPush);
      cheer = to.eid;
      state.events.push({ type: 'echeer', eid: e.eid, to: to.eid });
    }
  }
  state.events.push({ type: 'act', side: 'e', eid: e.eid, uid: t.uid, dmg: Math.round(lostA), pulled: chasing==='success', melee: !e.ranged, boss: e.boss, clash: !!clash, style: e.style, cheer, back, eff });
  if (!chasing && lostA>0 && e.attack>0) callGuard(state,g,e,t);
  if (e.boss) say(state, `${e.name} → ${t.stats.name} ${Math.round(lostA)}`);
}

function bossTimers(state, data, e, d) {
  const g = gcfg(data);
  // 보스 필살 패턴: 한 라인을 예고(warn초) → 그 라인 동물 모두 큰 피해. 예고된 라인의 동물은 눌러서 🧿 막기
  const bs = g.bossSkill;
  if (e.boss && (!state.council || e.eid===state.raidBoss) && bs && !state.bossWarn && !state.fronts?.warning && !raidBusy(state) && (bs.every[stageTier(state)] ?? 0) > 0) {
    // 강한 조합이 첫 예고 전에 결계를 깨면 바로 대응한다. 예고 시간과 다음 주기는 그대로 둔다.
    const from = e.pressure?.wardResponseFrom;
    const respond = from != null && !e.castCount && state.encTime >= from &&
      state.ward?.eid === e.eid && state.ward.left === 0;
    e.slamT = respond ? 0 : (e.slamT ?? bs.every[stageTier(state)]) - d;
    if (e.slamT <= 0) {
      e.slamT = bs.every[stageTier(state)] * (e.raid ? [1, 0.85, 0.7][e.raid.phase] ?? 0.7 : e.phase3 ? 0.6 : e.phase2 ? 0.8 : 1) * (e.godFinal ? g.godFinal?.skill ?? 1 : 1) * (e.pressure?.skillDelay ?? 1);
      const live = fighters(state);
      if (live.length) {
        const turn=e.castCount ?? 0;
        // 예고는 현재 길에서 대상을 확정한다. 이동해도 머리 위 표시와 피격 대상이 일치한다.
        const projected=state.fronts?live.map(u=>({...u,seat:colOf(u.seat)*3+lane(state,u)})):live;
        const cast=chooseCast(e,projected,e.raid?turn:2,styleOf,bs.names?.[e.id] ?? '필살기');
        if (state.fronts && !cast.uids) cast.uids=projected.filter(u=>marked(cast,u)).map(u=>u.uid);
        e.castCount=turn+1;
        if(e.counterPending) {
          e.counterPending=false;
          cast.counter=true;
          cast.name='최후의 반격 · '+cast.name;
          cast.power=(cast.power ?? 1)*e.pressure.counter.power;
        }
        if(slimePaths(state,data)){
          const guard=readySlime(live.filter(u=>!marked(cast,u)),'guard');
          if(guard){
            const targets=live.filter(u=>marked(cast,u));
            const saved=lowest(targets.filter(u=>!u.splitGen));
            if(saved){
              guard.slimeSpent=true;
              cast.uids=targets.map(u=>u===saved?guard.uid:u.uid);
              cast.cover={uid:guard.uid,saved:saved.uid};
              say(state,guard.stats.name+' → '+saved.stats.name+' 대신 맞기!');
              dstat(state,'slimeGuard');
            }
          }
        }
        state.bossWarn = { eid:e.eid, ...cast, at:state.time+bs.warn };
        state.events.push({ type:'bossWarn', eid:e.eid, ...cast, warn:bs.warn }); say(state, `⚠ ${e.name}: ${state.bossWarn.name}!`);
      }
    }
  }
  if (e.healT > 0 && e.heal) {
    e.healT -= d;
    if (e.healT <= 0) {
      e.healT = e.heal.every;
      for (const o of state.enemies.filter(aliveE)) healTo(state, o, o.maxHp * e.heal.percent / 100, e, 'eheal');
      state.events.push({ type: 'eheal', eid: e.eid });
    }
  }
  const p = e.raid?.def?.patterns ? null : e.pattern;   // 레이드 보스는 raid.js가 기술을 맡음
  if (e.chargeLeft > 0 && e.raid) e.chargeLeft -= d;
  if (!p) return;
  if (e.chargeLeft > 0) e.chargeLeft -= d;
  e.patternT -= d;
  if (e.patternT > 0) return;
  e.patternT = p.every;
  if (p.type === 'summon') {
    let n = 0;
    const minions = state.enemies.filter((x) => aliveE(x) && x.minion).length;
    for (let i = 0; i < Math.min(p.count, g.summonCap + (e.phase2 ? 1 : 0) - minions); i++) { const m = addEnemy(state, data, p.enemy, state.plan[state.enc].wave); if (m) { m.minion = true; m.hp = m.maxHp = Math.max(1, Math.round(m.maxHp * g.minionHp)); n++; } }
    if (n) { state.events.push({ type: 'summon', eid: e.eid, n }); say(state, `${e.name}: 졸개를 부름`); }
  } else if (p.type === 'shield') {
    e.shieldLeft = p.duration; noteStatus(state, 'buff', e, [e], 'shield', 'bossShield', p.duration); state.events.push({ type: 'shield', eid: e.eid }); say(state, `${e.name}: 보호막`);
  } else if (p.type === 'charge') {
    if (e.hp / e.maxHp * 100 > (p.belowHpPercent ?? 100)) return;
    e.chargeLeft = p.duration;
    for (const u of frontTargets(fighters(state))) if (isFront(u.seat)) hurtUnit(state, data, u, e.attack * 0.8, e, { big: true, cause: 'charge' });
    state.events.push({ type: 'charge', eid: e.eid }); say(state, `${e.name}: 돌진!`);
  }
}

const SCALE_AMT = (u, data) => (data.config.stageMult[u.stage]?.damage ?? 1.8) * (data.config.tempo?.unitDamage ?? 1);

const findSkillName = (u, type) => { const sp = u.stats?.skills?.find?.((k) => (k.effects ?? []).some((x) => x.type === type)); return sp?.name ?? null; };
/**
 * 종마다 다른 맛(2026-11-29 "탱커마다 딜러마다 서포터마다 특색이 달라서 쓰는 맛이 다르게"): 예전 길 디펜스 기술 가운데 연전에서 안 돌던 것들.
 *  hpTrigger  체력이 낮아지면 잠깐 버팀(곰 겨울잠 · 개구리 몸 부풀리기) — 임시 효과 u.temp(computeMods가 읽음)
 *  confuse    홀리기(여우): cooldown초마다 적 targets마리가 다음 한 번 제 편을 침
 *  petrify    돌 눈빛(뱀): cooldown초마다 가장 센 적 targets마리가 duration초 굳음(기절)
 */
function sigTick(state, data, u, d, g) {
  // 임시 효과 시간·재생
  if (u.temp?.length) {
    for (const t of u.temp) { t.left -= d; if (t.regen) healTo(state, u, u.maxHp * t.regen / 100 * d, u, t.name, 'regen'); }
    if (u.temp.some((t) => t.left <= 0)) { u.temp = u.temp.filter((t) => t.left > 0); state.modsAt = -9; }
  }
  for (const fx of u.stats.effects) {
    if (fx.type === 'hpTrigger') {
      const k = 'hp:' + fx.name;
      if ((u.skillT[k] ?? 0) > state.time || u.hp / u.maxHp * 100 >= fx.below) continue;
      u.skillT[k] = state.time + fx.cooldown;
      (u.temp ??= []).push({ left: fx.dur, mods: fx.mods ?? {}, regen: fx.regenPct ?? 0, name: fx.name });
      state.modsAt = -9;
      state.events.push({ type: 'sig', uid: u.uid, name: fx.name, kind: 'guard', dur: fx.dur }); say(state, `${u.stats.name} · ${fx.name}`);
    }
    if (fx.type === 'confuse') {
      const cd = fx.cooldown * (g.charmCd ?? 0.7);
      u.skillT.confuse = (u.skillT.confuse ?? cd * (0.3 + state.rng() * 0.3)) - d;
      if (u.skillT.confuse > 0 || state.charging) continue;
      const n = Math.max(fx.targets ?? 1, ...effectsOf(u, 'confuseTargets').map((x) => x.targets ?? 1));
      const cand = state.enemies.filter((e) => aliveE(e) && !e.boss && !(e.charmLeft > 0)).sort((a, b) => b.attack - a.attack).slice(0, n);
      if (!cand.length || state.enemies.filter(aliveE).length < 2) { u.skillT.confuse = 1; continue; }
      u.skillT.confuse = cd;
      for (const e of cand) { e.charmLeft = 6; e.charmBy = u.uid; }
      state.events.push({ type: 'sig', uid: u.uid, name: '홀리기', eids: cand.map((e) => e.eid), kind: 'charm' }); say(state, `${u.stats.name} · 홀리기`);
    }
    // 돌 눈빛(뱀, 2026-12-13): 홀리기 복사본이던 것을 설명대로 굳히기로. cooldown초마다 가장 센 적 targets마리가 duration초 굳음(보스만 남으면 보스가 잠깐)
    if (fx.type === 'petrify') {
      const CC = u.companion ? data.config.companion ?? {} : {};   // 동행: 더 드물게·짧게(시간 기술과 같은 규칙)
      const cd = fx.cooldown * (g.petrifyCd ?? g.charmCd ?? 0.7) * (CC.skillEvery ?? 1);
      u.skillT.petrify = (u.skillT.petrify ?? cd * (0.3 + state.rng() * 0.3)) - d;
      if (u.skillT.petrify > 0 || state.charging) continue;
      const n = Math.max(fx.targets ?? 1, ...effectsOf(u, 'petrifyTargets').map((x) => x.targets ?? 1));
      const free = state.enemies.filter((e) => aliveE(e) && !isAway(e) && !(e.stunLeft > 0));
      const small = free.filter((e) => !e.boss).sort((a, b) => b.attack - a.attack).slice(0, n);
      const cand = small.length ? small : free.filter((e) => e.boss).slice(0, 1);
      if (!cand.length) { u.skillT.petrify = 1; continue; }
      u.skillT.petrify = cd;
      const dur = (fx.duration ?? 2) * (CC.ccDur ?? 1), name = findSkillName(u, 'petrify') ?? '돌 눈빛';
      for (const e of cand) e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? dur * 0.4 : dur);
      noteStatus(state, 'debuff', u, cand, 'stun', name, dur);
      state.events.push({ type: 'sig', uid: u.uid, name, eids: cand.map((e) => e.eid), kind: 'stone' }); say(state, `${u.stats.name} · ${name}`);
    }
  }
}

function attackArea(shape, enemies) {
  return { shape, ids: enemies.filter(e => !isAway(e)).map(e => e.eid) };
}

/** 교전마다 스킬셋의 식는 시간과 쌓인 것을 새로 */
const KIT_FRESH = () => ({ kitCd: {}, kitAt: {}, kitN: 0, kitStack: 0, kitHit: 0, kitDodge: 0, kitNext: 0 });
/** 같은 적을 여러 번 맞힌 스킬은 한 줄로 모음(화면의 맞는 반응이 한 번이게) */
function sumHits(list) { const m = new Map(); for (const h of list) { const p = m.get(h.eid); if (p) p.dmg += h.dmg; else m.set(h.eid, { ...h }); } return [...m.values()]; }
/** 스킬셋(kits.js)이 쓰는 손: 고르기·회복·보호막·버프·기록 */
function kitHands(state, data, u) {
  return {
    es: () => state.enemies.filter((e) => aliveE(e) && !isAway(e)), front: frontTargets, row: (t) => state.enemies.filter((x) => aliveE(x) && !isAway(x) && colOf(x.seat) === colOf(t.seat)), fighters,
    isBackFoe: (e) => e.style === 'ranged' || e.style === 'support', isBackMate: isBack, isDealer: (x) => ['skirm', 'ranged'].includes(styleOf(x)), gone: (eid) => !aliveE(findE(state, eid)),
    heal: (by, to, pct, name) => aid(state, 'heal', by, to, { amts: to.map((x) => healA(state, x, x.maxHp * pct / 100, by, name)) }),
    guard: (by, sec, to, name) => { for (const x of to) { x.shieldT = Math.max(x.shieldT ?? 0, state.time + sec); x.shieldBy = refOf(by); } noteStatus(state, 'buff', by, to, 'shield', name, sec, true); aid(state, 'shield', by, to, { dur: sec }); },
    buff: (by, stat, percent, left, name) => { const old = state.allyBuffs.find((b) => b.by === by.uid && b.kit === name); if (old) { old.left = Math.max(old.left, left); old.percent = percent; } else state.allyBuffs.push({ stat, percent, left, by: by.uid, kit: name }); noteStatus(state, 'buff', by, fighters(state), stat === 'dmg' ? 'atk' : stat === 'taken' ? 'shield' : 'haste', name, left, true); },
    mana: (v) => { state.mana = Math.min(data.config.spells?.max ?? 100, (state.mana ?? 0) + v); }, cleansed: (by, to) => aid(state, 'cleanse', by, to, { what: ['stun'] }),
    note: (kind, to, icon, name, sec) => noteStatus(state, kind, u, to, icon, name, sec),
  };
}
function timerSkills(state, data, u, d) {
  const kit = fightKit(state, data, u);
  if (kit) kitTick(state, data, u, kit, { fighters });
  if (kit && u.kind === 'base') return;   // 영물의 시간 기술(어흥·하울링…)은 스킬셋 칸으로 들어감
  for (let fx of u.stats.effects) {
    if (fx.type !== 'timerSkill') continue;
    const k = 'ts:' + fx.name;
    u.skillT[k] = (u.skillT[k] ?? fx.every * (0.4 + state.rng() * 0.4)) - d;
    if (u.skillT[k] > 0) continue;
    countBeat(u, 'skill');
    const CC = u.companion ? data.config.companion ?? {} : {};   // 동행: 시간 기술은 더 드물게(skillEvery배), 얼리기·기절은 짧게(ccDur배)
    u.skillT[k] = fx.every * (CC.skillEvery ?? 1);
    const es = state.enemies.filter(aliveE), front = frontTargets(es);
    if (CC.ccDur && fx.dur) fx = { ...fx, dur: fx.dur * CC.ccDur };
    const amt = (fx.amount ?? 0) * SCALE_AMT(u, data) * balanceOf(data).fixedSkill;
    const hits = [];
    switch (fx.action) {
      case 'damageHeld': for (const e of front) hits.push({ eid: e.eid, dmg: Math.round(hurtEnemy(state, data, e, amt, u, false, { big: true, cause: fx.name })) }); break;
      case 'damageAll': for (const e of es) hits.push({ eid: e.eid, dmg: Math.round(hurtEnemy(state, data, e, amt, u, false, { big: true, cause: fx.name })) }); break;
      case 'flee': { const tg = u.companion && CC.fleeFront ? front : es;   // 동행 산군 어흥은 앞줄 적만(config.companion.fleeFront) — 적 전체를 얼리면 덱 대결이 한쪽으로 쏠림
        for (const e of tg) if (!e.boss) e.stunLeft = Math.max(e.stunLeft ?? 0, fx.dur ?? 2); noteStatus(state, 'debuff', u, tg.filter((e) => !e.boss), 'stun', fx.name, fx.dur ?? 2); break; }
      case 'stunRadius': for (const e of front) e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? 0.5 : fx.dur ?? 1.5); noteStatus(state, 'debuff', u, front, 'stun', fx.name, fx.dur ?? 1.5); break;
      case 'pushHeld': for (const e of front.slice(0, fx.count ?? 1)) e.gauge = 0; noteStatus(state, 'debuff', u, front.slice(0, fx.count ?? 1), 'push', fx.name, 1); break;
      case 'allyBuff': state.allyBuffs.push({ stat: fx.stat, percent: fx.percent, left: fx.dur, by: u.uid }); noteStatus(state, 'buff', u, fighters(state), fx.stat === 'taken' ? 'shield' : fx.stat === 'dmg' ? 'atk' : 'haste', fx.name, fx.dur); break;
      case 'halveRespawn': for (const o of fighters(state)) healTo(state, o, o.maxHp * 0.15, u, fx.name); break;
      default: { const t = pickUnitTarget(state, u); if (t) hits.push({ eid: t.eid, dmg: Math.round(hurtEnemy(state, data, t, effDamage(u) * 2, u, false, { big: true, cause: fx.name })) }); }
    }
    const area = fx.action === 'damageAll' ? attackArea('all', es)
      : ['damageHeld', 'stunRadius'].includes(fx.action) ? attackArea(front.some(e => isFront(e.seat)) ? 'column' : 'all', front) : null;
    state.events.push({ type: 'act', side: 'u', area, uid: u.uid, eid: hits[0]?.eid ?? null, move: 'skill', name: fx.name, big: true, melee: u.stats.range <= 1, hits, action: fx.action });
    say(state, `${u.stats.name} · ${fx.name}`);
    return;   // 한 틱에 기술 하나
  }
}

// ---------- 슬라임 반전(2026-11-29, slime.json) ----------
// Mirror the direct hits, never the cast itself. The recipient's armour and
// raid defences apply once. Effects, revives, currency and links cannot repeat.
function slimeEcho(state,data,source,name,strikes){
  if(source.kind!=='chimera' || !slimePaths(state,data))return;
  const u=readySlime(fighters(state),'echo');
  if(!u)return;
  const hits=[];
  const pct=slimePaths(state,data).echoPct;
  for(const [e,power] of strikes){
    if(!(power>0) || !aliveE(e) || isAway(e))continue;
    const dmg=hurtEnemy(state,data,e,power*pct/100,u,false,{cause:'불완전 복제',big:true});
    if(dmg>0)hits.push({eid:e.eid,dmg:Math.round(dmg)});
  }
  if(!hits.length)return;
  u.slimeSpent=true;
  say(state,u.stats.name+' · '+name+' 복제! ('+pct+'%)');
  dstat(state,'slimeEcho');
  return {uid:u.uid,source:source.uid,form:source.speciesId,name,hits};
}
/** 쓰러진 슬라임이 둘로 쪼개져 빈 칸에서 또 싸움. 세대 수·몫은 등급과 특성, 한 번에 살아 있는 조각은 split.maxLive까지 */
function slimeSplit(state, data, u) {
  const c = slimeCfg(data);
  if (!c || u.kind !== 'weak' || state.phase !== 'fight') return [];
  const gen = (u.splitGen ?? 0) + 1;
  if (gen > maxGens(state, data, u)) return [];
  const live = state.field.filter((x) => x.splitGen && aliveU(x)).length;
  const room = Math.min(c.split?.children ?? 2, (c.split?.maxLive ?? 4) - live);
  if (room <= 0) return [];
  // 빈 칸 아무 데나(2026-11-29 선생님 "쪼개지면 포지션 랜덤"): 앞·뒷줄, 어느 라인이든 섞어서
  const free = [...Array(SEATS).keys()].filter((i) => state.seats[i] == null || !state.field.some((x) => x.uid === state.seats[i]));
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(state.rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  const sh = splitShare(state, data, u), kids = [];
  for (let i = 0; i < room && i < free.length; i++) {
    const inst = { kind: 'weak', speciesId: null, stage: 'adult', parts: [...u.parts], king: !!u.king, reversal: !!u.reversal, slimeTier: u.slimeTier ?? (u.king ? 1 : 0), nick: u.nick ?? null, traits: [],
      splitGen: gen, splitHp: (u.splitHp ?? 1) * sh.hp, splitDmg: (u.splitDmg ?? 1) * sh.dmg, splitRoot: u.splitRoot ?? u.uid };
    const k = prep(makeUnit(state, data, inst));
    Object.assign(k, { seat: free[i], gauge: 0.4 + i * 0.2, temp: [], skillT: {}, stance: null, ultUsed: 0, ultRevive: 0, reviveUsed: 0, cleanseAt: -99, copyTried: !!u.copyTried, swallowAt: state.time + 1.5, slimeGrow: u.slimeGrow ?? 0 });
    if (u.copy) { k.copy = { ...u.copy, el0: k.stats.element ?? null, range0: k.stats.range }; applyCopyStats(data, k); }
    state.seats[free[i]] = k.uid; state.field.push(k); kids.push(k.uid);
  }
  if (!kids.length) return [];
  refreshMods(state, data);
  state.events.push({ type: 'slimeSplit', uid: u.uid, kids, gen });
  say(state, `${u.stats.name} 쪼개짐! ×${kids.length}`);
  dstat(state, 'slimeSplit');
  return kids;
}

/**
 * 조각이 다 쓰러지면 그 슬라임은 쓰러진 것(2026-11-29 선생님 "쪼개진 슬라임이 다 죽으면 그건 죽은걸로 처리").
 * 엄마는 쪼개질 때 이미 쓰러짐(down)이라, 살아 있는 조각이 하나도 없으면 교전이 끝나도 다시 뭉치지 않고 다른 동물처럼 부상·치료 규칙을 따름.
 */
function slimeLastPiece(state, data, u, kids) {
  if (!u.splitGen || kids.length) return;
  const root = u.splitRoot;
  if (state.field.some((x) => x.splitRoot === root && aliveU(x))) return;
  const r = state.field.find((x) => x.uid === root);
  state.events.push({ type: 'slimeGone', uid: u.uid, root });
  if (r) say(state, `${r.stats.name} 조각이 다 쓰러짐`);
  dstat(state, 'slimeGone');
}

/** 꿀꺽: 대기가 찼으면 체력이 hpPct% 이하인 적(보스·중간 보스 빼고)을 삼켜 없애고 체력 회복. 표적 먼저, 없으면 앞줄 적 */
function slimeSwallow(state, data, u, t) {
  const sw = swallowProfile(data,u);
  if (!sw || state.time < (u.swallowAt ?? -99)) return false;
  const e = [t, ...state.enemies.filter((x) => x !== t && colOf(x.seat) === 0)].find((x) => aliveE(x) && !isAway(x) && contact(state,u,x,119) && clearLine(state,u,x) && canSwallow(sw, x));
  if (!e) return false;
  u.swallowAt = state.time + swallowCd(state, data, u);
  hurtEnemy(state, data, e, e.hp * 20 + 1, u, false, { kind: 'hit', cause: 'swallow', big: true });
  healTo(state, u, u.maxHp * (sw.heal ?? 0) / 100, u, '꿀꺽');
  state.events.push({ type: 'slimeSwallow', uid: u.uid, eid: e.eid, ate: e.hp <= 0 });
  say(state, `${u.stats.name}: 꿀꺽! ${e.name}`);
  dstat(state, 'slimeSwallow');
  return true;
}

/** 변신: 적 한 마리 모습을 따라 함. 능력은 등급 copy(power %·속성·사거리), 보스는 transform.bossCap%만 */
function applyCopyStats(data, u) {
  const cp = gradeOf(u, data)?.copy, c = u.copy;
  if (!cp || !c) return;
  if (cp.element && c.element) u.stats.element = c.element;
  if (cp.range && c.ranged) { u.stats.range = Math.max(u.stats.range, data.config.flyingMinRange ?? 3); u.stats.canHitFlying = u.stats.range >= (data.config.flyingMinRange ?? 3); }
}
export function slimeCopy(state, data, u, e) {
  if (!slimeCfg(data) || u.kind !== 'weak' || u.copyTried || !aliveE(e)) return false;
  const cp = gradeOf(u, data)?.copy;
  if (!cp) return false;
  u.copyTried = true;
  u.copy = { id: e.id, eid: e.eid, boss: !!e.boss, name: e.name, power: copyPower(data, u, e), share: cp.share ?? 0, element: e.element ?? null, ranged: !!e.ranged || (e.range ?? 1) > 1,
    lookTier: e.lookTier ?? 0, rankTint: e.rankTint ?? null, el0: u.stats.element ?? null, range0: u.stats.range, canHit0: u.stats.canHitFlying };
  applyCopyStats(data, u);
  refreshMods(state, data);
  state.events.push({ type: 'slimeCopy', uid: u.uid, eid: e.eid, id: e.id, boss: !!e.boss, power: u.copy.power });
  say(state, `${u.stats.name}: ${e.name}(으)로 변신!`);
  dstat(state, 'slimeCopy');
  return true;
}
function undoCopy(u) {
  if (!u.copy) return;
  u.stats.element = u.copy.el0; u.stats.range = u.copy.range0; if (u.copy.canHit0 != null) u.stats.canHitFlying = u.copy.canHit0;
  u.copy = null;
}

/** 교전 중: 말랑 재생(등급 regen %/초) · 변신(돌진이 끝나고 transform.at초 뒤, 안 찍었으면 가장 센 적 — 보스보다 졸병 먼저) */
function slimeTick(state, data, d, g) {
  const c = slimeCfg(data);
  for (const u of fighters(state)) {
    if (u.kind !== 'weak') continue;
    const rg = gradeOf(u, data)?.regen ?? 0;
    if (rg > 0 && u.hp < u.maxHp) healTo(state, u, u.maxHp * rg / 100 * d, u, '말랑 재생', 'regen');
  }
  if (!c.transform || state.charging || state.encTime < (g.charge ?? 0) + (c.transform.at ?? 3)) return;
  const want = fighters(state).filter((u) => u.kind === 'weak' && !u.copyTried);
  if (!want.length) return;
  const es = state.enemies.filter(aliveE);
  const pick = [...es].sort((a, b) => (a.boss ? 1 : 0) - (b.boss ? 1 : 0) || b.maxHp - a.maxHp)[0];
  for (const u of want) if (pick) slimeCopy(state, data, u, pick); else u.copyTried = true;
}

/** 교전 끝: 살아 있는 조각이 엄마 슬라임으로 다시 뭉침(조각 체력 몫만큼 되살아남), 변신이 풀리고, 이기면 슬라임이 자람 */
function slimeRegroup(state, data, win) {
  if (!state.field.some((u) => u.kind === 'weak')) return;
  for (const u of state.field) undoCopy(u);
  const kids = state.field.filter((u) => u.splitGen);
  const back = {};
  for (const k of kids) if (aliveU(k)) back[k.splitRoot] = (back[k.splitRoot] ?? 0) + (k.hp / Math.max(1, k.maxHp)) * (k.splitHp ?? 0.5);
  for (const k of kids) { const i = state.seats.indexOf(k.uid); if (i >= 0) state.seats[i] = null; }
  state.field = state.field.filter((u) => !u.splitGen);
  // 살아 남은 조각이 있는 슬라임만 다시 뭉침(조각이 다 쓰러졌으면 back에 없음 → 엄마는 쓰러진 채로 아래 부상 규칙)
  for (const [root, frac] of Object.entries(back)) {
    const r = state.field.find((u) => u.uid === +root);
    if (!r || !r.down || frac <= 0) continue;
    r.down = false; r.hp = Math.max(1, Math.round(r.maxHp * Math.min(1, frac)));
    state.events.push({ type: 'slimeReform', uid: r.uid, pct: Math.round(Math.min(1, frac) * 100) });
    say(state, `${r.stats.name} 다시 뭉침!`);
  }
  if (win && slimeCfg(data)) for (const u of state.field) if (u.kind === 'weak' && !u.resting && !u.down) u.slimeGrow = Math.min(slimeCfg(data).grow?.max ?? 5, (u.slimeGrow ?? 0) + 1);
}

function checkEnd(state, data, g) {
  const fallen = gateLost(state);
  if (fallen) return endEncounter(state,data,fallen==='e');
  if (state.council) {
    const living=state.enemies.filter(aliveE);
    state.council.defeats=state.council.ids.length-living.length;
    if (!living.length) return endEncounter(state,data,true);
    if (!fighters(state).length || state.encTime >= (data.raid?.common?.enrage?.cap ?? 150))
      return endEncounter(state,data,false);
    if(!living.some(e=>e.eid===state.raidBoss))state.raidBoss=living[0].eid;
    return;
  }
  raidBossDown(state);
  if (siegeOn(state)) { const r = siegeEnd(state); if (r != null && !(state.encTime >= siegeLimit(state) && raidHoldTime(state, data) && state.hanta.gate.u.hp > 0 && state.hanta.gate.e.hp > 0)) { if (state.encTime >= siegeLimit(state) && state.hanta.gate.u.hp > 0 && state.hanta.gate.e.hp > 0) { state.timeUp = true; state.events.push({ type: 'timeUp', ally: gateFrac(state, 'u'), enemy: gateFrac(state, 'e'), gate: true }); } endEncounter(state, data, r); } return; }   // 성문 대 차원문: 먼저 깨지는 쪽이 짐
  const eAlive = state.enemies.some(aliveE), uAlive = fighters(state).length > 0;
  if (!eAlive) return endEncounter(state, data, true);
  if (!uAlive) return endEncounter(state, data, false);
  if (state.encTime >= g.timeLimit * (rule(state, 'rush') ? 0.5 : 1) && !raidHoldTime(state, data)) {   // 보스 교전은 시간 판정 대신 광포화(raid.json)
    const frac = (list, hp, max) => { const m = list.reduce((s, x) => s + max(x), 0); return m ? list.reduce((s, x) => s + hp(x), 0) / m : 0; };
    const us = unitsIn(state).filter((u) => u && !u.resting), es = state.enemies;
    const a = frac(us, (u) => (u.down ? 0 : u.hp), (u) => u.maxHp), b = frac(es, (e) => e.hp, (e) => e.maxHp);
    state.events.push({ type: 'timeUp', ally: a, enemy: b }); state.timeUp = true;
    endEncounter(state, data, a > b);
  }
}

// ---------- after an encounter ----------
/**
 * 왜 졌나 + 바꿔 볼 것(2026-11-28 "지면 왜 졌나 한 줄"): 그 교전에서 실제로 일어난 일 가운데 가장 큰 것 하나.
 * { key, why, tip }
 */
export function lossWhy(state, data) {
  const g = gcfg(data), spec = state.plan?.[state.enc], fc = g.formation;
  const mine = state.field.filter((u) => !u.resting).length, foes = state.enemies.length;
  const W = (key, why, tip) => ({ key, why, tip });
  if (sealed(state)) {
    const q=state.spellSeal;
    return {...W('boss','보스의 주문 봉인이 '+q.left+'겹 남았어요',sealTip(q)),magic:true,short:'봉인 '+q.left+'겹'};
  }
  if (state.huntSeal && !state.huntSeal.struck) return W('hunt','천적의 선제타가 빗나갔어요','보스의 천적을 출전시켜요');
  const volley=volleyLoss(state);
  if(volley)return volley;
  const missed=operationLoss(state);
  if(missed && state.operation.boss)return missed;
  const report=pressureLoss(state,data);
  if (report) {
    if (report.threat) {
      const choices=huntRoster(state,data,report.threat);
      const counter=choices.find(r=>r.active) ?? choices.find(r=>r.status==='대기석') ??
        choices.find(r=>state.pool.includes(r.id)) ?? choices.find(r=>data.config.roster.starter.includes(r.id));
      if (counter) {
        const name=counter.unit?.stats?.name ?? data.unitById[counter.id].name;
        const action=counter.status==='치료 필요' ? '천적 '+name+' 치료' :
          counter.active ? '천적 '+name+' 앞을 지켜요' :
          counter.status==='공중 공격 불가' ? '천적 '+data.unitById[counter.id].name+' 출전' : '천적 '+name+' 출전';
        report.counter=action;
        if (report.plan==='air' && !data.enemyById[report.threat].flying) {
          report.tip=action;
          report.counter=null;
          report.advice='이번엔 지상 적의 피해가 컸어요. '+report.tip;
        }
      }
    }
    return report;
  }
  if (gateLost(state)==='u') return W('gate', '우리 성벽이 먼저 무너졌어요', '성벽의 방어를 눌러 적을 막아요');
  if (state.noWall) return W('noWall', '앞을 막아 줄 🛡 브루저가 없었어요', '곰·들소 같은 브루저를 1열(막기)에 세워요');
  const boss = spec?.boss && state.enemies.find(e => e.id === state.stage?.boss && aliveE(e));
  if (boss && state.ward?.left > 0) return W('boss',
    boss.name + '의 결계가 ' + state.ward.left + '겹 남았어요',
    '일찍 합성해 두 번 출전시키면 결계가 한 겹으로 줄어요. 보스를 눌러 집중 공격하세요.');
  if (boss && state.enemies.some(e => e.minion) && data.enemyById[boss.id]?.pattern?.type === 'summon')
    return W('boss', boss.name + '의 졸개 소환  ·  보스 체력 ' + Math.ceil(boss.hp * 100 / boss.maxHp) + '% 남음',
      '보스를 눌러 집중 공격하고 졸개가 모이면 광역 마법을 쓰세요.');
  if (state.timeUp) return W('time', '시간 안에 못 끝냈어요', state.hanta ? '⚔ 「돌격!」과 「빈집털이」로 차원문을 더 빨리 깨요' : '⚔ 딜러를 늘리거나, 적을 눌러 🎯 표적 찍기로 한 마리씩');
  if (fc && state.form?.adv < 0) {
    const want = counterOf(state.form.e, fc.beats), nm = (k) => (fc.names?.[k] ?? [k, k]).join(''), need = fc.how?.[want];
    return W('form', `진형이 불리했어요 (우리 ${nm(state.form.u)} < 적 ${nm(state.form.e)})`, want ? josa(`${nm(want)}이(가) 이겨요${need ? `: ${need}` : ''}`) : '진형을 바꿔 봐요');
  }
  if (state.routed?.u) return W('rout', '적 브루저가 빈 줄로 들어와 뒷줄이 무너졌어요', '브루저가 없는 줄을 막거나, 브루저를 가운데 줄에');
  if (spec?.boss && (state.dstat?.bossSlam ?? 0) > (state.encStat?.bossSlam ?? 0) && (state.taps ?? 0) === 0) return W('boss', '보스 필살기를 그대로 맞았어요', '빨간 고리가 뜨면 그 줄 친구를 톡 눌러 🧿 막아요');
  if (mine < 6 && mine <= foes - 2) return W('few', `수가 모자랐어요 (우리 ${mine} : 적 ${foes})`, '보상에서 🌍 지구본으로 친구를 더 데려와요');
  if (state.isolated?.u) return W('back', '뒷줄이 먼저 쓰러졌어요', '브루저 작전을 🛡 지키기로, 빨간 화살표가 뜬 친구는 톡');
  if (state.collapse?.u) return W('wall', '앞줄 브루저가 먼저 쓰러졌어요', '뒤에 응원 동물을 세우고 번개가 차면 필살기를 눌러요');

  return W('weak', '힘이 모자랐어요', '🍖 먹이로 키우고 같은 동물끼리 합쳐요 · ⭐ 별자리 나무');
}

/** 덱 대결 라운드 기록: 양쪽 활약(때린 양 + 고친 양) 큰 순서 — 정비 화면에 보여 줌 */
function duelReport(state) {
  const cl = state.clBook ?? {};
  const mine = state.field.map((u) => ({ uid: u.uid, sp: u.speciesId, name: u.stats.name, dmg: Math.round(cl[u.uid]?.dmg ?? 0), heal: Math.round(cl[u.uid]?.heal ?? 0), down: !!u.down }));
  const foes = state.enemies.map((e) => ({ id: e.id, sp: e.animal ?? null, name: e.name, dmg: Math.round(state.eBook?.[e.eid]?.dmg ?? 0), heal: 0, down: e.hp <= 0 }));
  const by = (a, b) => b.dmg + b.heal - a.dmg - a.heal;
  state.eBookById = Object.fromEntries(foes.map((f) => [f.id, f.dmg]));
  state.duel.last = { win: state.lastWin, plan: { ...state.duel.plan }, adv: state.duel.adv ?? 0, timeUp: !!state.timeUp, t: Math.round(state.encTime), mine: mine.sort(by), foes: foes.sort(by) };
  state.eBook = {};
}

function endEncounter(state, data, win) {
  if (sealed(state) || (requiredPrey(state) && !state.huntSeal?.struck)) win=false;
  const g = gcfg(data), spec = state.plan[state.enc];
  if (state.fuse) splitNow(state, data, (u) => joinFight(state, data, u)); state.fuseUsed = false;      // 합체한 채 끝나면 먼저 둘로
  // 역전 찬스를 안 쓴 채 교전이 끝나면 기회도 같이 사라짐(2026-11-29 "역전의 함성을 쓰기 전에 전투가 끝나면 버튼이 안 사라짐")
  if (state.rally) { state.rally = null; state.events.push({ type: 'rallyGone' }); }
  state.lastWin = win;
  finishTactics(state,win);
  const pressure = pressureAt(state,data);
  slimeRegroup(state, data, win);   // 쪼개진 조각이 다시 뭉치고, 변신이 풀림
  { const I = cbCfg(state)?.injury; restoreRoster(state, I ? (win ? I.win : I.lose) : 0); }   // 성문 대 차원문: 출동·교체한 친구를 처음 자리로
  releaseTeam(state);
  if (state.huntLoan) {
    const {uid,seat,swap}=state.huntLoan;
    state.field=state.field.filter(x=>x.uid!==uid);
    state.bench=state.bench.map(x=>x?.uid===uid?null:x);
    state.seats=state.seats.map(k=>k===uid?null:k);
    if (swap) { state.field.push(swap); state.seats[seat]=swap.uid; swap.seat=seat; }
    state.huntLoan=null;
  }
  const tired = state.bench.filter((u) => u?.fought && !u.resting).map((u) => [u, u.hp]);
  // 대결: 3판 2선승. 판 사이엔 보상 없이 자리·작전만 고치고, 체력은 모두 가득
  if (state.duel) {
    if (win) state.wins += 1; else state.losses += 1;
    duelRoundEnd(state, data, win);
    duelReport(state);
    state.events.push({ type: win ? 'encWin' : 'encLose', enc: state.enc, life: state.life, duel: true });
    state.enc += 1;
    if (state.wins >= state.duel.need || state.losses >= state.duel.need || state.enc >= state.plan.length) { state.phase = 'ended'; state.result = state.wins > state.losses ? 'clear' : 'lose'; return; }
    for (const u of state.field) { u.down = false; u.resting = false; u.hp = u.maxHp; u.gauge = 0; u.stunLeft = 0; }
    state.enemies = []; state.eSeats = Array(SEATS).fill(null);
    state.phase = 'regroup'; state.prelude = true; state.offer = null;
    // 컴퓨터 덱이 졌으면 한 마리를 바꿈(정비 화면에 바로 보여 줌). 실시간은 친구가 고름
    if (!state.duel.live) { const sw = cpuSwapPick(state, data, (id) => roleOfEnemy(g, id, data.enemyById[id])); if (sw) foeSwap(state, data, sw.out, sw.in); }
    state.events.push({ type: 'regroup', prelude: true });
    return;
  }
  if (win) {
    trainFusions(state);
    state.wins += 1;
    if (climbOn(state, data)) { const k = rankFight(state, data); state.gold += k.pay; (state.ranks ??= []).push(k.rank); state.events.push({ type: 'rank', enc: state.enc, ...k }); }          // 교전 평가
    state.gold += Math.round((g.goldWin + g.goldPerEnc * state.enc) * (spec.boss ? 1 : pressure?.gold ?? 1)) + (eco(state, data, 'goldWin') ?? 0);
    state.events.push({ type: 'encWin', enc: state.enc, boss: spec.boss });
    if (spec.boss && !state.endless) { state.phase = 'ended'; state.result = 'clear'; state.wavesCleared = state.stage.waves.length; return; }
  } else {
    state.losses += 1; state.life -= 1;
    state.gold += g.goldLose;
    state.why = lossWhy(state, data);   // 왜 졌나 + 바꿔 볼 것(한 줄)
    if (climbOn(state, data)) state.root = rootCause(state, data, state.knownTastes ?? {});
    state.events.push({ type: 'encLose', enc: state.enc, life: state.life, why: state.why });
    if (state.life <= 0 || state.hard) { state.life = Math.max(0, state.life); state.phase = 'ended'; state.result = 'lose'; state.wavesCleared = state.endless ? state.wins : Math.round((state.enc * state.stage.waves.length) / state.plan.length); return; }
  }
  // 정비: 회복은 조금만(나머지는 금화로 치료). 쓰러진 동물은 부상 — 몇 교전 쉬거나, 치료비를 내거나, 후보와 바꿈
  const inj = cbCfg(state)?.injury;
  const lossFloor = pressure?.lossFloor ?? g.lossRevive;
  state.moonNow = !!spec.moon;
  for (const u of state.field) {
    u.wobbly = false;
    if (u.resting) {
      u.injured = Math.max(0, (u.injured ?? 1) - 1);
      if (!u.injured) { u.resting = false; u.hp = Math.max(u.hp, u.maxHp * g.restBackPct / 100); }
      continue;
    }
    if (u.down) {
      u.down = false;
      if (inj) { u.resting = true; u.injured = win ? inj.win : inj.lose; u.hp = 1; state.events.push({ type: 'injured', uid: u.uid, n: u.injured }); }
      else if (win) { u.resting = true; u.hp = 1; } else u.hp = u.maxHp * lossFloor / 100;
    } else u.hp = win ? Math.min(u.maxHp, u.hp + u.maxHp * ((pressure?.recovery ?? (state.hard ? g.hardHeal - (state.tier ? 5 : 0) : g.healPct)) + (eco(state, data, 'healPlus') ?? 0)) / 100) : Math.max(u.hp, u.maxHp * lossFloor / 100);
    if (win && !u.resting) u.hp = Math.max(u.hp, u.maxHp * restTo(state, data));
    u.gauge = 0; u.stunLeft = 0;
  }
  // 쉬는 친구는 한 교전씩 회복한다. 싸우다 교체된 친구에게 중복 지급하지 않는다.
  for (const u of state.bench) if (u) {
    if (u.injured > 0 || u.resting) {
      u.injured = Math.max(0, (u.injured ?? 1) - 1);
      if (!u.injured) { u.resting = false; u.hp = pressure ? u.maxHp * g.restBackPct / 100 : u.maxHp; }
    } else u.hp = Math.min(u.maxHp,u.hp + u.maxHp * (pressure?.benchHeal ?? 100) / 100);
  }
  for (const [u, hp] of tired) u.hp = Math.min(u.maxHp, hp + u.maxHp * (pressure?.recovery ?? 25) / 100);
  state.enemies = []; state.eSeats = Array(SEATS).fill(null);
  // 싸우며 크기: 제 일을 한 만큼 경험치(growth.js). 가장 많이 얻은 동물이 이번 교전의 활약상
  settleXp(state, data, win);
  state.dmgLast = state.dmgWave;
  state.dmgWave = {};
  state.eBook = {};
  // 성장 약초: 이긴 교전 두 번마다 가장 어린 동물이 먹이 한 그릇
  if (win && eco(state, data, 'halfFeed')) {
    state.herb = (state.herb ?? 0) + 0.5;
    const kid = state.field.filter((u) => u.kind === 'base' && NEXT[u.stage] && !u.down).sort((a, b) => (a.stage === 'young' ? 0 : 1) - (b.stage === 'young' ? 0 : 1))[0];
    if (state.herb >= 1 && kid) {
      state.herb -= 1;
      addXp(state, data, kid, xpCfg(data).meat);
      state.events.push({ type: 'herb', uid: kid.uid });
    }
  }
  // 정비로 바뀐 뒤 새 개체의 보정을 계산하되 다음 교전의 진형을 미리 고정하지 않는다.
  state.phase = 'regroup';
  refreshMods(state, data);
  // 지면 그 교전은 넘어감(보스는 다시)
  if (win || !spec.boss) state.enc += 1;
  if (state.endless && state.enc >= state.plan.length) state.plan.push(...endlessSegment(state, data, (state.plan.at(-1).seg ?? 0) + 1));   // 다음 스테이지 구간
  state.wavesCleared = state.endless ? state.wins : Math.round((state.enc * state.stage.waves.length) / state.plan.length);
  // 노멀에서 지면 보상은 그대로 고름(죽음의 소용돌이 방지), 활약상 성장은 이겼을 때만
  state.offer = rollRewards(state, data);
  prepareChoices(state, data, spec);
  state.events.push({ type: 'regroup' });
}

/** 경험치를 더함. 차면 자람(남은 것은 다음 단계로). 돌려주는 값 = 지금 그 자리의 동물(자라면 새 개체) */
export function addXp(state, data, u, n) {
  let left = xpOf(u, data) + n, x = u;
  delete x.meals;
  while (xpNeed(x, data) && left >= xpNeed(x, data)) { left -= xpNeed(x, data); x = grow(state, data, x); }
  x.xp = xpNeed(x, data) ? left : 0;
  return x;
}
/** 교전이 끝나면 나갔던 동물마다 경험치. state.xpLast = 줄마다 { uid, from, name, job, amount, gain, before, after, need, grew, done } */
function settleXp(state, data, win) {
  state.mvp = null; state.xpLast = null;
  const g = gcfg(data), C = xpCfg(data);
  if (state.duel || !g.mvpGrow) return;
  const B = state.clBook ?? {}, team = [...state.field.filter((u) => u && (B[u.uid] || !u.resting)), ...state.bench.filter((u) => u?.fought && B[u.uid])];
  if (!team.length) return;
  const enemyHp = Object.values(B).reduce((a, b) => a + b.dmg, 0), allyHp = team.reduce((a, u) => a + u.maxHp, 0) / team.length, rows = [];
  for (const u of team) {
    const book = B[u.uid] ?? {}, r = xpGain(book, jobOf(styleOf(u)), { enemyHp, allyHp, maxHp: u.maxHp, win, level: state.levels?.[u.speciesId] ?? 1 }, C);
    const need = xpNeed(u, data), before = xpOf(u, data), from = u.stats.name, name = data.unitById[u.speciesId]?.name ?? from, old = statLine(u, data);
    const n = need ? addXp(state, data, u, r.gain) : u;   // 다 자란 동물은 더 크지 않음(그 몫은 버려짐)
    rows.push({ uid: n.uid, was: u.uid, sp: u.speciesId, from, to: n.stats.name, name, stage: u.stage, now: n.stage, job: r.job, amount: r.amount, score: r.own, gain: need ? r.gain : 0, before, after: xpNeed(n, data) ? xpOf(n, data) : 0, need, needNow: xpNeed(n, data), grew: n !== u, done: !need, ...(n !== u && { old }) });
  }
  state.xpLast = rows.sort((a, b) => b.gain - a.gain || b.score - a.score);
  const top = rows[0];
  if (win && top) state.mvp = { uid: top.uid, from: top.from, to: top.to, job: top.job, amount: top.amount, gain: top.gain, grew: top.grew };
}

/** Three rewards to pick one from: new animal from the deck, food (grow one), relic. */
/** 지구본 후보 3마리(같은 종 쏠림 방지). avoid = 되도록 빼고 뽑을 종(다시 돌리기 때 지금 후보) */
/**
 * 지구본에서 그 종이 나올 무게(2026-11-28 "운을 길들이는 재미"): 이미 많은 종은 덜 나오고(쏠림 방지),
 * 정든 동물은 조금 더(단계당 favor.perLevel%), 찜한 동물은 globeWish배.
 */
export function globeWeights(state, data, avoid = []) {
  let pool = state.pool.filter((id) => data.unitById[id]);
  if (pool.filter((id) => !avoid.includes(id)).length >= 3) pool = pool.filter((id) => !avoid.includes(id));
  const counts = {};
  for (const u of [...state.field, ...state.bench]) if (u?.kind === 'base') counts[u.speciesId] = (counts[u.speciesId] ?? 0) + 1;
  const fv = data.config.favor?.perLevel ?? 0, wish = gcfg(data).globeWish ?? 1;
  const same = eco(state, data, 'globeSame');   // 리더 스킬 '개미 군단': 이미 있는 종도 덜 나오지 않음(같은 종 모으기)
  return pool.map((id) => [id, (same ? 1 : 1 / (1 + 0.6 * (counts[id] ?? 0))) * (1 + (fv * (state.favor?.[id] ?? 0)) / 100) * (state.wish === id ? wish : 1), counts[id] ?? 0]);
}
/** 다음 지구본의 후보 셋 안에 들 확률(%) — 무게대로 셋을 겹치지 않게 뽑을 때의 정확한 값 */
export function globeOdds(state, data) {
  const W = globeWeights(state, data);
  const parent=state.slimeMemory;
  if(parent && data.unitById[parent] && !W.some(([id])=>id===parent))W.push([parent,0,0]);
  const guest = state.plan?.[state.enc]?.storyFight?.guest;
  if (guest && data.unitById[guest] && !W.some(([id]) => id === guest)) W.push([guest,0,0]);
  const inc = Object.fromEntries(W.map(([id]) => [id, 0]));
  const walk = (left, p, k) => { if (k === 0 || !left.length) return; const tot = left.reduce((a, [, w]) => a + w, 0); left.forEach(([id, w], i) => { const q = p * (w / tot); inc[id] += q; walk([...left.slice(0, i), ...left.slice(i + 1)], q, k - 1); }); };
  const fixed = new Set([parent, guest].filter(id => id && id in inc));
  for (const id of fixed) inc[id] = 1;
  walk(W.filter(([id])=>!fixed.has(id)).map(([id, w]) => [id, w]), 1, 3 - fixed.size);
  return W.map(([id, , have]) => ({ id, pct: Math.round(inc[id] * 100), have, favor: state.favor?.[id] ?? 0, wish: state.wish === id }));
}
/** 찜: 덱 동물 하나를 골라 두면 지구본에 더 잘 나옴(다시 누르면 풂). 한 번에 하나 */
export function setWish(state, data, speciesId) {
  if (!state.pool.includes(speciesId)) return fail('notInDeck');
  state.wish = state.wish === speciesId ? null : speciesId;
  return { ok: true, wish: state.wish };
}

function pickGlobe(state, data, avoid = [], n = 3) {
  const left = globeWeights(state, data, avoid).map(([id, w]) => [id, w]);
  const picks = [];
  while (picks.length < n && left.length) {
    let t = state.rng() * left.reduce((a, [, v]) => a + v, 0);
    let i = left.findIndex(([, v]) => (t -= v) < 0); if (i < 0) i = 0;
    picks.push(left.splice(i, 1)[0][0]);
  }
  return picks.map((id) => ({ speciesId: id, traits: rollTraits(id, data, state.rng) }));
}

/** 지구본 다시 돌리기 값(2026-11-27 "지구본 다시 돌리기 추가금 더 내고"): 처음 globeReroll, 돌릴 때마다 +globeRerollUp */
export const globeRerollCost = (state, data) => { const g = gcfg(data); return g.globeReroll + g.globeRerollUp * (state.offer?.rerolls ?? 0); };
export function rerollGlobe(state, data, keep = null) {
  const o = state.offer, g = gcfg(data);
  if (state.phase !== 'regroup' || !o?.globe) return fail('noOffer');
  if (o.taken || o.dropped === 'globe') return fail('taken');
  if ((o.rerolls ?? 0) >= g.globeRerollMax) return fail('max');
  const cost = globeRerollCost(state, data);
  if (state.gold < cost) return fail('gold');
  state.gold -= cost; o.rerolls = (o.rerolls ?? 0) + 1;
  // 고정(keep = 후보 번호): 그 친구는 그대로 두고 나머지 둘만 새로
  const held = keep != null ? o.globe[keep] ?? null : null;
  if(o.globe.some(c=>c.memory)){
    const fixed=c=>c.memory || c===held;
    const ids=new Set(o.globe.filter(fixed).map(c=>c.speciesId));
    const fresh=pickGlobe(state,data,o.globe.map(c=>c.speciesId),o.globe.length).filter(c=>!ids.has(c.speciesId));
    o.globe=o.globe.map(c=>fixed(c)?c:fresh.shift()??c);
  } else if (held) { const fresh = pickGlobe(state, data, o.globe.map((c) => c.speciesId), 2); o.globe = o.globe.map((c, i) => (i === keep ? c : fresh.shift() ?? c)); }
  else o.globe = pickGlobe(state, data, o.globe.map((c) => c.speciesId));
  state.events.push({ type: 'globeReroll', cost, keep: held ? keep : null });
  return { ok: true, cost };
}

export function rollRewards(state, data, guest = draftGuest(state)) {
  // 같은 종 쏠림 방지 · 정들기 · 찜: globeWeights
  const parent=state.slimeMemory;
  const picks = parent && data.unitById[parent] ? [parent] : [];
  if (guest && data.unitById[guest] && !picks.includes(guest)) picks.push(guest);
  const recruit=tacticalPick(state,data,prepStyle);
  if (recruit && !picks.includes(recruit)) picks.push(recruit);
  const left = globeWeights(state, data).filter(([id])=>!picks.includes(id)).map(([id,w])=>[id,w]);
  while (picks.length < 3 && left.length) {
    let t = state.rng() * left.reduce((s, [, v]) => s + v, 0);
    let i = left.findIndex(([, v]) => (t -= v) < 0); if (i < 0) i = 0;
    picks.push(left.splice(i, 1)[0][0]);
  }
  state.gauntletRelicBan = gcfg(data).relicBan ?? [];
  const relics = rollOffer(state, data);
  const o = {
    globe: picks.map((id) => ({ speciesId: id, traits: rollTraits(id, data, state.rng) })),
    food: true,
    relic: relics.length ? relics : null,
    taken: null, dropped: null,
  };
  // 하드: 보상 선택지 2개(하나는 막힘)
  if (state.hard) { const ks = ['globe', 'food', 'relic'].filter((k) => o[k]); o.dropped = ks[Math.floor(state.rng() * ks.length)]; }
  // 일일 미션: 삼총사(새 친구 없음) · 맨몸(유물 없음) · 흉년(먹이 없음) — 그 보상이 막힘
  { const ban = rule(state, 'trio') ? 'globe' : rule(state, 'bare') ? 'relic' : rule(state, 'famine') ? 'food' : null; if (ban) o.dropped = ban; }
  pinParent(state,data,o,rollTraits);
  if (recruit && o.globe.some(c=>c.speciesId===recruit)) o.specialist=recruit;
  if (guest && picks.includes(guest)) o.invited = guest;
  return o;
}

/** 깃발에서 다시(climb.js): 그때의 팀 + 새로 뽑은 보상 + 지원군(다시 할 때마다 공짜 보상이 하나씩 늘어남) */
export function resumeFlag(save, data) {
  const s = fromFlag(save, data); if (!s) return null; for (let i = 0; i < 5 * save.flag.tries; i++) s.rng();          // 다시 할 때마다 다른 보상 · 다른 싸움
  const again = rallyDraft(s, save.flag.tries, data);
  s.offer = rollRewards(s, data, draftGuest(s) ?? again);
  if (s.offer.invited) s.offer.featured = true;
  s.offer.free = flagAid(save.flag, data);
  refreshMods(s, data);
  return s;
}

/** 금화 쓰기 ①: 회복 물약 — 출전 동물 모두 체력 +potionHeal%(정비마다 한 번) */
export function buyPotion(state, data) {
  const g = gcfg(data);
  if (state.phase !== 'regroup' || state.prelude) return fail('notRegroup');
  if (state.potionAt === state.enc) return fail('used');
  if (state.gold < g.potionCost) return fail('gold');
  state.gold -= g.potionCost; state.potionAt = state.enc;
  for (const u of state.field) if (!u.resting) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * g.potionHeal / 100);
  state.events.push({ type: 'potion' });
  return { ok: true };
}
/** 금화 쓰기 ②: 단련 — 한 마리 피해 +trainDmg%(판 내내, 한 마리에 trainMax번까지, 값은 단련할수록 오름) */
export const trainCost = (state, data, u) => Math.round(gcfg(data).trainCost * (1 + 0.5 * (u?.trained ?? 0)));
export function trainUnit(state, data, uid) {
  const g = gcfg(data);
  const u = state.field.find((x) => x.uid === uid);
  if (state.phase !== 'regroup' || !u) return fail('notFound');
  if ((u.trained ?? 0) >= g.trainMax) return fail('max');
  const cost = trainCost(state, data, u);
  if (state.gold < cost) return fail('gold');
  state.gold -= cost; u.trained = (u.trained ?? 0) + 1;
  refreshMods(state, data);
  state.events.push({ type: 'trained', uid, n: u.trained });
  return { ok: true, n: u.trained };
}

/** 보상 하나 더(금화): 기본은 하나, 금화로 더 고를 수 있음(값은 살 때마다 오름) */
export const freePicks = (state) => Math.max(0, (state.offer?.free ?? 0) - (state.offer?.bought ?? 0));          // 깃발 지원군(climb.js): 공짜로 더 고를 수 있는 수
export const extraCost = (state, data) => { const g = gcfg(data), o = state.offer; return freePicks(state) ? 0 : Math.round(g.extraCost * (1 + g.extraUp * ((o?.bought ?? 0) - (o?.free ?? 0))) * (campPressure(state,data)?.extra ?? 1)); };
export function buyExtraReward(state, data) {
  const o = state.offer;
  if (state.phase !== 'regroup' || !o) return fail('noOffer');
  if (!o.taken) return fail('notTaken');
  if ((o.bought ?? 0) >= gcfg(data).extraMax + (o.free ?? 0)) return fail('max');
  const cost = extraCost(state, data);
  if (state.gold < cost) return fail('gold');
  state.gold -= cost; o.bought = (o.bought ?? 0) + 1; (o.takenKinds ??= []).push(o.taken); o.taken = null;
  state.events.push({ type: 'extraReward', cost });
  return { ok: true, cost };
}

/** Take one reward. kind 'globe' (arg = candidate index), 'food' (arg = uid), 'relic' (arg = relic id). */
/** 유물 최대 개수(2026-11-30 "유물의 개수는 열다섯 개로 제한"): 가득 차면 새 유물을 받을 때 하나를 내려놓음 */
export const relicMax = (data) => gcfg(data).relicMax ?? 15;
export const relicsFull = (state, data) => (state.relics ?? []).length >= relicMax(data);
export function takeReward(state, data, kind, arg, drop = null) {
  const o = state.offer;
  if (state.phase !== 'regroup' || !o) return fail('noOffer');
  if (o.taken) return fail('taken');
  if (o.dropped === kind) return fail('dropped');
  if (kind === 'globe') {
    const c = o.globe?.[arg];
    if (!c) return fail('notFound');
    const slot = state.bench.indexOf(null);
    const seat = state.seats.indexOf(null);
    const fieldOk = seat >= 0 && state.field.length < fieldMax(state, data);   // 전투 최대 6마리(리더 스킬 '출전 인원 +1'이면 7)
    if (slot < 0 && !fieldOk) return fail('benchFull');
    // 지구본: 중반(교전 globeTeenAt~)부터는 성장기로 와서 바로 한몫함
    const u = newAnimal(state, data, c.speciesId, arrivalStage(state, gcfg(data)));
    u.traits = c.traits;
    const scout = c.speciesId === 'crow' ? scoutSeat(state,data) : -1;
    if (scout >= 0 || slot < 0) {
      u.seat = scout >= 0 ? scout : seat;
      state.field.push(u);
      state.seats[u.seat] = u.uid;
      if (scout >= 0) refreshMods(state,data);
    }
    else state.bench[slot] = u;
    if(o.globe.some(x=>x.memory)){
      delete state.slimeMemory;
      for(const x of o.globe)delete x.memory;
    }
    o.taken = 'globe'; o.globe.splice(arg, 1);
    state.events.push({ type: 'reward', kind, uid: u.uid });
    return { ok: true, unit: u };
  }
  if (kind === 'food') {
    const u = [...state.field, ...state.bench].find((x) => x && x.uid === arg);
    if (!u) return fail('notFound');
    if (u.kind !== 'base' || !NEXT[u.stage]) { if (u.hp >= u.maxHp && !u.resting) return fail('maxed'); u.resting = false; u.hp = u.maxHp; o.taken = 'food'; state.events.push({ type: 'reward', kind, uid: u.uid, heal: true }); return { ok: true, unit: u, healed: true }; }
    if (featured(state)) {
      o.taken = 'food';
      const grown = growTo(state, data, u.uid, 'adult');
      state.events.push({ type:'reward', kind, uid:grown.uid, grew:true });
      return { ok:true, unit:grown, grew:true };
    }
    // 고기 = 경험치 팩: 어린→성장기는 하나, 성장기→어른은 둘 몫(그동안 싸워 쌓은 경험치만큼 덜 먹어도 됨)
    const before = u.uid, grown = addXp(state, data, u, xpCfg(data).meat);
    o.taken = 'food';
    if (grown.uid === before) { const m = mealInfo(u, data); state.events.push({ type: 'reward', kind, uid: u.uid, meal: m.meals, need: m.need }); return { ok: true, unit: u, meal: m.meals, need: m.need, left: m.left, xp: xpCfg(data).meat }; }
    // 새 개체에도 전열·종·유물 보정을 즉시 반영한다.
    if (state.field.includes(grown)) refreshMods(state, data);
    state.events.push({ type: 'reward', kind, uid: grown.uid, grew: true });
    return { ok: true, unit: grown, grew: true };
  }
  if (kind === 'relic') {
    if (!o.relic?.includes(arg)) return fail('notFound');
    // 가득 찼으면 내려놓을 유물(drop)을 골라야 받음
    if (relicsFull(state, data)) {
      if (!drop || !state.relics.includes(drop)) return fail('relicFull');
      const old = data.relicById[drop];
      state.relics.splice(state.relics.indexOf(drop), 1);
      if (old?.eco?.life) { state.maxLife = Math.max(1, state.maxLife - old.eco.life); state.life = Math.min(state.life, state.maxLife); }
      state.events.push({ type: 'relicDrop', id: drop });
    }
    state.relicOffer = o.relic;
    const r = chooseRelic(state, data, arg);
    if (!r.ok) return r;
    if (featured(state)) state.genePotion = (state.genePotion ?? 0) + 1;
    if (r.relic.eco?.life) state.maxLife += r.relic.eco.life;
    o.taken = 'relic'; o.relic = o.relic.filter((x) => x !== arg); if (!o.relic.length) o.relic = null;
    refreshMods(state, data);
    return { ok: true, relic: r.relic };
  }
  return fail('kind');
}

/** One stage up (young → teen → adult) in place, keeping seat and traits. */
/** 따라 하기(1스테이지)용: 그 동물을 원하는 단계까지 바로 키움. 키운 동물(새 uid)을 돌려줌 */
export const tutorGrow = growTo;
function growTo(state, data, uid, stage = 'adult') {
  let u = [...state.field, ...state.bench].find((x) => x && x.uid === uid);
  const order = ['young', 'teen', 'adult'];
  while (u && u.kind === 'base' && NEXT[u.stage] && order.indexOf(u.stage) < order.indexOf(stage)) u = grow(state, data, u);
  if (u) refreshMods(state, data);
  return u;
}
function grow(state, data, u) {
  const inst = { kind: 'base', speciesId: u.speciesId, stage: NEXT[u.stage], parts: null, traits: inheritEvolve(u.traits, u.traits), white: !!u.white };
  const n = prep(makeUnit(state, data, inst));
  // 성장은 몸집만 키운다. 다친 비율과 남은 휴식은 새 개체에도 이어진다.
  if (campaign(state) && !state.special) {
    n.hp = Math.min(n.maxHp,n.maxHp * (u.hp / u.maxHp));
    n.resting = u.resting;
    n.injured = u.injured;
  }
  if (u.soul) { n.soul = true; n.soulKills = u.soulKills ?? 0; }
  replace(state, u, n);
  if (state.star === u.uid) state.star = n.uid;
  return n;
}

/** 전설 조각(2026-11-28 사용자 "전설키메라 가능한 성체가 한 전투 안에서 탄생하면 전설조각이 그림자 퍼즐로 모이고, 다 모이면 레시피 공개"):
 *  한 판 안에 전설 짝 두 종의 성체가 함께 있으면 그 전설의 조각 하나(판마다 짝마다 한 번). 판이 끝나면 저장(meta.settleRun) */
export function legendCheck(state, data) {
  const L = data.config?.genes?.legends;
  if (!L || !state.finds) return;
  const adults = new Set([...state.field, ...state.bench].filter((u) => u && u.kind === 'base' && u.stage === 'adult').map((u) => u.speciesId));
  const got = (state.finds.legendShards ??= []);
  for (const key of Object.keys(L)) {
    const [a, b] = key.split('+');
    if (adults.has(a) && adults.has(b) && !got.includes(key)) { got.push(key); state.events.push({ type: 'legendShard', key }); }
  }
}

/** 한 마리를 다른 꼴(단계·키메라)로 바꿔 끼움 — 자리·작전은 그대로. 시험·봇 도구용(tools/companion-sim.mjs) */
export function swapUnit(state, data, old, inst) {
  const n = prep(makeUnit(state, data, { traits: [], parts: null, ...inst }));
  if (old.companion) n.companion = true;
  replace(state, old, n);
  refreshMods(state, data);
  return n;
}
function replace(state, old, n) {
  if (n.tactic == null && old.tactic != null) n.tactic = old.tactic;
  if (old.trained) n.trained = old.trained;
  if (n.kind === 'base' && n.speciesId === old.speciesId && old.build) { n.build = old.build; applyBuild(n); }
  const fi = state.field.indexOf(old);
  if (fi >= 0) { state.field[fi] = n; const s = state.seats.indexOf(old.uid); if (s >= 0) { state.seats[s] = n.uid; n.seat = s; } }
  const bi = state.bench.indexOf(old);
  if (bi >= 0) state.bench[bi] = n;
  if (n.kind === 'base' && n.stage === 'adult' && state.dataRef) legendCheck(state, state.dataRef);
}

/**
 * Drag in the regroup: { where: 'seat', index } or { where: 'bench', index }.
 * Onto an empty place = move. Onto another animal = merge (evolve / spirit / chimera / weak) or swap.
 * swapOnly = 합칠 수 있어도 자리만 바꿈(키메라끼리 확인 창의 '자리만 바꾸기')
 */
export function moveAnimal(state, data, from, to, { swapOnly = false } = {}) {
  if (state.phase !== 'regroup') return fail('notRegroup');
  const at = (r) => (r.where === 'seat' ? state.field.find((u) => u.uid === state.seats[r.index]) ?? null : state.bench[r.index] ?? null);
  const a = at(from), b = at(to);
  if (!a) return fail('empty');
  if (from.where === to.where && from.index === to.index) return fail('same');
  let duelUndo = null;   // 덱 대결 후보: 진 쪽만 한 라운드에 한 마리, 꼭 맞바꾸기로
  if (state.duel && (from.where === 'bench' || to.where === 'bench')) {
    if (!b || from.where === to.where) return fail('duelBenchPair');
    duelUndo = swapAllowed(state, a, b);
    if (!duelUndo.ok) return fail(duelUndo.reason);
  }
  if (!b) {
    if (to.where === 'seat') {
      // 전투에는 최대 6마리(config.maxDeployed, 2026-11-27 사용자 "전투에는 6마리가 최대야")
      if (from.where !== 'seat' && state.field.length >= fieldMax(state, data)) return fail('fieldFull');
      if (from.where === 'seat') { state.seats[from.index] = null; }
      else { state.bench[from.index] = null; state.field.push(a); }
      state.seats[to.index] = a.uid; a.seat = to.index;
    } else {
      if (from.where === 'seat') { if (state.field.length <= 1) return fail('last'); state.seats[from.index] = null; state.field = state.field.filter((u) => u !== a); a.seat = null; }
      else state.bench[from.index] = null;
      state.bench[to.index] = a;
    }
    refreshMods(state, data);
    state.events.push({ type: 'moved', uid: a.uid });
    return { ok: true, kind: 'move' };
  }
  const kind = state.duel || swapOnly ? 'swap' : mergeKind(a, b, data);   // 덱 대결: 합성 없음(모두 성체라 바로 키메라가 되지 않게, 2026-12-10)
  if (kind === 'swap' || a.resting || b.resting) {
    const put = (r, u) => { if (r.where === 'seat') { state.seats[r.index] = u.uid; u.seat = r.index; if (!state.field.includes(u)) state.field.push(u); } else { state.bench[r.index] = u; state.field = state.field.filter((x) => x !== u); u.seat = null; } };
    put(from, b); put(to, a);
    if (duelUndo) {
      const inn = from.where === 'bench' ? a : b, out = inn === a ? b : a;
      state.duel.swap.u += duelUndo.undo ? 1 : -1;
      state.duel.swapped = { ...(state.duel.swapped ?? {}), u: duelUndo.undo ? null : { in: inn.uid, out: out.uid } };
      if (inn.tactic == null) setPlan(state, data, state.duel.myPlan ?? 'front');
    }
    refreshMods(state, data);
    if (duelUndo) for (const u of state.field) u.hp = u.maxHp;
    state.events.push({ type: 'moved', uid: a.uid });
    return { ok: true, kind: 'swap' };
  }
  // 합성: battle.merge를 그대로 씀(자리 정리 없이)
  const ref = (r, u) => (r.where === 'seat' ? { where: 'field', uid: u.uid } : { where: 'bench', index: r.index });
  const seatOfB = to.where === 'seat' ? to.index : null, seatOfA = from.where === 'seat' ? from.index : null;
  const flat = { ...data, config: { ...data.config, muster: null } };
  const kept = Math.floor((xpOf(a, data) + xpOf(b, data)) / 2);   // 겹쳐 자라도 쌓은 경험치 반은 이어짐
  const r = mergeAny(state, flat, ref(from, a), ref(to, b));
  if (!r.ok) return r;
  if (r.kind === 'evolve' && xpNeed(r.unit, data)) r.unit.xp = Math.min(xpNeed(r.unit, data) - 1, kept);
  if (seatOfA != null) state.seats[seatOfA] = null;
  if (seatOfB != null) { state.seats[seatOfB] = r.unit.uid; r.unit.seat = seatOfB; }
  prep(r.unit);
  r.unit.hp = r.unit.maxHp;
  refreshMods(state, data);
  // 확률·실패 눈금·기적·확정 여부도 화면에 넘김(실패 글에 '성공 undefined%'가 뜨던 것 고침, 2026-11-29)
  return { ok: true, kind: r.kind, unit: r.unit, chance: r.chance, fails: r.fails, miracle: r.miracle, king: r.king, sure: r.sure, truth: r.truth ?? null, retry: r.retry, tease: r.tease ?? null, tier: r.tier ?? null };
}

// ---------- 빈 라인: 뚫린 길과 매복 (2026-11-27) ----------
/** 그 편에서 아무도 없는(살아 있는 동물이 없는) 라인들 — 교전 시작 자리 기준 */
export function emptyLanes(state, side) {
  const list = side === 'u' ? state.field.filter((u) => u && !u.down && !u.resting && u.seat != null) : state.enemies.filter((e) => e.hp > 0 && e.seat != null);
  const have = new Set(list.map(x=>state.phase==='fight'?lane(state,x):laneOf(x.seat)));
  return new Set([0, 1, 2].filter((l) => !have.has(l)));
}
/** 매복: 빈 라인을 지나는 상대를 옆 라인(1·2열) 동물들이 한 대씩 침 */
function flankHit(state, data, side, x, lane) {
  const lg = gcfg(data).lineup ?? {};
  if (!lg.flank) return;
  const near = side === 'u' ? fighters(state).filter((u) => laneDist(u.seat, lane) === 1 && colOf(u.seat) <= 1) : state.enemies.filter((e) => aliveE(e) && laneDist(e.seat, lane) === 1 && colOf(e.seat) <= 1);
  if (!near.length) return;
  let tot = 0;
  for (let i = 0; i < near.length && i < 2; i++) tot += side === 'u' ? hurtEnemy(state, data, x, x.maxHp * lg.flank / 100, near[i], true, { kind: 'hit', cause: 'flank' }) : (hurtUnit(state, data, x, x.maxHp * lg.flank / 100, near[i], { cause: 'flank' }), state.lastLost);
  state.events.push({ type: 'flank', side, by: near.slice(0, 2).map((n) => (side === 'u' ? n.uid : n.eid)), target: side === 'u' ? x.eid : x.uid, dmg: Math.round(tot) });
  dstat(state, side === 'u' ? 'flankU' : 'flankE');
}

// ---------- 진형 · 보스 필살 · 지형 (2026-11-27 기획창) ----------
/** 스테이지 단계: 1~3 → 1, 4~6 → 2, 7~9 → 3, 10~12 → 4 */
export function stageTier(state) { const n = +(String(state.stage?.id ?? '').match(/\d+/)?.[0] ?? 1); return Math.max(1, Math.min(4, Math.ceil(n / 3))); }
const cbForm = (state) => state.dataRef?.config?.gauntlet?.formation ?? null;
/** 진형 이름: 브루저 3+ = wall(철벽), 돌격 3+ = rush(돌격), 원거리·응원 3+ = camp(진지), 나머지 mix(균형) */
export function formOf(styles) {
  const n = (k) => styles.filter((x) => x === k).length;
  if (n('bruiser') >= 3) return 'wall';
  if (n('skirm') >= 3) return 'rush';
  if (n('ranged') + n('support') >= 3) return 'camp';
  return 'mix';
}
/** 다음 적 무리의 진형(정비 미리보기용) — 칸 모양(2026-12-04) */
export function formOfIds(ids, data, state = null) { return enemyLayout(state ?? {}, data, { ids }).shape; }
/** 지금 우리 진형(칸 모양, 2026-12-04): 쉬는(부상) 동물은 빼고 1열 모양으로 */
export function formOfField(state) { return shapeOf(state.seats.map((uid) => { const u = uid != null && state.field.find((x) => x.uid === uid); return u && !u.resting ? u : null; })); }
/** 칸마다 역할(우리): 쉬는 동물·빈칸은 null — 줄 대결·받침·선봉 셈에 씀 */
export function seatStyles(state, seats = state.seats) { return seats.map((uid) => { const u = uid != null && state.field.find((x) => x.uid === uid); return u && !u.resting ? styleOf(u) : null; }); }
function bossSlam(state, data, g) {
  const w = state.bossWarn, bs = g.bossSkill; state.bossWarn = null; if (state.hanta) state.hanta.slamT = state.time + 2.5;   // 큰 기술 뒤의 빈틈
  const e = findE(state, w.eid);
  if (!e || !aliveE(e)) return;
  const hits = [];
  const targets = fighters(state).filter(x=>marked(w,x));
  const wall = targets.length>1 ? coverArea(state,fighters(state),styleOf) : null;
  for (const u of targets) {
    const k = (w.power ?? 1) * (bs.dmg + bs.dmgPerTier * stageTier(state)) * (styleOf(u) === 'bruiser' ? bs.bruiser : 1) * ((u.shieldT ?? 0) > state.time ? bs.shield : 1);
    const shK = (u.shieldT ?? 0) > state.time ? bs.shield : 1;
    hurtUnit(state, data, u, e.attack * k, e, { big: true, wall, cause: w.name, fullAmount: shK < 1 ? e.attack * k / shK : undefined }); const a = state.lastLost;
    const shield=(u.shieldT ?? 0)>state.time;
    const perfect=shield && !!w.perfect?.includes(u.uid);
    if (aliveU(u) && !perfect) u.stunLeft = Math.max(u.stunLeft ?? 0, bs.stun*(w.power ?? 1));
    hits.push({ uid: u.uid, dmg: Math.round(a), shield, perfect });
  }
  if (w.counter && hits.some(h => h.perfect)) {
    e.stunLeft = Math.max(e.stunLeft ?? 0, e.pressure.counter.stun);
    breakSalvo(state,'parry');
    state.events.push({type:'counterParried',eid:e.eid});
  }
  raidSlamFx(state, data, e, hits);
  state.events.push({ type: 'bossSlam', eid: e.eid, lane: w.lane, shape:w.shape, fx:w.fx, name: w.name, hits }); say(state, `💥 ${w.name}!`); dstat(state, 'bossSlam');
}
/** 지형 영향: every초마다 양쪽 아무나 count마리. 같은 속성은 안 다침, 보스는 절반, 두더지 등불이면 절반 */
function hazardTick(state, data, g, d) {
  const hz = g.hazards?.[state.stage?.id];
  if (!hz || !hz.every) return;
  state.hazardT -= d;
  if (state.hazardT > 0) return;
  state.hazardT = hz.every * (0.75 + state.rng() * 0.5);
  const pool = [...fighters(state).map((u) => ({ side: 'u', x: u })), ...state.enemies.filter(aliveE).map((e) => ({ side: 'e', x: e }))].filter((t) => !hz.front || (t.side === 'u' ? isFront(t.x.seat) : colOf(t.x.seat) === 0));
  const f=state.fronts;
  if (f?.map.kind==='storm') {
    for (let j=pool.length-1;j>=0;j--) if (lane(state,pool[j].x)!==f.map.i) pool.splice(j,1);
    f.map.i=(f.map.i+1)%3;
  }
  const hits = [], half = eco(state, data, 'hazardHalf') ? 0.5 : 1;
  for (let i = 0; i < hz.count && pool.length; i++) {
    const t = pool.splice(Math.floor(state.rng() * pool.length), 1)[0], el = t.side === 'u' ? t.x.stats.element : t.x.element;
    if (t.side==='u'&&(f??state.hanta)?.perks?.feather || hz.immune && el === hz.immune) { hits.push({ side: t.side, id: t.side === 'u' ? t.x.uid : t.x.eid, dmg: 0, immune: true }); continue; }
    const amt = t.x.maxHp * (hz.dmg ?? 0) / 100 * (t.x.boss ? 0.5 : 1) * (t.side === 'u' ? half : 1);
    const a = amt > 0 ? (t.side === 'u' ? (hurtUnit(state, data, t.x, amt, null, { kind: 'env', cause: hz.name }), state.lastLost) : hurtEnemy(state, data, t.x, amt, null, true, { kind: 'env', cause: hz.name })) : 0;
    if (hz.stun && !(t.x.boss)) t.x.stunLeft = Math.max(t.x.stunLeft ?? 0, hz.stun * (t.side === 'u' ? half : 1));
    hits.push({ side: t.side, id: t.side === 'u' ? t.x.uid : t.x.eid, dmg: Math.round(a) });
  }
  state.events.push({ type: 'hazard', icon: hz.icon, name: hz.name, line: hz.line, hits, immune: hz.immune ?? null }); dstat(state, 'hazard');
}

// ---------- 역전 · 부상 · 치료 (2026-11-27) ----------
const cbCfg = (state) => state.dataRef?.config?.gauntlet?.comeback ?? null;
const sideFrac = (list) => { let h = 0, m = 0; for (const x of list) { if (!x) continue; m += x.maxHp; h += Math.max(0, x.hp); } return m ? h / m : 0; };
/** 동물 자신의 역전 특성이 지금 켜져 있으면 { ...설정, dmg(쓰러진 수 곱) }. 키메라는 두 부모 중 먼저 맞는 것 */
function ownClutch(state, u) {
  const cb = cbCfg(state);
  if (!cb?.clutch || !u || u.down || u.resting) return null;
  const ids = u.kind === 'chimera' ? u.parts ?? [] : u.kind === 'base' ? [u.speciesId] : [];
  for (const id of ids) {
    const c = cb.clutch[id];
    if (!c || c.team || c.heal) continue;
    let on = false, k = 1;
    if (c.when === 'lowHp') on = u.hp / u.maxHp < c.at;
    else if (c.when === 'allyDown') { const downs = state.field.filter((x) => x && x.down).length; on = downs > 0; k = Math.min(2, downs); }
    else if (c.when === 'outnumbered') on = state.enemies.filter((e) => e.hp > 0).length > state.field.filter((x) => x && !x.down && !x.resting).length;
    if (on) return { ...c, dmg: (c.dmg ?? 0) * k, id };
  }
  return null;
}
/** 지금 켜진 역전 효과(자기 특성 + 베짱이 '마지막 노래' 같은 팀 효과) */
export function clutchOf(state, u) {
  if (!u || u.down || u.resting) return null;
  const own = ownClutch(state, u), team = state.clutchTeam ?? 0;
  if (!own && !team) return null;
  return { ...(own ?? {}), dmg: (own?.dmg ?? 0) + team };
}
/** 우리 동물이 때릴 때 곱: 투지 · 역전 찬스 · 역전 특성 · 흐물흐물 */
function upMult(state, u) {
  const c = clutchOf(state, u);
  const fa = state.form?.adv > 0 ? 1 + (cbForm(state)?.adv ?? 0) / 100 : 1, ro = state.routed?.u ? 1 - (state.dataRef?.config?.gauntlet?.rout?.teamDmg ?? 0) / 100 : 1;
  return fa * ro * (1 + (state.grit?.u ?? 0) / 100) * ((state.rallyBuff ?? 0) > state.time ? 1 + (cbCfg(state)?.rally?.dmg ?? 0) / 100 : 1) * (1 + (c?.dmg ?? 0) / 100) * (u.wobbly ? state.dataRef?.config?.genes?.miracle?.wobbleDmg ?? 0.5 : 1);
}
/** 매 틱: 투지(체력 차가 크면 지는 쪽 피해 +) · 역전 찬스(크게 밀리면 한 번 버튼) · 역전 특성 켜짐 알림 */
function comebackTick(state, data, g) {
  const cb = g.comeback;
  if (!cb) return;
  const us = state.field.filter((u) => u && !u.resting), uf = sideFrac(us), ef = sideFrac(state.enemies);
  const gr = cb.grit, gap = (a, b) => Math.max(0, Math.min(1, (a - b - gr.gap) / gr.span));
  const dg = state.duel ? dcfg(data).grit : null;   // 덱 대결: 투지는 양쪽 똑같이
  const gu = Math.round((dg ?? gr.uMax) * gap(ef, uf)), ge = Math.round((dg ?? gr.eMax) * gap(uf, ef));
  if (gu > 0 && !(state.grit.u > 0)) { state.events.push({ type: 'grit', side: 'u' }); say(state, '🔥 우리 편 투지!'); dstat(state, 'gritU'); }
  if (ge > 0 && !(state.grit.e > 0)) { state.events.push({ type: 'grit', side: 'e' }); say(state, '🔥 적도 이를 악묾!'); }
  state.grit = { u: gu, e: ge };
  // 적 증원(긴장감): 우리가 크게 앞서면 한 번, 문에서 적 하나가 더 나옴(보스 교전 제외) — 앞서도 끝까지 안심 못 함
  const rf = cb.reinforce, spec = state.plan[state.enc];
  if (rf && !state.duel && !siegeOn(state) && !state.reinforced && !spec?.boss && !eco(state, data, 'noReinforce') && state.encTime > rf.after && uf - ef > rf.gap && ef > 0) {
    state.reinforced = true;
    if (state.rng() < rf.chance && state.eSeats.includes(null)) {
      const ids = spec.ids.filter((id) => !data.enemyById[id]?.boss);
      const e = addEnemy(state, data, ids[Math.floor(state.rng() * ids.length)] ?? spec.ids[0], spec.wave, null);
      if (e) { e.hp = e.maxHp = Math.round(e.maxHp * rf.hp); e.gauge = 0; state.events.push({ type: 'reinforce', eid: e.eid }); say(state, '👿 적 증원!'); dstat(state, 'reinforce'); }
    }
  }
  // 적의 역전(대장의 함성): 적이 크게 밀리면 한 번 — 적 회복 + 몇 초 세짐. 이기고 있어도 끝까지 긴장
  const rc0 = cb.rally;
  if (rc0?.eHeal && !state.duel && !state.eRallyUsed && state.encTime > rc0.after && ef < rc0.below && uf - ef > rc0.gap) {
    state.eRallyUsed = true; state.eRallyBuff = state.time + rc0.dur;
    for (const e of state.enemies) if (aliveE(e)) healTo(state, e, e.maxHp * rc0.eHeal / 100, null, 'eRally');
    state.events.push({ type: 'eRally' }); say(state, '👿 적 대장의 함성!'); dstat(state, 'eRally');
  }
  // 역전 찬스: 한 교전에 한 번, 크게 밀릴 때 버튼(누르면 useRally)
  const rc = cb.rally;
  if (!state.duel && !state.rallyUsed && !state.rally && state.encTime > rc.after && uf < rc.below && ef - uf > rc.gap) { state.rally = { until: state.time + rc.window }; state.events.push({ type: 'rallyReady' }); }
  if (state.rally && state.time > state.rally.until) { state.rally = null; state.rallyUsed = true; state.events.push({ type: 'rallyGone' }); }
  // 역전의 깃발: 한 번 더(쓰고 나서 다시 크게 밀리면)
  if (state.rallyUsed && !state.rally && (state.rallyCount ?? 0) < 1 + (eco(state, data, 'rallyPlus') ?? 0) && (state.rallyCount ?? 0) > 0 && state.time > (state.rallyBuff ?? 0) + 3 && uf < rc.below && ef - uf > rc.gap) { state.rallyUsed = false; }
  // 마지막 노래(베짱이): 동료가 쓰러지면 모두 피해 +
  const downs = state.field.filter((x) => x && x.down).length;
  state.clutchTeam = downs > 0 ? state.field.filter((x) => x && !x.down && !x.resting && (x.kind === 'chimera' ? x.parts ?? [] : [x.speciesId]).some((id) => cb.clutch?.[id]?.team)).reduce((a, x) => a + Math.max(...(x.kind === 'chimera' ? x.parts ?? [] : [x.speciesId]).map((id) => cb.clutch?.[id]?.team ? cb.clutch[id].dmg : 0)), 0) : 0;
  for (const u of us) {
    if (u.down) continue;
    const ids = u.kind === 'chimera' ? u.parts ?? [] : u.kind === 'base' ? [u.speciesId] : [];
    const c = ids.map((id) => cb.clutch?.[id]).find(Boolean);
    if (!c) continue;
    const on = c.team ? downs > 0 : !!ownClutch(state, u);
    // 새벽 함성(수탉): 동료가 쓰러지면 모두 회복(교전마다 한 번)
    if (c.heal && downs > 0 && !state.roosterCalled) { state.roosterCalled = true; for (const x of us) if (!x.down) healTo(state, x, x.maxHp * c.heal / 100, u, c.name); state.events.push({ type: 'clutch', uid: u.uid, name: c.name, desc: c.desc, heal: true }); say(state, `${u.stats.name} ${c.name}!`); continue; }
    if (on && !u.clutchOn) { u.clutchOn = true; state.events.push({ type: 'clutch', uid: u.uid, name: c.name, desc: c.desc }); say(state, `🔥 ${u.stats.name} ${c.name}!`); dstat(state, 'clutch'); }
  }
}
/** 덱 대결 함성(2026-12-25): 라운드마다 한 번, side 'u' | 'e'. 우리 편 체력이 차고(밀릴수록 많이) 몇 초 세짐 · 상대는 잠깐 멈칫 */
export function duelShout(state, data, side = 'u') {
  if (!canShout(state, data, side)) return fail('notReady');
  const S = dcfg(data).shout, heal = shoutHeal(state, data, side);
  state.duel.shout[side] -= 1; state.duel.buff[side] = state.time + S.dur;
  const us = side === 'u' ? fighters(state) : state.enemies.filter(aliveE), them = side === 'u' ? state.enemies.filter(aliveE) : fighters(state);
  for (const x of us) setHp(state, x, Math.min(x.maxHp, x.hp + x.maxHp * heal / 100 * fieldHeal(state,x)), 'heal', null, side === 'u' ? 'rally' : 'eRally');
  for (const x of them) x.stunLeft = Math.max(x.stunLeft ?? 0, S.stun ?? 0);
  state.events.push({ type: 'duelShout', side, heal: Math.round(heal) }); say(state, side === 'u' ? '📣 우리 편 함성!' : '📣 상대 함성!');
  return { ok: true, heal };
}
/** 역전 찬스 쓰기(버튼): 모두 조금 회복 · 적 잠깐 멈춤 · 몇 초 피해 + */
export function useRally(state, data) {
  const rc = gcfg(data).comeback?.rally;
  if (!rc || !state.rally || state.phase !== 'fight') return fail('notReady');
  state.rally = null; state.rallyUsed = true; state.rallyCount = (state.rallyCount ?? 0) + 1; state.rallyBuff = state.time + rc.dur;
  for (const u of fighters(state)) healTo(state, u, u.maxHp * rc.heal / 100, null, 'rally');
  for (const e of state.enemies) if (aliveE(e)) e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? rc.stun * 0.5 : rc.stun);
  state.events.push({ type: 'rally' }); say(state, '⚡ 역전의 함성!'); dstat(state, 'rally');
  return { ok: true };
}
const STAGE_KEY = (u) => (u.kind === 'chimera' ? 'chimera' : u.kind === 'weak' ? 'weak' : u.stage);
/** 치료비(부상): 단계마다 다르고, 치료할수록 조금씩 오름 */
export function treatCost(state, data, u) {
  const inj = gcfg(data).comeback?.injury;
  if (!inj) return reviveCost(state, data);
  return Math.max(1, Math.round((inj.treat[STAGE_KEY(u)] ?? 10) * (1 + inj.treatUp * state.revives) * (state.tier ? 2 : 1) * (1 - Math.min(60, eco(state, data, 'treatCut') ?? 0) / 100)));
}
// 출전 칸 순서로 한 마리씩 일으키는 것과 같은 견적. 깃털은 부활 횟수를 올리지 않는다.
export function recoveryPlan(state, data) {
  if (state.phase !== 'regroup' || !campaign(state) || state.prelude) return null;
  const injured = unitsIn(state).filter(u => u?.resting);
  if (!injured.length) return null;
  const feathers = Math.min(state.feathers ?? 0, injured.length);
  const cost = injured.slice(feathers).reduce((sum, u, i) =>
    sum + treatCost({ ...state, revives: state.revives + i }, data, u), 0);
  const ready = fighters(state).length;
  const forgeReturn = needsFusion(state) && [...state.field, ...state.bench].some(fused);
  return { injured, ready, emergency: ready < 2, cost, feathers, forgeReturn };
}

export function recoverLineup(state, data) {
  const plan = recoveryPlan(state, data);
  if (!plan) return fail('notDown');
  if (state.gold < plan.cost) return fail('gold');
  for (const u of plan.injured) reviveUnit(state, data, u.uid);
  return { ok: true, n: plan.injured.length, cost: plan.cost, feathers: plan.feathers };
}

/** 치료(체력): 정비 때 금화로 체력을 채움. 다친 만큼 값(단계마다 가득 채우는 값 × 잃은 비율) */
export function healCost(state, data, list) {
  const inj = gcfg(data).comeback?.injury;
  if (!inj) return 0;
  const price = campPressure(state,data)?.medicine ?? 1;
  return list.filter((u) => u && !u.resting && u.hp < u.maxHp).reduce((a, u) => a + Math.ceil((inj.heal[STAGE_KEY(u)] ?? 5) * (1 - u.hp / u.maxHp) * price * (state.tier ? 2 : 1) * (1 - Math.min(60, eco(state, data, 'treatCut') ?? 0) / 100)), 0);
}
export function healUnits(state, data, uid = null) {
  if (state.phase !== 'regroup') return fail('notRegroup');
  const team = uid == null ? state.field : [...state.field, ...state.bench];
  const list = team.filter((u) => u && !u.resting && u.hp < u.maxHp && (uid == null || u.uid === uid));
  if (!list.length) return fail('full');
  const cost = healCost(state, data, list);
  if (state.gold < cost) return fail('gold');
  state.gold -= cost;
  for (const u of list) u.hp = u.maxHp;
  state.events.push({ type: 'potion', cost });
  return { ok: true, cost, n: list.length };
}
/** 봇 정비: 다친 출전 동물은 건강한 후보와 바꾸고, 금화가 있으면 큰 동물부터 치료, 체력이 많이 빠졌으면 치료 */
export function botRegroup(state, data) {
  for (let i = 0; i < SEATS; i++) {
    const u = state.field.find((x) => x.uid === state.seats[i]);
    if (!u?.resting) continue;
    const big = u.kind === 'chimera' || u.stage === 'spirit' || u.stage === 'adult';
    if (big && state.gold >= treatCost(state, data, u) + 10) { reviveUnit(state, data, u.uid); continue; }
    const bi = state.bench.findIndex((b) => b && !b.resting);
    if (bi >= 0) moveAnimal(state, data, { where: 'bench', index: bi }, { where: 'seat', index: i });
    else if (state.gold >= treatCost(state, data, u)) reviveUnit(state, data, u.uid);
  }
  const live = state.field.filter((u) => !u.resting);
  const frac = live.reduce((a, u) => a + u.hp / u.maxHp, 0) / Math.max(1, live.length);
  if (frac < .7 && state.gold >= healCost(state,data,live)) healUnits(state, data);
  else if (campaign(state)) {
    // 전원 치료비가 없어도 위태로운 앞줄부터 한 마리씩 살린다.
    for (const u of live.sort((a,b)=>colOf(a.seat)-colOf(b.seat) || a.hp/a.maxHp-b.hp/b.maxHp)) {
      if (u.hp/u.maxHp < .65 && state.gold >= healCost(state,data,[u])) healUnits(state,data,u.uid);
    }
  }
}

/** Is a merge of a onto b possible, and what would it be? (for the drag preview) */
export function mergeHint(state, data, from, to) {
  const at = (r) => (r.where === 'seat' ? state.field.find((u) => u.uid === state.seats[r.index]) ?? null : state.bench[r.index] ?? null);
  const a = at(from), b = at(to);
  if (!a || !b || a === b) return null;
  return mergeKind(a, b, data);
}
/** 각성 때 아직 안 뒤집힌 약점 하나를 뒤집음. { id, from, to } 또는 null */
export function flipOneWeak(state, data, u) {
  const i = (u.traits ?? []).findIndex((t) => t.kind === 'weak' && !t.flipped);
  if (i < 0) return null;
  const t = u.traits[i], d = data.traits?.[t.sp]?.weak?.find((x) => x.id === t.id);
  if (!d?.flip) return null;
  u.traits = u.traits.map((x, j) => (j === i ? { ...x, flipped: true } : x));
  (state.finds.flips ??= []).includes(t.id) || state.finds.flips.push(t.id);
  refreshMods(state, data);
  return { id: t.id, from: d.name, to: d.flip.name, desc: d.flip.desc };
}
/** 끌기 미리보기용: { kind, chance(%), cross(강이 다름) } */
export function mergeOddsG(state, data, from, to) {
  const at = (r) => (r.where === 'seat' ? state.field.find((u) => u.uid === state.seats[r.index]) ?? null : state.bench[r.index] ?? null);
  const a = at(from), b = at(to);
  if (!a || !b || a === b) return null;
  if (a.resting || b.resting || state.duel) return { kind: 'swap', chance: 100 };
  return mergeOdds(a, b, data, geneCtx(state, data));
}

/** 부활: 정비 때 금화를 내고 쉬는/쓰러진 동물을 바로 일으킴(체력 50%). 값은 부활할수록 오름. */
export const reviveCost = (state, data) => { const g = gcfg(data); return Math.round(g.reviveCost * (1 + g.reviveUp * state.revives) * (state.tier ? 2 : 1)); };
export function reviveUnit(state, data, uid) {
  if (state.phase !== 'regroup') return fail('notRegroup');
  const u = [...state.field, ...state.bench].find((x) => x && x.uid === uid);
  if (!u || !(u.resting || u.down)) return fail('notDown');
  const cost = state.feathers > 0 ? 0 : treatCost(state, data, u);
  if (state.gold < cost) return fail('gold');
  if (state.feathers > 0) state.feathers -= 1; else { state.gold -= cost; state.revives += 1; }
  u.resting = false; u.down = false; u.injured = 0; setHp(state, u, Math.max(u.hp, u.maxHp * 0.6), 'revive', null, 'revive');
  state.events.push({ type: 'revive', uid });
  return { ok: true, cost };
}
// No sale, no free animal. A parent becomes one of the ordinary draft choices.
export function rememberParent(state,data,uid,parent,keep=null){
  const bi=state.bench.findIndex(u=>u?.uid===uid);
  const u=bi>=0?state.bench[bi]:state.field.find(x=>x.uid===uid);
  if(!u || !u.parts?.includes(parent) || !data.unitById[parent])return fail('notFound');
  const reason=memoryBlock(state,data,u);
  if(reason)return fail(reason);
  if(bi>=0)state.bench[bi]=null;
  else{
    const seat=state.seats.indexOf(uid);
    if(seat<0)return fail('notFound');
    state.seats[seat]=null;
    state.field=state.field.filter(x=>x!==u);
  }
  if(state.star===uid)state.star=null;
  state.slimeMemory=parent;
  pinParent(state,data,state.offer,rollTraits,keep);
  refreshMods(state,data);
  state.events.push({type:'slimeMemory',uid,parent});
  return {ok:true};
}

/** 놓아주기: 동물을 덱에서 떠나보내고 금화 조금(마지막 한 마리는 못 놓음). */
export function releaseUnit(state, data, uid) {
  if (state.phase !== 'regroup') return fail('notRegroup');
  const bi = state.bench.findIndex((x) => x && x.uid === uid);
  const si = state.seats.indexOf(uid);
  if (bi < 0 && si < 0) return fail('notFound');
  if (si >= 0 && state.field.length <= 1) return fail('last');
  const who = bi >= 0 ? state.bench[bi] : state.field.find((u) => u.uid === uid);
  if (bi >= 0) state.bench[bi] = null;
  else { state.seats[si] = null; state.field = state.field.filter((u) => u.uid !== uid); }
  // 흑역사(약체 키메라)는 구경거리라 비싸게 팔림
  const price = who?.kind === 'weak' ? gcfg(data).sellWeak : gcfg(data).releaseGold;
  state.gold += price;
  if (who?.kind === 'weak') { state.events.push({ type: 'sold', uid, price }); }
  refreshMods(state, data);
  state.events.push({ type: 'release', uid });
  return { ok: true, price };
}

/** Leave the regroup for the next encounter. */
// A temporary young starter can cover a missed draft, never a substitute
// for the required fusion. The player confirms the exact swap before launch.
export function huntSupport(s,data) {
  const id=requiredPrey(s);
  if (!id || fieldHunter(s,data) || needsFusion(s)) return null;
  const species=predatorIds(id).find(k=>data.config.roster.starter.includes(k));
  if (!species) return null;
  const spare=s.field.length<fieldMax(s,data) && s.seats.includes(null);
  const rank=u=>Number(!u.resting && !u.down && u.hp>0)*8+Number(fused(u))*4+Number(!!u.soul)*2+u.hp/u.maxHp;
  const swap=spare ? null : [...s.field].sort((a,b)=>rank(a)-rank(b))[0];
  const seat=spare?s.seats.indexOf(null):swap?.seat;
  return seat>=0 ? {species,seat,swap} : null;
}
export function nextEncounter(state, data, support = null) {
  if (state.phase !== 'regroup') return fail('notRegroup');
  if (!fighters(state).length && !unitsIn(state).some(Boolean)) return fail('empty');
  if (!unitsIn(state).some(Boolean)) return fail('empty');
  if (needsFusion(state)) return fail('fusionRequired');
  // Lock the displayed formation before a temporary hunter takes a seat.
  const siegePlan=volleyPlan(state), brief=stageStrategy(state);
  if (requiredPrey(state) && !fieldHunter(state,data)) {
    const loan=huntSupport(state,data);
    if (!loan || support!==loan.species) return fail('hunterRequired');
    const {species,seat,swap}=loan;
    const u=prep(makeUnit(state,data,{kind:'base',speciesId:species,stage:'young',parts:null,traits:[]}));
    if (swap) state.field=state.field.filter(x=>x!==swap);
    state.field.push(u);
    state.seats[seat]=u.uid; u.seat=seat;
    state.huntLoan={uid:u.uid,seat,swap};
  }
  state.offer = null; state.relicOffer = null; state.prelude = false;
  startEncounter(state, data, siegePlan,brief);
  return { ok: true };
}

/** What the next encounter brings (for the preview). */
export function nextPreview(state, data) {
  const spec = state.plan[state.enc];
  if (!spec) return null;
  const n = {};
  for (const id of spec.ids) n[id] = (n[id] ?? 0) + 1;
  // 역할 수(🛡 벽·⚔ 돌파꾼·🏹 원거리·✚ 응원)와 짐작(hint): 돌파꾼이 많으면 'dive', 벽이 많으면 'wall'. 실제 성향은 숨김(가끔 엉뚱함)
  const g = gcfg(data), roles = { bruiser: 0, skirm: 0, ranged: 0, support: 0 };
  let divers = 0;
  for (const id of spec.ids) { const st = roleOfEnemy(g, id, data.enemyById[id]); roles[st] = (roles[st] ?? 0) + 1; if (g.enemyDivers.includes(kinOf(data, id)) || st === 'skirm') divers++; }
  // 적 대열(2026-12-04 정찰): 칸마다 { id, role } — 노멀은 다 보임, 하드는 1열만(뒤는 '?'), 하드코어·신계는 숨김
  const lay = enemyLayout(state, data, spec);
  const cells = lay.occ.map((id, k) => (id == null ? null : (state.hard && !state.tier && colOf(k)>0 || !state.duel && state.stage?.id==='stage-8' && k%3===state.enc%3) ? { id: null, role: '?' } : { id, role: rule(state, 'giants') && !data.enemyById[id]?.boss ? 'bruiser' : roleOfEnemy(g, id, data.enemyById[id]) }));
  if (state.tier) return { boss: spec.boss, roles: null, hint: null, hidden: true, cells: null, shape: null, list: Object.entries(n).map(([id, k]) => ({ id, n: k, name: data.enemyById[id]?.name ?? id, boss: !!data.enemyById[id]?.boss })) };
  const hint = (state.tLevel ?? 2) === 0 && !state.hard ? null : divers >= 2 ? 'dive' : roles.bruiser >= 2 && divers <= 1 ? 'wall' : 'mixed';
  return { boss: spec.boss, roles, hint, cells, shape: lay.shape, list: Object.entries(n).map(([id, k]) => ({ id, n: k, name: data.enemyById[id]?.name ?? id, flying: !!data.enemyById[id]?.flying, boss: !!data.enemyById[id]?.boss })) };
}

/**
 * 진영 대치 안내(정비 화면, 2026-12-04): 우리 진형 · 적 진형 · 유불리 · 줄 대결.
 * seats를 주면 그 자리로 놓았다고 치고 셈(끌고 있는 동안 미리 보기). 미리 보기가 없으면 null
 */
export function faceoff(state, data, seats = state.seats) {
  const p = nextPreview(state, data);
  if (!p || !p.cells) return p ? { hidden: true, boss: p.boss } : null;
  const fc = gcfg(data).formation ?? {};
  const us = seatStyles(state, seats), them = p.cells.map((c) => (c ? c.role : null));
  const u = shapeOf(us), e = p.shape, adv = shapeAdv(u, e, fc.beats);
  return { u, e, adv, win: counterOf(e, fc.beats), duel: laneDuel(us, them), cells: p.cells, us, boss: p.boss };
}

// ---------- player magic (교전 중 누름) ----------
export function spellBlockG(state, data, id) {
  const def = spellDef(data, id);
  if (!def || !state.spells.includes(id)) return 'locked';
  if (state.phase !== 'fight') return 'noFight';
  if (state.spellCd > 0 || spellCdLeft(state, id) > 0) return 'cooldown';
  if (state.mana < spellCost(state, data, def)) return 'mana';
  if (state.arc && def.needsEnemy && !state.enemies.some(aliveE))return 'noTarget';
  return null;
}

export function castG(state, data, id) {
  const why = spellBlockG(state, data, id);
  if (why) return fail(why);
  return inSeq(state,()=>applySpell(state,data,id));
}
function applySpell(state,data,id) {
  const def = spellDef(data, id), P = 1 + (eco(state, data, 'spellPower') ?? 0) / 100;
  const es = state.enemies.filter(aliveE), us = fighters(state);
  const pct = (e, p, bp) => e.maxHp * Math.min(90, (e.boss ? bp : p) * P) / 100;
  const hit = [];
  const stunE = (e, t) => { if (aliveE(e)) e.stunLeft = Math.max(e.stunLeft ?? 0, t); };
  const col = (e) => colOf(e.seat);
  let cut = false;
  switch (def.effect) {
    case 'meteor': {   // 무리 정리: 앞줄 전부 크게 + 가운데 줄 조금
      const row = es.filter((e) => col(e) === 0), mid = es.filter((e) => col(e) === 1);
      for (const e of (row.length ? row : es)) hit.push([e, pct(e, def.pct, def.bossPct)]);
      if (row.length) for (const e of mid) hit.push([e, pct(e, def.pct2 ?? 0, def.bossPct)]);
      break;
    }
    case 'chain': {   // 뒷줄 저격: 치료·응원·원거리 적부터 맞히고 기절(기술 끊기)
      const prio = (e) => (e.heal ? 0 : e.style === 'support' ? 1 : e.style === 'ranged' ? 2 : 3 + (e.boss ? 1 : 0));
      const order = [...es].sort((a, b) => prio(a) - prio(b) || col(b) - col(a));
      for (const e of order.slice(0, def.count)) { hit.push([e, pct(e, def.pct, def.bossPct)]); if (!e.boss) stunE(e, (def.stun ?? 0) * P); }
      break;
    }
    case 'wall': {   // 숨 돌리기: 앞줄 묶기 + 힘싸움 우리 쪽으로
      for (const e of es.filter((x) => col(x) === 0)) stunE(e, e.boss ? def.bossStun * P : (def.stun ?? def.hold * 0.6) * P);
      for (const c of state.clashes ?? []) c.push = Math.min(0.95, c.push + (def.clashPush ?? 0));
      break;
    }
    case 'guard':
      for (const u of unitsIn(state)) if (u) { if (u.down) { if (!skillRevivable(state, data, u)) continue; u.down = false; state.skillRevives = (state.skillRevives ?? 0) + 1; setHp(state, u, 0, 'revive', null, def.name); } healTo(state, u, u.maxHp * def.heal * P / 100, null, def.name, 'heal'); }
      state.allyBuffs.push({ stat: 'taken', percent: -def.shield, left: def.dur * P }); noteStatus(state, 'buff', null, unitsIn(state), 'shield', def.name, def.dur * P); break;
    case 'drum': state.allyBuffs.push({ stat: 'interval', percent: -def.haste, left: def.dur * P }, { stat: 'dmg', percent: def.dmg, left: def.dur * P }); noteStatus(state, 'buff', null, fighters(state), 'atk', def.name, def.dur * P); break;
    case 'hourglass':   // 시간 벌기: 느려지고, 차오른 행동은 되감김
      for (const e of es) { e.slowPct = Math.max(e.slowLeft > 0 ? e.slowPct : 0, def.slow); e.slowLeft = Math.max(e.slowLeft ?? 0, def.dur * P); e.gauge = Math.max(0, (e.gauge ?? 0) * (1 - (def.gaugeCut ?? 0))); }
      noteStatus(state, 'debuff', null, es, 'slow', def.name, def.dur * P); break;
    case 'gust':   // 보스 기술 끊기: 모든 행동 되돌림 + 보스 시전은 끊기 +N
      for (const e of es) { e.gauge = 0; if (e.boss) stunE(e, def.bossStagger ?? 0); }
      cut = raidSpellCut(state, data, def.cutPts ?? 2);
      break;
    case 'snare':   // 뒷줄 지키기: 덫을 깔고, 이미 뒷줄을 노리는 적은 바로 낚아챔
      state.snareT = state.time + def.dur * P;
      for (const e of es) if (e.diveMark?.uid && !e.boss) stunE(e, (def.catchStun ?? 0) * P);
      break;
    default: return fail('locked');
  }
  const broken=breakSeal(state,id);
  if(state.arc?.ward && state.arc.ranks[id]>=state.arc.ward)state.arc.openUntil=state.time+7;
  const hits = hit.map(([e, a]) => ({ eid: e.eid, dmg: Math.round(hurtEnemy(state, data, e, a, null, false, { big: true, cause: def.name, kind: 'magic' })) }));
  state.mana -= spellCost(state, data, def);
  state.spellCd = data.config.spells.globalCd; spellStartCd(state, data, id);
  state.spellCasts = (state.spellCasts ?? 0) + 1;
  const magic=magicCast(state,data,id,es,us,{
    hit:(e,n)=>hits.push({eid:e.eid,dmg:Math.round(hurtEnemy(state,data,e,n,null,false,{big:true,cause:def.name,kind:'magic'}))}),
    heal:(u,n)=>healTo(state,u,n,null,def.name,'heal'),
    cut:v=>{cut=raidSpellCut(state,data,v)||cut;},
  },broken);
  const areas = [];
  if (def.effect === 'meteor') {
    const targets = hit.filter(([, dmg]) => dmg > 0).map(([e]) => e);
    if (!targets.some(e => col(e) === 0)) areas.push(attackArea('all', targets));
    else for (const i of [0, 1]) areas.push(attackArea('column', targets.filter(e => col(e) === i)));
  }
  if (def.effect === 'chain') areas.push(attackArea('chain', hit.map(([e]) => e)));
  if (def.effect === 'wall') areas.push(attackArea('column', es.filter(e => col(e) === 0)));
  if (['hourglass', 'gust'].includes(def.effect)) areas.push(attackArea('all', es));
  state.events.push({ type: 'spell', id, hits, areas, ...magic, name: def.name, icon: def.icon, eids: es.map((e) => e.eid), cut });
  say(state, `마법 · ${def.name}`);
  void us;
  return { ok: true };
}

/** Stars for a finished run: clear / life kept (hard: always) / few animals knocked out. */
export function gauntletGoals(state, data) {
  const g = gcfg(data), sc = data.config.stars ?? { life: 60 };
  const clear = state.result === 'clear';
  return { clear, life: clear && (state.hard || state.life >= state.maxLife * sc.life / 100), time: clear && state.downs <= g.lowStars, lifeNeed: sc.life, downs: state.downs, downNeed: g.lowStars, gauntlet: true, hard: state.hard };
}

/** Run the whole stage with a simple bot (tests and balance). */
export function autoRun(state, data, pick = null) {
  let guard = 0;
  while (state.phase !== 'ended' && guard++ < 200) {
    while (state.phase === 'fight') {
      tickGauntlet(state, data, 0.5);
      state.events.length = 0;
      if (state.rally) useRally(state, data);   // 사람은 버튼을 누름
      if (state.cheerBot) { const c = [...(state.clashes ?? [])].sort((x, y) => x.push - y.push)[0]; if (c) cheerClash(state, c.uid, data); }   // 시험용: 사람처럼 밀리는 힘싸움을 톡톡 응원
      if (!state.noCommandBot && !commandTarget(state) && state.encTime > 2 && commandLeft(state, data) > 0) {   // 표적 찍기: 치유·뒷줄 → 약한 적
        const es = state.enemies.filter(aliveE), heal = es.filter((e) => e.heal), back = es.filter((e) => e.style === 'support' || e.style === 'ranged');
        const t = heal.length ? lowest(heal) : back.length ? lowest(back) : es.length ? lowest(es) : null;
        if (t) commandFocus(state, data, t.eid);
      }
      if (state.bossWarn) for (const u of fighters(state).filter(x=>marked(state.bossWarn,x))) tapShield(state, u.uid);   // 예고된 라인은 눌러서 막음
      for (const m of state.raidMarks ?? []) tapShield(state, m.uid);   // 레이드 표식도 누름
      { const c = state.enemies.find((e) => aliveE(e) && e.raid?.cast?.need != null); if (c && c.raid.cast.botTap == null) { c.raid.cast.botTap = 1; raidTap(state, data, { bot: true }); } }   // 보라 막대는 한 번만 톡
      if (state.mana >= 40 && state.spells.length) castG(state, data, state.spells[0]);
    }
    if (state.phase !== 'regroup') break;
    if (state.offer && !state.offer.taken) (pick ?? botPick)(state, data);
    botRegroup(state, data);
    if (state.botSeat) botArrange(state, data, state.botSeat);   // 시험용 자리 방식(2026-12-04): auto 추천 · smart 진형 맞수 · random 아무렇게
    if (!pick && needsFusion(state)) {
      const plan=forgeOptions(state,data).find(x=>x.ready);
      if(plan) forgeFusion(state,data,plan.key);
    }
    if (!nextEncounter(state, data, huntSupport(state,data)?.species).ok) break;
  }
  return state;
}

const RANK = { young: 0, teen: 1, adult: 2, spirit: 3 };
/** 봇: 대기석 동물을 합성(진화·영물·키메라) → 대기석끼리 진화 → 더 큰 동물이면 가장 어린 출전 동물과 바꿈 */
function botPlace(state, data, bi) {
  // 키메라 도전은 성공률 50% 이상일 때만(봇)
  const good = (to) => { const o = mergeOddsG(state, data, { where: 'bench', index: bi }, to); if (o?.kind === 'gradeUp' || o?.spiritPair) return false; /* 영물끼리 합성은 사람이 고름(봇 시험 기준 그대로) */ return !!o && (o.kind === 'evolve' || o.kind === 'spirit' || ((o.kind === 'chimera' || o.kind === 'reslime') && o.chance >= 50)); };
  for (let i = 0; i < SEATS; i++) if (state.seats[i] != null && good({ where: 'seat', index: i })) return moveAnimal(state, data, { where: 'bench', index: bi }, { where: 'seat', index: i });
  for (let j = 0; j < state.bench.length; j++) if (j !== bi && state.bench[j] && mergeHint(state, data, { where: 'bench', index: bi }, { where: 'bench', index: j }) === 'evolve') return moveAnimal(state, data, { where: 'bench', index: bi }, { where: 'bench', index: j });
  const u = state.bench[bi];
  const weak = state.field.filter((f) => f.kind === 'base' && !f.soul).sort((a, b) => RANK[a.stage] - RANK[b.stage])[0];
  if (u && weak && RANK[u.stage] > RANK[weak.stage]) return moveAnimal(state, data, { where: 'bench', index: bi }, { where: 'seat', index: weak.seat });
  return null;
}

export function botPick(state, data, prefer) {
  const o = state.offer;
  const young = [...state.field].filter((u) => u.kind === 'base' && NEXT[u.stage]).sort((a, b) => (b.soul ? 1 : 0) - (a.soul ? 1 : 0));
  const r = state.rng();
  const order = prefer ? [prefer, ...['globe', 'food', 'relic'].filter((k) => k !== prefer)] : r < 0.45 ? ['food', 'relic', 'globe'] : r < 0.75 ? ['relic', 'food', 'globe'] : ['globe', 'food', 'relic'];
  for (const k of order) {
    if (o.dropped === k) continue;
    if (k === 'food' && young.length && takeReward(state, data, 'food', young[0].uid).ok) return;
    if (k === 'relic' && o.relic && takeReward(state, data, 'relic', o.relic[0]).ok) return;
    if (k === 'globe') {
      const got = takeReward(state, data, 'globe', 0);
      if (got.ok) {
        const u = got.unit, bi = state.bench.indexOf(u);
        if (bi >= 0) botPlace(state, data, bi);
        return;
      }
    }
  }
}

// 보스 레이드(raid.js)가 쓰는 안쪽 함수들
setRaidApi({ fighters, hurtUnit, hurtEnemy, addEnemy, gcfg, isBack, lowest, laneOf, colOf, styleOf, uInterval, tacticOf });

// Confirm by uid, never by the card index. Recalculate before consuming either
// ingredient (the player may have moved or healed one since opening the forge).
export function forgeFusion(s,data,key) {
  const plan=forgeOptions(s,data).find(p=>p.key===key);
  if(!plan?.ready)return fail('notReady');
  const ref=u=>s.field.includes(u)?{where:'seat',index:s.seats.indexOf(u.uid)}:{where:'bench',index:s.bench.indexOf(u)};
  const recover=u=>{
    if(u.resting||u.down||u.hp<=0) {
      u.resting=u.down=false;
      u.injured=0;
      u.hp=Math.ceil(u.maxHp*.5);
    }
  };
  let a=plan.a,b=plan.b;
  if(!s.field.includes(a)) {
    const slot=s.field.length<fieldMax(s,data) ? s.seats.indexOf(null) : -1;
    const seat=slot>=0?slot:s.seats.indexOf(s.field.find(u=>u.resting)?.uid ?? s.field.at(-1).uid);
    const r=moveAnimal(s,data,ref(a),{where:'seat',index:seat});
    if(!r.ok)return r;
  }
  recover(a);
  if(plan.deploy) {
    refreshMods(s,data);
    return {ok:true,kind:'deploy',unit:a};
  }
  if(plan.assist) {
    if(plan.rebind) {
      // A carried legend is the sole survivor. Rebuild it from its own
      // component species instead of counting an imported unit as a new fusion.
      const original=a;
      a=prep(makeUnit(s,data,{kind:'base',speciesId:original.parts[0],stage:'adult',parts:null,traits:original.traits}));
      replace(s,original,a);
    } else if(!plan.retry)a=growTo(s,data,a.uid);
    if(plan.loan){
      const id=plan.rebind?plan.a.parts[1]:plan.retry?a.parts[0]:a.speciesId;
      b=prep(makeUnit(s,data,{kind:'base',speciesId:id,stage:'adult',parts:null,traits:[]}));
      s.bench.push(b);
    } else {
      recover(b);
      b=growTo(s,data,b.uid);
    }
  }
  const aid=plan.retry || plan.odds?.chance<100;
  const stones=s.stones??0;
  if(aid)s.stones=stones+1;
  const to=ref(a);
  const result=moveAnimal(s,data,ref(b),to);
  if(aid)s.stones=stones;
  if(plan.loan)s.bench.pop();

  return {...result,to};
}
