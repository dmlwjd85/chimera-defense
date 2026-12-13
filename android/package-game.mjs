// Android uses the same mobile textures as the touch web client. Keep one copy
// of each packed image, and keep separately loaded files such as motion sheets.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const [web, dest] = process.argv.slice(2);
const read = file => JSON.parse(readFileSync(join(web, file), 'utf8'));
const manifest = read('assets/manifest.json');
const mobile = read('assets/art-pack-m.json');
const skip = new Set(['assets/art-pack.json', 'assets/m', 'rig.html']);
for (const [key, path] of Object.entries(manifest.images)) {
  if (!mobile[key]) {
    // Boot skips retired rigs and uses the stage background for missing story art.
    if (!/^(rig|unit)-/.test(key) && key !== 'story-stage-13-outro-1') throw Error('Missing mobile art: ' + key);
    delete manifest.images[key];
  }
  if (/^assets\/(bg|story|rig|units)\//.test(path)) skip.add(path);
}
for (const key of Object.keys(mobile)) {
  if (!manifest.images[key] || !mobile[key].startsWith('data:image/')) throw Error('Invalid texture: ' + key);
}
cpSync(web, dest, { recursive: true, filter: p => !skip.has(relative(web, p)) });
writeFileSync(join(dest, 'assets/manifest.json'), JSON.stringify(manifest));
