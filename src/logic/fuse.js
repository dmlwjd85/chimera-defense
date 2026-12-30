// 시안 3 「합체!」: 싸우는 중에 다 자란 두 친구가 잠깐 한 몸(진키메라)이 됨. 한 교전에 한 번. 시간이 다 되거나 쓰러지면 다시 둘로.
import { pairKey } from './data.js';
export const fuseCfg = (data) => { const F = data?.config?.meet?.fuse; return F ? { dur: 12, after: 3, keep: 0.3, ...(F === true ? {} : F) } : null; };
const grown = (u) => u.kind === 'base' && (u.stage === 'adult' || u.stage === 'spirit') && !u.companion && !u.down && !u.resting && u.hp > 0;
/** 지금 합체할 수 있는 두 친구(체력이 많이 남은 순). 대치 중·덱 대결·이미 쓴 교전은 null */
export function fusePair(state, data) {
  const F = fuseCfg(data); if (!F || state.duel || state.phase !== 'fight' || state.fuse || state.fuseUsed || state.encTime < F.after) return null;
  if (state.hanta && (state.hanta.beat === 'face' || state.hanta.sneak?.u)) return null;
  const L = state.field.filter(grown).sort((a, b) => (b.stage === 'spirit') - (a.stage === 'spirit') || b.maxHp - a.maxHp);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].speciesId !== L[j].speciesId && data.recipeByPair[pairKey(L[i].speciesId, L[j].speciesId)]) return [L[i], L[j]];
  return null;
}
const leave = (state, u) => { state.clashes = (state.clashes ?? []).filter((c) => c.uid !== u.uid); for (const e of state.enemies) if (e.pinnedBy === u.uid) e.pinnedBy = null; if (state.focus === u.uid) state.focus = null; u.pinnedBy = null; u.diveMark = null; u.advance = false; u.stunLeft = 0; };
/** 합체. make(꼴) = 새 동물, enter(동물) = 싸움에 들어가는 준비 */
export function fuseNow(state, data, make, enter, taste = null) {
  const p = taste ? tastePair(state, data) : fusePair(state, data); if (!p) return { ok: false, reason: 'notReady' };
  const F = taste ?? fuseCfg(data), [a, b] = p, r = data.recipeByPair[pairKey(a.speciesId, b.speciesId)], c = make({ kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], grade: 6, traits: [] }), k = (a.hp + b.hp) / (a.maxHp + b.maxHp), sa = a.seat, sb = b.seat;
  leave(state, a); leave(state, b); state.field = state.field.filter((x) => x !== a && x !== b); state.field.push(c); state.seats[sa] = c.uid; if (sb != null) state.seats[sb] = null; c.seat = sa; enter(c);
  c.hp = Math.max(1, c.maxHp * k); c.gauge = 1; c.beatN = 9; c.fused = true; state.fuse = { uid: c.uid, a, b, sa, sb, at: state.time, until: state.time + F.dur, dur: F.dur, taste: !!taste }; state.fuseUsed = true; state.fuseCount = (state.fuseCount ?? 0) + 1;
  state.events.push({ type: 'fuse', uid: c.uid, a: a.uid, b: b.uid, name: c.stats.name, dur: F.dur, taste: !!taste }); return { ok: true, unit: c };
}
/** 다시 둘로 */
export function splitNow(state, data, enter) {
  const q = state.fuse; if (!q) return false; state.fuse = null; const F = { keep: 0.3, ...(fuseCfg(data) ?? {}), ...(q.taste ? { keep: 1 } : {}) }, c = state.field.find((x) => x.uid === q.uid), k = c && !c.down && c.hp > 0 ? Math.max(F.keep, c.hp / c.maxHp) : F.keep;
  if (c) { leave(state, c); state.field = state.field.filter((x) => x !== c); const i = state.seats.indexOf(c.uid); if (i >= 0) state.seats[i] = null; }
  for (const [u, s] of [[q.a, q.sa], [q.b, q.sb]]) { const seat = s != null && state.seats[s] == null ? s : state.seats.indexOf(null); if (seat < 0) continue; state.seats[seat] = u.uid; u.seat = seat; state.field.push(u); enter(u); u.down = false; u.hp = Math.max(1, u.maxHp * k); u.gauge = 0.4; }
  const B = state.clBook, m = B?.[q.uid]; if (m) { for (const u of [q.a, q.b]) { const t = (B[u.uid] ??= {}); for (const f in m) if (typeof m[f] === 'number') t[f] = (t[f] ?? 0) + m[f] * (q.taste ? 1 : 0.5); } delete B[q.uid]; }
  state.events.push({ type: 'unfuse', uid: q.uid, a: q.a.uid, b: q.b.uid, taste: q.taste }); return true;
}
export function tickFuse(state, data, enter) { const q = state.fuse; if (!q) return; if (q.taste && state.hanta?.beat === 'face') q.until = state.time + q.dur; const c = state.field.find((x) => x.uid === q.uid); if (!c || c.down || c.hp <= 0 || state.time >= q.until) splitNow(state, data, enter); }
// 시안 2 「맛보기」: 첫 교전을 이미 진키메라로 시작하고, 시간이 다 되면 어린 두 친구로 풀림. 그 짝이 이번 판의 목표가 됨. 장면이 state.tasteDue를 켠 판에서만(prologue.js goalStart: 사람마다 한 번)
export const tasteCfg = (data) => { const T = data?.config?.meet?.taste; return T ? { dur: 14, ...(T === true ? {} : T) } : null; };
export function tastePair(state, data) {
  const L = state.field.filter((u) => u.kind === 'base' && !u.companion && !u.legend && !u.down && !u.resting), want = state.destiny?.ids;
  const ok = (a, b) => a && b && a.speciesId !== b.speciesId && data.recipeByPair[pairKey(a.speciesId, b.speciesId)];
  if (want) { const p = want.map((id) => L.find((u) => u.speciesId === id)); if (ok(...p)) return p; }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (ok(L[i], L[j])) return [L[i], L[j]];
  return null;
}
/** 첫 교전이 시작될 때 부름 */
export function tasteStart(state, data, make, enter) { const T = tasteCfg(data); if (!T || state.duel || state.enc || state.tasted || !state.tasteDue) return false; state.tasted = true; const r = fuseNow(state, data, make, enter, T); if (r.ok) { state.fuse.until = state.time + T.dur; state.destiny = { ids: r.unit.parts.slice(), mine: true }; r.unit.gauge = 1; } return r.ok; }
