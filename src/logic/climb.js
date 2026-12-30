// 오르기(2026-12-30 사용자 "져도 배우면서 다시 도전하면 전진할 수 있게"): 진 판이 헛되지 않게 하는 셋
//  ① 배움: 지면 '진 까닭'에 맞는 배움이 하나 자람. 그 스테이지에서만 계속 통함(세 단계). 여러 번 지면 두 개씩
//  ② 깃발: 몇 교전마다 깃발이 꽂힘. 지면 그때의 팀 그대로 깃발에서 다시(체력·생명은 가득). 다시 할 때마다 지원군(공짜 보상)이 하나씩 늘어, 같은 팀으로 같은 벽에 또 부딪히지 않음. 깃발로 깨면 별은 하나까지
//  ③ 교전 평가: 이긴 교전마다 S·A·B·C(빠르기 · 덜 다침 · 이어치기). 잘 싸울수록 금화를 조금 더
// 재 보니(tools/climb-sim.mjs, 처음 하는 아이처럼) 2스테이지를 여덟 번 도전해도 절반이 못 깼고, 지는 곳은 늘 열 번째 교전쯤이라 한 판을 거의 다 하고 처음부터였음.
// 숫자만 다룸. 값은 CLIMB, 바꾸려면 config.gauntlet.climb. 시험 tests/climb.test.js · 그림 scenes/defeatUi.js
import { snapshotRun, restoreRun } from './runSave.js';
import { hitsPair, tasteWeak } from './relayInfo.js';
import { josa } from './josa.js';

export const CLIMB = {
  on: true, max: 3, twiceFrom: 3,          // 배움 단계 · 같은 스테이지에서 이만큼째 질 때부터 두 개씩
  cards: {          // v = 단계마다 값(%)
    gate: { name: '문단속', icon: '🏰', v: [18, 32, 45], text: '성문이 {a}% 더 튼튼해요' },
    wall: { name: '버티기', icon: '🛡', v: [8, 14, 20], text: '앞줄이 {a}% 덜 아파요' },
    back: { name: '뒤 지키기', icon: '💚', v: [10, 18, 26], text: '뒤 친구가 {a}% 덜 아파요' },
    time: { name: '서두르기', icon: '⚔', v: [5, 9, 13], text: '모두 {a}% 더 세게 쳐요' },
    boss: { name: '보스 버릇 읽기', icon: '👑', v: [8, 14, 20], w: [6, 10, 14], text: '보스에게 {a}% 덜 아프고 {b}% 더 세게 쳐요' },
    weak: { name: '기초 체력', icon: '🍖', v: [4, 7, 10], w: [3, 5, 7], text: '모두 {a}% 덜 아프고 {b}% 더 세게 쳐요' },
    eye: { name: '눈썰미', icon: '✨', v: [12, 22, 32], text: '이어치기 기운이 {a}% 더 빨리 차요' },
    pals: { name: '길동무', icon: '💰', v: [15, 28, 40], text: '금화 {a}을 더 들고 시작해요' },
  },
  next: ['wall', 'time', 'gate', 'back', 'weak', 'boss', 'eye', 'pals'],          // 맞는 것이 다 자랐으면 이 차례로
  flags: { 8: [4, 7], 12: [4, 8, 11] }, tiers: ['normal'], aid: [1, 2, 3],          // 교전 수마다 깃발 자리(이 번호의 교전 앞, 0부터) · 깃발이 있는 난이도(하드부터는 '한 번 지면 끝'이 맛이라 없음) · 같은 깃발에서 다시 할 때마다 공짜로 더 고르는 보상 수
  rank: { time: [22, 75], boss: [32, 100], hurt: [0.3, 1.9], pay: { S: 10, A: 5, B: 2, C: 0 }, at: { S: 82, A: 62, B: 40 } },
};
const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b ?? {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] ?? {}, v) : v; return o; };
let from = null, made = null;
export function climbCfg(data) { const c = data?.config?.gauntlet?.climb ?? null; if (made && from === c) return made; from = c; return (made = c ? merge(CLIMB, c) : CLIMB); }
const tierOf = (s) => s?.tier ?? (s?.hard ? 'hard' : 'normal');
/** 보통 스테이지에서만(덱 대결 · 무제한 · 일일 도전은 모두 같은 조건이라 없음) */
export const climbOn = (s, data) => climbCfg(data).on && !s.duel && !s.endless && !s.daily && !s.special && !s.prologue;

// ── ① 배움 ──
export const learnKey = (stageId, tier = 'normal') => (tier === 'normal' ? stageId : stageId + '@' + tier);
export const learnOf = (save, stageId, tier = 'normal') => ({ ...(save?.learn?.[learnKey(stageId, tier)] ?? {}) });
const lv = (s, k) => Math.max(0, Math.min(3, s?.learn?.[k] ?? 0));
const val = (C, k, n, w = 'v') => (n > 0 ? C.cards[k][w]?.[n - 1] ?? 0 : 0);
export const learnText = (data, k, n) => { const C = climbCfg(data), c = C.cards[k]; return c.text.replace('{a}', val(C, k, n)).replace('{b}', val(C, k, n, 'w')); };
/** 교전이 시작될 때: 성문과 이어치기 기운 */
export function beginLearn(s, data) {
  s.firstDown = null; if (!climbOn(s, data) || !s.learn) return; const C = climbCfg(data), g = s.hanta?.gate?.u, a = val(C, 'gate', lv(s, 'gate')), b = val(C, 'eye', lv(s, 'eye'));
  if (g && a) { g.max = Math.round(g.max * (1 + a / 100)); g.hp = g.max; } if (s.relay && b) { s.relay.quick = 1 + b / 100; s.relay.v = Math.min(1, s.relay.v * s.relay.quick); }
}
/** 우리가 받는 피해 배수. front = 앞줄(탱커)인가 */
export function learnTaken(s, data, front, src) {
  if (!s.learn) return 1; const C = climbCfg(data); let k = 1 - val(C, 'weak', lv(s, 'weak')) / 100; k *= 1 - val(C, front ? 'wall' : 'back', lv(s, front ? 'wall' : 'back')) / 100; if (src?.boss) k *= 1 - val(C, 'boss', lv(s, 'boss')) / 100; return k;
}
/** 우리가 주는 피해 배수 */
export function learnDmg(s, data, e) { if (!s.learn) return 1; const C = climbCfg(data); return (1 + val(C, 'time', lv(s, 'time')) / 100) * (1 + val(C, 'weak', lv(s, 'weak'), 'w') / 100) * (e?.boss ? 1 + val(C, 'boss', lv(s, 'boss'), 'w') / 100 : 1); }
export const learnGold = (learn, data) => val(climbCfg(data), 'pals', Math.min(3, learn?.pals ?? 0));

/** 진짜 진 까닭: { key 배움, why 한 줄, tip 다음에 해 볼 것 하나 }. known = 알아낸 보스 약점('보스:갈래' → 1·−1) */
export function rootCause(s, data, known = {}) {
  const spec = s.plan?.[s.enc], g = s.hanta?.gate?.u, by = g?.by ?? {}, sum = (by.sneak ?? 0) + (by.siege ?? 0), W = (key, why, tip) => ({ key, why: josa(why), tip: josa(tip) });
  const boss = spec?.boss ? s.enemies?.find((e) => e.id === s.stage?.boss && e.hp > 0) : null;
  if (boss) {
    const left = Math.max(1, Math.ceil(boss.hp * 100 / boss.maxHp)), fam = tasteWeak(data, boss), seen = fam && known[boss.id + ':' + fam] > 0, pair = seen ? hitsPair(data, (s.field ?? []).concat(s.bench ?? []).filter(Boolean), fam) : null;
    return W('boss', `${boss.name}, 체력이 ${left}% 남았어요`, seen ? (pair ? josa(`약점은 「${data.reactions.fams[fam].name}」! ${pair.names[0]} 다음에 ${pair.names[1]}을(를) 이으면 「${pair.r.name}」 반응이 터져요`) : `약점은 「${data.reactions.fams[fam].name}」이에요. 그 반응을 내는 친구를 덱에 넣어 봐요`) : '이어치기로 여러 반응을 써 봐요. 노란 글씨가 뜨면 그게 약점이에요');
  }
  if (sum > 0 && (by.sneak ?? 0) / sum >= 0.45 && g.hp <= 0) return W('gate', '몰래 온 적이 성문을 무너뜨렸어요', '성문으로 뛰어가는 적이 보이면 「성문 방어」를 눌러 탱커를 불러요');
  if (s.noWall) return W('wall', '앞을 막아 줄 친구가 없었어요', '곰 · 들소 같은 막는 친구를 맨 앞줄에 세워요');
  if (s.timeUp) return W('time', '시간 안에 못 끝냈어요', '적이 뭉쳤을 때 돌격하고, 바로 이어치기를 써요');
  if (s.relay && !(s.relayRun?.chains > 0) && (s.enc ?? 0) >= 3) return W('eye', '이어치기를 한 번도 안 썼어요', '친구들이 빛나면 차례로 눌러요. 혼자 치는 것보다 두 배는 세요');
  if (s.firstDown === 'bruiser') return W('wall', '막는 친구가 가장 먼저 쓰러졌어요', '큰 공격이 오면 번쩍이는 탱커를 눌러 버티게 하고, 뒤에 응원 친구를 세워요');
  if (s.firstDown) return W('back', '뒤 친구가 먼저 쓰러졌어요', '빨간 고리가 뜬 친구를 누르거나, 막는 친구를 하나 더 세워요');
  if (g && g.hp <= 0) return W('gate', '성문이 먼저 무너졌어요', '차원문 쪽으로 너무 밀고 나가면 성문이 비어요. 가끔 「성문 방어」를 눌러요');
  return W('weak', '힘이 조금 모자랐어요', '같은 동물끼리 합치고 먹이를 줘서 한 단계 키워요');
}
/** 졌을 때 배움을 하나(여러 번 졌으면 둘) 키움. 돌려주는 값 [{ key, from, to }] */
export function learnFrom(save, s, data, key) {
  const C = climbCfg(data); if (!climbOn(s, data) || s.quit || s.result === 'clear') return [];
  const id = learnKey(s.stage.id, tierOf(s)), L = ((save.learn ??= {})[id] ??= {}); L.n = (L.n ?? 0) + 1; const out = [];
  for (let i = 0; i < (L.n >= C.twiceFrom ? 2 : 1); i++) { const k = [key, ...C.next].find((q) => C.cards[q] && (L[q] ?? 0) < C.max && !out.some((o) => o.key === q)); if (!k) break; const was = L[k] ?? 0; L[k] = was + 1; out.push({ key: k, from: was, to: was + 1 }); }
  return out;
}

/**
 * 발자취: 스테이지마다 몇 번 도전했고 어디서 멈췄나. 지도 안내판에 보이고, 아이들이 어디서 그만두는지 셀 때 씀(저장 안에만 있음)
 * { n 도전 · of 교전 수 · far 가장 멀리 간 교전 · win 몇 번째에 처음 깼나 · at 진 자리 { 교전: 번 } · why 진 까닭 { 배움: 번 } · q 스스로 나간 자리 { 교전: 번 } }
 */
export function noteTrail(save, s, data) {
  if (!climbOn(s, data) || s.lesson || !s.plan?.length) return null; const t = ((save.trail ??= {})[learnKey(s.stage.id, tierOf(s))] ??= { n: 0, far: 0 }), clear = s.result === 'clear', e = clear ? s.plan.length : (s.enc ?? 0) + 1, add = (k, x) => { (t[k] ??= {})[x] = (t[k][x] ?? 0) + 1; };
  t.n++; t.of = s.plan.length; t.far = Math.max(t.far, e); if (clear) t.win ??= t.n; else if (s.quit) add('q', e); else { add('at', e); add('why', s.root?.key ?? 'weak'); } return t;
}
export const trailOf = (save, stageId, tier = 'normal') => save?.trail?.[learnKey(stageId, tier)] ?? null;

// ── ② 깃발 ──
/** 이 판에서 깃발이 꽂히는 교전 번호들(0부터, 그 교전 앞) */
export const flagsOf = (total, data) => climbCfg(data).flags[total] ?? [Math.round(total / 3), Math.round(total * 2 / 3), total - 1].filter((x, i, a) => x > 0 && a.indexOf(x) === i);
/** 지금(정비에 막 들어옴) 깃발을 꽂을 때인가 */
export const flagDue = (s, data) => climbOn(s, data) && climbCfg(data).tiers.includes(tierOf(s)) && s.phase === 'regroup' && !s.prelude && !s.tutorial && !s.result && flagsOf(s.plan.length, data).includes(s.enc) && !(s.flagSet === s.enc);
export function setFlag(save, s) { s.flagSet = s.enc; save.flag = { stageId: s.stage.id, tier: tierOf(s), enc: s.enc, of: s.plan.length, at: Date.now(), used: s.flagUsed ?? 0, tries: 0, snap: snapshotRun(s) }; return save.flag; }
/** 이 깃발에서 다시 하면 오는 지원군(공짜 보상) 수. next = 다음에 다시 할 때 */
export const flagAid = (f, data, next = false) => { const A = climbCfg(data).aid, n = (f?.tries ?? 0) + (next ? 1 : 0); return n > 0 ? A[Math.min(n, A.length) - 1] ?? 0 : 0; };
export const flagOf = (save, stageId, tier = null) => (save?.flag && save.flag.stageId === stageId && (tier == null || save.flag.tier === tier) ? save.flag : null);
export const dropFlag = (save, stageId = null) => { if (save?.flag && (stageId == null || save.flag.stageId === stageId)) delete save.flag; };
/** 깃발에서 다시: 그때의 팀 그대로, 체력과 생명은 가득. 못 읽으면 null */
export function fromFlag(save, data) {
  const f = save?.flag, s = f ? restoreRun(f.snap, data) : null; if (!s || s.phase !== 'regroup' || s.stage.id !== f.stageId || !Array.isArray(s.field) || !s.field.length || !s.plan?.[s.enc]) return null;
  s.flagUsed = f.used = (f.used ?? 0) + 1; f.tries = (f.tries ?? 0) + 1; s.life = s.maxLife ?? s.life; const old = s.learn ?? {}; s.learn = learnOf(save, f.stageId, f.tier); s.gold += Math.max(0, learnGold(s.learn, data) - learnGold(old, data)); s.reactN = { ...(save.reacts ?? {}) };
  for (const u of [...s.field, ...s.bench]) if (u) { u.down = false; u.resting = false; u.injured = 0; if (u.maxHp) u.hp = u.maxHp; u.stunLeft = 0; } return s;
}

// ── ③ 교전 평가 ──
/** 이긴 교전 하나의 점수 { rank, score, parts: { time, hurt, relay } } */
export function rankFight(s, data) {
  const R = climbCfg(data).rank, spec = s.plan?.[s.enc], [a, b] = spec?.boss ? R.boss : R.time, u = (x) => Math.max(0, Math.min(1, x)), team = s.field.concat(s.bench ?? []).filter((x) => x && s.clBook?.[x.uid]), full = team.reduce((q, x) => q + (x.maxHp ?? 0), 0), taken = team.reduce((q, x) => q + (s.clBook[x.uid].taken ?? 0), 0);
  const time = 40 * u((b - s.encTime) / (b - a)), hurt = 30 * u((R.hurt[1] - taken / Math.max(1, full)) / (R.hurt[1] - R.hurt[0])), L = s.relay?.log, relay = !s.relay || (!L.chains && s.encTime < 9) ? 18 : Math.min(30, (L.best >= 6 ? 30 : L.best >= 5 ? 26 : L.best >= 4 ? 21 : L.best >= 3 ? 15 : L.best >= 2 ? 8 : 0) + 2 * Math.min(6, L.just));
  const score = Math.round(time + hurt + relay), rank = score >= R.at.S ? 'S' : score >= R.at.A ? 'A' : score >= R.at.B ? 'B' : 'C'; return { rank, score, parts: { time: Math.round(time), hurt: Math.round(hurt), relay: Math.round(relay) }, pay: R.pay[rank] ?? 0 };
}
