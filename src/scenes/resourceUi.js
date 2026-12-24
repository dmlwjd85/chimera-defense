// 재화를 누르면 '모으는 곳 · 쓰는 곳'을 큰 글자 창으로(2026-12-24). 내용은 logic/resources.js, 창은 자세히 보기(readingUi.js)와 같은 것을 쓴다.
import { style } from './ui.js';
import { PAL, TXT, TYPE, BORDER } from './tokens.js';
import { readDetails } from './readingUi.js';
import { resourceInfo } from '../logic/resources.js';
import { buildData } from '../logic/data.js';

const MARK = 10;   // ? 표시 반지름
const TOUCH = 44;  // 누르는 자리 최소 높이

export function showResource(scene, key) {
  const data = scene.D ?? scene.data2 ?? buildData(scene.registry.get('raw'));
  const info = resourceInfo(key, scene.registry.get('save'), data, scene.state ?? null);
  if (info) readDetails(scene, info.title, info.lines);
}

/** 누르는 자리(가운데 x·y, 너비, 높이) + 누를 수 있다는 작은 ? 표시. 만든 것 배열을 돌려줌(화면이 지울 때 씀) */
export function resourceZone(scene, key, x, y, w, h, { depth = 10, mark = null } = {}) {
  const zone = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).setDepth(depth + 1);
  zone.on('pointerdown', (p, lx, ly, ev) => { ev?.stopPropagation?.(); showResource(scene, key); });
  if (!mark) return [zone];
  const g = scene.add.graphics().setDepth(depth);
  g.fillStyle(PAL.ink, 0.92).fillCircle(mark[0], mark[1], MARK);
  g.lineStyle(BORDER.outline, PAL.rim, 1).strokeCircle(mark[0], mark[1], MARK - 1);
  const q = scene.add.text(mark[0], mark[1], '?', style(TYPE.caption, TXT.title)).setOrigin(0.5).setDepth(depth);
  return [zone, g, q];
}

/** 이미 그린 글자를 누를 수 있게. 글자 오른쪽에 ? 를 붙이고, 가운데 맞춤 글자는 그만큼 왼쪽으로 옮겨 함께 가운데에 둔다 */
export function resourceText(scene, text, key, { depth = text.depth ?? 10, height = TOUCH } = {}) {
  const gap = 6, extra = gap + MARK * 2;
  text.x -= extra * text.originX;
  const left = text.x - text.displayWidth * text.originX, mid = text.y + text.displayHeight * (0.5 - text.originY);
  const width = text.displayWidth + extra;
  return resourceZone(scene, key, left + width / 2, mid, width + 12, height, { depth, mark: [left + width - MARK, mid] });
}

/** 받은 것 한 줄(결과 화면): [[글자, 재화 이름]]을 가운데로 늘어놓음. 이름이 있는 것은 누르면 모으는 곳. max보다 길면 함께 줄임 */
export function resourceRow(scene, x, y, items, textStyle, { max = 1100, height = TOUCH, gap = 30, depth = 10 } = {}) {
  const texts = items.map(([label]) => scene.add.text(0, y, label, textStyle).setOrigin(0, 0.5).setDepth(depth));
  const full = (k) => texts.reduce((n, t, i) => n + t.width * k + (items[i][1] ? 6 + MARK * 2 : 0), 0) + gap * (texts.length - 1);
  const w0 = full(1), fixed = full(0), k = w0 > max ? Math.max(0.4, (max - fixed) / (w0 - fixed)) : 1;
  let at = x - full(k) / 2;
  texts.forEach((t, i) => {
    t.setScale(k).setX(at);
    if (items[i][1]) resourceText(scene, t, items[i][1], { depth, height });
    at += t.width * k + (items[i][1] ? 6 + MARK * 2 : 0) + gap;
  });
  return texts;
}
