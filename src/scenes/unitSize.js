import { gcfg } from '../logic/gauntlet.js';
import { dotDataFor } from './rigs.js';
import { idleNativeMetrics, sizeFixOf, GAUNTLET_UNIT_SCALE } from '../logic/bodySize.js';

/** 장면에서 쓰는 표시 크기 보정. 연전·무릉도원·길 전투가 같은 표를 봄 */
export function unitSizeFix(scene, unit, unitScale = GAUNTLET_UNIT_SCALE) {
  const data = scene.D ?? scene.data2;
  const B = gcfg(data).bodySize ?? {};
  const spiritK = scene.BF?.spiritK ?? data?.battlefield?.spiritK ?? 1;
  if (unit.kind === 'chimera' || unit.kind === 'weak') {
    const d = unit.kind === 'weak' ? scene.cache.json.get('dotM-slime') : dotDataFor(scene, unit.speciesId, 'adult');
    const st = d?.stages?.adult;
    if (!st) return 1;
    const metrics = idleNativeMetrics(d, st.set);
    return sizeFixOf(unit, { bodySize: B, spiritK, unitScale, metrics, stageScale: st.scale ?? 0.5 });
  }
  if (unit.kind !== 'base') return 1;
  const d = dotDataFor(scene, unit.speciesId, unit.stage);
  const st = d?.stages?.[unit.stage];
  if (!st) return 1;
  let adultMetrics = null, adultStageScale = 0.5;
  if (unit.stage === 'young' || unit.stage === 'teen') {
    const ad = dotDataFor(scene, unit.speciesId, 'adult');
    const ast = ad?.stages?.adult;
    if (ast) { adultMetrics = idleNativeMetrics(ad, ast.set); adultStageScale = ast.scale ?? 0.5; }
  }
  return sizeFixOf(unit, { bodySize: B, spiritK, unitScale, metrics: idleNativeMetrics(d, st.set), stageScale: st.scale ?? 0.5, adultMetrics, adultStageScale });
}
