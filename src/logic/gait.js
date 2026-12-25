// 걷기·뛰기 그림과 이동 거리를 맞춘다. 한 사이클이 끝날 때 보폭만큼만 자리가 옮겨져 발이 미끄러지지 않는다.
import { clipDuration } from '../rig/dotData.js';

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
export function strideOf(gait, bodyPx) {
  const h = Math.max(24, bodyPx || 90);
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

export function gaitPlan(gait, clip, bodyPx, wantSpeed) {
  const stride = strideOf(gait, bodyPx);
  const cycle = cycleOf(clip);
  const natural = stride / cycle;
  const timeScale = clamp((wantSpeed || natural) / natural, 0.58, 1.62);
  return { gait, stride, cycle, natural, timeScale, speed: natural * timeScale };
}

/** 목표까지 이번 프레임에 갈 수 있는 만큼만 옮긴다. 반환 = 옮긴 거리. */
export function advanceGait(v, hx, hy, dt, speed) {
  if (v.bx == null) { v.bx = v.x ?? 0; v.by = v.y ?? 0; }
  const dx = hx - v.bx, dy = hy - v.by, dist = Math.hypot(dx, dy);
  if (dist <= 0.75) {
    v.bx = hx; v.by = hy; v.vx = 0; v.vy = 0;
    return dist;
  }
  const step = Math.min(dist, Math.max(0, speed) * Math.max(0, dt));
  v.bx += (dx / dist) * step;
  v.by += (dy / dist) * step;
  v.vx = (dx / dist) * speed;
  v.vy = (dy / dist) * speed;
  return step;
}

export function noteTravel(v, moved, plan) {
  if (!(moved > 0.05) || !plan?.gait) return false;
  if (v.gait !== plan.gait) { v.gait = plan.gait; v.gaitDist = 0; v.gaitPlant = 0; }
  v.gaitDist = (v.gaitDist || 0) + moved;
  v.gaitStride = plan.stride;
  v.gaitCycle = plan.cycle;
  v.gaitScale = plan.timeScale;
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
