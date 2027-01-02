import { spellBook, chapter, prizeFor } from './spellTree.js';
import { importWorldAccess } from './worlds.js';
import { sealWon } from './stageJourney.js';
import { learnOf, learnFrom, dropFlag, noteTrail } from './climb.js';
import { keepReacts } from './relayInfo.js';
import { spellsUnlocked } from './spells.js';
import { migrateSpiritGrades, settleSpiritGrades, GRADE_RESET } from './spiritGrade.js';
import { migrateChimeraGrades, settleChimeraGrades } from './chimeraGrade.js';
import { deckOf } from './soul.js';
import { creditClear, wallet, training } from './soulStore.js';
import { addRunStats, checkAchievements, flawlessBoss, flagDone } from './achievements.js';
// Outside-the-run progress (plan ch.10): essence, unlocks, species levels, codex, hints, achievements, local save.
export const SAVE_KEY = 'chimera-defense-save-v1';

export function defaultSave() {
  return {
    version: 1, essence: 0,
    unlocks: { startGold: 0, bench: 0 },
    codex: { units: [], recipes: [], failedPairs: [], enemies: [], bonds: [], spirits: [], spiritGrades: {}, chimeraGrades: {}, legends: [] },
    spiritGradeReset: GRADE_RESET,   // 새 저장은 이미 반딧불 기준(되돌리기 안 함)
    hintShards: 0, hints: {},
    speciesXp: {},
    stages: {}, worldAccess: {},
    achievements: [],
    shards: 0, talents: [], talentVer: 2, favor: {},
    tutorialDone: false,
    settings: { fastRoulette: false },
  };
}

/** 진행 정도(기록 비교용): 별 합계 · 깬 스테이지 수 · 에센스 · 마지막 저장 시각 */
export function saveProgress(save) {
  if (!save || typeof save !== 'object') return { stars: 0, cleared: 0, essence: 0, at: 0 };
  const recs = Object.values(save.stages ?? {});
  return { stars: recs.reduce((n, r) => n + (r ? r.stars ?? (r.cleared ? 1 : 0) : 0), 0), cleared: recs.filter((r) => r?.cleared).length, essence: +save.essence || 0, at: +save.savedAt || +save.runSave?.at || 0 };
}
const hasProgress = (p) => p.stars > 0 || p.cleared > 0 || p.essence > 0;
// A player may have a sixth-encounter snapshot, a team or discoveries
// before clearing a single stage or earning any essence.
export function hasSaveData(s) {
  return !!s && (hasProgress(saveProgress(s)) || !!s.runSave || !!s.soulStore || !!s.stats?.runs ||
    !!s.achievements?.length || !!s.deck?.length || !!s.unlockedAnimals?.length ||
    !!s.unlockGauge?.level || !!s.unlockGauge?.pts || !!s.pouch || !!s.shards ||
    !!s.talents?.length || Object.keys(s.speciesXp??{}).length>0 ||
    Object.values(s.codex??{}).some(v=>Array.isArray(v) && v.length>0));
}
const moreThan = (a, b) => a.stars > b.stars || (a.stars === b.stars && (a.cleared > b.cleared || (a.cleared === b.cleared && a.essence > b.essence)));

// ---- 기기 저장 지킴이(2026-11-30 "데이터 날아간 경우가 있었어") ----
// 본 기록 말고 따로 둠: 날마다 그날 첫 저장 직전 모습(-bak, 3일치) · 진행이 크게 줄어드는 저장 직전 모습(-rescue) · 읽다 깨진 원본(-broken)
export const BAK_KEY = SAVE_KEY + '-bak', RESCUE_KEY = SAVE_KEY + '-rescue', BROKEN_KEY = SAVE_KEY + '-broken';
const SYNC_KEY = SAVE_KEY + '-before-sync';
const BAK_DAYS = 3;
export function keepSyncBackup(storage, save) {
  return !hasSaveData(save) || put(storage,SYNC_KEY,JSON.stringify(save));
}
const dayOf = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const readJson = (storage, key) => { try { const r = storage?.getItem(key); return r ? JSON.parse(r) : null; } catch { return null; } };
const readBaks = (storage) => { const b = readJson(storage, BAK_KEY); return Array.isArray(b) ? b.filter((x) => x && typeof x.raw === 'string') : []; };
const put = (storage, key, val) => { try { storage.setItem(key, val); return true; } catch { return false; } };
export const saveHealth = { ok: true, failAt: 0, restored: null };

/** 남은 기록들(되살리기 창): [{ key, day, at, stars, cleared, essence }] 진행 많은 순 */
export function listBackups(storage) {
  const out = [];
  const add = (key, raw, day) => { try { const s = JSON.parse(raw), p = saveProgress(s); if (hasSaveData(s)) out.push({ key, day: day ?? (p.at ? dayOf(p.at) : ''), ...p }); } catch { /* 깨진 건 뺌 */ } };
  try { const raw=storage?.getItem(SYNC_KEY); if (raw) add('sync',raw); } catch { /* storage disabled */ }
  readBaks(storage).forEach((b, i) => add(`bak:${i}`, b.raw, b.day));
  try { const r = storage?.getItem(RESCUE_KEY); if (r) add('rescue', r); } catch { /* */ }
  const seen = new Set();   // 같은 기록이 두 곳에 남았으면 하나만
  return out.sort((a, b) => (moreThan(a, b) ? -1 : moreThan(b, a) ? 1 : b.at - a.at)).filter((b) => { const k = `${b.at}|${b.stars}|${b.cleared}|${b.essence}`; if (seen.has(k)) return false; seen.add(k); return true; });
}
const rawOfBackup = (storage, key) => { try { return key === 'sync' ? storage.getItem(SYNC_KEY) : key === 'rescue' ? storage.getItem(RESCUE_KEY) : readBaks(storage)[+key.slice(4)]?.raw ?? null; } catch { return null; } };

/** 남은 기록 하나를 본 기록으로(지금 기록은 -rescue로 비켜 둠). 성공하면 true */
export function restoreBackup(storage, key) {
  const raw = rawOfBackup(storage, key);
  if (!raw) return false;
  try { JSON.parse(raw); } catch { return false; }
  return replaceSaveRaw(storage, raw);
}
/** 본 기록을 통째로 바꿈(계정 기록 받기 · 되살리기): 바꾸기 전 모습을 -rescue에 남김 */
export function replaceSaveRaw(storage, raw) {
  try {
    const prev = storage.getItem(SAVE_KEY);
    if (prev && prev !== raw && hasSaveData(JSON.parse(prev))) put(storage, RESCUE_KEY, prev);
  } catch { /* 예전 기록이 깨졌으면 그냥 바꿈 */ }
  return put(storage, SAVE_KEY, raw);
}

export function parseSave(raw) {
  const s = JSON.parse(raw);
  if (!s || typeof s !== 'object' || Array.isArray(s) ||
      ['stages','codex','settings','unlocks'].some(k=>s[k]!=null && (typeof s[k]!=='object' || Array.isArray(s[k]))) ||
      ['deck','achievements','talents','unlockedAnimals'].some(k=>s[k]!=null && !Array.isArray(s[k])) ||
      ['units','recipes','bonds','spirits','enemies','failedPairs'].some(k=>s.codex?.[k]!=null && !Array.isArray(s.codex[k]))) throw new Error('not a save');
  migrateTalents(s);
  const gradeReset = (+s.spiritGradeReset || 0) < GRADE_RESET;   // 합치기 전에 봐야 함(새 저장 기본값이 덮으면 안 됨)
  importWorldAccess(s);
  const d = defaultSave();
  const out = { ...d, ...s, unlocks: { ...d.unlocks, ...s.unlocks }, codex: { ...d.codex, ...s.codex }, settings: { ...d.settings, ...s.settings } };
  migrateSpiritGrades(out, null, gradeReset);   // 등급 전에 깨운 신화급 → 반딧불, 그리고 모든 등급을 반딧불로 한 번만(2026-11-29)
  out.codex.chimeraGrades ??= {};   // 옛 저장: 칸만 만들고, 재료로 추정은 데이터가 있을 때 migrateChimeraGrades
  return out;
}

/**
 * Read the save from a Storage-like object.
 * 본 기록이 없거나 깨졌으면 남겨 둔 기록(-bak · -rescue)에서 가장 최근에 저장한 것을 되살림(깨진 원본은 -broken에 보관).
 * 아무것도 없을 때만 새 판.
 */
export function loadSave(storage) {
  let raw = null;
  try { raw = storage?.getItem(SAVE_KEY) ?? null; } catch { raw = null; }
  if (raw) {
    try { return parseSave(raw); } catch { put(storage, BROKEN_KEY, raw); }
  }
  for (const b of listBackups(storage).sort((a,b)=>b.at-a.at)) {
    const r = rawOfBackup(storage, b.key);
    try { const out = parseSave(r); put(storage, SAVE_KEY, r); saveHealth.restored = { day: b.day, stars: b.stars }; return out; } catch { /* 다음 것 */ }
  }
  return defaultSave();
}

/** 별자리 나무가 새로 짜임(2026-11-28): 예전 특성(값 1·2·3·4·5)은 쓴 조각을 모두 돌려주고 비움. 돌려준 수는 talentRefund에 남겨 화면이 한 번 알림 */
export function migrateTalents(s) {
  if ((s.talentVer ?? 1) >= 2) return 0;
  const back = (s.talents ?? []).reduce((n, id) => n + (+String(id).slice(1) || 0), 0);
  s.shards = (s.shards ?? 0) + back; s.talents = []; s.talentVer = 2;
  if (back) s.talentRefund = back;
  return back;
}

let saveListener = null;
/** 저장할 때마다 부를 함수(계정 저장이 씀). null이면 끔 */
export function setSaveListener(fn) { saveListener = typeof fn === 'function' ? fn : null; }

export function writeSave(storage, save, { preserveTime=false } = {}) {
  try {
    if (save && typeof save === 'object' && !preserveTime) save.savedAt = Date.now();
    const raw = JSON.stringify(save);
    keepBackups(storage, save, raw);
    let ok = put(storage, SAVE_KEY, raw);
    if (!ok) {   // 자리가 모자람: 덜 중요한 것부터 비우고 다시
      for (const k of ['chimera-defense-errors', 'chimera-defense-crumbs', 'chimera-defense-crumbs-prev', BROKEN_KEY]) { try { storage?.removeItem(k); } catch { /* */ } }
      ok = put(storage, SAVE_KEY, raw);
      if (!ok) { const b = readBaks(storage); if (b.length > 1) { put(storage, BAK_KEY, JSON.stringify(b.slice(-1))); ok = put(storage, SAVE_KEY, raw); } }
    }
    saveHealth.ok = ok; if (!ok) saveHealth.failAt = Date.now();
    if (!ok) return false;
    try { saveListener?.(save); } catch { /* 계정 저장 실패는 게임을 멈추지 않음 */ }
    return true;
  } catch { saveHealth.ok = false; saveHealth.failAt = Date.now(); return false; }
}

/** 덮어쓰기 전에: 그날 첫 저장이면 직전 모습을 -bak에(3일치), 진행이 줄어드는 저장이면 직전 모습을 -rescue에 */
function keepBackups(storage, save, raw) {
  try {
    const prev = storage?.getItem(SAVE_KEY);
    if (!prev || prev === raw) return;
    const pp = saveProgress(JSON.parse(prev));
    if (!hasProgress(pp)) return;
    const today = dayOf(Date.now()), baks = readBaks(storage);
    if (!baks.some((b) => b.day === today)) put(storage, BAK_KEY, JSON.stringify([...baks, { day: today, raw: prev }].slice(-BAK_DAYS)));
    if (moreThan(pp, saveProgress(save))) {
      const old = readJson(storage, RESCUE_KEY);
      if (!old || !moreThan(saveProgress(old), pp)) put(storage, RESCUE_KEY, prev);   // 더 많이 진행한 기록은 덮지 않음
    }
  } catch { /* 지킴이가 실패해도 저장은 계속 */ }
}

/** { level, xp, need } for accumulated species xp. Next level needs 20 × current level, max level 10. */
export function levelInfo(totalXp, cfg) {
  const per = cfg.speciesLevel.xpPerLevel, max = cfg.speciesLevel.max;
  let lv = 1, left = totalXp;
  while (lv < max && left >= per * lv) { left -= per * lv; lv++; }
  return { level: lv, xp: left, need: lv >= max ? 0 : per * lv };
}

export function levelsOf(save, data) {
  const out = {};
  for (const u of data.units) out[u.id] = levelInfo(save.speciesXp[u.id] ?? 0, data.config).level;
  return out;
}

const STAGE_RANK = { young: 0, teen: 1, adult: 2, spirit: 3 };

/** A unit as a companion for the next stage: base animals only, capped at 성장기 (teen), traits kept. */
export function carryInstance(u, data) {
  if (!u || u.kind !== 'base') return null;
  const cap = data.config.carry?.maxStage ?? 'teen';
  const stage = STAGE_RANK[u.stage] > STAGE_RANK[cap] ? cap : u.stage;
  return { speciesId: u.speciesId, stage, white: !!u.white, traits: (u.traits ?? []).map((t) => ({ ...t, locked: false })), from: u.stage };
}

/** Companion candidates after a clear (strongest first). */
export function carryCandidates(state, data) {
  return [...state.field, ...state.bench].filter((u) => u && u.kind === 'base')
    .sort((a, b) => STAGE_RANK[b.stage] - STAGE_RANK[a.stage]).map((u) => ({ ...carryInstance(u, data), name: u.stats.name }));
}

/** Store the companion for the stage after `stageId`. */
export function setCarry(save, data, stageId, inst) {
  const i = data.stages.findIndex((s) => s.id === stageId);
  const next = data.stages[i + 1];
  if (!next) return false;
  (save.carry ??= {})[next.id] = inst;
  return true;
}

/** Options for createBattle from the save. */
/** 이 스테이지 보스의 약점을 하나라도 알아냈나 */
const bossSeen = (save, data, stageId) => { const b = data.stageById[stageId]?.boss; return !!b && Object.entries(save.tastes ?? {}).some(([k, v]) => v > 0 && k.startsWith(b + ':')); };
export function battleOptions(save, data, stageId = null) {
  migrateChimeraGrades(save, data);   // 등급 없는 옛 키메라 → 재료 영물 등급으로 추정(한 번만 적음)
  const u = data.config.unlocks;
  const idx = stageId ? data.stages.findIndex((s) => s.id === stageId) : 0;
  const carry = stageId ? save.carry?.[stageId] ?? null : null;
  const fallback = idx > 0 && !carry ? data.config.carry?.fallbackGold ?? 0 : 0;
  return {
    carry,
    talents: [...(save.talents ?? [])],
    favor: { ...(save.favor ?? {}) },
    startGoldBonus: u.startGold.step * save.unlocks.startGold + fallback,
    benchBonus: u.bench.step * save.unlocks.bench + (save.talents ?? []).reduce((n, id) => n + (data.talentById?.[id]?.eco?.bench ?? 0), 0),
    levels: levelsOf(save, data),
    known: { recipes: save.codex.recipes, failed: save.codex.failedPairs },
    seenSpecies: save.codex.units, seenBonds: save.codex.bonds,
    pool: deckOf(save, data, rosterPool(save, data) ?? data.units.map((u) => u.id)),
    soul: save.soulPet && (rosterPool(save, data) ?? []).includes(save.soulPet) ? { id: save.soulPet, favor: save.favor?.[save.soulPet] ?? 0, path: save.soulPath?.[save.soulPet] ?? null } : null,
    spells: spellsUnlocked(save, data), spellBook:spellBook(save),
    legend: save.legend ?? null,
    // 고급 모드일 때만 고른 빌드가 적용됨(기본은 추천)
    builds: save.advanced ? { ...(save.builds ?? {}) } : {},
    pouch: save.pouch ?? 0,
    prep: save.prep ?? null,
    genePity: { ...(save.genePity ?? {}) },
    spiritPity: save.spiritPity ?? 0,   // 신화급 등급: 햇빛 밑 연속 횟수(판을 넘어 이어짐)
    spiritGrades: { ...(save.codex.spiritGrades ?? {}) },   // 키메라가 재료 종의 도감 영물 등급을 이어받음
    foundRelics: [...(save.codex.relics ?? [])],
    reacts: { ...(save.reacts ?? {}) }, tastes: { ...(save.tastes ?? {}) },   // 이어치기: 반응마다 쓴 횟수 · 알아낸 보스 약점
    knowWeak: stageId ? bossSeen(save, data, stageId) : false,
    learn: stageId ? learnOf(save, stageId) : {},   // 진 판에서 배운 것(노멀. 다른 난이도는 장면이 바꿔 넣음)
  };
}

/** Stars of one stage record (old saves: a clear without stars counts as one). */
export const starsOf = (rec) => (rec ? rec.stars ?? (rec.cleared ? 1 : 0) : 0);
export const totalStars = (save) => Object.values(save.stages ?? {}).reduce((n, r) => n + starsOf(r), 0);

/** Star goals of a finished battle: [clear, life kept, in time]. */
export function starGoals(state, data) {
  const sc = data.config.stars ?? { life: 60, par: 420 };
  const clear = state.result === 'clear';
  // 연전: ★ 클리어 / ★ 생명 지킴(하드는 자동) / ★ 쓰러진 아군 적게
  if (state.mode === 'gauntlet') { const need = data.config.gauntlet?.lowStars ?? 5; return { clear, life: clear && (state.hard || state.life >= state.maxLife * sc.life / 100), time: clear && state.downs <= need, lifeNeed: sc.life, downs: state.downs, downNeed: need, gauntlet: true, hard: !!state.hard }; }
  const par = state.stage.par ?? sc.par;
  return { clear, life: clear && state.life >= (state.maxLife ?? data.config.life) * sc.life / 100, time: clear && state.time <= par, par, lifeNeed: sc.life };
}
export const starsFor = (state, data) => { const g = starGoals(state, data); return g.clear ? state.flagUsed ? 1 : 1 + (g.life ? 1 : 0) + (g.time ? 1 : 0) : 0; };   // 깃발에서 다시 시작해 깨면 별 하나까지

/** 해금된 동물(2026-11-26 해금 게이지): 처음 6종 + 게이지로 고른 동물. 예전 저장(별 해금)은 그때 별로 열린 동물을 그대로 둠. */
export function unlockedAnimals(save, data) {
  const r = data.config.roster;
  if (!r) return [];
  if (!save.unlockedAnimals) { const stars = save.unlockGauge ? 0 : totalStars(save); save.unlockedAnimals = r.unlocks.filter((u) => stars >= u.stars).map((u) => u.id); }
  return save.unlockedAnimals;
}

/** Animals the roulette can bring: the six starters plus everyone unlocked with the gauge. */
export function rosterPool(save, data) {
  const r = data.config.roster;
  if (!r) return null;
  const got = unlockedAnimals(save, data);
  return [...r.starter, ...r.unlocks.map((u) => u.id).filter((id) => got.includes(id))].filter((id) => data.unitById[id]);
}
/** 아직 잠긴 동물(해금 순서대로). */
export const lockedAnimals = (save, data) => (data.config.roster?.unlocks ?? []).map((u) => u.id).filter((id) => !unlockedAnimals(save, data).includes(id) && data.unitById[id]);
/** The next animal waiting, or null when everyone has joined (첫 후보). */
export const nextUnlock = (save, data) => { const id = lockedAnimals(save, data)[0]; return id ? { id } : null; };

/** 전설 카드(1장): 판에서 만든 신화급·키메라를 새겨 다음 판 덱 한 칸에 데려감. */
export function legendCandidates(state) {
  return [...state.field, ...state.bench].filter((u) => u && (u.kind === 'chimera' || (u.kind === 'base' && u.stage === 'spirit')))
    .map((u) => ({ kind: u.kind, speciesId: u.speciesId, parts: u.parts ? [...u.parts] : null, traits: (u.traits ?? []).map((t) => ({ ...t, locked: false })), name: u.stats.name }));
}
/** 데려가기 목록에 한 번에 보이는 최대 마릿수(2026-11-29: 3 → 6, 출전 최대와 같게) */
export const LEGEND_SHOW_MAX = 6;
export function legendShown(list) {
  // 같은 친구라도 물려받는 특성이 다르면 선택지를 유지한다.
  const seen = new Set();
  const shown = [];
  for (const c of list ?? []) {
    const key = JSON.stringify([c.kind, c.speciesId, c.parts, c.traits, c.name]);
    if (seen.has(key)) continue;
    seen.add(key);
    shown.push(c);
    if (shown.length === LEGEND_SHOW_MAX) break;
  }
  return shown;
}
export function legendDeparture(card, data) {
  if (card.kind === 'chimera') return card.name;
  const unit = data.unitById[card.speciesId];
  return unit?.stageNames?.adult ?? unit?.name ?? card.name;
}
export function setLegend(save, card) { save.legend = card ? { ...card } : null; return true; }

// Only campaign clears count. A stage cleared on several difficulties
// contributes once to each applicable track, never once per replay.
export function rosterProgress(save, data) {
  const r = data.config.roster, limits = data.config.unlockGauge?.limits;
  const locked = lockedAnimals(save, data);
  const total = r?.unlocks?.length ?? 0, joined = total - locked.length;
  const records = data.stages.map(st => save.stages?.[st.id]).filter(Boolean);
  const hard = records.filter(rec => rec.hard || rec.hardcore || rec.god).length;
  const hardcore = records.filter(rec => rec.hardcore || rec.god).length;
  const gates = [];
  for (const [name, count, goals] of [['하드',hard,limits?.hard], ['하드코어',hardcore,limits?.hardcore]]) {
    for (const goal of goals ?? []) gates.push({ name, count, goal });
  }
  const remaining = gates.filter(g => g.count < g.goal);
  const limit = Math.min(total, (limits?.normal ?? total) + gates.length - remaining.length);
  // A previously joined animal never becomes locked again. If the player
  // already exceeds the new cap, show the next milestone that adds a slot.
  const next = locked.length ? remaining[Math.max(0,joined-limit)] ?? null : null;
  return { hard, hardcore, joined, total, limit, next, slots: Math.max(0,limit-joined) };
}

export const gateText = gate => gate ? gate.name + ' ' + gate.count + '/' + gate.goal + '곳' : '';

// Save all earned choices. Only expose spendable ones to the picker.
export function unlockGauge(save, data) {
  const c = data.config.unlockGauge ?? { base: 150, step: 50 };
  const progress = rosterProgress(save, data);
  const g = save.unlockGauge ?? { pts: 0, level: 0, pending: 0 };
  const available = Math.min(g.pending, progress.total-progress.joined);
  const pending = Math.min(available, progress.slots);
  return { ...g, need: c.base + c.step * g.level, pending, held: available - pending, progress };
}
export const unlockCandidates = (save, data) => rosterProgress(save,data).slots ? lockedAnimals(save, data).slice(0, 2) : [];
export function pickUnlock(save, data, id) {
  const view = unlockGauge(save, data);
  if (!view.pending) return { ok:false, reason:view.held ? 'difficulty' : 'noPending' };
  if (!unlockCandidates(save, data).includes(id)) return { ok:false, reason:'notCandidate' };
  unlockedAnimals(save, data).push(id);
  save.unlockGauge.pending -= 1;
  return { ok:true, id };
}
/** 판 결과로 게이지 채우기. 클리어 100 + 별×30 + 무사고 30 + 상성 공격 많이 20, 하드 ×2, 지면 이긴 교전×10. */
export function fillUnlockGauge(save, state, data, stars) {
  const c = data.config.unlockGauge ?? { base: 150, step: 50, clear: 100, star: 30, flawless: 30, matchup: 20, matchupHits: 20, perWin: 10, hard: 2 };
  const clear = state.result === 'clear';
  const parts = [];
  if (clear) {
    parts.push(['클리어', c.clear], ['별 ' + stars + '개', stars * c.star]);
    if ((state.downs ?? 1) === 0) parts.push(['쓰러진 아군 없음', c.flawless]);
    if ((state.matchHits ?? 0) >= c.matchupHits) parts.push(['상성 공격 ' + state.matchHits + '번', c.matchup]);
  } else parts.push(['이긴 교전 ' + (state.wins ?? 0) + '번', (state.wins ?? 0) * c.perWin]);
  let gain = parts.reduce((n, [, v]) => n + v, 0);
  if (state.hard) { parts.push(['하드 ×' + c.hard, gain * (c.hard - 1)]); gain *= c.hard; }
  const g = (save.unlockGauge ??= { pts: 0, level: 0, pending: 0 });
  const before = { pts: g.pts, need: c.base + c.step * g.level, level: g.level };
  const unclaimed = lockedAnimals(save, data).length;
  const earned = gain;
  if (unclaimed <= g.pending) gain = 0;
  g.pts += gain;
  let filled = 0;
  while (unclaimed > g.pending && g.pts >= c.base + c.step * g.level) { g.pts -= c.base + c.step * g.level; g.level += 1; g.pending += 1; filled += 1; }
  if (unclaimed <= g.pending) {
    gain = Math.max(0, gain - g.pts);
    g.pts = 0;
  }
  if (earned !== gain) parts.splice(0, parts.length, ['남은 게이지에 반영', gain]);
  const { pending, held } = unlockGauge(save, data);
  return { gain, parts, before, after: { pts: g.pts, need: c.base + c.step * g.level, level: g.level }, filled, pending, held };
}

export const stageUnlocked = (save, data, stageId) => {
  const i = data.stages.findIndex((s) => s.id === stageId);
  return i <= 0 || !!save.stages[data.stages[i - 1].id]?.cleared;
};

const addUniq = (list, items) => { for (const x of items) if (!list.includes(x)) list.push(x); };

/** Species that get stage-clear xp: everything on the path and bench (chimeras give both parts). */
export function xpSpecies(state) {
  const out = new Map();
  for (const u of [...state.field, ...state.bench]) {
    if (!u || u.kind === 'weak') continue;
    const ids = u.kind === 'chimera' ? u.parts : [u.speciesId];
    for (const id of ids) out.set(id, out.get(id) || u.stage === 'spirit');
  }
  return out;
}

/**
 * Apply a finished run to the save. Returns a report for the result screen.
 * A ranked campaign loss after at least two victories gives partial training XP.
 */
export function settleRun(save, state, data) {
  const before = wallet(save);
  const won = training(save, data).wins;
  const cfg = data.config, ec = cfg.essence;
  // Migrate star-based saves before this run can add any new stars.
  unlockedAnimals(save,data);
  const stageId = state.stage.id;
  const clear = state.result === 'clear';
  // 무제한·일일 도전은 스테이지 기록(클리어·별·난이도 왕관)을 건드리지 않음 — 버리는 기록 칸에 적음
  const special = state.special ?? null;
  const rec = special ? { cleared: true, hard: true, hardcore: true, god: true, bestWave: 0, stars: 0 } : (save.stages[stageId] ??= { cleared: false, bestWave: 0 });
  if (!rec.spiritSeal && sealWon(state)) rec.spiritSeal = true;
  const wasClear = { normal: !!rec.cleared, hard: !!rec.hard, hardcore: !!rec.hardcore, god: !!rec.god };   // 첫 클리어 조각 보너스용(아래에서 기록이 바뀌기 전)
  const waves = state.wavesCleared ?? 0;
  const lines = [];
  // 남은 금화는 주머니로(다음 스테이지에 들고 가거나 상점에서 씀). 연전만
  let pouchIn = 0;
  if (state.mode === 'gauntlet') { const cap = data.config.gauntlet?.pouchMax ?? 150; pouchIn = Math.max(0, Math.min(state.gold ?? 0, cap - (save.pouch ?? 0))); save.pouch = (save.pouch ?? 0) + pouchIn; if (clear) save.shop = null; }
  let essence = waves * ec.perWave;
  lines.push(['웨이브 ' + waves + '개', waves * ec.perWave]);
  if (clear) {
    essence += ec.clear; lines.push(['스테이지 클리어', ec.clear]);
    if (!rec.cleared) { essence += ec.firstClear; lines.push(['최초 클리어', ec.firstClear]); }
  }
  const newRecipes = state.finds.recipes.filter((r) => !save.codex.recipes.includes(r));
  if (newRecipes.length) { essence += newRecipes.length * ec.newRecipe; lines.push(['새 레시피 ' + newRecipes.length + '개', newRecipes.length * ec.newRecipe]); }
  const newSpecies = state.finds.species.filter((s) => !save.codex.units.includes(s));
  if (newSpecies.length) { essence += newSpecies.length * ec.newSpecies; lines.push(['새 동물 ' + newSpecies.length + '종', newSpecies.length * ec.newSpecies]); }
  const newFlops = state.finds.flops.filter((f) => !save.codex.failedPairs.includes(f));
  if (newFlops.length) { essence += newFlops.length * ec.weakFirst; lines.push(['흑역사 ' + newFlops.length + '개', newFlops.length * ec.weakFirst]); }
  save.hintShards += newFlops.length;

  // xp
  const xp = [];
  const trainingXP = !clear && !special && !state.duel && !state.lesson && !state.quit && !state.tutorial && state.mode === 'gauntlet'
    && state.result === 'lose' && state.life === 0 && state.wins >= 2
    ? Math.min(18, 2 * state.wins) : 0;
  if (clear || trainingXP) {
    const idx = data.stages.findIndex((s) => s.id === stageId);
    const base = cfg.speciesLevel.stageXp[Math.max(0, idx)] ?? cfg.speciesLevel.stageXp.at(-1);
    for (const [id, spirit] of xpSpecies(state)) {
      const before = levelInfo(save.speciesXp[id] ?? 0, cfg).level;
      const gain = trainingXP || Math.round(base * (spirit ? 1 + cfg.speciesLevel.spiritBonus / 100 : 1));
      save.speciesXp[id] = (save.speciesXp[id] ?? 0) + gain;
      const after = levelInfo(save.speciesXp[id], cfg).level;
      xp.push({ id, gain, before, after });
    }
  }

  // codex and achievements
  addUniq(save.codex.recipes, newRecipes);
  addUniq(save.codex.units, state.finds.species);
  addUniq(save.codex.failedPairs, newFlops);
  save.codex.bonds ??= [];
  const newBonds = [...new Set(state.finds.bonds ?? [])].filter(id=>!save.codex.bonds.includes(id));
  addUniq(save.codex.bonds, newBonds);
  addUniq(save.codex.enemies, [...(state.seenEnemies ?? [])]);
  addUniq((save.codex.spirits ??= []), state.finds.spirits ?? []);
  const spiritGrades = settleSpiritGrades(save, state);   // 신화급 등급: 종마다 최고 등급(도감 모음)
  const chimeraGrades = settleChimeraGrades(save, state);   // 키메라 등급: 레시피마다 최고 등급
  addUniq((save.codex.flips ??= []), state.finds.flips ?? []);
  addUniq((save.codex.miracles ??= []), state.finds.miracles ?? []);
  addUniq((save.codex.relics ??= []), state.relics ?? []);   // 한 번 얻은 유물은 어느 스테이지에서나 나옴   // 기적의 키메라(강이 다른 짝)
  // 전설 조각: 판마다 짝마다 한 조각, legendPieces개 모이면 레시피 공개(도감 '전설' 탭)
  const legendShards = [];
  { const need = data.config.genes?.legendPieces ?? 6;
    for (const key of state.finds?.legendShards ?? []) {
      save.legendShards ??= {};
      const n = Math.min(need, (save.legendShards[key] ?? 0) + 1);
      save.legendShards[key] = n;
      const done = n >= need && !(save.codex.legends ??= []).includes(key);
      if (done) save.codex.legends.push(key);
      legendShards.push({ key, n, need, done });
    } }
  if (state.genePity) save.genePity = { ...state.genePity };   // 같은 짝 실패 눈금은 판을 넘어 이어짐   // 각성·신화급으로 뒤집힌 약점(도감 특성 탭)
  const ach = [];
  const give = (id) => { if (!save.achievements.includes(id)) { save.achievements.push(id); ach.push(id); } };
  if (state.summonCount > 0) give('firstSummon');
  if (state.madeSpirit) give('firstSpirit');
  if (save.codex.recipes.length > 0) give('firstChimera');
  if (flagDone(save, data, 'allRecipes')) give('allRecipes');
  if (flawlessBoss(state)) give('flawlessBoss');

  keepReacts(save, state);
  noteTrail(save, state, data);
  const learned = learnFrom(save, state, data, state.root?.key ?? state.why?.key ?? 'weak');   // 져도 배움이 하나 자람
  if (clear && !special) dropFlag(save, stageId);
  if (!special && state.ranks?.length) { const B = (rec.ranks ??= {}); for (const k of ['S', 'A']) B[k] = Math.max(B[k] ?? 0, state.ranks.filter((x) => x === k).length); }
  const farBefore = special ? 0 : rec.far ?? 0;
  if (!special) rec.far = Math.max(rec.far ?? 0, clear ? state.plan?.length ?? 0 : state.enc ?? 0);   // 가장 멀리 간 교전
  const starsBefore = totalStars(save);
  const goals = starGoals(state, data), stars = starsFor(state, data);
  const spellsBefore = spellsUnlocked(save, data);
  const route=state.tier??(state.hard?'hard':'normal');
  const chapterNo=chapter(route,stageId);
  const spellPrize=clear && !special && state.spellBook && !spellBook(save).earned.includes(chapterNo)
    ? prizeFor(chapterNo,data):null;
  if (clear) {
    if (state.world && !special) {
      if(state.worldMerit) (rec.worldMerit??={})[state.world.w]=Math.max(rec.worldMerit[state.world.w]??0,state.worldMerit);
      if(state.council?.defeats===3) (rec.trio??={})[state.world.w]=true;
    }
    rec.cleared = true;
    if (state.hard) rec.hard = true;
    if (state.tier) rec[state.tier] = true;
  }
  if (clear) { rec.stars = Math.max(starsOf(rec), stars); rec.bestTime = Math.min(rec.bestTime ?? Infinity, Math.round(state.time)); }
  const starsAfter = totalStars(save);
  const joined = [];   // 별 해금은 해금 게이지로 바뀜
  const gauge = fillUnlockGauge(save, state, data, clear ? stars : 0);
  rec.bestWave = Math.max(rec.bestWave || 0, clear ? state.stage.waves.length : state.wave ?? waves);
  save.essence += essence;
  // hint shards turn into hints automatically
  const hintsMade = [];
  while (save.hintShards >= cfg.hintShardsPerReveal) {
    const h = revealHint(save, data);
    if (!h) break;
    save.hintShards -= cfg.hintShardsPerReveal;
    hintsMade.push(h);
  }
  const sc = data.talents?.shards ?? {};
  const fromRelics = (state.relics ?? []).reduce((n, id) => n + (sc[data.relicById?.[id]?.rarity] ?? 0), 0);
  let shards = fromRelics + Math.floor(waves / (sc.perWaves ?? 3));
  // 연전(2026-11-28 "유물 모으기 난이도 적당히 어렵게"): 끝까지 들고 있던 유물(난이도 배수) + 이긴 교전 perEnc번마다 1 + 클리어 + 그 난이도 첫 클리어
  const tk = state.tier ?? (state.hard ? 'hard' : 'normal'), gauntShards = state.mode === 'gauntlet' && !!sc.relicMult;
  let shardLines = null;
  if (gauntShards) {
    const r = Math.round(fromRelics * (sc.relicMult[tk] ?? 1)), w = Math.floor((state.wins ?? 0) / (sc.perEnc ?? 3));
    const c = clear ? sc.clear?.[tk] ?? 0 : 0, f = clear && !wasClear[tk] ? sc.first?.[tk] ?? 0 : 0;
    shards = r + w + c + f;
    shardLines = [['들고 있던 유물', r], ['이긴 교전', w], ['클리어', c], ['첫 클리어', f]].filter((x) => x[1] > 0);
  }
  // 무제한 도전: 유물은 세지 않고(끝없이 쌓여서) 이긴 층 per개마다 1 + 새 기록 덤. 기록 저장
  let endless = null, daily = null;
  if (special === 'endless') {
    const E = sc.endless ?? { per: 2, record: 5 }, floor = state.wins ?? 0, prev = save.endless?.best ?? 0, isNew = floor > prev;
    const w = Math.floor(floor / (E.per ?? 2)), b = isNew && floor >= 5 ? E.record ?? 0 : 0;
    shards = w + b;
    shardLines = [['이긴 층', w], ['새 기록', b]].filter((x) => x[1] > 0);
    save.endless = { best: Math.max(prev, floor), runs: (save.endless?.runs ?? 0) + 1, last: floor, bestStage: isNew ? state.stage.id : save.endless?.bestStage ?? state.stage.id };
    endless = { floor, best: save.endless.best, prev, isNew, stageId: state.stage.id };
  }
  // 일일 도전: 그날 처음 깨면 조각 덤. 몇 번이든 다시 할 수 있지만 덤은 하루 한 번
  if (special === 'daily') {
    const day = state.daily?.day ?? 0, d0 = save.daily?.day === day ? save.daily : { day, tries: 0, cleared: false, best: 0 };
    const first = clear && !d0.cleared, bonus = first ? data.config.gauntlet?.daily?.shards ?? 12 : 0;
    if (bonus) { shards += bonus; (shardLines ??= []).push(['일일 도전', bonus]); }
    if (first) save.dailyStreak = { day, n: save.dailyStreak?.day === day - 1 ? (save.dailyStreak.n ?? 0) + 1 : 1 };
    save.daily = { day, tries: d0.tries + 1, cleared: d0.cleared || clear, best: Math.max(d0.best ?? 0, state.wins ?? 0) };
    daily = { day, clear, first, bonus, rule: state.daily?.rule ?? null, tries: save.daily.tries, streak: save.dailyStreak?.day === day ? save.dailyStreak.n : 0 };
  }
  // 하드: 에센스·유물 조각을 더 줌, 하드로 깨면 왕관 기록
  if (state.hard) {
    const ge = data.config.gauntlet ?? {};
    const extra = Math.round(essence * ((ge.hardEssence ?? 1.5) - 1));
    if (extra > 0) { save.essence += extra; essence += extra; lines.push(['하드 보너스', extra]); }
    if (!gauntShards) shards = Math.round(shards * (ge.hardShards ?? 2));
    // 하드코어 ×2, 신계 ×2.5(에센스 덤), 신계는 이번 주 최고 기록(교전 수·시간)
    if (state.tier) {
      const k = state.tier === 'god' ? 1.5 : 1, more = Math.round(essence * k);
      if (more > 0) { save.essence += more; essence += more; lines.push([state.tier === 'god' ? '신계 보너스' : '하드코어 보너스', more]); }
      if (state.tier === 'god') {
        const wk = state.godWeek ?? 'w0', score = state.enc * 1000 + (clear ? 5000 : 0) - Math.round(state.time);
        save.godBest ??= {};
        const prev = save.godBest[wk]?.[state.stage.id];
        if (!prev || score > prev.score) (save.godBest[wk] ??= {})[state.stage.id] = { score, enc: state.enc, clear, rule: state.godRule };
      }
    }
  }
  save.shards = (save.shards ?? 0) + shards;
  // 업적: 누적 기록을 더하고 새로 채운 업적을 결과 화면에
  if (state.mode === 'gauntlet' && !state.duel) {
    (save.soulStore ??= {}).wins = won + (state.wins ?? 0);
    creditClear(save, state, wasClear.god);
  }
  addRunStats(save, state, essence);
  for (const x of checkAchievements(save, data)) ach.push(x.id);
  const after = wallet(save);
  return { spellPrize, world:state.world, trio:state.council?.defeats, merit:state.worldMerit??0, learned, farBefore, root: state.root ?? null, ranks: [...(state.ranks ?? [])], flagUsed: state.flagUsed ?? 0, relay: state.relayRun ?? null, tactics:state.tacticTotals ? {...state.tacticTotals} : null, bossReview: state.bossReview ? {...state.bossReview} : null, trainingXP, soulGain: after.soul - before.soul, sealGain: after.seal - before.seal, endless, daily, special, legendShards, spiritGrades, chimeraGrades, pouchIn, pouch: save.pouch ?? 0, clear, essence, lines, xp, newRecipes, newSpecies, newFlops, newBonds, achievements: ach, hintsMade, shards, shardLines, shardRelics: (state.relics ?? []).length,
    mvp: Object.values(state.dmgRun ?? {}).sort((a, b) => b.dmg - a.dmg).slice(0, 3).map((r) => ({ ...r, dmg: Math.round(r.dmg) })),
    stars, goals, totalStars: starsAfter, joined, gauge, legends: clear && state.mode === 'gauntlet' ? legendCandidates(state) : [], newSpells: spellsUnlocked(save, data).filter((id) => !spellsBefore.includes(id)), time: Math.round(state.time) };
}

/** Reveal one material of an undiscovered recipe. Returns { recipe, part } or null. */
export function revealHint(save, data) {
  for (const r of data.recipes) {
    if (save.codex.recipes.includes(r.id) || !r.parts.every((p) => data.unitById[p])) continue;
    const shown = (save.hints[r.id] ??= []);
    const part = r.parts.find((p) => !shown.includes(p));
    if (part && shown.length < 1) { shown.push(part); return { recipe: r.id, part }; }
  }
  return null;
}

/** Spend essence on a permanent unlock: 'startGold' | 'bench' | 'hint'. */
export function buyUnlock(save, data, key) {
  const u = data.config.unlocks;
  if (key === 'hint') {
    if (save.essence < u.hint.cost) return { ok: false, reason: 'essence' };
    const h = revealHint(save, data);
    if (!h) return { ok: false, reason: 'noHint' };
    save.essence -= u.hint.cost;
    return { ok: true, hint: h };
  }
  const def = u[key];
  if (!def) return { ok: false, reason: 'notFound' };
  const lv = save.unlocks[key];
  if (lv >= def.costs.length) return { ok: false, reason: 'max' };
  if (save.essence < def.costs[lv]) return { ok: false, reason: 'essence' };
  save.essence -= def.costs[lv];
  save.unlocks[key] = lv + 1;
  return { ok: true };
}

// ---------- 스킬트리(특성): 판이 끝나면 남는 유물 조각으로 가지마다 차례로 찍는다 ----------
/** 별 등급: 같은 id가 담긴 수(0 = 아직) · 올릴 수 있는 끝 등급 · 다음 등급 값 */
export const talentRank = (save, id) => (save.talents ?? []).filter((x) => x === id).length;
export const talentMax = (data, id) => data.talentById[id]?.max ?? data.talents.maxRank ?? 1;
export const talentCost = (data, id, rank) => Math.round((data.talents.costs[data.talentById[id]?.index] ?? 1) * (data.talents.rankMult?.[rank] ?? rank + 1));
/** 밝힌 별 등급을 모두 더한 수(난이도 권장치와 견줌) */
export const talentPoints = (save) => (save.talents ?? []).length;
export const talentPointsMax = (data) => data.talents.branches.reduce((n, b) => n + b.nodes.reduce((m, x) => m + (x.max ?? data.talents.maxRank ?? 1), 0), 0);
/** Can this talent node be raised now? Returns { ok, reason, cost, rank, max }. cost = 다음 등급 값 */
export function talentState(save, data, id) {
  const n = data.talentById[id];
  if (!n) return { ok: false, reason: 'unknown', cost: 0 };
  const rank = talentRank(save, id), max = talentMax(data, id);
  const cost = talentCost(data, id, Math.min(rank, max - 1));
  const branch = data.talents.branches.find((b) => b.id === n.branch);
  const prevOk = n.index === 0 || talentRank(save, branch.nodes[n.index - 1].id) >= 1;
  if (rank >= max) return { ok: false, reason: 'owned', cost, owned: true, rank, max };
  if (!prevOk) return { ok: false, reason: 'locked', cost, rank, max };
  if ((save.shards ?? 0) < cost) return { ok: false, reason: 'shards', cost, rank, max };
  return { ok: true, cost, rank, max };
}
export function buyTalent(save, data, id) {
  const st = talentState(save, data, id);
  if (!st.ok) return st;
  save.shards -= st.cost; (save.talents ??= []).push(id);
  return { ...st, rank: st.rank + 1 };
}
/** Give every spent shard back so the tree can be rebuilt. */
export function resetTalents(save, data) {
  const seen = {};
  const back = (save.talents ?? []).reduce((n, id) => { const r = seen[id] ?? 0; seen[id] = r + 1; return n + (data.talentById[id] ? talentCost(data, id, r) : 0); }, 0);
  save.shards = (save.shards ?? 0) + back; save.talents = [];
  return back;
}

// ---------- 정 붙이기: 도감에서 에센스를 써서 특정 동물이 조금 더 잘 나오게 한다 ----------
export function favorState(save, data, id) {
  const f = data.config.favor, lv = save.favor?.[id] ?? 0;
  if (!f || !data.unitById[id]) return { ok: false, reason: 'unknown', level: lv };
  if (!save.codex.units.includes(id) && save.soulPet !== id) return { ok: false, reason: 'unseen', level: lv };
  if (lv >= f.max) return { ok: false, reason: 'max', level: lv };
  const cost = f.costs[lv];
  if (save.essence < cost) return { ok: false, reason: 'essence', level: lv, cost };
  return { ok: true, level: lv, cost };
}
export function buyFavor(save, data, id) {
  const st = favorState(save, data, id);
  if (!st.ok) return st;
  save.essence -= st.cost; (save.favor ??= {})[id] = st.level + 1;
  return { ...st, level: st.level + 1 };
}

// ---------- 스테이지 사이 상점(주머니 금화) ----------
const SHOP_PRICE = { common: 35, rare: 55, epic: 80 };
/** 떠돌이 상점의 유전자 물약 값(상점 진열과 모으는 곳 안내가 같이 씀) */
export const GENE_POTION_PRICE = 40;
/** 상점 진열: 연전 유물 2 · 먹이 꾸러미 · 불사조 깃털(공짜 부활) · 훈련(덱 동물 레벨 +1). 같은 진열은 새로 고칠 때까지 유지 */
export function shopOffers(save, data, rng = Math.random) {
  if (save.shop?.items?.length) return save.shop;
  const gc = data.config.gauntlet ?? {}, found = save.codex.relics ?? [];
  const pool = data.relicCfg.relics.filter((r) => r.gauntlet && !(save.prep?.relics ?? []).includes(r.id) && (found.includes(r.id) || (!gc.relicHome?.[r.id] && !(gc.relicHard ?? []).includes(r.id) && !(gc.relicTier ?? []).includes(r.id))));
  const relics = [];
  while (relics.length < 2 && pool.length) relics.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  const deck = (save.deck ?? []).filter((id) => data.unitById[id]);
  const trainee = deck.length ? deck[Math.floor(rng() * deck.length)] : data.units[0].id;
  const items = [
    ...relics.map((r) => ({ kind: 'relic', id: r.id, icon: r.icon, name: r.name, desc: r.desc, price: SHOP_PRICE[r.rarity] ?? 30 })),
    { kind: 'food', icon: '🍖', name: '먹이 꾸러미', desc: '다음 스테이지 시작 때 가장 어린 동물이 한 단계 자람', price: 30 },
    { kind: 'feather', icon: '🪶', name: '부활 깃털', desc: '다음 스테이지에서 부활 한 번 공짜', price: 25 },
    { kind: 'gene', icon: '🧪', name: '유전자 물약', desc: '다음 스테이지의 첫 합성 한 번 성공 +20%', price: GENE_POTION_PRICE },
    { kind: 'train', id: trainee, icon: '🏋', name: `${data.unitById[trainee]?.name ?? ''} 훈련`, desc: '이 동물 레벨 +1(출전 단계가 빨리 자람)', price: 40 },
  ];
  save.shop = { items: items.map((x) => ({ ...x, sold: false })) };
  return save.shop;
}
/** 새로 진열 값(2026-11-29: 글자는 5, 실제는 8이라 5~7이면 눌러도 조용히 안 되던 것을 한 곳으로) */
export const SHOP_REROLL_COST = 8;
export function rerollShop(save, data, rng = Math.random) {
  const cost = SHOP_REROLL_COST;
  if ((save.pouch ?? 0) < cost) return { ok: false, reason: 'gold' };
  save.pouch -= cost; save.shop = null; shopOffers(save, data, rng);
  return { ok: true, cost };
}
/** 사기: 산 것은 다음 연전 시작 때 적용(save.prep) — 유물·먹이·깃털은 최대 2개씩 */
export function buyShop(save, data, index) {
  const it = save.shop?.items?.[index];
  if (!it || it.sold) return { ok: false, reason: 'notFound' };
  if ((save.pouch ?? 0) < it.price) return { ok: false, reason: 'gold' };
  const prep = (save.prep ??= { relics: [], food: 0, feathers: 0, gene: 0 });
  if (it.kind === 'relic') { if (prep.relics.length >= 2) return { ok: false, reason: 'full' }; prep.relics.push(it.id); }
  else if (it.kind === 'food') { if (prep.food >= 2) return { ok: false, reason: 'full' }; prep.food += 1; }
  else if (it.kind === 'feather') { if (prep.feathers >= 2) return { ok: false, reason: 'full' }; prep.feathers += 1; }
  else if (it.kind === 'gene') { if ((prep.gene ?? 0) >= 1) return { ok: false, reason: 'full' }; prep.gene = 1; }
  else if (it.kind === 'train') { const cur = levelInfo(save.speciesXp[it.id] ?? 0, data.config); if (cur.need <= 0) return { ok: false, reason: 'full' }; save.speciesXp[it.id] = (save.speciesXp[it.id] ?? 0) + (cur.need - cur.xp); }
  save.pouch -= it.price; it.sold = true;
  return { ok: true, item: it };
}
/** 연전을 시작하면 주머니 금화와 산 물건을 들고 감 */
export function takeOutForRun(save, data = null) {
  // 연전에는 주머니에서 pouchTake(40)까지만 들고 감(남은 건 주머니에 — 상점에서 씀). 금화가 쌓여 난이도가 무너지지 않게
  const take = Math.min(save.pouch ?? 0, data?.config?.gauntlet?.pouchTake ?? 40);
  const out = { pouch: take, prep: save.prep ?? null };
  save.pouch = (save.pouch ?? 0) - take; save.prep = null; save.shop = null;
  return out;
}
