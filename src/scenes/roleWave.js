// 휩쓸기 물결의 색: 스테이지마다 그 땅의 것이 덮쳐 오게(모래 · 물 · 눈보라 · 용암 …). 그림(roles.webp의 surge)은 한 벌이고 다섯 색만 바꿔 칠함
import { ROLE_FX } from './roleFxMeta.js';
import { packKey } from './ultActs.js';

const SAND = ['#5a3a22', '#96683a', '#cf9c56', '#f2d08a', '#fff4cc'];          // tools/ultfx/roles.py의 SAND와 같은 순서(어두운 것부터)
export const WAVE = {
  'forest-1': ['#24401e', '#3f6e2c', '#6ea043', '#aad468', '#e8f8b0'],          // 풀잎 바람
  'forest-2': ['#12344a', '#1f5f7c', '#3a97b2', '#7fd0dc', '#e0faf6'],          // 갈대 물살
  'forest-3': ['#242c4a', '#3f4c74', '#6a7ea6', '#a6b9d6', '#eef4ff'],          // 달빛 산바람
  'stage-5': ['#1e3e6c', '#3a74b0', '#66b0dc', '#b0e4f6', '#ffffff'],          // 눈보라
  'stage-6': ['#241e4a', '#443a84', '#7062ba', '#b0a2e8', '#f2ecff'],          // 비구름
  'stage-7': ['#401212', '#8a2414', '#d84c1c', '#fa9a34', '#ffec90'],          // 용암
  'stage-8': ['#183424', '#2c5c42', '#4e8e64', '#92c89c', '#e2f8d2'],          // 독안개 늪물
  'stage-9': ['#123440', '#225a68', '#42929a', '#8ad4ce', '#e4fff8'],          // 넋의 물결
  'stage-10': ['#2c1042', '#562478', '#9240b8', '#ce86ea', '#fae0ff'],          // 마계의 기운
  'stage-11': ['#30241c', '#5a4030', '#927050', '#c8a886', '#f6e8ce'],          // 흙더미
  'stage-12': ['#441608', '#8c380f', '#dc701c', '#ffb644', '#fff6b4'],          // 땅속 불길
  'stage-13': ['#3a0e1a', '#7a1c2a', '#c63a40', '#f67a5c', '#ffdcaa'],          // 갈라진 심장
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** 이 스테이지 색으로 칠한 물결 칸 { key }. 색표에 없으면(4스테이지 모래) 그대로 */
export function waveSkin(sc, stage) {
  const R = WAVE[stage], src = packKey('roles'); if (!R || !sc.textures.exists(src)) return null;
  const key = 'rb-surge-' + stage; if (sc.textures.exists(key)) return key;
  const at = ROLE_FX.roles.surge.at, img = sc.textures.get(src).getSourceImage(), W = Math.max(...at.map((c) => c[2])), H = Math.max(...at.map((c) => c[3]));
  const t = sc.textures.createCanvas(key, W * at.length, H), g = t.getContext(); at.forEach((c, i) => g.drawImage(img, c[0], c[1], c[2], c[3], i * W, 0, c[2], c[3]));
  const px = g.getImageData(0, 0, W * at.length, H), d = px.data, map = new Map(SAND.map((h, i) => { const [r, gg, b] = rgb(h); return [(r << 16) | (gg << 8) | b, rgb(R[i])]; }));
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const to = map.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); if (to) [d[i], d[i + 1], d[i + 2]] = to; }
  g.putImageData(px, 0, 0); t.refresh(); t.setFilter(1); at.forEach((c, i) => t.add('surge' + i, 0, i * W, 0, c[2], c[3])); return key;
}
/** 물결이 맞은 자리에 이는 먼지의 색 */
export const waveDust = (stage) => (WAVE[stage] ? parseInt(WAVE[stage][3].slice(1), 16) : null);
