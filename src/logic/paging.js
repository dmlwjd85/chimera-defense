// 장(페이지) 나누기 규칙(2026-12-13): 세계 지도는 한 장에 12칸, 도감은 스크롤 대신 장으로 넘겨 봄.
// 화면은 scenes/StageSelectScene.js · scenes/pagedView.js — 여기는 셈(순수 함수)만.

/** 세계 지도 한 장에 들어가는 스테이지 칸 수(4×3) */
export const STAGE_PAGE = 12;

/** n개를 per개씩 나누면 몇 장인지(빈 목록도 1장) */
export const pageCount = (n, per) => Math.max(1, Math.ceil(Math.max(0, n) / per));

/** i번째 칸이 몇 번째 장(0부터)에 있는지 */
export const pageOfIndex = (i, per) => Math.floor(Math.max(0, i) / per);

/** page번째 장의 칸 범위 [from, to) */
export function pageRange(n, page, per) {
  const from = Math.max(0, page) * per;
  return [Math.min(n, from), Math.min(n, from + per)];
}

/** 장 번호를 0 ~ 장수-1 안으로 */
export const clampPage = (page, count) => Math.max(0, Math.min(Math.max(1, count) - 1, Math.round(Number(page) || 0)));

/**
 * 세로로 긴 내용을 창 높이(h)에 맞춰 장으로 나눔. 칸이 반으로 잘리지 않게 칸 위쪽에서만 끊는다.
 * @param {{t:number,b:number}[]} items 물건마다 위(t)·아래(b) 좌표
 * @param {number} h 한 장에 보이는 높이
 * @param {number|null} firstLimit 첫 장이 끝나는 좌표(첫 장은 내용을 제자리에 그리므로 창 아래 끝). 없으면 시작 + h
 * @returns {{start:number,end:number}[]} 장마다 내용 좌표 범위 [start, end)
 *
 * - 창보다 큰 물건(뒷판 같은 것)은 끊는 자리를 정할 때 빼고, 걸치는 장마다 잘려서 보인다.
 * - 한 줄이 창보다 길어서 깨끗이 끊을 자리가 없으면 창 높이에서 그냥 끊는다(멈추지 않게).
 */
export function pageBreaks(items, h, firstLimit = null) {
  const all = (items ?? []).filter((it) => Number.isFinite(it?.t) && Number.isFinite(it?.b) && it.b > it.t);
  if (!all.length || !(h > 0)) return [{ start: 0, end: 0 }];
  const small = all.filter((it) => it.b - it.t <= h);
  const use = small.length ? small : all;
  const bottom = Math.max(...all.map((it) => it.b));
  const pages = [];
  let start = Math.min(...use.map((it) => it.t));
  for (let guard = 0; guard < 500; guard++) {
    const limit = guard === 0 && Number.isFinite(firstLimit) && firstLimit > start + 1 ? firstLimit : start + h;
    if (bottom <= limit + 0.5) { pages.push({ start, end: bottom }); break; }
    // 끊는 자리: 창 끝에 걸친 칸이 있으면 그 칸 위로 올림(위로 올린 자리에 또 걸친 칸이 있으면 한 번 더)
    let cut = limit;
    for (let k = 0; k < 50; k++) {
      const over = small.filter((it) => it.t < cut - 0.5 && it.b > cut + 0.5 && it.t > start + 0.5);
      if (!over.length) break;
      cut = Math.min(...over.map((it) => it.t));
    }
    if (!(cut > start + 1)) cut = limit;
    // 다음 장은 끊은 자리 아래에서 처음 나오는 칸부터
    const next = use.filter((it) => it.t >= cut - 0.5).map((it) => it.t);
    const nextStart = next.length ? Math.min(...next) : cut;
    pages.push({ start, end: Math.min(cut, nextStart) });
    if (!next.length && bottom <= cut + 0.5) break;
    start = Math.max(nextStart, start + 1);
  }
  return pages;
}

/** 물건이 그 장에 보이는지: 장 범위와 겹치면 보임(끊는 자리에 딱 붙은 것은 다음 장) */
export const onPage = (it, pg) => it.b > pg.start + 0.5 && it.t < pg.end - 0.5;
