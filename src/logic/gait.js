// 걷기·뛰기 그림과 이동 거리를 맞춘다. 한 사이클이 끝날 때 보폭만큼만 자리가 옮겨져 발이 미끄러지지 않는다.
// 2026-12-26 "움직임이 슉슉 미끄러져 보이는데 걷기 뛰기로 정비례하게 움직이게": 보폭은 그림에서 재고(rig/alive/feet.js), 자리는 발을 떼는 동안에만 바꾸고(footing), 폴짝 걸음은 뛰는 동안에만 나아간다.
import { clipDuration } from '../rig/dotData.js';
import { travelOf } from '../rig/alive/feet.js';

export const GAIT_WALK = 'move';
export const GAIT_RUN = 'run';
/** 이보다 짧으면 걷고, 멀거나 싸움 중 빠른 이동이면 뛴다. */
export const RUN_DIST = 148;
export const RUN_SPEED = 168;

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** 그려 둔 이동 장. 대기 장을 통통 튀겨 만든 가짜 걷기는 쓰지 않는다. */
export function drawnClip(anims, name) {
  const clip = anims?.[name];
  if (!clip?.frames?.length || !clip.durs?.length) return null;
  if (clip.fx?.bob) return null;
  return clip;
}

export function cycleOf(clip) {
  return Math.max(0.05, clipDuration(clip));
}

/** 한 사이클(보통 두 걸음)이 화면에서 나아가는 거리. 몸이 클수록 보폭도 크다. */
export function strideOf(gait, bodyPx, real = null) {   // real = 그림에서 잰 보폭(선 키의 배). 없으면(예전 도트) 어림값
  const h = Math.max(24, bodyPx || 90);
  if (real > 0) return Math.max(gait === GAIT_RUN ? 28 : 12, h * real);
  return gait === GAIT_RUN ? Math.max(28, h * 0.84) : Math.max(16, h * 0.48);
}

export function bodyPxOf(v) {
  const view = v?.rig?.view;
  let h = 88;
  if (view?.dot && view.inst) {
    const top = view.inst.set?.top ?? 0;
    h = Math.abs((view.dot.foot + 1 - top) * (view.px ?? 2) * (view.inst.stageDef?.scale ?? 1));
  } else if (view?.topY) h = Math.abs(view.topY());
  const cs = v?.c?.scaleY ?? 1;
  const ts = v?.tok?.scaleY ?? v?.sub?.scaleY ?? v?.holder?.scaleY ?? 1;
  return Math.max(24, h * cs * ts);
}

/** 짧은 거리는 걷기, 멀거나 빠른 이동은 뛰기. 뛰기 그림이 없으면 걷기로 달린다. */
export function pickGait(anims, { dist = 0, speed = 0, run = false } = {}) {
  const walk = drawnClip(anims, GAIT_WALK);
  const hop = drawnClip(anims, GAIT_RUN);
  if ((run || dist >= RUN_DIST || speed >= RUN_SPEED) && hop) return GAIT_RUN;
  if (walk) return GAIT_WALK;
  if (hop) return GAIT_RUN;
  return null;
}

/** 발 놀림이 어색하지 않은 빠르기(그림 원래 빠르기의 배). 잰 보폭을 쓰면 뛰기는 원래도 빨라서 천천히 쪽으로 넓게 */
const PACE = { [GAIT_WALK]: [0.7, 1.55], [GAIT_RUN]: [0.5, 1.2] };
export function gaitPlan(gait, clip, bodyPx, wantSpeed, real = null, quick = 1) {   // real = travelOf() 결과, quick = 배속·살금살금일 때 더 빨라도 되는 배
  const stride = strideOf(gait, bodyPx, real?.stride);
  const cycle = cycleOf(clip);
  const natural = stride / cycle;
  const [lo, hi] = real ? PACE[gait] : [0.58, 1.62], timeScale = clamp((wantSpeed || natural) / natural, lo, hi * quick);
  return { gait, stride, cycle, natural, timeScale, speed: natural * timeScale, hop: !!real?.hop };
}

/** 그 그림(inst)의 걸음 계획. want = 가고 싶은 빠르기(px/초). 그림에서 잰 보폭을 씀 */
export function planFor(inst, gait, bodyPx, want, quick = 1) {
  const clip = inst?.anims?.[gait]; if (!clip) return null; const o = inst.dot?.alive;
  return gaitPlan(gait, clip, bodyPx, want, o ? travelOf(o, gait === GAIT_RUN ? 'run' : 'walk') : null, quick);
}
/** 자리와 빠르기를 규칙이 정할 때(수비전): 그 빠르기에 어울리는 걸음. 걷기로 따라갈 수 있으면 걷고, 그보다 빠르면 뜀 */
export function gaitFor(v, inst, bodyPx, speed) {
  v.gaitSp = (v.gaitSp ?? speed) + (speed - (v.gaitSp ?? speed)) * 0.12;
  const walk = drawnClip(inst.anims, GAIT_WALK) && planFor(inst, GAIT_WALK, bodyPx, v.gaitSp), run = drawnClip(inst.anims, GAIT_RUN) && planFor(inst, GAIT_RUN, bodyPx, v.gaitSp);
  return !walk ? run || null : !run ? walk : v.gaitSp > walk.natural * (v.gait === GAIT_RUN ? 1.4 : 1.9) ? run : walk;
}

// ---- 발 디딤: 언제 발을 떼고 어디서 멈추나
/** 이만큼 어긋나기 전에는 제자리에 발을 딛고 서 있음(px). 조금씩 미끄러져 맞추지 않게 */
export const STEP_OFF = 24;
/**
 * 이번에 걸을까. v.goal = 지금 가고 있는 자리(걷는 동안 목표가 조금 흔들려도 그대로 두어 걸음이 고르게). 반환 = 가야 할 자리 또는 null(서 있음)
 *  hold = 때리기·맞기처럼 발을 땅에 둔 동작 중, off = 발을 떼는 거리
 */
export function footing(v, hx, hy, { hold = false, off = STEP_OFF, retarget = 34 } = {}) {
  const bx = v.bx ?? hx, by = v.by ?? hy;
  if (hold) { v.goal = null; return null; }
  if (v.goal && Math.hypot(hx - v.goal[0], hy - v.goal[1]) > Math.min(retarget, off + 10)) v.goal = [hx, hy];
  if (!v.goal) { if (Math.hypot(hx - bx, hy - by) <= off) return null; v.goal = [hx, hy]; v.gaitPhase = 0; v.goGait = null; }
  if (Math.hypot(v.goal[0] - bx, v.goal[1] - by) <= 0.75) { v.bx = v.goal[0]; v.by = v.goal[1]; v.goal = null; return null; }
  return v.goal;
}
/** 폴짝 걸음에서 한 바퀴 가운데 움츠린 몫 */
const REST = 0.3;
const airOf = (p) => (p <= REST ? 0 : (p - REST) / (1 - REST));
/**
 * 발걸음만큼 옮김. 반환 = 이번에 옮긴 거리. v.gaitPhase(0~1)는 그림의 진행.
 *  걷기·뛰기: 옮긴 거리 ÷ 보폭만큼 그림이 나아감. 마지막 걸음은 두 발이 모이는 장에서 멈추게 보폭을 조금(±22%) 맞춤.
 *  폴짝 걸음: 움츠린 동안에는 제자리, 뛴 동안에만 나아가고, 마지막 한 번은 남은 거리만큼만 뜀.
 *  back = 뒷걸음(그림을 거꾸로)
 */
export function stepGait(v, hx, hy, dt, plan, back = false) {
  if (v.bx == null) { v.bx = v.x ?? 0; v.by = v.y ?? 0; }
  const dx = hx - v.bx, dy = hy - v.by, dist = Math.hypot(dx, dy);
  if (v.gait !== plan.gait) { v.gait = plan.gait; v.gaitDist = 0; v.gaitPlant = 0; v.gaitPhase = 0; v.hopLen = null; }
  const put = (d) => { const k = dist > 0 ? Math.min(1, d / dist) : 1; v.bx += dx * k; v.by += dy * k; v.gaitDist = (v.gaitDist || 0) + d; v.gaitStride = plan.stride; v.gaitCycle = plan.cycle; return d; };
  let p = v.gaitPhase ?? 0;
  if (plan.hop) {
    const q = p + Math.max(0, dt) * plan.timeScale / plan.cycle;
    if (p <= REST && q > REST || v.hopLen == null) v.hopLen = dist / Math.max(1, Math.round(dist / plan.stride + 0.2));
    const end = Math.min(1, q), d = Math.min(dist, v.hopLen * (airOf(end) - airOf(p))); if (q >= 1) v.hopLen = null;
    v.gaitPhase = q % 1; return put(d);
  }
  const d = Math.min(dist, plan.speed * Math.max(0, dt)); let L = plan.stride;
  if (dist < L * 1.6 && plan.fit !== false) {      // fit = false: 움직이는 자리를 따라가는 중(멈출 곳이 정해지지 않음)
    const at = back ? 1 - p : p, n = dist / L; let left = Math.round((at + n) * 2) / 2 - at; if (left < n * 0.6) left += 0.5; L = clamp(dist / left, L * 0.78, L * 1.22); }
  v.gaitPhase = (((p + (back ? -d : d) / L) % 1) + 1) % 1;
  return put(d);
}
/** 자리를 다른 것(치고 빠지기·입장)이 정할 때: 옮겨진 거리만큼 그림을 나아가게 */
export function carryGait(v, moved, plan, back = false) {
  if (!(moved > 0) || !plan?.gait) return false;
  if (v.gait !== plan.gait) { v.gait = plan.gait; v.gaitDist = 0; v.gaitPlant = 0; v.gaitPhase = plan.hop ? REST : 0; }
  let p = (v.gaitPhase ?? 0) + (back ? -moved : moved) / plan.stride * (plan.hop ? 1 - REST : 1); p = ((p % 1) + 1) % 1;
  if (plan.hop && p < REST) p += REST;      // 멈출 틈이 없으니 움츠리는 장은 건너뜀
  v.gaitPhase = p % 1; v.gaitDist = (v.gaitDist || 0) + moved; v.gaitStride = plan.stride; v.gaitCycle = plan.cycle; v.gaitScale = plan.timeScale;
  return true;
}

/** 이동 거리 ÷ 보폭 = 동작 진행. 그림이 간 만큼만 자리가 바뀐 것과 같다. */
export function lockClip(inst, gait, traveled, stride, cycle) {
  if (!inst?.anims?.[gait] || !inst.cur) return false;
  if (inst.motion !== gait) inst.play(gait, { loop: true });
  const phase = stride > 0 ? ((traveled / stride) % 1 + 1) % 1 : 0;
  inst.cur.t = phase * cycle;
  inst.cur.done = false;
  inst.timeScale = 0;
  inst.gaitLock = true;
  return true;
}

export function unlockClip(inst) {
  if (!inst?.gaitLock) return;
  inst.gaitLock = false;
  inst.timeScale = 1;
}

export function clearGait(v) {
  if (!v) return;
  unlockClip(v.rig?.inst);
  v.gait = null;
  v.gaitDist = 0;
  v.gaitPhase = 0;
}

/** 발이 땅에 닿는 반 사이클마다 true. 먼지 타이밍용. */
export function plantTick(v) {
  if (!v?.gaitStride) return false;
  const step = Math.floor((v.gaitDist || 0) / (v.gaitStride * 0.5));
  if (step === (v.gaitPlant ?? 0)) return false;
  v.gaitPlant = step;
  return step > 0;
}

export function reducedMotion() {
  try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches; } catch { return false; }
}
