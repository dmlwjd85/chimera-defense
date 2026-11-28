// 배치·역할 구성 보너스(2026-11-29). 순수 계산만: 화면·전투 상태를 건드리지 않고 "누가 어떤 보너스/감소를 받나"만 돌려줌.
//  ① 자리를 잘못 서면(딜러·서포터 앞줄, 브루저 뒷줄) 능력치 감소  ② 한 줄에 역할이 골고루 서면 그 줄 버프
//  ③ 한 역할이 3마리 이상이면 이점(브루저 = 받는 피해↓, 딜러 = 공격력·빠르기↑, 서포터 = 회복·마력 회복↑)
// 수치는 public/data/formation.json. 자리 번호 = 열×3 + 줄 (열 0 = 1열 앞, 줄 0 = 위).

export const colOf = (seat) => Math.floor((seat ?? 1) / 3);
export const laneOf = (seat) => (seat ?? 1) % 3;

/** 싸움 모양(styleOf)을 선생님 말씀의 3역할로: 브루저 · 딜러(근접·원거리) · 서포터 */
export const roleFromStyle = (style) => (style === 'bruiser' ? 'bruiser' : style === 'support' ? 'support' : 'dealer');

const EMPTY = { on: false, byUid: {}, misplaced: [], lanes: [], trios: [], counts: { bruiser: 0, dealer: 0, support: 0 }, heal: 0, mana: 0, lines: [] };
const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/**
 * units: [{ uid, seat, role }]  (role = 'bruiser' | 'dealer' | 'support'; 쉬는(부상) 동물은 빼고 넘김)
 * cfg: formation.json 내용(없으면 꺼짐)
 * 돌려주는 값: byUid[uid] = { dmg, taken, interval, tags } · misplaced[uid] · lanes[줄 번호] · trios[역할] · heal · mana · lines[{ kind, good, text }]
 */
export function formationInfo(units, cfg) {
  if (!cfg || cfg.on === false) return { ...EMPTY, byUid: {}, counts: { ...EMPTY.counts } };
  const names = cfg.roleNames ?? {}, nm = (r) => names[r] ?? r;
  const out = { on: true, byUid: {}, misplaced: [], lanes: [], trios: [], counts: { bruiser: 0, dealer: 0, support: 0 }, heal: 0, mana: 0, lines: [] };
  const seated = units.filter((u) => u && u.seat != null && u.seat >= 0);
  const add = (uid, k, v, tag) => { const e = (out.byUid[uid] ??= { dmg: 0, taken: 0, interval: 0, tags: [] }); e[k] += v; if (tag && !e.tags.includes(tag)) e.tags.push(tag); };
  for (const u of seated) out.counts[u.role] = (out.counts[u.role] ?? 0) + 1;

  // ③ 한 역할 3마리 이상
  const t = cfg.trio;
  if (t) for (const role of ['bruiser', 'dealer', 'support']) {
    const e = t[role];
    if (!e || out.counts[role] < (t.min ?? 3)) continue;
    out.trios.push(role);
    const parts = [];
    if (e.taken) { for (const u of seated) add(u.uid, 'taken', e.taken, 'trio'); parts.push(`받는 피해 ${sgn(e.taken)}%`); }
    if (e.dmg) { for (const u of seated) if (u.role === role) add(u.uid, 'dmg', e.dmg, 'trio'); parts.push(`공격력 ${sgn(e.dmg)}%`); }
    if (e.interval) { for (const u of seated) if (u.role === role) add(u.uid, 'interval', e.interval, 'trio'); parts.push(`빠르기 +${Math.abs(e.interval)}%`); }
    if (e.heal) { out.heal += e.heal; parts.push(`회복 ${sgn(e.heal)}%`); }
    if (e.mana) { out.mana += e.mana; parts.push(`마력 회복 ${sgn(e.mana)}%`); }
    out.lines.push({ kind: 'trio', good: true, role, text: `${nm(role)} ${out.counts[role]}: ${parts.join(' · ')}` });
  }

  // ② 한 줄이 골고루
  const L = cfg.lane;
  if (L) for (let lane = 0; lane < 3; lane++) {
    const here = seated.filter((u) => laneOf(u.seat) === lane);
    if (here.length < (L.minAnimals ?? 3) || new Set(here.map((u) => u.role)).size < (L.minRoles ?? 3)) continue;
    out.lanes.push(lane);
    for (const u of here) { if (L.dmg) add(u.uid, 'dmg', L.dmg, 'lane'); if (L.taken) add(u.uid, 'taken', L.taken, 'lane'); }
    const parts = [];
    if (L.dmg) parts.push(`공격 ${sgn(L.dmg)}%`);
    if (L.taken) parts.push(`받는 피해 ${sgn(L.taken)}%`);
    out.lines.push({ kind: 'lane', good: true, lane, text: `${cfg.laneNames?.[lane] ?? lane + 1} 골고루: ${parts.join(' · ')}` });
  }

  // ① 잘못 선 자리
  const M = cfg.misplace;
  if (M) {
    for (const u of seated) if ((M.bad?.[u.role] ?? []).includes(colOf(u.seat))) {
      out.misplaced.push(u.uid);
      if (M.dmg) add(u.uid, 'dmg', M.dmg, 'misplace');
      if (M.taken) add(u.uid, 'taken', M.taken, 'misplace');
    }
    if (out.misplaced.length) {
      const parts = [];
      if (M.dmg) parts.push(`공격 ${sgn(M.dmg)}%`);
      if (M.taken) parts.push(`받는 피해 ${sgn(M.taken)}%`);
      const roles = [...new Set(seated.filter((u) => out.misplaced.includes(u.uid)).map((u) => u.role))];
      out.lines.push({ kind: 'misplace', good: false, text: `잘못 선 ${out.misplaced.length}마리: ${parts.join(' · ')}`, detail: roles.map((r) => M.why?.[r]).filter(Boolean).join(' · ') });
    }
  }
  return out;
}

/** 한 동물이 잘못 선 이유 한 줄(없으면 null) */
export const misplaceWhy = (cfg, role) => cfg?.misplace?.why?.[role] ?? null;
