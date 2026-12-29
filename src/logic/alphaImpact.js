// 우두머리 공격(2026-12-24 사용자 "공격 모션을 더 크고 화려하게, 타격감에서 쾌감이 오게, 성체 우두머리들이 싸우는 웅장한 대결처럼").
// 큰 동작 그림이 있는 동물만: 동작 시트의 공격 클립에 alpha { fx, power, weight }가 붙어 있음
//   (표 tools/pixellab/alpha_habits.py → tools/build_pixellab_motions.py가 넣음. 새 동물은 그림을 넣으면 저절로 켜짐)
// 여기는 숫자만(Phaser 없음, 시험 tests/alphaImpact.test.js). 그리기는 src/scenes/alphaFx.js. 피해·판정은 건드리지 않음.
import { tierPlan } from './blowTiers.js';
export const ALPHA_FX = ['claw', 'bite', 'horn', 'kick', 'peck', 'slam', 'grab'];
/** 화면 어둡게·집중선은 이 간격(ms)보다 자주 나오지 않음(번쩍임이 잦으면 눈이 아픔) */
export const BIG_GAP = 700;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** 지금 재생 중인 공격 클립의 우두머리 표시. 없으면 null */
export const alphaOf = (inst) => (inst?.cur?.clip?.alpha ?? null);
/** 이름으로(달려가기 전에 미리 알아볼 때) */
export const alphaClip = (inst, name) => (inst?.anims?.[name]?.alpha ?? null);

/**
 * 한 방의 연출 수치. since = 지난 큰 연출 뒤 지난 ms
 *  size 이펙트 크기(px) · freeze 둘이 맞붙은 채 멈추는 ms · shake [ms, 세기] · knock/hop 맞은 쪽이 밀리고 뜨는 px
 *  tier 평타·강타·스킬이 정해져 있으면 수치는 blowTiers.js에서(클립의 power는 안 봄)
 *  dim 배경 어둡게(0~1) · rays 집중선 · zoom 배경 당기기 · rocks 튀는 돌 수 · crack 땅 갈라짐
 */
export function alphaPlan(alpha, { kill = false, heavy = false, since = Infinity, tier = null, grow = 1 } = {}) {
  if (!alpha) return null;
  if (tier) return tierPlan(tier, { fx: ALPHA_FX.includes(alpha.fx) ? alpha.fx : 'claw', weight: alpha.weight ?? 1, kill, show: since >= BIG_GAP, grow });
  const w = alpha.weight ?? 1, p = (alpha.power ?? 1) * (kill ? 1.2 : 1), big = p > 1.1 || heavy;
  const show = since >= BIG_GAP;
  return {
    fx: ALPHA_FX.includes(alpha.fx) ? alpha.fx : 'claw', big, kill,
    size: Math.round(clamp(78 * (0.7 + 0.3 * w) * Math.sqrt(p), 60, 130)),
    life: big ? 460 : 380,
    freeze: Math.round(clamp(62 + 46 * p * w, 80, 170)),
    shake: [big ? 190 : 110, clamp(0.0024 * p * w, 0.002, 0.0062)],
    knock: Math.round(clamp(30 * p * w, 20, 78)), hop: Math.round(clamp(12 * p, 10, 24)),
    dim: show ? (big ? 0.5 : 0.24) : 0, rays: show && big, zoom: big ? 1 : 0.6,
    rocks: Math.round(clamp(5 * p * w, 4, 13)), crack: big && (w >= 0.9 || alpha.fx === 'slam'),
  };
}

/** 그림이 이미 크게 움직이므로 코드의 기울기·뛰기는 줄임(두 번 움직이면 몸이 미끄러져 보임) */
export const softStrike = (s) => s && { ...s, arc: s.arc * 0.2, angle: s.angle * 0.25, back: s.back * 0.5, reach: s.reach * 0.7 };
