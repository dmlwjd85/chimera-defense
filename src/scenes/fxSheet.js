// 직접 그린 보스 이펙트 그림(public/assets/fx/bossart/<이름>.png)을 칸으로 나눠 씀. 칸 정보 bossFxMeta.js(도구가 씀)
import Phaser from 'phaser';
import META from './bossFxMeta.js';
export const FINE = 2, DOT = 2 / FINE;   // 그림은 2배 잘게 찍음: 1칸 = 화면 1px(보스 그림 한 칸과 비슷한 굵기, 2026-12-25)
export const fxKey = (id) => 'bossart-' + id;
export function queueFxSheet(scene, id) { if (META[id] && !scene.textures.exists(fxKey(id))) scene.load.image(fxKey(id), `assets/fx/bossart/${id}.${id.startsWith('ult_') ? 'webp' : 'png'}`); }
/** 이펙트 k의 칸을 등록하고 { n 장 수, ms 한 장 시간 }을 줌(그림이 없으면 null) */
export function fxFrames(scene, id, k) {
  const m = META[id]?.[k]; if (!m || !scene.textures.exists(fxKey(id))) return null;
  const tex = scene.textures.get(fxKey(id));
  if (!tex.has(k + 0)) { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); m[3].forEach(([x, y, w, h, l, t], i) => tex.add(k + i, 0, x, y, w, h)?.setTrim(m[0] * FINE, m[1] * FINE, l, t, w, h)); }
  return { n: m[3].length, ms: m[2], z: m[4] ?? 1, ox: m[5] ?? 0.5, oy: m[6] ?? 0.5 };   // z = 그림 한 칸이 화면 몇 px, ox·oy = 놓는 점
}
