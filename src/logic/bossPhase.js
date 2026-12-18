// 보스 단계에 맞춰 전장과 보스 겉모습이 바뀜(2026-12-18 선생님 "화산 폭발부터").
// 규칙은 건드리지 않고, 이미 있는 값만 읽음: 레이드 보스는 raid.phase(raid.json common.phases — 체력 70%·40%),
// 그 밖의 보스는 2단계(phase2)·광폭화(phase3). 화면은 src/scenes/stagePhase.js, 값은 battlefield.json stagePhase.

/** 화면용 보스 단계: 1 평소 · 2 분노 · 3 각성. 쓰러졌거나 보스가 아니면 1 */
export function bossPhase(e) {
  if (!e || !e.boss || !(e.hp > 0)) return 1;
  if (e.raid) return e.raid.minion ? 1 : Math.max(1, Math.min(3, 1 + (e.raid.phase ?? 0)));
  return e.phase3 ? 3 : e.phase2 ? 2 : 1;
}

/** 전장 단계: 교전 중 살아 있는 보스 가운데 가장 높은 단계. 교전이 아니면 1(전장이 가라앉음) */
export function fieldPhase(state) {
  if (!state || state.phase !== 'fight') return 1;
  let p = 1;
  for (const e of state.enemies ?? []) p = Math.max(p, bossPhase(e));
  return p;
}

/** 단계 세기(0 평소 ~ 1 분노 ~ 2 각성)에서 값 고르기: a2 = 분노 때 값, a3 = 각성 때 값(평소는 0) */
export function phaseMix(k, a2, a3) {
  const t = Math.max(0, Math.min(2, k ?? 0));
  return t <= 1 ? a2 * t : a2 + (a3 - a2) * (t - 1);
}

/** 세기를 목표 쪽으로 한 걸음(초당 perSec만큼). 넘지 않음 */
export function phaseStep(k, goal, dt, perSec) {
  const d = goal - k, m = Math.max(0, dt) * perSec;
  return Math.abs(d) <= m ? goal : k + Math.sign(d) * m;
}

const on = (c) => !!c && typeof c === 'object' && c.enabled !== false;

/** 이 배경(art)의 전장 변화 설정. 없거나 꺼져 있으면 null */
export function fieldLook(bf, art) {
  const S = bf?.stagePhase;
  if (!on(S)) return null;
  const f = S.fields?.[art];
  return on(f) ? f : null;
}

/** 이 보스의 단계별 겉모습 설정. 없거나 꺼져 있으면 null */
export function bossLook(bf, id) {
  const S = bf?.stagePhase;
  if (!on(S)) return null;
  const b = S.bosses?.[id];
  return on(b) ? b : null;
}

/** 두 색(0xRRGGBB)을 섞음: t 0 = a, 1 = b */
export function mixColor(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** 두 물들임 색을 곱함(이미 등급 색 등이 입혀진 몸에 단계 색을 더할 때) */
export function mulColor(a, b) {
  const ch = (s) => Math.round(((a >> s) & 255) * ((b >> s) & 255) / 255);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** '#rrggbb' 또는 숫자 → 0xRRGGBB (설정 파일은 글자 색을 씀) */
export function colorOf(v, fallback = 0xffffff) {
  if (typeof v === 'number' && Number.isFinite(v)) return v & 0xffffff;
  if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return parseInt(v.slice(1), 16);
  return fallback;
}

/** 용암 줄기 한 줄의 길(화면 좌표 점들): 분화구에서 끝점까지 굽이치며 내려감(큰 굽이 + 잔 굽이, 아래로 갈수록 커짐 — 곧은 선처럼 보이지 않게).
 *  seed로 굽이 모양이 정해짐(매번 같음). 끝은 끝점에서 좌우 sway×1.4 안쪽 */
export function riverPath(crater, end, steps = 24, sway = 9, seed = 0) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([
      crater[0] + (end[0] - crater[0]) * (0.06 + 0.94 * t ** 1.15) + (Math.sin(t * 7 + seed) + 0.4 * Math.sin(t * 19 + seed * 2.3)) * sway * t,
      crater[1] + (end[1] - crater[1]) * t,
    ]);
  }
  return pts;
}

/** 길 위를 일정한 간격(px)으로 걸은 점들(도트로 찍기 좋게) */
export function walkPath(pts, gap = 3) {
  const out = [];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (!(len > 0)) continue;
    let d = carry;
    for (; d < len; d += gap) out.push([x0 + (x1 - x0) * d / len, y0 + (y1 - y0) * d / len]);
    carry = d - len;
  }
  return out;
}
