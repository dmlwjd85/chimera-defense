import { interceptVolley } from './siegeVolley.js';
// 한타 전장(2026-12-26 "3개의 길이 전략이 될 지 피곤함이 될지 … 롤 한타 하는 것처럼 하는게 좋을 것 같아" → "진행").
// 교전 하나 = 한타 한 번. 세 길·길 지휘·표적 찍기 대신 단추 하나(돌격!)를 '언제' 누르나가 전략.
//  ① 대치 face: 탱커끼리 보물 앞에서 밀고, 쏘는 친구는 쏘고, 발 빠른 친구는 위·아래 옆구리에서 노려봄. 적은 보물을 만지려고 모였다 흩어졌다 함
//  ② 한타 clash: 돌격! 하면 모두 한꺼번에 덮침. 좋은 때(뭉침·빈틈·우리가 앞섬)가 많이 겹칠수록 셈
//  ③ 보물: 한타에서 앞선 쪽이 차지해 그 땅의 힘을 한 번 씀(상대 발을 그 땅의 것이 붙잡음: 덩굴·모래·얼음 …, scenes/hantaLook.js)
// 숫자만 다룸(Phaser 없음, 시험 tests/hanta.test.js). 값은 config.gauntlet.hanta. 그림은 scenes/hantaStage.js
import { tacticAt } from './enemyOrders.js';
import { relayGainOf } from './relay.js';
import { sneaking, eyedBy } from './siege.js';   // 문을 털러 간 적은 한타에 없으므로 돌격·보물에 안 맞음
const cap = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
const up = (x) => x.hp > 0 && !x.down && !x.resting;
const smooth = (t) => t * t * (3 - 2 * t);

/** 화면 자리의 기준(발 높이 px, tools/scenery/floor.py의 YARD와 같은 마당): 위 옆길 · 가운데 · 아래 옆길 · 보물 */
export const HANTA_FEET = { top: 356, mid: 474, bot: 556, prize: 402, min: 330, max: 560 };

/** 이 스테이지가 한타 전장인가. stages가 비어 있으면 모든 스테이지(2026-12-30 "세갈래길 없어도 돼. 박진감 넘치는 한타를 위해서"). 덱 대결(arena)은 제 전장을 씀 */
export const hantaOn = (g, stageId) => !!g?.hanta?.on && stageId !== 'arena' && (!g.hanta.stages?.length || g.hanta.stages.includes(stageId));

/** 길에서 쓰던 유물이 한타에서 하는 일(2026-12-30). 이름표는 relics.json의 eco lane_* · 깃발(cmdPlus). 값은 config.gauntlet.hanta.perk */
export const PERKS = ['boots', 'snare', 'oath', 'feather', 'pack', 'bastion'];
const up2 = (s) => s.field.filter((u) => up(u) && u.seat != null);
/** 보호막: 한 마리(가장 다친 친구) 또는 모두 */
export function perkShield(s, kind, all) { const h = s.hanta, L = up2(s).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp), T = all ? L : L.slice(0, 1); h.perks[kind] = false; for (const u of T) { u.shieldT = Math.max(u.shieldT ?? 0, s.time + h.H.perk[kind]); u.shieldBy = null; } s.events.push({ type: 'perk', kind, ids: T.map((u) => u.uid) }); }

export function beginHanta(s, g, perks = {}) {
  s.hanta = null; if (s.duel || !hantaOn(g, s.stage?.id)) return;
  const H = g.hanta;
  s.hanta = { beat: 'face', ready: true, readyAt: 0, used: 0, q: null, at: null, pace: { u: [1, 0], e: [1, 0] }, hurtT: 0, solo: { u: false, e: false },
    phase: s.rng() * H.gather.every * 0.5, gather: 0, reach: 0, grab: 0, owner: null, signs: { crowd: false, spent: false, ahead: false }, perks: { banner: 0, ...perks }, H };
}

/**
 * 우리 동물을 화면에서 몇 배로 키우나(2026-12-28 "우리 동물을 1.6배쯤 크게"). 규칙에는 영향 없음.
 * sizes = 싸우는 친구들의 몸 크기(config.gauntlet.bodySize, 화면 px). 몸 넓이를 다 더해서 마당(room)이 넉넉하면 k배, 붐비면 겹치지 않을 만큼만, 적어도 min배
 */
export function bigOf(H, sizes) {
  const B = H?.big; if (!B || !sizes.length) return 1;
  return Math.max(B.min, Math.min(B.k, Math.sqrt(B.room / sizes.reduce((a, x) => a + x * x, 0))));
}

/** 적이 보물 곁에 얼마나 모였나 0~1: 흩어져 있다가 모여들고, 잠깐 머문 뒤 물러남 */
export function gatherAt(t, G) {
  const c = ((t % G.every) + G.every) % G.every, a = G.every - G.hold - 2 * G.walk;
  if (c < a) return 0; if (c < a + G.walk) return smooth((c - a) / G.walk);
  if (c < a + G.walk + G.hold) return 1; return 1 - smooth((c - a - G.walk - G.hold) / G.walk);
}

/** 지금이 얼마나 좋은 때인가: { crowd 적이 뭉침, spent 적이 방금 힘을 씀, ahead 우리 탱커가 밀어붙임 } */
export function hantaSigns(s) {
  const h = s.hanta, H = h.H, foes = s.enemies.filter(up), fresh = foes.filter((e) => e.style !== 'skirm' || h.beat !== 'face'), eyed = eyedBy(s, 'u');
  const tired = fresh.filter((e) => (e.gauge ?? 0) < H.spent.gauge || e.stunLeft > 0 || eyed && !(s.clashes ?? []).some((c) => c.eid === e.eid)).length;      // 빈집털이에 한눈판 적도 빈틈
  const push = (s.clashes ?? []).reduce((a, c) => a + c.push, 0);
  return { crowd: h.gather > 0.6, spent: (h.slamT ?? 0) > s.time || (s.encTime > (H.spent.after ?? 0) && fresh.length > 0 && tired / fresh.length >= H.spent.share), ahead: (s.clashes ?? []).length > 0 && push > H.ahead };
}
export const hantaScore = (s) => { const q = hantaSigns(s); return +q.crowd + +q.spent + +q.ahead; };

/** 왜 지금 돌격할 수 없나(null = 할 수 있음) */
export function rushBlock(s) {
  const h = s.hanta; if (!h) return 'off'; if (s.phase !== 'fight' || s.charging) return 'notFight';
  if (!h.ready) return 'wait'; return s.enemies.some(up) ? null : 'noTarget';
}
/** 돌격! 모두 한꺼번에 덮침. 좋은 때(0~3)만큼 적이 휘청이고 우리가 세짐. 너무 이르면(0) 되레 맞음 */
export function rush(s) {
  const why = rushBlock(s); if (why) return { ok: false, reason: why };
  const h = s.hanta, R = h.H.rush, signs = hantaSigns(s), q = +signs.crowd + +signs.spent + +signs.ahead;
  interceptVolley(s);
  h.ready = false; h.used++; s.rushes = (s.rushes ?? 0) + 1; h.q = q; h.at = s.time; h.readyAt = s.time + (h.gate || s.enemies.some((e) => up(e) && e.boss) ? Math.max(R.again / 2, R.again - (h.perks.banner ? h.H.perk.banner * h.perks.banner : 0)) : Infinity); open(s, 'u');
  if (h.perks.oath) perkShield(s, 'oath', false);
  for (const u of s.field) if (up(u)) { u.gauge = Math.max(u.gauge ?? 0, q ? 1 : 0.6); if (u.stage === 'spirit' || u.kind === 'chimera') u.beatN = 9; }   // 영물·키메라는 돌격하자마자 스킬부터(kits.js)
  for (const e of s.enemies) if (up(e) && !sneaking(s, e)) { const st = R.stun[q] * (e.boss ? R.boss : 1); if (st > 0) { e.stunLeft = Math.max(e.stunLeft ?? 0, st); e.gauge = Math.max(0, (e.gauge ?? 0) - R.drain[q]); } }
  if (R.dmg[q]) s.allyBuffs.push({ stat: 'dmg', percent: R.dmg[q], left: R.dur });
  if (!q) h.hurtT = s.time + R.dur * 0.6;
  if (q >= 2 && s.ward?.left > 0) { s.ward.left--; s.events.push({ type: 'wardHit', eid: s.ward.eid, left: s.ward.left }); }   // 좋은 때의 돌격은 보스 결계도 한 겹 깸
  h.grab = cap(h.grab + R.grab[q]);
  if(s.arc&&q>=2)s.mana=Math.min(s.dataRef?.config.spells?.max??100,s.mana+5);
  if (s.dataRef) relayGainOf(s, s.dataRef, 'rush', q);          // 좋은 때의 돌격은 이어치기 기운도 채움 → 돌격 뒤에 바로 이어치기
  s.events.push({ type: 'rush', side: 'u', q, signs });
  return { ok: true, q };
}
/** 한타가 벌어짐. side = 먼저 덮친 쪽 */
function open(s, side) { const h = s.hanta; if (h.beat === 'clash') return; h.beat = 'clash'; h.openAt = s.time; h.first = side; for (const x of side === 'u' ? s.enemies : s.field) x.diveMark = null; }

/** 대치 중에 기다리는가: 발 빠른 근접 딜러는 양쪽 모두 옆구리에서 때를 봄 */
export const holdsBack = (s, x, style) => s.hanta?.beat === 'face' && style === 'skirm' && !s.hanta.solo[x.uid != null ? 'u' : 'e'];
/** 대치 중에는 서로 떠보기만 함(피해 배수) */
export const hantaCalm = (s) => (s.hanta?.beat === 'face' ? s.hanta.H.calm : 1);
/** 대치 중에 옆구리에서 기다리는 상대는 아직 못 노림. 그런 상대뿐이면 그대로 */
export function inReach(s, list, style) { if (s.hanta?.beat !== 'face') return list; const L = list.filter((x) => !holdsBack(s, x, style(x))); return L.length ? L : list; }
/** 행동 게이지가 차는 빠르기(보물의 힘에 걸리면 느려짐) */
export function hantaPace(s, x) { const h = s.hanta; if (!h) return 1; const [k, until] = h.pace[x.uid != null ? 'u' : 'e']; return s.time < until ? (x.boss ? 1 - (1 - k) * 0.4 : k) : 1; }
/** 우리가 받는 피해 배수(때 이른 돌격 뒤 잠깐) */
export const hantaTaken = (s) => (s.hanta && s.time < s.hanta.hurtT ? 1 + s.hanta.H.rush.hurt / 100 : 1);

export function tickHanta(s, dt, style) {
  const h = s.hanta; if (!h || s.phase !== 'fight' || s.charging) return;
  const H = h.H, us = s.field.filter(up), es = s.enemies.filter(up);
  // 대치 중에 한쪽이 다 쓰러지면 기다릴 상대가 없음 → 바로 몰려감(2026-12-28: 돌격 전에 적을 다 잡으면 아무도 차원문을 안 치고 90초를 서 있다가 졌음)
  if (!us.length || !es.length) { if (h.beat === 'face' && (us.length || es.length)) open(s, us.length ? 'u' : 'e'); return; }
  const approach=tacticAt(s);
  const deadline=approach==='middle'?3.6:approach==='gate'?4.2:H.wait;
  if (s.orders?.key==='cycle' && ['middle','medic','gate'].includes(approach) && approach!==h.lastOrder) {
    h.lastOrder=approach;
    s.events.push({type:'changeOrder',name:{middle:'중앙 총돌격',medic:'치료사 급습',gate:'성문 직행'}[approach]});
  }
  h.phase += dt; h.solo = { u: us.every((x) => style(x) === 'skirm'), e: es.every((x) => x.style === 'skirm') };   // 앞에 설 친구가 없으면 기다리지 않음
  const want = h.beat === 'face' ? gatherAt(h.phase, H.gather) : 0.55 + 0.45 * gatherAt(h.phase, H.gather); h.gather += (want - h.gather) * Math.min(1, dt * 6);
  // 적이 모일 때마다 보물이 조금씩 적 쪽으로: 마냥 기다리면 손해
  if (h.beat === 'face') h.grab = cap(h.grab - (h.gather > 0.6 ? H.gather.take * dt * (approach==='prize'?2.1:1) : 0));
  else {
    const w = (x) => (x.boss ? 2.2 : 1) * (0.35 + 0.65 * x.hp / x.maxHp) * (x.stunLeft > 0 ? 0.35 : 1), A = us.reduce((a, x) => a + w(x), 0), B = es.reduce((a, x) => a + w(x), 0)*(approach==='prize'?1.25:1);
    const push = (s.clashes ?? []).reduce((a, c) => a + c.push, 0) / Math.max(1, (s.clashes ?? []).length); h.grab = cap(h.grab + ((A - B) / (A + B) * H.prize.rate + push * H.prize.push) * dt);
  }
  h.signs = hantaSigns(s);
  if (h.beat === 'face' && s.encTime >= deadline) { open(s, 'e'); h.grab = cap(h.grab - H.late.grab); h.hurtT = s.time + H.late.dur; for (const e of es) e.gauge = Math.max(e.gauge ?? 0, e.style === 'skirm' ? 1 : e.gauge ?? 0); s.events.push({ type: 'rush', side: 'e', q: 0 }); }
  if (!h.ready && s.time >= h.readyAt) { h.ready = true; s.events.push({ type: 'rushReady' }); }
  if (!h.owner && Math.abs(h.grab) >= 1) {
    h.ownAt = s.time; const side = (h.owner = h.grab > 0 ? 'u' : 'e'), P = H.prize, free = side === 'e' && h.perks.feather; if (!free) h.pace[side === 'u' ? 'e' : 'u'] = [1 - P.slow / 100, s.time + P.dur];
    for (const x of free ? [] : (side === 'u' ? es : us).filter((x) => !sneaking(s, x))) { x.stunLeft = Math.max(x.stunLeft ?? 0, P.stun * (x.boss ? 0.35 : 1)); x.frozenT = s.time + P.dur; }
    const recharge = side==='u' && !!h.volley && !h.volley.barrier;
    if (recharge) h.volley.barrier=true;
    let mana=0;
    if(side==='u' && s.campaignOrders && !h.firstPrize) {
      const cap=s.dataRef?.config.spells?.max ?? 100;
      mana=Math.min(15,Math.max(0,cap-s.mana));
      s.mana+=mana;
      h.firstPrize=true;
    }
    s.events.push({ type: 'prize', side, recharge, mana, ids: free ? [] : (side === 'u' ? es : us).map((x) => x.eid ?? x.uid), free: !!free });
  }
}

// The owner is locked until the next contest. The movement penalty expires
// earlier, and the feather can prevent it altogether.
export function prizeStatus(s) {
  const h=s.hanta, side=h?.owner;
  if (!side || s.phase!=='fight') return null;
  const [pace,until]=h.pace[side==='u'?'e':'u'];
  const left=pace<1 ? Math.max(0,until-s.time) : 0;
  return {side,seconds:Math.ceil(left),remaining:Math.min(1,left/h.H.prize.dur)};
}
