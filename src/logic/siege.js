// 성문 대 차원문(2026-12-26 "롤처럼 성문과 차원문을 서로 공격해서 먼저 깨면 이기는 걸로 하자. 성문 치는 동안 적은 추가 병력이 나올 수도 있고
//  우리도 후퇴한 병력이 생기면 대기열에서 바로 출동하거나 체력이 빠진 동물을 교체할 수도 있게"). 한타 전장(hanta.js) 위에 얹음.
//  · 전선 line(−1 우리 성문 ~ +1 차원문)이 앞선 쪽으로 밀림. 문 앞까지 밀면, 적을 막고 남는 친구가 문을 침(막을 적이 없으면 모두)
//  · 차원문 체력이 waves의 몫까지 깎일 때마다 추가 병력이 쏟아져 나옴(뭉쳐 나오니 돌격하기 좋은 때)
//  · 우리 동물이 쓰러지면 후퇴하고 대기열의 친구가 그 자리로 바로 출동. 싸우는 중에도 대기열을 눌러 지친 친구와 교체. 교체된 친구는 대기열에서 조금씩 회복
//  · 빈집털이(2026-12-26 "한타 중에 몰래 성을 치는 빈집털이 전략도 만들어줘. 당할 수도 있게"): 날쌘 친구 하나가 옆길로 몰래 가서 문을 침. 그동안 한타는 한 마리 적게 싸움.
//    손이 빈 적이 많을수록 잘 들킴(돌격 직후에는 안 들킴). 적도 몰래 옴 — 오는 적을 눌러 잡지 않으면 성문이 깎임. 우리가 차원문에 몰려가 있을수록 자주 노림
//  · 보스 교전은 보스가 곧 차원문의 수호자: 보스가 쓰러지면 차원문도 무너짐
// 숫자만 다룸(Phaser 없음, 시험 tests/siege.test.js). 값 config.gauntlet.hanta.siege, 그림 scenes/siegeStage.js
const cap = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
const up = (x) => !!x && x.hp > 0 && !x.down && !x.resting;
const frac = (g) => Math.max(0, g.hp / g.max);
const cfgOf = (s) => s.hanta?.H.siege ?? null;
export const siegeOn = (s) => !!s.hanta?.gate;
export const gateFrac = (s, side) => (s.hanta?.gate ? frac(s.hanta.gate[side]) : 1);
/** 문 앞까지 밀었나 */
export const atGate = (s, side) => siegeOn(s) && (side === 'u' ? 1 : -1) * s.hanta.line >= cfgOf(s).near;

/** 적이 나뉘어 나오는 만큼 하나하나를 조금 세게(보스 교전은 그대로). tier = 하드·하드코어부터는 교체와 빈집털이가 큰 힘이 되므로 더 세게 */
const toughen = (e, S, s) => { const T = S.foe.tier?.[s.tier ? 2 : s.hard ? 1 : 0] ?? 1; e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * S.foe.hp * T)); e.attack = Math.max(1, Math.round(e.attack * S.foe.atk * T)); };
export function beginSiege(s) {
  const S = cfgOf(s); if (!S?.on) return;
  const h = s.hanta, spec = s.plan[s.enc], sum = (L) => L.reduce((a, x) => a + x.maxHp, 0), us = s.field.filter(up), boss = spec.boss ? s.enemies.find((e) => e.id === s.stage.boss) ?? null : null;
  if (!boss) for (const e of s.enemies) toughen(e, S, s);
  const mine = Math.round(Math.max(1, sum(us)) * S.gate.u), theirs = Math.round(Math.max(1, sum(s.enemies)) * S.gate.e);
  h.gate = { u: { hp: mine, max: mine }, e: { hp: theirs, max: theirs } }; h.line = 0; h.bossEid = boss?.eid ?? null;
  h.waves = boss ? [] : (S.waves[Math.min(S.waves.length - 1, s.enc)] ?? []).slice(); h.wave = 0; h.siegers = { u: new Set(), e: new Set() }; h.pickAt = -9; h.swapAt = -99; h.moves = 0;
  // 이번 교전의 적 가운데 뒤쪽 몇은 차원문 안에서 기다렸다가 첫 추가 병력으로 나옴(전체 수는 그대로)
  h.hold = []; if (h.waves[0]?.hold) for (const e of s.enemies.filter((e) => !e.boss).sort((a, b) => b.seat - a.seat || b.eid - a.eid).slice(0, Math.min(s.enemies.length - 2, Math.round(s.enemies.length * h.waves[0].hold)))) { h.hold.push(e); s.eSeats[e.seat] = null; }
  if (h.hold.length) s.enemies = s.enemies.filter((e) => !h.hold.includes(e)); else if (h.waves[0]?.hold) h.waves.shift();
  h.sneak = { u: null, e: null }; h.sneakAt = { u: s.time, e: s.time + S.sneak.first * (0.8 + s.rng() * 0.4) };
  h.roster = s.field.filter((u) => u.seat != null).map((u) => ({ uid: u.uid, seat: u.seat })); h.benchUids = s.bench.map((u) => u?.uid ?? null);
  for (const u of [...s.field, ...s.bench]) if (u) { u.fell = false; u.fought = false; }
}

/** 추가 병력의 기세: 나온 뒤 몇 초 동안 전선이 우리 성문 쪽으로 밀려옴. 그사이 돌격하면 꺾임 */
export const surging = (s) => siegeOn(s) && s.time < (s.hanta.surge ?? 0) && (s.hanta.at ?? -99) < s.hanta.waveAt;
/** 문을 칠 친구: 상대를 막고 남는 수만큼. 날쌘 딜러 → 쏘는 친구 → 응원 → 탱커 차례(힘싸움 중이면 빠짐) */
const ORDER = { skirm: 0, ranged: 1, support: 2, bruiser: 3 };
function pickSiegers(s, side, style) {
  const h = s.hanta, S = cfgOf(s), mine = (side === 'u' ? s.field : s.enemies).filter((x) => up(x) && !sneaking(s, x)), foes = (side === 'u' ? s.enemies : s.field).filter((x) => up(x) && !sneaking(s, x)), out = new Set();
  if (!atGate(s, side) || h.beat === 'face' || (side === 'u' && h.bossEid != null)) return out;
  const id = (x) => x.uid ?? x.eid, busy = new Set((s.clashes ?? []).flatMap((c) => (side === 'u' ? [c.uid] : [c.eid, ...(c.helpers ?? [])]))), load = foes.reduce((a, x) => a + (x.boss ? S.bossLoad : 1), 0);
  const free = foes.length ? Math.max(0, mine.length - load) + (side === 'e' && surging(s) ? 1 : 0) : mine.length;
  for (const x of mine.filter((x) => !foes.length || (!busy.has(id(x)) && x.pinnedBy == null)).sort((a, b) => ORDER[style(a)] - ORDER[style(b)] || id(a) - id(b)).slice(0, free)) out.add(id(x));
  return out;
}
export const sieging = (s, x) => siegeOn(s) && s.hanta.siegers[x.uid != null ? 'u' : 'e'].has(x.uid ?? x.eid);

// ---- 빈집털이
const idOf = (x) => x.uid ?? x.eid;
/** 지금 몰래 가는(치는·돌아오는) 친구인가 */
export const sneaking = (s, x) => siegeOn(s) && s.hanta.sneak?.[x.uid != null ? 'u' : 'e']?.id === idOf(x);
/** 숨은 상대는 못 노림. 그런 상대뿐이면 그대로 */
export function inSight(s, list) { if (!siegeOn(s) || (!s.hanta.sneak.u && !s.hanta.sneak.e)) return list; const L = list.filter((x) => !sneaking(s, x)); return L.length ? L : list; }
/** 보낼 친구: 힘싸움·붙잡힘이 아니고 기운이 있는 날쌘 딜러 → 쏘는 친구. 혼자 남으면 안 보냄 */
export function sneakPick(s, side, style) {
  const L = (side === 'u' ? s.field : s.enemies).filter(up), busy = new Set((s.clashes ?? []).flatMap((c) => (side === 'u' ? [c.uid] : [c.eid, ...(c.helpers ?? [])]))); if (L.length < (side === 'u' ? 2 : 3)) return null;
  return L.filter((x) => !x.boss && !x.splitGen && !busy.has(idOf(x)) && (style(x) === 'skirm' || style(x) === 'ranged') && life(x) > 0.3).sort((a, b) => ORDER[style(a)] - ORDER[style(b)] || life(b) - life(a) || idOf(a) - idOf(b))[0] ?? null;
}
/** 빈집털이를 못 보내는 까닭(null = 할 수 있음) */
export function sneakBlock(s, style) {
  if (!siegeOn(s)) return 'off'; const h = s.hanta; if (s.phase !== 'fight' || s.charging) return 'notFight'; if (h.bossEid != null) return 'boss'; if (h.beat === 'face') return 'face';
  if (h.sneak.u) return 'going'; if (s.time < h.sneakAt.u) return 'cd'; return sneakPick(s, 'u', style) ? null : 'none';
}
function setOut(s, side, x) {
  const h = s.hanta; h.sneak[side] = { id: idOf(x), phase: 'go', at: s.time, hits: 0, next: 0, top: x.seat % 3 === 2 ? false : x.seat % 3 === 0 || (idOf(x) & 1) === 0 }; x.diveMark = null; x.pinnedBy = null; x.advance = false; x.gauge = 0;
  s.events.push({ type: 'sneak', side, uid: x.uid, eid: x.eid });
}
export function sendSneak(s, style) { const why = sneakBlock(s, style); if (why) return { ok: false, reason: why }; const x = sneakPick(s, 'u', style); setOut(s, 'u', x); return { ok: true, uid: x.uid }; }
/** 들킴: 문지기에게 한 대 맞고 비틀거리며 제 편으로 */
function caught(s, side, how) {
  const h = s.hanta, K = cfgOf(s).sneak, q = h.sneak[side], x = (side === 'u' ? s.field : s.enemies).find((o) => idOf(o) === q.id); if (!x) return;
  x.hp = Math.max(1, x.hp - x.maxHp * K.slap / 100); x.stunLeft = Math.max(x.stunLeft ?? 0, K.stun); q.phase = 'back'; q.at = s.time; q.caught = true; s.events.push({ type: 'sneakSeen', side, uid: x.uid, eid: x.eid, how, hits: q.hits });
}
/** 몰래 오는 적을 눌러 잡음 */
export function spotSneak(s) { const q = siegeOn(s) && s.phase === 'fight' ? s.hanta.sneak.e : null; if (!q || q.phase === 'back') return { ok: false }; caught(s, 'e', 'tap'); return { ok: true }; }
function tickSneak(s, dt, C) {
  const h = s.hanta, K = cfgOf(s).sneak, busy = new Set((s.clashes ?? []).flatMap((c) => [c.uid, 'e' + c.eid]));
  for (const side of ['u', 'e']) {
    const q = h.sneak[side]; if (!q) continue; const mine = side === 'u' ? s.field : s.enemies, x = mine.find((o) => idOf(o) === q.id), done = () => { h.sneak[side] = null; h.sneakAt[side] = s.time + (side === 'u' ? K.cd : K.every[Math.min(K.every.length - 1, C.tier ?? 0)] * (0.8 + s.rng() * 0.5)); };
    if (!up(x)) { done(); continue; } x.gauge = 0; x.pinnedBy = null; x.diveMark = null; x.advance = false; const t = s.time - q.at;
    if (q.phase === 'back') { if (t >= K.back) { done(); x.gauge = 0.3; s.events.push({ type: 'sneakBack', side, uid: x.uid, eid: x.eid }); } continue; }
    if (x.stunLeft > 0) { caught(s, side, 'hit'); continue; }
    if (q.phase === 'go' && t >= K.go) { q.phase = 'hit'; q.at = s.time; q.next = s.time + 0.25; s.events.push({ type: 'sneakIn', side, uid: x.uid, eid: x.eid }); }
    else if (q.phase === 'hit' && s.time >= q.next) { q.next = s.time + K.gap; q.hits++; hitGate(s, x, C.atk(x) * K.mul[side], 'skirm', true); if (q.hits >= K.hits) { q.phase = 'back'; q.at = s.time; } }
    // 우리 쪽은 손이 빈 적이 알아챔. 돌격 직후에는 적이 정신없어 못 봄
    if (side === 'u' && q.phase !== 'back') { const free = s.enemies.filter((e) => up(e) && !busy.has('e' + e.eid) && !(e.stunLeft > 0) && !sneaking(s, e)).length, calm = s.time - (h.at ?? -99) < h.H.rush.dur && h.q ? 0 : 1; if (s.rng() < free * calm * (q.phase === 'go' ? K.see.go : K.see.hit) * dt) caught(s, 'u', 'seen'); }
  }
  // 적의 빈집털이: 우리가 차원문 쪽으로 몰려가 있으면 더 서두름
  if (!h.sneak.e && h.beat !== 'face') { if (h.line > 0.4) h.sneakAt.e -= dt * 0.8; if (s.time >= h.sneakAt.e) { const x = sneakPick(s, 'e', (e) => e.style); if (x) setOut(s, 'e', x); else h.sneakAt.e = s.time + 2; } }
}

/** 문 때리기. atk = 그 친구의 한 방 */
export function hitGate(s, x, atk, style, sneak = false) {
  const h = s.hanta, S = cfgOf(s), side = x.uid != null ? 'u' : 'e', gate = h.gate[side === 'u' ? 'e' : 'u'], foes = (side === 'u' ? s.enemies : s.field).some(up), empty = !foes && (side === 'u' ? h.wave >= h.waves.length : !s.bench.some(ready));
  const was = frac(gate), dmg = Math.max(1, Math.round(atk * (S.role[style] ?? 1) * (side === 'u' ? S.hit.u : S.hit.e) * (empty && !sneak ? S.empty : 1)));
  x.gauge = 0; gate.hp = Math.max(0, gate.hp - dmg); const now = frac(gate);
  s.events.push({ type: 'gateHit', side: side === 'u' ? 'e' : 'u', uid: x.uid, eid: x.eid, dmg, left: now, style, sneak });
  for (const k of [2 / 3, 1 / 3]) if (was > k && now <= k && now > 0) s.events.push({ type: 'gateCrack', side: side === 'u' ? 'e' : 'u', stage: k > 0.5 ? 1 : 2 });
}

/** 대기열에서 나갈 수 있나 */
export const ready = (u) => up(u) && !u.fell && !(u.injured > 0);
const life = (u) => u.hp / Math.max(1, u.maxHp ?? u.stats?.hp ?? 1);
/** 교체를 못 하는 까닭(null = 할 수 있음) */
export function swapBlock(s, i) {
  const S = cfgOf(s); if (!siegeOn(s)) return 'off'; if (s.phase !== 'fight' || s.charging) return 'notFight';
  const u = s.bench[i]; if (!u) return 'empty'; if (!ready(u)) return 'rest'; if (s.time < s.hanta.swapAt + S.swap.cd) return 'cd';
  return swapTarget(s) ? null : 'none';
}
/** 누구와 바꾸나: 쓰러진 친구가 있으면 그 친구, 없으면 가장 지친 친구 */
export function swapTarget(s) {
  const f = s.field.filter((u) => u.seat != null && !u.splitGen && !u.resting && !sneaking(s, u)), down = f.find((u) => u.down && u.kind !== 'weak'); if (down) return down;
  return f.filter((u) => up(u) && life(u) < 1).sort((a, b) => life(a) - life(b) || a.uid - b.uid)[0] ?? null;
}
/** 자리바꿈: 대기열 i번 → 싸움터, out → 대기열. enter = 교전에 들어갈 때의 준비(gauntlet.js) */
function trade(s, i, out, enter, auto) {
  const inn = s.bench[i], k = s.field.indexOf(out), seat = out.seat; if (!inn || k < 0) return null;
  s.bench[i] = out; s.field[k] = inn; s.seats[seat] = inn.uid; inn.seat = seat; out.seat = null; s.clashes = (s.clashes ?? []).filter((c) => c.uid !== out.uid); for (const e of s.enemies) if (e.pinnedBy === out.uid) e.pinnedBy = null;
  out.fell = out.fell || out.down; out.down = false; out.fought = true; out.pinnedBy = null; out.diveMark = null; out.advance = false; out.stunLeft = 0; if (out.fell) out.hp = 0;
  inn.joinAt = s.time; inn.fought = true; inn.down = false; inn.resting = false; enter(inn); inn.gauge = 0.4; s.hanta.moves++; if (s.focus === out.uid) s.focus = null;
  s.events.push({ type: 'sortie', uid: inn.uid, out: out.uid, fell: !!out.fell, seat, auto }); return inn;
}
export function swapIn(s, i, enter) {
  const why = swapBlock(s, i); if (why) return { ok: false, reason: why };
  const out = swapTarget(s), u = trade(s, i, out, enter, false); s.hanta.swapAt = s.time; return { ok: !!u, uid: u?.uid, out: out.uid };
}

/** 매 틱. C = { style, enter(u), spawn(id) → 적, atk(x) } */
export function tickSiege(s, dt, C) {
  if (!siegeOn(s) || s.phase !== 'fight' || s.charging) return;
  const h = s.hanta, S = cfgOf(s), us = s.field.filter((x) => up(x) && !sneaking(s, x)), es = s.enemies.filter((x) => up(x) && !sneaking(s, x));
  // 쓰러진 친구는 후퇴하고 대기열에서 바로 출동(슬라임은 조각이 싸우므로 그대로)
  for (const u of s.field.filter((x) => x.down && x.seat != null && x.kind !== 'weak' && !x.splitGen && s.time - (x.downAt ?? s.time) >= S.retreat)) {
    const st = C.style(u), i = s.bench.map((b, k) => [b, k]).filter(([b]) => ready(b)).sort((a, b) => (C.style(b[0]) === st) - (C.style(a[0]) === st) || life(b[0]) * (b[0].maxHp ?? b[0].stats.hp) - life(a[0]) * (a[0].maxHp ?? a[0].stats.hp) || a[1] - b[1])[0]?.[1];
    if (i != null) trade(s, i, u, C.enter, true);
  }
  for (const u of s.bench) if (ready(u) && u.fought && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * S.swap.heal / 100 * dt);
  // 전선
  if (h.beat !== 'face') {
    const mass = (L) => L.reduce((a, x) => a + (0.3 + 0.7 * x.hp / x.maxHp) * (x.boss ? S.bossLoad : 1), 0), A = mass(us), B = mass(es), push = (s.clashes ?? []).reduce((a, c) => a + c.push, 0) / Math.max(1, (s.clashes ?? []).length);
    const v = !es.length && !us.length ? 0 : !es.length ? S.line.run : !us.length ? -S.line.run : ((A - B) / Math.max(0.5, A + B)) * S.line.rate + push * S.line.push - (surging(s) ? S.surge.v : 0);
    h.line = cap(h.line + v * dt, h.bossEid != null && us.length ? -S.line.boss : -1, h.bossEid != null ? S.line.boss : 1);
  }
  tickSneak(s, dt, C);
  if (s.time - h.pickAt >= 0.4) { h.pickAt = s.time; for (const side of ['u', 'e']) h.siegers[side] = pickSiegers(s, side, side === 'u' ? C.style : (e) => e.style); }
  if (h.owner && s.time - h.ownAt >= S.prizeAgain) { h.owner = null; h.grab = 0; s.events.push({ type: 'prizeBack' }); }
  // 추가 병력
  if (h.wave < h.waves.length && frac(h.gate.e) <= h.waves[h.wave].at && h.gate.e.hp > 0) {
    const W = h.waves[h.wave++], ids = W.hold ? [] : s.plan[s.enc].ids.filter((id) => !C.boss(id)), n = Math.max(1, Math.min(S.maxFoes - es.length, Math.round(ids.length * W.size))), out = [];
    for (const [k, eid] of s.eSeats.entries()) if (eid != null && !es.some((e) => e.eid === eid)) s.eSeats[k] = null;
    if (W.hold) for (const e of h.hold.splice(0)) { const k = s.eSeats[e.seat] == null ? e.seat : s.eSeats.indexOf(null); if (k < 0) continue; s.eSeats[k] = e.eid; e.seat = k; e.gauge = 0.45; e.extra = true; s.enemies.push(e); out.push(e.eid); }
    for (let k = 0; k < n && ids.length; k++) { const e = C.spawn(ids[(k * 2 + h.wave) % ids.length]); if (!e) break; toughen(e, S, s); e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * W.hp)); e.gauge = 0.45; e.extra = true; out.push(e.eid); }
    if (out.length) {
      h.line = Math.min(h.line, S.line.knock); h.phase = h.H.gather.every - h.H.gather.hold - h.H.gather.walk; h.gather = 0.9; if (s.collapse && s.enemies.some((e) => up(e) && e.style === 'bruiser')) s.collapse.e = false; if (s.isolated) s.isolated.e = false;
      if (h.readyAt - s.time > S.wake) h.readyAt = s.time + S.wake;      // 추가 병력이 몰려나올 때 돌격할 수 있게
      h.waveAt = s.time; h.surge = s.time + S.surge.dur; s.events.push({ type: 'wave', eids: out, n: h.wave, of: h.waves.length });
    }
  }
}

/** 끝났나: true 이김 · false 짐 · null 계속 */
export function siegeEnd(s) {
  const h = s.hanta, S = cfgOf(s); if (h.gate.u.hp <= 0) return false; if (h.gate.e.hp <= 0) return true;
  if (h.bossEid != null) { const b = s.enemies.find((e) => e.eid === h.bossEid); if (!b || b.hp <= 0) { h.gate.e.hp = 0; return true; } }
  return s.encTime >= S.limit ? gateFrac(s, 'e') < gateFrac(s, 'u') : null;
}

/** 교전이 끝나면 처음 자리로: 출동했던 친구는 대기열로, 교체된 친구는 제자리로. 쓰러졌던 친구는 쓰러진 채(부상 규칙은 그대로) */
export function restoreRoster(s, hurt) {
  const h = s.hanta; if (!h?.gate || !h.moves) return; const all = [...s.field, ...s.bench].filter(Boolean), by = (uid) => all.find((u) => u.uid === uid), seen = new Set();
  const field = [], seats = s.seats.map(() => null), bench = s.bench.map(() => null);
  for (const r of h.roster) { const u = by(r.uid); if (!u) continue; seen.add(u); field.push(u); seats[r.seat] = u.uid; u.seat = r.seat; if (u.fell) { u.down = true; u.hp = 0; } }
  h.benchUids.forEach((uid, i) => { const u = uid != null && by(uid); if (!u || seen.has(u)) return; seen.add(u); bench[i] = u; u.seat = null; if (u.fell || u.down) { u.down = false; u.resting = true; u.injured = hurt + 1; u.hp = 1; } });
  for (const u of all) if (!seen.has(u)) { const k = u.seat != null && seats[u.seat] == null ? u.seat : seats.indexOf(null); if (k >= 0) { seats[k] = u.uid; u.seat = k; field.push(u); } else { const b = bench.indexOf(null); if (b >= 0) bench[b] = u; } }
  s.field = field; s.seats = seats; s.bench = bench;
}
