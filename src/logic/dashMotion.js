// 치고 빠지기 자리 계산(Phaser 없이 시험 가능).
// 예전: 거리와 상관없이 0.27초에 닿고, 출발이 급함(ease-out) → 뒷줄을 노리는 도둑여우가
// 한 프레임에 수십 픽셀씩 튀며 왔다갔다 보였음(448px 기준 첫 프레임 79px, 최고 4743px/초).

/** 짧은 거리도 이 시간(초)보다 더 빨리 닿지 않음(예전 0.27초) */
export const DASH_MIN_ARRIVE = 0.27;
/** 그 자리에서 치는 시간(초) */
export const DASH_HOLD = 0.46;
/** 초당 이 거리(px)보다 빨리 달리지 않음 */
export const DASH_MAX_SPEED = 420;

const clamp01 = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p);
/** 부드러운 가속·감속(0에서 속도 0, 가운데가 가장 빠름) */
export const smooth = (p) => { const t = clamp01(p); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

/** 예전 곡선(재현·비교용): 출발이 가장 빠름 */
export function legacyOut(k, a = 0.28, b = 0.7) {
  return k < a ? 1 - Math.pow(1 - k / a, 3) : k < b ? 1 : 1 - (k - b) / (1 - b);
}

/**
 * dx·dy(px)만큼 달려갔다 돌아오는 시간표.
 * 반환: { t, dur, dx, dy, arrive, leave } — arrive/leave는 dur 대비 비율(0~1)
 */
export function dashPlan(dx, dy, opt = {}) {
  // opt.bow(px): 옆으로 빙 돌아가는 길(탱커 줄을 피해 돌아 뛰기) · opt.lift(px): 점프(뛰어넘는 종만) · opt.speed: 달리기 빠르기
  const bow = opt.bow ?? 0, lift = opt.lift ?? 0;
  const dist = Math.hypot(dx ?? 0, dy ?? 0) * (bow ? 1 + Math.min(0.5, Math.abs(bow) / 260) : 1);
  const sp = opt.speed ?? DASH_MAX_SPEED;
  const arrive = Math.max(DASH_MIN_ARRIVE, dist / sp);
  const leave = arrive * 1.18;
  const hold = Math.max(DASH_HOLD, opt.stay ?? 0);   // opt.stay(초): 두 번 때리는 큰 동작은 다 때릴 때까지 표적 앞에 머묾(logic/spacing.js stayFor)
  const dur = arrive + hold + leave;
  return { t: 0, dur, dx: dx ?? 0, dy: dy ?? 0, arrive: arrive / dur, leave: (arrive + hold) / dur, bow, lift };
}

// Integrate a smooth velocity ramp at either end, cruising in between.
// Peak speed is 1.25 times the average instead of twice the average.
export function strideCurve(t, ramp = .2) {
  const p = clamp01(t);
  const a = Math.min(p, 1 - p);
  const k = a / ramp;
  const dist = a < ramp ? ramp * k ** 3 * (1 - k / 2) : a - ramp / 2;
  return p > .5 ? 1 - dist / (1 - ramp) : dist / (1 - ramp);
}

/** 진행 k(0~1 = t/dur)에서 본래 자리 대비 오프셋. back이면 돌아오는 중.
 *  돌아올 때도 달려서 옴(깡충 뛰는 건 점프하는 종만 — lift) */
export function dashOffset(dash, k) {
  const a = dash.arrive ?? 0.28, b = dash.leave ?? 0.7;
  const out = k < a ? strideCurve(k / a) : k < b ? 1 : 1 - strideCurve((k - b) / (1 - b), .28);
  const side = Math.sin(out * Math.PI);   // 가는 길·오는 길 가운데에서 가장 큼, 닿은 자리·제자리에서는 0
  const lift = (dash.lift ?? 0) * side * (k > b ? .23 : 1);
  return { ox: dash.dx * out, oy: dash.dy * out + (dash.bow ?? 0) * (k>b ? .75 : 1) * side - lift, back: k > b, out, lift };
}

/** 60프레임으로 걸어 가며 숫자로 재기(재현·시험용). formula: 'plan' | 'legacy' */
export function measureDash(dx, dy, { dt = 1 / 60, formula = 'plan' } = {}) {
  const dash = formula === 'legacy'
    ? { t: 0, dur: 0.95, dx, dy, arrive: 0.28, leave: 0.7 }
    : dashPlan(dx, dy);
  const off = formula === 'legacy'
    ? (k) => ({ ox: dx * legacyOut(k, dash.arrive, dash.leave), oy: 0 })
    : (k) => dashOffset(dash, k);
  let prev = 0, peak = 0, first = 0, maxStep = 0, n = 0;
  for (let t = 0; t <= dash.dur + 1e-9; t += dt) {
    const x = off(t / dash.dur).ox;
    const step = n === 0 ? 0 : x - prev;
    if (n === 1) first = step;
    if (n > 0) { peak = Math.max(peak, Math.abs(step) / dt); maxStep = Math.max(maxStep, Math.abs(step)); }
    prev = x; n++;
  }
  return { dist: Math.hypot(dx, dy), dur: dash.dur, arrive: dash.arrive * dash.dur, firstPx: first, peakPxS: peak, maxStep };
}

/** 이미 달려가는 중이면 새 치고 빠지기를 시작하지 않음(중간에 다시 잡히면 튀어 보임) */
export const dashBusy = (dash) => !!(dash && dash.t < dash.dur);
