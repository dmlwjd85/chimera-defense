// 지구본 모습(2026-12-24 꾸미기 방). sea = 바다 세 겹(짙은 → 밝은), land = 대륙 색을 이 색으로 k만큼 물들임(대륙끼리 구별은 남김).
export const GLOBE_LOOK = {
  sakura: { sea: [0xd8698f, 0xf08fb0, 0xffc0d4], land: [0xffffff, 0.45], grid: 0xffffff, halo: [0xffa8c8, 0xffd0e0], rim: 0xffd3e2, stand: 0xcfd8e6, night: 0x5a1236, deco: 'petal' },
  ice: { sea: [0x2f74bb, 0x58b0e6, 0xa8e6fa], land: [0xf2fbff, 0.62], grid: 0xffffff, halo: [0x8fe0ff, 0xd0f4ff], rim: 0xe6fcff, stand: 0x9de2f8, night: 0x1d3f7a, deco: 'crack' },
  night: { sea: [0x0a0f2c, 0x141f4c, 0x20316e], land: [0x1c2350, 0.68], grid: 0x8089d6, halo: [0x5a6cff, 0x8f9fff], rim: 0x8f9fff, stand: 0x66708f, night: 0x02040f, deco: 'light' },
  lava: { sea: [0x97250d, 0xe0561a, 0xffa53a], land: [0x2a1c1e, 0.74], grid: 0xffd25e, halo: [0xff6a1e, 0xffa24a], rim: 0xffb35e, stand: 0x6d524b, night: 0x2a0606, deco: 'spark' },
  gold: { sea: [0x7a4a10, 0xb07c25, 0xe0b04a], land: [0xfff0b0, 0.6], grid: 0x5a3207, halo: [0xffd24a, 0xffe9a0], rim: 0xffe58a, stand: 0xf7cf4a, night: 0x3f1d05, deco: 'shine' },
  galaxy: { sea: [0x1f0d3f, 0x3d1b73, 0x6b3bb8], land: [0xd6b1fb, 0.5], grid: 0xd6b1fb, halo: [0x9a5fdc, 0xc9a0ff], rim: 0xd6b1fb, stand: 0xf7cf4a, night: 0x0a0922, deco: 'star' },
};
/** 바다 위 장식 점: [경도, 위도, 크기, 색, 깜빡임] */
export const GLOBE_DOTS = { petal: [0xfff2f6, 0xffd3e2], light: [0xffe08a, 0xfff6c0], spark: [0xfff3b0, 0xffd25e], shine: [0xfffbe0, 0xffffff], star: [0xffffff, 0xffe9a6], crack: [0xffffff, 0xe6fcff] };
export const globeDots = (kind) => (GLOBE_DOTS[kind] ? Array.from({ length: kind === 'light' || kind === 'star' ? 70 : 34 }, (_, i) => { const r = (k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); }; return [r(1) * 360 - 180, Math.asin(r(2) * 1.8 - 0.9) * 180 / Math.PI, 1 + Math.floor(r(3) * 2), GLOBE_DOTS[kind][i % 2], r(4) * 6]; }) : []);
export const mixColor = (a, b, k) => [16, 8, 0].reduce((s, q) => s | (Math.round(((a >> q) & 255) + (((b >> q) & 255) - ((a >> q) & 255)) * k) << q), 0);
