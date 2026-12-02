// 손맛 1단계(2026-12-02 "타격감 개선 · 보는 맛"): 폰 진동 한곳에서.
// 소리 단추가 세 칸으로 돎: 🔊📳 소리+진동 → 🔊 소리만 → 🔇 둘 다 끔. 진동 끔은 이 기기에만 기억.
import { isMuted } from './sfx.js';

const KEY = 'chimera-novibe';
export const vibeOn = () => { try { return localStorage.getItem(KEY) !== '1'; } catch { return true; } };
export const setVibe = (on) => { try { on ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch { /* 저장 못 해도 이번엔 그대로 */ } };
/** 진동(ms 또는 [울림, 쉼, 울림…]). 소리를 껐거나 진동을 껐으면 안 울림 */
export function vibe(p) {
  if (isMuted() || !vibeOn()) return;
  try { navigator.vibrate?.(p); } catch { /* 없음 */ }
}
/** 소리 단추 그림: 'all' | 'sound' | 'off' */
export const soundMode = () => (isMuted() ? 'off' : vibeOn() ? 'all' : 'sound');
export const soundLabel = () => ({ all: '🔊📳', sound: '🔊', off: '🔇' })[soundMode()];
