import { resolve } from 'node:path';
import { execSync } from 'node:child_process';

// 업데이트 버전 표시(2026-11-29 "항상 업데이트 버전이 표시되게"): 빌드한 날짜·시각(한국 시간) + 커밋 7자리
const sha = (() => { try { return (process.env.GITHUB_SHA ?? execSync('git rev-parse HEAD').toString()).trim().slice(0, 7); } catch { return 'dev'; } })();
const kst = new Date(Date.now() + 9 * 3600000).toISOString();
const BUILD = { at: `${kst.slice(2, 4)}.${kst.slice(5, 7)}.${kst.slice(8, 10)} ${kst.slice(11, 16)}`, sha };

// `vite build --mode app`(npm run build:app): 스토어 앱에 넣을 묶음. 게임만 dist-app/ 에 만들고 리그 실험실(rig.html)은 뺀다.
// 그 밖(개발 서버·웹 배포)은 예전과 똑같이 dist/ 에 게임 + 리그 실험실.
export default ({ mode }) => {
  const app = mode === 'app';
  const input = { main: resolve(import.meta.dirname, 'index.html') };
  if (!app) {
    input.rig = resolve(import.meta.dirname, 'rig.html');
    input.transfer = resolve(import.meta.dirname, 'transfer.html');
  }
  return {
    base: './',
    plugins: app ? [] : [{
    name: 'playground-start',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (!html.includes('bichum-trial.js')) return html;
        return html.replace(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g,
        (_, url) => '<script type="module">if (window.bichumReady) await window.bichumReady; await import(' + JSON.stringify(url) + ')</script>');
      },
    },
  }],
    // 앱 전용 도구(Capacitor · 광고 · 결제 · 구글 로그인)는 스토어 앱 묶음에만 넣는다. 웹에서는 부를 일이 없어 빈 파일로 바꿔 둠(웹 용량 그대로)
    resolve: { alias: app ? [] : [{ find: /^@(capacitor|capacitor-community|capgo)\/.*$/, replacement: resolve(import.meta.dirname, 'src/native/webStub.js') }] },
    server: { port: 5173 },
    define: { __BUILD__: JSON.stringify(BUILD) },
    build: {
      outDir: app ? 'dist-app' : 'dist',
      rollupOptions: { input },
    },
  };
};
