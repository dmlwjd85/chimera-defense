// 배경음악(2026-12-04): 스테이지마다 곡 하나, 보스·덱 대결은 보스 곡. 곡은 박스에서 코드로 합성한 OGG(tools/bgm/, 출처는 docs/에셋_출처.md).
// 성능(#135 방식): 한꺼번에 풀지 않는다. 지금 틀 곡 하나만 내려받아 풀고, 풀어 둔 곡은 최대 2개(지금 곡 + 직전 곡)만 들고 있는다.
// 소리 끄기(🔇)를 따르고, 음악만 끄는 값(setMusicMuted)은 화면 단추(src/scenes/musicBtn.js)가 씀. 꺼진 동안에는 곡을 내려받지 않음.
import { getAudio, isMuted, onMuteChange, onAudioUnlock, onSfxDuck , VOLUME, readLevel, saveLevel } from './sfx.js';

export const BGM_DEFAULTS = { volume: 0.4, fadeMs: 900, bossFadeMs: 350, resultDelayMs: 3000 };
export let BGM_CFG = { ...BGM_DEFAULTS };
/** public/data/bgm.json 의 곡 표: { 곡이름: { file, ko, seconds } } 와 스테이지→곡 바꿔치기 */
export let BGM_TRACKS = {};
export let BGM_ALIAS = {};
export const BGM_CACHE_MAX = 2;
const MUSIC_MUTE_KEY = 'chimera-music-mute';

export function applyBgmConfig(map, cfg) {
  BGM_TRACKS = (map && map.tracks && typeof map.tracks === 'object') ? map.tracks : {};
  BGM_ALIAS = (map && map.alias && typeof map.alias === 'object') ? map.alias : {};
  const c = (cfg && typeof cfg === 'object') ? cfg : {};
  const num = (v, d, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  BGM_CFG = {
    volume: num(c.volume, BGM_DEFAULTS.volume, 0, 1),
    fadeMs: num(c.fadeMs, BGM_DEFAULTS.fadeMs, 0, 5000),
    bossFadeMs: num(c.bossFadeMs, BGM_DEFAULTS.bossFadeMs, 0, 5000),
    resultDelayMs: num(c.resultDelayMs, BGM_DEFAULTS.resultDelayMs, 0, 10000),
  };
  bus && (bus.gain.value = BGM_CFG.volume * VOLUME[musicLevel - 1]);
  return BGM_CFG;
}

/** 스테이지 id → 곡 이름. 곡이 없으면 제목 곡. */
export function stageTrack(stageId) {
  const k = BGM_ALIAS[stageId] ?? stageId;
  return BGM_TRACKS[k] ? k : 'title';
}

const MENU = new Set(['Title', 'SoulStore', 'StageSelect', 'Codex', 'Unlock', 'Talent', 'Deck', 'Duel', 'Achieve', 'LiveDuel', 'Ladder']);   // 무릉도원(Garden)은 테마 곡을 그 장면이 직접 고름(2026-12-06)
/**
 * 장면이 시작될 때 틀 곡. 반환: { track, delayMs? } | { track, onlyIfSilent: true } | null(그대로 둠)
 * Gauntlet = 실제 전투 장면(Battle 은 예전 장면).
 */
export function musicForScene(key, data = {}) {
  const d = data ?? {};
  if (MENU.has(key)) return { track: 'title' };
  if (key === 'Pro') return { track: 'boss' };   // 덱 대결 한 판(하늘섬)
  if (key === 'Gauntlet') {
    if (d.duel || d.prologue) return { track: 'boss' };
    const sid = d.resume?.plan?.[d.resume.enc]?.stageId ?? d.daily?.stageId ?? (d.endless ? 'forest-1' : null) ?? d.stageId ?? 'forest-1';
    return { track: stageTrack(sid) };
  }
  if (key === 'Battle') return { track: stageTrack(d.stageId ?? 'forest-1') };
  if (key === 'Result') return { track: 'title', delayMs: BGM_CFG.resultDelayMs };   // 승리·패배 소리가 들리게 잠깐 쉬었다가
  if (key === 'Opening' || key === 'Story') return { track: 'title', onlyIfSilent: true };
  return null;   // Boot, HomeOverlay …
}

// ---- 재생기 ------------------------------------------------------------------------------------
let bus = null;                 // 음악 음량 노드(master 에 물림)
let busCtx = null;
let want = null;                // 틀고 싶은 곡 이름
let cur = null;                 // { name, src, gain }
let epoch = 0;                  // 곡이 바뀔 때마다 올려서 늦게 도착한 불러오기를 버림
let startTimer = null;
let delayUntil = 0;             // 늦춰 틀기(결과 화면)가 남아 있으면 첫 터치가 그 기다림을 건너뛰지 않게
const cache = new Map();        // 곡 이름 → AudioBuffer (최대 BGM_CACHE_MAX)
const loading = new Map();      // 곡 이름 → Promise
export const bgmStats = { fetched: [], decoded: 0 };

let musicLevel = readLevel('music');
export const getMusicLevel = () => musicLevel;
export function setMusicLevel(n) { musicLevel = Math.max(1, Math.min(5, n)); saveLevel('music', musicLevel); if (bus) bus.gain.value = BGM_CFG.volume * VOLUME[musicLevel - 1]; }
let musicMuted = false;
try { musicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === '1'; } catch { /* 저장소가 막혀 있으면 켠 채로 */ }
export const isMusicMuted = () => musicMuted;
const musicMuteHooks = new Set();
/** 음악만 켜기/끄기가 바뀔 때(화면 단추 그림을 맞춤). 해제 함수를 돌려줌. */
export function onMusicMuteChange(fn) { musicMuteHooks.add(fn); return () => musicMuteHooks.delete(fn); }
export function setMusicMuted(m) {
  musicMuted = !!m;
  try { localStorage.setItem(MUSIC_MUTE_KEY, m ? '1' : '0'); } catch { /* 저장 못 해도 이번엔 그대로 */ }
  for (const f of musicMuteHooks) { try { f(); } catch { /* 단추 그림만, 재생은 아래 sync */ } }
  // 끄면 짧게 줄이고, 다시 켜면 그 장면 곡을 정해진 길이로 페이드인(꺼진 동안에는 allowed()가 거짓이라 내려받지 않음)
  sync({ fadeMs: musicMuted ? 200 : BGM_CFG.fadeMs });
}
const hidden = () => typeof document !== 'undefined' && document.hidden === true;
const allowed = () => !isMuted() && !isMusicMuted() && !hidden();

let duck = null;
let duckCtx = null;
function ensureDuck(a) {
  if (duck && duckCtx === a.ctx) return duck;
  duckCtx = a.ctx;
  duck = a.ctx.createGain();
  duck.gain.value = 1;
  duck.connect(a.master);
  if (bus && busCtx === a.ctx) {
    try { bus.disconnect(); } catch { /* 다시 이음 */ }
    bus.connect(duck);
  }
  return duck;
}
function ensureBus(a) {
  ensureDuck(a);
  if (bus && busCtx === a.ctx) return bus;
  busCtx = a.ctx;
  bus = a.ctx.createGain();
  bus.gain.value = BGM_CFG.volume * VOLUME[musicLevel - 1];
  bus.connect(duck);
  return bus;
}
/** 등장·포효·보스 때 배경음악을 잠깐 줄임. 음악 끄기(mute)와는 별개. */
export function applySfxBgmDuck(ev) {
  const a = bgmIO.getAudio();
  if (!a) return;
  const d = ensureDuck(a);
  const t = a.ctx.currentTime;
  const fade = (ev && ev.fade) ?? 0.08;
  const hold = (ev && ev.hold) ?? 1;
  const mul = Math.pow(10, ((ev && ev.db) ?? -4) / 20);
  const end = t + Math.max(hold, fade * 2);
  try {
    d.gain.cancelScheduledValues(t);
    d.gain.setValueAtTime(d.gain.value, t);
    d.gain.linearRampToValueAtTime(mul, t + fade);
    d.gain.setValueAtTime(mul, Math.max(t + fade, end - fade));
    d.gain.linearRampToValueAtTime(1, end);
  } catch { /* 줄이지 못해도 곡은 유지 */ }
}
onSfxDuck(applySfxBgmDuck);

function fetchBuf(url) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('GET', url); x.responseType = 'arraybuffer';
    x.onload = () => ((x.status === 200 || (x.status === 0 && x.response && x.response.byteLength)) ? res(x.response) : rej(new Error('http ' + x.status)));
    x.onerror = () => rej(new Error('network'));
    x.send();
  });
}
export const bgmIO = { fetchBuf, getAudio };   // 시험에서 바꿔 끼움

function load(a, name) {
  if (cache.has(name)) return Promise.resolve(cache.get(name));
  if (loading.has(name)) return loading.get(name);
  const info = BGM_TRACKS[name];
  if (!info) return Promise.resolve(null);
  bgmStats.fetched.push(name);
  const p = bgmIO.fetchBuf(encodeURI(`assets/bgm/${info.file ?? name}.ogg`))
    .then((raw) => new Promise((res, rej) => a.ctx.decodeAudioData(raw, res, rej)))
    .then((buf) => {
      bgmStats.decoded++;
      cache.set(name, buf);
      while (cache.size > BGM_CACHE_MAX) { const old = [...cache.keys()].find((k) => k !== name && k !== cur?.name); if (!old) break; cache.delete(old); }
      return buf;
    })
    .catch(() => null)
    .finally(() => loading.delete(name));
  loading.set(name, p);
  return p;
}

function fadeOutCur(ms) {
  const c = cur; cur = null;
  if (!c) return;
  const a = bgmIO.getAudio();
  const t = a ? a.ctx.currentTime : 0;
  try {
    c.gain.gain.cancelScheduledValues(t);
    c.gain.gain.setValueAtTime(c.gain.gain.value, t);
    c.gain.gain.linearRampToValueAtTime(0, t + ms / 1000);
    c.src.stop(t + ms / 1000 + 0.05);
    c.src.onended = () => { try { c.src.disconnect(); c.gain.disconnect(); } catch { /* 이미 끊김 */ } };
  } catch { try { c.src.stop(); } catch { /* 이미 멈춤 */ } }
}

function startTrack(a, name, buf, fadeMs) {
  const b = ensureBus(a);
  const src = a.ctx.createBufferSource(), g = a.ctx.createGain();
  src.buffer = buf; src.loop = true; src.loopStart = 0; src.loopEnd = buf.duration;
  g.gain.value = 0;
  src.connect(g); g.connect(b);
  const t = a.ctx.currentTime;
  src.start(t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + fadeMs / 1000);
  cur = { name, src, gain: g };
}

/** 틀고 싶은 곡(want)과 지금 상태를 맞춘다. 소리 장치가 아직 없으면(첫 터치 전) 아무것도 안 하고, 첫 터치 때 다시 불린다. */
export function sync(opts = {}) {
  const myEpoch = ++epoch;
  clearTimeout(startTimer);
  const a = bgmIO.getAudio();
  const wantName = allowed() ? want : null;
  if (!a) return;
  if (!wantName) { fadeOutCur(opts.fadeMs ?? 250); return; }
  if (cur && cur.name === wantName) return;
  const fade = opts.fadeMs ?? BGM_CFG.fadeMs;
  const go = () => {
    if (myEpoch !== epoch) return;
    const c0 = cur;
    load(a, wantName).then((buf) => {
      if (!buf || myEpoch !== epoch || !allowed() || want !== wantName) return;
      if (c0 && cur === c0) fadeOutCur(Math.min(fade, 600));
      startTrack(a, wantName, buf, fade);
    });
  };
  if (cur) fadeOutCur(Math.min(fade, 600));
  if (opts.delayMs > 0) delayUntil = Date.now() + opts.delayMs;
  const wait = opts.delayMs > 0 ? opts.delayMs : Math.max(0, delayUntil - Date.now());
  if (wait > 0) startTimer = setTimeout(go, wait); else go();
}

/** name 을 틀게 한다(null 이면 멈춤). 이미 그 곡이면 그대로. */
export function playBgm(name, opts = {}) {
  if (name && !BGM_TRACKS[name]) name = null;
  if (name && name === want && (cur?.name === name || loading.has(name))) return;
  want = name;
  if (!(opts.delayMs > 0)) delayUntil = 0;
  sync(opts);
}
export function stopBgm(fadeMs = 600) { want = null; sync({ fadeMs }); }
/** 전투 중 교전이 시작될 때: 보스면 보스 곡, 아니면 그 스테이지 곡 */
export function bgmFight(isBoss, stageId) {
  try { playBgm(isBoss ? 'boss' : stageTrack(stageId), { fadeMs: isBoss ? BGM_CFG.bossFadeMs : BGM_CFG.fadeMs }); } catch { /* 음악 오류가 전투를 막지 않게 */ }
}
export const currentBgm = () => cur?.name ?? null;
export const wantedBgm = () => want;

let inited = false;
/** main.js 에서 한 번: 장면이 시작될 때마다 곡을 고른다. */
export function initBgm(game) {
  if (inited) return; inited = true;
  if (typeof window !== 'undefined') window.__bgm = { current: currentBgm, want: wantedBgm, stats: bgmStats };   // 검수용: 지금 어떤 곡이 울리는지
  const hook = (s) => s.sys.events.on('start', () => {
    try {
      const r = musicForScene(s.sys.settings.key, s.sys.settings.data);
      if (!r) return;
      if (r.onlyIfSilent && want) return;
      playBgm(r.track, r.delayMs ? { delayMs: r.delayMs } : {});
    } catch { /* 음악은 덤: 오류가 나도 게임은 계속 */ }
  });
  for (const s of game.scene.scenes) hook(s);
}

onAudioUnlock(() => sync());
onMuteChange(() => sync({ fadeMs: 150 }));
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => sync({ fadeMs: 150 }));

/** 시험용: 상태 초기화 */
export function _resetBgmForTest() { musicMuted = false; want = null; cur = null; epoch++; clearTimeout(startTimer); delayUntil = 0; cache.clear(); loading.clear(); bus = null; busCtx = null; duck = null; duckCtx = null; bgmStats.fetched.length = 0; bgmStats.decoded = 0; BGM_TRACKS = {}; BGM_ALIAS = {}; BGM_CFG = { ...BGM_DEFAULTS }; }
