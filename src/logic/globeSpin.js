// 승리 보상 화면의 지구본 연출(빙글빙글)은 같은 보상 화면 안에서 한 번만(2026-11-29).
// 먹이를 눌렀다가 다시 동물 카드로 돌아오면 연출 없이 바로 동물을 고르게 함.
// '다시 돌리기'로 후보가 새로 뽑히면(rerolls가 늘면) 그 후보는 새것이라 연출을 한 번 더 보여 줌.
export const globeNeedsSpin = (offer) => !!offer?.globe && offer.spunGen !== (offer.rerolls ?? 0);
export function markGlobeSpun(offer) { if (offer) offer.spunGen = offer.rerolls ?? 0; }
