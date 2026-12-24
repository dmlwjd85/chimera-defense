// 실시간 대결에서 싸우는 동안 누르는 것(함성) 맞추기(2026-12-25).
// 두 기기는 같은 판을 1/60초 고정 간격으로 따로 돌림. 누른 것은 '몇 번째 칸(tick)에서'로 주고받음:
//  · 누르면 lead칸 뒤에 터지게 잡아 둠(그 사이 친구 기기에 닿으면 두 기기가 같은 칸에서 함께 터짐)
//  · 늦게 닿으면(이미 지난 칸) 갖고 있던 옛 상태로 되돌아가 그 칸에서 터뜨리고 지금 칸까지 다시 계산 → 결과가 같아짐
import { snapshotRun, restoreRun } from './runSave.js';
import { tickGauntlet, duelShout } from './gauntlet.js';

export const SYNC = { step: 1 / 60, lead: 40, every: 30, keep: 24 };

export function makeSync(state, data) {
  return { state, data, tick: 0, inputs: [], keys: [{ tick: 0, snap: snapshotRun(state) }], redo: 0 };
}
const applyAt = (S, st, tick) => { for (const i of S.inputs) if (i.tick === tick) duelShout(st, S.data, i.side); };

/** 한 칸 나아감 */
export function syncStep(S) {
  if (S.state.phase !== 'fight') return false;
  applyAt(S, S.state, S.tick);
  tickGauntlet(S.state, S.data, SYNC.step); S.tick++;
  if (S.tick % SYNC.every === 0 && S.state.phase === 'fight') { S.keys.push({ tick: S.tick, snap: snapshotRun(S.state) }); if (S.keys.length > SYNC.keep) S.keys.splice(1, 1); }   // 맨 처음 상태는 늘 남김
  return true;
}
/** 내가 누름 → 보낼 것 { side, tick }. 이미 눌렀으면 null */
export function syncPress(S, side) {
  if (S.state.phase !== 'fight' || S.inputs.some((i) => i.side === side)) return null;
  const x = { side, tick: S.tick + SYNC.lead };
  S.inputs.push(x);
  return x;
}
/** 친구 것이 도착. 지난 칸이면 되돌려 다시 계산. 돌려주는 값: 다시 계산했으면 true */
export function syncReceive(S, x) {
  if (!x || S.inputs.some((i) => i.side === x.side)) return false;
  S.inputs.push({ side: x.side, tick: x.tick });
  if (x.tick >= S.tick) return false;
  const to = S.tick, at = S.keys.findLastIndex((k) => k.tick <= x.tick), key = S.keys[Math.max(0, at)];
  const st = restoreRun(key.snap, S.data), ended = S.state.phase !== 'fight';
  S.keys = S.keys.slice(0, Math.max(0, at) + 1);
  for (let t = key.tick; t < to && st.phase === 'fight'; t++) {
    applyAt(S, st, t); tickGauntlet(st, S.data, SYNC.step);
    if ((t + 1) % SYNC.every === 0 && st.phase === 'fight') S.keys.push({ tick: t + 1, snap: snapshotRun(st) });
  }
  // 다시 계산한 사이의 연출은 버리고, 이미 끝나 있었거나 이번에 끝난 판의 끝 알림만 남김
  const end = st.events.filter((e) => ['encWin', 'encLose', 'regroup', 'duelFoeSwap'].includes(e.type));
  st.events = [...(ended ? [] : end), ...(st.duel.shout[x.side] ? [] : [{ type: 'duelShout', side: x.side, heal: 0, late: true }])];
  adopt(S.state, st);
  S.redo++;
  return true;
}

/** 화면이 들고 있는 동물·적 객체는 그대로 두고 속만 바꿔 넣음 */
export function adopt(old, neu) {
  const by = (list, k) => new Map((list ?? []).filter(Boolean).map((x) => [x[k], x]));
  const uo = by([...old.field, ...old.bench], 'uid'), eo = by(old.enemies, 'eid');
  const into = (map, k) => (x) => { if (!x) return x; const o = map.get(x[k]); if (!o) return x; for (const p of Object.keys(o)) if (!(p in x)) delete o[p]; return Object.assign(o, x); };
  const n = { ...neu, field: neu.field.map(into(uo, 'uid')), bench: neu.bench.map(into(uo, 'uid')), enemies: neu.enemies.map(into(eo, 'eid')) };
  for (const p of Object.keys(old)) if (!(p in n)) delete old[p];
  Object.assign(old, n);
  return old;
}
