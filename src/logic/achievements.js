// 업적 100개(2026-12-09 사용자 "업적 100개로 늘리고 안내까지"): 정의는 public/data/achievements.json.
// 업적마다 metric(무엇을 세는지)과 target(몇까지)이 있고, 지금 값은 저장(save)에서 바로 셈 → 안내 화면에 진행 막대로 보임.
// flag 업적(첫 소환·첫 영물·무결점 보스·레시피 7개)은 판 중에 직접 줌(meta.settleRun).
import { levelInfo, totalStars } from './meta.js';
import { gardenOf } from './garden.js';

const len = (a) => (Array.isArray(a) ? a.length : 0);

/** 이미 해 둔 일로 미루어 본 누적 기록의 바닥값(2026-12-13 "이미 달성한 업적은 한 걸로"): 누적 기록(save.stats)은 2026-12-09부터 세기 시작해서,
 *  그 전에 깬 스테이지·난이도·무제한 층·모은 정수는 저장의 다른 자리(스테이지 기록·도감·재능)에서 거꾸로 셈. 다시 하기 어려운 것을 또 시키지 않음 */
export function statFloor(save, data) {
  const recs = save.stages ?? {}, g = data.config?.gauntlet ?? {};
  let clears = 0, wins = 0;
  for (const st of data.stages ?? []) {
    const r = recs[st.id]; if (!r) continue;
    const n = ['cleared', 'hard', 'hardcore', 'god'].filter((t) => r[t]).length;   // 난이도마다 한 번은 깼음
    clears += n; wins += n * (g.encountersBy?.[st.id] ?? g.encounters ?? 12);
  }
  const endless = save.endless?.best ?? 0;
  // 정수: 지금 가진 것 + 해금에 쓴 것(config.unlocks의 costs)
  const spent = Object.entries(save.unlocks ?? {}).reduce((a, [k, lv]) => a + (data.config?.unlocks?.[k]?.costs ?? []).slice(0, +lv || 0).reduce((x, y) => x + (+y || 0), 0), 0);
  const flawlessFlag = (save.achievements ?? []).includes('flawlessBoss') ? 1 : 0;
  return {
    runs: clears + (endless > 0 ? 1 : 0),
    encWins: wins + endless,
    bosses: clears,
    flawless: flawlessFlag,
    essence: Math.max(0, save.essence ?? 0) + (Number.isFinite(spent) ? spent : 0),
    daily: save.dailyStreak?.n ?? 0,
  };
}

/** 업적 하나의 지금 값(이미 받은 flag 업적은 1) */
export function achValue(save, data, a) {
  const c = save.codex ?? {}, st0 = save.stats ?? {}, recs = save.stages ?? {};
  const m = a.metric ?? '';
  if (m === 'flag') return (save.achievements ?? []).includes(a.id) || flagDone(save, data, a.id) ? 1 : 0;
  const fl = statFloor(save, data), st = { ...st0 };
  for (const k of Object.keys(fl)) st[k] = Math.max(st0[k] ?? 0, fl[k]);
  if (m.startsWith('clear:')) return recs[m.slice(6)]?.cleared ? 1 : 0;
  if (m.startsWith('tier:')) { const t = m.slice(5); return Object.values(recs).filter((r) => r?.[t]).length; }
  const g = () => gardenOf(save);
  switch (m) {
    case 'runs': return st.runs ?? 0;
    case 'encWins': return st.encWins ?? 0;
    case 'bosses': return st.bosses ?? 0;
    case 'flawless': return st.flawless ?? 0;
    case 'essence': return st.essence ?? 0;
    case 'daily': return st.daily ?? 0;
    case 'streak': return Math.max(st.bestStreak ?? 0, save.dailyStreak?.n ?? 0);
    case 'endless': return save.endless?.best ?? 0;
    case 'stars': return totalStars(save);
    case 'species': return len(c.units);
    case 'recipes': return len(c.recipes);
    case 'spirits': { const s = new Set(c.spirits ?? []); for (const u of data.units ?? []) if (levelInfo(save.speciesXp?.[u.id] ?? 0, data.config).level >= 10) s.add(u.id); return s.size; }
    case 'enemies': return len(c.enemies);
    case 'relics': return len(c.relics);
    case 'legends': return len(c.legends);
    case 'miracles': return len(c.miracles);
    case 'bonds': return new Set(c.bonds ?? []).size;
    case 'flops': return len(c.failedPairs);
    case 'talents': return len(save.talents);
    case 'lv10': return (data.units ?? []).filter((u) => levelInfo(save.speciesXp?.[u.id] ?? 0, data.config).level >= 10).length;
    case 'gAnimals': return len(g().animals);
    case 'gProps': return len(g().props) + Object.values(g().layouts ?? {}).reduce((n, l) => n + len(l), 0);
    case 'gPages': return g().pages ?? 1;
    case 'gThemes': return len(g().owned?.themes);
    case 'gSeasons': return len(g().owned?.seasons);
    case 'gPets': return st.pets ?? 0;
    default: return 0;
  }
}

/** 판 중에만 주던 업적(첫 소환·첫 영물·레시피 다 모으기)을 이미 해 둔 흔적으로 알아봄. 무결점 보스는 흔적이 없어 그대로 */
export function flagDone(save, data, id) {
  const c = save.codex ?? {};
  if (id === 'firstSummon') return (save.stats?.runs ?? 0) > 0 || Object.keys(save.stages ?? {}).length > 0 || (save.endless?.best ?? 0) > 0;   // 한 판이라도 했으면 소환은 했음(시작부터 불러야 함)
  if (id === 'firstSpirit') return len(c.spirits) > 0;
  if (id === 'allRecipes') { const need = (data.recipes ?? []).filter((r) => r.parts.every((p) => data.unitById?.[p])).map((r) => r.id); return need.length > 0 && need.every((r) => (c.recipes ?? []).includes(r)); }
  return false;
}

/** 업적 목록 + 지금 값·받았는지(안내 화면용) */
export function achList(save, data) {
  const got = new Set(save.achievements ?? []);
  return (data.achievements?.list ?? []).map((a) => {
    const v = achValue(save, data, a), t = a.target ?? 1;
    return { ...a, value: Math.min(v, t), target: t, done: got.has(a.id) || v >= t };
  });
}

/** 새로 채운 업적을 저장에 적고 그 업적들을 돌려줌 */
export function checkAchievements(save, data) {
  save.achievements ??= [];
  const out = [];
  for (const a of data.achievements?.list ?? []) {
    if (save.achievements.includes(a.id)) continue;
    if (a.metric === 'flag' && !flagDone(save, data, a.id)) continue;   // 판 중에 주는 업적도 이미 한 흔적이 있으면 줌
    if (achValue(save, data, a) >= (a.target ?? 1)) { save.achievements.push(a.id); out.push(a); }
  }
  return out;
}

export const achName = (data, id) => data.achievements?.list?.find((a) => a.id === id)?.name ?? id;
/** 판 하나의 결과를 누적 기록(save.stats)에 더함 */
export function addRunStats(save, state, essence) {
  const st = (save.stats ??= {});
  st.runs = (st.runs ?? 0) + 1;
  st.encWins = (st.encWins ?? 0) + (state.wins ?? 0);
  if (state.bossKilled) st.bosses = (st.bosses ?? 0) + 1;
  if (state.result === 'clear' && state.bossKilled && state.life >= (state.maxLife ?? 0)) st.flawless = (st.flawless ?? 0) + 1;
  st.essence = (st.essence ?? 0) + Math.max(0, essence ?? 0);
  if (state.special === 'daily' && state.result === 'clear') st.daily = (st.daily ?? 0) + 1;
  st.bestStreak = Math.max(st.bestStreak ?? 0, save.dailyStreak?.n ?? 0);
}
