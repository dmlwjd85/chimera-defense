import { worldPlan } from './worlds.js';
// 판 중간 저장(2026-12-04 "6웨이브에서 저장하기"): 6번째 교전을 이기고 정비에 들어오면 그 판을 통째로 기록에 남김.
// 기록(save.runSave)은 기기에 저장되고, 로그인했으면 계정에도 올라감(웨이브마다가 아니라 이때 한 번이라 쓰기 횟수가 적음).
// 나갔다 와도 그 정비 화면부터 이어 함. 판이 끝나면(이기든 지든) 지움.
import { makeRng } from './rng.js';

export const RUN_SAVE_AT = 6;
const SKIP = new Set(['dataRef', 'rng', 'hpLog', 'events', 'stage']);

/** 판 상태를 글로(데이터 묶음·난수 함수 빼고, 난수 자리는 숫자로) */
export function snapshotRun(state) {
  const o = { stageId: state.stage.id, rngA: state.rng.get?.() ?? 0 };
  for (const [k, v] of Object.entries(state)) if (!SKIP.has(k) && typeof v !== 'function') o[k] = v;
  // Set·Map은 표시를 붙여 글로(되살릴 때 다시 Set·Map)
  return JSON.stringify(o, (key, v) => (v instanceof Set ? { __set: [...v] } : v instanceof Map ? { __map: [...v] } : v));
}

/** 글 → 판 상태(데이터 묶음·스테이지·난수 다시 붙임). 못 읽으면 null */
export function restoreRun(raw, data) {
  let o;
  const rev = (key, v) => (v && typeof v === 'object' ? (Array.isArray(v.__set) ? new Set(v.__set) : Array.isArray(v.__map) ? new Map(v.__map) : v) : v);
  try { o = JSON.parse(typeof raw === 'string' ? raw : JSON.stringify(raw), rev); } catch { return null; }
  const stage = data.stageById?.[o?.stageId];
  if (!stage) return null;
  // makeRng(seed)는 seed를 그대로 내부 자리로 씀 → 저장한 자리부터 같은 순서로 이어짐
  const st = { ...o, stage, dataRef: data, rng: makeRng(o.rngA), events: [], hpLog: [] };
  delete st.stageId; delete st.rngA;
  if(!st.world && st.campaignOrders && st.phase==='regroup' && st.plan?.length)worldPlan(st,data);
  return st;
}

/** 이 판을 저장할 때인가: 보통 스테이지(무제한·일일·덱 대결·따라 하기 아님), 6번째 교전을 이긴 정비, 아직 안 함 */
export const runSaveDue = (state, opts = {}) => !!state && state.phase === 'regroup' && !state.prelude && !state.endless && !state.daily && !state.duel && !opts.tut && !opts.special
  && state.enc === RUN_SAVE_AT && state.enc < state.plan.length;

/** 기록에 넣기 */
export function keepRun(save, state, extra = {}) {
  save.runSave = { stageId: state.stage.id, enc: state.enc, of: state.plan.length, hard: !!state.hard, tier: state.tier ?? null, at: Date.now(), snap: snapshotRun(state), ...extra };
}
export const clearRun = (save) => { if (save) delete save.runSave; };
/** 그 스테이지에 이어 할 판이 있는가 */
export const savedRunOf = (save, stageId) => (save?.runSave && (!stageId || save.runSave.stageId === stageId) ? save.runSave : null);

/** 이어 할 판에 나오는 우리 동물(그 판의 덱 + 데리고 있는 동물). 저장한 뒤 덱을 바꿔도 그 동물들의 새 그림을 미리 받게 함(2026-12-26) */
export function savedRunKinds(save, stageId) {
  const slot = savedRunOf(save, stageId); if (!slot) return { pool: [], units: [] };
  try {
    const o = JSON.parse(slot.snap), list = (v) => (Array.isArray(v) ? v : v?.__set ?? []).filter(Boolean), mine = [...list(o.field), ...list(o.bench)];
    const kinds = mine.flatMap((u) => (u.kind === 'chimera' ? [u.id, ...(u.parts ?? [])] : [u.speciesId]));
    return { pool: [...new Set(list(o.pool))], units: [...new Set(kinds.filter(Boolean))] };
  } catch { return { pool: [], units: [] }; }
}

/** Only resume a complete campaign regroup. A stale or damaged snapshot
 * must not strand the player in an unopenable scene on every launch. */
export function savedRegroup(save, data) {
  const slot=savedRunOf(save);
  if (!slot || !data.stageById[slot.stageId]) return null;
  const s=restoreRun(slot.snap,data);
  if (!s || s.mode!=='gauntlet' || s.phase!=='regroup' || s.result || s.prelude ||
      s.special || s.duel || s.endless || s.daily || s.tutorial || s.stage.id!==slot.stageId ||
      !Number.isInteger(s.enc) || s.enc!==slot.enc || s.enc<1 ||
      !Array.isArray(s.plan) || s.plan.length!==slot.of || !Array.isArray(s.plan[s.enc]?.ids) ||
      !s.offer || !s.finds || !Array.isArray(s.field) || !s.field.length ||
      !Array.isArray(s.bench) || !Array.isArray(s.seats) || s.seats.length!==9 ||
      !Array.isArray(s.relics) || !Array.isArray(s.enemies) || !Array.isArray(s.log) ||
      s.field.some(u=>!u?.stats || !Number.isInteger(u.seat) || s.seats[u.seat]!==u.uid)) return null;
  return s;
}
