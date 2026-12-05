// UI 디자인 토큰(2026-12-06 UI 2차): 색·모서리·테두리·그림자·간격·글자 크기는 여기 값만 쓴다. 규칙 문서: docs/UI_규칙.md
// 화면 파일은 숫자 색을 새로 만들지 말고 TK·PAL을 가져다 쓴다. 공용 부품(단추·패널·탭·뱃지·도움말 풍선)은 ui.js.

// ── 글꼴(SIL OFL 1.1, public/fonts) ── 본문: CD Body(Pretendard 일부 글자만), 제목·단추·큰 숫자: CD Title(Jua 일부 글자만)
export const FONT_BODY = '"CD Body", "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
export const FONT_TITLE = '"CD Title", "CD Body", "Noto Sans KR", "Malgun Gothic", sans-serif';

// ── 색 ── 따뜻한 밤하늘(자두빛) 바탕 + 주홍(주색) + 비취(보조) + 진달래(강조). 등급 색(반딧불·달빛·햇빛·별빛·은하수)과 겹치지 않게 고름
export const PAL = {
  ink: 0x1c1024,        // 가장 짙은 선·글자 테두리
  shade: 0x120a18,      // 그림자
  s0: 0x231830,         // 바탕 어둠(가림막)
  s1: 0x2e2140,         // 패널 아래
  s2: 0x433259,         // 패널 위·카드
  s3: 0x56436e,         // 떠 있는 칸·마우스 올림
  rim: 0xf2d6a2,        // 패널 금테(크림 금)
  primary: 0xf0703c,    // 주색: 주홍(단청·호랑이)
  jade: 0x2aa894,       // 보조: 비취(청자)
  plum: 0x6a4f8c,       // 보조 단추 바탕
  accent: 0xff8fb6,     // 강조: 진달래(선택 중·새것)
  success: 0x4fc472,
  warning: 0xffa23a,
  danger: 0xe0484a,
  gold: 0xffd84d,       // 금화·별(그림 아이콘 색과 같게)
  info: 0x8fd0ff,       // 안내·선택됨(하늘)
  magic: 0xd6b0ff,      // 마법·보라 강조
};
// 글자 색: 바탕(s1~s2) 위에서 대비 4.5:1 이상
export const TXT = {
  main: '#fff8ee', title: '#ffeccc', sub: '#f0e2cc', muted: '#d6c4ad', dark: '#2a1a24', ink: '#1c1024',
  gold: '#ffd95e', danger: '#ff8a7a', warning: '#ffb35e', success: '#8ee69c', info: '#8fd0ff', magic: '#d6b0ff', jade: '#6fe0c8', accent: '#ffa8c8',
};
export const GRADE_COLORS = ['#b8e986', '#dfe9ff', '#6fc3ff', '#ffcf4d', '#d39bff'];   // config.chimera.grades (바꾸지 않음)

// ── 모양 ──
export const RADIUS = { sm: 8, md: 12, lg: 16, pill: 999 };
export const BORDER = { outline: 2, inner: 1 };          // 테두리 두께는 이 두 가지뿐
export const SHADOW = { y: 4, alpha: 0.4, lip: 4 };       // 아래 그림자, 단추 두께(입체 아랫단)
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
// 글자 크기: 1280×720 기준, 14px 미만 없음
export const TYPE = { caption: 14, body: 16, label: 18, h3: 20, h2: 24, h1: 32, display: 44, hero: 60 };
export const TYPE_SCALE = [14, 16, 18, 20, 24, 28, 32, 36, 44, 52, 60, 72, 96];
export const STROKE = { text: 3, title: 5 };

/** 아무 크기 → 단계표의 가까운 값(14 미만은 14). 큰 숫자 연출(52 이상)은 그대로 둠 */
export function snapSize(px) {
  const n = Number(px);
  if (!Number.isFinite(n) || n <= 0) return 16;
  if (n < 14) return 14;
  if (n > 52) return Math.round(n);
  let best = TYPE_SCALE[0];
  for (const s of TYPE_SCALE) if (Math.abs(s - n) < Math.abs(best - n) || (Math.abs(s - n) === Math.abs(best - n) && s > best)) best = s;
  return best;
}

const toRgb = (c) => {
  if (typeof c !== 'string') return null;
  let h = c.trim();
  if (!h.startsWith('#')) return null;
  h = h.slice(1);
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((x) => x + x).join('');
  if (h.length !== 6 && h.length !== 8) return null;
  const v = parseInt(h.slice(0, 6), 16);
  return Number.isFinite(v) ? [(v >> 16) & 255, (v >> 8) & 255, v & 255] : null;
};
const hsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
const KEEP = new Set([...Object.values(TXT), ...GRADE_COLORS].map((c) => c.toLowerCase()));

/** 글자 색 → 토큰 글자 색(무채색은 밝기로, 유채색은 색상으로). 등급 색·토큰 색은 그대로 */
export function textColor(c) {
  const rgb = toRgb(c);
  if (!rgb) return c;
  const low = c.toLowerCase().slice(0, 7);
  if (KEEP.has(low)) return low;
  const [h, s, l] = hsl(rgb);
  if (l < 0.3) return TXT.dark;
  if (s < 0.3 || l > 0.9) return l > 0.86 ? TXT.main : l > 0.72 ? TXT.sub : TXT.muted;
  if (h < 15 || h >= 345) return TXT.danger;
  if (h < 38) return TXT.warning;
  if (h < 62) return TXT.gold;
  if (h < 150) return TXT.success;
  if (h < 185) return TXT.jade;
  if (h < 245) return TXT.info;
  if (h < 300) return TXT.magic;
  return TXT.accent;
}

/** 글자 테두리 색: 어두운 테두리는 모두 ink로 */
export function strokeColor(c) {
  const rgb = toRgb(c);
  if (!rgb) return c;
  const [, , l] = hsl(rgb);
  return l < 0.35 ? TXT.ink : c;
}

/** 글자 테두리 두께: 0 또는 크기에 맞춘 값(작은 글자 3 · 큰 제목 5~6) */
export function strokeWidth(w, size) {
  if (!w || w <= 0) return 0;
  return size >= 44 ? 6 : size >= 28 ? 5 : size >= 20 ? 4 : 3;
}
