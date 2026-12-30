// 영물·키메라 스킬셋(2026-12-30 "롤처럼 영물이나 키메라마다 스킬셋을 다르게. 등급에 따라 해금되는 스킬의 갯수, 종류나 등급도 다르게. 키메라는 하이브리드. 영물끼리 합성한 진키메라 등급").
//  - 한 벌: P 패시브 · Q W E 스킬 1·2·3 · R 필살기(ultimates.json). 종마다 다름(public/data/kits.json species)
//  - 등급: 칸이 열리는 수와 스킬 등급(Ⅰ Ⅱ Ⅲ)이 다름(unlock). Ⅲ이면 plus 효과가 붙음
//  - 키메라: 칸마다 두 부모 가운데 누구 것을 쓸지 고름(u.mix, 정비 때 바꿈). 기본은 1 앞 부모 · 2 뒤 부모 · 3 앞 부모
//  - 진키메라(6등급): 두 부모의 Q·W를 모두 쓰고, E 둘은 '합체기'(X)로 한꺼번에
//  - 쓰는 때: 센 공격 차례(beat.js의 강타·스킬 자리)에 다 식은 스킬이 있으면 그것을, 없으면 예전처럼 강타·속성 스킬
//      한타 전장에서 대치 중에는 스킬 1로 견제만 하고, 돌격하면 첫 공격이 바로 스킬(hanta.js rush) — 아껴 둔 스킬 3·합체기부터 쏟아짐
//  덱 대결은 두 쪽이 같은 규칙이어야 해서 빠짐(상대 동행은 적으로 바뀌어 스킬셋을 못 씀). 순수 규칙만 — 그림은 src/scenes/kitFx.js
import { TRUE_GRADE } from './spiritGrade.js';

export const SLOTS = ['Q', 'W', 'E'];
export const SLOT_LABEL = { P: '패시브', Q: '스킬 1', W: '스킬 2', E: '스킬 3', X: '합체기', R: '필살기' };
export const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'];
export const kitCfg = (data) => (data?.kits && data.kits.on !== false ? data.kits : null);
const MIX = { Q: 0, W: 1, E: 0 };
/** 스킬셋을 가진 동물인가(영물·키메라) */
export const hasKit = (u) => !!u && ((u.kind === 'base' && u.stage === 'spirit') || (u.kind === 'chimera' && u.parts?.length === 2));
const gradeOf = (u) => Math.max(1, Math.round(+(u.stats?.grade ?? u.grade) || 1));
/** 이 등급에서 열린 칸 { P, PP, Q, W, E, X, R: 스킬 등급, both } */
export function unlockOf(data, kind, grade) {
  const T = kitCfg(data)?.unlock?.[kind === 'chimera' ? 'chimera' : 'spirit']; if (!T) return null;
  return T[Math.max(0, Math.min(T.length - 1, grade - 1))];
}
/** 이 칸(또는 칸의 등급)이 처음 열리는 등급. 없으면 null */
export function unlockGrade(data, kind, slot, rank = 1) {
  const T = kitCfg(data)?.unlock?.[kind === 'chimera' ? 'chimera' : 'spirit'] ?? [], i = T.findIndex((r) => (r[slot] ?? 0) >= rank); return i < 0 ? null : i + 1;
}
/** 키메라가 고른 부모(칸마다 0·1) */
export const mixOf = (u) => ({ ...MIX, ...(u?.mix ?? {}) });
/** 칸의 부모를 바꿈. 돌려주는 값 = 새로 고른 부모 id(바꿀 수 없으면 null) */
export function swapMix(u, slot) {
  if (u?.kind !== 'chimera' || !(slot in MIX) || gradeOf(u) >= TRUE_GRADE) return null;
  const m = mixOf(u); m[slot] = 1 - m[slot]; u.mix = m; u.kitCache = null; return u.parts[m[slot]];
}
/** 두 부모 짝마다 다른 합체기 이름(kits.json fuseNames). 예전에는 '합체기 · 스킬 + 스킬'로 길어서 전투 화면에 놓을 자리가 없어 늘 숨었음(2026-12-30) */
export const fuseName = (K, parts) => K?.fuseNames?.[[...(parts ?? [])].sort().join('+')] ?? '합체기';
/**
 * 지금 쓰는 한 벌. { grade, un, active: [{ key, slot, sp, rank, def, fuse? }], passive: [{ sp, rank, def }], ult: 필살기 등급, both } 또는 null
 */
export function kitOf(u, data) {
  const K = kitCfg(data); if (!K || !hasKit(u)) return null;
  const g = gradeOf(u), sig = `${u.kind}|${u.speciesId}|${g}|${u.mix ? SLOTS.map((s) => mixOf(u)[s]).join('') : ''}`; if (u.kitCache?.sig === sig) return u.kitCache.kit;
  const un = unlockOf(data, u.kind, g), P = u.kind === 'chimera' ? u.parts : [u.speciesId], S = K.species; let kit = null;
  if (un && P.every((id) => S[id])) {
    const active = [], one = (slot, sp, rank) => active.push({ key: slot + ':' + sp, slot, sp, rank, def: S[sp][slot] }), m = mixOf(u);
    for (const s of SLOTS) if (un[s]) { if (un.both) for (const sp of P) one(s, sp, un[s]); else one(s, P.length > 1 ? P[m[s]] : P[0], un[s]); }
    if (un.X) active.push({ key: 'X', slot: 'X', sp: P[0], rank: un.X, def: { name: fuseName(K, P), icon: S[P[0]].E.icon }, fuse: P.map((sp) => ({ key: 'E:' + sp, slot: 'E', sp, rank: un.X, def: S[sp].E })) });
    const passive = []; if (un.P) passive.push({ sp: P[0], rank: un.P, def: S[P[0]].P }); if (P[1] && un.PP) passive.push({ sp: P[1], rank: un.P, def: S[P[1]].P });
    kit = { grade: g, un, active, passive, ult: un.R ?? 1, both: !!un.both };
  }
  Object.defineProperty(u, 'kitCache', { value: { sig, kit }, writable: true, configurable: true, enumerable: false });
  return kit;
}
/** 싸움에서 쓰는 한 벌: 덱 대결은 null */
export const fightKit = (state, data, u) => (state?.duel ? null : kitOf(u, data));

// ── 싸움 ──
const powK = (K, kind) => K.pow * (kind === 'chimera' ? K.chimeraPow ?? 1 : 1);
const amt = (K, rank) => K.rank[rank - 1] ?? 1, sup = (K, rank) => K.support[rank - 1] ?? 1, pas = (K, rank) => K.passive[rank - 1] ?? 1;
/** 이번 센 차례에 쓸 스킬(없으면 null). part = 하이브리드의 이번 차례 부모(있으면 그 부모 것부터). hurt = 아픈 친구가 있나. 대치 중에는 견제(스킬 1)와 회복만 */
export function pickKit(state, u, kit, { part = null, hurt = false } = {}) {
  const calm = state.hanta?.beat === 'face', ready = kit.active.filter((s) => (u.kitCd?.[s.key] ?? 0) <= state.time && (s.def.need !== 'hurt' || hurt) && (!calm || s.slot === 'Q' || s.def.need === 'hurt')); if (!ready.length) return null;
  const mine = part ? ready.filter((s) => s.sp === part || s.fuse) : ready, pool = mine.length ? mine : ready, ago = (s) => u.kitAt?.[s.key] ?? -99 - ({ X: 4, E: 3, W: 2, Q: 1 }[s.slot] ?? 0);
  return pool.reduce((a, b) => (ago(b) < ago(a) ? b : a));      // 가장 오래 안 쓴 것. 처음에는 큰 스킬부터
}
/** 쓴 다음 식히기. 동행은 더 드물게 */
export function restKit(state, data, u, s) { const K = kitCfg(data); (u.kitCd ??= {})[s.key] = state.time + (K.cd[s.slot] ?? 8) * (u.companion ? data.config.companion?.skillEvery ?? 1 : 1); (u.kitAt ??= {})[s.key] = state.time; u.kitN = (u.kitN ?? 0) + 1; }

/** 패시브의 공격 덤(배수). 평타부터 필살기까지 모든 한 방에 */
export function kitPower(state, data, u, t, kit, H) {
  const K = kitCfg(data); let k = 1;
  for (const { def: d, rank } of kit?.passive ?? []) {
    const a = (d.a ?? 0) * pas(K, rank) / 100;
    if (d.type === 'execute' && t.hp / t.maxHp < d.below) k *= 1 + a;
    if (d.type === 'vsMark' && (t.markLeft ?? 0) > 0) k *= 1 + a;
    if (d.type === 'vsPoison' && (t.poisonLeft ?? 0) > 0) k *= 1 + a;
    if (d.type === 'stack') k *= 1 + a * Math.min(d.max, u.kitStack ?? 0);
    if (d.type === 'every') { u.kitHit = (u.kitHit ?? 0) + 1; if (u.kitHit % d.n === 0) k *= 1 + a; }
    if (d.type === 'loyal' && H.fighters(state).some((x) => x !== u && x.hp / x.maxHp < d.below)) k *= 1 + a;
  }
  return k;
}
/** 패시브의 몸 덤(받는 피해·피하기·회복): 임시 효과 한 줄로 두고 값이 바뀔 때만 다시 셈 */
export function kitTick(state, data, u, kit, H) {
  if (!kit?.passive.length || (u.kitNext ?? 0) > state.time) return; u.kitNext = state.time + 0.5;
  const K = kitCfg(data), m = { taken: 0, dodge: 0 }; let regen = 0;
  for (const { def: d, rank } of kit.passive) {
    const p = pas(K, rank);
    if (d.type === 'lowGuard' && u.hp / u.maxHp < d.below) { m.taken -= d.a * p; regen += d.b * p; }
    if (d.type === 'thick') m.taken -= d.a * p;
    if (d.type === 'mates') m.taken -= d.a * p * Math.max(0, H.fighters(state).length - 1);
    if (d.type === 'evade') m.dodge += d.a * p;
    if (d.type === 'regen') regen += d.a * p;
    if (d.type === 'dodgeAfter' && (u.kitDodge ?? 0) > state.time) m.dodge += d.a * p;
  }
  const sig = `${m.taken.toFixed(1)}|${m.dodge.toFixed(1)}|${regen.toFixed(2)}`; let row = (u.temp ??= []).find((t) => t.kit);
  if (!row) { if (sig === '0.0|0.0|0.00') return; u.temp.push(row = { kit: true, name: kit.passive[0].def.name, mods: {}, regen: 0, left: 1.2 }); }
  row.left = 1.2; if (row.sig !== sig) { Object.assign(row, { sig, mods: m, regen }); state.modsAt = -9; }
}
/** 스킬을 쓴 뒤 켜지는 패시브 */
function afterCast(state, K, u, kit, H, list) {
  for (const { def: d, rank } of kit.passive) {
    if (d.type === 'stack') u.kitStack = Math.min(d.max, (u.kitStack ?? 0) + 1);
    if (d.type === 'dodgeAfter') { u.kitDodge = state.time + d.b; u.kitNext = 0; }
    if (d.type === 'skillShield') { H.guard(u, d.b * pas(K, rank), [u], d.name); list.push(u); }
  }
}
/**
 * 스킬 한 번. s = pickKit이 고른 것, t = 표적, base = 한 방 바탕(자세·버프·상성 앞까지).
 * 돌려주는 값 = { name, hits: [[적, 피해]], after(맞힌 결과), eids, uids } — 피해는 gauntlet이 다른 공격과 같은 길로 넣음
 * H = gauntlet의 손: { es, front, row, fighters, lowest, heal(by, 친구들, %, 이름), guard(by, 초, 친구들, 이름), buff(stat, %, 초, 이름), mana(v), note(kind, 적들, icon, 이름, 초), isBack, isFrontSeat, isDealer }
 */
export function castKit(state, data, u, t, kit, s, base, H) {
  const K = kitCfg(data), hits = [], touched = new Set(), helped = new Set(), late = [];
  let boost = 1; for (const { def: d, rank } of kit.passive) if (d.type === 'nth' && ((u.kitN ?? 0) + 1) % d.n === 0) boost *= 1 + d.a * pas(K, rank) / 100;
  const healUp = kit.passive.reduce((k, { def: d, rank }) => (d.type === 'healUp' ? k * (1 + d.a * pas(K, rank) / 100) : k), 1), longer = kit.passive.reduce((k, { def: d, rank }) => (d.type === 'buffLong' ? k * (1 + d.a * pas(K, rank) / 100) : k), 1);
  const run = (sk, share) => {
    const own = [], all = H.es(), name = sk.def.name, R = amt(K, sk.rank) * share, Z = sup(K, sk.rank) * share, ops = [...sk.def.ops, ...(sk.rank >= 3 ? sk.def.plusOps ?? [] : [])];
    const foes = (on, n) => {
      const by = (f, k) => [...all].sort((a, b) => f(a) - f(b)).slice(0, k);
      const list = on === 'one' ? [t] : on === 'front' ? H.front(all) : on === 'row' ? H.row(t) : on === 'all' ? all : on === 'low' ? by((e) => e.hp / e.maxHp, n ?? 1) : on === 'strong' ? by((e) => -e.attack, n ?? 1)
        : on === 'back' ? all.filter(H.isBackFoe) : on === 'hit' ? [...new Set(own.map(([e]) => e))] : on === 'rest' ? all.filter((e) => !own.some(([x]) => x === e)) : on === 'chain' ? [t, ...all.filter((e) => e !== t)] : on === 'rand' ? [...all].sort(() => state.rng() - 0.5) : [t];
      const out = list.length ? list : on === 'rest' || on === 'hit' ? [] : [t]; return n ? out.slice(0, n) : out;
    };
    const mates = (on, n) => {
      const us = H.fighters(state), low = [...us].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      const list = on === 'self' ? [u] : on === 'low' ? low.slice(0, n ?? 1) : on === 'selflow' ? [...new Set([u, low.find((x) => x !== u) ?? u])] : on === 'back' ? us.filter(H.isBackMate) : on === 'front' ? us.filter((x) => !H.isBackMate(x)) : on === 'deal' ? us.filter(H.isDealer) : us;
      return list.length ? list : [u];
    };
    const cc = (e) => (e.boss ? K.bossCc : 1);
    for (const o of ops) {
      if (o.t === 'hit') {
        let list = foes(o.on, o.n); const n = (o.on === 'rand' || o.on === 'chain') && o.n ? o.n : list.length * (o.times ?? 1); if (!list.length) continue;
        for (let i = 0; i < n; i++) { const e = list[i % list.length]; own.push([e, base * powK(K, u.kind) * o.x * R * boost]); }
      } else if (o.t === 'stun') { const L = foes(o.on, o.n); for (const e of L) e.stunLeft = Math.max(e.stunLeft ?? 0, o.sec * Z * cc(e)); H.note('debuff', L, 'stun', name, o.sec * Z); L.forEach((e) => touched.add(e)); }
      else if (o.t === 'push') { const L = foes(o.on, o.n); for (const e of L) e.gauge = Math.max(0, (e.gauge ?? 0) - o.v * (e.boss ? 0.5 : 1)); L.forEach((e) => touched.add(e)); }
      else if (o.t === 'slow') { const L = foes(o.on, o.n); for (const e of L) { e.slowPct = Math.max(e.slowLeft > 0 ? e.slowPct : 0, o.pct * Z); e.slowLeft = Math.max(e.slowLeft ?? 0, o.sec); } H.note('debuff', L, 'slow', name, o.sec); L.forEach((e) => touched.add(e)); }
      else if (o.t === 'mark') { const L = foes(o.on, o.n); for (const e of L) { e.markPct = Math.max(e.markLeft > 0 ? e.markPct ?? 0 : 0, o.pct * Z); e.markLeft = Math.max(e.markLeft ?? 0, o.sec); } H.note('debuff', L, 'curse', name, o.sec); L.forEach((e) => touched.add(e)); }
      else if (o.t === 'poison' || o.t === 'burn') { for (const e of foes('hit')) { const dps = own.filter(([x]) => x === e).reduce((q, [, a]) => q + a, 0) * o.pct * Z / 100 / o.sec, k = o.t; e[k + 'Dps'] = Math.max(e[k + 'Left'] > 0 ? e[k + 'Dps'] ?? 0 : 0, dps); e[k + 'Left'] = Math.max(e[k + 'Left'] ?? 0, o.sec); e[k + 'By'] = u.uid; } }
      else if (o.t === 'charm') { const L = all.filter((e) => !e.boss && !(e.charmLeft > 0)).sort((a, b) => b.attack - a.attack).slice(0, o.n); if (all.length > 1) for (const e of L) { e.charmLeft = 6; e.charmBy = u.uid; touched.add(e); } }
      else if (o.t === 'break') for (const e of foes(o.on, o.n)) e.shieldLeft = 0;
      else if (o.t === 'heal') { const L = mates(o.on, o.n); H.heal(u, L, o.pct * Z * healUp, name); L.forEach((x) => helped.add(x)); }
      else if (o.t === 'shield') { const L = mates(o.on, o.n); H.guard(u, o.sec * Z, L, name); L.forEach((x) => helped.add(x)); }
      else if (o.t === 'buff') { H.buff(u, o.stat, o.pct * Z, o.sec * longer, name); mates('all').forEach((x) => helped.add(x)); }
      else if (o.t === 'haste') { const L = mates(o.on, o.n).filter((x) => x !== u); for (const x of L) x.gauge = Math.min(1, (x.gauge ?? 0) + o.v * share); L.forEach((x) => helped.add(x)); }
      else if (o.t === 'cleanse') { const L = mates('all').filter((x) => (x.stunLeft ?? 0) > 0); for (const x of L) { x.stunLeft = 0; x.suppressed = false; helped.add(x); } if (L.length) H.cleansed(u, L); }
      else if (o.t === 'taunt') { state.focus = u.uid; state.focusUntil = state.time + o.sec; helped.add(u); }
      else if (o.t === 'mana') H.mana(o.v * share);
      else if (o.t === 'again') late.push((d) => { if (d.some((h) => H.gone(h.eid))) u.gauge = Math.max(u.gauge ?? 0, o.v); });
      else if (o.t === 'steal') late.push((d) => H.heal(u, [u], Math.min(12, d.reduce((q, h) => q + h.dmg, 0) * o.pct / u.maxHp), name));
    }
    hits.push(...own);
  };
  if (s.fuse) for (const f of s.fuse) run(f, K.fuse); else run(s, 1);
  hits.forEach(([e]) => touched.add(e)); const lift = []; afterCast(state, K, u, kit, H, lift); lift.forEach((x) => helped.add(x));
  return { name: s.def.name, hits, after: late.length ? (d) => late.forEach((f) => f(d)) : null, eids: [...touched].map((e) => e.eid), uids: [...helped].map((x) => x.uid) };
}

// ── 글 ──
const num = (x) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toString();
/** 스킬 설명 글: {d} 같은 자리를 그 등급의 숫자로 채움 */
export function kitText(data, def, slot, rank, kind = 'base') {
  const K = kitCfg(data); if (!def) return '';
  if (slot === 'P') { const p = pas(K, rank); return def.desc.replace('{a}', num(def.a * p)).replace('{b}', num(def.b * (def.type === 'dodgeAfter' ? 1 : p))); }
  const fill = (text, ops) => {
    const R = amt(K, rank), Z = sup(K, rank), of = (t, i = 0) => ops.filter((o) => o.t === t)[i], v = {
      d: of('hit') && Math.round(of('hit').x * powK(K, kind) * R * 100), d2: of('hit', 1) && Math.round(of('hit', 1).x * powK(K, kind) * R * 100), s: of('stun') && num(of('stun').sec * Z), h: of('heal') && num(of('heal').pct * Z), b: of('buff') && num(Math.abs(of('buff').pct) * Z),
      u: (of('buff') ?? of('mark') ?? of('taunt')) && num((of('buff') ?? of('mark') ?? of('taunt')).sec), sh: of('shield') && num(of('shield').sec * Z), sl: of('slow') && Math.round(of('slow').pct * Z), m: of('mark') && Math.round(of('mark').pct * Z), po: of('poison') && Math.round(of('poison').pct * Z), st: of('steal')?.pct };
    return text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '?');
  };
  return fill(def.desc, def.ops);
}
export const kitPlus = (data, def, kind = 'base') => (def?.plus ? kitText(data, { desc: def.plus, ops: def.plusOps }, 'Q', 3, kind) : '');
/**
 * 화면용 한 벌: 열린 칸과 잠긴 칸을 모두. [{ slot, label, sp, name, rank, desc, plus, plusOn, icon, locked, at(열리는 등급), swap(고를 수 있는 다른 부모) }]
 * 필살기 줄은 ults = [{ id, name, desc }]에서
 */
export function kitView(u, data, ults = []) {
  const K = kitCfg(data); if (!K || !hasKit(u)) return null;
  const g = gradeOf(u), un = unlockOf(data, u.kind, g), chim = u.kind === 'chimera', P = chim ? u.parts : [u.speciesId], m = mixOf(u), out = []; if (!P.every((id) => K.species[id])) return null;
  const row = (slot, sp, rank, key = slot, extra = {}) => { const def = K.species[sp][slot === 'X' ? 'E' : slot], r = Math.max(1, rank ?? 0); out.push({ slot, label: SLOT_LABEL[slot], sp, name: def.name, rank: rank ?? 0, desc: kitText(data, def, slot, r, u.kind), plus: kitPlus(data, def, u.kind), plusOn: r >= 3, icon: def.icon, locked: !rank, at: rank ? null : unlockGrade(data, u.kind, key), ...extra }); };
  row('P', P[0], un.P); if (chim && un.PP) row('P', P[1], un.P); else if (chim && !un.both) row('P', P[1], 0, 'PP');
  for (const s of SLOTS) {
    if (un.both) { if (un[s]) for (const sp of P) row(s, sp, un[s]); else if (s === 'E' && un.X) for (const sp of P) row('X', sp, un.X); continue; }
    row(s, chim ? P[m[s]] : P[0], un[s], s, chim && un[s] ? { swap: P[1 - m[s]] } : {});
  }
  for (const x of ults) out.push({ slot: 'R', label: SLOT_LABEL.R, sp: x.id, name: x.name, rank: un.R ?? 1, desc: x.desc, icon: ['rune', 9], locked: false, at: null });
  return out;
}
/** 등급이 오르면 새로 열리거나 오르는 것(합성 축하 글): ['스킬 2 해금', …] */
export function kitGain(data, kind, from, to) {
  const a = from ? unlockOf(data, kind, from) : {}, b = unlockOf(data, kind, to); if (!a || !b) return []; const out = [];
  for (const s of ['P', ...SLOTS, 'X', 'R']) { if ((b[s] ?? 0) > 0 && !(a[s] ?? 0)) out.push(`${SLOT_LABEL[s]} 해금`); else if ((b[s] ?? 0) > (a[s] ?? 0)) out.push(`${SLOT_LABEL[s]} ${ROMAN[b[s]]}`); }
  return out;
}
