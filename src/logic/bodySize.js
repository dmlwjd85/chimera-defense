// 동물·영물·키메라의 화면 표시 크기. 숫자는 config.gauntlet.bodySize 한 곳.
// 어린 < 성장기 < 성체 < 영물 = 키메라. 영물·키메라는 성체보다 한 체급만 위.

import { isTrue } from './chimeraGrade.js';

export const GAUNTLET_UNIT_SCALE = 0.374;
export const BATTLE_UNIT_SCALE = 0.242;
export const FIT_MIN = 0.22;
export const FIT_MAX = 1.8;

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** 가만히 선 그림의 가운데 넓이·키·너비(그림 칸). sizeFix와 같은 장(idle 1번째부터)을 씀 */
export function idleNativeMetrics(dot, setName) {
  const set = dot?.sets?.[setName];
  if (!set) return null;
  const frames = (set.idle?.frames ?? []).slice(1).map((f) => dot.rects?.[f]).filter(Boolean);
  if (!frames.length) {
    const h = Math.max(1, (dot.foot ?? 0) + 1 - (set.top ?? 0));
    return { area: h, height: h, width: h };
  }
  const mid = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[s.length >> 1]; };
  return {
    area: mid(frames.map((r) => Math.sqrt(Math.max(1, r[2]) * Math.max(1, r[3])))),
    height: mid(frames.map((r) => Math.max(1, r[3]))),
    width: mid(frames.map((r) => Math.max(1, r[2]))),
  };
}

/** 배율 1·단계 배율을 적용했을 때 화면 px. 예전 sizeFix의 area()와 같음 */
export function screenPx(native, unitScale, stageScale) {
  return native * 2 * (unitScale / 0.22) * (stageScale ?? 0.5);
}

/** 진키메라는 보통 키메라보다 이만큼 크게(2027-01-02 사용자 "진키메라 크기 기존 키메라보다 10프로 크게"). config.gauntlet.bodySize.truth */
export const truthScale = (unit, bodySize) => (isTrue(unit) ? (bodySize ?? {}).truth ?? 1.1 : 1);

export function fitTo(target, screen) {
  return screen > 0 ? clamp(target / screen, FIT_MIN, FIT_MAX) : 1;
}

/** 영물·키메라: 넓이와 키를 같이 보고, 키가 같은 체급 안에 들어오게 맞춤 */
export function mythicFit({ areaScreen, heightScreen, classArea, classHeight }) {
  const areaFit = fitTo(classArea, areaScreen);
  const heightFit = fitTo(classHeight, heightScreen);
  let fit = 0.38 * areaFit + 0.62 * heightFit;
  const h = heightScreen * fit;
  const lo = classHeight * 0.92, hi = classHeight * 1.08;
  if (h > 0 && h < lo) fit *= lo / h;
  if (h > hi) fit *= hi / h;
  return clamp(fit, FIT_MIN, FIT_MAX);
}

export function stageTarget(unit, bodySize = {}, spiritK = 1) {
  const B = bodySize;
  if (unit?.kind === 'weak') return B.slime ?? 65;
  if (unit?.kind === 'chimera') return (B.chimera ?? B.spirit ?? 126) * spiritK;
  if (unit?.stage === 'spirit') return (B.spirit ?? 126) * spiritK;
  const adult = B.adult?.[unit?.speciesId] ?? B.adult?.tiger ?? 104;
  const mul = B.stage?.[unit?.stage] ?? 1;
  return Math.max(B.min ?? 28, adult * mul);
}

export function mythicHeight(bodySize = {}, spiritK = 1) {
  return (bodySize.mythH ?? 118) * spiritK;
}

/**
 * 리그에 곱할 보정 배율.
 * metrics = idleNativeMetrics 결과, stageScale = 시트 stages[].scale
 */
export function growthFit({ areaScreen, heightScreen, areaTarget, adultHeight, stageMul }) {
  const areaFit = fitTo(areaTarget, areaScreen);
  if (!(adultHeight > 0) || !(stageMul < 1)) return areaFit;
  const heightFit = fitTo(adultHeight * stageMul, heightScreen);
  let fit = 0.42 * areaFit + 0.58 * heightFit;
  const h = heightScreen * fit;
  const want = adultHeight * stageMul;
  if (h > 0 && h < want * 0.92) fit *= (want * 0.92) / h;
  if (h > want * 1.08) fit *= (want * 1.08) / h;
  return clamp(fit, FIT_MIN, FIT_MAX);
}

export function sizeFixOf(unit, { bodySize = {}, spiritK = 1, unitScale = GAUNTLET_UNIT_SCALE, metrics, stageScale = 0.5, adultMetrics = null, adultStageScale = 0.5 } = {}) {
  if (!metrics) return 1;
  const areaScreen = screenPx(metrics.area, unitScale, stageScale);
  const heightScreen = screenPx(metrics.height, unitScale, stageScale);
  if (unit?.kind === 'chimera' || unit?.stage === 'spirit') {
    return truthScale(unit, bodySize) * mythicFit({
      areaScreen, heightScreen,
      classArea: stageTarget(unit, bodySize, spiritK),
      classHeight: mythicHeight(bodySize, spiritK),
    });
  }
  const areaTarget = stageTarget(unit, bodySize, spiritK);
  const stageMul = bodySize.stage?.[unit?.stage] ?? 1;
  let adultHeight = 0;
  if (adultMetrics && stageMul < 1) {
    const adultArea = screenPx(adultMetrics.area, unitScale, adultStageScale);
    const adultH = screenPx(adultMetrics.height, unitScale, adultStageScale);
    adultHeight = adultH * fitTo(stageTarget({ ...unit, stage: 'adult' }, bodySize, spiritK), adultArea);
  }
  return growthFit({ areaScreen, heightScreen, areaTarget, adultHeight, stageMul });
}

/** 시험·시안용: 보정 뒤 화면 넓이·키 */
export function displaySizeOf(unit, opts) {
  const fit = sizeFixOf(unit, opts);
  const stageScale = opts.stageScale ?? 0.5;
  const unitScale = opts.unitScale ?? GAUNTLET_UNIT_SCALE;
  return {
    fit,
    area: screenPx(opts.metrics.area, unitScale, stageScale) * fit,
    height: screenPx(opts.metrics.height, unitScale, stageScale) * fit,
    width: screenPx(opts.metrics.width ?? opts.metrics.area, unitScale, stageScale) * fit,
  };
}
