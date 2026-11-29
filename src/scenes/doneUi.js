// 완료된 단추·글자의 색. 규칙은 logic/doneState.js, 그림만 여기서.
import { VIEW, doneLabel } from '../logic/doneState.js';

export const DONE_BTN = { fill: 0x2a3330, stroke: 0x6a8a72, color: '#c5d9cc' };
export const DONE_TEXT = '#9cbb9a';

export function menuLabel(view, openLabel, doneBase) {
  return view === VIEW.DONE ? doneLabel(doneBase ?? openLabel) : openLabel;
}
