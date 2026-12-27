// 서로 지키기(2026-12-27 사용자 "탱커의 주 임무는 우리 딜러와 서포터를 지키는건데 탱커끼리만 힘싸움 하고 있으니까 맥빠지네",
//  "내 동물들이 서로 지키고 도우며 몬스터와 싸우는 장면을 흐뭇하게 조마조마하게 지켜보는 재미").
//  ① 노림 raid: 적 하나가 몇 초마다 우리 딜러·서포터를 콕 집어 달려듦(warn초 먼저 티를 냄)
//  ② 지킴 cover: 손이 닿는 탱커가 뛰어들어 대신 맞음(taken배). 힘싸움 중이면 뿌리치고 감. 때리러 온 적은 튕겨 나가고 다음 한 방은 탱커에게
//  ③ 보답 thanks: 지켜 준 친구가 바로 그 적에게 되갚음(다음 공격 +pay%)
//  ④ 이번엔 내가 repay: 지친 탱커를 때리려는 적을, 지켜진 적 있는 딜러가 떼어 냄
//  ⑤ 힘싸움은 교전을 여는 한판: max초가 지나면 떨어져 rest초 동안 안 맞붙음. 그동안 탱커는 친구 앞에 섬
// 숫자만 다룸(Phaser 없음, 시험 tests/bodyguard.test.js). 값은 BG, 바꾸려면 config.gauntlet.bodyguard. 재기 tools/guard-sim.mjs
export const BG = {
  on: true,
  raid: { first: 3.4, every: [3.2, 4.4], warn: 0.55, gauge: 0.4, retry: 0.5, power: 2.2 },
  block: 0.8, stray: 0.5, busy: 0.9, native: 1.1,      // 노림·그냥 온 공격을 막을 확률 · 힘싸움 중이면 곱 · 지키기 작전이면 곱
  cd: 2, reach: 330, taken: 0.85, bounce: 0.55, bossBounce: 0.2, hold: 5,
  pay: 20, payGauge: 0.35,
  repay: { hp: 0.4, chance: 0.6, cd: 7, dmg: 0.7, stun: 0.5 },
  close: 0.34,      // 지켜 준 친구의 체력이 이 아래였으면 '아슬아슬'
  clash: { max: 6, rest: 5.5, part: 1.8, near: 0.7 },
};
const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b ?? {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] ?? {}, v) : v; return o; };
let from = null, made = null;
export function guardCfg(data) { const c = data?.config?.gauntlet?.bodyguard ?? null; if (made && from === c) return made; from = c; return (made = c ? merge(BG, c) : BG); }

const up = (x) => !!x && x.hp > 0 && !x.down && !x.resting;
const life = (x) => x.hp / Math.max(1, x.maxHp ?? 1);
/** 이 교전에서 쓰나: 덱 대결(양쪽이 같은 규칙이어야 함)과 첫 스테이지의 첫 두 교전(배우는 중)은 예전 그대로 */
export const guardOn = (s, data) => guardCfg(data).on && !s.duel && !(s.tLevel === 0 && s.enc < 2);

export function beginGuard(s, data) {
  s.bg = guardOn(s, data) ? { at: guardCfg(data).raid.first * (0.8 + s.rng() * 0.4), n: 0, saved: 0 } : null;
  for (const u of [...s.field, ...(s.bench ?? [])]) if (u) { u.coverAt = u.clashRest = u.repayAt = -99; u.payTo = null; u.guarded = 0; u.wardUid = null; u.clashKeep = 0; }
}

const inClash = (s, x) => (s.clashes ?? []).some((c) => (x.uid != null ? c.uid === x.uid : c.eid === x.eid || (c.helpers ?? []).includes(x.eid)));
/** 빈집털이를 보낸 동안에는 적 탱커를 붙잡고 있는 게 일이라 힘싸움을 안 놓음 */
const tying = (s) => !!s.hanta?.sneak?.u;

/** 지킬 친구들(탱커가 아닌 우리 편) */
export const wards = (s, C) => s.field.filter((u) => up(u) && C.style(u) !== 'bruiser' && !C.away(u));

/** 매 틱: 누가 누구를 지키나 정하고, 때가 되면 적 하나가 뒤를 노리게 함. C = { style(u), away(x), can(e, u) 닿을 수 있나, near(tank, u) 지켜 줄 수 있나 } */
export function tickGuard(s, data, dt, C) {
  const b = s.bg; if (!b || s.phase !== 'fight' || s.charging) return;
  const B = guardCfg(data), W = wards(s, C), T = s.field.filter((u) => up(u) && C.style(u) === 'bruiser' && !C.away(u));
  for (const e of s.enemies) if (e.raidFor != null && !(up(e) && W.some((u) => u.uid === e.raidFor) && s.time < e.raidAt + 3.5)) { e.raidFor = null; b.at = s.encTime + B.raid.retry; }
  if (s.time - (b.postAt ?? -9) > 0.4) {      // 저마다 지킬 친구 하나: 노려지는 친구 → 아픈 친구. 탱커 둘이면 나눠 맡음
    b.postAt = s.time; const mark = new Set(s.enemies.map((e) => e.raidFor).filter((x) => x != null)), taken = new Set();
    for (const t of T) { const L = W.filter((u) => C.near(t, u)).sort((x, y) => mark.has(y.uid) - mark.has(x.uid) || taken.has(x.uid) - taken.has(y.uid) || (y.uid === t.wardUid) - (x.uid === t.wardUid) || life(x) - life(y)); t.wardUid = L[0]?.uid ?? null; if (L[0]) taken.add(L[0].uid); }
  }
  if (tying(s)) { for (const e of s.enemies) e.raidFor = null; b.at = Math.max(b.at, s.encTime + B.raid.retry); return; }      // 문을 털러 간 친구에게 모두 눈이 쏠려 있음
  if (s.encTime < b.at || !W.length || !T.length || s.enemies.some((e) => e.raidFor != null)) return;
  const KIND = { skirm: 3, ranged: 2, support: 0.6, bruiser: 1.4 }, foes = s.enemies.filter((e) => up(e) && !e.boss && !C.away(e) && !(e.stunLeft > 0) && !e.chase && !inClash(s, e) && (e.gauge ?? 0) >= B.raid.gauge && !(e.awayLeft > 0));
  const pairs = foes.flatMap((e) => W.filter((u) => C.can(e, u)).map((u) => ({ e, u, w: (KIND[e.style] ?? 1) * (1.6 - life(u)) * (u.uid === b.last ? 0.4 : 1) })));
  if (!pairs.length) { b.at = s.encTime + B.raid.retry; return; }
  let r = s.rng() * pairs.reduce((a, p) => a + p.w, 0); const { e, u } = pairs.find((p) => (r -= p.w) <= 0) ?? pairs[pairs.length - 1];
  e.raidFor = u.uid; e.raidAt = s.time + B.raid.warn; e.gauge = 1; e.pinnedBy = null; e.diveMark = null; b.last = u.uid; b.n++;
  b.at = s.encTime + B.raid.every[0] + s.rng() * (B.raid.every[1] - B.raid.every[0]);
  s.events.push({ type: 'prey', eid: e.eid, uid: u.uid, ranged: !!e.ranged });
}

/** 이 공격을 대신 맞아 줄 탱커(없으면 null). raid = 콕 집어 노린 공격 */
export function coverFor(s, data, e, t, C, raid = e.raidFor === t.uid) {
  if (!s.bg || !up(t) || C.style(t) === 'bruiser' || inClash(s, e)) return null;
  const B = guardCfg(data), L = s.field.filter((u) => u !== t && up(u) && C.style(u) === 'bruiser' && !C.away(u) && !(u.stunLeft > 0) && s.time - (u.coverAt ?? -99) >= B.cd && !(tying(s) && inClash(s, u)) && C.near(u, t));
  if (!L.length) return null;
  const u = L.sort((a, b) => inClash(s, a) - inClash(s, b) || (b.wardUid === t.uid) - (a.wardUid === t.uid) || life(b) - life(a) || a.uid - b.uid)[0];
  const p = (raid ? B.block : B.stray) * (inClash(s, u) ? B.busy : 1) * (C.guard(u) ? B.native : 1);
  return s.rng() < p ? u : null;
}

/** 힘싸움에서 떨어짐: 둘 다 rest초 동안 다시 안 맞붙음. 필살기 줄은 다음 힘싸움까지 남겨 둠 */
export function partClash(s, c, rest, why) {
  const u = s.field.find((x) => x.uid === c.uid); s.clashes = s.clashes.filter((x) => x !== c);
  if (u) { u.clashRest = s.time + rest; u.clashKeep = c.ult ?? 0; u.advance = false; }
  for (const id of [c.eid, ...(c.helpers ?? [])]) { const e = s.enemies.find((x) => x.eid === id); if (e) { e.clashRest = s.time + rest; e.advance = false; } }
  s.events.push({ type: 'clashPart', uid: c.uid, eid: c.eid, why });
}
/** 오래 끈 힘싸움: 승부가 거의 났거나, 누르고 있거나, 필살기가 다 찼거나, 보스를 붙잡고 있으면 그대로 */
export function tiredClash(s, data, c) {
  if (!s.bg || s.charging || tying(s)) return false; const K = guardCfg(data).clash; c.t0 ??= s.time;
  return s.time - c.t0 >= K.max && Math.abs(c.push) < K.near && !((c.held ?? -9) > s.time - 0.6) && !((c.ult ?? 0) >= 0.85) && !s.enemies.find((e) => e.eid === c.eid)?.boss;
}
export const resting = (s, x) => !!s.bg && (x.clashRest ?? -99) > s.time;
/** 맞붙을 적이 없을 때 앞으로 나가지 않고 친구 곁을 지키나: 지킬 친구가 있고 적 탱커가 아직 서 있으면 */
export const staysHome = (s, C) => !!s.bg && !s.collapse?.e && wards(s, C).length > 0 && s.enemies.some(up);
