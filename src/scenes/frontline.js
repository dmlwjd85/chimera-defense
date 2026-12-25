// Physical motion is local to the view. Combat and clash pressure still use
// the original seats. Only the attack's own impact callback releases the pose.
import { clamp, ease, mix } from './stormInk.js';

// near = 닿는 거리(중심 사이 px, logic/spacing.js). 이미 그보다 붙어 있으면 음수 — 움츠렸다가 조금 물러선 자리에서 침(2026-12-25 겹침 줄이기)
export function drivePlan(dx, ms, strong, turn, speed, near = 49) {
  const dir = dx < 0 ? -1 : 1;
  return {
    dir, strong, high: strong || turn % 2 === 1, elapsed: 0, contact: false,
    back: strong ? 33 : 27,
    reach: Math.min(strong ? 42 : 32, Math.max(near > 49 ? -24 : 0, Math.abs(dx) - near)),
    windup: Math.max(.06, ms / 1000), recovery: .39 / Math.sqrt(speed),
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
    lift, zoom: (.17 * go - .07 * load * (1 - go)) * hold, done: back >= 1,
  };
}

// Faster contact than recovery, with continuous velocity at the peak.
// Settle the weight on the planted foot before easing back into the line.
export function recoil(k) {
  const p = clamp(k);
  return p < .29 ? ease(p / .29) : 1 - ease((p - .29) / .71);
}

// Follow the distance actually covered instead of running a fixed bob on
// the spot. Only the rig moves. Bars and input bounds stay on the ground.
export function footwork(v, body, base, dt, enabled) {
  const { x, y } = v.c;
  const dx = x - (v.footX ?? x), dy = y - (v.footY ?? y);
  v.footX = x; v.footY = y;
  if (!enabled) {
    v.pace = 0; body.y = base; body.angle = 0;
    return;
  }
  const step = Math.min(26, Math.hypot(dx, dy));
  const running = v.walking || v.sortie || v.dash;
  const weight = running ? Math.min(1, step / Math.max(.001, dt * 190)) : 0;
  v.pace = (v.pace ?? 0) + (weight - (v.pace ?? 0)) * (1 - Math.exp(-25 * dt));
  if (running && dt) v.stride = ((v.stride ?? 0) + step / 98) % 1;
  const lift = Math.sin(Math.PI * (v.stride ?? 0)) ** 2 * v.pace;
  const kick = v.kick ? recoil(v.kick.t / v.kick.dur) : 0;
  const cast = v.lunge ? Math.sin(Math.PI * v.lunge.t / v.lunge.dur) : 0;
  // 그려 둔 걷기·뛰기는 그림이 이미 발을 옮긴다. 코드가 또 튀기면 보폭과 어긋나 미끄러져 보인다.
  const drawn = !!(v.gait && v.rig?.inst?.gaitLock);
  const bob = drawn ? 0 : v.rig?.inst?.anims?.move?.steady ? .2 : 1;   // 한 바퀴를 이어 그린 걷기는 그림이 이미 오르내림 → 코드가 또 튀기면 박자가 어긋나 드르륵거림(2026-12-25)
  body.y = base - lift * 6 * bob - kick * Math.min(12, Math.abs(v.kick?.px ?? 0) * .29) - cast * 5;
  body.angle = (v.walkDir || (v.uid ? 1 : -1)) * lift * 3 * bob + Math.sign(v.kick?.px ?? 0) * kick * 10
    + Math.sign(v.lunge?.reach ?? 0) * cast * 5;
}

// Re-aim only during approach. Track the other animal's feet, with a bounded
// contribution from its rush, so two crossing lunges can't drag each other.
export function pursuit(d,target,actor,guard=false,coverSide=1,near=76) {   // near = 표적 앞에서 멈출 거리(logic/spacing.js)
  const gap = guard ? 52 : near;
  const dir = Math.sign(target.c.x - actor.c.x) || (actor.uid?1:-1);
  return Object.assign(d,{target,guard,coverSide,gap:guard?-coverSide*gap:dir*gap,dir,landed:false});
}
export function followDash(v,d,dt) {
  const t=d.target;
  if(!t || t.dying || !t.c?.scene || !t.c.visible || d.t>=d.dur*d.arrive)return;
  const moving=t.dash||t.dive||t.walking;
  const bound=(n,r)=>Math.max(-r,Math.min(r,n));
  const x=(t.bx??t.c.x)+(moving?bound(t.c.x-(t.bx??t.c.x),88):0);
  const y=t.by??t.c.y;
  const weight=1-Math.exp(-dt*19);
  const step=dt*470;
  d.dx+=bound((x-d.gap-(v.bx??v.c.x)-d.dx)*weight,step);
  d.dy+=bound((y+(d.flank??5)-(v.by??v.c.y)-d.dy)*weight,step);
}
// The second attacker comes up alongside the tank, leaving the medic's
// shoulder free. Pick one arc at takeoff even if the front moves later.
export function chaseFlank(y,bounds,medicDy){
  const room=73;
  if(y-room<bounds.min)return room;
  if(y+room>bounds.max)return -room;
  return medicDy>0?-room:room;
}

// The outbound jump has a wind-up and a soft landing, the return is a skip.
// Height is subtracted from the body only, leaving the shadow under its feet.
export function dashBounce(d,k) {
  const back=k>d.leave;
  const p=back ? (k-d.leave)/(1-d.leave) : k/d.arrive;
  if(p<=0 || p>=1)return 0;
  const height=back ? 4 : d.guard ? 21 : d.lift ? 0 : Math.min(18,7+Math.abs(d.dx)*.034);
  return height*Math.sin(Math.PI*p)**2;
}

// A second attack can be queued mid-run. Wait for the remaining approach only.
export const arrivalMs = d => Math.round(1000*Math.max(0,d.arrive*d.dur-d.t));

// Approach a moving formation slot with finite acceleration and braking.
// Bound each axis by the remaining distance, including sudden reversals.
export function walkTo(v, hx, hy, dt, rate, cap) {
  const dx = hx - v.bx, dy = hy - v.by, distance = Math.hypot(dx,dy);
  const factor = Math.min(rate, cap / Math.max(distance, .001));
  const blend = 1 - Math.exp(-dt * 11);
  v.vx = mix(v.vx || 0, dx * factor, blend);
  v.vy = mix(v.vy || 0, dy * factor, blend);
  const x = Math.sign(dx) * Math.min(Math.abs(dx), Math.max(0, Math.sign(dx)*v.vx*dt));
  const y = Math.sign(dy) * Math.min(Math.abs(dy), Math.max(0, Math.sign(dy)*v.vy*dt));
  v.bx += x; v.by += y;
  if (x === dx) v.vx = 0;
  if (y === dy) v.vy = 0;
  return Math.hypot(x,y);
}
