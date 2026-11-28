import { resolve } from 'node:path';
import { execSync } from 'node:child_process';

// 업데이트 버전 표시(2026-11-29 "항상 업데이트 버전이 표시되게"): 빌드한 날짜·시각(한국 시간) + 커밋 7자리
const sha = (() => { try { return (process.env.GITHUB_SHA ?? execSync('git rev-parse HEAD').toString()).trim().slice(0, 7); } catch { return 'dev'; } })();
const kst = new Date(Date.now() + 9 * 3600000).toISOString();
const BUILD = { at: `${kst.slice(2, 4)}.${kst.slice(5, 7)}.${kst.slice(8, 10)} ${kst.slice(11, 16)}`, sha };

export default {
  base: './',
  server: { port: 5173 },
  define: { __BUILD__: JSON.stringify(BUILD) },
  build: {
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), rig: resolve(import.meta.dirname, 'rig.html') },
    },
  },
};
