// Positions belong to the simulation, not to a particular pose or viewport.
// A fixed step advances all six bodies from the same snapshot.
import { fixedStep } from './choreography.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const alive = (a) => a.hp > 0;
export const hasRole = (u, role) => u.roles.includes(role);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const escortIds = (id) => [id === 'skeleton' ? 'normal' : 'skeleton', id === 'fast' ? 'tough' : 'fast'];
const frontline = (s) => s.units.findIndex((u) => alive(u) && hasRole(u, '방패'));
const medic = (s) => s.units.findIndex((u) => alive(u) && hasRole(u, '치료') && !hasRole(u, '방패'));
const striker = (s) => s.units.findIndex((u) => alive(u) && hasRole(u, '공격') && !hasRole(u, '방패'));
// If the healer was picked first, still give the other two distinct slots.
const vanguard = (s, tank) => {
  if (tank >= 0) return tank;
  const d = striker(s);
  return d >= 0 ? d : s.units.findIndex(alive);
};
const shape = (x, y, lane) => ({ x, y, lane, vx: 0, vy: 0, travel: 0, aim: 0, downAt: null });

export function deploy(s) {
  const tank = frontline(s),
    m = medic(s);
  const front = vanguard(s, tank);
  const back = m >= 0 ? m : s.units.findLastIndex((u, i) => i !== front);
  s.units.forEach((u, i) => {
    const point = i === front ? shape(245, 293, 0) : i === back ? shape(100, 367, 1) : shape(137, 200, -1);
    Object.assign(u, point);
    u.next = hasRole(u, '치료') ? 0.85 : u.speed * 0.54;
    u.skillAt = hasRole(u, '방패') ? 1.3 : hasRole(u, '치료') ? 2.65 : 1.85;
  });
  Object.assign(s.foe, shape(760, 288, 0));
  Object.assign(s.foes[1], shape(856, 194, -1));
  Object.assign(s.foes[2], shape(809, 365, 1));
  s.focus = -1;
  s.focusUntil = 0;
  s.taunt = -1;
  s.line = 500;
  target(s);
}

// A focus order redirects damage dealers. Tanks keep screening and healers
// keep healing. The gold leader warning always owns the same tap first.
export function focus(s, index) {
  if (s.phase !== 'fight' || !s.foes[index]?.hp || !s.units.some((u) => u.hp && hasRole(u, '공격')))
    return false;
  s.focus = index;
  s.focusUntil = s.clock + 3;
  target(s);
  return true;
}
export function target(s) {
  const tank = frontline(s),
    m = medic(s),
    d = striker(s);
  const front = vanguard(s, tank);
  const [leader, archer, diver] = s.foes;
  if (s.clock >= s.focusUntil || !s.foes[s.focus]?.hp) s.focus = -1;
  if (s.guard <= s.clock || !s.units[s.taunt]?.hp) s.taunt = -1;
  const protect = s.taunt >= 0;
  const flank = s.units.findLastIndex((u, i) => alive(u) && i !== front);
  const back = m >= 0 ? m : d >= 0 && d !== front ? d : flank >= 0 ? flank : front;
  diver.aim = protect ? s.taunt : back;
  archer.aim = protect ? s.taunt : d >= 0 ? d : back;
  leader.aim = protect ? s.taunt : front;
  if (!protect && leader.id === 'en_fast' && s.attack % 2 === 1) {
    const exposed = s.units.reduce(
      (i, u, j) =>
        alive(u) && !hasRole(u, '방패') && (i < 0 || u.hp / u.max < s.units[i].hp / s.units[i].max) ? j : i,
      -1,
    );
    if (exposed >= 0) leader.aim = exposed;
  }
  // Lock during telegraphs. A deliberate taunt can peel even a committed dive.
  if (!protect && s.units[leader.lock]?.hp) leader.aim = leader.lock;
  if (leader.next - s.clock <= 1.3 + 1e-6) leader.lock = leader.aim;
  else leader.lock = null;
  // One shield peels. A second one holds the line against the captain.
  const otherTank = s.units.findIndex((u, i) => i !== tank && alive(u) && hasRole(u, '방패'));
  const interceptor = protect ? s.taunt : otherTank >= 0 ? otherTank : tank;
  const danger = !!diver.hp && back !== front && distance(diver, s.units[back]) < 300;
  s.units.forEach((u, i) => {
    if (!u.hp) return;
    const shield = hasRole(u, '방패'),
      damage = hasRole(u, '공격');
    if (damage && s.focus >= 0) u.aim = s.focus;
    else if (shield && i === interceptor && (protect || danger) && diver.hp) u.aim = 2;
    else if (shield) u.aim = 0;
    else if (i === front) u.aim = 0;
    else if (tank < 0 && i === back && diver.hp) u.aim = 2;
    else if (damage) u.aim = archer.hp ? 1 : diver.hp ? 2 : 0;
    else u.aim = diver.hp ? 2 : 0;
  });
}

// Smoothly steer the pack as the health advantage shifts. The line is a
// preferred meeting point. Melee reach is checked against the real target.
export function advance(s) {
  target(s);
  const [leader, archer, diver] = s.foes;
  const tank = frontline(s),
    front = s.units[vanguard(s, tank)];
  if (!front) return;
  const health = (arr) => arr.reduce((a, u) => a + u.hp / u.max, 0) / arr.length;
  const pressure = (health(s.units) - health(s.foes)) * 168 + (s.rush > s.clock ? 58 : 0);
  s.line += clamp(500 + pressure - s.line, -4, 4);
  const line = s.line,
    t = s.clock;
  const plans = [];
  const steer = (u, x, y, speed) => {
    if (!alive(u)) return;
    plans.push({ u, x: clamp(x, 82, 918), y: clamp(y, 185, 382), speed });
  };
  const mark = s.units[leader.aim] ?? front;
  const dives = leader.aim !== s.units.indexOf(front);
  const large = s.round >= 4;
  const gap = large ? 188 : 137;
  const press = Math.min(line + gap * 0.55, mark.x + gap + 19);
  steer(leader, dives ? mark.x + gap : press, dives ? mark.y : 273 + 14 * Math.sin(2.8 * t), dives ? 420 : 310);
  steer(
    archer,
    large ? 765 + Math.sin(t * 2.3) * 24 : Math.min(line + 237, leader.x + 218) + Math.sin(t * 2.3) * 29,
    196 + 14 * Math.cos(t * 2.1),
    235,
  );
  const victim = s.units[diver.aim] ?? front;
  const blocking = s.taunt >= 0 ? s.taunt : s.units.findIndex((u) => u.hp && hasRole(u, '방패') && u.aim === 2);
  const cover = s.units[blocking];
  const closest = cover ? cover.x + 105 : 0;
  steer(
    diver,
    Math.max(closest, Math.min(line + 95, victim.x + 130)),
    Math.max(347, victim.y + 10),
    diver.id === 'en_fast' ? 405 : 326,
  );
  for (const u of s.units) {
    if (!u.hp) continue;
    const aim = s.foes[u.aim];
    const shield = hasRole(u, '방패');
    const medicOnly = !shield && !hasRole(u, '공격');
    const orbit = Math.sin(t * 3 + u.lane * 1.7);
    if (medicOnly) {
      const danger = diver.hp && diver.aim === s.units.indexOf(u) && distance(u, diver) < 250;
      const patient = s.units.filter(alive).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      const reach = patient.hp / patient.max < 0.93 ? patient.x - 421 : 0;
      const follow = front === u ? line - 208 : Math.min(line - 192, front.x - 164);
      steer(
        u,
        Math.max(143, reach, follow - (danger ? 67 : 0)) + orbit * 18,
        danger ? 319 : 368 + orbit * 11,
        268,
      );
    } else if (large && u.aim === 1) {
      // Break around the far side of a large boss to meet its marksman.
      steer(u, aim.x + 118 + orbit * 15, aim.y + (u.lane === 1 ? 88 : 8), 455);
    } else if (shield && u.aim === 2) {
      // Move between support and diver without dragging the whole team home.
      steer(u, Math.max(line - 152, Math.min(line - 60, aim.x - 125)), 338 + orbit * 12, 365);
    } else if (shield && u.aim === 0) {
      steer(
        u,
        Math.min(leader.x - gap + 10, line - gap * 0.52) + orbit * 19,
        (cover && cover !== u ? 253 : 299 + u.lane * 76) + orbit * 11,
        302,
      );
    } else {
      const p = u.aim === 0 ? gap : 125;
      const offset = u.aim === 1 ? (u.lane === 1 ? 82 : 0) : u.lane * 86;
      steer(u, aim.x - p + orbit * 19, aim.y + offset, shield ? 354 : 465);
    }
  }
  // A dashing melee fighter should never have to pass through the tank
  // to hit the medic when it is screened. Move aggro to the interceptor.
  if (cover && distance(diver, cover) < 186) diver.aim = blocking;
  // Keep silhouettes apart when two allies converge on the same opponent.
  for (const { u, x, y, speed } of plans) {
    let dx = x - u.x,
      dy = y - u.y;
    for (const other of u.roles ? s.units : s.foes) {
      if (other === u || !alive(other)) continue;
      const ax = u.x - other.x,
        ay = u.y - other.y;
      const d = Math.hypot(ax, ay * 1.22);
      if (d >= 135) continue;
      const push = ((135 - d) * 0.69) / (d || 1);
      dx += ax * push;
      dy += (ay || Math.sign(u.lane - other.lane)) * push;
    }
    const len = Math.max(1, Math.hypot(dx, dy)),
      pace = Math.min(speed / len, 6.4);
    const hold = u.action && s.clock - u.start <= u.action.hold;
    const k = hold ? 0 : pace;
    u.vx += (dx * k - u.vx) * 0.48;
    u.vy += (dy * k - u.vy) * 0.48;
  }
  for (const { u } of plans) {
    u.x = clamp(u.x + u.vx * fixedStep, 83, 918);
    u.y = clamp(u.y + u.vy * fixedStep, 182, 384);
    u.travel += Math.hypot(u.vx, u.vy) * fixedStep;
  }
}
