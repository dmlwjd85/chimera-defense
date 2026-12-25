// Roguelite relics (유물): after some waves pick 1 of 3. Unit effects use the same fx lines as traits; economy hooks via eco.
import { leaderOf } from './leader.js';

/** 가진 유물 + 특성 + (연전) 리더 스킬 한 칸. 리더 스킬도 같은 fx·eco 형식이라 여기 끼워 두면 모든 계산이 함께 읽음 */
export function ownedRelics(state, data) {
  const out = [...(state.relics ?? []).map((id) => data.relicById?.[id]), ...(state.talents ?? []).map((id) => data.talentById?.[id])].filter(Boolean);
  const lead = leaderOf(state, data);
  if (lead) out.push(lead);
  return out;
}

/** Sum (numbers), max-merge (arrays first wins), or OR (booleans) of an eco key over owned relics. */
export function eco(state, data, key) {
  let out = null;
  for (const r of ownedRelics(state, data)) {
    const v = r.eco?.[key];
    if (v === undefined) continue;
    if (typeof v === 'number') out = (out ?? 0) + v;
    else if (typeof v === 'boolean') out = out || v;
    else out = out ?? v;
  }
  return out;
}

/** Does a relic fx line apply to this unit? */
export function whoMatches(who, u, state) {
  if (!who) return true;
  if (who.role && u.stats.role !== who.role) return false;
  if (who.flyer !== undefined && !!u.stats.flyer !== who.flyer) return false;
  if (who.kind && u.kind !== who.kind) return false;
  if (who.melee !== undefined && (u.stats.range <= 1) !== who.melee) return false;
  if (who.stage && !who.stage.includes(u.stage)) return false;
  if (who.col !== undefined && !(Number.isInteger(u.seat) && Math.floor(u.seat / 3) === who.col)) return false;   // 자리 열(연전): 0 = 맨 앞줄
  if (who.pair && !(u.kind === 'base' && state.field.filter((o) => o.kind === 'base' && o.speciesId === u.speciesId).length >= 2)) return false;
  return true;
}

/** Roll an offer of N distinct relics the player does not own, weighted by rarity. */
export function rollOffer(state, data) {
  const cfg = data.relicCfg;
  // 연전(gauntlet) 전용 유물은 연전에서만, 연전에서 쓸모없는 유물(ban)은 연전에서 뺌
  const ban = state.gauntletRelicBan;
  // 재도전 동기(2026-11-27): 스테이지 전리품 유물은 그 스테이지(relicHome)에서만, 하드·신계 전용은 그 모드에서만 나옴. 한 번 얻으면(foundRelics) 어디서나
  const gc = data.config.gauntlet ?? {}, found = state.foundRelics ?? new Set(), here = state.stage?.id;
  const open = (r) => !ban || found.has(r.id) || ((!gc.relicHome?.[r.id] || gc.relicHome[r.id] === here) && (!(gc.relicHard ?? []).includes(r.id) || state.hard || state.tier) && (!(gc.relicTier ?? []).includes(r.id) || state.tier));
  const pool = cfg.relics.filter((r) => (!r.id.startsWith('lane_') || gc.teamwork!==false && !state.duel) && !(state.relics ?? []).includes(r.id) && (ban ? !ban.includes(r.id) : !r.gauntlet) && open(r));
  const out = [];
  while (out.length < (cfg.choices ?? 3) && pool.length) {
    const wt = (r) => (cfg.weights?.[r.rarity] ?? 1) * (ban && r.gauntlet ? 3 : 1) * (ban && !found.has(r.id) && gc.relicHome?.[r.id] === here ? gc.relicHomeWeight ?? 1 : 1);
    const total = pool.reduce((s, r) => s + wt(r), 0);
    let t = state.rng() * total;
    const i = pool.findIndex((r) => (t -= wt(r)) < 0);
    out.push(pool.splice(i < 0 ? 0 : i, 1)[0].id);
  }
  return out;
}

/** Take a relic from the current offer. */
export function chooseRelic(state, data, id) {
  if (!state.relicOffer?.includes(id)) return { ok: false, reason: 'notOffered' };
  (state.relics ??= []).push(id);
  state.relicOffer = null;
  const r = data.relicById[id];
  if (r.eco?.life) state.life += r.eco.life;
  state.events.push({ type: 'relic', id });
  return { ok: true, relic: r };
}
