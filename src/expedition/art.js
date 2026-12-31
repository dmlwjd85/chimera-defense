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
  actor(s, u, i, t, bx, by, size, parry) {
    const enemy = i === -1,
      dir = enemy ? -1 : 1;
    const clips = this.sheet.get(u.id).alive.clips;
    const inAction = u.action && t < u.poseUntil;
    const move = inAction ? u.action : attack(u, enemy ? s.attack : u.count);
    const age = t - (inAction ? u.start : impactAt(u.next));
    const active = inAction || (age < 0 && age >= -move.lead);
    const path = pathAt(move, active ? age : -1);
    let motion = active ? move.clip : clips.rdy ? 'rdy' : 'idle';
    let phase = active ? contactPhase(clips[motion] ?? clips.a1, path) : (t * 0.89 + i * 0.15 + 1) % 1;
    let x = bx + path.x * dir,
      y = by + path.y;
    const since = t - (u.stagger || 0) + (enemy ? 0.13 : 0.21);
    const hit = u.stagger > 0 && since >= 0 && since < 0.26;
    const power = this.quiet ? 0.36 : 1;
    const counter = parry?.index === i ? t - parry.t : Infinity;
    const isGuard = u.roles?.includes('방패');
    if (hit) {
      const recoil = Math.sin(Math.PI * Math.sqrt(since / 0.26));
      x -= dir * recoil * (move.boss ? 16 : 32) * power;
      y -= recoil * 9 * power;
      if (!active) {
        motion = 'hit';
        phase = clamp((since - 0.035) / 0.22);
      }
    }
    if (counter < 0.43) {
      const p = counter / 0.43;
      motion = isGuard && clips.riposte ? 'riposte' : 'dodge';
      phase = clamp(0.19 + p * 0.81);
      x += (isGuard ? 20 : -78) * Math.sin(p * Math.PI) * power;
      if (!isGuard) y -= 48 * Math.sin(p * Math.PI) * power;
    } else if (s.armed && !enemy && incoming(s).target === i && !active) {
      motion = isGuard && clips.riposte ? 'riposte' : 'dodge';
      phase = 0.18;
    }
    if (u.hp <= 0) {
      const end = enemy ? t - s.clock : since;
      motion = 'down';
      phase = clamp(end / 0.51);
      x -= dir * 74 * power * Math.sin(phase * 1.57);
      y -= power * 41 * Math.sin(phase * Math.PI);
      path.reach = 0;
    }
    return { u, i, enemy, dir, x, y, by, size, motion, phase, hit: hit && since < 0.068, path, move, age, active };
  }
  battlefield(canvas, s, subtick = 0) {
    const c = canvas.getContext('2d'),
      t = s.clock + subtick;
    const tall = canvas.clientHeight > canvas.clientWidth * 0.63;
    const h = tall ? 750 : 425;
    if (canvas.height !== h) canvas.height = h;
    c.clearRect(0, 0, 1000, h);
    const y = h * 0.735,
      tx = 798,
      ty = y - 7;
    const base = [
      [391, y + 11],
      [124, y - 61],
      [206, y + 66],
    ];
    const front = Math.max(
      0,
      s.units.findIndex((u) => u.roles.includes('방패')),
    );
    [base[front], base[0]] = [base[0], base[front]];
    const parry = s.events.findLast((e) => e.kind === 'parry');
    const allies = s.units.map((u, i) => this.actor(s, u, i, t, ...base[i], u.parts ? 169 : 145, parry));
    const foe = this.actor(s, s.foe, -1, t, tx, ty, s.round >= 4 ? 246 : 185, parry);
    const { target, aoe, left } = incoming(s);
    // A diving assassin follows the marked animal. On recovery the simulation
    // already reports the NEXT target, so retain the one actually struck.
    const near = allies[foe.move.target ?? target] ?? allies[front],
      rush = foe.path.reach;
    const gap = s.round >= 4 ? 189 : 168;
    // When both sides dash at once, split the distance. They meet snout
    // to snout instead of crossing and attacking empty space.
    const closing = rush / Math.max(1, rush + near.path.reach);
    foe.x -= (tx - near.x - gap) * closing;
    foe.y += (near.by - ty) * closing;
    foe.by += (near.by - ty) * closing;
    for (const a of allies) {
      const k = a.path.reach;
      a.x += (foe.x - a.x - gap) * k;
      a.y += (ty - a.by) * k * 0.7;
    }
    const burst = s.events.findLast((e) => e.kind === 'counter' || e.kind === 'skill' || e.motion?.heavy);
    c.save();
    if (!this.quiet && burst && t - burst.t < 0.17) {
      const q = (t - burst.t) / 0.17;
      c.translate(Math.round(7 * Math.sin(14 * q) * (1 - q)), Math.round(-4 * Math.sin(9 * q) * (1 - q)));
    }
    const gold = counterWindow(s) === 'gold' || s.armed;
    for (const a of [...allies, foe]) {
      const { x, by, i } = a;
      const floor = a.enemy ? by : by + (ty - by) * a.path.reach * 0.7;
      c.fillStyle = 'rgba(8,6,26,.45)';
      c.beginPath();
      c.ellipse(x, floor + 5, a.enemy ? 122 : 75, 15, 0, 0, Math.PI * 2);
      c.fill();
      if (!a.enemy && a.u.hp && (aoe || target === i) && left <= 1.3 && s.phase === 'fight') {
        c.strokeStyle = gold ? '#ffeb82' : aoe ? '#ff5659' : '#ff945e';
        c.lineWidth = gold ? 9 : 6;
        c.beginPath();
        c.ellipse(x, floor + 5, 91, 23, 0, 0, Math.PI * 2 * clamp(1 - (left - subtick) / 1.3));
        c.stroke();
      }
      if (!this.quiet && a.active && a.move.lead && !a.move.ranged) {
        const p = (a.age + a.move.lead * 0.67) / 0.32;
        this.burst(c, 'dust', p, a.enemy ? tx + 60 : base[i][0] - 37, by, 2.3, a.enemy, 0.93);
      }
    }
    const actors = [...allies, foe].sort((a, b) => a.by - b.by);
    for (const a of actors) {
      const { u, i, enemy, x, y, size, motion, phase, dir, path, move, age } = a;
      if (!this.quiet && u.hp && path.reach > 0 && path.reach < 1) {
        const trail = age < 0 ? -1 : 1;
        const d = dir * trail * 66 * Math.sin(Math.PI * path.reach);
        this.sprite(
          c,
          u.id,
          x + 1.6 * d,
          y + 4,
          size,
          motion,
          phase,
          enemy,
          0.18,
          enemy ? [224, 64, 109] : [79, 224, 253],
        );
        this.sprite(
          c,
          u.id,
          x + d * 0.77,
          y + 2,
          size,
          motion,
          phase,
          enemy,
          0.33,
          enemy ? [255, 151, 81] : [255, 201, 95],
        );
      }
      this.sprite(c, u.id, x, y, size, motion, phase, enemy, u.hp ? 1 : 1 - 0.6 * phase);
      if (a.hit && !this.quiet) this.sprite(c, u.id, x, y, size, motion, phase, enemy, 0.59, [255, 247, 194]);
      if (!enemy && u.hp && s.guard > t) {
        c.strokeStyle = '#64ffef';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(x, y - 70, 87, -1.05, 1.05);
        c.stroke();
      }
      if (!enemy && move.ranged && a.active && age < 0) {
        const p = clamp(1 + age / 0.21);
        if (p > 0)
          this.burst(
            c,
            'bolt',
            p * 0.63,
            x + 57 + (foe.x - 125 - x) * p,
            y - 76 + (foe.y - y) * p - 69 * Math.sin(Math.PI * p),
            1.95,
          );
      }
    }
    this.impacts(c, s, t, allies, foe);
    c.restore();
  }
  impacts(c, s, t, allies, foe) {
    const labels = [];
    for (const e of s.events) {
      const a = t - e.t;
      if (a > 0.83 || e.kind === 'link') continue;
      const heal = e.kind === 'heal',
        hurt = e.kind === 'hurt',
        parry = e.kind === 'parry';
      if (parry) continue;
      const local = heal || hurt;
      const who = local ? allies[e.index] : foe;
      if (!this.points.has(e)) {
        // Save the world point ON contact. Recoil must leave the mark behind.
        const x = who.x + (local ? (heal ? 0 : 45) : e.kind === 'counter' ? -83 : -54);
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
          (kind === 'counter' ? 2.36 : skill ? 3.25 : heal ? 2.45 : 2.67) * (this.quiet ? 0.74 : 1),
          hurt,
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
      const px = Math.max(60, Math.min(936, x + (local ? 0 : e.kind === 'counter' ? 105 : 80 * (e.index - 1))));
      let py = Math.max(50, y - (local ? 56 : 65) - 78 * Math.sqrt(a));
      while (labels.some((o) => Math.abs(o[0] - px) < 92 && Math.abs(o[1] - py) < 42)) py += 45;
      labels.push([px, py]);
      c.save();
      c.globalAlpha = clamp((0.8 - a) * 3);
      c.font = '900 ' + (skill ? 54 : 40) + 'px sans-serif';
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
