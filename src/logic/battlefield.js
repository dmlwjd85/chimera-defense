// 교전 땅(2026-11-27 선생님 "맵은 아래가 땅인데 전투는 공중에서 하는 어색한 상황 → 맵의 땅 부분에서 싸우게").
// 값은 public/data/battlefield.json 한 곳에 둠. 여기는 그 값으로 줄 높이를 계산하는 순수 함수만(시험 가능).

export const BF_DEFAULT = { foot: 34, feetBottom: 558, fieldTop: 240, groundMin: 300, groundMax: 460, minGap: 48, hudTop: 604, nameBelowFoot: 41, flyLift: 40, floorMarks: false, unitShadows: false, ground: {}, landmarks: {} };

export const bfOf = (raw) => ({ ...BF_DEFAULT, ...(raw ?? {}) });

/** 배경(art) 땅 높이: 표에 없으면 가운데 값. 너무 위(하늘)·너무 아래(줄 간격이 좁아짐)로 가지 않게 묶음 */
export function groundOf(bf, art) {
  const b = bfOf(bf);
  const g = b.ground?.[art] ?? Math.round((b.groundMin + b.groundMax) / 2);
  return Math.max(b.groundMin, Math.min(b.groundMax, g));
}

/** 세 라인(위=먼 쪽·가운데·아래=가까운 쪽) 발 높이 */
export function laneFeet(bf, art) {
  const b = bfOf(bf), top = groundOf(b, art), bot = b.feetBottom;
  return [top, Math.round((top + bot) / 2), bot];
}

/** 화면에서 동물·적 묶음(컨테이너)의 y: 발은 묶음 y + foot */
export function fightLaneY(bf, art) {
  const b = bfOf(bf);
  return laneFeet(b, art).map((f) => f - b.foot);
}

/** 줄별로 적 쪽으로 나오는 정도(px): 위 줄이 앞으로 살짝 나와 비스듬한 대형(윗칸이 아랫칸 뒤에 가려지지 않게). lane 0=위 */
export function laneForward(bf, lane) {
  const f = bfOf(bf).formation?.forward;
  const v = Array.isArray(f) ? f[Math.max(0, Math.min(f.length - 1, lane ?? 1))] : 0;
  return Number.isFinite(v) ? v : 0;
}

/** 우리 쪽(side 'u')은 오른쪽(적 쪽)으로, 적은 왼쪽으로 — 줄 대형 x 보정 */
export const sideForward = (bf, side, lane) => (side === 'u' ? 1 : -1) * laneForward(bf, lane);

/** 같은 라인 안에서 위아래로 비켜 설 수 있는 폭(다른 라인을 넘지 않게) */
export function laneSpread(bf, art) {
  const f = laneFeet(bf, art);
  return Math.floor(Math.min(f[1] - f[0], f[2] - f[1]) * 0.5);
}

/** 교전 중 묶음 y가 머물 범위(위로는 먼 줄보다 조금 위, 아래로는 이름표가 아래 기록판에 닿지 않게) */
export function laneBounds(bf, art) {
  const b = bfOf(bf), y = fightLaneY(b, art);
  return { min: y[0] - 12, max: b.hudTop - b.nameBelowFoot - b.foot };
}

/** 가운데 빈 하늘(땅으로 내려서 생긴 공간)에 띄울 줄 높이: 위 전황 막대(~105)와 먼 줄 머리 사이 */
export function midRows(bf, art) {
  const top = fightLaneY(bf, art)[0];
  const rows = [];
  for (let y = 150; y <= top - 96; y += 42) rows.push(y);
  return rows.length ? rows : [150];
}

/**
 * 가운데 연출 자리 찾기: 여러 개가 같이 떠도 겹치지 않게 줄 세움.
 * rows = 줄 y들, w·h = 크기, want = 바라는 가운데 x, busy = 이미 차지한 네모들 {x0,x1,y0,y1}.
 * 바라는 x에서 좌우로 조금씩 옮겨 보고, 안 되면 다음 줄. 끝내 자리가 없으면 null.
 */
export function midPlace({ rows, w, h, want, busy = [], minX = 12, maxX = 1268, gap = 8 }) {
  const clampX = (x) => Math.max(minX + w / 2, Math.min(maxX - w / 2, x));
  const hit = (x, y) => busy.some((b) => x - w / 2 - gap < b.x1 && x + w / 2 + gap > b.x0 && y - h / 2 - gap < b.y1 && y + h / 2 + gap > b.y0);
  for (const y of rows) {
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 6, -6]) {
      const x = Math.round(clampX(want + d * 60));
      if (!hit(x, y)) return { x, y, x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
    }
  }
  return null;
}

/** 교전 중 이름표를 누르거나 마우스를 올린 뒤 전체 이름이 머무는 시간(ms) */
export const LABEL_HOLD = 2200;

/** 체력바 두께: 정비·자세히 보기 = 8, 교전 평소(이름 숨김) = 5 */
export const LABEL_BAR = { full: 8, compact: 5, fullY: 48, compactY: 46, gaugeFullY: 55, gaugeCompactY: 52 };

/**
 * 교전 중 이름 글자를 전부 보여줄지.
 * 정비 등 교전 밖은 늘 전부. 교전은 마우스를 올렸거나, 누른 뒤 LABEL_HOLD 동안만.
 */
export function labelFull(phase, { hover = false, until = 0, now = 0 } = {}) {
  if (phase !== 'fight') return true;
  if (hover) return true;
  return now < (until ?? 0);
}

/** 지금 보여주는 체력바 두께·세로 자리 */
export function labelBar(full) {
  return full
    ? { h: LABEL_BAR.full, y: LABEL_BAR.fullY, gy: LABEL_BAR.gaugeFullY }
    : { h: LABEL_BAR.compact, y: LABEL_BAR.compactY, gy: LABEL_BAR.gaugeCompactY };
}

/** 적 겉모습(2026-11-29): 힘(power)이 클수록 조금 크고 붉게. 값은 public/data/battlefield.json enemyLook.
 *  in = { rank 0~3, elite 문자열|null, tier 'hard'|'hardcore'|'god'|null, hard 불리언, maxHp, medianHp(같은 교전 적 체력 가운데값), boss } */
export function enemyLookOf(look, e = {}) {
  const L = look ?? {};
  const pMax = L.powerMax ?? 1.6;
  const rank = (L.rank ?? [0, 0.4, 0.7, 1])[Math.max(0, Math.min(3, e.rank ?? 0))] ?? 0;
  const elite = e.elite ? (L.elite ?? 0.5) : 0;
  const tier = e.tier ? (L.tier?.[e.tier] ?? L.tier?.hard ?? 0) : e.hard ? (L.tier?.hard ?? 0) : 0;
  const hpR = e.medianHp > 0 && e.maxHp > 0 ? Math.log2(e.maxHp / e.medianHp) : 0;
  const hp = Math.max(0, Math.min(L.hp?.cap ?? 1.5, hpR)) * (L.hp?.perDoubling ?? 0.35);
  const power = Math.max(0, Math.min(pMax, rank + elite + tier + hp));
  const k = power / pMax;
  const maxScale = e.boss ? (L.bossMaxScale ?? 1.05) : (L.maxScale ?? 1.16);
  return { power, scale: 1 + (maxScale - 1) * k, tintMix: (L.tintMax ?? 0.3) * k };
}

/** 흰색(0xffffff)에서 color 쪽으로 mix(0~1)만큼 물들인 틴트 색 */
export function tintToward(color, mix) {
  const m = Math.max(0, Math.min(1, mix));
  const ch = (sh) => Math.round(255 + (((color >> sh) & 255) - 255) * m);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** 색이 초록 계열인가(회복·유리 표시 고리를 흐리게 하려고) */
export const isGreen = (c) => { if (typeof c !== 'number') return false; const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; return g > 150 && g > r + 25 && g > b + 25; };

// 체력 바의 화면 좌표만 옮긴다. 경계에서 두 높이를 매 프레임 오가지 않게 여유를 둔다.
export function clearBarLane(base, neighbours, previous = 0) {
  const free = (offset, gap) => base+offset<=599 && base+offset>=110 &&
    neighbours.every(other=>Math.abs(base+offset-other.y)>=gap);
  if (free(0, previous ? 24 : 19)) return 0;
  if (previous && free(previous,19)) return previous;
  for (let i=1; i<=24; i++) {
    if (free(i*21,19)) return i*21;
    if (free(-i*21,19)) return -i*21;
  }
  return 0;
}
