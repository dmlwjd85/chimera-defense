// 자라는 장면의 시간표와 자리(2026-12-27). 숫자만, 그림은 scenes/growthShow.js. 시험 tests/growMoment.test.js
/** 시간표(초): 인사 → 빛 모임 → 실루엣 → 펑 → 이름 → 끝. 뒤 친구는 late초씩 늦게 */
export const GROW_T = { hello: 0.55, gather: 0.5, morph: 1.15, show: 1.35, late: 0.28 };
/** 실루엣이 t초(0~morph)에 자란 쪽인가: 바뀌는 사이가 점점 짧아짐. 마지막은 늘 자란 쪽 */
export function morphSide(t, whole = GROW_T.morph) { let at = 0, gap = 0.27, side = false; while (at + gap < Math.min(t, whole)) { at += gap; gap = Math.max(0.055, gap * 0.76); side = !side; } return t >= whole - 0.08 ? true : side; }
/** 몇 마리든 한 화면에: 가운데 자리와 크기 */
export function growSpots(n) { const k = Math.min(4, Math.max(1, n)), gap = [0, 0, 420, 350, 285][k], size = [0, 250, 215, 185, 160][k]; return Array.from({ length: k }, (_, i) => ({ x: Math.round(640 + (i - (k - 1) / 2) * gap), size })); }
