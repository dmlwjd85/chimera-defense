// 직접 그린 보스·필살기 이펙트 그림(public/assets/fx/bossart/<이름>.png)을 칸으로 나눠 씀. 칸 정보 bossFxMeta.js(도구가 씀)
// 그림 기억이 작은 기기에서는 넓이가 1/4인 반쪽 그림을 씀(tools/dotpaint/ult/half.py): 보스 bossart/m/, 동물 필살기 assets/pro/fx/(하늘섬과 같은 그림)
import Phaser from 'phaser';
import META from './bossFxMeta.js';
import HALF from './bossFxHalf.js';
import PRO from './pro/fxMeta.js';
export const FINE = 2, DOT = 2 / FINE;   // 그림은 2배 잘게 찍음: 1칸 = 화면 1px(보스 그림 한 칸과 비슷한 굵기, 2026-12-25)
export const fxKey = (id) => 'bossart-' + id;
const ult = (id) => id.startsWith('ult_'), webp = (id) => ult(id) || id.startsWith('true_'), halfMeta = (id) => (ult(id) ? PRO[id.slice(4)] : HALF[id]) ?? null;
export const hasFxSheet = (id) => !!META[id];
export function queueFxSheet(scene, id) {
  if (!META[id] || scene.textures.exists(fxKey(id))) return; const small = !!globalThis.__smallFx && !!halfMeta(id);
  scene.load.image(fxKey(id), small ? (ult(id) ? `assets/pro/fx/${id.slice(4)}.webp` : `assets/fx/bossart/m/${id}.webp`) : `assets/fx/bossart/${id}.${webp(id) ? 'webp' : 'png'}`);
}
/** 이펙트 k의 칸을 등록하고 { n 장 수, ms 한 장 시간 }을 줌(그림이 없으면 null) */
export function fxFrames(scene, id, k) {
  const m = META[id]?.[k]; if (!m || !scene.textures.exists(fxKey(id))) return null;
  const tex = scene.textures.get(fxKey(id)), h = tex.source[0].width <= 1024 ? halfMeta(id)?.[k] : null, f = h ? 1 : FINE;   // 반쪽 그림은 폭 1024(온 그림은 2048)
  if (!tex.has(k + 0)) { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); (h ?? m)[3].forEach(([x, y, w, q, l, t], i) => tex.add(k + i, 0, x, y, w, q)?.setTrim(m[0] * f, m[1] * f, l, t, w, q)); }
  const g = h ? 2 : 1, px = (tex.pxOf ??= {})[k] ??= Math.max(...(h ?? m)[3].map(([, , w, q]) => w * q)) * g * g;
  return { n: m[3].length, ms: m[2], z: (m[4] ?? 1) * g, g, px, ox: m[5] ?? 0.5, oy: m[6] ?? 0.5 };   // z = 그림 한 칸이 화면 몇 px, ox·oy = 놓는 점, px = 가장 큰 장의 넓이(화면 px²)
}
