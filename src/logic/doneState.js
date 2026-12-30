/** 공통 완료 표시 규칙.
 * 할 일이 남아 있으면 메뉴는 그대로 두고, 지금 할 수 있을 때만 눈에 띄는 알림(❗)을 켠다.
 * 다 했으면: 나중에 다시 열어 볼 메뉴는 '완료'를 붙여 흐리게 남기고,
 * 한 번뿐인 안내·더 쓸 데 없는 행동은 숨긴다.
 * 할 일은 남았는데 지금 쓸 재화가 없으면 '완료'가 아니다(알림만 끈다).
 */
import { gcfg, trainCost, healCost, extraCost, dailyOf } from './gauntlet.js';
import { talentPoints, talentPointsMax, talentState, favorState, SHOP_REROLL_COST } from './meta.js';

export const DONE_WORD = '완료';
export const DONE_MARK = '✔';

export const VIEW = {
  OPEN: 'open',   // 할 일 있음, 지금 할 수 있음 → 알림 가능
  WAIT: 'wait',   // 할 일 남음, 지금 재화 없음 → 알림 없음
  DONE: 'done',   // 다 함, 메뉴는 남겨 '완료' 표시
  HIDE: 'hide',   // 다 함, 한 번뿐인 안내는 숨김
};

export const isShown = (view) => view !== VIEW.HIDE;
export const isDone = (view) => view === VIEW.DONE;
export const showAttention = (view) => view === VIEW.OPEN;

/** 규칙 한곳: 다 했고 한 번뿐이면 숨김, 다 했고 다시 볼 메뉴면 완료, 아니면 재화에 따라 열림/기다림 */
export function actionView({ done, afford = true, prompt = false }) {
  if (done) return prompt ? VIEW.HIDE : VIEW.DONE;
  return afford ? VIEW.OPEN : VIEW.WAIT;
}

/** 글자 끝에 '완료 ✔'를 붙인다. 이미 완료가 있으면 다시 붙이지 않음. */
export function doneLabel(base = '', { mark = true, short = false } = {}) {
  if (short || !String(base).trim()) return mark ? `${DONE_WORD} ${DONE_MARK}` : DONE_WORD;
  const t = String(base).replace(/\s*완료(?:\s*✔)?\s*$/u, '').trim();
  return mark ? `${t} 완료 ${DONE_MARK}` : `${t} 완료`;
}

// ---------- 연전 정비: 단련 · 치료 · 하나 더 ----------
export function unitTrainDone(u, data) {
  return (u?.trained ?? 0) >= (gcfg(data).trainMax ?? 3);
}

export function fieldTrainView(state, data) {
  const field = state.field ?? [];
  if (!field.length) return VIEW.HIDE;
  return actionView({ done: field.every((u) => unitTrainDone(u, data)), prompt: false });
}

export function unitTrainView(u, state, data) {
  if (!state.field?.includes(u)) return VIEW.HIDE;
  const done = unitTrainDone(u, data);
  const cost = trainCost(state, data, u);
  return actionView({ done, afford: !done && (state.gold ?? 0) >= cost, prompt: true });
}

export function trainHintText(state, data) {
  if (fieldTrainView(state, data) === VIEW.DONE) return doneLabel('🔨 단련');
  return `🔨 단련: 동물을 눌러 피해 +${gcfg(data).trainDmg ?? 10}%`;
}

export function healAllView(state, data) {
  const cost = healCost(state, data, state.field ?? []);
  return actionView({ done: cost <= 0, afford: (state.gold ?? 0) >= cost, prompt: false });
}

export function extraRewardView(state, data) {
  if (!state.offer?.taken) return VIEW.HIDE;
  const max = (gcfg(data).extraMax ?? 2) + (state.offer.free ?? 0);
  const bought = state.offer.bought ?? 0;
  const done = bought >= max;
  return actionView({ done, afford: !done && (state.gold ?? 0) >= extraCost(state, data) });
}

/** 금화가 남을 때 정비 안내 한 줄. 단련·하나 더를 다 썼으면 안내를 끄고 null. */
export function goldSpendHint(state, data) {
  const gold = state.gold ?? 0;
  if (gold < 30) return null;
  const train = fieldTrainView(state, data);
  const extra = extraRewardView(state, data);
  const canTrain = train === VIEW.OPEN || train === VIEW.WAIT;
  const canExtra = extra === VIEW.OPEN || extra === VIEW.WAIT;
  if (canTrain && canExtra) return `금화가 ${gold} 남았어요. 🔨 단련이나 💰 하나 더에 써 봐요`;
  if (canTrain) return `금화가 ${gold} 남았어요. 🔨 단련에 써 봐요`;
  if (canExtra) return `금화가 ${gold} 남았어요. 💰 하나 더에 써 봐요`;
  return null;
}

// ---------- 별자리 나무 · 상점 · 정 붙이기 · 해금 ----------
export function talentsView(save, data) {
  const max = talentPointsMax(data), pts = talentPoints(save);
  const done = max > 0 && pts >= max;
  let afford = false;
  if (!done) {
    for (const b of data.talents?.branches ?? []) {
      for (const n of b.nodes) if (talentState(save, data, n.id).ok) { afford = true; break; }
      if (afford) break;
    }
  }
  return actionView({ done, afford });
}

export function shopView(save) {
  const items = save.shop?.items;
  const pouch = save.pouch ?? 0;
  if (!items?.length) return actionView({ done: false, afford: pouch > 0 });
  const unsold = items.filter((it) => !it.sold);
  const canReroll = pouch >= SHOP_REROLL_COST;
  const canBuy = unsold.some((it) => pouch >= it.price);
  return actionView({ done: unsold.length === 0 && !canReroll, afford: canBuy || canReroll });
}

export function shopItemView(item) {
  return actionView({ done: !!item?.sold, prompt: false });
}

export function favorView(save, data, id) {
  const st = favorState(save, data, id);
  if (st.reason === 'unknown' || st.reason === 'unseen') return VIEW.HIDE;
  return actionView({ done: st.reason === 'max', afford: !!st.ok });
}

export function unlockKeyDone(save, data, key) {
  const def = data.config.unlocks?.[key];
  if (!def?.costs) return false;
  return (save.unlocks?.[key] ?? 0) >= def.costs.length;
}

/** 힌트가 남았는지 보기만 함(세이브를 바꾸지 않음). */
export function hintAvailable(save, data) {
  for (const r of data.recipes) {
    if (save.codex?.recipes?.includes(r.id) || !r.parts.every((p) => data.unitById[p])) continue;
    const shown = save.hints?.[r.id] ?? [];
    if (shown.length < 1 && r.parts.some((p) => !shown.includes(p))) return true;
  }
  return false;
}

export function unlockRowView(save, data, key) {
  const def = data.config.unlocks?.[key];
  if (!def?.costs) return VIEW.HIDE;
  const done = unlockKeyDone(save, data, key);
  const cost = def.costs[save.unlocks?.[key] ?? 0];
  return actionView({ done, afford: !done && (save.essence ?? 0) >= cost });
}

export function hintUnlockView(save, data) {
  const left = hintAvailable(save, data);
  return actionView({ done: !left, afford: left && (save.essence ?? 0) >= (data.config.unlocks?.hint?.cost ?? Infinity) });
}

export function unlocksView(save, data) {
  const keys = ['startGold', 'bench'];
  const allUp = keys.every((k) => !data.config.unlocks?.[k] || unlockKeyDone(save, data, k));
  const hintsLeft = hintAvailable(save, data);
  const done = allUp && !hintsLeft;
  const u = data.config.unlocks;
  const affordUp = keys.some((k) => {
    if (!u?.[k] || unlockKeyDone(save, data, k)) return false;
    return (save.essence ?? 0) >= (u[k].costs[save.unlocks?.[k] ?? 0] ?? Infinity);
  });
  const affordHint = hintsLeft && (save.essence ?? 0) >= (u?.hint?.cost ?? Infinity);
  return actionView({ done, afford: affordUp || affordHint });
}

/** 일일 도전을 오늘 아직 안 깼으면 알림(❗). 다시 할 수 있으니 '완료'는 붙이지 않음. */
export function dailyChallengeAttention(save, data, now = Date.now(), clearedCount = 0) {
  const dy = dailyOf(now, data, clearedCount);
  return !(save.daily?.day === dy.day && save.daily.cleared);
}
