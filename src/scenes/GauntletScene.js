import {queueImpacts,hasImpact} from './impactSpells.js';
import { magicSetup, magicLine, magicHint } from './grimoire.js';
import { sealed, sealSteps, sealPreview, sealTip, cracks, pairReady, spellBook } from '../logic/spellTree.js';
import { runeArt } from './manaArt.js';
import { worldOpen, WORLD_KEYS, WORLD_IDS, WORLDS } from '../logic/worlds.js';
import { realmLines } from './realmBoard.js';
import { jobEffect, weaponImpact } from './professionFx.js';
import { volleyPlan, BARRIER_MANA } from '../logic/siegeVolley.js';
import { orderFor, campaignStage } from '../logic/enemyOrders.js';
import { guidance, strategyLines, strategyState } from './stageBrief.js';
import { huntSupport, stageStrategy } from '../logic/gauntlet.js';
import { huntGuide, huntMode, requiredPrey, predatorIds, fieldHunter } from '../logic/predators.js';
import { showPredators } from './huntUi.js';
import { autoReport, fightNote, inviteNow } from '../logic/storyFights.js';
import { challengeLine } from '../logic/stageJourney.js';
import { FX_FILE, CELL_W, CELL_H } from '../rig/actionFrames.js';
import { josa } from '../logic/josa.js';
import { captionRise } from './battleMessages.js';
import {lob} from '../logic/terrain.js';
import { groundPose, groundLayer } from './livingGround.js';
import { pathIndex, routeOffset } from '../logic/routes.js';
import { laneHud, openBoard, laneAdvice, rallyChoice } from './laneBoard.js';
import { lane as activeLane, post } from '../logic/lineup.js';
import { tacticLines } from '../logic/tacticReport.js';
import { lineSummary } from '../logic/lanes.js';
import { fsGap } from './fullscreenBtn.js';
import { storyOf } from '../logic/stageStory.js';
import { phoneLayout } from '../logic/reading.js';
import { fitLine, readDetails } from './readingUi.js';
import { activeBonds } from '../logic/mods.js';
import { pressureAt } from '../logic/campaignPressure.js';
import { helpButton, showSystemGuide } from './systemGuideUi.js';
import { resourceZone, resourceText } from './resourceUi.js';
import { slimePaths, slimeRoles, originalSlime } from '../logic/slime.js';
import { slimeWorkshop, onSlimeCover, onSlimeEcho } from './SlimePaths.js';
import { catastrophe } from './lineageFX.js';
import { bossCast, castBeat, drawnBoss, stillStroke } from './animalMotion.js';
import { queueBoarFx } from './boarFx.js';
import { StageLoad, bossesAhead, dropFarBosses } from './stageLoad.js';
import { Alert } from './alert.js';   // 싸우는 동안의 서 있는 자세·잔걸음·움찔(2026-12-28)
import { FightHud } from './fightHud.js';   // 싸울 때 화면 비우기(2026-12-28)
import { ellipse as oval, dotWave } from './dotShapes.js';   // 발밑 고리·거품을 도트로(5스테이지)
import { flinch, FALL } from '../logic/bossAwe.js';
import { BossAwe, dropAwe } from './bossAwe.js';   // 보스의 압도적인 힘(2026-12-28)
import { StageDepth, heartCrown } from './stageDepth.js';   // 화면 바로 앞에 서는 것(2026-12-28)
import { stageLight } from './stageLight.js';   // 스테이지 빛·몸 모양 그림자·맞는 순간의 빛(2026-12-28)
import { FuseStage } from './fuseStage.js';
import { fuseCfg, tasteCfg } from '../logic/fuse.js';
import { destinyCard, destinyMark, destinyWarn } from './destinyUi.js';
import { HantaStage, queueHanta, dropHanta, hantaSpot, clashFeet, setRoom, bgKey as hantaBg } from './hantaStage.js';   // 한타 전장(2026-12-26)
import { hantaOn, bigOf } from '../logic/hanta.js';
import { siegeOn, sieging, sneaking, guarding, eyedBy, siegeLimit } from '../logic/siege.js';   // 성문 대 차원문(2026-12-26)
import { aimAt, aimFace, staleDash, inReach } from '../logic/aim.js';
import { lineShiftX } from './siegeStage.js';   // 화면 관리: 이펙트 예산과 보스 그림 창고(2026-12-26)
import { queueBossKit, terOf, kitWind, kitHit, kitHit2, kitCast, kitRaid, kitWarn, isTerrain, boarRunDust } from './bossKit.js';   // 직접 그린 보스 기술마다 다른 이펙트(2026-12-25)
import { bossMoveBook } from '../logic/bossMoves.js';
import { marked, shapeNames, bossArts } from '../logic/bossArts.js';
import { raidTapMax } from '../logic/raid.js';
import { alphaClip, alphaPlan, softStrike } from '../logic/alphaImpact.js';
import { TIERS, GATHER, tierOf, reactOf, actionFx } from '../logic/blowTiers.js';   // 평타·강타·스킬·필살기의 연출 크기 · 성장 단계 배율
import { contactGap, stayFor, pushShare, allowed, easeSep, easeRoom, LEAN } from '../logic/spacing.js';
import { queueShots, flyShot, muzzle, shotClip, shotOf, castAid } from './shots.js';
import { shotCount } from '../logic/shotKind.js';
import { applyStroke, beginStroke, releaseStroke, strikeFor, attackClip, exchangePath } from './animalMotion.js';
import { perfectWindow, fieldMax, withConfig, scoutSeat } from '../logic/gauntlet.js';
import { FrameWatch, writeLight } from '../logic/power.js';
import { leaderOf, leaderSkill, leaderLine } from '../logic/leader.js';   // 리더 스킬(2026-12-17)
import { entryProgress, runFraction } from './engagement.js';
import { advanceLine, battleShare, lineX, followBreakthrough, facing, toward } from './battleLine.js';
import { TeamPlay } from './TeamPlay.js';
import { showGrowing } from './growthShow.js';   // 자라는 순간
import { GateBars } from './gateBars.js';   // 성벽·차원문 체력
import { GuardActs } from './guardActs.js';   // 서로 지키기(2026-12-27)
import { RoleActs, queueRoleFx } from './roleActs.js';   // 역할 박자(2026-12-29)
import { RelayStage, queueReactFx } from './relayStage.js';   // 이어치기(2026-12-30)
import { relayOn } from '../logic/relay.js';
import { keepReacts } from '../logic/relayInfo.js';
import { flagDue, setFlag, flagOf, flagAid, dropFlag, learnOf, learnGold } from '../logic/climb.js';   // 깃발 · 배움(2026-12-30)
import { stampRank, flagPlate } from './defeatUi.js';
import { goalStart, tasteCut, Prologue } from './prologue.js';   // 맛보기(2026-12-30)
import { prologueState, prologueKinds, PROLOGUE } from '../logic/prologue.js';
import { queueCuts, cutsReady, faceClash, dropCuts, queueFaces } from './fuseCut.js';   // 얼굴 컷(2026-12-30)
import { brushTitle, dropBrush } from './brushTitle.js';
import { EL_INK } from './relayStage.js';
import { roleCfg } from '../logic/roleBeats.js';
import { needsFusion, deployed, wardLayers } from '../logic/fusionForge.js';
import { draftCards, deckBook, forgeBook, draftRole } from './DeckPreview.js';
import { arrivalStage, campaign, featured, relicLink, teamLinks, bossPlan } from '../logic/deckChoices.js';
import { reachOf, foeReach, reachPx, meleeExtra, standOff, closeInX } from '../logic/reach.js';   // 동물마다 사정거리(2026-12-25)
import { drivePlan, drivePose, recoil, footwork, pursuit, chaseFlank, followDash, dashBounce, arrivalMs, walkTo, whereAt } from './frontline.js';
import { pickGait, planFor, gaitFor, footing, stepGait, carryGait, lockClip, clearGait, plantTick, reducedMotion, bodyPxOf, STEP_OFF, RUN_DIST, RUN_SPEED, GAIT_RUN } from '../logic/gait.js';
import { unitSizeFix } from './unitSize.js';
import { GAUNTLET_UNIT_SCALE, stageTarget, truthScale } from '../logic/bodySize.js';
import { BattleMotion } from './BattleMotion.js';
import { SignatureCut } from './SignatureCut.js';
import { huntingMove, travel, stageArt, backdrop } from './combatStyle.js';
import { areaFx } from './areaFx.js';
import { LESSONS, finishCombatAction, skipCombatLesson, tickCombatLesson } from './tutorialCombat.js';
import { clearSkippedLesson } from '../logic/tutorialReward.js';
// 연전 화면(2026-11-26): 다키스트 던전 + 유니콘 오버로드 느낌.
// 교전 = 양쪽 앞줄·뒷줄이 마주 서서 실시간 자동 전투. 행동 게이지(파란 줄)가 차면 한 마리씩 앞으로 튀어나와 침.
// 필살기·속성·기술은 화면이 어두워지며 공격자와 표적이 크게 당겨져 보이고(클로즈업) 잠깐 느려짐.
// 교전이 끝나면 정비: 회복, 보상 3개 중 1개, 끌어서 자리 바꾸기·합성, 다음 교전 미리 보기.
import Phaser from 'phaser';
import { storeAction, training, SOUL_REWARD, FIRST_SEALS, REPEAT_SEALS } from '../logic/soulStore.js';
import { buildData } from '../logic/data.js';
import { battleOptions, settleRun, writeSave, carryCandidates, setCarry, takeOutForRun, talentPoints } from '../logic/meta.js';
import { storyPool, storyPending, storyReward } from '../logic/stageStory.js';
import { turnEnd, turnStart, turnUsed } from '../logic/playTurn.js';
import { RUN_SAVE_AT, runSaveDue, keepRun, clearRun, savedRunOf, savedRegroup, savedRunKinds } from '../logic/runSave.js';
import { VIEW, fieldTrainView, unitTrainView, trainHintText, healAllView, goldSpendHint, isShown, doneLabel } from '../logic/doneState.js';
import { DONE_TEXT } from './doneUi.js';
import { clearBarLane } from '../logic/battlefield.js';
import { commandPreview, wetlandTip, wetlandLine, factorColumns } from '../logic/gauntlet.js';
import { resumeFlag, freePicks, diveMove, previewAnimal, starterChoices, frontSuggestion, swapStarter, startStageOf, encCount, tutorGrow, homeCol, globeAdvice, COL_NAMES, COL_ICONS, roleOfEnemy as roleOfEnemyS, formOfIds, formOfField, faceoff, seatStyles, stageTier, createGauntlet, tickGauntlet, takeReward, moveAnimal, mergeHint, mergeOddsG, useRally, treatCost, recoveryPlan, recoverLineup, healCost, healUnits, clutchOf, nextEncounter, nextPreview, castG, spellBlockG, unitsIn, gcfg, clashOfU, clashOfE, startEncounter, styleOf, canStance, cyclePrefStance, reviveUnit, releaseUnit, reviveCost, cycleTactic, tacticOf, TACTIC_LABEL, TACTICS, setPlan, statLine, cycleBuild, buildSet, BUILDS, tapShield, setStar, GOD_RULES, godRuleOf, weekKey, recommendSeats, cheerClash, holdClash, clashUlt, clashUltName, armUlt, ultReady, ultNeed, hasUltG, encFactors, buyExtraReward, extraCost, rerollGlobe, globeRerollCost, recommendReward, relicsFull, relicMax, buyPotion, trainUnit, trainCost, laneOf, mealInfo, canReviveSkill, squadSizes, commandFocus, commandLeft, commandTarget, globeOdds, setWish, DAILY_RULES } from '../logic/gauntlet.js';
import { queueBossFx, bossWarnMarks, bossSlamFx, bossWarnColor } from './bossfx.js';   // 보스 필살기 보스별 연출(2026-12-02)
import { spellDef, spellCost } from '../logic/spells.js';
import { hintContext, pickHints } from '../logic/hints.js';   // 패배 힌트
import { spellCdLeft, spellWhy } from '../logic/magic.js';   // 마법 개편: 재사용 대기·쓸 만한 때
import { spellColor } from './manaArt.js';
import { SpellFX } from './spellfx.js';
import { spendMsg } from '../logic/spendMsg.js';
import { prepAnimal } from '../logic/prepAnimal.js';
import { showPrepAnimal } from './prepAnimalUi.js';
import { showAnimalDetail } from './animalDetail.js';   // 동물 상세보기(정비 메뉴 · 전투 중 꾹 누르기)
import { globeNeedsSpin, markGlobeSpun, beginGlobeSpinSession, isGlobeSpinCurrent, endGlobeSpinSession } from '../logic/globeSpin.js';
import { duelData, myDuelDeck, myDuelBench, duelCompanion, DUEL } from '../logic/duel.js';
import { duelPanel, duelPlanButtons, planHintLine, planReveal, shoutUi, shoutTick, shoutFx, dropShout, heatFx, dropHeat, redraw as duelRedraw } from './duelUi.js';
import { unitRig, enemyRig, dotDataFor, playAttack, ATTACK_MOTIONS, queueMotionSheets, dropMotionSheets, stageEnemyIds, mixArtIds, enemyFace, enemyFaceRig, enemyPortraitFlip } from './rigs.js';
import { FX, ambient, weather } from './fx.js';
import { showGrowthCard, xpBar } from './growthUi.js';   // 싸우며 크기
import { jobOf, JOBS, xpCfg } from '../logic/growth.js';
import { sfx, sfxSpirit, unlockAudio, isMuted, setMuted, warmSfx, voiceLine, animalSfxSpecies, BASE_ANIMAL_IDS } from './sfx.js';
import { bgmFight } from './bgm.js';
import { musicToggleButton } from './musicBtn.js';
import { vibe, setVibe, soundMode, soundLabel, materialOf, MAT_SFX, calmFlash } from './feel.js';
import { isHybrid, dutyOf, JOB_ICON } from '../logic/hybrid.js';   // 하이브리드 키메라
import { queueUltFx, dropUltFx } from './ultActs.js';   // 영물·키메라 시그니처 필살기
import { queueArt, hasLazyArt } from './lazyArt.js';   // 손맛 1단계: 진동(끌 수 있음)
import { dashPlan, dashOffset, dashBusy, smooth, strideCurve } from '../logic/dashMotion.js';
import { button, panel, style, titleStyle, unitToken, hex, COLORS, speciesImage, pixIcon, relicIcon, hideTip, drawPanel, drawBadge, drawBubble, cardImage, nicheImage, twinkle } from './ui.js';
import { PAL, TXT, TYPE, RADIUS, BORDER } from './tokens.js';
import { spellGrid, spellLabel } from './spellBar.js';
import { confirmBox, mergeConfirmBox } from './widgets.js';
import { addGuideButton, craftPrompt, afterMerge, dropWhyText } from './guideUi.js';   // 초보자 안내(영물·키메라)
import { mergePreview, mergeResultView, needsMergeConfirm } from '../logic/merge.js';
import { Globe, HAB_SPOT } from './globe.js';
import { skinImage } from './uiSkin.js';
import { dotOn, dotify } from './dotfx.js';
import { stageProfile, hitsOf, bodyOf, mcfg } from '../logic/matchup.js';
/** 이름표 아이콘(2026-12-05): 동물은 때리는 유형(🐾🦷👊🐏🪶💧✨), 적은 몸(🧶🪨🦴👻🪽🍄) */
const hitIcons = (u, D) => hitsOf(u, D).map((h) => mcfg(D).hits[h]?.icon ?? '').join('');
const bodyIcon = (e, D) => mcfg(D).bodies[e.body ?? bodyOf(D, e.id)]?.icon ?? '';
const LEADER_STRIP_W = 30;   // 위쪽 띠 맨 앞 👑(리더 스킬) 한 칸 너비
import { bfOf, fightLaneY, laneSpread, laneBounds, labelFull, labelBar, LABEL_HOLD, sideForward, enemyLookOf, tintToward } from '../logic/battlefield.js';
import { MidStage } from './midstage.js';
import { SkillFX } from './skillfx.js';
import { UltStage, ULT_INK } from './animalUlts.js';
import { KitStage } from './kitFx.js';   // 스킬셋 장면
import { trueAura, queueTrue, dropTrue } from './trueAura.js';   // 진키메라 아우라
import { recallMix } from './kitUi.js';
import { kitGain, kitOf } from '../logic/kits.js';   // 필살기 무대: 쓰는 동물을 밝힌 뒤 전장에서 벌어지는 큰 장면
import { UltField } from './ultField.js';
import { UltFX } from './ultfx.js';   // 역할별 필살기 화면(브루저 제어·딜러 화려한 피해·서포터 함정·장판·깃발)
import { RaidFx, showBossCard } from './raidfx.js';   // 보스 레이드 예고(시전 막대·표식·장판)
import { CombatClarity, summaryRows } from './clarity.js';
import { newMeter, meterPull, meterEvent, meterMerge, meterLeaders, meterLink, meterNameOf } from '../logic/meter.js';
import { MeterHud, LiveMeter, showMeterCard } from './meterUi.js';   // 딜 미터기(2026-11-28)
import { updateFormationUi, hybridIcons } from './formationUi.js';
import { enterFaceoff, exitFaceoff, dragFaceoff, faceoffOn, verdictLine, shapeName } from './faceoffUi.js';   // 진영 대치(2026-12-04)
import { seatNote } from '../logic/faceoff.js';
import { reportFight } from '../net/ladder.js';   // 서버 등수(2026-12-09)
import { liveBegin, liveTick, liveLock, liveRegroup, liveGo, liveFinish, liveQuit } from './liveDuelUi.js';   // 실시간 대결(2026-12-09)
import { gradeOdds, oddsLine, gradeDef, gradePips } from '../logic/spiritGrade.js';   // 신화급 등급(반딧불~은하수)
import { previewChimeraGrade, chimeraGradeLine, spiritGalaxyChance, isTrue, TRUE_GRADE } from '../logic/chimeraGrade.js';   // 키메라 등급
import { disguiseRig, slimeAura, onSplit, splitArrive, onSwallow, onCopy, onReform, onGone, slimeCard } from './slimeUi.js';   // 슬라임 반전

// 작전 한 줄 설명(7살도 알게)
const TACTIC_TIP = { hold: '앞에서 힘싸움', guard: '뒤 친구를 막아 줌', help: '앞 싸움을 도움', hunt: '적 뒷줄을 노림', intercept: '달려드는 적을 막음', front: '앞 친구를 응원', back: '뒤 친구에게 보호막' };
const PLAN_BTNS = [['front', '💪 앞싸움'], ['hunt', '🎯 노리기'], ['guard', '🛡 지키기']];
const STANCE_NAME = { tank: '🛡 탱', deal: '⚔ 딜', support: '✚ 서폿' };
const STANCE_COL = { tank: PAL.gold, deal: PAL.danger, support: PAL.success };
const ULT_JOB = { bruiser: JOB_ICON.tank, dealer: JOB_ICON.deal, buffer: JOB_ICON.support, technician: JOB_ICON.support };
const STYLE_ICON = { bruiser: '🛡', skirm: '⚔', ranged: '🏹', support: '✚' };
const ROLE = { bruiser: '🛡 막기', dealer: '⚔ 때리기', technician: '🎯 기술 때리기', buffer: '🎺 응원하기', weak: '약체' };
const unitViewKey = u => `${u.uid}:${u.kind}:${u.speciesId}:${u.stage}:${u.copy?.id ?? ''}:${u.slimeRole ?? ''}`;
const MERGE_NAME = { evolve: '진화', spirit: '신화급!', gradeUp: '✦ 등급 올리기!', truth: '✦ 진키메라 확정!', chimera: '키메라!', weak: '🧬 슬라임…', reslime: '🫠 다시 합성', swap: '자리 바꾸기' };
// 자리: 0~2 앞줄, 3~5 뒷줄. 세 줄 깊이(위·가운데·아래)를 살짝 엇갈려 세움
// 3×3 자리(seat = 열×3 + 라인): 1열 브루저 · 2열 딜러 · 3열 응원. 정비 때 칸, 교전 때는 라인별로 가운데에 모여 붙음
// 원근(2026-11-27 사용자 "성문 앞 땅 위에서 배치하는 느낌, 입체감"): 위 라인 = 멀리(작고 가운데로 모임), 아래 라인 = 가까이(크고 넓게)
// 2026-11-27 사용자 "멀리 위치하면 너무 작아지는데 원근감은 살짝만": 크기 차이 0.8~1.07 → 0.94~1.03(먼 쪽이 가까운 쪽의 약 91%)
const depthAtY = (y) => Math.max(0, Math.min(1, (y - 300) / 235));
const scaleAtY = (y) => 0.94 + depthAtY(y) * 0.09;
const LANE_Y = [290, 398, 510], LANE_S = LANE_Y.map(scaleAtY);
const COL_X = { u: [520, 372, 224], e: [760, 908, 1056] };
const PERSP_CX = { u: 372, e: 908 };
// 바닥 사다리꼴은 크기와 따로: 먼 줄이 가운데로 조금 모이는 정도만(땅 위에 선 느낌은 남김)
const perspX = (side, x, s) => PERSP_CX[side] + (x - PERSP_CX[side]) * (0.86 + 0.14 * (s - 0.94) / 0.09);
const seatXY = (side, seat) => { const c = Math.floor((seat ?? 1) / 3), l = (seat ?? 1) % 3; const sc = LANE_S[l]; return { x: perspX(side, COL_X[side][c] ?? COL_X[side][0], sc) + sideForward(FORM_BF, side, l), y: LANE_Y[l], s: sc }; };   // 비스듬한 대형: 위 줄이 적 쪽으로 살짝 앞(public/data/battlefield.json formation)
/** 힘싸움 막대 판 기본값(화면 오른쪽 가장자리, public/data/battlefield.json clashPanel로 덮어씀): cx 가운데 x · y0 첫 줄 y · gap 줄 간격 · w·h 판 크기 · barW 막대 길이 */
// UI 2차 전투 화면 자리표(1280×720): 위 상태 판 · 아래 단추 줄 · 마법 판
const HUD2 = { x: 176, y: 60, w: 928, h: 46, barX: 290, barW: 802, timeY: 72, flowX: 430, flowW: 520, flowY: 93 };
const BAR = { y: 662, h: 48, music: 432, mute: 496, cmd: 620, speed: 748 };   // 음악·소리는 정비 때도 보임 → 정비 판(x 660~)과 대기 칸(~375) 사이
const SPELL = { x: 936, y: 608, w: 332, h: 108 };
const CLASH_PANEL = { cx: 1194, y0: 250, gap: 110, w: 156, h: 100, barW: 136 };   // 2026-11-29: 응원 타이밍 줄이 잘 보이고 누르기 쉽게 더 크게   // 2026-11-29: 막대 아래 타이밍 줄이 들어가며 조금 커짐
// 응원 타이밍 놀이: 바늘이 왕복하는 시간(초)·과녁 너비(막대 대비)·완벽 범위
const CHEER_T = { period: 1.35, zone: 0.3, perfect: 0.06 };   // 2026-11-29 "응원 터치가 잘 안 보여, 어? 하고 누르기 쉽게": 조금 느리고 과녁 넓게
/** 힘싸움 밀고 밀림이 화면에서 움직이는 폭(px, 2026-12-13 스모처럼 밀어내기 — 예전 ±20) */
const CLASH_PUSH_PX = 46;
const CLASH_GAP = 60;   // 힘싸움 둘이 서로 가리지 않게(이마를 맞댈 만큼만 붙음)
// 교전 라인 y(2026-11-27 선생님 "땅 부분에서 싸우게"): 예전 [318, 418, 518](위 라인이 하늘에 떠 보임) → 배경마다 땅 높이에 맞춰 내림.
// 값은 public/data/battlefield.json, 계산은 logic/battlefield.js. 아래 값은 장면이 열릴 때(create) 그 배경 값으로 바뀜
let FIGHT_LANE_Y = [318, 418, 518], LANE_SPREAD = 44, LANE_B = { min: 300, max: 540 }, FORM_BF = null;
const setFightLanes = (bf, art) => { FORM_BF = bf; FIGHT_LANE_Y = fightLaneY(bf, art); LANE_SPREAD = laneSpread(bf, art); LANE_B = laneBounds(bf, art); };
const FIGHT_COL_X = { u: [548, 430, 310], e: [732, 850, 970] };
const fightXY2 = (side, seat) => {
  const c = Math.floor((seat ?? 1) / 3), l = (seat ?? 1) % 3, y = FIGHT_LANE_Y[l];
  return { x: (FIGHT_COL_X[side][c] ?? FIGHT_COL_X[side][0]) + sideForward(FORM_BF, side, l), y, s: scaleAtY(y) };
};
// 사거리 자리(2026-12-05 "달려나가서 사거리 시스템", 히어로즈 차지처럼): 교전이 시작되면 모두 앞으로 달려 나가 제 사거리에서 멈춤.
//  근접(사거리 1)은 맞붙는 곳 바로 뒤까지 달려가고, 사거리 3·4는 그만큼 떨어져 섬. 같은 사거리끼리는 열 순서대로 반 발짝씩 뒤.
//  근접 딜러 → 원거리 딜러 → 응원 순서로 한 무리. 전선이 움직이면 세 줄 모두 따라감
//  2026-12-25 쏘는 동물은 제 사정거리(config.gauntlet.reach)만큼 물러서 섬: 독수리는 멀리, 뱀은 가까이. 표적이 더 멀면 닿을 때까지 걸어가서 쏨(closeIn)
const RANGE_GAP = { 1: 84, 2: 116, 3: 146, 4: 168, 5: 220 }, RANGE_COL = 23;
let REACH_D = null;   // 사정거리 표가 든 자료(장면이 열릴 때 넣음)
const tilesOf = (side, o) => (side === 'u' ? reachOf(o, REACH_D) : foeReach(o, REACH_D));
/** 교전 시작 때 성문·차원문에서 뛰어나와 자리 잡는 시간(초, 화면 시간) */
const SORTIE = 1.21;
const rangeOf = (side, o) => {
  if (side === 'e') return o.style === 'support' ? 5 : o.style === 'ranged' || (o.range ?? 1) > 1 ? 3 : 1;
  const st = styleOf(o), r = Math.max(1, Math.min(4, o.stats?.range ?? 1));
  return st === 'support' ? 5 : st === 'bruiser' ? 1 : r;
};
/** 한타 전장에서는 줄 싸움 말풍선을 띄우지 않음(돌격·보물·필살기·보스만 크게) */
const HANTA_QUIET = new Set(['pin', 'slip', 'suppress', 'rout', 'openRun', 'vanguard', 'flank', 'isolate', 'gang', 'focus', 'formation', 'diveMark', 'advance', 'grit']);
const fightHome = (side, o, state) => {
  if (state?.hanta) { const p = hantaSpot(state, side, o, styleOf, standOff(reachPx(tilesOf(side, o), REACH_D))), y = p.y - (FORM_BF?.foot ?? 34); return { x: p.x, y, s: scaleAtY(y) }; }
  const seat = o.seat ?? 1, c = Math.floor(seat / 3), l = state ? activeLane(state,o) : seat % 3;
  let y=FIGHT_LANE_Y[l];
  const p=state&&post(state,o);
  if (p?.to!=null) {
    const t=Math.min(1,Math.max(0,(state.encTime-p.start)/(p.end-p.start)));
    y+=(FIGHT_LANE_Y[p.to]-y)*t*t*(3-2*t);
  }
  const rg = rangeOf(side, o), dist = (rg > 1 && rg < 5 ? standOff(reachPx(tilesOf(side, o), REACH_D)) : RANGE_GAP[rg]) + c * RANGE_COL * (rg === 5 ? .5 : rg > 2 ? .6 : 1);
  return { x: (side === 'u' ? 640 - dist : 640 + dist) + sideForward(FORM_BF, side, l) * (rg === 5 ? 0 : rg > 2 ? .5 : 1), y, s: scaleAtY(y) };
};
// 대기석 자리(2026-12-11 "대기석이 많아지면 작전창이 가려짐 → 두 줄로"): 5칸까지는 한 줄, 넘으면 두 줄(작게)로 왼쪽 아래 안에서만
const BENCH_ONE = 4;
let benchN = 0;   // 지금 대기석 수(정비 화면을 그릴 때 맞춤)
const BENCH = (i, n = benchN) => {
  if (n <= BENCH_ONE) return { x: 120 + i * 104, y: 642, s: 0.72, box: 92 };
  const cols = Math.ceil(n / 2), dx = Math.min(104, 416 / Math.max(1, cols - 1));
  return { x: 96 + (i % cols) * dx, y: i < cols ? 612 : 678, s: 0.5, box: 62 };
};
const benchTop = (n = benchN) => (n <= BENCH_ONE ? 604 : 572);
const BIRTH_MS = 2360;   // 영물·키메라가 태어나는 장면 길이
const UNIT_SCALE = GAUNTLET_UNIT_SCALE;   // 2026-12-25 시안 확인 뒤 동물·키메라 표시를 10% 키움(예전 0.34)
/** 이만큼(px/초)보다 빨리 움직일 때만 걷기 동작(2026-11-27 "가만히 걷고 있지마": 자리 고르기로 조금씩 밀리는 걸 걷기로 보이던 문제) */
const WALK_PX = 19;
/** 치고 빠지기 시간표는 logic/dashMotion.js (거리에 따라 닿는 시간, 출발은 부드럽게) */
/** 교전 뒤 제자리로 걸어가는 빠르기(px/초) */
const HOME_WALK = 150;
/** 설 자리로 달려가는 가장 빠른 속도(px/초, ×배속). 2026-12-12 "순간이동 하지 않게 — 항상 뛰어서" */
const RUN_MAX = 345;
/** 화면 기본 확대(main.js): 큰 화면·폰은 내부 해상도를 K배로 그리고 카메라를 K배 확대함. 카메라 연출은 늘 이 값을 기준으로(2026-11-28 폰에서 이기면 화면이 작아지던 문제: 확대를 1로 되돌리고 있었음) */
const camK = () => window.__K ?? 1;
/** 도움 효과 색·그림 글자: 회복 초록 · 보호막 하늘 · 세짐 주황 · 단단 파랑 · 빨라짐 노랑 · 해제 흰색 */
const AID = {
  heal: { col: 0x7dff9a, hex: '#7dff9a', icon: '✚' }, shield: { col: PAL.info, hex: '#8fd3ff', icon: '🧿 보호막' },
  dmg: { col: 0xffa24a, hex: '#ffb46a', icon: '⚔▲ 세짐' }, taken: { col: 0x8fb8ff, hex: '#a9c8ff', icon: '🛡▲ 단단' },
  haste: { col: PAL.gold, hex: '#ffe066', icon: '💨 빨라짐' }, cleanse: { col: 0xffffff, hex: '#e8fbff', icon: '✨' },
};
/** 차분한 전투에서 교전 중엔 띄우지 않는 잡담 사건 */
/** 힘싸움 투닥 구름 그림(public/assets/fx/brawl): 그림 1칸 = 화면 BRAWL_DOT px */
const BRAWL_KEYS = ['back', 'puff-a', 'puff-b', 'star-0', 'star-1', 'star-3', 'drop', 'streak'];
const BRAWL_DOT = 3;
const CHATTER = new Set(['step', 'summon', 'slip', 'herb', 'edodge', 'fear', 'thorns', 'gang', 'clashStart', 'cheer']);
/** 하던 동작을 끊지 않는 동작들 */
const MREG = { x: 1080, y: 115, w: 130, h: 30 };   // 정비 화면 '📊 전투 기록' 단추 자리(오른쪽 판 맨 위 '승리!' 줄 오른쪽)
const MREG_ALT = [{ x: 1165, y: 452, w: 130, h: 30 }, { x: 1080, y: 150, w: 130, h: 30 }, { x: 540, y: 670, w: 130, h: 30 }];   // 겹치면 차례로 시도
const RUN_RATE = 1.25;   // 달리기 그림 한 바퀴 약 0.4초(전투 빠르기 0.8을 곱한 뒤)
/** 스킬셋: 쓰기 시작해서 동작이 닿기까지(ms) */
const castMs = (slot) => ({ Q: 430, W: 520, E: 640, X: 720 }[slot] ?? 600);
const SWINGS = new Set([...ATTACK_MOTIONS, 'skill', 'ult', 'sweep', 'grab', 'jab']);      // 때리는 그림(도는 동안 상대를 봄)
/** 맞고 날아가거나 젖혀지는 중: 기절에 걸려도 허공에서 굳지 않고 땅에 내려올 때까지 움직임 */
const tumbling = (r) => ['fall', 'toss', 'stagger', 'hit'].includes(r?.motion) && !r.finished;
/** 속성 색(스킬의 고리·이름) */
const ELEMENT_INK = { fire: 0xff8a3a, water: 0x5cc8ff, wind: 0xa8f0d8, earth: 0xe0a860, thunder: 0xffe14a, moon: 0xb9a2ff, grass: 0x8fe36a, light: 0xfff0a0 };
const BUSY_MOTIONS = [...ATTACK_MOTIONS, 'buff', 'cheer', 'sig', 'skill', 'ult', 'hit', 'stagger', 'block', 'sweep', 'grab', 'fall', 'toss', 'leap', 'down', 'victory', 'jab', 'dodge'];
// 쉬는 틈에 하는 몸짓(두리번·몸 털기·으름장): 걷거나 부딪치면 바로 그만둠
const IDLE_BITS = ['look', 'itch', 'taunt', 'rdy2', 'sh'];
const idling = (v, m, r) => IDLE_BITS.includes(m) && !r.finished && !v.walking && !v.dash;
// 앞으로 튀어나왔다 돌아오는 곡선(0→1→0)
const bump = (k) => Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);

// 유물 쉽게 말하기: 누가(역할) + 무엇(그림 글자)
const WHO = { technician: '🎯재주꾼', dealer: '⚔딜러', buffer: '📣응원', bruiser: '🛡브루저' };
const FXW = { hp: (v) => `❤ 더 튼튼${v > 0 ? '' : '(−)'}`, dmg: (v) => (v > 0 ? '⚔ 더 셈' : '⚔ 덜 셈'), taken: (v) => (v < 0 ? '🛡 덜 아픔' : '💥 더 아픔'), interval: (v) => (v < 0 ? '💨 빨라짐' : '🐢 느려짐'), dodge: () => '💨 잘 피함', heal: () => '💚 더 회복' };
const ECO = { diveBonus: '🎯 뒷줄을 뚫으면 더 아프게', intercept: '✋ 날아드는 적을 잘 막음', phoenix: '🔥 처음 쓰러진 친구가 일어남', supPlus: '⛓ 눌린 적이 더 아픔', clashStun: '💪 힘싸움 이기면 적이 멍', manaRegen: '🔮 마력이 빨리 참', crossGene: '🌈 다른 강 합성이 잘 됨', slimeGold: '💰 슬라임이 나오면 금화', noReinforce: '🏮 적 증원이 안 옴', hazardHalf: '☂ 지형 피해 반', rallyPlus: '🚩 역전 찬스 두 번', geneAll: '🧬 합성이 잘 됨', goldWin: '💰 이기면 금화 더', healPlus: '💚 싸운 뒤 더 회복', life: '❤ 생명 +1', clashPow: '💪 힘싸움이 셈', thornsU: '🌵 때린 적도 다침', growth: '🌱 빨리 자람', vamp: '🩸 때리면 회복' };
const s0 = (sc, uid) => sc.state?.field?.find((x) => x.uid === uid) ?? null;
function relicSimple(r) {
  const out = [];
  for (const f of r.fx ?? []) { const who = f.who?.role ? WHO[f.who.role] ?? '' : '모두'; const what = Object.entries(f).filter(([k]) => FXW[k]).map(([k, v]) => FXW[k](v)); if (what.length) out.push(`${who}: ${what.join(' ')}`); }
  for (const k of Object.keys(r.eco ?? {})) if (ECO[k]) out.push(ECO[k]);
  return [...new Set(out)].slice(0, 3).join('\n') || r.desc;
}

/** 한 프레임에 흐를 수 있는 가장 긴 시간(초). 20프레임까지는 제 속도, 그보다 느리면 빨리 감지 않고 천천히.
 *  가벼운 화면(계속 느린 기기)은 8장면까지 제 속도: 안 그러면 전투가 느린 그림처럼 늘어져 멈춘 듯 보임 */
const FRAME_CAP = 0.05, FRAME_CAP_LIGHT = 0.12;

/** 1스테이지 따라 하기에서 배우는 것(순서대로) */
const TUT_LESSONS = [{ id: 'rush', icon: '⚔️돌격' }, { id: 'cheer', icon: '💪응원' }, { id: 'globe', icon: '🌍친구' }, { id: 'spell', icon: '🔮마법' }, { id: 'food', icon: '🍖먹이' }, { id: 'evolve', icon: '🔁진화' }, { id: 'relic', icon: '💎유물' }, { id: 'chimera', icon: '🧬키메라' }];

export default class GauntletScene extends Phaser.Scene {
  constructor() { super('Gauntlet'); }

  // Phaser preload()에는 장면 시작 값(어떤 판인지)이 인자로 안 넘어옴. init에서 받아 둔다.
  init(d) { this.bootData = d ?? {}; this._dressed = null; this.bootStage = d?.resume?.plan?.[d.resume.enc]?.stageId ?? d?.daily?.stageId ?? (d?.endless ? 'forest-1' : d?.prologue ? PROLOGUE.stage : null) ?? d?.stageId ?? 'forest-1'; }
  preload() {
    if (!this.textures.exists('action-strips')) this.load.spritesheet('action-strips', FX_FILE, { frameWidth: CELL_W, frameHeight: CELL_H });
    const cleared=this.registry.get('save')?.stages;
    queueImpacts(this,['meteor',...(cleared?.['forest-1']?.cleared?['wall']:[]),...(cleared?.['forest-3']?.cleared?['chain']:[])]);
    const illustration = stageArt[this.bootStage];
    if (illustration && !this.textures.exists(illustration)) this.load.image(illustration, 'assets/bg/' + illustration + '.webp');
    if (!this.bootData?.duel && !this.bootData?.prologue) queueFaces(this);      // 정비 화면의 운명의 짝에 쓰는 작은 얼굴
    const sheets = (sc, ids) => { queueMotionSheets(sc, ids); queueUltFx(sc, ids); };   // 동작 그림 + 그 종의 필살기 이펙트
    try {
      const d = this.bootData ?? {};
      const data = buildData(this.registry.get('raw'));
      { const st0 = data.stageById?.[this.bootStage]; const a0 = st0?.art ?? st0?.id ?? this.bootStage; if (d.duel || !hantaOn(gcfg(data), this.bootStage)) queueArt(this, ['bg-' + a0, 'floor-' + a0]); }   // 이 판 배경과 바뀌는 바닥 조각만 올림(한타 전장은 queueHanta가 넓은 바닥을 올림)
      if (d.prologue) { const kinds = prologueKinds(data), foes = data.stageById[this.bootStage].boss; sheets(this, kinds); queueMotionSheets(this, prologueState(data).enemies.map((e) => 'en_' + e.id)); queueBossKit(this, [foes]); queueCuts(this, kinds.filter((id) => data.unitById[id])); }      // 맛보기: 셋과 파괴의 왕만
      else {
      let pool = battleOptions(this.registry.get('save'), data, this.bootStage).pool ?? [];
      if (!d?.duel && !d?.endless && !d?.daily && !d?.resume) pool = storyPool(pool, data, this.bootStage, data.config.soul?.deckSize ?? 6).pool;   // 사연 동물(손님 포함)의 동작 그림도 미리
      if (d?.duel) { const myDeck = d.duel.live ? d.duel.live.host.deck : myDuelDeck(this.registry.get('save'), data); { const cs = [d.duel.live ? d.duel.live.host.companion : duelCompanion(this.registry.get('save'), data), d.duel.foe.companion].filter(Boolean); sheets(this, cs.flatMap((c) => c.kind === 'chimera' ? [c.id, ...(data.recipeById[c.id]?.parts ?? [])] : [c.id])); } sheets(this, myDeck.map((x) => x.id)); sheets(this, d.duel.foe.deck.map((x) => x.id)); sheets(this, [...(d.duel.live ? d.duel.live.host.bench ?? [] : myDuelBench(this.registry.get('save'), data)), ...(d.duel.foe.bench ?? [])]); sheets(this, mixArtIds(data, [...myDeck.map((x) => x.id), ...d.duel.foe.deck.map((x) => x.id)])); }
      else {
      if (!d?.endless && !d?.daily && !d?.resume) { const old = savedRunKinds(this.registry.get('save'), this.bootStage); pool = [...new Set([...pool, ...old.pool])]; sheets(this, old.units); }   // 저장한 판의 덱이 지금 덱과 다를 때(예전 도트로 나오던 것)
      sheets(this, pool);
      sheets(this, mixArtIds(data, pool));   // 돌연변이 슬라임 + 덱 종끼리의 자동 키메라(PixelLab 동작)
      const far = new Set(this.farBosses(data, d?.resume));   // 보스 그림은 커서(몸 25~67MB) 그 교전이 가까워지면(dressBoss)
      sheets(this, stageEnemyIds(data.stageById[this.bootStage], data, 'normal').filter((k) => !far.has(k.slice(3))));      // 어려운 난이도의 새 졸개는 난이도를 고른 뒤에(dressFoes)
      }   // 그 판 적의 PixelLab 동작
      }
    } catch (e) { console.warn('motion sheets', e); }
    this.load.on('loaderror', (f) => console.warn('motion sheet missing', f.key));
    // 힘싸움 투닥 구름(2026-12-02, 제미나이 그림 → 도트 칸 단위로 정리): 큰 구름은 두 캐릭터 뒤, 발밑 작은 조각만 앞
    for (const k of BRAWL_KEYS) if (!this.textures.exists('brawl-' + k)) this.load.image('brawl-' + k, `assets/fx/brawl/${k}.png`);
    queueBossFx(this); queueShots(this); queueBoarFx(this);
    { const d = this.bootData ?? {}, B = roleCfg(buildData(this.registry.get('raw'))); if (B.on && !d.duel && !d.endless && !d.daily && (!B.stages.length || B.stages.includes(this.bootStage))) queueRoleFx(this); if (!d.duel && relayOn({}, buildData(this.registry.get('raw')))) { queueRoleFx(this); queueReactFx(this); } }
    if (hantaOn(gcfg(buildData(this.registry.get('raw'))), this.bootStage) && !this.bootData?.duel) queueHanta(this, this.bootStage);
    try {   // 직접 그린 보스의 이펙트 그림(그 판 보스 것만)
      const data = buildData(this.registry.get('raw')), d = this.bootData ?? {}; if (d.resume) queueBossKit(this, bossesAhead(d.resume.plan, d.resume.enc, (id) => !!data.enemyById[id]?.boss));   // 나머지는 가까워지면(dressBoss). 예전엔 무제한·일일 도전에서 모든 보스 것을 한꺼번에 올려 400MB나 됨
    } catch (e) { console.warn('boss fx', e); }
  }

  create(d) {
    this.phone = phoneLayout(); calmFlash(this.cameras.main);
    this.orderNotices = new Map();
    this.events.once('shutdown', () => this.orderNotices.clear());
    this.events.once('shutdown', () => { this.stopGlobeSpin?.(true); dropMotionSheets(this); dropUltFx(this); dropTrue(this); dropHanta(this); dropCuts(this); dropBrush(this); this.cutAsked = null; this.stageFx?.drop(); this.tweens.timeScale = 1; this.finale = null; });   // 마무리 슬로우모션 도중 나가도 다음엔 제 속도
    this.D = buildData(this.registry.get('raw'));
    this.save = this.registry.get('save');
    this.runKept = false;
    this.duelIn = d?.duel ?? null;
    this.live = d?.duel?.live ? { ...d.duel.live } : null;   // 실시간 대결: { code, role, seed, host }
    if (this.duelIn) { this.dd = duelData(this.D, this.duelIn.foe); this.D = this.dd.data; }
    this.stageId = this.duelIn ? 'arena' : this.bootStage ?? d?.stageId ?? 'forest-1';
    this.special = d?.resume ? 'endless' : d?.endless ? 'endless' : d?.daily ? 'daily' : null;   // 무제한 도전 · 일일 도전
    this.stage = this.D.stageById[this.stageId];
    this.tweens.timeScale = 1; this.finale = null;
    Object.assign(this, { meterEnc: null, meterRun: null, meterLast: null, meterNames: null, meterRunNames: null, meterAlias: null, meterPrev: null, meterWas: false, meterPending: false, meterCard: null, growthCard: null, fleeIds: null });   // 판마다 새로
    if (d?.keep) Object.assign(this, d.keep);   // 무제한 도전: 스테이지를 넘어가도 딜 미터 기록은 이어짐
    Object.assign(this, { speed: 1, slow: 0, uViews: new Map(), eViews: new Map(), ui: [], leaving: false, state: null, mode: null, paused: 0, hitStopT: 0, lessonHold: false, detailHold: false, closing: false, modalOpen: false });   // 지난 판에서 남은 멈춤 표시 지우기(2026-12-09)
    this.relicStripKey = null; this.relicStrip = [];   // 무제한 도전: 장면을 다시 열면 유물 줄을 새로 그림(예전엔 지난 key가 남아 유물이 사라진 것처럼 보였음)
    this.rallyUi = null;   // 무제한 도전은 같은 장면을 다시 열어 이어 가므로 지난 판 버튼을 들고 오지 않게
    Object.assign(this, { commandLabels: [], cmdArmed: false, cmdMark: null, cmdLab: null, cmdTapAt: null, globeKeep: null, hidePrev: false, prevUi: null, globeSpin: false, globeSpinSess: null, globeSpinObjs: null, finishGlobeSpin: null, bigGlobe: null });   // 장면 객체는 다시 쓰이므로 판마다 비움
    // 장면 객체는 판이 바뀌어도 다시 쓰이므로(Phaser), 이전 판의 응원·표적 장치를 매번 새로 비움(2026-12-04: 둘째 판부터 응원 막대·표적 찍기가 안 먹던 문제)
    this.big = 1; Object.assign(this, { cheerBound: false, cheerFn: null, clashG: null, clashBars: [], clashTexts: new Map(), clashSlots: new Map(), clashGhostT: new Map(), brawls: new Map(), cheerZones: new Map(), cheerNow: null, cheerFxAt: null, clashFinger: null, cheerNowT: null, spotShade: null, tickOn: false, tickQ: [], lessonHold: false, detailHold: false, paused: 0 });
    this.cameras.main.setBackgroundColor('#0b0d12');
    this.fx = new FX(this);
    this.hantaStage = null;
    new StageLoad(this, () => this.state?.phase === 'fight');   // 화면 관리: 기기가 버거우면 되풀이되는 이펙트만 덜 냄
    this.skfx = new SkillFX(this, this.cache.json.get('skillfx'), this.D.unitById);   // 신화급·키메라 스킬 이펙트(public/data/skillfx.json)
    this.ultField = new UltField(this);
    this.ultfx = new UltFX(this, this.D.ultimates);   // 날려 보내기·방패 벽·구멍·장판·깃발(public/data/ultimates.json)
    this.clar = new CombatClarity(this, this.cache.json.get('combatfx'), this.cache.json.get('text'));   // 숫자 = 실제 체력 변화 · 누가→누구 연결(public/data/combatfx.json)
    this.BF = bfOf(this.D.battlefield);
    this.art = this.stage.art ?? this.stage.id;
    setFightLanes(this.BF, this.art); REACH_D = this.D;
    this.hantaHere = !this.duelIn && hantaOn(gcfg(this.D), this.stageId);
    this.drawStage();
    this.sangun = this.lastUlt = null;
    this.lastUltCut = -99999;
    this.motionFX = new BattleMotion(this); this.alert = new Alert(this); this.awe = new BossAwe(this);
    this.stageLight = stageLight(this); this.stageDepth = this.hantaHere ? new StageDepth(this) : null;
    this.teamPlay = new TeamPlay(this); this.guardActs = new GuardActs(this); this.roleActs = new RoleActs(this); this.relay = new RelayStage(this); this.events.once('shutdown', () => { this.relay?.destroy(); this.relay = null; }); this.rbMeter = false; for (const g of [this.teamPlay.flat, this.guardActs.ink]) this.motionFX.floor?.add(g); this.motionFX.layer?.add(this.guardActs.top); for (const g of [this.ultfx?.gz, this.ultfx?.gt]) if (g?.scene) this.dotInk?.(g, 900); this.gateBars = new GateBars(this); this.growSeen = undefined; this.growHold = this.growRows = this.growthShow = this.growShown = null;
    this.cinema = new SignatureCut(this);
    this.stageFx = new UltStage(this); this.kitFx = new KitStage(this); this.fuseSeen = new Set(); this.fuseAt = -9999;
    this.events.once('shutdown', () => { this.time.paused = false; });
    this.combatLesson=null;
    this.combatCaptions=[];
    this.mid = new MidStage(this, this.BF, this.art);
    this.input.on('pointerdown', unlockAudio);
    // 힘싸움 누르고 있기(2026-12-05): 폰은 손가락 둘(한 손가락은 막대를 누르고 다른 손가락으로 필살기), 컴퓨터는 스페이스바
    this.input.addPointer(2);
    this.holdKey = this.input.keyboard.addKey('SPACE');
    this.input.keyboard.on('keydown-ONE', () => { this.speed = 1; this.speedBtn?.set('×1'); });
    this.input.keyboard.on('keydown-TWO', () => { this.speed = 2; this.speedBtn?.set('×2'); });
    this.input.keyboard.on('keydown-THREE', () => { this.speed = 1.5; this.speedBtn?.set('×1.5'); });
    this.prologue = null; if (d?.prologue) { this.beginPrologue(); return; }
    if (this.duelIn) this.beginDuel(); else if (d?.resume) this.resumeEndless(d.resume); else if (d?.endless) this.begin(false, null, { endless: true }); else if (d?.daily) this.begin(true, null, { daily: d.daily }); else if (d?.flag) this.resumeFlag(); else if (d?.worldPick && worldOpen(this.save,d.worldPick,this.stageId) && !this.save.runSave) this.begin(true,d.worldPick==='hard'?null:d.worldPick);
    else if (d?.hard != null) this.begin(!!d.hard, d.tier ?? null); else if (d?.continueRun) this.resumeSaved(); else this.chooseDifficulty();
  }

  /** 맛보기(logic/prologue.js): 난이도 창도 정비도 없이 바로 파괴의 왕과 */
  beginPrologue() {
    this.bindCheer(); const st = this.state = prologueState(this.D); this.runKept = true; this.tut = null; window.__gauntlet = { scene: this, get state() { return this.scene.state; }, data: this.D }; this.drawHud(); this.prologue = new Prologue(this); st.events.length = 0; this.cameras.main.fadeIn(420, 0, 0, 0); this.time.delayedCall(60, () => { if (!this.leaving) this.startFightView(); });
  }

  // ---------- 배경: 어둡게 깔고 가운데만 밝게(다키스트 던전 느낌) ----------
  drawStage() {
    const hk = hantaBg(this.stageId), key = this.hantaHere && this.textures.exists(hk) ? hk : backdrop(this);
    const putBg = () => { const bg = this.fieldBackdrop = this.add.image(640, 360, key).setDisplaySize(1280, 720).setDepth(-20); if (dotOn()) dotify(this, bg, false); };
    if (this.textures.exists(key)) putBg();
    else if (hasLazyArt(key)) {   // 미리 올린 배경과 다른 판이면(드묾) 지금 불러와 깔기
      queueArt(this, [key]);
      this.load.once('complete', () => { if (this.textures.exists(key) && this.sys.isActive()) putBg(); });
      this.load.start();
    }
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(PAL.shade, 0.26).fillRect(0, 0, 1280, 720);   // (2026-12-25) 새 배경은 땅이 차분해서 덮개를 옅게(예전 0.45)
    // 바닥 표시(큰 반투명 타원 + 라인 선 + 자리 고리): 2026-11-27 선생님 "맵에 둥그런 반투명한 타원 안 보이게" → 기본 끔.
    // 그림만 있던 것(누르기·배치 기능 없음). battlefield.json floorMarks: true 로 되살릴 수 있음
    if (this.BF.floorMarks) {
      g.fillStyle(PAL.shade, 0.35).fillEllipse(640, 470, 1180, 300);
      for (const y of FIGHT_LANE_Y) { g.lineStyle(BORDER.outline, 0xffffff, 0.06).lineBetween(160, y + 34, 1120, y + 34); }
      for (const [side, c] of [['u', PAL.rim], ['e', 0xb388ff]]) for (const x of FIGHT_COL_X[side]) { g.lineStyle(BORDER.outline, c, 0.14); for (const y of FIGHT_LANE_Y) g.strokeEllipse(x, y + 34, 80, 20); }
    }
    // 바닥만 어둡게 하던 온 화면 덮개는 배경 그림의 물들이기로 대신함(온 화면을 한 겹 덜 칠함, 2026-12-26). 바닥 표시를 켠 때만 예전 덮개
    if (this.BF.floorMarks || !this.renderer.gl) this.stageShade = g;      // 캔버스 방식은 물들이기를 못 함
    else { g.destroy(); this.stageShade = { setAlpha: (a) => { const v = Math.round(255 * (1 - 0.26 * a)), c = this.awe?.tint(a) ?? ((v << 16) | (v << 8) | v); for (const o of [this.fieldBackdrop, ...(this.groundSprites ?? [])]) if (o?.scene && o.tintTopLeft !== c) o.setTint(c); } }; this.stageShade.setAlpha(1); }
    if (key === 'storm-marsh') {
      this.portalAt = { x: 1160, y: 356, w: 111, h: 200 };
      this.portalSwirl = null;
      this.landmarks = [];
    } else this.drawLandmarks();
    // 가장자리 비네트
    // (2026-11-29 "전투 화면 위쪽과 오른쪽에 반투명한 검은 픽셀들"): 예전엔 두꺼운 테두리 10겹을 겹쳐 그려 14px 줄무늬가 보였음 → 끊김 없는 그라데이션 띠로
    const v = this.add.graphics().setDepth(1500), VW = 70, VA = 0.42;
    v.fillGradientStyle(PAL.shade, PAL.shade, PAL.shade, PAL.shade, VA, VA, 0, 0).fillRect(0, 0, 1280, VW);
    v.fillGradientStyle(PAL.shade, PAL.shade, PAL.shade, PAL.shade, 0, 0, VA, VA).fillRect(0, 720 - VW, 1280, VW);
    v.fillGradientStyle(PAL.shade, PAL.shade, PAL.shade, PAL.shade, VA, 0, VA, 0).fillRect(0, 0, VW, 720);
    v.fillGradientStyle(PAL.shade, PAL.shade, PAL.shade, PAL.shade, 0, VA, 0, VA).fillRect(1280 - VW, 0, VW, 720);
    // 가벼운 화면(src/logic/power.js): 구름·나뭇잎·비·가장자리 그늘 같은 꾸밈만 뺌
    const from = this.children.length;
    // The live battlefield already has its own foreground and weather.
    if (!window.__light && !this.hantaHere && !this.duelIn && !reducedMotion()) {
      const climate = this.D.config.climates?.[this.stage.climate];
      if (this.stage.zones?.length) ambient(this, this.stage, this.portalAt);
      if (climate) weather(this, climate);
    }
    this.deco = [v, ...this.children.list.slice(from)]; if (window.__light) v.setVisible(false);
    this.watch = window.__light ? null : new FrameWatch();
    this.dim = this.add.rectangle(640, 360, 1280, 720, PAL.shade, 1).setAlpha(0).setDepth(900);
  }

  /**
   * 성·차원문 도드라지게(2026-11-27 선생님): 배경 그림은 그대로 두고, 배경에서 오려 낸 같은 그림(tools/scenery/install.py)을
   * 어둡게 깐 막(0.45) 위에 1배로 다시 그림 → 둘만 원래 밝기 + 진한 2px·색 2px 도트 테두리.
   * 성 = 금빛 테두리가 천천히 숨쉼 · 차원문 = 보라 테두리가 숨쉬고 도트 알갱이가 소용돌이로 빨려 들어감. 흐림·번짐 효과는 안 씀.
   */
  drawLandmarks() {
    const L = this.BF.landmarks?.[this.art];
    this.landmarks = [];
    if (!L) return;
    for (const kind of ['castle', 'portal']) {
      const at = L[kind], key = `lm-${this.art}-${kind}`;
      if (!at || !this.textures.exists(key)) continue;
      const rim = this.textures.exists(key + '-rim') ? this.add.image(at.x, at.y, key + '-rim').setOrigin(0).setDepth(-9) : null;
      const body = this.add.image(at.x, at.y, key).setOrigin(0).setDepth(-8);
      if (rim) this.tweens.add({ targets: rim, alpha: { from: kind === 'portal' ? 0.55 : 0.5, to: 1 }, duration: kind === 'portal' ? 900 : 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.landmarks.push(body, rim);
      if (kind === 'portal') this.portalAt = { x: Math.round(at.x + at.w / 2), y: Math.round(at.y + at.h / 2), w: at.w, h: at.h };
    }
    if (this.portalAt) {
      // 소용돌이 도트: 4px 네모 알갱이가 바깥에서 가운데로 돌며 빨려 듦(2px 격자에 맞춰 찍음)
      const P = this.portalAt, g = this.add.graphics().setDepth(-7);
      const rx = Math.max(24, P.w * 0.26), ry = Math.max(36, P.h * 0.3), N = 14;
      this.portalSwirl = { g, P, rx, ry, N };
    }
  }

  drawPortalSwirl() {
    const S = this.portalSwirl; if (!S) return;
    const { g, P, rx, ry, N } = S, t = this.time.now / 1000;
    g.clear();
    for (let i = 0; i < N; i++) {
      const k = ((t * 0.35 + i / N) % 1), r = 1 - k, a = i * 2.4 + t * 2.2 + k * 5;
      const x = Math.round((P.x + Math.cos(a) * rx * r) / 2) * 2, y = Math.round((P.y + Math.sin(a) * ry * r) / 2) * 2;
      const sz = k < 0.7 ? 4 : 2;
      g.fillStyle(i % 3 ? PAL.magic : 0xffffff, 0.9 * Math.min(1, r * 2.5)).fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
  }

  // ---------- 난이도 ----------
  chooseDifficulty() {
    const rec = this.save.stages?.[this.stageId] ?? {};
    const g = gcfg(this.D);
    const rule = GOD_RULES[godRuleOf(Date.now())];
    const parts = [];
    const add = (o) => { parts.push(o); return o; };
    const box = add(this.add.graphics().setDepth(3000));
    box.fillStyle(PAL.shade, 0.7).fillRect(0, 0, 1280, 720);
    const phone = this.phone;
    const frame = phone ? [120,44,1040,642,18] : [300,70,680,600,18];
    box.fillStyle(0x141a2e, 1).fillRoundedRect(...frame).lineStyle(BORDER.outline, PAL.rim, 0.9).strokeRoundedRect(...frame);
    const assist = training(this.save, this.D);
    add(this.add.text(640, phone ? 87 : 108, this.stage.name + (assist.reduction ? ' · 수련의 가호 ' + assist.reduction + '%' : ''), style(phone ? 36 : 30, '#ffffff')).setOrigin(0.5).setDepth(3001));
    const prof = stageProfile(this.stage, this.D);
    const lead0 = this.save.soulPet && !this.duelIn ? leaderSkill(this.D, this.save.soulPet, this.save.favor?.[this.save.soulPet] ?? 0) : null;   // 리더 스킬: 호랑이면 처음부터 한 마리 더
    add(this.add.text(640, phone ? 134 : 144, phone ? `${encCount(this.stage, this.D)}번 싸워요 · 마지막은 보스!` : `교전 ${encCount(this.stage, this.D)}번(마지막은 보스) · 처음엔 ${(g.startUnits ?? 6) + (lead0?.eco?.fieldPlus ?? 0)}마리 · ${prof.tags.join('  ')}`, style(phone ? 28 : 14, '#b9b4a6')).setOrigin(0.5).setDepth(3001));
    // 사다리: 노멀 → 하드 → 하드코어 → 신계 (앞 단계를 깨야 열림)
    const best = this.save.godBest?.[weekKey(Date.now())]?.[this.stageId];
    const rows = [
      { key: 'normal', label: '노멀', open: true, fill: 0x2e5a3a, stroke: PAL.success, desc: `♥ 생명 ${g.life} · 지면 생명 -1` },
      { key: 'hard', label: '하드', open: !!rec.cleared, fill: 0x5a1e1e, stroke: PAL.danger, desc: rec.cleared ? `한 번 지면 끝 · 정예·보스 2단계 · 보상 2개 · 에센스 ×${g.hardEssence}` : '노멀을 깨면 열림' },
      { key: 'hardcore', label: '하드코어', open: !!rec.hard, fill: 0x3a0f2a, stroke: 0xff4fa0, desc: rec.hard ? '정예 2배 · 다음 적 짐작 없음 · 부활 2배 값 · 에센스 ×2' : '하드를 깨면 열림' },
      { key: 'god', label: '⚡ 신계', open: !!rec.hardcore, fill: 0x2a2a6a, stroke: PAL.magic, desc: rec.hardcore ? `이번 주 · ${rule.name}: ${rule.desc}${best ? ` · 내 최고 ${best.enc}교전` : ''}` : '하드코어를 깨면 열림' },
    ];
    if(WORLD_IDS.includes(this.stageId)){
      for(const [i,row] of rows.entries()) {
        row.open=worldOpen(this.save,row.key,this.stageId);
        if(i && !row.open)row.desc=this.stageId==='forest-1' ? WORLDS[WORLD_KEYS[i-1]].mode+' 13장 결전 승리 후 개방' : row.label+' 이전 장을 먼저 깨세요';
        if(row.open && i)row.desc=row.key==='god'?rule.name+' · '+rule.desc:WORLDS[row.key].goal+' · 한 번 지면 끝';
      }
    }
    const debut = (k) => { const L = (this.D.config.gauntlet?.foeMix?.debut?.[k] ?? []).map((id) => this.D.enemyById[id]?.name).filter(Boolean); return L.length ? `처음 만나는 적: ${L.join(' · ')}` : ''; };      // 난이도마다 새로 나오는 졸개(enemyKin.js)
    const btns = [];
    const close = () => { parts.forEach((p) => p.destroy()); btns.forEach((b) => b.destroy()); };
    // 💾 저장한 판이 있으면 맨 위에 이어 하기(새로 시작하면 지워짐)
    const rs = savedRunOf(this.save), fg = rs ? null : flagOf(this.save, this.stageId, 'normal');
    if (fg) { btns.push(button(this, phone ? 374 : 640, 186, phone ? 464 : 420, 48, `깃발에서 이어서 · ${fg.enc === fg.of - 1 ? '보스부터' : `${fg.enc + 1}번째 교전부터`} · 지원군 +${flagAid(fg, this.D, true)}`, () => { close(); this.resumeFlag(); }, { depth: 3003, size: 18, variant: 'jade' })); add(this.add.text(phone ? 870 : 640, phone ? 186 : 220, '깃발로 깨면 별은 하나까지', style(phone ? 24 : 13, '#c8f0dc')).setOrigin(0.5).setDepth(3001)); }
    if (rs) {
      const lab = { normal: '노멀', hard: '하드', hardcore: '하드코어', god: '신계' }[rs.tier ?? (rs.hard ? 'hard' : 'normal')] ?? '';
      const ago = Math.max(1, Math.round((Date.now() - rs.at) / 60000)), when = ago < 60 ? `${ago}분 전` : ago < 1440 ? `${Math.round(ago / 60)}시간 전` : `${Math.round(ago / 1440)}일 전`;
      btns.push(button(this, phone ? 374 : 640, 186, phone ? 464 : 420, 48, `💾 이어 하기 · ${lab} ${rs.enc}/${rs.of}교전 (${when})`, () => { close(); if(rs.stageId===this.stageId)this.resumeSaved();else this.scene.restart({stageId:rs.stageId,continueRun:true}); }, { depth: 3003, size: 17, fill: 0x1d4a6a, stroke: 0x9fe0ff }));
      add(this.add.text(phone ? 870 : 640, phone ? 186 : 220, phone ? '새로 시작하면 저장한 판이 사라져요' : '아래에서 새로 시작하면 저장한 판은 사라져요', style(phone ? 24 : 12, '#ffb0a0')).setOrigin(0.5).setDepth(3001));
    }
    rows.forEach((r, i) => {
      const y = 214 + i * (phone && (rs || fg) ? 94 : 100) + (rs || fg ? 46 : 0);
      const b = button(this, phone ? 326 : 470, y, phone ? 326 : 220, phone ? 80 : 54, r.open ? r.label : `🔒 ${r.label}`, () => { if (!r.open) return; close(); this.begin(r.key !== 'normal', r.key === 'hardcore' || r.key === 'god' ? r.key : null); }, { depth: 3002, fill: r.open ? r.fill : PAL.s1, stroke: r.stroke, size: 20 });
      b.setEnabled(r.open); btns.push(b);
      const reward = '영혼석 +' + SOUL_REWARD[r.key] + (r.key === 'god' ? ' · 인장 +' + (rec.god ? REPEAT_SEALS : FIRST_SEALS) : '');
      if (phone) {
        const sq = squadSizes(this.D,r.key), need = this.D.talents?.advice?.[r.key] ?? 0;
        const info = [r.desc, reward, '적은 최대 '+sq.max+'마리예요. 보스전에는 '+sq.boss+'마리가 나와요.',
          need && '권장 별 '+need+'개 · 지금 '+talentPoints(this.save)+'개',
          '처음 친구는 '+((g.startUnits ?? 6)+(lead0?.eco?.fieldPlus ?? 0))+'마리예요.', prof.tags.join('  '), debut(r.key)];
        const summary = !r.open ? r.desc : ['생명 '+g.life+'개 · 지면 하나씩 줄어요','한 번 지면 끝나요','적이 더 세지고 정찰이 어려워요','이번 주 규칙 · '+rule.name][i];
        fitLine(add(this.add.text(522,y,summary,style(32,r.open ? TXT.main : TXT.muted)).setOrigin(0,.5).setDepth(3001)),436);
        btns.push(button(this,1050,y,158,70,'자세히',()=>readDetails(this,r.label,info),{depth:3002,variant:'ghost'}));
        return;
      }
      add(this.add.text(470, y + 40, reward, style(14, '#f7d989')).setOrigin(0.5).setDepth(3001));
      add(this.add.text(600, y - 12, r.desc, style(14, r.open ? '#f0e6d0' : '#777777', { wordWrap: { width: 350 } })).setOrigin(0, 0.5).setDepth(3001));
      // 적 마릿수와 권장 별(특성) — 난이도가 오르면 적이 6 → 9마리, 별이 모자라면 빨갛게
      { const sq = squadSizes(this.D, r.key), need = this.D.talents?.advice?.[r.key] ?? 0, have = talentPoints(this.save), short = need > have;
        add(this.add.text(600, y + 20, `👿 적 최대 ${sq.max}마리 · 보스전 ${sq.boss}마리${need ? ` · ⭐ 권장 별 ${need}개(지금 ${have})` : ''}`, style(13, !r.open ? '#666666' : short ? '#ff8a7a' : '#9fe0a0')).setOrigin(0, 0.5).setDepth(3001)); }
      add(this.add.text(600, y + 40, debut(r.key), style(13, r.open ? '#d7bde2' : '#666666')).setOrigin(0, 0.5).setDepth(3001));
    });
    if (this.D.raid?.bosses?.[this.stage.boss]) btns.push(button(this, phone ? 986 : 871, 640, phone ? 236 : 174, phone ? 60 : 40, this.registry.get('T')?.('raid.card.button') ?? 'raid.card.button', () => showBossCard(this, this.D, this.stage, 3100), { depth: 3002, size: 15, fill: 0x3a2a6a, stroke: 0x9b6cf0, tip: this.registry.get('T')?.('raid.card.tip') }));   // 보스 레이드 카드12
    btns.push(helpButton(this,phone ? 256 : 392,640,'unlock',{depth:3002,width:phone ? 212 : 142,height:phone ? 60 : 40,label:'?  동물 해금'}));
    if (assist.level) btns.push(button(this, phone ? 506 : 554, 640, phone ? 252 : 166, phone ? 60 : 40, assist.reduction ? '수련의 가호 끄기' : `수련의 가호 ${assist.level * 2}% 켜기`, () => {
      const err = storeAction(this.save, { type: 'assist' }, next => writeSave(this.registry.get('storage'), next), this.D);
      if (err) return this.toast(err);
      close();
      this.chooseDifficulty();
    }, { depth: 3002, size: 15, fill: 0x21504c, tip: '새로 시작할 때 적의 체력과 공격력이 감소해요' }));
    btns.push(button(this, phone ? 746 : 710, 640, phone ? 202 : 128, phone ? 60 : 40, '← 돌아가기', () => this.scene.start('StageSelect'), { depth: 3002, size: 15 }));
  }

  /** 응원 타이밍: 막대마다 과녁 자리(0~1, 누를 때마다 옮김)와 지금 바늘 자리(왕복) */
  cheerZoneOf(uid) { const m = (this.cheerZones ??= new Map()); if (!m.has(uid)) m.set(uid, 0.3 + Math.random() * 0.4); return m.get(uid); }
  cheerNeedle(uid) { const k = ((this.time.now / 1000) / CHEER_T.period + uid * 0.37) % 2; return k < 1 ? k : 2 - k; }
  cheerQuality(uid) { const d = Math.abs(this.cheerNeedle(uid) - this.cheerZoneOf(uid)); return d <= CHEER_T.perfect ? 'perfect' : d <= CHEER_T.zone / 2 ? 'good' : 'miss'; }

  /** 누른 곳의 힘싸움 막대(판 안쪽, 왼쪽 필살기 단추는 빼고) 또는 맞붙은 둘 */
  barAt(px, py) {
    if ((this.ultBtns ?? []).some((q) => Math.hypot(px - q.x, py - q.y) < q.r + 8)) return null;
    const box = (b) => Math.abs(px - b.x) < (b.hw ?? 95) && Math.abs(py - b.y) < (b.hh ?? 34);
    return this.clashBars?.find((b) => b.pad && box(b)) ?? this.clashBars?.find((b) => !b.pad && box(b))
      ?? this.clashBars?.find((b) => [b.u, b.e].some((w) => w && Math.abs(px - w.c.x) < 55 && py > w.c.y - 90 && py < w.c.y + 45)) ?? null;
  }

  /** 힘싸움 누르고 있기(2026-12-05): 손가락(여러 개)이 막대를 누르고 있거나 스페이스바를 누르고 있으면 그 막대를 계속 밂(스페이스바 = 가장 밀리는 막대) */
  holdTick(dt) {
    const s = this.state, held = new Set();
    if (this.holdOn && s?.phase === 'fight' && !s.charging && (s.clashes ?? []).length && !s.duel) {
      for (const p of this.input.manager.pointers) if (p?.isDown) { const b = this.barAt(p.worldX, p.worldY); if (b) held.add(b.uid); }
      if (this.holdKey?.isDown) { const w = [...s.clashes].sort((a, b) => a.push - b.push)[0]; if (w) held.add(w.uid); }
    }
    if (held.size && !this.holding?.size) { this.tutAt('cheer'); this.cheerFxAt = this.time.now; }
    if (dt > 0) for (const uid of held) {
      const r = holdClash(s, uid, this.D, dt);
      if (!r.ok && r.reason === 'noHold' && !this.holdOutTold) { this.holdOutTold = s.enc; this.toast('이번 교전 힘을 다 썼어요 · 필살기는 아직 쓸 수 있어요'); }
    }
    if (this.holdOutTold != null && this.holdOutTold !== s?.enc) this.holdOutTold = null;
    // 누르는 동안: 맞댄 우리 동물이 꿈틀꿈틀 + 가끔 영차
    for (const uid of held) { const v = this.uViews.get(uid); if (v && dt > 0 && Math.random() < dt * 3) { this.floatAt(v.c.x + 40, v.c.y - 140, ['영차!', '끄응!', '밀어!'][Math.floor(Math.random() * 3)], '#ffd84d', 18); vibe(8); } }
    this.holding = held;
  }

  bindCheer() {
    // 판이 바뀌면(장면 종료) 입력 처리기가 지워짐: 지금 장면에 이 처리기가 붙어 있을 때만 건너뜀(2026-12-04, 예전엔 cheerBound가 안 꺼져 둘째 판부터 응원·표적 찍기가 안 먹음)
    if (this.cheerFn && this.input.listeners('pointerdown').includes(this.cheerFn)) return;
    this.cheerBound = true;
    // 빈 땅을 오래 누를 때만 길 지휘. 동물·힘싸움·필살기와 같은 터치는 공유하지 않는다.
    this.input.on('pointerdown', this.cheerFn = (p,objects) => {
      const s = this.state;
      if (s?.phase !== 'fight' || this.live) return;   // 실시간 대결: 싸우는 동안 판에 손대지 않음(두 기기 같게)
      // 좌표는 화면이 아니라 장면 기준(worldX·worldY): 폰·큰 화면은 K배로 그려서 화면 좌표와 다름(2026-11-28 고침 — 폰에서 응원이 엉뚱한 데 눌리던 문제)
      const px = p.worldX, py = p.worldY;
      if (!this.modalOpen && !(objects ?? []).some((o) => o.type === 'Zone') && this.relay?.touch(px, py)) { this.relayAte = p.downTime; for (const v of this.uViews.values()) { v.lp?.remove(); v.lp = null; } return; }      // 이어치기: 손가락이 닿는 순간 바로
      if (s.fronts && !objects?.length && px>155 && px<1115 && py>200 && py<574 && !this.barAt(px,py)) {
        const occupied=[...this.uViews.values(),...this.eViews.values()].some(v=>v.c?.visible && Math.hypot(v.c.x-px,v.c.y-32-py)<83);
        const start=p.downTime;
        if (!occupied) this.time.delayedCall(470,()=>{
          if (p.isDown && p.downTime===start && p.getDistance()<22 && this.state===s && s.phase==='fight')
            openBoard(this,pathIndex(s,FIGHT_LANE_Y,px,py-this.BF.foot));
        });
      }
      // 지휘(표적 찍기): 누른 곳에서 가장 가까운 적. 맞붙은 적은 응원이 먼저라, 🎯 단추를 누른 뒤에만 찍힘
      if (py < 600 && !s.duel) {
        let best = null, bd = 1e9;
        for (const [eid, v] of this.eViews) { const e = s.enemies.find((x) => x.eid === eid); if (!e || e.hp <= 0) continue; const dx = Math.abs(px - v.c.x), dy = py - v.c.y; if (dx < 55 && dy > -95 && dy < 45 && dx + Math.abs(dy + 20) * 0.3 < bd) { bd = dx + Math.abs(dy + 20) * 0.3; best = eid; } }
        if (best != null && (this.cmdArmed || s.rb?.cast?.eid === best || !clashOfE(s, best))) { this.tapEnemy(best); return; }
      }
      if (!this.clashBars?.length) return;
      // 힘싸움 필살기: 막대 왼쪽 동그란 단추(줄이 다 차면 빛남)를 톡
      { const b = (this.ultBtns ?? []).find((q) => Math.hypot(px - q.x, py - q.y) < q.r + 8);
        if (b) { const r = clashUlt(s, b.uid, this.D); if (!r.ok && r.reason === 'notReady') this.toast('필살기는 자동으로 충전돼요 · 번개가 빛나면 누르세요'); return; } }
      // 막대는 누르고 있기(holdTick이 매 화면 확인) — 여기서는 아무것도 안 함
    });
  }

  /** 덱 대결: 내 대표 덱(해금한 동물·레벨 단계) vs 친구 덱(컴퓨터). 3판 2선승, 마법·유물·금화 없음 */
  beginDuel() {
    turnStart();
    this.bindCheer();
    const mine = this.live ? this.live.host.deck : myDuelDeck(this.save, this.D);   // 실시간: 두 기기 모두 왼쪽은 방장 덱
    const adultAt = gcfg(this.D).growLv?.adult ?? 99, bench = this.live ? this.live.host.bench ?? [] : myDuelBench(this.save, this.D);
    const seed = this.live ? this.live.seed : Number(new URLSearchParams(window.location.search).get('seed')) || Date.now() % 100000;
    this.state = createGauntlet(this.D, 'arena', seed, {
      pool: mine.map((x) => x.id), levels: Object.fromEntries([...mine.map((x) => x.id), ...bench].map((id) => [id, adultAt])), builds: {},   // 덱 대결: 모두 기본 성체(2026-12-10)
      spells: [], plan: this.dd.plan, duel: { hpMul: DUEL.hpMul, need: DUEL.need, foePlan: this.dd.foePlan, foeBench: this.dd.foeBench, bench, live: !!this.live, code: this.duelIn.code, name: this.duelIn.name }, prelude: true, companion: this.live ? this.live.host.companion : duelCompanion(this.save, this.D),
    });
    window.__gauntlet = { scene: this, get state() { return this.scene.state; }, data: this.D };
    setPlan(this.state, this.D, this.live ? this.live.host.plan ?? 'front' : this.save.duel?.lastPlan ?? this.save.duel?.plan ?? 'front');
    if (this.live) liveBegin(this);
    this.drawHud();
    this.state.events.length = 0;
    this.time.delayedCall(80, () => this.showRegroup());
  }
  seatXYe(k) { return seatXY('e', k); }

  begin(hard, tier = null, extra = {}) {
    turnStart();   // 비춤 놀이터: 난이도까지 고르고 나서 새 도전(무제한 도전에서 다음 스테이지로 넘어가는 것은 같은 도전이라 여기를 안 지남)
    this.bindCheer();
    const daily = extra.daily ?? null, endless = !!extra.endless;
    // 일일 도전: 날짜로 정한 시드(모두 같은 적) · 주머니와 준비물은 두고 감(같은 조건)
    const seed = daily ? daily.seed : Number(new URLSearchParams(window.location.search).get('seed')) || Date.now() % 100000;
    const bag = daily ? { pouch: 0, prep: null } : takeOutForRun(this.save, this.D);
    if (!daily && !endless) clearRun(this.save);   // 새 판을 시작하면 저장해 둔 판은 지움(난이도 창에서 알림)
    writeSave(this.registry.get('storage'), this.save);
    if(!endless && !daily){
      if(hard)this.registry.set('atlas',{w:tier??'hard',id:this.stageId});
      else this.registry.remove('atlas');
    }
    const bo = battleOptions(this.save, this.D, this.stageId);
    // 사연 판(보통 스테이지): 사연 동물이 덱 맨 앞 칸에 꼭 서고(못 만난 동물은 손님), 체력·공격 +storyBuff%
    const sp = !endless && !daily ? storyPool(bo.pool ?? [], this.D, this.stageId, this.D.config.soul?.deckSize ?? 6) : null;
    if (sp?.story.length) { bo.pool = sp.pool; bo.story = sp.story; }
    bo.learn = learnOf(this.save, this.stageId, tier ?? (hard ? 'hard' : 'normal'));      // 이 난이도에서 배운 것
    this.state = createGauntlet(this.D, this.stageId, seed, { ...bo, hard, tier, trainingPct: training(this.save, this.D).reduction, pouch: bag.pouch, prep: bag.prep, prelude: true, endless, daily: daily ? { rule: daily.rule, day: daily.day } : null });
    if (sp?.story.length && !this.phone) this.time.delayedCall(1500, () => this.toast(`📖 사연 친구 ${sp.story.map((id) => this.D.unitById[id].name).join(' · ')} 합류 · 체력·공격 +${gcfg(this.D).storyBuff ?? 10}%`, '#ffe27a'));
    // 도전 안내는 출전 준비 화면의 상자에(showRegroup)
    if (bag.pouch || bag.prep) this.time.delayedCall(900, () => this.toast(`🎒 들고 옴: 💰${this.state.gold}${bag.prep?.relics?.length ? ` · 유물 ${bag.prep.relics.length}` : ''}${bag.prep?.food ? ` · 🍖${bag.prep.food}` : ''}${bag.prep?.feathers ? ` · 🪶${bag.prep.feathers}` : ''}`, '#ffd84d'));
    { const lead = leaderOf(this.state, this.D); if (lead) this.time.delayedCall(sp?.story.length ? 3000 : bag.pouch || bag.prep ? 2400 : 900, () => {
      if (this.state.prelude && !this.toastT?.alpha) this.toast(leaderLine(this.D, lead), '#ffd84d', 2200);
    }); }   // 리더 스킬: 앞 알림이 지나간 뒤 한 줄(조금 오래 보임, 자세히는 위쪽 👑)
    this.time.delayedCall(1500, () => this.warmVoices());
    window.__gauntlet = { scene: this, get state() { return this.scene.state; }, data: this.D,
      rigs: { unitRig, queue: (ids) => { queueMotionSheets(this, ids); queueUltFx(this, ids.flatMap((id) => this.D.recipeById[id]?.parts ?? [id])); this.load.start(); } },   // 시험용: 그림 검수(키메라·슬라임 도트)
      jump: (n) => { const st = this.state; st.enc = n; st.prelude = false; this.clearUi?.(); this.tutShow?.(''); this.eViews.forEach((v) => v.c.destroy()); this.eViews.clear(); startEncounter(st, this.D); this.startFightView(); } };   // 시험용: n번째 교전으로
    this.drawHud(); this.dressBoss();
    // 스테이지 1 튜토리얼: 처음 한 번, 하나씩 따라 하며 진행
    this.tut = this.stageId === 'forest-1' && !this.save.tutorialDone && !hard && !this.special ? { fights: 0, regroups: 0, wait: null, learned: [] } : null;
    this.state.tutorial = !!this.tut; goalStart(this);
    // 첫 교전도 정비 화면부터: 자리·작전·다음 적을 보고 ▶ 출발
    this.state.events.length = 0;
    this.time.delayedCall(80, () => { this.showRegroup(); if (this.tut) this.tutShow(this.phone ? '출발을 눌러요!' : '따라 해 봐요! ▶ 출발', 1170, this.phone ? 650 : 660, this.phone ? '친구들이 알아서 싸워요' : '처음 판은 하나씩 배워요'); });
  }

  /** 덱에 없다가 끼어든 친구(첫 판의 역할 채우기·전설 카드·손님)와 그 친구로 만들 키메라 그림을 받아 둠. 빠진 것이 없으면 아무것도 안 함 */
  dressFriends() {
    const s = this.state; if (!s || s.duel) return;
    const own = [...(s.field ?? []), ...(s.bench ?? [])].map((u) => u?.speciesId).filter(Boolean), base = [...new Set([...(s.pool ?? []), ...own])].filter((id) => this.D.unitById[id]), key = base.join() + own.join(); if (key === this._dressed) return; this._dressed = key;
    const ids = [...base, ...own.filter((id) => !this.D.unitById[id]), ...mixArtIds(this.D, base)]; queueMotionSheets(this, ids); queueUltFx(this, ids); this.load.start();
  }
  /** 이 판에 나올 졸개 가운데 아직 안 불러온 그림을 받아 둠(난이도마다 새 졸개가 다름). 첫 교전 다음부터 나오므로 그 전에 다 받음 */
  dressFoes() {
    const ids = [...new Set((this.state?.plan ?? []).flatMap((q) => q.ids ?? []))].filter((id) => this.D.enemyById[id] && !this.D.enemyById[id].boss && !this.D.enemyById[id].animal && !this.cache.json.exists('alive-en_' + id) && !this.cache.json.exists('dotM-en_' + id));
    if (!ids.length) return; queueMotionSheets(this, ids.map((id) => 'en_' + id), false); this.load.start();
  }

  /** 아직 받지 않을 보스(이어 하기면 곧 나올 보스는 뺌) */
  farBosses(data, resume = null) { const boss = (id) => !!data.enemyById[id]?.boss, near = resume ? bossesAhead(resume.plan, resume.enc, boss) : []; return Object.keys(data.enemyById).filter((id) => boss(id) && !near.includes(id)); }
  /**
   * 보스 그림 창고: 세 교전 앞까지의 보스만 몸·이펙트 그림을 받고, 지나간 보스 것은 내림. 정비 화면마다 부름.
   * 보스 하나가 기억을 40~110MB 쓰므로 한 판에 다 올려 두면 휴대폰이 버티지 못함
   */
  dressBoss() {
    this.dressFoes(); this.dressFriends(); const s = this.state, D = this.D; if (!s?.plan || s.duel) return;
    const boss = (id) => !!D.enemyById[id]?.boss, skins = (id) => D.enemyById[id]?.skin ?? null;
    const worn = [...(s.field ?? []), ...(s.bench ?? [])].map((u) => u?.copy?.id).filter((id) => id && boss(id));   // 슬라임이 따라 하는 보스
    const near = bossesAhead(s.plan, s.enc, boss);
    this.time.delayedCall(1200, () => { if (this.state === s && s.phase === 'regroup') dropFarBosses(this, { all: Object.keys(D.enemyById).filter(boss), near: [...bossesAhead(s.plan, s.enc, boss), ...worn], ters: terOf, skins, holy: [...(s.field ?? []), ...(s.bench ?? [])].filter((u) => u && isTrue(u)).flatMap((u) => u.parts) }), dropAwe(this, bossesAhead(s.plan, s.enc, boss)); });   // 끝난 싸움의 남은 장면이 다 지나간 뒤에
    if (!near.length) return; queueBossKit(this, near);
    queueMotionSheets(this, near.map((id) => 'en_' + (skins(id) ?? id)), false); this.load.start();      // 난이도 옷은 같은 자료의 다른 색판(look.js wearDot)
  }

  /** 💾 저장한 판 이어 하기(6웨이브 저장): 그 정비 화면부터. 못 읽으면 원본을 남기고 난이도 창으로 */
  /** 깃발에서 다시(climb.js): 그때의 팀 그대로 그 정비 화면부터. 새 도전 한 번으로 침 */
  resumeFlag() {
    const f = flagOf(this.save, this.stageId), st = f ? resumeFlag(this.save, this.D) : null; if (!st) { dropFlag(this.save); this.toast('깃발을 찾지 못했어요', '#ff8a7a'); this.chooseDifficulty(); return; }
    turnStart(); clearRun(this.save); this.keepSave(); this.bindCheer(); this.state = st; this.runKept = true; window.__gauntlet = { scene: this, get state() { return this.scene.state; }, data: this.D };
    this.drawHud(); this.dressBoss(); this.tut = null; st.tutorial = false; st.events.length = 0; this.cameras.main.fadeIn(180, 0, 0, 0);
    st.xpLast = null; st.mvp = null;
    this.time.delayedCall(60, () => {
      this.showRegroup();
      const n = 1 + (st.offer?.free ?? 0);
      if (this.phone) this.toast('깃발에서 다시!  ·  체력 회복  ·  보상 '+n+'개', '#8affc4',2400);
      else flagPlate(this, '깃발에서 다시!', '모두 기운을 되찾고 지원군도 왔어요. 보상을 '+n+'개 골라요', 3800);
      sfx('companion');
    });
  }
  resumeSaved() {
    const rs = savedRunOf(this.save, this.stageId), st = rs ? savedRegroup(this.save,this.D) : null;
    if (!st) { this.toast('저장한 판을 읽지 못했어요', '#ff8a7a'); this.chooseDifficulty(); return; }
    turnStart();
    this.bindCheer();
    this.state = st;
    if(st.hard)this.registry.set('atlas',{w:st.tier??'hard',id:st.stage.id});
    else this.registry.remove('atlas');
    this.runKept = true;
    window.__gauntlet = { scene: this, get state() { return this.scene.state; }, data: this.D };
    this.drawHud(); this.dressBoss();
    this.tut = null;
    if (this.state) this.state.tutorial = false;
    st.events.length = 0;
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.time.delayedCall(80, () => { this.showRegroup(); this.fx.banner('💾 이어 하기', '#9fe0ff', `${rs.enc}/${rs.of} 교전 뒤 정비부터`); });
  }

  /** 무제한 도전: 스테이지가 바뀌면 장면을 새로 열고(배경·적 그림) 하던 판을 그대로 이어 감 */
  resumeEndless(state) {
    this.bindCheer();
    this.state = state;
    window.__gauntlet = { scene: this, get state() { return this.scene.state; }, data: this.D };
    this.drawHud(); this.dressBoss();
    this.tut = null;
    if (this.state) this.state.tutorial = false;
    state.events.length = 0;
    this.cameras.main.fadeIn(350, 0, 0, 0);
    const r = nextEncounter(state, this.D);
    if (!r.ok) { this.showRegroup(); return; }
    this.startFightView();
    const lp = state.plan[state.enc]?.loop ?? 0;
    this.time.delayedCall(1500, () => this.fx.banner(`${this.stage.name}`, '#9fe0ff', lp ? `${lp + 1}바퀴째! 적이 더 세고 많아요` : '다음 스테이지로!'));
  }

  // ---------- 지휘: 표적 찍기(2026-11-28) ----------
  armCommand() {
    const s = this.state;
    if (s?.phase !== 'fight') return;
    if (s.duel) { this.toast('덱 대결에서는 표적을 못 써요'); return; }
    if (commandLeft(s, this.D) <= 0) { this.toast(s.fronts ? '표적과 길 지휘를 다 썼어요' : `표적은 교전마다 ${gcfg(this.D).command?.uses ?? 2}번이에요`); return; }
    this.cmdArmed = !this.cmdArmed; sfx('click');
    if (this.cmdArmed) this.toast('참여 가능 수를 보고 표적을 고르세요', '#ffdf83');
  }

  tapEnemy(eid) {
    const s = this.state;
    if (s?.phase !== 'fight' || s.duel || s.charging) return;
    if (s.rb && !this.cmdArmed && this.roleActs.tap('e', eid)) return;      // 힘 모으는 적: 지휘 횟수를 안 쓰고 모두 그 적에게
    if (!this.cmdArmed && clashOfE(s, eid)) return;   // 맞붙은 적을 누르면 응원이 먼저(표적 단추를 누른 뒤엔 찍힘)
    const r = commandFocus(s, this.D, eid);
    if (r.ok) this.cmdArmed = false;
    else if (this.cmdArmed) { this.toast(r.reason === 'cd' ? '조금 뒤에 다시' : r.reason === 'noUses' ? '표적과 길 지휘를 다 썼어요' : '찍을 수 없어요'); if (r.reason !== 'cd') this.cmdArmed = false; }
  }

  /** 찍는 순간: 과녁이 내려앉고, 우리 동물들에게서 표적으로 빛줄기 */
  dangerActive() {
    return this.state.fronts?.warning || this.state.bossWarn || this.state.enemies.some(e=>e.hp>0 && e.raid?.cast);
  }

  commandFx(ev) {
    const v = this.eViews.get(ev.eid); if (!v) return;
    sfx('hold');
    this.cmdMark?.objs.forEach((o) => o.destroy());
    const y0 = -(v.px ?? 80) * 0.45;
    const ring = this.add.graphics().setDepth(1491);
    const tag = this.add.text(0, 0, '🎯 여기부터!', style(17, '#ffe9a0', { stroke: '#5a0d0d', strokeThickness: 5 })).setOrigin(0.5, 1).setDepth(1492);
    this.cmdMark = { eid: ev.eid, objs: [ring, tag], ring, tag, y0, born: this.time.now, dur: ev.dur * 1000 };
    tag.setScale(1.6); this.tweens.add({ targets: tag, scale: 1, duration: 260, ease: 'Back.out' });
    const eligible = new Set(commandPreview(this.state, this.state.enemies.find(e=>e.eid===ev.eid)).members.filter(m=>!m.block).map(m=>m.uid));
    const lines = this.add.graphics().setDepth(1489);
    for (const [uid, w] of this.uViews) { const u = this.state.field.find((x) => x.uid === uid); if (!u || !eligible.has(uid)) continue; lines.lineStyle(BORDER.outline, PAL.gold, 0.75).lineBetween(w.c.x, w.c.y - 30, v.c.x, v.c.y + y0); }
    this.tweens.add({ targets: lines, alpha: 0, duration: 420, onComplete: () => lines.destroy() });
    this.fx.ring?.(v.c.x, v.c.y, 0xff6b5a, 1.6, 380);
  }

  /** 매 프레임: 찍힌 표적을 따라다니는 과녁 · 표적 고르는 중이면 적 발밑에 고리 */
  tickCommand() {
    const s = this.state, M = this.cmdMark, g = this.cmdG;
    if (M) {
      const t = s.phase === 'fight' ? commandTarget(s) : null, v = t && t.eid === M.eid ? this.eViews.get(M.eid) : null;
      if (!v) { M.objs.forEach((o) => o.destroy()); this.cmdMark = null; }
      else {
        const x = v.c.x, y = v.c.y + M.y0, a = this.time.now / 260, left = Math.max(0, (s.cmd.until - s.time) * 1000 / M.dur), R = 40;
        M.ring.clear();
        M.ring.lineStyle(4, 0xff3b2e, 0.95).strokeCircle(x, y, R).lineStyle(2, 0xffe9a0, 0.95).strokeCircle(x, y, R * 0.55);
        for (let i = 0; i < 4; i++) { const q = a + (i * Math.PI) / 2; M.ring.lineStyle(4, 0xffe9a0, 1).lineBetween(x + Math.cos(q) * (R + 4), y + Math.sin(q) * (R + 4), x + Math.cos(q) * (R + 14), y + Math.sin(q) * (R + 14)); }
        M.ring.lineStyle(5, 0xffd84d, 0.9).beginPath(); M.ring.arc(x, y, R + 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left, false); M.ring.strokePath();   // 남은 시간
        const info = commandPreview(s,t);
        M.tag.setText('🎯 '+info.label).setPosition(Phaser.Math.Clamp(x, 80, 1200), y - R - 22);
        for (const m of info.members) {
          const ally=this.uViews.get(m.uid);
          if(!m.block || !ally?.c.visible)continue;
          const ax=ally.c.x+24,ay=ally.c.y-54;
          M.ring.fillStyle(0x11182b,.9).fillCircle(ax,ay,12);
          if(m.block==='locked') M.ring.lineStyle(3,0xffdc86).strokeCircle(ax,ay-3,4).fillStyle(0xffdc86).fillRoundedRect(ax-6,ay-2,12,9,2);
          else M.ring.lineStyle(3,0xa5b5d0).lineBetween(ax-5,ay+5,ax+5,ay-5).lineBetween(ax-5,ay-5,ax+5,ay+5);
        }
      }
    }
    if (!g) return;
    g.clear();
    const preview = this.commandLabels ??= [];
    let used = 0;
    if (this.cmdArmed && s.phase === 'fight') {
      const k = 0.6 + 0.4 * Math.sin(this.time.now / 140);
      for (const [eid, v] of this.eViews) { const e = s.enemies.find((x) => x.eid === eid); if (!e || e.hp <= 0 || e.awayLeft > 0 || !v.c.visible) continue;
        g.lineStyle(BORDER.outline, PAL.danger, k).strokeEllipse(v.c.x, v.c.y + 34, (v.size ?? 34) * 2.8, 28);
        const lab=preview[used] ??= this.add.text(0,0,'',style(18,'#fff3c8',{backgroundColor:'#182235',padding:{x:6,y:3}})).setOrigin(.5).setDepth(1600);
        const info=commandPreview(s,e), x=Phaser.Math.Clamp(v.c.x,76,1204);
        let y=v.c.y+61;
        for(let j=0;j<used;j++) if(Math.abs(x-preview[j].x)<109 && Math.abs(y-preview[j].y)<31) y=preview[j].y+32;
        lab.setVisible(true).setText(info.label).setColor(info.count?'#ffe598':'#ff998d').setPosition(x,Math.min(583,y));
        used++;
      }
    }
    for(let i=used;i<preview.length;i++)preview[i].setVisible(false);
  }

  // ---------- 튜토리얼(스테이지 1) ----------
  // 단계: 0 보기 → 1 보상 고르기 → 2 다음 → 3 자리 바꾸기 → 4 같은 동물 겹쳐 진화 → 5 마법 → 6 보스
  /** 따라 하기 말풍선: 큰 한 줄 + 작은 한 줄, 👆로 누를 곳. 위쪽 띠에 배운 것(1스테이지 진행) */
  tutShow(text, px = null, py = null, sub = '') {
    this.tutObjs?.forEach((o) => o.destroy());
    this.tutObjs = [];
    this.combatLesson=null;
    if (!text) return;
    // 전투 중에는 시간과 일시정지 단추 아래, 기록판과 미니맵 사이에 둔다.
    const fight=this.state.phase==='fight';
    const tt=fight&&!this.phone?this.tut:null;
    const W=fight?686:this.phone?782:720, H=this.phone?80:tt?112:68;
    const cx=fight?667:this.phone?496:640,x=cx-W/2,y=fight?114:this.phone?1:6;
    if(fight)this.combatLesson={x:cx,y:y+H/2,w:W,h:H,objs:this.tutObjs};
    const g = this.add.graphics().setDepth(2799);
    g.fillStyle(0x0d1530, this.phone ? 1 : .96).fillRoundedRect(x,y,W,H,16).lineStyle(BORDER.outline,PAL.gold,.9).strokeRoundedRect(x,y,W,H,16);
    this.tutObjs.push(g);
    const canSkip = this.lessonHold && ['cheer', 'rush', 'spell'].includes(this.tut?.wait);
    const labelX = canSkip ? cx - 68 : cx;
    const labelW = W - (canSkip ? 204 : 32);
    if (canSkip) {
      this.tutObjs.push(button(this, x + W - 88, y + (tt ? 40 : H/2), 158, 62, '건너뛰기',
        () => skipCombatLesson(this), { depth: 2803, variant: 'secondary', size: this.phone ? 28 : 21 }));
    }
    const top = sub ? (tt ? 28 : this.phone?23:20) : H/2;
    const t = this.add.text(labelX,y+top,text,style(this.phone ? 36 : 27,TXT.main,{ stroke:'#000',strokeThickness:3 })).setOrigin(.5).setDepth(2800);
    this.tutObjs.push(t);
    if (this.phone || canSkip) fitLine(t,labelW);
    if (sub) {
      const info = this.add.text(labelX,y+(this.phone ? 60 : tt ? 60 : 50),sub,style(this.phone ? 28 : 16,'#ffe9a8')).setOrigin(.5).setDepth(2800);
      this.tutObjs.push(this.phone || canSkip ? fitLine(info,labelW) : info);
    }
    if (tt) {
      const row = TUT_LESSONS.filter(L => L.id !== 'cheer' || this.holdOn).map((L) => `${tt.learned.includes(L.id) ? '✔' : tt.now === L.id ? '▶' : '·'}${L.icon}`).join('  ');
      this.tutObjs.push(this.add.text(640, y + H - 16, row, style(13, '#9fb3c8')).setOrigin(0.5).setDepth(2800));
    }
    this.tweens.add({ targets: t, scale: { from: t.scaleX*.9, to: t.scaleX }, duration: 260, ease: 'Back.out' });
    if (px != null) {
      const ring = this.add.circle(px, py, 34).setStrokeStyle(4, 0xffe066, 1).setDepth(2801);
      this.tweens.add({ targets: ring, scale: 1.5, alpha: 0, duration: 700, repeat: -1 });
      const pointUp = this.phone && py >= 270 && py <= 290 && px >= 674, low = py > 590;
      const handY = low ? py-88 : pointUp ? py+52 : py+8;
      const h = this.add.text(px, handY, low ? '👇' : '👆', style(46)).setOrigin(0.5, 0).setDepth(2802);
      this.tutObjs.push(ring, h);
      this.tweens.add({ targets: h, y: handY+14, yoyo: true, repeat: -1, duration: 420 });
    }
  }
  tutLearn(id, msg = '') {
    const t = this.tut; if (!t) return;
    if (!t.learned.includes(id)) t.learned.push(id);
    t.wait = null; t.now = null; this.lessonHold = false; t.hint = false;
    sfx('reveal');
    this.tutShow(msg || '좋아요!', null, null);
    this.time.delayedCall(2200, () => { if (this.tut === t && !t.wait) this.tutShow(''); });
  }

  /**
   * 1스테이지 따라 하기(2026-12-01 "1웨이브당 한 시스템씩 튜토리얼처럼 따라해보게 … 진화와 키메라를 자연스럽게"):
   * 교전마다 하나 — ⚔️ 돌격 → 🌍 새 친구·자리 → 🔮 마법 → 🍖 먹이(성장) → 🔁 같은 동물 겹치기(진화) → 💎 유물 → 🧬 키메라.
   * 배울 때는 싸움이 잠깐 멈추고(lessonHold) 누를 곳을 👆로 가리킴. 2스테이지부터는 스스로(짧은 💡 힌트만).
   */
  tutAt(ev, arg = null) {
    const t = this.tut; if (!t) return;
    const s = this.state, D = this.D;
    if (ev === 'reward') {
      if (clearSkippedLesson(t, s.offer?.taken)) {
        this.lessonHold = false;
        this.tutShow('보상을 받았어요', null, null, '정비를 마치면 다음을 눌러요');
      } else if (t.hint && !t.wait) this.tutShow('');   // 보상을 받았는데 고르라는 말이 남아 있던 것
      t.hint = false;
      return;
    }
    const ask = (id, text, px, py, sub = '') => { t.wait = id; t.now = id; this.tutShow(text, px, py, sub); };
    const card = (k) => [774, 966, 1158][['globe', 'food', 'relic'].indexOf(k)];
    if (ev === 'fightStart' || ev === 'next') {
      // 배치나 합성을 생략해도 이전 정비 안내가 다음 교전을 막지 않게 한다.
      t.wait = null; t.now = null; this.lessonHold = false;
      t.fights += 1; t.skipped = false;
      this.tutShow('');
      if (LESSONS[t.fights] === 'spell' && this.spellBtns?.length) {   // 🔮 마법: 마력을 채워 주고 단추를 가리킴
        s.mana = Math.max(s.mana ?? 0, D.config.spells?.max ?? 100);
        t.spellAt = this.time.now + 1800;
      }
      if (t.fights === 4) this.time.delayedCall(2000, () => { if (!t.wait && this.tut === t) { this.tutShow('빈집털이도 있어요!', null, null, '초록일 때 누르면 몰래 가서 차원문을 때려요'); this.time.delayedCall(3200, () => { if (!t.wait && this.tut === t) this.tutShow(''); }); } });
      return;
    }
    if (ev === 'cheer') return finishCombatAction(this, 'cheer');
    if (ev === 'cast') return finishCombatAction(this, 'spell');
    if (ev === 'rushed') return finishCombatAction(this, 'rush');
    if (ev === 'regroup') {
      if (t.lastRegroup === s.enc) return;   // 같은 정비에서 화면만 다시 그림
      t.lastRegroup = s.enc; t.regroups += 1;
      const o = s.offer;
      if (!o || o.taken) return;
      if (t.regroups === 1) {   // 🌍 새 친구: 비어 있는 3열을 채울 친구를 확정으로
        const want = D.config.roster.starter.find((id) => !s.field.some((u) => u.speciesId === id) && homeCol({ kind: 'base', speciesId: id, stats: D.unitById[id] }) === 2) ?? D.config.roster.starter.find((id) => !s.field.some((u) => u.speciesId === id));
        if (want && o.globe) o.globe[0] = { speciesId: want, traits: [] };
        o.dropped = null;
        return ask('globe', '🌍 새 친구를 데려와요', card('globe'), 280, '보상은 정비 때마다 하나');
      }
      if (t.regroups === 2) { o.dropped = null; return ask('food', '🍖 먹이 → 동물을 톡', card('food'), 280, '먹으면 자라요 (어린 → 성장기)'); }
      if (t.regroups === 3) {   // 🔁 진화: 같은 동물을 확정으로
        const same = [...s.field, ...s.bench].find((u) => u && u.kind === 'base' && u.stage !== 'spirit');
        if (same && o.globe) o.globe[0] = { speciesId: same.speciesId, traits: [] };
        o.dropped = null; t.evolveSp = same?.speciesId ?? null;
        return ask('globe2', josa(`🌍 ${same ? D.unitById[same.speciesId].name : '같은 동물'}을(를) 한 마리 더`), card('globe'), 280, '같은 동물을 겹치면 진화!');
      }
      if (t.regroups === 4) { o.dropped = null; return ask('relic', '💎 유물을 하나 골라요', card('relic'), 280, '이번 판 내내 팀 전체가 세져요'); }
      if (t.regroups === 5 && s.firstFusion) {   // 🧬 키메라: 같은 강(새·포유류…) 어른 둘을 준비하고 첫 합성은 꼭 성공
        const pick = this.tutChimeraPair();
        if (pick && o.globe) {
          o.globe[0] = { speciesId: pick.b, traits: [] }; o.dropped = null;
          t.chimera = pick; s.tutSure = s.firstFusion === true;
          return ask('globe3', josa(`🌍 ${D.unitById[pick.b].name}을(를) 데려와요`), card('globe'), 280, '다른 동물끼리 겹치면 키메라!');
        }
      }
      return;
    }
    if (ev === 'joined') {
      const u = arg;
      if (t.wait === 'globe') { t.learned.push('globe'); const bi = s.bench.findIndex((x) => x === u); if (bi >= 0) { const b = BENCH(bi); return ask('place', '✋ 끌어서 빈 자리에', b.x, b.y - 40, '1열 막기 · 2열 때리기 · 3열 응원하기'); } return this.tutLearn('globe'); }
      if ((t.wait === 'globe2' && t.evolveSp !== u.speciesId) ||
          (t.wait === 'globe3' && t.chimera?.b !== u.speciesId)) {
        s.tutSure = false;
        t.wait = t.now = null;
        this.lessonHold = false;
        this.tutShow('자유 영입 · '+D.unitById[u.speciesId].name, null, null, '빈자리에 배치하거나 합성 공방에서 짝을 찾아보세요');
        return;
      }
      if (t.wait === 'globe2') {   // 같은 종·같은 단계여야 겹쳐짐: 낮은 쪽을 높은 쪽 단계로 맞춤
        const ord = ['young', 'teen', 'adult'];
        let tg = [...s.field, ...s.bench].find((x) => x && x !== u && x.kind === 'base' && x.speciesId === u.speciesId && x.stage !== 'spirit');
        let nu = u;
        if (tg && ord.indexOf(tg.stage) < ord.indexOf(nu.stage)) tg = tutorGrow(s, D, tg.uid, nu.stage);
        else if (tg && ord.indexOf(nu.stage) < ord.indexOf(tg.stage)) nu = tutorGrow(s, D, nu.uid, tg.stage);
        t.evo = { from: nu?.uid, to: tg?.uid };
        const bi = s.bench.findIndex((x) => x && x.uid === nu?.uid); const b = bi >= 0 ? BENCH(bi) : null;
        if (tg?.seat != null) this.time.delayedCall(50, () => this.showRegroup());
        return ask('evolve', `✋ 끌어서 ${tg?.stats.name ?? u.stats.name} 위에 겹쳐요`, b?.x ?? null, b ? b.y - 40 : null, '같은 동물 둘 → 한 단계 위로');
      }
      if (t.wait === 'globe3' && t.chimera) {
        // 데려온 친구와 짝을 어른(성체)으로: 키메라는 어른끼리
        const a0 = [...s.field, ...s.bench].find((x) => x && x.uid === t.chimera.uidA) ?? [...s.field, ...s.bench].find((x) => x && x.kind === 'base' && x.speciesId === t.chimera.a);
        const a = a0 ? tutorGrow(s, D, a0.uid, 'adult') : null;
        const n = tutorGrow(s, D, u.uid, 'adult');
        t.chimera.uidA = a?.uid; t.chimera.uidB = n?.uid;
        this.time.delayedCall(50, () => this.showRegroup());
        this.sync?.(0);
        const bi = s.bench.findIndex((x) => x && x.uid === n?.uid); const b = bi >= 0 ? BENCH(bi) : null;
        return ask('chimera', josa(`✋ ${n?.stats.name ?? '친구'}을(를) ${a?.stats.name ?? D.unitById[t.chimera.a].name} 위에!`), b?.x ?? null, b ? b.y - 40 : null, '둘 다 어른이 됐어요 · 첫 키메라는 꼭 성공');
      }
      return;
    }
    if (ev === 'moved' && t.wait === 'place') return this.tutLearn('globe', '자리 잡았어요! ▶ 다음');
    if (ev === 'fed' && t.wait === 'food') return this.tutLearn('food', arg.grew ? '쑥쑥! 한 단계 자랐어요' : arg.healed ? '체력을 회복했어요' : '먹이를 줬어요!');
    if (ev === 'evolve' && t.wait === 'evolve') return this.tutLearn('evolve', '진화! 더 세졌어요 ✨');
    if (ev === 'relic' && t.wait === 'relic') return this.tutLearn('relic', '유물은 저절로 효과가 나요 · 위 💎 줄');
    if (ev === 'chimera' && t.wait === 'chimera') { this.tutLearn('chimera', '🧬 키메라 탄생! 이제 보스까지 가 봐요'); this.save.tutorialDone = true; return; }
    if (ev === 'boss') { this.tutShow('👑 보스! 지금까지 배운 걸 다 써요', null, null, '⚔️ 돌격 · 🔮 마법 · 빈집털이'); this.time.delayedCall(3800, () => { if (!t.wait && this.tut === t) this.tutShow(''); }); }
  }

  /** 따라 하기 키메라 짝: 덱에 있는 동물 A(이미 데리고 있음)와 같은 강의 B — 키메라 그림이 있는 짝을 먼저 */
  tutChimeraPair() {
    const s = this.state, D = this.D, cls = D.config.genes?.cls ?? {};
    const have = [...s.field, ...s.bench].filter((u) => u && u.kind === 'base' && u.stage !== 'spirit');
    const pool = s.pool ?? D.config.roster.starter;
    for (const a of have) for (const b of pool) {
      if (b === a.speciesId || !cls[b] || cls[b] !== cls[a.speciesId]) continue;
      const key = [a.speciesId, b].sort().join('+');
      if (D.recipeByPair?.[key]) return { a: a.speciesId, b, uidA: a.uid };
    }
    return null;
  }

  // ---------- HUD ----------
  drawHud() {
    const s = this.state;
    // UI 2차: 위 띠 = 토큰 색 띠(아래 짙은 선 + 크림 금 실선). 글자는 모두 가운데 줄(y 27)에 맞춤
    const top = this.topG = this.add.graphics().setDepth(1800);
    top.fillStyle(PAL.s0, 0.96).fillRect(0, 0, 1280, 52).fillStyle(PAL.s2, 0.6).fillRect(0, 0, 1280, 6).fillStyle(PAL.s2, 0.3).fillRect(0, 6, 1280, 8).fillStyle(PAL.ink, 1).fillRect(0, 50, 1280, 6).fillStyle(0xf0c45c, 1).fillRect(0, 51, 1280, 1).fillStyle(0xb0752a, 1).fillRect(0, 52, 1280, 1).fillStyle(0x5c3420, 1).fillRect(0, 53, 1280, 1);
    if (!this.live) this.helpBtn = helpButton(this, s.duel ? 742 : 958, 27, null, { depth:1805, width:112, height:42, label:'?  안내' });
    this.hudEnc = this.add.text(110 + fsGap(50), 27, '', titleStyle(TYPE.h2, TXT.main, { strokeThickness: 4 })).setOrigin(0, 0.5).setDepth(1801);   // 왼쪽 위 🏠 · ⏸ · 전체화면 자리 비움
    this.hudInfo = this.add.text(1256, 27, '', style(TYPE.label, TXT.main, { stroke: TXT.ink, strokeThickness: 3 })).setOrigin(1, 0.5).setDepth(1801);
    const modeX = s.duel ? 466 : s.endless ? 376 : 296;
    this.hudMode = this.add.text(modeX + 12, 27, s.world && s.hard ? WORLDS[s.world.w].mode+' · '+s.world.name : s.duel ? '덱 대결' : s.endless ? '♾ 무제한 도전' : s.daily ? `☀ 일일 · ${DAILY_RULES[s.daily.rule]?.name ?? ''} · 한 번 지면 끝` : s.tier === 'god' ? '⚡ 신계 · 한 번 지면 끝' : s.tier === 'hardcore' ? '하드코어 · 한 번 지면 끝' : s.hard ? '하드 · 한 번 지면 끝' : '노멀', style(TYPE.caption, s.endless ? TXT.info : s.daily ? TXT.gold : s.hard ? TXT.danger : TXT.success)).setOrigin(0, 0.5).setDepth(1802);
    // 난이도 뱃지: 공용 알약 모양(띠 가운데 줄에 딱 붙임)
    this.pressureKey = null;
    this.pressureHint = pressureAt(s,this.D) && !this.live ?
      this.add.text(882,27,'',style(18,TXT.gold)).setOrigin(1,.5).setDepth(1804).setInteractive({useHandCursor:true}) : null;
    this.pressureHint?.on('pointerdown', (p,lx,ly,ev)=>{
      ev?.stopPropagation();
      const fightingBoss = s.phase === 'fight' && s.plan[s.enc]?.boss;
      showSystemGuide(this.scene.get('HomeOverlay'),this,fightingBoss?'boss':'pressure');
    });
    this.modeBg = this.add.graphics().setDepth(1801);   // 난이도 뱃지 바탕: 교전 글자 바로 오른쪽에 붙임(updateHud에서 따라감)
    // 교전 타이머(2026-11-29 "타이머 잘 안 보이는데"): 굵은 막대 + 테두리 + 큰 ⏱ 글씨. 남은 시간에 따라 하늘 → 노랑(20초) → 빨강(10초, 깜빡임)
    // UI 2차: 상태 판 하나에 [⏱ 타이머 뱃지 | 남은 시간 막대 / 우리 대 적 막대]를 묶음(예전엔 두 막대가 따로 떠 있었음)
    this.statusG = this.add.graphics().setDepth(1800);
    drawPanel(this.statusG, HUD2.x, HUD2.y, HUD2.w, HUD2.h, { plain: true, r: RADIUS.md, alpha: 0.9 });
    drawBadge(this.statusG, HUD2.x + 8, HUD2.y + 7, 88, HUD2.h - 14, PAL.s0);
    this.timeBg = this.add.rectangle(HUD2.barX, HUD2.timeY, HUD2.barW, 10, PAL.ink).setOrigin(0, 0.5).setDepth(1801);
    this.timeBar = this.add.rectangle(HUD2.barX + 1, HUD2.timeY, HUD2.barW - 2, 8, PAL.info).setOrigin(0, 0.5).setDepth(1802);
    this.timeText = this.add.text(HUD2.x + 52, HUD2.y + HUD2.h / 2, '', titleStyle(TYPE.h3, TXT.main, { strokeThickness: 4 })).setOrigin(0.5).setDepth(1803);
    // 흐름 막대: 남은 체력 합계로 누가 이기고 있는지(가운데 기준 왼쪽 우리·오른쪽 적)
    this.flowTitle = this.add.text(HUD2.flowX + HUD2.flowW / 2, HUD2.flowY, '전체 전황', style(15, '#ffffff', { stroke: '#101021', strokeThickness: 4 })).setOrigin(0.5).setDepth(1803).setVisible(false);
    this.flowG = this.add.graphics().setDepth(1801);
    this.flowL = this.add.text(HUD2.flowX - 8, HUD2.flowY, '', style(TYPE.caption, TXT.gold, { stroke: TXT.ink, strokeThickness: 3 })).setOrigin(1, 0.5).setDepth(1802);
    this.flowR = this.add.text(HUD2.flowX + HUD2.flowW + 8, HUD2.flowY, '', style(TYPE.caption, TXT.magic, { stroke: TXT.ink, strokeThickness: 3 })).setOrigin(0, 0.5).setDepth(1802);
    // 아래: 기록 3줄 + 배속 + 마법
    // UI 2차: 아래 띠 = 위 띠와 같은 토큰 띠. 단추는 모두 한 줄(가운데 y = BAR.y, 높이 BAR.h)
    this.bottom = this.add.graphics().setDepth(1800);
    this.bottom.fillStyle(PAL.s1, 0.94).fillRect(0, 604, 1280, 116).fillStyle(PAL.ink, 1).fillRect(0, 602, 1280, 2).fillStyle(PAL.rim, 0.35).fillRect(0, 605, 1280, 1);
    this.logText = this.add.text(206, 616, '', style(TYPE.caption, TXT.sub, { lineSpacing: 4, wordWrap: { width: 190 }, maxLines: 3 })).setDepth(1801);
    // 딜 미터기: 왼쪽 위 실시간 판(초상화·이름·넣은 피해, 기본 보이기) + 아래 띠 왼쪽 '📊 딜 미터' 단추(판 숨기기/보이기, 저장)
    const livePref = { get: () => this.hpFrames ? this.rbMeter : this.save?.meterLive ?? !(this.phone || this.hantaHere), set: (v) => { if (this.hpFrames) { this.rbMeter = !!v; return; } if (!this.save) return; this.save.meterLive = !!v; writeSave(this.registry.get('storage'), this.save); } };
    this.meterHud?.destroy(); this.meterHud = new MeterHud(this, 1803, livePref);
    this.liveMeter?.destroy(); this.liveMeter = new LiveMeter(this, 1795);
    // 지휘 단추(2026-11-28): 누른 다음 적을 누르면 그 적부터. 힘싸움 중이 아닌 적은 바로 눌러도 됨
    this.updateLanes=laneHud(this,FIGHT_LANE_Y);
    this.hantaStage = this.hantaHere ? new HantaStage(this) : null; this.fuseStage = fuseCfg(this.D) || tasteCfg(this.D) ? new FuseStage(this) : null;
    this.fightHud = this.hantaHere ? new FightHud(this) : null;
    if(!this.duelIn)this.updateGround=groundLayer(this);
    this.chooseRally=rallyChoice(this);
    this.cmdBtn = button(this, BAR.cmd, BAR.y, 160, BAR.h, '🎯 표적', () => this.armCommand(), { depth: 1802, size: TYPE.body, variant: 'primary', tip: '공격 가능한 친구 수를 보고 적을 찍어요' });
    this.cmdBtn.zone.on('pointerdown', () => { if (this.state?.phase === 'fight' && commandLeft(this.state, this.D) <= 0) this.armCommand(); });   // 흐려진(못 쓰는) 단추를 눌러도 이유를 알려 줌
    this.cmdG = this.add.graphics().setDepth(1490);
    // 소리 단추(2026-12-02 손맛): 🔊📳 소리+진동 → 🔊 소리만 → 🔇 둘 다 끔
    this.muteBtn = button(this, BAR.mute, BAR.y, 52, BAR.h, soundLabel(), () => {
      const m = soundMode();
      if (m === 'all') setVibe(false); else if (m === 'sound') setMuted(true); else { setMuted(false); setVibe(true); }
      unlockAudio(); this.muteBtn.set(soundLabel()); sfx('click'); if (soundMode() === 'all') vibe(20);
    }, { depth: 1802, size: TYPE.caption, variant: 'ghost', tip: '소리·진동 켜기/끄기 (누를 때마다 바뀜)' });
    // 음악만 켜기/끄기: 효과음 단추 바로 왼쪽, 같은 크기·같은 줄(UI 2차: 예전엔 위아래로 쌓여 있었고 정비 때 작전 단추와 겹쳤음)
    this.musicBtn = musicToggleButton(this, BAR.music, BAR.y, { depth: 1802, w: 52, h: BAR.h, fill: PAL.shade });
    this.speedBtn = button(this, BAR.speed, BAR.y, 72, BAR.h, '×1', () => { this.speed = this.speed === 1 ? 1.5 : this.speed === 1.5 ? 2 : 1; this.speedBtn.set('×' + this.speed); }, { depth: 1802, size: TYPE.label, variant: 'secondary' });
    // 배운 마법은 모두 단추로(2026-11-29 검수: 예전엔 마지막 3개만 보여 마법 8종 중 앞의 것들을 못 썼음). 4개 이상이면 2줄 작은 단추
    // UI 2차: 마법 판 하나에 [🔮 마력 글자 + 막대] 와 마법 칸 격자(4칸씩). 칸에는 아이콘과 비용만 크게, 이름·설명은 마우스를 올리면 풍선으로
    const sp = (s.spells ?? []).slice(0, 8);
    const {rows, slots} = spellGrid(sp.length, this.phone);
    this.spellG = this.add.graphics().setDepth(1800);
    if (sp.length) drawPanel(this.spellG, SPELL.x, SPELL.y, SPELL.w, SPELL.h, { plain: true, r: RADIUS.md, alpha: 0.92 });
    this.manaBar = this.add.graphics().setDepth(1801);
    this.spellBtns = sp.map((id, i) => {
      const def = spellDef(this.D, id);
      const mp = spellCost(s, this.D, def);   // 마력 소모량(#110과 같은 spellCost, 유물·특성으로 줄면 그 값)
      const { x,y,w,h } = slots[i], glow = this.add.graphics().setDepth(1801);
      const lab = spellLabel({id,def,rows,w}, this.phone, mp, 0);
      return { id, def, x, y, w, h, rows, glow, label: lab, btn: button(this, x, y, w, h, lab, () => this.doSpell(id), { depth: 1802, size: rows === 2 ? TYPE.body : TYPE.label, variant: 'secondary', tip: `${def.icon} ${def.name}\n${def.desc}\n🔮 마력 ${mp} 필요 · 재사용 ${def.cd ?? 0}초\n💡 ${def.role ?? ''} — ${def.when ?? ''}` }) };
    });
    this.manaLeft = slots[0] ? slots[0].x-slots[0].w/2 : SPELL.x+10;
    this.manaText = this.add.text(this.manaLeft, SPELL.y + 11, '', style(TYPE.caption, TXT.info, { stroke: TXT.ink, strokeThickness: 3 })).setOrigin(0, 0.5).setDepth(1802);
    this.magicLine=s.spellBook?magicLine(this):null;
    if (!this.spellBtns.length) this.manaText.setVisible(false);
    if (this.phone) {
      this.hudEnc.setFontSize(s.duel || s.endless ? 24 : 32);
      this.hudInfo.setFontSize(s.duel ? 20 : 28);
      this.pressureHint?.setFontSize(28);
      this.timeText.setFontSize(32);
      this.manaText.setFontSize(24);
      this.flowTitle.setFontSize(24);
      this.flowL.setFontSize(24);
      this.flowR.setFontSize(24);
    }
  }

  /** 가진 유물 줄(위쪽 띠, 2026-11-27 "유물 선택률이 낮아"): 무엇을 가졌는지 늘 보이고, 누르면 자세히 */
  drawRelicStrip() {
    const s = this.state, ids = s.duel ? [] : (s.relics ?? []).filter((id) => this.D.relicById[id]);
    const lead = leaderOf(s, this.D);   // 리더 스킬: 유물 줄 맨 앞 👑(누르면 설명)
    const key = (lead ? `${lead.id}:${lead.favor}|` : '') + ids.join(',');
    if (this.relicStripKey === key) return;
    this.relicStripKey = key;
    this.relicStrip?.forEach((o) => o.destroy()); this.relicStrip = [];
    if (!ids.length && !lead) return;
    let x0 = Math.max(352, (this.hudMode?.x ?? 250) + (this.hudMode?.width ?? 80) + 18);
    if (lead) {
      const cr = this.add.text(x0, 27, '👑', style(17)).setOrigin(0, 0.5).setDepth(1802);
      const cz = this.add.zone(x0 + 12, 27, 30, 30).setInteractive({ useHandCursor: true }).setDepth(1803);
      cz.on('pointerdown', (p, lx, ly, ev) => { ev?.stopPropagation?.(); this.leaderDetail(lead); });
      this.relicStrip.push(cr, cz);
      x0 += LEADER_STRIP_W;
    }
    if (!ids.length) return;
    this.relicStrip.push(this.add.text(x0, 27, '💎', style(15)).setOrigin(0, 0.5).setDepth(1801));
    ids.slice(0, 15).forEach((id, i) => {
      const r = this.D.relicById[id], x = x0 + 34 + i * 29;
      const ic = relicIcon(this, r, x, 27, 26).setDepth(1802);
      const z = this.add.zone(x, 27, 28, 30).setInteractive({ useHandCursor: true }).setDepth(1803);
      z.on('pointerdown', (p, lx, ly, ev) => { ev?.stopPropagation?.(); this.relicDetail(r); });
      this.relicStrip.push(ic, z);
      if (i === ids.length - 1 && this.relicStripNew) { this.tweens.add({ targets: ic, scale: { from: ic.scale * 1.8, to: ic.scale }, duration: 500, ease: 'Back.out' }); this.relicStripNew = false; }
    });
  }

  updatePressure(s, spec) {
    if (!this.pressureHint) return;
    const counter = spec?.boss && s.phase==='fight' && s.enemies.some(e=>e.countered);
    const layers = spec?.boss ? (s.phase==='fight' ? s.ward?.left : wardLayers(s)) : null;
    const key = [s.enc,s.phase,layers,counter,this.relicStripKey].join('/');
    if (key===this.pressureKey) return;
    this.pressureKey = key;
    const p = pressureAt(s,this.D);
    const start = Math.max(352,this.hudMode.x+this.hudMode.width+18);
    const space = 882 - start - (s.relics.length ? 25+Math.min(15,s.relics.length)*29 : 0) - (leaderOf(s,this.D) ? LEADER_STRIP_W : 0);
    const left = Math.max(0,s.plan.length-1-s.enc);
    const short = p.boss ? '결계 '+(layers??0)+'겹' : '보스까지 '+left+'전';
    let detail;
    if (p.boss) detail = counter ? '최후의 반격' : '체력 40%에 결계 복구와 반격';
    else {
      const stats = p.weight ? '적 체력 +'+Math.round((p.hp-1)*100)+'%  공격 +'+Math.round((p.attack-1)*100)+'%  ·  ' : '';
      detail = stats+'승리 시 기본 회복 '+p.recovery+'%';
    }
    const text = this.pressureHint.setText(this.phone ? short : short+'  ·  '+detail).setColor(left<=2?TXT.danger:TXT.gold);
    if (space < text.width*.77) text.setText(short);
    if (space < text.width*.77 && !p.boss) text.setText(left+'전');
    text.setVisible(space>=50).setScale(Math.max(0,Math.min(1,space/text.width)));
  }

  updateHud() {
    const s = this.state, g = gcfg(this.D);
    const spec = s.plan[Math.min(s.enc, s.plan.length - 1)];
    this.hudEnc.setText(s.duel ? `⚔ 라운드 ${Math.min(s.enc + 1, s.plan.length)}  나 ${this.live?.role === 'guest' ? `${s.losses} : ${s.wins}` : `${s.wins} : ${s.losses}`} 친구` : s.endless ? `♾ ${spec?.boss ? '보스 ' : ''}${s.enc + 1}층 · 최고 ${Math.max(this.save.endless?.best ?? 0, s.wins)}` : spec?.boss ? `보스 교전 ${Math.min(s.enc + 1, s.plan.length)} / ${s.plan.length}` : `교전 ${Math.min(s.enc + 1, s.plan.length)} / ${s.plan.length}`);
    { const mx = Math.round(this.hudEnc.x + this.hudEnc.width + 16);   // 교전 글자 바로 옆(UI 2차: 떠 있던 뱃지)
      if (this.modeAt !== mx) { this.modeAt = mx; this.hudMode.setX(mx + 12); this.modeBg.clear(); drawBadge(this.modeBg, mx, 13, this.hudMode.width + 24, 28); this.relicStripKey = null; } }
    this.drawRelicStrip();
    this.updatePressure(s,spec);
    this.hudInfo.setText(s.duel ? `🏆 3판 2선승  ·  ${this.live?.role === 'guest' ? this.live.names?.[0] ?? '친구' : s.duel.name ?? '친구 덱'}` : `${s.hard ? '' : `♥ ${s.life}/${s.maxLife}   `}${s.phase === 'fight' && !s.hard && this.fightHud?.on ? '' : `💰 ${s.gold}`}`);
    const fight = s.phase === 'fight'; { const on = !(fight && this.fightHud?.on && !s.hard && !s.duel && !s.endless && !s.daily); if (this.hudMode.visible !== on) { this.hudMode.setVisible(on); this.modeBg.setVisible(on); } }          // 싸우는 동안에는 필요한 글자만
    const lim = siegeOn(s) ? siegeLimit(s) : g.timeLimit * (s.godRule === 'rush' ? 0.5 : 1), left = Math.max(0, lim - s.encTime);
    this.timeBar.setVisible(fight).setScale(Math.max(0, left / lim), 1); this.timeBg.setVisible(fight);
    { const sec = Math.ceil(left), warn = left <= 10, mid = left <= 20, blink = warn && Math.floor(this.time.now / 250) % 2 === 0;
      this.timeBar.setFillStyle(warn ? 0xff5a4a : mid ? PAL.gold : PAL.info, blink ? 0.55 : 1);
      this.timeText.setVisible(fight).setText((this.phone ? '' : '⏱ ')+`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`).setColor(warn ? '#ff8a7a' : mid ? '#ffe066' : '#ffffff').setScale(warn && blink ? 1.12 : 1); }
    this.logText.setVisible(!s.fronts && !this.phone && fight && !this.calm() && !this.meterHud?.open && this.save?.meterLive !== false).setText(s.log.slice(-3).join('\n'));   // 차분한 전투: 아래 전투 기록 줄은 숨김 · 딜 미터를 펼치면 그 자리
    this.meterHud?.setVisible(fight);
    this.liveMeter?.setVisible(fight && (this.hpFrames ? this.rbMeter : this.save?.meterLive ?? !(this.phone || this.hantaHere)));
    const max = this.D.config.spells?.max ?? 100;
    this.manaText.setText(this.phone ? '마력 '+Math.floor(s.mana) : `🔮 마력 ${Math.floor(s.mana)}/${max}`);
    magicHint(this,s,fight);
    { const mb = this.manaBar, bx = this.manaLeft + (this.phone?114:148), bw = 1258-bx, by = this.manaText.y-5; mb.clear();
      if (fight && this.spellBtns.length && !this.magicLine?.visible) { mb.fillStyle(PAL.ink, 1).fillRoundedRect(bx, by, bw, 10, 5); mb.fillStyle(0x6fb8ff, 1).fillRoundedRect(bx + 1, by + 1, Math.max(0, (bw - 2) * Math.min(1, s.mana / max)), 8, 4); mb.fillStyle(0xffffff, 0.3).fillRect(bx + 4, by + 2, Math.max(0, (bw - 8) * Math.min(1, s.mana / max)), 1); } }
    const steps=fight?sealSteps(s):[];
    for (const b of this.spellBtns) {
      const why = spellBlockG(s, this.D, b.id);
      // UI 2차: 못 쓸 때도 아이콘이 또렷하게(회색 단추 대신 어두운 단추 + 비용 글자만 붉은 기운). 눌러 보면 이유를 알려 줌
      const marked=steps.includes(b.id), chain=fight && !sealed(s) && pairReady(s,b.id);
      b.btn.setVisible(fight); b.btn.setVariant(marked&&!why?'primary':chain&&!why?'jade':!why?'secondary':'ghost');
      b.btn.text.setColor(marked?(!why?TXT.ink:'#ffe399'):chain&&!why?'#adffea':!why?TXT.main:TXT.danger);
      // 마력 소모량 + 재사용 대기 표시, 쓸 만한 순간엔 단추가 살짝 반짝임
      const cd = spellCdLeft(s, b.id), mp = spellCost(s, this.D, b.def);
      const lab = spellLabel(b, this.phone, mp, cd);
      if (b.label !== lab) { b.label = lab; b.btn.set(lab); }
      b.glow.clear();
      if (fight && (marked || (!why && (chain || (!sealed(s)&&spellWhy(s, this.D, b.id)))))) {
        const k = 0.5 + 0.5 * Math.sin(this.time.now / 260);
        b.glow.lineStyle(BORDER.outline, 0xfff2a8, 0.35 + 0.5 * k).strokeRoundedRect(b.x - b.w / 2 - 2, b.y - b.h / 2 - 2, b.w + 4, b.h + 4, Math.min(12, b.h / 2));
        b.glow.fillStyle(0xfff2a8, 0.06 + 0.1 * k).fillRoundedRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, Math.min(11, b.h / 2));
      }
    }
    this.speedBtn.setVisible(fight);
    this.updateGround?.();
    this.updateLanes?.();
    this.fuseStage?.update();
    if (this.hantaStage) { this.hantaStage.update(this.realDt || 0.016); if (s.hanta && this.speedBtn.x !== this.hantaStage.speedX) this.speedBtn.moveTo(this.hantaStage.speedX, BAR.y); }
    if (this.cmdBtn) {
      const left = commandLeft(s, this.D), show = fight && !!g.command?.on;
      this.cmdBtn.setVisible(show && !s.duel && !s.hanta);   // 덱 대결: 표적 자리에 📣 함성 단추(duelUi.js)
      if (show && !s.duel) { const lab = this.phone ? (this.cmdArmed ? '적을 톡!' : '표적 '+left+'회') : this.cmdArmed ? '🎯 누구부터?' : `🎯 표적 ${'●'.repeat(left)}${'○'.repeat(Math.max(0, (g.command.uses ?? 2) - left))}`; if (this.cmdLab !== lab) { this.cmdLab = lab; this.cmdBtn.set(lab); } this.cmdBtn.setEnabled(left > 0); }
      if (!fight || left <= 0) this.cmdArmed = false;
    }
    this.bottom.setVisible(fight); this.manaText.setVisible(fight && this.spellBtns.length > 0); this.spellG?.setVisible(fight); this.statusG?.setVisible(fight);
    this.fightHud?.update(this.realDt || 0.016);
  }

  drawFlow() {
    const s = this.state, g = this.flowG; if (!g) return;
    this.flowTitle.setVisible(s.phase === 'fight');
    g.clear();
    if (s.phase !== 'fight') { this.flowL.setText(''); this.flowR.setText(''); return; }      // 싸우는 동안에는 비웠다 다시 쓰지 않음(장마다 글자를 네 번 새로 그리던 것)
    if (siegeOn(s) && this.hantaStage) { const w = this.hantaStage.siege.words(); this.flowL.setText(w[0]); this.flowTitle.setText(w[1]); this.flowR.setText(w[2]); return; }   // 성문 대 차원문: 두 문의 체력 막대(siegeStage.js)
    const k = battleShare(s);
    this.flowK = (this.flowK ?? k) + (k - (this.flowK ?? k)) * 0.08;
    const x0 = HUD2.flowX, w = HUD2.flowW, y = HUD2.flowY;
    g.fillStyle(PAL.ink, 1).fillRoundedRect(x0 - 2, y - 7, w + 4, 14, 7);
    g.fillStyle(PAL.gold, 1).fillRoundedRect(x0, y - 5, w * this.flowK, 10, { tl: 5, bl: 5, tr: 0, br: 0 });
    g.fillStyle(0x9b6cf0, 1).fillRoundedRect(x0 + w * this.flowK, y - 5, w * (1 - this.flowK), 10, { tl: 0, bl: 0, tr: 5, br: 5 });
    g.fillStyle(0xffffff, 0.3).fillRect(x0 + 4, y - 4, w - 8, 1);
    g.fillStyle(0xffffff, 1).fillRect(x0 + w / 2 - 1, y - 7, 2, 14);
    // 양쪽 몫을 합쳐서 100%(2026-11-29 선생님 "힘싸움 게이지 합쳐서 100퍼센트로"): 예전엔 우리·적 체력을 따로 % 로 적어 100%·100%로 보였음. 막대 가운데 선이 그 경계
    const mine = Math.max(0, Math.min(100, Math.round(this.flowK * 100)));
    if (s.duel) {   // 덱 대결: 이 기기 사람 기준(실시간 손님은 오른쪽이 나)
      const g = this.live?.role === 'guest', my = g ? 100 - mine : mine;
      this.flowL.setText(`${g ? '상대' : '나'} ${mine}%`); this.flowR.setText(`${100 - mine}% ${g ? '나' : '상대'}`);
      this.flowTitle.setText(my > 53 ? '앞서요' : my < 47 ? '밀려요' : '팽팽해요');
      return;
    }
    if (this.phone) {
      this.flowL.setText('우리 '+mine+'%');
      this.flowR.setText('적 '+(100-mine)+'%');
      this.flowTitle.setText(mine>53 ? '앞서요' : mine<47 ? '밀려요' : '팽팽해요');
      return;
    }
    this.flowL.setText(`${s.grit?.u ? `🔥+${s.grit.u}% ` : ''}🐾 우리 ${mine}%`);
    this.flowR.setText(`${100 - mine}% 적 👿${s.grit?.e ? ` 🔥+${s.grit.e}%` : ''}`);
  }

  /** 보스 필살 예고: 그 라인의 우리 동물 발밑에 빨간 고리 + 남은 시간. 눌러서 🧿 막기 */
  clearWarning() {
    if (this.warnUi) {
      this.tweens.killTweensOf(this.warnUi);
      this.warnUi.forEach(o=>o.destroy());
    }
    this.warnUi=this.warnTargets=this.warnMeter=this.warnText=this.warnHint=null;
  }

  /** 예고 필살기마다 쓰는 동작(config.gauntlet.bossMoves[보스].casts) */
  castClip(id, fx) { return bossMoveBook(this.D, id)?.casts?.[fx ?? 'lane'] ?? 'quake'; }
  followWarning() {
    if (!this.warnUi) return;
    const s=this.state,w=s.bossWarn;
    if (s.phase!=='fight' || !w || w.eid!==this.warnBoss || !s.enemies.some(e=>e.eid===w.eid && e.hp>0)) {
      this.clearWarning();return;
    }
    const left=Math.max(0,w.at-s.time), total=gcfg(this.D).bossSkill.warn;
    const now=perfectWindow(s);
    const g=this.warnMeter.clear();
    const vBoss=this.eViews.get(w.eid),id=vBoss?.eRef?.id;
    const big=vBoss?.rig?.inst, drawn=drawnBoss(big);
    if((w.fx || drawn) && big?.set && !vBoss.hitQ?.length){
      const key=bossCast(big,id,drawn?this.castClip(id,w.fx):Number(bossArts[id]?.[4]?.[2]===w.fx)), beat=castBeat(big,key);
      if(left<beat){
        if(big.motion!==key){big.play(key);if(drawn){
          kitWind(this,key.slice(3),vBoss,vBoss.facing||-1,this.speed*(gcfg(this.D).viewTempo ?? 1));   // 예고 그림은 전투 시계(남은 초)에 맞춰 움직임
          if(key==='bm_charge'){const xs=this.warnTargets.map(({uid})=>s.field.find(x=>x.uid===uid)).filter(u=>u && !u.down && marked(w,u)).map(u=>this.uViews.get(u.uid)?.c?.x).filter(Number.isFinite);const d=vBoss.facing||-1;vBoss.rush=d*Math.max(70,Math.min(330,Math.max(0,...xs.map(x=>(x-vBoss.c.x)*d))-96));}   // 그 줄 끝 친구까지 실제로 내달림
        }}
        if(big.cur)big.cur.t=Math.max(0,beat-left);
      }
    }
    let available=0;
    for (const {uid,ring,marks,col} of this.warnTargets){
      const u=s.field.find(x=>x.uid===uid),v=this.uViews.get(uid);
      const show=!!v?.c?.scene && !!u && !u.down && !u.resting && marked(w,u);
      for(const o of [ring,...marks]){
        o.setVisible(show);
        if(show)o.setPosition(v.c.x,v.c.y+34);
      }
      if(!show)continue;
      const guarded=u.shieldT>w.at;
      if(!guarded)available++;
      const ink=guarded?0x59eaff:now?0xffdf51:col;
      if(w.fx)catastrophe(g,w.fx,v.c.x,v.c.y+5,-left/total,73,ink);
      ring.setFillStyle(ink,.2).setStrokeStyle(now?6:4,ink);
    }
    const remaining=raidTapMax(s,this.D,3)-(s.taps??0);
    if (this.warnHint) {      // 화면을 비운 전투: 기술 이름만 크게, 할 일은 막대 아래 한 줄로. 글자는 바뀔 때만 다시 그림
      const X = 440, W = 400, y = this.phone ? 142 : 130, say = !available ? '막고 있어요' : remaining <= 0 ? '보호막을 다 썼어요' : now ? '지금 눌러서 막아요!  ×' + remaining : '고리 안 친구를 누르면 막아요  ×' + remaining, key = w.name + say + !!now;
      if (this.warnSaid !== key) { this.warnSaid = key; this.warnText.setText(w.name).setColor(now ? '#ffe575' : '#ff9a7a').setScale(1); this.warnHint.setText(say).setColor(now ? '#ffe575' : '#ffffff'); }
      g.fillStyle(0x140c22, .92).fillRect(X - 4, y - 4, W + 8, 14); g.fillStyle(now ? 0xffdc54 : 0xff5a4a).fillRect(X, y, Math.round(W * left / total), 6); g.fillStyle(0xffe67c).fillRect(X + Math.round(W * .55 / total), y - 6, 4, 18); return;
    }
    const hint=!available?'방어 중':remaining<=0?'보호막 소진':w.counter?(now?'지금 눌러 보스 기절!  ×':'금빛에 방어하면 보스 기절  ×')+remaining:now?'지금 눌러 기절 방어!  ×'+remaining:'아군 터치  ·  금빛에 기절 방어  ×'+remaining;
    this.warnText.setText(w.name+' · '+(w.cover?'슬라임 대리 방어':shapeNames[w.shape]??'')+'  '+left.toFixed(1)+'초   '+hint).setColor(now?'#ffe575':'#fff3e3');
    if (this.phone) {
      const action = !available ? '막고 있어요' : remaining<=0 ? '보호막을 다 썼어요' : now ? '지금 눌러 막아요!' : '고리 안 친구를 눌러요';
      this.warnText.setText(action+'  '+left.toFixed(1)+'초');
    }
    fitLine(this.warnText,this.roleActs?.frame.shown?2*(565-this.roleActs.frame.gap()[0]):this.liveMeter?.shown?480:550);
    g.fillStyle(0x21121e).fillRoundedRect(361,188,408,10,4);
    g.fillStyle(now?0xffdc54:0xff5654).fillRect(365,190,400*left/total,6);
    g.fillStyle(0xffe67c,.8).fillRect(365+400*.55/total,185,4,16);
  }

  bossWarnFx(ev) {
    this.clearWarning();
    this.warnUi = []; this.warnSaid = null;
    this.warnTargets=[];
    this.warnBoss=ev.eid;
    if(ev.cover)onSlimeCover(this,ev.cover);
    const s = this.state;
    for (const u of s.field) {
      if (u.down || u.resting || !marked(ev,u)) continue;
      const v = this.uViews.get(u.uid); if (!v) continue;
      const bid = s.enemies.find((x) => x.eid === ev.eid)?.id, wc = bossWarnColor(bid);
      const r = this.add.ellipse(v.c.x, v.c.y + 34, 110, 34, wc, 0.22).setStrokeStyle(4, wc, 1).setDepth(2600);
      const marks=bossWarnMarks(this,bid,[{x:v.c.x,y:v.c.y}]);
      for (const mark of marks) mark.setDepth(15);
      this.warnUi.push(...marks);
      this.warnTargets.push({uid:u.uid,ring:r,marks,col:wc});
      this.tweens.add({ targets: r, scale: { from: 1.2, to: 0.85 }, alpha: { from: 1, to: 0.5 }, yoyo: true, repeat: -1, duration: 260 });
      this.warnUi.push(r);
    }
    const slim = !!this.fightHud?.on, t = slim ? this.add.text(640, this.phone ? 116 : 106, '', titleStyle(this.phone ? 40 : 34, '#ff9a7a', { stroke: '#0b0814', strokeThickness: 9 })).setOrigin(0.5).setDepth(2680) : this.add.text(565, this.phone ? 158 : 168, '', style(this.phone ? 32 : 22, '#ff6b5a', { stroke: '#000', strokeThickness: 6, backgroundColor: '#1a0a0acc', padding: { x: 12, y: 4 } })).setOrigin(0.5).setDepth(2680);
    this.warnText=t; this.warnHint = slim ? this.add.text(640, this.phone ? 170 : 156, '', style(this.phone ? 28 : 20, '#ffffff', { stroke: '#0b0814', strokeThickness: 6 })).setOrigin(0.5).setDepth(2680) : null; if (this.warnHint) this.warnUi.push(this.warnHint);
    this.warnMeter=this.add.graphics().setDepth(2680);
    this.warnUi.push(t,this.warnMeter);
    this.followWarning();
    this.tweens.add({ targets: t, scale: { from: .94, to: 1 }, duration: 200 });
    sfx('hold'); vibe(80);
  }

  /** 역전 찬스: 크게 밀릴 때 한 번, 화면 가운데 큰 버튼(누르면 역전의 함성) */
  hideRally() { this.rallyUi?.forEach((o) => o.destroy()); this.rallyUi = null; }

  showRally() {
    if (this.live) return;   // 실시간 대결: 판에 손대는 단추 없음
    this.rallyUi?.forEach((o) => o.destroy());
    const ring = this.add.circle(640, 520, 74, 0xffd84d, 0.25).setStrokeStyle(5, 0xffd84d, 1).setDepth(1900);
    const b = button(this, 640, 520, 260, 70, '⚡ 역전의 함성!', () => { const r = useRally(this.state, this.D); if (r.ok) { this.paused = Math.max(this.paused ?? 0, 0.1); vibe(60); } }, { depth: 1901, size: 26, fill: 0x8a3a14, stroke: PAL.gold });
    const hint = this.add.text(640, 474, '지금 누르면 모두 회복 + 적이 멈칫 + 잠깐 더 세짐', style(14, '#ffe6b0', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(1901);
    this.tweens.add({ targets: ring, scale: { from: 0.8, to: 1.6 }, alpha: { from: 0.8, to: 0 }, duration: 700, repeat: -1 });
    this.tweens.add({ targets: b, scale: { from: 1, to: 1.08 }, yoyo: true, repeat: -1, duration: 320 });
    this.rallyUi = [ring, b, hint];
    this.ticker('⚡ 역전 찬스! 버튼을 눌러요', '#ffd84d'); sfx('hold');
  }

  /** 결정적 장면 자막: 한 번에 하나, 1.1초씩(밀리면 최근 2개만) */
  ticker(text, color = '#ffffff') { if (this.prologue) return;
    (this.tickQ ??= []).push([josa(text), color]);
    if (this.tickQ.length > (this.calm() ? 1 : 2)) this.tickQ.shift();   // 차분한 전투: 밀린 큰 글자는 가장 새 것 하나만
    if (!this.tickOn) this.nextTick();
  }
  nextTick() {
    if (this.awe?.quiet() && this.tickQ?.length) { this.tickOn = true; this.time.delayedCall(240, () => this.nextTick()); return; }      // 보스가 나오거나 필살기가 터진 직후에는 글을 미룸
    const it = this.tickQ?.shift();
    if (!it) { this.tickOn = false; return; }
    this.tickOn = true;
    const slim = !!this.fightHud?.on;      // 화면을 비운 전투: 판 없이 체력 막대 바로 아래에 작게(보스 얼굴을 가리지 않게)
    const t = this.add.text(640, slim ? (this.phone ? 124 : 108) : 139, it[0], style(slim && !this.phone ? 20 : 22, it[1], { stroke: slim ? '#0b0814' : '#000', strokeThickness: slim ? 7 : 6, ...(slim ? {} : { backgroundColor: '#0d1222aa' }), padding: { x: 16, y: 6 }, wordWrap: { width: 1000 }, align: 'center' })).setOrigin(0.5).setDepth(1850).setScale(0.6).setAlpha(0);
    this.battleTicker=t;
    this.tweens.add({ targets: t, scale: Math.min(1,480/t.width), alpha: 1, duration: 160, ease: 'Back.out' });
    this.time.delayedCall(1100, () => this.tweens.add({ targets: t, alpha: 0, duration: 180, onComplete: () => { t.destroy(); this.nextTick(); } }));
  }

  doSpell(id) {
    const off=sealed(this.state)&&!cracks(this.state,id);
    const r = castG(this.state, this.D, id);
    if(r.ok&&off)this.toast('봉인은 표시된 순서와 등급을 맞춰요','#ffe09e',1100);
    if (!r.ok) { this.toast(r.reason === 'mana' ? '마력이 모자람' : r.reason === 'cooldown' ? '잠깐 기다림' : '지금은 못 씀'); sfx('leak'); return; }
    // 손끝엔 짧은 응답을 주고, 큰 진동과 정지는 대상에 닿는 프레임에 맞춘다.
    if(hasImpact(this,id))vibe(9);
    else if(this.skfx?.motion!==false){
      this.paused=Math.max(this.paused??0,.08);
      this.cameras.main.shake(140,.007);
      vibe(30);
    }
    this.tutAt('cast');
  }

  toast(msg, color = '#ffd84d', hold = 900) {
    // 같은 전투 지시를 번갈아 누를 때 글꼴 측정과 텍스처 생성을 반복하지 않는다.
    const fight = this.state?.phase === 'fight', cache = this.orderNotices;
    if (this.toastT?.scene) {
      this.tweens.killTweensOf(this.toastT);
      if (this.toastT.orderNotice) this.toastT.setVisible(false).setAlpha(0);
      else this.toastT.destroy();
    }
    if (this.phone) hold = Math.max(hold,1500);
    // 정비 알림은 왼쪽 안내 아래에 고정해 오른쪽의 선택 버튼을 가리지 않는다.
    const prep = this.phone && this.state?.phase === 'regroup' && !this.state.duel;
    const font = prep ? 26 : this.phone ? 32 : 18;
    // 어두운 판 위에 적음. PC·태블릿의 정비 때는 보상 카드 바로 아래(위쪽은 전술판·승리! 글자와 겹쳐 못 읽었음, 2026-12-28)
    const desk = !this.phone && this.state?.phase === 'regroup' && !this.state.duel; if (!this.phone) hold = Math.max(hold, 1400);
    const key = fight ? color + '|' + msg : null;
    const known = fight && cache.get(key);
    if (known?.scene) {
      this.toastT = known.setAlpha(1).setVisible(true);
    } else {
      this.toastT = this.add.text(prep ? 324 : desk ? 960 : 640, prep ? 164 : desk ? 353 : this.phone ? 142 : 124,
        msg, style(font, color, { stroke: '#000', strokeThickness: 4, backgroundColor: '#0d1530', padding: { x: 14, y: this.phone ? 4 : 7 } })).setOrigin(.5).setDepth(2600);
      if (fight) {
        this.toastT.orderNotice = true;
        cache.set(key, this.toastT);
        if (cache.size > 4) {
          const oldest = cache.keys().next().value;
          cache.get(oldest).destroy();
          cache.delete(oldest);
        }
      }
    }
    if (desk && this.toastT.width > 584) this.toastT.setScale(584 / this.toastT.width);
    if (this.phone) fitLine(this.toastT, prep ? 604 : this.state?.phase==='fight'?640:1160);
    const current = this.toastT;
    if (prep && this.regroupHint?.scene) this.regroupHint.setVisible(false);
    this.tweens.add({ targets: current, alpha: 0, delay: hold, duration: 400, onComplete: () => {
      if (this.toastT === current && this.regroupHint?.scene) this.regroupHint.setVisible(true);
    } });
  }

  // ---------- views ----------
  /** 교전이 끝나 자란 동물: 보여 줄 때까지 예전 그림을 새 번호로 이어 씀(갑자기 바뀌지 않게) */
  holdGrowth() {
    const s = this.state; if (s.xpLast === this.growSeen) return; this.growSeen = s.xpLast; this.growRows = s.xpLast?.filter((r) => r.grew) ?? null; if (!s.xpLast) return;
    for (const r of s.xpLast) { const v = r.grew ? this.uViews.get(r.was) : null; if (!v?.c?.scene) continue; this.uViews.delete(r.was); v.uid = r.uid; this.uViews.set(r.uid, v); (this.growHold ??= new Map()).set(r.uid, { key: v.key }); }
  }
  /** 자란 모습으로 바꿈. pop = 그 자리에서 반짝 */
  releaseGrowth(pop = false) {
    const H = this.growHold; this.growHold = null; if (!H?.size) return;
    if (pop) this.time.delayedCall(40, () => { for (const uid of H.keys()) { const q = this.posOf('u', uid); if (q) this.fx.evolve(q[0], q[1], false); } sfx('evolve'); });
  }
  /** 정비로 넘어온 뒤 한 번: 자란 친구들을 보여 주고 next */
  growFirst(next) {
    const s = this.state, rows = this.growRows ?? []; this.growRows = null; if (!rows.length) return next();
    if (s.phase !== 'regroup' || this.leaving || this.modalOpen || this.detailObjs ||
        this.growthShow || this.meterCard || this.growthCard || this.rewardActive || this.globeSpin || this.forgeOpen) { this.releaseGrowth(true); return next(); }
    this.growShown = s.xpLast; this.growthShow = showGrowing(this, rows, (uid) => [...s.field, ...s.bench].find((u) => u?.uid === uid), () => { this.growthShow = null; this.releaseGrowth(); if (this.state === s && s.phase === 'regroup') next(); });
  }
  /** 크기 맞춤: 종 덩치 + 성장 단계. 영물·키메라는 성체보다 조금 큰 같은 체급. 숫자는 logic/bodySize.js · config.bodySize */
  sizeFix(u) {
    return unitSizeFix(this, u, UNIT_SCALE);
  }

  makeUnitView(u) {
    const c = this.add.container(0, 0);
    const sub = this.add.container(0, 30);
    // 슬라임: 쪼개진 조각은 작게(세대마다 ×0.78), 변신하면 따라 한 적의 모습
    const kidK = u.splitGen ? Math.pow(0.78, u.splitGen) : 1;
    const rig = (u.copy && disguiseRig(this, u, sub, UNIT_SCALE * kidK)) || unitRig(this, u, sub, UNIT_SCALE * this.sizeFix(u) * kidK);
    if (rig && !rig.dot && dotOn()) dotify(this, sub);
    const tok = rig ? sub : unitToken(this, u, this.D);
    const top = rig?.dot ? Math.max(-150, Math.min(-60, 30 + Math.round(rig.view.topY()))) : -70;
    const bodyH = rig?.dot ? Math.abs(rig.view.topY()) : 80;
    const rk = Math.max(0.58, Math.min(1.22, bodyH / 96));   // 발밑 원·고리를 몸 키에 맞춰 어린이는 작게, 영물·키메라는 조금 넓게
    const shadow = this.add.ellipse(0, 34, 70 * rk, 16 * rk, 0x000000, 0.35).setVisible(!!this.BF.unitShadows);   // 발밑 반투명 타원: 기본 끔(2026-11-27)
    const ring = oval(this, 0, 34, 86 * rk, 22 * rk).setStrokeStyle(3, COLORS.gold, 0).setFillStyle(0, 0);
    const aura = canStance(u) ? oval(this, 0, 34, 96 * rk, 26 * rk, 0xffffff, 0.0).setStrokeStyle(3, 0xffffff, 0) : null;
    const pref = canStance(u) ? this.add.text(0, 82, '', style(11, '#ffd84d', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5) : null;
    // 주인공 왕관: 머리 끝에 얹음(예전엔 머리 위 46px에 떠서 윗칸 동물 몸을 가렸음, 2026-11-29). 위치·크기는 battlefield.json crown
    const CR = this.BF.crown ?? {}, headY = rig?.dot ? 30 + Math.round(rig.view.topY()) : top;
    const crown = u.soul ? this.add.text(0, headY + (CR.dy ?? 5), '👑', style(CR.size ?? 14)).setOrigin(0.5) : null;
    // 작전 배지(발밑 왼쪽): 🎯 사냥 · ✋ 요격 · 🛡 지키기 · 🧿 뒤 — 기본 작전(버티기·돕기·앞)은 안 보임
    const tac = this.add.text(-44, 40, '', style(16)).setOrigin(0.5);
    // 정비 때 이름 아래 수치(❤ 체력 · ⚔ 공격)
    // 정비 때 머리 위에 수치(❤ 체력 · ⚔ 공격) — 아래는 이름·작전 칸에 가려서 위로
    // 정비 때 수치: 몸 앞쪽(오른쪽)에 아래로 한 줄씩(체력바·이름과 안 겹치게)
    // 정비 수치: 체력 줄 바로 왼쪽. 큰 키메라 발과 옆 칸 숫자가 서로 덮지 않게 줄 옆에 붙이고 옅은 바탕을 둠
    const stat = this.add.text(-38, 46, '', style(11, '#ffe9a8', { stroke: '#000', strokeThickness: 3, lineSpacing: 0, align: 'right', backgroundColor: '#0b1018cc', padding: { x: 3, y: 1 } })).setOrigin(1, 1);
    // 체력·행동 게이지는 발밑(다키스트 던전처럼): 위 줄 동물과 겹치지 않음
    const barBg = this.add.rectangle(0, 48, 66, 8, PAL.shade).setOrigin(0.5);
    const bar = this.add.rectangle(-33, 48, 66, 8, PAL.success).setOrigin(0, 0.5);
    const gBg = this.add.rectangle(0, 55, 66, 4, PAL.shade).setOrigin(0.5);
    const hpT = this.add.text(0, 44, '', style(this.phone?19:17, '#edfff2', { stroke: '#110c24', strokeThickness: 5 })).setOrigin(.5,1).setVisible(false);
    const gBar = this.add.rectangle(-33, 55, 66, 4, PAL.info).setOrigin(0, 0.5);
    // 필살기 게이지(2026-12-06 "게이지 모이면 필살기"): 행동 줄 바로 아래 주황 줄, 차면 머리 위 ⚡ — 톡 누르면 다음 공격이 필살기
    const uBg = this.add.rectangle(0, 60, 66, 3, PAL.shade).setOrigin(0.5).setVisible(false);
    const uBar = this.add.rectangle(-33, 60, 66, 3, 0xff9a2e).setOrigin(0, 0.5).setVisible(false);
    const ultI = this.add.text(0, top - 46, '⚡', style(26, '#ffd23a', { stroke: '#3a1600', strokeThickness: 5 })).setOrigin(0.5, 1).setVisible(false);
    const ultP = isHybrid(u) ? this.add.text(20, top - 50, '', style(22, '#fff3c4', { stroke: '#3a1600', strokeThickness: 5 })).setOrigin(0, 1).setVisible(false) : null;   // 다음에 쓸 부모 필살기의 일(🛡⚔✚)
    const name = this.add.text(0, 67, `${u.legend ? '⭐' : ''}${u.companion ? '🤝' : ''}${STYLE_ICON[styleOf(u)] ?? ''}${hitIcons(u, this.D)} ${u.stats.name}`, style(12, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
    const tag = this.add.text(0, top - 24, '', style(12, '#ffd84d', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5, 1);
    // 기적의 키메라: 발밑 무지개 고리(빙글빙글)
    let rainbow = null;
    if (u.stats?.cross) {
      rainbow = this.add.graphics();
      const cols = [PAL.danger, PAL.warning, PAL.gold, PAL.success, 0x5ab0ff, PAL.magic];
      cols.forEach((col, i) => { rainbow.lineStyle(BORDER.outline, col, 0.9); rainbow.beginPath(); rainbow.arc(0, 0, 46, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); rainbow.strokePath(); });
      rainbow.setPosition(0, 34).setScale(rk, 0.3 * rk);
      this.tweens.add({ targets: rainbow, alpha: { from: 1, to: 0.45 }, yoyo: true, duration: 700, repeat: -1 });
    }
    // 신화급·키메라 등급: 발밑 등급 색 고리(별빛 이상은 반짝임, 은하수는 빙글 도는 별가루). 키메라는 조금 더 넓고 앞쪽에 ◆ 배지로 구별
    let gring = null;
    const gd = u.stats?.grade ? gradeDef(this.D, u.stats.grade) : null;
    if (gd) {
      const gc = hex(gd.color), chim = u.kind === 'chimera', ew = (chim ? 96 : 88) * rk, eh = (chim ? 28 : 26) * rk;
      gring = this.add.graphics();
      gring.fillStyle(gc, gd.g >= 4 ? 0.3 : 0.2).fillEllipse(0, 0, ew, eh);   // 자리 고리와 헷갈리지 않게 안을 등급 색으로 은은히
      gring.lineStyle(gd.g >= 4 ? 4 : 3, gc, 0.95).strokeEllipse(0, 0, ew, eh);
      if (gd.g >= 3) gring.lineStyle(2, 0xffffff, 0.5).strokeEllipse(0, 0, ew - 12, eh - 6);
      if (gd.g >= 5) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; gring.fillStyle(i % 2 ? 0xffffff : gc, 0.95).fillCircle(Math.cos(a) * (ew / 2), Math.sin(a) * (eh / 2), 2.5); }
      if (chim) {   // 키메라 구별: 고리 앞(아래)에 작은 ◆
        gring.fillStyle(gc, 1).fillTriangle(0, eh / 2 + 7, -6, eh / 2 + 1, 6, eh / 2 + 1);
        gring.fillStyle(0xffffff, 0.9).fillTriangle(0, eh / 2 - 1, -5, eh / 2 + 4, 5, eh / 2 + 4);
      }
      gring.setPosition(0, 34);
      if (gd.g >= 4) this.tweens.add({ targets: gring, alpha: { from: 1, to: 0.5 }, yoyo: true, duration: gd.g >= 5 ? 520 : 800, repeat: -1 });
      if (gd.g >= 5) this.tweens.add({ targets: gring, scaleX: { from: 1, to: 1.08 }, yoyo: true, duration: 900, repeat: -1 });
      name.setColor(gd.color);
    }
    // 진화까지 먹이(정비 때만): 🍖●○ 성체까지
    const meal = this.add.text(0, 85, '', style(13, '#ffc9a0', { stroke: '#000', strokeThickness: 3, backgroundColor: '#00000066', padding: { x: 4, y: 1 } })).setOrigin(0.5);
    const xpb = u.kind === 'base' ? xpBar(this, this.phone ? 92 : 78, this.phone ? 20 : 16, this.phone ? 17 : 14).setPosition(0, this.phone ? 92 : 87).setVisible(false) : null;   // 다음 단계까지 경험치(정비 때만)
    // 진키메라: 두 부모 빛깔의 아우라가 몸을 감쌈(그림은 그대로)
    const holy = isTrue(u) && rig ? trueAura(this, u.parts, { h: bodyH, w: bodyH * 1.2, view: rig.view, out: () => { const q = this.uViews.get(u.uid)?.uRef; return !!(q ?? u).down; }, calm: () => this.state?.phase === 'regroup' }) : null; if (holy) { holy.back.setPosition(0, 36); holy.front.setPosition(0, 36); }
    const slimeGlow = u.kind === 'weak' ? slimeAura(this, u) : null;   // 슬라임 등급 오라(발밑 빛)
    c.add([shadow, slimeGlow, rainbow, gring, aura, ring, holy?.back, tok, holy?.front, barBg, bar, gBg, gBar, uBg, uBar, hpT, name, tag, ultI, ultP, crown, pref, tac, stat, meal, xpb].filter(Boolean));
    c.setSize(90, 110).setInteractive({ draggable: true, useHandCursor: true });
    c.on('drag', (p, x, y) => { if (this.state.phase !== 'regroup' || this.modalOpen || liveLock(this)) return; this.prepInspector?.close(); c.x = x; c.y = y; c.setDepth(2500); if (!v.dragging && !faceoffOn(this) && !this.tut) enterFaceoff(this, seatXY, true); v.dragging = true; this.showDropHint(v, x, y); });   // 끄는 동안 적 대열이 보임(진영 대치)
    c.on('dragend', () => { if (!v.dragging) return; v.dragging = false; if (this._foAuto) exitFaceoff(this); this.dropUnit(v); if (faceoffOn(this)) dragFaceoff(this, seatXY, null); else this.refreshPreview(); });
    c.on('pointerover', () => this.hoverLabel('u' + u.uid, true));
    c.on('pointerout', () => this.hoverLabel('u' + u.uid, false));
    // 전투 중 꾹 누르기(0.45초)·오른쪽 클릭 → 상세보기(전투는 멈춤). 짧게 누르면 예전처럼 보호막
    c.on('pointerdown', (p) => {
      if (this.modalOpen || this.state?.phase !== 'fight' || this.live) return;
      if (p.rightButtonDown?.()) { v.lpFired = true; this.openDetail(u.uid); return; }
      v.lp?.remove(); v.lp = this.time.delayedCall(450, () => { v.lp = null; v.lpFired = true; this.openDetail(u.uid); });
    });
    c.on('pointerout', () => { v.lp?.remove(); v.lp = null; });
    c.on('pointerup', (p) => {
      v.lp?.remove(); v.lp = null;
      if (this.relayAte != null && p.downTime === this.relayAte) { v.lpFired = false; return; }
      if (v.lpFired) { v.lpFired = false; return; }
      if (v.dragging || this.modalOpen || liveLock(this)) return;
      if (this.pickFood) { this.feed(u.uid); return; }
      if (this.state?.phase === 'fight') { if (!this.state.bossWarn && !GauntletScene.detailHinted) { GauntletScene.detailHinted = true; this.toast('💡 동물을 꾹 누르면 기술·능력치를 볼 수 있어요 (전투는 멈춰요)', '#9fe0ff'); } this.peekLabel('u' + u.uid);
        if (this.state.rb && this.roleActs.tap('u', u.uid)) return;      // 번쩍이는 친구
        if (marked(this.state.bossWarn,u)) {
          const defense=tapShield(this.state,u.uid);
          if (defense.ok) return;
        }
        if (ultReady(this.state, u, this.D)) { const ra = armUlt(this.state, u.uid, this.D); if (ra.ok || ra.reason === 'already') return; } const r = tapShield(this.state, u.uid); if (!r.ok && r.reason === 'noTaps') this.toast('보호막은 교전마다 3번'); return; }
      if (this.state?.phase === 'regroup' && Math.hypot(p.upX - p.downX, p.upY - p.downY) < 8) {
        if (this.prepInspector?.unit === u) this.prepInspector.close();
        else this.unitMenu(u);
      }
    });
    const v = { c, rig, tok, bar, barBg, gBar, gBg, uBg, uBar, hpT, ultI, ultP, name, tag, ring, top, aura, pref, tac, stat, meal, xpb, key: unitViewKey(u), ox: 0, oy: 0, z: 1, lastHp: u.hp, uid: u.uid, lunge: null, cu: null };
    rig?.inst.play('idle', { loop: true });
    return v;
  }

  makeEnemyView(e) {
    const def = this.D.enemyById[e.id];
    const size = e.boss ? 60 : e.id === 'swarm' ? 30 : 34;
    const holder = this.add.container(0, 0);
    const px = size * 2.2 * (e.boss ? 1.25 : 1.3);
    // 대결: 친구 동물은 동물 그림(왼쪽을 봄)
    const R0 = e.rank ? gcfg(this.D).ranks[e.rank] : null;
    // 난이도 겉모습(2026-11-27 "다시 그리지 말고 무기·피부·테두리·후광 색으로 구별"): 졸병은 테두리·후광 색, 보스는 단계 그림
    const TIER = this.state.tier ? (this.state.tier === 'god' ? { c: PAL.gold, glow: 0xffe9a0 } : { c: 0xc04aff, glow: 0xe0a0ff }) : this.state.hard ? { c: 0xff3b2e, glow: 0xff8a6a } : null;
    if (e.boss) e.lookTier = this.state.tier ? 2 : this.state.hard ? 1 : 0;
    if (R0) e.rankTint = R0.tint; else if (TIER && !e.boss) e.rankTint = TIER.c;
    // 친구 덱의 동행 키메라는 키메라 그림으로
    const art = def?.chimera ? { kind: 'chimera', speciesId: def.chimera.id, parts: def.chimera.parts, stage: 'adult', grade: e.grade ?? def.grade } : def?.animal ? { kind: 'base', speciesId: def.animal, stage: def.stage ?? 'teen' } : null;
    const rig = art ? unitRig(this, { ...art, uid: e.eid }, holder, UNIT_SCALE * this.sizeFix(art)) : enemyRig(this, e, holder, px, UNIT_SCALE);
    if (art) rig?.inst.setFacing?.(-1);
    if (rig && !rig.dot && dotOn()) dotify(this, holder);
    const body = rig ? null : this.add.rectangle(0, -size / 2, size, size, hex(def.color));
    if (body) holder.add(body);
    const c = this.add.container(0, 0);
    const shadow = this.add.ellipse(0, 34, size * 2, 16, 0x000000, e.flying ? 0.15 : 0.35).setVisible(!!this.BF.unitShadows);
    const ring = oval(this, 0, 34, size * 2.4, 24).setStrokeStyle(3, 0xff6b5a, 0);
    const top = -(px * 0.7) - 6;
    const EL = this.BF.enemyLook ?? {};   // 겉모습 설정(battlefield.json enemyLook): 테두리는 얇고 연하게
    const rankRing = e.rank ? oval(this, 0, 36, size * 2.2, 20).setStrokeStyle(EL.ringWidth ?? 1, gcfg(this.D).ranks[e.rank].tint, EL.ringAlpha ?? 0.45).setFillStyle(gcfg(this.D).ranks[e.rank].tint, EL.ringFill ?? 0.06) : null;
    const bw = e.boss ? 110 : 66;
    const barBg = this.add.rectangle(0, 48, bw, 8, PAL.shade);
    const bar = this.add.rectangle(-bw / 2, 48, bw, 8, e.boss ? PAL.danger : 0x9b6cf0).setOrigin(0, 0.5);
    const gBg = this.add.rectangle(0, 55, 66, 4, PAL.shade);
    const gBar = this.add.rectangle(-33, 55, 66, 4, PAL.magic).setOrigin(0, 0.5);
    // 체력 숫자(2026-12-04 "몬스터 체력 숫자 표시해줘"): 체력바 위에 남은 체력
    const hpT = this.add.text(0, 48, '', style(e.boss ? 19 : 16, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5, 1);
    const ELITE = { shield: '🛡정예', rage: '😡정예', regen: '💚정예', thorns: '🌵정예' };
    // 등급 색: 몸 색·이름 색·발밑 고리
    const R = e.rank ? gcfg(this.D).ranks[e.rank] : null;
    if (R && rig?.view && !rig.ranked) rig.view.tint = R.tint;   // 전용 등급 시트가 없을 때만 몸 전체에 색
    const rankCol = R ? '#' + R.tint.toString(16).padStart(6, '0') : null;
    const name = this.add.text(0, 67, `${e.companion ? '🤝' : ''}${STYLE_ICON[e.style] ?? ''}${bodyIcon(e, this.D)} ${e.name ?? def.name}${e.elite ? ' ' + ELITE[e.elite] : ''}`, style(e.boss ? 15 : 12, e.boss ? '#ffcccc' : rankCol ?? '#d8ccff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
    const tag = this.add.text(0, top, '', style(12, '#c4a6ff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5, 1);
    // 난이도 후광: 몸 뒤에 은은하게 숨쉬는 빛(하드 붉은 · 하드코어 보라 · 신계 금빛). 보스는 더 크게
    const HA = EL.haloAlpha ?? [0.06, 0.16];
    const halo = TIER ? this.add.ellipse(0, -px * 0.32, px * (e.boss ? 1.25 : 1.0), px * (e.boss ? 1.25 : 1.0), TIER.glow, HA[0]).setBlendMode(Phaser.BlendModes.ADD) : null;
    if (halo) this.tweens.add({ targets: halo, alpha: { from: HA[0], to: HA[1] }, scale: { from: 0.92, to: 1.08 }, duration: 900 + (e.eid % 5) * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const tierRing = TIER ? oval(this, 0, 36, size * 2.3, 20).setStrokeStyle(EL.ringWidth ?? 1, TIER.c, EL.ringAlpha ?? 0.45) : null;
    // 크기·색: 등급·정예·난이도·체력이 높을수록 조금 크고 붉게(강한 적이 한눈에). 보스는 크기 변화가 아주 작음
    const alive = this.state.enemies.filter((x) => !x.boss && x.hp > 0).map((x) => x.maxHp).sort((a, b) => a - b), median = alive.length ? alive[alive.length >> 1] : e.maxHp;
    const look = enemyLookOf(EL, { rank: e.rank ?? 0, elite: e.elite ?? null, tier: this.state.tier ?? null, hard: !!this.state.hard, maxHp: e.maxHp, medianHp: median, boss: !!e.boss });
    if (e.look?.scale) look.scale = Math.min(1.42, look.scale * e.look.scale);      // 거대·꼬마 변종(enemyKin.js)
    if (look.tintMix > 0.01 && !e.look?.el && rig?.view && !rig.ranked && !e.tint && !R) rig.view.tint = tintToward(parseInt((EL.tintColor ?? '#ff8f7a').slice(1), 16), look.tintMix);
    c.add([halo, shadow, tierRing, rankRing, ring, holder, barBg, bar, gBg, gBar, hpT, name, tag].filter(Boolean));
    holder.y = 34;
    rig?.inst.play('idle', { loop: true });
    const at = seatXY('e', e.seat);
    const burst = !this.startingArmy && siegeOn(this.state) && e.extra ? this.sortieGate('e') : null;   // 추가 병력은 차원문에서 걸어 나옴
    if (burst) c.setPosition(burst.x - 30, burst.y + ((e.eid * 37) % 60) - 30); else c.setPosition(at.x + 160, at.y).setAlpha(0);
    c.setSize(Math.max(90, size * 2.6), 110).setInteractive({ useHandCursor: true });
    c.on('pointerover', () => this.hoverLabel('e' + e.eid, true));
    c.on('pointerout', () => this.hoverLabel('e' + e.eid, false));
    c.on('pointerup', (p) => { if (this.relayAte != null && p?.downTime === this.relayAte) return; if (this.state?.phase === 'fight') { this.peekLabel('e' + e.eid); if (this.state.rb) this.roleActs.tap('e', e.eid); } });
    // Only mid-battle reinforcements slide in. The starting army runs
    // from the portal, so a second tween must never own its position.
    if (!this.startingArmy && !burst) this.tweens.add({ targets: c, x: at.x, alpha: 1, duration: 420, ease: 'Cubic.out' });
    return { c, rig, holder, body, bar, barBg, gBg, gBar, hpT, ring, name, tag, ox: 0, oy: 0, z: 1, lastHp: e.hp, eid: e.eid, px, size, entering: true, lunge: null, cu: null, look };
  }

  /** 교전 중 이름표(2026-11-27 선생님 "교전 중엔 이름표 줄이거나 누를 때만 보이게"): 평소엔 이름 글자를 숨기고 체력바만 얇게. 올리거나 누르면 잠깐 전부. 정비는 지금처럼 전부. */
  hoverLabel(id, on) { if (on) this.inspectHover = id; else if (this.inspectHover === id) this.inspectHover = null; }
  peekLabel(id) { this.inspectId = id; this.inspectUntil = this.time.now + LABEL_HOLD; }
  labelOpen(id) { return !this.fightHud?.fin && labelFull(this.state?.phase, { hover: this.inspectHover === id, until: this.inspectId === id ? this.inspectUntil : 0, now: this.time.now }); }
  applyLabel(v, full) {
    if (v.dying) return;
    v.name?.setVisible(full);
    if (v.pref) v.pref.setAlpha(full ? 1 : 0);
    if (this.state?.rb && v.uRef !== null && v.uid != null && v.bar && v.bar.width < 88) { v.bar.setSize(88, v.bar.height).x = -44; v.barBg?.setSize(88, v.barBg.height); }      // 역할 박자: 오르내림이 잘 보이게
    const b = labelBar(full), w = v.bar?.width || 66; if (w === 88) b.h += 4;
    // 유닛 좌표와 피격점은 그대로 두고 가까운 체력 바만 층을 나눈다.
    let shift = 0;
    if (this.state.phase === 'fight' && v.c.visible && !v.hidRest && !v.downAt && v.bar) {
      const scale=Math.max(.1,Math.abs(v.c.scaleY)), x=v.c.x, half=w*scale/2;
      const base=v.c.y+b.y*scale;
      const neighbours=this.barSlots.filter(r=>Math.abs(r.x-x)<r.half+half+5);
      const lane=clearBarLane(base,neighbours,v.barLane);
      v.barLane=lane;
      shift=lane/scale;
      this.barSlots.push({x,half,y:base+lane});
    } else v.barLane=0;
    b.y+=shift; b.gy+=shift;
    if(v.name) v.name.y=67+shift;
    if(v.hpT) v.hpT.y=b.y-4;
    if(v.uBg) v.uBg.y=v.uBar.y=60+shift;
    if (v.barBg) { v.barBg.setSize(w, b.h); v.barBg.y = b.y; }
    if (v.bar) { v.bar.setSize(w, b.h); v.bar.y = b.y; }
    // The role HUD widens the health track to 88. All fills must share
    // that left edge even when a summon or swap changes the track width.
    for (const track of [v.gBg,v.uBg]) if (track && track.width!==w) track.setSize(w,track.height);
    for (const fill of [v.bar,v.gBar,v.uBar]) if (fill) {
      if (fill.width!==w) fill.setSize(w,fill.height);
      fill.x=-w/2;
    }
    if (v.gBg) v.gBg.y = b.gy;
    if (v.gBar) v.gBar.y = b.gy;
    const one = !!this.fightHud?.on; if (one !== !!v.oneBar) { v.oneBar = one; v.gBg?.setVisible(!one); v.barBg?.setFillStyle(one ? 0x140c22 : PAL.shade, one ? 0.95 : 1); if (!one) v.uBar?.setSize(w, 3); }
    if (one && v.bar) {      // 막대 세 줄 → 한 묶음: 어두운 테 하나 안에 체력, 그 밑에 가는 필살기 줄(행동 줄은 안 보임)
      const u = !!v.uBar?.visible, h = full ? 7 : 6; v.bar.setSize(w, h); v.barBg.setSize(w + 4, h + (u ? 8 : 4)).setY(b.y + (u ? 2 : 0));
      if (u) { v.uBg.setVisible(false); v.uBar.setSize(w, 3).setY(b.y + h / 2 + 2.5); }
    }
  }
  /** 힘싸움으로 기운 몸. 화면을 비운 전투에서는 발을 딛고 몸만 기울고 체력 막대는 반듯함 */
  leanTo(v, a) { if (this.fightHud) { v.tilt = a; if (v.c.angle) v.c.setAngle(0); } else v.c.setAngle(a); }

  /** 후보 칸 둘레(덱 대결 교체 안내 빛) */
  benchBox() { const n = this.state.bench.filter(Boolean).length; if (!n) return null; const a = BENCH(0), b = BENCH(n - 1); return { x: (a.x + b.x) / 2, y: a.y, w: b.x - a.x + a.box + 8, h: a.box + 8 }; }

  startFightView() {
    this.toastT?.destroy();
    this.toastT = null;
    this.lineShift = 0;
    this.flowK = null;
    this.ultfx.reset(); this.ultField?.clear();
    heartCrown(this, this.state, reducedMotion());
    this.motionFX.reset(); this.teamPlay.reset(); this.guardActs.reset(); this.roleActs.reset(); this.relay?.reset(); this.awe.wash();
    this.cinema.next = 0; this.stageFx.reset(); this.stageFx.queue(this.state.field); this.cutQueue();
    this._foKeep = false; exitFaceoff(this);
    this.warmVoices();   // 울음 미리 받기
    this.hideRally();
    this.closeMeter?.();   // 전투 기록 창이 열린 채 교전이 시작되지 않게(2026-11-29 전투 검수)
    const s = this.state, spec = s.plan[s.enc];
    bgmFight(!!spec.boss, spec.stageId ?? this.stageId);   // 보스 교전이면 보스 곡, 아니면 그 스테이지 곡
    this.clar?.reset();
    this.clearUi();
    this.startingArmy = !s.duel;
    this.opening = null;
    this.cinema.clearEntry();
    try { this.sync(0); } finally { this.startingArmy = false; }
    const title = spec.trio ? '6 대 3  ·  최종 결전' : spec.boss ? `보스 · ${this.D.enemyById[spec.ids[0]].name}` : s.endless ? `♾ ${s.enc + 1}층` : `교전 ${s.enc + 1}`;
    // 처음 만나는 새 졸개·거대 변종은 교전 이름 밑에 알려 줌
    const met = this.metFoes ??= new Set(this.save?.codex?.enemies ?? []), news = spec.boss || s.duel ? [] : [...new Set(spec.ids)].filter((id) => this.D.enemyById[id]?.like && !met.has(id)), huge = s.enemies.find((e) => e.look?.size === 'giant');
    for (const id of spec.ids) met.add(id);
    const sub = spec.trio ? '세 보스를 모두 쓰러뜨려요!' : spec.boss ? '마계연합 우두머리가 나타남' : news.length ? `처음 보는 적 · ${news.slice(0, 2).map((id) => this.D.enemyById[id].name).join(' · ')}` : huge ? `${huge.name} 등장!` : spec.ids.length >= 5 ? '큰 무리' : '';
    if (!s.duel) this.cinema.beginEntry(title,sub);   // 덱 대결은 작전 공개(planReveal)가 그 자리
    if (!s.duel && !this.cinema.entry) this.fx.banner(title, spec.boss ? '#ff8a7a' : '#ffffff', sub);
    sfx(spec.boss ? 'boss' : 'wave');
    if (spec.boss) this.tutAt('boss');
    if ([...s.field, ...(s.bench ?? [])].some((u) => u && u.companion)) sfx('companion');
    this.mid?.clear();
    this.inspectHover = null; this.inspectId = null; this.inspectUntil = 0;
    this.midOpening(!!spec.boss);
    if (!spec.boss) this.planPortalTaunts();
    this.paused = this.startSortie() || .35;   // 배너 뜨고(문에서 뛰어나와 자리 잡는 동안 전투 시계는 멈춤) 바로 돌격
  }

  /**
   * 출전(2026-12-06 사용자 "처음에 서로 문에서부터 달려나와서 각자 사거리와 열에 맞게 움직이면서 싸우게"):
   * 교전이 시작되면 우리 편은 성문에서, 적은 차원문에서 앞 열부터 차례로 뛰어나와 자기 자리(사거리·라인)로 달려감.
   * 뛰어나오는 동안(SORTIE초, 화면 시간)은 전투 시계를 멈춰 둠 → 싸움 규칙·시간 계산은 그대로.
   */
  sortieGate(side) {
    const L = this.BF.landmarks?.[this.art]?.[side === 'u' ? 'castle' : 'portal'];
    const y = (base) => Math.max(LANE_B.min, Math.min(LANE_B.max, base - 30));
    if (!L) return side === 'u' ? { x: -40, y: FIGHT_LANE_Y[1] } : { x: 1320, y: FIGHT_LANE_Y[1] };
    return side === 'u' ? { x: Math.max(40, L.x + L.w * 0.55), y: y(L.base) } : { x: Math.min(1240, L.x + L.w * 0.5), y: y(L.base) };
  }
  startSortie() {
    const s = this.state, T = SORTIE;
    if (s.duel) return 0;
    this.opening = {progress:0, duration:T/Math.max(1,Math.sqrt(this.speed)),charge:s.charging?gcfg(this.D).charge:0};
    const go = (side, v, o) => {
      const gate = this.sortieGate(side), seat = o.seat ?? 1, c = Math.floor(seat / 3), l = seat % 3;
      const clash = (s.clashes ?? []).some(pair => side==='u' ? pair.uid===o.uid : pair.eid===o.eid);
      const delay = clash ? 0 : .045+c*.058+l*.019;
      v.sortie = { x:gate.x, y:gate.y+(l-1)*10, delay, clash };
      v.walkDir = side==='u' ? 1 : -1;
      v.vx=v.vy=0;
      v.footX=gate.x; v.footY=v.sortie.y;
      v.c.setPosition(v.sortie.x, v.sortie.y).setAlpha(0);
    };
    for (const u of s.field) { if (!u || u.down || u.resting) continue; const v = this.uViews.get(u.uid); if (v && !v.dragging) go('u', v, u); }
    for (const e of s.enemies) { if (e.hp <= 0) continue; const v = this.eViews.get(e.eid); if (v) go('e', v, e); }
    return this.opening.duration + this.awe.begin();      // 보스 교전은 보스가 나오는 장면만큼 더
  }
  /** 출전 중이면 문에서 자리까지 달려가는 위치로 옮기고 true. 끝났으면 표시를 지움 */
  stepSortie(v, tx, ty) {
    const S = v.sortie, s = this.state;
    if (!S) return false;
    if (this.awe.place(v, tx, ty)) return true;
    const progress=this.opening?.progress ?? 1;
    if (s.phase!=='fight' || progress>=1) {
      v.sortie = null;
      v.c.setAlpha(1);
      return false;
    }
    const e=runFraction(progress,S.delay,S.clash);
    const alpha=S.seen ? 1 : Math.min(1,Math.max(0,(progress-S.delay)*12));
    v.c.setAlpha(alpha);
    // An animated stance can move its destination a few pixels. Do not
    // reverse a runner to chase that jitter before the feet are planted.
    const x=S.x+(tx-S.x)*e;
    v.c.x=v.walkDir>0 ? Math.max(v.c.x,x) : Math.min(v.c.x,x);
    v.c.y=S.y+(ty-S.y)*e;
    v.walking=alpha>0 && e<.999;
    const moved = Math.hypot(v.c.x - (v.gaitX ?? v.c.x), v.c.y - (v.gaitY ?? v.c.y));
    v.gaitX = v.c.x; v.gaitY = v.c.y;
    if (v.walking) this.markGait(v, moved, Math.hypot(tx - S.x, ty - S.y), true, 0);
    else clearGait(v);
    return true;
  }

  /**
   * 마계 포탈 쪽 보스 목소리(2026-12-05): 보스가 아닌 교전마다 한 번 이상, 보스전이 가까울수록 더 자주.
   * 보스까지 4교전 넘게 남음 = 1번 · 2~3 남음 = 2번 · 바로 다음 = 3번. 대사는 t1~t3(가까울수록 t3 "곧 …" 쪽)
   */
  planPortalTaunts() {
    const s = this.state, enc = s.enc;
    if (s.duel || this.tut) return;
    const bi = s.plan.findIndex((p, i) => i > enc && p.boss), spec = bi >= 0 ? s.plan[bi] : null;
    const bossId = spec?.ids?.find((id) => this.D.enemyById[id]?.boss) ?? spec?.ids?.[0];
    const dict = this.cache.json.get('text') ?? {};
    if (!bossId || !dict[`bossVo.${bossId}.t1`]) return;
    const left = bi - enc, n = left <= 1 ? 3 : left <= 3 ? 2 : 1;
    const pool = left <= 2 ? ['t3', 't2', 't1'] : left <= 4 ? ['t2', 't1', 't3'] : ['t1', 't2'];
    const times = [3600, 13000, 22000].slice(0, n);
    times.forEach((ms, i) => this.time.delayedCall(ms, () => {
      if (this.leaving || s.phase !== 'fight' || s.enc !== enc) return;
      const k = pool[i % pool.length];
      this.portalTaunt(bossId, k);
    }));
  }
  portalTaunt(bossId, kind) {
    const dict = this.cache.json.get('text') ?? {}, key = `bossVo.${bossId}.${kind}`;
    if (!dict[key] || !this.mid) return false;
    const text = this.mid.T(key) ?? dict[key], name = this.D.enemyById[bossId]?.name ?? '???';
    if (!this.mid.portal(text, name)) return false;
    voiceLine(`vo_${bossId}_${kind}`, -2);
    // 포탈이 한 번 크게 일렁임(어디서 들리는 소리인지)
    const P = this.portalAt;
    if (P) { const r = this.add.ellipse(P.x, P.y, P.w * 0.5, P.h * 0.6, 0xc48aff, 0.35).setDepth(-6).setBlendMode('ADD'); this.tweens.add({ targets: r, scaleX: 1.5, scaleY: 1.5, alpha: 0, duration: 900, onComplete: () => r.destroy() }); }
    return true;
  }

  /** 교전 시작 말풍선(배너가 지나간 뒤 가운데 하늘에): 우리 편 하나가 한마디, 보스면 보스도 한마디 */
  midOpening(boss) {
    const enc = this.state.enc;
    this.time.delayedCall(1750, () => {
      const s = this.state;
      if (!this.mid || s.phase !== 'fight' || s.enc !== enc || this.awe.met) return;      // met = 보스가 나오는 장면을 보았음(말은 그때 했음)
      const us = [...this.uViews.values()].filter((v) => { const u = s.field.find((x) => x.uid === v.uid); return u && !u.down && !u.resting; });
      const v = us.sort((a, b) => b.c.x - a.c.x)[0];   // 맨 앞(오른쪽) 친구
      if (v) this.mid.quip(this.mid.line(boss ? 'boss' : 'start'), v.c.x, 'u');
      if (boss) {
        const bv = [...this.eViews.values()].find((x) => s.enemies.find((e) => e.eid === x.eid)?.boss);
        if (bv) this.time.delayedCall(700, () => { if (s.phase === 'fight' && s.enc === enc && !this.bossVo(bv.eid, 'enter')) this.mid.quip(this.mid.line('bossTaunt'), bv.c.x, 'e'); });
      }
    });
  }

  /** 앞으로 튀어나옴(lunge)·맞고 밀림(kick)·클로즈업(cu)을 시간으로 계산(트윈이 꼬여 멈춰 있지 않게). */
  /** 패싸움 무리 자리: 힘겨루기 묶음을 가운데에 다닥다닥 붙여 세우고 천천히 출렁이게. 거드는 적은 뒤쪽 위아래로 붙음. */
  /** 직접 그린 큰 보스(멧돼지) 앞에 설 때 더 떨어지는 px: 주둥이·엄니가 발 가운데에서 110px 넘게 나와 있어, 예전 거리면 친구가 몸속에 묻힘 */
  bulk(eid) { const v = this.eViews.get(eid); return drawnBoss(v?.rig?.inst) ? (bossMoveBook(this.D, v.eRef?.id)?.bulk ?? 70) * this.awe.base(v) : 0; }
  scrumLayout() {
    const s = this.state, out = { u: new Map(), e: new Map() };
    const groups = [...(s.clashes ?? [])].sort((a, b) => a.uid - b.uid), t = this.time.now / 1000;
    const perLane = [0, 0, 0];
    const rows = gcfg(this.D).calm?.on && gcfg(this.D).calm.lanes !== false;   // 줄이 보이게(2026-11-28): 위아래로 벌리지 않고 제 줄에 섬
    const SP = s.hanta ? 56 : rows ? Math.min(LANE_SPREAD, 18) : LANE_SPREAD;
    groups.forEach((c, i) => {
      // 힘싸움은 그 라인 가운데에서(같은 라인에 둘이면 위아래로 벌림). 대열 공통 이동에 각 줄의 밀고 당김을 더함
      const u = s.field.find((x) => x.uid === c.uid), lane = c.lane ?? (u?.seat ?? 1) % 3, k = perLane[lane]++;
      const bossPlace=s.council && s.enemies.find(e=>e.eid===c.eid);
      const y = bossPlace ? fightHome('e',bossPlace,s).y : (s.hanta ? clashFeet(s, c.uid, styleOf, i) - (FORM_BF?.foot ?? 34) : FIGHT_LANE_Y[lane] + (k ? (k % 2 ? SP : -SP) : 0)) + Math.sin(t * 0.9 + i * 2.1) * 3;
      const x = (bossPlace ? (bossPlace.councilIndex===0 ? 635 : 756) : 640 + lineShiftX(s)) + c.push * CLASH_PUSH_PX;
      const jig = (q) => Math.sin(t * 7 + q) * 3.5;
      out.u.set(c.uid, { x: x - CLASH_GAP + jig(c.uid), y, s: scaleAtY(y) });
      out.e.set(c.eid, { x: x + CLASH_GAP + jig(c.eid), y, s: scaleAtY(y) });
      (c.helpers ?? []).forEach((id, h) => { const hy = y + (h % 2 ? 1 : -1) * Math.min(36, SP); out.e.set(id, { x: x + CLASH_GAP + 34 + h * 16 + jig(id), y: hy, s: scaleAtY(hy) }); });
    });
    // 전진(상대 후열로 밀고 들어감)·붙잡힘(탱커 곁)·깊숙이: 기준점은 힘싸움 자리나 원래 칸(서로의 움직이는 위치를 따라가면 끝없이 밀려남)
    if(s.council)for(const e of s.enemies)if(e.hp>0 && (!out.e.has(e.eid) || e.councilIndex>0))out.e.set(e.eid,fightHome('e',e,s));
    const baseU = new Map(out.u), baseE = new Map(out.e);
    const anchorU = (u) => baseU.get(u.uid) ?? fightHome('u', u, s);
    const anchorE = (e) => baseE.get(e.eid) ?? fightHome('e', e, s);
    const at = (a, dx, dy) => { const y = Math.max(LANE_B.min, Math.min(LANE_B.max, a.y + dy)); return { x: a.x + dx, y, s: scaleAtY(y) }; };
    const nearOf = (list, x) => [...list].sort((a, b) => Math.abs(activeLane(s,a)-activeLane(s,x))-Math.abs(activeLane(s,b)-activeLane(s,x)))[0];
    const stack = new Map(); const spread = (key, p) => { const n = stack.get(key) ?? 0; stack.set(key, n + 1); return n ? { ...p, y: Math.max(LANE_B.min, Math.min(LANE_B.max, p.y + (n % 2 ? SP : -SP) * Math.ceil(n / 2))), x: p.x - 18 * n } : p; };
    const grips = new Map(), held = (key, a, dx) => { const n = grips.get(key) ?? 0; grips.set(key, n + 1); return at(a, dx + Math.sign(dx) * 58 * (this.big - 1) + (s.hanta ? Math.sign(dx) * 34 * n : 0), s.hanta ? (n % 2 ? -56 : 40) * this.big ** .5 : 34); };   // 한 탱커가 여럿을 붙잡으면 부채꼴로(한타 전장)
    for (const u of s.field) {
      if (u.down || baseU.has(u.uid)) continue;
      if ((u.deepT ?? 0) > s.time && u.deepEid != null && styleOf(u) !== 'ranged') { const e = s.enemies.find((x) => x.eid === u.deepEid && x.hp > 0); if (e) { out.u.set(u.uid, at(anchorE(e), -56 - this.bulk(e.eid), -10)); continue; } }
      const ward = s.bg && !u.advance && u.wardUid != null && styleOf(u) === 'bruiser' ? s.field.find((x) => x.uid === u.wardUid && !x.down && !baseU.has(x.uid)) : null;
      if (ward) { const a = anchorU(ward); out.u.set(u.uid, spread('w' + ward.uid, at(a, Math.max(96, Math.min(150, 560 - a.x)) * this.big ** .6, 4))); }      // 손이 빈 탱커: 맡은 친구 앞에 버티고 섬
      else if (u.advance && styleOf(u) === 'bruiser') { const t0 = nearOf(s.enemies.filter((e) => e.hp > 0 && e.style !== 'bruiser'), u); if (t0) out.u.set(u.uid, spread('e' + t0.eid, at(anchorE(t0), -64 - this.bulk(t0.eid), 8))); }
      else if (u.pinnedBy != null) { const e = s.enemies.find((x) => x.eid === u.pinnedBy && x.hp > 0); if (e) out.u.set(u.uid, held('e' + e.eid, anchorE(e), -58 - this.bulk(e.eid))); }
    }
    for (const e of s.enemies) {
      if (e.hp <= 0 || baseE.has(e.eid)) continue;
      if ((e.deepT ?? 0) > s.time && e.deepUid != null) { const u = s.field.find((x) => x.uid === e.deepUid && !x.down); if (u) { out.e.set(e.eid, at(anchorU(u), 56, -10)); continue; } }
      if (e.advance && e.style === 'bruiser') { const t0 = nearOf(s.field.filter((u) => !u.down && (u.suppressed || styleOf(u) !== 'bruiser')), e); if (t0) out.e.set(e.eid, spread('u' + t0.uid, at(anchorU(t0), 64, 8))); }
      else if (e.pinnedBy != null) { const u = s.field.find((x) => x.uid === e.pinnedBy && !x.down); if (u) out.e.set(e.eid, held('u' + u.uid, anchorU(u), 58)); }
    }
    if (siegeOn(s)) { for (const u of s.field) if (sneaking(s, u) || guarding(s, u)) out.u.delete(u.uid); for (const e of s.enemies) if (sneaking(s, e) || guarding(s, e)) out.e.delete(e.eid); }   // 몰래 가는 친구는 제 길로
    return out;
  }

  /** 베기 자국: 흰 초승달이 휙 그어지고 사라짐 */
  slashFx(x, y, k = 0) {
    const g = this.add.graphics().setDepth(1450).setPosition(x, y).setAngle(-30 + k * 35).setBlendMode('ADD');
    g.lineStyle(5, 0xffffff, 1).beginPath(); g.arc(0, 0, 26, -1.1, 1.1); g.strokePath();
    g.lineStyle(BORDER.outline, PAL.gold, 1).beginPath(); g.arc(0, 0, 21, -0.9, 0.9); g.strokePath();
    const K = this.fx?.k ?? 1; this.tweens.add({ targets: g, scale: { from: 0.6 * K, to: 1.25 * K }, alpha: { from: 1, to: 0 }, duration: 180, onComplete: () => g.destroy() });
  }

  /** 겹침 풀기(2026-11-27): 교전 중 모든 동물·적의 '설 자리'를 조금씩 밀어 서로 가리지 않게.
   *  같은 편은 위아래로, 맞붙은 상대는 좌우로(우리 왼쪽·적 오른쪽) — 살짝 닿을 만큼만 떨어짐 */
  separate(scrum) {
    const s = this.state, items = [];
    // 실제 그림 너비(처음 한 번 재서 기억, 크기 1 기준)
    const wOf = (v, def) => {
      if (!v) return def;
      if (v.w == null) { const part = v.tok ?? v.holder; const b = part?.getBounds?.(); const sc = v.c.scaleX || 1; v.w = b && b.width > 10 ? Math.max(44, Math.min(150, b.width / sc)) : def; v.wAt = part?.scaleX || 1; }
      return s.hanta && v.tok ? Math.min(190, v.w * (v.tok.scaleX || 1) / v.wAt) : v.w;
    };
    for (const u of s.field) {
      if (u.down || u.resting || u.seat == null || siegeOn(s) && (sneaking(s, u) || guarding(s, u))) continue;
      const p = scrum.u.get(u.uid) ?? fightHome('u', u, s), v = this.uViews.get(u.uid);
      items.push({ side: 'u', id: u.uid, special:scrum.u.has(u.uid), leading:u.advance && styleOf(u)==='bruiser' && !(u.deepT>s.time), x: p.x, y: p.y, s: p.s, w: wOf(v, { young: 46, teen: 56, adult: 68, spirit: 76 }[u.stage] ?? 66) * (p.s ?? 1), clash: !!clashOfU(s, u.uid) });
    }
    for (const e of s.enemies) {
      if (e.hp <= 0 || e.seat == null || siegeOn(s) && (sneaking(s, e) || guarding(s, e))) continue;
      const p = scrum.e.get(e.eid) ?? fightHome('e', e, s), v = this.eViews.get(e.eid);
      const lift = s.hanta && e.flying ? this.BF.flyLift : 0;   // 떠 있는 적은 떠 있는 높이로 재야 뒤에 선 적과 안 겹침(한타 전장)
      items.push({ side: 'e', id: e.eid, lift, special:scrum.e.has(e.eid), leading:e.advance && e.style==='bruiser' && !(e.deepT>s.time), x: p.x, y: p.y - lift, s: p.s, w: (this.bulk(e.eid) ? 60 + this.bulk(e.eid) * 2 : wOf(v, e.boss ? 100 : 60)) * (p.s ?? 1), clash: !!clashOfE(s, e.eid) });
    }
    // Resolve spacing in projected coordinates, so compression near a gate
    // can't shrink a gap that was just made for a large animal.
    const shift = this.lineShift ?? 0;
    if (siegeOn(s)) { /* 성문 대 차원문: 전선이 밀린 만큼 자리(hantaSpot)가 이미 옮겨져 있음 */ }
    else if (s.hanta) for (const q of items) q.x += shift * (s.hanta.beat === 'face' ? 0.35 : 0.8);   // 한타 전장: 무리 전체가 밀고 밀림
    else {
      for (const q of items) q.x = lineX(q.x, shift);
      followBreakthrough(items,'u',shift);
      followBreakthrough(items,'e',shift);
    }
    if (s.fronts) for (const q of items) {
      const p=s.fronts.posts[q.side+q.id];
      if (!p) continue;
      const t=p.to==null?0:Math.min(1,Math.max(0,(s.encTime-p.start)/(p.end-p.start)));
      const r=s.fronts.rows[p.at];
      const next=s.fronts.rows[p.to]??r;
      const back=q.side==='u'&&!q.clash&&s.fronts.order?.i===p.at&&s.fronts.order.id==='back';
      q.x+=r.shift+(next.shift-r.shift)*t-(back?78:0);
      if (!q.special && p.raid && p.used) q.x+=q.side==='u'?64:-64;
      const i=q.special&&!q.clash?[0,1,2].sort((a,b)=>Math.abs(FIGHT_LANE_Y[a]-q.y)-Math.abs(FIGHT_LANE_Y[b]-q.y))[0]:p.at;
      const dy=routeOffset(s,i,q.x);
      q.y+=p.to!=null&&!q.special?dy+(routeOffset(s,p.to,q.x)-dy)*t:dy;
    }
    const MY = s.hanta ? 60 + 34 * (this.big - 1) : 44;   // 한타 전장은 자리가 넓어 더 벌려 섬
    const rows = !s.hanta && gcfg(this.D).calm?.on && gcfg(this.D).calm.lanes !== false;
    for (const q of items) q.y0 = q.y;
    for (let it = 0; it < 7; it++) {
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j], dx = b.x - a.x, dy = b.y - a.y, minX = (a.w + b.w) * (a.side === b.side ? (rows ? 0.56 : 0.7) : a.clash && b.clash ? 0.4 : 0.62);   // 힘싸움 둘은 맞닿게(2026-12-13 밀어내기: 앞발·머리가 서로 닿음)   // 줄 모드: 같은 줄 친구끼리는 조금 겹쳐도 됨(너무 뒤로 밀리지 않게)
        if (Math.abs(dx) >= minX || Math.abs(dy) >= MY) continue;
        if (a.side === b.side && rows) {
          // 줄이 보이게: 같은 편은 위아래로 비키지 않고, 뒤에 선 쪽이 뒤로 물러남(제 줄 높이는 그대로)
          const back = a.side === 'u' ? -1 : 1, aBack = (a.x - b.x) * back > 0;
          const mover = a.clash && !b.clash ? b : b.clash && !a.clash ? a : aBack ? a : b;
          const want = mover.x + back * ((minX - Math.abs(dx)) / 2 + 1), got = Math.max(170, Math.min(1110, want));   // 성문·차원문 안쪽까지만
          mover.x = got;
          const other = mover === a ? b : a;
          if (want !== got && !other.clash) other.x -= back * Math.abs(want - got);   // 더 물러설 데가 없으면 앞 친구가 한 발 앞으로
        } else if (a.side === b.side) {
          // 같은 편: 위아래로 비켜 섬(힘싸움 중인 쪽은 덜 움직임)
          // 위아래 + 조금 옆으로(뒤쪽 친구는 뒤로 반 발짝)
          const push = (MY - Math.abs(dy)) / 2 + 1, sgn = dy >= 0 ? 1 : -1, ka = a.clash ? 0.3 : 1, kb = b.clash ? 0.3 : 1;
          a.y -= sgn * push * ka; b.y += sgn * push * kb;
          const back = a.side === 'u' ? -1 : 1, mover = a.clash ? b : b.clash ? a : (Math.abs(a.x - 640) > Math.abs(b.x - 640) ? a : b);
          mover.x += back * (s.hanta ? Math.min(26, (minX - Math.abs(dx)) * 0.4) : Math.min(14, (minX - Math.abs(dx)) * 0.25));   // 한타 전장은 뒤로 물러설 자리가 넓음
        } else {
          // 상대끼리: 좌우로 벌림(지금 놓인 순서대로)
          const push = (minX - Math.abs(dx)) / 2 + 1, sgn = dx >= 0 ? 1 : -1;
          a.x -= sgn * push; b.x += sgn * push;
        }
      }
      for (const q of items) q.y = Math.max(LANE_B.min, Math.min(LANE_B.max, rows ? q.y0 : q.y));
    }
    // 힘싸움 둘은 늘 맞닿아 있음(2026-12-13 스모처럼 밀어내기): 다른 동물에게 밀려 벌어지지 않게 가운데(밀린 만큼 옮겨진 자리)를 기준으로 다시 붙임
    for (const c of s.clashes ?? []) {
      const a = items.find((q) => q.side === 'u' && q.id === c.uid), b = items.find((q) => q.side === 'e' && q.id === c.eid);
      if (!a || !b) continue;
      const big = this.bulk(c.eid), gap = big ? 102 + big : Math.max(84, Math.min(s.hanta ? 176 : 140, (a.w + b.w) * 0.42)), mid = 640 + (siegeOn(s) ? lineShiftX(s) : shift * (s.hanta ? 0.6 : 1)) + (s.fronts?.rows[c.lane]?.shift??0) + c.push * CLASH_PUSH_PX;
      a.x = mid - gap / 2 + big * 0.15; b.x = mid + gap / 2 + big * 0.15; b.y = a.y - (b.lift ?? 0);
    }
    if (siegeOn(s)) for (const q of items) if (!q.clash) q.x = Math.max(214, Math.min(1090, q.x));
    const crowdScale = 1 - Math.min(.12, Math.max(0, items.length - 8) * .024);
    for (const q of items) (q.side === 'u' ? scrum.u : scrum.e).set(q.id, { x: q.x, y: q.y + (q.lift ?? 0), s: scaleAtY(q.y) * crowdScale });
  }

  /** 한타 전장: 우리 동물을 크게 보여 줌(2026-12-28). 달려 나오는 동안 서서히 커지고, 쓰러지거나 교체돼도 부드럽게 바뀜 */
  growTeam(dt) {
    const s = this.state, fight = s.phase === 'fight' && !!s.hanta; if (!fight) { this.big = 1; setRoom(1); return; }
    const G = gcfg(this.D), want = bigOf(s.hanta.H, s.field.filter((u) => !u.down && !u.resting && u.seat != null).map((u) => stageTarget(u, G.bodySize)));
    this.big += (want - this.big) * (1 - Math.exp(-dt * (s.charging ? 5 : 2))); setRoom(this.big);
  }
  /** 머리 꼭대기의 높이(동물 안에서, 발밑 34 기준). 크게 보이는 전투에서는 그만큼 위로 */
  headY(v) { return this.big === 1 || v.top == null ? v.top ?? -70 : 30 + (v.top - 30) * Math.max(1, (v.tok?.scaleY ?? 1)); }

  dropGait(v) { clearGait(v); }
  /** 싸우는 동안 발을 둘 수 있는 높이(떠 있는 적은 그만큼 위) */
  laneBounds(v) { const up = v.eRef?.flying ? this.BF.flyLift : 0; return { min: LANE_B.min - up, max: LANE_B.max - up }; }
  /** 발을 땅에 둔 동작(때리기·맞기·막기·응원…) 중인가: 끝날 때까지 자리를 옮기지 않음 */
  planted(v) {
    const r = v.rig?.inst; if (!r) return false; if (v.dash || v.drive || v.lunge || v.rush || ((v.eRef ?? v.uRef)?.stunLeft ?? 0) > 0) return true;
    const m = r.motion; return !r.finished && !v.sumo && m !== 'idle' && m !== 'move' && m !== 'run' && m !== 'push' && !IDLE_BITS.includes(m) && !r.cur?.loop;
  }

  /**
   * 설 자리(hx, hy)로 옮김: 걷기·뛰기 그림의 보폭만큼만 자리를 옮김. 반환 = 이번 프레임에 옮긴 거리
   *  싸울 때는 조금 어긋난 것은 그대로 딛고 서 있다가, 한 걸음쯤 벌어지면 발을 떼어 걸어감(예전에는 선 채로·때리는 채로 미끄러졌음, 2026-12-26)
   */
  runBase(v, hx, hy, rate, clash = false) {
    if (v.onRoad && this.state.phase === 'fight') return 0;      // 길 셋 전장: 자리는 roadStep이 정함
    const dt = Math.min(.05, this.freezeDt(v, this.realDt || 0.016)), fight = this.state.phase === 'fight';
    if (v.bx == null) { v.bx = v.c.x; v.by = v.c.y; }
    if (fight && v.teamRun) rate = 10;
    if (fight) { hx += v.room ?? 0; if (v.roomY && !v.sumo) hy = Math.max(LANE_B.min - 14 + (v.eRef?.flying ? -this.BF.flyLift : 0), Math.min(LANE_B.max + 14, hy + v.roomY)); }
    v.wantX = hx; v.wantY = hy;      // 잔걸음(alert.js)이 벗어나는 만큼은 여기서 더함: 힘싸움·돌격·몰래 가기·문 치기 때는 제자리로
    if (v.pw) { const o = v.eRef ?? v.uRef; if (!fight || clash || v.teamRun || v.tiptoe || this.state.charging || (siegeOn(this.state) && o && (sieging(this.state, o) || guarding(this.state, o)))) v.pw = null; else { hx += v.pw[0]; hy += v.pw[1]; } }
    const cap = RUN_MAX * Math.min(1.22, Math.sqrt(this.speed || 1)), far = Math.hypot(hx - v.bx, hy - v.by);
    // 힘싸움으로 맞붙은 둘은 서로 밀며 버티므로 발이 끌림: 가까우면 그대로 밀림
    if (clash && far < 44) { v.goal = null; v.going = false; v.goFace = 0; const k = Math.min(far, 150 * dt) / Math.max(far, .001); v.bx += (hx - v.bx) * k; v.by += (hy - v.by) * k; return far * k; }
    const urgent = !!this.state.charging || !!v.teamRun || clash || guarding(this.state, v.eRef ?? v.uRef ?? {}), goal = footing(v, hx, hy, { hold: fight && this.planted(v), off: !fight ? 0.75 : v.tiptoe ? 4 : urgent ? 10 : STEP_OFF });
    if (!goal) { v.going = false; v.goFace = 0; v.goGait = null; v.vx = v.vy = 0; return 0; }
    const dx = goal[0] - v.bx, dy = goal[1] - v.by, dist = Math.hypot(dx, dy);
    const run = v.tiptoe ? dist > (v.goGait === GAIT_RUN ? 30 : 90) : dist >= RUN_DIST || v.goGait === GAIT_RUN || (fight && urgent && dist > 60);      // 몰래 가는 친구는 살금살금 걷되, 늦어지면 뜀
    const want = Math.min(cap, Math.max(HOME_WALK * .5, dist * Math.max(2.2, rate)));
    const plan = this.planGait(v, run ? 999 : 0, run ? want : Math.min(want, RUN_SPEED - 1), run);
    if (!plan) { v.going = true; const m = walkTo(v, goal[0], goal[1], dt, rate, cap); if (m > 0.35) v.walkDir = dx < 0 ? -1 : 1; return m; }
    if (!v.going || v.goGait !== plan.gait) {
      v.going = true; v.goGait = plan.gait;
      // 짧게 물러설 때는 앞을 본 채 뒷걸음, 멀리 가거나 뛸 때는 가는 쪽을 봄
      const front = v.eRef ? -1 : 1, away = dx * front < 0 && Math.abs(dx) > Math.abs(dy) * .6;
      v.goFace = away && (plan.gait === GAIT_RUN || dist > 84) ? -front : 0;
    }
    v.fillUntil = 0;
    const back = dx * (v.goFace || v.facing || (v.eRef ? -1 : 1)) < 0 && Math.abs(dx) > Math.abs(dy) * .35;
    if (Math.abs(dx) > 1) v.walkDir = dx < 0 ? -1 : 1;
    return stepGait(v, goal[0], goal[1], dt, plan, back);
  }

  /** 길 셋 전장(livingGround.groundPose): 규칙이 정한 자리(tx, ty)를 걸음으로 따라감. 규칙은 때리는 동안에도 자리를 조금씩 옮기므로, 그동안은 발을 딛고 있다가 끝나면 따라붙음 */
  roadStep(v, tx, ty) {
    const dt = Math.min(.05, this.freezeDt(v, this.realDt || 0.016)), r = v.rig?.inst; if (v.bx == null) { v.bx = tx; v.by = ty; }
    if (dt > 0) { const sp = v.roadX == null ? 0 : Math.min(420, Math.hypot(tx - v.roadX, ty - v.roadY) / dt); v.roadV = (v.roadV ?? 0) + (sp - (v.roadV ?? 0)) * (1 - Math.exp(-dt * 8)); v.roadX = tx; v.roadY = ty; }
    v.wantX = tx; v.wantY = ty; if (v.pw) { if (v.roadV > 26 || v.sumo || v.teamRun || v.tiptoe) v.pw = null; else { tx += v.pw[0]; ty += v.pw[1]; } }      // 규칙이 자리를 옮기지 않는 동안의 잔걸음(alert.js)
    const dx = tx - v.bx, dy = ty - v.by, dist = Math.hypot(dx, dy), stop = () => { v.going = false; v.goFace = 0; };
    if (!(dt > 0)) return; if (!r?.anims || v.sumo) { const k = Math.min(1, 260 * dt / Math.max(1, dist)); v.bx += dx * k; v.by += dy * k; return stop(); }
    if (this.planted(v)) return stop();
    if (!v.going && dist <= (v.roadV > 10 ? 9 : 20)) return; if (dist < 1 && v.roadV < 8) return stop();
    const want = Math.min(RUN_MAX * Math.min(1.22, Math.sqrt(this.speed || 1)), Math.max(24, v.roadV + Math.max(0, dist - 5) * 3)), plan = gaitFor(v, r, bodyPxOf(v), want), front = v.eRef ? -1 : 1, away = dx * front < 0 && Math.abs(dx) > Math.abs(dy) * .6;
    v.going = true; v.fillUntil = 0; if (Math.abs(dx) > 1) v.walkDir = dx < 0 ? -1 : 1; v.goFace = away && (want > 70 || (v.goFace && want > 45)) ? -front : 0;
    if (!plan) { const k = Math.min(1, want * dt / Math.max(1, dist)); v.bx += dx * k; v.by += dy * k; return; }
    const back = dx * (v.goFace || v.facing || front) < 0 && Math.abs(dx) > Math.abs(dy) * .35, speed = Math.min(want, plan.natural * (plan.gait === GAIT_RUN ? 1.25 : 2));
    if (plan.hop) { const d = Math.min(dist, speed * dt), k = d / Math.max(.001, dist); v.bx += dx * k; v.by += dy * k; carryGait(v, d, plan, back); } else stepGait(v, tx, ty, dt, { ...plan, speed, fit: false }, back);
  }

  planGait(v, dist, wantSpeed, run) {
    const r = v.rig?.inst, gait = pickGait(r?.anims, { dist, speed: wantSpeed, run });
    if (!gait) return null;
    return planFor(r, gait, bodyPxOf(v), wantSpeed, Math.sqrt(Math.max(1, this.speed || 1)) * (v.tiptoe ? 1.5 : 1));
  }

  /** 자리를 다른 것(입장·치고 빠지기·뛰어들기)이 정할 때, 옮긴 만큼 발을 놀림. dx = 이번에 옮긴 가로(뒷걸음인지 보려고) */
  markGait(v, moved, dist, run, dx = 0) {
    const plan = this.planGait(v, dist, Math.max(HOME_WALK, (moved / Math.max(0.001, this.realDt || 0.016))), run);
    if (plan) carryGait(v, moved, plan, dx * (v.facing || 1) < -.2);
  }

  applyGait(v, busy) {
    const r = v.rig?.inst;
    if (!r) return false;
    const going = !busy && v.gait && (v.walking || v.dash || v.sortie || v.homeWalk || v.dive);
    if (!going) { clearGait(v); return false; }
    lockClip(r, v.gait, v.gaitPhase || 0, 1, v.gaitCycle);
    if (plantTick(v) && !reducedMotion()) this.fx?.burst?.('puff', v.c.x + (v.walkDir || 1) * -6, v.c.y + 30, 1, 0xcbb994);
    return true;
  }

  /** 같은 상대에게 우리 편이 먼저 가 있으면 위나 아래로 비켜 자리를 잡음(때리는 동안 서로 포개지지 않게) */
  flankDash(v, t) {
    const d = v.dash; if (!d) return; const mates = [...(v.eRef ? this.eViews : this.uViews).values()].filter((w) => w !== v && w.c?.scene && !w.dying && !w.onBench), gx = (v.bx ?? v.c.x) + d.dx, gy = t.by ?? t.c.y, at = (w) => (w.dash && w.dash.t < w.dash.dur * w.dash.leave ? [(w.bx ?? w.c.x) + w.dash.dx, (w.by ?? w.c.y) + w.dash.dy] : [w.c.x, w.c.y]);
    const B = this.big, H = 1 + (B - 1) * .7, free = (f) => mates.every((w) => { const [x, y] = at(w); return Math.abs(x - gx) > 84 * B || Math.abs(y - gy - f) > 42 * H; }), f = [5, 50, -44, 84, -78].map((q) => Math.round(q * H)).find((q) => gy + q > LANE_B.min - 10 && gy + q < LANE_B.max + 20 && free(q)) ?? 5;
    if (f !== 5) { d.dy += f - 5; d.flank = f; }
  }

  /** 치고 빠지기를 지금 있는 자리에서 끝냄(돌아가던 길에 다시 때리거나 맞을 때): 자리는 그대로, 설 자리로는 나중에 걸어감 */
  landDash(v) {
    if (!v?.dash) return; v.bx = Math.max(70, Math.min(1210, (v.bx ?? v.c.x) + (v.dashX ?? 0))); v.by = (v.by ?? v.c.y) + (v.dashY ?? 0); v.ox -= v.dashX ?? 0; v.oy -= v.dashY ?? 0; v.dash = null; v.dashBack = false; v.dashX = v.dashY = null; v.goal = null;
  }

  /** 상대 탱커(가로막는 줄) 그림들 */
  wallViews(side) {
    const s = this.state;
    return (side === 'u'
      ? s.enemies.filter((e) => e.hp > 0 && e.style === 'bruiser' && !((e.awayLeft ?? 0) > 0)).map((e) => this.eViews.get(e.eid))
      : s.field.filter((u) => !u.down && styleOf(u) === 'bruiser').map((u) => this.uViews.get(u.uid)).filter((w) => w && !w.onBench)).filter((w) => w && !w.dying);
  }

  /** v가 t를 때릴 때 설 거리(중심 사이 px): 실제 그림의 앞 끝으로 재서 입·발톱만 닿게(logic/spacing.js) */
  gapOf(v, t, clip, code = 0) {
    const k = (w) => { const o = w?.rig?.view?.sprite; if (!o?.scene) return 1; const m = o.getWorldTransformMatrix(); return Math.hypot(m.a, m.b) || 1; };
    return contactGap(v?.rig?.inst, t?.rig?.inst, { clip, ka: k(v), kt: k(t), code });
  }
  /** 쏘는 동물: 표적이 사정거리 밖이면 닿는 자리까지 다가감. 반환 = 다가가는 데 걸릴 ms(이미 닿으면 0). 같은 표적을 쏘는 동안은 그 자리에 머물고, 표적이 바뀌거나 쓰러지면 제자리로 */
  closeIn(v, t, tiles) {
    if (!v?.c?.scene || !t?.c?.scene) return 0;
    const x = v.bx ?? v.c.x, dir = Math.sign((t.bx ?? t.c.x) - x) || 1; v.near = { t, dir, px: reachPx(tiles, this.D), until: this.time.now + 2600 };
    const goal = this.nearX(v, x), run = goal == null ? 0 : (goal - x) * dir; if (run < 14) return 0;
    return Math.min(1250, Math.round(run / (RUN_MAX * Math.min(1.22, Math.sqrt(this.speed || 1)) * 0.8) * 1000 + 90));
  }
  /** 표적이 사정거리에 들어온 순간 fn(늦어도 ms 뒤) */
  whenNear(v, ms, fn) {
    const t0 = this.time.now, tick = () => {
      if (!this.sys?.isActive() || !v.c?.scene) return;
      const n = v.near, gone = this.time.now - t0, ok = !n?.t?.c?.scene || Math.abs((n.t.bx ?? n.t.c.x) - (v.bx ?? v.c.x)) <= n.px + 14;
      if (gone >= ms || ok && gone >= 80) fn(); else this.time.delayedCall(40, tick);
    }; tick();
  }
  /** 다가간 자리의 x(더 앞으로 갈 필요가 없으면 null) */
  nearX(v, x) {
    const n = v.near; if (!n) return null;
    if (this.time.now > n.until || n.t.dying || !n.t.c?.scene || this.state.phase !== 'fight') { v.near = null; return null; }
    // 같은 줄에 우리 편 탱커가 서 있으면 그 등 뒤까지, 줄이 비었으면 전선 가까이까지
    const y = v.by ?? v.c.y, near = 40 * this.big, mates = v.eRef ? this.eViews : this.uViews, wall = [...mates.values()].find((w) => w !== v && w.c?.scene && !w.dying && !w.onBench && (w.eRef ? w.eRef.style : w.role) === 'bruiser' && Math.abs((w.by ?? w.c.y) - y) < near);
    const goal = closeInX(x, n.t.bx ?? n.t.c.x, n.px, n.dir, 640 + (this.lineShift ?? 0), wall ? 124 : 40); if (goal == null || !wall || this.big === 1 || v.eRef) return goal;
    const back = (wall.bx ?? wall.c.x) - n.dir * 104 * this.big ** .8, x1 = n.dir > 0 ? Math.min(goal, back) : Math.max(goal, back); return (x1 - x) * n.dir > 0 ? x1 : null;      // 크게 보일 때는 탱커의 등 뒤로 한 몸 떨어져서
  }
  /** 설 자리에 다가간 몫을 더함(구하러 가기·뛰어들기 중에는 안 함) */
  nearHome(v, home) {
    if (!v.near || v.teamRun || v.dash || v.dive || v.sortie) return home;
    const x = this.nearX(v, home.x); if (x == null) return home;
    if (Math.abs(x - (v.bx ?? v.c.x)) > 16) v.teamRun = true;   // 달려서
    return { ...home, x };
  }
  /** 지금 자리에서 때릴 때 앞으로 내밀 px. 이미 너무 붙어 있으면 조금 물러서며 침(음수) */
  stepIn(v, t, gap, max) { return Math.max(-46, Math.min(max, Math.abs(t.c.x - v.c.x) - gap)); }

  /** 지금 화면에서 그림이 차지하는 왼쪽·오른쪽 끝(비켜선 몫은 뺀 자리) */
  spanOf(v) {
    const o = v.rig?.view?.sprite, r = o?.scene ? v.rig.inst.dot?.rects?.[v.rig.view.frameName ?? o.frame.name] : null; if (!r) return null;
    const m = o.getWorldTransformMatrix(), k = Math.hypot(m.a, m.b), x = m.tx - (v.sep ?? 0), a = (o.flipX ? -(r[4] + r[2]) : r[4]) * k;
    return [x + a, x + a + r[2] * k];
  }
  /** 싸우는 둘이 서로 파고들지 않게 비켜서기(2026-12-25). 힘싸움으로 맞붙은 둘은 치는 동안에만(맞는 쪽이 밀림), 뛰어들기·빙 돌아 뛰는 중은 그대로 둠 */
  keepApart(fight) {
    const U = [...this.uViews.values()], E = [...this.eViews.values()], want = new Map(), free = (v) => v.c?.visible && !v.dying && !v.onBench && !v.dive && !v.dragging && !(v.dash?.bow && v.dash.t < v.dash.dur * v.dash.arrive);
    const hits = (v) => { const r = v.rig?.inst; return !!r && [...ATTACK_MOTIONS, 'skill', 'ult'].includes(r.motion) && !r.finished; };
    if (fight) for (const v of U) {
      if (!free(v)) continue; const a = this.spanOf(v); if (!a) continue;
      for (const f of E) {
        if (!free(f) || ((v.sumo || f.sumo) && !v.drive && !f.drive) || Math.abs((v.by ?? v.c.y) - (f.by ?? f.c.y)) > 44) continue;
        const b = this.spanOf(f); if (!b) continue;
        const dir = (f.bx ?? f.c.x) >= (v.bx ?? v.c.x) ? 1 : -1, ha = hits(v), hb = hits(f), pen = (dir > 0 ? a[1] - b[0] : b[1] - a[0]) - allowed(ha || hb);
        if (pen <= 0 || pen > 190) continue;
        const [sa, sb] = pushShare(ha, hb), put = (w, x) => { const q = want.get(w) ?? [0, 0]; if (x < 0) q[0] = Math.max(-84, Math.min(q[0], x)); else q[1] = Math.min(84, Math.max(q[1], x)); want.set(w, q); };      // 앞뒤에서 함께 밀면 서로 지워짐(번갈아 튀지 않게)
        put(v, -dir * pen * sa); put(f, dir * pen * sb);
      }
    }
    // 같은 편끼리: 발 자리가 포개지면 하나가 위나 아래로 걸어서 비킴(힘싸움·달려가는 친구는 그대로)
    const side = new Map(); if (fight) for (const L of [U, E]) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], wide = L === U ? this.big : 1, tall = 1 + (wide - 1) * .6; if (!free(a) || !free(b) || a.sortie || b.sortie) continue; const dx = Math.abs(a.c.x - b.c.x), dy = (a.by ?? a.c.y) + (a.dashY ?? 0) - (b.by ?? b.c.y) - (b.dashY ?? 0), need = 54 * tall - Math.abs(dy); if (dx > 78 * wide || need <= 0) continue;
      const sg = dy < 0 || (dy === 0 && i < j) ? -1 : 1, stay = (v) => v.sumo || v.dash; for (const [v, w, k] of [[a, b, sg], [b, a, -sg]]) if (!stay(v)) side.set(v, (side.get(v) ?? 0) + k * need * (stay(w) ? 1 : .5));
    }
    // 그림은 조금만(LEAN) 비키고, 나머지는 설 자리(room)를 옮겨 걸어서 비킴
    for (const v of [...U, ...E]) {
      const q = want.get(v), w = q ? q[0] + q[1] : 0, dt = this.freezeDt(v, this.realDt || 0.016); if (!fight) { v.sep = v.room = v.roomY = 0; continue; }
      v.sep = easeSep(v.sep ?? 0, Math.max(-LEAN, Math.min(LEAN, w)), dt); if (Math.abs(v.sep) < 0.3 && !w) v.sep = 0;
      v.room = v.sumo ? 0 : easeRoom(v.room ?? 0, w - v.sep, dt); v.roomY = v.sumo ? 0 : Math.max(-60 * this.big, Math.min(60 * this.big, easeRoom(v.roomY ?? 0, side.get(v) ?? 0, dt, 10, 4)));
    }
  }

  /** 빙 돌아가는 길의 옆 굽이(px): 가로막은 탱커를 한 줄(약 80px) 비켜서 땅 위로 지나감 — 자리가 넓은 쪽으로(머리 위로 넘지 않음) */
  bowAround(side, x0, y0, x1, y1, skip = null) {
    const dir = side === 'u' ? 1 : -1;
    const between = this.wallViews(side).filter((w) => w !== skip && (w.c.x - x0) * dir > 20 && (x1 - w.c.x) * dir > 30);
    if (!between.length) return 0;
    const my = (y0 + y1) / 2, near = between.reduce((a, w) => (Math.abs(w.c.y - my) < Math.abs(a.c.y - my) ? w : a), between[0]);
    if (Math.abs(near.c.y - my) > 84) return 0;   // 길이 이미 비어 있음
    const sign = near.c.y - LANE_B.min > LANE_B.max - near.c.y ? -1 : 1;
    const bow = near.c.y + sign * 84 - my;
    return Math.max(-170, Math.min(170, Math.abs(bow) < 44 ? sign * 44 : bow));
  }

  /** 달려가는 길(2026-12-12): 표적이 상대 탱커 줄 뒤에 있으면 — 점프하는 종은 뛰어넘고(lift), 나는 종은 낮게 날고, 나머지는 빙 돌아서 뜀(bow) */
  dashWay(side, me, v, tv) {
    if (!me || !v || !tv) return {};
    const mv = diveMove(me, gcfg(this.D)), dist = tv.c.x - v.c.x;
    const dir = Math.sign(dist), base = travel(me, mv, dist);
    base.speed *= Math.min(1.22, Math.sqrt(this.speed || 1));
    if (mv === 'jump' || mv === 'fly' || !this.wallViews(side).some((w) => w !== tv && (w.c.x - v.c.x) * dir > 20 && (tv.c.x - w.c.x) * dir > 30)) return base;
    return { ...base, bow: this.bowAround(side, v.c.x, v.c.y, tv.c.x, tv.c.y, tv) };
  }

  stepOffsets(v, dt) {
    v.arcHeight = 0;
    let ox = 0, oy = 0, z = 0;
    if (v.drive) {
      const pose = drivePose(v.drive, dt);
      ox += pose.x; oy += pose.y;
      v.arcHeight = pose.lift;
      v.drive.pose = pose;
      if (pose.done) v.drive = null;
    }
    if (v.rush) {   // 돌진 필살기: 그림의 달리는 장에 맞춰 나갔다가 돌아옴
      const r = v.rig?.inst, c = r?.cur;
      if (r?.motion !== 'bm_charge' || !c) v.rush = 0;
      else { const b = castBeat(r, 'bm_charge'), k = c.t < b ? Math.max(0, (c.t - 0.16) / (b - 0.16)) ** 1.6 : 1 - smooth(Math.min(1, Math.max(0, (c.t - b - 0.16) / Math.max(0.1, c.dur - b - 0.16)))); ox += v.rush * k; if (k > 0.1 && c.t < b && this.time.now - (v.rushDust ?? 0) > 70) { v.rushDust = this.time.now; boarRunDust(this, v, Math.sign(v.rush)); } }
    }
    if (v.lunge) {
      v.lunge.t+=dt;
      const k=v.lunge.t/v.lunge.dur;
      if(k>=1)v.lunge=null;
      else {
        ox+=v.lunge.reach*bump(k);
        const h=Math.min(23,Math.abs(v.lunge.reach)*.43)*Math.sin(k*Math.PI)**2;
        oy-=h; v.arcHeight+=h;
      }
    }
    if (v.dash) {   // 표적 앞에서 타격한 뒤 달려서 복귀
      followDash(v,v.dash,dt);
      // 달아나는 표적은 조금 더 쫓아가서 침(허공을 치지 않게)
      { const d = v.dash, end = d.dur * d.arrive; if (dt > 0 && !d.handoff && !d.guard && d.t < end && d.t + dt >= end && (d.miss ?? 0) > 22 && (d.chase ?? 0) < .4) { d.chase = (d.chase ?? 0) + dt; d.t = end - dt - .001; } }
      // 때리는 그림이 끝나야 발을 떼어 돌아감(때리는 자세로 미끄러져 물러나지 않게)
      { const d = v.dash, r = v.rig?.inst, end = d.dur * d.leave; if (d.t <= end && d.t + dt > end && !d.handoff && (d.wait ?? 0) < 1.4 && r && !r.finished && !r.cur?.loop && [...ATTACK_MOTIONS, 'skill', 'ult', 'hit', 'stagger', 'fall', 'jab', 'dodge'].includes(r.motion)) { d.wait = (d.wait ?? 0) + dt; d.t = end - dt; } }
      v.dash.t += dt; const k = v.dash.t / v.dash.dur;
      if (k >= 1) v.dash = null;
      else {
        const off = dashOffset(v.dash, k);
        const hop=dashBounce(v.dash,k);
        v.arcHeight = off.lift + hop;
        oy-=hop;
        { const was = v.dashX ?? off.ox, moved = v.dashX == null ? 0 : Math.hypot(off.ox - v.dashX, off.oy - v.dashY);
          v.dashX = off.ox; v.dashY = off.oy;
          if (moved > 0.35) this.markGait(v, moved, Math.hypot(v.dash.dx, v.dash.dy), true, off.ox - was);
        }
        if(k>=v.dash.arrive&&!v.dash.landed){
          v.dash.landed=true;
          v.landing=.15;
        }
        if (v.dash.handoff && v.dash.landed && this.teamPlay.rescue?.enemy === v) {
          v.bx = (v.bx ?? v.c.x) + off.ox;
          v.by = (v.by ?? v.c.y) + off.oy;
          v.dash = null;
          v.dashBack = false;
        } else {
          ox += off.ox; oy += off.oy;
          if (off.back && !v.dashBack) { const r = v.rig?.inst; v.dash.backstep = !!r && [...ATTACK_MOTIONS, 'skill', 'ult'].includes(r.motion) && !r.finished; }   // 공격 그림이 아직 끝나지 않았으면 적을 본 채 뒷걸음으로 물러남(때리다 말고 등을 돌리지 않게)
          v.dashBack = off.back;
        }
      }
    } else { v.dashBack = false; v.dashX = v.dashY = null; }
    if(v.landing>0) {
      v.landing=Math.max(0,v.landing-dt);
      oy+=6*Math.sin(Math.PI*v.landing/.15);
    }
    if (v.kick) { v.kick.t += dt; const k = v.kick.t / v.kick.dur;
      if (k >= .29 && Math.abs(v.kick.px) >= 18 && !v.kick.kept && this.state.phase === 'fight' && !v.sumo && !v.dash && !v.dive && v.bx != null) { const to = Math.max(90, Math.min(1190, v.bx + (v.onRoad ? Math.max(-24, Math.min(24, v.kick.px)) : v.kick.px))); v.bx = to; v.kick = { ...v.kick, px: 0, kept: true }; v.goal = null; }      // 고무줄처럼 미끄러져 돌아오지 않게
      if (k >= 1) v.kick = null; else {
      ox+=v.kick.px*recoil(k);
      const height=(v.kick.hop??0)*Math.sin(Math.PI*k)**2;
      oy-=height; v.arcHeight+=height;
    } }
    if (v.wind) {   // 준비 동작: 0~32% 뒤로 움츠림 → 70%까지 앞으로 튀어 나감(맞는 때) → 제자리
      v.wind.t += dt; const w = v.wind, k = w.t / w.dur; if (w.hop == null) w.hop = v.rig?.inst?.dot?.alive && !v.eRef?.boss && Math.abs(w.reach) + w.back > 24 ? 11 : 0;      // 앞으로 나갈 때는 발을 떼고 뛰어듦(디딘 채 미끄러지지 않게)
      if(w.hop){
        const lift=w.hop*Math.sin(Math.PI*Math.min(1,k/1.4))**2;
        oy-=lift;v.arcHeight+=lift;
      }
      if (k >= 1.6) v.wind = null;
      else { const a = 0.32, b = 0.7; ox += w.dir * (k < a ? -w.back * Math.sin((k / a) * Math.PI / 2) : k < b ? -w.back + (w.back + w.reach) * smooth((k - a) / (b - a)) : w.reach * (1 - smooth((k - b) / .9))); }
    }
    if (v.cu) {
      v.cu.t += dt; const t = v.cu.t, d = v.cu.dur;
      if (t >= d) v.cu = null;
      else { const k = t < 0.16 ? t / 0.16 : t > d - 0.22 ? (d - t) / 0.22 : 1; const e = k * k * (3 - 2 * k); ox += v.cu.ox * e; oy += v.cu.oy * e; z += v.cu.z * e; }
    }
    v.ox = ox + (v.sep ?? 0); v.oy = oy; v.z = 1 + z;
  }

  offOf(v) { return v.ox ?? 0; }

  // ---------- frame ----------
  /** 양쪽 위 체력 창을 쓰는 판: 모험 전체(2026-12-29 "적 상태바까지 오른쪽에 … 배포가 되어 있어야지"). 덱 대결은 두 덱이라 따로 */
  get hpFrames() { return !this.duelIn && this.D?.config?.gauntlet?.hpFrames !== false; }
  update(time, delta) {
    if (!this.state) return;
    if (this.state.phase === 'fight' && this.watch?.push(delta) === 'light') this.goLight();
    withConfig(this.D, () => this.frame(time, delta));
  }
  /** 전투가 계속 느린 기기: 꾸밈을 빼고, 다음에 켤 때는 선명도도 낮춤. 규칙과 속도는 그대로 */
  goLight() {
    window.__light = true; this.watch = null; this.stageLight?.off(); this.stageLight = null; this.stageDepth?.off(); this.stageDepth = null; try { writeLight(window.localStorage, true); } catch { /* */ }
    for (const o of this.deco ?? []) if (o?.scene) { this.tweens.killTweensOf(o); o.stop?.(); o.setActive(false).setVisible(false); }
  }
  frame(time, delta) {
    const real = Math.min(delta / 1000, window.__light ? FRAME_CAP_LIGHT : FRAME_CAP);   // 끊긴 프레임은 그만큼 흘려보냄(몰아서 따라잡지 않음)
    this.realDt = real;
    if (this.cinema.tick(real)) return;
    this.rewardGlobe?.update(real); this.bigGlobe?.update(real);
    if (this.globeSpin && (this.globeSpinLeft ?? 0) > 0) { this.globeSpinLeft -= real; if (this.globeSpinLeft <= 0) this.finishGlobeSpin?.(); }
    this.tickSangun(real);
    if (this.paused > 0) this.paused -= real;
    if (this.slow > 0) this.slow -= real;
    // 히트스톱(손맛 1단계): 맞는 순간 규칙도 그림도 아주 잠깐 멈춤(0.05~0.12초)
    const stopNow = (this.hitStopT ?? 0) > 0;
    if (stopNow) this.hitStopT -= real;
    const k = this.slow > 0 ? 0.25 : 1;
    // 기본 속도 늦춤(2026-11-27): 전투 시계 전체를 viewTempo배로(밸런스는 그대로, 한 수 한 수가 보이게). ×1.5 · ×2는 그 위에 곱함
    const base = gcfg(this.D).viewTempo ?? 1;
    // Shorten empty approach time only. A turn, cooldown or damage tick
    // after contact still runs under the player's normal speed setting.
    const approach = this.state.charging && !this.live && !this.state.duel;
    const rallyTempo = this.chooseRally?.(stopNow||this.paused>0?0:real)??1;
    const tempo = approach ? Math.max(base, 1.35) : base*rallyTempo;
    const dt = this.state.phase === 'fight' && !(this.paused > 0) && !stopNow && !this.lessonHold && !this.detailHold && !this.leaving ? this.relay?.clock(real) ?? real * this.speed * tempo * k : 0;      // 이어 치는 동안은 세상이 아주 느려짐
    const fightNow = this.state.phase === 'fight';
    if (fightNow !== !!this.meterWas) this.sweepTweens();   // 교전이 시작·끝날 때: 사라진 그림에 매달린 되풀이 트윈 치우기
    if (fightNow && !this.meterWas) this.meterStart();
    this.holdTick(dt);
    if (this.live) { if (dt > 0) liveTick(this, dt); } else if (dt > 0) tickGauntlet(this.state, this.D, dt);
    if (this.state.duel) shoutTick(this);
    if (this.opening) {
      const o=this.opening;
      o.progress=Math.max(o.progress,entryProgress(this.paused,o.duration,o.charge,this.state.encTime,this.state.charging));
      this.cinema.updateEntry(o.progress,real);
      if (o.progress>=1 || !fightNow) this.opening=null;
    }
    if (fightNow) this.meterRead();   // 장부 새 줄(사건 처리·마무리 연출보다 먼저 → 마지막 일격까지 들어감)
    if (this.tut && fightNow) tickCombatLesson(this);
    this.drain();
    if (this.cinema.shot) return;
    if (fightNow && this.state.phase !== 'fight') this.meterEnd();
    this.meterWas = this.state.phase === 'fight';
    this.clar?.update();
    this.growTeam(real);
    this.tickFinale();
    if (dt>0) this.lineShift = advanceLine(this.lineShift ?? 0,this.state,real);
    this.sync(stopNow ? 0 : real * (this.slow > 0 ? 0.45 : 1) * (this.state.phase === 'fight' ? this.speed * Math.max(base, 0.8) : 1));
    this.drawClashes();
    this.ultfx?.update(); this.ultField?.tick(real * this.rigRate());
    this.tickCommand();
    this.drawFlow();
    this.drawPortalSwirl();
    if (this.state.raidMarks) { if (!this.raidFx?.g?.scene) this.raidFx = new RaidFx(this); this.raidFx.update(); }
    if (dt > 0) this.silly(dt);
    if (dt > 0) { this.guideT = (this.guideT ?? 0) - dt; if (this.guideT <= 0) { this.guideT = 0.6; this.guideFight(); } }
    this.updateHud();
    this.stageShade.setAlpha(this.state.phase === 'fight' ? .38 : 1);
    this.awe.update(real); this.stageLight?.update(real); this.stageDepth?.update(real); this.motionFX.update(real); this.gateBars.update(real);
    this.followWarning();
    if (this.meterHud) this.meterHud.update(real, this.meterEnc, this.meterName, BAR.y);
    if (this.liveMeter?.shown && this.state.phase === 'fight') {
      this.liveAvT = (this.liveAvT ?? 0) - real;
      if (this.liveAvT <= 0) {   // 아군·적 몸 사각형(판에 들어오면 판을 더 투명하게) — 0.1초마다
        this.liveAvT = 0.1; this.liveAvoid = [];
        for (const v of [...this.uViews.values(), ...this.eViews.values()]) if (v.c?.visible && v.c.scene) { const b = v.c.getBounds(); this.liveAvoid.push({ x: b.x, y: b.y, w: b.width, h: b.height }); }
        for (const c of this.clashBars ?? []) this.liveAvoid.push({ x: c.x - (c.hw ?? 80), y: c.y - (c.hh ?? 34), w: 2 * (c.hw ?? 80), h: 2 * (c.hh ?? 34) });   // 힘싸움 막대가 그 자리에 뜨면 판을 비켜 보이게(투명)
      }
      this.liveMeter.update(real, this.meterEnc, this.state.field, this.uViews, this.liveAvoid ?? []);
    }
    // 이번 프레임 경고·시전 막대·지형 안내가 확정된 뒤에 대사를 배치한다.
    this.mid?.update();
    this.teamPlay.update(); this.guardActs.update(); this.roleActs.update(real); this.relay?.update(real); this.prologue?.update(real);
    if (this.state.phase === 'ended' && !this.leaving) this.finish();
  }

  sync(dt) {
    const s = this.state;
    updateFormationUi(this, seatXY);   // 정비 화면: 배치·역할 보너스/감소 표시(formationUi.js)
    // 아군
    const live = new Set();
    const regroup = s.phase === 'regroup';
    const scrum = this.scrumLayout();
    this.barSlots = [];
    if (s.phase === 'fight') this.separate(scrum);
    const place = [];
    s.seats.forEach((uid, i) => { const u = uid && s.field.find((x) => x.uid === uid); if (u) place.push([u, seatXY('u', i)]); });
    benchN = s.bench.length;
    // 음악·소리 단추: 정비 때는 대기석 오른쪽 빈 곳(두 줄이면 세로로), 싸울 때는 원래 줄
    { const rg = s.phase === 'regroup', two = benchN > BENCH_ONE;
      const dx = s.hanta ? this.hantaStage?.shift ?? 0 : 0;
      const m = rg ? (two ? [604, 612] : [548, BAR.y]) : [BAR.music - dx, BAR.y], u2 = rg ? (two ? [604, 676] : [606, BAR.y]) : [BAR.mute - dx, BAR.y];
      if (this.musicBtn?.moveTo && (this.musicBtn.x !== m[0] || this.musicBtn.y !== m[1])) this.musicBtn.moveTo(m[0], m[1]);
      if (this.muteBtn?.moveTo && (this.muteBtn.x !== u2[0] || this.muteBtn.y !== u2[1])) this.muteBtn.moveTo(u2[0], u2[1]); }
    s.bench.forEach((u, i) => { if (u) place.push([u, { ...BENCH(i), bench: true }]); });
    this.holdGrowth();
    this.keepApart(s.phase === 'fight');
    for (const [u, at] of place) {
      if (at.bench && !regroup) continue;
      live.add(u.uid);
      let v = this.uViews.get(u.uid);
      const held = this.growHold?.get(u.uid), key = held ? held.key : unitViewKey(u);      // 자라는 모습을 보여 주기 전까지는 예전 모습 그대로
      const was = v && v.key !== key ? [v.c.x, v.c.y] : null;   // 변신·변신 풀림: 그 자리에서 그림만 바꿈
      if (v && v.key !== key) { v.c.destroy(); v = null; }
      if (!v) { v = this.makeUnitView(u); this.uViews.set(u.uid, v); v.c.setPosition(...(was ?? (s.phase === 'fight' && u.joinAt != null && s.time - u.joinAt < 1 ? [this.sortieGate('u').x + 60, this.sortieGate('u').y] : [at.x, at.y]))); splitArrive(this, v, u.uid); }
      this.stepOffsets(v, this.freezeDt(v, this.realDt || 0.016));
      if (s.phase !== 'fight' || u.down) v.drive = null;
      if (s.phase !== 'fight') { v.lunge = v.kick = v.cu = v.dash = null; v.ox = v.oy = 0; v.z = 1; }
      // 승리 포즈(2026-11-27 "흔들지 말고 위아래로 점프"): 제자리에서 통통 세 번
      if (v.hop) { v.hop.t += this.realDt || 0.016; const k = v.hop.t / v.hop.dur; if (k >= 1) { v.hop = null; if (v.rig) { v.rig.inst.play('idle', { loop: true }); v.rig.inst.timeScale = 1; } } else v.oy = -Math.abs(Math.sin(k * Math.PI * 3)) * 24; }
      // 교전 중 자리: 가운데로 모임, 힘겨루기 중이면 맞댄 자리(밀고 당김에 따라 좌우로)
      const fight = s.phase === 'fight' && !at.bench;
      if (v.rig) {
        // Scale only the body, pinned at its feet. Keep bars and hit areas stable.
        const size = fight && u.kind === 'base' && !u.copy ? (u.stage === 'young' ? 1.32 : u.stage === 'teen' ? 1.13 : 1) : 1;
        v.tok.setScale((fight ? .8 * this.big : 1) * size * (1 + (v.drive?.pose?.zoom ?? 0)));
      }
      let home = fight ? fightHome('u', u, s) : at;
      const cl = fight ? clashOfU(s, u.uid) : null;
      if (fight && !u.down && scrum.u.has(u.uid)) home = scrum.u.get(u.uid);
      if (fight && !u.down) {
        v.role = styleOf(u); v.uRef = u;
        home = this.teamPlay.home(v,home,false,!!cl,LANE_B,v.role,u.stunLeft);
        if (!cl && !(u.stunLeft > 0)) home = this.nearHome(v, home);
      }
      v.baseX = home.x; v.baseY = home.y;
      if (v.dive && (s.phase !== 'fight' || v.dragging || !this.stepDive(v, home, (this.realDt || 0.016) * Math.max(0.5, this.slow > 0 ? 0.45 : 1)))) v.dive = null;
      if (v.dive) { v.walking = false; v.c.setScale(home.s * v.z).setDepth(100 + v.c.y + 60); }
      else if (!v.dragging && !fight && !at.bench && this.finaleOn() && v.finY != null) {
        // 마지막 적 슬로우모션 동안(2026-11-28): 싸우던 자리에 선 채 제자리 점프(세리머니), 끝나면 걸어서 돌아감
        v.c.y = v.finY + v.oy; v.walking = false; v.c.setDepth(100 + v.finY); this.applyLabel(v, false);      // 이긴 순간에는 이름표 없이
      }
      else if (!v.dragging && v.homeWalk && !fight && !at.bench) {
        // 교전이 끝나면 제자리로 천천히 걸어서 돌아감(2026-11-27) — 미끄러지듯 휙 돌아가지 않게
        const dx = home.x - v.c.x, dy = home.y - v.c.y, d = Math.hypot(dx, dy), st = HOME_WALK * (this.realDt || 0.016);
        if (d <= st + 1) { v.c.x = home.x; v.c.y = home.y; v.homeWalk = false; v.walking = false; clearGait(v); }
        else {
          v.bx = v.c.x; v.by = v.c.y;
          const plan = this.planGait(v, v.goGait === GAIT_RUN ? 999 : d, HOME_WALK, false);
          v.goGait = plan?.gait; const step = plan ? stepGait(v, home.x, home.y, this.realDt || 0.016, plan) : Math.min(d, st);
          if (!plan) { v.c.x += (dx / d) * step; v.c.y += (dy / d) * step; }
          else { v.c.x = v.bx; v.c.y = v.by; }
          v.walking = true; v.walkDir = dx < 0 ? -1 : 1;
        }
        v.c.setScale(at.s * v.z).setDepth(100 + v.c.y);
        this.applyLabel(v, this.labelOpen('u' + u.uid));
      }
      else if (!v.dragging) {
        const tx = Math.max(70, Math.min(1210, home.x + v.ox)), ty = at.bench && !fight ? home.y : Math.max(190, Math.min(fight ? LANE_B.max : 570, home.y + v.oy));   // 화면 밖으로 안 나가게(대기석은 케이지 안에)
        if (fight) v.exchange=null;
        if (v.exchange) {
          const ex=v.exchange, X=home.x, Y=home.y;
          ex.dur??=Math.min(1.1,.25+Math.hypot(X-ex.x,Y-ex.y)/460);
          ex.t=Math.min(ex.dur,ex.t+(this.realDt||0));
          const pos=exchangePath(ex.x,ex.y,X,Y,ex.t/ex.dur);
          v.c.setPosition(pos.x,pos.y);
          v.walking=ex.t<ex.dur;
          v.walkDir=X<ex.x?-1:1;
          { const moved = Math.hypot(pos.x - (ex.px ?? ex.x), pos.y - (ex.py ?? ex.y)); ex.px = pos.x; ex.py = pos.y;
            if (v.walking) this.markGait(v, moved, Math.hypot(X - ex.x, Y - ex.y), true, pos.x - (ex.lx ?? ex.x)); ex.lx = pos.x; }
          if (!v.walking) { v.exchange=null; clearGait(v); }
        } else if (!(fight && this.stepSortie(v, tx, ty))) {
          // 순간이동 없음(2026-12-12): 설 자리는 달려서 옮기고(v.bx·v.by), 내딛기·밀림 같은 몸짓만 그 위에 더함
          v.tiptoe = siegeOn(s) && sneaking(s, u); const mvd = this.runBase(v, home.x, home.y, s.charging ? 4 : cl ? 10 : 4.5, !!cl);
          v.c.x = Math.max(70, Math.min(1210, v.bx + v.ox));
          v.c.y = at.bench && !fight ? v.by : Math.max(190, Math.min(fight ? LANE_B.max + (v.dash ? 56 : 0) : 570, v.by + v.oy));
          v.walking = fight ? !!v.going && !(v.dash || v.hop) : !(v.drive || v.lunge || v.kick || v.cu || v.dash || v.hop) && (v.going || mvd > WALK_PX * (this.realDt || 0.016));
          if (!v.walking && !v.dash) clearGait(v);
          v._gen = true;
        }
        const peek = this.labelOpen('u' + u.uid);
        v.c.setScale((fight ? home.s : at.s) * v.z).setDepth((v.hlUntil ?? 0) > this.time.now ? 1487 : v.drive || v.z > 1.01 || this.time.now < (v.alphaUntil ?? 0) + 260 ? 960 : peek && fight ? 1700 : 100 + v.c.y + (v.dash ? 40 : 0) + ((v.frontUntil ?? 0) > this.time.now ? 60 : v.sumo ? 28 : 0));      // 힘을 겨루는 동안에는 우리 동물이 적의 팔에 가리지 않게 앞에
        this.applyLabel(v, peek);
      }
      groundPose(this,v,u);
      if (!v._gen) { v.vx = v.vy = 0; v.bx = v.c.x; v.by = v.c.y; } v._gen = false; v.onBench = !!at.bench;   // 다른 움직임(뛰어들기·끌기·걸어 돌아감) 뒤에는 그 자리에서 이어 달림
      if (!(s.phase === 'fight' && clashOfU(s, u.uid)) && (v.lean || v.c.angle) && !this.tweens.isTweening(v.c)) { v.lean = v.tilt = 0; v.c.setAngle(0); }   // 힘싸움이 끝나면 기울기를 꼭 되돌림
      { // 체력바 = 실제 체력(맞는 순간이 아직 안 온 변화는 빼고) + 잔상·회복·보호막 줄(#96) · 회복 순간 환해짐(#97)
        const fight = s.phase === 'fight', fr = this.clar ? this.clar.decorate(v, this.clar.frac('u' + u.uid, u), fight && !u.down && ((s.rb?.aegis?.[u.uid]?.until>s.time && s.rb.aegis[u.uid].size>0) || s.rb?.armor?.[u.uid]?.until>s.time || (u.shieldT ?? 0) > s.time || (s.allyBuffs ?? []).some((b) => b.stat === 'taken' && b.percent < 0)), this.realDt || 0.016) : u.hp / u.maxHp;
        v.bar.setScale(Math.max(0, fr), 1).setFillStyle((v.healFlash ?? 0) > this.time.now ? 0xe6fff0 : fr < 0.3 ? PAL.danger : fr < 0.6 ? 0xe6c14a : PAL.success);
        if (v.hpT) {
          const n=Math.max(0,Math.ceil((this.clar?.frac('u'+u.uid,u)??fr)*u.maxHp-1e-8));
          if (v.hpN!==n) { v.hpN=n; v.hpT.setText(n.toLocaleString('en-US')); }
          v.hpT.setVisible(fight && u.hp>0 && !u.down && !v.hidRest && !v.onBench && !this.finaleOn?.()).setY(v.bar.y-4);
        }
        this.aidStatus(v, u);
        // 머리 위 아이콘+남은 초(#96)는 차분한 전투가 꺼졌을 때만: 켜져 있으면 #97 그림 글자(⚔▲ 🛡▲ 💨)·보호막 방울이 같은 걸 보여 줌
        this.clar?.icons(v, fight && !u.down ? this.clar.unitStatus(u, s) : [], (v.gBg?.y ?? 55) + (v.uBg?.visible ? 9 : 5) + (v.name?.visible ? 16 : 0));   // 체력바 아래 상태 표시
      }
      v.gBar.setScale(Math.min(1, u.gauge ?? 0), 1).setVisible(s.phase === 'fight' && !v.oneBar);
      { // 필살기 게이지·⚡(2026-12-06)
        const on = s.phase === 'fight' && !u.down && hasUltG(u, this.D), need = on ? ultNeed(s, u, this.D) : 1, rdy = on && ultReady(s, u, this.D);
        v.uBg?.setVisible(on && !v.oneBar); v.uBar?.setVisible(on).setScale(on ? Math.min(1, (u.ultGauge ?? 0) / need) : 0, 1).setFillStyle(rdy ? 0xffe14d : 0xff9a2e);
        if (v.ultI) {
          const show = rdy && !this.finaleOn?.();
          v.ultI.setVisible(show);
          if (show) { const t0 = this.time.now; v.ultI.setText(u.ultGo ? '⚡!' : '⚡').setScale(u.ultGo ? 1.35 : 1 + 0.12 * Math.sin(t0 / 130)).setY(this.headY(v) - 46 - 4 * Math.abs(Math.sin(t0 / 260))); }
          if (v.ultP) { const P = show && u.ultPick ? ULT_JOB[this.D.ultimates?.species?.[u.ultPick]?.role] : null; v.ultP.setVisible(!!P); if (P && v.ultP.text !== P) v.ultP.setText(P); if (P) v.ultP.setPosition(u.ultGo ? 24 : 16, v.ultI.y - 3); }
          if (show && !v.ultTold) { v.ultTold = true; sfx('hold'); if (!GauntletScene.ultHinted) { GauntletScene.ultHinted = true; this.toast('⚡ 필살기 준비! 머리 위 ⚡ 동물을 톡 누르면 바로 써요 (안 누르면 잠시 뒤 저절로)', '#ffd23a'); } }
          if (!show) v.ultTold = false;
        }
      }
      const melee = u.stats.range <= 1;
      v.tag.setText(this.calm() && !(u.deepT > s.time && styleOf(u) !== 'ranged') && !u.suppressed ? (v.buffIcons ?? '') : u.resting ? `🤕부상${u.injured ? ' ' + u.injured : ''}` : u.wobbly && s.phase === 'fight' ? '🫠흐물' : (u.deepT ?? 0) > s.time && s.phase === 'fight' ? '⚠깊숙이' : u.suppressed && s.phase === 'fight' ? '⛓제압' : u.pinnedBy != null && s.phase === 'fight' ? '✋붙잡힘' : u.awake && s.phase === 'fight' ? '🔥각성' : s.star === u.uid ? '⭐주인공' : s.focus === u.uid && s.phase === 'fight' ? '🎯' : '');
      this.stunStars(v, s.phase === 'fight' && (u.stunLeft ?? 0) > 0.15 && !u.down && !v.dive, this.realDt || 0.016);
      const rgUi = s.phase === 'regroup' && !this.finaleOn();   // 마지막 적 슬로우모션 동안은 정비 글자(밥·체력·자세) 숨김
      { const mi = rgUi ? mealInfo(u, this.D) : null, NM = { teen: '성장기', adult: '성체' };
        const slime=rgUi && originalSlime(u) && slimePaths(s,this.D);
        const want = this.phone && this.pickFood && mi && !slime ? '🍖 '+mi.left+'개' : slime ? (slimeRoles[u.slimeRole]?.name ?? '진화 선택')+' '+Math.min(slime.wins,u.slimeGrow??0)+'/'+slime.wins : mi && this.pickFood ? `🍖 ${mi.left}개 → ${NM[mi.next]}` : '';   // 2026-12-05 겹침: 평소엔 짧게(아래 줄 동물의 ❤⚔ 글자와 안 겹치게), 먹이 고를 때만 길게
        if (v.meal.text !== want) v.meal.setText(want);
        v.xpb?.setVisible(!!mi && !this.pickFood && !slime); if (mi && !this.pickFood) v.xpb?.set(mi.pct, `${Math.floor(mi.pct * 100)}%`, { tank: 0x6fb8ff, deal: 0xff9a4a, aid: 0x6fe08a }[jobOf(styleOf(u))]);
        v.meal.setVisible(!!want).setScale(this.pickFood && want ? 1.25 + 0.08 * Math.sin(this.time.now / 150) : 1).setColor(this.pickFood ? '#ffe066' : '#ffc9a0'); }
      { const want = rgUi && !(s.duel && s.bench.includes(u)) ? (() => { const p = statLine(u, this.D); return `❤${Math.round(u.hp)}\n⚔${p.atk}${u.trained ? `\n🔨${u.trained}` : ''}${canReviveSkill(u) ? '\n✚부활' : ''}`; })() : ''; if (v.stat.text !== want) v.stat.setText(want); }
      { const tc = (s.tLevel ?? 2) > 0 ? tacticOf(u, gcfg(this.D)) : null; const ic = tc && !['hold', 'help', 'front'].includes(tc) ? TACTIC_LABEL[tc].split(' ')[0] : ''; if (v.tac.text !== ic) v.tac.setText(ic); v.tac.setVisible(!this.fightHud?.on || s.time < 1.6); }      // 화면을 비운 전투에서는 작전 표시도 처음에만
      v.stat.setVisible(!!v.stat.text && (!at.bench || benchN<=BENCH_ONE));   // 글자가 없으면 바탕만 남아 싸우는 동안 동물 옆에 검은 막대로 보였음(2026-12-28)
      // 쓰러짐(2026-11-27 "넘어지는 모션은?"): 바로 흐려지지 않고 털썩 쓰러지는 동작을 1초 보여 준 뒤 흐려짐
      if (u.down && v.downAt == null) { v.downAt = this.time.now; if (s.phase === 'fight') { this.fx.burst?.('puff', v.c.x, v.c.y + 34, 4, 0xc9b48a); this.say(v.c.x, v.c.y - 110, '털썩!', 0xff8a7a, { size: 16, hold: 420, pri: 0 }); } }
      if (!u.down) v.downAt = null;
      v.c.setAlpha(u.down ? (this.time.now - v.downAt < 1100 ? 1 : 0.35) : u.resting ? 0.5 : 1);
      // 살리지 못한 채(부상·쉬는 중) 교전에 들어가면 아예 안 보이게(2026-11-30 "투명한 채로 전투에 참가하더라"). 정비 때는 흐리게 보여 치료할 수 있음
      { const hide = u.resting && s.phase !== 'regroup'; if (hide && !v.hidRest) { v.hidRest = true; v.c.setVisible(false); } else if (!hide && v.hidRest) { v.hidRest = false; v.c.setVisible(true); } }   // 필살기 연출이 잠깐 숨기는 것과 겹치지 않게 바뀔 때만
      if (v.aura) {
        const st = s.phase === 'fight' ? u.stance : null, col = STANCE_COL[st] ?? 0xffffff;
        v.aura.setStrokeStyle(3, col, st ? 0.9 : 0).setAlpha(this.fightHud ? 0.55 : 1).setFillStyle(col, st ? 0.18 + 0.08 * Math.sin(this.time.now / 160) : 0);
        v.pref.setText(rgUi ? `${STANCE_NAME[u.prefStance] ?? '자동'}` : st ? STANCE_NAME[st] + (isHybrid(u) && dutyOf(u, st)?.side ? ' ' + JOB_ICON[dutyOf(u, st).side] : '') : '');
      }
      // 자세를 바꿀 수 없는 어린 동물도 대기석에서는 이름과 먹이 수치를 보여 준다.
      if (at.bench && rgUi) {
        const short=(u.legend?'★':'')+u.stats.name.replace(/^(어린|성장기|성체) /,'');
        const count=v.meal.text.split(' → ')[0].replace('🍖 ','🍖');
        const label=count ? short+' '+count : short;
        if (v.name.text!==label) v.name.setText(label);
        const width=benchN<=BENCH_ONE ? 100 : Math.min(100,416/(Math.ceil(benchN/2)-1)-4);
        if (v.xpb) { v.xpb.setY(61); if (benchN>BENCH_ONE) v.xpb.setVisible(false); }   // 체력 줄 바로 밑(칸 안), 두 줄로 좁을 때는 숨김
        v.name.setVisible(true).setY(benchN<=BENCH_ONE ? 82 : 57)
          .setScale(Math.min(1.45,width/v.name.width)/at.s);
        v.meal.setVisible(false);
        v.pref?.setAlpha(0);
      } else {
        const want = this.phone && rgUi ? (u.legend?'★':'')+u.stats.name.replace(/^(어린|성장기|성체) /,'') : `${u.legend ? '⭐' : ''}${u.companion ? '🤝' : ''}${hybridIcons(s, u.uid) ?? STYLE_ICON[styleOf(u)] ?? ''}${hitIcons(u, this.D)} ${u.stats.name}`;
        if (v.name.text !== want) v.name.setText(want);
        v.xpb?.setY(this.phone ? 92 : 87);
        if (this.phone && rgUi) {
          v.name.setScale(Math.min(1.8,120/v.name.width));
          v.stat.setVisible(false);
          if (!this.pickFood) v.meal.setVisible(false);
          else v.meal.setScale(Math.min(1.6,135/Math.max(1,v.meal.width))).setY(97);
        } else v.name.setScale(1);
      }
      if (held) for (const o of [v.name, v.stat, v.meal, v.xpb]) o?.setVisible(false);      // 자란 이름과 숫자도 장면이 끝난 뒤에
      if (v.rig) {
        const dazed = this.alert.pose(v, u), r = v.rig.inst, m = r.motion;
        if (v.sumo && (m !== v.sumo || !cl || s.phase !== 'fight')) { v.sumo = null; r.timeScale = 1; }   // 밀기 자세가 풀림(공격·힘싸움 끝)
        const busy = [...ATTACK_MOTIONS, 'buff', 'cheer', 'sig', 'skill', 'ult', 'hit', 'stagger', 'block', 'sweep', 'grab', 'fall', 'toss', 'leap', 'jab', 'dodge'].includes(m) && !r.finished && !v.sumo || idling(v, m, r);
        if (s.result === 'clear') { if (m !== 'victory' && r.anims.victory) r.play('victory', { loop: true }); }
        else if (u.down) { if (m !== 'down') r.play('down'); }
        else if (v.dive) { this.applyGait(v, false); }
        else if (v.drive && !v.drive.contact) { /* 타격 장까지 밀기 자세로 되돌리지 않음 */ }
        else if (cl && s.phase === 'fight' && !busy && !v.dash && !v.sortie && !s.charging && !((u.stunLeft ?? 0) > 0)) this.sumoPose(v, cl.push >= 0);   // 힘싸움: 스모처럼 밀기·버티기
        else if (((v.fillUntil ?? 0) > this.time.now || v.hop) && !busy) { /* 쉬지 않는 동작(fidget)·승리 점프가 잠깐 정함 */ }
        else if ((v.walking || v.dash || v.sortie || v.homeWalk) && (v.gait || r.anims.move) && !(['attack', 'attack2', 'skill', 'ult', 'hit', 'down', 'fall', 'toss'].includes(m) && !r.finished)) {   // 걷기·뛰기 그림의 진행만큼만 자리를 옮김
          if (!this.applyGait(v, false)) {
            const run = r.anims.run && s.phase === 'fight' && (v.dash || (v.pace ?? 0) > (m === 'run' ? .35 : .6)), want = run ? 'run' : 'move';
            if (m !== want) r.play(want, { loop: true }); r.timeScale = run ? RUN_RATE : s.phase === 'fight' ? .72 + .86 * (v.pace ?? 0) : v.homeWalk ? 0.9 : 1;
          }
        }
        else if (!busy && !v.walking && !v.dash && m !== 'idle') { clearGait(v); r.play('idle', { loop: true }); r.timeScale = 1; }
        if (s.phase !== 'fight' && !s.result && !u.down && !u.resting && !busy && !v.walking && !v.dash) this.restBit(v, dt);
        if (s.phase === 'fight' && !s.result && !u.down && !v.dive && !v.walking && !v.dash && !((u.stunLeft ?? 0) > 0) && !busy && !cl) this.fidget(v, 'u', dt, cl);
        // 피해는 규칙에서 먼저 깎이고 주먹은 조금 뒤에 닿음 → 맞는 동작은 닿을 때(hitReact). 공격 아닌 피해(지형·독·옆구리)는 0.26초 뒤 대신 움찔
        if (u.hp < v.lastHp - 0.5 && !u.down) v.pendHit ??= this.time.now;
        if (v.pendHit != null && this.time.now - v.pendHit > 260) { if ((v.hitAt ?? -999) < v.pendHit) this.hitReact(v); v.pendHit = null; }
        // 방향(2026-11-27 "공격하고 돌아와도 왼쪽을 보고 있는 오류", "적을 향해 방향 빨리 정하기"): 붙잡아 둔 방향 없이 매 프레임 정함
        //  돌아가는 중 = 가는 쪽 · 그 밖 = 맞붙은 적 → 방금 친 적 → 가장 가까운 적 쪽(24px 안쪽이면 그대로)
        const cover=v.dash?.guard && !v.dashBack ? v.dash.coverSide : 0;
        v.facing = v.exchange ? v.walkDir : v.sortie ? 1 : s.phase === 'fight' && (this.aimOf(v) || cover || this.wayFace(v) || this.eyeFace(v, u, cl) || v.teamFace) || this.faceOfUnit(v, u);
        r.setFacing(v.facing);
        if (u.stunLeft > 0 && !v.dive && r.flashLeft > 0) r.flashLeft = Math.max(0, r.flashLeft - dt);   // 기절로 멈춰 있어도 흰 번쩍은 끝나게
        footwork(v, v.tok, 30, this.freezeDt(v, this.realDt || 0), fight && !v.dive && !u.down && !(u.stunLeft > 0));
        applyStroke(v,v.tok,this.freezeDt(v,this.realDt || 0),fight && !u.down && !(u.stunLeft>0)); if (v.tilt) v.tok.angle += v.tilt;
        if (v.exchange) v.tok.y-=Math.sin(Math.PI*v.exchange.t/v.exchange.dur)**2*12;
        if (fight && !u.down) this.teamPlay.dance(v,v.tok);
        v.rig.view.update(u.stunLeft > 0 && !dazed && !v.dive && !tumbling(r) && !(v.alphaUntil && r.cur?.clip.alpha && !r.finished) ? 0 : this.freezeDt(v, dt));   // 이미 휘두른 큰 공격은 기절해도 끝까지(일어선 채 굳어 있으면 어색함)
      }
      v.lastHp = u.hp;
    }
    for (const [uid, v] of this.uViews) if (!live.has(uid)) { v.c.destroy(); this.uViews.delete(uid); }
    // 교전이 끝난 순간: 모두 제자리로 걸어가기 시작 / 다 돌아오면 승리 점프
    if (this.prevPhase === 'fight' && s.phase !== 'fight') for (const v of this.uViews.values()) { if (this.finaleOn()) { v.homeWalk = false; v.finY = v.c.y; } else { v.homeWalk = true; v.hop = null; } }
    if (s.phase === 'fight') { this.winPose = false; for (const v of this.uViews.values()) { v.homeWalk = false; v.hop = null; v.finCheer = false; } }
    this.prevPhase = s.phase;
    if (this.winPose && s.phase !== 'fight' && [...this.uViews.values()].every((v) => !v.homeWalk || v.dragging)) {
      this.winPose = false;
      [...this.uViews.values()].forEach((v, i) => this.time.delayedCall(i * 110, () => {
        if (!v.c.scene || v.dragging) return;
        if (v.finCheer) { v.finCheer = false; return; }   // 마무리 슬로우모션에서 이미 세리머니로 뛴 동물은 한 번만(두 번 뛰지 않게)
        v.hop = { t: 0, dur: 1.2 };
        const r = v.rig?.inst; if (r) { if (r.anims.leap && !r.dot?.alive) r.play('leap', { loop: true }); else r.play(r.anims.victory ? 'victory' : 'idle', { loop: true }); }
        this.fx.burst?.('star', v.c.x, v.c.y - 60, 3, 0xffe066);
        if (i === 0) sfx('respawn');
      }));
    }
    // 적
    const seen = new Set();
    for (const e of s.enemies) {
      if (e.hp <= 0 && !this.eViews.has(e.eid)) continue;
      seen.add(e.eid);
      let v = this.eViews.get(e.eid);
      if (!v) { v = this.makeEnemyView(e); this.eViews.set(e.eid, v); }
      v.eRef = e;
      let at = s.phase === 'fight' ? fightHome('e', e, s) : seatXY('e', e.seat ?? 1);
      const cl = clashOfE(s, e.eid);
      if (s.phase === 'fight' && e.hp > 0 && scrum.e.has(e.eid)) at = scrum.e.get(e.eid);
      this.stepOffsets(v, this.freezeDt(v, this.realDt || 0.016));
      if (s.phase === 'fight' && e.hp>0 && !e.boss) { at = this.teamPlay.home(v,at,true,!!cl,LANE_B,e.style,e.stunLeft); if (!cl && !(e.stunLeft > 0)) at = this.nearHome(v, at); }
      v.baseX = at.x; v.baseY = at.y;
      if (v.dive && (s.phase !== 'fight' || v.dying || e.hp <= 0 || !this.stepDive(v, at, (this.realDt || 0.016) * (this.slow > 0 ? 0.45 : 1)))) v.dive = null;
      if (v.dive) v.walking = false;
      else if (!v.dying && !v.away && !this.tweens.isTweening(v.c)) {
        const lift = e.flying ? -this.BF.flyLift : 0, fl = e.flying ? lift + Math.sin(this.time.now / 300 + e.eid) * 5 : 0; v.tiptoe = siegeOn(s) && sneaking(s, e);
        const ex = Math.max(70, Math.min(1210, at.x + v.ox)), ey = at.y + v.oy + fl;
        if (!this.stepSortie(v, ex, ey)) {
          this.runBase(v, at.x, at.y + lift, s.charging ? 4 : cl ? 10 : 4.5, !!cl);   // 순간이동 없이 달려서(2026-12-12)
          v.c.x = Math.max(70, Math.min(1210, v.bx + v.ox));
          v.c.y = v.by + v.oy + fl - lift;
          v.walking = !!v.going && !v.dash;
          if (!v.walking && !v.dash) clearGait(v);
          v._gen = true;
        }
      }
      groundPose(this,v,e);
      if (!v._gen) { v.vx = v.vy = 0; v.bx = v.c.x; v.by = v.c.y; } v._gen = false;
      const peekE = this.labelOpen('e' + e.eid);
      v.c.setScale((s.council && e.boss ? (e.councilIndex===0?.76:.56) : s.phase === 'fight' && !e.boss ? .84 : 1) * at.s * v.z * (v.look?.scale ?? 1) * (e.boss ? this.awe.sizeOf(v) : 1)).setDepth((v.hlUntil ?? 0) > this.time.now ? 1486 : v.z > 1.01 ? 960 : peekE && s.phase === 'fight' ? 1700 : 100 + v.c.y);
      if (!v.dying && e.hp > 0) this.applyLabel(v, peekE);
      if ((v.lean || v.c.angle) && !v.dying && !(s.phase === 'fight' && cl) && !this.tweens.isTweening(v.c)) { v.lean = v.tilt = 0; v.c.setAngle(0); }
      { const fr = this.clar ? this.clar.decorate(v, this.clar.frac('e' + e.eid, e), s.phase === 'fight' && e.hp > 0 && (e.shieldLeft > 0 || e.elite === 'shield'), this.realDt || 0.016) : e.hp / e.maxHp;
        v.bar.setScale(Math.max(0, fr), 1);
        if (v.hpT) { const n = Math.max(0, Math.ceil(fr * e.maxHp - 1e-8)); if (v.hpN !== n) { v.hpN = n; v.hpT.setText(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')); } v.hpT.setVisible(!v.dying && e.hp > 0).setY(v.bar.y - 4); }
        this.clar?.icons(v, s.phase === 'fight' && e.hp > 0 && !v.dying ? this.clar.enemyStatus(e, s) : [], (v.gBg?.y ?? 55) + 5 + (v.name?.visible ? 18 : 0)); }
      v.gBar.setScale(Math.min(1, e.gauge ?? 0), 1).setVisible(e.hp > 0 && !v.oneBar);
      v.tag.setText('');
      this.stunStars(v, this.state.phase === 'fight' && (e.stunLeft ?? 0) > 0.15 && e.hp > 0 && !v.dive, this.realDt || 0.016);   // 기절: 머리 위 별이 빙글빙글(2026-11-27)
      if (v.rig) {
        const dazed = this.alert.pose(v, e), r = v.rig.inst, m = r.motion;
        if (v.sumo && (m !== v.sumo || !cl || s.phase !== 'fight')) { v.sumo = null; r.timeScale = 1; }
        const eb = ([...ATTACK_MOTIONS, 'hit', 'stagger', 'skill', 'block', 'sweep', 'grab', 'fall', 'toss', 'leap', 'down', 'jab', 'dodge'].includes(m) && !r.finished && !v.sumo) || idling(v, m, r) || !!v.dive;
        const eSumo = !!cl && cl.eid === e.eid && s.phase === 'fight' && !eb && e.hp > 0 && !v.dash && !v.sortie && !s.charging && !((e.stunLeft ?? 0) > 0);
        if (eSumo) this.sumoPose(v, cl.push < 0);
        if (v.dive) this.applyGait(v, false);
        const efill = (v.fillUntil ?? 0) > this.time.now;
        if (!eb && !efill && !eSumo && e.hp > 0) {
          if ((v.walking || v.dash || v.sortie) && (v.gait || r.anims.move)) {
            if (!this.applyGait(v, false)) { const want = 'move'; if (m !== want) r.play(want, { loop: true }); r.timeScale = s.phase === 'fight' ? .72 + .86 * (v.pace ?? 0) : 1; }
          } else if (m !== 'idle') { clearGait(v); r.play('idle', { loop: true }); r.timeScale = 1; }
        }
        if (!eb && s.phase === 'fight' && !s.result && e.hp > 0 && !v.walking && !v.dash && !v.dying && !((e.stunLeft ?? 0) > 0) && !eSumo) this.fidget(v, 'e', dt, cl);
        if (e.hp < v.lastHp - 0.5 && e.hp > 0) v.pendHit ??= this.time.now;
        if (v.pendHit != null && this.time.now - v.pendHit > 260 && !((v.blowAt ?? 0) > this.time.now)) { if ((v.hitAt ?? -999) < v.pendHit && e.hp > 0) this.hitReact(v); v.pendHit = null; }
        // 도발로 되돌아가는 동안에는 추격 방향을 우선한다.
        if (this.state.phase !== 'fight' || v.walking || this.time.now > (v.turnedUntil ?? 0)) v.turned = false;
        v.facing = s.phase === 'fight' && (this.aimOf(v) || this.wayFace(v) || (v.dashBack && v.dash && !v.dash.backstep && !v.wind ? Math.sign(-(v.dash.dx || 1)) : 0) || this.eyeFace(v, e, cl) || (siegeOn(s) && (sieging(s, e) || sneaking(s, e)) ? (v.walking && v.walkDir > 0 ? 1 : -1) : v.teamFace)) || (v.turned ? 1 : -1);
        r.setFacing(enemyFaceRig(v.rig, v.rig.faceId ?? e.id, v.facing > 0));
        if (e.stunLeft > 0 && !v.dive && r.flashLeft > 0) r.flashLeft = Math.max(0, r.flashLeft - dt);   // 기절로 멈춰 있어도 흰 번쩍은 끝나게
        footwork(v, v.holder, 34, this.freezeDt(v, this.realDt || 0), s.phase === 'fight' && !v.dive && !v.dying && !e.flying && !(e.stunLeft > 0));
        applyStroke(v,v.holder,this.freezeDt(v,this.realDt || 0),s.phase==='fight' && !v.dying && !(e.stunLeft>0)); if (v.tilt && !v.dying) v.holder.angle += v.tilt;
        if (s.bossWarn?.eid===e.eid && !v.dying && !drawnBoss(r)) {
          const p=Phaser.Math.Clamp(1-(s.bossWarn.at-s.time)/gcfg(this.D).bossSkill.warn,0,1);
          const lean=Math.sin(Math.PI*p)*p;
          v.holder.angle-=v.facing*lean*16;
          v.holder.x-=v.facing*lean*17;
          v.holder.y+=lean*12;
        }
        v.rig.view.update(e.stunLeft > 0 && !dazed && e.hp > 0 && !v.dying && !v.dive && !tumbling(r) && !(r.motion === 'bm_stagger' && !r.finished) ? 0 : this.freezeDt(v, dt * this.finaleK()));   // 기절한 채 쓰러지면 쓰러짐 그림은 움직여야 함
      }
      v.lastHp = e.hp;
      if (e.hp <= 0 && !v.dying && !((v.holdDeath ?? 0) > this.time.now)) this.enemyDeath(v, e);
    }
    // 교전이 이기며 끝나면 규칙은 적 목록을 바로 비움 → 마지막 적(들)이 그림 없이 사라졌음. 마무리 슬로우모션 중이면 쓰러지는 연출로
    //  보스가 쓰러져 흩어지는 졸개(raidMinionFlee)는 쓰러지지 않고 오른쪽으로 달아남
    for (const [eid, v] of this.eViews) if (!seen.has(eid) && !v.dying && !((v.holdDeath ?? 0) > this.time.now)) {
      if (this.finaleOn() && v.eRef && v.c.scene) { if (this.fleeIds?.has(eid)) this.enemyFlee(v); else this.enemyDeath(v, v.eRef); }
      else { v.c.destroy(); this.eViews.delete(eid); }
    }
    // 규칙 목록에서 빠진 채 쓰러지는/달아나는 적도 그림 움직임은 계속(안 돌리면 쓰러짐 첫 장에서 멈춰 선 채로 보였음)
    for (const [eid, v] of this.eViews) if (!seen.has(eid) && v.dying && v.c.scene && v.rig) v.rig.view.update(dt * this.finaleK());
  }

  /** 힘싸움 투닥 구름 켜짐(그림이 다 불러와졌을 때만) */
  /** 힘싸움 자세(2026-12-13 스모처럼): 이기는 쪽은 밀기 동작을 천천히(조금씩 걸어 밀어냄), 밀리는 쪽은 버틴 자세로 멈춤(발에서 흙먼지).
   *  밀기 그림(push)이 없는 그림은 — 이기는 쪽 느린 걸음, 밀리는 쪽 막아서기 자세 */
  sumoPose(v, winning) {
    const r = v.rig?.inst; if (!r) return;
    const name = r.anims.push ? 'push' : winning ? (r.anims.move ? 'move' : 'idle') : (r.anims.block ? 'block' : 'idle');
    if (r.motion !== name) r.play(name, { loop: true });
    v.sumo = name;
    if (name === 'idle') { r.timeScale = 1; return; }
    if (r.dot?.alive) { r.timeScale = winning ? 0.95 : 0.4; return; }      // 살아 있는 도트: 이기는 쪽은 발을 구르며, 밀리는 쪽은 부들부들 버팀
    r.timeScale = winning ? (name === 'push' ? 0.6 : 0.45) : 0;
    if (!winning && r.cur?.dur != null) r.cur.t = r.cur.dur * (name === 'push' ? 0.4 : 0.5);   // 버틴 장에서 멈춤
  }
  get brawlOn() { return false; }   // 2026-12-13 "힘싸움 먼지 없애고": 투닥 구름 끔 — 밀리는 쪽 발에서만 흙먼지
  /** 힘싸움 꾹 누르기(돕기)를 쓰는가 — 2026-12-13 끔 */
  get holdOn() { return gcfg(this.D).clashHold?.on !== false; }

  /** 힘싸움 투닥 구름(2026-12-02 "구름을 투명도를 줘서 캐릭터는 보이게" → 시안 3 앞뒤 나뉜 구름):
   *  큰 구름은 맞댄 둘 뒤(깊이 사이), 발밑 작은 조각 3개만 앞. 별·땀방울·바람선이 구름 위로 튐. 구름은 숨 쉬듯 부풀고 미는 쪽으로 같이 밀림 */
  drawBrawl(c, v, ev, seen, ctx = { n: 1 }) {
    const B = (this.brawls ??= new Map());
    let b = B.get(c.uid);
    if (!b) {
      const img = (k, d) => { this.textures.get('brawl-' + k).setFilter(Phaser.Textures.FilterMode.NEAREST); return this.add.image(0, 0, 'brawl-' + k).setScale(BRAWL_DOT).setDepth(d); };
      b = { back: img('back', 100).setOrigin(0.5, 1), puffs: [img('puff-a', 100), img('puff-b', 100), img('puff-a', 100).setFlipX(true)],
        stars: [img('star-0', 1300), img('star-1', 1300), img('star-3', 1300)], drop: img('drop', 1300), streak: img('streak', 1300), born: this.time.now };
      b.all = [b.back, ...b.puffs, ...b.stars, b.drop, b.streak];
      B.set(c.uid, b);
    }
    seen?.add(c.uid);
    // 여러 라인이 한꺼번에 맞붙으면: 구름은 한 칸 2px로 작게(적 도트 굵기와 같음) · 앞 조각은 맨 앞 쌍만 셋, 나머지는 하나 ·
    //  별·땀·바람선은 가장 팽팽한 한 쌍에만(3쌍이 다 튀면 하얀 벽 + 반짝이 범벅이 됨) · 뒤 라인 구름은 살짝 옅게
    const many = (ctx.n ?? 1) >= 2, isFront = !many || ctx.front === c.uid, isFocus = !many || ctx.focus === c.uid;
    const want = many ? 2 : BRAWL_DOT; b.dot = Math.abs((b.dot ?? want) - want) < 0.05 ? want : b.dot + (want - b.dot) * 0.15;   // 쌍 수가 바뀌면 부드럽게 커졌다 작아짐
    const dot = b.dot;
    const t = (this.time.now - b.born) / 1000, grow = Math.min(1, t / 0.25);   // 처음 0.25초 동안 펑 하고 커짐
    const lx = Math.min(v.c.x, ev.c.x), rx = Math.max(v.c.x, ev.c.x), mx = (lx + rx) / 2 + (c.push ?? 0) * 8;
    const feet = Math.max(v.c.y, ev.c.y) + 42, dL = Math.min(v.c.depth, ev.c.depth), dH = Math.max(v.c.depth, ev.c.depth);
    const k = dot * grow, br = Math.sin(t * 9 + c.uid) * 0.05, sp = dot / BRAWL_DOT;   // sp: 자리 간격도 같이 줄임
    b.back.setPosition(mx, feet).setScale(k * (1 + br), k * (1 - br)).setFlipX(Math.floor(t * 4.5 + c.uid) % 2 === 1).setDepth(dL - 0.5).setAlpha(isFront ? 1 : 0.85);
    [[-58, -6], [-4, 2], [58, 9]].forEach(([dx, dy], j) => {
      const on = isFront || j === 1, q = 1 + 0.12 * Math.sin(t * 11 + j);
      b.puffs[j].setVisible(on).setPosition(mx + dx * sp, feet + dy * sp).setScale(k * q).setAlpha(0.9).setDepth(dH + 0.5);
    });
    [[-34, -110, 0], [10, -124, 2.1], [-60, -88, 4.2]].forEach(([dx, dy, ph], j) => {
      const f = (t * 1.6 + ph / 6.28) % 1, on = isFocus && f < 0.75 && grow >= 1 && (!many || j < 2);
      b.stars[j].setVisible(on).setScale(dot).setPosition(mx + (dx - f * 6 * (j - 1)) * sp, feet + (dy - f * 12) * sp).setAlpha(1 - f * 0.5);
    });
    { const f = (t * 1.3) % 1, sweat = !many || ctx.losing === c.uid;   // 여럿일 땐 가장 밀리는 우리 쪽 하나에만 땀
      b.drop.setVisible(sweat && f < 0.6 && grow >= 1).setScale(dot).setPosition(v.c.x - 8 - f * 10, v.c.y - 42 - f * 10); }
    { const pusher = (c.push ?? 0) >= 0 ? v : ev, sx = pusher === v ? -1 : 1;   // 미는 쪽 등 뒤 바람선(여럿일 땐 확실히 미는 쌍만)
      const on = (!many || Math.abs(c.push ?? 0) > 0.3) && Math.floor(t * 3) % 2 === 0 && grow >= 1;
      b.streak.setVisible(on).setScale(dot).setPosition(pusher.c.x + sx * 52, pusher.c.y - 14).setFlipX(sx > 0); }
  }

  /** 힘겨루기 줄: 맞댄 두 동물 위에 금색(우리)·보라(적) 막대, 가운데 표시가 밀리는 쪽으로 움직임 */
  drawClashes() {
    const g = (this.clashG ??= this.add.graphics().setDepth(1400));
    g.clear();
    const s = this.state;
    this.clashBars = []; this.cheerNow = null; this.ultBtns = [];
    this.clashTexts ??= new Map();
    const seen = new Set();
    const calmFocus = (s.clashes ?? []).reduce((a, b) => (!a || Math.abs(b.push) > Math.abs(a.push) ? b : a), null);
    const P = { ...CLASH_PANEL, ...(this.BF.clashPanel ?? {}) }; { const q = this.roleActs?.frame.foeRect; if (q) P.y0 = Math.max(P.y0, q.y1 + P.h / 2 + 8); }      // 힘싸움 막대 판(화면 오른쪽 가장자리) 자리·크기. 역할 박자에서는 적 체력 창 아래로
    // 막대 줄: 우리 브루저마다 교전 안에서 자리를 고정(2026-11-29 "힘싸움 게이지가 없어지거나 바뀜").
    //  처음 붙은 순서(같은 때면 라인 위→아래)로 빈 줄을 받고, 힘싸움이 끝나도 잠깐(결과 글씨와 함께) 남았다가 비움 → 다른 막대가 자리를 옮기지 않음
    const slots = (this.clashSlots ??= new Map());   // uid → { row, k, eid, until(끝나고 남는 시각) }
    const live = new Set((s.clashes ?? []).map((c) => c.uid));
    if (s.phase === 'fight') {
      for (const c of [...(s.clashes ?? [])].sort((a, b) => (laneOf(s.field.find((x) => x.uid === a.uid)?.seat ?? 1) - laneOf(s.field.find((x) => x.uid === b.uid)?.seat ?? 1)) || a.uid - b.uid)) {
        const sl = slots.get(c.uid);
        if (sl) { sl.until = null; sl.eid = c.eid; continue; }
        const used = new Set([...slots.values()].map((x) => x.row)); let row = 0; while (used.has(row)) row++;
        slots.set(c.uid, { row, k: 0.5, eid: c.eid, until: null });
      }
      for (const [uid, sl] of slots) if (!live.has(uid)) {
        if (sl.until == null) {   // 방금 끝남: 왜 끝났는지 한 마디
          const u = s.field.find((x) => x.uid === uid), e = s.enemies.find((x) => x.eid === sl.eid);
          sl.msg = !u || u.down ? '쓰러짐…' : !e || e.hp <= 0 ? '이겼다!' : (e.awayLeft ?? 0) > 0 ? '날려 보냄!' : '물러남';
          sl.until = this.time.now + (sl.msg === '날려 보냄!' ? 2600 : 1300);   // 날아간 적이 돌아와 다시 붙으면 같은 줄로 이어짐
        } else if (this.time.now > sl.until) slots.delete(uid);
      }
    } else slots.clear();
    const rowOf = new Map([...slots].map(([uid, sl]) => [uid, sl.row]));
    let worst = null;
    // 투닥 구름 여럿(2026-12-02 "3라인 전부 일어날 때도 생각해서"): 몇 쌍인지 · 맨 앞(화면 아래) 쌍 · 가장 팽팽한 쌍
    const brawlCtx = (() => {
      const cl = (s.clashes ?? []).filter((c) => this.uViews.get(c.uid) && this.eViews.get(c.eid));
      const yOf = (c) => Math.max(this.uViews.get(c.uid).c.y, this.eViews.get(c.eid).c.y);
      const lose = cl.reduce((a, b) => (!a || b.push < a.push ? b : a), null);
      return { n: cl.length, front: cl.reduce((a, b) => (!a || yOf(b) > yOf(a) ? b : a), null)?.uid, focus: calmFocus?.uid ?? cl[0]?.uid, losing: lose && lose.push < -0.2 ? lose.uid : null };
    })();
    if (s.phase === 'fight') for (const c of s.clashes ?? []) {
      const u = s.field.find((x) => x.uid === c.uid);
      if (!u) continue;
      const v = this.uViews.get(c.uid), ev = this.eViews.get(c.eid);
      if (!v || !ev) continue;
      if (s.charging || v.sortie || ev.sortie) continue;   // 문에서 뛰어나와 맞부딪히기 전에는 힘싸움 구름·자세 없음
      // 힘겨루기 자세: 서로 이마를 맞대고 앞으로 기울임(미는 쪽이 더 숙임) + 맞닿은 곳 불꽃·발밑 흙먼지
      if (v.drive?.pose) this.leanTo(v, v.lean = v.drive.pose.lean);
      else if (!v.dying && !v.dash && !v.dive) { v.lean = (v.rig?.inst.anims.push ? 2 : 8) + Math.max(0, c.push) * (v.rig?.inst.anims.push ? 3 : 6) + Math.sin(this.time.now / 90 + c.uid) * 1.5; this.leanTo(v, v.lean); }
      if (!ev.dying && !ev.dash && !ev.dive) { ev.lean = -(8 + Math.max(0, -c.push) * 6) + Math.sin(this.time.now / 95 + c.eid) * 1.5; this.leanTo(ev, ev.lean); }
      if (v.drive) c.fxT = .12; // 떨어져서 치는 동안 힘겨루기 불꽃만 끔
      c.fxT = (c.fxT ?? 0) - (this.realDt || 0.016);
      const C = this.calm(), focus = C && c === calmFocus;   // 차분한 전투: 가장 팽팽하거나 곧 끝날 한 쌍만 진하게
      if (C && !focus && c.fxT <= 0) { c.fxT = 0.6 + Math.random() * 0.4; this.fx.burst?.('spark', (v.c.x + ev.c.x) / 2, (v.c.y + ev.c.y) / 2 - 30, 2, 0xffffff); }
      else if (c.fxT <= 0) {
        // 힘싸움 이펙트(2026-11-27 "개체 사이에 스파크나 흙먼지, 너무 가리지 않게"): 맞닿은 곳에 작은 도트 불꽃, 밀리는 쪽 발뒤꿈치에 낮은 흙먼지
        c.fxT = 0.2 + Math.random() * 0.14; c.n = (c.n ?? 0) + 1;
        const mx = (v.c.x + ev.c.x) / 2 + (Math.random() - 0.5) * 8, my = (v.c.y + ev.c.y) / 2 - 30 + (Math.random() - 0.5) * 18;
        const col = c.push > 0.15 ? 0xffe9a0 : c.push < -0.15 ? 0xe0c8ff : 0xffffff;
        if (this.brawlOn) { if (c.n % 3 === 0) this.fx.burst?.('spark', mx, my, 3, col); }   // 투닥 구름이 있으면 불꽃만 가끔(흙먼지는 구름이 대신)
        else {
        if (c.n % 3 === 0) this.fx.pfx?.('hit-spark', mx, my, { scale: 0.24, alpha: 0.9, depth: 1300, cap: 24, tint: col, flip: Math.random() < 0.5, fps: 40 });
        else this.fx.burst?.('spark', mx, my, 4, col);
        const back = c.push > 0 ? ev : v, sx = back === ev ? 1 : -1;   // 밀리는 쪽(동점이면 번갈아)
        const who = Math.abs(c.push) < 0.15 ? (c.n % 2 ? ev : v) : back, wx = who === ev ? 1 : -1;
        if (c.n % 2 === 0) this.fx.pfx?.('poof', who.c.x + wx * 30, who.c.y + 42, { scale: 0.24, alpha: 0.55, depth: 99 + who.c.y, cap: 24, tint: 0xc9a77a, flip: wx < 0, fps: 48 });
        else this.fx.burst?.('puff', who.c.x + sx * 26, who.c.y + 38, 2, 0xc9b48a);
        }
      }
      if (this.brawlOn) this.drawBrawl(c, v, ev, seen, brawlCtx);
      // 힘싸움 막대: 금색 = 우리, 보라 = 적(합쳐서 100%). 누르면 응원(영차!)
      // 막대 자리(2026-11-29 선생님 "게이지 누르다 보면 손으로 화면을 가림 → 화면 옆에, 손가락 모양으로 가리켜서"): 화면 오른쪽 가장자리 세로 줄로 모음.
      //  가운데 싸움판은 손에 안 가림. 자리는 라인·번호 순으로 고정(끝나는 교전이 있어도 줄이 덜 흔들리게). 손가락(👉)이 가장 밀리는 막대를 가리킴
      const n = rowOf.get(c.uid) ?? 0, x = P.cx, y = P.y0 + n * P.gap, w = P.barW;
      const k = (c.push + 1) / 2, kp = Math.round(k * 100), pulse = 0.5 + 0.5 * Math.sin(this.time.now / 140), slim = !!this.fightHud?.on;      // slim = 전선 막대가 대신 보여 주므로 판은 안 그림
      { const sl = slots.get(c.uid); if (sl) sl.k = k; }
      if (!slim) {
      drawBubble(g, x - P.w / 2, y - P.h / 2, P.w, P.h, PAL.s1, PAL.gold, 0.45 + 0.4 * pulse);   // UI 2차: 공용 말풍선·판 모양
      g.fillStyle(PAL.ink, 1).fillRoundedRect(x - w / 2 - 2, y - 7, w + 4, 20, 7);
      g.fillStyle(PAL.gold, 1).fillRoundedRect(x - w / 2, y - 5, Math.max(2, w * k), 16, 6);
      g.fillStyle(0x9b6cf0, 1).fillRoundedRect(x - w / 2 + w * k, y - 5, Math.max(2, w * (1 - k)), 16, 6);
      g.fillStyle(0xffffff, 1).fillTriangle(x - w / 2 + w * k - 7, y - 15, x - w / 2 + w * k + 7, y - 15, x - w / 2 + w * k, y - 5);
      }
      // 시선 끌기: 맞댄 둘 발밑에 빛 고리
      if (!C || (focus && Math.abs(c.push) > 0.55) || this.time.now - (this.cheerFxAt ?? -1e9) < 1200) {   // 차분한 전투: 곧 이길·질 때와 응원 직후만
        g.lineStyle(BORDER.outline, PAL.gold, 0.35 + 0.3 * pulse).strokeEllipse(v.c.x, v.c.y + 34, 92, 24);
        g.lineStyle(BORDER.outline, 0xb388ff, 0.35 + 0.3 * pulse).strokeEllipse(ev.c.x, ev.c.y + 34, 92, 24);
      }
      if (!slim) this.clashBars.push({ uid: c.uid, x, y, hw: P.w / 2 + 4, hh: P.h / 2 + 4, u: v, e: ev, share: kp });   // 왼쪽 손가락 자리까지 눌러도 됨
      seen.add(c.uid);
      let t = this.clashTexts.get(c.uid);
      if (!t) { t = { n: this.add.text(0, 0, '', style(13, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1401), p: this.add.text(0, 0, '', style(14, '#ffffff', { stroke: '#000', strokeThickness: 4, backgroundColor: '#3a2a6acc', padding: { x: 5, y: 1 } })).setOrigin(0.5).setDepth(1401), l: this.add.text(0, 0, '', style(15, '#ffd84d', { stroke: '#000', strokeThickness: 3 })).setOrigin(0, 0.5).setDepth(1401), r: this.add.text(0, 0, '', style(15, '#d6c2ff', { stroke: '#000', strokeThickness: 3 })).setOrigin(1, 0.5).setDepth(1401), m: this.add.text(0, 0, '', style(12, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(1401) }; this.clashTexts.set(c.uid, t); }
      const left = this.holdOn ? Math.max(0, s.holdLeft ?? 0) : 0, on = left > 0, held = this.holding?.has(c.uid);
      // 발밑 💪 단추(2026-12-12 "힘싸움 누르는 버튼을 모바일을 위해서 힘싸움 아래 바닥에"): 맞붙은 둘 바로 아래 땅에 큼직하게 — 누르고 있으면 그 힘싸움을 밂
      { const held0 = this.holding?.has(c.uid), left0 = this.holdOn ? Math.max(0, s.holdLeft ?? 0) : 0;
        const px = (v.c.x + ev.c.x) / 2, py = Math.min(LANE_B.max + 64, Math.max(v.c.y, ev.c.y) + 66), PW = 128, PH = 44;
        if (left0 > 0) {
          g.fillStyle(0x000000, 0.28).fillEllipse(px, py + 14, PW + 10, 22);   // 땅에 닿은 그림자
          g.fillStyle(held0 ? PAL.gold : 0x2a1c3a, held0 ? 0.95 : 0.82).fillRoundedRect(px - PW / 2, py - PH / 2 + (held0 ? 3 : 0), PW, PH, 18);
          g.lineStyle(BORDER.outline, held0 ? 0xffffff : PAL.gold, held0 ? 1 : 0.55 + 0.4 * pulse).strokeRoundedRect(px - PW / 2, py - PH / 2 + (held0 ? 3 : 0), PW, PH, 18);
        }
        t.pad ??= this.add.text(0, 0, '', style(17, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1402);
        t.pad.setVisible(left0 > 0).setPosition(px, py + (held0 ? 3 : 0)).setText(held0 ? '💪 영차!' : '💪 꾹 누르기').setColor(held0 ? '#3a2408' : '#ffe9a8');
        if (left0 > 0) this.clashBars.push({ uid: c.uid, x: px, y: py, hw: PW / 2 + 10, hh: PH / 2 + 10, pad: true }); }
      // 양쪽 몫의 합은 늘 100%(왼쪽 우리 · 오른쪽 적)
      t.title ??= this.add.text(0, 0, '힘싸움', style(14, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(1401);
      t.title.setPosition(x, y - 21);
      t.l.setPosition(x - w / 2, y - 21).setText(`${kp}%`); t.r.setPosition(x + w / 2, y - 21).setText(`${100 - kp}%`);
      // 막대가 둘 이상이면 번호표(막대 ↔ 맞붙은 둘 위)로 짝을 알아보게
      const many = rowOf.size > 1; t.n.setVisible(many).setPosition(x - w / 2 - 14, y + 1).setText(`${n + 1}`); t.p.setVisible(many).setPosition((v.c.x + ev.c.x) / 2, Math.min(v.c.y, ev.c.y) - 58).setText(`${n + 1}`);
      // 누르고 있기(2026-12-05): 누르는 동안 판이 금빛으로 차오르고, 아래 줄은 이번 교전에 남은 힘
      { const ty = y + 24, H = 12, pool = gcfg(this.D).clashHold?.pool ?? 6;
        if (slim) { /* 판이 없으면 남은 힘 줄도 없음 */ } else {
        if (held) { g.fillStyle(PAL.gold, 0.22 + 0.1 * pulse).fillRoundedRect(x - P.w / 2, y - P.h / 2, P.w, P.h, 10); g.lineStyle(BORDER.outline, 0xffffff, 0.95).strokeRoundedRect(x - P.w / 2 - 3, y - P.h / 2 - 3, P.w + 6, P.h + 6, 14); }
        g.fillStyle(PAL.ink, 1).fillRoundedRect(x - w / 2 - 2, ty - H / 2 - 2, w + 4, H + 4, 6);
        g.fillStyle(0x7dff9a, on ? 0.9 : 0.2).fillRoundedRect(x - w / 2, ty - H / 2, Math.max(2, w * Math.min(1, left / pool)), H, 4); } }
      // 필살기 단추(막대 왼쪽 동그라미): 둘레가 차오르고, 다 차면 빛나며 '필살!'
      { const k2 = Math.min(1, c.ult ?? 0), full = k2 >= 1, bx = slim ? 1232 : x - P.w / 2 - 40, by = slim ? 250 + n * 88 : y + 4, R = slim ? (full ? 34 : 22) : 30;      // 화면을 비운 전투: 오른쪽 가장자리에 작게 차오르다가 다 차면 커짐
        g.fillStyle(full ? 0x3a1a08 : PAL.shade, 0.92).fillCircle(bx, by, R);
        g.lineStyle(6, PAL.s1, 1).strokeCircle(bx, by, R - 3);
        g.lineStyle(6, PAL.warning, 1).beginPath(); g.arc(bx, by, R - 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k2); g.strokePath();
        if (full) { g.lineStyle(BORDER.outline, 0xfff3b0, 0.5 + 0.5 * pulse).strokeCircle(bx, by, R + 4 + 4 * pulse); g.fillStyle(PAL.warning, 0.25 + 0.25 * pulse).fillCircle(bx, by, R - 6); }
        t.ub ??= this.add.text(0, 0, '', style(15, '#ffffff', { stroke: '#000', strokeThickness: 4, align: 'center' })).setOrigin(0.5).setDepth(1402);
        t.un ??= this.add.text(0, 0, '', style(12, '#ffd9a8', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5, 0).setDepth(1402);
        t.un.setPosition(bx, by + R + 3).setText(full ? clashUltName(u) : '').setVisible(full);
        t.ub.setPosition(bx, by).setText(full ? '⚡\n필살!' : '⚡').setFontSize(full ? 15 : 22).setScale(full ? 1 + 0.08 * pulse : 1).setAlpha(full ? 1 : 0.55 + 0.45 * k2);
        this.ultBtns.push({ uid: c.uid, x: bx, y: by, r: R });
        if (full && !c.ultTold) { c.ultTold = true; sfx('hold'); this.fx.ring?.(bx, by, 0xff7a2e, 1.4, 360); if (!this.ultIntro) { this.ultIntro = true; const tip = `⚡ 힘싸움 필살기 준비! ${slim ? '오른쪽 끝' : '막대 왼쪽'} 동그라미를 톡 (안 누르면 4초 뒤 저절로)`; if (this.mid?.guide) this.mid.guide(tip); else this.toast(tip, '#ffb84d'); } }
        if (!full) c.ultTold = false; }
      t.m.setPosition(x, y + 42).setText(held ? '영차영차!' : on ? (this.sys?.game?.device?.os?.desktop ? '누르고 있기 · 스페이스바' : '꾹 누르고 있기!') : (c.push > 0.3 ? '우리가 민다!' : c.push < -0.3 ? '밀린다…' : '팽팽!')).setAlpha(0.8 + 0.2 * pulse).setFontSize(14);
      if (slim) for (const o of [t.title, t.l, t.r, t.m, t.n, t.p]) o.setVisible(false);
      if (on && (!worst || c.push < worst.c.push)) worst = { c, y };
      // 결정타 순간(2026-11-30): 거의 다 밀었을 때 "마지막 한 번!" — 누르면 바로 날려 보냄
      { const finAt = gcfg(this.D).finisher?.at;
        if (finAt != null && on && c.push >= finAt) {
          t.m.setText('💥 마지막! 꾹').setFontSize(17);
          g.lineStyle(5, 0xff5a3c, 0.55 + 0.45 * pulse).strokeRoundedRect(x - P.w / 2 - 3, y - P.h / 2 - 3, P.w + 6, P.h + 6, 12);
          if (!c.finTold) { c.finTold = true; this.slow = Math.max(this.slow ?? 0, 0.4); sfx('hold'); this.floatAt(x - 30, y - 62, '마지막 한 번!', '#fff3b0', 26); this.fx.ring?.(x, y, 0xff8a5a, 1.8, 420); }
        } else if (finAt != null && c.push < finAt - 0.15) c.finTold = false; }
      // 뻘한 표정(2026-11-30): 밀리는 쪽은 땀 뻘뻘·울상, 미는 쪽은 콧김
      { t.eu ??= this.add.text(0, 0, '', style(26)).setOrigin(0.5).setDepth(1399); t.ee ??= this.add.text(0, 0, '', style(26)).setOrigin(0.5).setDepth(1399);
        const face = (p) => (p < -0.7 ? '😖' : p < -0.35 ? '💦' : p > 0.35 ? '😤' : '');
        const wob = Math.sin(this.time.now / 70 + c.uid) * 3;
        t.eu.setVisible(!slim); t.ee.setVisible(!slim);      // 화면을 비운 전투에서는 표정 그림 글자 없이 동물 얼굴로
        t.eu.setText(face(c.push)).setPosition(v.c.x - 34 + (c.push < -0.35 ? wob : 0), (this.big > 1 ? v.c.y + this.headY(v) * v.c.scaleY - 8 : v.c.y - 96) + (c.push > 0.35 ? wob : 0));
        t.ee.setText(face(-c.push)).setPosition(ev.c.x + 34 + (c.push > 0.35 ? wob : 0), ev.c.y - 96 + (c.push < -0.35 ? wob : 0)); }
    }
    // 끝난 막대: 자리를 지키며 흐리게 + 결과 한 마디(1.3초)
    if (!this.fightHud?.on) for (const [uid, sl] of slots) {
      if (sl.until == null) continue;
      const x = P.cx, y = P.y0 + sl.row * P.gap, w = P.barW, a = Math.max(0, Math.min(1, (sl.until - this.time.now) / 500));
      g.fillStyle(PAL.shade, 0.5 * a).fillRoundedRect(x - P.w / 2, y - P.h / 2, P.w, P.h, 10);
      g.fillStyle(PAL.gold, 0.45 * a).fillRoundedRect(x - w / 2, y - 5, Math.max(2, w * sl.k), 16, 6);
      g.fillStyle(0x9b6cf0, 0.45 * a).fillRoundedRect(x - w / 2 + w * sl.k, y - 5, Math.max(2, w * (1 - sl.k)), 16, 6);
      let gt = (this.clashGhostT ??= new Map()).get(uid);
      if (!gt) { gt = this.add.text(0, 0, '', style(14, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1401); this.clashGhostT.set(uid, gt); }
      gt.setPosition(x, y + 24).setText(sl.msg).setColor(sl.msg === '이겼다!' || sl.msg === '날려 보냄!' ? '#ffd84d' : '#ff9f9f').setAlpha(a);
    }
    for (const [uid, gt] of this.clashGhostT ?? []) if (!slots.get(uid) || slots.get(uid).until == null) { gt.destroy(); this.clashGhostT.delete(uid); }
    // 손가락: 가장 밀리는 막대 왼쪽에서 콕콕(가리키는 모양). 응원을 다 썼거나 막대가 없으면 숨김
    { if (!this.clashFinger?.scene) this.clashFinger = this.add.text(0, 0, '👉', style(38)).setOrigin(1, 0.5).setDepth(1402);
      const f = this.clashFinger;
      // '지금!': 바늘이 금빛에 들어온 막대 왼쪽에 크게(어? 하고 누르게). 아니면 가장 밀리는 막대를 손가락이 가리킴
      if (!this.cheerNowT?.scene) this.cheerNowT = this.add.text(0, 0, '지금! 톡', style(24, '#0d1222', { backgroundColor: '#ffe066', padding: { x: 8, y: 3 } })).setOrigin(1, 0.5).setDepth(1403);
      const N = null;
      this.cheerNowT.setVisible(!!N); if (N) this.cheerNowT.setPosition(P.cx - P.w / 2 - 10, N.y + 24).setScale(1 + 0.08 * Math.sin(this.time.now / 60));
      if (N) f.setVisible(false);
      else if (worst) { const bob = Math.abs(Math.sin(this.time.now / 170)) * 11; f.setVisible(!this.holding?.size).setPosition(P.cx - P.w / 2 - 74 - bob, worst.y + 2); } else f.setVisible(false); }
    for (const [uid, b] of this.brawls ?? []) if (!seen.has(uid)) { b.all.forEach((o) => o.destroy()); this.brawls.delete(uid); }
    for (const [uid, t] of this.clashTexts) if (!seen.has(uid)) { t.title?.destroy(); t.n.destroy(); t.p.destroy(); t.l.destroy(); t.r.destroy(); t.m.destroy(); t.eu?.destroy(); t.ee?.destroy(); t.ub?.destroy(); t.un?.destroy(); t.pad?.destroy(); this.clashTexts.delete(uid); }
  }

  enemyDeath(v, e) {
    v.dying = true; this.alert.shock(v, true);
    v.gBar.setVisible(false); v.hpT?.setVisible(false);
    this.fx.kill?.(v.c.x, v.c.y, 0, e.boss);
    sfx(e.boss ? 'bigKill' : 'kill');
    const took = !!e.boss && this.awe.fall(v);      // 보스의 마지막 모습(먹빛 한 장 → 무너짐 → 부서져 흩어짐)은 bossAwe가
    if (e.boss && !(took && this.awe.out?.full)) { const bx = v.c.x; this.time.delayedCall(250, () => this.bossVo(e, 'down', bx)); }
    // 여운 있게(2026-11-27): 튕겨 나가며 하얗게 번쩍 → 옆으로 쓰러져 잠깐 누움 → 빛 가루가 되어 천천히 사라짐
    v.hpT?.setVisible(false); v.bar?.setVisible(false); v.barBg?.setVisible(false); v.gBg?.setVisible(false); v.uBg?.setVisible(false); v.uBar?.setVisible(false); v.ultI?.setVisible(false); v.ultP?.setVisible(false); v.name?.setVisible(false); v.tag?.setVisible(false); v.hpT?.setVisible(false);
    // 체력바 잔상·머리 위 글자·아이콘·기절 별도 같이 숨김(마지막 적은 규칙 목록에서 빠져 더는 안 고쳐지므로)
    for (const o of v.c.list) if (o.type === 'Text' || (o.type === 'Rectangle' && o.height <= 10)) o.setVisible(false);
    this.stunStars(v, false);
    if (took) { if (this.finaleOn()) v.finaleDeath = true; return; }
    const x0 = v.c.x, y0 = v.c.y;
    v.c.list.forEach((o) => o.setTintFill?.(0xffffff));
    this.time.delayedCall(90, () => v.c.list.forEach((o) => o.clearTint?.()));
    // 쓰러짐 장이 있으면 그림이 직접 털썩 쓰러짐(몸을 돌리지 않음), 없으면 옆으로 넘어짐
    const r = v.rig?.inst, drawn = !!r?.anims?.down;
    if (drawn) { r.timeScale = 1; r.play('down'); }
    this.time.delayedCall(320 / this.finaleK(), () => { if (v.c.scene) this.fx.burst?.('puff', v.c.x, v.c.y + 32, 4, 0xc9b48a); });
    if (this.finaleOn()) v.finaleDeath = true;
    if (this.finaleOn() && this.finale.target === v) { this.time.delayedCall(40, () => this.starOut(v)); return; }   // 마지막 적은 별이 됨
    const kp = v.killPow ?? 1;   // 세게 맞아 쓰러지면 더 멀리 튕김(손맛 1단계)
    this.tweens.chain({ targets: v.c, tweens: [
      { x: x0 + 46 * kp, y: y0 - 22 * kp, angle: drawn ? 0 : 18, duration: 220, ease: 'Cubic.out' },
      { x: x0 + 70 * kp, y: y0 + 8, angle: drawn ? 0 : 82, duration: 260, ease: 'Bounce.out' },
      { alpha: 0.85, duration: 650 },
      { alpha: 0, y: y0 - 6, scaleY: v.c.scaleY * 0.6, duration: 700, ease: 'Sine.in', onStart: () => { for (let i = 0; i < 3; i++) this.time.delayedCall(i * 180, () => this.fx.burst?.('spark', x0 + 70 * kp, y0 - 10 - i * 14, 5, e.boss ? 0xffd84d : 0xc4a6ff)); } },
    ], onComplete: () => { v.c.destroy(); this.eViews.delete(e.eid); } });
  }

  /** 보스가 쓰러지자 흩어지는 졸개: 깜짝 → 오른쪽(포털 쪽)으로 달아나며 흐려짐 */
  enemyFlee(v) {
    v.dying = true;
    [v.gBar, v.bar, v.barBg, v.gBg, v.name, v.tag, v.hpT].forEach((o) => o?.setVisible(false));
    const r = v.rig?.inst; if (r?.anims.move) { r.play('move', { loop: true }); r.timeScale = 2; r.setFacing(enemyFaceRig(v.rig, v.rig.faceId ?? v.eRef?.id, true)); }   // 등 돌려 달아남
    this.tweens.add({ targets: v.c, x: v.c.x + 420, alpha: 0, duration: 900, ease: 'Sine.in', onComplete: () => { v.c.destroy(); this.eViews.delete(v.eRef?.eid); } });
  }

  // ---------- events → 연출 ----------
  drain() {
    const s = this.state;
    for (const ev of s.events) {
      this.evPri = CHATTER.has(ev.type) ? 0 : 1;
      try { this.clar?.onEvent(ev); this.onEvent(ev); } catch (err) { console.warn('gauntlet fx', err); }
      if (this.meterEnc) meterEvent(this.meterEnc, ev);
      this.evPri = null;
    }
    s.events.length = 0;
    try { this.clar?.pull(); } catch (err) { console.warn('clarity', err); }
    // 도움 효과는 큰 컷(필살기 3단 컷·클로즈업·산군)이 끝난 뒤 차례로
    if (s.phase !== 'fight' && this.aidQ?.length) { this.aidQ = []; this.aidHold = null; this.aidCut = false; }
    if (this.aidQ?.length && !(this.paused > 0) && !this.closing && !this.sangun && !this.cinema.shot) {
      if (this.aidHold == null) this.aidHold = this.time.now + (this.aidCut ? 260 : 0);
      if (this.time.now >= this.aidHold) { const q = this.aidQ; this.aidQ = []; this.aidHold = null; this.aidCut = false; q.forEach((ev, i) => this.time.delayedCall(i * 160, () => { if (this.state?.phase === 'fight') (ev.type === 'reviveSkill' ? this.reviveFx(ev) : this.aidFx(ev)); })); }
    } else if (this.aidQ?.length) this.aidCut = true;
  }

  posOf(side, id) {
    const v = side === 'u' ? this.uViews.get(id) : this.eViews.get(id);
    return v ? [v.c.x, v.c.y] : null;
  }

  onEvent(ev, presented = false) {
    if (ev.type==='lanePlay' && ev.uid!=null) this.teamPlay.speak(this.uViews.get(ev.uid),ev.text,0x78efcf,0,.92);
    if (!presented && this.state.phase === 'fight') { this.teamPlay.event(ev); this.guardActs.on(ev); }
    this.gateBars.onEvent(ev);
    if (ev.type === 'fuse' || ev.type === 'unfuse') return this.fuseStage?.on(ev);
    if (this.hantaStage && this.state?.hanta) { this.hantaStage.on(ev); if (HANTA_QUIET.has(ev.type)) return; }
    if (ev.type==='profession') return jobEffect(this,ev);
    if (ev.type?.startsWith('rb')) return this.roleActs.on_(ev);
    if (ev.type?.startsWith('relay')) { this.prologue?.on(ev); return this.relay?.on(ev); }
    if (ev.type?.startsWith('raid')) this.boarRaid(ev);
    if (ev.type === 'raidPhase') this.awe.rise(ev.phase, this.eViews.get(ev.eid) ?? undefined);
    if (ev.type?.startsWith('raid') && this.raidFx) return this.raidFx.onEvent(ev);
    const s = this.state;
    switch (ev.type) {
      case 'bossCounter':
      case 'counterParried': {
        const parried = ev.type==='counterParried', target = this.eViews.get(ev.eid);
        const msg = parried ? '완벽 방어! 보스 기절' : '최후의 반격! 결계 '+ev.layers+'겹';
        this.ticker(msg, parried ? '#8affdd' : '#ffb091');
        if (target) this.say(target.c.x,target.c.y-135,msg,parried?PAL.success:PAL.danger,{force:true,size:22});
        sfx(parried?'shield':'slam');
        break;
      }
      case 'salvoStart': this.ticker('반격포 두 발! 차단 신호에 돌격','#ffae88'); break;
      case 'changeOrder': this.ticker('적 작전 · '+ev.name,'#ffbb83'); break;
      case 'hunterStrike': {
        const target=this.eViews.get(ev.eid),source=this.uViews.get(ev.uid);
        if(target && source) {
          this.motionFX.add('shatter',530,{a:source,b:target,ink:0x62f8b3,final:true});
          this.say(source.c.x,source.c.y-110,'천적 선제타!',PAL.success,{force:true,size:24});
          sfx('slam');
        }
        break;
      }
      case 'wardHit': {
        const target=this.eViews.get(ev.eid), source=this.uViews.get(ev.uid);
        if(target && source){
          this.motionFX.add('shatter',530,{a:source,b:target,ink:0x9bfaff,final:!ev.left});
          this.say(target.c.x,target.c.y-135,ev.left?'결계 '+ev.left+'겹':'결계 파괴!',PAL.gold,{force:true,size:22});
          sfx(ev.left?'shield':'slam');
        }
        break;
      }
      case 'act': return ev.side === 'u' ? this.unitAct(ev) : this.enemyAct(ev);
      case 'down': { { const u = s.field.find((x) => x.uid === ev.uid); if (u) { this.ticker(`💫 ${u.stats.name} 쓰러짐`, '#ff8a7a'); this.midDown(u); } } const p = this.posOf('u', ev.uid); if (p) { this.fx.down(p[0], p[1]); this.starAway(p[0], p[1]); } sfx('down'); break; }
      case 'step': { if (ev.who === 'u') { const v = this.uViews.get(ev.id); if (v) this.floatAt(v.c.x, v.c.y - 70, '앞으로!', '#ffd84d'); } break; }
      case 'heal': { const v = this.uViews.get(ev.uid); if (v) this.healFx(v, ev.amt ?? 0); break; }
      case 'eheal': { for (const v of this.eViews.values()) this.fx.heal(v.c.x, v.c.y); break; }
      case 'summon': { const p = this.posOf('e', ev.eid); if (p) this.say(p[0], p[1] - 110, '나와라!', PAL.magic); sfx('bossSummon'); break; }
      case 'shield': { const p = this.posOf('e', ev.eid); if (p) { this.flashShield(p[0], p[1], 0xd2b4ff, 900); this.say(p[0], p[1] - 110, '보호막', 0xd2b4ff); } sfx('shield'); break; }
      case 'charge': { const p = this.posOf('e', ev.eid); if (p) { this.say(p[0], p[1] - 110, '돌진!', 0xff6b5a, { force: true }); const line = s.field.filter(u=>u.seat!=null && u.seat<3 && !u.down && !u.resting).map(u=>this.uViews.get(u.uid)?.c).filter(Boolean);
          for (const dst of line) this.fx.groundAoe(dst.x, dst.y + this.BF.foot, 72, 0xff6b5a); } sfx('stampede'); break; }
      case 'spell': return this.spellFx(ev);
      case 'clashStart': { if (this.holdOn && !this.cheerIntro && !(s.cheers > 0)) { this.cheerIntro = true; const tip = '💪 힘싸움! 맞붙은 둘 발밑 「💪 꾹 누르기」(또는 오른쪽 막대)를 꾹 누르고 있으면(컴퓨터는 스페이스바) 우리가 밀어요 · 끝까지 밀면 적이 날아가요'; if (this.mid?.guide) this.mid.guide(tip); else this.toast(tip, '#ffd84d'); }
        const a = this.uViews.get(ev.uid); if (a && !s.charging) this.say(a.c.x + 40, a.c.y - 120, Math.random() < 0.2 ? '엉덩이로 밀어!' : '힘겨루기!', PAL.gold, { size: 18, hold: 520 }); sfx('clash'); break; }
      case 'diveMark': return this.diveArrow(ev);
      case 'breach': { const far = ev.side === 'u' && styleOf(s.field.find((x) => x.uid === ev.uid) ?? {}) === 'ranged';      // 원거리 딜러의 사냥 = 제자리에서 뒷줄 저격
        if (ev.deep && !far) { const dv = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid); if (dv) { const dd = this.diveIn(dv, ev.mv ?? 'dash', ev.side === 'u' ? this.eViews.get(ev.eid) : this.uViews.get(ev.uid), ev.side === 'u' ? 1 : -1); if (ev.side === 'u') this.time.delayedCall(Math.round(dd * 1000), () => this.spot([dv, this.eViews.get(ev.eid)], 420)); this.time.delayedCall(650, () => this.say(dv.c.x, dv.c.y - 140, '⚠ 깊숙이 들어감!', 0xffb27a, { size: 15, hold: 700 })); } }
        if (s.hanta) { const t = ev.side === 'e' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid); if (t) { this.fx.impact(t.c.x, t.c.y - 20, ev.side === 'e' ? 0xff6b5a : 0x9cff6b, 1.2); this.cameras.main.shake(110, 0.004); } sfx('slam'); break; }   // 한타 전장: 모두 뛰어드는 싸움이라 말은 빼고 타격만
        this.ticker(ev.side === 'e' ? '💥 우리 뒷줄이 뚫림!' : far ? '🎯 뒷줄 저격!' : '🎯 적 뒷줄을 뚫었다!', ev.side === 'e' ? '#ff8a7a' : '#9cff6b');
        const t = ev.side === 'e' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid);
        if (t) { this.say(t.c.x, t.c.y - 130, ev.side === 'e' ? '뚫렸다!' : far ? '저격!' : '뚫었다!', ev.side === 'e' ? 0xff6b5a : 0x9cff6b, { size: 24, force: true }); this.fx.impact(t.c.x, t.c.y - 20, ev.side === 'e' ? 0xff6b5a : 0x9cff6b, 1.4); this.cameras.main.shake(160, 0.006); }
        if (ev.side === 'e') this.hintOnce('breach', '💡 뒤 친구가 당했어요! 🛡지키기 · ✋요격으로 막아요');
        sfx('slam'); break;
      }
      case 'eguard': {
        const g = this.eViews.get(ev.eid), a = this.uViews.get(ev.uid);
        this.motionFX.protect(a, g, this.eViews.get(ev.for), true);
        if (g && a && ev.kind && a.role !== 'ranged') this.diveStopped(a, g, ev.kind, ev.mv ?? 'dash', 1, g.c.x - 62, g.c.y, ev.fallDmg, PAL.magic);
        else { if (g) { this.say(g.c.x, g.c.y - 120, '막힘!', PAL.magic, { size: 20, force: true }); this.flashShield(g.c.x + facing(g)*30, g.c.y - 20, PAL.magic, 550); g.kick = { t: 0, dur: 0.3, px: -40 }; } if (a) a.lunge = { t: 0, dur: 0.3, reach: 40 }; }
        this.hintOnce('eguard', '💡 적 벽이 막았어요. 그 사이 우리 힘싸움이 유리해져요');
        sfx('shield'); break;
      }
      case 'isolate': this.fx.banner(ev.side === 'u' ? '우리 브루저 고립!' : '적 브루저 고립!', ev.side === 'u' ? '#ff8a7a' : '#9cff6b', ev.side === 'u' ? '뒤에서 돕는 친구가 다 쓰러짐' : '이제 앞을 몰아쳐요'); sfx(ev.side === 'u' ? 'down' : 'clash'); break;
      case 'lesson': return this.showLesson(ev.kind);
      case 'advance': {
        const v = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid);
        if (v) this.say(v.c.x, v.c.y - 124, ev.side === 'u' ? '전진!' : '밀고 들어온다!', ev.side === 'u' ? PAL.success : PAL.danger, { size: 18, hold: 600 });
        if (ev.side === 'e') this.hintOnce('eadv', '💡 그 라인에 브루저가 없으면 적 브루저가 뒤로 들어와 제압해요');
        break;
      }
      case 'suppress': { this.ticker(ev.side === 'u' ? '⛓ 우리 후열 제압당함! (그 라인에 브루저 없음)' : '⛓ 적 후열 제압!', ev.side === 'u' ? '#ff8a7a' : '#9cff6b');
        const v = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid);
        if (v) { this.say(v.c.x, v.c.y - 120, '⛓ 제압!', ev.side === 'u' ? PAL.danger : PAL.success, { size: 17, hold: 600 }); v.kick = { t: 0, dur: 0.3, px: ev.side === 'u' ? -18 : 18 }; }
        break;
      }
      case 'pin': {
        const v = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid);
        if (v) this.say(v.c.x, v.c.y - 120, ev.side === 'u' ? '붙잡혔다!' : '붙잡았다!', ev.side === 'u' ? 0xffb27a : PAL.gold, { size: 16, hold: 520 });
        if (ev.side === 'u') this.hintOnce('upin', '💡 적 탱커가 붙으면 딜러는 뒤를 못 노려요. 날쌘·신화 딜러는 빠져나가요');
        break;
      }
      case 'slip': { const v = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid); if (v) this.say(v.c.x, v.c.y - 120, '휙~ 빠져나감!', PAL.info, { size: 17, hold: 600 }); break; }
      case 'awaken': {
        // 역전 각성: 약할수록 크게. 짧은 컷인 + 금빛 오라
        const a = this.uViews.get(ev.uid), u = s.field.find((x) => x.uid === ev.uid);
        if (a && u) { this.fx.evolve(a.c.x, a.c.y, true); this.fx.shockwave(a.c.x, a.c.y, 0xffd84d, 3, 3); this.fx.cutIn(`${u.stats.name} 각성!`, 0xffd84d, ev.flip ? `약점 극복! ${ev.flip.from} → ✨${ev.flip.to}` : ev.weak >= 0.75 ? '가장 작은 친구가 일어섰다' : '포기하지 않아!'); this.slow = 0.6; this.cameras.main.shake(300, 0.01); }
        if (ev.flip) this.ticker(`✨ 약점 극복! ${ev.flip.from} → ${ev.flip.to}: ${ev.flip.desc} (도감에 남겨요)`, '#ffd84d');
        sfx('spirit'); break;
      }
      case 'focus': { const a = this.uViews.get(ev.uid); if (a) { this.say(a.c.x, a.c.y - 130, '🎯 집중 견제!', PAL.danger, { size: 18, force: true }); } this.hintOnce('focus', '💡 한 마리만 너무 세면 적이 그 친구를 노려요. 지켜 주세요!'); break; }
      case 'snatch': return this.snatchFx(ev);
      case 'sold': { const p = this.posOf('u', ev.uid) ?? [320, 400]; this.floatAt(p[0], p[1] - 80, `💰+${ev.price} 팔림! 흑역사 안녕~`, '#ffd84d', 18); this.fx.burst?.('spark', p[0], p[1] - 20, 14, 0xffd84d); sfx('coin'); this.goldText?.setText(`💰 ${s.gold}`); break; }
      case 'phoenix': { const v = this.uViews.get(ev.uid); if (v) { this.fx.respawn(v.c.x, v.c.y); this.say(v.c.x, v.c.y - 120, '🔥 불사조!', 0xffb27a, { size: 20, force: true }); } this.ticker('🔥 불사조 깃털로 다시 일어남!', '#ffb27a'); break; }
      case 'ultFx': { this.lastUlt = ev; this.ultfx?.onEvent(ev); break; }
      case 'ultAwayBack': case 'ultResist': this.ultfx?.onEvent(ev); break;
      case 'potion': { for (const v of this.uViews.values()) this.fx.heal(v.c.x, v.c.y); break; }
      case 'grit': { this.ticker(ev.side === 'u' ? '🔥 우리 편 투지! 밀릴수록 세져요' : '🔥 적도 이를 악물었다!', ev.side === 'u' ? '#ffb27a' : '#c4a6ff'); break; }
      case 'clutch': { const v = this.uViews.get(ev.uid); if (v) { this.say(v.c.x, v.c.y - 140, `🔥 ${ev.name}!`, 0xff9f43, { size: 19, force: true, hold: 900 }); this.fx.ring(v.c.x, v.c.y + 20, 0xff9f43, 1.1, 360); if (ev.heal) for (const a of this.uViews.values()) this.fx.heal(a.c.x, a.c.y); } this.ticker(`🔥 ${ev.name} — ${ev.desc}`, '#ffb27a'); break; }
      case 'duelPlan': planReveal(this, ev); shoutUi(this); break;
      case 'duelShout': shoutFx(this, ev); break;
      case 'duelHeat': heatFx(this); break;
      case 'rallyReady': this.showRally(); break;
      case 'rallyGone': this.hideRally(); break;
      case 'rally': {
        this.rallyUi?.forEach((o) => o.destroy()); this.rallyUi = null;
        this.cameras.main.flash(220, 255, 230, 120); this.cameras.main.shake(260, 0.012);
        for (const v of this.uViews.values()) { this.fx.heal(v.c.x, v.c.y); this.fx.ring(v.c.x, v.c.y + 20, 0xffd84d, 1.4, 420); }
        this.fx.cutIn('⚡ 역전의 함성!', 0xffd84d, '지금부터 뒤집는다!'); sfx('spirit'); this.slow = 0.5;
        break;
      }
      case 'wobble': { const v = this.uViews.get(ev.uid); if (v) { this.say(v.c.x, v.c.y - 130, '🫠 흐물흐물… (불안정)', PAL.success, { size: 17, force: true, hold: 900 }); } break; }
      case 'injured': break;
      case 'flank': { const v = ev.side === 'u' ? this.eViews.get(ev.target) : this.uViews.get(ev.target); if (v) { this.say(v.c.x, v.c.y - 130, ev.side === 'u' ? '🗡 매복! 옆구리 치기' : '🗡 적의 매복!', ev.side === 'u' ? 0x9cff6b : 0xff8a7a, { size: 17, force: true }); this.fx.impact?.(v.c.x, v.c.y - 20, 0xffffff, 1); } if (!this.flankSeen) { this.flankSeen = true; this.ticker(ev.side === 'u' ? '🗡 빈 라인으로 들어온 적을 옆 라인 친구들이 쳤어요(매복)' : '🗡 적이 비운 라인은 뚫기 쉽지만 옆구리를 맞아요', '#ffe066'); } break; }
      case 'openRun': { const v = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid); if (v) this.say(v.c.x, v.c.y - 120, '🏃 뚫린 길!', PAL.gold, { size: 16 }); break; }
      case 'vanguard': { const v = this.uViews.get(ev.uid); if (v) this.say(v.c.x, v.c.y - 120, ev.tip ? '🐟 쐐기 끝 선봉!' : '🎯 선봉!', PAL.gold, { size: 17 }); break; }   // 2026-12-04 노림수 자리
      case 'formation': { const N = gcfg(this.D).formation?.names ?? {}; if (ev.adv) { const W = gcfg(this.D).formation?.why ?? {}; this.ticker(`${ev.adv > 0 ? '👍' : '👎'} ${N[ev.u]?.join('') ?? ''} vs ${N[ev.e]?.join('') ?? ''}: ${ev.adv > 0 ? `${W[ev.u] ?? '유리해요'}!` : `적이 ${W[ev.e] ?? '유리해요'}`}`, ev.adv > 0 ? '#9cff6b' : '#ff9f9f'); } break; }
      case 'rout': {
        const v = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid);
        if (v) { this.fx.shockwave(v.c.x, v.c.y, 0xff3b3b, 2.5, 3); this.say(v.c.x, v.c.y - 140, '💥 후열 붕괴!', 0xff3b3b, { size: 22, force: true, hold: 1000 }); }
        this.ticker(ev.side === 'u' ? '💥 적 브루저가 우리 뒷줄을 무너뜨림! (우리 피해 −10%)' : '💥 우리 브루저가 적 뒷줄을 무너뜨림! (적 피해 −10%)', ev.side === 'u' ? '#ff6b5a' : '#ffd84d');
        this.cameras.main.shake(260, 0.012); sfx('slam'); break;
      }
      case 'bossWarn': this.bossWarnFx(ev); { const bv = this.eViews.get(ev.eid); if (bv && drawnBoss(bv.rig?.inst)) kitWarn(this, ev, bv, bv.facing || -1); } if (this.time.now > (this.bossVoCd ?? 0)) { if (this.bossVo(ev.eid, 'ult')) this.bossVoCd = this.time.now + 25000; } break;   // 필살기 외침: 25초에 한 번
      case 'bossSlam': {
        if (!ev.fx) areaFx(this, { shape: 'lane', ids: ev.hits.map(h => h.uid) }, this.uViews);
        this.clearWarning();
        { const e = s.enemies.find((x) => x.eid === ev.eid), bv = this.eViews.get(ev.eid);
          const tg = (ev.hits ?? []).map((h) => this.uViews.get(h.uid)).filter(Boolean).map((v) => ({ x: v.c.x, y: v.c.y, d: v.c.depth }));
          if (bv && e) {
            const slot=Number(bossArts[e.id]?.[4]?.[2]===ev.fx);
            const slam=strikeFor(e,ev.fx?slot:1);
            const drawn=drawnBoss(bv.rig?.inst);
            if((ev.fx || drawn) && bv.rig?.inst?.set && (drawn || !bv.hitQ?.length)) {
              const inst=bv.rig.inst;
              inst.timeScale=1;
              const key=bossCast(inst,e.id,drawn?this.castClip(e.id,ev.fx):slot);
              inst.play(key);
              inst.cur.t=castBeat(inst,key);
              if(drawn){const at=(ev.hits??[]).map(h=>this.uViews.get(h.uid)).filter(Boolean);kitCast(this,ev.fx??'lane',bv,at.map(v=>({x:v.c.x,y:v.c.y,d:v.c.depth,v})),bv.facing||-1);for(const v of at)if(v.tossAt!==this.time.now&&!isTerrain(ev.fx))v.kick={t:0,dur:.42,px:(bv.facing||-1)*30,hop:ev.fx==='thorn'||ev.fx==='quake'?64:40};}
            } else if(!bv.hitQ?.length)this.playAny(bv,['skill','attack']);
            if(ev.fx && !drawn)for(const target of tg)this.motionFX.add('catastrophe',690,{x:target.x,y:target.y-8,fx:ev.fx,r:84,ink:slam.ink});
            if(!drawn)releaseStroke(bv,beginStroke(bv,slam,bv.facing || -1,0,this.speed));
            if(!drawn)for(const target of tg)this.motionFX.add('contact',435,{x:target.x,y:target.y-10,dir:bv.facing||-1,s:slam,heavy:true});
          }
          const own = ev.fx || drawnBoss(bv?.rig?.inst) || e && bv && bossSlamFx(this, e.id, { x: bv.c.x, y: bv.c.y }, tg);   // 보스마다 다른 장면(그림이 없으면 예전 붉은 폭발)
          if (this.awe.on && bv) this.awe.release(bv, (ev.hits ?? []).map((h) => this.uViews.get(h.uid)), new Set((ev.hits ?? []).filter((h) => h.shield).map((h) => this.uViews.get(h.uid)))); else this.cameras.main.shake(own ? 300 : 380, own ? 0.014 : 0.02); if (!own) this.cameras.main.flash(140, 255, 80, 60); sfx('slam');
          for (const h of ev.hits ?? []) { const v = this.uViews.get(h.uid); if (v) { if (!own) this.fx.impact(v.c.x, v.c.y - 10, 0xff3b3b, 1.6); if (h.shield) this.floatAt(v.c.x, v.c.y - 132, h.perfect?'기절 무효!':'🧿', h.perfect?'#ffe575':'#8fd3ff', 22); } } }
        if (!this.fightHud?.on) this.fx.banner?.(`💥 ${ev.name}!`, '#ff6b5a', isTerrain(ev.fx) ? '지형 필살기' : ''); break;      // 화면을 비운 전투에서는 이름을 예고 때 이미 크게 보였음
      }
      case 'phase3': { this.awe.rise(3, this.eViews.get(ev.eid)); this.fx.banner(`${this.D.enemyById[s.enemies.find((x) => x.eid === ev.eid)?.id]?.name ?? '보스'} 광폭화!`, '#ff3b3b', '빨라지고 세졌어요! 필살기도 더 자주 써요'); this.cameras.main.shake(400, 0.015); sfx('stampede'); break; }
      case 'hazard': {
        if (!this.hazSeen) { this.hazSeen = true; this.ticker(`${ev.icon} ${ev.name} — ${ev.line}`, '#ffe066'); }
        for (const h of ev.hits ?? []) {
          const v = h.side === 'u' ? this.uViews.get(h.id) : this.eViews.get(h.id); if (!v) continue;
          const drop = this.add.text(v.c.x, v.c.y - 260, ev.icon, style(30)).setOrigin(0.5).setDepth(1500);
          this.tweens.add({ targets: drop, y: v.c.y - 40, duration: 380, ease: 'Quad.in', onComplete: () => { drop.destroy(); this.fx.burst?.('spark', v.c.x, v.c.y - 30, 8, 0xffe066); this.floatAt(v.c.x, v.c.y - 100, h.immune ? '끄떡없음' : h.dmg ? `${ev.icon}` : `${ev.icon} 꽈당!`, h.immune ? '#9cff6b' : '#ffe066', 16); if (!h.immune) v.kick = { t: 0, dur: 0.2, px: h.side === 'u' ? -10 : 10 }; } });
        }
        // 지형 효과가 나면 모두 반응: 맞은 개체·날씨에 약한 속성 = 불리, 같은 속성(안 다침)·날씨에 강한 속성 = 유리, 나머지 = 무덤덤
        this.time.delayedCall(420, () => {
          const hitIds = new Set((ev.hits ?? []).filter((h) => h.dmg > 0).map((h) => h.side + h.id));
          const cl = this.D.config.climates?.[s.stage?.climate] ?? null;
          const judge = (side, id, el) => hitIds.has(side + id) ? 'bad' : el && (el === ev.immune || cl?.strong?.includes(el)) ? 'good' : el && cl?.weak?.includes(el) ? 'bad' : 'none';
          for (const u of s.field) if (!u.down && !u.resting) { const v = this.uViews.get(u.uid); if (v) this.react(v, judge('u', u.uid, u.stats.element), 'u', hitIds.has('u' + u.uid) ? '▼ 불리' : undefined); }
          for (const e of s.enemies) if (e.hp > 0) { const v = this.eViews.get(e.eid); if (v) this.react(v, judge('e', e.eid, e.element), 'e', hitIds.has('e' + e.eid) ? '▼ 불리' : undefined); }
        });
        sfx('hit'); break;
      }
      case 'legendShard': {   // 전설 조각: 어느 전설인지는 숨김(그림자 조각만)
        this.ticker('🧩 전설 그림자 조각을 찾았어요! 판이 끝나면 도감 퍼즐에 맞춰져요', '#ffd84d');
        const pc = this.add.rectangle(640, 300, 34, 34, PAL.shade).setStrokeStyle(BORDER.outline, PAL.gold).setAngle(20).setDepth(2600);
        const q = this.add.text(640, 300, '?', style(20, '#ffd84d')).setOrigin(0.5).setDepth(2601);
        this.tweens.add({ targets: [pc, q], y: 40, x: 1220, angle: 380, scale: 0.6, duration: 1200, ease: 'Cubic.in', delay: 500, onComplete: () => { pc.destroy(); q.destroy(); } });
        sfx('evolve'); break;
      }
      case 'reinforce': { this.ticker('👿 적 증원! 문에서 하나 더 나옴', '#c4a6ff'); const v = this.eViews.get(ev.eid); if (v) this.fx.ring(v.c.x, v.c.y + 20, 0x9b6cf0, 1.4, 420); this.cameras.main.shake(160, 0.006); sfx('hold'); break; }
      case 'eRally': { this.ticker('👿 적 대장의 함성! 적이 다시 일어섬', '#c4a6ff'); for (const v of this.eViews.values()) { this.fx.ring(v.c.x, v.c.y + 20, 0x9b6cf0, 1.2, 380); } if (!this.awe.shout()) this.cameras.main.flash(160, 120, 60, 200); sfx('hold'); break; }
      case 'trained': { const v = this.uViews.get(ev.uid); if (v) { this.fx.ring(v.c.x, v.c.y + 20, 0xffd84d, 1, 320); this.floatAt(v.c.x, v.c.y - 120, `🔨 단련 ${ev.n}`, '#ffd84d', 18); } sfx('train'); if (fieldTrainView(this.state, this.D) === VIEW.DONE) sfx('done'); break; }
      case 'clashUlt': {
        const v = this.uViews.get(ev.uid), e = this.eViews.get(ev.eid), u = s.field.find((x) => x.uid === ev.uid);
        if (v && u) {
          if (!presented && this.stageFx.start(v, u, ev, ev.kinds?.[0], () => { this.onEvent(ev, true); if (v.c?.scene) this.stageFx.release(ev.kinds?.[0], v, [e].filter(Boolean), () => {}); })) {
            this.lastUltCut = this.time.now;
            return;
          }
          if (!presented && !ev.auto) this.fx.cutIn?.(`⚡ ${ev.name ?? '힘싸움 필살기'}`, 0xff7a2e, `${u.stats.name} · 힘싸움 필살기`);
          else if (!presented) this.say(v.c.x, v.c.y - 150, `⚡ ${ev.name ?? '필살기'}`, 0xffb84d, { size: 20, force: true });
          if(ev.echo)onSlimeEcho(this,ev.echo);
          const chase=ev.join?.some(j=>j.kind==='chase');
          const impact=()=>this.clar?.release(ev.seq);
          if(!chase)this.time.delayedCall(135,impact);
          v.lunge = { t: 0, dur: 0.32, reach: 34 }; this.slow = Math.max(this.slow ?? 0, 0.35);
          if(!chase&&!this.teamPlay.care)this.floatAt(v.c.x+30,v.c.y-120,ev.finish?'날려 버려!':'으랏차!','#ffb84d',26);
          if (e) { e.kick = { t: 0, dur: 0.3, px: 36 }; this.fx.ring(e.c.x, e.c.y + 10, 0xff7a2e, 1.8, 420); this.fx.burst?.('star', e.c.x, e.c.y - 40, 10, 0xffb84d); if (!chase && !ev.hunt && (ev.eff === 'strong' || ev.eff === 'weak')) this.effWord(e.c.x, e.c.y - 150, ev.eff, ev.hit); }
          for (const id of ev.extra ?? []) { const x = this.eViews.get(id); if (x) { this.fx.ring(x.c.x, x.c.y + 10, 0xffb84d, 1.3, 360); x.kick = { t: 0, dur: 0.3, px: 24 }; } }
          // 합동기: 같은 줄 2열 추격 · 3열 합창
          (ev.join ?? []).forEach((j, i) => this.time.delayedCall(260 + i * 180, () => {
            const m = this.uViews.get(j.uid);
            if (j.kind === 'chase') {
              if(!m?.c.scene||!e?.c.scene||m.dive||dashBusy(m.dash)){impact();return;}
              const y=e.by??e.c.y, flank=chaseFlank(y,LANE_B,this.teamPlay.care?.route?.dy);
              const gap=62+this.bulk(ev.eid), dir=toward(m.c.x,e.c.x);
              const dx=(e.bx??e.c.x)-dir*gap-(m.bx??m.c.x), dy=y+flank-(m.by??m.c.y);
              const dash=pursuit(dashPlan(dx,dy,{bow:flank*.32}),e,m,false,1,gap);
              dash.flank=flank;
              m.dash=dash;
              this.time.delayedCall(arrivalMs(dash),()=>{
                impact();
                if(m.c.scene&&m.dash===dash&&e.c.scene){
                  this.playAny(m,['attack2','attack']);
                  this.slashFx(e.c.x-dir*22,e.c.y+flank*.35,flank>0?0:2);
                }
              });
            } else if(m?.c.scene&&v.c.scene){
              if(j.heal>0)this.teamPlay.deliver(m,v,()=>this.healFx(v,j.heal));
              this.fx.ring(m.c.x,m.c.y+20,0x9cff6b,1.2,360);
              this.fx.ring(v.c.x,v.c.y+20,0x9cff6b,1,320);
            }
          }));
          if (ev.broke && e) { this.time.delayedCall(200, () => { this.fx.sfxWord?.(e.c.x, e.c.y - 170, '보스 필살기 끊음!', '#ff8a5a', 26); this.cameras.main.flash(120, 255, 180, 120); }); }
          this.cameras.main.shake(200, 0.007); sfx('hold'); vibe([20, 40, 30]);
        }
        break;
      }
      case 'clashTap': { const v = this.uViews.get(ev.uid), e = this.eViews.get(ev.eid); if (v) v.lunge = { t: 0, dur: 0.18, reach: 18 }; if (e) { e.kick = { t: 0, dur: 0.18, px: 14 }; this.fx.burst?.('spark', e.c.x - 30, e.c.y - 30, 5, 0xffb84d); } sfx('click'); break; }
      case 'holdFin': { const b = this.clashBars?.find((q) => q.uid === ev.uid); if (b) { this.floatAt(b.x, b.y - 46, '날려 버려!', '#fff3b0', 24); this.fx.ring(b.x, b.y + 4, 0xfff3b0, 1.5, 320); } sfx('hold'); vibe([12, 30, 18]); break; }
      case 'tapCheer': {
        this.tutAt('cheer');
        this.cheerTold = true; this.cheerFxAt = this.time.now;
        const Q = { perfect: ['완벽!', '#fff3b0', 22], good: ['좋아!', '#ffd84d', 17], miss: ['아깝다', '#aab4c4', 14] }[ev.q ?? 'good'];
        { const b = this.clashBars?.find((q) => q.uid === ev.uid); if (b) { this.floatAt(b.x, b.y - 46, Q[0], Q[1], Q[2]); if (ev.q === 'perfect') this.fx.ring(b.x, b.y + 4, 0xfff3b0, 1.3, 320); } }
        const v = this.uViews.get(ev.uid);
        if (v) { if (ev.q !== 'miss') { v.lunge = { t: 0, dur: 0.18, reach: ev.q === 'perfect' ? 16 : 10 }; this.floatAt(v.c.x + 40, v.c.y - 150, ev.q === 'perfect' ? '영차아!' : ['영차!', '힘내!', '밀어!'][ev.left % 3], '#ffd84d', ev.q === 'perfect' ? 24 : 19); this.fx.ring(v.c.x + 40, v.c.y - 20, 0xffd84d, ev.q === 'perfect' ? 1.5 : 1, 280); } }
        if (ev.q === 'perfect') { sfx('hold'); vibe([12, 30, 18]); } else { sfx('click'); vibe(ev.q === 'miss' ? 6 : 12); }
        break;
      }
      case 'ultArm': { const a = this.uViews.get(ev.uid); if (a) { this.floatAt(a.c.x, a.c.y - 120, '⚡ 필살기!', '#ffd23a', 22); if (!this.stageFx?.asked.size) this.fx.ring?.(a.c.x, a.c.y - 20, 0xffb02e, 1.2, 320); } sfx('hold'); vibe(20); break; }
      case 'tapShield': { const a = this.uViews.get(ev.uid); this.motionFX.protect(null, a, a); if (a) { this.flashShield(a.c.x, a.c.y - 20, PAL.info, 1200); this.floatAt(a.c.x, a.c.y - 110, ev.perfect?'정확한 방어!':'🧿 막아!', ev.perfect?'#ffe577':'#8fd3ff', ev.perfect?22:18); } sfx('shield'); vibe(15); break; }
      case 'herb': { const a = this.uViews.get(ev.uid); if (a) this.floatAt(a.c.x, a.c.y - 100, '🌱 쑥쑥', '#9cff6b', 16); break; }
      case 'guard': {
        const g = this.uViews.get(ev.uid), f = this.uViews.get(ev.for), e = this.eViews.get(ev.eid);
        if (g && f) {
          // 지킴이가 노려진 동료 앞(적 쪽)으로 뛰어들어 막음
          const side=toward(f.c.x,e?.c.x,facing(g));
          g.dash = pursuit(dashPlan(f.c.x + side*52 - (g.bx ?? g.c.x), f.c.y - (g.by ?? g.c.y), { speed: 495 }),f,g,true,side);
          const cover=g.dash;
          this.time.delayedCall(cover.arrive*cover.dur*1000,()=>{
            if(!g.c.scene||g.dash!==cover||this.state.phase!=='fight')return;
            g.kick={t:0,dur:.22,px:-17*side};
            f.kick={t:0,dur:.32,px:-16*side,hop:17};
            this.motionFX.add('blockPulse',380,{b:g,ink:0x83faff});
          });   // 달려가서 막음(순간이동 없음)
          this.motionFX.protect(e, g, f, false, g.dash.arrive * g.dash.dur * 1000);
          if (g.rig?.inst.anims.move) { g.rig.inst.play('move', { loop: true }); g.rig.inst.timeScale = 2; this.time.delayedCall(Math.round(g.dash.arrive * g.dash.dur * 1000), () => { if (g.rig) { g.rig.inst.timeScale = 1; this.playAny(g, ['block', 'attack']); } }); }
          this.time.delayedCall(Math.round(g.dash.arrive * g.dash.dur * 1000), () => { if (!g.c.scene || g.dash!==cover) return; this.fx.ring(g.c.x + facing(g)*30, g.c.y + 20, 0xffd84d, 1, 360); sfx('shield'); });
          if (!ev.taunt) this.say(g.c.x, g.c.y - 120, '막았다!', PAL.gold, { size: 21, force: true });
          this.slow = Math.max(this.slow ?? 0, 0.3);
        }
        if (e && g && f && ev.kind && !ev.taunt) this.diveStopped(e, g, ev.kind, ev.mv ?? 'dash', -1, f.c.x + 46 + 62, f.c.y, ev.fallDmg, PAL.gold);
        else if (e) { e.rig?.inst.play('attack'); e.lunge = { t: 0, dur: 0.3, reach: -30 }; }
        break;
      }
      case 'peel': {
        const p = this.uViews.get(ev.uid), f = this.uViews.get(ev.for), e = this.eViews.get(ev.eid);
        if (ev.repay) this.guardActs.repay(p, f);
        if (p && e && ev.repay && !ev.melee) {      // 쏘는 친구는 제자리에서 쏘아 떼어 냄
          const r = p.rig?.inst, clip = shotClip(r, 'a2'), dir = toward(p.c.x, e.c.x, 1), who = s.field.find((x) => x.uid === ev.uid), K = this.growOf(who), push = this.fx.by(K, () => { this.clar?.release(ev.seq); if (!e.c?.scene) return; e.kick = { t: 0, dur: 0.45, px: 76 * dir, hop: 20 }; this.fx.impact(e.c.x - 10, e.c.y - 20, 0x9cff6b, 1.2); this.hitReact(e, false, false, 'basic'); this.cameras.main.shake(110, 0.004); sfx('slam'); });
          aimAt(p, e, this.time.now); if (r) { r.timeScale = 1; r.play(clip ?? 'attack'); }
          this.syncHit(p, this.fx.by(K, () => { if (!p.c?.scene || !e.c?.scene || !flyShot(this, shotOf(who), muzzle(p, clip, dir), [e.c.x, e.c.y - 22], { onHit: push })) push(); }), 200);
        } else if (p && e) {
          // 딜러가 노린 적에게 달려가 떼어 냄
          p.dash = dashPlan((e.baseX ?? e.c.x) - 92 - (p.bx ?? p.c.x), (e.baseY ?? e.c.y) + 6 - (p.by ?? p.c.y), { speed: 600 });
          this.motionFX.protect(e, p, f, false, p.dash.arrive * p.dash.dur * 1000);
          if (p.rig) playAttack(p.rig.inst, 'a2');
          if (!ev.repay) this.say(p.c.x, p.c.y - 120, ev.intercept ? '요격!' : '떨어져!', PAL.success, { size: ev.intercept ? 22 : 19, force: !!ev.intercept });
          if (ev.intercept) { this.slow = Math.max(this.slow ?? 0, 0.3); vibe(20); }
          this.time.delayedCall(Math.round(p.dash.arrive * p.dash.dur * 1000) + 60, () => { e.kick = { t: 0, dur: 0.45, px: 90 }; this.fx.impact(e.c.x - 10, e.c.y - 20, 0x9cff6b, 1.2); this.cameras.main.shake(120, 0.004); sfx('slam'); });
        }
        break;
      }
      case 'collide': {
        // The face-off is already over. Only the live pair makes contact.
        const featured=this.cinema.contact(ev.pairs);
        // 쾅! 맞부딪힌 자리마다 충격, 서로 살짝 튕겼다가 힘겨루기
        for (const p of ev.pairs) {
          const a = this.uViews.get(p.uid), e = this.eViews.get(p.eid);
          if (!a || !e) continue;
          const mx = (a.c.x + e.c.x) / 2, my = (a.c.y + e.c.y) / 2;
          this.fx.impact(mx, my - 30, 0xffe066, 1.6); this.fx.shockwave(mx, my, 0xffe066, 2, 2.2); this.fx.burst('puff', mx, my + 20, 10, 0xd9c49a);
          a.kick = { t: 0, dur: 0.23, px: -7 }; e.kick = { t: 0, dur: 0.23, px: 7 };
          a.rig?.inst.play(a.rig.inst.anims.attack2 ? 'attack2' : 'attack'); e.rig?.inst.play('attack');
        }
        if (ev.pairs.length) {
          if (!featured) this.fx.sfxWord(640,300,'쾅!','#ffe066',46);
          this.hitStopT=Math.max(this.hitStopT ?? 0,.068);
          this.cameras.main.shake(108,.0037);
          sfx('slam'); this.time.delayedCall(54,()=>sfx('clash'));
          if (featured) vibe(18);
        }
        break;
      }
      case 'echeer': {
        const a = this.eViews.get(ev.eid), b = this.eViews.get(ev.to);
        if (a && b) { this.fx.line(a.c.x - 10, a.c.y - 40, b.c.x, b.c.y - 40, 0xc4a6ff, 4, 260); this.fx.ring(b.c.x, b.c.y + 30, 0xc4a6ff, 0.8, 360); this.fx.heal(b.c.x, b.c.y); }
        break;
      }
      case 'edodge': { const e = this.eViews.get(ev.eid); if (e) { if (e.rig?.inst.anims.dodge) { e.rig.inst.timeScale = 1; e.rig.inst.play('dodge'); e.kick = { t: 0, dur: 0.3, px: 14 }; } else e.kick = { t: 0, dur: 0.3, px: 46 }; this.floatAt(e.c.x, e.c.y - 96, '💨 회피!', '#c4a6ff', 22); } sfx('dodge'); break; }
      case 'stance': {
        const a = this.uViews.get(ev.uid);
        if (a) { this.say(a.c.x, a.c.y - 120, ev.part ? `${JOB_ICON[ev.stance]} ${this.D.unitById[ev.part]?.name ?? ''}처럼 ${{ tank: '막기', deal: '때리기', support: '응원' }[ev.stance]}!` : `${STANCE_NAME[ev.stance]} 태세!`, STANCE_COL[ev.stance], { size: 17, hold: 520 }); this.fx.ring(a.c.x, a.c.y + 30, STANCE_COL[ev.stance], 1.1, 420); this.fx.pillar?.(a.c.x, a.c.y, STANCE_COL[ev.stance]); }
        sfx('stance'); break;
      }
      case 'fear': { const a = this.uViews.get(ev.uid); if (a) { this.floatAt(a.c.x, a.c.y - 100, '💦벌벌…💦', '#9fd3ff', 16); a.kick = { t: 0, dur: 0.3, px: -10 }; } break; }
      case 'thorns': { const a = this.uViews.get(ev.uid); if (a) { this.floatAt(a.c.x, a.c.y - 100, '🌵 따끔!', '#9cff6b', 14); this.fx.hit(a.c.x, a.c.y - 10, 'green'); } break; }
      case 'phase2': { const e = this.eViews.get(ev.eid); this.awe.rise(2, e); this.fx.banner(`${this.D.enemyById[s.enemies.find((x) => x.eid === ev.eid)?.id]?.name ?? '보스'} 2단계!`, '#ff6b5a', '더 세지고 기술이 잦아짐'); if (e) { this.fx.shockwave(e.c.x, e.c.y, 0xff6b5a, 3, 3); e.rig?.inst.hitFlash(0.4); } this.cameras.main.shake(400, 0.01); sfx('boss'); break; }
      case 'collapse': {
        if (ev.side === 'u') { this.fx.banner('진형 붕괴!', '#ff6b5a', '브루저가 모두 쓰러짐 · 받는 피해 증가'); this.cameras.main.shake(500, 0.012); sfx('lose'); }
        else { if (this.state.phase === 'fight') this.fx.banner('적 진형 붕괴!', '#ffe066', '지금이야, 밀어붙여!'); this.cameras.main.shake(400, 0.01); sfx('roar'); for (const v of this.eViews.values()) v.kick = { t: 0, dur: 0.5, px: 60 }; }
        break;
      }
      case 'revive': { const a = this.uViews.get(ev.uid); if (a) { this.fx.respawn(a.c.x, a.c.y); this.fx.pillar?.(a.c.x, a.c.y, 0x9cff6b); this.pop(a.c.x, a.c.y - 120, '✚ 일어남!', '#9cff6b', 20); a.downAt = null; } sfx('respawn'); break; }
      case 'gang': { const e = this.eViews.get(ev.eid); if (e) this.say(e.c.x, e.c.y - 110, '같이 덤벼!', PAL.magic, { size: 16, hold: 480 }); break; }
      case 'clashWin': { { const u = s.field.find((x) => x.uid === ev.uid); if (u) this.ticker(`💪 ${u.stats.name} 힘싸움 승리!`, '#ffd84d'); }
        const e = this.eViews.get(ev.eid), a = this.uViews.get(ev.uid);
        if (e) { e.kick = { t: 0, dur: ev.finisher ? 0.6 : 0.42, px: ev.finisher ? 190 : 84 }; this.fx.impact(e.c.x - 20, e.c.y - 20, 0xffd84d, ev.finisher ? 2 : 1.3); this.knockDown(e); this.floatAt(e.c.x + 20, e.c.y - 150, '😵', '#ffffff', 30); }
        if (ev.finisher) {   // 결정타: 멀리 날아가 뒤에 선 적과 쿵
          this.slow = Math.max(this.slow ?? 0, 0.35); this.cameras.main.flash(120, 255, 240, 190); vibe([20, 40, 30]);
          if (e) this.say(e.c.x - 40, e.c.y - 170, '날려 버렸다!!', 0xfff3b0, { size: 26, force: true });
          const b = ev.finisher.bump != null ? this.eViews.get(ev.finisher.bump) : null;
          if (b) this.time.delayedCall(220, () => { if (!b.c?.scene) return; b.kick = { t: 0, dur: 0.3, px: 40 }; this.fx.impact(b.c.x - 20, b.c.y - 20, 0xffffff, 1.2); this.floatAt(b.c.x, b.c.y - 130, '쿵! 💫', '#ffe9a0', 22); sfx('slam'); });
        }
        if (a) { a.lunge = { t: 0, dur: 0.3, reach: 36 }; a.rig?.inst.play(a.rig.inst.anims.attack2 ? 'attack2' : 'attack'); this.say(a.c.x + 30, a.c.y - 120, '밀어붙이기!', 0xffd84d, { size: 20 }); }
        this.spot([a, e], 480);
        this.cameras.main.shake(160, 0.005); sfx('slam'); break;
      }
      case 'clashLose': { { const u = s.field.find((x) => x.uid === ev.uid); if (u) this.ticker(`😣 ${u.stats.name} 힘싸움에서 밀림`, '#ff8a7a'); }
        const e = this.eViews.get(ev.eid), a = this.uViews.get(ev.uid);
        if (a) { a.kick = { t: 0, dur: 0.42, px: -80 }; this.fx.impact(a.c.x + 20, a.c.y - 20, 0xff6b5a, 1.2); this.say(a.c.x, a.c.y - 120, '밀렸다!', 0xff8a7a, { size: 18 }); this.knockDown(a); this.floatAt(a.c.x - 20, a.c.y - 156, '😵 털썩', '#ffd0c8', 22); }
        if (e) { e.lunge = { t: 0, dur: 0.3, reach: -36 }; e.rig?.inst.play('attack'); }
        this.cameras.main.shake(140, 0.004); sfx('slam'); break;
      }
      case 'tauntRoll': sfx(ev.result==='success'?'shield':'dodge'); break;
      case 'firstAid': sfx('heal'); break;
      case 'cheer': {
        const a = this.uViews.get(ev.uid), b = this.uViews.get(ev.to);
        if (a && b) {
          if (ev.heal>0 && !ev.side && this.teamPlay.visitAlly(a,b,()=>{
            if(a.c.scene)this.aidCast(a,AID.heal.col);
            this.healFx(b,ev.heal);
          })) { sfx('note'); break; }
          const col = ev.shield ? AID.shield.col : AID.heal.col;
          const give = () => { if (!a.c.scene || !b.c.scene) return; this.aidLink(a, b, col, () => { if (ev.heal > 0 && b.c.scene) this.healFx(b, ev.heal); }, ev.heal>0); };
          this.aidCast(a, col, 'cheer', give, s.field.find((x) => x.uid === ev.uid));      // 맨 뒤에서 응원 동작 → 빛 구슬이 날아감
          if (ev.push) { this.fx.burst('note', b.c.x, b.c.y - 70, 3, 0xffd84d); const bar = this.clashBars?.find((q) => q.uid === ev.to); if (bar) this.pop(bar.x - 78, bar.y, '▶', '#ffd84d', 16); }
        }
        sfx('note'); break;
      }
      case 'aid': (this.aidQ ??= []).push(ev); break;   // 필살기 컷이 끝난 뒤에 보여 줌(컷 뒤에 묻히지 않게)
      case 'reviveSkill': (this.aidQ ??= []).push(ev); break;
      case 'timeUp': this.fx.banner('시간 끝!', '#ffd84d', `남은 체력 ${Math.round(ev.ally * 100)}% : ${Math.round(ev.enemy * 100)}%`); break;
      case 'rank': this.rankEv = ev; break;
      case 'encWin': this.mid?.clearKind?.('guide'); this.onWin(ev); break;
      case 'encLose': this.mid?.clearKind?.('guide'); this.onLose(ev); break;
      case 'command': this.commandFx(ev); break;
      case 'slimeSplit': onSplit(this, ev); break;
      case 'slimeSwallow': onSwallow(this, ev); break;
      case 'slimeCopy': onCopy(this, ev); break;
      case 'slimeReform': onReform(this, ev); break;
      case 'slimeGone': onGone(this, ev); break;
      // 종마다 다른 특색(2026-11-29): 기술 이름을 외치고 효과가 닿는 적에게 짧은 표시
      case 'sig': {
        const v = this.uViews.get(ev.uid); if (!v) break;
        const COL = { gold: 0xffd84d, mark: 0xff8a7a, charm: 0xff9ec4, stone: 0xc9d1d9, guard: 0x8fd3ff, buff: 0xffe066, burst: 0xffb86b, counter: 0xffffff, push: 0xffe9a0 };
        const col = COL[ev.kind] ?? 0xffffff, hexc = '#' + col.toString(16).padStart(6, '0');
        if (ev.kind === 'gold') { this.floatAt(v.c.x, v.c.y - 84, ev.name, '#ffd84d', 16); sfx('coin'); break; }
        this.say(v.c.x, v.c.y - 112, ev.name, col, { size: 18, hold: 520, pri: ev.kind === 'charm' || ev.kind === 'stone' || ev.kind === 'guard' || ev.kind === 'burst' ? 2 : 1 });
        for (const eid of ev.eids ?? []) { const w = this.eViews.get(eid); if (!w) continue; const icon = { mark: '🎯', charm: '💫', stone: '🗿', push: '💢', burst: '💥', counter: '⚡' }[ev.kind]; if (icon) this.floatAt(w.c.x, w.c.y - 96, ev.kind === 'charm' ? '💫 홀렸다!' : ev.kind === 'stone' ? '🗿 굳었다!' : icon, hexc, ev.kind === 'charm' || ev.kind === 'stone' ? 18 : 22); if (ev.kind === 'burst' || ev.kind === 'counter') { w.kick = { t: 0, dur: 0.25, px: 30 }; this.fx.ring?.(w.c.x, w.c.y, col, 1.1, 300); } }
        if (ev.kind === 'guard') { this.flashShield(v.c.x, v.c.y, PAL.info, 900); sfx('shield'); }
        if (ev.kind === 'buff') { this.fx.ring?.(v.c.x, v.c.y, col, 2, 500); sfx('hold'); }
        if (ev.kind === 'charm' || ev.kind === 'stone') sfx('hold');
        break;
      }
      case 'charmHit': {
        const a = this.eViews.get(ev.eid), b = this.eViews.get(ev.to); if (!a || !b) break;
        a.kick = { t: 0, dur: 0.3, px: a.c.x < b.c.x ? -40 : 40 };
        this.floatAt(a.c.x, a.c.y - 96, '💫 제 편을 침!', '#ff9ec4', 18);
        this.fx.ring?.(b.c.x, b.c.y, 0xff9ec4, 1.2, 320); sfx('hit');
        break;
      }
      case 'regroup': this.time.delayedCall((ev && s.lastWin ? this.rankEv ? 3300 : 2900 : 2200) + Math.max(0, this.finaleLeft() - 1150), () => this.showRegroup()); break;   // 마무리 슬로우모션이 길면 그만큼 뒤에
      case 'bondNew': {
        // One announcement even when several pairs enter the same fight.
        const fresh = s.events.filter(e=>e.type==='bondNew');
        if (fresh[0]===ev) {
          this.ticker('새 인연  '+ev.name+(fresh.length>1?' 외 '+(fresh.length-1)+'개':''),'#ffc4dc');
          sfx('bond');
        }
        break;
      }
      case 'encStart': break;
      default: break;
    }
  }

  /** 잠깐만 떴다 사라지는 방패 거품(fx.bubbleShield는 계속 남는 거품이라 연전에서는 쓰지 않음) */
  /** 돌파 예고: 노리는 쪽에서 표적까지 빨간(적)·초록(우리) 화살표 0.6초, 한 번에 하나만 */
  diveArrow(ev) {
    const a = ev.side === 'u' ? this.uViews.get(ev.from) : this.eViews.get(ev.from);
    const b = ev.side === 'u' ? this.eViews.get(ev.to) : this.uViews.get(ev.to);
    if (!a || !b || this.arrowBusy > this.time.now) return;
    this.arrowBusy = this.time.now + 650;
    const col = ev.side === 'e' ? 0xff4b3a : 0x7dff6b;
    const g = this.add.graphics().setDepth(950);
    const ax = a.c.x, ay = a.c.y - 40, bx = b.c.x, by = b.c.y - 40, mx = (ax + bx) / 2, my = Math.min(ay, by) - 90;
    const draw = (k) => {
      g.clear().lineStyle(7, col, 0.85);
      const pts = []; for (let i = 0; i <= 16 * k; i++) { const t = i / 16; pts.push([(1 - t) ** 2 * ax + 2 * (1 - t) * t * mx + t * t * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * my + t * t * by]); }
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokePath();
      if (k >= 1) { g.fillStyle(col, 0.95).fillTriangle(bx, by + 6, bx - 16 * Math.sign(bx - mx || 1), by - 20, bx + 10 * Math.sign(bx - mx || 1), by - 22); }
    };
    this.tweens.addCounter({ from: 0, to: 1, duration: 260, onUpdate: (t) => draw(t.getValue()), onComplete: () => this.time.delayedCall(380, () => g.destroy()) });
    this.say(b.c.x, b.c.y - 128, ev.side === 'e' ? '노림!' : '노린다!', col, { size: 18, hold: 560 });
    if (ev.side === 'e') { this.hintOnce('emark', '💡 빨간 화살표 = 적이 뒤 친구를 노려요. 그 친구를 톡! 누르면 보호막'); if ((this.state.taps ?? 0) < 3) this.floatAt(b.c.x, b.c.y + 60, '톡!', '#ffd84d', 18); }
  }

  /** 쓰러지면 별 하나가 휙~ 반짝 날아감(뻘한 웃음) */
  starAway(x, y) {
    const st = this.add.text(x, y - 30, '⭐', style(30)).setOrigin(0.5).setDepth(1500);
    this.tweens.add({ targets: st, x: x + (Math.random() < 0.5 ? -1 : 1) * 260, y: -40, angle: 720, scale: 0.4, duration: 900, ease: 'Quad.in', onComplete: () => { const tw = this.add.text(st.x, 30, '✨반짝', style(14, '#fff6a8')).setOrigin(0.5).setDepth(1500); this.tweens.add({ targets: tw, alpha: 0, duration: 600, onComplete: () => tw.destroy() }); st.destroy(); } });
  }

  /** 가끔 엉뚱한 한마디(전투 중 12~20초마다 한 마리) */
  silly(dt) {
    this.sillyT = (this.sillyT ?? 14) - dt;
    if (this.sillyT > 0 || this.state.phase !== 'fight') return;
    this.sillyT = 12 + Math.random() * 8;
    const live = [...this.uViews.values()].filter((v) => this.state.field.find((u) => u.uid === v.uid && !u.down));
    const v = live[Math.floor(Math.random() * live.length)];
    const L = ['밥 먹고 싸우면 안 돼?', '나 지금 멋있지?', '엄마 보고 있어?', '졸려…', '간지러워!', '이거 끝나면 낮잠!', '방귀 아니야!', '꼬리 밟지 마!'];
    if (v) this.say(v.c.x, v.c.y - 120, L[Math.floor(Math.random() * L.length)], 0xffffff, { size: 15, hold: 1200, pri: 0 });
  }

  /** 추천 행동 안내(튜토리얼을 끄기 전까지): 전투 중·정비·보상 */
  guideOn() { return !this.save?.guideOff && !(this.tut && !this.tut.learned.includes('chimera')); }   // 따라 하기 중엔 💡 안내 대신 위쪽 한 판만
  guideSay(key, text) {
    if (!this.guideOn() || this.stageFx?.busy) return;
    this.guideAt ??= {};
    const now = this.time.now;
    const cg = this.calm();
    if ((this.guideAt[key] ?? -1e9) > now - (cg ? 25000 : 9000) || (this.guideAny ?? -1e9) > now - (cg ? 10000 : 3500)) return;
    this.guideAt[key] = now; this.guideAny = now;
    this.guideObj?.destroy();
    // 교전 중 안내는 가운데 하늘로(땅으로 내려선 앞줄 이름표를 가리지 않게, 2026-11-27)
    if (this.state?.phase === 'fight' && this.mid) { this.mid.guide(`💡 ${text}`); return; }
    const t = this.add.text(640, 574, `💡 ${text}`, style(17, '#0d1222', { backgroundColor: '#ffe27add', padding: { x: 14, y: 6 } })).setOrigin(0.5).setDepth(1860).setAlpha(0);
    this.guideObj = t;
    this.tweens.add({ targets: t, alpha: 1, duration: 180 });
    this.time.delayedCall(3200, () => { if (t.active) this.tweens.add({ targets: t, alpha: 0, duration: 250, onComplete: () => t.destroy() }); });
  }
  guideFight() {
    const s = this.state;
    if (!this.guideOn() || s.phase !== 'fight' || s.charging) return;
    const marked = s.enemies.some((e) => e.hp > 0 && e.diveMark?.uid);
    if (marked && (s.taps ?? 0) < 3) return this.guideSay('tap', '빨간 화살표로 노려진 친구를 톡! → 보호막');
    const losing = (s.clashes ?? []).find((c) => c.push < -0.3);
    if (losing && this.holdOn && (s.holdLeft ?? 0) > 0) return this.guideSay('cheer', '밀릴 땐 발밑 💪 단추를 꾹 누르고 있기! (컴퓨터는 스페이스바)');
    const ready = (this.spellBtns ?? []).find((b) => !spellBlockG(s, this.D, b.id));
    if(sealed(s)){
      const next=this.spellBtns.find(b=>cracks(s,b.id)&&!spellBlockG(s,this.D,b.id));
      return next?this.guideSay('spellSeal','황금색 '+next.def.name+' 버튼으로 봉인을 풀어요!'):false;
    }
    if (ready) {
      const divers = s.enemies.some((e) => e.hp > 0 && (e.style === 'skirm' || e.diveMark));
      const low = s.field.filter((u) => !u.down && u.hp < u.maxHp * 0.4).length >= 2;
      const hinted = this.spellBtns.find((b) => !spellBlockG(s, this.D, b.id) && spellWhy(s, this.D, b.id));
      const pick = hinted ?? this.spellBtns.find((b) => b.def.effect === 'guard' && low && !spellBlockG(s, this.D, b.id)) ?? this.spellBtns.find((b) => b.def.effect === 'snare' && divers && !spellBlockG(s, this.D, b.id)) ?? ready;
      return this.guideSay('spell', `마력이 찼어요 → ${pick.def.icon} ${pick.def.name} 눌러 보세요${hinted ? ` (${spellWhy(s, this.D, hinted.id)})` : ''}`);
    }
    // 표적 찍기: 적 뒤에 치유·응원꾼이 있으면 알려 줌
    if (!s.duel && commandLeft(s, this.D) > 0 && !commandTarget(s) && s.encTime > 4 && s.enemies.some((e) => e.hp > 0 && (e.heal || e.style === 'support' || e.style === 'ranged'))) return this.guideSay('cmd', '적을 톡 누르면(또는 🎯 표적) 다 같이 그 적부터 쳐요. 뒤에서 쏘거나 치료하는 적부터!');
    if (s.field.some((u) => u.suppressed)) return this.guideSay('sup', '⛓ 제압당했어요. 다음 정비 때 그 줄에 🛡 브루저를 세워요');    // 관전 포인트(2026-11-30 "전투에 도움 되는 힌트로 게임의 재미를 느낄 수 있게"): 지금 벌어지는 일이 왜 그런지 한 줄씩, 한 판에 한 번만
    const tip = this.fightTip();
    if (tip && !(this.tipSeen ??= new Set()).has(tip[0])) {
      const was = this.guideAny;
      this.guideSay('tip-' + tip[0], tip[1]);
      if (this.guideAny !== was) this.tipSeen.add(tip[0]);
    }
  }
  /** 지금 전투에서 눈여겨볼 것 하나: [열쇠, 글] 또는 null (힘싸움 규칙: 힘 = 때리는 힘 × 남은 체력, 1열이 아니면 약함, 이기면 ×1.5 + 비틀) */
  fightTip() {
    const s = this.state, cl = s.clashes ?? [];
    const U = (c) => s.field.find((u) => u.uid === c.uid);
    const win = cl.find((c) => c.push > 0.55);
    if (win) return ['clashWin', `힘싸움 거의 이겼어요! 끝까지 밀면 적이 비틀 + 큰 한 방(×${gcfg(this.D).clashBonus})`];
    const tired = cl.find((c) => c.push < -0.2 && U(c) && U(c).hp < U(c).maxHp * 0.45);
    if (tired) return ['clashHp', '힘싸움은 남은 체력만큼 세요. ✚ 응원하기 친구가 체력을 채워 주면 다시 밀어요'];
    const back = cl.find((c) => U(c) && Math.floor(U(c).seat / 3) > 0);
    if (back) return ['clashSeat', '1열이 아닌 🛡 막기 친구는 힘싸움이 약해요. 다음 정비 때 1열로 옮겨요'];
    if (cl.length >= 2 && cl.some((c) => c.push > 0.2) && cl.some((c) => c.push < -0.2)) return ['clashSplit', '한 줄은 밀고 한 줄은 밀려요. 밀리는 쪽 막대를 톡! 눌러 버텨요'];
    const lanes = [0, 1, 2].filter((l) => !s.field.some((u) => !u.down && u.seat % 3 === l));
    if (lanes.length && s.encTime > 3 && !s.hanta) return ['emptyLane', '한 줄을 비우면 나머지 줄이 세져요. 대신 그 줄은 뚫린 길이 돼요!'];
    if (s.encTime > 8 && s.enemies.filter((e) => e.hp > 0 && e.stunLeft > 0).length >= 2) return ['stun', '💫 비틀거리는 적은 힘도 빠져요. 지금 밀어요!'];
    return null;
  }

  guideRegroup() {
    const s = this.state, D = this.D;
    if (!this.guideOn()) return;
    const lanes = [0, 1, 2].filter((l) => s.field.some((u) => !u.down && laneOf(u.seat) === l && styleOf(u) !== 'bruiser') && !s.field.some((u) => laneOf(u.seat) === l && styleOf(u) === 'bruiser'));
    const p = nextPreview(s, D);
    let msg = null;
    if (lanes.length && (p?.roles?.bruiser ?? 1) > 0) msg = `${['위', '가운데', '아래'][lanes[0]]} 줄에 🛡 브루저가 없어요. 제압당할 수 있어요`;
    else if (p?.hint === 'dive') msg = '날쌘 적이 많아요 → 🛡 지키기 작전을 눌러 봐요';
    else if (p?.hint === 'wall') msg = '단단한 벽이에요 → 🎯 노리기 작전을 눌러 봐요';
    else if (s.gold >= 30) msg = goldSpendHint(s, D);
    const bossWard=s.spellBook&&s.plan[s.enc]?.boss?sealPreview(s):null;
    if(bossWard)msg=sealTip(bossWard);
    if (msg) {
      const compact = !bossWard && this.phone && lanes.length && (p?.roles?.bruiser ?? 1) > 0;
      if (compact) msg = ['위', '가운데', '아래'][lanes[0]]+' 줄에 막기 친구가 없어요';
      const hint = this.addUi(this.add.text(323, this.destinyOn ? (this.phone ? 141 : 128) : 114, '💡 '+msg, style(this.phone ? 18 : 14, '#0d1222',
        { backgroundColor: '#ffe27add', padding: { x: 8, y: 2 } })).setOrigin(.5, 0).setDepth(2001));
      this.regroupHint = hint;
      if (this.phone && this.toastT?.scene && this.toastT.alpha > 0) hint.setVisible(false);
      fitLine(hint, 304); // 왼쪽 합치기, 오른쪽 전술판과 닿지 않게
    }
    // 안내 끄기
    this.addUi(button(this, 1170, 610, 140, 30, '💡 안내 끄기', () => { this.save.guideOff = true; writeSave(this.registry.get('storage'), this.save); this.toast('안내를 껐어요 (지도 화면에서 다시 켤 수 있어요)'); this.showRegroup(); }, { depth: 2002, size: 13, fill: 0x24303f }));
  }

  /** 처음 한 번만 뜨는 짧은 안내(세이브에 기억) */
  hintOnce(key, text) {
    if (this.prologue) return;
    const save = this.save ?? {}; save.hints ??= {};
    if (save.hints[key] || (this.state.tLevel ?? 2) === 0) return;
    save.hints[key] = true;
    try { writeSave(this.registry.get('storage'), save); } catch { /* 저장 실패는 무시 */ }
    this.toast(text, '#ffffff');
  }

  /** 2스테이지 전술 수업. 정지한 전장에서 공격받는 동물을 볼 수 있게 한다. */
  showLesson(kind) {
    this.lessonHold=true;
    const wall=kind==='wall';
    const title=wall?'앞이 안 뚫려요!':'뒤 친구가 공격받아요!';
    const line=wall?'날쌘 친구가 돌아서 적 뒷줄을 노려요':'브루저가 지키고 딜러가 막아 줘요';
    const objs=[];
    this.combatLesson={x:667,y:163,w:686,h:98,objs};
    // 전투는 잠시 정지한다. 안내 단추를 누를 때 뒤쪽 적이나 기술이 함께 눌리지 않게 한다.
    objs.push(this.add.zone(640,360,1280,720).setInteractive().setDepth(2900));
    const g=this.add.graphics().setDepth(2901);
    g.fillStyle(0x17152d,.98).fillRoundedRect(324,114,686,98,16)
      .lineStyle(BORDER.outline,wall?PAL.success:PAL.gold,1).strokeRoundedRect(324,114,686,98,16);
    const text=(y,str,size,color)=>fitLine(this.add.text(558,y,str,style(size,color,{
      fontStyle:'bold',stroke:'#000',strokeThickness:3
    })).setOrigin(.5).setDepth(2902),442);
    objs.push(g,text(141,'⏸ '+title,32,'#fff1b2'),text(183,line,25,'#ffffff'));
    objs.push(button(this,901,163,194,74,wall?'🎯 뒤를 노려!':'🛡 지켜!',()=>{
      setPlan(this.state,this.D,wall?'hunt':'guard');
      sfx('click');
      for(const o of objs)o.destroy();
      this.combatLesson=null;this.lessonHold=false;
      if(!wall&&this.save){this.save.hints??={};this.save.hints.lessonDone=true;}
      this.toast(wall?'🎯 날쌘 친구들이 뒤를 노려요':'🛡 브루저 지키기 · ✋ 딜러 요격','#9cff6b');
    },{depth:2903,variant:'jade',size:30}));
    sfx('boss');
  }

  // ---------- 도움 효과(2026-11-28 "서포트 스킬이 어떤 영향을 주는지 체감되게"): 회복·보호막·버프·빨라짐·이상 해제·부활 ----------
  /** 글자 예산과 따로 띄우는 짧은 표시(숫자·그림 글자) */
  pop(x, y, msg, color = '#ffffff', size = 16, rise = 26, hold = 520) {
    const t = this.add.text(x, y, msg, style(size, color, { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1710).setScale(Math.max(0.6, 14 / Math.max(14, size)));
    this.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: t, ...captionRise(this,t,rise), alpha: 0, delay: hold, duration: 380, onComplete: () => t.destroy() });
    return t;
  }

  /** 걸려 있는 도움 표시(교전 중 계속): 머리 위 그림 글자(⚔▲ 🛡▲ 💨) + 보호막 방울 */
  aidStatus(v, u) {
    const s = this.state, fight = s.phase === 'fight' && !u.down;
    let ic = '';
    if (fight) {
      const sum = (k) => (s.allyBuffs ?? []).reduce((a, b) => a + (b.stat === k && b.left > 0 ? b.percent : 0), 0);
      if (sum('dmg') > 0) ic += '⚔▲';
      if (sum('taken') < 0) ic += '🛡▲';
      if (sum('interval') < 0) ic += '💨';
    }
    v.buffIcons = '';   // 버프는 체력바 아래 상태 표시로(2026-12-13)
    const big = false;
    // 버프가 걸린 동안 발밑이 빛남(공격 ▲ 금빛 · 빨라짐 하늘빛) — 걸렸는지 한눈에
    { const col = ic.includes('⚔') ? 0xffd84d : ic.includes('💨') ? 0x7fe3ff : 0;
      if (col && !v.buffGlow) { v.buffGlow = oval(this, 0, this.big > 1 ? 34 : 40, 92 * this.big, 26 * this.big, col, 0.3).setStrokeStyle(3, col, 0.9).setBlendMode('ADD'); v.c.addAt(v.buffGlow, 0); }
      if (v.buffGlow) { v.buffGlow.setVisible(!!col); if (col) { v.buffGlow.setFillStyle(col, 0.3).setStrokeStyle(3, col, 0.9); const k = 0.5 + 0.5 * Math.sin(this.time.now / 160); v.buffGlow.setAlpha(0.45 + 0.5 * k).setScale(0.95 + 0.12 * k); } } }
    if (v.tagBig !== big) { v.tagBig = big; v.tag.setFontSize(big ? 17 : 12); }
    const shield = fight && (u.shieldT ?? 0) > s.time;
    if (shield && !v.bubble) { v.bubble = oval(this, 0, 26 - 52 * this.big, 96 * this.big * (this.big > 1 ? 1.1 : 1), 104 * this.big, 0x8fd3ff, 0.12, 'bubble').setStrokeStyle(3, 0x8fd3ff, 0.85); v.c.add(v.bubble); }
    if (v.bubble) { v.bubble.setVisible(shield); if (shield) v.bubble.setAlpha(0.75 + 0.25 * Math.sin(this.time.now / 130)); }
  }

  /** 주는 쪽: 기술 동작 + 발밑 빛 고리 */
  aidCast(v, col, kind = 'buff', go = null, u = null) {
    if (!v) { go?.(); return; }
    if (castAid(this, v, kind, col, go, u)) return;      // 버프·응원 동작 그림이 있으면 그걸로(shots.js)
    go?.();
    const r = v.rig?.inst;
    if (r && !(BUSY_MOTIONS.includes(r.motion) && !r.finished)) { r.timeScale = 1; r.play(r.anims.skill ? 'skill' : r.anims.attack2 ? 'attack2' : 'attack'); }
    this.fx.ring(v.c.x, v.c.y + 30, col, 0.9, 360);
  }

  /** 주는 쪽 → 받는 쪽: 빛 구슬이 포물선으로 날아가 닿음(누가 누구에게 줬는지) */
  aidLink(a, b, col, onHit = null, heal = false) {
    if (!a || !b || a === b) { onHit?.(); return; }
    const x0=a.c.x, y0=a.c.y-36, o={k:0};
    const orb=this.add.graphics().setDepth(1600);
    const point=k=>[x0+(b.c.x-x0)*k,y0+(b.c.y-36-y0)*k-Math.sin(k*Math.PI)*(heal?64:34)];
    this.tweens.add({targets:o,k:1,duration:heal?365:260,ease:'Sine.inOut',
      onUpdate:()=>{
        if(!b.c?.scene)return;
        const [x,y]=point(o.k);
        orb.clear();
        for(let i=1;i<=6;i++){
          const [tx,ty]=point(Math.max(0,o.k-i*.038));
          orb.fillStyle(col,(7-i)*.11).fillCircle(tx,ty,8-i);
        }
        orb.fillStyle(col,.36).fillCircle(x,y,heal?20:13);
        if(heal){
          orb.fillStyle(0x175a43,1).fillCircle(x,y,13);
          orb.fillStyle(0xbeffca,1).fillRect(x-3,y-10,6,20).fillRect(x-10,y-3,20,6);
        }else orb.fillStyle(col,1).fillCircle(x,y,6);
      },
      onComplete:()=>{orb.destroy();if(b.c?.scene)onHit?.();} });
  }

  /** 회복: 초록 +숫자(같은 동물은 짧게 모아서) · 올라가는 초록 십자 · 체력바가 환해짐 · 발밑 초록 고리 */
  healFx(v, amt, pulse = false) {
    if (!v?.c?.scene) return;
    const now = this.time.now;
    v.healFlash = now + 420;
    v.healAcc = (v.healAcc ?? 0) + Math.max(0, amt);
    this.fx.burst?.('rise', v.c.x, v.c.y + 34, this.BF.healFx?.riseCount ?? 3, 0x7dff9a);   // 발밑에서 올라옴(몸 한가운데를 덮지 않게)
    if (!pulse) for (let i = 0; i < 3; i++) this.time.delayedCall(i * 90, () => { if (v.c.scene) this.pop(v.c.x - 22 + i * 22 + (Math.random() - 0.5) * 8, v.c.y - 30 - i * 8, '✚', '#7dff9a', 13, 34, 160); });
    if (v.healPending) return;
    v.healPending = true;
    this.time.delayedCall(140, () => {
      v.healPending = false;
      const n = Math.round(v.healAcc);
      v.healAcc = 0;
      if (v.c.scene && n >= 1) this.pop(v.c.x - 39, v.c.y - 55, `+${n}`, '#7dff9a', n >= 60 ? 32 : 26, 30, 620);
    });
    if (amt > 0 && this.motionFX?.pixelHits && this.state.phase === 'fight') {
      this.motionFX.add('mendPulse', 380, { b: v });
    } else this.fx.ring(v.c.x, v.c.y + 30, 0x7dff9a, 0.8, 380);
  }

  /** 버프·빨라짐: 몸을 타고 올라가는 화살표 + 그림 글자(⚔▲ 세짐 · 🛡▲ 단단 · 💨 빨라짐) */
  buffFx(v, kind) {
    if (!v?.c?.scene) return;
    const K = AID[kind] ?? AID.dmg;
    for (let i = 0; i < 4; i++) this.time.delayedCall(i * 70, () => { if (v.c.scene) this.pop(v.c.x - 26 + i * 17, v.c.y + 16 - (i % 2) * 14, '▲', K.hex, 14, 58, 60); });
    this.pop(v.c.x, v.c.y - 104, K.icon, K.hex, 17, 22, 620);
    this.fx.ring(v.c.x, v.c.y + 30, K.col, 1, 420);
  }

  /** 이상 해제: 하얀 빛이 몸을 훑고(안으로 모였다 퍼짐) 별이 깨져 흩어짐 */
  cleanseFx(v, what = []) {
    if (!v?.c?.scene) return;
    const ring = (this.hantaHere ? oval(this, v.c.x, v.c.y - 30, 116, 116) : this.add.circle(v.c.x, v.c.y - 30, 58, 0xffffff, 0)).setStrokeStyle(4, 0xffffff, 0.95).setDepth(1550).setBlendMode('ADD');
    this.tweens.add({ targets: ring, scale: { from: 1.1, to: 0.25 }, duration: 200, ease: 'Quad.in', onComplete: () => this.tweens.add({ targets: ring, scale: 1.5, alpha: 0, duration: 260, onComplete: () => ring.destroy() }) });
    this.time.delayedCall(200, () => { if (!v.c.scene) return; this.fx.burst?.('star', v.c.x, v.c.y - 70, 8, 0xffffff); this.fx.burst?.('shard', v.c.x, v.c.y - 60, 4, 0xbfe9ff); v.rig?.inst?.hitFlash?.(0.08); });
    this.pop(v.c.x, v.c.y - 118, what.includes('pin') && !what.includes('stun') ? '✨ 풀려남!' : '✨ 정신 번쩍!', '#e8fbff', 18, 24, 700);
    sfx('charm');
  }

  /** 도움 사건 한 건을 그림: 주는 쪽 기술 동작 → 빛 구슬 → 받는 쪽 효과 */
  /** 스킬셋이 준 도움: 빛줄기와 응원 몸짓 없이(몸은 스킬 동작 중, 빛은 kitFx가 냄) 닿는 때에 맞춰 숫자와 표시만 */
  kitAid(ev) {
    const kind = ev.kind === 'buff' ? (ev.stat === 'taken' ? 'taken' : 'dmg') : ev.kind, from = this.uViews.get(ev.from);
    this.time.delayedCall(620 / this.rigRate(), () => {
      if (ev.kind === 'mana') { if (from?.c?.scene) this.pop(from.c.x, from.c.y - 110, `🔮 마력 +${ev.amt}`, '#d0b4ff', 17, 24, 700); return; }
      ev.to.forEach((id, i) => { const v = this.uViews.get(id); if (!v?.c?.scene) return; if (ev.kind === 'heal') this.healFx(v, ev.amts ? ev.amts[i] ?? 0 : ev.amt ?? 0); else if (ev.kind === 'shield') this.pop(v.c.x, v.c.y - 104, AID.shield.icon, AID.shield.hex, 17, 22, 620); else if (ev.kind === 'cleanse') this.cleanseFx(v, ev.what); else this.buffFx(v, kind); });
    });
  }
  aidFx(ev) {
    if (ev.kit) return this.kitAid(ev);
    const from = ev.from != null ? this.uViews.get(ev.from) : null;
    const tos = ev.to.map((id) => this.uViews.get(id)).filter(Boolean);
    const kind = ev.kind === 'buff' ? (ev.stat === 'taken' ? 'taken' : 'dmg') : ev.kind;
    const K = AID[kind] ?? AID.heal;
    if (tos.length > 2) this.motionFX.aid(from, tos, kind); // 한두 명은 아래 aidLink가 직접 연결
    if (ev.kind === 'mana') this.aidCast(from, K.col);
    if (ev.kind === 'mana') { if (from) this.pop(from.c.x, from.c.y - 110, `🔮 마력 +${ev.amt}`, '#d0b4ff', 17, 24, 700); this.tweens.add({ targets: this.manaText, scale: { from: 1.4, to: 1 }, duration: 320 }); return; }
    const give = () => tos.forEach((v, i) => {
      if (!v.c?.scene || (from && !from.c?.scene)) return;
      const land = () => {
        if (!v.c.scene) return;
        if (ev.kind === 'heal') this.healFx(v, ev.amts ? ev.amts[i] ?? 0 : ev.amt ?? 0);
        else if (ev.kind === 'shield') { this.pop(v.c.x, v.c.y - 104, AID.shield.icon, AID.shield.hex, 17, 22, 620); this.fx.ring(v.c.x, v.c.y + 30, AID.shield.col, 1, 420); }
        else if (ev.kind === 'cleanse') this.cleanseFx(v, ev.what);
        else this.buffFx(v, kind);
      };
      // 한두 명이면 빛 구슬이 날아가고, 여럿이면 차례로 물결처럼
      if (ev.kind==='heal' && tos.length===1 && this.teamPlay.visitAlly(from,v,land)) return;
      if (tos.length <= 2) this.aidLink(from, v, K.col, land, kind==='heal'); else this.time.delayedCall(80 + i * 70, land);
    });
    this.aidCast(from, K.col, ev.song ? 'cheer' : 'buff', give, s0(this, ev.from));
    if (from && tos.length > 2 && !this.stageFx?.busy && this.hantaHere) dotWave(this, from.c.x, from.c.y + 28, K.col, 2.1, 560, { depth: 60, alpha: 0.8 });
    else if (from && tos.length > 2 && !this.stageFx?.busy) { const w = this.add.circle(from.c.x, from.c.y - 20, 30, K.col, 0).setStrokeStyle(BORDER.outline, K.col, 0.8).setDepth(1540).setBlendMode('ADD'); this.tweens.add({ targets: w, scale: 9, alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => w.destroy() }); }
    sfx(ev.kind === 'heal' ? 'heal' : ev.kind === 'cleanse' ? 'charm' : 'stance');
  }

  /** 부활: 응원 신화급·키메라가 기도 → 빛 구슬 → 쓰러진 친구에게 빛 기둥, 일어남 */
  reviveFx(ev) {
    const a = this.uViews.get(ev.uid), b = this.uViews.get(ev.to);
    const u = this.state.field.find((x) => x.uid === ev.uid), d = this.state.field.find((x) => x.uid === ev.to);
    this.ticker(`✚ ${u?.stats.name ?? ''} 부활! ${d?.stats.name ?? '친구'}이(가) 일어났어요`, '#9cff6b');
    this.aidCast(a, 0xfff2a8);
    this.spot([a, b], 900);
    const rise = () => {
      if (!b?.c?.scene) return;
      b.downAt = null;
      this.fx.pillar?.(b.c.x, b.c.y, 0xfff2a8);
      this.fx.respawn(b.c.x, b.c.y);
      this.cameras.main.flash(120, 255, 250, 210);
      this.pop(b.c.x, b.c.y - 124, '✚ 부활!', '#fff2a8', 26, 30, 900);
      this.healFx(b, ev.hp ?? 0);
      const r = b.rig?.inst; if (r) { r.timeScale = 1; r.play(r.anims.leap ? 'leap' : 'idle'); }
      b.hop = { t: 0, dur: 0.5 };
      sfx('spirit');
    };
    if (a && b) this.aidLink(a, b, 0xfff2a8, rise); else rise();
  }

  /** 큰 장면 조명(2026-11-28): 주인공들만 남기고 0.5초쯤 어둡게·느리게 */
  spot(views, ms = 520) {
    const C = gcfg(this.D).calm;
    if (!C?.on || C.spot === false || this.closing || this.sangun || this.state?.phase !== 'fight') return;
    const now = this.time.now;
    if (now < (this.spotUntil ?? 0)) return;
    this.spotUntil = now + ms + (C.spotGap ?? 2500);
    const sh = (this.spotShade ??= this.add.rectangle(640, 360, 1280, 720, PAL.shade, 1).setAlpha(0).setDepth(940));
    this.tweens.killTweensOf(sh);
    this.tweens.add({ targets: sh, alpha: 0.42, duration: 110, yoyo: true, hold: ms, onComplete: () => sh.setAlpha(0) });
    for (const v of views) if (v) v.cu = { t: 0, dur: (ms + 220) / 1000, z: 0.07, ox: 0, oy: 0 };
    this.slow = Math.max(this.slow ?? 0, ms / 1000 * 0.5);
  }

  flashShield(x, y, color, ms = 550) {
    const b = (this.hantaHere ? oval(this, x, y, 92, 92, color, 0.18, 'bubble') : this.add.circle(x, y, 42, color, 0.18)).setStrokeStyle(BORDER.outline, color, 0.9).setDepth(1500).setScale(0.7);
    this.tweens.add({ targets: b, scale: 1.08, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: b, alpha: 0, scale: 1.2, delay: ms - 200, duration: 200, onComplete: () => b.destroy() });
  }

  floatAt(x, y, msg, color = '#ffffff', size = 15, pri = null) {
    if (!this.textGate(pri ?? this.evPri ?? 1, 900)) return;
    const t = this.add.text(x, y, msg, style(size, color, { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1700);
    this.tweens.add({ targets: t, ...captionRise(this,t,24), alpha: 0, delay: 500, duration: 400, onComplete: () => t.destroy() });
  }

  /** 차분한 전투(2026-11-28 "전투가 좀 난잡"): gauntlet.calm.on이면 교전 중 글자·이펙트·쉬는 동작을 줄임 */
  calm() { const c = gcfg(this.D).calm; return c?.on && this.state?.phase === 'fight' ? c : null; }

  /** 글자 예산: 교전 중 화면에 떠 있는 글자를 calm.texts개까지. pri 2(필살기·보스·강제)는 늘 · 1은 자리 있을 때 · 0(잡담)은 교전 중 안 띄움 */
  textGate(pri = 1, ms = 900) {
    const C = this.calm();
    if (!C) return true;
    const now = this.time.now;
    this.txtUntil = (this.txtUntil ?? []).filter((t) => t > now);
    if (pri <= 0) return false;
    if (pri < 2 && this.txtUntil.length >= (C.texts ?? 2)) return false;
    this.txtUntil.push(now + ms);
    return true;
  }

  /** 기록 바로 쓰기(싸우는 도중에 알아낸 것) */
  keepSave() { try { writeSave(this.registry.get('storage'), this.save); } catch { /* 저장 못 하는 기기 */ } }
  /** 필살기가 얼마나 찼나(0~1, 없으면 0) · 공격대 창에서 누르기 */
  ultShare(u) { return hasUltG(u, this.D) ? (ultReady(this.state, u, this.D) ? 1 : Math.min(0.99, (u.ultGauge ?? 0) / ultNeed(this.state, u, this.D))) : 0; }
  tapUlt(uid) { const u = this.state.field.find((x) => x.uid === uid); if (u && ultReady(this.state, u, this.D)) armUlt(this.state, uid, this.D); }

  /** 말풍선은 한 번에 하나만(정신 사납지 않게). force면 앞의 것을 무시하고 띄움. */
  say(x, y, text, color, opts = {}) {
    const now = this.time.now;
    if (!opts.force && now < (this.sayUntil ?? 0)) return;
    if (!this.textGate(opts.force ? 2 : (opts.pri ?? this.evPri ?? 1), (opts.hold ?? 600) + 300)) return;
    this.sayUntil = now + (opts.hold ?? 600) + 150;
    this.fx.shout(x, y, text, color, opts);
  }

  /** 하이브리드 키메라가 다른 부모의 일을 하는 순간: 발밑 고리와 머리 위 일 아이콘. 말은 교전마다 처음 한 번만 꼭(그 뒤로는 자리가 있을 때만) */
  /** 스킬 동작을 틂. 종마다 준비 길이가 달라(1초 넘는 것도) 스킬셋의 스킬은 칸마다 정한 때 안에 닿게 빠르기를 맞춤 */
  castClip(v, ev) {
    const r = v.rig?.inst; if (!r) return; r.timeScale = 1; r.play(r.anims.skill ? 'skill' : 'attack'); if (!ev.kit) return;
    const ms = this.clipHitMs(r), want = castMs(ev.kit.slot) / this.rigRate(); if (ms > want) r.timeScale = Math.min(2.4, ms / want);
  }
  /** 태어나거나 등급이 오를 때 한 줄: 쓸 수 있는 스킬, 또는 새로 열린 칸 */
  kitNews(u, from = 0) {
    if (from) { const g = kitGain(this.D, u.kind, from, from + 1); return g.length ? `\n🎯 ${g.join(' · ')}` : ''; }
    const k = kitOf(u, this.D); if (!k) return ''; const names = [...new Set(k.active.map((s) => (s.fuse ? `합체기 「${s.def.name}」` : s.def.name)))];
    return `\n🎯 스킬 ${names.length}개: ${names.join(' · ')}`;
  }
  /** 스킬셋 이름표: 칸 번호와 이름. 키메라는 어느 부모의 스킬인지도 */
  kitCall(v, u, ev, kit) {
    const ink = ULT_INK[ev.kit.sp] ?? 0xffd84d, who = u.kind === 'chimera' && !ev.kit.fuse ? `${this.D.unitById[ev.kit.sp]?.name ?? ''}의 ` : '';
    // 이름은 큰 기술만(2026-12-30 시각 위계): 스킬 1은 아이콘만, 2는 작게, 3은 보통, 합체기는 얼굴 컷이 대신(못 나왔을 때만 말로)
    if (ev.kit.slot !== 'Q') this.say(v.c.x, v.c.y - 120, `${{ W: '②', E: '③', X: '🧬' }[ev.kit.slot] ?? '✨'} ${who}${ev.name}!`, ink, { size: { W: 18, E: 22, X: 25 }[ev.kit.slot] ?? 21, hold: ev.kit.slot === 'W' ? 760 : 950, force: true, wide: true });
    if (kit) this.kitFx.charge(v, kit);
    this.kitFx.badge(v, ev.kit, this.D);
  }
  hySide(v, u, ev) {
    const { job, part } = ev.hy, col = STANCE_COL[job] ?? 0xffb27a, first = v.hyEnc !== this.state.enc; v.hyEnc = this.state.enc;
    this.fx.ring(v.c.x, v.c.y + 30, col, 1.1, 420);
    if (job) this.pop(v.c.x, v.c.y + (v.top ?? -100) - 14, `${JOB_ICON[job]} ${{ tank: '막기', deal: '한 방', support: '응원' }[job]}!`, '#' + col.toString(16).padStart(6, '0'), 22, 26, 640);
    this.say(v.c.x, v.c.y - 128, `${this.D.unitById[part]?.name ?? ''}의 ${ev.name}!`, col, { size: 18, hold: 620, ...(first ? { force: true } : { pri: 0 }) });
  }

  /** 아군이 볼 방향(1 오른쪽 · -1 왼쪽) */
  faceOfUnit(v, u) {
    const s = this.state;
    if (s.phase !== 'fight' && v.homeWalk) return v.walkDir ?? -1;   // 제자리로 걸어갈 때는 가는 쪽
    if (s.phase !== 'fight' || u.down) return 1;
    if (siegeOn(s) && (sieging(s, u) || sneaking(s, u))) return v.walking && v.walkDir < 0 ? -1 : 1;
    if (v.blocker) {
      if (this.time.now < v.blockUntil && v.blocker.c?.scene) return toward(v.c.x,v.blocker.c.x,facing(v));
      v.blocker=null;
    }
    if (v.dashBack && v.dash && !v.dash.backstep && !v.wind) return -(v.dash.dir ?? Math.sign(v.dash.dx));
    const c = clashOfU(s, u.uid);
    let fv = c ? this.eViews.get(c.eid) : null;
    if (!fv && v.foe != null && this.time.now - (v.foeAt ?? 0) < 2500 && s.enemies.some((e) => e.eid === v.foe && e.hp > 0)) fv = this.eViews.get(v.foe);
    if (!fv) { let best = 1e9; for (const e of s.enemies) { if (e.hp <= 0) continue; const ev = this.eViews.get(e.eid); if (!ev) continue; const d = Math.abs(ev.c.x - v.c.x) + Math.abs(ev.c.y - v.c.y) * 0.5; if (d < best) { best = d; fv = ev; } } }
    if (!fv) return 1;
    const dx = fv.c.x - v.c.x;
    v.face = dx < -24 ? -1 : dx > 24 ? 1 : (v.face ?? 1);
    return v.face;
  }

  /** 때리는 동안(달려가는 길 포함) 보는 쪽 = 때리는 상대(logic/aim.js). 0 = 때리는 중이 아님 */
  /** 물러나 걷는 동안 보는 쪽. 다음 자리를 새로 정하는 한두 장 동안 0이 되어 몸이 깜빡 뒤집히던 것을 막으려고 조금 더 물고 있음(2026-12-29) */
  wayFace(v) { if (!v.walking) { v.wayAt = 0; return 0; } const now = this.time.now; if (v.goFace) { v.wayAt = now; return v.wayTo = v.goFace; } return v.wayAt && now - v.wayAt < 240 ? v.wayTo : 0; }
  aimOf(v) {
    const r = v.rig?.inst; return v.aim ? aimFace(v, this.time.now, !!r && SWINGS.has(r.motion) && !r.finished, (v.dash ? !v.dashBack : v.near?.t === v.aim.q) || !!v.dive || !!v.wind) : 0;
  }
  /** 표적 앞에 닿으면 fn. 멈칫(히트스톱)이나 달아나는 표적 때문에 늦어지면 그만큼 기다림. 그사이 다른 공격이 시작되면 그만둠 */
  whenDash(v, fn) {
    const d = v.dash, a = v.aim, t0 = this.time.now, ms = arrivalMs(d) + 700, tick = () => {
      if (!this.sys?.isActive() || !v.c?.scene || v.aim !== a) return;
      if (v.dash !== d || d.landed || (d.t >= d.dur * d.arrive - .04 && (d.miss ?? 0) < 26) || this.time.now - t0 > ms) fn(); else this.time.delayedCall(20, tick);
    }; tick();
  }

  /** 뛰어들던 중의 공격: 내려선 다음 닿으면 바로, 멀면 그 자리에서 마저 달려가 침 */
  afterDive(v, t, gap, swing) {
    const a = v.aim, dv = v.dive, t0 = this.time.now, side = v.eRef ? 'e' : 'u', tick = () => {
      if (!this.sys?.isActive() || !v.c?.scene || v.aim !== a) return;
      if (v.dive === dv && !dv.path && dv.i < 1 && this.time.now - t0 < 1800) return void this.time.delayedCall(20, tick);
      if (!t?.c?.scene || t.dying || dv.path || inReach(v, t, gap)) return swing();
      v.dive = null; v.bx = v.c.x; v.by = v.c.y; const [x, y] = whereAt(t, .3), dir = Math.sign(x - v.bx) || 1;
      v.dash = pursuit(dashPlan(x - dir * gap - v.bx, y + 5 - v.by, this.dashWay(side, v.eRef ?? v.uRef, v, t)), t, v, false, 1, gap); this.flankDash(v, t); this.runAnim(v); this.whenDash(v, swing);
    }; tick();
  }

  /** 문을 털러 간 상대가 있으면 모두 그쪽을 봄(힘싸움 중이면 잠깐 돌아봄). 0 = 평소대로 */
  eyeFace(v, x, clash) {
    if (v.guardFace && this.time.now < v.guardFace[1]) return v.guardFace[0];      // 막아선 탱커는 도둑 쪽을 봄
    const s = this.state; if (!siegeOn(s) || s.phase !== 'fight' || sneaking(s, x) || ((clash || sieging(s, x)) && !(v.glance > this.time.now))) return 0; const t = eyedBy(s, x.uid != null ? 'e' : 'u'), w = t && (t.uid != null ? this.uViews.get(t.uid) : this.eViews.get(t.eid)); if (!w?.c?.scene) return 0;
    const r = v.rig?.inst; if (r && ATTACK_MOTIONS.includes(r.motion) && !r.finished && x.uid != null && v.foe !== t.eid) return 0;      // 다른 적을 치는 중이면 그쪽을 봄
    const dx = w.c.x - v.c.x; return Math.abs(dx) < 20 ? 0 : Math.sign(dx);
  }

  /** 기절: 머리 위에 별 세 개가 납작한 원을 그리며 빙글빙글(뒤로 갈 때는 작고 흐리게) */
  stunStars(v, on, dt) {
    if (!on) { if (v.stars) { v.stars.destroy(); v.stars = null; } return; }
    if (!v.stars) {
      // 머리 꼭대기 바로 위: 도트 그림의 맨 윗줄(발 기준) + 받침 높이(아군 30 · 적 holder 34)
      const head = v.rig?.dot && v.rig.view.topY ? (v.holder?.y ?? 30) + v.rig.view.topY() : (v.tag?.y ?? -90);
      const g = this.add.container(0, head - 6);
      for (let i = 0; i < 3; i++) g.add(this.textures.exists('fx-star') ? this.add.image(0, 0, 'fx-star').setScale(0.26) : this.add.text(0, 0, '★', style(16, '#ffe066', { stroke: '#5a3a00', strokeThickness: 3 })).setOrigin(0.5));
      v.c.add(g); v.stars = g; v.starT = 0;
    }
    v.starT += dt;
    v.stars.list.forEach((st, i) => {
      const a = v.starT * 5.5 + (i * Math.PI * 2) / 3, front = Math.sin(a);
      st.setPosition(Math.cos(a) * 24, front * 7);
      st.setAlpha(0.55 + 0.45 * (front + 1) / 2).setScale((st.type === 'Image' ? 0.26 : 1) * (0.78 + 0.22 * (front + 1) / 2)).setAngle(v.starT * 220 + i * 40);
    });
  }

  /** 맞으면 피격 동작(2026-11-27 "공격 받으면 피격 모션 추가"): 기술·막기·쓰러짐 중이거나 공격을 막 휘두르는 중(앞 55%)이면 번쩍임만 */
  hitReact(v, heavy = false, lift = heavy, tier = null) {   // lift: 넘어질 만큼은 아니어도 몸이 들릴 만큼 센 한 방(들이받기·내려찍기)
    const r = v?.rig?.inst; if (!r || v.dive) return; if (guarding(this.state, v.eRef ?? v.uRef ?? {})) { r.hitFlash(0.045); return; }      // 문을 막으러 달려가는 탱커는 웬만해서 안 멈춤
    if (drawnBoss(r) && this.awe.on) { const k = flinch(tier, 0) || (heavy ? 0.45 : 0); r.flashK = k; if (k) r.hitFlash(0.022); } else r.hitFlash(drawnBoss(r) ? 0.022 : heavy ? 0.07 : 0.045);      // 보스는 작은 매에 끄떡없음(번쩍이지 않음)
      // 2026-11-27 "피격시 하얘지는 효과 짧게"
    if (v.drive && !v.drive.contact) return;
    const now = this.time.now; if (now - (v.hitAt ?? -999) < 260) return;
    const m = r.motion, cur = r.cur;
    if (drawnBoss(r) && (!heavy || (m.startsWith('bm_') && !r.finished))) return;   // 덩치 큰 보스: 기술은 맞아도 끝까지 밀어붙이고, 웬만한 매에는 안 움찔
    if (['skill', 'ult', 'block', 'sweep', 'grab', 'fall', 'toss', 'leap', 'down', 'victory', 'dodge'].includes(m) && !r.finished && v.alBit !== m) return;      // alBit = 틈 몸짓으로 하던 막기·깡충은 맞으면 바로 그만둠
    if (v.sortie || (v.dash && (v.dash.t < v.dash.dur * v.dash.arrive || v.dash.t > v.dash.dur * v.dash.leave) && !heavy)) return;      // 달려가는 중에는 번쩍임만(움찔한 자세로 미끄러지지 않게)
    if (v.dash && v.dash.t > v.dash.dur * v.dash.leave) this.landDash(v);
    if (ATTACK_MOTIONS.includes(m) && !r.finished && cur && cur.t / Math.max(0.01, cur.dur) < 0.55 && !heavy) return;
    // 세게 맞으면 앞발이 들릴 만큼 몸이 젖혀짐(우두머리 동작 그림이 있는 동물, 2026-12-24)
    // 층마다 다르게(2026-12-27): 스킬에 맞으면 떠서 한 바퀴 돌고 착지, 강타는 젖혀지거나 넘어짐, 평타는 움찔(두 가지가 번갈아)
    if (tier && !drawnBoss(r)) {
      const boss = !!v.eRef?.boss, want = reactOf(tier, Math.random()), huge = !!v.eRef && (r.dot?.alive?.weight ?? 0) > 1.05, n = (want === 'toss' && (boss || huge || !r.set?.toss) ? 'stagger' : want);      // 바위 거인 같은 덩치는 안 날아가고 젖혀짐
      if (n !== 'hit' && r.anims[n]) { this.alert.shock(v); r.timeScale = 1; r.play(n); v.hitAt = now; if (n !== 'stagger') this.fx.burst?.('puff', v.c.x, v.c.y + 32, n === 'toss' ? 5 : 3, 0xc9b48a); return; }
      if (r.anims.hit) { r.play('hit'); v.hitAt = now; } return;
    }
    if (lift && r.anims.stagger && Math.random() < 0.6) { r.play('stagger'); v.hitAt = now; return; }
    // 세게 맞으면 가끔 넘어졌다 일어남(쓰러짐 장 'fall': 넘어짐 → 잠깐 누움 → 일어남)
    if (heavy && r.anims.fall && Math.random() < 0.45) { r.play('fall'); v.hitAt = now; this.fx.burst?.('puff', v.c.x, v.c.y + 32, 3, 0xc9b48a); return; }
    if (r.anims.hit) { r.play('hit'); v.hitAt = now; }
  }

  /** 넘어뜨리기: 힘싸움에서 밀려나거나 크게 맞은 쪽(쓰러짐 장이 없으면 맞는 동작) */
  knockDown(v) {
    const r = v?.rig?.inst; if (!r || v.dive || v.dying) return;
    if (r.anims.fall) { r.play('fall'); v.hitAt = this.time.now; } else if (r.anims.hit) r.play('hit');
    this.fx.burst?.('puff', v.c.x, v.c.y + 32, 4, 0xc9b48a);
  }

  /** 쉬지 않는 손맛(2026-11-27 "꾸준히 툭툭 때리거나 막거나 끊임없이 뭔가 하게 해 · 가만히 걷고 있지마"):
   *  공격 차례 사이에도 가까운 상대와 툭툭 잽 · 막기 · 발 구르기, 힘싸움은 버티기·들이받기, 멀리 있으면 제자리 준비 동작.
   *  그림 연출만(피해는 규칙의 공격만). */
  /** 쉬는 틈 몸짓 고르기(같은 것을 거푸 하지 않음). taunt = 으름장 비율 */
  idleBit(v, taunt = 0.2) {
    const r = v.rig?.inst; if (!r?.anims.look) return null;
    const q = Math.random(), n = q < taunt ? 'taunt' : q < taunt + (1 - taunt) * 0.6 ? 'look' : 'itch', m = n === v.lastBit ? (n === 'look' ? 'itch' : 'look') : n;
    return (v.lastBit = m);
  }
  /** 정비 중에도 가끔 두리번거리고 몸을 텀 */
  restBit(v, dt) {
    const r = v.rig?.inst; if (!r?.anims.look || r.motion !== 'idle' || v.dragging || v.hop) return;
    v.bitT = (v.bitT ?? 1.5 + Math.random() * 6) - dt; if (v.bitT > 0) return;
    v.bitT = 4 + Math.random() * 7; r.timeScale = 1; r.play(this.idleBit(v, 0.12));
  }
  fidget(v, side, dt, clash) {
    const r = v.rig?.inst; if (!r || v.lunge || v.kick || v.dash || v.cu || v.dying || v.dragging) return;
    if (!clash && r.set?.rdy) {      // 살아 있는 도트: 전투 자세로 서서 잔걸음·땅 긁기·헛잽(alert.js). 응원은 몇 초에 한 번
      if (v.role === 'support' && side === 'u' && r.set.cheer) { v.cheerT = (v.cheerT ?? 1.2 + Math.random() * 2) - (this.realDt || 0) * Math.max(1, this.speed || 1); if (v.cheerT <= 0 && r.motion === 'idle' && !((v.castUntil ?? 0) > this.time.now)) { v.cheerT = 3.2 + Math.random() * 2.4; castAid(this, v, 'cheer', PAL.gold, null, v.uRef); return; } }
      this.alert.fill(v, side === 'u' ? v.uRef : v.eRef, side, dt); return;
    }
    if (v.fidT == null) v.fidT = 0.15 + Math.random() * 0.5;
    v.fidT -= dt;
    if (v.fidT > 0) return;
    const has = (n) => !!r.anims[n], cs = clash && this.state.clashes?.find((q) => (side === 'u' ? q.uid === v.uRef?.uid : q.eid === v.eRef?.eid));
    const foes = side === 'u' ? this.eViews : this.uViews;
    let foe = null, bd = 1e9;
    for (const f of foes.values()) { if (f.dying || !f.c.visible || f.c.alpha < 0.6) continue; const dx = Math.abs(f.c.x - v.c.x); if (Math.abs(f.c.y - v.c.y) < 90 && dx < bd) { bd = dx; foe = f; } }
    if (cs) { const w = side === 'u' ? this.eViews.get(cs.eid) : this.uViews.get(cs.uid); if (w?.c?.visible && !w.dying) { foe = w; bd = Math.abs(w.c.x - v.c.x); } }
    const near = !!clash || (foe && bd < 220), dir = foe && Math.abs(foe.c.x - v.c.x) > 6 ? Math.sign(foe.c.x - v.c.x) : side === 'u' ? 1 : -1, touch = foe && bd < 168 && Math.abs(foe.c.y - v.c.y) < 64;      // 툭툭 치는 것도 닿는 상대에게만
    const C = this.calm();
    v.fidT = C ? (near ? C.near[0] + Math.random() * (C.near[1] - C.near[0]) : C.far[0] + Math.random() * (C.far[1] - C.far[0])) : near ? 0.36 + Math.random() * 0.36 : 0.8 + Math.random() * 0.8;
    if (C && !near && Math.random() < (C.farIdle ?? 0.6)) return;   // 뒷줄은 대부분 가만히
    const far = ['ranged', 'support'].includes(side === 'u' ? v.role : v.eRef?.style), atk = far && r.set?.shot ? [] : ['attack', 'attack2'].filter(has);      // 원거리·서포터는 빈손 휘두르기를 하지 않음
    const hold = (name, ms, ts = 1) => { if (!has(name)) return false; r.play(name, { loop: !BUSY_MOTIONS.includes(name) });   // 깡충(leap)처럼 하던 동작으로 치는 장은 한 번만(계속 돌면 끝나지 않아 멈춤)
 r.timeScale = ts; v.fillUntil = this.time.now + ms; return true; };
    const answer = (f) => {   // 맞은 쪽: 막거나 움찔
      const fr = f?.rig?.inst; if (!fr || f.dive || f.dying) return;
      if (BUSY_MOTIONS.includes(fr.motion) && !fr.finished) return;
      const q = Math.random(); if (fr.anims.dodge && q > 0.84) fr.play('dodge'); else if (fr.anims.block && q < 0.45) fr.play('block'); else { fr.hitFlash?.(0.03); f.kick = { t: 0, dur: 0.14, px: dir * 5 }; }
    };
    const roll = Math.random();
    if (clash) {
      // 힘싸움: 버티기(막기 자세로 꾹) ↔ 머리로 툭 들이받기
      if (roll < 0.45) { if (!(has('block') && (r.play('block'), true))) hold('move', 420, 0.55); }
      else { if (atk.length && touch) { aimAt(v, foe, this.time.now); r.play(atk[Math.floor(Math.random() * atk.length)]); } v.lunge = { t: 0, dur: 0.2, reach: dir * 12 }; if (foe) this.time.delayedCall(110, () => answer(foe)); }
      return;
    }
    if (near) {
      const jab = !far && has('jab');
      if (roll < 0.55 && touch && (jab || atk.length)) {   // 툭툭 잽
        aimAt(v, foe, this.time.now);
        r.play(jab ? 'jab' : atk[Math.floor(Math.random() * atk.length)]);
        v.lunge = { t: 0, dur: 0.22, reach: dir * Math.max(6, Math.min(18, bd - 86)) };
        if (foe && bd < 170) this.time.delayedCall(130, () => {
          if (!foe.c.scene || !v.c.scene) return;
          const C2 = this.calm(), now2 = this.time.now;
          if (!C2 || now2 - (this.jabFxAt ?? -1e9) > C2.jabGap * 1000) { this.jabFxAt = now2; this.fx.pfx?.('hit-spark', (v.c.x + foe.c.x) / 2, Math.min(v.c.y, foe.c.y) - 24, { scale: 0.2, alpha: 0.8, depth: 1300, cap: 24, flip: dir < 0 }); }
          answer(foe);
          if (Math.random() < 0.25) sfx('hold');
        });
      } else if (roll > 0.9 && has('dodge')) r.play('dodge');      // 뒤로 훌쩍 물러나 노려봄
      else if (roll < 0.8) { if (!(has('block') && (r.play('block'), true))) { hold('move', 300, 1.2); v.lunge = { t: 0, dur: 0.3, reach: -dir * 10 }; } }   // 막기 · 뒤로 반 발
      else { hold('move', 320, 1.3); v.lunge = { t: 0, dur: 0.32, reach: dir * 10 }; }   // 발 구르며 앞으로
      return;
    }
    // 멀리(뒷줄): 제자리 준비 — 깡충 · 몸풀기 · 막기 자세. 서포터는 틈날 때마다 응원
    if (v.role === 'support' && r.set?.cheer && !((v.castUntil ?? 0) > this.time.now)) { if (roll < .75) castAid(this, v, 'cheer', PAL.gold, null, v.uRef); return; }
    const bit = this.idleBit(v, far ? 0.1 : 0.3); if (bit && roll < 0.72) { r.play(bit); return; }      // 두리번 · 몸 털기 · 으름장
    if (roll < 0.4) { if (!hold('leap', 380)) hold('move', 300, 1.2); v.lunge = { t: 0, dur: 0.36, reach: dir * 8 }; }
    else if (roll < 0.65 && has('block')) r.play('block');
    else if (roll < 0.8 && atk.length) r.play(atk[0]);
  }

  /** 등 뒤 공격 연출: 멘트 + 주황 일격 + 살짝 흔들림(추가 피해는 규칙에서 ×1.3) */
  backstabFx(t, fromRight) {
    if (!t) return;
    this.say(t.c.x, t.c.y - 128, '🗡 등 뒤 공격!', 0xff9f43, { size: 20, hold: 650, force: true });
    this.fx.impact(t.c.x, t.c.y - 24, 0xff7a2e, 1.4);
    this.fx.slash(t.c.x - 8, t.c.y - 14, 0xffb05a); this.time.delayedCall(70, () => this.fx.slash(t.c.x + 8, t.c.y - 30, 0xffb05a));
    t.kick = { t: 0, dur: 0.24, px: fromRight ? -30 : 30 };
    this.cameras.main.shake(110, 0.005);
    sfx('slam');
  }

  /** 속성·지형 효과가 날 때 개체마다 반응: good 유리(초록 고리·▲) / bad 불리(움찔·💦·▼) / none 무덤덤(…) */
  react(v, kind, side, label) {
    if (!v || v.dying) return;
    const now = this.time.now; if (now - (v.reactAt ?? -999) < 700) return;
    v.reactAt = now;
    const x = v.c.x, y = v.c.y;
    if (kind === 'good') {
      this.fx.ring(x, y + 26, 0x9cff6b, 1.1, 420); this.fx.burst?.('spark', x, y - 40, 6, 0x9cff6b);
      this.floatAt(x, y - 140, label ?? '▲ 유리', '#9cff6b', 21);
    } else if (kind === 'bad') {
      this.floatAt(x, y - 140, label ?? '▼ 불리 💦', '#ff8a7a', 21);
      v.kick = { t: 0, dur: 0.22, px: side === 'u' ? -12 : 12 };
      this.hitReact(v, false);
    } else this.floatAt(x, y - 136, label ?? '…', '#b8c2d0', 20);
  }

  /** 상성 글자: 효과 굉장! / 별로… / 🍖 사냥! (한 자리에 겹치지 않게) */
  effWord(x, y, eff, hit = null) {
    const now = this.time.now;
    this.effAt ??= 0;
    if (now - this.effAt < 900) return;
    this.effAt = now;
    const H = hit ? mcfg(this.D).hits[hit] : null;
    const W = { strong: [H ? `${H.icon} ${H.name} 잘 들어!` : '효과 굉장!', '#ffe066', 22], weak: [H ? `${H.icon} ${H.name} 안 들어…` : '별로…', '#9aa7b8', 15], prey: ['🍖 사냥!', '#ff9f6b', 19], fear: ['벌벌…', '#9fd3ff', 15] }[eff];
    if (!W) return;
    if (eff === 'strong' || eff === 'prey') this.fx.sfxWord(x, y, W[0], W[1], W[2]); else this.floatAt(x, y, W[0], W[1], W[2]);
  }

  dmgNumber(x, y, d, heavy) {
    if (!this.textGate(heavy ? 2 : 1, 700)) return;
    const t = this.add.text(x + Phaser.Math.Between(-8, 8), y, String(Math.round(d)), style(heavy ? 34 : 20, heavy ? '#ffe066' : '#ffffff', { stroke: heavy ? '#7a2a00' : '#000', strokeThickness: heavy ? 7 : 4, fontStyle: 'bold' })).setOrigin(0.5).setDepth(1700).setScale(heavy ? 1.7 : 1.25);
    this.tweens.add({ targets: t, scale: 1, duration: 130, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - (heavy ? 46 : 30), alpha: 0, delay: heavy ? 450 : 260, duration: 420, onComplete: () => t.destroy() });
  }

  /** 다키스트 던전식 클로즈업: 화면이 어두워지고 공격자·표적이 크게 가운데로 당겨짐, 잠깐 느려짐. */
  /** 슈퍼로봇대전식 3단 필살기 컷(전투를 잠깐 멈춤): ① 시전자 회전하며 확대 + 기술 이름 ② 옆으로 돌진·집중선 ③ 표적 폭발 + 줌아웃.
   *  실제 도트 리그를 큰 판에 다시 그려 씀. 7초에 한 번까지(너무 잦으면 지루함). */
  /** 산군(호랑이 신화급) 전용 필살기(2026-11-27 "산군 이미지 만든거 다시 잘 넣어줘"): 예전 방어전에만 있던 v6 연출
   *  (기 모으기 → 회오리 상승 8방향 → 내려찍기 → 착지 충격파)을 연전에서도. 전투 시계는 그동안 멈춤. 반환 = 착지까지 ms(0이면 못 함) */
  sangunCut(u, v, ev) {
    if (u?.speciesId !== 'tiger' || u.stage !== 'spirit' || this.sangun || !v) return 0;
    const cfg = this.cache.json.get('sangunUlt');
    const keys = ['under', 'char', 'over'].map((k) => 'sangun-ult-' + k);
    if (!cfg?.frames?.length || !keys.every((k) => this.textures.exists(k))) return 0;
    keys.forEach((k) => this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST));
    const [ox, oy] = cfg.canvas?.character_offset_xy ?? [48, 28];
    const cw = cfg.canvas?.width ?? 192, ch = cfg.canvas?.height ?? 144, gy = cfg.ground_baseline_y ?? 104, cx = cw / 2;
    const f0 = cfg.frames[0];
    const under = this.add.sprite(0, 0, keys[0], f0.under_frame).setOrigin(cx / cw, gy / ch);
    const char = this.add.sprite(0, 0, keys[1], f0.char_frame).setOrigin((cx - ox) / 96, (gy - oy) / 96);
    const over = this.add.sprite(0, 0, keys[2], f0.over_frame).setOrigin(cx / cw, gy / ch);
    const x = v.c.x, y = v.c.y + 34;
    const box = this.add.container(x, y, [under, char, over]).setDepth(3010).setScale(3 * this.sizeFix(u));   // 원화 96칸 → 전장 산군 키쯤
    const dim = this.add.rectangle(640, 360, 1400, 800, PAL.shade, 0).setDepth(3005);
    const title = this.add.text(640, 200, `⚡ 산군 필살기 · ${ev.name ?? '어흥'}`, style(26, '#ffe15a', { stroke: '#291a1f', strokeThickness: 7, fontStyle: 'bold' })).setOrigin(0.5).setDepth(3020).setAlpha(0);
    const total = cfg.frames.reduce((a, f) => a + f.duration_ms, 0);
    let land = 0; for (const f of cfg.frames) { land += f.duration_ms; if (f.has_flash) break; }
    v.c.setVisible(false);
    this.paused = total / 1000 + 0.1;
    this.sangun = { cfg, i: 0, ms: 0, el: 0, box, under, char, over, dim, title, v, x, y, k: 3 * this.sizeFix(u) };
    this.sangunFrame(0);
    return land;
  }

  sangunFrame(i) {
    const st = this.sangun, fr = st?.cfg.frames[i];
    if (!fr) return;
    st.under.setFrame(fr.under_frame); st.char.setFrame(fr.char_frame); st.over.setFrame(fr.over_frame);
    if (i === 0) sfx('stance'); else if (i === 1) sfx('dodge');
    else if (fr.has_flash) { sfx('slam'); sfx('roar'); this.cameras.main.flash(120, 255, 240, 200); }
  }

  tickSangun(dt) {
    const st = this.sangun;
    if (!st) return;
    const ms = dt * 1000, fr = st.cfg.frames;
    st.el += ms; st.ms += ms;
    while (st.i < fr.length && st.ms >= fr[st.i].duration_ms) { st.ms -= fr[st.i].duration_ms; st.i++; if (st.i < fr.length) this.sangunFrame(st.i); }
    if (st.i >= fr.length || !st.v.c.scene) {
      this.sangun = null;
      st.box.destroy(); st.dim.destroy(); st.title.destroy();
      if (st.v.c.scene) st.v.c.setVisible(true);
      return;
    }
    // 화면(카메라)은 그대로 두고 연출 묶음만 흔듦 — 확대하면 위아래 메뉴까지 밀려서(2026-11-27 미리보기)
    const k = Math.min(1, st.el / 220), e = 1 - Math.pow(1 - k, 3);
    const [shx, shy] = fr[st.i].shake_px ?? [0, 0];
    st.box.setPosition(st.x + shx * 3, st.y + shy * 3).setScale(st.k * (0.85 + 0.15 * e));
    const d = Math.min(1, st.el / 160);
    st.dim.setFillStyle(PAL.shade, 0.6 * d); st.title.setAlpha(d);
  }

  robotCut(u, ev, targetViews) {
    const now = this.time.now;
    if (now - (this.lastRobot ?? -99999) < 7000) return false;
    this.lastRobot = now;
    const e = this.state.enemies.find((x) => x.eid === targetViews[0]?.eid) ?? this.state.enemies.find((x) => this.eViews.get(x.eid) === targetViews[0]);
    const col = PAL.gold, D = 1.5;
    this.paused = D + 0.05;
    const root = this.add.container(0, 0).setDepth(3000);
    const bg = this.add.graphics();
    bg.fillStyle(PAL.shade, 0.92).fillRect(0, 0, 1280, 720);
    const lines = this.add.graphics();
    root.add([bg, lines]);
    const stageC = this.add.container(640, 360); root.add(stageC);
    // 몸은 발 기준으로 그려지므로 발을 화면 아래쪽(y≈600)에 둠 — 위로 잘리지 않게
    const atkC = this.add.container(-700, 240); stageC.add(atkC);
    const ar = unitRig(this, u, atkC, 0.8);
    if (ar) { ar.view.update(0); ar.inst.setFacing?.(1); }
    else atkC.add(this.add.text(0, 0, STYLE_ICON[styleOf(u)] ?? '⭐', style(160)).setOrigin(0.5));
    const tgtC = this.add.container(420, 240).setAlpha(0); stageC.add(tgtC);
    const tr = e ? enemyRig(this, e, tgtC, 220, 0.7) : null;
    if (tr) { tr.inst.setFacing?.(enemyFaceRig(tr, tr.faceId ?? e.id)); tr.view.update(0); }
    const nameT = this.add.text(640, 110, ev.name ?? '필살기', style(64, '#ffffff', { stroke: '#b8860b', strokeThickness: 12 })).setOrigin(0.5).setAngle(-6).setScale(2.4).setAlpha(0);
    const udesc = ev.desc ?? (this.lastUlt?.uid === u.uid ? this.lastUlt.desc : null);
    const who = this.add.text(640, 176, udesc ? `${u.stats.name} · ${udesc}` : u.stats.name, style(22, '#ffe9a8', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setAlpha(0);
    root.add([nameT, who]);
    let t = 0, phase = 0;
    const speed = (dir, a) => { lines.clear(); for (let i = 0; i < 26; i++) { const y = (i * 53 + t * 900 * (i % 3 + 1)) % 720; const x = (i * 197 + t * 2400 * dir) % 1600 - 160; lines.fillStyle(i % 4 ? 0xffffff : col, a).fillRect(dir > 0 ? x : 1280 - x, y, 140 + (i % 5) * 40, 2 + (i % 3)); } };
    const radial = (a) => { lines.clear(); lines.fillStyle(0xffffff, a); for (let i = 0; i < 36; i++) { const ang = (i / 36) * Math.PI * 2 + t; const r1 = 260 + (i % 3) * 30; lines.fillTriangle(640 + Math.cos(ang) * r1, 360 + Math.sin(ang) * r1, 640 + Math.cos(ang + 0.03) * 900, 360 + Math.sin(ang + 0.03) * 900, 640 + Math.cos(ang - 0.03) * 900, 360 + Math.sin(ang - 0.03) * 900); } };
    // ① 회전하며 날아 들어와 확대
    this.tweens.add({ targets: atkC, x: -260, angle: { from: -40, to: 0 }, scale: { from: 0.6, to: 1.1 }, duration: 380, ease: 'Back.out' });
    this.tweens.add({ targets: nameT, alpha: 1, scale: 1, duration: 220, delay: 120, ease: 'Back.out', onComplete: () => { this.cameras.main.shake(140, 0.006); sfx('clash'); } });
    this.tweens.add({ targets: who, alpha: 1, duration: 200, delay: 260 });
    const upd = this.time.addEvent({ delay: 16, loop: true, callback: () => {
      const d = 0.016; t += d;
      ar?.view.update(d); tr?.view.update(d);
      if (phase === 0) radial(0.12);
      else if (phase === 1) speed(1, 0.55);
      else radial(0.18 * Math.max(0, 1 - (t - 1.0) * 2));
    } });
    // ② 옆으로 돌진(집중선), 공격 동작
    this.time.delayedCall(560, () => {
      phase = 1;
      if (ar) playAttack(ar.inst, 'ult');
      this.tweens.add({ targets: [nameT, who], alpha: 0, duration: 120 });
      this.tweens.add({ targets: atkC, x: 150, scale: 1.05, angle: 8, duration: 260, ease: 'Cubic.in' });
      this.tweens.add({ targets: tgtC, alpha: 1, x: 300, duration: 200 });
    });
    // ③ 표적 폭발 + 줌아웃
    this.time.delayedCall(860, () => {
      phase = 2;
      const flash = this.add.rectangle(640, 360, 1280, 720, 0xffffff, 0.85); root.add(flash);
      this.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
      tr?.inst.hitFlash?.(0.4);
      this.tweens.add({ targets: tgtC, angle: { from: -14, to: 10 }, x: 360, duration: 90, yoyo: true, repeat: 2 });
      const dmg = (ev.hits ?? []).reduce((a, h) => a + (h.dmg ?? 0), 0);
      const big = this.add.text(940, 220, `${dmg}`, style(78, '#ffd84d', { stroke: '#7a1a00', strokeThickness: 12 })).setOrigin(0.5).setScale(0.3); root.add(big);
      this.tweens.add({ targets: big, scale: 1.1, duration: 200, ease: 'Back.out' });
      this.cameras.main.shake(260, 0.014); sfx('slam');
      this.tweens.add({ targets: stageC, scale: 0.85, y: 380, delay: 260, duration: 380, ease: 'Cubic.in' });
    });
    this.time.delayedCall(D * 1000, () => { this.tweens.add({ targets: root, alpha: 0, duration: 160, onComplete: () => { upd.remove(); ar?.view.destroy?.(); tr?.view.destroy?.(); root.destroy(true); } }); });
    return true;
  }

  /** 얼굴 컷에 쓸 그림: 지금 데리고 있는 동물(키메라는 두 부모) */
  cutQueue() { const s = this.state; if (!s || s.duel) return; if (queueCuts(this, [...s.field, ...s.bench].filter(Boolean).flatMap((u) => (u.kind === 'chimera' ? u.parts ?? [] : [u.speciesId]))) && !this.load.isLoading()) this.load.start(); }
  cutInk(ids) { return ids.map((id) => EL_INK[this.D.unitById[id]?.element] ?? 0xffce6e); }
  /** 태어나는 장면: 두 부모의 얼굴이 부딪히고(처음 보는 짝은 길게), 그 빛 속에서 몸이 나타남. 돌려주는 값 = 얼굴 컷이 차지하는 ms */
  birthCut(u, color, sub, sound = null, light = null) {
    const ids = (u.kind === 'chimera' ? u.parts ?? [] : [u.speciesId]).filter((id) => this.D.unitById[id]), body = (inks, quick) => { sound?.(); if (light && !inks) this.cameras.main.flash(300, ...light); this.birthBody(u, color, sub, inks, quick); }; if (!cutsReady(this, ids) || (ids.length > 1 && ids[0] === ids[1])) { body(); return 0; }
    const key = 'b:' + [...ids].sort().join('+') + (u.kind === 'chimera' ? '' : u.grade ?? ''), first = !(this.save.cutSeen ??= {})[key]; if (first) { this.save.cutSeen[key] = 1; this.keepSave(); }
    return faceClash(this, ids, { hold: first ? 780 : 340, ink: this.cutInk(ids), tags: ids.map((id) => this.D.unitById[id].name), depth: 3010, onOpen: () => body(this.cutInk(ids), !first) });
  }
  /** 신화급·키메라 탄생 컷인: 빙글 돌며 커지는 몸 + 붓글씨 이름 + 빛줄기 */
  birthBody(u, color, sub, inks = null, quick = false) {
    const root = this.add.container(0, 0).setDepth(3000);
    const cover = this.add.zone(640, 360, 1280, 720).setInteractive(); root.add(cover);   // 장면이 나오는 동안 뒤의 단추가 눌리지 않게. 이름이 나온 뒤에 누르면 바로 닫힘
    cover.on('pointerup', () => { if (t > 0.95) end(); });
    const bg = this.add.graphics(); bg.fillStyle(PAL.shade, 0.9).fillRect(0, 0, 1280, 720); root.add(bg);
    const rays = this.add.graphics(); root.add(rays);
    const body = this.add.container(640, 600).setScale(0.1).setAngle(-360); root.add(body);   // 발 기준(y 600) — 위로 잘리지 않게
    const rg = unitRig(this, u, body, 0.75);
    if (isTrue(u) && rg) { const h = Math.abs(rg.view.topY?.() ?? 260), A = trueAura(this, u.parts, { h, w: h * 1.2, view: rg.view, max: 2.8, tall: 1, out: () => over }); body.addAt(A.back.setPosition(0, 4), 0); body.add(A.front.setPosition(0, 4)); }
    if (rg) rg.view.update(0); else body.add(this.add.text(0, -60, '✨', style(160)).setOrigin(0.5));
    const tall = rg?.view?.topY ? Math.abs(rg.view.topY()) : 0, big = truthScale(u, gcfg(this.D).bodySize), fit = tall * big > 320 ? Math.max(320 / tall, Math.min(1, 332 / tall)) : big;   // 진키메라는 1.1배(자리가 있을 때만). 큰 키메라가 이름·등급 글자를 가리지 않게
    const three = sub.split('\n').length > 2;   // 글이 석 줄이면(진키메라의 새 스킬) 이름을 올려 겹치지 않게
    const name = brushTitle(this, u.stats.name, { size: 138, a: inks?.[0] ?? color, b: inks?.[1] ?? inks?.[0] ?? color, x: 640, y: three ? 94 : 124 }), nk = name.k * Math.min(1, 1080 / name.w1); name.setScale(nk * 2.6).setAlpha(0);
    const s2 = this.add.text(640, three ? 222 : 228, sub, style(22, '#efe3c8', { stroke: '#000', strokeThickness: 4, align: 'center' })).setOrigin(0.5).setAlpha(0);
    if (u.kind === 'chimera') {
      const d = prepAnimal(u,this.D,this.state);
      const role = this.add.text(640,660,d.role+'   ·   '+d.tip,titleStyle(34,TXT.gold)).setOrigin(.5).setAlpha(0);
      root.add(fitLine(role,1160));
      this.tweens.add({ targets:role,alpha:1,delay:700,duration:200 });
    }
    root.add([name, s2]);
    let t = 0;
    const ev = this.time.addEvent({ delay: 16, loop: true, callback: () => { t += 0.016; rg?.view.update(0.016); rays.clear().fillStyle(color, 0.16); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + t * 0.8; rays.fillTriangle(640, 460, 640 + Math.cos(a - 0.06) * 900, 460 + Math.sin(a - 0.06) * 900, 640 + Math.cos(a + 0.06) * 900, 460 + Math.sin(a + 0.06) * 900); } } });
    this.tweens.add({ targets: body, scale: fit, angle: 0, duration: 700, ease: 'Back.out' });
    this.tweens.add({ targets: name, alpha: 1, scale: nk, delay: quick ? 260 : 460, duration: 170, ease: 'Cubic.in', onComplete: () => { this.cameras.main.shake(200, 0.01); sfx('slam', 1); } });
    this.tweens.add({ targets: s2, alpha: 1, delay: 760, duration: 200 });
    let over = false; const end = () => { if (over) return; over = true; this.tweens.add({ targets: root, alpha: 0, duration: 260, onComplete: () => { ev.remove(); root.destroy(true);
      if (u.kind === 'chimera' && this.state.phase === 'regroup' && !this.tut?.wait && !this.modalOpen &&
          !this.leaving && [...this.state.field,...this.state.bench].includes(u)) this.unitMenu(u);
    } }); };
    this.time.delayedCall(BIRTH_MS - (quick ? 560 : 260), end);
  }

  closeUp(attackers, targets, name, color = 0xffe066, ult = false) {
    if (this.closing) return;
    this.closing = true;
    this.slow = ult ? 0.75 : 0.5;
    this.tweens.add({ targets: this.dim, alpha: 0.6, duration: 120 });
    const all = [...attackers, ...targets].filter(Boolean);
    const hold = ult ? 0.9 : 0.62;
    for (const v of attackers.filter(Boolean)) v.cu = { t: 0, dur: hold + 0.22, z: 0.35, ox: (640 - 70 - (v.c.x - this.offOf(v))) * 0.5, oy: -10 };
    for (const v of targets.filter(Boolean)) v.cu = { t: 0, dur: hold + 0.22, z: 0.2, ox: (640 + 70 - (v.c.x - this.offOf(v))) * 0.3, oy: 0 };
    if (ult) this.fx.cutIn(name, color, '필살기'); else if (attackers[0]) this.say(attackers[0].c.x + (640 - 60 - attackers[0].c.x) * 0.45, attackers[0].c.y - 130, name, color);
    this.cameras.main.shake(ult ? 220 : 120, ult ? 0.006 : 0.003);
    this.fx._banner?.forEach((o) => o.setVisible(false));
    this.time.delayedCall(ult ? 900 : 620, () => {
      this.tweens.add({ targets: this.dim, alpha: 0, duration: 200 });
      this.closing = false;
    });
  }

  /** 이펙트 크기 배율: 어린 < 성장기 < 성체 < 영물·키메라(logic/blowTiers.js). 몬스터는 1 */
  growOf(o, move) { return actionFx(o, gcfg(this.D).fxGrow, move); }
  /** 합체기 얼굴 컷: 그 판에서 처음은 길게(1.4초쯤), 다음부터는 짧게. 보스의 큰 기술을 막을 때나 실시간 대결에서는 안 멈춤 */
  fuseShow(v, u, ev, go) {
    const ids = ev.kit.fuse, now = this.time.now; if (this.live || this.dangerActive() || !cutsReady(this, ids) || now - (this.fuseAt ?? -9999) < 2600) return false;
    const first = !this.fuseSeen.has(u.uid), hold = first ? 1240 : 480; this.fuseSeen.add(u.uid); this.fuseAt = now; this.hitStopT = 0;
    const ms = faceClash(this, ids, { hold, ink: this.cutInk(ids), name: ev.name, sub: ids.map((id) => this.D.unitById[id].name).join('  ×  '), depth: 3010, onOpen: () => { this.paused = 0; if (!this.sys.isActive() || this.leaving) return; if (v.c?.scene) v.hlUntil = Math.max(v.hlUntil ?? 0, this.time.now + 1100); go(); this.cameras.main.shake(300, 0.012); } });
    this.paused = Math.max(this.paused ?? 0, ms / 1000 + 0.3); return true;
  }
  unitAct(ev, presented = false, cast = this.lastUlt) { return this.fx.sized(this.growOf(this.state.field.find((x) => x.uid === ev.uid), ev.move), () => this.unitActNow(ev, presented, cast)); }
  unitActNow(ev, presented, cast) {
    if (ev.style === 'support' && ev.melee) ev = { ...ev, melee: false };   // 응원꾼: 제자리에서 약한 원거리 공격(2026-12-13 "서포터 열은 먼거리 왔다갔다 하지 말고")
    const s = this.state, v = this.uViews.get(ev.uid), u = s.field.find((x) => x.uid === ev.uid);
    if (!v || !u) { this.clar?.release(ev.seq); return; }
    const tv = ev.eid != null ? this.eViews.get(ev.eid) : null, tier = tierOf(ev);
    const targets = (ev.hits ?? []).map((h) => this.eViews.get(h.eid)).filter(Boolean);
    const ultKind = ev.move === 'ult' ? (cast?.uid === ev.uid ? cast.kind : u.kind === 'chimera' ? u.parts?.[0] : u.speciesId) : null;
    // 필살기: 확대 화면 대신 전장에서 바로(2026-12-25 "클로즈업 말고 … 하이라이트에 이어서 어떤 일이 일어나는지 딱 보이게")
    if (!presented && ev.move === 'ult' && this.stageFx.start(v, u, ev, ultKind, () => this.unitAct(ev, true, cast))) {
      this.lastUltCut = this.time.now;
      return;
    }
    if (!presented && ev.kit?.fuse && !ev.relay && this.fuseShow(v, u, ev, () => this.unitAct(ev, true, cast))) return;      // 합체기: 두 부모의 얼굴이 부딪힌 다음 전장에서 터짐
    const kit = ev.kit && this.kitFx.ready(ev.kit) ? ev.kit : null;   // 스킬셋: 종마다 다른 장면(kitFx.js)
    if (ev.hy && !presented && !ev.kit) this.hySide(v, u, ev);      // 하이브리드: 다른 부모의 일을 하는 차례
    const staged = presented && ev.move === 'ult' && this.stageFx.ready(ultKind);
    if (dashBusy(v.dash) && (v.dash.t / v.dash.dur > v.dash.leave || staleDash(v.dash, tv, v))) this.landDash(v);      // 돌아가던 길에 다시 때리거나 표적이 바뀌면 거기서 멈춰 서서 새로 달림
    if (tv ?? targets[0]) aimAt(v, tv ?? targets[0], this.time.now);
    const attackDir = toward(v.c.x,tv?.c.x,facing(v));
    const technique = tv && !v.dive && !v.sortie && huntingMove(u, ev, v.huntTurn ?? 0, dashBusy(v.dash));
    if (technique) {
      v.huntTurn = (v.huntTurn ?? 0) + 1;
      ev = { ...ev, technique, melee: technique !== 'shot' };
    }
    // 힘싸움 짝인데 아직(또는 잠깐) 떨어져 있으면 제자리에서 허공을 치지 않고 달려가서 침
    const apart = !!tv && !!clashOfU(s, u.uid) && (Math.abs(tv.c.x - v.c.x) > 230 || Math.abs(tv.c.y - v.c.y) > 90);
    const front = tv && !apart && ev.style === 'bruiser' && ev.melee && !v.dive && !v.sortie &&
      (ev.move === 'a1' || ev.move === 'a2') && clashOfU(s, u.uid)?.eid === ev.eid;
    if (v.sumo && v.rig) { v.sumo = null; v.rig.inst.timeScale = 1; }
    if (['a1','a2'].includes(ev.move)) {
      const turn=v.attackTurn ?? 0;
      v.attackTurn=turn+1;
      ev={...ev,strike:strikeFor(u,turn,ev)};
    }
    // 우두머리 공격(큰 동작 그림이 있는 동물): 코드 기울기는 줄이고, 닿는 순간 연출을 크게
    const ar = v.rig?.inst, alpha = ev.melee && ar?.set ? alphaClip(ar, ['skill', 'el'].includes(ev.move) ? 'skill' : ev.strike ? attackClip(ar, ev.strike, ev.move === 'a2') : null) : null;
    // 영물·키메라 시그니처 필살기: 다가가 들이받는 대신 제 필살기를 전장에서 그대로(ultField.js). 닿기까지 fu ms
    const fu = !staged && ev.move === 'ult' && this.ultField?.can(u, ultKind) ? this.ultField.start(ultKind, u, v, this.ultField.foes(targets, tv, ultKind === 'monkey', ev.seq), s.field.filter((q) => !q.down && !q.resting).map((q) => this.uViews.get(q.uid)).filter(Boolean), presented) : null;
    const far = fu == null && !ev.melee ? shotClip(ar, ev.move) : null;      // 쏘는 동작 그림(shot·shot2)
    if ((alpha || far) && ev.strike) ev.strike = softStrike(ev.strike);
    const hitClip = !ar?.anims ? 'idle' : far ? far : ['skill', 'el', 'ult'].includes(ev.move) ? (ar.anims[ev.move === 'ult' ? 'ult' : 'skill'] ? (ev.move === 'ult' ? 'ult' : 'skill') : 'attack') : ev.strike && ar.set ? attackClip(ar, ev.strike, ev.move === 'a2') : (ev.move === 'a2' ? ar.rig.attacks?.[1] : ar.rig.attacks?.[0]) ?? 'attack';
    const gap = tv && ev.melee ? this.gapOf(v, tv, hitClip, ev.strike?.reach ?? 0) + meleeExtra(reachOf(u, this.D)) : 76;
    // 사정거리(2026-12-25): 쏘는 동물은 표적이 닿는 거리까지 다가간 다음 쏨. 응원꾼은 제자리에서, 필살기·힘싸움 중에는 그대로
    const runMs = tv && !ev.melee && ['a1','a2','el'].includes(ev.move) && ev.style !== 'support' && !v.dive && !v.sortie && !clashOfU(s, u.uid) ? this.closeIn(v, tv, reachOf(u, this.D)) : 0;
    const swing=() => {
      const r=v.rig?.inst;
      if(!r || fu != null || (staged && v.ultOwn)) return;   // 무대에서 이미 제 필살기 동작을 하는 중
      if(far) { r.timeScale=1; r.play(far); return; }
      if(!ev.strike || !r.set) return playAttack(r,ev.move);
      r.timeScale=1;
      r.play(attackClip(r,ev.strike,ev.move==='a2'));
    };
    if (fu == null && !staged) this.motionFX.launch(v, tv ?? targets[0], ev, u, ultKind);
    // 등 뒤(왼쪽)의 적을 칠 때는 돌아서서 침(2026-11-27 "브루저 고립되면 우리 캐릭터도 왼쪽 보고 공격"). 그림은 좌우 뒤집기만(다시 그리지 않음)
    if (tv) { v.foe = ev.eid; v.foeAt = this.time.now; }
    v.fillUntil = 0;
    // 멀리 있는 적을 치러 갈 때는 누구든 달려가서 침(2026-12-12 순간이동 없음) — 맞붙은 브루저·원거리는 제자리
    const farMelee = !!tv && !!ev.melee && ev.style !== 'skirm' && (apart || !clashOfU(s, u.uid)) && (Math.abs(tv.c.x - v.c.x)>Math.max(129, gap+34) || !inReach(v, tv, gap));
    const skirmDash = !!tv && !v.dive && ev.move !== 'ult' && (technique
      ? ev.melee && (Math.abs(tv.c.x - v.c.x) > Math.max(106, gap + 26) || Math.abs(tv.c.y - v.c.y) > 48)
      : (!ev.big || (ev.kit?.slot === 'Q' && ev.melee)) && (ev.style === 'skirm' || farMelee));
    if (skirmDash) {
      v.wind = null;
      const far = Math.max(gap, this.bulk(ev.eid) ? 76 + this.bulk(ev.eid) : 0), dx = (tv.bx ?? tv.c.x) - (tv.c.x < v.c.x ? -far : far) - (v.bx ?? v.c.x);
      const dy = (tv.by ?? tv.c.y) + 5 - (v.by ?? v.c.y);
      if (!dashBusy(v.dash)) v.dash = pursuit(dashPlan(dx, dy, { ...this.dashWay('u', u, v, tv), stay: stayFor(ar, hitClip) }),tv,v,false,1,far), v.dash.lead = (this.clipHitAt(ar, hitClip) ?? 0) / 1000, this.flankDash(v, tv);   // 탱커 줄 뒤의 적: 빙 돌아 뛰거나(점프하는 종은) 뛰어넘음
    }
    if (v.rig && skirmDash) {   // 치고 빠지기: 달려가는 동안은 달리기, 닿는 순간 확실하게 한 방(2026-11-27 "딜러가 달려갔으면 확실하게 타격 모션")
      this.runAnim(v);
      this.whenDash(v, () => { if (!v.rig) return; if (ev.move === 'skill') this.castClip(v, ev); else swing(); });
    } else if (v.rig && v.dive) { const act = () => { if (ev.move === 'skill') this.castClip(v, ev); else if (v.rig) swing(); }; if (tv && ev.melee && v.dive.segs && !v.dive.path) this.afterDive(v, tv, gap, act); else this.time.delayedCall(Math.round((v.dive.segs?.[0]?.d ?? 0.4) * 1000), act); }
    else if (v.rig && runMs) { this.runAnim(v); this.whenNear(v, runMs, () => { if (v.rig) swing(); }); }
    else if (v.rig) { if (ev.move === 'skill') this.castClip(v, ev); else swing(); }
    const big = ev.big;
    const color = ev.move === 'ult' ? 0xffd84d : ev.el ? ELEMENT_INK[ev.el] ?? 0xffe066 : 0xffe066;
    // 필살기(2026-11-27 "보는 맛이 있게 적당히, 여러 가지 자주"): 큰 컷은 8초에 한 번, 그 사이엔 가벼운 연출(이름 외침 + 금빛 고리 + 짧은 번쩍)
    const lightUlt = ev.move === 'ult' && (presented || this.dangerActive() || this.live || this.cinema.shot || this.time.now - this.lastUltCut < 8000);
    let sangunLand = 0;
    if (ev.move === 'ult' && !lightUlt) this.lastUltCut = this.time.now;
    if (ev.move === 'ult') this.voice(u);   // 필살기 외침: 그 동물 울음(키메라는 앞 동물)
    // 스킬 이펙트 계획(2026-11-27 "신화급·키메라 스킬 이펙트 화려하게"): 필살기·시간 기술·신화급 속성 공격. 키메라 필살기는 그때 쓴 부위 동물 모양
    let plan = fu == null && !kit && ['ult', 'skill', 'el'].includes(ev.move) ? this.skfx?.plan({ u, move: ev.move, kind: ultKind, name: ev.name, action: ev.action, el: ev.el }) ?? null : null;
    const cutFx = plan && plan.banner !== false ? { ...this.skfx.theme(plan.theme), myth: plan.tier !== 'normal', ...(this.skfx.cfg.banner ?? {}) } : null;
    let fxDelay = 0;
    // 가벼운 필살기 이름은 머리 위 말 대신 가운데 하늘에 이름 띠로(2026-11-27 "가운데 공간에 필살기") — 자리가 없을 때만 예전처럼 머리 위
    if (staged) { /* 이름·고리는 무대가 이미 보여 줌 */ }
    else if (presented) this.fx.ring(v.c.x, v.c.y + 24, color, 1.5, 420);
    else if ((lightUlt || fu != null) && this.dangerActive()) this.ticker(u.stats.name+' · '+(ev.name ?? '필살기'));
    else if (lightUlt || fu != null) { if (!this.mid?.ult(u.stats.name, ev.name ?? '필살기', v.c.x, 0xffd84d, u.kind === 'base' ? u.speciesId : null, u.stage, cutFx, ev.seq)) this.say(v.c.x, v.c.y - 140, `✨ ${ev.name ?? '필살기'}!`, 0xffd84d, { size: 21, hold: 750, force: true }); this.fx.ring(v.c.x, v.c.y + 24, 0xffd84d, 1.5, 520); this.fx.burst?.('star', v.c.x, v.c.y - 50, 8, 0xffe066); if (!plan && fu == null) this.cameras.main.flash(90, 255, 230, 140); }
    else if (ev.move === 'ult' && targets.length && (sangunLand = this.sangunCut(u, v, ev))) { plan = null; /* 산군 전용 v6 연출이 대신함 */ }
    else if (ev.move === 'ult' && targets.length && this.robotCut(u, ev, targets)) { fxDelay = 1450; /* 3단 컷이 대신함 — 컷이 끝나면 전장에서 이펙트 */ } else if (ev.move === 'ult' && targets.length) this.closeUp([v], targets.slice(0, 3), ev.name ?? '기술', ev.move === 'ult' ? 0xffd84d : ev.move === 'skill' ? 0x9cff6b : 0x8fd3ff, ev.move === 'ult');
    // 한 수 한 수가 보이게: 강타·기술·속성 공격은 늘 이름표(2026-11-27 느린 템포)
    else if (ev.relay) { if (kit) this.kitFx.charge(v, kit); }      // 이어치기: 이름은 위 가운데에 반응 이름 하나만
    else if (ev.kit) this.kitCall(v, u, ev, kit);
    else if (ev.hy) { /* 하이브리드 차례의 이름은 hySide가 보여 줌 */ }
    else if (ev.move === 'a2') this.say(v.c.x, v.c.y - 112, `💥 강타!${ev.name ? ' ' + ev.name : ''}`, 0xffb27a, { size: 18, hold: 520 });
    else if (ev.move === 'skill' || ev.move === 'el') this.say(v.c.x, v.c.y - 118, `✨ ${ev.name ?? '스킬'}!`, ev.el ? color : PAL.info, { size: 20, hold: 900, force: true, wide: true });      // 기를 모으는 동안 이름이 떠 있음
    else if (ev.name && big) this.say(v.c.x, v.c.y - 110, ev.name, 0xffffff, { size: 17, hold: 420 });
    // 싸움 모양마다 움직임이 다름
    //  치고 빠지기(근접 딜러·기술): 표적 바로 앞까지 달려가 치고 깡충 돌아옴
    //  힘겨루기(브루저): 맞댄 채로 짧게 들이받음 / 응원·원거리: 제자리에서 살짝
    let hitDelay = big ? 200 : ev.melee ? 120 : 60;
    // 타격감 타이밍(2026-12-11): 그림이 지금 공격을 재생 중이면 그 타격 장까지 남은 시간이 맞는 순간(준비 동작·내딛기도 그 시간에 맞춤)
    let clipMs = v.rig && !skirmDash && !v.dive && !runMs ? this.clipHitMs(v.rig.inst) : null;
    if (front && clipMs > 0) {
      const targetMs = Math.max(clipMs, (ev.move === 'a2' ? 310 : 245) / this.speed);
      v.rig.inst.timeScale *= clipMs / targetMs;
      clipMs = targetMs;
    }
    if (clipMs != null) hitDelay = Math.round(Math.min(1500, Math.max(70, clipMs)));
    // 손맛 2단계 준비 동작: 큰 한 방은 뒤로 살짝 움츠렸다가(반짝) 튀어 나가며 침 — 맞는 순간(0.2초)에 앞으로 뻗음
    if (fu == null && big && !skirmDash && !sangunLand && !v.dive && !fxDelay && !(plan && plan.move !== 'el')) {
      v.lunge = null; v.wind = { t: 0, dur: this.windDur(hitDelay), back: 22, reach: tv && ev.melee ? this.stepIn(v, tv, gap, 60) : 26, dir: attackDir };
      this.fx.burst?.('spark', v.c.x + 14, v.c.y - 46, 2, 0xffffff);
    }
    let drive;
    if (fu != null) hitDelay = Math.round(fu / Math.max(.2, this.rigRate()));
    else if (front) {
      if (clipMs == null) hitDelay = 245 / this.speed;
      v.wind = v.lunge = null;
      v.strikeTurn = (v.strikeTurn ?? 0) + 1;
      drive = v.drive = drivePlan((tv.bx ?? tv.c.x) - (v.bx ?? v.c.x), hitDelay, ev.move === 'a2', v.strikeTurn, this.speed, gap);
      this.motionFX.windUp(v, tv, drive);
    } else if (sangunLand) hitDelay = sangunLand;   // 산군: 내려찍어 땅에 닿을 때
    else if (v.dive) hitDelay = Math.round((v.dive.segs[0]?.d ?? 0.4) * 1000) + 40;   // 뛰어드는 중: 도착해서 침
    else if (skirmDash) {
      v.lunge = null;
      { const atkHit = v.rig ? this.clipHitAt(v.rig.inst, ev.strike && v.rig.inst.set ? attackClip(v.rig.inst,ev.strike,ev.move==='a2') : ev.move === 'a2' ? (v.rig.inst.rig.attacks?.[1] ?? 'attack') : (v.rig.inst.rig.attacks?.[0] ?? 'attack')) : null;
        hitDelay = arrivalMs(v.dash) + (atkHit != null ? Math.round(atkHit) - 40 : 110); }   // 닿아서 휘두른 주먹이 맞는 때(그림의 타격 장)
      this.fx.burst?.('puff', v.c.x - 10, v.c.y + 32, 4, 0xd9c49a);
    } else if (!big && ev.style === 'bruiser' && clashOfU(s, u.uid)) {
      v.lunge = { t: 0, dur: clipMs != null ? Math.min(0.6, Math.max(0.18, (2 * clipMs / 1000) * this.rigRate())) : 0.24, reach: 18 * attackDir };
      if (clipMs == null) hitDelay = 90;
    } else if (!big) {
      const tx = tv ? tv.c.x : v.c.x + 200;
      v.lunge = { t: 0, dur: clipMs != null ? Math.min(0.7, Math.max(0.2, (2 * clipMs / 1000) * this.rigRate())) : ev.melee ? 0.34 : 0.22, reach: ev.melee ? attackDir*(tv ? this.stepIn(v, tv, gap, 70) : 20) : attackDir * (ev.style === 'support' ? 14 : 26) };   // 살짝 닿을 만큼 다가가 침 — 가장 멀리 나간 순간 = 그림의 타격 장(2026-12-11)
    }
    // 강타(a2)도 준비 동작: 다가가 치는 경우만(달려가는 치고 빠지기·뛰어들기는 그 몸놀림이 준비 동작)
    if (ev.move === 'a2' && !big && v.lunge && !v.dash && !v.dive && !sangunLand && (u.deepT ?? 0) <= s.time) {
      if (clipMs == null) hitDelay = Math.max(hitDelay, 180);
      v.wind = { t: 0, dur: this.windDur(hitDelay), back: 18, reach: tv && ev.melee ? this.stepIn(v, tv, gap, 70) : 26, dir: attackDir }; v.lunge = null;
      this.fx.burst?.('spark', v.c.x + 14, v.c.y - 46, 2, 0xffffff);
    }
    if (v.lunge && !ev.melee && !big && tv) {
      v.lunge = null;
      v.wind = { t: 0, hop:ev.style==='support'?20:12, dur: Math.max(100, clipMs ?? hitDelay) / 700, back: 13,
        dir: tv.c.x < v.c.x ? -1 : 1, reach: ev.style === 'support' ? 14 : 21 };
    }
    if (far) { v.lunge = v.wind = null; v.castUntil = 0; }      // 몸놀림은 쏘는 그림에 다 들어 있음
    if (runMs) { v.lunge = v.wind = null; clipMs = hitDelay = Math.round(runMs + (v.rig ? this.clipHitAt(v.rig.inst, hitClip) ?? 120 : 60)); }   // 다가간 다음 쏨
    if (v.ring) { v.ring.setStrokeStyle(3, COLORS.gold, 1); this.tweens.add({ targets: v.ring, alpha: { from: 1, to: 0 }, duration: 500, onComplete: () => v.ring.setAlpha(1).setStrokeStyle(3, COLORS.gold, 0) }); }
    // 적진 깊숙이 파고든 딜러: 몰아치기(짧은 찌르기 세 번 + 베기 자국) — 적극적으로 딜 넣는 손맛
    if (!technique && ev.melee && (u.deepT ?? 0) > s.time && tv && !big) {
      for (let k = 1; k <= 2; k++) this.fx.soon(k * 120, () => { if (!v.c.scene) return; v.lunge = { t: 0, dur: 0.13, reach: 20 * attackDir }; this.slashFx(tv.c.x - 6, tv.c.y - 20, k); tv.kick = { t: 0, dur: 0.12, px: 8 * attackDir }; });
      this.slashFx(tv.c.x - 6, tv.c.y - 20, 0);
      if (Math.random() < 0.4) this.say(v.c.x, v.c.y - 120, '⚡ 몰아치기!', PAL.gold, { size: 16 });
    }
    const launched = fu == null && !ev.melee && !!tv && ev.move !== 'skill';   // 투사체를 쏘는 공격인가
    // 막타가 닿을 때 쓰러지게(2026-12-02): 규칙에선 이미 쓰러졌어도 그림은 맞는 순간까지 버팀(최대 2초)
    for (const h of ev.hits ?? []) { const eS = s.enemies.find((e) => e.eid === h.eid), hv = this.eViews.get(h.eid); if (hv && !hv.dying && (!eS || eS.hp <= 0)) hv.holdDeath = this.time.now + 2000; }
    const fxCtx = () => ({ seq: ev.seq, at: [v.c.x, v.c.y], targets: (ev.hits ?? []).map((h) => this.eViews.get(h.eid)).filter((t) => t?.c?.scene).map((t) => [t.c.x, t.c.y]), allies: [...this.uViews.values()].filter((a) => a.c?.scene).map((a) => [a.c.x, a.c.y]) });
    const stroke=ev.strike && beginStroke(v,ev.strike,attackDir,hitDelay,this.speed);
    // 큰 동작은 준비가 길어 닿기까지 0.26초가 넘음 → 그 전에 상대가 먼저 움찔하지 않게 닿는 때를 알려 둠
    // 준비: 강타는 짧게 힘을 모으고, 스킬은 바닥 고리와 빛 알갱이가 몸으로 모여듦(그림의 준비 동작이 끝날 때까지)
    if (GATHER[tier] && !ev.boss && fu == null && !staged && hitDelay > 160) { const wait = skirmDash || runMs ? Math.max(0, hitDelay - (v.rig ? this.clipHitAt(v.rig.inst, hitClip) ?? 300 : 300)) : 0, ink = tier === 'skill' ? (ev.el ? color : 0x9fe8ff) : ev.strike?.ink ?? 0xffb27a; if (wait) this.fx.soon(wait, () => { if (v.c.scene) this.motionFX.gather(v, hitDelay - wait, ink, GATHER[tier]); }); else this.motionFX.gather(v, hitDelay, ink, GATHER[tier]); if (tier === 'skill') this.time.delayedCall(wait, () => { if (v.c.scene) sfx('gust'); }); }
    if (alpha && !launched) for (const h of ev.hits ?? []) { const hv = this.eViews.get(h.eid); if (hv) hv.blowAt = this.time.now + hitDelay + 120; }
    if (alpha && !launched) { v.alphaFrom = this.time.now + Math.max(0, hitDelay - 210); v.alphaUntil = this.time.now + hitDelay + 20; v.alphaInk = ev.strike?.ink ?? color; if (tier !== 'basic') this.time.delayedCall(Math.max(0, hitDelay - 260), () => { if (v.c.scene) sfx('alphaSwing'); }); }
    const impact = this.fx.keep(() => {
      if (fu != null || staged) this.ultfx?.settle(this.D.ultimates?.species?.[ultKind]?.kind ?? ultKind, ev.seq);
      if (!launched) releaseStroke(v,stroke);
      if(ev.move==='ult')this.ultfx?.finish(ev.seq);
      if(ev.echo)onSlimeEcho(this,ev.echo);
      if (ev.relay) this.relay?.landed(ev.seq);
      if (drive && v.drive === drive) { drive.contact = true; drive.elapsed = 0; }
      if (fu == null && !staged) areaFx(this, ev.area);
      for (const link of ev.links ?? []) {
        const dst = link.uid != null ? this.uViews.get(link.uid) : this.eViews.get(link.eid);
        if (!dst?.c?.scene) continue;
        this.motionFX.aid(v,[dst],'link');
        this.fx.ring(dst.c.x,dst.c.y+28,0x74ffd6,1.1,420);
        this.say(v.c.x,v.c.y-132,link.name,0x80ffdc,{size:18,hold:520});
      }
      // 숫자·체력바·연결은 체력 장부에서(뜨는 숫자 = 실제 줄어든 체력). 신화급·키메라 기술은 속성 색 큰 숫자 모양
      this.clar?.release(ev.seq, drive ? { frontline: true } : plan && plan.tier !== 'normal' && plan.move !== 'el' ? { plan } : tier === 'heavy' ? { heavy: true } : null);
      // 손맛 1단계(2026-12-02): 맞는 반응 3단계 — 약하게(살짝 밀림·하얗게) · 세게(크게 밀림·먼지·멈칫) · 쓰러뜨림(튕겨 나감·길게 멈칫)
      let blow = null;   // 우두머리 한 방 수치
      let feel = 0;   // 이번 한 방에서 가장 센 단계(0 약 · 1 셈 · 2 쓰러뜨림)
      for (const h of ev.hits ?? []) {
        const t = this.eViews.get(h.eid);
        if (!t) continue;
        const eS = s.enemies.find((e) => e.eid === h.eid);
        if (ev.weapon) weaponImpact(this,t,ev.weapon,h);
        const heavy = (ev.weapon?.proc && ev.weapon.eid===h.eid) || big || ev.move === 'a2' || h.dmg >= 0.18 * (eS?.maxHp ?? 1e9);   // 강타는 늘 세게 맞은 반응(크게 밀림·먼지) — 기본기와 다르게 보이게
        const kill = !eS || eS.hp <= 0 || t.dying;
        feel = Math.max(feel, kill ? 2 : heavy ? 1 : 0);
        if (kill) {   // 쓰러질 때 더 멀리 튕김 + 막타 하이라이트 → 그때 쓰러짐
          t.killPow = heavy ? 1.6 : 1.25;
          if (!t.hlDone) { t.hlDone = true; this.killHighlight(v, t, big); }
          if (t.holdDeath) { t.holdDeath = 0; if (!t.dying && t.c.scene && t.eRef) this.enemyDeath(t, t.eRef); }
        }
        // 피해 숫자는 체력 장부(clarity)가 맞는 순간에 띄움. 차분한 전투 기준(체력 calm.dmgPct 이상·약점·큰 기술만)도 clarity가 따름
        if (!staged && !kit) this.fx.hit(t.c.x, t.c.y - 10, heavy ? 'orange' : 'white', heavy);   // 필살기 무대는 제 터짐 그림이 있음
        if (ev.el && !ev.relay) this.react(t, h.eff === 'strong' ? 'bad' : h.eff === 'weak' ? 'good' : 'none', 'e', h.eff === 'strong' ? '▼ 약점! 💦' : h.eff === 'weak' ? '▲ 버팀' : '…');
        else if (h.gap) this.floatAt(t.c.x, t.c.y - 128, '⚡ 빈틈!', '#ffe066', 20);
        else if (!h.hunt && (h.eff === 'strong' || h.eff === 'prey' || (h.eff === 'weak' && Math.random() < 0.35))) this.effWord(t.c.x, t.c.y - 128, h.eff, h.hit);
        const mine = alpha && !launched && (h.eid === ev.eid || !blow) ? alphaPlan(alpha, { kill, heavy, tier, grow: this.growOf(u,ev.move), since: this.time.now - (this.alphaAt ?? -9999) }) : null;
        if (mine) { t.blowAt = 0; blow = mine; if (mine.dim) this.alphaAt = this.time.now; }
        if (fu == null && !staged && !kit) this.motionFX.connect(v, t, mine ? { ...ev, alpha: mine, ...(tier === 'skill' && ev.el && { ink: color }) } : ev, heavy, h.eid === ev.eid ? drive : null);
        t.ring.setStrokeStyle(3, 0xff6b5a, 1); this.tweens.add({ targets: t.ring, alpha: { from: 1, to: 0 }, duration: 380, onComplete: () => t.ring.setAlpha(1).setStrokeStyle(3, 0xff6b5a, 0) });
        t.kick = { t: 0, hop:Math.max(drive?17:heavy?14:5,ev.strike?.hop ?? 0),dur: drive ? .31 : kill ? .23 : .215, px: (t.c.x >= v.c.x ? 1 : -1) * Math.max(drive ? (kill || heavy ? 51 : 27) : kill ? 34 : heavy ? 26 : 10,ev.strike?.knock ?? 0) };
        if (mine) { const k = t.kick; k.px = Math.sign(k.px) * (tier === 'basic' ? mine.knock : Math.max(Math.abs(k.px), mine.knock)); k.hop = tier === 'basic' ? mine.hop : Math.max(k.hop, mine.hop); k.dur = tier === 'basic' ? 0.2 : Math.max(k.dur, 0.34); }
        this.hitReact(t, tier !== 'basic' && (heavy || !!mine?.big), undefined, tier);
        if (heavy && !kill && !t.dying && !staged) this.fx.burst?.('puff', t.c.x + 10, t.c.y + 34, 3, 0xc9b48a);   // 발밑 먼지
        if (ev.back && h.eid === ev.eid) this.backstabFx(t, v.c.x > t.c.x);
      }
      if (ev.el) try { this.fx.element(ev.el, [v.c.x, v.c.y], targets.map((t) => [t.c.x, t.c.y])); } catch { /* */ }
      if (plan?.move === 'el') try { this.skfx.accent(plan, fxCtx()); } catch { /* */ }
      if (ev.move === 'skill' && ev.action) try { this.fx.skillFx(ev.action, [v.c.x, v.c.y], targets.map((t) => [t.c.x, t.c.y]), { allies: [...this.uViews.values()].map((a) => [a.c.x, a.c.y]) }); } catch { /* */ }
      if (big || drive?.high || ev.strike?.k==='slam') sfx('slam'); else if (ev.melee) sfx('hit'); else if (!launched) sfx('shoot');   // 날아가는 공격은 쏠 때 한 번만(맞을 때 또 울리지 않음)
      const atk = animalSfxSpecies(u); if (atk) sfx('voice_' + atk + '_attack');   // 기본 동물만(키메라 제외). 연사는 종마다 0.55초
      // 재질 겉소리(손맛 2단계): 맞은 적 몸에 따라 딱·쿵·샤랑·뽀용·챙. 날아간 공격도 세게 맞았을 땐 얹음
      const m0 = (ev.hits ?? []).map((h) => materialOf(s.enemies.find((e) => e.eid === h.eid)?.id ?? this.eViews.get(h.eid)?.eRef?.id)).find(Boolean);
      if (m0 && (ev.melee || big || feel > 0)) sfx(MAT_SFX[m0]);
      this.hitFeel(feel, big, !!(plan?.hitStop > 0));
      if (!blow && launched && tier !== 'basic' && !staged) { const T = TIERS[tier]; this.cameras.main.shake(T.shake[0], T.shake[1] * 0.6); if (tier === 'skill') sfx('alphaHit'); vibe(T.vibe * 0.7); }      // 쏜 강타·스킬도 층에 맞게 울림
      if (blow) { if (blow.big || blow.kill) sfx('alphaHit'); if (blow.shake) this.cameras.main.shake(...blow.shake); vibe(blow.vibe ?? 18); }
      // 닿은 순간: 친 쪽은 타격 장에서, 맞은 쪽은 움찔한 채로 잠깐 멈칫(가벼운 한 방 55ms · 센 한 방 90ms)
      { const ms = Math.max(blow?.freeze ?? 0, feel >= 1 || big || drive ? 90 : ev.strike?.k==='slam' ? 78 : 55); if (ev.melee || big) this.freeze(v, ms); for (const h of ev.hits ?? []) this.freeze(this.eViews.get(h.eid), ms); }
      if ((ev.hits ?? []).some((h) => this.eViews.has(h.eid))) this.combo();
    });      // 닿을 때도 이 동물의 크기로
    if (staged) this.stageFx.release(ultKind, v, targets, impact);
    else if (kit) this.syncHit(v, () => { if (!v.c.scene) return impact(); this.kitFx.play(v, kit, [...new Set([...targets, ...kit.eids.map((id) => this.eViews.get(id))])], kit.uids.map((id) => this.uViews.get(id)), impact); }, skirmDash || runMs ? Math.max(60, hitDelay - 90) : Math.max(60, Math.min(hitDelay - 90, castMs(ev.kit.slot) / this.rigRate() - 200)));      // 맞아서 동작이 끊겨도 0.25초 안에는 나가게
    else if (plan && plan.move !== 'el') {
      // 기 모으기 → 발동 → 타격(맞는 순간에 원래 피해 숫자·맞는 동작). 투사체 대신 속성 모양이 날아감
      const at = clipMs > 0 && plan.move === 'skill' ? { ...plan, charge: Math.max(plan.charge, hitDelay - plan.travel) } : plan;      // 그림이 치는 때에 맞춰 기를 모음
      const go = () => { if (v.c.scene) this.skfx.play(at, fxCtx(), impact); else impact(); };
      if (fxDelay) this.time.delayedCall(fxDelay, go); else go();
    } else if (launched) {
      // 쏘는 그림의 타격 장(발사 순간)에 소리와 함께 투사체가 떠남 → 날아가 맞는 순간 impact
      const shoot = this.fx.keep(() => { releaseStroke(v,stroke); if (!v.c.scene || !tv.c.scene) { impact(); return; } sfx('shoot'); const atk = animalSfxSpecies(u); if (atk) sfx('voice_' + atk + '_attack'); const row = shotOf(u), strong = ev.move !== 'a1';
        if (flyShot(this, row, muzzle(v, far, toward(v.c.x, tv.c.x, attackDir)), [tv.c.x, tv.c.y - 22], { big: strong, lob: lob(u), n: shotCount(row, ev.move === 'a2'), onHit: impact, size: { basic: 0.88, heavy: 1.12, skill: 1.42, ult: 1.5 }[tier] })) return;
        this.fx.projectile(u.speciesId, v.c.x + toward(v.c.x,tv.c.x,attackDir)*20, v.c.y - 20, tv.c.x, tv.c.y - 10, ev.move === 'ult', impact); });
      if (clipMs != null) this.syncHit(v, shoot, Math.round(clipMs)); else shoot();
    } else if (fu != null && !this.ultField.own) this.time.delayedCall(hitDelay, impact); else this.syncHit(v, impact, hitDelay);
  }

  /** 직접 그린 보스(멧돼지)의 레이드 기술 동작: 막대 시전 = 땅 긁기 → 엄니 쐐기, 돌진 = 앞줄까지 내달려 들이받고 돌아옴, 끊기면 휘청 */
  boarRaid(ev) {
    const v = this.eViews.get(ev.eid), r = v?.rig?.inst; if (!r || !drawnBoss(r) || v.dying || this.state.phase !== 'fight' || (v.eRef && v.eRef.hp <= 0)) return;
    const dir = v.facing || -1, front = () => this.state.field.filter((u) => u.seat != null && u.seat < 3 && !u.down && !u.resting).map((u) => this.uViews.get(u.uid)).filter((x) => x?.c?.scene);
    const at = (x) => ({ x: x.c.x, y: x.c.y, d: x.c.depth });
    if (v.eRef?.id !== 'boss_boar') {      // 다른 보스: 어떤 패턴에 어떤 동작을 쓸지는 config.gauntlet.bossMoves[보스].raid
      const book = bossMoveBook(this.D, v.eRef?.id)?.raid ?? {}, clip = book[ev.type] ? 'bm_' + book[ev.type] : null, busy = !!v.hitQ?.length || this.state.bossWarn?.eid === ev.eid && ev.type !== 'raidPhase', tg = (ev.uids ?? (ev.uid != null ? [ev.uid] : [])).map((u) => this.uViews.get(u)).filter((x) => x?.c?.scene);
      if (ev.type === 'raidCast') { r.timeScale = 1; r.play(r.set.bm_channel ? 'bm_channel' : 'idle', { loop: true }); v.fillUntil = this.time.now + ev.len * 1000 / Math.max(0.5, this.speed); }
      else if (ev.type === 'raidInterrupt') { v.fillUntil = 0; r.timeScale = 1; r.play('bm_stagger'); }
      else if (ev.type === 'raidCharge' && clip) { this.drawnCharge(ev, v, r, dir, front, clip); return; }
      else if (clip && r.set[clip] && !busy) { v.fillUntil = 0; r.timeScale = 1; r.play(clip); if (ev.type !== 'raidPhase') r.cur.t = Math.max(0, castBeat(r, clip) - 0.12); }
      kitRaid(this, ev.type, v, tg.map(at), dir); return;
    }
    if (ev.type === 'raidCast') { r.timeScale = 1; r.play('bm_scrape', { loop: true }); v.fillUntil = this.time.now + ev.len * 1000 / Math.max(0.5, this.speed); kitWind(this, 'charge', v, dir, this.rigRate()); }
    else if (ev.type === 'raidInterrupt') { v.fillUntil = 0; r.timeScale = 1; r.play('bm_stagger'); }
    else if (ev.type === 'raidPhase') { r.timeScale = 1; r.play('bm_roar'); v.fillUntil = this.time.now + 1300; kitCast(this, 'thorn', v, [], dir); }
    else if (ev.type === 'raidArmor') { if (!v.hitQ?.length) { r.timeScale = 1; r.play('bm_stomp'); kitHit(this, 'stomp', v, null, [], dir); } }
    else if (ev.type === 'raidCastDone') { v.fillUntil = 0; const t = this.uViews.get(ev.uid); r.timeScale = 1; r.play('bm_gore'); r.cur.t = castBeat(r, 'bm_gore') - 0.02; if (t?.c?.scene) { kitCast(this, 'tusk', v, [at(t)], dir); t.kick = { t: 0, dur: 0.5, px: dir * 40, hop: 90 }; this.hitReact(t, true); } }
    else if (ev.type === 'raidCharge') this.drawnCharge(ev, v, r, dir, front, 'bm_charge');
  }  /** 그림이 있는 보스의 돌진: 뒤로 당겼다가 앞줄까지 내달려 들이받고 돌아옴. 숫자는 들이받는 순간에 */
  drawnCharge(ev, v, r, dir, front, clip) {
    const at = (x) => ({ x: x.c.x, y: x.c.y, d: x.c.depth });
      const line = front(), x = line.length ? Math.max(...line.map((q) => q.c.x)) + 118 : v.c.x + dir * 160, y = line.length ? line.reduce((n, q) => n + q.c.y, 0) / line.length : v.c.y; let next = 0;
      v.bmNext = null; v.hitQ = [];
      if (ev.seq != null) this.clar?.holds.set(ev.seq, { rows: [], opts: null, until: this.time.now + 2600, auto: true });   // 숫자는 들이받는 순간에(아래 release)
      this.startDive(v, [{ d: 0.34, to: 'stay', enter: () => { r.timeScale = 1.4; r.play(clip); kitWind(this, clip.slice(3), v, dir, 1.4); } },
        { d: 0.36, to: [Math.min(v.c.x, x), y], enter: () => { r.timeScale = 1.2; r.play('run', { loop: true }); next = this.time.addEvent({ delay: 90, repeat: 5, callback: () => v.c?.scene && boarRunDust(this, v, dir) }); } },
        { d: 0.62, to: 'stay', enter: () => { next?.remove?.(); r.timeScale = 1; r.play(clip); r.cur.t = castBeat(r, clip) - 0.03; const hit = front(); kitCast(this, 'lane', v, hit.map(at), dir); for (const q of hit) { q.kick = { t: 0, dur: 0.42, px: dir * (ev.held ? 18 : 48), hop: ev.held ? 12 : 46 }; this.hitReact(q, true); } this.clar?.release(ev.seq); } },
        { d: 0.6, to: 'home', enter: () => { r.timeScale = 1.3; r.play('move', { loop: true }); } }]);
  }


  enemyAct(ev) { return this.fx.sized(this.growOf(this.eViews.get(ev.eid)?.eRef, ev.move), () => this.enemyActNow(ev)); }
  enemyActNow(ev) {
    if (ev.style === 'support' && ev.melee && !ev.clash) ev = { ...ev, melee: false };   // 적 응원꾼도 제자리에서
    const v = this.eViews.get(ev.eid), t = this.uViews.get(ev.uid);
    if (!v) { this.clar?.release(ev.seq); return; }
    // 서로 지키기: 탱커가 노려진 친구 앞으로 뛰어들고, 적의 한 방은 내려선 그 자리에 맞음
    const guarded = ev.cover != null && !ev.cov ? this.uViews.get(ev.cover) : null, cov = ev.cov ?? (guarded?.c?.scene && t?.c?.scene ? this.guardActs.leap(t, guarded, v, ev) : null);
    if (cov && !ev.cov && (!ev.melee || Math.hypot(v.c.x - cov.x, v.c.y - cov.y) < 170)) return cov.before(ev.melee ? 240 : 430, () => v.c?.scene ? this.enemyAct({ ...ev, cov }) : this.clar?.release(ev.seq));
    const turn=v.attackTurn ?? 0;
    v.attackTurn=turn+1;
    ev={...ev,strike:strikeFor(v.eRef ?? {},turn,ev)};
    const drawn=!!ev.boss && drawnBoss(v.rig?.inst);
    if (dashBusy(v.dash) && (v.dash.t / v.dash.dur > v.dash.leave || staleDash(v.dash, t, v))) this.landDash(v);
    if (t) aimAt(v, t, this.time.now);
    const runMs = t && !ev.melee && !ev.boss && !ev.clash && ev.style === 'ranged' && !v.dive && !v.sortie && !v.dash ? this.closeIn(v, t, foeReach(v.eRef, this.D)) : 0;   // 쏘는 적도 제 사정거리까지 다가옴
    if(drawn)ev.strike={...stillStroke(ev.strike),clip:ev.bm?'bm_'+ev.bm:null,label:ev.bmName ?? ev.strike.label};
    const clip=attackClip(v.rig?.inst,ev.strike,ev.boss?turn%2:!!ev.heavy), bm=drawn?clip.slice(3):null, tier=tierOf(ev);      // 졸개: 셋째 공격이 강타(규칙이 heavy로 알려 줌)
    this.motionFX.launch(v, t, ev);
    if (ev.style === 'support' && ev.cheer != null) castAid(this, v, 'cheer', PAL.magic, null, v.eRef);      // 덱 대결의 상대 서포터도 쏜 뒤에 응원
    const diving = !!v.dive, arrive = diving ? Math.round((v.dive.segs[0]?.d ?? 0.4) * 1000) : 0;
    // 멀리 서는 그림 보스(박쥐왕·까막 사제…): 손발로 치는 기술은 날아가서 치고 옴(config.bossMoves[보스].dash, 기술에 far가 있으면 제자리에서)
    const kitBook = drawn ? bossMoveBook(this.D, v.eRef?.id) : null, stand = drawn ? 98 + this.bulk(ev.eid) : 92;
    const eGap = drawn ? stand : t && ev.melee ? this.gapOf(v, t, clip) : 84;      // 덩치 큰 보스는 제 몸집에 맞춘 때리는 자리
    const eFar = !!t && !!ev.melee && !ev.boss && (ev.style !== 'skirm' || !!cov) && (cov ? Math.hypot(v.c.x - cov.x, v.c.y - cov.y) > eGap + 40 : Math.abs(v.c.x - t.c.x) - eGap > 70 || Math.abs(v.c.y - t.c.y) > 64);   // 멀리 있으면 누구든 달려가서 침(순간이동 없음)
    const kitDash = !!kitBook?.dash && !!t && !!ev.bm && !kitBook.moves?.[ev.bm]?.far && Math.abs(v.c.x - t.c.x) > stand + 36;
    const eDash = !diving && (ev.style === 'skirm' && !drawn || eFar || kitDash) && (!ev.clash || eFar && (Math.abs(v.c.x - t.c.x) > 230 || Math.abs(v.c.y - t.c.y) > 90)) && !!t;
    // 적 돌격대: 우리 뒷줄까지 달려와 치고 빠짐(거리는 dashPlan이 시간에 반영)
    if (eDash) {
      const dx = cov ? cov.x + cov.side * eGap - (v.bx ?? v.c.x) : (t.baseX ?? t.c.x) + (t.c.x > v.c.x ? -eGap : eGap) - (v.bx ?? v.c.x), dy = (cov ? cov.y : t.baseY ?? t.c.y) + 6 - (v.by ?? v.c.y);
      if (!dashBusy(v.dash)) {
        const path = this.dashWay('e', v.eRef, v, t);
        if (cov) path.speed = Math.min(path.speed, Math.max(150, Math.hypot(dx, dy) / (cov.left() + 0.06)));      // 탱커가 먼저 내려서게
        // Finish contact before the taunt even at 2x. The chase takes over
        // at the landing point, without playing the old return leg.
        const raid = v.eRef?.chase?.victim === ev.uid && !v.eRef.chase.result;
        if (raid) {
          const seconds = .54 / (this.speed * (gcfg(this.D).viewTempo ?? 1));
          path.speed = Math.min(590, Math.max(path.speed, Math.hypot(dx,dy) * (1 + Math.min(.5, Math.abs(path.bow || 0)/260)) / seconds));
        }
        v.dash = pursuit(dashPlan(dx, dy, path),t,v,false,1,eGap); v.dash.lead = v.rig ? (this.clipHitAt(v.rig.inst, clip) ?? 0) / 1000 : 0; if (!ev.boss) this.flankDash(v, t);
        v.dash.handoff = raid;
        if (kitDash) {   // 기술 그림이 끝날 때까지 그 자리에 머묾
          const d = v.dash, a = d.arrive * d.dur, f = arrivalMs(d) / Math.max(1, a * 1000), beat = castBeat(v.rig.inst, clip), one = (this.clipHitAt(v.rig.inst, clip) ?? beat * 1000) / 1000 / Math.max(0.05, beat), whole = v.rig.inst.set[clip].durs.reduce((x, y) => x + y, 0) + (v.rig.inst.set[clip].hold?.sec ?? 0), hold = whole * one / f * 0.94, back = d.dur * (1 - d.leave);
          d.dur = a + hold + back; d.arrive = a / d.dur; d.leave = (a + hold) / d.dur; d.gap = Math.sign(d.gap || 1) * stand;
        }
      }
    }
    const dashArr = eDash && v.dash ? arrivalMs(v.dash) : 0;
    v.fillUntil = 0;
    if (v.rig) v.rig.inst.timeScale = 1;
    if (diving && t && ev.melee && !drawn && v.dive.segs && !v.dive.path) this.afterDive(v, t, eGap, () => { if (v.rig) { v.rig.inst.timeScale = 1; v.rig.inst.play(clip); } });
    else if (diving) this.time.delayedCall(arrive, () => v.rig?.inst.play(clip));
    else if (eDash && v.rig) { if (v.rig.inst.anims.move) { v.rig.inst.play(kitDash && v.rig.inst.set.run ? 'run' : 'move', { loop: true }); v.rig.inst.timeScale = kitDash ? 1.1 : 2; } this.whenDash(v, () => { if (v.rig) { v.rig.inst.timeScale = 1; v.rig.inst.play(clip); } }); }
    else if (runMs && v.rig) { this.runAnim(v); this.whenNear(v, runMs, () => { if (v.rig) { v.rig.inst.timeScale = 1; v.rig.inst.play(clip); } }); }
    else v.rig?.inst.play(clip);
    const tx = t ? t.c.x : v.c.x - 200;
    if(drawn){
      const inst=v.rig.inst, face=toward(v.c.x,tx,-1);
      if(v.bmHook!==inst){v.bmHook=inst;inst.on('hit2',()=>v.bmNext?.());}
      v.bmNext=()=>{v.bmNext=null;if(v.c.scene)kitHit2(this,bm,v,ev.dodged||ev.dmg===0?null:t,face);};
      kitWind(this,bm,v,face,this.rigRate());
      if(ev.bmName)this.say(v.c.x,v.c.y-178,ev.bmName,ev.splash?0xff9a5a:0xf4e6be,{size:ev.splash?21:18,hold:620,force:!!ev.splash});
    }
    if (t && !diving) { v.turned = t.c.x > v.c.x + 24; v.turnedUntil = this.time.now + 700; }   // 적도 등 뒤(오른쪽)를 칠 때만 잠깐 돌아섬
    if (diving) { /* 뛰어드는 중 */ }
    else if (eDash || runMs) { /* dashPlan 위에서 잡음 · 사정거리까지 걸어감 */ }
    else {
      const dir=toward(v.c.x,tx,-1);
      const reach = dir*(ev.clash ? 18 : ev.melee ? (t ? drawn ? Math.max(0, this.stepIn(v, t, eGap, 110)) : this.stepIn(v, t, eGap, ev.boss ? 110 : 70) : 20) : ev.style === 'support' ? 14 : 24);
      if (ev.boss && !ev.clash) v.wind = { t: 0, dur: this.windDur((v.rig ? this.clipHitMs(v.rig.inst) : null) ?? (ev.melee ? 140 : 120)), back: 18, reach: reach * dir, dir };   // 보스: 움츠렸다 내리침(손맛 2단계)
      else { const cm = v.rig ? this.clipHitMs(v.rig.inst) : null; v.lunge = { t: 0, dur: cm != null ? Math.min(0.7, Math.max(0.2, (2 * cm / 1000) * this.rigRate())) : ev.clash ? 0.24 : ev.melee ? 0.36 : 0.22, reach }; }   // 가장 멀리 나간 순간 = 그림의 타격 장
    }
    const eClip = runMs ? runMs + (v.rig ? this.clipHitAt(v.rig.inst, clip) ?? 140 : 60) : v.rig && !diving && !eDash ? this.clipHitMs(v.rig.inst) : null;
    const eAtk = v.rig && (diving || eDash) ? this.clipHitAt(v.rig.inst, clip) : null;
    const delay=diving ? arrive + (eAtk != null ? Math.round(eAtk) : 40)
      : eDash ? dashArr - 40 + (eAtk != null ? Math.round(eAtk) : 150)
      : eClip != null ? Math.round(Math.min(1500, Math.max(70, eClip))) : 140;
    const stroke=beginStroke(v,ev.strike,toward(v.c.x,tx,-1),delay,this.speed);
    const impact = this.fx.keep(() => {
      if (cov && !cov.landed()) return cov.after(impact);
      releaseStroke(v,stroke);
      this.clar?.release(ev.seq);
      if(drawn)kitHit(this,bm,v,ev.dodged?null:t,(ev.splash??[]).map(h=>this.uViews.get(h.uid)).filter(x=>x?.c?.scene),toward(v.c.x,tx,-1));
      if (!t) return;
      if (ev.smash) this.roleActs.smashed(ev, v, t);
      if (cov) return this.guardActs.block(cov, v, ev);
      if (ev.dodged) { const dg = t.rig?.inst.anims.dodge && !t.dive; if (dg) { t.rig.inst.timeScale = 1; t.rig.inst.play('dodge'); } t.kick = { t: 0, dur: .36, px: (dg ? 14 : 46) * (t.c.x >= v.c.x ? 1 : -1), hop: dg ? 12 : 41 }; this.floatAt(t.c.x, t.c.y - 96, '💨 회피!', '#9cff6b', 22); sfx('dodge'); return; }
      if(ev.dmg===0 || ev.pulled){
        t.blocker=v;
        t.blockUntil=this.time.now+390;
      }
      if(ev.dmg===0){
        this.playAny(t,['block','push']);
        this.motionFX.add('blockPulse',390,{b:t,ink:0xffdd72});
        t.kick={t:0,dur:.19,px:Math.sign(t.c.x-v.c.x)*9};
        this.freeze(v,46);sfx('shield');return;
      }
      if(ev.pulled){
        this.playAny(t,['block','attack']);
        this.motionFX.add('blockPulse',370,{b:t,ink:0x83faff});
        sfx('shield');
      }
      if(!drawn)this.motionFX.connect(v, t, ev, ev.boss);
      this.fx.hit(t.c.x, t.c.y - 10, ev.boss ? 'red' : 'white', ev.boss && !drawn);
      if(drawn)t.frontUntil=this.time.now+700;   // 머리에 가리지 않게 맞는 친구를 잠깐 앞에
      if(t.tossAt!==this.time.now)t.kick = { t: 0, dur: ev.boss ? .31 : .23, hop:bm==='gore'?78:bm==='stomp'?40:bm==='toss'?6:ev.boss?24:ev.strike.hop, px: (v.c.x >= t.c.x ? -1 : 1) * (bm==='toss'?4:bm==='sweep'?56:ev.boss?38:ev.strike.knock) };
      if(bm==='gore')t.kick.dur=.46;
      if(bm==='toss')Object.assign(t.kick,{dur:.56/this.rigRate(),px:22*Math.sign(v.c.x-t.c.x || 1),hop:58});   // 물린 채 들려 올라갔다가 내던져짐(boarHit2)
      this.hitReact(t, ev.boss, !!ev.boss || !!ev.heavy, ev.boss ? null : tier);
      if (ev.back) this.backstabFx(t, v.c.x > t.c.x);
      else if (ev.eff && (ev.boss || ev.dmg >= 0.12 * (this.state.field.find((x) => x.uid === ev.uid)?.maxHp ?? 1e9))) this.react(t, ev.eff === 'strong' ? 'bad' : 'good', 'u', ev.eff === 'strong' ? '▼ 약점! 💦' : '▲ 버팀');
      if (ev.boss && this.awe.on) this.awe.strike(v, t, !!ev.splash?.length); else if (ev.boss) { this.cameras.main.shake(120, 0.004); this.hitStop(0.05); vibe(15); }
      { const ms = ev.boss ? 90 : TIERS[tier].freeze - (tier === 'heavy' ? 22 : 0); if (tier === 'heavy' && !ev.boss) this.cameras.main.shake(80, 0.002); if (ev.melee || ev.boss) this.freeze(v, ms); this.freeze(t, ms); }   // 닿은 순간 멈칫(친 쪽·맞은 쪽)
      sfx(ev.boss || ev.heavy ? 'slam' : 'hurt');
    });
    // 타격감 타이밍(2026-12-11): 적도 공격 그림의 타격 장에서 맞음(원거리는 그 장에서 쏨)
    if (!ev.melee && t && !drawn) this.syncHit(v, () => { if (v.c.scene && t.c.scene && flyShot(this, shotOf(v.eRef), muzzle(v, shotClip(v.rig?.inst, ev.heavy ? 'a2' : 'a1'), toward(v.c.x, t.c.x, -1)), cov ? [cov.x + cov.side * 24, cov.y - 22] : [t.c.x, t.c.y - 22], { onHit: impact })) return; if (v.c.scene && t.c.scene) this.fx.line?.(v.c.x + 20*toward(v.c.x,t.c.x,-1), v.c.y - 30, t.c.x, t.c.y - 10, 0xc4a6ff, 4, 160); this.time.delayedCall(120, impact); }, eClip != null ? Math.round(eClip) : 0);
    else this.syncHit(v, impact, delay);
  }

  // ---------- 돌파 몸놀림(2026-11-27): 순간이동 대신 달려들기·점프·날아들기, 막아서기·다리걸기·발목잡기 ----------
  /** 동작이 있으면 그걸, 없으면 다음 후보로(아기·성장기·키메라는 자기 걷기·쓰러짐 장을 씀) */
  /** 달려가기: 달리기 그림이 있으면 그것으로, 없으면 걷기 그림을 빠르게 */
  runAnim(v, rate = 2) {
    const r = v?.rig?.inst; if (!r) return;
    const gait = pickGait(r.anims, { run: true, dist: 200, speed: 240 });
    if (gait) { r.play(gait, { loop: true }); r.timeScale = 0; r.gaitLock = true; v.gait = gait; return; }
    r.play(r.anims.run ? 'run' : r.anims.move ? 'move' : 'idle', { loop: true }); r.timeScale = r.anims.run ? RUN_RATE : rate;
  }

  playAny(v, names, opts = {}) {
    const r = v?.rig?.inst; if (!r) return null;
    const n = names.find((x) => r.anims[x]) ?? 'idle';
    r.play(n, opts); return n;
  }

  /** 시간표로 움직임: segs = [{ d(초), to(home)→[x,y] | 'home' | 'stay', arc, mode('arc'|'rise'), enter() }] */
  startDive(v, segs) {
    if (!v) return;
    v.lunge = v.kick = v.dash = null;
    v.dive = { segs, i: -1, t: 0 };
  }

  stepDive(v, home, dt) {
    const dv = v.dive;
    if (dv.path) { const p = dv.path(); if (!p) { v.dive = null; return false; } v.c.setPosition(p[0], p[1]); return true; }   // 시그니처 필살기의 길(ultField.js)
    if (dv.i < 0 || dv.t >= dv.segs[dv.i].d) {
      dv.i++; dv.t = 0;
      if (dv.i >= dv.segs.length) { v.dive = null; v.dashBack = false; if (v.rig) v.rig.inst.timeScale = 1; return false; }
      const g = dv.segs[dv.i]; g.sx = v.c.x; g.sy = v.c.y;
      // 순간이동 없음(2026-12-12): 먼 길은 그만큼 오래 달림(거리별로 주행 시간 확보)
      { const to0 = g.to === 'home' ? [home.x, home.y] : Array.isArray(g.to) ? g.to : null; if (to0) g.d = Math.max(g.d, Math.hypot(to0[0] - g.sx, to0[1] - g.sy) / (g.arc ? 470 : 420)); }
      g.enter?.();
    }
    const g = dv.segs[dv.i]; dv.t += dt;
    const p = Math.min(1, dv.t / g.d), e = strideCurve(p);
    const to = g.to === 'home' ? [home.x, home.y] : g.to === 'stay' || !g.to ? [g.sx, g.sy] : g.to;
    const k = g.ease === 'lin' ? p : e;
    const lift = !g.arc ? 0 : g.mode === 'rise' ? Math.sin(p * Math.PI / 2) * g.arc : Math.sin(p * Math.PI) * g.arc;
    v.c.x = g.sx + (to[0] - g.sx) * k; v.c.y = g.sy + (to[1] - g.sy) * k - lift + (g.bow ? Math.sin(p * Math.PI) * g.bow : 0);   // bow: 옆으로 빙 돌아가는 길
    { const moved = Math.hypot(v.c.x - (v.gaitX ?? v.c.x), v.c.y - (v.gaitY ?? v.c.y));
      v.gaitX = v.c.x; v.gaitY = v.c.y;
      if (!g.arc && moved > 0.35) this.markGait(v, moved, Math.hypot(to[0] - g.sx, to[1] - g.sy), true, to[0] - g.sx);
      else if (g.arc) clearGait(v);
    }
    return true;
  }

  /** 뚫고 들어감: 달려들기(빠른 걸음 + 흙먼지) · 점프(포물선) · 날아들기(낮은 포물선) */
  diveIn(v, mv, tv = null, dir = 1) {
    if (!v) return 0;
    // 점프·날기는 특수한 재주(뛰어넘음). 나머지는 탱커 줄을 빙 돌아서 달려 들어감 — 거리에 맞는 시간(순간이동 없음)
    const dist = tv ? Math.hypot(tv.c.x - dir * 56 - v.c.x, tv.c.y - v.c.y) : 320;
    const d = mv === 'jump' ? Math.max(0.6, dist / 470) : mv === 'fly' ? Math.max(0.55, dist / 470) : Math.max(0.5, (dist * 1.25) / 420);
    const side0 = dir > 0 ? 'u' : 'e';
    const bow = mv === 'dash' && tv ? (this.bowAround(side0, v.c.x, v.c.y, tv.c.x, tv.c.y, tv) || (v.c.y <= FIGHT_LANE_Y[1] ? 60 : -60)) : 0;
    this.startDive(v, [{ d, to: 'home', arc: mv === 'jump' ? 95 : mv === 'fly' ? 40 : 0, bow, enter: () => {
      if (mv === 'jump') { this.playAny(v, ['leap', 'move'], { loop: true }); this.fx.burst?.('puff', v.c.x, v.c.y + 30, 6, 0xd9c49a); }
      else { this.runAnim(v, mv === 'dash' ? 2 : 1.4); if (mv === 'dash') this.fx.burst?.('puff', v.c.x, v.c.y + 30, 8, 0xd9c49a); }
      this.say(v.c.x, v.c.y - 120, mv === 'jump' ? '점프!' : mv === 'fly' ? '날아들기!' : '돌아 뛰기!', 0xffffff, { size: 15, hold: 380 });
    } }, { d: 0.42, to: 'stay', enter: () => this.diveStrike(v, mv) }]);   // 닿으면 반드시 한 방(2026-11-27)
    return d;
  }

  /** 뛰어들어 닿은 순간의 한 방: 가장 가까운 상대에게 공격 동작 + 베기 자국 + 움찔(그림 연출, 피해는 규칙이 따로) */
  diveStrike(v, mv) {
    if (!v?.c?.scene) return;
    const mine = [...this.uViews.values()].includes(v), foes = mine ? this.eViews : this.uViews;
    let foe = null, bd = 1e9;
    for (const f of foes.values()) { if (f.dying || !f.c.visible) continue; const d = Math.hypot(f.c.x - v.c.x, (f.c.y - v.c.y) * 1.5); if (d < bd) { bd = d; foe = f; } }
    if (v.rig) v.rig.inst.timeScale = 1;
    if (v.rig && foe && inReach(v, foe, 130)) { if (!v.aim) aimAt(v, foe, this.time.now); this.playAny(v, mv === 'jump' ? ['attack2', 'attack'] : ['attack', 'attack2']); }      // 내려선 곳에 상대가 없으면 휘두르지 않음
    else this.playAny(v, ['idle']);
    if (mv === 'jump') { this.cameras.main.shake(90, 0.004); this.fx.burst?.('puff', v.c.x, v.c.y + 32, 5, 0xd9c49a); }
    if (!foe || !inReach(v, foe, 130)) return;
    this.time.delayedCall(140, () => {
      if (!foe.c.scene) return;
      const to = foe.c.x >= v.c.x ? 1 : -1; this.slashFx(foe.c.x - 6 * to, foe.c.y - 22, 0);
      this.fx.pfx?.('hit-spark', (v.c.x + foe.c.x) / 2, foe.c.y - 26, { scale: 0.3, depth: 1300, flip: to < 0 });
      foe.kick = { t: 0, dur: 0.18, px: 14 * to };
      foe.rig?.inst?.hitFlash?.(0.05);
      sfx('hit');
    });
  }

  /** 막힘: 뛰어든 쪽(v)이 막는 쪽(b) 앞까지 와서 — 막아서기(튕겨 나감) · 다리걸기(넘어짐) · 발목잡기(공중에서 끌려 떨어짐) */
  diveStopped(v, b, kind, mv, dir, contactX, contactY, fallDmg, col) {
    if (!v) return;
    const cx = contactX, cy = contactY, jumpy = mv !== 'dash';
    const blockerPlay = () => { if (!b) return; this.playAny(b, kind === 'block' ? ['block', 'attack'] : kind === 'trip' ? ['sweep', 'attack2', 'attack'] : ['grab', 'skill', 'attack2', 'attack']); b.lunge = { t: 0, dur: 0.3, reach: -dir * 22 }; };
    const word = { block: '막아섬!', trip: '다리걸기!', grab: '발목잡기!' }[kind] ?? '막힘!';
    // 달려드는 쪽은 빙 돌아 뛰고(거리에 맞는 시간), 탱커가 그 길로 한 발 나와 가로막음
    const rd = Math.hypot(cx - v.c.x, cy - v.c.y), side = (b?.c.y ?? cy) - LANE_B.min > LANE_B.max - (b?.c.y ?? cy) ? -1 : 1;   // 자리가 넓은 쪽으로 돌다가 막힘
    const runD = jumpy ? Math.max(0.42, rd / 470) : Math.max(0.4, (rd * 1.2) / 420);
    if (!jumpy && b && !dashBusy(b.dash)) this.time.delayedCall(Math.max(0, Math.round((runD - 0.3) * 1000)), () => { if (b.c?.scene && !dashBusy(b.dash) && !b.dive) b.dash = dashPlan(-dir * 26, side * 26); });
    const run = { d: runD, to: [cx, cy + (jumpy ? 0 : side * 22)], arc: jumpy ? (mv === 'fly' ? 50 : 90) : 0, bow: jumpy ? 0 : side * 70, mode: 'rise', enter: () => {
      if (mv === 'jump') this.playAny(v, ['leap', 'move'], { loop: true }); else { this.runAnim(v, mv === 'dash' ? 2 : 1.4); }
      if (mv === 'dash') this.fx.burst?.('puff', v.c.x, v.c.y + 30, 6, 0xd9c49a);
    } };
    const back = { d: 0.42, to: 'home', enter: () => { v.dashBack = true; if (v.rig) v.rig.inst.timeScale = 1; this.playAny(v, ['move'], { loop: true }); } };
    if (kind === 'block') {
      this.startDive(v, [run,
        { d: 0.14, to: 'stay', enter: () => { blockerPlay(); if (v.rig) v.rig.inst.timeScale = 1; this.playAny(v, ['hit']); this.flashShield(cx + dir * 30, cy - 20, col, 550); this.fx.impact(cx + dir * 30, cy - 30, col, 1.2); this.say(cx + dir * 30, cy - 130, word, col, { size: 22, force: true }); this.cameras.main.shake(140, 0.005); sfx('shield'); } },
        { ...back, d: 0.38 }]);
      return;
    }
    // 다리걸기·발목잡기: 넘어진 채 잠깐(기절) → 일어나 돌아감
    const land = kind === 'grab' ? { d: 0.2, to: [cx - dir * 8, cy], ease: 'lin' } : { d: 0.3, to: [cx + dir * 34, cy], ease: 'lin' };
    this.startDive(v, [run,
      { ...land, enter: () => {
        blockerPlay(); if (v.rig) v.rig.inst.timeScale = 1;
        this.playAny(v, ['fall', 'down']);
        this.say(cx, cy - 140, word, col, { size: 24, force: true }); this.slow = Math.max(this.slow ?? 0, 0.35);
        vibe(25);
      } },
      { d: 0.75, to: 'stay', enter: () => { this.fx.burst?.('puff', v.c.x, v.c.y + 28, 10, 0xd9c49a); this.fx.impact(v.c.x, v.c.y + 10, 0xffffff, 1); this.cameras.main.shake(180, 0.006); sfx('slam'); this.floatAt(v.c.x, v.c.y - 70, '💫', '#ffffff', 22); } },
      back]);
  }

  /** 잡아채기 연출: 줄(혀·꼬리·손·덩굴)이 쭉 뻗어 표적을 휙 당김 */
  snatchFx(ev) {
    const s = this.state;
    const c = ev.side === 'u' ? this.uViews.get(ev.uid) : this.eViews.get(ev.eid);
    const t = ev.side === 'u' ? this.eViews.get(ev.eid) : this.uViews.get(ev.uid);
    if (!c || !t) return;
    const K = { tongue: [0xff7ab8, '🐸 혀로 낚아챔!'], tail: [0xb07a3c, '🐒 꼬리로 낚아챔!'], swarm: [PAL.s0, '🐜 개미 떼가 붙잡음!'], snare: [0x4caf50, '🪤 덫에 걸림!'], hand: [0x7fbf5f, '🧟 땅에서 손이 쑥!'], bone: [0xeeeeee, '💀 뼈 손에 붙잡힘!'], shadow: [0x9b6cf0, '🌑 그림자 손!'] }[ev.kind] ?? [0xffffff, '낚아챔!'];
    const g = this.add.graphics().setDepth(1450);
    const ax = c.c.x, ay = c.c.y - 30, bx = t.c.x, by = t.c.y - 30;
    const draw = (k) => {
      g.clear();
      const x = ax + (bx - ax) * k, y = ay + (by - ay) * k - Math.sin(k * Math.PI) * 30;
      if (ev.kind === 'swarm') { for (let i = 0; i < 10; i++) { const q = (i / 10) * k; g.fillStyle(K[0], 1).fillCircle(ax + (bx - ax) * q, ay + (by - ay) * q + Math.sin(i * 2.3) * 8, 3); } return; }
      g.lineStyle(ev.kind === 'tongue' ? 7 : 5, K[0], 1).beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.strokePath();
      g.fillStyle(K[0], 1).fillCircle(x, y, ev.kind === 'tongue' ? 8 : 6);
    };
    this.tweens.addCounter({ from: 0, to: 1, duration: 180, onUpdate: (tw) => draw(tw.getValue()), onComplete: () => {
      // 휙 당김: 표적이 잡아챈 쪽으로 끌려옴
      t.kick = { t: 0, dur: 0.45, px: (ax - bx) * 0.35 };
      this.fx.impact(bx, by, K[0], 1.3); this.cameras.main.shake(140, 0.006); sfx('slam');
      this.tweens.addCounter({ from: 1, to: 0, duration: 220, onUpdate: (tw) => draw(tw.getValue()), onComplete: () => g.destroy() });
    } });
    this.say(t.c.x, t.c.y - 130, K[1], ev.side === 'u' ? PAL.success : PAL.danger, { size: 18, force: true });
    this.slow = Math.max(this.slow ?? 0, 0.35);
    this.ticker(ev.side === 'u' ? `${K[1]} 뒤를 노리던 적을 잡음` : `😱 우리 딜러 ${K[1]}이(가) 붙잡혔어요`, ev.side === 'u' ? '#9cff6b' : '#ff8a7a');
    if (ev.side === 'e') this.hintOnce('esnatch', '💡 좀비·해골이 있는 판에서 뒤를 노리면 붙잡힐 수 있어요. 🛡지키기도 생각해 봐요');
    void s;
  }

  spellFx(ev) {
    const def = spellDef(this.D, ev.id);
    const SPELL_SFX = { meteor: 'meteor', chain: 'chain', wall: 'wall', drum: 'drum', guard: 'guard', hourglass: 'hourglass', snare: 'snare', gust: 'gust' };
    sfx(SPELL_SFX[ev.id] ?? 'magic');
    const line=[ev.crack,ev.link?'연계기':ev.awaken?'각성':null,ev.rune?ev.name:def?.role].filter(Boolean).join(' · ');
    this.fx.cutIn(`${ev.icon ?? ''} ${ev.rune??ev.name}`,spellColor(def?.effect),line);
    const painted=hasImpact(this,ev.id);
    if(!painted)runeArt(this,ev);
    this.slow = 0.5;
    // 새 마법 화면(spellfx.js): 시전 → 비행 → 타격. 처리되면 아래 예전 간단 연출은 건너뜀(실패하면 예전 연출로)
    if (!this.spellfx) this.spellfx = new SpellFX(this);
    const cast = this.spellfx.cast(ev, def);
    if(cast&&painted)return;
    const showArea = () => { for (const area of ev.areas ?? []) areaFx(this, area); };
    if (cast && def?.effect === 'meteor') this.time.delayedCall(700, showArea);
    else showArea();
    if (cast && def?.effect !== 'snare') return;   // 덩굴 덫은 아래 '깔려 있는 띠'도 이어서 그림
    for (const h of ev.hits ?? []) { const t = this.eViews.get(h.eid); if (t) { this.fx.impact(t.c.x, t.c.y - 20, 0x8fd3ff, 1.2); } }
    if (def?.effect === 'meteor') this.fx.groundAoe(FIGHT_COL_X.e[0], 440, 170, 0xffb35c);
    if (def?.effect === 'guard' || def?.effect === 'drum') for (const v of this.uViews.values()) this.fx.ring(v.c.x, v.c.y + 30, 0x8fd3ff, 0.9);
    if (def?.effect === 'wall') for (const v of this.eViews.values()) this.fx.burst('leaf', v.c.x, v.c.y, 6, 0x66bb6a);
    if (def?.effect === 'snare') {
      // 덩굴 덫: 우리 뒷줄 앞에 덩굴 띠가 덫 시간 동안 깔림
      const g = this.add.graphics().setDepth(90), until = this.time.now + (def.dur ?? 8) * 1000;
      const ev2 = this.time.addEvent({ delay: 50, loop: true, callback: () => { g.clear(); if (this.time.now > until || this.state.phase !== 'fight') { ev2.remove(); g.destroy(); return; } for (const y of FIGHT_LANE_Y) { g.lineStyle(BORDER.outline, 0x4caf50, 0.7).strokeEllipse(FIGHT_COL_X.u[1] + 40, y + 34, 70, 18); g.fillStyle(0x8bc34a, 0.8).fillCircle(FIGHT_COL_X.u[1] + 40 + Math.sin(this.time.now / 200 + y) * 26, y + 30, 4); } } });
    }
  }

  /** 친구가 쓰러지면 옆 친구가 한마디(가끔, 너무 자주 말하지 않게 4초에 한 번) */
  midDown(u) {
    this.alert.shock(this.uViews.get(u.uid), true);
    const s = this.state, now = this.time.now;
    if (!this.mid || now - (this.midDownAt ?? -99999) < 4000 || Math.random() < 0.35) return;
    const near = s.field.filter((x) => x.uid !== u.uid && !x.down && !x.resting && this.uViews.has(x.uid));
    if (!near.length) return;
    this.midDownAt = now;
    const lane = laneOf(u.seat ?? 1), pick = near.find((x) => laneOf(x.seat ?? 1) === lane) ?? near[0];
    if (!this.calm()) this.mid.quip(this.mid.line('down', { name: u.stats.name }), this.uViews.get(pick.uid).c.x, 'u');
  }

  onWin(ev) {
    // 서두르지 않게: 마지막 적이 쓰러지는 걸 느리게 보여 주고(살짝 확대) → 잠깐 숨 → 승리 춤과 글자
    //  2026-11-28 선생님 "마지막 적은 슬로우모션으로 쓰러지게 해주고 그동안 세리머니": 화면 연출만(규칙·보상·다음 교전은 그대로, 화면 전환만 연출 뒤로)
    const gateWin = this.state.fronts?.bases?.broken==='e' || this.state.hanta?.broken==='e';
    const fin = !gateWin && this.startFinale(ev);
    const last = [...this.eViews.values()].find((v) => v.dying);
    if (!fin) this.slow = Math.max(this.slow ?? 0, 0.9);
    // 가운데 하늘: 이긴 한마디 + 다음이 보스면 예고(하드코어·신계는 다음 적을 미리 안 알려 줌)
    if (this.mid && !this.state.duel) {
      const s = this.state, front = [...this.uViews.values()].sort((a, b) => b.c.x - a.c.x)[0];
      this.time.delayedCall(250, () => { if (front && !this.fightHud?.fin) this.mid.quip(this.mid.line('win'), front.c.x, 'u'); });      // 화면을 비운 전투에서는 이긴 순간의 한마디 하나만
      const next = s.plan?.[(ev.enc ?? s.enc) + 1];
      if (next?.boss && !s.tier && !ev.boss) this.time.delayedCall(450 + (fin ? fin.ms : 0), () => this.mid.notice(this.mid.T('mid.nextBoss', { name: this.D.enemyById[next.ids[0]]?.name ?? '?' })));
    }
    if (last && !fin) this.zoomPunch(.04);
    const cheerUp = () => {
      const more = fin ? (this.finaleEnd ?? 0) + 120 - this.time.now : 0; if (more > 30) { this.time.delayedCall(more, cheerUp); return; }      // 마지막 모습이 길어졌으면 더 기다림
      sfx(ev.boss ? 'clear' : 'coin');
      // 승리 포즈는 다들 제자리에 돌아온 뒤 위아래 점프(sync의 winHop)
      this.winPose = true;
      if (ev.boss) { this.fx.confetti(); this.fx.banner('스테이지 클리어!', TXT.success, gateWin?'차원문 파괴!':''); }
      else this.fx.banner('승리!', TXT.gold, gateWin?'차원문 파괴!':lineSummary(this.state.fronts)||'전열 정비');
      if (this.rankEv) { const k = this.rankEv; this.rankEv = null; this.time.delayedCall(ev.boss ? 420 : 260, () => this.sys.isActive() && stampRank(this, k)); }
    };
    this.time.delayedCall(fin ? fin.ms + 120 : 1150, cheerUp);
  }

  // ---------- 딜 미터기(2026-11-28) — 계산은 logic/meter.js(장부 읽기만), 그림은 meterUi.js ----------
  meterRoster() { return [...this.state.field, ...this.state.bench].filter(Boolean).map((u) => ({ uid: u.uid, speciesId: u.speciesId ?? u.kind })); }
  meterUnits() { return [...(this.state?.field ?? []), ...(this.state?.bench ?? [])].filter(Boolean); }
  /** 출전·대기 동물의 이름을 번호 장부에 적음. 자란 뒤에는 옛 번호도 별칭으로 이어 찾게 함 */
  meterRemember() {
    this.meterNames ??= new Map(); this.meterRunNames ??= new Map(); this.meterAlias ??= new Map();
    this.meterRoot = meterLink(this.meterAlias, this.meterPrev ?? [], this.meterRoster());
    const list = this.meterUnits();
    for (const u of list) {
      const raw = u.stats?.name ?? this.D?.unitById?.[u.speciesId]?.name;
      if (!raw || u.uid == null) continue;
      const name = u.legend ? "★ "+raw : raw;
      this.meterNames.set(+u.uid, name);
      const root = this.meterRoot(+u.uid);
      this.meterRunNames.set(root, name);
      this.meterRunNames.set(+u.uid, name);
      // 옛 번호(자라기 전)에도 지금 이름을 남겨, 이번 교전 줄이 '?'로 안 뜨게
      if (root !== +u.uid) this.meterNames.set(root, name);
    }
  }
  meterLookup(uid) {
    return meterNameOf(uid, { names: this.meterNames, runNames: this.meterRunNames, root: this.meterRoot, units: this.meterUnits(), data: this.D, fallback: '이름 없음' });
  }
  meterStart() {
    this.meterEnc = newMeter(this.state.hpN ?? 0);
    this.meterEnc.startN=this.meterEnc.lastN;
    this.meterRun ??= newMeter(this.state.hpN ?? 0);
    this.meterRemember();
    this.meterName = (uid) => this.meterLookup(uid);
    this.meterRunName = (uid) => this.meterLookup(uid);
  }
  meterRead() {
    if (!this.meterEnc) this.meterStart();
    meterPull(this.meterEnc, this.state.hpLog);
    if (this.state.rb && this.state.hanta && !this.state.special) this.meterEnc.seconds=this.state.encTime;
    this.meterRemember();
  }
  meterEnd() {
    if (!this.meterEnc) return;
    this.meterRemember();
    if (this.meterEnc.seconds) this.meterRun.seconds=(this.meterRun.seconds??0)+this.meterEnc.seconds;
    meterMerge(this.meterRun, this.meterEnc, this.meterRoot);
    this.meterLast = this.meterEnc; this.meterEnc = null; this.meterPending = true;
    this.meterPrev = this.meterRoster();
    this.meterRemember();   // 방금 명단을 별칭 기준으로 한 번 더
  }
  /** 전투 기록 창 닫기(상세보기가 가려지거나 대신 찍히지 않게) */
  closeMeter() { if (typeof this.meterCard === 'function') { this.meterCard(); this.meterCard = null; } }
  /** 이번 교전 항목 1등 uid */
  meterTop(k) { const m = this.meterEnc ?? this.meterLast; return m ? meterLeaders(m)[k] ?? null : null; }
  /** 기록 카드(이번 교전 · 이번 판 전체) */
  reportPreference() {
    return {
      get: () => autoReport(this.state, this.save),
      set: (v) => { this.save.meterAuto = v; writeSave(this.registry.get('storage'), this.save); },
    };
  }
  openGrowth() {
    const s = this.state;
    if (this.growthCard || this.meterCard || s.phase !== 'regroup' || !s.xpLast?.length) return;
    this.growthCard = showGrowthCard(this, s.xpLast, {
      win: s.lastWin !== false, auto: this.reportPreference(), seen: this.growShown === s.xpLast,
      more: this.meterLast ? () => this.openMeter() : null,
      onClose: () => { this.growthCard = null; },
    });
  }
  openMeter() {
    if (this.meterCard || this.growthCard || !this.meterLast) return;
    this.meterRemember();
    const T = this.registry.get('T') ?? ((k) => k);
    this.meterCard = showMeterCard(this, {
      tabs: [{ label: T('meter.enc'), meter: this.meterLast }, { label: T('meter.run'), meter: this.meterRun, nameOf: this.meterRunName }],
      tactics: this.state.lastTactics && !this.live && !this.state.duel ? i=>readDetails(this,
        i?'이번 판 · 전술 분석':'방금 교전 · 전술 분석',tacticLines(i?this.state.tacticTotals:this.state.lastTactics)) : null,
      nameOf: this.meterName, depth: 3300, onClose: () => { this.meterCard = null; },
      auto: this.reportPreference(),
      growth: this.state.xpLast?.length && !this.live && !this.state.duel ? () => this.openGrowth() : null,
    });
  }

  // ---------- 마지막 적 슬로우모션 + 세리머니(2026-11-28) ----------
  //  값은 public/data/combatfx.json finale, 대사는 text.json finale.*. 규칙 시계는 이미 멈춰 있음(교전이 끝난 뒤라) → 화면만 느리게
  finaleCfg() { return this.cache.json.get('combatfx')?.finale ?? {}; }
  finaleOn() { return !!this.finale && this.time.now < this.finale.until; }
  /** 지금 화면 느림 배율(마무리 중 0.3, 아니면 1) */
  finaleK() { return this.finaleOn() ? this.finale.k : 1; }
  /** 남은 마무리 시간(ms) */
  finaleLeft() { return this.finale && !this.finale.done ? Math.max(0, this.finale.until - this.time.now) : 0; }
  startFinale(ev) {
    const C = this.finaleCfg();
    if (C.on === false || this.state.duel && C.duel === false) return null;
    const boss = !!ev.boss, k = C.speed ?? 0.3, now = this.time.now, late = boss && this.awe.on && [...this.eViews.values()].some((v) => v.eRef?.boss && (v.holdDeath ?? 0) > now) ? 800 : 0, last = boss && this.awe.on && !this.live && !this.state.duel ? FALL.T * 1000 + 150 : 0, ms = (last || Math.round((boss ? C.bossSec ?? 1.8 : C.sec ?? 1.2) * 1000)) + late;      // late = 마지막 한 방이 아직 날아가는 중이면 그만큼 더
    // 마지막 적: 막 쓰러진(아직 쓰러짐 연출 전이거나 막 시작한) 적
    const s = this.state;
    //  (규칙은 교전이 끝나면 적 목록을 비우므로 화면 쪽 그림(eViews)에서 찾음. 보스전이면 보스, 흩어지는 졸개는 빼고)
    let lastV = null, dyingV = null;
    for (const v of this.eViews.values()) {
      if (!v.eRef || this.fleeIds?.has(v.eRef.eid)) continue;
      if (boss && v.eRef.boss) { lastV = v; break; }
      if (!v.dying) lastV = v; else dyingV = v;
    }
    lastV ??= dyingV;
    const cam = this.cameras.main;
    this.finale = { t0: now, until: now + ms, ms, k, boss, zoom: (boss ? C.bossZoom : C.zoom) ?? 1.08, pull: C.pull ?? 0.3, at: this.hantaStage?.siege.focus ?? (lastV ? [lastV.c.x, lastV.c.y - 40] : [640, 360]), done: false, back: 0, target: lastV };
    this.tweens.timeScale = k;   // 쓰러짐(튕김·넘어짐)·처치 빛가루·흔들림 트윈이 느리게
    for (const v of this.eViews.values()) if (v.dying) v.finaleDeath = true;
    this.hitStopT = 0;
    // 손맛 1단계: 마지막 적은 빙글 날아가 별이 됨(이미 쓰러지기 시작했으면 바로)
    if (lastV?.dying && !lastV.starOut && this.awe.out?.v !== lastV) this.time.delayedCall(60, () => this.starOut(lastV));
    this.tweens.killTweensOf(cam); cam.zoom = camK();
    // 세리머니: 살아 있는 아군이 제자리에서 통통 점프 + 음표·반짝 + 기쁜 동작(있으면), 하나씩 조금씩 늦게
    const alive = s.field.filter((u) => !u.down && !u.resting && this.uViews.has(u.uid));
    const ups = alive.map((u) => this.uViews.get(u.uid));
    // 한마디: 이번 교전 넣은 피해 1등(없으면 맨 앞)
    const best = this.meterTop?.('dmg');
    const who = (best != null && this.uViews.get(best)) || [...ups].sort((a, b) => b.c.x - a.c.x)[0], wu = who && s.field.find((x) => this.uViews.get(x.uid) === who);
    const T = this.registry.get('T');
    const pool = Object.keys(this.cache.json.get('text') ?? {}).filter((k2) => k2.startsWith(boss ? 'finale.boss.' : 'finale.cheer.'));
    const party = (ms) => {
      ups.forEach((v, i) => this.time.delayedCall(Math.min(ms * 0.4, 70 * i), () => {
        if (!v.c.scene || v.dragging) return;
        const r = v.rig?.inst; v.finCheer = true;
        if (r?.set?.sig && !['shot', 'shot2'].includes(r.motion)) { r.timeScale = 1; r.play('sig'); }      // 서포터는 이겼을 때도 시그니처 포즈
        else v.hop = { t: 0, dur: Math.max(0.6, (ms - 70 * i) / 1000) };
        if (r && r.motion !== 'sig') { r.timeScale = 1; if (r.anims.victory) r.play('victory', { loop: true }); else if (r.anims.leap) r.play('leap', { loop: true }); }
        this.fx.burst?.(i % 2 ? 'star' : 'note', v.c.x, v.c.y - 70, 3, i % 2 ? 0xffe066 : 0x9cff6b);
      }));
      if (wu) this.time.delayedCall(Math.min(120, ms / 8), () => this.voice(wu, true));   // 이긴 순간 1등이 울음
      if (who && pool.length && T) this.time.delayedCall(Math.min(260, ms / 14), () => { if (who.c.scene) this.say(who.c.x, who.c.y - 118, T(pool[Math.floor(Math.random() * pool.length)]), boss ? PAL.success : PAL.gold, { size: 20, hold: Math.max(520, ms - 420), force: true }); });
    };
    if (last && lastV && !lastV.dying) this.awe.then = party; else party(ms);      // 보스가 부서져 흩어질 때까지는 숨죽이고 지켜보다가 기뻐함(bossAwe.leave)
    return this.finale;
  }
  /** 매 프레임: 마지막 적이 쓰러질 때 배경만 살짝 당겼다가 되돌리고, 다 끝나면 걸어서 제자리로 */
  tickFinale() {
    const F = this.finale; if (!F) return;
    const now = this.time.now;
    if (!F.done) {
      const t = Math.min(1, (now - F.t0) / F.ms), w = Math.min(1, t / 0.25) * (t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1);   // 0.25까지 당기고 · 0.8부터 놓음
      const e = 1 - (1 - w) * (1 - w);
      F.backdropZoom = (F.zoom - 1) * e;
      if (now >= F.until) {
        F.done = true; this.tweens.timeScale = 1; this.resetCam();
        for (const v of this.eViews.values()) if (v.rig) v.rig.inst.timeScale = 1;
        if (this.state.phase !== 'fight') for (const v of this.uViews.values()) { v.homeWalk = true; v.finY = null; }
        this.finale = null;
      }
    }
  }

  // ---------- 손맛 1단계(2026-12-02 "타격감 개선 · 보는 맛"): 한 화면에 큰 연출은 하나만, 캐릭터는 가리지 않게 ----------
  /** 한 방의 손맛: feel 0 약 · 1 셈 · 2 쓰러뜨림, big = 강타·필살기, skStop = 기술 연출이 이미 멈칫을 줌 */
  hitFeel(feel, big, skStop) {
    if (!skStop) this.hitStop(feel >= 2 ? (big ? 0.14 : 0.12) : big ? 0.07 : feel ? 0.04 : 0, feel >= 2);
    if (big) { this.zoomPunch(0.04); vibe(feel >= 2 ? 30 : 15); }
    else if (feel >= 2) vibe(18);
    else if (feel === 1) this.cameras.main.shake(60, 0.0018);
  }
  /** 막타 하이라이트(2026-12-02 "상대방을 쓰러트리는 막타에 하이라이트 이펙트"):
   *  주변이 잠깐 어두워지고 친 쪽·맞은 쪽만 밝게 → 집중선 + 큰 번쩍 + 엇갈린 베기 + "막타!". 0.7초에 한 번(여럿 쓰러지면 첫 막타만 크게) */
  killHighlight(av, tv, big) {
    if (!tv?.c?.scene || !this.fx?.ok) return;
    const now = this.time.now, x = tv.c.x, y = tv.c.y - 30;
    if (now < (this.hlCd ?? 0)) { this.fx.burst?.('star', x, y, 4, 0xfff3b0); return; }
    this.hlCd = now + 700;
    const k = this.finaleK(), D = (ms) => ms;   // 마무리 느린 화면에선 트윈도 같이 느려짐(시계 지연은 /k)
    // 1) 주변 어둡게 + 두 동물은 위로
    const dim = this.add.rectangle(640, 360, 4000, 3000, PAL.shade, 0).setDepth(1484);
    this.tweens.add({ targets: dim, fillAlpha: 0.5, duration: D(60), yoyo: true, hold: D(220), ease: 'Quad.out', onComplete: () => dim.destroy() });
    const until = now + 340 / k;
    if (av?.c?.scene) av.hlUntil = until;
    tv.hlUntil = until; tv.c.setDepth(1486); if (av?.c?.scene) av.c.setDepth(1487);
    this.time.delayedCall(360 / k, () => { if (tv.c.scene && tv.dying) tv.c.setDepth(100 + tv.c.y); });
    // 2) 집중선(만화처럼 바깥에서 맞은 곳으로)
    const g = this.add.graphics().setDepth(1485).setPosition(x, y);
    for (let i = 0; i < 16; i++) {   // 짧고 가늘게(우리 편을 가리지 않게)
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.15, r0 = 92 + Math.random() * 30, r1 = 250 + Math.random() * 60, w = 0.012 + Math.random() * 0.01;
      g.fillStyle(0xfff6d8, 0.3 + Math.random() * 0.25).fillTriangle(Math.cos(a) * r0, Math.sin(a) * r0 * 0.75, Math.cos(a - w) * r1, Math.sin(a - w) * r1 * 0.75, Math.cos(a + w) * r1, Math.sin(a + w) * r1 * 0.75);
    }
    g.setScale(1.15);
    this.tweens.add({ targets: g, scale: 1, alpha: 0, duration: D(320), ease: 'Cubic.out', onComplete: () => g.destroy() });
    // 3) 큰 번쩍 + 엇갈린 베기 + 하얀 고리
    this.fx.burst?.('bigFlare', x, y, 1, big ? 0xffe066 : 0xffffff);
    for (const ang of [-35, 35]) {
      const sl = this.add.image(x, y, 'fx-slash').setDepth(1600).setBlendMode('ADD').setTint(big ? 0xffe066 : 0xffffff).setScale(0.2, 0.5).setAngle(ang);
      this.tweens.add({ targets: sl, scaleX: 1.1, scaleY: 0.7, alpha: 0, duration: D(260), ease: 'Cubic.out', onComplete: () => sl.destroy() });
    }
    this.fx.ring?.(x, y + 10, 0xffffff, 2.2, 420);
    // 4) "막타!" — 맞은 쪽 위에 툭(캐릭터는 가리지 않게 머리 위로)
    const t = this.add.text(x - 10, y - 150, '막타!', style(36, '#fff3b0', { stroke: '#7a2a00', strokeThickness: 7, fontStyle: 'bold' })).setOrigin(0.5).setDepth(1650).setAngle(-8).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: D(120), ease: 'Back.out' });
    this.tweens.add({ targets: t, alpha: 0, y: y - 170, delay: D(420), duration: D(260), onComplete: () => t.destroy() });
    sfx('clang'); vibe([20, 30, 20]);
  }
  /** 사라진 그림에 매달려 헛도는 되풀이 트윈 치우기(2026-12-02 최적화 점검: 오래 하면 조금씩 쌓임). 살아 있는 그림의 트윈은 건드리지 않음 */
  sweepTweens() {
    let n = 0;
    for (const t of this.tweens.getTweens()) {
      const ts = t.targets ?? [];
      if (ts.length && ts.every((o) => o && typeof o.destroy === 'function' && o.scene === undefined && o.active === false)) { t.remove(); n++; }
    }
    return n;
  }
  /** 보스 대사(2026-12-04 "보스대사 보이스"): 목소리 파일이 있는 보스만 소리 + 말풍선. 없으면 false(예전 말풍선 그대로) */
  bossVo(ref, kind, atX = null) {
    const e = typeof ref === 'object' ? ref : this.state.enemies.find((x) => x.eid === ref), eid = e?.eid, id = e?.id;
    const key = `bossVo.${id}.${kind}`, dict = this.cache.json.get('text') ?? {}, text = dict[key] ? (this.mid?.T(key) ?? dict[key]) : null;
    if (!id || !text || !this.mid) return false;
    voiceLine(`vo_${id}_${kind}`);
    const x = atX ?? this.eViews.get(eid)?.c.x;
    if (x != null) this.mid.quip(text, x, 'e');
    return true;
  }
  /** 보스 대사: 글만 / 목소리만(등장 장면이 자막으로 씀) */
  voText(id, kind) { const key = `bossVo.${id}.${kind}`, dict = this.cache.json.get('text') ?? {}; return dict[key] ? (this.mid?.T(key) ?? dict[key]) : null; }
  voSay(id, kind) { voiceLine(`vo_${id}_${kind}`); }
  /** 이 판 보스 대사 파일을 미리 받아 둠 */
  warmBossVo() {
    try { const ids = new Set((this.state.plan ?? []).flatMap((p) => p.ids ?? []).filter((i) => this.D.enemyById[i]?.boss)); warmSfx([...ids].flatMap((i) => ['enter', 'ult', 'down'].map((k) => `vo_${i}_${k}`))); } catch { /* 못 받아도 말풍선은 나옴 */ }
  }
  /** 덱·출전·대기 동물의 울음 파일을 미리 받아 둠 */
  warmVoices() {
    try {
      const s = this.state, ids = new Set((s.pool ?? []).filter((x) => typeof x === 'string'));
      for (const u of [...(s.field ?? []), ...(s.bench ?? [])].filter(Boolean)) ids.add(u.kind === 'chimera' ? this.D.recipeById?.[u.speciesId]?.look ?? u.parts?.[0] : u.speciesId);
      // 전투 때림 소리(실제 녹음, 2026-12-03)도 첫 교전 전에 받아 둠: 처음 몇 번이 합성음으로 나지 않게
      this.warmBossVo();
      const names = [...[...ids].map((i) => 'voice_' + i), 'hit', 'slam', 'slash', 'shoot', 'hurt', 'down', 'clash', 'clang', 'dodge', 'matBone', 'matStone', 'matMetal', 'matSoft', 'wave', 'boss', 'bigKill', 'clear', 'lose', 'click'];
      for (const id of BASE_ANIMAL_IDS) if (ids.has(id)) names.push('voice_' + id + '_appear', 'voice_' + id + '_attack');
      warmSfx(names);
    } catch { /* 못 받아도 대신 소리 */ }
  }
  /** 동물 울음(2026-12-02 "동물 소리는 못내나"): 실제 녹음(CC0)을 귀엽게 다듬은 voice_<종>. 너무 잦지 않게 1.2초에 한 번 */
  voice(u, force = false) {
    const id = typeof u === 'string' ? u : u?.kind === 'chimera' ? (this.D.recipeById?.[u.speciesId]?.look ?? u.parts?.[0]) : u?.speciesId;
    if (!id) return;
    const now = this.time.now;
    if (!force && now < (this.voiceCd ?? 0)) return;
    this.voiceCd = now + 1200;
    sfx('voice_' + id);
  }
  /** 준비 동작 길이: 맞는 때(ms, 실제 시간)에 딱 앞으로 뻗도록 그림 시계(배속·느린 템포)에 맞춤 */
  /**
   * 멈칫(2026-12-11 "모션 하나하나가 의미 있게"): 맞는 순간 친 쪽·맞은 쪽 그림만 아주 잠깐 멈춤(화면 전체 멈춤은 센 한 방·막타만).
   * 가볍게 칠 때도 '닿았다'가 보이게. 멈춘 동안의 시간은 버려서(따라잡지 않음) 타격 장이 그대로 보임
   */
  freezeDt(v, dt) {
    if (this.relay) dt *= this.relay.dull(v) ? 0.22 : this.relay.quick(v) ? this.relay.rush : 1;          // 이어 치는 동안 나머지는 아주 천천히, 뛰어나간 친구는 재빠르게
    if (!(v.freezeUntil > 0)) return dt;
    if (this.time.now < v.freezeUntil) return 0;
    v.freezeUntil = 0; return dt;
  }
  freeze(v, ms) {
    if (!v) return;
    v.freezeUntil = Math.max(v.freezeUntil ?? 0, this.time.now + ms);
    if (ms > 90) this.time.delayedCall(55, () => { const r = v.rig?.inst; if (r) r.flashLeft = 0; });   // 길게 멈추는 동안 하얀 몸이 그대로 굳어 보이지 않게(번쩍은 한 번만)
  }
  /** 그림 빠르기(전투 화면이 rig를 움직이는 배수): sync()와 같은 셈 */
  rigRate() { return this.state?.phase === 'fight' ? this.speed * Math.max(gcfg(this.D).viewTempo ?? 1, 0.8) * (this.slow > 0 ? 0.45 : 1) : 1; }
  /** 지금 재생 중인 공격 그림이 타격 장(hit, 없으면 cast)에 닿기까지 남은 ms. 모르면 null */
  clipHitMs(r) {
    const c = r?.cur, ev = c?.clip?.events;
    if (!c || !Array.isArray(ev)) return null;
    const h = ev.find(([, n]) => n === 'hit') ?? ev.find(([, n]) => n === 'cast');
    if (!h) return null;
    const rate = (r.timeScale || 1) * (r.stageDef?.speed || 1) * this.rigRate();
    return Math.max(0, ((h[0] - (c.t ?? 0)) / rate) * 1000);
  }
  /** 그 공격의 타격 장 시간(아직 재생 전인 동작 이름으로 미리 셈) */
  clipHitAt(r, name) {
    const ev = r?.anims?.[name]?.events;
    if (!Array.isArray(ev)) return null;
    const h = ev.find(([, n]) => n === 'hit') ?? ev.find(([, n]) => n === 'cast');
    return h ? (h[0] / ((r.stageDef?.speed || 1) * this.rigRate())) * 1000 : null;
  }
  /**
   * 타격감 타이밍(2026-12-11 "타격감 타이밍 맞춰줘"): 공격 그림의 타격 장이 나오는 바로 그 순간 fn을 부름.
   * 시계가 아니라 그림 사건(hit, 기술 그림은 cast만 있으면 cast)으로 부르므로 ×2 속도·멈칫·느린 화면에서도 어긋나지 않음.
   * 그림이 없거나 중간에 끊기면(맞아서 다른 동작) fallbackMs 뒤에. 한 번만 부름.
   */
  syncHit(v, fn, fallbackMs) {
    const r = v?.rig?.inst;
    let done = false;
    const once = () => { if (done) return; done = true; const q = v.hitQ; if (q) { const i = q.indexOf(once); if (i >= 0) q.splice(i, 1); } fn(); };
    if (r && typeof r.on === 'function') {
      (v.hitQ ??= []).push(once);
      if (v.hitHooked !== r) {
        v.hitHooked = r;
        r.on('hit', () => { if (v.hitHooked === r && v.hitQ?.length) v.hitQ[0](); });
        r.on('cast', () => { if (v.hitHooked !== r || !v.hitQ?.length) return; if (!(r.cur?.clip?.events ?? []).some(([, n]) => n === 'hit')) v.hitQ[0](); });
        // 공격 그림이 타격 장 없이 끝나면(그림에 타격 표시가 없음) 끝나는 순간
        r.on('complete', (e) => { if (v.hitHooked === r && v.hitQ?.length && ATTACK_MOTIONS.concat(['skill', 'ult']).includes(e.data) && v.hitQ[0].at <= this.time.now - 30) v.hitQ[0](); });
      }
      once.at = this.time.now;
      // 그림이 중간에 끊겨도 늦지 않게: 예상 시간의 넉넉한 뒤(화면이 느린 폰에서도 그림 사건이 먼저 오게)
      this.time.delayedCall(Math.max(fallbackMs + 450, Math.min(1400, fallbackMs * 2.2)), once);
    } else this.time.delayedCall(fallbackMs, once);
  }
  windDur(ms) { return (ms / 1000 / 0.7) * this.speed * Math.max(gcfg(this.D).viewTempo ?? 1, 0.8); }
  /** 연계 표시(손맛 2단계): 우리 편 공격이 1.6초 안에 이어지면 'n 연속!' — 오른쪽 위 한 자리(캐릭터를 가리지 않음). 그림만(규칙 영향 없음) */
  combo() {
    const now = this.time.now, C = (this.comboSt ??= { n: 0, at: 0, best: 0 });
    C.n = now - C.at < 2400 / this.speed ? C.n + 1 : 1; C.at = now; C.best = Math.max(C.best, C.n);   // 느린 템포라 2.4초 안에 이어지면 연속
    if (C.n < 3 || this.fightHud) return;      // 화면을 비운 전투에서는 연속 글자를 띄우지 않음
    if (!this.comboT?.scene) {
      this.comboT = this.add.text(1236, 150, '', style(30, '#ffffff', { stroke: '#2a1a08', strokeThickness: 6, fontStyle: 'bold' })).setOrigin(1, 0.5).setDepth(1495).setScrollFactor(0);
      this.comboS = this.add.text(1236, 178, '', style(14, '#ffe2b8', { stroke: '#2a1a08', strokeThickness: 4 })).setOrigin(1, 0.5).setDepth(1495).setScrollFactor(0);
    }
    const col = C.n >= 15 ? '#ff7ad9' : C.n >= 10 ? '#ff9a3c' : C.n >= 5 ? '#ffe066' : '#ffffff';
    this.tweens.killTweensOf([this.comboT, this.comboS]);
    this.comboT.setText(`${C.n} 연속!`).setColor(col).setAlpha(1).setScale(1.35);
    this.comboS.setText(C.n >= 15 ? '🔥 불붙었다!' : C.n >= 10 ? '멈추지 마!' : C.n >= 5 ? '좋아, 계속!' : '').setAlpha(1);
    this.tweens.add({ targets: this.comboT, scale: 1, duration: 140, ease: 'Back.out' });
    this.tweens.add({ targets: [this.comboT, this.comboS], alpha: 0, delay: 2200 / this.speed, duration: 350 });
    if (C.n === 5 || C.n === 10 || C.n === 15) sfx('note');   // 고비마다 띵(글자를 가리는 별은 안 띄움)
  }
  /** 히트스톱: 규칙·그림이 아주 잠깐 멈춤. 너무 자주 걸려 끊겨 보이지 않게 0.25초 쉼(쓰러뜨림은 쉼 무시) */
  hitStop(sec, force = false) {
    if (!(sec > 0) || this.finaleOn() || this.leaving) return;
    const now = this.time.now;
    if (!force && now < (this.hitStopCd ?? 0)) return;
    this.hitStopT = Math.max(this.hitStopT ?? 0, sec); this.hitStopCd = now + 250;
  }
  /** 전장 배경에만 줌을 주고 상단 안내와 아래 조작부를 고정한다. */
  zoomPunch(amp = 0.04) {
    const cam = this.cameras.main, now = this.time.now;
    if (this.finaleOn() || now < (this.zoomCd ?? 0) || this.tweens.isTweening(cam) || Math.abs(cam.zoom - camK()) > 0.002) return;
    this.zoomCd = now + 700;
    this.motionFX.zoom = Math.max(this.motionFX.zoom,amp/.054);
  }
  /** 마지막 적: 빙글빙글 돌며 하늘로 날아가 별이 되어 반짝(마무리 느린 화면에서) */
  starOut(v) {
    if (!v?.c?.scene || v.starOut) return;
    const boar = v.rig?.inst;
    if (drawnBoss(boar)) {   // 덩치 큰 보스는 먼저 쿵 쓰러진 다음에 날아감
      if (v.felled === 1) return;
      if (!v.felled) {
        v.felled = 1; v.dying = true; this.tweens.killTweensOf(v.c); v.c.setAngle(0);
        boar.play('down'); boar.timeScale = 1 / Math.max(0.2, this.finaleK()); const d = -(v.facing || -1);
        this.time.delayedCall(430, () => { if (!v.c?.scene) return; for (const [i, dx] of [-70, 0, 70].entries()) boarRunDust(this, { c: { x: v.c.x + dx, y: v.c.y } }, i % 2 ? d : -d); this.cameras.main.shake(260, 0.014); sfx('slam'); vibe(40); });
        this.time.delayedCall(980, () => { v.felled = 2; this.starOut(v); });
        return;
      }
    }
    v.starOut = true; v.dying = true;
    this.tweens.killTweensOf(v.c);
    const x0 = v.c.x, y0 = v.c.y, k = this.finaleK(), sc = v.c.scaleX, sy = v.c.scaleY;
    const tx = Math.min(1060, x0 + 200), ty = 170;   // 화면 안쪽(오른쪽 위 글자판에 가리지 않게)
    v.c.list.forEach((o) => o.setTintFill?.(0xffffff));
    this.time.delayedCall(80, () => v.c.list.forEach((o) => o.clearTint?.()));
    this.tweens.add({ targets: v.c, x: tx, y: ty, angle: 720, scaleX: sc * 0.18, scaleY: sy * 0.18, duration: Math.round(900 * k + 160), ease: 'Cubic.in',
      onComplete: () => {
        const star = this.add.text(tx, ty, '✦', style(56, '#fff6c0', { stroke: '#ffb000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1500).setScale(0.2);
        this.tweens.add({ targets: star, scale: 1.25, angle: 45, duration: 140, yoyo: true, hold: 120, ease: 'Back.out', onComplete: () => star.destroy() });
        this.fx.burst?.('spark', tx, ty, 6, 0xffe066);
        sfx('charm');
        v.c.destroy(); if (v.eRef) this.eViews.delete(v.eRef.eid);
      } });
  }

  /** 카메라를 기본 자리·기본 확대로(연출이 끊겨도 화면이 작아진 채 남지 않게) */
  resetCam() {
    if (this.finale && !this.finale.done) return;
    const cam = this.cameras.main;
    cam.setZoom(camK()); cam.centerOn(640, 360);
  }

  onLose(ev) {
    sfx('lose');
    const s = this.state;
    if (s.phase === 'ended') this.fx.banner(s.endless ? `♾ ${s.wins}층에서 끝!` : s.daily ? '일일 도전 실패 — 다시 할 수 있어요' : s.tier === 'god' ? '패배… 신계는 여기까지' : s.tier === 'hardcore' ? '패배… 하드코어는 여기까지' : s.hard ? '패배… 하드는 여기까지' : '패배… 생명을 다 썼어요', '#ff8a7a', ev.why ? `💡 ${ev.why.why}` : '');
    else { this.fx.banner(ev.why?.key==='gate'?'성벽 붕괴':'후퇴…', TXT.danger, `생명 ${ev.life} 남음`); this.cameras.main.shake(260, 0.008); }
  }

  // ---------- 정비 ----------
  clearUi() { hideTip(this); this.prepInspector?.close(); if (faceoffOn(this)) { this._foKeep = !this._foAuto; exitFaceoff(this); } this.stopGlobeSpin?.(true); this.ui.forEach((o) => o.destroy()); this.ui = []; this.slots?.forEach((o) => o.destroy()); this.slots = []; this.dropMeat(); this.rewardActive = null; this.midUi = null; this.prevUi = null; this.globePick = null; this.relicPick = null; }

  addUi(o) { this.ui.push(o); return o; }

  showRegroup() {
    if (this.state?.duel) { dropShout(this); dropHeat(this); }
    // 💾 6웨이브 저장(2026-12-04): 6번째 교전을 이기고 들어온 정비에서 한 번. 기기 + 로그인했으면 계정
    { const s0 = this.state;
      if (s0 && !this.runKept && runSaveDue(s0, { tut: !!this.tut, special: this.special })) {
        this.runKept = true;
        keepRun(this.save, s0);
        writeSave(this.registry.get('storage'), this.save);
        this.time.delayedCall(400, () => this.toast(`💾 ${RUN_SAVE_AT}웨이브 저장! 나갔다 와도 여기서 이어 해요`, '#9fe0ff'));
      } }
    const checkpoint = this.state;
    if(checkpoint?.campaignOrders && checkpoint.spells?.length){
      checkpoint.spellBook??=spellBook(this.save);
      checkpoint.spellBook.choices={...this.save.spellPaths};
    }
    if (checkpoint && !this.special && !this.tut && flagDue(checkpoint, this.D)) {
      setFlag(this.save, checkpoint);
      this.keepSave();
      const enc = checkpoint.enc;
      this.time.delayedCall(360, () => {
        if (this.state !== checkpoint || checkpoint.enc !== enc || checkpoint.phase !== 'regroup') return;
        const place = checkpoint.plan[enc]?.boss ? '보스 앞에서' : '여기서';
        if (this.phone) this.toast('깃발 저장  ·  져도 '+place+' 다시 시작해요', '#8affc4',2200);
        else flagPlate(this, '깃발을 꽂았어요!', '져도 '+place+' 다시 할 수 있어요');
      });
    }
    this.hideRally();   // 남은 역전 버튼이 정비 화면에 남지 않게
    if (this.leaving || this.state.phase !== 'regroup') return;
    // 적진에서 걸어오는 중 정비가 열리면 짧은 자리 바꾸기 동작으로 마무리한다.
    // 보상 판 뒤에 가려진 친구도 먹이를 고를 때는 자기 칸에서 누를 수 있다.
    if (this.state.fronts) for (const v of this.uViews.values()) {
      if (!v.homeWalk || v.dragging || v.onBench) continue;
      v.homeWalk=false;
      v.exchange={x:v.c.x,y:v.c.y,t:0,dur:.46};
    }
    this.meterRemember();   // 정비 중 자라면 이름·별칭을 바로 이음
    if (!this.finale) { this.tweens.killTweensOf(this.cameras.main); this.resetCam(); }   // 정비 화면은 늘 기본 확대
    const s = this.state, D = this.D;
    this.clearUi();
    this.dressBoss();   // 곧 나올 보스 그림을 받고 지나간 것은 내림
    this.stageFx?.queue([...s.field, ...s.bench]); this.cutQueue();   // 나온 동물의 필살기 그림과 얼굴 그림을 미리 받음
    this.forgeOpen=false;
    // 같은 교전에서 정비를 다시 그려도 한 번만. 기록/성장 창은 자동 열기 설정을 공유한다.
    const growth = s.xpLast?.length && !this.tut && !this.live && !s.duel;
    const key = s.enc + s.wins * 100;
    const fresh = growth ? s.xpSeen !== key : this.meterLast && this.meterPending && this.stageId !== 'forest-1';
    if (growth) s.xpSeen = key;
    if (this.meterLast) this.meterPending = false;
    const card = fresh && !this.tut && !s.duel && autoReport(s, this.save);
    // Teen growth can happen after almost every fight. Keep the sparkle on
    // the field. A new adult still gets its reveal, as do explicit replays.
    if (this.growRows?.length && !this.tut && s.plan.some(p => p.storyFight) &&
        this.growRows.every(row => row.now === 'teen')) {
      this.growRows = null;
      this.releaseGrowth(true);
    }
    if (!fresh && !this.growHold?.size) this.growRows = null;
    if (card || this.growRows?.length) this.time.delayedCall(140, () => {
      if (this.state !== s || key !== s.enc + s.wins * 100) return;
      this.growFirst(() => {
        if (!card || this.state !== s || s.phase !== 'regroup' || key !== s.enc + s.wins * 100 ||
            this.save.meterAuto === false || this.leaving || this.detailObjs || this.detailHold ||
            this.modalOpen || this.rewardActive || this.globeSpin || this.forgeOpen || this.meterCard || this.growthCard) return;
        if (growth) this.openGrowth();
        else this.openMeter();
      });
    });
    this.eViews.forEach((v) => v.c.destroy()); this.eViews.clear();
    this.cmdMark?.objs.forEach((o) => o.destroy()); this.cmdMark = null; this.cmdArmed = false; this.cmdG?.clear();
    // 자리 칸(끌어 놓을 곳)
    this.slots = [];
    const sg = this.add.graphics().setDepth(60);
    const COLC = [PAL.gold, PAL.danger, PAL.success];
    // 성문 앞 땅에 그린 진형 판(원근): 사다리꼴 바닥 + 열 따라 멀어지는 선 + 자리마다 땅 위 원(가까울수록 크게)
    {
      const corner = (c, l, dx) => { const a = seatXY('u', c * 3 + l); return [a.x + dx * a.s, a.y + 34]; };
      const pad = 92, poly = [corner(2, 0, -pad), corner(0, 0, pad), corner(0, 2, pad), corner(2, 2, -pad)];
      const lo = (p, k) => [p[0], p[1] + k];
      sg.fillStyle(PAL.shade, 0.22).fillPoints([lo(poly[0], -34), lo(poly[1], -34), lo(poly[2], 40), lo(poly[3], 40)].map(([x, y]) => ({ x, y })), true);
      sg.lineStyle(BORDER.outline, PAL.rim, 0.35).strokePoints([lo(poly[0], -34), lo(poly[1], -34), lo(poly[2], 40), lo(poly[3], 40)].map(([x, y]) => ({ x, y })), true);
      for (let c = 0; c < 3; c++) { const a = corner(c, 0, 0), b = corner(c, 2, 0); sg.lineStyle(BORDER.outline, COLC[c], 0.25).lineBetween(a[0], a[1] - 26, b[0], b[1] + 30); }
      for (let i = 0; i < 9; i++) {
        const at = seatXY('u', i), c = Math.floor(i / 3), w = 128 * at.s, h = 38 * at.s, gy = at.y + 34;
        this.slots.push(skinImage(this, 'pad', at.x - w / 2, gy - h / 2, w, h, { rim: COLC[c] }).setDepth(60));   // 도트 자리 원(2026-12-25)
      }
    }
    ['🛡 1열 막기', '⚔ 2열 때리기', '✚ 3열 응원하기'].forEach((t, c) => { const a = seatXY('u', c * 3); this.slots.push(this.add.text(a.x, a.y - 92, this.phone ? ['🛡 막기','⚔ 공격','✚ 응원'][c] : t, style(this.phone ? 28 : 14, '#' + COLC[c].toString(16).padStart(6, '0'), { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(61)); });
    // 빈 칸에는 추천 역할 아이콘을 흐리게(땅 위에 눕힌 느낌으로 납작하게)
    for (let i = 0; i < 9; i++) if (s.seats[i] == null) { const at = seatXY('u', i); this.slots.push(this.add.text(at.x, at.y + 34, ['🛡', '⚔', '✚'][Math.floor(i / 3)], style(Math.max(24, Math.round(26 * at.s)), '#fff8ee', { stroke: '#1c1024', strokeThickness: 3 })).setOrigin(0.5).setScale(1, 0.6).setAlpha(0.35).setDepth(61)); }
    if (!s.duel) magicSetup(this);
    if (!s.duel) {
      const split=s.spellBook&&!s.prelude;
      this.slots.push(button(this,564,split?85:107,146,split?46:60,'전술판',()=>openBoard(this),{depth:65,variant:'jade',size:split?23:28}));
    }
    else this.slots.push(button(this, 568, 92, 136, 32, '↺ 추천 배치', () => { if (recommendSeats(s, this.D).ok) { sfx('click'); this.showRegroup(); } }, { depth: 62, size: 14, fill: 0x24303f, tip: '1열 막기 · 2열 때리기 · 3열 응원하기' }));
    benchN = s.bench.length;
    sg.fillStyle(PAL.s0, 0.96).fillRect(0, benchTop(), 640, 720 - benchTop()); sg.fillStyle(PAL.ink, 1).fillRect(0, benchTop() - 4, 640, 4).fillStyle(0xf0c45c, 1).fillRect(0, benchTop() - 3, 640, 1).fillStyle(0x865022, 1).fillRect(0, benchTop() - 2, 640, 1);
    for (let i = 0; i < s.bench.length; i++) { const b = BENCH(i), h = b.box / 2; this.slots.push(cardImage(this, b.x - h, b.y - h, b.box, b.box, { sunk: true, depth: 60 })); }
    this.slots.push(sg);
    this.slots.push(this.add.text(benchN > BENCH_ONE ? 6 : 14, benchTop() + (s.duel ? 28 : benchN > BENCH_ONE ? 6 : 34), s.duel ? '🔁\n후보' : benchN > BENCH_ONE ? '대기' : '🐾\n대기', style(s.duel ? 18 : 12, '#8fd3ff', { align: 'center' })).setDepth(61));
    if (campaign(s) && !s.prelude && !(this.tut && this.tut.regroups<5)) {
      const ready=s.field.some(deployed);
      const tag=needsFusion(s)?'보스 출전 준비':ready?'결계 '+wardLayers(s)+'겹':'연성석 '+(s.stones??0);
      const toForge=()=>{
        if(this.rewardActive){this.dropMeat();this.rewardActive=null;this.drawRewards();}
        forgeBook(this);
      };
      if(needsFusion(s) || !destinyCard(this,toForge))this.addUi(button(this,325,92,302,36,'합성 공방   ·   '+tag,toForge,{depth:2003,size:17,fill:needsFusion(s)?0x864025:0x394068,stroke:PAL.gold}));
    } else if (s.duel) this.slots.push(this.add.text(290, 92, '끌기 = 자리 바꾸기  ·  누르기 = 메뉴', style(16, '#d4b06a', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(61));
    else if (!this.phone && !s.spellBook) this.slots.push(this.add.text(290, 92, '끌기 = 자리  ·  겹치기 = 합성  ·  누르기 = 메뉴', style(14, '#d4b06a', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(61));
    // 오른쪽 판
    this.addUi(panel(this, 660, 80, 600, 620, { depth: 2000, alpha: 0.97 }));
    const simple = this.phone && !s.duel;
    if (!s.prelude && !s.lastWin && s.why?.measured) {
      this.addUi(button(this,919,simple?118:110,188,simple?56:46,'패인 보기',()=>
        readDetails(this,'다음 전투 작전',[s.why.order,s.why.why,s.why.detail,s.why.tip,s.why.counter,s.why.advice]),{depth:2002,variant:'jade',size:26}));
    } else if(!s.prelude&&!s.duel&&s.lastTactics){
      this.addUi(button(this,919,simple?118:110,174,simple?56:46,'전술 분석',()=>
        readDetails(this,'방금 교전 · 전술 분석',tacticLines(s.lastTactics)),{depth:2002,variant:'jade',size:26}));
    }
    const win = s.lastWin;
    this.addUi(this.add.text(684, simple ? 100 : 96, s.duel ? `⚔ 라운드 ${s.enc + 1} 준비  (나 ${s.wins} : ${s.losses} 친구)` : s.prelude ? '출전 준비' : win ? '승리!' : '후퇴…', style(simple ? 36 : 30, s.prelude ? '#9cff6b' : win ? '#ffd84d' : '#ff8a7a')).setDepth(2001));
    const plan = bossPlan(s, D);
    if (simple && s.prelude) {
      const story = storyOf(this.D,this.stageId);
      const invitations = s.plan.flatMap((p, i) => {
        const guest = D.unitById[p.storyFight?.guest];
        return guest ? [(i + 1) + '전 뒤 친구 뽑기  ·  ' + guest.name + ' 성체 → ' + guest.stageNames.spirit] : [];
      });
      const details = [...(s.world?realmLines(s.world,D,s.godRule):[]),campaignStage(s) && orderFor(s.stage.id)?.detail,
        ...strategyLines(s,D,stageStrategy(s)),
        campaignStage(s) && '보스 천적 필수 · '+predatorIds(s.stage.boss).map(k=>D.unitById[k].name).join(' / ')+' 중 하나를 출전시켜요.',
        campaignStage(s) && '천적이 선제타로 봉인을 깨요. 없으면 보스전에서 어린 천적을 무료로 불러요.',
        challengeLine(s, this.save), ...invitations, story?.animals?.length && '사연 친구 '+story.animals.map(id=>D.unitById[id].name).join(' · ')+' · 체력과 공격 +'+(gcfg(D).storyBuff ?? 10)+'%',
        campaign(s) && '보스전에는 이번 판에 합성한 영물이나 키메라가 필요해요.',
        campaign(s) && s.field.some(u=>u.legend) && '★는 지난 판에 데려온 친구예요. 이번 판 합성에 포함되지 않아요.',
        plan.name, plan.tip, '동물을 끌면 자리를 바꿔요. 동물을 눌러서 능력을 살펴보세요.'];
      this.addUi(button(this,1036,120,176,62,'작전 보기',()=>readDetails(this,'출전 준비',details),{depth:2002,variant:'jade'}));
      if (this.tut) {
        const line = (y,msg,color) => this.addUi(this.add.text(960,y,msg,style(32,color)).setOrigin(.5).setDepth(2002));
        line(220,'앞에서 막고, 뒤에서 도와요',TXT.main);
        line(282,'차원문을 먼저 깨면 이겨요!',TXT.success);
        line(360,'보스는 합성 + 천적을 준비해요',TXT.gold);
        line(414,'별똥별로 봉인을 풀어야 이겨요!',TXT.gold);
      }
    }
    if(!simple && s.prelude && campaign(s))this.addUi(this.add.text(850,110,'보스전 필수  ·  이번 판 합성 + 천적',style(15,'#ffda8b')).setDepth(2002));
    if (!simple && s.prelude && !s.duel) this.addUi(this.add.text(684, 142, campaign(s) && plan.tip ? plan.name+'  ·  '+plan.tip : '자리와 작전을 보고, 다음 적을 확인한 뒤 ▶ 출발', style(15, '#d8d2c2')).setDepth(2001));
    if (s.duel && !this.live) duelPanel(this); else if (this.live?.role === 'host') duelPanel(this);
    if (s.prelude && !this.tut) this.drawStarterPick((s.daily || s.endless) ? 272 : 176);
    // 도전 안내(출전 준비 화면에 계속 보임)
    if (s.prelude && s.daily) { const R = DAILY_RULES[s.daily.rule]; if (R) { const bx = this.addUi(this.add.graphics().setDepth(2001)); bx.fillStyle(0x4a3d14, 0.9).fillRoundedRect(684, 176, 552, 84, 12).lineStyle(BORDER.outline, PAL.gold, 0.9).strokeRoundedRect(684, 176, 552, 84, 12);
      this.addUi(this.add.text(700, 186, `☀ 오늘의 미션 · ${R.name}`, style(20, '#ffd84d')).setDepth(2002)); this.addUi(this.add.text(700, 216, `${R.desc}\n한 번 지면 끝 · 처음 깨면 💎 ${gcfg(D).daily?.shards ?? 12}`, style(14, '#f0e6d0', { lineSpacing: 4 })).setDepth(2002)); } }
    if (s.prelude && s.endless) { const bx = this.addUi(this.add.graphics().setDepth(2001)); bx.fillStyle(0x1d4a6a, 0.9).fillRoundedRect(684, 176, 552, 84, 12).lineStyle(BORDER.outline, PAL.info, 0.9).strokeRoundedRect(684, 176, 552, 84, 12);
      this.addUi(this.add.text(700, 186, `♾ 무제한 도전 · 내 최고 ${this.save.endless?.best ?? 0}층`, style(20, '#9fe0ff')).setDepth(2002)); this.addUi(this.add.text(700, 216, `스테이지 1부터 끝없이 가요. 키운 동물과 유물을 그대로 들고 다음 스테이지로\n스테이지를 넘을 때마다 적이 세져요 · 생명 ${s.maxLife}`, style(14, '#e6f4ff', { lineSpacing: 4 })).setDepth(2002)); }
    this.goldText = this.addUi(this.add.text(1212, 104, s.duel ? '' : `💰 ${s.gold}`, style(24, '#ffd84d')).setOrigin(1, 0).setDepth(2001));
    if (!s.duel) resourceZone(this, 'gold', 1186, 118, 108, 44, { depth: 2002, mark: [1228, 118] }).forEach((o) => this.addUi(o));   // 누르면 금화 모으는 곳
    this.growthLine = this.addUi(this.add.text(684, 140, '', style(16, '#9cff6b')).setDepth(2001));
    if (!simple && s.mvp) this.growthLine.setText(s.mvp.grew ? `⭐ ${s.mvp.from} → ${s.mvp.to}` : `⭐ ${s.mvp.from} · ${JOBS[s.mvp.job].unit} ${s.mvp.amount.toLocaleString('ko-KR')}${s.mvp.gain ? ` · 경험치 +${s.mvp.gain}` : ''}`);
    if (s.mvp?.grew && !this.growHold?.has(s.mvp.uid) && !this.growthShow) { const p = this.posOf('u', s.mvp.uid); if (p) { this.fx.evolve(p[0], p[1], false); sfx('evolve'); } }
    // 지면: 왜 졌나 + 바꿔 볼 것 한 줄씩(2026-11-28)
    if (!simple && !s.prelude && !win && s.why && !s.duel) { this.addUi(this.add.text(684, 138, `💡 ${s.why.why}`, style(15, '#ffd6a8', { wordWrap: { width: 540 } })).setDepth(2001)); this.addUi(this.add.text(684, 160, `→ ${s.why.tip}`, style(15, '#9cff6b', { wordWrap: { width: 540 } })).setDepth(2001)); }
    const midStart = this.ui.length;

    // 왜 이겼나 / 왜 졌나: 가장 큰 요인 넷
    if (!s.prelude) {
      const factors = encFactors(s,D);
      const columns = factorColumns(factors,win);
      if (simple) {
        const hurt = s.field.filter(u=>u.resting);
        const reason = !win && s.why?.tip;
        const challenge = !this.tut && challengeLine(s, this.save);
        const showChallenge = s.plan[s.enc]?.boss || s.enc === 1 || s.enc === Math.floor(s.plan.length/2);
        const op=stageStrategy(s);
        const counterTip = s.plan[s.enc]?.trio ? '빈자리엔 대기 동물과 지원군이 합류해요' : volleyPlan(s)?.counter && '보스 체력 40%에 반격포! 돌격을 아껴요';
        const tip = !win && s.why?.magic ? s.why.tip : s.plan[s.enc]?.trio ? '여섯 자리 · 빈칸은 대기 동물과 지원군이 채워요' : !win && s.why?.measured ? s.why.short+' → '+reason : hurt.length ? '다친 친구 '+hurt.length+'마리 · 치료하거나 바꿔요'
          : op && !op.ready && !op.roles ? op.name+' · '+guidance(s,D,op)
          : scoutSeat(s,D) >= 0 ? '까마귀는 숨은 두더지도 공격해요'
          : reason || counterTip || fightNote(s.plan[s.enc]?.storyFight) || (showChallenge && challenge) || (s.mvp?.grew ? s.mvp.from+' → '+s.mvp.to : factors[0]?.text || '친구를 누르면 단련할 수 있어요');
        fitLine(this.addUi(this.add.text(960,368,tip,style(28,win ? TXT.success : TXT.warning)).setOrigin(.5).setDepth(2002)),540);
        this.addUi(button(this,1110,438,248,76,'보상 설명',()=>{
          const special = featured(s);
          const lines = [challenge, lineSummary(s.fronts),laneAdvice(s,D),special ? '친구 뽑기 · 다 자란 친구를 데려와요.' : '친구 뽑기 · 새 친구 한 마리를 데려와요.',
            special ? '먹이 주기 · 바로 어른이 돼요.' : '먹이 주기 · 고기 하나는 경험치 '+xpCfg(this.D).meat+'이에요. 싸워서 쌓은 만큼 덜 먹어도 자라요.',
            '유물 보기 · 이번 판이 끝날 때까지 우리 팀이 강해져요.'+(special?' 유전자 물약도 받아요.':''),
            '부상 치료로 쉬는 친구를 복귀시킨 뒤, 체력을 더 채울 수 있어요.', trainHintText(s,D),
            s.moonNow && '보름달 · 이번 정비는 합성 성공률 +10%',
            s.genePotion>0 && '유전자 물약 · 다음 합성 성공률 +20%',
            s.slimeMemory && D.unitById[s.slimeMemory]?.name+'의 기억이 남아 있어요.',
            s.why?.why, s.why?.tip, ...columns.flatMap(([items,label])=>items.length?[label,...items.map(f=>f.text)]:[]),
            ...hurt.map(u=>u.stats.name+' · '+(u.injured ?? 1)+'번 쉬어요')];
          readDetails(this,'보상과 전투 결과',lines);
        },{depth:2002}));
      } else columns.forEach(([items,label],i)=>{
        const color=i?'#ffca8b':'#a8f6ba';
        if (!items.length) return;
        const x=684+(i && columns[0][0].length ? 280:0);
        this.addUi(this.add.text(x,358,label,style(16,color)).setDepth(2001));
        items.slice(0,2).forEach((f,j)=>{
          const line=this.addUi(this.add.text(x,381+j*23,f.text,style(16,f.good===null?'#c8daee':color)).setDepth(2001));
          if(line.width>268)line.setScale(268/line.width);
        });
      });
    }
    // 금화 쓰기: 회복 물약 · 단련(동물을 눌러서)
    if (!s.prelude) {
      // 치료(2026-11-27): 이긴 뒤 저절로는 조금만 차고, 나머지는 금화로. 다친 만큼 값
      const pc = healCost(s, D, s.field), used = healAllView(s, D) === VIEW.DONE;
      const recovery = recoveryPlan(s, D);
      const pb = this.addUi(button(this, simple ? 824 : 770, simple ? 438 : 452, simple ? 278 : 170, simple ? 76 : 34, recovery ? `부상 ${recovery.injured.length} · 치료` : used ? doneLabel('🩹 치료') : `🩹 모두 치료 💰${pc}`, () => {
        if (recovery) { this.reviewInjuries(false); return; }
        const r = healUnits(s, D); if (!r.ok) { this.toast(spendMsg('healAll', r.reason)); return; } sfx('heal'); if (healAllView(s, D) === VIEW.DONE) sfx('done'); this.goldText?.setText(`💰 ${s.gold}`); this.toast(`🩹 ${r.n}마리 체력 가득 (💰${r.cost})`, '#9cff6b'); this.showRegroup(); }, { depth: 2002, size: 14, fill: 0x1d4a3a, stroke: PAL.success, tip: '싸우고 나면 체력이 조금만 차요. 금화로 출전 동물 모두 가득 채움(다친 만큼 값)' }));
      pb.setEnabled(!!recovery || (!used && s.gold >= pc));
      // 부상·보름달 안내
      const hurt = s.field.filter((u) => u.resting);
      if (!simple && hurt.length) this.addUi(this.add.text(684, 476, `🤕 부상 ${hurt.map((u) => `${u.stats.name} ${u.injured ?? 1}교전`).join(', ')}. 눌러서 치료하거나 후보와 바꿔요`, style(13, '#ffb27a', { wordWrap: { width: 540 } })).setDepth(2001));
      if (!simple && s.moonNow) this.addUi(this.add.text((s.genePotion ?? 0) > 0 ? 1066 : 1236, 148, '🌕 보름달! 합성 +10%', style(14, '#fff6a0', { backgroundColor: '#1d2440', padding: { x: 8, y: 3 } })).setOrigin(1, 0).setDepth(2003));
      if (!simple && (s.genePotion ?? 0) > 0) { const pt = this.addUi(this.add.text(1236, 152, s.moonNow ? '🧪 다음 합성 +20%' : '🧪 유전자 물약: 다음 합성 +20%', style(13, '#9fd8ff')).setOrigin(1, 0).setDepth(2003)); resourceText(this, pt, 'potion', { height: 22 }).forEach((o) => this.addUi(o)); }
      { const tv = fieldTrainView(s, D); if (!simple && isShown(tv)) this.addUi(this.add.text(870, 444, trainHintText(s, D), style(13, tv === VIEW.DONE ? DONE_TEXT : '#d8d2c2')).setAlpha(tv === VIEW.DONE ? 0.9 : 1).setDepth(2001)); }
    }
    this.midUi = this.ui.slice(midStart);
    if (!s.duel) this.guideRegroup();
    if (!s.duel) { addGuideButton(this); craftPrompt(this); }   // 초보자 안내: ❓ 단추 · 처음 할 수 있게 된 합치기 말풍선
    if (!s.prelude) this.tutAt('regroup');
    this.drawRewards();
    this.drawPreview();
    if (campaign(s)) {
      this.addUi(button(this, 84, 92, 138, 36, '연계 '+teamLinks(s).length+' · 인연 '+activeBonds(s,this.D).length, () => deckBook(this), { depth:2003, size:16, fill:0x263756 }));
    }
    // 작전 한 번에: 💪 앞싸움 · 🎯 노리기 · 🛡 지키기 (+ ? 설명). 2스테이지 수업 뒤부터 보임
    if (s.duel) duelPlanButtons(this);
    else if ((s.tLevel ?? 2) === 2 || (s.tLevel === 1 && (this.save?.hints?.lessonDone || s.enc > 2))) {
      PLAN_BTNS.forEach(([k, label], i) => this.addUi(button(this, 730 + i * 118, 660, 112, this.phone ? 64 : 50, this.phone ? label.split(' ')[1] : label, () => { setPlan(s, this.D, k); sfx('click'); this.toast(`작전: ${label}`, '#9cff6b'); }, { depth: 2002, size: 16, fill: 0x1f2a4a })));
      this.addUi(button(this, 1056, 660, 44, 50, '?', () => this.planHelp(), { depth: 2002, size: 20, fill: 0x2a3a6a }));
    }
    this.addUi(button(this, 1170, 660, 140, this.phone ? 68 : 56, s.prelude ? '▶ 출발' : needsFusion(s)?'합성 준비':requiredPrey(s)&&!fieldHunter(s,D)?'천적 준비':'다음 ▶', () => this.goNext(), { depth: 2002, fill: 0x8a6a1a, stroke: PAL.gold, size: 22 }));
    // 💾 저장한 바로 그 정비에서만: 저장하고 나가기(판은 끝나지 않음 — 다음에 이 스테이지 난이도 창에서 이어 하기)
    if (this.runKept && savedRunOf(this.save, this.stageId)?.enc === s.enc) this.addUi(button(this, 64, this.phone ? 172 : 166, 104, this.phone ? 44 : 34, this.phone ? '💾 저장' : '💾 저장·나가기', () => {   // 전술 분석 단추 위에 포개져 있던 것을 왼쪽 빈 곳으로(2026-12-28)
      keepRun(this.save,s);
      if (!writeSave(this.registry.get('storage'),this.save)) return this.toast('저장 공간을 확인해 주세요.', '#ff8a7a');
      this.leaving = true;
      this.scene.start('StageSelect');
    }, { depth: 2002, fill: 0x1d4a6a, stroke: 0x9fe0ff, size: 13, tip: '지금까지 한 판을 저장하고 나가요. 다음에 이어서 할 수 있어요' }));
    if (this.meterLast) this.addMeterBtn();
    if (this._foKeep) { this._foKeep = false; enterFaceoff(this, seatXY); }   // 진영 대치 화면을 보던 중이면 다시 그 화면으로
    if (this.live) liveRegroup(this);
  }

  /**
   * 첫 출전 고르기(2026-12-05 "첫 웨이브에 출전할 3마리 고를 수 있게"): 출전 줄 하나 + 덱 줄 하나를 눌러 맞바꿈.
   * y0 = 위쪽 끝. 도전 안내 상자가 있으면 그 밑으로(카드를 조금 작게)
   */
  drawStarterPick(y0) {
    const s = this.state, D = this.D, ch = starterChoices(s, D);
    if (!ch) return;
    const small = y0 > 200, cw = small ? 84 : 96, chh = small ? 78 : 100, gap = 10;
    const challenge = !small && challengeLine(s, this.save);
    const suggest = !small && frontSuggestion(s, D);
    fitLine(this.addUi(this.add.text(684, y0, challenge || '🎯 첫 출전 고르기', style(22, TXT.gold)).setDepth(2002)), suggest ? 252 : 550);
    const change = (uid, sp) => {
      const r = swapStarter(s, D, uid, sp);
      if (r.ok) { sfx('evolve'); this.toast(`🔁 ${D.unitById[r.out]?.name ?? ''} → ${D.unitById[sp]?.name ?? ''} 출전!`, '#9cff6b'); this.uViews.forEach((v) => v.c.destroy()); this.uViews.clear(); }
    };
    if (suggest) {
      const { uid, from, to } = suggest;
      const label = `막기 보강 · ${D.unitById[from].name} → ${D.unitById[to].name}`;
      this.addUi(button(this,1090,192,290,58,label,()=>{
        change(uid,to);
        this.showRegroup();
      },{ depth:2005, variant:'jade', size:23 }));
    }
    this.addUi(this.add.text(684, y0 + 28, '동물을 눌러 정보 확인과 교체', style(16, TXT.sub)).setDepth(2002));
    const card = (x, y, speciesId, kind, key, on) => {
      this.addUi(cardImage(this, x, y, cw, chh, { depth: 2002, ...(on ? { rim: PAL.success } : {}), sunk: !on }));
      const c = this.addUi(this.add.container(x + cw / 2, y + chh - 24).setDepth(2003));
      const rg = unitRig(this, { kind: 'base', speciesId, stage: startStageOf(s, D, speciesId), uid: -1 }, c, small ? 0.2 : 0.25);
      if (rg) rg.view.update(0); else c.add(this.add.text(0, -24, '🐾', style(30)).setOrigin(0.5));
      const nm = this.addUi(this.add.text(x + cw / 2, y + chh - 4, D.unitById[speciesId]?.name ?? speciesId, style(13, '#f0e6d0', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5, 1).setDepth(2004));
      if (nm.width > cw - 6) nm.setScale((cw - 6) / nm.width);
      if (on) this.addUi(this.add.text(x + cw - 6, y + 4, '✔', style(15, '#9cff6b')).setOrigin(1, 0).setDepth(2004));
      const z = this.addUi(this.add.zone(x, y, cw, chh).setOrigin(0, 0).setInteractive({ useHandCursor: true }).setDepth(2005));
      z.on('pointerdown', () => {
        sfx('click');
        const unit = on ? s.field.find(u=>u.uid===key) :
          previewAnimal(D,speciesId,startStageOf(s,D,speciesId),s.builds?.[speciesId]);
        const swaps = (on ? ch.rest.map(id=>({speciesId:id})) : ch.field).map(f=>({
          name: D.unitById[f.speciesId].name,
          choose: () => { change(on ? key : f.uid, on ? f.speciesId : key); this.showRegroup(); },
        }));
        if (unit) showPrepAnimal(this,unit,{preview:!on,swaps});
      });
    };
    const rowY1 = y0 + 54, rowY2 = rowY1 + chh + 26;
    this.addUi(this.add.text(684, rowY1 + chh / 2, '출전', style(14, '#9cff6b')).setOrigin(0, 0.5).setDepth(2002));
    ch.field.forEach((f, i) => card(730 + i * (cw + gap), rowY1, f.speciesId, 'field', f.uid, true));
    this.addUi(this.add.text(684, rowY2 + chh / 2, '덱', style(14, '#8fd3ff')).setOrigin(0, 0.5).setDepth(2002));
    const n = ch.rest.length, cw2 = Math.min(cw, Math.floor((1236 - 730 - gap * (n - 1)) / n));
    ch.rest.forEach((id, i) => card(730 + i * (cw2 + gap), rowY2, id, 'rest', id, false));
  }

  /** 정비 화면 '📊 전투 기록' 단추: 다른 글자·단추·'다음 적' 상자와 안 겹치는 빈자리를 골라 놓음(화면 안) */
  addMeterBtn() {
    if (this.state.duel) {   // 덱 대결: 상대 덱·교체 줄과 안 겹치는 제목 오른쪽
      this.meterBtnRect = { x: 1106, y: 92, w: 130, h: 34 };
      this.addUi(button(this, 1171, 109, 130, 34, this.registry.get('T')?.('meter.button') ?? 'meter.button', () => this.openMeter(), { depth: 2002, size: 15, fill: 0x24303f }));
      return;
    }
    if (this.phone && !this.state.duel) {
      this.meterBtnRect = { x:1022, y:90, w:132, h:56 };
      this.addUi(button(this,1088,118,132,56,'기록',()=>this.openMeter(),{depth:2002,variant:'ghost'}));
      return;
    }
    const busy = [{ x: 684, y: 500, w: 552, h: 116 }];   // '다음 적' 상자(그래픽이라 크기를 직접 적음)
    for (const o of this.ui) {
      if (!o?.visible || !o.getBounds || o.type === 'Graphics') continue;
      const b = o.getBounds(); if (b.width < 2 || b.height < 2 || b.width > 600) continue;
      busy.push({ x: b.x, y: b.y, w: b.width, h: b.height });
    }
    const hit = (r) => busy.some((q) => r.x < q.x + q.w + 4 && q.x < r.x + r.w + 4 && r.y < q.y + q.h + 4 && q.y < r.y + r.h + 4);
    const cand = [MREG, ...MREG_ALT].map((c) => ({ x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h }))
      .filter((r) => r.x >= 4 && r.y >= 4 && r.x + r.w <= 1276 && r.y + r.h <= 716);
    const r = cand.find((c) => !hit(c)) ?? cand[0];
    this.meterBtnRect = r;
    const mb = this.addUi(button(this, r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, this.registry.get('T')?.('meter.button') ?? 'meter.button', () => this.openMeter(), { depth: 2002, size: 13, fill: 0x24303f }));
    if (r.y > 336 && r.y < 490) { this.midUi?.push(mb); if (this.sub?.some((o) => o?.scene)) mb.setVisible(false); }   // 보상을 펼치는 자리에 있으면 펼친 동안 숨김(유물 설명을 가렸음)
  }

  drawRewards() {
    const s = this.state, D = this.D, o = s.offer;
    this.rewardObjs?.forEach((x) => x.destroy()); this.rewardObjs = []; this.recText = null;
    const add = (x) => { this.rewardObjs.push(x); this.ui.push(x); return x; };
    if (s.prelude) return;
    const phone = this.phone && !s.duel;
    if (phone) {
      const left = 1 + freePicks(s), label = o?.taken ? '보상을 받았어요' : o?.free ? (left > 1 ? `지원군! ${left}개 골라요` : '마지막 하나를 골라요') : o?.bought ? '하나 더 골라요' : '하나만 골라요';
      add(this.add.text(684,162,label,style(32,TXT.main)).setDepth(2001));
    } else add(this.add.text(684, 184, o?.taken ? `보상 ✔${o.bought ? ` (+${o.bought})` : ''}` : o?.free ? `지원군 ${1 + freePicks(s)}개` : o?.bought ? '하나 더 고르기' : '보상 1개', style(18, o?.free && !o.taken ? '#8affc4' : '#ffffff')).setDepth(2001));
    if (o?.taken && freePicks(s)) { buyExtraReward(s, D); this.drawRewards(); return; }          // 깃발 지원군(climb.js): 공짜 보상이 남았으면 바로 다음 것을 고름
    // 금화로 하나 더
    if (o?.taken) { const c = extraCost(s, D), canMore = (o.bought ?? 0) < (gcfg(D).extraMax ?? 2) + (o.free ?? 0); const bb = add(button(this, phone ? 1112 : 1150, phone ? 178 : 192, phone ? 246 : 170, phone ? 56 : 34, !canMore ? doneLabel('하나 더') : !phone && this.textures.exists('icon-coin') ? `     ${c} 하나 더` : `💰${c} 하나 더`, () => { const r = buyExtraReward(s, D); if (!r.ok) { this.toast(spendMsg('extra', r.reason)); return; } sfx('coin'); this.goldText?.setText(`💰 ${s.gold}`); this.drawRewards(); }, { depth: 2003, size: 14, fill: canMore && s.gold >= c ? 0x5a4a14 : PAL.s1, stroke: PAL.gold })); bb.setEnabled(canMore && s.gold >= c); if (!phone && canMore && this.textures.exists('icon-coin')) add(pixIcon(this, 'coin', 1150 - 52, 192, 28).setDepth(2004)); }
    if (!o) return;
    if (o.taken) this.tutAt('reward');
    const bonus = featured(s), invited = !this.tut && inviteNow(s, D);
    if (s.firstFusion || bonus || (s.stones>0 && !o.taken)) {
      const msg = invited ? invited.name + ' 성체 등장' : [bonus ? '특별 보상' : '', s.firstFusion ? '첫 키메라 확정' : s.stones?'연성석 '+s.stones+'개':''].filter(Boolean).join('  ·  ');
      const tapStone = (t) => { if (!s.firstFusion && s.stones) resourceText(this, t, 'stone', { height: phone ? 40 : 28 }).forEach(add); };
      if (phone) {
        if (!o.taken) {
          const info = fitLine(add(this.add.text(1236,180,msg,style(28,TXT.gold)).setOrigin(1,.5).setDepth(2002)),270);
          if (!invited) tapStone(info);
        }
      } else {
        const info = fitLine(add(this.add.text(806,184,msg,style(18,'#ffda87')).setDepth(2002)),230);
        if (!invited) tapStone(info);
      }
    }
    const y = 214, w = 180;
    // 보상 카드 = 그림 버튼(2026-11-27): 🌐 돌아가는 지구본 · 🍖 도트 고기 · 💎 도트 보석. 글자는 옆에 짧게
    this.rewardGlobe = null;
    const card = (i, title, desc, color, onClick, on = true) => { // eslint-disable-line
      const x = 684 + i * (w + 12);
      const kind = ['globe', 'food', 'relic'][i];
      if (o.dropped === kind) { on = false; desc = '🔒 막힘'; }
      const taken = o.taken === kind, act = this.rewardActive === kind && !o.taken;
      // 누른 카드는 환하게: 흰 테두리 + 빛 + '고르는 중'
      if (act) { const glow = add(this.add.rectangle(x + w / 2, y + 59, w + 14, 132, color, 0.35).setDepth(2000)); this.tweens.add({ targets: glow, alpha: { from: 0.55, to: 0.15 }, yoyo: true, repeat: -1, duration: 420 }); }
      add(cardImage(this, x, y, w, 118, { depth: 2001, sel: act || taken, on, hover: act, ...(act || taken ? {} : { rim: color }) }));
      const iconX = x+(phone ? 90 : 52), iconY = y+(phone ? 37 : 56);
      { const nw = phone ? 76 : 88, nh = phone ? 66 : 102; add(nicheImage(this, iconX - nw / 2, phone ? y + 6 : y + 8, nw, nh, [0x5fa8f0, 0xf0a040, 0xb06cf0][i], { depth: 2001.5, on, seed: 3 + i })); if (on && !o.taken) twinkle(this, iconX, iconY, phone ? 26 : 36, 2003, 4).forEach(add); }
      let pic = null;
      if (kind === 'globe') {
        const G = new Globe(this, iconX - 1, iconY - (phone ? 3 : 2), phone ? 21 : 30, this.registry.get('raw').globe, { depth: 2002, speed: on && !o.taken ? 5 : 0.6 });
        add(G); this.rewardGlobe = G; pic = G;
        if (!on) G.objs.forEach((q) => q.setAlpha?.(0.35));
      } else {
        pic = add(pixIcon(this, kind === 'food' ? 'meat' : 'gem', iconX, iconY, phone ? 58 : 80).setDepth(2002));
        if (!on) pic.setAlpha(0.3).setTint(0x777777);
        else if (!o.taken) { const tw = this.tweens.add({ targets: pic, y: pic.y - 5, duration: 700 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); pic.once('destroy', () => tw.remove()); }   // 그림이 사라지면 둥실 트윈도 끔(교전마다 2개씩 새던 것, 2026-12-02 점검)
      }
      if (phone) {
        const action = !on ? (o.dropped===kind ? '잠김' : kind==='globe' ? '자리 없음' : '없음')
          : taken ? '받았어요' : invited && kind === 'globe' ? '성체 고르기' : act && kind==='food' ? '먹이 취소' : ['친구 뽑기','먹이 주기','유물 보기'][i];
        fitLine(add(this.add.text(x+90,y+91,action,titleStyle(32,taken ? TXT.gold : on ? TXT.main : TXT.muted)).setOrigin(.5).setDepth(2002)),170);
      } else {
        if (act) { add(this.add.text(x + w / 2, y + 112, '▼ 고르는 중', style(13, '#ffffff', { backgroundColor: '#000000aa', padding: { x: 6, y: 1 } })).setOrigin(0.5).setDepth(2004)); }
        add(this.add.text(x + 102, y + 26, title, style(19, on ? '#ffffff' : '#777777', { stroke: '#000', strokeThickness: 3 })).setDepth(2002));
        add(this.add.text(x + 102, y + 56, desc, style(13, on ? '#d8d2c2' : '#666666', { wordWrap: { width: 74 } })).setDepth(2002));
      }
      const z = add(this.add.zone(x + w / 2, y + 59, w, 118).setInteractive({ useHandCursor: on && !o.taken }).setDepth(2003));
      z.on('pointerover', () => { if (on && !o.taken && kind !== 'globe') pic.setScale(pic.scaleX * 1.1); });
      z.on('pointerout', () => { if (kind !== 'globe' && pic.scene) pic.setDisplaySize(phone ? 58 : 80, phone ? 58 : 80); });
      z.on('pointerdown', () => { if (on && !o.taken) onClick(); });
    };
    const need = wetlandTip(s);
    const canRecruit = !o.taken && o.dropped !== 'globe' && (s.bench.includes(null) || s.seats.includes(null));
    const rec = !this.guideOn() || o.taken ? null : need && canRecruit
      ? {kind:'globe', why:need.advice} : recommendReward(s,D);
    if (phone && rec && !this.tut) {
      const i = ['globe','food','relic'].indexOf(rec.kind);
      add(this.add.text(688+i*192,y+4,'추천',style(20,TXT.dark,{backgroundColor:TXT.success,padding:{x:4,y:2}})).setDepth(2004));
    } else if (!phone && rec) { const i = ['globe', 'food', 'relic'].indexOf(rec.kind); const x = 684 + i * 192; add(this.add.text(x + 172, y + 6, '👍 추천', style(13, '#0d1222', { backgroundColor: '#9cff6b', padding: { x: 5, y: 2 } })).setOrigin(1, 0).setDepth(2004)); this.recText = add(this.add.text(684, y + 124, `💡 ${rec.whyKey ? this.registry.get('T')?.(rec.whyKey, rec.whyVars) ?? rec.whyKey : rec.why}`, style(13, '#9cff6b')).setDepth(2002)); }
    const pick = (kind, go) => () => {
      const again = this.rewardActive === kind;
      this.dropMeat();
      this.rewardActive = again && kind === 'food' ? null : kind;
      this.drawRewards();
      if (this.tut) {
        const prompt = !this.rewardActive ? '보상을 골라요' : {
          globe:'데려올 친구를 골라요', food:'먹이를 줄 친구를 눌러요', relic:'유물을 눌러 살펴봐요'
        }[kind];
        const help = this.rewardActive === 'food' ? (featured(s) ? '한 번에 어른으로 자라요' : `고기 하나 = 경험치 +${xpCfg(this.D).meat}`) : '';
        this.tutShow(prompt,null,null,help); this.tut.hint = true;
      }
      if (this.rewardActive) go();
    };
    card(0, '동물', s.slimeMemory && o.dropped!=='globe' ? D.unitById[s.slimeMemory].name+' 기억' : bonus ? '성체 영입' : '새 친구 뽑기', PAL.gold, pick('globe', () => this.spinGlobe()), s.bench.includes(null) || s.seats.includes(null));
    card(1, '먹이', bonus ? '즉시 성체' : `경험치\n+${xpCfg(this.D).meat}`, PAL.success, pick('food', () => this.holdMeat()));
    card(2, '유물', o.relic && bonus ? '+ 유전자\n물약 1개' : o.relic ? '팀 전체\n끝까지 셈' : '없음', PAL.magic, pick('relic', () => this.showRelics()), !!o.relic);
    // 유물 카드에 고를 수 있는 유물 그림을 작게(무엇을 받는지 바로 보이게)
    if (!phone && o.relic && o.dropped !== 'relic' && o.taken !== 'relic') o.relic.slice(0, 3).forEach((id, k) => { const r = D.relicById[id]; if (r) add(relicIcon(this, r, 684 + 2 * 192 + 112 + k * 24, y + 100, 22).setDepth(2002)); });
    this.sub?.forEach((x) => x.destroy()); this.sub = [];
    this.midUi?.forEach((m) => m.setVisible?.(true));
    this.hidePrev = false; this.prevUi?.forEach((m) => m.setVisible?.(true));
  }

  subUi(o) { this.sub.push(o); this.ui.push(o); return o; }

  /** 먹이: 누르면 고기를 손에 쥠(마우스·손가락을 따라다님) → 동물을 누르면 그 동물에게 날아가 먹임 */
  holdMeat() {
    this.dropMeat();
    this.pickFood = true;
    if (this.phone && !this.live) {
      // The selected card shows the food. A mouse-style floating label would
      // sit right on top of that card after a touch has ended.
      this.meat = pixIcon(this,'meat',966,251,58).setDepth(3100).setVisible(false);
      if (!this.tut) {
        const msg = featured(this.state) ? '친구를 누르면 바로 어른이 돼요' : '먹이를 줄 친구를 눌러요';
        this.meatTip = this.add.text(960,368,msg,style(32,TXT.success,{
          backgroundColor:'#0d1222',fixedWidth:552,align:'center',padding:{y:6},
        })).setOrigin(.5).setDepth(2005);
      }
      return;
    }
    const p = this.input.activePointer;
    this.meat = pixIcon(this, 'meat', p.worldX || 900, p.worldY || 300, 64).setDepth(3100).setAngle(-20);
    this.meatTip = this.add.text(p.worldX || 900, (p.worldY || 300) + 40, '먹일 동물을 눌러요', style(13, '#9cff6b', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(3100);
    this.tweens.add({ targets: this.meat, angle: 10, yoyo: true, repeat: -1, duration: 380 });
    this.meatMove = (q) => { this.meat?.setPosition(q.worldX + 18, q.worldY - 18); this.meatTip?.setPosition(q.worldX + 18, q.worldY + 26); };
    this.input.on('pointermove', this.meatMove);
    if (!this.tut) this.toast(featured(this.state) ? '먹일 동물을 고르세요. 어린 동물과 성장기는 바로 성체가 됩니다.' : '🍖 고기를 쥐었어요. 먹일 동물을 눌러요(먹이 카드를 다시 누르면 내려놓아요)', '#9cff6b');
  }
  dropMeat(toX = null, toY = null) {
    this.pickFood = false;
    if (this.meatMove) { this.input.off('pointermove', this.meatMove); this.meatMove = null; }
    this.meatTip?.destroy(); this.meatTip = null;
    const m = this.meat; this.meat = null;
    if (!m) return;
    if (toX == null) { m.destroy(); return; }
    m.setVisible(true);
    this.tweens.killTweensOf(m);
    this.tweens.add({ targets: m, x: toX, y: toY - 40, scale: m.scale * 0.5, angle: 360, duration: 320, ease: 'Quad.in', onComplete: () => { this.fx.burst?.('spark', toX, toY - 40, 10, 0xffc9a0); m.destroy(); } });
  }

  /** 지구본 연출 덮개·타이머를 지움. immediate면 페이드 없이 바로 지움(정비 화면을 닫거나 새 연출을 시작할 때) */
  stopGlobeSpin(immediate = true) {
    endGlobeSpinSession(this.globeSpinSess);
    this.globeSpinSess = null;
    this.finishGlobeSpin = null;
    this.globeSpin = false;
    this.globeSpinLeft = 0;
    this.globeSpinCleanup = null;   // 이전에 예약해 둔 지우기는 더 이상 안 씀(새 연출의 그림을 지워 버리지 않게)
    const G = this.bigGlobe, objs = this.globeSpinObjs ?? [];
    objs.forEach((o) => { try { o.disableInteractive?.(); } catch { /* */ } });   // 페이드 동안에도 다시 돌리기·고르기가 눌리게
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (this.globeSpinCleanup === cleanup) this.globeSpinCleanup = null;
      objs.forEach((o) => { try { o.destroy(); } catch { /* already gone */ } });
      if (G && !G.dead) { try { G.destroy(); } catch { /* already gone */ } }
      if (this.bigGlobe === G) this.bigGlobe = null;
      if (this.globeSpinObjs === objs) this.globeSpinObjs = [];
    };
    for (const o of [...objs, G, ...(G?.objs ?? [])]) if (o) this.tweens.killTweensOf(o);
    if (immediate || !G || G.dead) cleanup();
    else {
      this.globeSpinCleanup = cleanup;
      const fade = [...objs, ...G.objs].filter((o) => o && o.scene);
      if (fade.length) this.tweens.add({ targets: fade, alpha: 0, duration: 260, onComplete: cleanup });
      else cleanup();
      this.time.delayedCall(500, () => { if (this.globeSpinCleanup === cleanup) cleanup(); });   // 페이드가 안 끝나도 덮개가 남지 않게
    }
  }

  /** 지구본 카드를 누르면: 화면 가운데 큰 지구본으로 다가가(클로즈업) 빙글빙글 → 첫 후보의 대륙·사는 곳에 핀 → 망원경 빛 → 고르기 카드 */
  spinGlobe() {
    const s = this.state, first = s.offer?.globe?.[0] && this.D.unitById[s.offer.globe[0].speciesId];
    if (!first || !globeNeedsSpin(s.offer)) { this.showGlobe(); this.showGlobePop(); return; }   // 이미 한 번 봤으면(먹이 갔다가 돌아옴) 바로 고르기
    markGlobeSpun(s.offer);
    // 이전 연출의 타이머·덮개를 먼저 지움(건너뛴 뒤 바로 다시 돌리면, 이전 '끝' 타이머가 새 연출을 닫고 덮개가 남는 일이 있었음)
    this.stopGlobeSpin(true);
    const sess = this.globeSpinSess = beginGlobeSpinSession(null);
    const gen = sess.gen;
    this.globeSpin = true;
    this.globeSpinLeft = 2.9;
    sfx('summon');
    const CN = { eurasia: '유라시아', america: '아메리카', africa: '아프리카' }, HN = { forest: '숲', field: '들판', village: '마을', plains: '초원', mountain: '산', wetland: '습지' };
    const objs = [];
    const shade = this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0).setDepth(3000).setInteractive();
    objs.push(shade);
    this.globeSpinObjs = objs;
    this.tweens.add({ targets: shade, fillAlpha: 0.78, duration: 260 });
    const G = new Globe(this, 640, 330, 170, this.registry.get('raw').globe, { depth: 3001, speed: 30 });
    this.bigGlobe = G;
    // 클로즈업: 작게 시작해 확 다가옴(반지름을 키움), 받침·후광은 따라 나타남
    const R0 = G.R; G.R = 30; G.draw();
    const rest = G.objs.filter((q) => q !== G.g && q !== G.over && q !== G.label && q !== G.stand && q !== G.pinIm);
    rest.forEach((q) => q.setAlpha?.(0));
    this.tweens.add({ targets: G, R: R0, duration: 460, ease: 'Back.out', onUpdate: () => { if (!G.dead) G.draw(); } });
    this.tweens.add({ targets: rest, alpha: 1, duration: 460 });
    const cap = this.add.text(640, 588, '빙글빙글… 어디의 친구일까?', style(24, '#ffffff', { stroke: '#000', strokeThickness: 5 })).setOrigin(0.5).setDepth(3005);
    objs.push(cap);
    const done = () => {
      if (!isGlobeSpinCurrent(this.globeSpinSess, gen)) return;
      this.finishGlobeSpin = null;
      cap.setVisible(false);  // 추천 문구와 같은 자리에 남지 않도록 그림만 서서히 지움
      this.stopGlobeSpin(false);
      if (this.state?.phase === 'regroup') { this.showGlobe(); this.showGlobePop(); }
    };
    this.finishGlobeSpin = done;
    shade.on('pointerdown', done);   // 누르면 건너뛰기
    sess.timers.push(this.time.delayedCall(480, () => {
      if (!isGlobeSpinCurrent(this.globeSpinSess, gen) || G.dead) return;
      G.spinTo(first.continent, HAB_SPOT[`${first.continent}:${first.habitat}`], 900, { cont: CN[first.continent] ?? '', hab: HN[first.habitat] ?? '' }, {
        onStop: () => { if (!isGlobeSpinCurrent(this.globeSpinSess, gen) || !cap.scene) return; cap.setText(`${CN[first.continent] ?? ''}!`); this.cameras.main.flash(90, 255, 250, 220); sfx('hold'); },
        onPin: () => { if (!isGlobeSpinCurrent(this.globeSpinSess, gen) || !cap.scene) return; cap.setText(`📍 ${CN[first.continent] ?? ''} · ${HN[first.habitat] ?? ''}에서 친구들이 보여요!`); sfx('coin'); this.fx.ring?.(640, 330, 0xffe066, 2.2, 520); },
      });
    }));
    sess.timers.push(this.time.delayedCall(2900, done));
  }

  /**
   * 지구본 후보를 화면 가운데 크게(2026-11-30 "처음 하는 사람은 어딨는지 못 찾더라"): 후보 카드 셋 + 👍 추천(비었거나 약한 열을 채우는 친구).
   * 카드를 누르면 데려오고, 📌 고정 · 🌍 다시 돌리기 · 작게 보기(오른쪽 작은 카드로)도 여기서.
   */
  showGlobePop() {
    const s = this.state, D = this.D, cands = s.offer?.globe ?? [];
    if (!cands.length || s.offer.taken || s.phase !== 'regroup') return;
    hideTip(this);
    const objs = [], add = (o) => { objs.push(this.subUi(o)); return o; };
    const close = () => { objs.forEach((o) => o.destroy?.()); };
    add(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.93).setDepth(3000).setInteractive());
    add(helpButton(this, 1142, 45, 'draft', {depth:3007}));
    const adv = globeAdvice(s,D), cfg = gcfg(D);
    const left = cfg.globeRerollMax - (s.offer.rerolls ?? 0), canRoll = left > 0;
    draftCards(this, add, cands, adv, cfg, ['#ffd84d','#ff8a7a','#9cff6b'], canRoll, (i,sp) => {
      const r = takeReward(s,D,'globe',i);
      if (!r.ok) { this.toast(r.reason === 'benchFull' ? '자리가 없음' : '못 고름'); return; }
      sfx('summon'); this.globeKeep = null; this.rewardActive = null; this.drawRewards(); this.pointNewAnimal(sp,r.unit);
    },(i,kept) => {
      this.globeKeep = kept ? null : i;
      sfx('click'); this.showGlobe(); this.showGlobePop();
    });
    const by = 653;
    if (canRoll) {
      const cost = globeRerollCost(s, D), can = (s.gold ?? 0) >= cost;
      const b = add(button(this, this.phone ? 454 : 520, by, this.phone ? 356 : 250, this.phone ? 68 : 46, `🌍 다시 돌리기 💰${cost}`, () => {
        const r = rerollGlobe(s, D, this.globeKeep);
        if (r.ok) { sfx('coin'); this.updateHud?.(); this.goldText?.setText(`💰 ${s.gold}`); if (this.globeKeep != null) { this.showGlobe(); this.showGlobePop(); this.cameras.main.flash(80, 255, 240, 200); } else { close(); this.spinGlobe(); } }
        else this.toast(r.reason === 'gold' ? `금화가 모자라요 (💰${cost} 필요)` : spendMsg('reroll', r.reason), '#ff8a7a');
      }, { depth: 3004, size: 17, fill: PAL.s1, stroke: PAL.gold }));
      if (!can) b.setEnabled(false);
    }
    add(button(this, canRoll ? 780 : 640, by, 200, this.phone ? 68 : 46, '작게 보기', () => { sfx('click'); close(); }, { depth: 3004, size: 17, fill: 0x24303f }));
  }

  /** 새로 온 동물이 어디 있는지 짚어 줌: 그 자리에 고리 + "여기!" 표시(대기 케이지면 끌어 올리라고 안내) */
  pointNewAnimal(sp,u) {
    const s = this.state;
    const appearId = animalSfxSpecies(sp.id);
    if (appearId) { warmSfx(['voice_' + appearId + '_appear']); this.time.delayedCall(260, () => sfx('voice_' + appearId + '_appear')); }   // 기본 동물 합류는 등장 소리
    else { warmSfx(['voice_' + sp.id]); this.time.delayedCall(260, () => this.voice(sp.id)); }   // 키메라 등은 예전 울음
    if (this.tut && u) this.time.delayedCall(60, () => this.tutAt('joined', u));
    const bi = s.bench.indexOf(u);
    const fu = bi < 0 ? u : null;
    const at = bi >= 0 ? BENCH(bi) : fu ? seatXY('u', fu.seat) : null;
    if (!this.phone || !this.tut) this.toast(bi >= 0 ? `${sp.name} 합류! 아래 대기 케이지에 있어요. 끌어서 자리에 올려요` : `${sp.name} 합류! 바로 자리에 섰어요`, '#9cff6b');
    if (!at) return;
    const ring = this.add.graphics().setDepth(2990);
    const lab = this.add.text(at.x, at.y - 84, '⬇ 새 친구 여기!', style(18, '#0d1222', { backgroundColor: '#9cff6b', padding: { x: 10, y: 4 } })).setOrigin(0.5).setDepth(2991);
    this.addUi?.(ring); this.addUi?.(lab);
    const st = { k: 0 };
    this.tweens.add({ targets: st, k: 1, duration: 700, repeat: 3, onUpdate: () => { if (!ring.scene) return; ring.clear().lineStyle(BORDER.outline, 0x9cff6b, 1 - st.k).strokeCircle(at.x, at.y - 6, 40 + st.k * 34); }, onComplete: () => { ring.destroy(); } });
    this.tweens.add({ targets: lab, y: at.y - 94, yoyo: true, repeat: 5, duration: 300, onComplete: () => lab.destroy() });
  }

  showGlobe() {
    const s = this.state, D = this.D;
    if (!s.offer?.globe) return;
    this.sub?.forEach((x) => x.destroy()); this.sub = [];
    this.midUi?.forEach((m) => m.setVisible?.(false)); this.recText?.setVisible(false);
    this.subUi(this.add.text(684, 344, '하나 고르기', style(14, '#f2b544')).setDepth(2001));
    const g0 = gcfg(D), left = g0.globeRerollMax - (s.offer.rerolls ?? 0), canRoll = left > 0 && !s.offer.taken;
    if (this.globeKeep != null && !s.offer.globe[this.globeKeep]) this.globeKeep = null;
    s.offer.globe.forEach((c, i) => {
      const sp = D.unitById[c.speciesId], x = 684 + i * 192, y = 368, kept = this.globeKeep === i;
      this.subUi(cardImage(this, x, y, 180, 110, { depth: 2001, sel: kept, ...(kept ? {} : { rim: PAL.gold }) }));
      const im = speciesImage(this, sp.id, arrivalStage(s,g0), x + 44, y + 52, 84); if (im) this.subUi(im.setDepth(2002));
      if (!c.memory && !kept) destinyMark(this, sp.id, x, y);
      this.subUi(this.add.text(x + 86, y + 18, sp.name, style(17, '#ffffff')).setDepth(2002));
      this.subUi(this.add.text(x + 86, y + 44, `${ROLE[sp.role] ?? ''}\n사정거리 ${reachOf({ speciesId: sp.id, range: sp.range, stage: 'adult' }, this.D)}칸`, style(12, '#d8d2c2')).setDepth(2002));
      const z = this.subUi(this.add.zone(x + 90, y + 55, 180, 110).setInteractive({ useHandCursor: true }).setDepth(2003));
      z.on('pointerdown', () => { const r = takeReward(s, D, 'globe', i); if (r.ok) { sfx('summon'); this.globeKeep = null; this.rewardActive = null; this.drawRewards(); this.pointNewAnimal(sp,r.unit); } else this.toast(r.reason === 'benchFull' ? '자리가 없음' : '못 고름'); });
      // 고정(📌): 다시 돌릴 때 이 친구는 그대로 두고 나머지 둘만 새로
      if(c.memory)this.subUi(this.add.text(x+90,y,'유전자 기억',style(15,'#0e2327',{backgroundColor:'#98f4d6',padding:{x:8,y:2}})).setOrigin(.5).setDepth(2004));
      if (canRoll && !c.memory) {
        const pin = this.subUi(this.add.text(x + 160, y + 92, '📌', style(18)).setOrigin(0.5).setDepth(2004).setAlpha(kept ? 1 : 0.45));
        const pz = this.subUi(this.add.zone(x + 158, y + 90, 44, 40).setInteractive({ useHandCursor: true }).setDepth(2005));
        pz.on('pointerdown', () => { this.globeKeep = kept ? null : i; sfx('click'); hideTip(this); this.showGlobe(); });
        pz.on('pointerover', () => { pin.setAlpha(1); }); pz.on('pointerout', () => { pin.setAlpha(kept ? 1 : 0.45); });
        if (kept) this.subUi(this.add.text(x + 90, y - 2, '고정', style(12, '#0d1222', { backgroundColor: '#ffffff', padding: { x: 6, y: 1 } })).setOrigin(0.5).setDepth(2004));
      }
    });
    // 다시 돌리기(2026-11-27): 금화를 더 내고 후보 셋을 새로(돌릴수록 비쌈)
    if (canRoll) {
      const cost = globeRerollCost(s, D), can = (s.gold ?? 0) >= cost;
      const b = this.subUi(button(this, 1128, 352, 236, 28, `🌍 다시 돌리기 💰${cost}`, () => {
        hideTip(this);
        const r = rerollGlobe(s, D, this.globeKeep);
        if (r.ok) { sfx('coin'); this.updateHud?.(); this.goldText?.setText(`💰 ${s.gold}`); if (this.globeKeep != null) { this.showGlobe(); this.showGlobePop(); this.cameras.main.flash(80, 255, 240, 200); } else this.spinGlobe(); }
        else this.toast(r.reason === 'gold' ? `금화가 모자라요 (💰${cost} 필요)` : spendMsg('reroll', r.reason), '#ff8a7a');
      }, { depth: 2004, size: 13, fill: PAL.s1, stroke: PAL.gold, tip: `다른 친구를 다시 뽑아요 · 📌 고정한 친구는 남아요 · 남은 ${left}번 · 돌릴수록 비싸져요` }));
      if (!can) b.setEnabled(false);
    }
    this.hidePrev = true; this.prevUi?.forEach((m) => m.setVisible?.(false));   // 다음 적 미리보기 자리에 확률 줄
    this.drawGlobeOdds(canRoll);
  }

  /**
   * 지구본 확률 줄(2026-11-28 "운을 길들이는 재미"): 덱 동물마다 다음 지구본의 후보 셋 안에 들 확률.
   * (다시 돌리기는 지금 후보를 빼고 뽑으므로, 찜한 동물이 지금 없으면 다시 돌릴 때 꼭 나옴)
   * 이미 데리고 있는 종은 낮아지고(×마릿수), 정든 동물(♥)은 조금, 찜(⭐ 눌러서 하나)한 동물은 크게 오름.
   */
  drawGlobeOdds(canRoll) {
    const s = this.state, D = this.D;
    const odds = globeOdds(s, D), n = odds.length;
    if (!n) return;
    this.subUi(this.add.text(684, 490, '🎲 다음 지구본에 나올 확률', style(14, '#f2b544')).setDepth(2001));
    this.subUi(this.add.text(1236, 492, '동물을 눌러 ⭐ 찜 → 더 잘 나와요', style(12, '#d8d2c2')).setOrigin(1, 0).setDepth(2001));
    const W = Math.min(92, 552 / n), x0 = 684 + (552 - W * n) / 2, y = 516;
    const maxPct = Math.max(...odds.map((o) => o.pct), 1);
    odds.forEach((o, i) => {
      const sp = D.unitById[o.id], x = x0 + i * W, cx = x + W / 2;
      const g = this.subUi(this.add.graphics().setDepth(2001));
      g.fillStyle(o.wish ? PAL.s1 : PAL.s0, 1).fillRoundedRect(x + 2, y, W - 4, 82, 10).lineStyle(BORDER.outline, o.wish ? PAL.gold : o.keep ? 0xffffff : 0x3b4b5e, 1).strokeRoundedRect(x + 2, y, W - 4, 82, 10);
      // 막대: 확률 높이
      const bh = Math.round(40 * (o.pct / Math.max(maxPct, 60)));
      g.fillStyle(o.wish ? PAL.gold : PAL.info, 0.28).fillRoundedRect(x + 6, y + 52 - bh, W - 12, bh + 2, 4);
      const im = speciesImage(this, o.id, 'young', cx, y + 30, Math.min(48, W - 18)); if (im) this.subUi(im.setDepth(2002));
      this.subUi(this.add.text(cx, y + 66, `${o.pct}%`, style(18, o.wish ? '#ffd84d' : o.pct >= 60 ? '#9cff6b' : o.pct <= 35 ? '#ff9f9f' : '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2003));
      const marks = `${o.wish ? '⭐' : ''}${o.keep ? '📌' : ''}${o.favor ? '♥'.repeat(Math.min(3, o.favor)) : ''}`;
      if (marks) this.subUi(this.add.text(x + 8, y + 4, marks, style(11, '#ff9ec4')).setDepth(2003));
      if (o.have) this.subUi(this.add.text(x + W - 8, y + 4, `×${o.have}`, style(12, '#aabbcc', { stroke: '#000', strokeThickness: 2 })).setOrigin(1, 0).setDepth(2003));
      if (!s.pool.includes(o.id)) {
        this.subUi(this.add.text(cx,y+7,'손님',style(14,TXT.gold)).setOrigin(.5).setDepth(2003));
        return;
      }
      const z = this.subUi(this.add.zone(cx, y + 41, W - 4, 82).setInteractive({ useHandCursor: true }).setDepth(2004));
      z.on('pointerdown', () => { const r = setWish(s, D, o.id); if (r.ok) { sfx('click'); this.toast(r.wish ? `⭐ ${sp.name} 찜! 지구본에 더 잘 나와요` : '찜을 풀었어요', '#ffd84d'); this.showGlobe(); } });
    });
    this.subUi(this.add.text(684, 604, '×숫자 = 데리고 있는 수(많을수록 덜 나옴) · ♥ = 정든 동물', style(11, '#8899aa')).setDepth(2001));
  }

  /** 유물이 가득(15개)일 때: 새 유물 대신 내려놓을 하나를 고름 */
  pickRelicDrop(newId) {
    const s = this.state, D = this.D, nr = D.relicById[newId], parts = [];
    const add = (o) => { parts.push(o); return o; };
    const close = () => { parts.forEach((o) => o.destroy()); };
    add(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.78).setDepth(3000).setInteractive());
    const box = add(this.add.graphics().setDepth(3001));
    box.fillStyle(0x141a2e, 1).fillRoundedRect(240, 120, 800, 470, 16).lineStyle(BORDER.outline, PAL.magic, 0.9).strokeRoundedRect(240, 120, 800, 470, 16);
    add(this.add.text(640, 152, `💎 유물은 ${relicMax(D)}개까지예요. 하나를 내려놓아요`, style(22, '#ffe2b8')).setOrigin(0.5).setDepth(3002));
    add(relicIcon(this, nr, 300, 206, 44).setDepth(3002));
    add(this.add.text(332, 192, `새로 받을 유물: ${nr.name}`, style(16, '#c4a6ff')).setDepth(3002));
    add(this.add.text(332, 214, relicSimple(nr).split('\n')[0], style(13, '#ffe9a8', { wordWrap: { width: 660 } })).setDepth(3002));
    s.relics.forEach((id, i) => {
      const r = D.relicById[id]; if (!r) return;
      const x = 300 + (i % 5) * 150, y = 270 + Math.floor(i / 5) * 92;
      const g = add(this.add.graphics().setDepth(3002));
      g.fillStyle(0x1f1733, 1).fillRoundedRect(x - 10, y - 30, 140, 80, 10).lineStyle(BORDER.outline, 0x6a5a9a, 0.9).strokeRoundedRect(x - 10, y - 30, 140, 80, 10);
      add(relicIcon(this, r, x + 18, y + 2, 34).setDepth(3003));
      add(this.add.text(x + 40, y - 18, r.name, style(13, '#ffffff', { wordWrap: { width: 86 } })).setDepth(3003));
      const z = add(this.add.zone(x + 60, y + 10, 140, 80).setInteractive({ useHandCursor: true }).setDepth(3004));
      z.on('pointerover', () => g.clear().fillStyle(0x3a1f2a, 1).fillRoundedRect(x - 10, y - 30, 140, 80, 10).lineStyle(BORDER.outline, PAL.danger, 1).strokeRoundedRect(x - 10, y - 30, 140, 80, 10));
      z.on('pointerout', () => g.clear().fillStyle(0x1f1733, 1).fillRoundedRect(x - 10, y - 30, 140, 80, 10).lineStyle(BORDER.outline, 0x6a5a9a, 0.9).strokeRoundedRect(x - 10, y - 30, 140, 80, 10));
      z.on('pointerdown', () => {
        const res = takeReward(s, D, 'relic', newId, id);
        close();
        if (res.ok) { sfx('magic'); this.relicStripNew = true; this.toast(`💎 ${r.name} 내려놓고 ${nr.name} 받음`, '#c4a6ff'); this.rewardActive = null; this.drawRewards(); this.updateHud(); }
        else this.toast('못 바꿈');
      });
    });
    add(button(this, 640, 560, 180, 40, '그만두기', close, { depth: 3005, size: 15 }));
  }

  showRelics() {
    const s = this.state, D = this.D;
    this.sub?.forEach((x) => x.destroy()); this.sub = [];
    this.midUi?.forEach((m) => m.setVisible?.(false)); this.recText?.setVisible(false);
    if (this.phone) this.subUi(this.add.text(684,336,relicsFull(s,D) ? '가득 찼어요 · 하나를 바꿔요' : '유물을 눌러 살펴봐요',style(24,TXT.magic)).setDepth(2002));
    else this.subUi(this.add.text(684, 344, relicsFull(s, D) ? `💎 ${s.relics.length}/${relicMax(D)} 가득! 받으려면 가진 유물 하나를 내려놓아요` : `카드를 눌러 비교해요. 누가 무엇을 받는지 그림으로 보여요 · 💎 ${s.relics?.length ?? 0}/${relicMax(D)}`, style(14, relicsFull(s, D) ? '#ffb86b' : '#c4a6ff')).setDepth(2001));
    s.offer.relic.forEach((id, i) => {
      const r = D.relicById[id], x = 684 + i * 192, y = 368;
      const RC = { common: 0x6fb0ff, rare: 0xc07cff, epic: 0xffb43a, legend: 0xff7ab8 }[r.rarity] ?? 0xc07cff;   // 귀한 정도 = 빛 색
      this.subUi(cardImage(this, x, y, 180, 120, { depth: 2001, rim: RC }));
      if (!this.phone) { this.subUi(nicheImage(this, x + 6, y + 6, 52, 56, RC, { depth: 2001.5, seed: i + 5 })); twinkle(this, x + 32, y + 34, 24, 2003, r.rarity === 'common' ? 2 : 4).forEach((q) => this.subUi(q)); }
      if (this.phone) {
        this.subUi(relicIcon(this,r,x+90,y+35,54).setDepth(2002));
        fitLine(this.subUi(this.add.text(x+90,y+88,r.name,style(28,TXT.main)).setOrigin(.5).setDepth(2002)),166);
      } else {
        this.subUi(relicIcon(this, r, x + 32, y + 35, 40).setDepth(2002));
        this.subUi(this.add.text(x + 62, y + 12, r.name, style(15, '#ffffff', { wordWrap: { width: 112 } })).setDepth(2002));
        this.subUi(this.add.text(x + 12, y + 62, relicSimple(r), style(13, '#ffe9a8', { wordWrap: { width: 160 }, lineSpacing: 2 })).setDepth(2002));
      }
      const z = this.subUi(this.add.zone(x + 90, y + 60, 180, 120).setInteractive({ useHandCursor: true }).setDepth(2003));
      // A card always opens an explanation. Never consume a reward on the inspection tap.
      const offer = s.offer;
      const inspect = () => this.relicDetail(r, () => {
        if (s.phase !== 'regroup' || s.offer !== offer || offer.taken || !offer.relic.includes(id)) return;
        if (relicsFull(s, D)) return this.pickRelicDrop(id);
        const res = takeReward(s, D, 'relic', id);
        if (!res.ok) { this.toast('지금은 이 유물을 받을 수 없어요.'); return; }
        sfx('magic');
        this.relicStripNew = true;
        this.toast('💎 '+r.name+' · 이번 판 끝까지 적용돼요', '#c4a6ff');
        this.rewardActive = null;
        this.drawRewards();
        this.updateHud();
        this.tutAt('relic');
      });
      z.on('pointerdown', inspect);
      if (this.phone) return;
      const link = relicLink(s,id);
      if (link) this.subUi(this.add.text(x+8,y+102, (link.active ? '유지 ' : link.ready ? '발동 ' : '연계 ')+link.name, style(12,link.ready?'#88f4c8':'#c5bcf7',{backgroundColor:'#21182e'})).setDepth(2004));
      const more = this.subUi(this.add.text(x + 172, y + 112, '자세히 ▸', style(12, '#c4a6ff', { backgroundColor: '#0d1222', padding: { x: 4, y: 1 } })).setOrigin(1, 1).setDepth(2004).setInteractive({ useHandCursor: true }));
      more.on('pointerdown', (p, lx, ly, ev) => { ev?.stopPropagation?.(); inspect(); });
    });
  }

  /** 유물 자세히: 큰 그림 · 쉽게 말하면 · 정확히 · 옛이야기 한 줄 · 어디서 나오나 */
  /** 리더 스킬 설명 창(위쪽 띠의 👑를 누르면): 누가 리더인지, 팀 전체에 무엇이 듣는지 */
  leaderDetail(lead) {
    const D = this.D, objs = [], a = D.unitById[lead.leader];
    const add = (o) => { objs.push(o); return o; };
    add(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.75).setDepth(3200).setInteractive());
    const g = add(this.add.graphics().setDepth(3201)); g.fillStyle(0x2a2210, 1).fillRoundedRect(330, 190, 620, 320, 18).lineStyle(BORDER.outline, PAL.gold, 1).strokeRoundedRect(330, 190, 620, 320, 18);
    add(this.add.text(430, 280, lead.icon, { fontSize: '84px' }).setOrigin(0.5).setDepth(3202));
    add(this.add.text(510, 218, `👑 ${a?.name ?? ''} · ${lead.name}`, style(28, '#ffd84d', { stroke: '#000', strokeThickness: 4 })).setDepth(3202));
    add(this.add.text(510, 262, `리더 스킬 · ${lead.kind} · 이번 판 내내 팀 전체에 들어요`, style(14, '#e8d9a8')).setDepth(3202));
    add(this.add.text(510, 294, lead.desc, style(18, '#ffffff', { wordWrap: { width: 410 }, lineSpacing: 4 })).setDepth(3202));
    add(this.add.text(360, 410, `💡 ${lead.tip}`, style(15, '#9cff6b', { wordWrap: { width: 560 } })).setDepth(3202));
    add(this.add.text(360, 456, `💗 정 ♥${lead.favor} · ♥마다 리더 스킬 수치 +${D.config.leader?.favorPct ?? 0}% (덱 화면에서 정 붙이기)`, style(14, '#ff9fbf')).setDepth(3202));
    const close = () => { objs.forEach((o) => o.destroy()); cb.destroy(); };
    const cb = button(this, 910, 220, 44, 44, '✕', close, { depth: 3203, size: 18 });
    objs[0].on('pointerdown', close);
  }

  relicDetail(r, choose = null) {
    const D = this.D, objs = [], gc = gcfg(D);
    const add = (o) => { objs.push(o); return o; };
    add(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.75).setDepth(3200).setInteractive());
    const tale = D.tales?.relics?.[r.id];
    const home = gc.relicHome?.[r.id], where = (gc.relicTier ?? []).includes(r.id) ? '신계에서만' : (gc.relicHard ?? []).includes(r.id) ? `하드에서만${home ? ` · ${D.stageById[home]?.name ?? ''}` : ''}` : home ? `${D.stageById[home]?.name ?? home}에서만` : '어디서나';
    if (this.phone) {
      const link = relicLink(this.state,r.id);
      const rarity = {common:'흔함',rare:'드묾',epic:'아주 귀함'}[r.rarity];
      add(panel(this,126,76,1028,446,{depth:3201,tone:'dark',alpha:1}));
      add(relicIcon(this,r,270,211,162).setDepth(3202));
      fitLine(add(this.add.text(412,156,r.name,titleStyle(44,TXT.gold)).setOrigin(0,.5).setDepth(3202)),524);
      const summary = add(this.add.text(412,257,r.id==='raid_bell' ? '보스의 보라색 막대를 끊는 데 필요한 점수가 1 줄어요.' : relicSimple(r),style(36,TXT.main,{wordWrap:{width:650,useAdvancedWrap:true},lineSpacing:6})).setOrigin(0,.5).setDepth(3202));
      summary.setScale(Math.min(1,136/summary.height));
      const linkText = link && (link.active?'유지 ':link.ready?'발동 ':'연계 ')+link.name;
      fitLine(add(this.add.text(198,416,linkText || rarity || '',style(32,TXT.magic)).setOrigin(0,.5).setDepth(3202)),526);
      add(button(this,906,416,300,84,'자세한 효과',()=>readDetails(this,r.name,[r.desc,linkText,rarity,tale,'나오는 곳 · '+where+' (한 번 얻으면 어디서나)']),{depth:3203}));
    } else {
      const g = add(this.add.graphics().setDepth(3201)); g.fillStyle(0x1f1733, 1).fillRoundedRect(330, 170, 620, 360, 18).lineStyle(BORDER.outline, PAL.magic, 1).strokeRoundedRect(330, 170, 620, 360, 18);
      add(relicIcon(this, r, 430, 270, 120).setDepth(3202));
      add(this.add.text(510, 200, r.name, style(30, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setDepth(3202));
      add(this.add.text(510, 244, { common: '흔함', rare: '드묾', epic: '아주 귀함' }[r.rarity] ?? '', style(14, '#c4a6ff')).setDepth(3202));
      add(this.add.text(510, 276, `👉 쉽게 말하면\n${relicSimple(r)}`, style(18, '#ffe9a8', { wordWrap: { width: 420 }, lineSpacing: 4 })).setDepth(3202));
      add(this.add.text(360, 380, `📋 정확히: ${r.desc}`, style(15, '#d8d2c2', { wordWrap: { width: 560 } })).setDepth(3202));
      if (tale) add(this.add.text(360, 424, `📖 ${tale}`, style(14, '#aab4be', { wordWrap: { width: 560 }, fontStyle: 'italic' })).setDepth(3202));
      add(this.add.text(360, 466, `🎁 나오는 곳: ${where} (한 번 얻으면 어디서나)`, style(14, '#ffd84d')).setDepth(3202));
    }
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      objs.forEach(o=>o.destroy());
    };
    add(button(this, this.phone ? 1066 : 904, this.phone ? 152 : 211, this.phone ? 92 : 72, this.phone ? 76 : 64, '✕', close, { depth:3203, size:21 }));
    if (choose) {
      add(button(this, 470, 591, 272, 96, '다시 비교', close, {depth:3203,size:23}));
      add(button(this, 790, 591, 310, 96, relicsFull(this.state,D)?'교체할 유물 고르기':'이 유물 선택', () => {
        if (!closed) { close(); choose(); }
      }, {depth:3203,size:23,variant:'jade'}));
    }
    objs[0].on('pointerdown', close);
  }

  feed(uid) {
    const animal = this.state.field.find((u) => u.uid === uid);
    const before = animal && { ...statLine(animal, this.D), stage: animal.stage, name: animal.stats.name };
    const r = takeReward(this.state, this.D, 'food', uid);
    if (!r.ok) { this.toast(r.reason === 'maxed' ? '이미 다 자랐고 체력도 가득해요. 다른 동물을 눌러요' : '못 먹임'); return; }
    const guided = this.phone && this.tut?.wait === 'food', show = r.grew && before?.stage && !this.growthShow;
    if (!show) this.tutAt('fed', r);
    { const q = this.posOf('u', uid); this.dropMeat(q?.[0] ?? null, q?.[1] ?? null); }
    this.rewardActive = null;
    const p = this.posOf('u', r.unit.uid);
    // 먹었지만 아직 안 자람(성장기는 두 그릇): 몇 그릇 남았는지 크게(2026-11-27 "성장기에 한번 먹여도 변화가 없으니 모르겠어")
    if (r.meal != null && r.meal < r.need) {
      const q = this.posOf('u', r.unit.uid) ?? p, left = r.left ?? r.need - r.meal;
      if (q) { this.fx.ring?.(q[0], q[1] + 20, 0xffc9a0, 1.1, 420); this.say(q[0], q[1] - 120, `냠냠! 경험치 +${r.xp} · 고기 ${left}개 더 먹으면 성체!`, 0xffc9a0, { size: 18, hold: 1600, force: true }); }
      sfx('heal');
      if (!guided) this.toast(`${r.unit.stats.name} 냠냠! 경험치 +${r.xp} · 고기 ${left}개 더 먹으면 성체가 돼요`, '#ffc9a0');
      this.drawRewards();
      return;
    }
    if (show) this.growthShow = showGrowing(this, [{ uid: r.unit.uid, stage: before.stage, now: r.unit.stage, from: before.name, to: r.unit.stats.name, old: before }], () => r.unit, () => { this.growthShow = null; this.tutAt('fed', r); });   // 첫 판 칭찬은 자라는 장면이 끝난 뒤에
    else this.time.delayedCall(30, () => { const q = this.posOf('u', r.unit.uid) ?? p; if (q) this.fx.evolve(q[0], q[1], false); });
    if (r.grew && before) {
      const after = statLine(r.unit, this.D);
      if (!this.phone) this.growthLine.setText(`${r.unit.stats.name} · 최대 체력 ${before.hp} → ${after.hp} · 공격력 ${before.atk} → ${after.atk}`);
    }
    sfx(r.healed ? 'heal' : 'evolve');
    if (!guided) this.toast(r.healed ? `${r.unit.stats.name} 체력 가득` : josa(`${r.unit.stats.name}(으)로 자람!`), '#9cff6b');
    this.drawRewards();
  }

  /** 자리를 옮긴 뒤 '다음 적' 상자만 다시 그림(진형·유불리가 바뀜) */
  refreshPreview() {
    if (this.state?.phase !== 'regroup' || !this.prevUi) return;
    const old = new Set(this.prevUi);
    this.prevUi.forEach((o) => { try { o.destroy(); } catch { /* */ } });
    this.ui = this.ui.filter((o) => !old.has(o));
    this.drawPreview();
  }

  drawPreview() {
    this.prevUi = null;
    const p = nextPreview(this.state, this.D);
    if (!p) return;
    const y = 500, prevStart = this.ui.length;
    const siege=volleyPlan(this.state), op=stageStrategy(this.state);
    const status=siege && ((siege.prepared?'✓ ':'')+siege.hint);
    const ink=siege?.prepared ? TXT.success : TXT.gold;
    const targets = huntMode(this.state) ? huntGuide(this.state,this.D,p) : [];
    const plan = campaignStage(this.state) && orderFor(this.state.stage.id);
    const bossHint = requiredPrey(this.state) && (fieldHunter(this.state,this.D)?'천적 출전 준비 완료':'천적 1마리 필수');
    const hunt = targets.length > 0;
    const guide = () => showPredators(this, targets, this.state);
    const story = this.state.plan[this.state.enc]?.storyFight;
    const wetland=this.state.stage.id==='forest-2' && !this.state.special && !this.state.duel;
    const g = this.addUi(this.add.graphics().setDepth(2001));
    this.addUi(cardImage(this, 684, y, 552, 116, { depth: 2000.5 }));
    if (siege || op) {
      const more=()=>readDetails(this,op?op.name+(siege?' · '+siege.name:''):siege.name+' · 차원문 포격',[
        ...strategyLines(this.state,this.D,op),
        ...(!siege?[]:[siege.how,
        siege.prepared?'배치 성공! 일반 포격을 모두 막아요.':'한 발에 성벽 최대 체력의 '+siege.pct+'%를 잃어요.',
        '발사 4초 전, 포격 방어로 한 발을 막아요. 교전마다 첫 방어는 무료, 이후 마력 '+BARRIER_MANA+'이 들어요.',
        '중앙을 차지하면 무료 방어가 한 번 채워져요. 발사 3초 전부터는 돌격으로도 막아요.',
        siege.counter && '보스 체력 40%에 반격포가 열리면 배치를 무시해요. 돌격을 아껴요.',
        siege.counter && '반격포는 돌격이나 완벽 방어로 멈춰요. 그동안 천적이 보호막을 더 잘 뚫어요.']),
        story?.title, story?.hint,plan?.detail,bossHint,challengeLine(this.state,this.save),
      ]);
      const compact=this.phone||op;
      const x=compact ? 836 : 885;
      const area=this.add.zone(x,y+57,compact?280:390,110).setDepth(2003).setInteractive({useHandCursor:true});
      area.on('pointerdown',(p,a,b,e)=>{e.stopPropagation();more();});
      this.addUi(area);
    }
    if ((this.phone || op) && !this.state.duel) {
      const s = this.state, hidden = p.hidden || !p.cells;
      const fo = hidden ? null : faceoff(s,this.D), v = hidden ? null : verdictLine(this.D,fo);
      const next = p.boss ? '다음은 보스!' : s.endless ? '다음 '+(s.enc+1)+'층' : '다음 싸움 '+(s.enc+1)+' / '+s.plan.length;
      const battle = siege ? (p.boss?'보스':(s.enc+1)+'전')+' · '+siege.name+' ⓘ' : bossHint ? '보스 · '+plan.title : plan && !story && !hidden ? (s.enc+1)+'전 · '+plan.title : !hidden && story ? (s.enc + 1) + '전  ·  ' + story.title : next;
      if (op) {
        const line=(dy,msg,sz,color)=>fitLine(this.addUi(this.add.text(702,y+dy,msg,style(sz,color)).setDepth(2002)),hunt?268:348);
        const phase=p.boss?'보스':(s.enc+1)+'전';
        line(5,s.plan[s.enc].trio?'6 대 3  ·  최종 결전':phase+' · '+(siege?.name || (!hidden && story?.title) || plan.title),25,p.boss?TXT.danger:TXT.magic);
        line(39,(op.ready?'✓ ':'')+op.name+' · '+strategyState(op)+' ›',27,op.ready?TXT.success:op.active?TXT.warning:TXT.gold);
        line(76,status || (p.boss && bossHint && !fieldHunter(s,this.D)?bossHint:guidance(s,this.D,op)),24,status?ink:TXT.main);
      } else {
        fitLine(this.addUi(this.add.text(706,y+13,battle,style(32,story ? TXT.gold : p.boss ? TXT.danger : TXT.magic)).setDepth(2002)),hunt?268:352);
        const hint = hidden ? '적이 숨어 있어요' :
          p.boss && s.stage.id==='stage-11' && s.plan.some(q=>q.storyFight) ? '가운데 방패 · 위쪽 샛굴 봉쇄' : this.tut && s.prelude ? '막는 친구를 앞에 둬요' : wetland ? wetlandLine(s).split(' · ')[1] :
          fo?.adv>0 ? '우리 진형이 유리해요' : fo?.adv<0 ? '적이 유리해요' : fo?.win ? shapeName(this.D,fo.win)+' 추천' : '앞줄을 채워 보세요';
        fitLine(this.addUi(this.add.text(706,y+62,status || bossHint || (story && !hidden ? story.hint : plan && !this.tut && !hidden ? plan.hint : hint),style(28,siege ? ink : TXT.main)).setDepth(2002)),hunt?268:352);
      }
      if (hidden && hunt) this.addUi(button(this,1122,y+54,192,70,'보스 천적',guide,{depth:2003,variant:'jade',size:29}));
      if (!hidden) {
        const full = () => readDetails(this,next,[
          '적 진형 · '+shapeName(this.D,fo?.e), '우리 진형 · '+shapeName(this.D,fo?.u),
          v.text,v.how,wetland && wetlandLine(s),this.stage?.name,
          '동물을 끌어서 옮겨요. 막는 친구를 맨 앞에 놓아 보세요.'
        ]);
        if (hunt) this.addUi(button(this,1034,y+48,104,66,'천적',guide,{depth:2003,variant:'jade',size:30}));
        this.addUi(button(this,hunt?1164:1150,y+46,hunt?130:156,62,this.tut ? '자세히' : hunt ? '진영' : '진영 보기',this.tut ? full : ()=>enterFaceoff(this,seatXY),{depth:2003,variant:'ghost'}));
      }
      this.prevUi = this.ui.slice(prevStart);
      if (this.hidePrev) this.prevUi.forEach(m=>m.setVisible?.(false));
      return;
    }
    fitLine(this.addUi(this.add.text(700, y + 12, story && !p.hidden ? (this.state.enc + 1) + '전  ·  ' + story.title + '  ·  ' + fightNote(story) : p.boss ? (this.state.endless ? `다음: 👑 보스 · ${this.state.enc + 1}층` : '다음: 👑 보스') : this.state.endless ? `다음 적 · ${this.state.enc + 1}층${this.state.plan[this.state.enc]?.stageId !== this.stageId ? ` · ${josa(`${this.D.stageById[this.state.plan[this.state.enc].stageId]?.name ?? ''}(으)로`)}` : ''}` : `다음 적 · ${this.state.enc + 1}/${this.state.plan.length}`, style(17, p.boss ? '#ff8a7a' : '#c4a6ff')).setDepth(2002)),hunt ? 286 : 386);
    // 다음 적 대열(2026-12-04 정찰): 적 3×3 작은 판(왼쪽이 적 1열 = 우리 쪽) + 진형 대 진형 + 유불리 · ⚔ 진영 보기
    if (p.hidden || !p.cells) {
      if(hunt)this.addUi(button(this,1094,y+49,192,66,'보스 천적',guide,{depth:2003,variant:'jade',size:25}));
      this.addUi(this.add.text(700, y + 84, '❓ 적의 속셈은 알 수 없어요', style(16, '#c4a6ff')).setDepth(2002)); this.prevUi = this.ui.slice(prevStart); if (this.hidePrev) this.prevUi.forEach((m) => m.setVisible?.(false)); return; }
    { const RI = { bruiser: '🛡', skirm: '⚔', ranged: '🏹', support: '✚', '?': '❓' }, cs = 22, gx = 712, gy = y + 36;
      g.fillStyle(PAL.shade, 0.9).fillRoundedRect(gx - 6, gy - 6, cs * 3 + 12, cs * 3 + 12, 8);
      for (let k = 0; k < 9; k++) {
        const c = Math.floor(k / 3), l = k % 3, cx = gx + c * cs, cy = gy + l * cs, cell = p.cells[k];
        g.fillStyle(cell ? (c === 0 ? 0x5a2430 : 0x3a2a4a) : PAL.s0, 1).fillRoundedRect(cx + 1, cy + 1, cs - 2, cs - 2, 4);
        if (cell) this.addUi(this.add.text(cx + cs / 2, cy + cs / 2, RI[cell.role] ?? '?', style(14, '#ffd84d')).setOrigin(0.5).setDepth(2003));
      }
      this.addUi(this.add.text(gx - 14, gy + cs * 1.5, '앞', style(11, '#ff9f8a')).setOrigin(0.5).setDepth(2002));   // 왼쪽 열 = 적 1열(우리와 맞닿는 쪽)
    }
    const fo = faceoff(this.state, this.D), v = verdictLine(this.D, fo);
    this.addUi(this.add.text(800, y + 38, this.state.duel ? `작전  ${planHintLine(this.state)}` : `적 ${shapeName(this.D, fo?.e)}  ·  우리 ${shapeName(this.D, fo?.u)}`, style(17, '#ffe2b8')).setDepth(2002));
    // 2026-12-05 "진영 보기 버튼 겹침": 글 줄은 상자 안쪽 오른끝(1220)까지, 진영 보기 단추는 위 오른쪽(역할 수는 작은 판이 이미 보여 줘서 뺌)
    { const t = this.addUi(this.add.text(800, y + 64, v.text, style(14, v.col)).setDepth(2002)); if (t.width > 416) t.setScale(416 / t.width); }
    if (siege) {
      fitLine(this.addUi(this.add.text(800,y+86,siege.name+' ⓘ · '+status,style(18,ink)).setDepth(2002)),376);
    } else if (story) {
      this.addUi(this.add.text(800,y+86,story.hint,style(18,TXT.gold)).setDepth(2002));
    } else if (plan) {
      fitLine(this.addUi(this.add.text(800,y+86,plan.title+' · '+(bossHint || plan.hint),style(18,TXT.gold)).setDepth(2002)),415);
    } else if (wetland) {
      const line=this.addUi(this.add.text(800,y+86,wetlandLine(this.state),style(16,'#a7f5ff')).setDepth(2002));
      if(line.width>290)line.setScale(290/line.width);
    }
    else if (v.how) { const t = this.addUi(this.add.text(800, y + 88, `💡 ${v.how}`, style(13, '#ffd84d')).setDepth(2002)); if (t.width > 416) t.setScale(416 / t.width); }
    const H = { dive: '⚔ 날쌘 녀석이 많아요 → 🛡지키기?', wall: '🛡 벽이 두꺼워요 → 🎯노리기?', mixed: '🤔 골고루: 섞어서 대비' };
    if (!plan && !story && !wetland && !this.state.duel && p.hint && !v.how) this.addUi(this.add.text(800, y + 90, H[p.hint], style(13, '#9cff6b')).setDepth(2002));
    if (hunt) this.addUi(button(this,1044,y+22,96,32,'천적',guide,{depth:2003,variant:'jade',size:19}));
    if (!this.tut) this.addUi(button(this, 1164, y + 22, 132, 30, '⚔ 진영 보기', () => { sfx('click'); enterFaceoff(this, seatXY); }, { depth: 2003, size: 15, fill: 0x5a2430, stroke: 0xff9f8a }));
    this.prevUi = this.ui.slice(prevStart);
    if (this.hidePrev) this.prevUi.forEach((m) => m.setVisible?.(false));   // 지구본 확률 줄이 그 자리를 씀
  }

  /** 동물 상세보기 창(기술·필살기·타고난 스킬·특성·능력치). 전투 중이면 닫을 때까지 멈춤 */
  openDetail(uid) {
    const u = [...(this.state?.field ?? []), ...(this.state?.bench ?? [])].find((x) => x && x.uid === uid);
    if (!u || this.leaving) return;
    this.closeMeter();
    this.prepInspector?.close();
    sfx('click');
    showAnimalDetail(this, u, this.D);
  }

  /** 정비 중인 동물의 정보와 관리 동작을 같은 작업대에 표시한다. */
  unitMenu(u, manage = false) {
    if(this.forgeOpen || this.noMenuUntil>this.time.now || liveLock(this)) return;
    this.closeMeter();
    const s = this.state, items = [];
    if(originalSlime(u) && slimePaths(s,this.D)){
      items.push(['슬라임 진화 · 기억',()=>{
        if(this.rewardActive){this.dropMeat();this.rewardActive=null;this.drawRewards();}
        slimeWorkshop(this,u);
      },'workshop']);
    }
    const careIndex = items.length;
    if (u.resting || u.down) items.push([`🩹 치료 💰${s.feathers > 0 ? 0 : treatCost(s, this.D, u)}${u.injured ? ` (부상 ${u.injured})` : ''}`, () => { const r = reviveUnit(s, this.D, u.uid); if (!r.ok) this.toast(spendMsg('treat', r.reason)); else { if (campaign(s)) this.showRegroup(); this.toast(`🩹 ${u.stats.name} 복귀 · 체력 ${Math.ceil(u.hp/u.maxHp*100)}%`, '#9cff6b'); sfx('heal'); } }]);
    else if (u.hp < u.maxHp && s.phase === 'regroup' && !s.prelude) items.push([`회복 💰${healCost(s, this.D, [u])}`, () => { const r = healUnits(s, this.D, u.uid); this.toast(r.ok ? `🩹 ${u.stats.name} 체력 가득` : spendMsg('heal', r.reason), r.ok ? '#9cff6b' : '#ffffff'); if (r.ok) { sfx('heal'); if (campaign(s)) this.showRegroup(); } }]);
    const care = items[careIndex];
    if (canStance(u)) items.push([`${STANCE_NAME[u.prefStance] ?? '자동'} 태세`, () => { cyclePrefStance(s, u.uid); this.refreshPreview(); }]);
    if (this.save?.advanced && buildSet(u)) { const B = u.build ? BUILDS[u.build] : null; items.push([`🔧 ${B ? `${B.icon} ${B.name}` : '추천'}`, () => { const r = cycleBuild(s, this.D, u.uid); if (r.ok) { const nb = r.build ? BUILDS[r.build] : null; this.toast(nb ? `${u.stats.name} ${nb.icon} ${nb.name} — ${nb.tip}` : `${u.stats.name} 추천 역할`, '#c4a6ff'); if (this.save) { this.save.builds ??= {}; if (r.build) this.save.builds[u.speciesId] = r.build; else delete this.save.builds[u.speciesId]; } } }]); }
    if (isShown(unitTrainView(u, s, this.D))) items.push([`🔨 단련 💰${trainCost(s, this.D, u)}`, () => { const r = trainUnit(s, this.D, u.uid); this.toast(r.ok ? `🔨 ${u.stats.name} 피해 +${gcfg(this.D).trainDmg}% (${r.n}번째)` : spendMsg('train', r.reason), r.ok ? '#ffd84d' : '#ffffff'); }]);
    items.push([s.star === u.uid ? '⭐ 주인공 해제' : '⭐ 주인공', () => { setStar(s, this.D, u.uid); this.toast(s.star === u.uid ? `⭐ ${u.stats.name} 주인공! 혼자 세지고 동료는 조금 약해짐` : '주인공 해제', '#ffd84d'); }]);
    const tc = (s.tLevel ?? 2) > 0 && tacticOf(u, gcfg(this.D));
    if (tc) items.push([`작전 ${TACTIC_LABEL[tc]}`, () => { const r = cycleTactic(s, this.D, u.uid); if (r.ok) { this.toast(`${u.stats.name} ${TACTIC_LABEL[r.tactic]} — ${TACTIC_TIP[r.tactic]}`, '#9cff6b'); this.tutAt('tactic'); } }]);
    const release = () => {
      const r = releaseUnit(s, this.D, u.uid);
      if (!r.ok) { this.toast(r.reason === 'last' ? '한 마리는 남아야 해요' : '놓아줄 수 없어요'); return; }
      if (campaign(s)) this.showRegroup();
      this.toast(u.stats.name+' 떠남 · 금화 +'+r.price);
    };
    const sell = u.kind === 'weak';
    items.push([sell ? `💰${gcfg(this.D).sellWeak} 팔기` : '놓아주기', () => {
      if (campaign(s) && !sell && (u.legend || u.stage === 'spirit' || u.kind === 'chimera' || u.trained)) {
        confirmBox(this, `${u.stats.name} 놓아주기 · 금화 +${gcfg(this.D).releaseGold}\n이번 판에서 이 친구와 단련 기록이 사라져요.`, '놓아주기', '취소', release);
      } else release();
    },'release']);
    showPrepAnimal(this,u,{actions:items,manage,care});
  }

  planHelp() {
    const objs = [];
    const add = (o) => { objs.push(o); return o; };
    add(this.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.5).setDepth(2900).setInteractive().on('pointerup', () => objs.forEach((o) => o.destroy())));
    const g = add(this.add.graphics().setDepth(2901));
    g.fillStyle(0x1f2a4a, 0.97).fillRoundedRect(330, 150, 620, 420, 20);
    const lines = ['💪 앞싸움: 다 같이 앞에서 힘싸움', '🎯 노리기: 날쌘 친구가 적 뒷줄을 노려요', '      → 뒤가 쓰러지면 적 브루저 고립!', '🛡 지키기: 브루저가 막고 딜러가 들어오는 적을 잡아요', '      → 날쌘 적이 많을 때 좋아요', '', '동물을 누르면 한 마리씩 바꿀 수 있어요', '정답은 없어요. 적을 보고 골라요!'];
    add(this.add.text(370, 180, lines.join('\n'), style(20, '#f4f1e8', { lineSpacing: 10 })).setDepth(2902));
    add(this.add.text(640, 540, '누르면 닫힘', style(14, '#8fd3ff')).setOrigin(0.5).setDepth(2902));
  }

  reviewInjuries(departing) {
    const s = this.state, plan = recoveryPlan(s, this.D);
    if (!plan || this.modalOpen) return;
    this.modalOpen = true;
    const { injured, ready, cost, feathers, emergency, forgeReturn } = plan;
    const rows = [], add = o => { rows.push(o); return o; };
    const close = () => {
      this.input.keyboard?.off('keydown-ESC', close);
      rows.splice(0).forEach(o => o.destroy());
      this.modalOpen = false;
    };
    this.input.keyboard?.once('keydown-ESC', close);
    add(this.add.rectangle(640,360,1280,720,PAL.shade,.8).setDepth(3100).setInteractive()).on('pointerdown', close);
    add(panel(this,184,82,912,556,{ depth:3101, tone:'dark', alpha:1 }));
    add(this.add.zone(640,360,912,556).setInteractive().setDepth(3102));
    const line = (y, str, size, color) => fitLine(add(this.add.text(640,y,str,style(size,color)).setOrigin(.5).setDepth(3103)),844);
    line(139, `부상 ${injured.length}마리 · ${forgeReturn ? '보스전 복귀 지원' : emergency ? '긴급 출전' : '지금 출전 '+ready+'마리'}`, 39, TXT.gold);
    line(198, injured.map(u => u.stats.name).join(' · '), 28, '#ffae90');
    const advice = forgeReturn ? '합성 공방에서 이번 판에 합성한 친구 한 마리를 무료로 복귀시켜요'
      : emergency ? '한 마리 이하로 출발하면 쉬는 친구도 체력 30% 이상으로 나와요'
      : '쉬는 친구는 이번 전투에 나갈 수 없어요';
    line(254, advice, 28, TXT.main);
    line(299, emergency && !forgeReturn ? '출전 가능한 친구가 두 마리 이상이면 긴급 출전이 끝나요'
      : '한 마리씩 치료하거나 후보와 바꾸려면 정비로 돌아가세요', 25, TXT.info);
    const btn = (x,y,w,label,fn,variant) => add(button(this,x,y,w,76,label,()=>{
      close();
      if (this.state===s && s.phase==='regroup') fn();
    },{depth:3104,variant,size:27}));
    const price = [feathers && '깃털 '+feathers, cost && '금화 '+cost].filter(Boolean).join(' + ');
    line(355, `가진 금화 ${s.gold} · 깃털 ${s.feathers ?? 0}`, 25, TXT.gold);
    const pay = btn(640,427,794,`전원 복귀 · 체력 60%  (${price})`,()=>{
      const r = recoverLineup(s,this.D);
      if (r.ok) { sfx('heal'); this.showRegroup(); this.toast(r.n+'마리 복귀 · 체력은 더 채울 수 있어요'); }
    },'jade');
    pay.setEnabled(s.gold >= cost);
    btn(429,550,370,'정비로 돌아가기',()=>{},'secondary');
    if (departing) btn(851,550,370,emergency?'긴급 출전':ready+'마리로 출발',()=>this.goNext(true),'primary');
    else if (forgeReturn || (!ready && needsFusion(s))) {
      btn(851,550,370,forgeReturn ? '공방에서 무료 복귀' : '합성 공방 열기',()=>{
        if(this.rewardActive){this.dropMeat();this.rewardActive=null;this.drawRewards();}
        forgeBook(this);
      },'primary');
    } else {
      const hp = healCost(s,this.D,s.field);
      btn(851,550,370,hp ? '출전 중만 회복 · 금화 '+hp : ready ? '출전 중 체력 가득' : '지금 출전 0마리',()=>{
        if (healUnits(s,this.D).ok) { sfx('heal'); this.showRegroup(); }
      },'secondary').setEnabled(hp > 0 && s.gold >= hp);
    }
  }

  /** 보상을 안 고르고 다음을 누름: 고를 카드 셋을 번쩍여 어디를 눌러야 하는지 알림 */
  nudgeRewards() {
    sfx('click'); this.nudge?.destroy();
    const g = this.nudge = this.add.graphics().setDepth(2005), k = ['globe', 'food', 'relic'], o = this.state.offer;
    k.forEach((id, i) => { if (o?.dropped !== id) g.lineStyle(6, 0xffffff, 1).strokeRect(684 + i * 192 - 3, 211, 186, 124).fillStyle(0xffe27a, .22).fillRect(684 + i * 192, 214, 180, 118); });
    this.tweens.add({ targets: g, alpha: { from: 1, to: .1 }, duration: 260, yoyo: true, repeat: 2, onComplete: () => g.destroy() });
  }
  goNext(reviewed = false, support = null) {
    if (this.live) { liveGo(this); return; }
    if(this.forgeOpen || this.modalOpen || this.growthShow)return;
    const s = this.state;
    if (s.offer && !s.offer.taken) { this.toast('친구 · 먹이 · 유물 중 하나를 먼저 골라요', '#ffd84d', 1800); this.nudgeRewards(); return; }
    if (!reviewed && recoveryPlan(s, this.D) && !needsFusion(s)) {
      this.reviewInjuries(true);
      return;
    }
    const first = s.prelude; if (first && tasteCut(this, () => this.goNext(true))) return;
    if (s.endless && !first) {
      const nx = s.plan[s.enc];
      if (nx?.stageId && nx.stageId !== this.stageId && unitsIn(s).some(Boolean)) {
        if (this.leaving) return;
        this.leaving = true; sfx('wave');
        const keep = { meterRun: this.meterRun, meterRunNames: this.meterRunNames, meterAlias: this.meterAlias, meterNames: this.meterNames };
        this.cameras.main.fadeOut(350, 0, 0, 0);
        this.time.delayedCall(380, () => this.scene.restart({ resume: s, keep }));
        return;
      }
    }
    if (s.duel) { (this.save.duel ??= { wins: 0, losses: 0, foes: {}, plan: 'front' }).lastPlan = s.duel.myPlan; writeSave(this.registry.get('storage'), this.save); }
    const op=s.plan[s.enc]?.boss && stageStrategy(s);
    if (op && !op.ready && !needsFusion(s) && !support && this.warnedBoss!==s.offer) {
      this.warnedBoss=s.offer;
      readDetails(this,'보스 작전 확인',[
        '이대로 가면 보스가 공격을 대부분 막아요. 닫고 배치를 바꾸거나, 다음을 다시 눌러 도전할 수 있어요.',
        ...strategyLines(s,this.D,op)
      ]);
      return;
    }
    const loan=huntSupport(s,this.D);
    if (loan && !support) {
      showPredators(this,[{id:s.stage.boss}],s,loan);
      return;
    }
    const r = nextEncounter(s, this.D,support);
    if (!r.ok) { if(r.reason==='fusionRequired')forgeBook(this); else this.toast('출전할 동물이 없음'); return; }
    this.startFightView();
    if (first) { this.tutShow?.(''); this.tutAt('fightStart'); } else this.tutAt('next');
  }

  // ---------- 끌어 놓기 ----------
  slotAt(x, y) {
    const s = this.state;
    let best = null, bd = 80;
    for (let i = 0; i < 9; i++) { const a = seatXY('u', i); const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = { where: 'seat', index: i }; } }
    for (let i = 0; i < s.bench.length; i++) { const a = BENCH(i); const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = { where: 'bench', index: i }; } }
    return best;
  }

  refOf(uid) {
    const s = this.state;
    const si = s.seats.indexOf(uid);
    if (si >= 0) return { where: 'seat', index: si };
    const bi = s.bench.findIndex((u) => u?.uid === uid);
    return bi >= 0 ? { where: 'bench', index: bi } : null;
  }

  showDropHint(v, x, y) {
    const to = this.slotAt(x, y), from = this.refOf(v.uid);
    const o = to && from ? mergeOddsG(this.state, this.D, from, to) : null, k = o?.kind;
    this.hintT?.destroy(); this.hintT = null;
    // 염색체 합성: 키메라는 성공 확률, 강이 다르면 '안 섞임'을 미리 보여 줌
    // 같은 강 = 🧬 염색체 확률, 다른 강 = 🌈 기적 확률. 도움 아이콘(🧪📓🌟🌕)과 실패 눈금(n/5, 다 차면 확정)
    const extra = o && (k === 'chimera' || k === 'reslime') ? `${o.bonus?.length ? ' ' + o.bonus.join('') : ''}${o.first ? '\n첫 키메라 확정' : o.sure ? '\n✨ 실패 눈금이 가득! 이번엔 꼭 성공해요' : o.fails ? `\n실패 눈금 ${o.fails}/${o.pity}` : ''}` : '';
    // 신화급: 등급 확률(정·특성·흰 털로 오름)
    const sgo = k === 'spirit' ? this.spiritOddsFor(from, to) : null;
    const cgp = (k === 'chimera' || k === 'reslime') ? this.chimeraGradeFor(from, to) : null;
    const cgl = cgp ? `\n등급: ${chimeraGradeLine(this.D, cgp)}` : '';
    const gup = k === 'gradeUp' ? mergeResultView(...[from, to].map((r) => (r.where === 'seat' ? this.state.field.find((u) => u.uid === this.state.seats[r.index]) : this.state.bench[r.index])), this.D) : null;
    const label = k === 'truth' ? `${MERGE_NAME.truth}\n${o.ids.map((id) => this.D.recipeById[id].name).join(' 또는 ')}` : gup ? `✦ 등급 올리기! → ${gradeDef(this.D, gup.grade)?.name ?? ''}\n(두 영물이 한 마리로)` : k === 'spirit' && sgo ? `${MERGE_NAME.spirit}\n${oddsLine(this.D, sgo)}${sgo.pity?.sure ? '\n✨ 이번엔 햇빛 이상 확정!' : ''}` : k === 'chimera' ? (o.cross ? `🌈 강이 달라요… 기적 ${o.chance}%` : `🧬 키메라 도전! 성공 ${o.chance}%`) + (o.spiritPair ? ' ✦영물' : '') + extra + cgl : k === 'reslime' ? `🫠 슬라임 다시 합성! ${o.chance}%` + extra + cgl : k === 'weak' ? MERGE_NAME.weak : MERGE_NAME[k];

    const col = k === 'weak' ? '#aaaaaa' : k === 'chimera' || k === 'reslime' ? (o.sure ? '#ffd84d' : o.cross && k === 'chimera' ? '#e8a0ff' : o.chance >= 70 ? '#9cff6b' : o.chance >= 45 ? '#ffd84d' : '#ff9f6b') : '#ffd84d';
    if (k === 'swap') { const why = to ? dropWhyText(this, v.uid, to) : null; if (why) this.hintT = this.add.text(x, y - 110, why, style(17, '#ffb27a', { stroke: '#000', strokeThickness: 4, align: 'center', wordWrap: { width: 360 } })).setOrigin(0.5).setDepth(2600); }
    // 자리 안내(2026-12-04 진영 대치): 칸에 놓으면 어떤 자리인지(딱 맞음 · 🎯선봉 · 🛡받침 · ⚠위험) + 진형이 어떻게 되는지. 대치 화면 화살표도 놓을 자리로 미리 셈
    if (!this.hintT && to?.where === 'seat' && from && (!k || k === 'swap' || k === 'move')) {
      const S = this.state, seats = [...S.seats];
      const me = from.where === 'seat' ? S.field.find((u) => u.uid === S.seats[from.index]) : S.bench[from.index];
      if (me && (from.where === 'seat' || seats[to.index] == null)) {
        if (from.where === 'seat') { const t0 = seats[to.index]; seats[to.index] = seats[from.index]; seats[from.index] = t0 ?? null; } else seats[to.index] = me.uid;
        const fake = { ...S, field: from.where === 'seat' ? S.field : [...S.field, me] };
        const ss = seatStyles(fake, seats), note = seatNote(ss, to.index, ss[to.index], gcfg(this.D).lineup ?? {});
        const fo = faceoff(fake, this.D, seats), v2 = fo && !fo.hidden ? verdictLine(this.D, fo) : null;
        const line = [note?.text, fo && !fo.hidden ? `진형: ${shapeName(this.D, fo.u)} ${fo.adv > 0 ? '👍' : fo.adv < 0 ? '👎' : ''}` : null].filter(Boolean).join('\n');
        if (line) { this.hintT = this.add.text(x, y - 116, line, style(17, note?.trick ? '#ffd84d' : note?.good === false ? '#ffb27a' : '#c8f5a0', { stroke: '#000', strokeThickness: 4, align: 'center' })).setOrigin(0.5).setDepth(2600); const hw = this.hintT.width / 2 + 8; this.hintT.x = Math.max(hw, Math.min(1280 - hw, x)); }
        if (v2) dragFaceoff(this, seatXY, seats);
      }
    }
    if (k && k !== 'swap') { this.hintT = this.add.text(x, y - 110, label, style(this.phone ? 24 : 18, col, { stroke: '#000', strokeThickness: 4, align: 'center', backgroundColor: '#120a18d9', padding: { x: 10, y: 5 } })).setOrigin(0.5).setDepth(2600); const hw = this.hintT.width / 2 + 8; this.hintT.x = Math.max(hw, Math.min(1280 - hw, x)); }   // 화면 밖으로 잘리지 않게(대기 칸은 왼쪽 끝)
  }

  dropUnit(v) {
    this.hintT?.destroy();
    const to = this.slotAt(v.c.x, v.c.y), from = this.refOf(v.uid);
    if (!to || !from) return;
    const a = from.where === 'seat' ? this.state.field.find((u) => u.uid === this.state.seats[from.index]) : this.state.bench[from.index];
    const b = to.where === 'seat' ? this.state.field.find((u) => u.uid === this.state.seats[to.index]) : this.state.bench[to.index];
    // 성체끼리 합성은 확인 창을 먼저. 취소하면 moveAnimal을 부르지 않아 두 동물이 제자리로 돌아감.
    // 합성은 정비(regroup)에서만 되므로 교전을 따로 멈출 필요는 없음.
    if (a && b && a !== b && !this.state.duel && needsMergeConfirm(a, b, this.D)) {   // 덱 대결은 합성 없음
      const homeOf = (ref) => (ref.where === 'seat' ? seatXY('u', ref.index) : BENCH(ref.index));
      const va = this.uViews.get(a.uid), ha = homeOf(from);
      if (va) va.c.setPosition(ha.x, ha.y);
      const T = this.registry.get('T');
      const preview = mergePreview(a, b, this.D, this.state.known);
      const known = this.state.known;
      const result = mergeResultView(a, b, this.D, {
        ...known, recipes: new Set([...(known?.recipes ?? []), ...(this.state.previewRecipes ?? [])])
      });
      const odds = mergeOddsG(this.state,this.D,from,to);
      if (odds?.kind === 'chimera' || odds?.kind === 'reslime') result.chance = odds.chance;
      const revealed = result.unit?.kind === 'chimera' && this.state.previewRecipes?.includes(result.unit.speciesId);
      const role = revealed && this.D.recipeById[result.unit.speciesId]?.role;
      const roleText = draftRole(role);
      if (roleText) result.name += ' · '+roleText;
      const resultName = preview.kind === 'truth' ? result.name : result.unknown
        ? (result.chance != null ? T('merge.chance', { chance: result.chance }) : T('merge.resultUnknown'))
        : ((result.name ?? (preview.textKey === 'merge.weakKnown' ? T('merge.weakKnown') : T('merge.resultUnknown'))) + (result.chance != null ? `\n${T('merge.chance', { chance: result.chance })}` : ''));
      const sgo = preview.kind === 'spirit' ? this.spiritOddsFor(from, to) : null;
      const cgp = (preview.kind === 'chimera' || preview.kind === 'reslime') ? this.chimeraGradeFor(from, to) : null;
      const warn = odds?.stone ? '연성석 1개로 성공을 보장합니다. 유전자 물약은 남습니다.' : odds?.first ? '이번 판 첫 키메라입니다. 100% 성공하며 유전자 물약은 남습니다.' : preview.kind === 'truth' ? T(preview.textKey === 'merge.truthSame' ? 'merge.truthSameConfirm' : 'merge.truthConfirm') : preview.kind === 'gradeUp' ? T('merge.gradeUpConfirm') : a.stage === 'spirit' && preview.kind === 'chimera' ? (gradeDef(this.D, TRUE_GRADE) ? T('merge.truePairConfirm') : T('merge.spiritPairConfirm', { galaxy: Math.round(spiritGalaxyChance(this.D) * 100) })) : preview.kind === 'spirit' ? T('merge.spiritConfirm') + (sgo ? `\n등급 확률: ${oddsLine(this.D, sgo)}` : '') : T('merge.confirmWarn') + (cgp ? `\n등급: ${chimeraGradeLine(this.D, cgp)}` : '');

      mergeConfirmBox(this, {
        data: this.D, from: a, to: b, result,
        fromName: a.stats.name, toName: b.stats.name,
        resultName,
        title: T('merge.confirmTitle'), warn: warn + destinyWarn(this, a, b),
        yesLabel: T('merge.do'), noLabel: T('ui.cancel'),
        unknownLabel: T('merge.resultUnknown'),
        onYes: () => this.applyDrop(from, to),
        onNo: () => {},
        ...(preview.kind === 'truth' ? { swapLabel: '자리만 바꾸기', onSwap: () => this.applyDrop(from, to, { swapOnly: true }) } : {}),
      });
      return;
    }
    this.applyDrop(from, to);
  }

  /** 합치기 전 신화급 등급 확률(받는 쪽 종, 둘 중 하나라도 흰 털이면 +1) */
  spiritOddsFor(from, to) {
    const at = (r) => (r.where === 'seat' ? this.state.field.find((u) => u.uid === this.state.seats[r.index]) : this.state.bench[r.index]);
    const a = at(from), b = at(to);
    return a && b ? gradeOdds(this.state, this.D, b.speciesId, !!(a.white || b.white)) : null;
  }

  /** 합치기 전 키메라 등급 미리보기(재료 두 종의 영물 등급 평균 올림, 슬라임 다시 합성이면 슬라임 짝) */
  chimeraGradeFor(from, to) {
    const at = (r) => (r.where === 'seat' ? this.state.field.find((u) => u.uid === this.state.seats[r.index]) : this.state.bench[r.index]);
    const a = at(from), b = at(to);
    if (!a || !b) return null;
    const parts = (a.parts?.length === 2 ? a.parts : null) ?? (b.parts?.length === 2 ? b.parts : null) ?? (a.speciesId && b.speciesId ? [a.speciesId, b.speciesId] : null);
    const p = parts ? previewChimeraGrade(this.state, this.D, parts) : null;
    if (p && a.stage === 'spirit' && b.stage === 'spirit') {   // 영물끼리(2026-12-02): 그 두 영물의 실제 등급 평균 올림 이상(battle.merge와 같게)
      const gA = +a.grade || 1, gB = +b.grade || 1, base = Math.max(p.base, Math.ceil((gA + gB) / 2));
      return { ...p, gA, gB, base, eligible: p.eligible && base < p.max, truth: !!gradeDef(this.D, TRUE_GRADE) };      // 다른 영물끼리는 진키메라
    }
    return p;
  }

  applyDrop(from, to, opts) {
    const peek = (r) => (r.where === 'seat' ? this.state.field.find((u) => u.uid === this.state.seats[r.index]) : this.state.bench[r.index]);
    const pair = [peek(from),peek(to)];
    const [a, b] = pair;
    const mismatch = !this.state.duel && a?.kind === 'base' && b?.kind === 'base' &&
      a.speciesId === b.speciesId && a.stage !== b.stage && !a.resting && !b.resting;
    const placing = (from.where === 'bench' && to.where === 'seat') ? peek(from) : null;
    const r = moveAnimal(this.state, this.D, from, to, opts);
    const DB = { duelBenchFirst: '후보는 라운드를 진 뒤에 바꿀 수 있어요', duelBenchWinner: '이긴 쪽은 그대로 싸워요. 자리와 작전을 바꿔 봐요', duelBenchUsed: '이번 라운드 교체는 다 썼어요', duelBenchPair: '후보는 출전 동물 위에 놓아 맞바꿔요', companion: '데려온 친구는 못 바꿔요' };
    if (!r.ok && DB[r.reason]) { this.toast(DB[r.reason]); return; }
    if (r.ok && this.state.duel && from.where !== to.where) { sfx('evolve'); duelRedraw(this); return; }
    if (!r.ok) { if (r.reason !== 'same') this.toast(r.reason === 'last' ? '한 마리는 남아야 함' : r.reason === 'fieldFull' ? `전투는 최대 ${fieldMax(this.state, this.D)}마리` : '못 옮김'); return; }
    if (r.kind === 'move' || r.kind === 'swap') {
      for (const u of pair) {
        const v=this.uViews.get(u?.uid);
        if(v) {v.homeWalk=false; v.exchange={x:v.c.x,y:v.c.y,t:0};}
      }
      if(campaign(this.state) && !this.tut && (from.where!==to.where))this.showRegroup();
      sfx('click'); const ap = animalSfxSpecies(placing); if (ap) sfx('voice_' + ap + '_appear'); this.tutAt('moved');
      if (mismatch && r.kind === 'swap') this.toast('자리만 바꿨어요 · 같은 단계끼리 합쳐요', '#ffe19b');
      return;
    }
    if(campaign(this.state) && !this.tut)this.showRegroup();
    this.celebrateMerge(r,to);
  }
  celebrateMerge(r,to) {
    if (!(r.kind === 'weak' && r.tease)) afterMerge(this, r);   // 초보자 안내: 합쳤으니 말풍선을 치우고, 처음 슬라임이면 다시 합성 안내(슬라임 이름 카드가 있으면 카드가 닫힌 뒤)
    const at = to.where === 'seat' ? seatXY('u', to.index) : BENCH(to.index);
    if (r.kind === 'evolve') { this.fx.evolve(at.x, at.y, false); sfx('evolve'); this.tutAt('evolve'); }
    if (r.unit?.kind === 'chimera') recallMix(r.unit);
    // 태어나는 장면: 소리와 빛은 얼굴 컷이 열리는 순간에(birthCut). cut = 얼굴 컷이 차지하는 ms
    const gd = r.unit && r.kind !== 'weak' ? gradeDef(this.D, r.unit.grade) : null, pip = gd ? `${gradePips(gd.g)}  ${gd.name} 등급` : '', high = gd && gd.g >= 4 ? [255, 240, 200] : null; let cut = 0;
    if (r.kind === 'gradeUp') { this.fx.evolve(at.x, at.y, true); cut = this.birthCut(r.unit, gd ? hex(gd.color) : 0xffd84d, gd ? `${pip}으로 올랐다!${this.kitNews(r.unit, gd.g - 1)}` : '등급이 올랐다!', () => sfxSpirit(gd?.g), high); }
    else if (r.kind === 'spirit') { this.fx.evolve(at.x, at.y, true); cut = this.birthCut(r.unit, gd ? hex(gd.color) : 0xffd84d, gd ? `${pip} 신화급이 깨어남!${this.kitNews(r.unit)}` : '신화급이 깨어남', () => sfxSpirit(gd?.g), high); }
    else if (r.kind === 'chimera' && r.miracle) { this.fx.chimera(at.x, at.y); cut = this.birthCut(r.unit, gd ? hex(gd.color) : 0xff7ad9, `🌈 있을 수 없는 일이 일어났다! (${r.chance}%)${gd ? `\n${pip}${this.kitNews(r.unit)}` : ''}`, () => sfx('spirit'), [255, 200, 255]); }
    else if (r.kind === 'chimera') { this.fx.chimera(at.x, at.y); cut = this.birthCut(r.unit, gd ? hex(gd.color) : 0xc77dff, (r.truth ? (r.truth.same ? '두 키메라가 하나로 깨어났다!' : `${r.truth.from[0]} × ${r.truth.from[1]}`) : r.retry ? '슬라임이 다시 태어났다!' : r.sure ? '확정 합성 성공!' : '새 이야기가 태어남') + (gd ? `\n${pip}${this.kitNews(r.unit)}` : ''), () => sfx('chimera'), high); }
    else if (r.kind === 'weak') {
      this.fx.weak(at.x, at.y); if (r.king) { sfx('kingSlime'); sfx('crown'); } else sfx('weak');
      const pity = gcfg(this.D) && this.D.config.genes?.miracle?.pity;
      if (r.tease) slimeCard(this, r, pity && !r.king ? `실패 눈금 ${Math.min(r.fails, pity)}/${pity}` : '', () => afterMerge(this, r));   // 뻘한 이름 + 살짝 놀림 + 반전 힌트(slime.json), 닫히면 초보자 안내
      else this.toast(r.king ? `👑 슬라임끼리 뭉쳐 ${r.unit.stats.name}! (조금 더 단단함)` : `🫠 실패 (성공 ${r.chance}%) → ${r.unit.stats.name}${pity ? `  · 실패 눈금 ${Math.min(r.fails, pity)}/${pity}` : ''}`, '#c9f27a');
    }
    if (r.kind === 'chimera') this.time.delayedCall(cut + (this.tut ? BIRTH_MS : 200), () => this.tutAt('chimera'));   // 첫 판: 탄생 장면이 끝난 뒤에 축하 말
  }

  // ---------- 끝 ----------
  /** 🏠 버튼으로 나가기: 이번 판은 진 것으로 정리(찾은 도감·동물은 남음) → 처음 화면 */
  quitHome() {
    const s = this.state;
    this.leaving = true;
    if (this.prologue) { this.save.prologueSeen = true; writeSave(this.registry.get('storage'), this.save); this.scene.start('Title'); return; }      // 맛보기는 판이 아님
    if (s && s.phase !== 'ended') {
      s.phase = 'ended'; s.result = 'lose'; s.quit = true;
      if (turnUsed(s)) turnEnd();
      if (this.live) liveQuit(this);
      else if (this.duelIn?.ladder) reportFight(this.duelIn.ladder.id, this.duelIn.ladder.target, false);   // 서버 등수: 나가면 진 것
      else if (s.duel) { const rec = (this.save.duel ??= { wins: 0, losses: 0, foes: {} }); rec.losses += 1; }
      else { s.wavesCleared = Math.round((s.enc * s.stage.waves.length) / s.plan.length); settleRun(this.save, s, this.D); clearRun(this.save); }
      writeSave(this.registry.get('storage'), this.save);
    }
    this.scene.start('Title');
  }

  finish() {
    this.leaving = true;
    const s = this.state;
    if (!s.quit) turnEnd();
    if (s.duel) { dropShout(this); dropHeat(this); }
    if (!s.endless && !s.daily && !s.duel) clearRun(this.save);   // 판이 끝나면 저장한 판은 지움
    if (this.live) { liveFinish(this); return; }
    if (s.duel) {
      const rec = (this.save.duel ??= { wins: 0, losses: 0, foes: {} });
      const win = s.result === 'clear';
      if (win) rec.wins += 1; else rec.losses += 1;
      if (!this.duelIn?.ladder) { const f = (rec.foes[s.duel.code] ??= { w: 0, l: 0, name: s.duel.name ?? null }); if (win) f.w += 1; else f.l += 1; }   // 서버 등수 덱은 친구 목록에 안 넣음
      writeSave(this.registry.get('storage'), this.save);
      this.fx.banner(win ? '대결 승리!' : '대결 패배…', win ? '#ffd84d' : '#ff8a7a', `나 ${s.wins} : ${s.losses} 친구`);
      const lad = this.duelIn?.ladder;
      if (lad) { const sent = reportFight(lad.id, lad.target, win); this.time.delayedCall(2400, () => sent.then(() => this.scene.start('Ladder', { last: { win, name: s.duel.name } }))); return; }
      this.time.delayedCall(2400, () => this.scene.start('Duel', { last: { win, wins: s.wins, losses: s.losses, code: s.duel.code } }));
      return;
    }
    if (this.tut && this.tut.learned.includes('chimera')) this.save.tutorialDone = true;
    this.tutShow?.('');
    keepReacts(this.save, s); const report = settleRun(this.save, s, this.D);
    const candidates = s.result === 'clear' ? carryCandidates(s, this.D) : [];
    // 패배 힌트(2026-11-29): 저장된 상태(방금 늘어난 조각·에센스 포함)로 '다음에 바꿔 볼 것' 고르기. 실패해도 결과 화면은 그대로
    let hints = null;
    if (s.result === 'lose' && !s.quit) { try { hints = pickHints(hintContext(s, this.D, this.save, { stageId: this.stageId, special: s.special ?? null, tier: s.tier, why: s.why, cmdLeft: commandLeft(s, this.D) }), this.D.hints, Math.floor(Date.now() / 1000)); } catch (err) { console.warn('hints', err); } }
    if (candidates.length && !s.special) setCarry(this.save, this.D, this.stageId, candidates[0]);
    // 사연 판을 처음 깸: 사연 동물과 정이 들고(♥), 승리 컷신을 본 뒤 결과 화면으로
    const storyFavor = s.result === 'clear' && !s.special ? storyReward(this.save, this.D, this.stageId) : [];
    const outro = s.result === 'clear' && !s.special && storyPending(this.save, this.D, this.stageId, 'outro');
    const toResult = (data) => (outro ? this.scene.start('Story', { stageId: this.stageId, parts: ['outro'], favor: storyFavor, next: ['Result', data] }) : this.scene.start('Result', data));
    writeSave(this.registry.get('storage'), this.save);
    const go = () => toResult({ report, candidates, special: s.special ?? null, dailyIn: this.bootData?.daily ?? null, why: s.result === 'lose' && !s.quit ? s.why ?? null : null, hints, stageId: this.stageId, wave: Math.min(s.enc + 1, s.plan.length), total: s.plan.length, life: s.life, gauntlet: true, hard: s.hard, tier: s.tier, meter: this.meterRun ? { run: this.meterRun, last: this.meterLast, names: Object.fromEntries(this.meterNames ?? []), runNames: Object.fromEntries(this.meterRunNames ?? []) } : null });
    // 보스의 마지막 모습이 길어졌으면(마지막 한 방이 늦게 닿으면) 그만큼 더 기다렸다가
    this.time.delayedCall(s.result === 'clear' ? 2600 + Math.max(0, this.finaleLeft() - 1150) : 1050, () => { const more = (this.finaleEnd ?? 0) + 1450 - this.time.now; if (s.result === 'clear' && more > 30) this.time.delayedCall(more, go); else go(); });
  }
}

export { unitsIn };
