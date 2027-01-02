// 모든 글자를 디자인 토큰에 맞추는 한 곳(2026-12-06 UI 2차). main.js가 게임을 만들기 전에 한 번 건다.
// 화면 파일이 어떤 크기·색을 적어도 여기서 글자 단계표(14px 이상)·토큰 글자 색·테두리 두께로 맞춰진다.
// 예외가 꼭 필요하면 스타일에 { raw: true } (그림 같은 장식 글자만. UI 글자에는 쓰지 않는다)
import { FONT_BODY, FONT_TITLE, snapSize, textColor, strokeColor, strokeWidth } from './tokens.js';
import { installDotText } from './dotText.js';
import { installPixelShapes } from './pixelShapes.js';
import { installTextDedupe } from './textDedupe.js';

const OLD_FAMILY = /noto sans kr|malgun|sans-serif|courier|arial|helvetica|^\s*$/i;
const pxOf = (v) => (typeof v === 'number' ? v : parseFloat(String(v ?? '')));

function familyFor(fam, size) {
  if (fam && /^\s*"CD /.test(fam)) return fam;   // 이미 토큰 글꼴(제목·본문)이면 그대로
  if (fam && !OLD_FAMILY.test(fam)) return fam;   // 일부러 고른 글꼴(고정폭 등)은 그대로
  if (fam && /mono/i.test(fam)) return fam;
  return size >= 24 ? FONT_TITLE : FONT_BODY;
}

export function themeStyle(style, isNew) {
  if (!style || typeof style !== 'object' || style.raw) return style;
  const s = { ...style };
  let size = pxOf(s.fontSize);
  if (Number.isFinite(size)) { size = snapSize(size); s.fontSize = `${size}px`; } else if (isNew) { size = 16; s.fontSize = '16px'; } else size = null;
  if (s.fontFamily != null || isNew) s.fontFamily = familyFor(s.fontFamily, size ?? 16);
  if (s.fontFamily === FONT_TITLE || String(s.fontFamily).startsWith('"CD Title"')) { if (/bold/i.test(s.fontStyle ?? '')) s.fontStyle = String(s.fontStyle).replace(/bold/ig, '').trim(); }
  if (typeof s.color === 'string') s.color = textColor(s.color);
  if (typeof s.fill === 'string') s.fill = textColor(s.fill);
  if (typeof s.stroke === 'string') s.stroke = strokeColor(s.stroke);
  if (s.strokeThickness != null && size) s.strokeThickness = strokeWidth(s.strokeThickness, size);
  return s;
}

// Phaser가 처음부터 올바른 캔버스를 만들게 한다. 생성 후 setResolution을
// 호출하면 한 번 더 칠하고 Canvas 렌더러의 source.resolution도 낡은 채 남는다.
export function initialTextStyle(style, resolution) {
  const s = themeStyle(style ?? {}, true);
  return { ...s, resolution: Math.max(resolution, s.resolution || 1) };
}

export function installTextTheme(Phaser, resolution = 1) {
  const TS = Phaser.GameObjects.TextStyle.prototype;
  if (TS.__themed) return;
  TS.__themed = true;
  installDotText(Phaser);   // 글자 속 이모지 → 도트 아이콘
  installPixelShapes(Phaser);   // 둥근 네모 → 도트 네모
  installTextDedupe(Phaser);   // 바뀌지 않은 글자는 다시 그리지 않음
  const setStyle = TS.setStyle;
  TS.setStyle = function (style, updateText, setDefaults) {
    const themed = setDefaults ? initialTextStyle(style, resolution) : themeStyle(style, false);
    return setStyle.call(this, themed, updateText, setDefaults);
  };
  const setFontSize = TS.setFontSize;
  TS.setFontSize = function (size) {
    const n = pxOf(size);
    const r = setFontSize.call(this, Number.isFinite(n) ? `${snapSize(n)}px` : size);
    return r;
  };
  const setColor = TS.setColor;
  TS.setColor = function (c) { return setColor.call(this, typeof c === 'string' ? textColor(c) : c); };
  const setFill = TS.setFill;
  if (setFill) TS.setFill = function (c) { return setFill.call(this, typeof c === 'string' ? textColor(c) : c); };
  const setStroke = TS.setStroke;
  TS.setStroke = function (c, w) { const size = pxOf(this.fontSize) || 16; return setStroke.call(this, typeof c === 'string' ? strokeColor(c) : c, w == null ? w : strokeWidth(w, size)); };
  const setFontFamily = TS.setFontFamily;
  TS.setFontFamily = function (f) { return setFontFamily.call(this, familyFor(f, pxOf(this.fontSize) || 16)); };
}

/** 글꼴 파일을 미리 받아 둠(캔버스 글자는 글꼴이 준비된 뒤 그려야 바뀜). 늦어도 timeout 뒤에는 그냥 진행 */
export function loadFonts(timeout = 2500) {
  if (typeof document === 'undefined' || !document.fonts?.load) return Promise.resolve(false);
  const all = Promise.all(['600 16px "CD Body"', '800 16px "CD Body"', '400 16px "CD Title"'].map((f) => document.fonts.load(f, '가A1').catch(() => null)));
  return Promise.race([all.then(() => true), new Promise((r) => setTimeout(() => r(false), timeout))]);
}
