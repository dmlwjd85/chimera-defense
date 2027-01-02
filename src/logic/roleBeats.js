import { activeJobs, aftercare, coverArea, groupCast, tickProfessions } from './professions.js';
// 역할 박자(2026-12-29 사용자 "와우 공격대같은 느낌 … 각자 역할을 못하면 전멸로 이어지는 거지 … 체력들이 왔다갔다 하면서 보는 맛이 있게 응원할 맛이 있게").
//  적 우두머리가 세 가지 큰 공격을 돌아가며 예고함. 하나가 끝나야 다음이 옴. 하나마다 맡은 역할이 있고, 맡을 친구가 없으면 크게 다침
//  ① 내려찍기 smash = 탱커: 뒤 친구를 노린 큰 한 방을 앞에서 받아 냄 → 적이 휘청(딜러의 틈). 없으면 뒤 친구가 그대로 맞고 기절
//  ② 휩쓸기 wave = 응원: 모두 한꺼번에 닳고 상처가 남음 → 다 함께 회복이 상처까지 지움(탱커가 다음을 버팀). 없으면 상처로 계속 닳음
//  ③ 힘 모으기 charge = 딜러: 시간 안에 정해진 만큼 때리면 끊기고 적이 멈춤(응원의 틈). 못 끊으면 모두 큰 피해 + 적이 사나워짐
//  + 구원 rescue: 위태로운 친구를 응원이 크게 살림. 플레이어도 번쩍이는 친구를 눌러 거듦(roleTap)
// 큰 공격의 세기는 '맞는 친구 최대 체력의 몇 배'(다 자란 팀에서도 막대가 똑같이 출렁이게) × 적과 우리의 힘 차이 조금 × 앞 교전은 약하게.
// 숫자만 다룸(Phaser 없음). 값은 RB, 바꾸려면 config.gauntlet.roleBeats. 그림 src/scenes/roleActs.js · 재기 tools/role-sim.mjs · 시험 tests/roleBeats.test.js
export const RB = {
  on: false, stages: [],          // stages에 든 스테이지에서만(비면 모두)
  first: 2.5, firstBoss: 5, every: 3.5, short: 2.2, order: ['smash', 'wave', 'charge'], from: { smash: 1, wave: 2, charge: 3 },          // 첫 박자(보스전은 보스의 첫 예고 뒤에) · 박자 사이 · 우두머리를 잡아 끊었을 때 · 몇 번째 교전부터(0부터)
  power: { ref: 0.12, pow: 0.35, lo: 0.8, hi: 1.2, start: 0.25, full: 7, bend: 1.5, by: { 'forest-2': 0.85, 'forest-3': 0.9, 'stage-5': 0.75, 'stage-6': 0.85, 'stage-7': 0.9, 'stage-8': 0.88, 'stage-9': 0.88 } },          // 적 공격 ÷ 우리 평균 체력이 ref면 1배 · 첫 교전 start배에서 full번째 교전에 1배(bend = 천천히 오르다 뒤에서 가파르게. 처음엔 세 역할을 다 갖추기 어려움) · by = 스테이지마다 곱하는 배수
  smash: { warn: 1.9, tank: 0.62, soft: 1.05, splash: 0.42, stun: 1.2, reel: 1, open: 30, openDur: 3, brace: 0.4 },          // splash = 막을 탱커가 없을 때 나머지 친구까지 쓸고 지나가는 몫 · brace = 눌러 준 탱커가 받는 몫
  wave: { warn: 1.9, hit: 0.4, wound: 0.95, dur: 8, hold: [0.3, 0.07] },
  charge: { time: 5.8, need: 0.064, hit: 0.75, rage: 160, mend: 12, stun: 3, bossStun: 1.5, weak: 35, by: { skirm: 1, ranged: 1, support: 0.35, bruiser: 0.35 }, aim: 1.3, hold: [0.6, 0.07] },          // need = 적 전체 체력의 몇 배 · by = 끊는 힘(딜러의 일). hold [a, b] = 체력이 a배를 넘던 친구는 한 번에 안 쓰러지고 b배로 간신히 버팀(구해 줄 틈) · mend = 못 끊으면 적이 되찾는 체력 %
  group: { delay: 0.8, heal: 30, more: 0.45, wait: 3, tap: 1.25 },          // more = 응원이 하나 더 있을 때마다
  rescue: { at: 0.42, heal: 40, cd: 4.5, shield: 1.6 },
  cheer: { uses: 2, at: 0.4, heal: 45 },          // 위태로운 친구를 눌러 살리기
  chip: 1.6, chipBy: { 'forest-2': 1.2, 'forest-3': 1.3, 'stage-5': 0.8, 'stage-7': 1.4, 'stage-8': 1.4 }, song: 3,          // 박자 사이에도 막대가 오르내리게: 적의 보통 공격 배수(chipBy = 스테이지마다) · 응원의 보통 회복 배수
  rest: 0.7,          // 이기면 다음 교전 전에 여기까지 채움
};
const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b ?? {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] ?? {}, v) : v; return o; };
let from = null, made = null;
export function roleCfg(data) { const c = data?.config?.gauntlet?.roleBeats ?? null; if (made && from === c) return made; from = c; return (made = c ? merge(RB, c) : RB); }

const up = (x) => !!x && x.hp > 0 && !x.down && !x.resting && !(x.awayLeft > 0), awake = (x) => up(x) && !(x.stunLeft > 0), life = (x) => x.hp / Math.max(1, x.maxHp ?? 1);
/** 이 교전에서 쓰나: 덱 대결(양쪽이 같은 규칙이어야 함)과 무제한·일일 도전은 예전 그대로. 처음 배우는 판(따라 하기)에도 안 나옴 */
export const rolesOn = (s, data) => { const B = roleCfg(data); return B.on && !s.duel && !s.endless && !s.daily && !s.tutorial && (!B.stages.length || B.stages.includes(s.stage?.id)); };
/** 이긴 뒤 채울 최소 체력 비율(안 쓰는 판은 0) */
/** 박자 사이의 보통 공격·보통 회복 배수(안 쓰는 판은 1) */
const ramp = (s, B, a) => a + (1 - a) * Math.min(1, s.enc / B.power.full) ** B.power.bend;          // 첫 교전 a배에서 full번째 교전에 1배로
export const chipOf = (s, data) => { if (!s.rb) return 1; const B = roleCfg(data), c = B.chipBy[s.stage?.id] ?? B.chip; return 1 + (c - 1) * ramp(s, B, 0); }, songOf = (s, data) => (s.rb ? roleCfg(data).song : 1);
export const restTo = (s, data) => (rolesOn(s, data) ? roleCfg(data).rest : 0);

export function beginRoles(s, data) {
  if (!rolesOn(s, data)) { s.rb = null; return; }
  s.rb = { next: s.plan?.[s.enc]?.boss ? roleCfg(data).firstBoss : roleCfg(data).first, i: 0, cast: null, group: null, wound: null, cheer: 0, n: {} };
  for (const u of [...s.field, ...(s.bench ?? [])]) if (u) u.rescueAt = -99;
}
const count = (b, k) => { b.n[k] = (b.n[k] ?? 0) + 1; };

/** 이번 큰 공격의 세기(1 = 표에 적힌 만큼) */
function force(s, B, us, es) {
  const P = B.power, atk = Math.max(...es.map((e) => e.attack)), mean = us.reduce((a, u) => a + u.maxHp, 0) / us.length;
  return Math.max(P.lo, Math.min(P.hi, (atk / mean / P.ref) ** P.pow)) * ramp(s, B, P.start) * (P.by[s.stage?.id] ?? 1);
}
/** 누가 예고하나: 보스 → 힘싸움 중이 아닌 가장 튼튼한 적 */
const caster = (es, A) => es.find((e) => e.boss) ?? [...es].sort((a, b) => A.clashOfE(a) - A.clashOfE(b) || b.maxHp - a.maxHp)[0];
/** 막아 설 탱커: 깨어 있고 가장 덜 다친 */
const guardOf = (us, A) => us.filter((u) => awake(u) && A.styleOf(u) === 'bruiser').sort((a, b) => life(b) - life(a) || a.uid - b.uid)[0] ?? null;
const softOf = (us, A) => us.filter((u) => A.styleOf(u) !== 'bruiser');

/** 매 틱. A = { fighters(), styleOf(u), healA(u, 양, 준 이, 까닭), hurt(u, 양, 때린 이, info), aid(from, to, amts), clashOfE(e), busy(), block(e, t, u, 배수), strike(e, t, 배수), mend(e, 양) } */
export function tickRoles(s, data, d, A) {
  const b = s.rb; if (!b || s.phase !== 'fight' || s.charging) return;
  const B = roleCfg(data), us = A.fighters(), es = s.enemies.filter(up); if (!us.length) return;
  if (activeJobs(s)) tickProfessions(s,A);
  tickWound(s, B, b, d, us, A); rescue(s, B, b, us, A); group(s, B, b, us, A);
  if (!es.length) { b.cast = null; return; }
  if (b.cast) return tickCast(s, B, b, d, us, es, A);
  if (s.encTime < b.next || s.bossWarn || s.fronts?.warning || A.busy()) return;
  let kind = null; for (let k = 0; k < B.order.length && !kind; k++) { const x = B.order[(b.i + k) % B.order.length]; if (s.enc >= B.from[x]) { kind = x; b.i = (b.i + k + 1) % B.order.length; } }
  if (!kind) return;
  const e = caster(es, A), dur = kind === 'charge' ? B.charge.time : B[kind].warn, soft = softOf(us, A), g = guardOf(us, A);
  const c = b.cast = { kind, eid: e.eid, t0: s.time, at: s.time + dur, dur, uid: null, guard: null, tap: false };
  if (kind === 'smash') { c.guard = g?.uid ?? null; c.uid = (soft.sort((x, y) => A.far(g ?? e, x) - A.far(g ?? e, y))[0] ?? g ?? us[0]).uid; }
  if (kind === 'charge') { c.sum = 0; c.need = Math.max(1, Math.min(b.total ??= es.reduce((a, x) => a + x.maxHp, 0), es.reduce((a, x) => a + x.hp, 0) * 4) * B.charge.need); }
  A.part(e); e.gauge = 0; s.raidBusyUntil = Math.max(s.raidBusyUntil ?? 0, c.at); count(b, kind);
  s.events.push({ type: 'rbCast', kind, eid: e.eid, uid: c.uid, guard: c.guard, dur });
}

function done(s, b, B, soon = false) { b.cast = null; b.next = s.encTime + (soon ? B.short : B.every); }

function tickCast(s, B, b, d, us, es, A) {
  const c = b.cast, e = s.enemies.find((x) => x.eid === c.eid);
  if (s.bg) s.bg.at = Math.max(s.bg.at, s.encTime + 0.8);          // 큰 예고가 있는 동안에는 뒤를 노리는 적이 새로 안 나옴(한 번에 하나만 보이게)
  if (!up(e)) { count(b, 'kill'); s.events.push({ type: 'rbEnd', kind: c.kind, eid: c.eid, why: 'down' }); return done(s, b, B, true); }
  e.gauge = 0; if (e.stunLeft > 0) c.at += d;          // 기절한 동안은 예고도 멈춤
  if (c.kind === 'charge' && c.sum >= c.need) {
    e.stunLeft = Math.max(e.stunLeft ?? 0, e.boss ? B.charge.bossStun : B.charge.stun); for (const x of es) { x.markPct = Math.max(x.markPct ?? 0, B.charge.weak); x.markLeft = Math.max(x.markLeft ?? 0, B.charge.stun); }
    count(b, 'break'); s.events.push({ type: 'rbBreak', eid: e.eid }); return done(s, b, B);
  }
  if (s.time < c.at) return;
  const k = force(s, B, us, es);
  if (c.kind === 'smash') {
    let g = us.find((u) => u.uid === c.guard); if (!awake(g)) g = guardOf(us, A);
    let t = us.find((u) => u.uid === c.uid) ?? softOf(us, A)[0] ?? g ?? us[0];
    if (g) {
      A.block(e, t === g ? null : t, g, g.maxHp * B.smash.tank * k * (c.tap ? B.smash.brace : 1), c.tap); count(b, 'block');
      if (up(e)) { e.stunLeft = Math.max(e.stunLeft ?? 0, (e.boss ? 0.5 : 1) * B.smash.reel); e.markPct = Math.max(e.markPct ?? 0, B.smash.open); e.markLeft = Math.max(e.markLeft ?? 0, B.smash.openDur); }
    } else { A.strike(e, t, t.maxHp * B.smash.soft * k); if (up(t)) t.stunLeft = Math.max(t.stunLeft ?? 0, B.smash.stun * Math.min(1, k)); for (const u of us) if (u !== t) A.hurt(u, u.maxHp * B.smash.splash * k, e, { big: true, role: true, cause: 'smash' }); count(b, 'crush'); }
  } else {
    const wave = c.kind === 'wave', hit = [], wall = coverArea(s,us,A.styleOf);
    for (const u of us) { const [a, z] = B[c.kind].hold; A.hurt(u, u.maxHp * B[c.kind].hit * k, e, { big: true, role: true, wall, cause: wave ? 'sweep' : 'burst', keep: life(u) > a ? z : 0 }); hit.push({ uid: u.uid, dmg: Math.round(s.lastLost ?? 0) }); }
    // 회복을 외칠 응원 하나는 그동안 보호막으로 지켜 줌(바로 쓰러져 손쓸 틈 없이 무너지지 않게)
    if (wave) { b.wound = { left: B.wave.dur, acc: 0, k }; b.group = { at: s.time + B.group.delay, tap: c.tap }; const h = us.filter((u) => awake(u) && A.styleOf(u) === 'support').sort((x, y) => life(y) - life(x))[0]; if (h) { h.shieldT = Math.max(h.shieldT ?? 0, b.group.at + 0.3); h.shieldBy = null; } } else for (const x of es) { x.attack *= 1 + B.charge.rage / 100 * Math.min(1, k); A.mend(x, x.maxHp * (x.boss ? 0.4 : 1) * B.charge.mend / 100 * Math.min(1, k)); }
    count(b, wave ? 'sweep' : 'burst'); s.events.push({ type: 'rbHit', kind: c.kind, eid: e.eid, hits: hit });
  }
  done(s, b, B);
}

/** 상처: 휩쓸기 뒤 dur초 동안 1초마다 닳음(피해는 최소 1이라 잘게 나누면 부풀려짐). 응원의 다 함께 회복이 지움 */
function tickWound(s, B, b, d, us, A) {
  const w = b.wound; if (!w) return;
  w.left -= d; w.acc += d;
  if (w.acc >= 1 - 1e-9) { w.acc -= 1; for (const u of us) A.hurt(u, u.maxHp * B.wave.wound * w.k / B.wave.dur, null, { kind: 'dot', role: true, cause: 'wound' }); }
  if (w.left <= 1e-9) { b.wound = null; s.events.push({ type: 'rbWoundEnd' }); }
}
/** 다 함께 회복: 휩쓸기 뒤 응원이. 모두 기절해 있으면 깰 때까지 조금 기다림 */
function group(s, B, b, us, A) {
  const g = b.group; if (!g || s.time < g.at) return;
  const all = us.filter((u) => A.styleOf(u) === 'support'), sup = all.filter(awake).sort((x, y) => life(y) - life(x));
  if (!sup.length) { if (!all.length || s.time > g.at + B.group.wait) { b.group = null; count(b, 'noGroup'); s.events.push({ type: 'rbNoHeal' }); } return; }
  b.group = null; b.wound = null; count(b, 'group');
  const amt = B.group.heal / 100 * (1 + B.group.more * (sup.length - 1)) * (g.tap ? B.group.tap : 1), amts = activeJobs(s)
    ? groupCast(s,A,us,sup,Math.min(.39,amt*.79)) : us.map((u) => A.healA(u, u.maxHp * amt, sup[0], 'group'));
  s.events.push({ type: 'rbGroup', uid: sup[0].uid, tap: !!g.tap, to: us.map((u) => u.uid), amts });
}
/** 구원: 가장 위태로운 친구를 응원 하나가 크게 살림 */
function rescue(s, B, b, us, A) {
  const trained = activeJobs(s);
  const low = us.filter(u => up(u) && (!trained || !(b.careUntil?.[u.uid]>s.time))).sort((x,y)=>life(x)-life(y))[0];
  if (!low || life(low) >= (trained ? Math.min(.34,B.rescue.at) : B.rescue.at)) return;
  const h = us.find((u) => u !== low && A.styleOf(u) === 'support' && awake(u) && s.time - (u.rescueAt ?? -99) >= B.rescue.cd); if (!h) return;
  h.rescueAt = s.time;
  if (trained) {
    (b.careUntil ??= {})[low.uid] = s.time+B.rescue.cd;
    aftercare(s,low,h,B.rescue.heal*.0035);
  }
  save(s, B, b, low, h, B.rescue.heal*(trained?.45:1), A);
}
function save(s, B, b, u, by, heal, A, tap = false) {
  const was = life(u), amt = A.healA(u, u.maxHp * heal / 100, by, 'rescue'); u.shieldT = Math.max(u.shieldT ?? 0, s.time + B.rescue.shield); u.shieldBy = by ? { side: 'u', id: by.uid } : null;
  count(b, tap ? 'cheer' : 'rescue'); s.events.push({ type: 'rbRescue', uid: u.uid, by: by?.uid ?? null, amt, was, tap });
}

/** 힘 모으기를 끊는 몫: 적이 맞을 때마다(hurtEnemy) 부름. 딜러가 때린 것이 크게 들어감 */
export function roleHit(s, data, who, e, dealt, style) {
  const c = s.rb?.cast; if (c?.kind !== 'charge' || !(dealt > 0)) return;
  const C = roleCfg(data).charge; c.sum += dealt * (who?.uid != null ? C.by[style(who)] ?? 1 : 1) * (c.tap && e.eid === c.eid ? C.aim : 1);
}

/** 지금 누르면 좋은 친구·적: 화면이 번쩍이게 그림. 돌려주는 값 [{ side, id, why }] why = brace(탱커) · heal(응원) · aim(힘 모으는 적) · cheer(위태로운 친구) */
export function roleTaps(s, data, styleOf) {
  const b = s.rb; if (!b || s.phase !== 'fight') return [];
  const B = roleCfg(data), c = b.cast, us = s.field.filter(up), out = [];
  if (c && !c.tap) {
    if (c.kind === 'smash' && c.guard != null) out.push({ side: 'u', id: c.guard, why: 'brace' });
    if (c.kind === 'wave') { const h = us.find((u) => styleOf(u) === 'support'); if (h) out.push({ side: 'u', id: h.uid, why: 'heal' }); }
    if (c.kind === 'charge') out.push({ side: 'e', id: c.eid, why: 'aim' });
  }
  if (b.cheer < B.cheer.uses) for (const u of us) if (life(u) < B.cheer.at && !out.some((o) => o.side === 'u' && o.id === u.uid)) out.push({ side: 'u', id: u.uid, why: 'cheer' });
  return out;
}
/** 누름. 돌려주는 값 { ok, why } */
export function roleTap(s, data, side, id, A) {
  const hit = roleTaps(s, data, A.styleOf).find((o) => o.side === side && o.id === id); if (!hit) return { ok: false };
  const b = s.rb, B = roleCfg(data);
  if (hit.why === 'cheer') { const u = s.field.find((x) => x.uid === id); b.cheer++; save(s, B, b, u, null, B.cheer.heal, A, true); }
  else { b.cast.tap = true; if (hit.why === 'aim') s.cmd = { eid: id, until: b.cast.at }; }
  count(b, 'tap'); s.events.push({ type: 'rbTap', side, id, why: hit.why });
  return { ok: true, why: hit.why };
}
