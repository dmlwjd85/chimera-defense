// 진영 대치(2026-12-04 선생님 "배치에서 오는 재미를 살려 주고 싶어 · 진영 배치에서부터 전투를 시작하는 느낌으로 자리 안내 강화").
// 순수 계산만(화면·전투 상태를 안 건드림). gauntlet.js와 정비 화면이 같이 씀.
//  ① 칸 모양 진형: 1열(맨 앞 세로줄)의 모양으로 정함 — 🧱방진(1열 세 칸 꽉) · 🦅학익진(1열 위·아래만, 가운데 비움) · 🐟어린진(1열 가운데만) · 그 밖은 흩어짐
//     🦅학익진 > 🐟어린진 > 🧱방진 > 🦅학익진 (쐐기가 파고들면 날개가 감싸고, 쐐기는 벽 한가운데를 뚫고, 벽은 얇은 날개를 정면으로 밀어냄)
//  ② 적 대열: 교전 전에 칸 모양으로 미리 정해 둠(정비 때 보임 = 정찰)
//  ③ 줄 대결: 줄(위·가운데·아래)마다 맨 앞끼리 누가 맞서는지 한 줄 안내
// 자리 번호 = 열×3 + 줄 (열 0 = 1열 앞, 줄 0 = 위)

const colOf = (s) => Math.floor(s / 3);
const laneOf = (s) => s % 3;

/** 진형마다 채우는 칸 순서(앞 → 뒤). 마릿수만큼 앞에서부터 씀 */
export const SHAPE_CELLS = {
  bang: [1, 0, 2, 4, 3, 5, 7, 6, 8],
  hak: [0, 2, 4, 3, 5, 7, 6, 8, 1],
  eo: [1, 4, 3, 5, 7, 6, 8, 0, 2],   // 8마리면 1열이 가운데+위 → 흩어짐(드묾)
};
export const SHAPES = ['hak', 'eo', 'bang'];

/** 칸 9개(참/거짓 또는 무엇이든 들어 있으면 참) → 진형 이름. 1열 모양만 봄. 아무 모양도 아니면 null(흩어짐) */
export function shapeOf(occ) {
  const has = (s) => !!occ[s];
  const front = [0, 1, 2].filter(has);
  if (front.length === 3) return 'bang';
  if (front.length === 2 && has(0) && has(2)) return 'hak';
  // 편익진은 한 날개를 두 겹 세우고 반대 길을 완전히 비운다. 상성은 중립.
  if (front.length === 2 && has(1) && [0,2].some(y=>has(y)&&has(y+3)&&![2-y,5-y,8-y].some(has))) return 'wing';
  if (front.length === 1 && has(1)) return 'eo';
  return null;   // 한쪽 날개만·가운데+한쪽 등은 흩어짐(비김)
}

/** 상성: 1 = 우리가 유리, −1 = 불리, 0 = 비김(한쪽이라도 흩어짐이면 비김) */
export function shapeAdv(us, them, beats) {
  if (!us || !them || !beats) return 0;
  if (beats[us] === them) return 1;
  if (beats[them] === us) return -1;
  return 0;
}

/** 이 진형을 이기는 진형 */
export const counterOf = (shape, beats) => (shape && beats ? Object.keys(beats).find((k) => beats[k] === shape) ?? null : null);

const ROLE_RANK = { bruiser: 0, skirm: 1, ranged: 2, support: 3 };

/** 적 무리 진형 고르기(무작위 없이 정함 — 미리 보기와 실제가 늘 같게).
 *  브루저 셋 이상 = 방진, 돌파꾼 둘 이상 = 어린진, 원거리·응원 둘 이상 = 학익진, 그 밖은 교전 번호로 돌아가며 */
export function pickShape(roles, idx = 0) {
  const n = roles.length, c = (r) => roles.filter((x) => x === r).length;
  if (n >= 9) return 'bang';
  const f = c('bruiser') + c('skirm');   // 1열에 세울 만한(막기·돌파) 마릿수 — 응원·원거리를 맨 앞에 세우는 진형은 안 고름
  const ok = (s) => (s === 'bang' ? n >= 3 && f >= 3 : s === 'hak' ? n >= 2 && f >= 2 : n >= 1);
  let want = c('bruiser') >= 3 ? 'bang' : c('skirm') >= 2 ? 'eo' : c('ranged') + c('support') >= 2 ? 'hak' : SHAPES[idx % 3];
  if (!ok(want)) want = ['eo', 'hak', 'bang'].find(ok) ?? 'eo';
  return want;
}

/** 진형 모양대로 앉히기: roles[i] = i번째 동물(또는 적)의 역할 → seats[i]. 앞 칸부터 브루저 → 돌파꾼 → 원거리 → 응원 순 */
export function shapeSeats(shape, roles) {
  const cells = (SHAPE_CELLS[shape] ?? SHAPE_CELLS.bang).slice(0, Math.min(9, roles.length));
  const front = cells.map((s, i) => [s, i]).sort((a, b) => colOf(a[0]) - colOf(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const who = roles.map((_, i) => i).sort((a, b) => (ROLE_RANK[roles[a]] ?? 1) - (ROLE_RANK[roles[b]] ?? 1) || a - b);
  const seats = Array(roles.length).fill(null);
  who.forEach((k, j) => { if (j < front.length) seats[k] = front[j]; });
  return seats;
}

/** 줄마다 맨 앞에 선 친구(없으면 null) */
export function frontOf(cells, lane) {
  for (let c = 0; c < 3; c++) { const v = cells[c * 3 + lane]; if (v) return { v, seat: c * 3 + lane, col: c }; }
  return null;
}

/** 받침: 2열 브루저가 같은 줄 1열 브루저 바로 뒤에 섬 */
export const isBraceSeat = (styles, seat) => colOf(seat) === 1 && styles[seat] === 'bruiser' && styles[laneOf(seat)] === 'bruiser';
/** 선봉: 1열에 선 근접 딜러(돌파꾼) */
export const isVanguardSeat = (styles, seat) => colOf(seat) === 0 && styles[seat] === 'skirm';

/**
 * 줄 대결 안내. us[9]·them[9] = 칸마다 역할('bruiser'·'skirm'·'ranged'·'support'), 빈칸 null, 적의 숨은 칸 '?'.
 * 돌려주는 값: 줄 0~2마다 { lane, u, e, kind, text }  (kind: good 👍 · even 💪 · risk 🎯 · bad ⚠ · cover 🛡 · open 👉 · unknown ❓ · none)
 * 지금 전투 규칙을 그대로 글로 옮김: 브루저는 옆 줄(1칸)까지 막음 · 1열 딜러·응원은 많이 맞음 · 비운 줄로 적이 밀고 들어옴
 */
export function laneDuel(us, them) {
  const out = [];
  for (let l = 0; l < 3; l++) {
    const a = frontOf(us, l), b = frontOf(them, l);
    const ar = a?.v, br = b?.v;
    let kind = 'none', text = '';
    if (!a && !b) { kind = 'none'; text = ''; }
    else if (!a) {
      const cover = [l - 1, l + 1].some((x) => x >= 0 && x < 3 && [0, 1, 2].some((c) => us[c * 3 + x] === 'bruiser'));
      if (cover) { kind = 'cover'; text = '🛡 옆 브루저가 막아 줘요'; }
      else { kind = 'bad'; text = '⚠ 빈 줄: 적이 뒤로 들어와요'; }
    } else if (!b) { kind = 'open'; text = '👉 빈 줄: 밀고 들어가요'; }
    else if (br === '?') { kind = 'unknown'; text = '❓ 누가 올지 몰라요'; }
    else if (ar === 'bruiser') {
      if (br === 'bruiser') { const brace = isBraceSeat(us, 3 + l) && a.col === 0; kind = brace ? 'good' : 'even'; text = brace ? '💪 힘싸움 + 🛡받침' : '💪 힘싸움'; }
      else { kind = 'good'; text = '👍 앞에서 꽉 눌러요'; }
    } else if (ar === 'skirm') {
      if (a.col === 0) { kind = br === 'bruiser' ? 'risk' : 'good'; text = br === 'bruiser' ? '🎯 선봉: 첫 방 세게 · 많이 맞음' : '👍 선봉이 먼저 때려요'; }
      else { kind = br === 'bruiser' ? 'bad' : 'even'; text = br === 'bruiser' ? '⚠ 막을 친구가 없어요' : '⚔ 서로 치고받아요'; }
    } else {
      kind = 'bad'; text = br === 'bruiser' ? '⚠ 약한 친구가 맨 앞이에요' : '⚠ 응원·원거리가 맨 앞이에요';
    }
    out.push({ lane: l, u: ar ?? null, e: br ?? null, kind, text });
  }
  return out;
}

/** 줄 대결 점수(봇·추천용): good 2 · open 1.5 · even/cover/risk 0.5~1 · bad −2 */
export function laneScore(duel) {
  const W = { good: 2, open: 1.5, even: 1, cover: 0.5, risk: 0.5, unknown: 0.5, bad: -2, none: 0 };
  return duel.reduce((a, d) => a + (W[d.kind] ?? 0), 0);
}

/**
 * 이 칸에 이 역할을 두면 어떤가(끌어 놓을 때 한 줄 안내). styles = 놓은 뒤의 칸 9개 역할.
 * lu = config.gauntlet.lineup(덤 수치: vanguard·vanguardTip·brace·backPush)
 */
export function seatNote(styles, seat, style, lu = {}) {
  const c = colOf(seat), pct = (x) => Math.round((x ?? 0) * 100);
  if (style === 'bruiser') {
    if (c === 0) return { good: true, text: '🛡 1열 막기: 딱 맞아요' };
    if (c === 1) return isBraceSeat(styles, seat) ? { good: true, trick: true, text: `🛡 받침: 앞 브루저 힘 +${lu.brace ?? 12}% · 뒤를 막음` } : { good: false, text: `🛡 2열 브루저: 늦게 막아요(힘 −${pct(lu.backPush ?? 0.15)}%)` };
    return { good: false, text: `⚠ 3열 브루저: 힘이 약해요(−${pct((lu.backPush ?? 0.15) * 2)}%)` };
  }
  if (style === 'skirm') {
    if (c === 0) return { good: true, trick: true, text: `🎯 선봉: 첫 공격 +${seat === 1 ? `${lu.vanguard ?? 50}%(어린진 끝 +${lu.vanguardTip ?? 100}%)` : `${lu.vanguard ?? 50}%`} · 많이 맞음` };
    return { good: true, text: c === 1 ? '⚔ 2열 때리기: 딱 맞아요' : '⚔ 3열에서 달려 나가요' };
  }
  if (style === 'ranged') return c === 0 ? { good: false, text: '⚠ 맨 앞 원거리: 약하고 많이 맞음' } : { good: true, text: '🏹 뒤에서 쏴요: 딱 맞아요' };
  if (style === 'support') return c === 0 ? { good: false, text: '⚠ 맨 앞 응원: 많이 맞음' } : { good: true, text: c === 2 ? '✚ 3열 응원하기: 딱 맞아요' : '✚ 2열에서 응원해요' };
  return null;
}
