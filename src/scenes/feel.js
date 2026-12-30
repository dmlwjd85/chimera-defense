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

// 손맛 2단계(2026-12-02): 적 재질 — 맞을 때 얹는 겉소리. 적 id로 정함(그림 바뀌어도 같은 몸이면 같은 소리)
const MAT = {
  bone: ['skeleton', 'boss_bone'], metal: ['boss_knight', 'boss_gate'], stone: ['tough', 'boss_lava', 'boss_mole', 'burr', 'pinecone', 'gargoyle', 'scorpion'],
  ghost: ['ghost', 'wisp', 'boss_frost', 'boss_shadow'], soft: ['swarm', 'healer', 'flying', 'zombie', 'mud', 'toad', 'pumpkin', 'cactus', 'snowman', 'salamander'],
};
const MAT_OF = Object.fromEntries(Object.entries(MAT).flatMap(([m, ids]) => ids.map((id) => [id, m])));
/** 'bone' | 'metal' | 'stone' | 'ghost' | 'soft' | null(털·살: 기본 '통') */
export const materialOf = (id) => MAT_OF[id] ?? (/slime/.test(id ?? '') ? 'soft' : null);
export const MAT_SFX = { bone: 'matBone', metal: 'matMetal', stone: 'matStone', ghost: 'matGhost', soft: 'matSoft' };

/** 화면 전체가 번쩍이는 것을 눈이 편하게: 밝기는 절반 남짓, 1초에 세 번까지만 */
export function calmFlash(cam) {
  if (!cam || cam.calm) return; cam.calm = true; const go = cam.flash; let at = [];
  cam.flash = (...a) => { const t = cam.scene.time.now; at = at.filter((x) => t - x < 1000 && x <= t); if (at.length > 2) return cam; at.push(t); cam.flashEffect.alpha = 0.55; return go.apply(cam, a); };
}
