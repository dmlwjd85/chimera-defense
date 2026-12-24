// 덱 대결 규칙(2026-12-25 사용자 "덱 대결 시뮬레이션 해보고 몰입할만한 요소들 찾아줘" → "전체 진행해줘").
// 시뮬레이션에서 왼쪽(나·방장)이 99% 이기던 것을 고치고, 선택으로 승부가 뒤집히게 하는 다섯 가지:
//  ① 공정: 오른쪽 덱은 '적' 규칙으로 싸워 종마다 약해지는 정도가 다름 → 종별 보정(foe) + 투지·함성은 양쪽 똑같이, 적 증원 없음
//  ② 작전 가위바위보: 🎯 노리기 > 💪 앞싸움 > 🛡 지키기 > 🎯 노리기. 둘이 숨기고 있다가 싸움이 시작될 때 함께 공개
//  ③ 천적: 종마다 센 상대 둘(생태·옛이야기). 천적을 때리면 피해가 큼
//  ④ 진 쪽 한 마리 교체: 후보 둘 가운데 하나
//  ⑤ 함성: 라운드마다 한 번. 밀릴수록 세짐. 그리고 막판(heat)에는 모두 세지고 회복이 줄어 시간 끝 판정이 적음
// 값은 모두 config.duel. 덱 대결(state.duel)에서만 쓰고 연전에는 아무 영향이 없음.

export const DUEL_PLANS = ['front', 'hunt', 'guard'];
export const PLAN_BEATS = { hunt: 'front', front: 'guard', guard: 'hunt' };
export const PLAN_ICON = { front: '💪', hunt: '🎯', guard: '🛡' };
export const PLAN_NAME = { front: '앞싸움', hunt: '노리기', guard: '지키기' };
export const PLAN_WHY = { hunt: '뒷줄부터 노려 앞줄을 헛손질하게 해요', front: '웅크린 벽을 힘으로 밀어붙여요', guard: '뛰어드는 적을 받아쳐요' };
export const BENCH_MAX = 2;

export const dcfg = (data) => data?.config?.duel ?? {};
/** 1 = a가 이김, −1 = b가 이김, 0 = 비김 */
export const planAdv = (a, b) => (PLAN_BEATS[a] === b ? 1 : PLAN_BEATS[b] === a ? -1 : 0);
/** 그 작전을 이기는 작전 */
export const planCounter = (p) => DUEL_PLANS.find((k) => PLAN_BEATS[k] === p) ?? 'front';

// ---------- 천적 ----------
/** 종 목록(키메라는 두 재료) */
export const kindsOf = (x) => (!x ? [] : x.kind === 'chimera' || x.kind === 'weak' ? x.parts ?? [] : x.chimera ? x.chimera.parts ?? [] : [x.speciesId ?? x.animal].filter(Boolean));
/** att가 def의 천적이면 1, def가 att의 천적이면 −1, 아니면 0(서로 천적이면 0) */
export function preyTag(data, att, def) {
  const P = dcfg(data).prey ?? {}, a = Array.isArray(att) ? att : kindsOf(att), b = Array.isArray(def) ? def : kindsOf(def);
  const win = a.some((i) => b.some((j) => P[i]?.[j])), lose = b.some((i) => a.some((j) => P[i]?.[j]));
  return win === lose ? 0 : win ? 1 : -1;
}
/** 천적 까닭 한 줄(없으면 null) */
export const preyWhy = (data, a, b) => dcfg(data).prey?.[a]?.[b] ?? null;
/** 두 덱의 천적 짝: { good: [[내 종, 상대 종]], bad: [[상대 종, 내 종]] } */
export function preyPairs(data, mine, foes) {
  const P = dcfg(data).prey ?? {}, good = [], bad = [];
  for (const a of mine) for (const b of foes) { if (P[a]?.[b]) good.push([a, b]); if (P[b]?.[a]) bad.push([b, a]); }
  return { good, bad };
}

// ---------- 라운드 상태 ----------
/** 교전 시작 때: 작전 맞대기 · 함성 하나씩 · 막판 끔. state.duel.plan = { u, e } */
export function duelStart(state, data) {
  const d = state.duel, C = dcfg(data);
  if (!d) return;
  d.plan = { u: d.myPlan ?? 'front', e: d.foePlan ?? 'front' };
  d.adv = planAdv(d.plan.u, d.plan.e);
  d.shout = { u: C.shout ? 1 : 0, e: C.shout ? 1 : 0 }; d.buff = { u: -99, e: -99 }; d.heat = 0;
  d.planLog = [...(d.planLog ?? []), { u: d.plan.u, e: d.plan.e }];
  state.events.push({ type: 'duelPlan', u: d.plan.u, e: d.plan.e, adv: d.adv });
}

/** 피해 배수. side = 때리는 쪽 'u'(왼쪽) | 'e'(오른쪽), att·def = 동물(종을 알 수 있는 것) */
export function duelHit(state, data, side, att, def) {
  const d = state.duel, C = dcfg(data);
  if (!d) return 1;
  let k = (1 + (d.heat ?? 0)) * (1 + (C.planTune?.[side]?.[d.plan?.[side]] ?? 0) / 100);   // planTune: 작전 하나가 저절로 세지 않게 맞춤
  if (side === 'u' && att?.kind === 'base' && !att.companion) k *= 1 + (C.tune?.[att.speciesId] ?? 0) / 100;   // 종 균형(오른쪽은 duelData에서 이미 곱함)
  if (d.adv && (d.adv > 0) === (side === 'u')) k *= 1 + (C.planAdv ?? 0) / 100;
  if ((d.buff?.[side] ?? -99) > state.time) k *= 1 + (C.shout?.dmg ?? 0) / 100;
  const t = att && def ? preyTag(data, att, def) : 0;
  if (t > 0) k *= 1 + (C.preyDmg ?? 0) / 100; else if (t < 0) k *= 1 - (C.fearDmg ?? 0) / 100;
  return k;
}
/** 막판에는 회복이 줄어듦 */
export const duelHeal = (state, data) => (state.duel?.heat > 0 ? dcfg(data).heat?.heal ?? 1 : 1);

/** 함성을 쓸 수 있나 */
export const canShout = (state, data, side) => !!state?.duel && state.phase === 'fight' && !state.charging && (state.duel.shout?.[side] ?? 0) > 0 && (state.encTime ?? 0) >= (dcfg(data).shout?.after ?? 5);
const fracOf = (list) => { let h = 0, m = 0; for (const x of list) if (x && !x.resting) { m += x.maxHp; h += Math.max(0, x.hp); } return m ? h / m : 0; };
export const duelFracs = (state) => ({ u: fracOf(state.field), e: fracOf(state.enemies) });
/** 지금 외치면 차는 체력 %(밀릴수록 큼) */
export function shoutHeal(state, data, side) {
  const S = dcfg(data).shout ?? {}, f = duelFracs(state), gap = Math.max(0, side === 'u' ? f.e - f.u : f.u - f.e);
  return Math.min(S.healMax ?? 24, (S.heal ?? 6) + gap * (S.perGap ?? 40));
}

/** 컴퓨터가 움직이는 쪽이 지금 외칠까(무작위 없음): 밀리고 있거나, 막판에 아직 안 썼으면 */
export function cpuShout(state, data) {
  const S = dcfg(data).shout ?? {}, f = duelFracs(state);
  return canShout(state, data, 'e') && ((f.u - f.e > (S.cpuGap ?? 0.15) && f.e < (S.cpuBelow ?? 0.6)) || state.encTime > (S.cpuLate ?? 45));
}

/** 막판: after초가 지나면 양쪽 피해가 초마다 per%씩 커짐 */
export function duelHeat(state, data) {
  const H = dcfg(data).heat, d = state.duel;
  if (!H || !d) return;
  const t = (state.encTime ?? 0) - H.after;
  if (t <= 0) return;
  if (!(d.heat > 0)) state.events.push({ type: 'duelHeat' });
  d.heat = Math.max(0.001, t * H.per / 100);
}

// ---------- 진 쪽 한 마리 교체 ----------
/** 라운드가 끝나면: 진 쪽에게 교체 한 번 */
export function duelRoundEnd(state, data, win) {
  const d = state.duel, on = dcfg(data).swap !== false;
  d.swap = { u: on && !win ? 1 : 0, e: on && win ? 1 : 0 };
  d.swapped = { u: null, e: null };
  d.lastWin = win;
}
/** 왼쪽 후보 ↔ 출전 바꾸기를 해도 되나. { ok, undo? } — 방금 바꾼 짝을 다시 바꾸면 되돌리기(횟수 돌려줌) */
export function swapAllowed(state, a, b) {
  const d = state.duel;
  if (a?.companion || b?.companion) return { ok: false, reason: 'companion' };
  const last = d.swapped?.u;
  if (last && a && b && ((last.in === a.uid && last.out === b.uid) || (last.in === b.uid && last.out === a.uid))) return { ok: true, undo: true };
  if (!(d.swap?.u > 0)) return { ok: false, reason: state.enc === 0 || !d.swap ? 'duelBenchFirst' : last ? 'duelBenchUsed' : 'duelBenchWinner' };
  return { ok: true };
}
/** 오른쪽(적 칸) 교체: 다음 라운드들의 출전 명단에서 out → in. seatOf(id, used) = 새 동물 자리 */
export function foeSwap(state, data, outId, inId) {
  const d = state.duel;
  if (!(d?.swap?.e > 0) || !d.foeBench?.includes(inId) || data.enemyById[outId]?.companion) return false;
  const spec = state.plan[state.enc];
  if (!spec?.ids.includes(outId)) return false;
  for (let i = state.enc; i < state.plan.length; i++) {
    const p = state.plan[i], seats = { ...(p.seats ?? {}) };
    if (seats[outId] != null) { seats[inId] = seats[outId]; delete seats[outId]; }
    state.plan[i] = { ...p, ids: p.ids.map((x) => (x === outId ? inId : x)), seats };
  }
  d.foeBench = d.foeBench.map((x) => (x === inId ? outId : x));
  d.swap.e -= 1; d.swapped = { ...(d.swapped ?? {}), e: { out: outId, in: inId } };
  state.events.push({ type: 'duelFoeSwap', out: outId, in: inId });
  return true;
}
/** 컴퓨터 교체 고르기: 천적 점수(우리 덱 상대로 센 짝 − 약한 짝)와 지난 라운드 활약을 보고 가장 나아지는 짝. 나아지지 않으면 null */
export function cpuSwapPick(state, data, styleOf = () => null) {
  const d = state.duel, spec = state.plan[state.enc];
  if (!(d?.swap?.e > 0) || !d.foeBench?.length || !spec) return null;
  const mine = state.field.filter((u) => u && !u.companion).flatMap(kindsOf);
  const kind = (id) => kindsOf(data.enemyById[id]);
  const prey = (id) => mine.reduce((a, m) => a + preyTag(data, kind(id), [m]), 0);
  const book = state.eBookById ?? {}, tot = Object.values(book).reduce((a, b) => a + b, 0) || 1;
  let best = null, bs = 0.35;
  for (const o of spec.ids) if (!data.enemyById[o]?.companion) for (const i of d.foeBench) {
    const same = styleOf(o) === styleOf(i) ? 0.4 : styleOf(o) === 'bruiser' ? -1.2 : 0;   // 막기를 빼면 벽이 무너짐
    const share = (book[o] ?? 0) / tot;
    const sc = prey(i) - prey(o) + same + (styleOf(o) === 'support' || styleOf(o) === 'bruiser' ? 0 : (1 / 6 - share) * 3);
    if (sc > bs + 1e-9) { bs = sc; best = { out: o, in: i }; }
  }
  return best;
}
/** 컴퓨터 작전: 첫 라운드는 그 덱의 작전을 자주, 그 뒤로는 이겼으면 그대로일 때가 많고 졌으면 내 지난 작전을 이기는 쪽을 자주. 한 가지로 굳지 않게 섞음 */
export function cpuPlan(state, data) {
  const d = state.duel, C = dcfg(data).cpuPlan ?? {}, r = state.rng(), pick = DUEL_PLANS[Math.floor(state.rng() * 3)];
  const last = d.planLog?.at(-1);
  if (!last) return r < (C.first ?? 0.6) ? d.basePlan ?? 'front' : pick;
  if (d.lastWin === false) return r < (C.keep ?? 0.4) ? last.e : pick;
  return r < (C.counter ?? 0.45) ? planCounter(last.u) : pick;
}
