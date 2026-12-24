// 실시간 대결(2026-12-09) 규칙 쪽: 라운드 번호, 손님 고른 것 넣기, 상태 지문(두 기기 비교용), 덱 코드로 대결 준비
import { decodeDeck, duelData } from './duel.js';
import { foeSwap } from './duelRules.js';

export const LIVE = { step: 1 / 60, maxSteps: 12, prepSec: 40, waitSec: 15 };

/** 지금 정비 중인(다음에 싸울) 라운드 번호 1~ */
export const liveRound = (s) => (s?.wins ?? 0) + (s?.losses ?? 0) + 1;

/** 손님 작전·자리·교체(진 라운드 뒤 한 마리)를 판에 넣음(방장 기기에서, 올리기 전에). 교체는 자리보다 먼저 */
export function applyGuestPick(s, pick, data = null) {
  if (!s || !pick) return false;
  if (pick.swap && data) foeSwap(s, data, pick.swap.out, pick.swap.in);
  if (s.duel && ['front', 'hunt', 'guard'].includes(pick.plan)) s.duel.foePlan = pick.plan;
  const spec = s.plan?.[s.enc];
  if (!spec || !pick.seats) return false;
  const ids = new Set(spec.ids), used = new Set(), seats = {};
  for (const [id, k] of Object.entries(pick.seats)) if (ids.has(id) && Number.isInteger(k) && k >= 0 && k < 9 && !used.has(k)) { seats[id] = k; used.add(k); }
  spec.seats = { ...(spec.seats ?? {}), ...seats };
  return true;
}

/** 두 기기가 같은 판을 보는지 확인할 지문(체력·자리·점수) */
export function stateHash(s) {
  let h = 0;
  const add = (v) => { h = (Math.imul(h, 31) + Math.round((+v || 0) * 100)) | 0; };
  for (const u of s.field ?? []) if (u) { add(u.uid); add(u.hp); }
  for (const e of s.enemies ?? []) { add(e.eid); add(e.hp); }
  add(s.wins); add(s.losses); add(s.enc);
  return h >>> 0;
}

/** 방 정보 → 연전 장면에 넘길 대결 준비(왼쪽 = 방장 덱, 오른쪽 = 손님 덱). 못 읽으면 { error } */
export function liveSetup(room, data) {
  const h = decodeDeck(room?.host?.deck, data), g = decodeDeck(room?.guest?.deck, data);
  if (h.error || g.error) return { error: h.error ?? g.error };
  duelData(data, g);   // 미리 한 번 만들어 봄(잘못된 덱이면 여기서 터짐)
  return { host: h, foe: g };
}
