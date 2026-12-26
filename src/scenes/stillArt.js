// 새 도트의 멈춘 그림(tools/carddot/stills.py: 동물·영물 60장, 키메라 105장). 동작 자료를 안 불러온 화면이나 아직 받는 중인 전투에서도
// 예전 그림 대신 늘 새 그림이 보이게 함(2026-12-26 "치즈도둑이 완전 옛날 시안으로 나왔어").
import { STILLS } from './stillRows.js';
const SHEETS = ['stills', 'stills-mix'], END = { spirit: '_spirit', young: '_baby', teen: '_teen' }, made = {};
/** 그 종·단계의 새 그림 이름(살아 있는 도트 자료 이름과 같음): wolf · wolf_baby · wolf_teen · wolf_spirit · auto_… */
export const artName = (id, stage) => id + (END[stage] ?? '');
/** { key, sheet, w, h, k } 또는 null. k = 원래 도트에서 줄인 비율 */
export function stillFrame(scene, id, stage) {
  const key = artName(id, stage), r = STILLS[key], sheet = SHEETS[r?.[4]]; if (!r || !scene.textures.exists(sheet)) return null;
  const t = scene.textures.get(sheet); if (!t.has(key)) t.add(key, 0, r[0], r[1], r[2], r[3]);
  return { key, sheet, w: r[2], h: r[3], k: r[5] };
}
/** 멈춘 그림을 도트 설정(dot.json) 모양으로: 전투 코드가 그대로 쓰고, 없는 동작은 DotInstance가 내딛기·움찔 연출로 만듦 */
export function stillDot(scene, id, stage) {
  const f = stillFrame(scene, id, stage); if (!f) return null;
  return made[f.key] ??= { species: f.key, sheet: f.sheet, file: 'still', still: true, frameW: f.w, frameH: f.h, foot: f.h - 1, cols: 1, anchorX: f.w / 2, palette: ['#291a1f'], frames: [f.key], rects: { [f.key]: [0, 0, f.w, f.h, -f.w / 2, -f.h] },
    standing: [], attacks: ['attack', 'attack2'], sets: { [stage]: { top: 0, idle: { frames: [f.key, f.key], durs: [.5, .5], loop: true } } }, stages: { [stage]: { set: stage, scale: .25 / f.k } }, _checked: true };
}
