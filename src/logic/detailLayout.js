// 동물 상세보기 창 자리(2026-11-29). 화면과 시험을 한 곳에서 맞춤.
// 탭 단추 아래를 충분히 띄워, '⚔ 기술' 단추와 '⚔ 싸울 때 쓰는 기술' 제목이 겹치지 않게 함.
export const DEPTH = 3400;   // 딜 미터 카드(3300)보다 위
export const PX = 130, PY = 64, PW = 1020, PH = 592;
export const TAB_Y = PY + 84, TAB_H = 36, TAB_GAP = 36;
export const CX = 470, CY = TAB_Y + TAB_H / 2 + TAB_GAP, CW = 650, CH = 384;
export const tabBottom = () => TAB_Y + TAB_H / 2;
