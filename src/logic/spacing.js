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
/**
 * 달려가 때릴 때 표적 앞에 머물 시간(초). 손으로 그린 큰 공격(hold가 있는 동작)은 첫 타격 뒤에도 물고 흔들거나 반대 앞발을 휘두르므로,
 * 그 몫까지 다 때리고 물러남(예전에는 첫 타격 직후 돌아서서 두 번째 공격을 허공에 했음). 마지막 0.3초는 뛰어 물러나는 그림. 없으면 0
 */
export function stayFor(inst, clip) {
  const c = inst?.anims?.[clip]; if (!c?.hold) return 0;
  const sum = (d) => d.reduce((a, b) => a + b, 0), hit = sum(c.durs.slice(0, c.hold.frame));
  return hit + c.hold.sec + clamp(sum(c.durs) - hit - 0.3, 0, 0.45) - 0.04;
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
/** 그림만 살짝 비키는 몫(px). 나머지는 자리를 옮겨 걸어서 비킴(2026-12-26: 예전에는 84px까지 발을 디딘 채 밀려 미끄러져 보였고, 앞뒤로 적이 있으면 양쪽으로 번갈아 튀었음) */
export const LEAN = 14;
/** 겹친 몫 w(px, 앞뒤 적이 미는 것을 더한 값)를 자리에 쌓음: 걸어서 비킨 만큼 w가 줄어 멈추고, 넉넉해지면 천천히 돌아옴 */
export function easeRoom(room, w, dt, rate = 6, home = 16) {
  if (Math.abs(w) > 4) return clamp(room + (w - Math.sign(w) * 4) * (1 - Math.exp(-dt * rate)), -96, 96);
  const back = home * dt; return Math.abs(room) <= back ? 0 : room - Math.sign(room) * back;
}
/** 비켜선 거리를 부드럽게: 겹치면 빨리 비키고, 풀릴 때는 천천히(장마다 떨지 않게) */
export function easeSep(now, want, dt) { const grow = Math.abs(want) > Math.abs(now) || want * now < 0; return now + (want - now) * (1 - Math.exp(-dt * (grow ? 24 : 5))); }
