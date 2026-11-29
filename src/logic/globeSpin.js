// 승리 보상 화면의 지구본 연출(빙글빙글)은 같은 보상 화면 안에서 한 번만(2026-11-29).
// 먹이를 눌렀다가 다시 동물 카드로 돌아오면 연출 없이 바로 동물을 고르게 함.
// '다시 돌리기'로 후보가 새로 뽑히면(rerolls가 늘면) 그 후보는 새것이라 연출을 한 번 더 보여 줌.
export const globeNeedsSpin = (offer) => !!offer?.globe && offer.spunGen !== (offer.rerolls ?? 0);
export function markGlobeSpun(offer) { if (offer) offer.spunGen = offer.rerolls ?? 0; }

/**
 * 지구본 연출 한 판(2026-11-29 "다시 돌리기에서 멈춤").
 * 연출을 건너뛰거나 새 연출을 시작할 때 이전 판의 타이머를 반드시 지운다.
 * 지우지 않으면 이전 판의 '끝' 타이머가 새 연출을 중간에 닫고,
 * 새 연출의 덮개(화면을 가리는 막)가 남아 다시 돌리기·고르기 단추가 안 눌린다.
 */
export function beginGlobeSpinSession(prev) {
  endGlobeSpinSession(prev);
  return { gen: (prev?.gen ?? 0) + 1, timers: [], closed: false };
}
export const isGlobeSpinCurrent = (session, gen) => !!session && !session.closed && session.gen === gen;
export function endGlobeSpinSession(session) {
  if (!session || session.closed) return session;
  session.closed = true;
  for (const t of session.timers) { try { t.remove?.(); } catch { /* already gone */ } }
  session.timers.length = 0;
  return session;
}
