// 구운 자료(public/data/alive/<종>.json)를 예전 도트 설정(dot.json)과 같은 모양으로. Phaser 없는 순수 코드(시험 tests/alive.test.js)
import { addPoses } from './poses.js';
export const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
/** 구운 자료(json) → dot.json과 같은 모양. alive 칸에 원래 자료를 달아 둠 */
export function aliveDot(o, stage, scale = 1) {
  if (o._dot) return o._dot;
  if (!o.boss) addPoses(o); const R = o._rect ?? new Int16Array(bytes(o.rect).buffer), frames = [], rects = {}, at0 = {}, no = {}, pad = o.pad ?? 4; let mw = 1, mh = 1, top = o.h;
  const ax = o.ax ?? Math.round(o.w / 2), foot = o.foot;
  for (let k = 0; k < o.nf; k++) { const n = `${o.id}#${k}`, [x, y, w, h] = R.subarray(k * 4, k * 4 + 4); frames.push(n); no[n] = k; at0[n] = [x - ax, y - foot - 1]; rects[n] = [0, 0, w - 2 * pad, h - 2 * pad, x + pad - ax, y + pad - foot - 1]; mw = Math.max(mw, w); mh = Math.max(mh, h); }      // rects = 그림이 있는 곳(전투의 거리 재기용), at0 = 찍는 네모
  const set = {}, c = o.clips, fr = (m) => frames.slice(c[m].f, c[m].f + c[m].n);
  if (o.boss) return o._dot = bossDot(o, { stage, scale, frames, rects, at0, no, mw, mh, ax, foot, fr });
  const at = (m) => c[m].d.slice(0, c[m].hit).reduce((a, b) => a + b, 0);
  const clip = (m, ex = {}) => c[m] && { frames: fr(m), durs: [...c[m].d], ...(c[m].hold ? { hold: { frame: c[m].hit, sec: c[m].hold } } : {}), ...ex };
  const big = (m, power) => clip(m, { events: [[+(at(m) + .01).toFixed(3), 'hit']], alpha: { fx: o.fx ?? 'bite', power, weight: o.weight ?? 1 } });
  Object.assign(set, { idle: clip('idle', { loop: true }), move: clip('walk', { loop: true, steady: true }), run: clip('run', { loop: true, steady: true }), attack: big('a1', 1), attack2: big('a2', 1.45), hit: clip('hit'), stagger: clip('stagger'), down: clip('down', { stay: true }) });
  const t = at('el'); set.skill = { ...big('el', 1.45), events: [[+t.toFixed(3), 'cast'], [+(t + .01).toFixed(3), 'hit']] };
  if (c.fall) set.fall = clip('fall');
  // 네 단계 공격(2026-12-27, tools/alive/tiers.py): 평타는 짧은 원투(b1·b2), 도약과 다리 걸기, 강타는 큰 동작(a2·a1), 스킬은 기를 모았다가(el2·s1). 부를 때마다 차례로 바뀜(next)
  const loop = (key, L) => { L.forEach((x, i) => { x.next = L[(i + 1) % L.length]; }); set[key] = L[0]; }, skillOf = (m, power) => { const q = at(m); return { ...big(m, power), events: [[+q.toFixed(3), 'cast'], [+(q + .01).toFixed(3), 'hit']] }; }, tiers = !!c.b1;
  if (tiers) { loop('attack', [big('b1', .8), big('b2', .8), ...(c.spring ? [big('spring', .8)] : []), ...(c.sweep ? [big('sweep', .8)] : [])]); loop('attack2', [set.attack2, big('a1', 1.2)]); loop('skill', [skillOf('el2', 1.7), skillOf('s1', 1.7)]); }
  if (c.hit2) loop('hit', [set.hit, clip('hit2')]);
  if (c.toss) set.toss = clip('toss');
  // 기본 동작 더하기(tools/alive/base.py): 툭 치기 · 막기 · 깡충 · 피하기 · 다리 걸기 · 붙잡기 · 두리번 · 몸 털기 · 으름장 · 밀기 · 신남
  for (const m of ['block', 'leap', 'dodge', 'look', 'itch', 'taunt']) if (c[m]) set[m] = clip(m);
  for (const m of ['jab', 'sweep', 'grab']) if (c[m]) set[m] = clip(m, { events: [[+(at(m) + .01).toFixed(3), 'hit']] });
  for (const m of ['push', 'victory']) if (c[m]) set[m] = clip(m, { loop: true });
  // 싸우는 동안의 서 있는 자세(poses.js). rate = 제 빠르기의 배: 전투 시계가 절반 빠르기라 몸짓이 굼떠 보이지 않게
  if (c.rdy) Object.assign(set, { rdy: clip('rdy', { loop: true, rate: 1.7 }), dz: clip('dz', { loop: true, rate: 1.5 }), rdy2: clip('rdy2', { rate: 1.7 }), sh: clip('sh', { rate: 2 }) });
  for (const m of ['shot', 'shot2', 'buff', 'cheer', 'sig']) if (c[m]) set[m] = clip(m, { events: [[+(at(m) + .01).toFixed(3), 'hit']] });
  if (c.pop) { const e = (m) => clip(m, { events: [[+(at(m) + .01).toFixed(3), 'hit']] }); loop('shot', [e('pop'), e('shot')]); set.shot3 = e('shot3'); }      // 평타 쏘기 · 스킬 쏘기(모아 쏘기)
  // 역할 동작: 쏘기 · 버프 · 응원 · 시그니처 포즈
  if (c.ult) {      // 영물·키메라: 보통 동작과 화려한 동작을 번갈아(DotInstance.play가 next로 돌려 씀)
    const t2 = at('quake'), ring = (a, b) => { a.next = b; b.next = a; }; set.ult = big('ult', 1.9); if (c.ult2) set.ult2 = big('ult2', 1.9);      // 시그니처 필살기(키메라는 부위 동물 둘의 것)
    if (tiers) { loop('attack2', [big('a2', 1.45), big('flip', 1.6), big('a1', 1.2), big('rush', 1.2)]); loop('skill', [skillOf('el2', 1.7), skillOf('quake', 1.7), skillOf('s1', 1.7)]); }
    else { ring(set.attack, big('rush', 1.2)); ring(set.attack2, big('flip', 1.6)); ring(set.skill, { ...big('quake', 1.7), events: [[+t2.toFixed(3), 'cast'], [+(t2 + .01).toFixed(3), 'hit']] }); }
  }
  for (const n of set.idle.frames) top = Math.min(top, rects[n][5] + foot + 1);
  set.top = Math.max(0, Math.round(top));
  o._dot = { species: o.id, sheet: 'dot-alive-' + o.id, file: 'alive', frameW: o.w, frameH: o.h, foot, cols: 1, anchorX: ax, palette: ['#291a1f'], rects, frames, standing: [], attacks: ['attack', 'attack2'], sets: { [stage]: set }, stages: { [stage]: { set: stage, scale: .25 * scale / (o.den ?? 1) } }, alive: o, no, at0, mw, mh, ults: o.ults ?? null, _checked: true };
  return o._dot;
}
/** 보스(tools/dotpaint/boss/live.py): 동작 이름과 닿는 때가 예전 시트(dotm)와 같음. 걷기·밀기·맞기 말고는 bm_<기술> */
function bossDot(o, { stage, scale, frames, rects, at0, no, mw, mh, ax, foot, fr }) {
  const c = o.clips, set = {}, plain = ['idle', 'move', 'run', 'push', 'hit', 'down']; let top = o.h;
  for (const m of Object.keys(c)) { const q = c[m]; set[plain.includes(m) ? m : 'bm_' + m] = { frames: fr(m), durs: [...q.d], ...(q.loop ? { loop: true } : {}), ...(q.steady ? { steady: true } : {}), ...(q.stay ? { stay: true } : {}), ...(q.hold ? { hold: { frame: q.hold[0], sec: q.hold[1] }, events: q.ev.map((e) => [...e]), drawn: true } : {}) }; }
  const g = set['bm_' + o.main], b = set['bm_' + o.skill]; set.attack = g; set.skill = { ...b, events: [[+(b.events[0][0] - .002).toFixed(4), 'cast'], ...b.events] };      // 큰 기술에는 '시전' 신호를 더함
  for (const n of set.idle.frames) top = Math.min(top, rects[n][5] + foot + 1); set.top = Math.max(0, Math.round(top));
  return { species: o.id, sheet: 'dot-alive-' + o.id, file: 'alive', frameW: o.w, frameH: o.h, foot, cols: 1, anchorX: ax, palette: ['#291a1f'], rects, frames, standing: [...set.idle.frames], attacks: ['attack', 'skill'], sets: { [stage]: set }, stages: { [stage]: { set: stage, scale: o.scale * scale } }, alive: o, no, at0, mw, mh, ults: null, _checked: true };
}
