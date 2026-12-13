// 장으로 넘겨 보기(2026-12-13 사용자 "도감 스크롤은 페이지로 나눠서 보게 해줘. 스크롤이 뻑뻑해"): 도감이 씀.
// - 내용을 한 판(container)에 모으고, 칸이 잘리지 않는 자리에서 장을 나눔(셈은 logic/paging.js)
// - ◀ 이전 / 다음 ▶ 단추, 옆·위아래로 쓸어 넘기기, 마우스 휠로 넘김
// - 그 장에 없는 칸은 안 그리고 누를 수도 없음
// - 쓸어 넘기는 중에 칸을 눌러도 열리지 않게 scene.scrollDragged 표시(smoothScroll.js 와 같은 약속)
import { button, style } from './ui.js';
import { sfx } from './sfx.js';
import { pageBreaks, onPage, clampPage } from '../logic/paging.js';

/**
 * objs를 [x, top, w, h] 창 안에서 장으로 나눠 보여 줌.
 * @param rects   칸 자리 [{ y, h }] — 그림(graphics)은 크기를 알 수 없어서, 칸이 어디서 시작하는지 따로 받음
 * @param page    처음 열 장(0부터)
 * @param nav     { x, y } 장 넘기는 단추 가운데 자리
 * @param blocked () => true 인 동안은 휠·쓸기로 안 넘어감(위에 창이 떠 있을 때)
 * @returns {{ box, go(n), page, count }}
 */
export function makePagedView(scene, objs, { x = 40, top = 136, w = 1200, h = 506, rects = [], page = 0, nav = { x: 1090, y: 46 }, blocked = () => false, onChange = null } = {}) {
  const box = scene.add.container(0, 0);
  const items = [];
  // 칸 줄(같은 높이에 놓인 칸들)마다 위·아래. 칸 안에 든 글자·그림은 그 칸을 따라감:
  // 글이 칸 아래로 조금 넘쳐도 장을 끊는 자리는 칸 위쪽 그대로이고, 다음 장 머리에 글 꼬리가 비치지 않음
  const rows = [...new Map(rects.map((r) => [`${r.y}|${r.h}`, { t: r.y, b: r.y + r.h }])).values()];
  const rowOf = (t) => rows.find((r) => t >= r.t - 0.5 && t < r.b - 0.5) ?? null;
  for (const o of objs) {
    box.add(o);
    const b = o.getBounds?.();
    const row = b ? rowOf(b.top) : null;
    items.push(b ? { o, t: row ? row.t : b.top, b: row ? row.b : b.bottom, inRow: !!row, vis: o.visible !== false } : { o, t: null, b: null, vis: o.visible !== false });
  }
  const sized = [...items.filter((it) => it.t != null && !it.inRow), ...rows];
  const winBottom = top + h + 6;
  const first = sized.length ? Math.min(...sized.map((it) => it.t)) : top;
  const margin = Math.max(0, Math.min(24, first - top));   // 다음 장부터 위쪽에 두는 여백(첫 장 여백과 같게, 많아야 24)
  const pages = pageBreaks(sized, winBottom - (top + margin), winBottom);   // 첫 장은 내용을 제자리에 그림(가운데 놓인 안내 글이 위로 딸려 올라가지 않게)
  const shape = scene.make.graphics({ add: false });
  box.setMask(shape.createGeometryMask());
  scene.scrollDragged = false;

  let cur = -1, label = null, prev = null, next = null;
  const show = (n, quiet = false) => {
    const k = clampPage(n, pages.length);
    if (k === cur) return;
    const pg = pages[k], off = k === 0 ? 0 : top + margin - pg.start, last = k === pages.length - 1;
    box.y = Math.round(off);
    // 가림막: 이 장 범위만 보이게(앞 장 끝·다음 장 머리가 비치지 않게)
    const y0 = k === 0 ? top - 4 : top + margin - 3;
    const y1 = last ? winBottom : Math.min(winBottom, Math.round(pg.end + off) - 1);
    shape.clear().fillStyle(0xffffff).fillRect(x, y0, w, Math.max(1, y1 - y0));
    for (const it of items) {
      if (!it.vis || it.t == null) continue;
      const on = onPage(it, pg);
      if (it.o.visible !== on) it.o.setVisible(on);
    }
    const moved = cur >= 0;
    cur = k;
    label?.setText(`${k + 1} / ${pages.length}`);
    prev?.setEnabled(k > 0); next?.setEnabled(!last);
    if (moved && !quiet) { try { sfx('page'); } catch { /* 소리가 안 돼도 장은 넘어감 */ } box.setAlpha(0.35); scene.tweens.add({ targets: box, alpha: 1, duration: 140 }); }
    if (moved) onChange?.(k);
  };

  const api = { box, go: (n) => show(n), get page() { return Math.max(0, cur); }, count: pages.length };
  if (pages.length > 1) {
    prev = button(scene, nav.x - 100, nav.y, 116, 40, '◀ 이전', () => show(cur - 1), { size: 16, variant: 'secondary' });
    next = button(scene, nav.x + 100, nav.y, 116, 40, '다음 ▶', () => show(cur + 1), { size: 16, variant: 'secondary' });
    label = scene.add.text(nav.x, nav.y, '', style(18, '#ffe2b8', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(11);
  }
  show(page, true);
  if (pages.length <= 1) return api;

  // 쓸어 넘기기 · 휠
  const wp = (p) => scene.cameras.main.getWorldPoint(p.x, p.y);
  const inside = (p) => { const q = wp(p); return q.y > top - 6 && q.y < winBottom && q.x > x && q.x < x + w; };
  let drag = null, wheelAt = -1e9;
  scene.input.on('wheel', (p, o, dx, dy) => {
    if (blocked() || Math.abs(dy) < 1 || scene.time.now - wheelAt < 260) return;
    wheelAt = scene.time.now; show(cur + (dy > 0 ? 1 : -1));
  });
  scene.input.on('pointerdown', (p) => {
    scene.scrollDragged = false; drag = null;
    if (blocked() || !inside(p)) return;
    const q = wp(p); drag = { x0: q.x, y0: q.y, dx: 0, dy: 0 };
  });
  scene.input.on('pointermove', (p) => {
    if (!drag || !p.isDown) return;
    const q = wp(p); drag.dx = q.x - drag.x0; drag.dy = q.y - drag.y0;
    if (Math.max(Math.abs(drag.dx), Math.abs(drag.dy)) > 14) scene.scrollDragged = true;
  });
  const up = () => {
    if (!drag) return;
    const d = Math.abs(drag.dx) >= Math.abs(drag.dy) ? drag.dx : drag.dy;   // 옆으로든 위아래로든 더 많이 민 쪽
    const moved = scene.scrollDragged && Math.abs(d) > 60;
    drag = null;
    if (moved) show(cur + (d < 0 ? 1 : -1));
  };
  scene.input.on('pointerup', up);
  scene.input.on('pointerupoutside', up);
  return api;
}
