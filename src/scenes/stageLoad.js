// 화면 관리를 장면에 붙이는 쪽(셈은 logic/stageLoad.js). 새 이펙트는 Kit.fx(보스·필살기)·ProFx.play(하늘섬)·FX.burst/pfx(작은 것)로 내면 저절로 예산을 지킴
// 시험: 주소에 ?load=0·1·2 = 단계 고정. window.__load() = 지금 단계·이펙트 수·그림 기억
import { Pacer, Budget, TIERS, bossesAhead, keepFxIds } from '../logic/stageLoad.js';
import { fxKey, hasFxSheet } from './fxSheet.js';

export const SCREEN = 1280 * 720;
const forced = () => { try { const q = new URLSearchParams(location.search).get('load'); return q == null ? null : Math.max(0, Math.min(TIERS.length - 1, +q || 0)); } catch { return null; } };

export class StageLoad {
  /** fighting() = 지금 싸우는 중인가(아니면 이 기기의 보통 빠르기를 배움) */
  constructor(scene, fighting) {
    this.scene = scene; this.pacer = new Pacer({ floor: globalThis.__light ? (scene.renderer?.gl ? 1 : 2) : 0 }); this.book = new Budget(); this.fixed = forced(); scene.stageLoad = this;
    const beat = (t, dt) => (fighting() ? this.pacer.push(dt) : this.pacer.calm(dt)); scene.events.on('update', beat);
    scene.events.once('shutdown', () => { scene.events.off('update', beat); if (scene.stageLoad === this) scene.stageLoad = null; });
    if (typeof window !== 'undefined') window.__load = () => ({ tier: this.tier, base: +this.pacer.base.toFixed(1), live: this.book.live.size, area: +this.book.area.toFixed(2), shown: this.book.shown, cut: this.book.cut, mb: textureMB(scene) });
  }
  get tier() { return this.fixed ?? this.pacer.tier; }
  get T() { return TIERS[this.tier]; }
  /** 이펙트 하나를 내도 되는가(px = 화면 px² 넓이). 되면 hold(그림)으로 장부에 걸어 둠 */
  take(name, px, must = false) { return this.book.admit(name, px / SCREEN, this.tier, must); }
  hold(name, px, o) { o.once('destroy', () => this.book.free(name, px / SCREEN)); return o; }
}
/** 올려 둔 그림 모두의 크기(MB, 1칸 4바이트) */
export function textureMB(scene) { let m = 0; for (const t of Object.values(scene.textures.list)) for (const s of t.source ?? []) m += (s.width || 0) * (s.height || 0) * 4; return Math.round(m / 1e6); }

/** 이 그림을 쓰는 것이 화면에 있는가(내리기 전에 꼭 확인: 쓰는 중에 내리면 그리다가 멈춤) */
export function inUse(scene, key) { const walk = (L) => L.some((o) => o.texture?.key === key || (o.list?.length && walk(o.list))); return walk(scene.children.list); }

/** 보스의 몸·이펙트 그림 이름들. skin = 다른 보스 그림을 빌려 쓰는 보스 */
const bodyOf = (key) => /^dot-m-en_(.+?)(?:_t\d)?$/.exec(key)?.[1] ?? null;
/**
 * 곧 나올 보스 것만 남기고 내림. all = 모든 보스 id, near = 곧 나올 보스 id, ters = 보스 id → 지형 필살기 그림 이름들, holy = 데리고 있는 진키메라의 부모(아우라 그림은 남김). 내린 그림 이름을 돌려줌
 */
export function dropFarBosses(scene, { all, near, ters, skins, holy = [] }) {
  const keepFx = new Set(keepFxIds({ near, ters, holy }).map(fxKey)), keepBody = new Set([...near, ...near.map(skins).filter(Boolean)]), boss = new Set(all), gone = [];   // 멧돼지 그림의 먼지는 모두가 씀
  for (const key of scene.textures.getTextureKeys()) {
    const fx = key.startsWith('bossart-') && !key.startsWith('bossart-ult_') && !keepFx.has(key) && hasFxSheet(key.slice(8)), b = bodyOf(key), body = b && boss.has(b) && !keepBody.has(b);
    if ((fx || body) && !inUse(scene, key)) { scene.textures.remove(key); gone.push(key); }
  }
  return gone;
}
export { bossesAhead };
