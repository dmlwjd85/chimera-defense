// 보스의 압도적인 힘을 전투 화면에 붙이는 쪽(2026-12-28 "보스 연출에서도 완전 압도적인 힘을 느낄 수 있으면 좋겠어"). 셈은 logic/bossAwe.js, 값은 config.gauntlet.awe
//  ① 세상   보스가 있는 동안 배경이 어두워져 캐릭터만 도드라짐(그림의 물들이기만 바꾸므로 드는 일 없음). 단계가 오를수록 짙어지고 땅이 갈라진 채 남음
//  ② 등장   차원문 안에서 쿵, 쿵 → 뛰어나와 내려찍음 → 포효. 우리 편은 밀려나며 버팀. 누르면 건너뜀. 전투 시계는 멈춰 있음
//  ③ 필살기 기를 모으면 하늘에 거대한 얼굴이 떠오르고(그림 tools/dotpaint/boss/awe_face.py), 터지는 순간 온 화면이 먹빛 한 장으로 바뀌었다가 땅이 갈라짐
//  ④ 한 방  기본 공격에도 땅이 울리고 조각이 튐. 작은 매에는 끄떡없음(GauntletScene.hitReact)
//  ⑤ 마지막 천천히 무너져 쿵 → 위에서부터 부서져 차원문으로 빨려 듦 → 문이 무너지고 어둠이 걷힘(이긴 뒤의 느린 화면 안에서)
// 규칙·피해·난이도와 상관없음. 버거운 기기에서는 금·조각·먹빛 장면부터 빠짐
import Phaser from 'phaser';
import { ENTER, FALL, enterBeat, fallBeat, ashOrder, stepAsh, worldTint, moodOf, crackPaths, stepChunk, spill, quakeOf, dice } from '../logic/bossAwe.js';
import META from './bossAweMeta.js';
import { dotWave, dotPuff } from './dotShapes.js';
import { titleStyle, style } from './ui.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out3 = (t) => 1 - (1 - clamp(t)) ** 3, hex = (s) => parseInt(String(s ?? '#ffffff').slice(1), 16), css = (n) => '#' + n.toString(16).padStart(6, '0');
export const aweKey = (id) => 'awe-' + id;
export function queueAwe(sc, ids) { if (globalThis.__light) return; for (const id of ids) if (META[id] && !sc.textures.exists(aweKey(id))) sc.load.image(aweKey(id), `assets/fx/awe/${id}.webp`); }
export const dropAwe = (sc, near) => { for (const k of sc.textures.getTextureKeys()) if (k.startsWith('awe-boss') || k === 'awe-overlord' || k === 'awe-destroyer') if (!near.includes(k.slice(4))) sc.textures.remove(k); };

// ---------- 점으로 찍은 재료: 갈라진 금, 튀는 조각 ----------
const line = (c, x0, y0, x1, y1, w) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), q = Math.max(1, Math.round(w)); for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n - q / 2), Math.round(y0 + (y1 - y0) * i / n - q / 2), q, Math.max(1, Math.round(q * 0.7))); };
/** 금 그림 한 장(R = 반지름, 점). 어두운 틈 + 아래쪽에 밝은 모서리 */
function crackTex(sc, kind, seed, R, core, edge) {
  const key = `awecrack-${kind}-${seed}-${R}`; if (sc.textures.exists(key)) return key;
  const W = R * 2 + 8, H = Math.round(R * 0.84) + 12, t = sc.textures.createCanvas(key, W, H), c = t.getContext(), L = crackPaths(seed, { arms: R > 160 ? 11 : 9 }), k = R > 160 ? 5.2 : 3.6;
  for (const [dy, col] of [[2, edge], [1, edge], [0, core]]) { c.fillStyle = css(col); for (const P of L) for (let i = 1; i < P.length; i++) line(c, W / 2 + P[i - 1][0] * R, H / 2 + P[i - 1][1] * R + dy, W / 2 + P[i][0] * R, H / 2 + P[i][1] * R + dy, Math.max(1, P[i - 1][2] * k)); }
  t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST); return key;
}
const SHAPES = [[[0.1, 0.35], [0.45, 0.02], [0.95, 0.25], [0.8, 0.85], [0.3, 0.98]], [[0.02, 0.6], [0.3, 0.1], [0.72, 0.05], [0.98, 0.5], [0.6, 0.95]], [[0.4, 0], [0.7, 0.3], [0.62, 1], [0.32, 0.95], [0.24, 0.35]], [[0.05, 0.2], [0.9, 0.05], [0.98, 0.7], [0.4, 0.95]], [[0.5, 0.05], [0.95, 0.9], [0.08, 0.8]], [[0.15, 0.1], [0.8, 0.18], [0.92, 0.62], [0.55, 0.96], [0.05, 0.7]]];
/** 조각 여섯 가지: 위쪽 밝은 면, 가운데, 아래 그늘, 외곽선 */
function chunkTex(sc, kind, [hi, mid, lo]) {
  const key = 'awechunk-' + kind; if (sc.textures.exists(key)) return key; const N = 15, t = sc.textures.createCanvas(key, N * 6, N), c = t.getContext();
  SHAPES.forEach((P, n) => {
    const S = N - 3, inn = (x, y) => { let q = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b * S > y) !== (e * S > y) && x < (d - a) * S * (y - b * S) / ((e - b) * S) + a * S) q = !q; } return q; };
    for (let y = -1; y <= S; y++) for (let x = -1; x <= S; x++) { const a = inn(x + 0.5, y + 0.5); if (!a && !(inn(x + 1.5, y + 0.5) || inn(x - 0.5, y + 0.5) || inn(x + 0.5, y + 1.5) || inn(x + 0.5, y - 0.5))) continue; const u = (x * 0.55 + y) / S; c.fillStyle = a ? css(u < 0.42 ? hi : u < 0.92 ? mid : lo) : '#1a1018'; c.fillRect(n * N + x + 1, y + 1, 1, 1); }
    t.add(n, 0, n * N, 0, N, N);
  });
  t.refresh(); t.setFilter(Phaser.Textures.FilterMode.NEAREST); return key;
}
/** 땅에 따라 다른 조각과 금: [밝은 면, 가운데, 그늘], [틈, 모서리] */
const GROUND = {
  ice: [[0xe8fbff, 0x8fd4f4, 0x3f7fb8], [0x0a2146, 0xc9f1ff]], rock: [[0xb9ab9c, 0x7c6d63, 0x443a38], [0x140e14, 0x8d7c6c]], soil: [[0xa9855c, 0x6f4f35, 0x3c2a20], [0x160d0c, 0x92724e]],
  ember: [[0xffc15a, 0x7a3a2c, 0x34191a], [0x2a0a0a, 0xe0641f]], grave: [[0xa7b4c8, 0x66718c, 0x353b52], [0x0c0e1c, 0x7f8cab]], violet: [[0xd9b6ff, 0x7e55b4, 0x3a2560], [0x12081f, 0xa97be0]],
};
const FACE = 2.0, EYES_AT = 172;

export class BossAwe {
  constructor(sc) { this.sc = sc; this.cfg = sc.D?.config?.gauntlet?.awe ?? {}; this.r = dice(5); this.mul = [1, 1, 1]; this.dark = 0; this.wash(); }
  /** 한 교전의 것을 모두 치움 */
  wash() {
    this.endEnter(false); this.endLeave(); for (const o of [...(this.scars ?? []), ...(this.live ?? []).map((q) => q.o), ...(this.fadeList ?? []), this.wind, this.moteG]) if (o?.scene) o.destroy(); this.scars = []; this.live = []; this.fadeList = []; this.wind = this.moteG = null; this.motes = []; this.ash = [];
    this.q = null; this.stage = 1; this.charge = 0; this.flash = 0; this.lunge = 0; this.show = 0; this.peek = 0; this.fill = 1; this.rage = 0; this.fell = this.met = false; this.face?.f.setVisible(false); this.face?.e.setVisible(false);
  }
  get on() { return !!this.cfg.on; }
  get tier() { return globalThis.__light ? 2 : this.sc.stageLoad?.tier ?? 0; }
  theme(id) { return this.cfg.bosses?.[id] ?? this.cfg.bosses?.base ?? {}; }
  glow(id) { return hex(this.theme(id).glow ?? '#ffb060'); }
  /** 땅의 재료. 어느 스테이지에나 나오는 우두머리는 그 스테이지 마지막 보스의 땅을 따름(얼음 위에서는 얼음이 깨짐) */
  kind(id) { const B = this.cfg.bosses ?? {}, end = id === 'miniboss' || !B[id] ? this.sc.state?.plan?.at?.(-1)?.ids?.find((x) => B[x]) : null, k = this.theme(end ?? id).ground; return GROUND[k] ? k : 'rock'; }
  ground(id) { return GROUND[this.kind(id)]; }
  /** 지금 살아서 싸우는 보스(우두머리 포함) */
  boss() { const s = this.sc; if (!this.on || s.state?.phase !== 'fight') return null; for (const v of s.eViews.values()) if (v.eRef?.boss && v.eRef.hp > 0 && !v.dying && v.c?.scene) return v; return null; }
  /** 보스의 몸집 배율: 스테이지에 적힌 배율 × 등장하며 다가오는 만큼 × 기를 모으며 부푸는 만큼 */
  sizeOf(v) { if (!v?.eRef?.boss || !this.on) return 1; const z = this.cfg.size?.[this.sc.stageId] ?? 1; return z * (this.q?.v === v ? this.q.b.grow : 1) * (1 + 0.06 * this.charge); }
  /** 그림 자리에 쓰는 배율(부풀기 빼고) */
  base(v) { return v?.eRef?.boss && this.on ? this.cfg.size?.[this.sc.stageId] ?? 1 : 1; }
  core(v) { const z = this.base(v); return [v.c.x + (v.facing || -1) * 26 * z, v.c.y - 74 * z]; }

  // ---------- ① 세상 ----------
  /** 배경과 땅 그림의 물들이기(GauntletScene.stageShade가 부름). a = 원래 덮던 어둡기 */
  tint(a) { return this.dark > 0.004 || this.flash > 0.004 ? worldTint(this.mul, this.dark, 1 - 0.26 * a, this.flash) : null; }
  /** 문·성벽·앞 나무처럼 따로 선 그림들 */
  paint() {
    const s = this.sc, c = worldTint(this.mul, this.dark * 0.92, 1, this.flash); if (c === this.painted) return; this.painted = c;
    if (!s.renderer?.gl) { this.veil ??= s.add.rectangle(640, 360, 1280, 720, 0x0a0818, 1).setDepth(-7.6); this.veil.setAlpha(0.42 * this.dark); return; }
    for (const o of s.children.list) if (o.type === 'Image' && ((o.depth <= -8 && o.depth >= -9) || o.depth === 1165)) o.setTint(c);
  }
  /** 땅이 울림. pow 0~1.4 */
  quake(pow, x, y, { v = null, side = 0, crack = pow > 0.25, stop = true, wave = true, loud = pow > 0.7 } = {}) {
    const s = this.sc, id = v?.eRef?.id ?? this.boss()?.eRef?.id, [ms, amp, hold, buzz] = quakeOf(pow); s.cameras.main.shake(ms, amp, true); if (stop) s.hitStop?.(hold, true); vibe(buzz); sfx(loud ? 'aweBoom' : 'slam');
    if (wave) dotWave(s, x, y + 6, this.glow(id), 0.7 + 1.5 * pow, 380 + 260 * pow, { depth: -2.25, alpha: 0.85, flat: 0.8 });
    if (this.tier > 1) return; if (crack) this.crack(x, y, pow, id); this.scatter(x, y, pow, id, side);
    if (pow >= 0.5) { const P = dotPuff(s); for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, o = s.add.image(x + d * (20 + 14 * i), y + 4, P).setScale(2.2 + 0.5 * this.r()).setDepth(101 + y).setAlpha(0.9).setFlipX(d < 0); s.tweens.add({ targets: o, x: o.x + d * (90 + 150 * pow * this.r()), y: o.y - 16 - 26 * this.r(), scale: o.scale * 1.7, alpha: 0, duration: 520 + 260 * this.r(), ease: 'Cubic.out', onComplete: () => o.destroy() }); } }
  }
  crack(x, y, pow, id, keep = false) {
    if (this.tier > 1) return; const s = this.sc, [, [core, edge]] = this.ground(id), R = keep ? 250 : 130, key = crackTex(s, this.kind(id), keep ? 20 + this.stage : 1 + Math.floor(this.r() * 3), R, core, edge);
    const o = s.add.image(x, y + 10, key).setScale((keep ? 1.9 : 0.8 + 1.15 * pow)).setDepth(-2.9).setAlpha(keep ? 0.88 : 0.95).setFlipX(this.r() < 0.5), k = o.scale; o.setScale(k * 0.35); s.tweens.add({ targets: o, scale: k, duration: 130, ease: 'Cubic.out' });
    if (keep) { s.tweens.add({ targets: o, alpha: 0.5, delay: 1300, duration: 1600 }); this.scars.push(o); if (this.scars.length > 3) this.scars.shift().destroy(); return; }
    this.fadeList.push(o); while (this.fadeList.length > 5) this.fadeList.shift()?.destroy(); s.tweens.add({ targets: o, alpha: 0, delay: 1500 + 700 * pow, duration: 900, onComplete: () => o.destroy() });
  }
  scatter(x, y, pow, id, side = 0) {
    const s = this.sc, key = chunkTex(s, this.kind(id), this.ground(id)[0]); if (this.live.length > 44) return;
    for (const q of spill(this.r, x, y, pow * (this.tier ? 0.5 : 1), side)) { q.o = s.add.image(q.x, q.y - q.z, key, q.n).setScale(1.9 * q.k).setDepth(104 + q.y); this.live.push(q); }
  }

  // ---------- ② 등장 ----------
  /** 보스 교전이 시작될 때. 돌려주는 값 = 전투 시계를 더 멈출 시간(초) */
  begin() {
    const s = this.sc, spec = s.state.plan[s.state.enc]; if (!this.on || !spec?.boss || s.live || s.state.duel) return 0;
    const v = [...s.eViews.values()].find((x) => x.eRef?.boss); if (!v?.sortie || !v.rig?.inst) return 0;
    const th = this.theme(v.eRef.id), rate = Math.max(1, Math.sqrt(s.speed || 1)), name = v.eRef.name ?? s.D.enemyById[v.eRef.id]?.name ?? '', D = 3100, g = this.glow(v.eRef.id), objs = [];
    const [top, low] = this.letterbox(objs);
    // 이름: 한 글자씩 내려찍힘
    const units = [...name].reduce((n, ch) => n + (ch === ' ' ? 0.32 : 0.94), 0), size = Math.round(Math.min(150, 820 / units)), letters = [...name].map((ch) => s.add.text(0, 0, ch, titleStyle(size, '#ffffff', { stroke: '#07060f', strokeThickness: Math.round(size * 0.16), padding: { x: 10, y: 10 } })).setOrigin(0.5).setDepth(D + 6).setVisible(false)); let X = 84; for (const t of letters) { const w = t.text === ' ' ? size * 0.32 : t.width - 20 - size * 0.055; t.homeX = X + w / 2; X += w; if (s.renderer?.gl) t.setTint(0xffffff, 0xffffff, g, g); } objs.push(...letters);
    const base = 588, line = s.add.text(X + 22, base + size * 0.20, th.line ?? '', style(29, '#ffffff', { stroke: '#07060f', strokeThickness: 9, letterSpacing: 5 })).setOrigin(0, 0.5).setDepth(D + 5).setAlpha(0); if (line.x + line.width > 1230) line.setPosition(88, base - size * 0.5 - 22); objs.push(line); const lx = line.x;
    const sub = this.subtitle(v.eRef.id, 'enter', objs);
    const skip = s.add.text(1240, 42, '눌러서 건너뛰기  〉', style(21, '#c9d6ed')).setOrigin(1, 0.5).setDepth(D + 7).setAlpha(0.85); objs.push(skip);
    const tap = s.add.rectangle(640, 360, 1280, 720, 0, 0).setDepth(D + 8).setInteractive(); objs.push(tap); const eat = (_p, _x, _y, e) => e?.stopPropagation?.(); tap.on('pointerdown', eat); tap.on('pointerup', (...a) => { eat(...a); if (this.q && this.q.t > 0.25) this.q.skip = true; });
    this.met = true; this.q = { v, th, t: 0, rate, objs, skipT: skip, mute: [], top, low, letters, line, lx, sub, base, hid: new Map(), done: new Set(), look: new Map(), b: enterBeat(0), glow: g }; this.fill = 0; v.rig.inst.silhouette = true; return ENTER.T / rate;
  }
  /** 위아래 검은 띠(영화처럼) */
  letterbox(objs) { const bar = (y, o) => { const r = this.sc.add.rectangle(640, y, 1400, 220, 0x07060f, 1).setOrigin(0.5, o).setDepth(3100); objs.push(r); return r; }; return [bar(0, 1), bar(720, 0)]; }
  /** 보스의 말은 영화 자막처럼 아래 띠에 */
  subtitle(id, kind, objs) { const s = this.sc, said = s.voText?.(id, kind); if (!said) return null; const o = s.add.text(640, 667, '“ ' + said + ' ”', style(s.phone ? 30 : 24, '#d9e2f5')).setOrigin(0.5).setDepth(3105).setAlpha(0); o.setScale(Math.min(1, 1150 / o.width)); objs.push(o); return o; }
  /** 등장하는 동안의 자리. 정했으면 true(GauntletScene.stepSortie가 부름) */
  place(v, tx, ty) {
    const q = this.q; if (!q) return false; const S = v.sortie, b = q.b, t = q.t;
    if (v.eRef) {
      if (v !== q.v) { v.c.setAlpha(0).setPosition(S.x, S.y); v.walking = false; return true; }
      const X = S.x + (tx - S.x) * 0.60, Y = Math.max(ty, q.th.foot ?? 0), x = S.x + (X - S.x) * b.path, y = S.y + (Y - S.y) * b.path, up = 150 * b.arc;      // foot: 키 큰 보스는 조금 앞(아래)에 서야 치켜든 뿔과 주먹이 검은 띠에 안 잘림
      v.c.setPosition(x, y - up).setAlpha(b.seen); v.arcHeight = up; v.walking = false; v.rig.inst.silhouette = b.shade; S.at = [x, y]; return true;
    }
    let L = q.look.get(v); if (!L) q.look.set(v, L = { i: q.look.size, d: 0.045 * q.look.size, tank: v.role === 'bruiser' });
    const e = clamp((b.run - L.d) / (1 - L.d)), X = S.x + (tx - S.x) * 0.60 * e, Y = S.y + (ty - S.y) * e, hop = [[ENTER.thud[0], 7], [ENTER.thud[1], 12], [ENTER.land, 30]].reduce((n, [at, h]) => { const u = (t - at - 0.02 * L.i) / (0.18 + h / 160); return u > 0 && u < 1 ? n + h * 4 * u * (1 - u) : n; }, 0);
    const back = b.brace * (L.tank ? 22 : 46 + 6 * (L.i % 3)), shake = b.roar * 1.7 * Math.sin(t * 71 + L.i * 2), x = Math.max(74, X - back) + shake; v.c.setPosition(x, Y - hop).setAlpha(clamp((b.run - L.d) * 14)); v.arcHeight = hop; v.walking = e > 0.01 && e < 0.995; v.walkDir = 1; S.at = [Math.max(74, X - back), Y];
    const moved = Math.hypot(v.c.x - (v.gaitX ?? v.c.x), v.c.y - (v.gaitY ?? v.c.y)); v.gaitX = v.c.x; v.gaitY = v.c.y; if (v.walking) this.sc.markGait(v, moved, Math.hypot(tx - S.x, ty - S.y) * 0.6, true, 0); else this.sc.dropGait(v); return true;
  }
  once(k, at, fn, q = this.q) { if (q.t >= at && !q.done.has(k)) { q.done.add(k); fn(); } }
  enter(dt) {
    const q = this.q, s = this.sc, v = q.v, r = v.rig?.inst; q.t += dt * q.rate; if (q.skip || !v.c?.scene || s.state.phase !== 'fight' || s.leaving) { if (q.skip && s.opening) s.paused = Math.min(s.paused, s.opening.duration); return this.endEnter(true); }
    const b = q.b = enterBeat(q.t), E = ENTER, at = v.sortie?.at ?? [v.c.x, v.c.y], foot = at[1] + 34 * this.base(v); q.top.y = 86 * b.bars; q.low.y = 720 - 112 * b.bars;
    this.once('eyes', E.eyes, () => sfx('aweRise')); E.thud.forEach((t, i) => this.once('t' + i, t, () => this.quake(0.22 + 0.16 * i, at[0], foot, { v, crack: i > 0, stop: false, loud: true })));
    this.once('jump', E.leap[0], () => { if (r) { r.timeScale = 1.2; r.play(r.set?.run ? 'run' : 'move', { loop: true }); } sfx('gust'); });
    this.once('land', E.land, () => {
      v.arcHeight = 0; r.silhouette = false; const c = 'bm_' + q.th.land; if (r.set?.[c]) { r.timeScale = 1; r.play(c); const hit = r.cur?.clip?.events?.find?.((e) => e[1] === 'hit')?.[0]; if (hit) r.cur.t = hit; } this.flash = 1; this.ink(v, [], 60); this.quake(1.35, at[0], foot, { v, side: -1, stop: false }); this.scatter(at[0] - 60, foot, 0.9, v.eRef.id, -1);
      for (const w of q.look.keys()) this.flinchBit(w, 'sh');
    });
    this.once('roar', E.roar, () => { const c = 'bm_' + q.th.roar; if (r?.set?.[c]) { r.timeScale = 1.15; r.play(c); } sfx('aweRoar'); if (q.sub) s.tweens.add({ targets: q.sub, alpha: 1, duration: 200 }); vibe(180); for (const w of q.look.keys()) this.flinchBit(w, w.role === 'bruiser' ? 'block' : 'stagger', 0.8); });
    this.once('say', E.say, () => s.voSay?.(v.eRef.id, 'enter'));      // 포효의 첫 소리가 터진 다음에 말함(함께 내면 말이 묻힘)
    if (b.roar > 0.05) { s.cameras.main.shake(70, 0.0052 * b.roar, false); this.blow(v, b.roar, dt); }
    this.once('title', E.title, () => {
      q.letters.forEach((t, i) => { s.time.delayedCall(i * 62 / q.rate, () => { if (!t.scene) return; t.setVisible(true).setPosition(t.homeX, q.base).setScale(2.5).setAlpha(0.2); s.tweens.add({ targets: t, scale: 1, alpha: 1, duration: 110, ease: 'Cubic.in', onComplete: () => { if (t.text.trim()) s.cameras.main.shake(60, 0.0045, true); } }); }); });
      s.tweens.add({ targets: q.line, alpha: 1, x: { from: q.lx + 40, to: q.lx }, delay: (q.letters.length * 62 + 90) / q.rate, duration: 240, ease: 'Cubic.out' });
    });
    if (b.away > 0) { q.skipT.setVisible(false); for (const t of q.letters) if (t.visible) t.setAlpha(1 - b.away).setY(q.base - 46 * b.away); q.line.setAlpha(1 - b.away); q.sub?.setAlpha(Math.min(q.sub.alpha, 1 - b.away)); }
    this.bare(q);
    this.fill = b.fill; if (q.t >= E.T) this.endEnter(true);
  }
  endEnter(keep) {
    const q = this.q; if (!q) return; for (const o of q.objs) { this.sc.tweens.killTweensOf(o); o.destroy(); } q.v.rig?.inst && (q.v.rig.inst.silhouette = false); for (const o of q.hid.keys()) if (o.scene) o.setVisible(true); this.unmute(q); this.q = null; this.fill = 1; if (!keep) return;
    for (const v of [...this.sc.uViews.values(), q.v]) { const S = v.sortie; if (!S?.at) continue; [S.x, S.y] = S.at; if (v === q.v && q.t < ENTER.land) S.x += 0; S.seen = true; v.arcHeight = 0; v.c.setAlpha(1).setPosition(S.x, S.y); }      // 여기서부터는 늘 하던 돌격
    this.peek = 1;
  }
  /** 등장하는 동안에는 체력 막대·이름·발밑 고리를 안 보임. 끝나면 숨긴 것만 되돌림 */
  bare(q) { for (const L of [this.sc.uViews, this.sc.eViews]) for (const v of L.values()) for (const o of v.c?.list ?? []) if (o.visible && (o.type === 'Text' || o.type === 'Rectangle' || o === v.ring || o === v.aura || o === v.buffGlow)) { o.setVisible(false); q.hid.set(o, 1); }
    // 조작부와 정보판도 이 장면 동안에는 안 그림(보이고 안 보임은 저마다 정하므로 카메라가 안 보게만 함). 띠가 걷힐 때 되돌림
    if (q.t >= ENTER.hush + 0.28) return this.unmute(q); const cam = this.sc.cameras.main.id; for (const o of this.sc.children.list) if (o.depth >= 1700 && o.depth < 2890 && !(o.cameraFilter & cam)) { o.cameraFilter |= cam; q.mute.push(o); }
  }
  unmute(q) { if (!q.mute.length) return; const cam = this.sc.cameras.main?.id; for (const o of q.mute) if (o.scene) o.cameraFilter &= ~cam; q.mute.length = 0; }
  flinchBit(v, n, rate = 1) { const r = v?.rig?.inst; if (!r || v.dying || !r.anims) return; const m = r.set?.[n] ? n : r.anims.hit ? 'hit' : null; if (!m) return; r.play(m); r.timeScale = rate; }
  /** 포효의 바람: 보스 앞으로 부채꼴로 퍼지는 줄 */
  blow(v, k, dt) {
    const s = this.sc, g = this.wind ??= s.add.graphics().setDepth(1240); this.windK = k; this.windT = (this.windT ?? 0) + dt; const [cx, cy] = this.core(v), d = v.facing || -1, T = this.windT; g.clear();
    for (let i = 0; i < 26; i++) { const a = ((i * 61) % 100) / 100 * 1.5 - 0.75, u = ((i * 37) % 100) / 100 + T * (1.5 + (i % 4) * 0.35), p = u % 1, r0 = 70 + 720 * p, len = (40 + 130 * p) * (0.6 + (i % 3) * 0.3), dx = d * Math.cos(a), dy = Math.sin(a) * 0.72, w = 2 + (i % 3), f = Math.min(1, p * 6) * (1 - p) * 0.85 * k; g.fillStyle(i % 4 ? 0xffffff : this.glow(v.eRef.id), f); const x0 = cx + dx * r0, y0 = cy + dy * r0, x1 = x0 + dx * len, y1 = y0 + dy * len, nx = -dy * w, ny = dx * w; g.fillPoints([{ x: x0, y: y0 }, { x: (x0 + x1) / 2 + nx, y: (y0 + y1) / 2 + ny }, { x: x1, y: y1 }, { x: (x0 + x1) / 2 - nx, y: (y0 + y1) / 2 - ny }], true); }
  }

  // ---------- ③ 필살기 ----------
  /** 먹빛 한 장: 온 화면이 어두워지고 보스와 맞는 친구만 하얀 그림자로 → 뒤집혔다가 사라짐 */
  ink(v, hit, ms = 58) {
    const s = this.sc; if (this.tier > 1 || !s.renderer?.gl) return; const D = 3050, g = this.glow(v.eRef?.id), L = [], [cx, cy] = this.core(v), bg = s.add.rectangle(640, 360, 1500, 900, 0x07060f, 1).setDepth(D), rays = s.add.graphics().setDepth(D + 1); L.push(bg, rays);
    const draw = (col) => { rays.clear().fillStyle(col, 1); for (let i = 0; i < 24; i++) { const a = i * 0.2618 + ((i * 53) % 10) / 26, r0 = 170 + ((i * 97) % 150), w = 0.012 + ((i * 31) % 10) / 480; rays.fillTriangle(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.8, cx + Math.cos(a - w) * 1500, cy + Math.sin(a - w) * 1500, cx + Math.cos(a + w) * 1500, cy + Math.sin(a + w) * 1500); } };
    const shade = (w) => { const sp = w?.rig?.view?.sprite; if (!sp?.scene || !sp.visible) return null; const m = sp.getWorldTransformMatrix(), o = s.add.image(m.tx, m.ty, sp.texture.key, sp.frame.name).setOrigin(sp.originX, sp.originY).setFlipX(sp.flipX).setScale(Math.hypot(m.a, m.b)).setDepth(D + 2); L.push(o); return o; };
    const A = shade(v), B = hit.map(shade).filter(Boolean); draw(g); A?.setTintFill(0xffffff); for (const o of B) o.setTintFill(g);
    s.time.delayedCall(ms, () => { if (!bg.scene) return; bg.setFillStyle(0xfff8ea, 1); draw(0x07060f); A?.setTintFill(0x07060f); for (const o of B) o.setTintFill(0x07060f); }); s.time.delayedCall(ms * 1.7, () => { for (const o of L) o.destroy(); });
  }
  /** 글자가 끼어들면 안 되는 때(등장, 필살기가 터진 직후) */
  quiet() { return !!this.q || this.sc.time.now < (this.quietTo ?? 0); }
  /** 배경을 당기는 몫: 기를 모으는 동안 천천히 다가가고, 터질 때 흔들려도 화면 끝이 비지 않음(BattleMotion.update) */
  get push() { return 0.05 * Math.max(this.charge, Math.min(1, this.flash * 2), this.lunge, this.rage, this.q ? 1 : 0); }
  /** 필살기가 터짐. hits = 맞은 친구들의 그림, safe = 막아 낸 친구 */
  release(v, hits, safe = new Set()) {
    if (!this.on || !v?.c?.scene) return; this.quietTo = this.sc.time.now + 1300; const T = hits.filter((w) => w?.c?.scene), z = this.base(v), mx = T.length ? T.reduce((n, w) => n + w.c.x, 0) / T.length : v.c.x - 160, my = T.length ? T.reduce((n, w) => n + w.c.y, 0) / T.length : v.c.y;
    this.ink(v, T); this.lunge = 1; this.charge = 0; this.flash = 1; this.quake(1.2, mx, my + 34, { v, side: v.facing || -1 }); this.scatter(v.c.x + (v.facing || -1) * 90 * z, v.c.y + 34 * z, 0.7, v.eRef.id, v.facing || -1);
    // 맞은 친구는 날아가 넘어지고, 막아 낸 친구는 밀려나며 버팀
    for (const w of T) { const d = v.facing || -1, ok = safe.has(w), heavy = w.role === 'bruiser'; w.kick = { t: 0, dur: ok ? 0.34 : 0.6, px: d * (ok ? 26 : heavy ? 46 : 74), hop: ok ? 8 : heavy ? 44 : 78 }; w.tossAt = this.sc.time.now; this.flinchBit(w, ok ? 'block' : 'fall', 1); }
    for (const w of T.slice(0, 4)) this.crack(w.c.x, w.c.y + 30, 0.5, v.eRef.id);
    for (const w of this.sc.uViews.values()) if (!T.includes(w) && !w.onBench && !w.dying) this.sc.time.delayedCall(60 + 80 * this.r(), () => this.flinchBit(w, 'sh', 1));
  }
  /** 기본 공격이 닿음. area = 여럿을 치는 기술 */
  strike(v, t, area) { if (!this.on || !v?.c?.scene) return; const q = t?.c?.scene ? t.c : { x: v.c.x + (v.facing || -1) * 120, y: v.c.y }; this.quake(area ? 0.55 : 0.34, q.x, q.y + 32, { v, side: v.facing || -1, stop: area, wave: area, crack: true }); }

  // ---------- 단계가 바뀔 때 · 쓰러질 때 ----------
  /** 포효 한 번: 전투 시계를 잠깐 멈추고 땅이 갈라진 채 남음 */
  rise(n, v = this.boss()) {
    if (!this.on || !v) return; this.quietTo = this.sc.time.now + 1100; this.stage = Math.max(this.stage, n ?? this.stage + 1); this.rage = 1; this.show = 1; const s = this.sc, z = this.base(v), foot = v.c.y + 34 * z; s.paused = Math.max(s.paused ?? 0, 0.72); this.flash = 1; this.ink(v, [], 46); this.quake(1.05, v.c.x, foot, { v, side: -1, stop: false }); if (this.tier < 2) this.crack(clamp(v.c.x - 130, 420, 860), clamp(foot + 6, 400, 500), 1, v.eRef.id, true); sfx('aweRoar'); vibe(160);
    for (const w of s.uViews.values()) if (!w.onBench && !w.dying && w.c?.visible) { w.kick = { t: 0, dur: 0.5, px: (v.facing || -1) * (w.role === 'bruiser' ? 22 : 44), hop: 12 }; this.flinchBit(w, w.role === 'bruiser' ? 'block' : 'stagger', 0.9); }
  }
  /** 함성(적이 다시 일어섬): 단계가 바뀔 때보다 작은 포효. 보스가 없으면 false */
  shout(v = this.boss()) {
    if (!this.on || !v) return false; const z = this.base(v), c = 'bm_' + this.theme(v.eRef.id).roar, r = v.rig?.inst; this.rage = Math.max(this.rage, 0.85); this.show = Math.max(this.show, 0.8); this.flash = Math.max(this.flash, 0.7); this.quake(0.6, v.c.x, v.c.y + 34 * z, { v, side: -1, stop: false }); sfx('aweRoar');
    if (r?.set?.[c] && !this.sc.state.bossWarn && (r.motion === 'idle' || r.motion === 'move' || r.cur?.loop)) { r.timeScale = 1.1; r.play(c); } return true;
  }
  /** 보스가 쓰러짐. 마지막 모습까지 맡았으면 true. 이긴 순간의 보스면 띠와 마지막 말까지, 싸우는 도중의 우두머리면 무너져 부서지는 것만 */
  fall(v) {
    if (!this.on || !v?.c?.scene) return false; const s = this.sc, r = v.rig?.inst; if (this.out || !r?.anims?.down) { this.quake(1.1, v.c.x, v.c.y + 34 * this.base(v), { v, stop: false }); this.cheer(1200); return false; }
    const full = s.finaleOn() && s.finale.target === v && !s.live && !s.state.duel, objs = [], [top, low] = full ? this.letterbox(objs) : []; this.fell = true; this.charge = this.rage = 0; this.show = full ? 1 : 0; this.flash = 1; s.tweens.killTweensOf(v.c); v.c.setAngle(0).setAlpha(1); if (full) { s.tweens.timeScale = 1; s.finale.until = Math.max(s.finale.until, s.time.now + FALL.T * 1000 + 120); s.finale.ms = s.finale.until - s.finale.t0; s.finaleEnd = s.finale.until; }      // 무너지는 빠르기는 여기서 정하므로, 떠 있던 숫자와 외침은 제 빠르기로 걷힘
    this.out = { v, full, t: 0, rate: full ? 1 : 1.25, done: new Set(), objs, top, low, sub: full ? this.subtitle(v.eRef.id, 'down', objs) : null, step: 0 };
    this.ink(v, full ? [...s.uViews.values()].filter((w) => !w.onBench && !w.dying && w.c?.visible && w.c.alpha > 0.5) : [], 62); this.quake(0.8, v.c.x, v.c.y + 34 * this.base(v), { v, stop: false }); r.play('down'); return true;
  }
  leave(dt) {
    const q = this.out, s = this.sc, v = q.v, E = FALL; if (!v.c?.scene) return this.endLeave(); const r = v.rig?.inst, z = this.base(v), foot = v.c.y + 34 * z; q.t += dt * q.rate; const b = q.b = fallBeat(q.t);
    if (r?.motion === 'down') r.timeScale = 0.62 * q.rate / Math.max(0.2, s.finaleK()); if (q.top) { q.top.y = 86 * b.bars; q.low.y = 720 - 112 * b.bars; }
    this.once('say', E.say, () => { if (q.full) s.voSay?.(v.eRef.id, 'down'); }, q); q.sub?.setAlpha(b.say);
    this.once('thud', E.thud, () => {
      this.quake(q.full ? 1.3 : 0.9, v.c.x - 30 * z, foot, { v, stop: false, loud: true }); for (const w of s.uViews.values()) if (!w.onBench && !w.dying && w.c?.visible) w.kick = { t: 0, dur: 0.32, px: -10, hop: 18 }; this.rubble(v, foot);
    }, q);
    if (b.ash > 0) { this.once('ash', E.ash[0], () => { q.im = this.ashOf(v); sfx('aweAsh'); if (q.im) v.c.setVisible(false); }, q); if (q.im) this.crumble(q, b.ash, dt); else v.c.setAlpha(1 - b.ash); }
    this.once('cheer', E.cheer, () => this.cheer((E.T - E.cheer) * 1000 / q.rate), q);
    if (q.t >= E.T) this.endLeave();
  }
  /** 숨죽이고 지켜보던 친구들이 기뻐함(GauntletScene.startFinale가 맡겨 둔 것) */
  cheer(ms) { const f = this.then; this.then = null; f?.(ms); }
  /** 지금 그림이 화면에서 차지하는 자리. 그림을 잘라 둔 여백까지 셈: x = 잘라 낸 그림의 왼쪽 끝에서 원점까지(점), k = 배율 */
  seat(sp) { const f = sp.frame, m = sp.getWorldTransformMatrix(), k = Math.hypot(m.a, m.b), flip = sp.flipX, ox = f.realWidth * (flip ? 1 - sp.originX : sp.originX) - f.x, oy = f.realHeight * sp.originY - f.y, w = f.cutWidth, h = f.cutHeight; return { X: m.tx, Y: m.ty, k, flip, ox, oy, w, h, left: m.tx - (flip ? w - ox : ox) * k, right: m.tx + (flip ? ox : w - ox) * k }; }
  /** 쓰러진 몸 앞에 솟은 땅 조각(몸이 땅을 깨고 박힌 모양). 부서져 흩어질 때 함께 가라앉음 */
  rubble(v, y) {
    if (this.tier > 1) return; const s = this.sc, id = v.eRef.id, key = chunkTex(s, this.kind(id), this.ground(id)[0]), sp = v.rig?.view?.sprite, q = sp?.frame ? this.seat(sp) : { left: v.c.x - 100, right: v.c.x + 100 }, W = clamp((q.right - q.left) * 0.44, 70, 230), cx = (q.left + q.right) / 2, n = Math.round(W / 11);
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, k = 2.1 + 1.7 * this.r() * (1 - 0.5 * u * u), o = s.add.image(cx + u * W + (this.r() - 0.5) * 12, y + 4 + (1 - u * u) * 7 + this.r() * 5, key, Math.floor(this.r() * 6)).setOrigin(0.5, 0.72).setScale(k).setFlipX(this.r() < 0.5).setDepth(v.c.depth + 1 + i * 0.01); const Y = o.y; o.y += 16; s.tweens.add({ targets: o, y: Y, duration: 90 + 70 * this.r(), ease: 'Back.out' }); s.tweens.add({ targets: o, alpha: 0, y: Y + 9, delay: 900 + 500 * this.r(), duration: 420, onComplete: () => o.destroy() }); }
  }
  endLeave() { const q = this.out; if (!q) return; this.out = null; if (q.t > 0.2) this.cheer(700); else this.then = null; for (const o of q.objs) if (o.scene) o.destroy(); if (q.im) { q.im.o.destroy(); this.sc.textures.remove('awe-ash'); } if (q.v.c?.scene) q.v.c.destroy(); this.sc.eViews.delete(q.v.eRef?.eid); }
  /** 보스의 지금 그림 한 장을 고쳐 그릴 수 있게 옮기고, 점마다 부서질 차례를 정해 둠 */
  ashOf(v) {
    const s = this.sc, sp = v.rig?.view?.sprite, f = sp?.frame, src = f?.source?.image; if (!src || this.tier > 1) return null;
    try {
      const w = f.cutWidth, h = f.cutHeight, key = 'awe-ash', N = 28; if (s.textures.exists(key)) s.textures.remove(key); const t = s.textures.createCanvas(key, w, h), c = t.getContext(); c.drawImage(src, f.cutX, f.cutY, w, h, 0, 0, w, h); const im = c.getImageData(0, 0, w, h), d = im.data, bins = Array.from({ length: N + 3 }, () => []), cell = 4, cw = Math.ceil(w / cell), noise = Array.from({ length: cw * Math.ceil(h / cell) }, () => this.r());
      let top = h, bot = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { const y = (i >> 2) / w | 0; if (y < top) top = y; if (y > bot) bot = y; }
      for (let y = top; y <= bot; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 0) bins[Math.min(N - 1, Math.floor(N * ashOrder(x / w, (y - top) / Math.max(1, bot - top), 0.75 * noise[(y / cell | 0) * cw + (x / cell | 0)] + 0.25 * this.r())))].push(y * w + x);
      t.setFilter(Phaser.Textures.FilterMode.NEAREST); t.refresh(); const { X, Y, k, flip, ox, oy } = this.seat(sp), o = s.add.image(X, Y, key).setScale(k).setDepth(v.c.depth); o.setFlipX(flip).setOrigin(flip ? 1 - ox / w : ox / w, oy / h); return { o, t, c, im, w, h, bins, N, n: 0, k, flip, ox, oy };
    } catch (_) { return null; }
  }
  crumble(q, p) {
    const m = q.im, s = this.sc, want = Math.min(m.N + 2, Math.floor(p * (m.N + 3))); if (m.n > want) return; const d = m.im.data, g = this.glow(q.v.eRef.id), [gr, gg, gb] = [g >> 16, (g >> 8) & 255, g & 255], max = this.tier ? 3 : 9;
    for (; m.n <= want; m.n++) {
      for (const i of m.bins[m.n - 2] ?? []) d[i * 4 + 3] = 0; for (const i of m.bins[m.n - 1] ?? []) { d[i * 4] = gr; d[i * 4 + 1] = gg; d[i * 4 + 2] = gb; } for (const i of m.bins[m.n] ?? []) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; }
      const B = m.bins[m.n] ?? []; for (let j = 0; j < Math.min(max, B.length / 12); j++) { const i = B[Math.floor(this.r() * B.length)], x = i % m.w, y = i / m.w | 0; this.ash.push({ x: m.o.x + (m.flip ? m.ox - x : x - m.ox) * m.k, y: m.o.y + (y - m.oy) * m.k, vx: -30 + 110 * this.r(), vy: -60 - 150 * this.r(), age: 0, life: 1.1 + 0.5 * this.r(), s: 2 + Math.floor(3 * this.r()), w: this.r() < 0.45 }); }
    }
    m.c.putImageData(m.im, 0, 0); m.t.refresh(); m.o.setPosition(m.o.x + (s.time.now % 40 < 20 ? 1 : -1), m.o.y);
  }

  /** 하늘의 얼굴: 기를 모을 때는 우리 편 위로 굽어보고, 터질 때는 덮쳐들며 사라짐 */
  drawFace(v, dt) {
    const s = this.sc, id = v?.eRef?.id ?? this.faceId, M = META[id], key = aweKey(id), b = this.q?.b; if (!M || !s.textures.exists(key) || this.tier > 1) { this.face?.f.setVisible(false); this.face?.e.setVisible(false); return; }
    if (this.faceId !== id || !this.face?.f.scene) { this.faceId = id; const tex = s.textures.get(key); if (!tex.has('f')) { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); tex.add('f', 0, 0, 0, M[0], M[1]); tex.add('e', 0, M[0], 0, M[0], M[1]); } this.face?.f.destroy(); this.face?.e.destroy(); const mk = (f, d) => s.add.image(0, 0, key, f).setFlipX(true).setDepth(d).setVisible(false); this.face = { f: mk('f', -15), e: mk('e', -14.9) }; }
    this.show = Math.max(0, this.show - dt * 0.95); this.lunge = Math.max(0, this.lunge - dt * 3.4); const c = this.charge, want = b ? b.face : Math.max(0.94 * out3(c * 1.15), out3(this.show * 1.6) * 0.92), eye = b ? b.eyes : Math.max(clamp(c * 4), clamp(this.show * 3)); this.faceK = this.lunge > 0 ? this.lunge * 0.95 : (this.faceK ?? 0) + (want - (this.faceK ?? 0)) * (1 - Math.exp(-dt * 11)); this.eyeK = this.lunge > 0 ? this.lunge : (this.eyeK ?? 0) + (eye - (this.eyeK ?? 0)) * (1 - Math.exp(-dt * 22));
    const vis = this.faceK > 0.01 || this.eyeK > 0.01; this.face.f.setVisible(vis); this.face.e.setVisible(vis); if (!vis) return; const T = s.time.now / 1000, L = this.lunge > 0 ? out3(1 - this.lunge) : 0, k = FACE * (330 / M[1]) * (1 + 0.012 * Math.sin(T * 1.7) + 0.09 * c + 0.42 * L), x = (b ? 610 : clamp((v?.c.x ?? 800) - 345, 430, 660)) + (c > 0.4 ? 1.4 * Math.sin(T * 60) * c : 0), y = EYES_AT + (b ? 0 : 42) + (0.5 - M[3]) * M[1] * k + 60 * L - (this.fell ? 30 * (1 - this.show) : 0), X = x + (M[2] - 0.5) * M[0] * k * 0.6;
    this.face.f.setPosition(X, y).setScale(k).setAlpha(this.faceK); this.face.e.setPosition(X, y).setScale(k).setAlpha(this.fell ? this.eyeK * this.show : this.eyeK);
  }
  /** 기가 모임: 둘레의 빛 알갱이가 보스에게 빨려 듦 */
  gather(v, dt) {
    const c = this.charge, g = this.moteG ??= this.sc.add.graphics().setDepth(1245); g.clear(); if (this.ash.length) this.blowAsh(g, dt); if (this.tier) return; const [cx, cy] = v ? this.core(v) : [0, 0]; if (v && c > 0.03 && this.motes.length < 30) for (let i = 0; i < 2; i++) this.motes.push({ a: this.r() * 6.283, d: 170 + 210 * this.r(), v: 260 + 260 * this.r(), s: 2 + Math.floor(3 * this.r()), w: this.r() < 0.35 });
    if (!this.motes.length) return; const col = this.glow(v?.eRef?.id ?? this.faceId); this.motes = this.motes.filter((m) => { m.d -= m.v * dt * (0.7 + 0.8 * c); m.v += 520 * dt; m.a += dt * 1.1; if (m.d < 14 || !v) return false; const x = Math.round((cx + Math.cos(m.a) * m.d) / 2) * 2, y = Math.round((cy + Math.sin(m.a) * m.d * 0.78) / 2) * 2, tx = Math.cos(m.a), ty = Math.sin(m.a) * 0.78, f = Math.min(1, (380 - m.d) / 120); g.fillStyle(m.w ? 0xffffff : col, 0.95 * f).fillRect(x - m.s, y - m.s, m.s * 2, m.s * 2).fillStyle(col, 0.42 * f).fillRect(Math.round(x + tx * 9) - m.s / 2, Math.round(y + ty * 9) - m.s / 2, m.s, m.s).fillRect(Math.round(x + tx * 16) - 1, Math.round(y + ty * 16) - 1, 2, 2); return true; });
  }

  /** 크게 흔들리는 동안에는 화면을 그만큼 당겨 끝이 비지 않게 함(한 방에 파고드는 느낌도 남). 다른 당기기와 겹치면 비켜 줌. 작은 흔들림은 둘레의 어두운 틀이 가림 */
  brace(dt) {
    const s = this.sc, cam = s.cameras.main, e = cam.shakeEffect, K = window.__K ?? 1; if (!this.frame?.[0]?.scene) this.frame = [[640, -40, 1440, 80], [640, 760, 1440, 80], [-40, 360, 80, 720], [1320, 360, 80, 720]].map(([x, y, w, h]) => s.add.rectangle(x, y, w, h, 0x0d0b18, 1).setDepth(2900));
    const need = e?.isRunning && e.intensity.x > 0.006 ? Math.min(0.07, 2 * e.intensity.x * K) : 0; if (!(need || this.over)) return; this.over = Math.max(need, (this.over ?? 0) - dt * 0.17); if (this.over < 0.0015) this.over = 0; if (!s.tweens.isTweening(cam)) cam.zoom = K * (1 + this.over);
  }
  /** 부서진 알갱이: 떠오르다가 차원문으로(문이 없는 스테이지에서는 오른쪽 하늘로) */
  blowAsh(g, dt) {
    const T = this.sc.hantaStage?.siege?.gates?.e ? [1092, 380] : [1180, 120], col = this.glow(this.out?.v.eRef?.id ?? this.faceId);
    this.ash = this.ash.filter((m) => { if (!stepAsh(m, dt, ...T)) return false; const x = Math.round(m.x / 2) * 2, y = Math.round(m.y / 2) * 2, f = Math.min(1, (m.life - m.age) * 5), n = Math.hypot(m.vx, m.vy) || 1; g.fillStyle(m.w ? 0xffffff : col, f).fillRect(x - m.s, y - m.s, m.s * 2, m.s * 2); if (n > 260) g.fillStyle(col, 0.45 * f).fillRect(Math.round(x - m.vx / n * 10) - m.s / 2, Math.round(y - m.vy / n * 10) - m.s / 2, m.s, m.s); return true; });
  }

  /** 매 장면. dt = 실제 초 */
  update(dt) {
    if (!this.on) return; const s = this.sc, st = s.state; if (this.q) this.enter(dt); if (this.out) this.leave(dt); this.brace(dt); const v = this.boss(), b = this.q?.b, w = v && st.bossWarn?.eid === v.eRef.eid ? st.bossWarn : null;
    if (v) this.mul = this.theme(v.eRef.id).world ?? [0.6, 0.6, 0.7];
    // 기 모으기: 남은 예고 시간에서 바로 셈
    const total = s.D.config.gauntlet.bossSkill?.warn ?? 2.2, p = w ? clamp(1 - (w.at - st.time) / total) : 0; this.charge = w ? Math.min(1, this.charge + dt * 2.2, 0.25 + p * 1.1) : Math.max(0, this.charge - dt * 4);
    if (w && !this.told) { this.told = true; sfx('aweRise'); } else if (!w) this.told = false; if (w && p > 0.3) s.cameras.main.shake(60, 0.0006 + 0.0026 * p * p, false);
    if (this.rage > 0) { this.rage = Math.max(0, this.rage - dt / 0.95); if (v) { this.blow(v, Math.min(1, this.rage * 1.6), dt); s.cameras.main.shake(60, 0.004 * this.rage, false); } } if (!(b?.roar > 0.05) && !(this.rage > 0) && this.wind) this.wind.clear();
    const F = s.finaleOn() ? s.finale : null, last = !!F?.boss && !!F.target?.c?.scene && !F.target.dying;      // 이겼지만 마지막 한 방이 아직 닿지 않음: 어둠을 그대로 둠
    const want = b ? b.dark : this.out?.full ? this.out.b.dark : v ? moodOf(this.stage, Math.max(this.charge, this.rage)) : last ? moodOf(this.stage) : 0; this.dark += (want - this.dark) * (1 - Math.exp(-dt * (want > this.dark ? 6 : 2.4))); if (this.dark < 0.003 && !want) this.dark = 0; this.flash = Math.max(0, this.flash - dt * 6.5);
    this.paint(); this.drawFace(v, dt); this.gather(v, dt);
    if (this.live.length) this.live = this.live.filter((q) => { if (!q.o.scene) return false; if (!stepChunk(q, dt)) { q.o.destroy(); return false; } q.o.setPosition(Math.round(q.x), Math.round(q.y - q.z)).setAngle(Math.round(q.rot / 22.5) * 22.5).setAlpha(Math.min(1, (q.life - q.age) * 4)); return true; });
  }
}
