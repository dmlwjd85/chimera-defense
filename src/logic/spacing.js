// 싸우는 둘 사이의 거리(2026-12-25 사용자 "전투시 두 캐릭터가 너무 겹침이 심함").
// 예전에는 누구든 중심끼리 76~92px까지 붙어서, 몸이 큰 동물은 서로 절반 넘게 겹쳤음. 이제 실제 그림의 앞 끝을 재서 입·발톱만 살짝 닿게 함.
// 숫자만(Phaser 없음, 시험 tests/spacing.test.js)
/** 닿는 장에서 입·발톱이 상대 앞쪽으로 들어가는 깊이(px) */
export const BITE = 14;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** 기준점(발 가운데)에서 앞 끝까지의 길이(그림 칸). 자른 장의 자리표(rects)가 없으면 null */
export function frontOf(inst, clip = 'idle', frame = 0) {
  const c = inst?.anims?.[clip], r = inst?.dot?.rects?.[c?.frames?.[frame]];
  return r ? r[4] + r[2] : null;
}
/** 때리는 장 번호 */
export function hitFrame(clip) {
  if (clip?.hold) return clip.hold.frame;
  const at = clip?.events?.find((e) => e[1] === 'hit')?.[0]; if (at == null) return 0;
  let t = 0; for (let i = 0; i < clip.durs.length; i++) { t += clip.durs[i]; if (at <= t + 1e-6) return i; }
  return clip.durs.length - 1;
}
/** 공격 그림이 앞으로 가장 멀리 나가는 길이: 때리는 장, 그리고 뒤에 더 나가는 장(맞은 쪽이 밀려나므로 조금 봐줌) */
export function strikeFront(inst, clip) {
  const c = inst?.anims?.[clip]; if (!c?.frames) return frontOf(inst);
  const all = c.frames.map((_, i) => frontOf(inst, clip, i)); if (all.some((x) => x == null)) return frontOf(inst);
  return Math.max(all[hitFrame(c)], Math.max(...all) - BITE);
}
/**
 * 때리기 전에 설 거리(중심 사이 px). ka·kt = 화면에서 그림 1칸의 크기, code = 그림 말고 코드가 더 내미는 px.
 * 자리표가 없는 그림이면 예전 거리(old)
 */
export function contactGap(a, t, { clip = 'idle', ka = 1, kt = 1, code = 0, old = 84 } = {}) {
  const fa = frontOf(a), ft = frontOf(t); if (fa == null || ft == null) return old;
  return clamp(Math.max(fa, strikeFront(a, clip)) * ka + ft * kt + code - BITE, 60, 250);
}

/** 겹친 만큼 서로 비켜서는 몫: 때리는 쪽은 조금(0.3), 맞는 쪽은 많이(0.7) — 힘에 밀려난 느낌. 둘 다 때리거나 둘 다 아니면 반반 */
export function pushShare(aHits, bHits) { return aHits === bHits ? [0.5, 0.5] : aHits ? [0.3, 0.7] : [0.7, 0.3]; }
/** 둘이 겹쳐도 되는 깊이(px): 때리는 순간에는 입·발톱이 닿을 만큼, 평소에는 거의 안 겹치게 */
export const allowed = (hits) => (hits ? BITE + 2 : 4);
/** 비켜선 거리를 부드럽게: 겹치면 빨리 비키고, 풀릴 때는 천천히(장마다 떨지 않게) */
export function easeSep(now, want, dt) { const grow = Math.abs(want) > Math.abs(now) || want * now < 0; return now + (want - now) * (1 - Math.exp(-dt * (grow ? 24 : 5))); }
