import { FX_FILE } from '../src/rig/actionFrames.js';
import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { artIds } from '../src/expedition/rules.js';

const assets = [
  FX_FILE,
  'assets/sfx/real/SOURCES.txt',
  ...['hit', 'slam', 'shield'].map((id) => 'assets/sfx/real/' + id + '_1.ogg'),
  'fonts/CDBody-ExtraBold.woff2',
  'fonts/CDTitle-Regular.woff2',
  'fonts/OFL-Pretendard.txt',
  'fonts/OFL-Jua.txt',
  'assets/hanta/bg-forest-1.webp',
  'assets/hanta/bg-stage-13.webp',
  'assets/sfx/LICENSE-kenney-interface-sounds.txt',
  'assets/sfx/LICENSE-kenney-music-jingles.txt',
  'assets/sfx/LICENSE-kenney-rpg-audio.txt',
  ...['click', 'evolve', 'win', 'lose'].map((id) => 'assets/sfx/' + id + '.mp3'),
  ...artIds.map((id) => 'data/alive/' + id + '.json'),
];
const files = new Set(assets);
const read = (name) => readFileSync(new URL('../public/' + name, import.meta.url));
export default defineConfig({
  base: './',
  publicDir: false,
  server: { fs: { allow: [fileURLToPath(new URL('../', import.meta.url))] } },
  plugins: [
    {
      name: 'expedition-files',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = req.url?.split('?')[0].slice(1);
          if (!files.has(name)) return next();
          if (name.endsWith('.png') || name.endsWith('.ogg')) {
            res.setHeader('Content-Type', name.endsWith('.png') ? 'image/png' : 'audio/ogg');
            res.end(read(name));
            return;
          }
          res.setHeader(
            'Content-Type',
            name.endsWith('.json')
              ? 'application/json'
              : name.endsWith('.webp')
                ? 'image/webp'
                : name.endsWith('.mp3')
                  ? 'audio/mpeg'
                  : 'font/woff2',
          );
          res.end(read(name));
        });
      },
      generateBundle() {
        for (const fileName of files) this.emitFile({ type: 'asset', fileName, source: read(fileName) });
      },
    },
  ],
});
