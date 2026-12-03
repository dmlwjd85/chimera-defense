// 배치·역할 구성 보너스(2026-11-29). 순수 계산만: 화면·전투 상태를 건드리지 않고 "누가 어떤 보너스/감소를 받나"만 돌려줌.
//  ① 자리를 잘못 서면(딜러·서포터 앞줄, 브루저 뒷줄) 능력치 감소  ② 한 줄에 역할이 골고루 서면 그 줄 버프
//  ③ 한 역할이 3마리 이상이면 이점(브루저 = 받는 피해↓, 딜러 = 공격력·빠르기↑, 서포터 = 회복·마력 회복↑)
// 수치는 public/data/formation.json. 자리 번호 = 열×3 + 줄 (열 0 = 1열 앞, 줄 0 = 위).

export const colOf = (seat) => Math.floor((seat ?? 1) / 3);
export const laneOf = (seat) => (seat ?? 1) % 3;

/** 싸움 모양(styleOf)을 선생님 말씀의 3역할로: 브루저 · 딜러(근접·원거리) · 서포터 */
export const roleFromStyle = (style) => (style === 'bruiser' ? 'bruiser' : style === 'support' ? 'support' : 'dealer');

/** 동물 데이터의 role(bruiser·dealer·technician·buffer)을 3역할로 */
export const roleOfSpecies = (sp) => ({ bruiser: 'bruiser', dealer: 'dealer', technician: 'dealer', buffer: 'support' }[sp?.role] ?? 'dealer');

/**
 * 하이브리드 포지션: 영물(spirit 단계)과 키메라는 두 역할을 겸함. 돌려주는 값 = 역할 목록(1~2개, 첫째 = 지금 싸우는 모양).
 *  - 영물: formation.json hybrid.spirit[종] 의 둘째 역할(첫째와 같으면 그 종의 타고난 역할)
 *  - 키메라: 재료 동물 둘의 역할 중 첫째와 다른 것(둘 다 같으면 레시피 역할) · hybrid.chimera[키메라 id]로 직접 지정 가능
 *  - 그 밖(어린·성장·성체·슬라임)은 한 역할
 * inst = { kind, stage, speciesId, parts }, unitById = 종 id → 동물 데이터, recipeRole = 키메라 레시피 역할(없으면 생략)
 */
export function rolesOf(inst, primary, cfg, unitById, recipeRole = null) {
  const h = cfg?.hybrid;
  if (!h || h.on === false) return [primary];
  const second = (list) => list.find((r) => r && r !== primary) ?? null;
  let two = null;
  if (inst.kind === 'chimera') {
    const forced = h.chimera?.[inst.speciesId];
    two = forced ? second(forced) : second([...(inst.parts ?? []).map((id) => roleOfSpecies(unitById?.[id])), recipeRole && roleOfSpecies({ role: recipeRole })]);
  } else if (inst.kind === 'base' && inst.stage === 'spirit') {
    two = second([h.spirit?.[inst.speciesId], roleOfSpecies(unitById?.[inst.speciesId])]);
  }
  return two ? [primary, two] : [primary];
}

const EMPTY = { on: false, roles: {}, byUid: {}, misplaced: [], vanguard: [], brace: [], lanes: [], trios: [], counts: { bruiser: 0, dealer: 0, support: 0 }, heal: 0, mana: 0, lines: [] };
const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/**
 * units: [{ uid, seat, role, roles? }]  (role = 'bruiser' | 'dealer' | 'support'; roles = 하이브리드면 두 역할 — 아래 모든 셈에 두 역할 다 쳐 줌; 쉬는(부상) 동물은 빼고 넘김)
 * cfg: formation.json 내용(없으면 꺼짐)
 * 돌려주는 값: byUid[uid] = { dmg, taken, interval, tags } · misplaced[uid] · lanes[줄 번호] · trios[역할] · heal · mana · lines[{ kind, good, text }]
 */
export function formationInfo(units, cfg) {
  if (!cfg || cfg.on === false) return { ...EMPTY, byUid: {}, counts: { ...EMPTY.counts } };
  const names = cfg.roleNames ?? {}, nm = (r) => names[r] ?? r;
  const out = { on: true, roles: {}, byUid: {}, misplaced: [], lanes: [], trios: [], counts: { bruiser: 0, dealer: 0, support: 0 }, heal: 0, mana: 0, lines: [] };
  const seated = units.filter((u) => u && u.seat != null && u.seat >= 0);
  const add = (uid, k, v, tag) => { const e = (out.byUid[uid] ??= { dmg: 0, taken: 0, interval: 0, tags: [] }); e[k] += v; if (tag && !e.tags.includes(tag)) e.tags.push(tag); };
  const rolesIn = (u) => (u.roles?.length ? u.roles : [u.role]);
  const has = (u, r) => rolesIn(u).includes(r);
  for (const u of seated) { for (const r of rolesIn(u)) out.counts[r] = (out.counts[r] ?? 0) + 1; if (rolesIn(u).length > 1) out.roles[u.uid] = rolesIn(u); }

  // ③ 한 역할 3마리 이상
  const t = cfg.trio;
  if (t) for (const role of ['bruiser', 'dealer', 'support']) {
    const e = t[role];
    if (!e || out.counts[role] < (t.min ?? 3)) continue;
    out.trios.push(role);
    const parts = [];
    if (e.taken) { for (const u of seated) if (has(u, role)) add(u.uid, 'taken', e.taken, 'trio'); parts.push(`받는 피해 ${sgn(e.taken)}%`); }   // 그 역할을 가진 동물만(브루저 3이면 브루저만, 하이브리드 포함)
    if (e.dmg) { for (const u of seated) if (has(u, role)) add(u.uid, 'dmg', e.dmg, 'trio'); parts.push(`공격력 ${sgn(e.dmg)}%`); }
    if (e.interval) { for (const u of seated) if (has(u, role)) add(u.uid, 'interval', e.interval, 'trio'); parts.push(`빠르기 +${Math.abs(e.interval)}%`); }
    if (e.heal) { out.heal += e.heal; parts.push(`회복 ${sgn(e.heal)}%`); }
    if (e.mana) { out.mana += e.mana; parts.push(`마력 회복 ${sgn(e.mana)}%`); }
    out.lines.push({ kind: 'trio', good: true, role, text: `${nm(role)} ${out.counts[role]}: ${parts.join(' · ')}` });
  }

  // ② 한 줄이 골고루
  const L = cfg.lane;
  if (L) for (let lane = 0; lane < 3; lane++) {
    const here = seated.filter((u) => laneOf(u.seat) === lane);
    if (here.length < (L.minAnimals ?? 3) || new Set(here.flatMap(rolesIn)).size < (L.minRoles ?? 3)) continue;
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
    for (const u of seated) if (!u.vanguard && rolesIn(u).every((r) => (M.bad?.[r] ?? []).includes(colOf(u.seat)))) {   // 하이브리드는 두 역할 중 하나라도 맞는 자리면 감소 없음 · 선봉(1열 근접 딜러, 2026-12-04)은 노림수라 감소 없음
      out.misplaced.push(u.uid);
      if (M.dmg) add(u.uid, 'dmg', M.dmg, 'misplace');
      if (M.taken) add(u.uid, 'taken', M.taken, 'misplace');
    }
    if (out.misplaced.length) {
      const parts = [];
      if (M.dmg) parts.push(`공격 ${sgn(M.dmg)}%`);
      if (M.taken) parts.push(`받는 피해 ${sgn(M.taken)}%`);
      const roles = [...new Set(seated.filter((u) => out.misplaced.includes(u.uid)).map((u) => rolesIn(u)[0]))];
      out.lines.push({ kind: 'misplace', good: false, text: `잘못 선 ${out.misplaced.length}마리: ${parts.join(' · ')}`, detail: roles.map((r) => M.why?.[r]).filter(Boolean).join(' · ') });
    }
  }
  // ④ 노림수 자리(2026-12-04): 선봉(1열 근접 딜러) · 받침(1열 브루저 바로 뒤 2열 브루저) — 덤과 값은 전투 규칙(gauntlet.js)에서, 여기선 알림만
  out.vanguard = seated.filter((u) => u.vanguard).map((u) => u.uid);
  out.brace = seated.filter((u) => u.brace).map((u) => u.uid);
  const T = cfg.tricks ?? {};
  if (out.vanguard.length && T.vanguard) out.lines.push({ kind: 'vanguard', good: true, text: T.vanguard.replace('{n}', out.vanguard.length) });
  if (out.brace.length && T.brace) out.lines.push({ kind: 'brace', good: true, text: T.brace.replace('{n}', out.brace.length) });
  return out;
}

/** 한 동물이 잘못 선 이유 한 줄(없으면 null) */
export const misplaceWhy = (cfg, role) => cfg?.misplace?.why?.[role] ?? null;
