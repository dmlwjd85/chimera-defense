// 업적 100개(2026-12-09 사용자 "업적 100개로 늘리고 안내까지"): 정의는 public/data/achievements.json.
// 업적마다 metric(무엇을 세는지)과 target(몇까지)이 있고, 지금 값은 저장(save)에서 바로 셈 → 안내 화면에 진행 막대로 보임.
// flag 업적(첫 소환·첫 영물·무결점 보스·레시피 7개)은 판 중에 직접 줌(meta.settleRun).
import { levelInfo, totalStars } from './meta.js';
import { gardenOf } from './garden.js';

const len = (a) => (Array.isArray(a) ? a.length : 0);

/** 업적 하나의 지금 값(이미 받은 flag 업적은 1) */
export function achValue(save, data, a) {
  const c = save.codex ?? {}, st = save.stats ?? {}, recs = save.stages ?? {};
  const m = a.metric ?? '';
  if (m === 'flag') return (save.achievements ?? []).includes(a.id) ? 1 : 0;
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
    case 'bonds': return len(c.bonds);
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
    if (a.metric === 'flag' || save.achievements.includes(a.id)) continue;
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
