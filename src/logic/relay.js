// 이어치기(2026-12-30 사용자 "게임성과 전략으로 승부를 보자 … 쉬우면서도 계속 하고 싶은 … 전략이 어우러진 게임으로").
//  이어치기 기운이 차면 친구들이 제 속성 빛으로 반짝임. 친구를 차례로 누르면 1번 · 2번 · 3번이 이어서 침
//  ① 앞 친구가 적에게 속성 자국을 남김 → 다음 친구의 속성과 만나 자연 반응이 터짐(두 속성 짝마다 하나, 28가지. 같은 속성끼리는 공명)
//  ② 반응은 여섯 갈래: 폭발 burst · 번짐 spread · 멈춤 stun · 깨짐 break · 되살림 heal · 휩쓸림 push. 지금 무엇이 필요한지 보고 고르는 것이 전략
//  ③ 고리가 겹치는 순간에 누르면 "딱!"(더 셈). 3번 이상을 딱! 맞히면 한 번 더 이을 수 있음(친구 수만큼, 한 친구는 한 번씩)
//  ④ 키메라는 두 부모의 속성을 다 가짐 → 앞뒤를 잇는 다리. 보스마다 약한 갈래와 잘 버티는 갈래가 있음(reactions.json bosses)
//  안 누르면 잠시 뒤 친구들끼리 알아서 둘이 이어 침(훨씬 약함) — 지켜보기만 해도 되지만, 고르면 이김
// 숫자만 다룸(Phaser 없음). 값은 RELAY, 바꾸려면 config.gauntlet.relay. 반응 이름·글은 public/data/reactions.json.
// 그림 src/scenes/relayStage.js · 재기 tools/climb-sim.mjs · 시험 tests/relay.test.js
export const RELAY = {
  on: false, from: { 'forest-1': 2 },          // 몇 번째 교전부터(0부터). 첫 스테이지는 돌격과 마법을 먼저 배운 다음 셋째 교전부터
  start: 0.45, fill: 6.4,          // 교전 시작 때 기운 · 빈 데서 가득 차기까지(전투 시계 초)
  gain: { rush: [0, 0.1, 0.22, 0.35], tap: 0.12, kill: 0.06 },          // 돌격을 좋은 때에 하면 · 번쩍이는 친구를 거들면 · 적을 물리치면 더 참
  links: 3, max: 6,          // 누구나 셋까지. 그 뒤로는 바로 앞을 딱! 맞혔을 때만 하나씩 더
  wait: 0.5, waitReal: 3.9,          // 다음 친구를 기다리는 시간: 전투 시계 초 · 화면의 실제 초(그동안 세상이 아주 느려짐)
  beat: { every: 0.118, ok: 0.021 },          // 딱!: 앞 친구를 누른 뒤 every초마다 고리가 겹침, 그 앞뒤 ok초(실제로는 약 0.92초마다, ±0.16초)
  pow: [0.75, 0.95, 1.2, 1.4, 1.6, 1.8], just: 1.25,          // n번째 친구의 위력 · 딱! 배수
  auto: { on: true, wait: 3.2, gap: 0.34, links: 2, pow: 0.5 },
  tough: 1.35,         // 하드부터 적 체력에 곱함(이어치기를 잘 쓰는 사람이 예전만큼 어렵게)
  weak: 1.6, resist: 0.6,          // 보스의 약한 갈래 · 잘 버티는 갈래
  star: 0.05, stars: [1, 12, 40],          // 반응을 많이 쓸수록 별(1·12·40번) → 별마다 +5%
  fam: {          // x = 반응 피해(그 친구 한 방의 몇 배)
    burst: { x: 1.5, near: 0.6 },
    spread: { x: 0.62, dot: 0.6, sec: 3 },
    stun: { x: 0.65, sec: 1.7, near: 0.7, boss: 0.45 },
    break: { x: 0.9, mark: 28, sec: 4.5 },
    heal: { x: 0.4, pct: 9, shield: 1.4 },
    push: { x: 0.6, back: 0.45, slow: 30, sec: 2.6, haste: 0.2, line: 0.2 },
    same: { x: 1, ult: 3 },
  },
};
export const FAMS = ['burst', 'spread', 'stun', 'break', 'heal', 'push'];
const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b ?? {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] ?? {}, v) : v; return o; };
let from = null, made = null;
export function relayCfg(data) { const c = data?.config?.gauntlet?.relay ?? null; if (made && from === c) return made; from = c; return (made = c ? merge(RELAY, c) : RELAY); }

/** 이 판에서 쓰나: 덱 대결(양쪽이 같은 규칙이어야 함)에는 없음 */
export const relayOn = (s, data) => { const R = relayCfg(data); return R.on && !!data?.reactions && !s.duel && !s.live; };
const up = (x) => !!x && x.hp > 0 && !x.down && !x.resting && !(x.awayLeft > 0), life = (x) => x.hp / Math.max(1, x.maxHp ?? 1);
const foesOf = (s) => s.enemies.filter(up);

// ── 속성과 반응 ──
/** 이 친구의 속성들: 키메라는 두 부모의 것(같으면 하나) */
export function elsOf(u, data) {
  const P = u?.parts?.length ? u.parts.map((id) => data.unitById?.[id]?.element) : [u?.stats?.element ?? data.unitById?.[u?.speciesId]?.element];
  return [...new Set(P.filter(Boolean))];
}
export const pairId = (a, b) => (a === b ? 'same' : a < b ? a + '+' + b : b + '+' + a);
/** 두 속성이 만나면: { id, name, fam, line } — 같은 속성은 공명 */
export function reactionOf(data, a, b) { const id = pairId(a, b), r = id === 'same' ? data.reactions?.same : data.reactions?.list?.[id]; return r ? { id, ...r, a, b } : null; }
/** 자국(속성 목록) × 다음 친구 → 일어날 반응 하나. 여러 가지면 지금 가장 쓸모 있는 것. left = 새로 남는 자국 */
export function meet(s, data, marks, u, know = false) {
  const E = elsOf(u, data); let best = null;
  for (const a of marks) for (const b of E) { const r = reactionOf(data, a, b); if (!r) continue; const v = r.id === 'same' ? -1 : worth(s, data, r, know); if (!best || v > best.v) best = { r, v, left: E.length > 1 ? E.filter((x) => x !== b) : E }; }
  return best;
}
/** 보스가 이 갈래에 약한가(1) · 잘 버티나(−1). 파괴의 왕처럼 체력에 따라 바뀌는 보스는 weak이 목록 */
export function tasteOf(data, e, fam) {
  const B = e?.boss ? data.reactions?.bosses?.[e.id] : null; if (!B) return 0; const f = life(e), L = Array.isArray(B.weak) ? B.weak[Math.min(B.weak.length - 1, Math.floor((1 - f) * B.weak.length))] : B.weak;
  return fam === L ? 1 : fam === B.resist ? -1 : 0;
}
/** 지금 이 반응이 얼마나 쓸모 있나(추천 표시와 저절로 이어치기, 연습 상대가 씀). know = 보스의 약점을 아는가 */
export function worth(s, data, r, know = false) {
  const es = foesOf(s), us = s.field.filter(up), c = s.rb?.cast, low = us.reduce((m, u) => Math.min(m, life(u)), 1), mean = us.reduce((a, u) => a + life(u), 0) / Math.max(1, us.length), aim = aimOf(s), f = r.fam; let v = 1;
  if (f === 'burst') v += 0.6 + (c?.kind === 'charge' ? 1.6 : 0) + ((aim?.markLeft ?? 0) > 0 ? 1 : 0);
  if (f === 'spread') v += (es.length - 2) * 0.7;
  if (f === 'stun') v += c && c.kind !== 'charge' ? 2 : es.length === 1 ? 0.6 : 0.2;
  if (f === 'break') v += (aim?.markLeft ?? 0) > 0 ? -0.6 : aim?.boss || es.length < 3 ? 1.2 : 0.5;
  if (f === 'heal') v += (low < 0.4 ? 1.6 : 0) + (mean < 0.65 ? 1.6 : mean > 0.9 ? -1 : 0);
  if (f === 'push') v += (s.hanta?.siegers?.e?.size ? 2.2 : 0) + (es.length >= 3 ? 0.5 : 0);
  if (know && aim) v += 2.4 * tasteOf(data, aim, f);
  return v;
}

// ── 싸움 ──
export function beginRelay(s, data) {
  const R = relayCfg(data); s.relay = null; if (!relayOn(s, data) || (s.enc ?? 0) < (R.from[s.stage?.id] ?? 0)) return;
  s.relay = { v: R.start, readyAt: null, open: null, aim: null, n: 0, log: { chains: 0, best: 0, just: 0, dmg: 0, auto: 0, keys: {} } };
}
/** 기운이 더 참(좋은 때의 돌격 · 거들기 · 처치) */
export function relayGain(s, v) { const r = s?.relay; if (r && !r.open && r.v < 1 && v > 0) r.v = Math.min(1, r.v + v); }
export const relayGainOf = (s, data, kind, q = 0) => { const g = relayCfg(data).gain[kind]; relayGain(s, Array.isArray(g) ? g[q] ?? 0 : g ?? 0); };
export const relayReady = (s) => !!s?.relay && s.phase === 'fight' && !s.charging && !s.relay.open && s.relay.v >= 1;
export const relayOpen = (s) => (s?.phase === 'fight' ? s.relay?.open ?? null : null);

/** 이어치기가 노리는 적: 직접 고른 적 → 힘을 모으거나 큰 공격을 예고한 적 → 보스 → 앞에 선 가장 튼튼한 적 */
export function aimOf(s) {
  const es = foesOf(s); if (!es.length) return null; const by = (id) => (id == null ? null : es.find((e) => e.eid === id));
  return by(s.relay?.open?.eid) ?? by(s.relay?.aim) ?? by(s.rb?.cast?.eid) ?? es.find((e) => e.boss) ?? [...es].sort((a, b) => (a.style !== 'bruiser') - (b.style !== 'bruiser') || b.hp - a.hp || a.eid - b.eid)[0];
}
/** 노릴 적 고르기(적을 누름) */
export function relayAim(s, eid) { const r = s.relay; if (!r || r.open?.auto || !foesOf(s).some((e) => e.eid === eid)) return false; r.aim = eid; if (r.open) r.open.eid = eid; return true; }

/** 지금 누를 수 있는 친구들: [{ uid, react(둘째부터), left }]. A.free(u) = 문 일로 자리를 비우지 않았나 */
export function relayPicks(s, data, A) {
  const r = s.relay; if (!r || s.phase !== 'fight' || s.charging || !foesOf(s).length || (!r.open && r.v < 1)) return [];
  const o = r.open, L = s.field.filter((u) => up(u) && u.seat != null && !(u.stunLeft > 0) && (A?.free?.(u) ?? true) && !(o?.uids ?? []).includes(u.uid));
  return L.map((u) => { const m = o ? meet(s, data, o.els, u, s.knowWeak) : null; return { uid: u.uid, els: elsOf(u, data), react: m?.r ?? null, left: m?.left ?? elsOf(u, data) }; });
}
/** 추천: 지금 가장 좋은 친구(없으면 null). 첫 친구는 그다음에 터질 반응까지 봄 */
export function relayBest(s, data, A, know = false) {
  const L = relayPicks(s, data, A); if (!L.length) return null; const val = (p) => (p.react ? (p.react.id === 'same' ? 0.2 : worth(s, data, p.react, know)) : 0);
  if (s.relay.open) return L.reduce((a, b) => (val(b) > val(a) ? b : a));
  const next = (p) => Math.max(0, ...L.filter((q) => q !== p).map((q) => { const m = meet(s, data, p.els, s.field.find((u) => u.uid === q.uid), know); return m ? Math.max(0.2, m.v) : 0; }));
  return L.reduce((a, b) => (next(b) > next(a) ? b : a));
}
/** 지금 누르면 딱! 인가 */
export function justNow(s, data, t = s.time) { const o = s.relay?.open; if (!o) return false; const B = relayCfg(data).beat, q = (t - o.t0) / B.every, k = Math.round(q); return k >= 1 && Math.abs(q - k) * B.every <= B.ok + 1e-9; }
/** 고리가 얼마나 좁혀졌나 0~1(1 = 겹치는 순간) */
export function ringOf(s, data) { const o = s.relay?.open; if (!o) return 0; const q = (s.time - o.t0) / relayCfg(data).beat.every; return q - Math.floor(q); }
export const starOf = (data, n) => relayCfg(data).stars.filter((x) => (n ?? 0) >= x).length;

/**
 * 친구를 누름. A = 전장을 만지는 손 { free(u), strike(u, e, k) → { t, base, dmg }, hurt(e, 양, u, 이름) → 피해, healA(u, 양, by, 이름) → 양, shield(u, 초, by, 이름), ult(u, 번), line(양) }
 * 돌려주는 값 { ok, n, react, just, more }. just는 시험·연습 상대가 직접 정할 때
 */
export function relayTap(s, data, uid, A, { just = null, auto = false } = {}) {
  const r = s.relay, p = relayPicks(s, data, A).find((x) => x.uid === uid); if (!p) return { ok: false };
  if (r.open && !!r.open.auto !== auto) { if (auto) return { ok: false }; closeRelay(s, data); if (r.v < 1) return { ok: false }; }          // 저절로 잇는 중에는 끼어들지 않음(곧 끝남)
  const R = relayCfg(data), o = r.open, n = (o?.n ?? 0) + 1, hit = !!o && !auto && (just ?? justNow(s, data)), u = s.field.find((x) => x.uid === uid), e = aimOf(s);
  const k = (R.pow[n - 1] ?? R.pow[R.pow.length - 1]) * (hit ? R.just : 1) * (auto ? R.auto.pow : 1);
  if (!o) { r.v = 0; r.readyAt = null; r.open = { n: 0, uids: [], els: [], eid: e.eid, t0: s.time, until: 0, auto, just: 0, keys: [], dmg: 0, base: 0 }; r.n++; s.events.push({ type: 'relayOpen', auto, eid: e.eid }); }
  const O = r.open; O.n = n; O.uids.push(uid); O.els = p.left; O.t0 = s.time; O.until = s.time + (auto ? R.auto.gap : R.wait); if (hit) O.just++;
  const blow = A.strike(u, e, k) ?? { t: e, base: 0, dmg: 0 }; O.dmg += blow.dmg ?? 0;
  const ev = { type: 'relay', n, uid, eid: blow.t?.eid ?? e.eid, auto, just: hit, els: p.els, key: null, last: false };
  // 반응의 세기 = 앞 친구와 이 친구 힘의 가운데(응원꾼이 이어도 약하지 않게)
  if (p.react && foesOf(s).length) Object.assign(ev, react(s, data, A, R, u, up(e) ? e : aimOf(s), p.react, ((blow.base ?? 0) / k + O.base) / 2, k, auto)), (O.dmg += ev.sum ?? 0);
  O.base = Math.max((blow.base ?? 0) / k, O.base * 0.8);
  const more = foesOf(s).length > 0 && (auto ? n < R.auto.links : n < R.links || (hit && n < R.max));
  ev.last = !more || !relayPicks(s, data, A).length; s.events.push(ev);
  if (ev.last) closeRelay(s, data);
  return { ok: true, n, react: p.react, just: hit, more: !ev.last };
}
/** 반응 하나. 돌려주는 값 = 화면이 그릴 것 */
function react(s, data, A, R, u, e, r, base, k, auto) {
  const F = R.fam[r.fam], star = 1 + R.star * starOf(data, s.reactN?.[r.id]), taste = tasteOf(data, e, r.fam), t = taste > 0 ? R.weak : taste < 0 ? R.resist : 1, z = k * star * t, soft = (auto ? 0.6 : 1) * star * t, es = foesOf(s), hits = [], heals = [];
  const blow = (x, amt) => { const d = A.hurt(x, amt, u, r.name); if (d > 0) hits.push({ eid: x.eid, dmg: Math.round(d) }); };
  const near = es.filter((x) => x !== e && Math.floor((x.seat ?? 1) / 3) === Math.floor((e.seat ?? 1) / 3)), cc = (x) => (x.boss ? R.fam.stun.boss : 1);
  if (r.fam === 'break') { e.markPct = Math.max(e.markLeft > 0 ? e.markPct ?? 0 : 0, F.mark * soft); e.markLeft = Math.max(e.markLeft ?? 0, F.sec); e.shieldLeft = 0; }
  if (r.fam === 'stun') { e.stunLeft = Math.max(e.stunLeft ?? 0, F.sec * soft * cc(e)); for (const x of near) x.stunLeft = Math.max(x.stunLeft ?? 0, F.sec * F.near * soft * cc(x)); }
  if (r.fam === 'push') {
    for (const x of es) { x.gauge = Math.max(0, (x.gauge ?? 0) - F.back * soft * (x.boss ? 0.5 : 1)); x.slowPct = Math.max(x.slowLeft > 0 ? x.slowPct ?? 0 : 0, F.slow); x.slowLeft = Math.max(x.slowLeft ?? 0, F.sec); }
    for (const x of s.field.filter(up)) x.gauge = Math.min(1, (x.gauge ?? 0) + F.haste * soft); A.line?.(F.line * soft);
  }
  blow(e, base * F.x * z);
  if (r.fam === 'burst') for (const x of near) blow(x, base * F.x * F.near * z);
  if (r.fam === 'spread') for (const x of es) { if (x !== e) blow(x, base * F.x * z); if (up(x)) { x.burnDps = Math.max(x.burnLeft > 0 ? x.burnDps ?? 0 : 0, base * F.dot * z / F.sec); x.burnLeft = Math.max(x.burnLeft ?? 0, F.sec); x.burnBy = u.uid; } }
  if (r.fam === 'heal') { const us = s.field.filter(up); for (const x of us) heals.push({ uid: x.uid, amt: A.healA(x, x.maxHp * F.pct / 100 * soft, u, r.name) }); const low = [...us].sort((a, b) => life(a) - life(b))[0]; if (low) A.shield?.(low, F.shield * soft, u, r.name); }
  if (r.fam === 'same') A.ult?.(u, F.ult);
  const key = r.id === 'same' ? 'same:' + r.a : r.id;
  if (!auto) { const L = s.relay.log.keys; L[key] = (L[key] ?? 0) + 1; s.relay.open.keys.push(key); (s.reactRun ??= {})[key] = (s.reactRun[key] ?? 0) + 1; if (taste) { (s.tasteRun ??= {})[e.id + ':' + r.fam] = taste; } }
  const first = !auto && !!s.reactN && !s.reactN[key]; if (!auto && s.reactN) s.reactN[key] = (s.reactN[key] ?? 0) + 1;
  return { key, fam: r.fam, name: r.name, a: r.a, b: r.b, taste, first, hits, heals, sum: hits.reduce((q, h) => q + h.dmg, 0), at: e.eid };
}
export function closeRelay(s, data) {
  const r = s.relay, o = r?.open; if (!o) return; r.open = null; r.v = 0; r.aim = null; const L = r.log;
  if (o.auto) L.auto++; else { L.chains++; L.best = Math.max(L.best, o.n); L.just += o.just; } L.dmg += o.dmg;
  if (!o.auto) { const q = (s.relayRun ??= { chains: 0, best: 0, just: 0 }); q.chains++; q.best = Math.max(q.best, o.n); q.just += o.just; }
  s.events.push({ type: 'relayEnd', n: o.n, just: o.just, keys: o.keys, dmg: Math.round(o.dmg), auto: o.auto }); void data;
}
/** 매 틱 */
export function tickRelay(s, data, d, A) {
  const r = s.relay; if (!r || s.phase !== 'fight' || s.charging) return; const R = relayCfg(data), o = r.open;
  if (r.aim != null && !foesOf(s).some((e) => e.eid === r.aim)) r.aim = null;
  if (o) {
    if (!foesOf(s).length) return closeRelay(s, data);
    if (s.time < o.until) return; if (!o.auto) return closeRelay(s, data);
    const p = relayBest(s, data, A); if (!p || !relayTap(s, data, p.uid, A, { auto: true }).ok) closeRelay(s, data); return;
  }
  if (r.v < 1) { r.v = Math.min(1, r.v + d * (r.quick ?? 1) / R.fill); if (r.v < 1) return; }
  if (r.readyAt == null) { if (!relayPicks(s, data, A).length) return; r.readyAt = s.time; s.events.push({ type: 'relayReady' }); }
  if (R.auto.on && s.time - r.readyAt >= R.auto.wait && !(A.busy?.() ?? false)) { const p = relayBest(s, data, A); if (p) relayTap(s, data, p.uid, A, { auto: true }); }
}
