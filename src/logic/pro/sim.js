// 덱 대결 한 판(2026-12-26): 두 팀 다섯 마리가 하늘섬에서 똑같은 규칙으로 싸움. 화면 없이 도는 순수 규칙(시험·미리 돌려 보기·두 기기 대결이 같이 씀).
// 1초 20칸 고정. 무작위는 S.seed 하나로만, sin·cos·pow 안 씀 → 같은 씨앗·같은 훈수면 어느 기기에서나 같은 판.
import { KIT, T, DIVER, RANGED } from './kit.js';
import { LANE, LANES, HOME, CORE, TOWER_X, YS, dir, dist, laneY, walk, land, snap, route } from './map.js';

export const rnd = (S) => { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = Math.imul(S.seed ^ (S.seed >>> 15), 1 | S.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ev = (S, k, o) => { if (!S.mute) S.ev.push({ k, t: S.t, ...o }); };
export const D = (a, b) => dist(a.x, a.y, b.x, b.y);
export const up = (u) => u.hp > 0 && !(u.dead > 0) && !(u.gone > 0);
const hpr = (u) => u.hp / u.mhp;
const clone = (o) => { if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) { const n = o.length, r = new Array(n); for (let i = 0; i < n; i++) r[i] = clone(o[i]); return r; } const r = {}; for (const k in o) r[k] = clone(o[k]); return r; };
/** 판 복사(미리 돌려 보기용): 화면 사건은 안 남김 */
export const cloneMatch = (S) => { const { ev: e, prey, lastAsk, ...rest } = S; void e; void lastAsk; const C = S.u.map((u) => { const c = u.C; u.C = null; return c; }), n = clone(rest); S.u.forEach((u, i) => { u.C = C[i]; }); n.prey = prey; n.ev = []; n.mute = true; return n; };

// ---------- 시작 ----------
/** 길 나누기: 윗길 하나(혼자 버티는 동물) · 가운데 둘 · 아랫길 둘(오래 때리는 딜러 + 서포터) */
export function assignLanes(ids) {
  const left = ids.map((id, i) => ({ id, i, k: KIT[id] })), out = {}, take = (lane, f) => { left.sort((a, b) => f(b.k, b.id) - f(a.k, a.id) || a.i - b.i); const q = left.shift(); if (q) out[q.i] = lane; };
  take('bot', (k) => (k.job === 'aid' ? 9 : 0) - k.gank); take('top', (k) => k.lane * 2 + (k.job === 'tank' ? 3 : 0) + (k.range < 120 ? 2 : 0)); take('mid', (k) => k.gank + (k.role === '암살' ? 3 : 0) + k.lane * 0.3);
  take('bot', (k) => (k.job === 'deal' ? 4 : 0) + k.late + (k.range > 120 ? 2 : 0)); take('mid', () => 0); return ids.map((_, i) => out[i] ?? 'mid');
}
const stat = (u) => { const K = KIT[u.sp], m = (1 + T.lvUp * (u.lv - 1)) * (u.lv >= 6 ? T.spirit : 1) * (u.mix ? u.mix.k ?? 2.1 : 1) * (u.guest ? u.guest.k : 1); return { hp: K.hp * m, atk: K.atk * m }; };
function newUnit(i, side, sp, lane) {
  const h = HOME[side], u = { i, side, sp, lane, lv: 1, xp: 0, hp: 0, mhp: 0, atk: 0, x: h.x + dir(side) * (20 + (i % 5) * 12), y: h.y - 70 + (i % 5) * 35, f: dir(side), act: null, acd: 0.3 + (i % 5) * 0.1, scd: 3 + (i % 5) * 0.6, ult: 0, hop: 2,
    stun: 0, root: 0, slow: 0, slowT: 0, taunt: -1, tauntT: 0, sh: 0, shT: 0, shBy: -1, pow: 0, powT: 0, powBy: -1, has: 0, hasT: 0, guard: 0, guardT: 0, guardBy: -1, inv: 0, hide: 0, ten: 0, dotV: 0, dotT: 0, dotBy: -1,
    dead: 0, gone: 0, gx: h.x, gy: h.y, px: null, py: 0, pT: 0, mode: 'go', tgt: -1, seen: 0, hurtT: -9, flee: false, sneak: false, dx: 0, dy: 0, dT: 0, mix: null, meat: 0, by: {}, st: { dmg: 0, tank: 0, aid: 0, k: 0, d: 0, a: 0 } };
  const s = stat(u); u.mhp = u.hp = s.hp; u.atk = s.atk; return u;
}
export function makeMatch({ picks, seed = 1, prey = {}, jokers = [null, null] }) {
  const S = { t: 0, tick: 0, seed: seed | 0, phase: 0, over: null, u: [], shots: [], zones: [], tw: [], core: [0, 1].map((s) => ({ side: s, ...CORE[s], hp: T.core, mhp: T.core })), orb: null, front: { top: 640, mid: 640, bot: 640 }, prey, ev: [], mute: false, ask: null, asks: 0, fight: null, wp: [],
    team: [0, 1].map((s) => ({ side: s, mode: 'lane', order: null, commit: 0, cx: 640, cy: 436, focus: -1, plan: null, gank: null, gankT: 13 + s * 4, group: 0, kills: 0, meat: 0, joker: jokers[s], used: false, moon: 0, tow: 0 })) };
  picks.forEach((ids, s) => { const L = assignLanes(ids); ids.forEach((sp, i) => S.u.push(newUnit(s * 5 + i, s, sp, L[i]))); });
  for (const s of [0, 1]) for (const l of LANE) S.tw.push({ side: s, lane: l, x: TOWER_X[s], y: laneY(l, TOWER_X[s]), hp: T.tower[l], mhp: T.tower[l], cd: 0, tg: -1, hot: 0 });
  S.gankAdd = rnd(S) * 6; return S;
}
export const foesOf = (S, side) => S.u.filter((u) => u.side !== side && up(u));
export const palsOf = (S, side) => S.u.filter((u) => u.side === side && up(u));
export const power = (u) => (0.35 + 0.65 * hpr(u)) * (KIT[u.sp].job === 'aid' ? 0.95 : 1) * (1 + T.lvUp * 2 * (u.lv - 1)) * (u.lv >= 6 && u.ult >= 1 ? 1.3 : 1) * (u.mix ? (u.mix.k ?? 2.1) + 0.08 : 1);
export const tower = (S, side, lane) => S.tw.find((q) => q.side === side && q.lane === lane && q.hp > 0) ?? null;

// ---------- 경험치 ----------
const JOBMUL = { tank: 'tank', deal: 'deal', aid: 'aid' };
export function addXp(S, u, n) {
  if (u.lv >= 6) return; u.xp += n;
  while (u.lv < 6 && u.xp >= T.lv[u.lv]) { u.lv++; const r = hpr(u), s = stat(u); u.mhp = s.hp; u.hp = u.hp > 0 ? Math.min(u.mhp, u.mhp * r + (u.lv >= 6 ? u.mhp * 0.3 : u.mhp * 0.06)) : u.hp; u.atk = s.atk; if (u.lv >= 6) { u.ult = 0.6; ev(S, 'evolve', { i: u.i }); } else ev(S, 'lv', { i: u.i, lv: u.lv }); }
}
/** 한 일(work: tank·deal·aid)만큼 경험치. 제 일이면 다, 다른 일이면 조금 */
const work = (S, u, job, n) => { if (!u) return; u.st[job === 'deal' ? 'dmg' : job] += n; addXp(S, u, n * T.xp[JOBMUL[job]] * (KIT[u.sp].job === job ? T.xp.own : T.xp.side)); };

// ---------- 피해·상태 ----------
const heatOf = (S) => (S.t > T.heat ? 1 + (S.t - T.heat) * T.heatPer : 1);
const preyMul = (S, a, b) => (S.prey[a]?.[b] ? T.prey : S.prey[b]?.[a] ? T.fear : 1);
export function hurt(S, src, tg, n, o = {}) {
  if (!tg || !(tg.hp > 0) || tg.inv > 0 || tg.gone > 0 || tg.dead > 0) return 0;
  const A = src?.sp ? src : null, tm = A ? S.team[A.side] : null; let d = n * heatOf(S);
  if (A) { d *= preyMul(S, A.sp, tg.sp) * (tm.adv ? T.plan : 1) * (tm.moon > S.t ? 1.1 : 1); if (A.powT > 0) { const extra = d * A.pow; d += extra; if (A.powBy >= 0 && A.powBy !== A.i) work(S, S.u[A.powBy], 'aid', extra); } }
  const raw = d, g = tg.guardT > 0 ? tg.guard : 0; d *= (1 - KIT[tg.sp].arm / 100) * (1 - g); if (g > 0 && tg.guardBy >= 0 && tg.guardBy !== tg.i) work(S, S.u[tg.guardBy], KIT[S.u[tg.guardBy].sp].job === 'tank' ? 'tank' : 'aid', raw * g * 0.6);
  let cut = 0; if (tg.shT > 0 && tg.sh > 0) { cut = Math.min(tg.sh, d); tg.sh -= cut; d -= cut; if (tg.shBy >= 0) work(S, S.u[tg.shBy], KIT[S.u[tg.shBy].sp].job === 'tank' ? 'tank' : 'aid', cut); }
  tg.hp -= d; tg.hurtT = S.t; tg.seen = 1.2; work(S, tg, 'tank', d + (raw - d - cut) * 0.7);
  if (A) { work(S, A, 'deal', d + cut * 0.5); tg.by[A.i] = S.t; A.seen = 1.2; }
  ev(S, 'hit', { i: tg.i, by: A ? A.i : -1, n: d, cut, sk: o.sk ?? 0, fx: o.fx ?? null }); return d;
}
function heal(S, src, tg, n) { if (!up(tg)) return; const d = Math.min(tg.mhp - tg.hp, n); if (d <= 0) return; tg.hp += d; work(S, src, 'aid', d); ev(S, 'heal', { i: tg.i, by: src.i, n: d }); }
function shield(S, src, tg, n, t) { if (!up(tg)) return; tg.sh = Math.max(tg.shT > 0 ? tg.sh : 0, n); tg.shT = t; tg.shBy = src.i; ev(S, 'shield', { i: tg.i, by: src.i, dur: t }); }
function stun(S, src, tg, t, kind = 'stun') {
  if (!up(tg) || tg.inv > 0) return; const k = tg.ten > 0 ? 0.5 : 1; if (KIT[tg.sp].job === 'tank') t *= 0.85; t *= k; if (t <= tg.stun) return;
  tg.stun = t; tg.cc = kind; tg.ten = 3; if (tg.act && tg.act.k === 'cast') { ev(S, 'cut', { i: tg.i, by: src?.i ?? -1, ult: !!tg.act.ult }); if (tg.act.ult) tg.ult = 0.55; else tg.scd = KIT[tg.sp].skill.cd * 0.6; } if (tg.act?.k !== 'fly') tg.act = null; ev(S, 'cc', { i: tg.i, by: src?.i ?? -1, dur: t, kind }); if (src) src.st.cc = (src.st.cc ?? 0) + t;
}
const slow = (tg, k, t) => { if (up(tg) && !(tg.inv > 0)) { tg.slow = tg.slowT > 0 ? Math.max(tg.slow, k) : k; tg.slowT = Math.max(tg.slowT, t); } };
function dash(S, u, x, y, v, then, o = {}) {
  let [ex, ey] = KIT[u.sp].fly ? [x, y] : land(S.phase, u.x, u.y, x, y); const d = dist(u.x, u.y, ex, ey);
  u.act = { k: 'dash', x0: u.x, y0: u.y, x1: ex, y1: ey, t: 0, dur: Math.max(0.12, d / v), then, ...o }; if (Math.abs(ex - u.x) > 4) u.f = ex > u.x ? 1 : -1; ev(S, 'dash', { i: u.i, x: ex, y: ey, dur: u.act.dur, hop: !!o.hop }); return u.act;
}
/** 밀어내기. 벼랑 밖이면 떨어짐 */
function knock(S, src, tg, ux, uy, d, dur = 0.34) {
  if (!up(tg) || tg.inv > 0) return; if (KIT[tg.sp].job === 'tank') d *= 0.8; const x = Math.max(40, Math.min(1240, tg.x + ux * d)), y = Math.max(215, Math.min(660, tg.y + uy * d / YS));
  tg.act = { k: 'fly', x0: tg.x, y0: tg.y, x1: x, y1: y, t: 0, dur, by: src.i }; ev(S, 'knock', { i: tg.i, by: src.i, x, y, dur });
}
function fall(S, u, by) { ev(S, 'fall', { i: u.i, by }); if (by >= 0) u.by[by] = S.t; u.hp -= u.mhp * 0.4; u.act = null; u.stun = 0; if (u.hp <= 0) { u.hp = 0; return; } u.gone = 3.2; const h = HOME[u.side]; u.x = h.x - dir(u.side) * 30; u.y = h.y; }
const near = (list, x, y, r) => list.filter((q) => dist(x, y, q.x, q.y) <= r);
const unit = (a, b) => { const dx = b.x - a.x, dy = (b.y - a.y) * YS, d = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / d, dy / d, d]; };
const along = (a, ux, uy, d) => [a.x + ux * d, a.y + uy * d / YS];
const zone = (S, o) => { const z = { t: 0, delay: 0, dur: 0, every: 0.5, n: 0, dmg: 0, stun: 0, slow: 0, r: 80, ...o }; S.zones.push(z); ev(S, 'zone', { ...z, src: z.src }); warnDodge(S, z); return z; };
/** 보이는 예고를 옆걸음으로 피하기: 기절하지 않았고 옆걸음이 남아 있으면, 빠를수록 잘 피함 */
function warnDodge(S, z) {
  if (z.delay < 0.25 && !z.shot) return;
  for (const u of foesOf(S, z.side)) {
    if (u.stun > 0 || u.root > 0 || u.act || u.hop > 0) continue; let ox, oy;
    if (z.shot) { const dx = u.x - z.x, dy = (u.y - z.y) * YS, a = dx * z.ux + dy * z.uy, c = dx * -z.uy + dy * z.ux; if (a < 20 || a > z.len || Math.abs(c) > z.r + 18) continue; const s = c >= 0 ? 1 : -1; ox = -z.uy * s; oy = z.ux * s; }
    else { const [a, b, d] = unit(z, u); if (d > z.r + 6 || d < z.r * 0.3) continue; ox = a; oy = b; }
    if (rnd(S) > 0.16 + (KIT[u.sp].spd - 70) * 0.011) continue; const [x, y] = along(u, ox, oy, 74); if (!KIT[u.sp].fly && !walk(S.phase, x, y)) continue;
    u.hop = 9; dash(S, u, x, y, 330, null, { hop: true }); ev(S, 'dodge', { i: u.i });
  }
}

// ---------- 기술 ----------
const lowest = (list) => list.reduce((a, b) => (!a || hpr(b) < hpr(a) ? b : a), null);
const carry = (S, side) => palsOf(S, side).filter((u) => KIT[u.sp].job === 'deal').sort((a, b) => power(b) - power(a))[0] ?? null;
const bestSpot = (list, r) => { let best = null, n = 0; for (const q of list) { const c = near(list, q.x, q.y, r).length; if (c > n) { n = c; best = q; } } return [best, n]; };
const skillShot = (S, u, tg, o) => { const [ux, uy] = unit(u, tg); S.shots.push({ k: 'line', x: u.x, y: u.y, ux, uy, left: o.len, side: u.side, src: u.i, hit: [], v: 520, r: 26, ...o }); warnDodge(S, { shot: 1, side: u.side, x: u.x, y: u.y, ux, uy, len: o.len, r: o.r ?? 26, delay: 1 }); ev(S, 'shot', { by: u.i, x: u.x, y: u.y, ux, uy, len: o.len, v: o.v ?? 520, on: o.on }); };
/** can(S, u, C) = 지금 쓸 만한 상대(없으면 null). C = { foes, pals, all(마음먹고 싸우는 중), adv } · fire = 준비 동작이 끝나고 벌어지는 일 */
export const SKILL = {
  bear: { wind: 0.3, can: (S, u, C) => { const n = near(C.foes, u.x, u.y, 105); return n.length >= (C.all ? 1 : 2) ? n[0] : null; }, fire: (S, u) => { u.guard = 0.25; u.guardT = 2; u.guardBy = -1; for (const q of near(foesOf(S, u.side), u.x, u.y, 118)) { q.taunt = u.i; q.tauntT = 1.4; hurt(S, u, q, u.atk * 0.8, { sk: 1 }); } } },
  bison: { wind: 0.34, can: (S, u, C) => C.foes.filter((q) => D(u, q) < 250 && D(u, q) > 60).sort((a, b) => (KIT[a.sp].job === 'tank') - (KIT[b.sp].job === 'tank') || D(u, a) - D(u, b))[C.all || C.engage ? 0 : 99] ?? null,
    fire: (S, u, tg) => { const [ux, uy] = unit(u, tg), [x, y] = along(u, ux, uy, 270); dash(S, u, x, y, 520, 'ram', { ux, uy, hit: [] }); } },
  bighorn: { wind: 0.22, can: (S, u, C) => { const c = carry(S, u.side), q = c && near(C.foes, c.x, c.y, 110).find((e) => D(u, e) < 190); return q ?? (C.all ? C.foes.find((e) => D(u, e) < 80) ?? null : null); },
    fire: (S, u, tg) => { const [ux, uy, d] = unit(u, tg); if (d > 70) { const [x, y] = along(u, ux, uy, d - 40); dash(S, u, x, y, 560, 'butt', { tg: tg.i, ux, uy }); } else butt(S, u, tg, ux, uy); } },
  dog: { wind: 0.15, can: (S, u, C) => { const w = C.pals.filter((q) => q !== u && D(u, q) < 300 && S.t - q.hurtT < 1 && hpr(q) < 0.75).sort((a, b) => hpr(a) - hpr(b))[0]; return w ?? (C.all ? C.foes.find((e) => D(u, e) < 220) ?? null : null); },
    fire: (S, u, tg) => { const [ux, uy, d] = unit(u, tg), [x, y] = along(u, ux, uy, Math.max(0, d - 34)); dash(S, u, x, y, 620, 'guardDog', { tg: tg.i }); } },
  ant: { wind: 0.28, can: (S, u, C) => C.foes.find((e) => D(u, e) < 150) ?? null, fire: (S, u, tg) => { const [ux, uy] = unit(u, tg), [x, y] = along(u, ux, uy, 85); zone(S, { kind: 'spear', x, y, r: 78, side: u.side, src: u.i, delay: 0.15, dmg: u.atk * 1.5, slow: 0.4, slowT: 2 }); } },
  frog: { wind: 0.35, can: (S, u, C) => C.foes.filter((e) => D(u, e) < 300 && D(u, e) > 90).sort((a, b) => (KIT[a.sp].job === 'tank') - (KIT[b.sp].job === 'tank') || hpr(a) - hpr(b))[C.back ? 99 : 0] ?? null, fire: (S, u, tg) => skillShot(S, u, tg, { on: 'hook', len: 310, v: 640, r: 24, dmg: u.atk * 1.3 }) },
  tiger: { wind: 0.16, can: (S, u, C) => C.foes.filter((e) => D(u, e) < 270).sort((a, b) => hpr(a) - hpr(b) - (a.i === u.tgt ? 0.3 : 0) + (b.i === u.tgt ? 0.3 : 0))[C.all || C.kill ? 0 : 99] ?? null, fire: (S, u, tg) => { const [ux, uy, d] = unit(u, tg), [x, y] = along(u, ux, uy, d - 26); dash(S, u, x, y, 700, 'pounce', { tg: tg.i }); } },
  wolf: { wind: 0.12, can: (S, u, C) => C.foes.filter((e) => D(u, e) < 240 && KIT[e.sp].job !== 'tank' || D(u, e) < 120).sort((a, b) => hpr(a) - hpr(b))[C.all || C.kill ? 0 : 99] ?? null, fire: (S, u, tg) => { const [ux, uy, d] = unit(u, tg), [x, y] = along(u, ux, uy, d + 34); dash(S, u, x, y, 760, 'backbite', { tg: tg.i, thru: true }); } },
  eagle: { wind: 0.3, can: (S, u, C) => C.foes.filter((e) => D(u, e) < 330).sort((a, b) => hpr(a) - hpr(b))[0] ?? null, fire: (S, u, tg) => dash(S, u, tg.x, tg.y, 640, 'swoop', { tg: tg.i, hx: u.x, hy: u.y }) },
  crow: { wind: 0.28, can: (S, u, C) => C.foes.filter((e) => D(u, e) < 380).sort((a, b) => hpr(a) - hpr(b))[0] ?? null, fire: (S, u, tg) => skillShot(S, u, tg, { on: 'feather', len: 420, v: 560, r: 24, dmg: u.atk * 1.7, pierce: true }) },
  fox: { wind: 0.3, can: (S, u, C) => bestSpot(C.foes.filter((e) => D(u, e) < 290), 80)[0], fire: (S, u, tg) => zone(S, { kind: 'foxfire', x: tg.x, y: tg.y, r: 82, side: u.side, src: u.i, delay: 0.5, dmg: u.atk * 2.0, charm: 0.6, dot: u.atk * 0.25 }) },
  snake: { wind: 0.3, can: (S, u, C) => bestSpot(C.foes.filter((e) => D(u, e) < 240), 90)[0], fire: (S, u, tg) => zone(S, { kind: 'poison', x: tg.x, y: tg.y, r: 88, side: u.side, src: u.i, delay: 0.35, dur: 3.6, every: 0.6, dmg: u.atk * 0.5, slow: 0.3, slowT: 0.8 }) },
  monkey: { wind: 0.12, can: (S, u, C) => (C.foes.some((e) => D(u, e) < 170) && (S.t - u.hurtT < 1 || C.all) ? u : null), fire: (S, u) => { u.hide = 1.6; u.pow = Math.max(u.powT > 0 ? u.pow : 0, 0.35); u.powT = 2.6; u.powBy = -1; S.zones.push({ kind: 'decoy', t: 0, x: u.x, y: u.y, r: 120, side: u.side, src: u.i, delay: 0, dur: 2.4, every: 9, n: 0, dmg: 0 }); for (const e of foesOf(S, u.side)) if (e.tgt === u.i) { e.tgt = -1; e.act = e.act?.k === 'atk' ? null : e.act; } ev(S, 'decoy', { i: u.i, x: u.x, y: u.y, dur: 2.4 }); } },
  rabbit: { wind: 0.2, can: (S, u, C) => { const w = lowest(C.pals.filter((q) => D(u, q) < 290)); return w && hpr(w) < 0.82 ? w : null; }, fire: (S, u, tg) => { S.shots.push({ k: 'gift', x: u.x, y: u.y, tg: tg.i, v: 520, src: u.i, side: u.side, heal: 120 + u.atk * 2.4 }); ev(S, 'gift', { by: u.i, i: tg.i }); } },
  rooster: { wind: 0.25, can: (S, u, C) => { const n = near(C.pals, u.x, u.y, 230); return n.some((q) => q.stun > 0.3) || n.filter((q) => S.t - q.hurtT < 1.2).length >= 2 || n.some((q) => S.t - q.hurtT < 1 && hpr(q) < 0.6) ? u : null; }, fire: (S, u) => { for (const q of near(palsOf(S, u.side), u.x, u.y, 240)) { if (q.stun > 0) { q.stun = 0; ev(S, 'free', { i: q.i, by: u.i }); } shield(S, u, q, 90 + u.atk * 1.6, 3); } } },
  grasshopper: { wind: 0.2, can: (S, u, C) => (C.all && near(C.pals, u.x, u.y, 260).length >= 2 ? u : null), fire: (S, u) => { for (const q of near(palsOf(S, u.side), u.x, u.y, 270)) { q.has = 0.3; q.hasT = 3.5; q.pow = Math.max(q.powT > 0 ? q.pow : 0, 0.18); q.powT = 3.5; q.powBy = u.i; ev(S, 'buff', { i: q.i, by: u.i }); } } },
};
function butt(S, u, tg, ux, uy) { if (!up(tg) || D(u, tg) > 95) return; hurt(S, u, tg, u.atk * 1.6, { sk: 1 }); knock(S, u, tg, ux, uy, 135); stun(S, u, tg, 0.7); }
export const ULT = {
  bear: { wind: 0.5, n: 2, r: 210, fire: (S, u) => { for (const q of near(foesOf(S, u.side), u.x, u.y, 215)) { hurt(S, u, q, u.atk * 2, { sk: 2 }); q.taunt = u.i; q.tauntT = 2.4; slow(q, 0.3, 2.4); } u.guard = 0.45; u.guardT = 3; u.guardBy = -1; for (const p of near(palsOf(S, u.side), u.x, u.y, 260)) shield(S, u, p, 260, 4); } },
  bison: { wind: 0.5, n: 2, r: 330, fire: (S, u, tg) => { const [ux, uy] = unit(u, tg), [x, y] = along(u, ux, uy, 420); dash(S, u, x, y, 560, 'stampede', { ux, uy, hit: [], big: true }); } },
  bighorn: { wind: 0.4, n: 2, r: 260, help: true, fire: (S, u) => { for (const p of near(palsOf(S, u.side), u.x, u.y, 300)) { p.guard = 0.42; p.guardT = 4; p.guardBy = u.i; ev(S, 'shield', { i: p.i, by: u.i, dur: 4 }); } for (const q of near(foesOf(S, u.side), u.x, u.y, 170)) { const [ux, uy] = unit(u, q); hurt(S, u, q, u.atk * 1.6, { sk: 2 }); knock(S, u, q, ux, uy, 110); } } },
  dog: { wind: 0.4, n: 2, r: 190, fire: (S, u) => { for (const q of near(foesOf(S, u.side), u.x, u.y, 200).slice(0, 3)) { hurt(S, u, q, u.atk * 2.2, { sk: 2 }); stun(S, u, q, 1.1, 'bite'); } const w = lowest(near(palsOf(S, u.side), u.x, u.y, 420).filter((p) => p !== u)); if (w) heal(S, u, w, w.mhp * 0.32); } },
  ant: { wind: 0.45, n: 2, r: 190, fire: (S, u) => zone(S, { kind: 'spearRing', x: u.x + u.f * 40, y: u.y, r: 185, side: u.side, src: u.i, delay: 0.3, dmg: u.atk * 2.4, root: 1.9 }) },
  frog: { wind: 0.4, n: 2, r: 330, fire: (S, u, tg) => dash(S, u, tg.x, tg.y, 560, 'slam', { big: true }) },
  tiger: { wind: 0.35, n: 1, r: 170, fire: (S, u) => { zone(S, { kind: 'claw', x: u.x + u.f * 60, y: u.y, r: 150, side: u.side, src: u.i, delay: 0.05, dur: 0.9, every: 0.3, dmg: u.atk * 1.15, stunEnd: 0.8 }); } },
  wolf: { wind: 0.25, n: 1, r: 260, fire: (S, u, tg) => { u.inv = 1.35; u.act = { k: 'blink', tg: tg.i, t: 0, dur: 1.3, n: 0 }; } },
  eagle: { wind: 0.4, n: 2, r: 460, fire: (S, u) => { const L = foesOf(S, u.side).filter((e) => D(u, e) < 480).sort((a, b) => (KIT[a.sp].job === 'tank') - (KIT[b.sp].job === 'tank') || hpr(a) - hpr(b)).slice(0, 3); L.forEach((q, i) => zone(S, { kind: 'bolt', x: q.x, y: q.y, r: 58, side: u.side, src: u.i, delay: 0.45 + i * 0.18, dmg: u.atk * 3.1, stun: 0.8 })); } },
  crow: { wind: 0.55, n: 2, r: 430, fire: (S, u, tg) => { const [ux, uy] = unit(u, tg); zone(S, { kind: 'beam', shot: 1, x: u.x, y: u.y, ux, uy, len: 560, r: 46, side: u.side, src: u.i, delay: 0.3, dur: 1.0, every: 0.25, dmg: u.atk * 1.15, dot: u.atk * 0.2 }); } },
  fox: { wind: 0.45, n: 2, r: 320, fire: (S, u, tg) => zone(S, { kind: 'whirl', x: tg.x, y: tg.y, r: 140, side: u.side, src: u.i, delay: 0.35, dur: 2.0, every: 0.4, dmg: u.atk * 1.05, slow: 0.35, slowT: 0.6, pull: 26 }) },
  snake: { wind: 0.5, n: 2, r: 300, fire: (S, u, tg) => zone(S, { kind: 'stone', x: tg.x, y: tg.y, r: 135, side: u.side, src: u.i, delay: 0.4, dmg: u.atk * 2.4, stun: 1.6, cc: 'stone', dot: u.atk * 0.35 }) },
  monkey: { wind: 0.4, n: 2, r: 360, fire: (S, u, tg) => { const [ux, uy] = unit(u, tg); zone(S, { kind: 'staff', shot: 1, x: u.x, y: u.y, ux, uy, len: 430, r: 40, side: u.side, src: u.i, delay: 0.35, dmg: u.atk * 3.0, stun: 1.1 }); } },
  rabbit: { wind: 0.4, n: 2, r: 300, help: true, fire: (S, u, tg) => { zone(S, { kind: 'moonpit', x: tg.x, y: tg.y, r: 125, side: u.side, src: u.i, delay: 0.35, dmg: u.atk * 1.8, stun: 1.3, cc: 'pit', slow: 0.35, slowT: 3 }); for (const p of near(palsOf(S, u.side), u.x, u.y, 360)) heal(S, u, p, 160 + p.mhp * 0.1); } },
  rooster: { wind: 0.45, n: 2, r: 280, help: true, fire: (S, u) => zone(S, { kind: 'dawn', aid: true, on: u.i, x: u.x, y: u.y, r: 240, side: u.side, src: u.i, dur: 4, every: 0.5, heal: 0.042 }) },
  grasshopper: { wind: 0.35, n: 2, r: 300, fire: (S, u) => { ev(S, 'flag', { by: u.i, x: u.x, y: u.y }); for (const p of near(palsOf(S, u.side), u.x, u.y, 340)) { p.pow = 0.32; p.powT = 5.5; p.powBy = u.i; p.has = 0.25; p.hasT = 5.5; ev(S, 'buff', { i: p.i, by: u.i }); } } },
};
/** 달리기·뛰기가 끝나거나 지나가는 동안 벌어지는 일 */
const THEN = {
  ram(S, u, a, end) { for (const q of foesOf(S, u.side)) if (!a.hit.includes(q.i) && D(u, q) < 46) { a.hit.push(q.i); hurt(S, u, q, u.atk * 1.7, { sk: 1 }); knock(S, u, q, a.ux, a.uy, 120); stun(S, u, q, 0.8); a.t = a.dur; } void end; },
  stampede(S, u, a) { for (const q of foesOf(S, u.side)) if (!a.hit.includes(q.i) && D(u, q) < 70) { a.hit.push(q.i); hurt(S, u, q, u.atk * 2.6, { sk: 2 }); const s = (q.y - u.y) >= 0 ? 1 : -1; knock(S, u, q, a.ux * 0.8, 0.6 * s, 150, 0.5); stun(S, u, q, 1); } },
  butt(S, u, a, end) { if (end) butt(S, u, S.u[a.tg], a.ux, a.uy); },
  guardDog(S, u, a, end) { if (!end) return; const q = S.u[a.tg]; if (q.side === u.side) { shield(S, u, q, 190 + u.atk, 3); const e = near(foesOf(S, u.side), u.x, u.y, 90)[0]; if (e) { hurt(S, u, e, u.atk * 1.2, { sk: 1 }); slow(e, 0.4, 1.5); } } else if (D(u, q) < 80) { hurt(S, u, q, u.atk * 1.4, { sk: 1 }); slow(q, 0.4, 1.8); shield(S, u, u, 140, 2.5); } },
  pounce(S, u, a, end) { if (!end) return; const q = S.u[a.tg]; if (up(q) && D(u, q) < 80) { const h = q.hp; hurt(S, u, q, u.atk * 2.2, { sk: 1 }); if (q.hp <= 0 && h > 0) { u.scd = 0.4; ev(S, 'again', { i: u.i }); } } },
  backbite(S, u, a, end) { if (!end) return; const q = S.u[a.tg]; if (up(q) && D(u, q) < 90) { const alone = near(palsOf(S, q.side), q.x, q.y, 170).length <= 1; hurt(S, u, q, u.atk * (alone ? 2.5 : 1.7), { sk: 1 }); if (alone) ev(S, 'alone', { i: q.i, by: u.i }); } },
  swoop(S, u, a, end) { if (!end) return; const q = S.u[a.tg]; if (up(q) && D(u, q) < 90) { hurt(S, u, q, u.atk * 2.1, { sk: 1 }); slow(q, 0.3, 1); } dash(S, u, a.hx, a.hy, 460, null, { hop: true }); },
  slam(S, u, a, end) { if (!end) return; ev(S, 'slam', { i: u.i }); for (const q of near(foesOf(S, u.side), u.x, u.y, 135)) { hurt(S, u, q, u.atk * 2.4, { sk: 2 }); stun(S, u, q, 1.3); } for (const p of near(palsOf(S, u.side), u.x, u.y, 300)) { if (p.stun > 0 || p.root > 0) { p.stun = p.root = 0; ev(S, 'free', { i: p.i, by: u.i }); } p.slowT = 0; } },
};
const inZone = (z, q, pad = 0) => { if (!z.shot) return dist(z.x, z.y, q.x, q.y) <= z.r + pad; const dx = q.x - z.x, dy = (q.y - z.y) * YS, a = dx * z.ux + dy * z.uy, c = dx * -z.uy + dy * z.ux; return a > 0 && a < z.len && Math.abs(c) <= z.r + pad; };
function zoneTick(S, z) {
  const u = S.u[z.src]; if (z.aid) { if (z.on != null && up(S.u[z.on])) { z.x = S.u[z.on].x; z.y = S.u[z.on].y; } for (const p of near(palsOf(S, z.side), z.x, z.y, z.r)) heal(S, u, p, p.mhp * z.heal + u.atk * 0.2); return; }
  let n = 0; for (const q of foesOf(S, z.side)) { if (!inZone(z, q) || q.inv > 0) continue; n++; if (z.dmg) hurt(S, u, q, z.dmg, { sk: z.ult ? 2 : 1, fx: z.kind }); if (z.stun) stun(S, u, q, z.stun, z.cc ?? 'stun'); if (z.charm && n === 1) stun(S, u, q, z.charm, 'charm'); if (z.root) { q.root = Math.max(q.root, z.root * (q.ten > 0 ? 0.6 : 1)); ev(S, 'cc', { i: q.i, by: z.src, dur: q.root, kind: 'root' }); } if (z.slow) slow(q, z.slow, z.slowT ?? 1); if (z.dot) { q.dotV = Math.max(q.dotT > 0 ? q.dotV : 0, z.dot); q.dotT = 3; q.dotBy = z.src; } if (z.pull) { const [ux, uy, d] = unit(q, z); if (d > 20) { const [x, y] = along(q, ux, uy, Math.min(d, z.pull)); if (KIT[q.sp].fly || walk(S.phase, x, y)) { q.x = x; q.y = y; } } } }
  if (n && z.n === 0) { ev(S, 'land', { by: z.src, n, kind: z.kind, x: z.x, y: z.y }); u.st.multi = Math.max(u.st.multi ?? 0, n); }
}

// ---------- 판단: 팀 ----------
const ORDER_T = { back: 6, all: 8, wait: 7, orb: 18, push: 14, hold: 12, peel: 9, hunt: 10, trade: 9, counter: 8 };
export function giveOrder(S, side, k, o = {}) { const t = S.team[side]; t.order = { k, t0: S.t, until: S.t + (o.dur ?? ORDER_T[k] ?? 8), ...o }; if (k === 'all') { t.commit = S.t + 8; } ev(S, 'order', { side, o: k }); }
const orderOf = (S, side) => { const o = S.team[side].order; return o && o.until > S.t ? o : null; };
function commit(S, side, x, y, dur, by) { const t = S.team[side]; if (t.commit < S.t) ev(S, 'engage', { side, x, y, by }); t.commit = Math.max(t.commit, S.t + dur); t.cx = x; t.cy = y; }
function brain(S, side) {
  const t = S.team[side], mine = palsOf(S, side), foes = foesOf(S, side), o = orderOf(S, side), d = dir(side), pw = (l) => l.reduce((a, u) => a + power(u), 0);
  if (S.phase < 2) {
    t.mode = S.orb && S.orb.hp > 0 && o?.k !== 'push' && o?.k !== 'back' && (o?.k === 'orb' || o?.k === 'wait' || pw(mine.filter((u) => hpr(u) > 0.35)) > 0.8 * pw(foes.filter((u) => hpr(u) > 0.35))) ? 'orb' : 'lane';
    // 기습: 가운데 동물이 샛길로 숨어들어 옆길 적 뒤를 노림
    if (t.gank) { const g = S.u[t.gank.i], q = t.gank; if (!up(g) || g.flee || S.t > q.t0 + 13 || S.phase !== q.ph || o?.k === 'back') { if (g) g.sneak = false; t.gank = null; t.gankT = S.t + 11; } else { const e = S.u[q.tg]; if (!up(e)) { g.sneak = false; t.gank = null; t.gankT = S.t + 9; } else if (q.st === 'go' && D(g, e) < 200) { q.st = 'near'; ev(S, 'gankNear', { side, i: g.i, tg: e.i }); } else if (q.st === 'near' && q.hold && q.till && S.t > q.till) { q.hold = false; } else if (q.st === 'near' && !q.hold && D(g, e) < 210) { q.st = 'hit'; g.sneak = false; t.focus = e.i; commit(S, side, e.x, e.y, 6, g.i); } } }
    else if (t.mode === 'lane' && S.t > t.gankT + S.gankAdd && S.t < T.warn2 - 6 && !(S.t > T.warn1 - 7 && S.t < T.fall1 + 3)) {
      const g = mine.filter((u) => u.lane === 'mid' && hpr(u) > 0.55 && !u.flee).sort((a, b) => KIT[b.sp].gank - KIT[a.sp].gank)[0], L = foes.filter((e) => e.lane !== 'mid' && (e.lane !== 'top' || S.phase < 1) && !e.flee && (S.front[e.lane] - 640) * d < 170 && Math.abs(e.y - laneY(e.lane, e.x)) < 40).sort((a, b) => hpr(a) * a.mhp - hpr(b) * b.mhp)[0];
      if (g && L) { t.gank = { i: g.i, tg: L.i, lane: L.lane, t0: S.t, st: 'go', ph: S.phase }; g.sneak = true; ev(S, 'gank', { side, i: g.i, tg: L.i }); } else t.gankT = S.t + 3;
    }
  } else {
    if (t.gank) { S.u[t.gank.i].sneak = false; t.gank = null; }
    const diff = mine.length - foes.length, avg = mine.reduce((a, u) => a + hpr(u), 0) / Math.max(1, mine.length), was = t.mode, tw = tower(S, side, 'mid');
    const inBase = foes.filter((e) => (e.x - (tw ? tw.x + d * 40 : HOME[side].x + d * 90)) * d < 60);
    if (t.surge > S.t && diff >= 1 || (diff >= 2 && avg > 0.3) || (diff >= 1 && avg > 0.6 && foes.length <= 2) || !foes.length) t.mode = 'push'; else if (diff <= -2 || o?.k === 'hold' || (mine.filter((u) => !u.flee).length <= 3 && foes.length >= mine.length)) t.mode = 'def'; else if (inBase.length && diff <= 0) t.mode = 'def'; else t.mode = 'group';
    // 밀다가도 적이 곧 돌아오고 우리가 지쳤으면 빠져서 다음 한타를 준비(끝낼 수 있으면 끝까지)
    if (t.mode === 'push') { const soon = foes.length + S.u.filter((e) => e.side !== side && e.dead > 0 && e.dead < 4.5).length, goalHp = tower(S, 1 - side, 'mid') ? tower(S, 1 - side, 'mid').hp : S.core[1 - side].hp; if (soon >= mine.length - 1 && avg < 0.7 && goalHp > 380) { t.mode = 'group'; t.reset = S.t + 6; } }
    if (t.reset > S.t && t.mode === 'push' && o?.k !== 'push') t.mode = 'group'; if (t.reset > S.t) for (const u of mine) if (hpr(u) < 0.55 && !foes.some((e) => D(u, e) < 260)) u.flee = true;
    if (o?.k === 'push') t.mode = 'push'; if (t.mode !== was) t.group = S.t; if (t.mode === 'def' && inBase.length && mine.length >= foes.length - 1) commit(S, side, inBase[0].x, inBase[0].y, 4, -1);
  }
  // 한 마리로 힘 모으기: 우리 편 여럿이 닿는 가장 물러 보이는 적
  if (t.commit > S.t) { const c = foes.filter((e) => e.seen > 0 || visible(S, side, e)); let b = null, bs = -1e9; for (const e of c) { const n = mine.filter((u) => D(u, e) < Math.max(150, KIT[u.sp].range + 60)).length, s = n * 14 + (1 - hpr(e)) * 70 + (KIT[e.sp].job !== 'tank' ? 24 : 0) + (e.stun > 0.2 ? 20 : 0) - (e.guardT > 0 ? 25 : 0) + (t.focus === e.i ? 12 : 0) + (o?.k === 'hunt' && KIT[e.sp].job !== 'tank' ? 40 : 0) - e.hp / 90; if (s > bs) { bs = s; b = e; } } t.focus = b ? b.i : -1; } else if (!t.gank) t.focus = -1;
}
export function visible(S, side, e) { if (e.hide > 0) return false; if (e.seen > 0) return true; const r = e.sneak ? 120 : 330; for (const u of S.u) if (u.side === side && up(u) && D(u, e) < r) return true; for (const q of S.tw) if (q.side === side && q.hp > 0 && D(q, e) < (e.sneak ? 130 : 260)) return true; return false; }

// ---------- 판단: 한 마리 ----------
const homeXY = (side) => [HOME[side].x - dir(side) * 30, HOME[side].y];
function think(S, u) {
  const K = KIT[u.sp], tm = S.team[u.side], d = dir(u.side), o = orderOf(S, u.side), foesAll = foesOf(S, u.side).filter((e) => visible(S, u.side, e)), pals = palsOf(S, u.side), foes = foesAll.filter((e) => D(u, e) < 400), h = hpr(u);
  const nearF = foes.filter((e) => D(u, e) < 330), nearP = pals.filter((p) => D(u, p) < 330), pm = nearP.reduce((a, p) => a + power(p), 0), pf = nearF.reduce((a, e) => a + power(e), 0), adv = pm / (pm + pf + 1e-6);
  const inCommit = tm.commit > S.t && dist(u.x, u.y, tm.cx, tm.cy) < 460, C = { foes, pals: nearP, adv, all: false, kill: false, engage: false, back: false };
  u.tgt = u.tgt >= 0 && (!up(S.u[u.tgt]) || S.u[u.tgt].hide > 0) ? -1 : u.tgt;
  const atHome = dist(u.x, u.y, ...homeXY(u.side)) < 70;
  // 물러나기: 체력이 바닥이거나, 훈수로 빠지라고 했거나
  const low = K.job === 'tank' ? 0.2 : 0.27; if (!u.flee && nearF.length && h < low && !(inCommit && adv > 0.62)) u.flee = true; if (!u.flee && !nearF.length && h < 0.42 && S.t - u.hurtT > 1.5 && tm.mode !== 'push') u.flee = true;
  if (u.flee && (h > 0.85 || (S.phase === 2 && h > 0.7))) u.flee = false; if (u.flee) { C.back = true; [u.gx, u.gy] = homeXY(u.side); u.mode = 'flee'; if (atHome) u.mode = 'rest'; return C; }
  // 싸울 마음
  const tg = pick(S, u, foes, tm, inCommit, o), kill = tg && nearP.filter((p) => D(p, tg) < KIT[p.sp].range + 130).reduce((a, p) => a + p.atk / KIT[p.sp].gap * 2.6 + (p.scd <= 0 && KIT[p.sp].job !== 'aid' ? p.atk * 1.6 : 0), 0) > tg.hp + (tg.shT > 0 ? tg.sh : 0);
  const danger = S.tw.some((q) => q.side !== u.side && q.hp > 0 && D(q, u) < T.tower.range + 20) && !nearP.some((p) => p !== u && KIT[p.sp].job === 'tank');
  let will = inCommit ? 2 : kill && adv > 0.4 ? 2 : adv > 0.66 && !danger ? 2 : adv < 0.36 ? 0 : 1; if (o?.k === 'back' && (S.phase > 1 || o.lane == null || u.lane === o.lane)) will = 0; if (o?.k === 'wait' && !inCommit) will = Math.min(will, 1); if (tm.gank?.st === 'hit' && tg && u.lane === tm.gank.lane) will = 2; if (danger && will === 2 && !kill && !inCommit) will = 1;
  if (S.phase === 2 && !inCommit && tm.mode !== 'push' && nearP.length < Math.min(3, nearF.length + 1) && !kill && dist(u.x, u.y, ...homeXY(u.side)) > 330) will = 0;   // 한타는 모여서: 혼자 앞에 나와 있으면 물러남
  C.all = will === 2; C.kill = !!kill; C.back = will === 0;
  // 먼저 걸기: 모여 있고 해볼 만할 때 이니시가 문을 엶
  if (!C.all && S.phase >= 1 && (K.role === '이니시' || u.sp === 'frog') && tm.mode !== 'lane' && nearF.length >= 2 && nearP.length >= 3 && adv > 0.44 && u.scd <= 0 && S.t - tm.group > 3 && o?.k !== 'wait' && tm.plan !== 'guard') C.engage = true;
  if (tg && nearF.length) { u.tgt = tg.i; u.mode = will === 2 ? 'fight' : will === 1 ? 'poke' : 'back'; stand(S, u, tg, will, nearF, nearP, tm, o); return C; }
  u.tgt = -1; u.mode = 'go'; [u.gx, u.gy] = goal(S, u, tm, o); return C;
}
function pick(S, u, foes, tm, inCommit, o) {
  const K = KIT[u.sp], div = DIVER(u.sp), c = K.role === '지킴이' || o?.k === 'peel' ? carry(S, u.side) : null; let b = null, bs = -1e9;
  if (u.tauntT > 0 && up(S.u[u.taunt])) return S.u[u.taunt];
  for (const e of foes) { const d = D(u, e), ek = KIT[e.sp]; let s = 100 - d * (div ? 0.14 : RANGED(u.sp) ? 0.3 : 0.26) + (1 - hpr(e)) * 46 + (ek.job !== 'tank' ? (div ? 46 : 12) : 0) + (tm.focus === e.i ? (d < K.range + 150 ? 42 : 10) : 0) + (S.prey[u.sp]?.[e.sp] ? 16 : 0) + (u.tgt === e.i ? 12 : 0) - (e.guardT > 0 ? 18 : 0) - (e.inv > 0 ? 300 : 0); if (c && c !== u) s += Math.max(0, 200 - D(c, e)) * (K.job === 'tank' ? 0.5 : 0.18); if (o?.k === 'hunt' && ek.job !== 'tank') s += 30; if (s > bs) { bs = s; b = e; } }
  void inCommit; return b;
}
/** 싸울 때 설 자리 */
function stand(S, u, tg, will, nearF, nearP, tm, o) {
  const K = KIT[u.sp], d = dir(u.side), r = K.range; let gx = u.x, gy = u.y; const dd = D(u, tg), [ux, uy] = unit(u, tg);
  if (will === 0) { const t = tower(S, u.side, S.phase < 2 ? u.lane : 'mid') ?? tower(S, u.side, 'mid'), [hx, hy] = t ? [t.x - d * 46, t.y + 10] : homeXY(u.side); u.gx = hx; u.gy = hy; return; }
  if (K.job === 'aid') { const c = nearP.filter((p) => p !== u && KIT[p.sp].job !== 'aid').sort((a, b) => D(u, a) - D(u, b))[0]; const close = nearF.find((e) => D(u, e) < 115); if (close) { const [ax, ay] = unit(close, u); [gx, gy] = along(u, ax, ay, 90); } else if (c) { gx = c.x - d * 78; gy = c.y + (u.i % 2 ? 16 : -16); } else [gx, gy] = along(tg, -ux, -uy, r * 0.95); }
  else if (RANGED(u.sp)) { const m = nearF.filter((e) => KIT[e.sp].range < 100 && e.stun <= 0 && D(u, e) < 118).sort((a, b) => D(u, a) - D(u, b))[0]; if (m) { const [ax, ay] = unit(m, u); [gx, gy] = along(u, ax * 0.8 - d * 0.35, ay * 0.8 + (u.i % 2 ? 0.2 : -0.2), 100); } else [gx, gy] = along(tg, -ux, -uy, will === 2 ? r * 0.9 : r * (u.acd < 0.25 ? 0.92 : 1.12)); }
  else if (will === 2) { if (DIVER(u.sp) && nearP.some((p) => KIT[p.sp].job === 'tank') && S.t < tm.commit && tm.commit - S.t > 7.2 && dd > 120) { gx = tg.x - ux * 150; gy = tg.y + (u.i % 2 ? 70 : -70); } else if (dd > r * 0.9) [gx, gy] = along(tg, -ux, -uy, r * 0.7); }
  else { const step = Math.floor((S.t + u.i * 0.73) / 1.5) % 3; [gx, gy] = along(tg, -ux, -uy, step === 0 && u.acd < 0.3 ? r * 0.7 : Math.min(190, r + 88)); }
  if (o?.k === 'peel' && K.job === 'tank') { const c = carry(S, u.side); if (c && D(u, c) > 130) { gx = c.x + d * 40; gy = c.y; } }
  u.gx = gx; u.gy = gy;
}
/** 적이 안 보일 때 갈 곳 */
function goal(S, u, tm, o) {
  const d = dir(u.side), K = KIT[u.sp], back = K.job === 'aid' ? 105 : RANGED(u.sp) ? 80 : 20, off = ((u.i % 5) - 2) * 15;
  if (o?.k === 'counter' && S.phase < 2 && u.i === o.i && o.tg != null && up(S.u[o.tg])) { const p = S.u[o.tg]; return [p.x - d * 40, p.y]; }
  if (o?.k === 'trade' && S.phase < 2 && u.lane !== o.lane) { const e = tower(S, 1 - u.side, u.lane); if (e) return [e.x - d * Math.min(K.range * 0.8, 120), e.y + off * 0.6]; }
  if (tm.gank?.i === u.i && S.phase < 2) { const e = S.u[tm.gank.tg]; return tm.gank.hold ? [e.x + d * 150, laneY(e.lane, e.x + d * 150)] : [e.x + d * 30, e.y]; }
  if (tm.mode === 'orb' && S.orb?.hp > 0) { if (o?.k === 'wait') return [640 - d * 190, 436 + off]; return [640 - d * (60 + back * 0.8), 436 + off * 1.3]; }
  if (S.phase < 2) { const l = u.lane, e = tower(S, 1 - u.side, l), f = S.front[l], x = e && (e.x - f) * d < 70 ? e.x - d * Math.min(K.range * 0.8, 120) : f - d * (40 + back * 0.7); return [x, laneY(l, x) + (l === 'mid' ? off : off * 0.5)]; }
  if (tm.mode === 'push') { const e = tower(S, 1 - u.side, 'mid') ?? S.core[1 - u.side]; return [e.x - d * Math.min(K.range * 0.8, 130), e.y + off * 1.6]; }
  if (tm.mode === 'def') { const t = tower(S, u.side, 'mid'); return t ? [t.x - d * (30 + back * 0.5), t.y + off * 1.5] : [HOME[u.side].x + d * (40 - back * 0.5), 430 + off * 2]; }
  const all = palsOf(S, u.side).filter((p) => !p.flee), here = all.filter((p) => dist(p.x, p.y, 640 - d * 170, 436) < 210).length, wait = here < Math.min(4, all.length); return [640 - d * ((wait ? 215 : 150) + back * 0.6), 436 + off * 1.8];
}

// ---------- 한 칸 ----------
function moveTo(S, u, gx, gy, v) {
  const K = KIT[u.sp], fly = !!K.fly; let tx = gx, ty = gy;
  if (!fly) { if (u.pT <= 0 || u.px == null) { if (!walk(S.phase, gx, gy)) [gx, gy] = snap(S.phase, gx, gy); [u.px, u.py] = route(S.phase, u.x, u.y, gx, gy); u.pT = 0.3; } tx = u.px; ty = u.py; }
  const dx = tx - u.x, dy = (ty - u.y) * YS, d = Math.sqrt(dx * dx + dy * dy), s = v * T.dt; if (d < 3) { u.pT = 0; u.mv = 0; return; }
  const k = Math.min(1, s / d), nx = u.x + dx * k, ny = u.y + (ty - u.y) * k; u.mv = v; if (Math.abs(dx) > 6) u.f = dx > 0 ? 1 : -1;
  if (fly || walk(S.phase, nx, ny)) { u.x = nx; u.y = ny; } else if (walk(S.phase, nx, u.y)) u.x = nx; else if (walk(S.phase, u.x, ny)) u.y = ny; else u.pT = 0;
}
function actStep(S, u) {
  const a = u.act, dt = T.dt; a.t += dt;
  if (a.k === 'atk') { const q = S.u[a.tg]; if (!a.done && a.t >= a.hit) { a.done = true; if (a.st) strike(S, u, a.st); else if (up(q)) { if (RANGED(u.sp)) { S.shots.push({ k: 'home', x: u.x, y: u.y, tg: q.i, v: 470, dmg: u.atk, src: u.i, side: u.side }); ev(S, 'bolt', { by: u.i, i: q.i }); } else if (D(u, q) < KIT[u.sp].range + 40) hurt(S, u, q, u.atk); } } if (a.t >= a.dur) u.act = null; return; }
  if (a.k === 'cast') { if (a.t >= a.dur) { const def = (a.ult ? ULT : SKILL)[a.sp ?? u.sp], q = S.u[a.tg]; u.act = null; ev(S, 'fire', { i: u.i, ult: a.ult ? 1 : 0, sp: a.sp ?? u.sp, tg: a.tg, x: a.x, y: a.y }); const n0 = S.zones.length; def.fire(S, u, up(q) ? q : { x: a.x, y: a.y, i: a.tg, sp: q.sp }); if (a.ult) for (let i = n0; i < S.zones.length; i++) S.zones[i].ult = 1; } return; }
  if (a.k === 'blink') { const q = S.u[a.tg]; if (!up(q)) { u.act = null; u.inv = 0; return; } const n = Math.floor(a.t / 0.24); if (n > a.n && a.n < 5) { a.n = n; const s = n % 2 ? 1 : -1; u.x = q.x + s * 40; u.y = q.y; u.f = -s; if (!KIT[u.sp].fly) [u.x, u.y] = snap(S.phase, u.x, u.y); hurt(S, u, q, u.atk * 1.05, { sk: 2 }); ev(S, 'slash', { i: u.i, tg: q.i, n }); } if (a.t >= a.dur) { u.act = null; u.inv = 0; } return; }
  const k = Math.min(1, a.t / a.dur); u.x = a.x0 + (a.x1 - a.x0) * k; u.y = a.y0 + (a.y1 - a.y0) * k;
  if (a.k === 'dash') { const end = k >= 1; if (a.then) THEN[a.then](S, u, a, end); if ((end || a.t >= a.dur) && u.act === a) u.act = null; if (u.act === null && !KIT[u.sp].fly && !walk(S.phase, u.x, u.y)) [u.x, u.y] = snap(S.phase, u.x, u.y); return; }
  if (a.k === 'fly' && k >= 1) { u.act = null; if (!KIT[u.sp].fly && !walk(S.phase, u.x, u.y)) { const [x, y] = snap(S.phase, u.x, u.y); if (dist(x, y, u.x, u.y) > 26) fall(S, u, a.by); else { u.x = x; u.y = y; } } }
}
const strike = (S, u, q) => { const t = q.core ? S.core[q.side] : q.orb ? S.orb : S.tw.find((w) => w.side === q.side && w.lane === q.lane); if (!t || t.hp <= 0) return; const n = u.atk * (q.orb ? 1.25 : u.sp === 'ant' ? 1.5 : 1.05) * heatOf(S) * (S.t > T.heat ? 1.3 : 1) * (S.team[u.side].surge > S.t ? 2.7 : 1) * (orderOf(S, u.side)?.k === 'trade' ? 1.5 : 1); t.hp -= n; if (q.orb) t.by[u.side] = (t.by[u.side] ?? 0) + n; work(S, u, 'deal', n * 0.3); u.seen = 1; ev(S, 'chip', { by: u.i, x: t.x, y: t.y, n, r: RANGED(u.sp) }); if (t.hp <= 0) { t.hp = 0; if (q.orb) orbDown(S, u.side); else if (q.core) S.over = { win: u.side, how: 'core' }; else { S.team[u.side].tow++; ev(S, 'tower', { side: q.side, lane: q.lane, by: u.i, x: t.x, y: t.y }); for (const p of palsOf(S, u.side)) addXp(S, p, 90); } } };
function orbDown(S, side) { S.team[side].moon = S.t + 45; ev(S, 'orbDown', { side }); S.orb.hp = 0; S.fightEnd = { t: S.t, win: side, orb: true }; for (const p of palsOf(S, side)) addXp(S, p, 120); }
/** 때릴 건물 */
function mark(S, u) {
  const o = 1 - u.side, r = KIT[u.sp].range + 26; if (S.orb?.hp > 0 && S.team[u.side].mode === 'orb' && orderOf(S, u.side)?.k !== 'wait' && D(u, S.orb) < r + 20) return { orb: 1, x: S.orb.x };
  for (const w of S.tw) if (w.side === o && w.hp > 0 && (S.phase < 2 ? w.lane !== 'top' || S.phase < 1 : w.lane === 'mid') && D(u, w) < r + 10) return { side: o, lane: w.lane, x: w.x };
  if (!tower(S, o, 'mid') && D(u, S.core[o]) < r + 34) return { side: o, core: 1, x: S.core[o].x }; return null;
}
function unitStep(S, u) {
  const dt = T.dt, K = KIT[u.sp];
  if (u.dead > 0) { u.dead -= dt; if (u.dead <= 0) { u.dead = 0; if (u.guest) goHome(S, u); const [x, y] = homeXY(u.side); Object.assign(u, { x, y, hp: u.mhp, act: null, stun: 0, root: 0, slowT: 0, dotT: 0, shT: 0, tauntT: 0, flee: false, inv: 0, hide: 0, seen: 0, px: null }); ev(S, 'back', { i: u.i }); } return; }
  if (u.gone > 0) { u.gone -= dt; if (u.gone <= 0) { u.gone = 0; ev(S, 'back', { i: u.i }); } return; }
  for (const k of ['acd', 'scd', 'hop', 'stun', 'root', 'slowT', 'tauntT', 'shT', 'powT', 'hasT', 'guardT', 'inv', 'hide', 'ten', 'seen', 'pT', 'dT']) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt * ((k === 'acd' || k === 'scd') && u.hasT > 0 ? 1 + u.has : 1));
  if (u.lv >= 6 && u.ult < 1) { u.ult = Math.min(1, u.ult + dt / 34); if (u.ult >= 1) ev(S, 'ultReady', { i: u.i }); }
  if (u.dotT > 0) { u.dotT -= dt; u.dotAcc = (u.dotAcc ?? 0) + dt; if (u.dotAcc >= 0.5) { u.dotAcc = 0; hurt(S, S.u[u.dotBy], u, u.dotV * 0.5, { sk: 3 }); } }
  addXp(S, u, T.xp.base * dt); const home = dist(u.x, u.y, ...homeXY(u.side)) < 125; if (home && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * 0.19 * dt); else if (S.t - u.hurtT > 5) u.hp = Math.min(u.mhp, u.hp + u.mhp * 0.008 * dt);
  if (u.hp <= 0) return; u.mv = 0;
  if (u.act?.k === 'fly') { actStep(S, u); return; } if (u.stun > 0) return; if (u.act) { actStep(S, u); return; }
  if ((S.tick + u.i) % 5 === 0 || !u.C) u.C = think(S, u); const C = u.C, tg = u.tgt >= 0 ? S.u[u.tgt] : null;
  // 필살기 → 기술 → 기본 공격 → 걷기
  if (u.lv >= 6 && u.ult >= 1 && (S.tick + u.i) % 4 === 0) { const q = wantUlt(S, u, C); if (q) { u.act = { k: 'cast', ult: 1, tg: q.i, x: q.x, y: q.y, t: 0, dur: ULT[u.sp].wind }; u.ult = 0; u.f = q.x >= u.x ? 1 : -1; S.team[u.side].ultT = S.t; ev(S, 'cast', { i: u.i, ult: 1, tg: q.i, dur: ULT[u.sp].wind }); if (q.side !== u.side) commit(S, u.side, q.x, q.y, 7, u.i); return; } }
  if (u.scd <= 0 && (S.tick + u.i) % 3 === 0 && C.foes.length) { const L = { ...C, foes: C.foes.filter((e) => up(e) && e.hide <= 0 && e.inv <= 0), pals: C.pals.filter(up) }, sk = u.mix && u.mix.turn ? u.mix.with : u.sp, q = !C.back || K.job === 'aid' || u.sp === 'bighorn' || u.sp === 'dog' ? SKILL[sk].can(S, u, L) : null; if (q) { u.act = { k: 'cast', sp: sk, tg: q.i, x: q.x, y: q.y, t: 0, dur: SKILL[sk].wind }; u.scd = K.skill.cd * (u.mix ? 0.6 : 1); if (u.mix) u.mix.turn = !u.mix.turn; if (q !== u) u.f = q.x >= u.x ? 1 : -1; ev(S, 'cast', { i: u.i, ult: 0, tg: q.i, dur: SKILL[sk].wind }); if (C.engage && q.side !== u.side) { ev(S, 'init', { i: u.i, tg: q.i }); commit(S, u.side, q.x, q.y, 8, u.i); } return; } }
  const canHit = u.acd <= 0 && u.mode !== 'flee' && u.mode !== 'rest'; if (canHit && tg && up(tg) && tg.hide <= 0 && tg.inv <= 0 && D(u, tg) <= K.range + 8 && !(C.back && K.range < 120)) { u.act = { k: 'atk', tg: tg.i, t: 0, hit: 0.2, dur: 0.38 }; u.acd = K.gap; u.f = tg.x >= u.x ? 1 : -1; ev(S, 'atk', { i: u.i, tg: tg.i }); return; }
  if (canHit && !(tg && D(u, tg) < 260)) { const m = mark(S, u); if (m) { u.act = { k: 'atk', tg: 0, st: m, t: 0, hit: 0.2, dur: 0.38 }; u.acd = K.gap; u.f = m.x >= u.x ? 1 : -1; ev(S, 'atk', { i: u.i, tg: -1, x: m.x }); return; } }
  if (u.root > 0 || u.mode === 'rest') return; moveTo(S, u, u.gx, u.gy, K.spd * 1.12 * (u.hasT > 0 ? 1 + u.has : 1) * (u.slowT > 0 ? 1 - u.slow : 1) * (u.mode === 'go' || u.mode === 'flee' ? 1.14 : 1));
}
/** 필살기를 지금 쓸까 */
function wantUlt(S, u, C) {
  const U = ULT[u.sp], o = orderOf(S, u.side), foes = foesOf(S, u.side).filter((e) => visible(S, u.side, e) && D(u, e) < U.r); if (!foes.length || (C.back && !U.help)) return null; const big = S.phase >= 2, all = foesOf(S, u.side).length; if (o?.k === 'wait' && S.t - o.t0 < 5) return null;
  const chain = S.team[u.side].ultT != null && S.t - S.team[u.side].ultT < 1.8, need = o?.k === 'all' || chain ? 1 : Math.min(U.n + (big && all >= 4 && !U.help ? 1 : 0), Math.max(1, all));
  if (U.help) { const p = near(palsOf(S, u.side), u.x, u.y, 300), hurtN = p.filter((q) => S.t - q.hurtT < 1.2).length; if (!(hurtN >= 2 && (p.some((q) => hpr(q) < 0.55) || foes.length >= need))) return null; return u.sp === 'rabbit' ? bestSpot(foes, 125)[0] : foes[0]; }
  if (u.sp === 'wolf') { const q = foes.filter((e) => KIT[e.sp].job !== 'tank').sort((a, b) => a.hp - b.hp)[0]; return q && (C.all || q.hp < u.atk * 5.5) ? q : null; }
  if (['bear', 'dog', 'ant', 'tiger'].includes(u.sp)) return near(foes, u.x, u.y, U.r).length >= Math.min(need, u.sp === 'tiger' ? 2 : need) && (C.all || C.engage || u.sp !== 'tiger') ? foes.sort((a, b) => D(u, a) - D(u, b))[0] : null;
  if (u.sp === 'grasshopper') return C.all && C.pals.length >= 3 ? foes[0] : null; const [q, n] = bestSpot(foes, u.sp === 'eagle' ? 400 : 130); return n >= need && (C.all || C.adv > 0.42) ? q : null;
}
function shotStep(S, s) {
  const dt = T.dt; if (s.k !== 'line') { const q = S.u[s.tg]; if (!up(q)) return false; const [ux, uy, d] = unit(s, q); if (d <= s.v * dt + 10) { if (s.k === 'gift') heal(S, S.u[s.src], q, s.heal); else if (q.inv <= 0) hurt(S, S.u[s.src], q, s.dmg); return false; } [s.x, s.y] = along(s, ux, uy, s.v * dt); return true; }
  [s.x, s.y] = along(s, s.ux, s.uy, s.v * dt); s.left -= s.v * dt; const u = S.u[s.src];
  for (const q of foesOf(S, s.side)) { if (s.hit.includes(q.i) || q.inv > 0 || D(s, q) > s.r + 16) continue; s.hit.push(q.i); hurt(S, u, q, s.dmg * (s.pierce && s.hit.length > 1 ? 0.7 : 1), { sk: 1 }); if (s.on === 'hook') { const [ax, ay] = unit(u, q), [x, y] = along(u, ax, ay, 46); q.act = { k: 'fly', x0: q.x, y0: q.y, x1: x, y1: y, t: 0, dur: 0.36, by: u.i }; stun(S, u, q, 0.9, 'hook'); ev(S, 'hook', { i: q.i, by: u.i, x, y }); if (S.phase >= 1 || palsOf(S, u.side).filter((p) => D(p, u) < 260).length >= 2) commit(S, u.side, x, y, 6, u.i); return false; } if (!s.pierce) return false; }
  return s.left > 0;
}
function deaths(S) {
  for (const u of S.u) if (u.hp <= 0 && !(u.dead > 0)) {
    u.hp = 0; const L = Object.entries(u.by).filter(([, t]) => S.t - t < 9).sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => +i), by = L[0] ?? -1, as = L.slice(1); u.dead = T.respawn[0] + S.t * T.respawn[1]; u.act = null; u.flee = false; u.by = {}; u.st.d++; u.sneak = false; u.tgt = -1;
    if (by >= 0) { S.u[by].st.k++; S.team[S.u[by].side].kills++; addXp(S, S.u[by], 110); } for (const a of as) { S.u[a].st.a++; addXp(S, S.u[a], 80); }
    S.lastKill = S.t; ev(S, 'kill', { i: u.i, by, as });
    const n = S.u.filter((q) => q.side === u.side && !up(q)).length; if (n >= 5) ev(S, 'ace', { side: 1 - u.side });
  }
}
/** 싸움 하나가 시작되고 끝난 때(고기·훈수·중계가 씀). 한타를 이기면 '기세'(회복·빠르기·건물 피해)를 타고 밀고 들어감 */
function fightWatch(S) {
  const hot = S.u.filter((u) => up(u) && S.t - u.hurtT < 1.6 && u.hurtBy !== -2), sides = [0, 1].map((s) => hot.filter((u) => u.side === s).length), n = sides[0] + sides[1];
  if (!S.fight && ((n >= 4 && sides[0] && sides[1]) || S.team.some((t) => t.commit > S.t))) { const c = hot.length ? hot : S.u.filter(up); S.fight = { t0: S.t, last: S.t, k0: S.team.map((t) => t.kills), big: S.phase >= 2, x: c.reduce((a, u) => a + u.x, 0) / c.length, y: c.reduce((a, u) => a + u.y, 0) / c.length }; ev(S, 'fight', { big: S.fight.big, x: S.fight.x, y: S.fight.y }); }
  if (S.fight) { if (n >= 2 && sides[0] && sides[1]) { S.fight.last = S.t; S.fight.x += (hot.reduce((a, u) => a + u.x, 0) / n - S.fight.x) * 0.1; S.fight.y += (hot.reduce((a, u) => a + u.y, 0) / n - S.fight.y) * 0.1; } else if (S.t - S.fight.last > 2.2) { const k = S.team.map((t, s) => t.kills - S.fight.k0[s]), win = k[0] === k[1] ? -1 : k[0] > k[1] ? 0 : 1; ev(S, 'fightEnd', { k, win, dur: S.fight.last - S.fight.t0, big: S.fight.big }); S.fightEnd = { t: S.t, win, k, big: S.fight.big }; if (win >= 0 && S.phase >= 2 && palsOf(S, win).length - foesOf(S, win).length >= 1) { S.team[win].surge = S.t + 14; for (const p of palsOf(S, win)) { p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.16); p.has = 0.22; p.hasT = Math.max(p.hasT, 8); p.flee = false; } ev(S, 'surge', { side: win }); } S.fight = null; for (const t of S.team) t.commit = Math.min(t.commit, S.t + 1); } }
}
function phases(S) {
  const say = (k, at, o) => { if (S.t >= at && !S['did_' + k]) { S['did_' + k] = 1; ev(S, k, o); return true; } return false; };
  say('warn', T.warn1, { lane: 'top' }); say('warn2', T.warn2, { lane: 'bot' });
  if (S.t >= T.warn1 && S.phase === 0) for (const u of S.u) if (u.lane === 'top') u.lane = 'mid';
  if (S.t >= T.warn2 && S.phase === 1) for (const u of S.u) if (u.lane === 'bot') u.lane = 'mid';
  for (const [at, ph, lane] of [[T.fall1, 1, 'top'], [T.fall2, 2, 'bot']]) if (S.t >= at && S.phase === ph - 1) {
    S.phase = ph; ev(S, 'collapse', { lane }); for (const w of S.tw) if (w.lane === lane) w.hp = 0; for (const u of S.u) { u.px = null; if (up(u) && !KIT[u.sp].fly && u.act?.k !== 'fly' && !walk(ph, u.x, u.y)) { const [x, y] = snap(ph, u.x, u.y); if (dist(x, y, u.x, u.y) > 34) fall(S, u, -1); else { u.x = x; u.y = y; } } }
    for (const t of S.team) { t.group = S.t; t.commit = 0; if (t.gank) { S.u[t.gank.i].sneak = false; t.gank = null; } }
  }
  if (S.t >= T.orb && !S.orb) { S.orb = { x: 640, y: 420, hp: 3000, mhp: 3000, cd: 1, by: {} }; ev(S, 'orb', {}); }
  if (S.orb && S.orb.hp > 0) { S.orb.cd -= T.dt; if (S.orb.cd <= 0) { const q = S.u.filter((u) => up(u) && D(u, S.orb) < 125); if (q.length) { S.orb.cd = 1.3; ev(S, 'orbHit', {}); for (const u of q) hurt(S, null, u, 42); } } if (S.phase >= 2) { S.orb.hp = 0; ev(S, 'orbGone', {}); } }
  say('heat', T.heat, {});
  if (!S.over && S.t >= T.end) S.over = { win: S.core[0].hp / S.core[0].mhp + S.team[0].kills * 0.001 >= S.core[1].hp / S.core[1].mhp + S.team[1].kills * 0.001 ? 0 : 1, how: 'time' };
}
function towers(S) {
  for (const w of [...S.tw, ...S.core.map((c) => ({ ...c, core: true }))]) { if (w.hp <= 0) continue; const o = w.core ? S.core[w.side] : w; o.cd = (o.cd ?? 0) - T.dt; if (o.cd > 0) continue; const L = foesOf(S, w.side).filter((e) => D(w, e) < T.tower.range && e.hide <= 0); if (!L.length) { o.hot = 0; continue; } const q = L.find((e) => e.i === o.tg) ?? L.sort((a, b) => D(w, a) - D(w, b))[0]; o.hot = q.i === o.tg ? Math.min(3, (o.hot ?? 0) + 1) : 0; o.tg = q.i; o.cd = T.tower.gap; ev(S, 'zap', { x: w.x, y: w.y, i: q.i, core: !!w.core, side: w.side }); hurt(S, null, q, T.tower.atk * (w.core ? 0.7 : 1) * (1 + 0.25 * o.hot)); }
}
function fronts(S) { for (const l of LANE) { if ((l === 'top' && S.phase > 0) || (l === 'bot' && S.phase > 1)) continue; const p = [0, 1].map((s) => palsOf(S, s).filter((u) => u.lane === l && !u.flee && !u.sneak && Math.abs(u.y - laneY(l, u.x)) < 46).reduce((a, u) => a + power(u), 0)); const v = p[0] || p[1] ? 26 * (p[0] - p[1]) / (p[0] + p[1]) : 0; S.front[l] = Math.max(TOWER_X[0] + 20, Math.min(TOWER_X[1] - 20, S.front[l] + v * 0.5)); } }
/** 한 칸(0.05초). 물음(S.ask)이 있거나 끝났으면 멈춤 */
export function step(S) {
  if (S.over || S.ask) return false; S.t = Math.round((S.t + T.dt) * 100) / 100; S.tick++; phases(S);
  if (S.tick % 10 === 0) { brain(S, 0); brain(S, 1); fronts(S); }
  const L = S.tick % 2 ? S.u : [...S.u].reverse(); for (const u of L) unitStep(S, u);
  S.shots = S.shots.filter((s) => shotStep(S, s)); for (const z of S.zones) { z.t += T.dt; if (z.t < z.delay) continue; if (z.dur <= 0) { if (!z.n) { zoneTick(S, z); z.n = 1; z.off = 1; } } else { if (z.dmg || z.aid) while (z.n * z.every <= z.t - z.delay && z.n * z.every < z.dur) { zoneTick(S, z); z.n++; } if (z.t - z.delay >= z.dur) { z.off = 1; if (z.stunEnd) for (const q of foesOf(S, z.side)) if (inZone(z, q)) stun(S, S.u[z.src], q, z.stunEnd, 'fear'); } } } S.zones = S.zones.filter((z) => !z.off);
  towers(S);
  // 겹치지 않게 살짝 밀어냄
  for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const a = S.u[i], b = S.u[j]; if (!up(a) || !up(b) || a.act?.k === 'fly' || b.act?.k === 'fly' || a.act?.k === 'dash' || b.act?.k === 'dash') continue; const dx = b.x - a.x, dy = (b.y - a.y) * YS, d = Math.sqrt(dx * dx + dy * dy); if (d >= 34) continue; const k = (34 - d) * 0.22, nx = d > 0.5 ? dx / d : 0, ny = d > 0.5 ? dy / d : (i + j) % 2 ? 1 : -1; for (const [q, s] of [[a, -1], [b, 1]]) { const x = q.x + nx * k * s, y = q.y + ny * k * s / YS; if (KIT[q.sp].fly || walk(S.phase, x, y)) { q.x = x; q.y = y; } } }
  deaths(S); fightWatch(S); if (S.over) ev(S, 'end', S.over); return true;
}
/** 둘을 합쳐 키메라로(한 판에 한 번): 더 약한 쪽이 사라지고 센 쪽이 두 동물의 기술을 번갈아 씀 */
export function mergeUnits(S, side, a, b, id) {
  const t = S.team[side], [u, v] = power(S.u[a]) >= power(S.u[b]) ? [S.u[a], S.u[b]] : [S.u[b], S.u[a]]; if (t.used) return false; t.used = true; t.joker = null;
  v.hp = 0; v.dead = 1e6; v.act = null; v.gonefor = u.i; u.mix = { id, with: v.sp }; const s = stat(u); u.mhp = s.hp; u.hp = Math.min(u.mhp, u.hp + v.mhp * 0.6 + u.mhp * 0.25); u.atk = s.atk; u.lv = 6; u.ult = 1; u.act = null; u.stun = 0; ev(S, 'merge', { i: u.i, with: v.i, id }); return true;
}
/** 동행 부르기(한 판에 한 번, 합체와 하나만): 쓰러진 친구 자리에 도감에서 데려온 영물·키메라가 바로 들어옴. 쓰러지면 원래 동물이 돌아옴 */
export function callJoker(S, side, i) {
  const t = S.team[side], J = t.joker, u = S.u[i]; if (!J || t.used || !u || u.side !== side || !(u.dead > 0) || u.dead > 1e5) return false; t.used = true; t.joker = null;
  u.guest = { was: u.sp, lv: u.lv, k: 0.78 + 0.015 * (J.grade ?? 1), kind: J.kind, id: J.id }; u.sp = J.sp; u.mix = J.kind === 'chimera' ? { id: J.id, with: J.with, k: 1.12 } : null; u.lv = 6; const s = stat(u), h = HOME[side];
  Object.assign(u, { mhp: s.hp, hp: s.hp, atk: s.atk, ult: 1, dead: 0, x: h.x + dir(side) * 30, y: h.y, act: null, stun: 0, root: 0, slowT: 0, dotT: 0, shT: 0, tauntT: 0, flee: false, inv: 1, hide: 0, seen: 0, px: null, scd: 1, has: 0.35, hasT: 6 }); ev(S, 'joker', { i: u.i, side, kind: J.kind, id: J.id }); return true;
}
function goHome(S, u) { u.sp = u.guest.was; u.lv = u.guest.lv; u.guest = null; u.mix = null; const s = stat(u); u.mhp = s.hp; u.atk = s.atk; ev(S, 'bye', { i: u.i }); }
const duo = (u) => !!u.mix && !u.guest;   // 합체한 둘은 두 몫
/** 지금 이길 확률(왼쪽). 260판을 돌려 어느 때 무엇이 승부를 가르는지 맞춘 값(다시 맞출 때 docs/game.md 「덱 대결 한 판」) */
export function winProb(S) {
  if (S.over) return S.over.win === 0 ? 1 : 0;
  const f = [0, 1].map((s) => { const L = S.u.filter((u) => u.side === s && !(u.dead > 1e5)), al = L.filter(up), tw = S.tw.find((w) => w.side === s && w.lane === 'mid'); return { a: al.reduce((a, u) => a + (0.35 + 0.65 * hpr(u)) * (duo(u) ? 2.1 : u.guest ? 1.15 : 1), 0), n: al.length + (al.some(duo) ? 1 : 0), lv: L.reduce((a, u) => a + u.lv * (duo(u) ? 2 : 1), 0), tw: Math.max(0, tw.hp / tw.mhp), core: S.core[s].hp / S.core[s].mhp, moon: S.team[s].moon > S.t ? 1 : 0, ult: al.reduce((a, u) => a + (u.lv >= 6 ? u.ult : 0), 0) }; });
  const [A, B] = f, W = S.t < 45 ? [0.13, 0.03, 0.6, 0, 0, 0] : S.t < 87 ? [0.13, 0.06, 1.5, 0, 0.4, 0] : S.t < 130 ? [0.16, 0.12, 0.7, 0.3, 0.45, 0.7] : [0.3, 0.19, 0.7, 0.6, 0.4, 0.9];
  const fin = (x, y, s) => Math.max(0, x.n - y.n - 1) / 3 * ((y.tw > 0 ? 0.4 : 1.6) + (S.team[s].surge > S.t ? 0.6 : 0)), z = W[0] * (A.a - B.a) + W[1] * (A.lv - B.lv) + W[2] * (A.tw - B.tw) + W[3] * (A.core - B.core) + W[4] * (A.moon - B.moon) + W[5] * (fin(A, B, 0) - fin(B, A, 1)) + 0.08 * (A.ult - B.ult);
  return 1 / (1 + Math.exp(-z));
}
