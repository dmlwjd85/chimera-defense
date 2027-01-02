// 같은 글자를 다시 그리지 않기(2026-12-26 "저사양에서는 전투 시작과 함께 먹통").
// Phaser는 setColor·setFontSize를 부를 때마다 값이 그대로여도 캔버스에 글자를 새로 그리고 그래픽 칩에 다시 올림.
// 전투 화면은 매 장면 색을 다시 정해 주므로 바뀌지 않은 글자 열몇 개가 늘 새로 올라가고 있었음 → 모양을 정하는 값이 모두 같으면 건너뜀.
import { iconSheetOn } from './dotText.js';

let epoch = 0;
/** 글꼴·아이콘 그림이 늦게 준비되면 같은 글도 새로 그려야 함 */
export const refreshAllText = () => { epoch++; };
const KEYS = ['_font', 'color', 'stroke', 'strokeThickness', 'backgroundColor', 'shadowOffsetX', 'shadowOffsetY', 'shadowColor', 'shadowBlur', 'shadowStroke', 'shadowFill', 'align', 'maxLines', 'fixedWidth', 'fixedHeight', 'resolution', 'rtl', 'wordWrapWidth', 'wordWrapUseAdvanced'];
/** 글의 모양을 정하는 값을 한 줄로. 색이 그러데이션이거나 줄바꿈 함수가 있으면 null(늘 새로 그림) */
export function textSignature(t) {
  const s = t.style; if (!s || s.wordWrapCallback) return null;
  let out = `${epoch}|${iconSheetOn() ? 1 : 0}|${t.lineSpacing ?? 0}|${t.letterSpacing ?? 0}|${t.autoRound ? 1 : 0}`;
  for (const k of KEYS) { const v = s[k]; if (v && typeof v === 'object') return null; out += '|' + v; }
  const p = t.padding, m = s.metrics; out += `|${p.left},${p.top},${p.right},${p.bottom}|${m?.ascent},${m?.descent},${m?.fontSize}`;
  return out + '\n' + t._text;
}
// 느린 전투에서 계속 다시 쓰는 체력·피해·시계 숫자만 실제 화면 배수로 찍는다.
// 텍스트를 정비 화면에서 다시 쓸 때는 원래 배수를 되돌린다.
export function fitBattleCounter(t, scale, light) {
  if (!t.frame?.source || !(scale > 0) || scale >= 2) return;
  const battle = t.scene?.state?.phase === 'fight';
  const compact = battle && (light || !t.scene.sys?.game?.renderer?.gl)
    && /^[+−-]?[0-9][0-9.,:/% ]*$/.test(t._text);
  if (compact && t.style.resolution === 2) {
    t.__fullCounter = true;
    t.frame.source.resolution = t.style.resolution = scale;
  } else if (!compact && t.__fullCounter) {
    t.__fullCounter = false;
    t.frame.source.resolution = t.style.resolution = 2;
  }
}

export function installTextDedupe(Phaser) {
  const P = Phaser.GameObjects.Text.prototype; if (P.__dedupe) return; P.__dedupe = true;
  const draw = P.updateText;
  P.updateText = function () {
    fitBattleCounter(this, globalThis.__K, globalThis.__light);
    const sig = textSignature(this);
    if (sig !== null && sig === this.__sig && this.canvas) return this;
    this.__sig = null; const r = draw.call(this); this.__sig = sig;
    if (this._fit && this.frame?.texture) {
      this._fit.n = 0;
      const tex = this.frame.texture;
      tex._rev = (tex._rev ?? 0) + 1;
    }
    return r;
  };
  if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', refreshAllText);
}
