// 날씨·승리 축하 연출(2026-12-24 꾸미기 방). 시간(초)만 받아 그릴 것 목록을 돌려주는 순수 함수라, 첫 화면·승리 화면·상점 미리 보기·시험이 똑같이 본다.
// 그릴 것: ['img', 그림 이름, x, y, 배율, 투명도, 빛남?] · ['box', x, y, w, h, 색, 투명도, 빛남?] · ['halo', x, y, 반지름, 색, 세기](둥근 빛) · ['band', x, w, 위, 아래, 색, 세기](오로라 한 줄: 아래가 밝고 위로 스러짐)
// 화면은 1280×720. 그림은 아래 도트 글자 그림(SPRITES)이고 실제 그리기는 scenes/showStage.js가 한다.
const frac = (v) => v - Math.floor(v), rnd = (i, k = 0) => frac(Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), { sin, cos, PI, abs, floor, sqrt, max, min } = Math;
const mix = (a, b, k) => { const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s; return f(16) | f(8) | f(0); };

const P = { a: '#ffe3ec', b: '#fbb4cb', c: '#ee86a8', d: '#c85a82' }, L = { a: '#ffd86a', b: '#f39a2c', c: '#d2571c', d: '#8f2d14' }, S = { a: '#ffffff', b: '#cfeaff', c: '#86bdf0' };
const G = { a: '#fffbd6', b: '#ffdf5c', c: '#eda91e', d: '#a8650f', o: '#5a3207' };
export const SPRITES = {
  petal0: { pal: P, rows: ['..aa..', '.aabb.', 'aabbcc', '.bbcc.', '..cd..'] },
  petal1: { pal: P, rows: ['.aab.', 'aabbc', '.bccd', '..d..'] },
  petal2: { pal: P, rows: ['..ab', '.abc', 'abbc', 'bcd.', 'cd..'] },
  petal3: { pal: P, rows: ['aabb..', '.bbccd'] },
  leaf0: { pal: L, rows: ['...a...', '.a.b.a.', '.bbabb.', 'abbabbc', '.bcacb.', '..cac..', '...d...', '...d...'] },
  leaf1: { pal: L, rows: ['..a...', '.abb..', 'abbab.', '.bacbc', '..ccc.', '....d.'] },
  leaf2: { pal: L, rows: ['ab.....', '.abbcc.', '..bcccd', '......d'] },
  leaf3: { pal: { ...L, a: '#ffb25e', b: '#e0552a', c: '#a52a20' }, rows: ['...a...', '.a.b.a.', '.bbabb.', 'abbabbc', '.bcacb.', '..cac..', '...d...', '...d...'] },
  flake0: { pal: S, rows: ['.....a.....', '...a.b.a...', '....aba....', '.a...a...a.', '..ab.a.ba..', 'aba.aaa.aba', '..ab.a.ba..', '.a...a...a.', '....aba....', '...a.b.a...', '.....a.....'] },
  flake1: { pal: S, rows: ['..a..', '.bab.', 'aaaaa', '.bab.', '..a..'] },
  flake2: { pal: S, rows: ['.a.', 'aba', '.a.'] },
  bubble: { pal: { a: '#ffffff', b: '#a8f0ff', c: '#ffc0ea', d: '#bfc8ff', e: '#fff0a8' }, rows: ['....bbbb....', '..bb....dd..', '.b........d.', '.b.aa.....d.', 'b.aa.......d', 'b.a........c', 'b..........c', 'e..........c', '.e........c.', '.e......a.c.', '..ee....cc..', '....eecc....'] },
  star0: { pal: { a: '#ffffff', b: '#fff0a8', c: '#ffcf4d' }, rows: ['....a....', '....a....', '...bab...', '..cbabc..', 'aaaaaaaaa', '..cbabc..', '...bab...', '....a....', '....a....'] },
  star1: { pal: { a: '#ffffff', b: '#ffe58a' }, rows: ['..b..', '..a..', 'baaab', '..a..', '..b..'] },
  star2: { pal: { a: '#ffffff', b: '#c9b0ff', c: '#8f6bff' }, rows: ['...b...', '...a...', '..cac..', 'baaaaab', '..cac..', '...a...', '...b...'] },
  coin0: { pal: G, rows: ['..oooo..', '.obbbbo.', 'obaaabco', 'obabbcco', 'obabbcco', 'obbbccdo', '.occcdo.', '..oooo..'] },
  coin1: { pal: G, rows: ['..ooo..', '.obabo.', 'obabbco', 'obabbco', 'obabbco', 'obbbcdo', '.occdo.', '..ooo..'] },
  coin2: { pal: G, rows: ['.oo.', 'obco', 'oaco', 'oaco', 'oaco', 'oaco', 'obdo', '.oo.'] },
  lantern: { pal: { a: '#fffbe0', b: '#ffe08a', c: '#ffab4a', d: '#ef6a2c', e: '#a83420', o: '#4a1a18', g: '#ffd84d' }, rows: ['....oooooo....', '..oobbbbbboo..', '.obbccccccbco.', '.obcccccccdco.', 'obbccbbbccccdo', 'obccbbbbbccddo', 'obccbaaabccddo', 'obcbbaaabbcddo', 'obcbaaaaabcddo', '.ocbaaaaabcdo.', '.ocbbaaabbcdo.', '.odcbaaabcdeo.', '..odcbbbcdeo..', '..ogggggggdo..', '...oooooooo...', '.....g..g.....', '.....g..g.....', '......gg......'] },
  wisp0: { pal: { a: '#ffffff', b: '#bff4ff', c: '#5fc8ff', d: '#2f7ae8', e: '#2a3fae' }, rows: ['.....d....', '....dc..e.', '..e.dcd...', '...dcccd..', '..dccbcd..', '..dcbbccd.', '.dcbbabcd.', '.dcbaabcd.', '.dcbaabcd.', '..dcbbcd..', '...dddd...'] },
  wisp1: { pal: { a: '#ffffff', b: '#bff4ff', c: '#5fc8ff', d: '#2f7ae8', e: '#2a3fae' }, rows: ['...d......', '.e.cd.....', '...dcd..e.', '..dcccd...', '..dcbccd..', '.dccbbcd..', '.dcbabbcd.', '.dcbaabcd.', '.dcbaabcd.', '..dcbbcd..', '...dddd...'] },
  // 용의 승천: 빛으로 된 머리와 몸 마디
  dhead: { pal: { a: '#ffffff', b: '#fff3b0', c: '#ffd24a', d: '#f0932a', e: '#b8501a', k: '#5a1f0c', r: '#ff5a4a' }, rows: [
    '.......cb.......cb..........', '......cbd......cbd..........', '.....cbd.cb...cbd...........', '....cbdcbd...cbd............', '....cbbbd...cbd..dd.........', '..d..cbbd..cbbdddccd........', '.ddd.dcbbddcbbbcccccd.......', 'ddcdddccbbbbbbbccccccdd.....', '.dcccccbbbabbbbcrrccccccdd..', '..dccccbbaabbbbcrkcccbbcccd.', 'dddcccbbbaabbbbccccbbbbbcckd', '.ddcccbbbabbbbbbbbbbbbbbbccd', '..dcccccbbbbbbbbbbbbbbccccd.', 'd.dddccccbbbbbbcaacaacaaced.', '.dddcdccccbbbcceeeeeeeeeee..', '..dccddcccccccccaacaacaace..', '.dd.dd.ddccccccccccccccce...', '........dddcccdddddddddd....', '.........dcd.dcd............', '..........d...dc............'] },
  dbody: { pal: { a: '#ffffff', b: '#fff3b0', c: '#ffd24a', d: '#f0932a', e: '#b8501a' }, rows: ['....ddd.....', '..ddcccdd...', '.dccbbbccd..', '.dcbbabbcd..', 'dcbbaaabbcd.', 'dcbbaabbbcd.', 'dccbbbbbccd.', '.dccbbbcce..', '.edcccccde..', '..eeddde....'] },
  dfin: { pal: { b: '#fff3b0', c: '#ff8a5a', d: '#e0442a' }, rows: ['..b...', '.bcd..', 'bccd..', '.bccd.', '..dd..'] },
  ribbon0: { pal: { a: '#ff7f9f', b: '#d8486f' }, rows: ['aa..', '.aa.', '..bb', '.bb.', 'aa..', '.aa.', '..bb', '.bb.'] },
  ribbon1: { pal: { a: '#7fd8ff', b: '#3f8fe0' }, rows: ['..aa', '.aa.', 'bb..', '.bb.', '..aa', '.aa.', 'bb..', '.bb.'] },
  ribbon2: { pal: { a: '#ffe06a', b: '#e8a020' }, rows: ['aa..', '.aa.', '..bb', '.bb.', 'aa..', '.aa.', '..bb', '.bb.'] },
  ribbon3: { pal: { a: '#9cf0a8', b: '#3fae6a' }, rows: ['..aa', '.aa.', 'bb..', '.bb.', '..aa', '.aa.', 'bb..', '.bb.'] },
};
/** 큰 눈꽃 41×41: 여섯 갈래 가지와 결정 */
const bigFlake = () => { const n = 41, c = 20; return Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => { const x = i - c, y = j - c, d = Math.hypot(x, y); if (d > 20.4) return '.'; const a = ((Math.atan2(y, x) + PI / 2 + PI * 4) % (PI / 3)) - PI / 6, u = d * cos(a - PI / 6 * Math.sign(a)), v = abs(d * sin(a - PI / 6 * Math.sign(a))); const q = PI / 3, b = ((Math.atan2(y, x) + PI / 2 + PI * 4 + q / 2) % q) - q / 2, U = d * cos(b), V = abs(d * sin(b)); void u; void v; if (V < 0.95) return 'a'; for (const [at, len] of [[8, 5.5], [12.5, 5], [16.5, 2.6]]) { const w = U - at - V * 0.62; if (abs(w) < 0.85 && V < len) return V < len * 0.6 ? 'b' : 'c'; } return abs(d * cos(((Math.atan2(y, x) + PI / 2 + PI * 4) % q) - q / 2) - 5.6) < 0.8 ? 'b' : '.'; }).join('')); };
SPRITES.flakeBig = { pal: S, rows: bigFlake() };
const spin = (name, n, t, i, sp = 5) => name + (floor(t * sp + i * 1.7) % n);
/** 둥글게 번지는 빛 */
const halo = (o, x, y, r, c, a) => o.push(['halo', x, y, r * 1.5, c, clamp(a)]);

const fall = (name, frames, n, { speed = [60, 60], sway = 40, wind = -30, size = [2, 2], spinV = 5 } = {}) => (t) => Array.from({ length: n }, (_, i) => {
  const v = speed[0] + rnd(i, 1) * speed[1], span = 720 + 80, y = frac(t * v / span + rnd(i, 2)) * span - 40, near = rnd(i, 5);
  return ['img', frames ? spin(name, frames, t, i, spinV) : name, frac((rnd(i, 3) * 1360 + wind * (y / v) * 1.1 + 4000) / 1360) * 1360 - 40 + sin(t * (0.8 + rnd(i, 4)) + i) * sway, y, size[0] + floor(near * (size[1] + 0.99)), 0.62 + near * 0.38];
});
export const AIR = {
  petal: fall('petal', 4, 58, { speed: [48, 62], wind: -46, size: [2, 3], spinV: 4 }),
  leaf(t) { return fall('leaf', 3, 34, { speed: [50, 50], wind: -30, sway: 60, size: [2, 3], spinV: 3 })(t).map((o, i) => (i % 3 ? o : ['img', 'leaf3', ...o.slice(2)])); },
  snow(t) { return [...fall('flake2', 0, 60, { speed: [36, 40], wind: -12, sway: 18, size: [2, 1] })(t), ...fall('flake1', 0, 26, { speed: [52, 40], wind: -16, sway: 26, size: [3, 1] })(t + 40), ...fall('flake0', 0, 14, { speed: [62, 34], wind: -20, sway: 34, size: [3, 1] })(t + 90)]; },
  bubble(t) { return Array.from({ length: 22 }, (_, i) => { const v = 34 + rnd(i, 1) * 40, k = frac(t * v / 800 + rnd(i, 2)); const s = 2 + floor(rnd(i, 5) * 3), pop = k > 0.96; return pop ? ['img', 'star1', rnd(i, 3) * 1280, 760 - k * 800, 2, (1 - k) * 25] : ['img', 'bubble', rnd(i, 3) * 1280 + sin(t * (0.5 + rnd(i, 4)) + i * 2) * 34, 760 - k * 800, s, 0.85]; }); },
  firefly(t) {
    const o = []; for (let i = 0; i < 34; i++) { const a = max(0, sin(t * (0.9 + rnd(i, 1)) + i * 2.1)) ** 1.6; if (a < 0.03) continue; const x = rnd(i, 2) * 1280 + sin(t * 0.31 + i) * 60 + sin(t * 0.83 + i * 3) * 18, y = 200 + rnd(i, 3) * 500 + cos(t * 0.43 + i * 1.7) * 36; halo(o, x, y, 17, 0xc8ff5a, a); o.push(['box', x - 2, y - 2, 4, 4, 0xfbffd0, a]); } return o;
  },
  meteor(t) {
    const o = []; for (let i = 0; i < 46; i++) { const a = 0.35 + 0.65 * abs(sin(t * (0.6 + rnd(i, 1)) + i)); o.push(['box', floor(rnd(i, 2) * 640) * 2, floor(rnd(i, 3) * 210) * 2, i % 6 ? 2 : 4, i % 6 ? 2 : 4, i % 4 ? 0xffffff : 0xbfd8ff, a]); }
    for (let i = 0; i < 8; i++) { const T = 3.4 + i * 0.8, k = frac((t + i * 1.37) / T) * T / 1.15; if (k > 1) continue; const turn = floor((t + i * 1.37) / T), x0 = 380 + rnd(i, turn) * 1000, y0 = -20 + rnd(i, turn + 40) * 170, x = x0 - k * 620, y = y0 + k * 300, a = min(1, k * 6, (1 - k) * 3); for (let j = 0; j < 46; j++) { const f = 1 - j / 46; o.push(['box', x + j * 6, y - j * 2.9, 6, 2 + 5 * f, mix(0x6f8fff, 0xffffff, f * f), a * f * 0.9, true]); } halo(o, x, y, 34, 0xbfe0ff, a); o.push(['img', 'star0', x, y, 3, a]); }
    return o;
  },
  wisp(t) { const o = []; for (let i = 0; i < 11; i++) { const a = 0.7 + 0.3 * sin(t * 3 + i), x = 640 + cos(t * (0.13 + rnd(i, 1) * 0.12) + i * 2.4) * (260 + rnd(i, 2) * 380), y = 400 + sin(t * (0.21 + rnd(i, 3) * 0.16) + i * 1.3) * (120 + rnd(i, 4) * 150); halo(o, x, y + 6, 46, 0x3f8fff, 0.75 * a); o.push(['img', spin('wisp', 2, t, i, 7), x, y, 3 + (i % 3 === 0 ? 1 : 0), a]); for (let j = 1; j < 5; j++) o.push(['box', x - cos(t + i) * j * 9, y + j * 11 + sin(t * 4 + j) * 3, 5 - j, 5 - j, 0x8fdcff, 0.5 - j * 0.1, true]); } return o; },
  aurora(t) {
    const o = [], N = 80, W = 1280 / N;
    for (const [j, c1, c2, y0, h, sp] of [[0, 0x2fe89a, 0x37b6ff, 90, 250, 0.21], [1, 0x9a5fff, 0xff6fd0, 50, 200, -0.17], [2, 0x3fe0c0, 0x7f7fff, 150, 300, 0.13]]) for (let i = 0; i < N; i++) {
      const y = y0 + 70 + sin(i * 0.11 + t * sp * 3 + j * 2) * 46 + sin(i * 0.25 - t * sp * 2) * 22, l = h * (0.7 + 0.4 * sin(i * 0.21 + t * 0.5 + j * 3) * sin(i * 0.083 - t * 0.31));
      o.push(['band', i * W, W, y - l, y + 26, mix(c1, c2, 0.5 + 0.5 * sin(i * 0.07 + t * 0.25)), 0.16 + 0.34 * (0.5 + 0.5 * sin(i * 0.19 + t * 0.7 + j)) ** 2]);
    }
    for (let i = 0; i < 40; i++) o.push(['box', floor(rnd(i, 2) * 640) * 2, floor(rnd(i, 3) * 200) * 2, 2, 2, 0xffffff, 0.3 + 0.6 * abs(sin(t * (0.6 + rnd(i, 1)) + i))]); return o;
  },
};

const FIRE = [[0xff5a6a, 0xffd0a0], [0x5ab8ff, 0xe0f6ff], [0xffd24a, 0xfff6c0], [0x7fe86a, 0xf0ffd0], [0xd07aff, 0xffd8ff], [0xff8f3f, 0xffe9a8]];
/** 불꽃 하나: 자리, 터진 뒤 시간(초), 크기, 색, 빛줄기 수, 모양 */
function burst(o, x, y, t, R, [c, c2], n, shape, seed) {
  if (t < 0 || t > 2.1) return;
  if (t < 0.16) halo(o, x, y, R * 0.7 * (1 - t / 0.2), 0xffffff, 1);
  halo(o, x, y, R * 1.05 * min(1, t * 2.5), c, 0.5 * clamp(1.2 - t));
  for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2 + seed, r0 = shape === 1 ? (i % 2 ? 1 : 0.56) : shape === 2 ? 0.94 + 0.06 * rnd(i, seed) : 0.35 + 0.65 * sqrt(rnd(i, seed));
    for (let j = 0; j < 6; j++) { const q = t - j * 0.05; if (q < 0) break; const r = R * r0 * (1 - Math.exp(-3.1 * q)), X = x + cos(a) * r, Y = y + sin(a) * r + 62 * q * q, f = clamp((2.1 - t) * 0.95) * (1 - j * 0.14), tw = t > 1.1 && frac(sin(i * 7 + floor(t * 14)) * 99) > 0.6 ? 0.25 : 1, s = j ? (j < 3 ? 5 : 4) : 7; o.push(['box', floor(X / 2) * 2, floor(Y / 2) * 2, s, s, j ? c : mix(c2, c, t / 1.6), f * tw, j > 0]); }
  }
}
const spray = (t, n, from, { T = 3.4, vx = 300, vy = 760, g = 560 } = {}) => Array.from({ length: n }, (_, i) => { const u = t - rnd(i, 1) * 0.9; if (u < 0 || u > T) return null; const side = i % from.length, [x0, y0, dir] = from[side], v = (0.55 + rnd(i, 2) * 0.6), x = x0 + dir * vx * (0.25 + rnd(i, 3)) * u * ease(u), y = y0 - vy * v * u * ease(u) + g * 0.26 * u * u; return { i, x, y, u, a: clamp((T - u) * 1.6) }; }).filter(Boolean);
const ease = (u) => (1 - Math.exp(-1.3 * u)) / max(0.001, 1.3 * u);   // 공기에 막혀 점점 느려짐
const SIDES = [[40, 730, 1], [1240, 730, -1]];
export const CHEER_TIME = 9;   // 한 바퀴(초). 승리 화면에 있는 동안 되풀이
export const CHEER = {
  fireworks(t) { const o = []; [[0.35, 170, 210, 150], [0.95, 1115, 180, 165], [1.7, 300, 120, 120], [2.3, 980, 250, 140], [3.1, 130, 330, 130], [3.7, 1160, 330, 150], [4.5, 420, 150, 125], [4.9, 860, 130, 135], [5.7, 200, 200, 170], [5.9, 1090, 210, 170]].forEach(([at, x, y, R], i) => { const u = t - at; if (u < 0 && u > -0.75) { const k = 1 + u / 0.75, Y = 740 + (y - 740) * (1 - (1 - k) ** 2); for (let j = 0; j < 9; j++) o.push(['box', x + sin(j * 1.7 + t * 20) * 2, Y + j * 9, 4 - j * 0.35, 6, 0xffe0a0, 0.9 - j * 0.1, true]); } burst(o, x, y, u, R, FIRE[i % 6], i % 3 === 1 ? 44 : 60, i % 3, i * 1.3); }); return o; },
  petals(t) { return spray(t, 190, SIDES, { T: 6.5, vx: 620, vy: 1180, g: 170 }).map(({ i, x, y, u, a }) => ['img', spin('petal', 4, t, i, 6), x + sin(u * 2 + i) * 26, y, 2 + (i % 3), a]); },
  ribbons(t) { const c = [0xff7f9f, 0x7fd8ff, 0xffe06a, 0x9cf0a8, 0xd8a8ff]; return spray(t, 230, SIDES, { T: 6, vx: 700, vy: 1240, g: 210 }).map(({ i, x, y, u, a }) => (i % 4 ? (() => { const w = 4 + abs(sin(u * 6 + i)) * 8; return ['box', x + sin(u * 3 + i) * 18 - w / 2, y, w, 6, i % 2 ? c[i % 5] : mix(c[i % 5], 0xffffff, 0.35), a]; })() : ['img', 'ribbon' + (i / 4 % 4), x + sin(u * 2.4 + i) * 22, y, 2 + (i % 8 === 0 ? 1 : 0), a])); },
  coins(t) { return spray(t % (CHEER_TIME / 2), 110, [[130, 740, 1], [1150, 740, -1], [130, 740, -0.4], [1150, 740, 0.4]], { T: 4.2, vx: 250, vy: 1120, g: 560 }).flatMap(({ i, x, y, u, a }) => { const f = floor(u * 11 + i) % 4, o = ['img', 'coin' + (f === 3 ? 1 : f), x, y, 3, a]; return f === 0 ? [o, ['img', 'star1', x + 8, y - 8, 1.5, a * 0.9, true]] : [o]; }); },
  lanterns(t) { const o = []; for (let i = 0; i < 17; i++) { const u = t - rnd(i, 1) * 2.4, s = 2 + floor(rnd(i, 4) * 3); if (u < 0) continue; const side = i % 2 ? 1015 + rnd(i, 2) * 240 : 20 + rnd(i, 2) * 240, x = side + sin(t * 0.8 + i * 2) * 16, y = 790 - u * (72 + s * 17), a = clamp((CHEER_TIME - t) * 1.2) * clamp((y + 60) / 90); if (y < -60) continue; halo(o, x, y + 4, 24 * s, 0xff9a3a, 0.62 * a * (0.9 + 0.1 * sin(t * 9 + i))); o.push(['img', 'lantern', x, y, s, a]); } return o; },
  frost(t) { const o = []; [[0.2, 160, 250, 5], [0.8, 1125, 220, 5], [1.8, 320, 140, 4], [2.5, 985, 380, 4], [3.4, 120, 420, 4], [4.2, 1170, 150, 5], [5.1, 240, 300, 5]].forEach(([at, x, y, s], i) => { const u = t - at; if (u < 0 || u > 2.6) return; const k = min(1, u * 3.2); if (u < 1.15) { halo(o, x, y, 90 * k, 0x8fd8ff, 0.7 * (1.2 - u)); o.push(['img', 'flakeBig', x, y, s * 0.92 * (1.15 - (1 - k) ** 2 - 0.15 * k), 1]); for (let j = 0; j < 12; j++) o.push(['img', 'flake2', x + cos(j / 12 * PI * 2) * 108 * k, y + sin(j / 12 * PI * 2) * 108 * k, 3, 1.1 - u * 0.7]); } else for (let j = 0; j < 54; j++) { const q = u - 1.15, a = j * 2.4, r = 24 + (60 + rnd(j, i) * 120) * (1 - Math.exp(-3 * q)); o.push(['img', j % 4 ? 'flake2' : 'flake1', x + cos(a) * r, y + sin(a) * r + 90 * q * q, 3, clamp(1 - q / 1.4)]); } }); return [...AIR.snow(t).slice(0, 50), ...o]; },
  starfall(t) { const o = [], on = clamp(t * 1.4) * clamp((CHEER_TIME - t) * 0.8); for (const x of [115, 1165]) for (let j = 0; j < 7; j++) halo(o, x + sin(t * 1.3 + j) * 24, 690 - j * 104, 92, j % 2 ? 0x7f6bff : 0x4fa8ff, 0.42 * on);
    for (let i = 0; i < 300; i++) { const side = i % 2 ? 1 : -1, k = frac(t * (0.16 + rnd(i, 1) * 0.1) + rnd(i, 2)), a = k * 11 + rnd(i, 3) * 1.1 + (i % 3) * 2.09, r = 14 + k * 112, x = 640 + side * 525 + cos(a) * r, y = 730 - k * 690 + sin(a) * r * 0.24, f = on * min(1, k * 8, (1 - k) * 4), c = [0xffffff, 0x9fd8ff, 0xc9a0ff, 0xffe08a, 0xff9fe0][i % 5]; if (f < 0.04) continue; if (i % 9 === 0) o.push(['img', i % 2 ? 'star0' : 'star2', x, y, 3, f]); else o.push(['box', floor(x / 2) * 2, floor(y / 2) * 2, i % 4 ? 4 : 7, i % 4 ? 4 : 7, c, f * (0.7 + 0.4 * sin(t * 8 + i)), true]); } return o; },
  dragon(t) {
    const o = [], at = (s) => { const k = s / 5.4, a = k * PI * 3.1 - 0.5; return [640 + cos(a) * (545 - 60 * k), 790 - k * 960 + sin(a) * 70]; }, N = 54, head = t * 1.02;
    for (let i = N; i >= 1; i--) { const s = head - i * 0.03 * (1 + i * 0.003); if (s < 0) continue; const [x, y] = at(s); if (y < -120 || y > 800) continue; const k = 1 - i / N, z = 1.8 + 4 * Math.pow(k, 0.6) * (i < 4 ? 0.9 : 1); if (i % 5 === 0) halo(o, x, y, 62 * (0.4 + k), 0xffb03a, 0.55); if (i % 2 === 0) o.push(['img', 'dfin', x, y - 5.4 * z, z, 0.95]); o.push(['img', 'dbody', x, y, z, 1]); }
    if (head > 0) { const [x, y] = at(head), [x2] = at(head + 0.04); if (y > -140) { halo(o, x, y, 95, 0xffc85a, 0.8); const f = x2 < x ? -1 : 1; for (const q of [0, 1]) for (let j = 0; j < 16; j++) o.push(['box', x + f * (58 - j * 7), y + 4 + q * 16 + j * 2 + sin(t * 6 + j * 0.5 + q) * (3 + j * 0.8), 6, 4, mix(0xfff3b0, 0xf0932a, j / 16), 1]); o.push(['img', 'dhead', x + f * 6, y - 12, 6, 1, false, x2 < x]); } }
    for (let i = 0; i < 90; i++) { const s = rnd(i, 1) * 5.4, u = head - s; if (u < 0 || u > 1.9) continue; const [x, y] = at(s); o.push(['box', x + (rnd(i, 2) - 0.5) * 90, y + (rnd(i, 3) - 0.5) * 60 + u * u * 26, i % 3 ? 3 : 5, i % 3 ? 3 : 5, i % 2 ? 0xffe9a0 : 0xffb04a, clamp(1 - u / 1.9), true]); }
    return o;
  },
};
/** 축하 연출은 9초마다 되풀이 */
export const cheerAt = (kind, t) => CHEER[kind]?.(t % CHEER_TIME) ?? [];
export const airAt = (kind, t) => AIR[kind]?.(t) ?? [];
