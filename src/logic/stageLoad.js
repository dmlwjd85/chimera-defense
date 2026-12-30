// 화면 관리(2026-12-26 "앞으로 이펙트가 화려해지면 기기에 부담이 될 수도 있어. 효율적인 화면관리가 필요해").
//  ① 이펙트 예산: 기기가 버거워하면 '되풀이되는' 이펙트만 덜 냄. 종류는 언제나 하나씩 다 보임(무슨 기술인지 알아볼 수 있게)
//  ② 그림 창고: 곧 나올 보스의 그림만 올려 두고 지나간 것은 내림. 기억이 작은 기기는 이펙트를 반쪽 그림으로
// 여기는 셈만(시험 tests/stageLoad.test.js). 장면에 붙이는 쪽은 scenes/stageLoad.js. 규칙·피해·난이도는 건드리지 않음

/** 단계마다 한 번에 낼 수 있는 양. area 이펙트 넓이의 합(화면 몇 장), copies 같은 그림 몇 장까지, bits 작은 입자 비율, ghosts 분신 테두리 장 수, pops 타격 도트 */
export const TIERS = [
  { area: 9, copies: 99, bits: 1, ghosts: 4, pops: 16 },
  { area: 4, copies: 8, bits: 0.6, ghosts: 2, pops: 10 },
  { area: 2.4, copies: 4, bits: 0.35, ghosts: 0, pops: 6 },
];
const avg = (L) => L.reduce((a, b) => a + b, 0) / L.length;

/** 장면 간격(ms)으로 단계를 정함. 버거우면 곧 줄이고, 넉넉해지면 천천히 되돌림. 되돌렸다가 금방 또 버거워지면 다음엔 더 오래 기다림 */
export class Pacer {
  constructor({ floor = 0, size = 15, up = 6000 } = {}) { Object.assign(this, { floor, size, wait: up, tier: floor, base: 1000 / 60, L: [], C: [], good: 0, bad: 0, since: 1e9 }); }
  /** 싸움이 없는 화면: 이 기기의 보통 간격을 배움. 절전으로 30장에 묶인 기기를 '버겁다'고 보지 않으려고(고르게 느린 것만) */
  calm(ms) {
    if (!(ms > 0) || ms > 1500) return; const C = this.C; C.push(ms); if (C.length < 60) return;
    const S = [...C].sort((a, b) => a - b), lo = S[6], mid = S[30], hi = S[53]; C.length = 0; this.base = hi - lo < 4 ? Math.max(8, Math.min(34, mid)) : Math.min(1000 / 60, mid);
  }
  get slow() { return Math.max(24, this.base * 1.35); }
  get easy() { return Math.max(19, this.base * 1.12); }
  /** 싸움 중. 지금 단계를 돌려줌 */
  push(ms) {
    if (!(ms > 0) || ms > 1500) return this.tier; this.since += ms; this.L.push(ms); if (this.L.length < this.size) return this.tier;
    const m = avg(this.L); this.L.length = 0;
    if (m > this.slow) {      // 두 번 잇달아(약 0.6초) 버거울 때만 줄임: 전투를 열 때 한 번 끊기는 것으로 바뀌지 않게
      this.good = 0; if (++this.bad >= 2 && this.tier < TIERS.length - 1) { if (this.since < 10000) this.wait = Math.min(60000, this.wait * 2); this.tier++; this.bad = 0; } return this.tier;
    }
    this.bad = 0;
    if (m < this.easy) { this.good += m * this.size; if (this.good >= this.wait && this.tier > this.floor) { this.tier--; this.good = 0; this.since = 0; } }
    else this.good = 0;
    return this.tier;
  }
}

/** 지금 떠 있는 이펙트의 장부 */
export class Budget {
  constructor() { this.live = new Map(); this.area = 0; this.shown = this.cut = 0; }
  /** 하나 더 내도 되는가. 처음 나오는 종류와 must(예고·맞는 순간)는 언제나 됨 */
  admit(name, area, tier, must = false) {
    const T = TIERS[tier] ?? TIERS[0], n = this.live.get(name) ?? 0;
    if (!must && n > 0 && (n >= T.copies || this.area + area > T.area)) { this.cut++; return false; }
    this.live.set(name, n + 1); this.area += area; this.shown++; return true;
  }
  free(name, area) { const n = (this.live.get(name) ?? 1) - 1; if (n > 0) this.live.set(name, n); else this.live.delete(name); this.area = this.live.size ? Math.max(0, this.area - area) : 0; }
  reset() { this.live.clear(); this.area = 0; }
}

/** 앞으로 ahead번 안에 나올 보스(중간 보스 포함). plan = 교전 표, enc = 다음 교전 번호 */
export function bossesAhead(plan, enc, isBoss, ahead = 3) { return [...new Set((plan ?? []).slice(Math.max(0, enc), Math.max(0, enc) + ahead).flatMap((q) => q?.ids ?? []))].filter(isBoss); }

/** 그림 기억이 작은 기기인가. memory = navigator.deviceMemory(GB, 모르면 null), touch = 손가락 기기, light = 가벼운 화면 */
export const smallMemory = ({ memory = null, touch = false, light = false } = {}) => light || (memory != null ? memory <= 4 : touch);

/** 치우지 않을 이펙트 그림: 곧 나올 보스와 그 지형 필살기, 모두가 쓰는 멧돼지 먼지, 데리고 있는 진키메라(holy = 두 부모)의 아우라 */
export const keepFxIds = ({ near, ters, holy = [] }) => [...near, ...near.flatMap(ters), 'boss_boar', ...holy.map((sp) => 'true_' + sp)];
