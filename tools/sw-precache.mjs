// Version the full site, but install only its shell. Boot and the worker cache
// the actual assets requested for this device and each scene as it is visited.
import { existsSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
const dist = new URL('../dist/', import.meta.url).pathname;
import { FX_FILE } from '../src/rig/actionFrames.js';
import { splitWebArt } from './web-entry.mjs';
splitWebArt(dist);
const skip = (p) => p === 'sw.js' || p === 'version.json' || p.startsWith('assets/rig/') || p.startsWith('assets/units/') || p.startsWith('assets/bg/') || (p.startsWith('assets/fx/') && p !== FX_FILE) || p.startsWith('assets/temp/') || p.startsWith('assets/m/') || p.startsWith('assets/bgm/') || p.startsWith('assets/codex/') || p.startsWith('assets/art-pack') || (p.startsWith('data/alive/') && p !== 'data/alive/index.json');   // 살아 있는 도트(37MB)는 전투에 나온 동물 것만 그때 저장
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else { const r = relative(dist, p).split('\\').join('/'); if (!skip(r)) files.push(r); } } };
walk(dist);
const h = createHash('sha1').update(readFileSync(join(dist,'sw.js'))); for (const f of files.sort()) h.update(f).update(readFileSync(join(dist, f)));
const live = join(dist, 'data/alive'); if (existsSync(live)) for (const f of readdirSync(live).sort()) h.update(f).update(readFileSync(join(live, f)));   // 동작 자료만 바뀌어도 새 버전으로
// Images deferred out of the pack must still invalidate existing installations.
for (const name of ['art-pack.json','art-pack-m.json']) {
  const pack = readFileSync(join(dist,'assets',name));
  h.update(pack);
  for (const path of new Set(Object.values(JSON.parse(pack).__later))) h.update(readFileSync(join(dist,path)));
}
const ver = h.digest('hex').slice(0, 10);
// Stamp the document the player actually loaded. Cache names can belong to a
// worker installing in another tab and are unavailable on the first visit.
const at = new Date().toISOString();
const entry = join(dist, 'index.html');
const html = readFileSync(entry,'utf8');
if (!html.includes('</head>')) throw new Error('Cannot stamp game build');
writeFileSync(entry, html.replace('</head>', `<meta name="chimera-version" content="${ver}" data-built="${at}">\n</head>`));
let sw = readFileSync(join(dist, 'sw.js'), 'utf8');
sw = sw.replace(/const CACHE = '[^']*';/, `const CACHE = 'chimera-${ver}';`)
  .replace(/const CORE = \[[^\]]*\];/, `const CORE = ${JSON.stringify(['./','./index.html','./manifest.webmanifest'])};`);
writeFileSync(join(dist, 'sw.js'), sw);
// 앱 안 '🔄 업데이트' 버튼이 비교하는 최신 버전 표(캐시 이름과 같은 값)
writeFileSync(join(dist, 'version.json'), JSON.stringify({ ver, at }));
console.log('sw version inputs:', files.length, 'files, cache', ver);
