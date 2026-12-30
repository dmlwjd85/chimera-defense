import { setIconSheet } from './dotText.js';
import { isLazyArt, stashArt } from './lazyArt.js';
import Phaser from 'phaser';
import { FONT, makeT } from '../text.js';
import { updateOnLaunch } from '../net/updateClient.js';
import { isNativeApp } from '../logic/nativeApp.js';
import { readStartupAccount, applyStartupAccount } from './accountUi.js';
import { savedRegroup } from '../logic/runSave.js';
import { buildData } from '../logic/data.js';
import { loadSave, saveHealth } from '../logic/meta.js';
import { preloadRigs } from './rigs.js';
import { aliveOn } from '../rig/alive/alive.js';
import { rotateCrumbs } from './debug.js';
import { PFX } from './fx.js';
import { applySfxConfig } from './sfx.js';
import { applyBgmConfig } from './bgm.js';

const DATA_KEYS = ['config', 'units', 'recipes', 'enemies', 'stages', 'traits', 'lore', 'relics', 'tales', 'globe', 'talents', 'story', 'battlefield', 'raid', 'formation', 'ultimates', 'kits', 'reactions', 'hints', 'slime', 'achievements'];

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    rotateCrumbs();
    this.drawLoading();
    // Both checks have deadlines. Never reload or replace progress from a
    // background callback once the player has reached an interactive scene.
    this.launchVersion = import.meta.env.PROD && !isNativeApp() ? updateOnLaunch() : Promise.resolve(false);
    this.launchAccount = readStartupAccount();
    this.load.image('dot-icons', 'assets/ui/dot-icons.png');   // 글자 속 아이콘 도트 판(가장 먼저: 로딩 글자에도 쓰임)
    this.load.spritesheet('kit-icons', 'assets/ui/kit.webp', { frameWidth: 80, frameHeight: 80 });   // 영물·키메라 스킬셋 아이콘
    this.load.image('ui-vine', 'assets/ui/vine.png');   // 패널 모서리 꽃덩굴
    this.load.image('globe-map', 'assets/ui/globe-map.png');   // 도트 지구본의 땅 지도
    this.load.once('filecomplete-image-dot-icons', () => { setIconSheet(this.textures.get('dot-icons').getSourceImage()); this.children.list.forEach((o) => o.type === 'Text' && o.updateText()); });
    this.load.json('text', 'data/text.json');
    this.load.json('guide', 'data/guide.json');   // 영물 만들기·키메라 합성 초보자 안내 글
    for (const k of DATA_KEYS) this.load.json(k, `data/${k}.json`);
    // Optional art: everything listed in the manifest replaces the placeholder shapes.
    // Art comes bundled (assets/art-pack.json, built by tools/pack-art.mjs); the manifest is the fallback.
    // 폰(손가락 입력)은 그림 메모리가 모자라 전투에서 튕겨서 반쪽 해상도 묶음을 씀(?half=0 끔, ?half=1 켬)
    const qh = new URLSearchParams(location.search).get('half');
    const half = import.meta.env.MODE === 'android' || (qh != null ? qh === '1' : !!window.matchMedia?.('(pointer: coarse)').matches);
    window.__artHalf = half;
    this.load.json('artpack', half ? 'assets/art-pack-m.json' : 'assets/art-pack.json');
    const useArt = (pack) => {
      this.load.json('manifest', 'assets/manifest.json');
      // 묶음에서 뺀 예전 리그·한 장 그림(도트로 바뀐 종)은 따로 받지도 않음(로딩 속도)
      this.load.once('filecomplete-json-manifest', (k, t, m) => { for (const [key, path] of Object.entries(m?.images ?? {})) { if (pack && !pack[key] && /^(rig|unit)-/.test(key)) continue; if (isLazyArt(key)) { stashArt(key, pack?.__later?.[key] ?? pack?.[key] ?? path); continue; } this.load.image(key, pack?.[key] ?? path); } });   // 사연 그림·스테이지 배경은 쓰는 화면에서만 올림(lazyArt.js)
    };
    this.load.once('filecomplete-json-artpack', (k, t, pack) => useArt(pack));
    this.load.once('loaderror', (f) => { if (f.key === 'artpack') useArt(null); });
    preloadRigs(this);
    // 도트 이펙트(pixelfx, MIT — 에셋 출처 장부 참고): 타격·치명타·할퀴기·처치 연기
    for (const n of PFX) this.load.atlas('pfx-' + n, `assets/fx/pfx/${n}.png`, `assets/fx/pfx/${n}.json`);
    // 산군 필살기 v6 (8방향 회전 + under/over 이펙트 레이어 + 시간표 JSON)
    this.load.json('sangunUlt', 'data/sangun_ult.json');
    this.load.json('skillfx', 'data/skillfx.json');   // 신화급·키메라 스킬 이펙트 설정
    this.load.json('combatfx', 'data/combatfx.json');   // 전투 숫자·연결 이펙트(누가→누구에게 공격·회복·버프)
    this.load.json('bgmmap', 'data/bgm.json');   // 배경음악 곡 표(없거나 실패하면 음악 없이 진행)
    this.load.json('sfxmap', 'data/sfx.json');   // 효과음 파일 매핑(없거나 실패하면 합성음)
    for (const layer of ['char', 'under', 'over']) {
      this.load.atlas(`sangun-ult-${layer}`, `assets/fx/sangun-ult/${layer}.png`, `assets/fx/sangun-ult/${layer}.json`);
    }
    this.load.on('loaderror', (f) => console.warn('load failed:', f.key));
  }

  /** 로딩 화면(2026-11-30 사용자 "로딩화면에 잠깐 넣고, 업데이트 할 때 로딩화면도 꾸며줘 게임 팁 같은걸로"):
   *  밤하늘 + 제목 + 한 마디(합치고 키워서 막아라!) + 진행 막대 + 3.5초마다 바뀌는 게임 팁 + 아래로 걸어가는 동물들.
   *  불러오는 동안은 장면 시계가 안 돌아서 창 타이머(setInterval)로 움직임. 업데이트 뒤 첫 실행이면 '새 버전으로 바꾸는 중' */
  drawLoading() {
    this.bootT0 = performance.now();
    { const K = window.__K ?? 1; if (K > 1) { this.cameras.main.setZoom(K); this.cameras.main.centerOn(640, 360); } }   // 고해상도: 다른 장면처럼 1280×720 좌표로
    const add = (o) => o;
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x1b1035, 0x1b1035, 0x0b1a2e, 0x0b1a2e, 1).fillRect(0, 0, 1280, 720);
    const stars = [];
    for (let i = 0; i < 70; i++) { const st = this.add.rectangle((i * 197) % 1280, (i * 89) % 430, i % 5 ? 2 : 3, i % 5 ? 2 : 3, 0xffffff, 0.3 + (i % 7) / 10); stars.push(st); }
    this.add.rectangle(640, 690, 1280, 60, 0x14261a, 1);
    const style = (size, color, extra = {}) => ({ fontSize: `${size}px`, color, fontFamily: FONT, stroke: '#000000', strokeThickness: Math.max(3, Math.round(size / 7)), ...extra });
    this.add.text(640, 170, '키메라 디펜스', style(64, '#ffd27a')).setOrigin(0.5);
    const slogan = add(this.add.text(640, 252, '합치고 키워서 막아라!', style(34, '#ffffff')).setOrigin(0.5).setAlpha(0));
    let updating = false;
    try { updating = sessionStorage.getItem('chimera-updating') === '1'; sessionStorage.removeItem('chimera-updating'); } catch { /* */ }
    const status = this.launchStatus = this.add.text(640, 372, updating ? '🔄 새 버전으로 바꾸는 중… (처음 한 번은 조금 걸려요)' : '불러오는 중…', style(20, updating ? '#8fd3ff' : '#d8d2c2')).setOrigin(0.5);
    const barBg = this.add.rectangle(640, 410, 520, 16, 0x000000, 0.6).setStrokeStyle(2, 0xd4b06a);
    const bar = this.add.rectangle(380, 410, 0, 12, 0xffd84d).setOrigin(0, 0.5);
    void barBg;
    this.load.on('progress', (v) => { bar.width = 516 * v; status.setText(`${updating ? '🔄 새 버전으로 바꾸는 중…' : '불러오는 중…'} ${Math.round(v * 100)}%`); });
    const TIPS = [
      '같은 동물 두 마리를 겹치면 한 단계 자라요. 어린 → 성장기 → 성체!',
      '같은 강(포유류끼리, 새끼리…) 성체 둘을 겹치면 키메라가 태어날 수 있어요.',
      '강이 다른 동물끼리는 보통 슬라임이 되지만… 아주 가끔 기적이 일어나요 🌈',
      '🛡 브루저는 앞에서 버티고, ⚔ 딜러는 뒷줄을 노리고, ✚ 응원은 뒤에서 힘을 보태요.',
      '정비 때 동물을 누르면 작전(지키기·사냥·요격)을 바꿀 수 있어요.',
      '뛰어드는 적은 브루저가 막아서거나 다리를 걸어 넘어뜨려요!',
      '적의 등 뒤를 치면 🗡 등 뒤 공격! 더 아파요',
      '노려진 친구를 톡 누르면 🧿 보호막이 생겨요.',
      '적의 약점 속성으로 치면 \'효과 굉장!\'이 떠요. 약점을 찾아봐요.',
      '전투에는 최대 6마리까지 나가요. 대기석 친구와 바꿔 가며 싸워요.',
      '👑 리더로 세운 동물마다 팀 전체가 받는 리더 스킬이 달라요. 덱 화면에서 골라 봐요.',
      '🧩 전설 짝 두 동물이 한 판에서 함께 성체가 되면 전설 조각을 얻어요.',
      '⭐ 별을 모으면 🍑 무릉도원에 동물을 더 데려올 수 있어요.',
      '같은 스테이지도 다시 하면 다른 유물을 만날 수 있어요.',
      '기절하면 머리 위에 별이 빙글빙글 돌아요. 잠깐 못 움직여요 💫',
    ];
    let ti = Math.floor(Math.random() * TIPS.length);
    this.add.text(640, 492, '💡 게임 팁', style(18, '#ffd84d')).setOrigin(0.5);
    const tip = this.add.text(640, 530, TIPS[ti], style(22, '#ffffff', { align: 'center', wordWrap: { width: 980 } })).setOrigin(0.5, 0);
    // 아래로 걸어가는 동물들(이모지): 성문 쪽으로 출전하는 느낌
    const walkers = ['🐯', '🐻', '🦊', '🐰', '🐺', '🐓', '🐸'].map((e, i) => this.add.text(60 + i * 190, 650, e, { fontSize: '40px', fontFamily: FONT }).setOrigin(0.5, 1));
    let t = 0;
    this.loadTimer = setInterval(() => {
      t += 0.05;
      slogan.setAlpha(Math.min(1, t * 2)).setScale(1 + Math.max(0, 0.25 - t * 0.5));
      stars.forEach((st, i) => st.setAlpha(0.25 + 0.5 * Math.abs(Math.sin(t * 1.3 + i))));
      walkers.forEach((w, i) => { w.x += 2.2; if (w.x > 1360) w.x = -80; w.y = 650 - Math.abs(Math.sin(t * 8 + i)) * 6; });
      if (Math.round(t * 20) % 70 === 0) { ti = (ti + 1) % TIPS.length; tip.setText(TIPS[ti]); }
    }, 50);
    this.events.once('shutdown', () => clearInterval(this.loadTimer));
  }

  create() {
    // On a first visit some files arrive before the service worker can intercept
    // them. Preserve just the files used by this device, with no extra downloads.
    if (import.meta.env.PROD && !isNativeApp() && 'serviceWorker' in navigator) {
      const version = document.querySelector('meta[name="chimera-version"]')?.content;
      const files = performance.getEntriesByType('resource').filter(r => !r.workerStart).map(r => r.name);
      if (version && files.length) navigator.serviceWorker.ready.then(reg => {
        reg.active?.postMessage({ type: 'boot-files', version, files });
      }).catch(() => {});
    }
    // 그림은 이미 텍스처가 됐으니 수십 MB짜리 묶음 글자는 버림
    this.cache.json.remove('artpack');
    aliveOn(this);   // 도트 찍는 그래픽 칩 코드를 로딩 중에 미리 번역(느린 기기에서 전투가 시작될 때 멈추던 것, 2026-12-26)
    const T = makeT(this.cache.json.get('text'));
    this.registry.set('T', T);
    const raw = {};
    for (const k of DATA_KEYS) raw[k] = this.cache.json.get(k) ?? null;
    this.registry.set('raw', raw);
    try { applySfxConfig(this.cache.json.get('sfxmap')); } catch { /* 매핑이 없으면 합성음 */ }
    try { applyBgmConfig(this.cache.json.get('bgmmap'), raw.config?.bgm); } catch { /* 곡 표가 없으면 음악 없이 */ }
    let storage = null;
    try { storage = window.localStorage; } catch { storage = null; }
    this.registry.set('storage', storage);
    // 기기 저장 지키기: 브라우저가 공간이 모자랄 때 이 게임 기록을 먼저 지우지 않게 요청(설치한 앱·자주 쓰는 사이트는 허락됨)
    try { navigator.storage?.persist?.().catch(() => {}); } catch { /* 없는 브라우저 */ }
    try { storage.setItem('chimera-save-probe', '1'); storage.removeItem('chimera-save-probe'); } catch { saveHealth.ok = false; }
    document.title = T('title.pageTitle');
    const q = new URLSearchParams(location.search);
    if (q.get('sangunUlt') === '1' || q.get('ult') === '1' || q.get('ult') === 'sangun') {
      this.registry.set('save', loadSave(storage));
      this.scene.start('Battle', { stageId: 'forest-1', testSangunUlt: true });
      return;
    }
    this.launchStatus.setText('업데이트와 최근 저장 기록 확인 중…');
    const wait = Math.max(0,1600-(performance.now()-this.bootT0));
    const ready = window.__fontsReady ?? Promise.resolve();
    const delay = new Promise(resolve=>this.time.delayedCall(wait,resolve));
    Promise.all([this.launchVersion,this.launchAccount,ready.catch(()=>{}),delay]).then(([updating,account])=>{
      if (updating || !this.scene.isActive()) return;
      this.registry.set('save',loadSave(storage));
      const resolved=applyStartupAccount(this.registry,account);
      const save=this.registry.get('save');
      clearInterval(this.loadTimer);
      this.scene.launch('HomeOverlay');
      if (resolved && save.runSave && savedRegroup(save,buildData(raw))) {
        this.scene.start('Gauntlet',{stageId:save.runSave.stageId,continueRun:true});
      } else this.scene.start('Title');
    });
  }
}
