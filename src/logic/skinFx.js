// 스킨 둘레의 작은 도트 알갱이(꽃잎·눈·별·불씨…). 모양은 글자 그림, 움직임은 시간만 받는 순수 함수라 상점·전투·첫 화면이 똑같이 보인다.
// 전투에서는 눈이 어지럽지 않게(docs/game.md 차분한 전투) 수를 줄이고 몸 뒤쪽으로만 돈다.
export const FX_ART = {
  petal: { pal: { a: '#ffd3e2', b: '#f58fb4', c: '#fff2f6' }, rows: ['.ca.', 'caab', 'aab.', '.b..'] },
  leaf: { pal: { a: '#f2872c', b: '#b8431b', c: '#ffc659' }, rows: ['..c.', '.caa', 'aab.', '.b..'] },
  snow: { pal: { a: '#ffffff', b: '#bfe6ff' }, rows: ['..b..', '.bab.', 'baaab', '.bab.', '..b..'] },
  star: { pal: { a: '#ffffff', b: '#ffe58a' }, rows: ['..b..', '..a..', 'baaab', '..a..', '..b..'] },
  spark: { pal: { a: '#fffbe0', b: '#ffd24a' }, rows: ['.b.', 'bab', '.b.'] },
  ember: { pal: { a: '#fff0a0', b: '#ff9a2e', c: '#e0441a' }, rows: ['.b.', 'bab', '.c.'] },
  violet: { pal: { a: '#ffffff', b: '#c38bff', c: '#7b3fd0' }, rows: ['.b.', 'bab', 'cbc', '.c.'] },
  ice: { pal: { a: '#ffffff', b: '#8fe0ff', c: '#3f8fe0' }, rows: ['.b.', 'bab', 'cbc', '.c.'] },
  bubble: { pal: { a: '#ffffff', b: '#9beaf5' }, rows: ['.bb.', 'ba.b', 'b..b', '.bb.'] },
};
const FALL = new Set(['petal', 'leaf', 'snow']), TWINKLE = new Set(['star', 'spark']);
const frac = (v) => v - Math.floor(v), rnd = (i, k) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);

/** 알갱이 자리: 발밑 가운데가 (0,0), w·h = 몸 크기(px), n = 수. → [{ x, y, alpha, scale }] */
export function fxDots(kind, t, n, w, h) {
  const out = [];
  if (!FX_ART[kind]) return out;
  for (let i = 0; i < n; i++) {
    const life = 2.6 + rnd(i, 1) * 1.8, p = t / life + rnd(i, 2), k = frac(p), turn = Math.floor(p);
    const lane = ((i + 0.5) / n + rnd(i, 3 + turn % 5) * 0.12) % 1;
    if (TWINKLE.has(kind)) {   // 제자리에서 반짝: 몸 둘레 타원 위
      const a = (lane + turn * 0.37) * Math.PI * 2;
      out.push({ x: Math.cos(a) * w * 0.58, y: -h * 0.52 + Math.sin(a) * h * 0.5, alpha: Math.sin(k * Math.PI), scale: 0.6 + 0.4 * Math.sin(k * Math.PI) });
    } else {
      const sway = Math.sin(t * 1.7 + i * 2.1) * w * 0.07, up = FALL.has(kind) ? 1 - k : k;
      out.push({ x: (lane - 0.5) * w * 1.25 + sway, y: -up * h * 1.12, alpha: Math.min(1, k * 5, (1 - k) * 3), scale: 1 });
    }
  }
  return out;
}
