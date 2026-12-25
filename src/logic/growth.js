// 싸우며 크기(2026-12-26 사용자 "탱커는 막은 양, 딜러는 때린 양, 서포터는 회복과 버프 양에 가중치를 줘서 경험치를 쌓게 하자. 전투 끝에 고기는 경험치 팩",
//  "어린부터 시작해서 … 스테이지 안에서 성장은 이어지지").
//  · 모두 어린 동물로 시작. 교전이 끝날 때마다 제 일을 한 만큼 경험치 → 어린 → 성장기 → 성체. 성체부터는 합쳐서 영물·키메라.
//  · 제 일(own)이 크고 다른 일(side)은 조금만. 많이 나가기만 해서는 안 크고, 다 자란 동물 몫은 버려짐 → 누구를 내보낼지가 전략.
//  · 고기 한 덩이 = 경험치 meat. 값은 모두 config.gauntlet.xp. 덱 대결은 모두 성체라 안 씀.
export const XP = {
  need: { young: 80, teen: 180 }, meat: 100,
  base: 14, own: 58, side: 0.22, cap: 1.7, lose: 0.6, level: 0.06,
  ref: { deal: 0.42, tank: 0.75, aid: 0.75 },   // 이만큼 하면 1점: 적 체력 합의 42%를 때림 · 제 체력의 0.75배를 받아 냄 · 친구 평균 체력의 0.75배만큼 도움
};
export const xpCfg = (data) => { const c = data?.config?.gauntlet?.xp ?? {}; return { ...XP, ...c, need: { ...XP.need, ...c.need }, ref: { ...XP.ref, ...c.ref } }; };
export const JOBS = {
  tank: { icon: '🛡', name: '막기', unit: '막은 양' },
  deal: { icon: '⚔', name: '때리기', unit: '때린 양' },
  aid: { icon: '💚', name: '돕기', unit: '도운 양' },
};
/** 싸움 방식(styleOf) → 경험치를 얻는 일 */
export const jobOf = (style) => (style === 'bruiser' ? 'tank' : style === 'support' ? 'aid' : 'deal');
/** 쌓인 경험치. 예전 저장(먹이 그릇 수)은 고기로 바꿔 읽음 */
export const xpOf = (u, data) => u?.xp ?? (u?.meals ?? 0) * xpCfg(data).meat;
/** 다음 단계까지 필요한 경험치(다 자랐으면 0) */
export const xpNeed = (u, data) => (u?.kind === 'base' ? xpCfg(data).need[u.stage] ?? 0 : 0);

/** 한 교전 장부 한 줄 → 일마다 한 양. 서포터가 걸어 준 보호막이 막은 양은 도운 양으로 침 */
export const workOf = (b = {}, job = 'tank') => { const aid = job === 'aid'; return { deal: b.dmg ?? 0, tank: (b.taken ?? 0) + (aid ? 0 : b.block ?? 0), aid: (b.heal ?? 0) + (b.buff ?? 0) + (aid ? b.block ?? 0 : 0) }; };

/**
 * 한 마리가 얻는 경험치. ctx = { enemyHp 적이 잃은 체력 합, allyHp 친구 평균 최대 체력, maxHp 제 최대 체력, win, level }
 * → { gain, job, own(제 일 점수), side, amount(제 일 양) }
 */
export function xpGain(book, job, ctx, C = XP) {
  const w = workOf(book, job);
  const s = { deal: w.deal / Math.max(1, ctx.enemyHp * C.ref.deal), tank: w.tank / Math.max(1, ctx.maxHp * C.ref.tank), aid: w.aid / Math.max(1, ctx.allyHp * C.ref.aid) };
  const own = Math.min(C.cap, s[job]), side = Math.min(C.cap, Object.keys(s).reduce((a, k) => a + (k === job ? 0 : s[k]), 0));
  const gain = (C.base + C.own * (own + C.side * side)) * (ctx.win ? 1 : C.lose) * (1 + C.level * Math.max(0, (ctx.level ?? 1) - 1));
  return { gain: Math.round(gain), job, own, side, amount: Math.round(w[job]) };
}
