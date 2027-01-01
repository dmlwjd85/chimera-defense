import { launchCover } from './arrival.js';
import { setIconSheet } from './dotText.js';
import { isLazyArt, stashArt } from './lazyArt.js';
import Phaser from 'phaser';
import { makeT } from '../text.js';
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
    const cover = this.cover = launchCover();
    this.events.once('shutdown', () => cover.close());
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
      cover.pack(pack);
      this.load.json('manifest', 'assets/manifest.json');
      // 묶음에서 뺀 예전 리그·한 장 그림(도트로 바뀐 종)은 따로 받지도 않음(로딩 속도)
      this.load.once('filecomplete-json-manifest', (k, t, m) => { for (const [key, path] of Object.entries(m?.images ?? {})) { if (pack && !pack[key] && /^(rig|unit)-/.test(key)) continue; if (isLazyArt(key)) { stashArt(key, pack?.[key] ?? path); continue; } this.load.image(key, pack?.[key] ?? path); } });   // 사연 그림·스테이지 배경은 쓰는 화면에서만 올림(lazyArt.js)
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
    // Manifest expansion adds hundreds of files. Wait until the count is
    // stable before showing determinate progress.
    this.load.once('filecomplete-json-manifest', () => {
      const progress = n => cover.progress(n);
      this.load.on('progress', progress);
      this.load.once('complete', () => this.load.off('progress', progress));
    });
    this.load.on('loaderror', (f) => console.warn('load failed:', f.key));
  }

  create() {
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
    this.cover.checking();
    const ready = window.__fontsReady ?? Promise.resolve();
    Promise.all([this.launchVersion,this.launchAccount,ready.catch(()=>{})]).then(([updating,account])=>{
      if (updating || !this.scene.isActive()) return;
      this.registry.set('save',loadSave(storage));
      const resolved=applyStartupAccount(this.registry,account);
      const save=this.registry.get('save');
      this.scene.launch('HomeOverlay');
      if (resolved && save.runSave && savedRegroup(save,buildData(raw))) {
        this.scene.start('Gauntlet',{stageId:save.runSave.stageId,continueRun:true});
      } else this.scene.start('Title');
    });
  }
}
