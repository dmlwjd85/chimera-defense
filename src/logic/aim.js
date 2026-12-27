// 겨눔(2026-12-26 "서로 때리는 방향 잘 맞춰줘 · 뒤돌아서 엄한 데 치지 말고"):
//  때리기로 한 순간 상대를 붙잡아 두고, 달려가서 다 휘두를 때까지 그쪽만 봄. 빈집털이 쳐다보기·구하러 가기·걷는 쪽보다 앞섬
//  q = 상대 그림(또는 문처럼 { c: { x, y } }인 자리). 그림만 다루고 규칙은 건드리지 않음
export const AIM_MS = 3200, FLIP = 24;      // 붙잡아 두는 가장 긴 시간 · 이만큼(px) 넘어가야 고개를 돌림

export function aimAt(v, q, now) {
  if (!v || !q?.c) return null;
  return (v.aim = { q, until: now + AIM_MS, swung: false, dir: 0 });
}
/** 어느 쪽을 봐야 하나: 1 오른쪽 · -1 왼쪽 · 0 겨누는 상대 없음. swing = 때리는 그림이 도는 중, coming = 치러 가는 중 */
export function aimFace(v, now, swing, coming) {
  const a = v.aim; if (!a) return 0;
  if (now > a.until || (a.swung && !swing)) { v.aim = null; return 0; }      // 다 휘둘렀으면 놓아줌
  if (swing) a.swung = true; else if (!coming) return 0;
  const dx = a.q.c.x - v.c.x;
  if (!a.dir) a.dir = Math.sign(dx) || v.facing || 1; else if (Math.abs(dx) > FLIP) a.dir = Math.sign(dx);
  return a.dir;
}
/** 달려가던 길을 버리고 새로 잡아야 하나: 상대가 바뀌었거나, 이미 다 왔는데 상대가 닿지 않는 데로 가 버림 */
export function staleDash(d, t, v) {
  if (!d || !t?.c || d.guard || d.handoff) return false;
  if (d.target && d.target !== t) return true;
  return d.t >= d.dur * d.arrive && !inReach(v, t, Math.abs(d.gap ?? 76));
}
/** 손이 닿는 자리인가(gap = 때릴 때 설 거리) */
export const inReach = (v, t, gap) => Math.abs(t.c.x - v.c.x) <= gap + 46 && Math.abs(t.c.y - v.c.y) <= 64;
