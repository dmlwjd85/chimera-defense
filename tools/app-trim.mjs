// `vite build --mode app` 뒤에: 스토어 앱에 넣을 묶음(dist-app/)에서 앱이 쓰지 않는 파일을 뺀다(npm run build:app).
//  - sw.js: 앱은 게임 파일이 앱 안에 들어 있어 서비스 워커를 쓰지 않음
//  - assets/m/: 폰용 반쪽 그림 원본. 이미 art-pack-m.json에 들어 있고 게임은 묶음만 읽음
//  - 그림 묶음에 든 그림의 원본 파일, 묶음에서 뺀 예전 리그·한 장 그림(BootScene이 받지 않음) — 규칙은 src/logic/nativeApp.js rawArtUnused
// 웹 배포(dist/)는 건드리지 않는다. 묶음을 못 읽으면 원본 그림을 받는 웹의 대비책은 웹에만 남는다.
import { readFileSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rawArtUnused } from '../src/logic/nativeApp.js';

const out = fileURLToPath(new URL('../dist-app/', import.meta.url));
if (!existsSync(join(out, 'index.html'))) { console.error('dist-app/index.html 이 없어요. 먼저 vite build --mode app'); process.exit(1); }

const size = (d) => { let n = 0; for (const f of readdirSync(d)) { const p = join(d, f); const s = statSync(p); n += s.isDirectory() ? size(p) : s.size; } return n; };
const mb = (n) => (n / 1048576).toFixed(1) + 'MB';
const before = size(out);

const readJson = (rel) => JSON.parse(readFileSync(join(out, rel), 'utf8'));
const manifest = readJson('assets/manifest.json');
const packs = ['assets/art-pack.json', 'assets/art-pack-m.json'].map(readJson);
const images = Object.entries(manifest.images ?? {});

// 같은 파일을 두 이름이 함께 쓸 수 있으니, 그 파일을 쓰는 이름이 모두 '안 씀'일 때만 뺀다
const keep = new Set();
for (const [key, path] of images) if (!rawArtUnused(key, packs.every((p) => !!p[key]))) keep.add(path);
let dropped = 0;
for (const [, path] of images) {
  if (keep.has(path)) continue;
  const f = join(out, path);
  if (existsSync(f)) { rmSync(f); dropped++; }
}
for (const rel of ['sw.js', 'assets/m', 'spell-preview', 'assets/fx/mana/demo']) rmSync(join(out, rel), { recursive: true, force: true });

// 확인: 앱이 켤 때 받을 그림(묶음에 없는 것)은 파일이 남아 있어야 함. 원래부터 없던 파일은 웹과 똑같이 알림만
const missing = [];
for (const [key, path] of images) {
  if (packs.every((p) => !!p[key]) || /^(rig|unit)-/.test(key)) continue;
  if (!existsSync(join(out, path))) missing.push(`${key} → ${path}`);
}
const srcMissing = missing.filter((m) => !existsSync(fileURLToPath(new URL('../public/' + m.split(' → ')[1], import.meta.url))));
for (const m of srcMissing) console.warn('missing (원래 없음)', m);
if (missing.length > srcMissing.length) { console.error('앱이 쓸 그림을 지웠어요:', missing.filter((m) => !srcMissing.includes(m))); process.exit(1); }

console.log(`app trim: 원본 그림 ${dropped}개 뺌, ${mb(before)} → ${mb(size(out))}`);
