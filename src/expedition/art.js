// Same animated, joint-driven art as the campaign. Keep the soft renderer local
// to the expedition so closing it also releases the decoded frames.
import { aliveDot } from '../rig/alive/aliveData.js';
import { SoftDesk } from '../rig/alive/softDesk.js';
import { cell, CELL_W, CELL_H, CELLS, FX_FILE } from '../rig/actionFrames.js';
import { reducedMotion } from '../logic/gait.js';
import { attack, contactPhase, pathAt, impactAt } from './choreography.js';
import { incoming, counterWindow } from './rules.js';

const clamp = (x) => Math.min(1, Math.max(0, x));
export const ink = { fire: '#ff945d', earth: '#ffe37d', moon: '#92dbff', thunder: '#d8abff' };
export class ExpeditionArt {
  constructor() {
    this.desk = new SoftDesk({}, { cap: 8 * 1024 * 1024 });
    this.sheet = new Map();
    this.wait = new Map();
    this.pad = document.createElement('canvas');
    this.pad.width = this.pad.height = 800;
    this.context = this.pad.getContext('2d');
    this.abort = new AbortController();
    this.atlas = new Image();
    this.atlas.src = './' + FX_FILE;
    this.quiet = reducedMotion();
    this.points = new WeakMap();
  }
  async load(id) {
    if (this.sheet.has(id)) return;
    if (!this.wait.has(id))
      this.wait.set(
        id,
        this.read(id).finally(() => this.wait.delete(id)),
      );
    return this.wait.get(id);
  }
  async read(id) {
    const resp = await fetch('./data/alive/' + id + '.json', { signal: this.abort.signal });
    if (!resp.ok) throw Error(id);
    const dot = aliveDot(await resp.json(), 'adult');
    if (!this.abort.signal.aborted) this.sheet.set(id, dot);
  }
  release(keep) {
    const remove = [...this.sheet.keys()].filter((k) => !keep.includes(k));
    this.desk.drop(remove);
    for (const k of remove) this.sheet.delete(k);
  }
  destroy() {
    this.abort.abort();
    this.sheet.clear();
    this.desk.drop();
  }
  sprite(c, id, x, y, height, motion, phase, flip = false, opacity = 1, solid = null) {
    const dot = this.sheet.get(id);
    if (!dot) return;
    const clips = dot.alive.clips;
    const clip = clips[motion] ?? clips[motion === 'smash' ? 'a2' : 'a1'] ?? clips.attack ?? clips.idle;
    const k = clip.f + Math.min(clip.n - 1, Math.floor(clamp(phase) * clip.n));
    const home = dot.rects[dot.frames[clips.idle.f]];
    const z = height / Math.max(home[3], home[2] * 0.68);
    const v = { dot, k, px: Math.min(1, z) };
    const frame = this.desk.frame(v);
    const [dx, dy] = dot.at0[dot.frames[k]];
    if (frame.w > this.pad.width || frame.h > this.pad.height) {
      this.pad.width = Math.max(frame.w, this.pad.width);
      this.pad.height = Math.max(frame.h, this.pad.height);
    }
    this.desk.put(this.context, frame, dot, solid);
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(flip ? -z : z, z);
    c.globalAlpha = opacity;
    c.imageSmoothingEnabled = false;
    c.drawImage(this.pad, 0, 0, frame.w, frame.h, dx, dy, frame.w / v.s, frame.h / v.s);
    c.restore();
  }
  portrait(canvas, t) {
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, 240, 190);
    this.sprite(c, canvas.dataset.art, 120, 171, 142, 'idle', (t * 0.52) % 1);
  }
  burst(c, kind, p, x, y, z = 3, reverse = false, opacity = 1) {
    if (!this.atlas.naturalWidth || p < 0 || p >= 1) return;
    const frame = cell(kind, p);
    c.save();
    c.imageSmoothingEnabled = false;
    c.globalAlpha = opacity * clamp((1 - p) * 3.5);
    c.translate(Math.round(x), Math.round(y));
    c.scale(reverse ? -z : z, z);
    c.drawImage(
      this.atlas,
      (frame % CELLS) * CELL_W,
      Math.floor(frame / CELLS) * CELL_H,
      CELL_W,
      CELL_H,
      -CELL_W / 2,
      -CELL_H / 2,
      CELL_W,
      CELL_H,
    );
    c.restore();
  }
  // Pose a jointed sprite around its actual strike frame. Movement is
  // sampled at display rate, while time and results still advance in ticks.
  pick(clientX, clientY, canvas) {
    // object-fit:contain leaves letterboxing on tall phones. Aim in game space.
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / canvas.width, r.height / canvas.height);
    const x = (clientX - r.left - r.width / 2) / scale + canvas.width / 2;
    const y = (clientY - r.top - r.height / 2) / scale + canvas.height / 2;
    let best = 1,
      pick = -1;
    for (const { u, x: cx, y: cy, size, i } of this.targets ?? []) {
      if (!u.hp) continue;
      const d = Math.hypot(
        (x - cx) / Math.max(73, 0.63 * size),
        (y - cy + size * 0.46) / Math.max(77, 0.72 * size),
      );
      if (d < best) {
        best = d;
        pick = -1 - i;
      }
    }
    return pick;
  }
  actor(s, u, i, t, offset, size, parry) {
    const enemy = i < 0,
      index = enemy ? -1 - i : i;
    const clips = this.sheet.get(u.id).alive.clips;
    const inAction = u.action && t < u.poseUntil;
    const move = inAction ? u.action : attack(u, i === -1 ? s.attack : u.count);
    if (!inAction && (i === -2 || u.id === 'rabbit')) {
      move.lift = 6;
      move.ranged = true;
    }
    const aim = inAction ? move.target : u.aim;
    const victim = (enemy ? s.units : s.foes)[aim];
    const dir = victim && Math.abs(victim.x - u.x) > 12 ? Math.sign(victim.x - u.x) : enemy ? -1 : 1;
    const age = t - (inAction ? u.start : impactAt(u.next));
    const active = u.hp > 0 && (inAction || (age < 0 && age >= -move.lead));
    const path = pathAt(move, active ? age : -1);
    const speed = Math.hypot(u.vx, u.vy);
    const elapsed = u.hp ? Math.max(0, Math.min(0.05, t - s.clock)) : 0;
    const moving = speed > 72 && u.hp;
    const gait = speed > 208 ? 'run' : clips.walk ? 'walk' : 'move';
    let motion = active ? move.clip : moving ? gait : clips.rdy ? 'rdy' : 'idle';
    let phase = active
      ? contactPhase(clips[motion] ?? clips.a1, path)
      : moving
        ? ((u.travel + speed * elapsed) / 156) % 1
        : (t * 0.91 + index * 0.26) % 1;
    const bx = u.x + u.vx * elapsed,
      by = offset + u.y + u.vy * elapsed;
    const power = this.quiet ? 0.36 : 1;
    // The root stays where the fighter actually moved. Only a short final
    // stride and the airborne arc are applied on top of that position.
    const gap = victim ? Math.abs(victim.x - u.x) : 0;
    const lunge = clamp((gap - (size * 0.49 + 44)) / 125) * Math.min(76, gap * 0.38);
    let x = bx + dir * (path.x * 0.7 + lunge * path.reach),
      y = by + path.y * 0.66;
    const since = t - (u.stagger || 0) + (enemy ? 0.13 : 0.21);
    const hit = u.stagger > 0 && since >= 0 && since < 0.26;
    const counter = parry?.index === i ? t - parry.t : Infinity;
    const isGuard = u.roles?.includes('방패');
    if (hit) {
      const recoil = Math.sin(Math.PI * Math.sqrt(since / 0.26));
      x -= dir * recoil * (move.boss ? 13 : 22) * power;
      y -= recoil * 8 * power;
      if (!active) {
        motion = 'hit';
        phase = clamp((since - 0.035) / 0.22);
      }
    }
    if (counter < 0.43) {
      const p = counter / 0.43;
      motion = isGuard && clips.riposte ? 'riposte' : 'dodge';
      phase = clamp(0.19 + p * 0.81);
      x += dir * (isGuard ? 20 : -52) * Math.sin(p * Math.PI) * power;
      if (!isGuard) y -= 40 * Math.sin(p * Math.PI) * power;
    } else if (s.armed && !enemy && incoming(s).target === i && !active) {
      motion = isGuard && clips.riposte ? 'riposte' : 'dodge';
      phase = 0.18;
    }
    if (!u.hp) {
      motion = 'down';
      phase = clamp((t - u.downAt) / 0.51);
      x = bx - dir * 41 * power * Math.sin(phase * 1.57);
      y = by - power * 30 * Math.sin(phase * Math.PI);
    }
    return {
      u,
      i,
      index,
      enemy,
      dir,
      x,
      y,
      bx,
      by,
      size,
      motion,
      phase,
      hit: hit && since < 0.068,
      path,
      move,
      age,
      active,
      aim,
      speed,
    };
  }
  // Team feet, tiny health strips and a crown stay attached to their owner.
  badge(c, a, s, t) {
    const { x, y, size, u, enemy, i } = a;
    if (!u.hp) return;
    const color = enemy ? '#ff695d' : '#57f5d5';
    const h = Math.round(Math.max(i === -1 ? 43 : 20, y - size - 13));
    const w = i === -1 ? 94 : 72;
    c.fillStyle = '#160e1f';
    c.fillRect(Math.round(x - w / 2 - 3), h - 3, w + 6, 14);
    c.fillStyle = color;
    c.fillRect(Math.round(x - w / 2), h, Math.ceil((w * u.hp) / u.max), 8);
    if (i === -1) {
      c.save();
      c.translate(Math.round(x), h - 4);
      c.beginPath();
      c.moveTo(-15, 0);
      c.lineTo(-20, -20);
      c.lineTo(-8, -12);
      c.lineTo(0, -25);
      c.lineTo(8, -12);
      c.lineTo(20, -20);
      c.lineTo(15, 0);
      c.closePath();
      c.lineWidth = 6;
      c.strokeStyle = '#451e19';
      c.stroke();
      c.fillStyle = '#ffda55';
      c.fill();
      c.restore();
    }
    if (enemy && a.index === s.focus) {
      c.strokeStyle = '#ffe466';
      c.lineWidth = 5;
      const r = 0.53 * size + Math.sin(t * 8) * 4;
      for (const sign of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + sign * r, y - size * 0.63);
        c.lineTo(x + sign * (r - 14), y - size * 0.51);
        c.lineTo(x + sign * r, y - size * 0.39);
        c.stroke();
      }
    }
  }
  battlefield(canvas, s, subtick = 0) {
    const c = canvas.getContext('2d'),
      t = s.clock + subtick;
    const h = canvas.clientHeight > canvas.clientWidth * 0.63 ? 750 : 425;
    if (canvas.height !== h) canvas.height = h;
    c.clearRect(0, 0, 1000, h);
    const offset = Math.round((h - 425) * 0.52);
    const parry = s.events.findLast((e) => e.kind === 'parry');
    const allies = s.units.map((u, i) => this.actor(s, u, i, t, offset, u.parts ? 138 : 123, parry));
    const foes = s.foes.map((u, i) =>
      this.actor(s, u, -i - 1, t, offset, i ? 112 : s.round >= 4 ? 188 : 148, parry),
    );
    this.targets = foes;
    const actors = [...allies, ...foes].sort((a, b) => a.by - b.by);
    const { target, aoe, left } = incoming(s);
    const burst = s.events.findLast((e) => e.kind === 'counter' || e.kind === 'skill' || e.motion?.heavy);
    c.save();
    if (!this.quiet && burst && t - burst.t < 0.17) {
      const q = (t - burst.t) / 0.17;
      c.translate(Math.round(5 * Math.sin(14 * q) * (1 - q)), Math.round(-3 * Math.sin(9 * q) * (1 - q)));
    }
    const gold = counterWindow(s) === 'gold' || s.armed;
    for (const a of actors) {
      const { bx: x, by, i, size } = a;
      if (!a.u.hp) continue;
      c.fillStyle = 'rgba(8,6,26,.45)';
      c.beginPath();
      c.ellipse(x, by + 3, size * 0.51, 13, 0, 0, 2 * Math.PI);
      c.fill();
      c.strokeStyle = a.enemy ? '#ff7164aa' : '#64ffeabb';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(x, by + 3, size * 0.46, 12, 0, 0.06, Math.PI - 0.06);
      c.stroke();
      if (!a.enemy && (aoe || target === i) && left <= 1.3 && s.phase === 'fight') {
        c.strokeStyle = gold ? '#ffeb82' : aoe ? '#ff5659' : '#ff945e';
        c.lineWidth = gold ? 9 : 6;
        c.beginPath();
        c.ellipse(x, by + 2, 78, 20, 0, 0, Math.PI * 2 * clamp(1 - (left - subtick) / 1.3));
        c.stroke();
      }
      if (!this.quiet && a.active && a.move.lead && !a.move.ranged) {
        const p = (a.age + a.move.lead * 0.67) / 0.32;
        this.burst(c, 'dust', p, x - a.dir * 50, by, 1.55, a.dir < 0, 0.83);
      }
    }
    // The tank's call visibly changes the divers' aggro, and a heal has an
    // origin as well as a destination. Neither waits for the current attack.
    for (const e of s.events) {
      const age = t - e.t;
      if (age > 0.56) continue;
      const heal = e.kind === 'heal' && e.source !== null;
      if (!heal && e.kind !== 'peel') continue;
      const src = allies[heal ? e.source : e.index];
      for (const d of heal ? [allies[e.index]] : foes) {
        if (!d?.u.hp || src === d) continue;
        const ax = src.x,
          ay = src.y - src.size * 0.6,
          dx = d.x - ax,
          dy = d.y - d.size * 0.55 - ay;
        const p = clamp(age / 0.43);
        c.save();
        c.globalAlpha = 0.9 * (1 - p * p);
        c.strokeStyle = heal ? '#70ffb7' : '#63e2ff';
        c.lineWidth = 4;
        c.setLineDash([9, 7]);
        c.lineDashOffset = -age * 88;
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo(ax + dx * 0.5, ay + dy * 0.5 - 72, ax + dx, ay + dy);
        c.stroke();
        c.fillStyle = '#f9fff3';
        c.fillRect(ax + dx * p - 5, ay + dy * p - 144 * p * (1 - p) - 5, 10, 10);
        c.restore();
      }
    }
    for (const a of actors) {
      const { u, i, x, y, size, motion, phase, dir, move, age, enemy } = a;
      const flip = dir < 0;
      if (!u.hp && phase >= 1) continue;
      if (!this.quiet && u.hp && a.active && !move.ranged && age < 0 && a.path.reach > 0.08) {
        const d = -dir * 49 * Math.sin(Math.PI * a.path.reach);
        this.sprite(
          c,
          u.id,
          x + d,
          y + 4,
          size,
          motion,
          phase,
          flip,
          0.27,
          enemy ? [235, 95, 80] : [79, 224, 253],
        );
      }
      this.sprite(c, u.id, x, y, size, motion, phase, flip, u.hp ? 1 : 1 - phase * 0.95);
      if (a.hit && u.hp && !this.quiet)
        this.sprite(c, u.id, x, y, size, motion, phase, flip, 0.56, [255, 246, 199]);
      if (!enemy && u.hp && s.guard > t) {
        c.strokeStyle = '#64ffef';
        c.lineWidth = 5;
        const side = flip ? Math.PI : 0;
        c.beginPath();
        c.arc(x, y - size * 0.49, size * 0.57, side - 0.92, side + 0.92);
        c.stroke();
      }
      const victim = (enemy ? allies : foes)[a.aim];
      if (victim && a.active && age < 0 && (move.ranged || Math.abs(x - victim.x) > 249)) {
        const p = clamp(1 + age / 0.26);
        if (p > 0)
          this.burst(
            c,
            enemy ? 'venom' : 'bolt',
            p * 0.64,
            x + dir * 42 + (victim.x - dir * 77 - x) * p,
            y - 61 + (victim.y - y) * p - 51 * Math.sin(Math.PI * p),
            enemy ? 1.05 : 1.34,
            flip,
          );
      }
    }
    this.impacts(c, s, t, allies, foes);
    for (const a of actors) this.badge(c, a, s, t);
    c.restore();
  }
  impacts(c, s, t, allies, foes) {
    const labels = [];
    for (const e of s.events) {
      const a = t - e.t;
      if (a > 0.64 || !e.amount) continue;
      const heal = e.kind === 'heal',
        hurt = e.kind === 'hurt',
        parry = e.kind === 'parry';
      if (parry) continue;
      const local = heal || hurt;
      const who = local ? allies[e.index] : foes[e.enemy];
      if (!this.points.has(e)) {
        // Save the world point ON contact. Recoil must leave the mark behind.
        const src = local ? foes[e.enemy] : allies[e.index];
        const x = who.x + (heal ? 0 : ((src?.x ?? 0) > who.x ? 1 : -1) * (e.kind === 'counter' ? 58 : 36));
        const y = who.y - (e.motion?.fx === 'quake' ? 40 : who.size * 0.51);
        this.points.set(e, [x, y]);
      }
      const [x, y] = this.points.get(e);
      const skill = e.kind === 'skill' || e.kind === 'counter';
      const kind = heal ? 'mend' : (e.motion?.fx ?? 'flare');
      const dur = heal ? 0.57 : skill ? 0.42 : e.motion?.heavy ? 0.37 : 0.29;
      if (!hurt || !s.events.some((evt) => evt.t === e.t && evt.kind === 'parry' && evt.index === e.index)) {
        this.burst(
          c,
          kind,
          a / dur,
          x,
          y,
          (kind === 'counter' ? 1.94 : skill ? 2.17 : heal ? 1.45 : 1.66) * (this.quiet ? 0.74 : 1),
          x > who.x,
        );
      }
      const tint = heal
        ? '#a7ff99'
        : hurt
          ? '#ff9381'
          : skill
            ? '#ffde6e'
            : (ink[allies[e.index]?.u.kind] ?? '#ffc56d');
      const msg = (heal ? '+' : '−') + e.amount;
      const px = Math.max(60, Math.min(936, x + (local ? 0 : e.kind === 'counter' ? 68 : 33 * (e.index - 1))));
      let py = Math.max(45, y - who.size * 0.5 - 30 - 49 * Math.sqrt(a));
      while (labels.some((o) => Math.abs(o[0] - px) < 73 && Math.abs(o[1] - py) < 34)) py += 35;
      labels.push([px, py]);
      c.save();
      c.globalAlpha = clamp((0.64 - a) * 4);
      c.font = '900 ' + (skill ? 46 : 33) + 'px sans-serif';
      c.lineWidth = 8;
      c.textAlign = 'center';
      c.strokeStyle = '#22102b';
      c.fillStyle = tint;
      c.strokeText(msg, px, py);
      c.fillText(msg, px, py);
      c.restore();
    }
  }
}
