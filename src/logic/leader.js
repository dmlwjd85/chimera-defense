// 리더 스킬(2026-12-17 사용자 "내 덱에서 리더를 고르면 동물마다 특수한 리더 스킬을 넣어줘 … 원래는 애착펫 … 그걸 발전시키자").
// 소울펫(👑)이 곧 리더. 리더로 세운 동물마다 '팀 전체'에 듣는 스킬이 그 판(연전) 내내 켜져서, 누구를 리더로 세우느냐에 따라 덱 짜는 법이 달라진다.
// 스킬은 유물과 같은 형식(효과 줄 fx + 경제 값 eco, config.leader.skills)이라 ownedRelics에 한 칸으로 끼어 기존 계산을 그대로 탄다.
// 정(♥)을 붙일수록 수치가 커진다(단계당 favorPct%). 마릿수·횟수 같은 값(config.leader.flat)은 그대로.
// 덱 대결은 두 사람이 같은 조건이라 리더 스킬이 없다. 리더 본인이 세지는 옛 규칙(처치 기세·정 보너스, soul.js)은 그대로 둔다.

export const leaderCfg = (data) => data?.config?.leader ?? null;
export const leaderDef = (data, id) => leaderCfg(data)?.skills?.[id] ?? null;

const favorOf = (data, favor) => Math.max(0, Math.min(data?.config?.favor?.max ?? 5, Math.floor(+favor || 0)));
/** 정 단계에 따른 배수(♥0 = 1배) */
export const leaderScale = (data, favor = 0) => 1 + (leaderCfg(data)?.favorPct ?? 0) * favorOf(data, favor) / 100;
// 작은 값(기절 0.4초 같은 것)은 소수 한 자리, 나머지는 정수로
const grow = (v, k) => (Math.abs(v) < 3 ? Math.round(v * k * 10) / 10 : Math.round(v * k));

// 설명 글의 {fx.0.dmg} · {eco.goldWin} 자리를 지금 수치(부호 없이)로 바꿈 → 화면 글과 실제 효과가 어긋나지 않음
const fill = (text, sk) => String(text ?? '').replace(/\{(fx|eco)\.([^}]+)\}/g, (all, kind, path) => {
  const [a, b] = path.split('.');
  const v = kind === 'eco' ? sk.eco[a] : sk.fx[+a]?.[b];
  return typeof v === 'number' ? String(Math.abs(v)) : all;
});

/** 그 동물이 리더일 때의 스킬(정 단계 반영): { id, leader, favor, name, icon, kind, desc, tip, fx, eco }. 없으면 null */
export function leaderSkill(data, id, favor = 0) {
  const def = leaderDef(data, id);
  if (!def) return null;
  const flat = new Set(leaderCfg(data).flat ?? []), k = leaderScale(data, favor);
  const num = (key, v) => (typeof v === 'number' && !flat.has(key) ? grow(v, k) : v);
  const sk = {
    id: 'leader:' + id, leader: id, favor: favorOf(data, favor),
    name: def.name, icon: def.icon ?? '👑', kind: def.kind ?? '', tip: def.tip ?? '',
    // 대가 줄(cost: true · 예: 호랑이 '출전 +1 대신 체력 −%')은 정이 올라도 그대로(정을 붙였더니 손해가 커지면 이상함)
    fx: (def.fx ?? []).map((line) => Object.fromEntries(Object.entries(line).map(([key, v]) => [key, line.cost ? v : num(key, v)]))),
    eco: Object.fromEntries(Object.entries(def.eco ?? {}).map(([key, v]) => [key, num(key, v)])),
  };
  sk.desc = fill(def.desc, sk);
  return sk;
}

const CACHE = new WeakMap();   // state.soul(판마다 하나) → 계산해 둔 스킬
/** 이 판에 켜진 리더 스킬. 연전에서만(덱 대결·옛 길 디펜스 제외), 리더를 안 정했으면 null */
export function leaderOf(state, data) {
  const s = state?.soul;
  if (!s || state.mode !== 'gauntlet' || state.duel || !leaderCfg(data)) return null;
  const hit = CACHE.get(s);
  if (hit && hit.data === data && hit.id === s.id && hit.favor === (s.favor ?? 0)) return hit.sk;
  const sk = leaderSkill(data, s.id, s.favor ?? 0);
  CACHE.set(s, { data, id: s.id, favor: s.favor ?? 0, sk });
  return sk;
}

/** 판을 시작할 때 잠깐 뜨는 한 줄: "👑 리더 여우 · 여우불 지휘 (위쪽 👑를 누르면 설명)". 효과 글까지 넣으면 길어서 뜬 동안 못 읽음 → 설명은 위쪽 띠의 👑 */
export const leaderLine = (data, sk) => (sk ? `👑 리더 ${data.unitById?.[sk.leader]?.name ?? ''} · ${sk.name} (위쪽 👑를 누르면 설명)` : '');

/**
 * 덱 짤 때 길잡이: 이 리더 스킬의 효과 줄을 받는 덱 동물 수.
 * 역할·사거리·비행처럼 종만 보고 아는 조건만 셈. 자리(앞줄)·짝·키메라처럼 판 안에서 정해지는 조건이나 팀 전체 효과뿐이면 null.
 */
export function leaderDeckFit(data, id, deckIds = []) {
  const def = leaderDef(data, id);
  const lines = (def?.fx ?? []).filter((l) => l.who && ['role', 'melee', 'flyer'].some((k) => l.who[k] !== undefined) && !['col', 'pair', 'kind', 'stage'].some((k) => l.who[k] !== undefined));
  if (!lines.length) return null;
  const ok = (u, who) => (!who.role || u.role === who.role) && (who.melee === undefined || (u.range <= 1) === who.melee) && (who.flyer === undefined || !!u.flyer === who.flyer);
  const units = deckIds.map((x) => data.unitById?.[x]).filter(Boolean);
  return { n: units.filter((u) => lines.some((l) => ok(u, l.who))).length, of: units.length };
}
