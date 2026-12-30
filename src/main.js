import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import SoulStoreScene from './scenes/SoulStoreScene.js';
import TitleScene from './scenes/TitleScene.js';
import BattleScene from './scenes/BattleScene.js';
import ResultScene from './scenes/ResultScene.js';
import StageSelectScene from './scenes/StageSelectScene.js';
import CodexScene from './scenes/CodexScene.js';
import UnlockScene from './scenes/UnlockScene.js';
import TalentScene from './scenes/TalentScene.js';
import DeckScene from './scenes/DeckScene.js';
import OpeningScene from './scenes/OpeningScene.js';
import GauntletScene from './scenes/GauntletScene.js';
import DuelScene from './scenes/DuelScene.js';
import GardenScene from './scenes/GardenScene.js';
import AchieveScene from './scenes/AchieveScene.js';
import LiveDuelScene from './scenes/LiveDuelScene.js';
import LadderScene from './scenes/LadderScene.js';
import ProScene from './scenes/pro/ProScene.js';
import HomeOverlay from './scenes/HomeOverlay.js';
import StoryScene from './scenes/StoryScene.js';
import { FONT } from './text.js';
import { installTextTheme, loadFonts } from './scenes/textTheme.js';
import { initBgm } from './scenes/bgm.js';
import { isNativeApp } from './logic/nativeApp.js';
import { canvasPaint } from './scenes/canvasPaint.js';
import { gpuName, softwareGpu, sharpness, readLight, writeLight } from './logic/power.js';
import { smallMemory } from './logic/stageLoad.js';

const safeStore = () => { try { return window.localStorage; } catch { return null; } };
import { initNativeShell } from './native/shell.js';

// 선명도: 화면이 1280x720보다 크게 보이면 내부 해상도를 2배로 그리고 카메라를 2배 확대한다(?k=1로 끔).
const qk = new URLSearchParams(location.search).get('k');
const fit = Math.min(window.innerWidth / 1280, window.innerHeight / 720) * (window.devicePixelRatio || 1);
// 폰(손가락 입력)은 메모리와 발열을 생각해 1.5배까지만.
const touch = window.matchMedia?.('(pointer: coarse)').matches;
// 힘이 약한 기기(src/logic/power.js): 지난번 전투가 느렸거나 메모리가 적으면 선명도 1, 그래픽 칩을 흉내만 내면 캔버스 방식
const asked = new URLSearchParams(location.search).get('light'); if (asked != null) writeLight(safeStore(), asked === '1');
const light = window.__light = readLight(safeStore());
const software = window.__gpu = gpuName();
const K = qk ? Math.max(1, Math.min(3, +qk || 1)) : sharpness({ fit, touch, light, memory: navigator.deviceMemory, software: !software || softwareGpu(software) });   // 이름이 비면 그래픽 장치를 아예 못 쓰는 브라우저
window.__K = K;
// 이펙트 그림: 기억이 작은 기기는 넓이 1/4인 반쪽 그림(?fx=half·full로 바꿔 봄)
const qf = new URLSearchParams(location.search).get('fx'); window.__smallFx = qf ? qf === 'half' : smallMemory({ memory: navigator.deviceMemory ?? null, touch, light });
if (K > 1) {
  const addText = Phaser.GameObjects.GameObjectFactory.prototype.text;
  // 캔버스 방식(그래픽 가속 없음)은 글자 배수를 그림 원본(source)에서 읽음. 거기에도 안 적으면 글자만 K배로 커지고 오른쪽 아래로 밀림(2026-12-28 "화면이 이상해졌어")
  Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, t, s) { const o = addText.call(this, x, y, t, s).setResolution(K); o.frame.source.resolution = K; return o; };
}

// UI 2차: 모든 글자를 디자인 토큰(글자 단계·색·테두리)에 맞춤 + 글꼴 미리 받기
installTextTheme(Phaser);
window.__fontsReady = loadFonts();

const config = {
  type: softwareGpu(software) && new URLSearchParams(location.search).get('gl') !== '1' ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game',
  width: 1280 * K,
  height: 720 * K,
  backgroundColor: '#1b1f24',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // 프레임 시간 고르기(smoothStep)를 끔: 켜 두면 잠깐 끊긴 뒤 그 시간을 다음 10프레임에 나눠 얹어 전투가 2~3배로 빨라졌다 돌아옴(2026-11-30)
  fps: { smoothStep: false },
  scene: [BootScene, TitleScene, SoulStoreScene, StageSelectScene, BattleScene, ResultScene, CodexScene, UnlockScene, TalentScene, OpeningScene, DeckScene, GauntletScene, DuelScene, GardenScene, AchieveScene, LiveDuelScene, LadderScene, ProScene, StoryScene, HomeOverlay]
};

// Phaser는 한 프레임이 끝나야 다음 프레임을 예약하므로, 프레임 안에서 오류가 하나만 나도 게임이 영영 멈춘다.
// 프레임 함수를 감싸 오류를 기록하고 다음 프레임으로 넘어가게 한다(Game.start가 step을 묶기 전에 바꿔야 함).
const rawStep = Phaser.Game.prototype.step;
Phaser.Game.prototype.step = function (time, delta) { try { rawStep.call(this, time, delta); } catch (e) { reportError(e); } };

const game = new Phaser.Game(config);

// ---------- 멈춤 방지: 한 프레임에서 오류가 나도 게임 루프가 멈추지 않게 하고, 오류를 기록해 둔다 ----------
const ERR_KEY = 'chimera-defense-errors';
let lastErrAt = 0;
export function reportError(e, where = '') {
  try {
    const now = Date.now();
    if (now - lastErrAt < 2000) return; // 같은 오류가 프레임마다 쌓이지 않게
    lastErrAt = now;
    const list = JSON.parse(localStorage.getItem(ERR_KEY) || '[]');
    const scenes = game.scene?.getScenes?.(true).map((s) => s.scene.key).join(',') ?? '';
    list.unshift({ at: new Date().toISOString(), where: where || scenes, msg: String(e?.message ?? e).slice(0, 200), stack: String(e?.stack ?? '').split('\n').slice(1, 4).join(' | ').slice(0, 400) });
    localStorage.setItem(ERR_KEY, JSON.stringify(list.slice(0, 8)));
  } catch { /* storage full or blocked */ }
  console.error('[chimera]', e);
}
window.__errors = () => JSON.parse(localStorage.getItem(ERR_KEY) || '[]');
window.addEventListener('error', (ev) => reportError(ev.error ?? ev.message, 'window'));
window.addEventListener('unhandledrejection', (ev) => reportError(ev.reason, 'promise'));
game.events.once('ready', () => {
  // 그래픽 장치가 끊기면(폰 메모리 부족 등) 진행을 저장하고 다시 불러옴
  game.canvas.addEventListener('webglcontextlost', () => { reportError(new Error('webgl context lost'), 'gpu'); try { const r = game.registry; localStorage.setItem('chimera-defense-save-v1', JSON.stringify(r.get('save'))); } catch { /* */ } setTimeout(() => location.reload(), 1500); }, false);
});
window.__game = game;
game.events.once('ready', () => canvasPaint(game.renderer));   // 그래픽 가속이 없는 화면: 물들이기를 살리고 큰 그림을 가볍게
game.events.once('ready', () => initBgm(game));   // 배경음악: 장면이 시작될 때마다 곡 고르기
if (K > 1) game.events.once('ready', () => { for (const s of game.scene.scenes) s.sys.events.on('start', () => { const cam = s.cameras.main; cam.setZoom(K); cam.centerOn(640, 360); }); });

// 스토어 앱(Capacitor): 뒤로 단추 등 앱 안에서만 하는 일. 웹에서는 아무것도 안 함
game.events.once('ready', () => { initNativeShell(game).catch((e) => reportError(e, 'native')); });

// 설치형 앱(PWA): 크롬 '앱 설치'와 오프라인 실행. 개발 서버에서는 켜지 않는다.
// 스토어 앱은 게임 파일이 앱 안에 들어 있어 서비스 워커를 쓰지 않는다(업데이트는 스토어로).
if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativeApp()) {
  // The playground imports main after its login handshake. The load event can
  // already have fired by then. Register in either case, without blocking boot.
  const register = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; game.events.emit('installable'); });
window.addEventListener('appinstalled', () => { window.__installPrompt = null; game.events.emit('installed'); });
