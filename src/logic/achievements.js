// 업적(2026-12-09 사용자 "업적로 늘리고 안내까지"): 정의는 public/data/achievements.json.
// 업적마다 metric(무엇을 세는지)과 target(몇까지)이 있고, 지금 값은 저장(save)에서 바로 셈 → 안내 화면에 진행 막대로 보임.
// flag 업적(첫 소환·첫 영물·무결점 보스)은 판 중에 직접 줌(meta.settleRun).
import { boughtTotal } from './playPacks.js';
import { levelInfo, totalStars } from './meta.js';
import { gardenOf } from './garden.js';

export function starterRecipes(data) {
  const pool = new Set(data.config.roster?.starter ?? []);
  return data.recipes.filter(r => r.parts.every(id => pool.has(id)));
}

// 잃은 생명을 회복한 판과 생명 유물을 주운 판도 올바르게 구분한다.
export function flawlessBoss(state) {
  return state.result === 'clear' && !!state.bossKilled &&
    (state.mode === 'gauntlet' && Number.isInteger(state.losses)
      ? state.losses === 0
      : state.maxLife > 0 && state.life >= state.maxLife);
}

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
    essence: Math.max(0, (save.essence ?? 0) + (Number.isFinite(spent) ? spent : 0) - boughtTotal(save, 'essence')),   // 돈으로 산 것은 '모은 에센스'가 아님
    daily: save.dailyStreak?.n ?? 0,
  };
}

/** 업적 하나의 지금 값(이미 받은 flag 업적은 1) */
export function achValue(save, data, a, floor) {
  const c = save.codex ?? {}, st0 = save.stats ?? {}, recs = save.stages ?? {};
  const m = a.metric ?? '';
  if (m === 'flag') return (save.achievements ?? []).includes(a.id) || flagDone(save, data, a.id) ? 1 : 0;
  const fl = floor ?? statFloor(save, data), st = { ...st0 };
  for (const k of Object.keys(fl)) st[k] = Math.max(st0[k] ?? 0, fl[k]);
  if (m.startsWith('clear:')) return recs[m.slice(6)]?.cleared ? 1 : 0;
  if (m.startsWith('tier:')) { const t = m.slice(5); return data.stages.filter(x => recs[x.id]?.[t]).length; }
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
    case 'starterRecipes': return starterRecipes(data).filter(r => c.recipes?.includes(r.id)).length;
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

/** 판 중에 주던 업적을 이미 남은 기록으로 복구한다. */
export function flagDone(save, data, id) {
  const c = save.codex ?? {};
  if (id === 'firstSummon') return (save.stats?.runs ?? 0) > 0 || Object.keys(save.stages ?? {}).length > 0 || (save.endless?.best ?? 0) > 0;   // 한 판이라도 했으면 소환은 했음(시작부터 불러야 함)
  if (id === 'firstSpirit') return len(c.spirits) > 0;
  if (id === 'flawlessBoss') return (save.stats?.flawless ?? 0) > 0;
  if (id === 'allRecipes') { const need = starterRecipes(data); return need.length > 0 && need.every(r => c.recipes?.includes(r.id)); }
  return false;
}

/** 업적 목록 + 지금 값·받았는지(안내 화면용) */
export function achList(save, data) {
  const got = new Set(save.achievements ?? []), floor = statFloor(save, data);
  return (data.achievements?.list ?? []).map((a) => {
    const v = achValue(save, data, a, floor), t = a.target ?? 1;
    return { ...a, value: got.has(a.id) ? t : Math.min(v, t), target: t, done: got.has(a.id) || v >= t };
  });
}

/** 새로 채운 업적을 저장에 적고 그 업적들을 돌려줌 */
export function checkAchievements(save, data) {
  save.achievements ??= [];
  const out = [], floor = statFloor(save, data);
  for (const a of data.achievements?.list ?? []) {
    if (save.achievements.includes(a.id)) continue;
    if (a.metric === 'flag' && !flagDone(save, data, a.id)) continue;   // 판 중에 주는 업적도 이미 한 흔적이 있으면 줌
    if (achValue(save, data, a, floor) >= (a.target ?? 1)) { save.achievements.push(a.id); out.push(a); }
  }
  return out;
}

export const achName = (data, id) => data.achievements?.list?.find((a) => a.id === id)?.name ?? id;
/** 판 하나의 결과를 누적 기록(save.stats)에 더함 */
export function addRunStats(save, state, essence) {
  const st = (save.stats ??= {});
  st.runs = (st.runs ?? 0) + 1;
  st.encWins = (st.encWins ?? 0) + (state.wins ?? 0);
  if (state.bossKilled) st.bosses = (st.bosses ?? 0) + (state.bossCount || 1);
  if (flawlessBoss(state)) st.flawless = (st.flawless ?? 0) + 1;
  st.essence = (st.essence ?? 0) + Math.max(0, essence ?? 0);
  if (state.special === 'daily' && state.result === 'clear') st.daily = (st.daily ?? 0) + 1;
  st.bestStreak = Math.max(st.bestStreak ?? 0, save.dailyStreak?.n ?? 0);
}

// 선택한 업적이 끝나면 다음 업적으로 자동 전환한다. 초반에는 첫 교전과 합성을 먼저 안내한다.
export function journeyGoal(save, data, list = achList(save, data)) {
  const left = list.filter(a => !a.done);
  const priority = [save.trackedAchievement, 'firstRun', 'firstChimera'];
  for (const id of priority) {
    const found = left.find(a => a.id === id);
    if (found) return found;
  }
  return left.sort((a, b) => b.value / b.target - a.value / a.target)[0];
}

export function goalGuide(save, data, goal) {
  if (!goal) return { label: '테마 고르기', scene: 'SoulStore', tip: '업적을 모두 달성했어요. 모은 영혼석으로 화면을 꾸며 보세요.' };
  const m = goal.metric;
  const challenges = goal.group === 'challenge' || ['flops','miracles'].includes(m);
  const map = tip => ({ label: challenges ? '도전 메뉴 열기' : '지도로 가기', scene: 'StageSelect', challenges, tip });
  if (goal.group === 'garden') return { label: '무릉도원 열기', scene: 'Garden',
    tip: m === 'gPets' ? '한 종의 오늘 횟수를 다 썼다면 다른 종을 쓰다듬어 보세요.' : goal.desc };
  if (m === 'talents') return { label: '별자리 나무', scene: 'Talent', tip: goal.desc };
  if (m === 'starterRecipes') {
    const pair = starterRecipes(data).find(r => !save.codex?.recipes?.includes(r.id));
    if (pair) return map(pair.parts.map(id => data.unitById[id].name).join(' + ') + '  ·  두 동물을 성체까지 키운 뒤 합쳐 보세요.');
  }
  if (m === 'legends') {
    const keys = Object.keys(data.config.genes?.legends ?? {}).filter(k => !save.codex?.legends?.includes(k));
    const pieces = k => save.legendShards?.[k] ?? 0;
    const next = keys.sort((a,b) => pieces(b) - pieces(a))[0];
    if (next) return map(next.split('+').map(id => data.unitById[id].name).join(' + ') +
      '  ·  두 성체를 함께 보유하면 판마다 조각 1개  (' + pieces(next) + '/' + data.config.genes.legendPieces + ')');
  }
  if (m === 'miracles') return map('무제한에서 분류가 다른 성체를 합쳐 보세요. 첫 합성 보장과 연성석은 제외돼요.');
  if (m === 'flops') return map('무제한에서 서로 다른 짝으로 합성을 시도하세요. 실패한 짝도 도감에 남아요.');
  if (m === 'endless') return map('떠돌이 상점에서 먹이를 준비하고 무제한에 도전하세요. 성체 둘을 합치면 초반이 수월해요.');
  if (goal.id === 'firstChimera') return map('정비 때 먹이로 두 동물을 어른으로 키우세요. 첫 교전을 마치면 첫 키메라는 성공해요.');
  return map(goal.desc);
}
