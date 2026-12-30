// Keep the app's offline art packs intact. In the built website, replace later
// scenes' embedded images with paths to the exact same (including mobile) files.
import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { isLazyArt } from '../src/scenes/lazyArt.js';

export function splitWebArt(root) {
  const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
  const { images } = read('assets/manifest.json');
  for (const mobile of [true, false]) {
    const file = mobile ? 'assets/art-pack-m.json' : 'assets/art-pack.json';
    const pack = read(file);
    const later = { ...pack.__later };
    for (const [key, full] of Object.entries(images)) {
      if (!pack[key] || !isLazyArt(key)) continue;
      const small = full.replace(/^assets\//, 'assets/m/');
      const url = mobile && existsSync(join(root, small)) ? small : full;
      if (!statSync(join(root, url)).size) throw Error('Empty image: ' + url);
      later[key] = url;
      delete pack[key];
    }
    writeFileSync(join(root, file), JSON.stringify({ ...pack, __later: later }));
  }
}
