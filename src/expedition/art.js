// Same animated, joint-driven art as the campaign. Keep the soft renderer local
// to the expedition so closing it also releases the decoded frames.
import { aliveDot } from '../rig/alive/aliveData.js';
import { SoftDesk } from '../rig/alive/softDesk.js';
import { incoming } from './rules.js';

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
  sprite(c, id, x, y, height, motion, phase, flip = false, opacity = 1) {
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
    this.desk.put(this.context, frame, dot);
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
  battlefield(canvas, s) {
    const c = canvas.getContext('2d'),
      t = s.clock,
      foe = s.foe;
    const big = canvas.clientHeight > canvas.clientWidth * 0.62;
    const w = 1000,
      h = big ? 750 : 425;
    if (canvas.height !== h) canvas.height = h;
    c.clearRect(0, 0, w, h);
    const y = h * 0.77,
      tx = 770,
      ty = y - 16;
    const pos = [
      [395, y + 4],
      [135, y - 43],
      [233, y + 62],
    ];
    const frontline = Math.max(
      0,
      s.units.findIndex((x) => x.hp && x.roles.includes('방패')),
    );
    [pos[frontline], pos[0]] = [pos[0], pos[frontline]];
    const { target, left, aoe } = incoming(s);
    if (left <= 1.5) {
      c.save();
      c.strokeStyle = aoe ? '#ff6343' : '#ffb866';
      c.lineWidth = 6;
      for (let i = 0; i < 3; i++)
        if (s.units[i].hp && (aoe || target === i)) {
          const [x, y] = pos[i];
          c.beginPath();
          c.ellipse(x, y + 5, 93, 24, 0, 0, Math.PI * 2 * (1 - left / 1.5));
          c.stroke();
        }
      c.restore();
    }
    const shadow = (x, y, a) => {
      c.fillStyle = 'rgba(9,5,21,.55)';
      c.beginPath();
      c.ellipse(x, y + 2, a, 13, 0, 0, Math.PI * 2);
      c.fill();
    };
    const draw = (x, i) => {
      const enemy = i < 0;
      const [bx, by] = enemy ? [tx, ty] : pos[i];
      const wind = clamp((t - x.next + 0.28) / 0.28);
      const action = t < x.poseUntil,
        age = t - (x.start || 0);
      const u = action ? age / (x.poseUntil - x.start) : 0;
      const melee = enemy || !['rabbit', 'fox'].includes(x.id);
      const leap = melee ? (action ? Math.cos(u * 1.57) ** 2 : Math.sin(wind * 1.57) ** 2) : 0;
      const dx = enemy ? -148 : tx - bx - 160;
      const recoil = x.stagger > t ? (enemy ? 1 : -1) * 17 : 0;
      const px = bx + dx * leap + recoil,
        py = by - (by - ty) * leap;
      shadow(px, py, enemy ? 126 : 72);
      const size = enemy ? (s.round >= 4 ? 249 : 183) : x.parts ? 167 : 141;
      const pose = x.hp <= 0 ? 'down' : action ? x.pose : wind > 0.01 ? 'run' : x.stagger > t ? 'hit' : 'idle';
      this.sprite(
        c,
        x.id,
        px,
        py - 32 * Math.sin(leap * Math.PI),
        size,
        pose,
        !x.hp ? 1 : action ? u : wind || (t * 0.5 + i * 0.14 + 1) % 1,
        enemy,
        x.hp ? 1 : 0.35,
      );
      if (!enemy && x.hp && s.guard > t) {
        c.strokeStyle = '#6ef9f2';
        c.lineWidth = 6;
        c.beginPath();
        c.arc(px, py - 75, 89, -1.17, 1.17);
        c.stroke();
      }
    };
    draw(foe, -1);
    for (const i of [0, 1, 2].sort((a, b) => pos[a][1] - pos[b][1])) draw(s.units[i], i);
    for (const e of s.events) {
      const a = t - e.t;
      if (a > 1 || e.kind === 'link') continue;
      const ours = e.kind === 'hurt' || e.kind === 'heal',
        [x, base] = ours ? pos[e.index] : [tx - 48, ty - 88];
      const tint = e.kind === 'heal' ? '#82ffb4' : ours ? '#ff9679' : (ink[s.units[e.index]?.kind] ?? '#ffe484');
      const b = base - (ours ? 105 : 45);
      c.save();
      c.globalAlpha = clamp((1 - a) * 2);
      if (a < 0.36) {
        c.strokeStyle = tint;
        c.lineWidth = Math.max(1, 8 - 19 * a);
        c.beginPath();
        if (!ours && e.index >= 0 && a < 0.17) {
          const [ox, oy] = pos[e.index];
          c.moveTo(ox + 65, oy - 84);
          c.quadraticCurveTo(500, b - 90, x, b);
        }
        c.stroke();
        c.beginPath();
        c.arc(x, b, 14 + 195 * a, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = '#fff7d8';
        c.lineWidth = 3;
        for (let n = 0; n < 8; n++) {
          const ang = n * 0.785 + a;
          const r = 18 + a * 182;
          c.beginPath();
          c.moveTo(x + r * Math.cos(ang), b + r * Math.sin(ang));
          c.lineTo(x + (r + 22) * Math.cos(ang), b + (r + 22) * Math.sin(ang));
          c.stroke();
        }
      }
      c.font = '900 ' + (e.kind === 'skill' ? 53 : 39) + 'px sans-serif';
      c.lineWidth = 7;
      c.textAlign = 'center';
      c.strokeStyle = '#1c0f23';
      c.fillStyle = tint;
      const msg = (e.kind === 'heal' ? '+' : '−') + e.amount;
      const px = x + (ours ? 0 : 75 * (e.index - 1)),
        py = b - 29 - 70 * a;
      c.strokeText(msg, px, py);
      c.fillText(msg, px, py);
      c.restore();
    }
  }
}
