// 스킨 입히기(2026-12-24): 원래 동작 시트를 다시 칠한 새 시트를 만들어 바꿔 끼운다.
//  - 칠하는 일은 화면 뒤 일꾼이 하고, 다 될 때까지는 원래 모습으로 움직인다. 일꾼을 못 쓰는 기기는 화면 쪽에서 몇 밀리초씩 나눠 칠한다.
//  - 내 동물에게만 입힌다: 적·친구의 동물을 만드는 곳에서는 부르지 않는다.
//  - 새 시트 이름은 'dot-m-…'으로 시작해, 전투가 끝나면 dropMotionSheets가 원래 시트와 함께 내린다.
import { skinOf } from '../logic/cosmetics.js';
import { paintSheet, paintSome, PAD } from '../logic/skinSheet.js';
import { FX_ART } from '../logic/skinFx.js';
import { ensureDotFrames } from '../rig/DotView.js';

const jobs = new Map();      // 새 시트 이름 → 기다리는 함수들
const layouts = new Map();   // 새 시트 이름 → 장 자리
let worker = null, dead = false, seq = 0;
const waiting = new Map();   // 일 번호 → 끝나면 부를 함수

const keyOf = (dot, skin) => `${dot.sheet.startsWith('dot-m-') ? dot.sheet : 'dot-m-' + dot.sheet}~${skin.id}`;
const canWear = (dot) => !!(dot?.rects && dot.palette && dot.species);

function pixels(scene, dot) {
  const src = scene.textures.get(dot.sheet)?.getSourceImage?.();
  if (!src?.width) return null;
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0);
  return { px: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width };
}
const jobOf = (dot, skin, p) => ({ species: dot.species, palette: dot.palette, rects: dot.rects, look: skin.look, first: Object.values(dot.sets)[0]?.idle?.frames?.[0], ...p });

function startWorker() {
  if (worker || dead) return worker;
  try {
    worker = new Worker(new URL('./skinWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { const f = waiting.get(data.id); waiting.delete(data.id); f?.(data.error ? null : data); };
    worker.onerror = (e) => { e?.preventDefault?.(); dead = true; worker = null; const all = [...waiting.values()]; waiting.clear(); all.forEach((f) => f(null)); };
  } catch { dead = true; worker = null; }
  return worker;
}
/** 일꾼 없이: 한 번에 6밀리초씩 나눠 칠함 */
function paintSlow(job, done) {
  let g;
  try { g = paintSheet(job); } catch { done(null); return; }
  const step = () => {
    try { const t0 = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t0 < 6); if (r.done) done(r.value); else setTimeout(step, 12); } catch { done(null); }
  };
  step();
}

/** 스킨을 입힌 시트(도트 설정)를 만들어 then(dot)으로 돌려준다. 못 만들면 부르지 않는다(원래 모습 그대로) */
export function skinnedDot(scene, dot, skin, then) {
  if (!skin || !canWear(dot)) return;
  const key = keyOf(dot, skin), tm = scene.textures;
  const give = () => { const d = { ...dot, sheet: key, rects: layouts.get(key), worn: skin.id }; if (ensureDotFrames({ textures: tm }, d)) then(d); };
  if (tm.exists(key) && layouts.has(key)) { give(); return; }
  if (jobs.has(key)) { jobs.get(key).push(give); return; }
  jobs.set(key, [give]);
  const finish = (r) => {
    const list = jobs.get(key) ?? []; jobs.delete(key);
    if (!r || !tm.exists(dot.sheet)) return;   // 그 사이 화면이 닫혀 원래 시트가 내려갔으면 새 시트도 만들지 않음
    if (!tm.exists(key)) {
      const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h;
      const g = cv.getContext('2d'), im = g.createImageData(r.w, r.h);
      im.data.set(r.data); g.putImageData(im, 0, 0);
      tm.addCanvas(key, cv); layouts.set(key, r.rects);
    }
    for (const f of list) { try { f(); } catch (e) { console.warn('skin', e); } }
  };
  let p = null;
  try { p = pixels(scene, dot); } catch { /* 그림을 읽을 수 없는 기기 */ }
  if (!p) { jobs.delete(key); return; }
  const job = jobOf(dot, skin, p);
  if (!startWorker()) { paintSlow(job, finish); return; }
  const id = ++seq;
  waiting.set(id, (r) => { if (r) finish(r); else paintSlow(jobOf(dot, skin, pixels(scene, dot) ?? p), finish); });
  try { worker.postMessage({ ...job, id }); } catch { waiting.delete(id); paintSlow(job, finish); }
}

/** 상점 카드 그림 한 장(스킨을 입힌 서 있는 모습). 바로 칠하므로 몇 밀리초 걸림. 돌려줌: 텍스처 이름 또는 null */
export function skinPortrait(scene, dot, skin, frame) {
  if (!canWear(dot)) return null;
  const key = `${keyOf(dot, skin ?? { id: 'plain' })}-one`;
  if (scene.textures.exists(key)) return key;
  if (!skin) return null;
  const p = pixels(scene, dot); if (!p) return null;
  const r = paintSome(jobOf(dot, skin, p), [frame])[frame]; if (!r) return null;
  const cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h;
  const g = cv.getContext('2d'), im = g.createImageData(r.w, r.h); im.data.set(r.data); g.putImageData(im, 0, 0);
  scene.textures.addCanvas(key, cv).setFilter(1);
  return key;
}

/** 움직이는 그림(unitRig가 만든 것)에 입히기. fx = 둘레 알갱이 수(0이면 없음) */
export function dressRig(scene, rig, unit, { skin = skinOf(scene.registry.get('save'), unit), fx = null } = {}) {
  if (!rig?.dot || !rig.view?.wear || !skin) return rig;
  rig.view.bare = true;   // 덧그리는 장신구는 스킨이 칠해지는 동안에도 보이지 않게
  const n = fx ?? (skin.tier === 3 ? 4 : 0);   // 전투는 차분하게: 전설 스킨만 네 알
  skinnedDot(scene, rig.view.dot, skin, (d) => { if (rig.view.sprite?.scene) rig.view.wear(d, n && FX_ART[skin.fx] ? { kind: skin.fx, n } : null, skin.look); });
  return rig;
}

/** 멈춘 초상화 그림(ui.js unitToken)에 입히기 */
export function dressToken(scene, token, unit) {
  const f = token?.face, skin = f && skinOf(scene.registry.get('save'), unit);
  if (!skin) return token;
  skinnedDot(scene, f.dot, skin, (d) => {
    const im = f.img; if (!im?.scene) return;
    const w = im.frame.width, h = im.frame.height, ox = im.originX * w, oy = im.originY * h;
    im.setTexture(d.sheet, im.frame.name).setOrigin((ox + PAD) / (w + PAD * 2), (oy + PAD) / (h + PAD * 2));
  });
  return token;
}
