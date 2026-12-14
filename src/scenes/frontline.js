// Physical motion is local to the view. Combat and clash pressure still use
// the original seats. Only the attack's own impact callback releases the pose.
import { clamp, ease, mix } from './stormInk.js';

export function drivePlan(dx, ms, strong, turn, speed) {
  const dir = dx < 0 ? -1 : 1;
  return {
    dir, strong, high: strong || turn % 2 === 1, elapsed: 0, contact: false,
    back: strong ? 44 : 32,
    reach: Math.min(strong ? 42 : 32, Math.max(0, Math.abs(dx) - 49)),
    windup: Math.max(.06, ms / 1000), recovery: .31 / Math.sqrt(speed),
  };
}
export function drivePose(d, dt) {
  d.elapsed += dt;
  const t = clamp(d.elapsed / d.windup);
  const load = d.contact ? 0 : Math.sin(Math.PI * .5 * clamp(t / .45));
  const go = d.contact ? 1 : ease((t - .45) / .55);
  const back = d.contact ? clamp(d.elapsed / d.recovery) : 0;
  const hold = 1 - ease(back);
  const leap = d.high ? 29 : 11;
  const lift = leap * hold * (go + .38 * Math.sin(Math.PI * go));
  return {
    x: d.dir * mix(-d.back * load, d.reach, go) * hold,
    y: 7 * load * (1 - go) - lift,
    lean: d.dir * mix(-13 * load, d.high ? -4 : 14, go) * hold,
    lift, zoom: (.23 * go - .07 * load * (1 - go)) * hold, done: back >= 1,
  };
}
