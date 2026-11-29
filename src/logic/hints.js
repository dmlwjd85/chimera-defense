// 패배 힌트(2026-11-29): 졌을 때 "다음에 뭘 바꿔 볼까"를 내 상태에 맞춰 1~2줄로.
// 문구·우선순위·기준은 public/data/hints.json. 여기는 규칙 판정만(화면·전투 상태를 바꾸지 않음).
//  hintContext(state, data, save, extra) → 판정용 숫자 묶음(순수 데이터)  ·  pickHints(ctx, cfg, seed) → [{ id, text, btn }]
import { talentState, favorState, talentPoints } from './meta.js';
import { mergeKind } from './merge.js';
import { mcfg, elemMult } from './matchup.js';
import { spellDef } from './spells.js';

/** 받침에 따라 조사 고르기: 은(는)·이(가)·을(를) — 앞 글자가 한글이 아니면 받침 없는 쪽 */
export function josa(text) {
  const has = (ch) => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  return text.replace(/(\S)(은\(는\)|이\(가\)|을\(를\))/g, (m, ch, j) => ch + (has(ch) ? j[0] : j[2]));
}
const fill = (text, vars) => josa(String(text ?? '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m)));
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/** 지금 찍을 수 있는 특성(별)이 있나: 있으면 가장 싼 값 */
function cheapestTalent(save, data) {
  let best = null;
  for (const b of data.talents?.branches ?? []) for (const n of b.nodes) {
    const st = talentState(save, data, n.id);
    if (st.ok && (best == null || st.cost < best)) best = st.cost;
  }
  return best;
}

/** 에센스로 정을 올릴 수 있는 동물(소울펫 먼저, 없으면 덱에서 정이 가장 낮은 동물) */
function favorTarget(save, data, deckIds) {
  const soul = save.soulPet && data.unitById[save.soulPet] ? save.soulPet : null;
  const mk = (id) => { const st = favorState(save, data, id); return st.ok ? { id, name: data.unitById[id].name, lv: st.level, cost: st.cost } : null; };
  const s = soul ? mk(soul) : null;
  if (s) return { ...s, soul: true };
  const rest = (deckIds ?? []).filter((id) => id !== soul && data.unitById[id]).map(mk).filter(Boolean).sort((a, b) => a.lv - b.lv || a.cost - b.cost)[0];
  return rest ? { ...rest, soul: false } : null;
}

/** 해금(에센스)으로 살 수 있는 게 있나 */
function unlockBuyable(save, data) {
  const U = data.config.unlocks ?? {};
  return ['startGold', 'bench'].some((k) => { const lv = save.unlocks?.[k] ?? 0, c = U[k]?.costs?.[lv]; return c != null && (save.essence ?? 0) >= c; });
}

/** 합칠 수 있는 짝 중 가장 좋은 것(영물 > 키메라 > 성장). 쓰러진 동물도 셈 */
function bestMerge(state, data) {
  const list = [...(state.field ?? []), ...(state.bench ?? [])].filter((u) => u && !u.resting);
  const rank = { spirit: 0, chimera: 1, evolve: 2 };
  let best = null;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const kind = mergeKind(list[i], list[j], data);
    if (!(kind in rank)) continue;
    if (!best || rank[kind] < rank[best.kind]) best = { kind, a: nameOfUnit(list[i], data), b: nameOfUnit(list[j], data) };
  }
  return best;
}
const nameOfUnit = (u, data) => (u.kind === 'chimera' ? data.recipeById?.[u.speciesId]?.name : data.unitById[u.speciesId]?.name) ?? u.stats?.name ?? '?';

/** 마지막 교전에서 가장 많았던(보스가 있으면 보스) 적 속성과, 우리 쪽 유불리 */
function matchupOf(state, data, cfg) {
  const m = mcfg(data), E = data.config.elements?.defs ?? {};
  const foes = state.enemies ?? [];
  if (!foes.length) return null;
  const boss = foes.find((e) => e.boss && e.element);
  let el = boss?.element ?? null, share = 1;
  if (!el) {
    const n = {};
    for (const e of foes) if (e.element) n[e.element] = (n[e.element] ?? 0) + 1;
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    if (!top) return null;
    el = top[0]; share = top[1] / foes.length;
  }
  if (share < (cfg.thresholds?.dominantShare ?? 0.4)) return null;
  const mine = (state.field ?? []).filter((u) => !u.resting && u.stats?.element);
  const good = mine.filter((u) => elemMult(u.stats.element, el, m) > 1).length;
  const bad = mine.filter((u) => elemMult(u.stats.element, el, m) < 1).length;
  const counters = Object.keys(m.beats).filter((a) => m.beats[a].includes(el));
  return { el, icon: E[el]?.icon ?? '', name: E[el]?.name ?? el, good, bad, total: mine.length, boss: boss ? boss.name : null, counters: counters.map((c) => `${E[c]?.icon ?? ''}${E[c]?.name ?? c}`) };
}

/**
 * 판정용 숫자 묶음. state = 진 판의 도전 상태(gauntlet), save = 결과를 저장한 뒤의 저장본(조각·에센스가 방금 늘어난 값).
 * extra = { stageId, special, tier, why }
 */
export function hintContext(state, data, save, extra = {}) {
  const cfg = data.hints ?? {};
  const field = (state.field ?? []).filter((u) => !u.resting);
  const form = state.formation?.on ? state.formation : null;
  const isMixed = (u) => u.kind === 'chimera' || (u.kind === 'base' && u.stage === 'spirit');
  const spellList = (state.spells ?? []).filter((id) => spellDef(data, id));
  const pick = cfg.spellPick ?? {};
  const spellId = [pick.byWhy?.[extra.why?.key], pick.default, spellList[0]].find((id) => id && spellList.includes(id)) ?? null;
  const sd = spellId ? spellDef(data, spellId) : null;
  const deckIds = (state.pool ?? save.deck ?? []).filter((id) => data.unitById[id]);
  return {
    tier: extra.tier ?? state.tier ?? (state.hard ? 'hard' : null),
    special: extra.special ?? null,
    stageId: extra.special ? null : extra.stageId ?? null,
    whyKey: extra.why?.key ?? null,
    enc: state.enc ?? 0,
    save: {
      shards: save.shards ?? 0, talentPoints: talentPoints(save), talentBuyable: cheapestTalent(save, data) != null,
      essence: save.essence ?? 0, soulPet: save.soulPet ?? null, favor: favorTarget(save, data, deckIds), unlock: unlockBuyable(save, data),
      pouch: save.pouch ?? 0,
    },
    field: {
      count: field.length,
      young: field.filter((u) => u.kind === 'base' && u.stage === 'young').length,
      mixed: field.filter(isMixed).length,
      merge: bestMerge(state, data),
      misplaced: form ? form.misplaced.length : 0,
      counts: form ? { ...form.counts } : null,
      lanes: form ? form.lanes.length : 0,
      trios: form ? [...form.trios] : [],
    },
    match: matchupOf(state, data, cfg),
    spells: { n: spellList.length, casts: state.spellCasts ?? 0, mana: Math.round(state.mana ?? 0), max: data.config.spells?.max ?? 100, pick: sd ? { name: `${sd.icon ?? ''}${sd.name}`.trim(), when: sd.when ?? sd.role ?? '' } : null },
    cmd: { used: state.cmdUsed ?? 0, left: extra.cmdLeft ?? 0 },
    fm: data.formation ?? null,
    fav: { dmg: data.config.soul?.favorDmg ?? 0, chance: data.config.favor?.perLevel ?? 0 },
  };
}

/** 규칙 한 개 → { vars, key?, ... } 또는 null. 문구 변수는 vars 에 */
const CHECKS = {
  talentFirst: (c) => (c.save.talentPoints === 0 && c.save.talentBuyable ? { vars: { shards: c.save.shards } } : null),
  talent: (c) => (c.save.talentPoints > 0 && c.save.talentBuyable ? { vars: { shards: c.save.shards } } : null),
  misplaced: (c) => (c.field.misplaced > 0 ? { vars: { n: c.field.misplaced, dmg: signed(c.fm?.misplace?.dmg ?? 0), taken: Math.abs(c.fm?.misplace?.taken ?? 0) } } : null),
  matchup: (c, cfg) => {
    const k = c.match, need = cfg.thresholds?.badUnits ?? 2;
    if (!k || !k.total || !k.counters.length || !(k.good === 0 || k.bad >= need)) return null;
    return { textKey: k.boss ? 'textBoss' : 'text', vars: { el: `${k.icon}${k.name}`, counters: k.counters.join('·'), foe: k.boss ?? '적' }, btnArgs: { stageId: c.stageId } };
  },
  favorSoul: (c) => (c.save.favor?.soul ? { vars: { essence: c.save.essence, name: c.save.favor.name, lv: c.save.favor.lv, next: c.save.favor.lv + 1, cost: c.save.favor.cost, dmg: c.fav.dmg, chance: c.fav.chance }, btnArgs: { stageId: c.stageId, sel: c.save.favor.id } } : null),
  mergeAvail: (c) => (c.field.mixed === 0 && c.field.merge && c.enc >= 1 ? { vars: { a: c.field.merge.a, b: c.field.merge.b, what: '' }, whatKind: c.field.merge.kind } : null),
  spellUnused: (c) => (c.spells.n > 0 && c.spells.casts === 0 && c.spells.pick && c.enc >= 1 ? { vars: { spell: c.spells.pick.name, when: c.spells.pick.when } } : null),
  spellMana: (c, cfg) => (c.spells.n > 0 && c.spells.casts > 0 && c.spells.pick && c.spells.mana >= c.spells.max * (cfg.thresholds?.unusedManaPct ?? 70) / 100 ? { vars: { mana: c.spells.mana, spell: c.spells.pick.name, when: c.spells.pick.when } } : null),
  young: (c, cfg) => (c.field.young >= (cfg.thresholds?.minYoung ?? 2) && c.enc >= (cfg.thresholds?.minEncForYoung ?? 2) ? { vars: { n: c.field.young } } : null),
  noSoul: (c) => (!c.save.soulPet ? {} : null),
  laneNone: (c) => {
    const k = c.field.counts, L = c.fm?.lane;
    if (!k || !L || c.field.lanes > 0 || c.field.count < (L.minAnimals ?? 3) || !(k.bruiser > 0 && k.dealer > 0 && k.support > 0)) return null;
    return { vars: { dmg: L.dmg, taken: signed(L.taken) } };
  },
  trio: (c) => {
    const k = c.field.counts, T = c.fm?.trio;
    if (!k || !T || c.field.trios.length) return null;
    const role = ['bruiser', 'dealer', 'support'].filter((r) => k[r] === (T.min ?? 3) - 1).sort((a, b) => k[b] - k[a])[0];
    if (!role) return null;
    const e = T[role] ?? {};
    return { textKey: role, vars: { taken: signed(e.taken ?? 0), dmg: e.dmg, speed: Math.abs(e.interval ?? 0), heal: e.heal, mana: e.mana } };
  },
  shop: (c, cfg) => (c.save.pouch >= (cfg.thresholds?.minPouch ?? 25) ? { vars: { pouch: c.save.pouch } } : null),
  cmd: (c) => (c.cmd.left > 0 && c.cmd.used === 0 && c.enc >= 1 ? {} : null),
  unlockEssence: (c) => (c.save.unlock ? { vars: { essence: c.save.essence } } : null),
  favorDeck: (c) => (c.save.favor && !c.save.favor.soul ? { vars: { name: c.save.favor.name, lv: c.save.favor.lv, next: c.save.favor.lv + 1, cost: c.save.favor.cost }, btnArgs: { stageId: c.stageId, sel: c.save.favor.id } } : null),
  easier: (c, cfg) => (c.tier && cfg.tierNames?.[c.tier] ? { vars: { tier: cfg.tierNames[c.tier] } } : null),
};

/**
 * 맞는 규칙을 점수(pri + boostWhy) 순으로 골라 최대 cfg.max(기본 2)개. 하나도 없으면 돌려 쓰는 일반 힌트 1개(seed로 고름).
 * 돌려주는 값: [{ id, text, btn: { label, scene?, shop?, args? } | null }]
 */
export function pickHints(ctx, cfg, seed = 0) {
  if (!cfg?.rules) return [];
  const hits = [];
  for (const r of cfg.rules) {
    const fn = CHECKS[r.id];
    const res = fn ? fn(ctx, cfg) : null;
    if (!res) continue;
    const textKey = res.textKey;
    let tpl = textKey && r.textBy ? r.textBy[textKey] : textKey && textKey !== 'text' && r[textKey] ? r[textKey] : r.text;
    const vars = { ...(res.vars ?? {}) };
    if (res.whatKind) vars.what = cfg.mergeWhat?.[res.whatKind] ?? res.whatKind;
    if (tpl == null) continue;
    const btn = r.btn ? { ...r.btn, args: { ...(r.btn.args ?? {}), ...(res.btnArgs ?? {}) } } : null;
    hits.push({ id: r.id, score: (r.pri ?? 0) + (ctx.whyKey ? r.boostWhy?.[ctx.whyKey] ?? 0 : 0), text: fill(tpl, vars), btn });
  }
  hits.sort((a, b) => b.score - a.score);
  const out = hits.slice(0, cfg.max ?? 2).map(({ id, text, btn }) => ({ id, text, btn }));
  if (!out.length && cfg.generic?.length) {
    const g = cfg.generic[Math.abs(Math.floor(seed)) % cfg.generic.length];
    out.push({ id: g.id, text: g.text, btn: g.btn ? { ...g.btn, args: { stageId: ctx.stageId } } : null });
  }
  return out;
}
