// 글자 속 이모지를 도트 아이콘으로 바꿔 그림(2026-12-25 "도트 톤이 완전 안 맞아서 이상한데 고해상도 도트로 싹 개편").
// 모든 Phaser 글자가 쓰는 캔버스의 measureText·fillText·strokeText를 감싸므로, 화면 파일은 예전처럼 글자에 이모지를 적으면 됨.
// 그림판 = assets/ui/dot-icons.png(tools/uidot/export.py), 자리표 = icoMap.js. 표에 없는 이모지는 기기 글꼴 그대로.
import { ICO_ROWS, ICO_AT } from './icoMap.js';

let sheet = null;
export const setIconSheet = (img) => { sheet = img ?? null; };
export const iconSheetOn = () => !!sheet;
export const hasDotIcon = (ch) => ch in ICO_AT;
const SKIP = new Set(['\uFE0F', '\uFE0E']);
const cache = new Map();
/** 글 → [글자 조각 | {ico}] (아이콘이 하나도 없으면 null) */
export function splitIcons(s) {
  if (typeof s !== 'string' || !s) return null;
  let r = cache.get(s);
  if (r !== undefined) return r;
  const out = []; let buf = '', n = 0;
  for (const ch of s) {
    const i = ICO_AT[ch];
    if (i !== undefined) { if (buf) out.push(buf); buf = ''; out.push({ ico: i }); n++; continue; }
    if (SKIP.has(ch) && !buf && n) continue;   // 아이콘 바로 뒤의 그림글자 표시
    buf += ch;
  }
  if (buf) out.push(buf);
  r = n ? out : null;
  if (cache.size > 1500) cache.clear();
  cache.set(s, r);
  return r;
}
const px = (ctx) => { const m = /([\d.]+)px/.exec(ctx.font); return m ? +m[1] : 16; };
/** 글자 크기·선명도에 맞는 칸 수: 한 칸 = 화면 한 칸으로 찍을 수 있는 가장 가까운 것 */
export function iconSize(font, res = 1) {
  const want = font * 1.16 * res, max = font * 1.3 * res;
  let best = ICO_ROWS[0];
  for (const r of ICO_ROWS) if (r[0] <= max && Math.abs(r[0] - want) <= Math.abs(best[0] - want)) best = r;
  const k = best[0] < want * 0.8 ? Math.max(1, Math.round(want / best[0])) : 1;   // 아주 큰 글자는 정수배
  return { row: best, dots: best[0], draw: (best[0] * k) / res };
}
const GAP = 0.05;

/** 캔버스 문맥 하나를 감쌈. getRes() = 그 글자의 선명도(resolution) */
export function dotContext(ctx, getRes = () => 1) {
  if (ctx.__dotRes) { ctx.__dotRes = getRes; return ctx; }
  ctx.__dotRes = getRes;
  const measure = ctx.measureText.bind(ctx), fill = ctx.fillText.bind(ctx), stroke = ctx.strokeText.bind(ctx);
  const parts = (s) => (sheet ? splitIcons(s) : null);
  const adv = (f) => iconSize(f, ctx.__dotRes()).draw + f * GAP * 2;
  ctx.measureText = (s) => {
    const p = parts(s); if (!p) return measure(s);
    const f = px(ctx), a = adv(f); let w = 0;
    for (const q of p) w += typeof q === 'string' ? measure(q).width : a;
    return { width: w };
  };
  const run = (s, x, y, f0, icons) => {
    const p = parts(s); if (!p) return f0(s, x, y);
    const f = px(ctx), S = iconSize(f, ctx.__dotRes()), res = ctx.__dotRes(), a = S.draw + f * GAP * 2;
    let w = 0; if (ctx.textAlign === 'center' || ctx.textAlign === 'right' || ctx.textAlign === 'end') { for (const q of p) w += typeof q === 'string' ? measure(q).width : a; x -= ctx.textAlign === 'center' ? w / 2 : w; }
    const al = ctx.textAlign; if (al === 'center' || al === 'right' || al === 'end') ctx.textAlign = 'left';
    const mid = ctx.textBaseline === 'middle' ? y : ctx.textBaseline === 'top' ? y + f * 0.5 : y - f * 0.36;
    for (const q of p) {
      if (typeof q === 'string') { f0(q, x, y); x += measure(q).width; continue; }
      if (icons) {
        const [n, top, per] = S.row, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
        const dx = Math.round((x + f * GAP) * res) / res, dy = Math.max(-1e4, Math.round((mid - S.draw / 2) * res) / res);
        ctx.drawImage(sheet, (q.ico % per) * n, top + Math.floor(q.ico / per) * n, n, n, dx, dy, S.draw, S.draw);
        ctx.imageSmoothingEnabled = sm;
      }
      x += a;
    }
    ctx.textAlign = al;
  };
  // 글자 바탕색(이름표): 모서리를 깎고 위에 빛·아래에 그늘
  const rect = ctx.fillRect.bind(ctx);
  ctx.fillRect = (x, y, w, h) => {
    const res = ctx.__dotRes(), W = ctx.canvas.width / res, H = ctx.canvas.height / res;
    if (x || y || w < W - 1 || H < 14) return rect(x, y, w, h);
    const c = ctx.fillStyle; rect(2, 0, W - 4, H); rect(0, 2, W, H - 4); rect(1, 1, W - 2, H - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; rect(3, 1, W - 6, 1); ctx.fillStyle = 'rgba(18,8,24,0.34)'; rect(2, H - 2, W - 4, 2); ctx.fillStyle = c;
  };
  ctx.fillText = (s, x, y) => run(s, x, y, fill, true);
  ctx.strokeText = (s, x, y) => run(s, x, y, stroke, false);
  return ctx;
}

/** 모든 Phaser 글자에 걸기(textTheme.installTextTheme가 부름) */
export function installDotText(Phaser) {
  const P = Phaser.GameObjects.Text.prototype;
  if (P.__dots) return; P.__dots = true;
  const up = P.updateText;
  P.updateText = function () { const st = this.style; if (this.context) dotContext(this.context, () => st?.resolution || 1); return up.call(this); };
}
