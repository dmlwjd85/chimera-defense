import { phoneLayout, phoneButtonSize } from '../logic/reading.js';
// Shared drawing helpers for all scenes (placeholder art: shapes and text, swappable for images later).
import Phaser from 'phaser';
import { FONT, FONT_TITLE } from '../text.js';
import { PAL, TXT, RADIUS, BORDER, SHADOW, SPACE, TYPE, STROKE } from './tokens.js';
import { slimeDot, dotDataFor } from './rigs.js';
import { STILLS } from './stillRows.js';
import { autoTint } from '../logic/genes.js';
import { sfx, unlockAudio } from './sfx.js';   // 단추 누를 때 소리(2026-11-29: 이 줄이 빠져 모든 단추가 먹통이었음)

// ── UI 2차(2026-12-06): 모든 화면이 쓰는 공용 부품. 색·크기·두께는 tokens.js 값만 쓴다(규칙: docs/UI_규칙.md) ──
export const COLORS = { bg: PAL.s0, panel: PAL.s1, line: PAL.s3, accent: PAL.primary, good: PAL.success, bad: PAL.warning, flip: 0x5dade2, gold: PAL.gold };
export const hex = (h) => Phaser.Display.Color.HexStringToColor(h ?? '#888888').color;
export const style = (size, color = TXT.main, extra = {}) => ({ fontSize: `${size}px`, color, fontFamily: FONT, ...extra });
export const titleStyle = (size, color = TXT.title, extra = {}) => ({ fontSize: `${size}px`, color, fontFamily: FONT_TITLE, stroke: TXT.ink, strokeThickness: STROKE.title, ...extra });

// 단추 종류: primary(주홍·화면에 하나뿐인 주요 행동) · secondary(자두·보통) · jade(비취·확인/좋은 일) · danger(빨강·지우기/되돌리기) · ghost(작은 아이콘 단추) · tab(탭 꺼짐)
export const VARIANTS = {
  primary: { mid: 0xf0703c, hi: 0xffa66c, lo: 0xa63f1b },
  secondary: { mid: 0x67508a, hi: 0x8c74b0, lo: 0x3d2b56 },
  jade: { mid: 0x26a08c, hi: 0x5fd2bc, lo: 0x14665a },
  danger: { mid: 0xd4423f, hi: 0xff7d70, lo: 0x872126 },
  ghost: { mid: 0x3f2f55, hi: 0x5b4776, lo: 0x251a33 },
  tab: { mid: 0x45355c, hi: 0x5a4876, lo: 0x2a1f3a },
  off: { mid: 0x5a5266, hi: 0x6e6680, lo: 0x37313f },
};
/** 예전 화면이 넘기던 채움 색(fill) → 단추 종류. 화면 파일은 되도록 opts.variant로 직접 고른다 */
export function variantOf(fill) {
  if (fill == null) return 'secondary';
  const c = Phaser.Display.Color.IntegerToColor(fill);
  const h = c.h * 360, s = c.s, l = c.v * (1 - s / 2);
  if (l < 0.2 || s < 0.18) return l < 0.14 ? 'ghost' : 'secondary';
  if (h < 14 || h >= 340) return 'danger';
  if (h < 56) return 'primary';
  if (h < 190) return 'jade';
  if (h < 235 && s > 0.5 && l > 0.38) return 'primary';   // 예전 밝은 파랑(▶ 출발·▶ 지도)은 주요 행동이었음
  return 'secondary';
}
const shift = (c, k) => { const o = Phaser.Display.Color.IntegerToColor(c); return k >= 0 ? o.brighten(k).color : o.darken(-k).color; };

/** 입체 단추 한 개 그리기(그래픽스에): 아래 그림자 → 짙은 테두리 → 아랫단(두께) → 윗면(위가 밝은 2단) → 윗줄 빛 */
export function drawButton(g, x0, y0, w, h, v, { hover = false, down = false, r = RADIUS.md } = {}) {
  const C = VARIANTS[v] ?? VARIANTS.secondary;
  const lip = h >= 30 ? SHADOW.lip : 3, off = down ? lip - 1 : 0, rr = Math.min(r, h / 2), ri = Math.max(2, rr - 2);
  const mid = hover ? shift(C.mid, 8) : C.mid, hi = hover ? shift(C.hi, 6) : C.hi;
  g.fillStyle(PAL.shade, down ? 0.2 : SHADOW.alpha).fillRoundedRect(x0, y0 + (down ? 2 : 4), w, h, rr);
  g.fillStyle(PAL.ink, 1).fillRoundedRect(x0, y0, w, h, rr);
  g.fillStyle(C.lo, 1).fillRoundedRect(x0 + 2, y0 + 2, w - 4, h - 4, ri);
  const fy = y0 + 2 + off, fh = h - 4 - lip;
  g.fillStyle(mid, 1).fillRoundedRect(x0 + 2, fy, w - 4, fh, ri);
  g.fillStyle(hi, 1).fillRoundedRect(x0 + 2, fy, w - 4, Math.max(ri * 2, Math.round(fh * 0.5)), { tl: ri, tr: ri, bl: 0, br: 0 });
  g.fillStyle(mid, 1).fillRect(x0 + 2, fy + Math.round(fh * 0.5), w - 4, Math.max(1, Math.round(fh * 0.12)));
  g.fillStyle(0xffffff, hover ? 0.5 : 0.38).fillRect(x0 + 2 + ri, fy + 2, w - 4 - ri * 2, 2);
  return { lip, off };
}

/** 공용 단추. opts: variant(종류) · size(글자) · tip(도움말) · depth · icon(앞 글자) · color(글자 색). 돌려줌 { bg, text, zone, set, setEnabled, setVisible, setVariant, destroy } */
export function button(scene, x, y, w, h, label, onClick, opts = {}) {
  const depth = opts.depth ?? 10;
  const g = scene.add.graphics().setDepth(depth);
  let v = opts.variant ?? variantOf(opts.fill);
  const x0 = x - w / 2, y0 = y - h / 2;
  const phone = phoneLayout();
  const requested = opts.size ?? (h >= 44 ? TYPE.label : TYPE.body);
  const size = phone ? phoneButtonSize(h, requested) : requested;
  const text = scene.add.text(x, y, label, titleStyle(size, opts.color ?? TXT.main, { align: 'center', strokeThickness: STROKE.text })).setOrigin(0.5).setDepth(depth + 1);
  const fit = () => {
    if (phone) text.setScale(Math.min(1, (w-10)/Math.max(1,text.width), (h-6)/Math.max(1,text.height)));
  };
  fit();
  text.setShadow(0, 2, '#1c1024', 0, true, false);
  let enabled = true, hover = false, down = false, ox = 0, oy = 0;   // ox·oy: moveTo로 옮긴 만큼
  const draw = () => {
    g.clear();
    const m = drawButton(g, x0, y0, w, h, enabled ? v : 'off', { hover: hover && enabled, down: down && enabled, r: opts.r ?? RADIUS.md });
    text.setY(y + oy - m.lip / 2 + m.off);
  };
  draw();
  const zone = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).setDepth(depth + 1);
  zone.on('pointerover', () => { hover = true; draw(); if (opts.tip) showTip(scene, opts.tip, x + ox, y0 + oy - 8); });
  zone.on('pointerout', () => { hover = false; down = false; draw(); hideTip(scene); });
  zone.on('pointerup', () => { if (down) { down = false; draw(); } });
  zone.on('pointerdown', (p, lx, ly, ev) => {
    ev?.stopPropagation?.();
    if (!enabled) return;
    try { unlockAudio(); sfx('click'); } catch { /* 소리가 안 돼도 단추는 돌아감 */ }
    down = true; draw();
    scene.time?.delayedCall?.(110, () => { if (down) { down = false; if (g.scene) draw(); } });
    onClick?.();
  });
  const api = {
    bg: g, text, zone,
    set(label2) { text.setText(label2); fit(); return api; },
    setEnabled(b) { if (b === enabled) return api; enabled = b; draw(); text.setAlpha(b ? 1 : 0.6); return api; },
    setVariant(nv) { v = nv; draw(); return api; },
    setVisible(b) { g.setVisible(b); zone.setVisible(b); text.setVisible(b); if (b) zone.setInteractive(); else zone.disableInteractive(); return api; },
    /** 가운데를 (nx, ny)로 옮김 */
    moveTo(nx, ny) { ox = nx - x; oy = ny - y; g.setPosition(ox, oy); zone.setPosition(nx, ny); text.setX(nx); draw(); return api; },
    get x() { return x + ox; },
    get y() { return y + oy; },
    destroy() { g.destroy(); zone.destroy(); text.destroy(); },
  };
  return api;
}

/** 탭 한 개(켜짐 = 주홍, 꺼짐 = 짙은 자두). 돌려줌 = button과 같고 setActive(b) 추가 */
export function tab(scene, x, y, w, h, label, active, onClick, opts = {}) {
  const b = button(scene, x, y, w, h, label, onClick, { ...opts, variant: active ? 'primary' : 'tab' });
  if (!active) b.text.setColor(TXT.sub);
  b.setActive = (on) => { b.setVariant(on ? 'primary' : 'tab'); b.text.setColor(on ? TXT.main : TXT.sub); return b; };
  return b;
}

/** 도움말 풍선(한 번에 하나) */
export function showTip(scene, msg, x, y) {
  hideTip(scene);
  const t = scene.add.text(0, 0, msg, style(TYPE.caption, TXT.main, { wordWrap: { width: 280 }, align: 'left', lineSpacing: 2 })).setDepth(5001);
  const w = t.width + SPACE.lg + 4, h = t.height + SPACE.md;
  const px = Math.max(8, Math.min(1272 - w, x - w / 2)), py = Math.max(8, y - h);
  const g = scene.add.graphics().setDepth(5000);
  g.fillStyle(PAL.shade, SHADOW.alpha).fillRoundedRect(px, py + 3, w, h, RADIUS.sm);
  g.fillStyle(PAL.ink, 0.97).fillRoundedRect(px, py, w, h, RADIUS.sm);
  g.fillStyle(PAL.s1, 1).fillRoundedRect(px + 2, py + 2, w - 4, h - 4, RADIUS.sm - 2);
  g.lineStyle(BORDER.inner, PAL.rim, 0.6).strokeRoundedRect(px + 3.5, py + 3.5, w - 7, h - 7, RADIUS.sm - 3);
  t.setPosition(px + (SPACE.lg + 4) / 2, py + SPACE.md / 2);
  scene.tipObjs = [g, t];
}
export function hideTip(scene) { scene.tipObjs?.forEach((o) => o.destroy()); scene.tipObjs = null; }

/** 뱃지·칩(둥근 알약). tip이 있으면 마우스를 올릴 때 풍선, onClick이 있으면 누를 수 있음(누르는 칩은 테두리가 밝음) */
export function chip(scene, x, y, label, tip, opts = {}) {
  const d = opts.depth ?? 20;
  const t = scene.add.text(0, 0, label, style(opts.size ?? TYPE.caption, opts.color ?? TXT.main)).setDepth(d);
  const w = t.width + SPACE.md * 2 - 4, h = t.height + SPACE.xs * 2 - 2;
  const g = scene.add.graphics().setDepth(d - 1);
  drawBadge(g, x, y, w, h, opts.fill, opts.onClick ? 1 : 0.55, opts.stroke);
  t.setPosition(x + SPACE.md - 2, y + SPACE.xs - 1);
  const z = scene.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: !!opts.onClick }).setDepth(d + 1);
  if (tip) { z.on('pointerover', () => showTip(scene, tip, x + w / 2, y - 4)); z.on('pointerout', () => hideTip(scene)); }
  if (opts.onClick) z.on('pointerdown', (p, a, b, ev) => { ev?.stopPropagation?.(); opts.onClick(); });
  return { w, h, destroy() { g.destroy(); t.destroy(); z.destroy(); }, objs: [g, t, z] };
}
/** 알약 모양 바탕(뱃지·칩·작은 표시판) */
export function drawBadge(g, x, y, w, h, fill = null, rimA = 0.55, rim = null) {
  const r = h / 2;
  g.fillStyle(PAL.ink, 0.92).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(fill ?? PAL.s2, 1).fillRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, r - 1.5);
  g.fillStyle(0xffffff, 0.12).fillRoundedRect(x + 3, y + 2.5, w - 6, Math.max(2, h * 0.35), Math.max(1, r - 3));
  g.lineStyle(BORDER.inner, rim ?? PAL.rim, rimA).strokeRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, r - 1.5);
}
/** 글자 뱃지(누를 수 없음) */
export function badge(scene, x, y, label, opts = {}) { return chip(scene, x, y, label, opts.tip ?? null, { ...opts, onClick: null }); }

/** 패널: 부드러운 아래 그림자 · 짙은 테두리 · 위가 밝은 계단 그라데이션 · 크림 금 안쪽 테 · 모서리 장식.
 *  opts: depth · alpha · r · stroke(안쪽 테 색 — 갈래 색이 뜻이 있을 때만) · plain(장식 없음) · tone('dark' 가림막용) */
export function panel(scene, x, y, w, h, opts = {}) {
  const g = scene.add.graphics().setDepth(opts.depth ?? 0);
  drawPanel(g, x, y, w, h, opts);
  return g;
}
export function drawPanel(g, x, y, w, h, opts = {}) {
  const a = opts.alpha ?? 0.94, r = opts.r ?? RADIUS.lg, ri = Math.max(2, r - 2);
  const top = opts.tone === 'dark' ? PAL.s1 : PAL.s2, bot = opts.tone === 'dark' ? PAL.s0 : PAL.s1;
  g.fillStyle(PAL.shade, SHADOW.alpha * a).fillRoundedRect(x, y + 6, w, h, r);
  g.fillStyle(PAL.ink, Math.min(1, a + 0.05)).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(bot, a).fillRoundedRect(x + 2, y + 2, w - 4, h - 4, ri);
  // 계단 그라데이션(도트 게임다운 4단): 위쪽일수록 밝음
  const band = Math.max(6, Math.min(28, Math.round(h * 0.09)));
  [0.85, 0.6, 0.38, 0.18].forEach((k, i) => g.fillStyle(top, a * k).fillRoundedRect(x + 2, y + 2 + i * band, w - 4, band + (i === 0 ? ri : 0), i === 0 ? { tl: ri, tr: ri, bl: 0, br: 0 } : 0));
  g.fillStyle(0xffffff, 0.14 * a).fillRect(x + r, y + 3, w - r * 2, 1);
  g.lineStyle(BORDER.inner, opts.stroke ?? PAL.rim, 0.5 * Math.min(1, a + 0.1)).strokeRoundedRect(x + 4.5, y + 4.5, w - 9, h - 9, Math.max(3, r - 4));
  if (!opts.plain && w > 120 && h > 60) {
    const c = opts.stroke ?? PAL.rim;
    for (const [cx, cy] of [[x + 4.5, y + 4.5], [x + w - 4.5, y + 4.5], [x + 4.5, y + h - 4.5], [x + w - 4.5, y + h - 4.5]]) {
      g.fillStyle(PAL.ink, a).fillPoints([{ x: cx, y: cy - 6 }, { x: cx + 6, y: cy }, { x: cx, y: cy + 6 }, { x: cx - 6, y: cy }], true);
      g.fillStyle(c, 0.95 * a).fillPoints([{ x: cx, y: cy - 4 }, { x: cx + 4, y: cy }, { x: cx, y: cy + 4 }, { x: cx - 4, y: cy }], true);
    }
  }
  return g;
}

/** 카드 칸(목록 한 칸): 패널보다 가볍게. on=false면 흐리게, sel=true면 진달래 테 */
export function drawCard(g, x, y, w, h, { on = true, sel = false, hover = false, rim = null, r = RADIUS.md } = {}) {
  g.fillStyle(PAL.shade, 0.3).fillRoundedRect(x, y + 3, w, h, r);
  g.fillStyle(PAL.ink, 0.9).fillRoundedRect(x, y, w, h, r);
  g.fillStyle(hover ? PAL.s3 : PAL.s2, on ? 0.96 : 0.6).fillRoundedRect(x + 1.5, y + 1.5, w - 3, h - 3, r - 1.5);
  g.fillStyle(0xffffff, on ? 0.07 : 0.03).fillRoundedRect(x + 1.5, y + 1.5, w - 3, Math.min(h * 0.4, 30), { tl: r - 1.5, tr: r - 1.5, bl: 0, br: 0 });
  if (sel) g.lineStyle(BORDER.outline, PAL.accent, 1).strokeRoundedRect(x + 1, y + 1, w - 2, h - 2, r - 1);
  else g.lineStyle(BORDER.inner, rim ?? PAL.rim, on ? 0.35 : 0.15).strokeRoundedRect(x + 2.5, y + 2.5, w - 5, h - 5, r - 2.5);
  return g;
}

/** 말풍선·작은 알림판(전투 말풍선·힘싸움 판·안내): 짙은 테두리 · 채움 · 윗빛 · 뜻 색 테 2px */
export function drawBubble(g, X, Y, w, h, fill = PAL.s1, edge = PAL.rim, edgeA = 0.95, a = 0.96) {
  const r = Math.min(RADIUS.md, h / 2);
  g.fillStyle(PAL.shade, SHADOW.alpha * a).fillRoundedRect(X, Y + 4, w, h, r);
  g.fillStyle(PAL.ink, a).fillRoundedRect(X - 2, Y - 2, w + 4, h + 4, r + 2);
  g.fillStyle(fill, a).fillRoundedRect(X, Y, w, h, r);
  g.fillStyle(0xffffff, 0.1 * a).fillRoundedRect(X + 2, Y + 2, w - 4, Math.min(16, h * 0.4), { tl: r - 2, tr: r - 2, bl: 0, br: 0 });
  g.lineStyle(BORDER.outline, edge, edgeA).strokeRoundedRect(X + 1, Y + 1, w - 2, h - 2, Math.max(1, r - 1));
  return g;
}

/** 화면 가림막(창 뒤 어둡게) */
export function dimmer(scene, depth, alpha = 0.62) { return scene.add.rectangle(640, 360, 1280, 720, PAL.s0, alpha).setInteractive().setDepth(depth); }

/** 화면 제목(제목 글꼴 · 크림색 · 짙은 테두리 · 아래 그림자) */
export function title(scene, x, y, text, size = TYPE.h1 + 4) {
  const t = scene.add.text(x, y, text, titleStyle(size)).setOrigin(0.5);
  t.setShadow(0, 4, '#120a18', 0, true, true);
  return t;
}

/**
 * Placeholder token for a unit: colored disc sized by stage, initial letter, stage ring, chimera split.
 * Uses an image instead when a texture `unit-<id>-<stage>` or `unit-<id>` exists (drop-in Grok art).
 */
/** 새 도트의 멈춘 그림(동작 자료를 안 불러온 덱·지도에서도 전투와 같은 모습). [칸 이름, 너비, 높이] 또는 null */
export function still(scene, id, stage) {
  const k = id + ({ spirit: '_spirit', young: '_baby', teen: '_teen' }[stage] ?? ''), r = STILLS[k]; if (!r || !scene.textures.exists('stills')) return null;
  const t = scene.textures.get('stills'); if (!t.has(k)) t.add(k, 0, ...r); return [k, r[2], r[3]];
}
/** 종 그림 한 장(도트가 있으면 그 단계 도트, 없으면 unit-<종> 그림). 덱·스테이지 선택 같은 카드용. size = 차지할 네모 한 변. */
export function speciesImage(scene, id, stage, x, y, size) {
  const st = still(scene, id, stage); if (st) return scene.add.image(x, y + size / 2, 'stills', st[0]).setOrigin(0.5, 1).setScale(Math.min(size * 0.95 / st[2], size * 0.88 / st[1]));
  const dot = dotDataFor(scene, id, stage);
  const set = dot && dot.sets[dot.stages[stage]?.set];
  if (set) {
    const h = dot.foot + 1 - (set.top ?? 0);
    const img = scene.add.image(x, y + size / 2, dot.sheet, set.idle.frames[0]).setOrigin(0.5, (dot.foot + 1) / dot.frameH);
    img.setScale(Math.min((size * 0.95) / h, (size * 0.95) / dot.frameW));
    return img;
  }
  if (scene.textures.exists('unit-' + id)) return scene.add.image(x, y, 'unit-' + id).setDisplaySize(size, size);
  return null;
}

const autoLook = (scene, unit, data) => { const r = data.recipeById?.[unit.speciesId]; return !!(r?.auto && (dotDataFor(scene, r.look, 'adult') || scene.textures.exists('unit-' + r.look))); };

export function unitToken(scene, unit, data) {
  const c = scene.add.container(0, 0);
  const stageR = { young: 20, teen: 24, adult: 28, spirit: 30 }[unit.stage] ?? 26;
  const id = unit.kind === 'weak' ? null : unit.speciesId;
  // 도트 그림이 있으면 초상화도 그 단계 도트로(2026-11-26 PixelLab 확정본)
  // 자동 키메라 정식 그림·돌연변이 슬라임(PixelLab 동작 시트가 불러와져 있을 때)도 초상화를 그 도트로
  const dot = id && unit.kind === 'base' ? dotDataFor(scene, id, unit.stage)
    : unit.kind === 'chimera' ? dotDataFor(scene, unit.speciesId, 'adult')   // 자동·이야기 키메라 정식 그림(없으면 null → 예전 그림)
    : unit.kind === 'weak' ? slimeDot(scene, unit) : null;
  const dset = dot && dot.sets[dot.stages[unit.kind === 'base' ? unit.stage : 'adult']?.set];
  const st = id && unit.kind === 'base' ? still(scene, id, unit.stage) : null;
  const key = id && [`unit-${id}-${unit.stage}`, `unit-${id}`].find((k) => scene.textures.exists(k));
  if (st) {
    if (unit.stage === 'spirit') c.add(scene.add.circle(0, 0, stageR * 1.35, COLORS.gold, 0.35).setStrokeStyle(3, COLORS.gold, 0.9));
    c.add(scene.add.image(0, stageR * 0.9, 'stills', st[0]).setOrigin(0.5, 1).setScale(Math.min((stageR * (unit.stage === 'spirit' ? 2.1 : 2.5)) / st[2], (stageR * 2.8) / st[1])));
  } else if (dset) {
    if (unit.stage === 'spirit') c.add(scene.add.circle(0, 0, stageR * 1.35, COLORS.gold, 0.35).setStrokeStyle(3, COLORS.gold, 0.9));
    const img = scene.add.image(0, stageR * 0.9, dot.sheet, dset.idle.frames[0]).setOrigin(0.5, (dot.foot + 1) / dot.frameH);
    const h = dot.foot + 1 - (dset.top ?? 0), w = dot.frameW;
    img.setScale(Math.min((stageR * (unit.stage === 'spirit' ? 1.9 : 2.5)) / h, (stageR * 2.8) / w));
    c.add(img);
  } else if (key) {
    if (unit.stage === 'spirit') c.add(scene.add.circle(0, 0, stageR * 1.35, COLORS.gold, 0.35).setStrokeStyle(3, COLORS.gold, 0.9));
    if (unit.white) c.add(scene.add.circle(0, 0, stageR * 1.3, 0xffffff, 0.35));
    c.add(scene.add.image(0, -stageR * 0.2, key).setDisplaySize(stageR * 2.9, stageR * 2.9));
  } else if (unit.kind === 'weak' && unit.parts?.length === 2) {
    // 염색체 돌연변이 슬라임(2026-11-27): 두 부모 색이 얼룩진 도트 젤리. 말랑말랑 흔들림
    const img = slimeImage(scene, unit.parts.map((p) => data.unitById[p]?.color ?? '#888888'), stageR * 2.4);
    img.setY(stageR * 0.9);
    c.add(img);
    scene.tweens?.add({ targets: img, scaleY: img.scaleY * 0.9, scaleX: img.scaleX * 1.06, duration: 520 + ((unit.uid ?? 0) % 5) * 40, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  } else if (unit.kind === 'chimera' && autoLook(scene, unit, data)) {
    // 자동 키메라: 힘센 쪽 성체 도트(다른 쪽 색) + 작은 다른 쪽, 보라 테두리
    const r = data.recipeById[unit.speciesId];
    c.add(scene.add.circle(0, 0, stageR * 1.25, 0xb388ff, 0.22).setStrokeStyle(3, 0xb388ff, 0.9));
    const im = speciesImage(scene, r.look, 'adult', 0, -stageR * 1.05, stageR * 2.3);
    if (im) c.add(im.setTint(autoTint(r, data)));
    const side = speciesImage(scene, r.tintOf, 'adult', stageR * 0.85, stageR * 0.15, stageR * 0.9);
    if (side) c.add(side);
  } else if (unit.kind === 'chimera') {
    const [a, b] = unit.parts.map((p) => hex(data.unitById[p].color));
    const g = scene.add.graphics();
    g.fillStyle(a, 1).slice(0, 0, stageR, Phaser.Math.DegToRad(90), Phaser.Math.DegToRad(270), false).fillPath();
    g.fillStyle(b, 1).slice(0, 0, stageR, Phaser.Math.DegToRad(270), Phaser.Math.DegToRad(90), false).fillPath();
    g.lineStyle(3, 0xb388ff, 1).strokeCircle(0, 0, stageR);
    c.add(g);
  } else {
    const color = unit.kind === 'weak' ? 0x777777 : unit.white ? 0xf4f4f4 : hex(unit.stats.color);
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.35).fillEllipse(2, stageR * 0.85, stageR * 1.8, stageR * 0.5);
    g.fillStyle(color, 1).fillCircle(0, 0, stageR);
    g.lineStyle(3, unit.stage === 'spirit' ? COLORS.gold : 0x1b1b1b, 1).strokeCircle(0, 0, stageR);
    if (unit.stage === 'spirit') g.lineStyle(2, COLORS.gold, 0.6).strokeCircle(0, 0, stageR + 5);
    c.add(g);
  }
  // 그림(도트)이 있으면 글자를 얹지 않음 — 도감 그림 위 한글 글자 지우기
  if (!key && !dset && !st && !(unit.kind === 'weak' && c.list.length > 0) && !(unit.kind === 'chimera' && autoLook(scene, unit, data))) {
    const letter = unit.kind === 'weak' ? '?' : unit.kind === 'chimera' ? data.recipeById[unit.speciesId].name[0] : data.unitById[id].name[0];
    c.add(scene.add.text(0, 0, letter, style(stageR, '#111111', { fontStyle: 'bold' })).setOrigin(0.5));
  }
  return c;
}

// 슬라임 도트(14×11): o 테두리 · b 몸 · l 밝은 몸 · w 반짝 · e 눈 · m 입 · A/B 부모 얼룩
const SLIME = [
  '.....oooo.....',
  '...oollllo....',
  '..olwwllbbo...',
  '.olwwlbbAAbo..',
  '.olllbbbAAbbo.',
  'olbebbbbbebbbo',
  'olbeebbbbeebbo',
  'obBBbbmmbbbbbo',
  'obBBbbbbbbAAbo',
  '.obbbbbbbbbbo.',
  '..oooooooooo..',
];
/** 슬라임 그림 한 장(부모 색 두 개). 같은 색 짝은 텍스처를 다시 씀. */
export function slimeImage(scene, [ca, cb], size) {
  const key = `slime-${ca}-${cb}`;
  if (!scene.textures.exists(key)) {
    const A = Phaser.Display.Color.HexStringToColor(ca), B = Phaser.Display.Color.HexStringToColor(cb);
    const mixC = (k, light) => Phaser.Display.Color.GetColor(Math.min(255, ((A.red + B.red) / 2) * k + light), Math.min(255, ((A.green + B.green) / 2) * k + light), Math.min(255, ((A.blue + B.blue) / 2) * k + light));
    const pal = { o: 0x1a1426, b: mixC(0.55, 70), l: mixC(0.55, 120), w: 0xffffff, e: 0x151018, m: 0x5a2030, A: A.color, B: B.color };
    const P = 6, g = scene.make.graphics({ x: 0, y: 0 }, false);
    SLIME.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch] != null) g.fillStyle(pal[ch], 1).fillRect(x * P, y * P, P, P); }));
    g.generateTexture(key, SLIME[0].length * P, SLIME.length * P);
    g.destroy();
  }
  const img = scene.add.image(0, 0, key).setOrigin(0.5, 1);
  img.setScale(size / (SLIME[0].length * 6));
  return img;
}

// 정비 화면 보상 버튼용 도트 아이콘(전장 도트와 같은 톤: 진한 테두리 + 3단 명암). 16칸
const PIX = {
  meat: { pal: { o: 0x2a1810, r: 0xb4502e, R: 0xe8875a, h: 0xffc9a0, w: 0xf6efdc, g: 0xc9bfa6 }, rows: [
    '................', '........oooo....', '.......orRRro...', '......orRhhRro..', '.....orRhRRRrro.', '.....orRRRRrrro.', '.....orrRRrrrro.', '......orrrrrro..',
    '.....oworrrro...', '....owwgoooo....', '...owwgo........', '.oowwgo.........', 'owwwwgo.........', 'owwggo..........', '.oooo...........', '................'] },
  gem: { pal: { o: 0x1c1430, W: 0xffffff, l: 0xe3d0ff, m: 0xb58cff, d: 0x7a4fd6, D: 0x4b2a8f, s: 0xfff6a0 }, rows: [
    '..s.............', '.sss....oooooo..', '..s....oWllmmdo.', '......oWlllmmddo', '.....oooooooooooo'.slice(0, 16), '.....oWllllmmmdo', '......oWlllmmdo.', '.......oWlmmdo..',
    '........oWmdo...', '.........oWo....', '..........o.....', '............s...', '...........sss..', '............s...', '................', '................'] },
  coin: { pal: { o: 0x3a2a08, y: 0xf2c33a, Y: 0xffe58a, d: 0xb8860b, w: 0xffffff }, rows: [
    '................', '.....oooooo.....', '...ooyyyyyyoo...', '..oyYYyyyyyydo..', '..oYwYyyyyyydo..', '.oyYYyyddyyyydo.', '.oyYyyd..dyyydo.', '.oyyyyd..dyyydo.',
    '.oyyyyyddyyyydo.', '.oyyyyyyyyyyydo.', '..oyyyyyyyyydo..', '..odyyyyyyyddo..', '...oodddddddoo..', '.....oooooo.....', '................', '................'] },
  // 음악 켜기/끄기 단추용 음표(2026-12-04, 24칸 도트. 동그란 머리+기둥+깃발. 외부 아이콘 없음)
  musicOn: { pal: { o: 0x2a1810, W: 0xffffff, Y: 0xffe58a, y: 0xf2c33a }, rows: [
    '........................', '........................', '........................', '..............oooooooooo', '..............oYYYYYYYyo', '..............ooYYYYYYYo', '..............oYoyyyyyyo', '..............oYo...oyyo',
    '..............oYo.....o.', '..............oYo.......', '..............oYo.......', '..............oYo.......', '........ooo...oYo.......', '......oyYYYyo.oYo.......', '.....yWWWWYYYyoYo.......', '....yWWWWWYYYYoYo.......',
    '...oyWWWWWYYYYoYo.......', '...oYYYWYYYYYYYo........', '...oyYYYYYYYYYyo........', '....yYYYYYYYYYy.........', '.....yYYYYYYYy..........', '......oyYYYyo...........', '........ooo.............', '........................'] },
  musicOff: { pal: { o: 0x2a1810, W: 0xffffff, Y: 0xffe58a, y: 0xf2c33a, s: 0x4a1010, r: 0xc0392b, R: 0xff8a7a }, rows: [
    'srRrs...................', '.srRrs..................', '..srRrs.................', '...srRrs......oooooooooo', '....srRrs.....oYYYYYYYyo', '.....srRrs....ooYYYYYYYo', '......srRrs...oYoyyyyyyo', '.......srRrs..oYo...oyyo',
    '........srRrs.oYo.....o.', '.........srRrsoYo.......', '..........srRrsYo.......', '...........srRrso.......', '........ooo.srRrs.......', '......oyYYYyosrRrs......', '.....yWWWWYYYysrRrs.....', '....yWWWWWYYYYosrRrs....',
    '...oyWWWWWYYYYoYsrRrs...', '...oYYYWYYYYYYYo.srRrs..', '...oyYYYYYYYYYyo..srRrs.', '....yYYYYYYYYYy....srRrs', '.....yYYYYYYYy......srRr', '......oyYYYyo........srR', '........ooo...........sr', '.......................s'] },
  // 전체화면 켜기(모서리가 바깥으로) / 끄기(안으로) 단추용(2026-12-25, 24칸 도트)
  fsOn: { pal: { o: 0x2a1810, W: 0xffffff, Y: 0xffe58a, y: 0xf2c33a }, rows: [
    '........................', '.oooooooooo..oooooooooo.', '.oWWWWWWWWo..oWWWWWWWWo.', '.oYYYYYYYYo..oYYYYYYYYo.', '.oYYYyyyyyo..oyyyyyYYYo.', '.oYYYoooooo..ooooooYYYo.',
    '.oYYYo............oYYYo.', '.oYYYo............oYYYo.', '.oYYYo............oYYYo.', '.oyyyo............oyyyo.', '.ooooo............ooooo.', '........................',
    '........................', '.ooooo............ooooo.', '.oWWWo............oWWWo.', '.oYYYo............oYYYo.', '.oYYYo............oYYYo.', '.oYYYo............oYYYo.',
    '.oYYYoooooo..ooooooYYYo.', '.oYYYWWWWWo..oWWWWWYYYo.', '.oYYYYYYYYo..oYYYYYYYYo.', '.oyyyyyyyyo..oyyyyyyyyo.', '.oooooooooo..oooooooooo.', '........................'] },
  fsOff: { pal: { o: 0x2a1810, W: 0xffffff, Y: 0xffe58a, y: 0xf2c33a }, rows: [
    '........................', '......ooooo..ooooo......', '......oWWWo..oWWWo......', '......oYYYo..oYYYo......', '......oYYYo..oYYYo......', '......oYYYo..oYYYo......',
    '.ooooooYYYo..oYYYoooooo.', '.oWWWWWYYYo..oYYYWWWWWo.', '.oYYYYYYYYo..oYYYYYYYYo.', '.oyyyyyyyyo..oyyyyyyyyo.', '.oooooooooo..oooooooooo.', '........................',
    '........................', '.oooooooooo..oooooooooo.', '.oWWWWWWWWo..oWWWWWWWWo.', '.oYYYYYYYYo..oYYYYYYYYo.', '.oyyyyyYYYo..oYYYyyyyyo.', '.ooooooYYYo..oYYYoooooo.',
    '......oYYYo..oYYYo......', '......oYYYo..oYYYo......', '......oYYYo..oYYYo......', '......oyyyo..oyyyo......', '......ooooo..ooooo......', '........................'] },
};
/** 도트 아이콘 이미지(meat 고기 · gem 유물 · coin 금화 · musicOn/musicOff 음표 · fsOn/fsOff 전체화면). size = 한 변 px */
/** 유물 아이콘(PixelLab, assets/ui/relic-<id>.png, 2026-11-27). 없으면 이모지 글자 */
export function relicIcon(scene, r, x, y, size) {
  const key = 'relic-' + r.id;
  if (scene.textures.exists(key)) { scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); return scene.add.image(x, y, key).setDisplaySize(size, size); }
  return scene.add.text(x, y, r.icon, { fontSize: Math.round(size * 0.8) + 'px' }).setOrigin(0.5);
}

export function pixIcon(scene, name, x, y, size) {
  // PixelLab 아이콘(assets/ui/icon-<이름>.png, 2026-11-27)이 있으면 그걸로, 없으면 아래 16칸 코드 도트
  const art = 'icon-' + name;
  if (scene.textures.exists(art)) { scene.textures.get(art).setFilter(Phaser.Textures.FilterMode.NEAREST); return scene.add.image(x, y, art).setDisplaySize(size, size); }
  const def = PIX[name], key = 'pix-' + name;
  if (!def) return null;
  if (!scene.textures.exists(key)) {
    const P = 4, cols = Math.max(...def.rows.map((r) => r.length)), rows = def.rows.length;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    def.rows.forEach((row, yy) => [...row].forEach((ch, xx) => { const c = def.pal[ch]; if (c != null) g.fillStyle(c, 1).fillRect(xx * P, yy * P, P, P); }));
    g.generateTexture(key, cols * P, rows * P);
    g.destroy();
  }
  return scene.add.image(x, y, key).setDisplaySize(size, size);
}

/** Rough silhouette disc for the globe telescope reveal. */
export function silhouette(scene, x, y, r) {
  const g = scene.add.graphics();
  g.fillStyle(0x0b0e12, 1).fillCircle(x, y, r * 0.55);
  g.fillCircle(x + r * 0.45, y - r * 0.35, r * 0.3);
  return g;
}

/** Simple modal list: lines of [text, color]. */
export function modal(scene, titleText, lines, onClose) {
  scene.modalOpen = true;
  const objs = [];
  const bg = dimmer(scene, 4000);
  objs.push(bg, panel(scene, 290, 120, 700, 480, { depth: 4001 }));
  objs.push(scene.add.text(640, 152, titleText, titleStyle(TYPE.h2)).setOrigin(0.5).setDepth(4002));
  let y = 190;
  for (const [t, col] of lines) { const o = scene.add.text(320, y, t, style(TYPE.body, col ?? TXT.sub, { wordWrap: { width: 640 } })).setDepth(4002); objs.push(o); y += o.height + 6; }
  const close = () => { objs.forEach((o) => o.destroy()); b.destroy(); scene.modalOpen = false; onClose?.(); };
  const b = button(scene, 640, 560, 160, 48, '닫기', close, { depth: 4003 });
  return close;
}
