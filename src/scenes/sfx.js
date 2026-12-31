// Sound effects. Named sounds may play a file from public/data/sfx.json (CC0 real recordings in public/assets/sfx/real/, tools/build_real_sfx.py).
// If the file is missing or fails to load, the WebAudio synth below plays instead.
// Kenney mapping (SOUND_FILES) stays as a second fallback — today only clear → win.
// Battle roles that fall back to synth keep the old MIN_GAP-only behaviour (#97). File plays use the overlap cap too.
let ctx = null, master = null, bus = null, noiseBuf = null;
const last = {};
const recent = {};   // name -> start times of the last few plays (for the overlap limit)
const OVERLAP_WINDOW = 0.3, OVERLAP_MAX = 3;   // the same sound: at most 3 starts within 0.3 s
const PITCH_JITTER = 0.08;                     // playback speed varies by +-8 %
export const ENEMY_HIT_DB = -4;                // kept for compatibility; not applied to rolled-back battle synths
const MIN_GAP = { matBone: 0.06, matStone: 0.08, matGhost: 0.08, matSoft: 0.07, matMetal: 0.07, hit: 0.045, slash: 0.05, shoot: 0.05, magic: 0.06, skill: 0.06, note: 0.12, coin: 0.05, kill: 0.04, dodge: 0.1, heal: 0.2, hold: 0.1 };
export const BASE_ANIMAL_IDS = ['bear', 'tiger', 'fox', 'rabbit', 'rooster', 'crow', 'bison', 'wolf', 'eagle', 'bighorn', 'frog', 'grasshopper', 'ant', 'dog', 'monkey', 'snake'];
const BASE_ANIMAL_SET = new Set(BASE_ANIMAL_IDS);
export const SFX_CONCURRENT_MAX = 6;
export const DUCK_SFX_DB = -9;
export const DUCK_BGM_DB = -4;
export const DUCK_FADE = 0.08;
const APPEAR_GAP = 4.0;
const ATTACK_GAP = 0.55;
const activePlays = [];
let sfxDuck = null;
let duckUntil = 0;
let _testNow = 0;
const duckHooks = new Set();
/** 배경음악이 등장·포효·보스 때 잠깐 음량을 줄이도록 알림을 받음. 해제 함수를 돌려줌. */
export function onSfxDuck(fn) { duckHooks.add(fn); return () => duckHooks.delete(fn); }
export function _setSfxTestNow(t) { _testNow = +t || 0; }
export function _resetSfxRuntime() {
  _testNow = 0; duckUntil = 0; activePlays.length = 0;
  for (const k of Object.keys(last)) delete last[k];
  for (const k of Object.keys(recent)) delete recent[k];
}
/** 기본 동물의 종 아이디만 돌림. 키메라(곰범 등)와 모르는 종은 null. */
export function animalSfxSpecies(u) {
  if (u == null) return null;
  if (typeof u === 'string') return BASE_ANIMAL_SET.has(u) ? u : null;
  if (u.kind === 'chimera') return null;
  const id = u.speciesId ?? u.id;
  return (typeof id === 'string' && BASE_ANIMAL_SET.has(id)) ? id : null;
}
export function minGapFor(name) {
  if (typeof name === 'string') {
    if (/^voice_[a-z]+_appear$/.test(name)) return APPEAR_GAP;
    if (/^voice_[a-z]+_attack$/.test(name)) return ATTACK_GAP;
  }
  return MIN_GAP[name] ?? 0.03;
}
/** 한 번에 6개 제한에 넣지 않는 소리: 등장·포효·보스·필살기 울음. */
export function isSfxCapException(name) {
  if (typeof name !== 'string') return false;
  if (name.endsWith('_appear')) return true;
  if (name === 'roar' || name === 'boss' || name === 'mon_boss' || name === 'bossEnter' || name === 'aweBoom' || name === 'aweRoar') return true;
  if (name === 'skill' || name === 'bigKill') return true;
  if (/^voice_[a-z]+$/.test(name)) return true;
  return false;
}
/** 다른 효과음·배경음악을 잠깐 줄이는 소리: 등장·포효·보스. */
export function isSfxDuckTrigger(name) {
  if (typeof name !== 'string') return false;
  if (name.endsWith('_appear')) return true;
  if (name === 'roar' || name === 'boss' || name === 'mon_boss' || name === 'bossEnter') return true;
  return false;
}
function pruneActive(now) {
  for (let i = activePlays.length - 1; i >= 0; i--) if (activePlays[i].end <= now) activePlays.splice(i, 1);
}
function scheduleDuck(hold) {
  const fade = DUCK_FADE;
  const mul = Math.pow(10, DUCK_SFX_DB / 20);
  const now = ctx ? ctx.currentTime : _testNow;
  const end = Math.max(duckUntil, now + Math.max(hold, fade * 2));
  duckUntil = end;
  if (ctx && sfxDuck) {
    const t = ctx.currentTime;
    try {
      sfxDuck.gain.cancelScheduledValues(t);
      sfxDuck.gain.setValueAtTime(sfxDuck.gain.value, t);
      sfxDuck.gain.linearRampToValueAtTime(mul, t + fade);
      sfxDuck.gain.setValueAtTime(mul, Math.max(t + fade, end - fade));
      sfxDuck.gain.linearRampToValueAtTime(1, end);
    } catch { /* 예약이 안 되어도 소리는 냄 */ }
  }
  for (const f of duckHooks) { try { f({ db: DUCK_BGM_DB, fade, hold }); } catch { /* 배경음악 쪽 오류가 효과음을 막지 않게 */ } }
}
// Battle synths keep the old MIN_GAP only (no 0.3 s / 3-start cap — that cap would thin out rapid hits).
const SYNTH_ONLY = new Set(['hit', 'slam', 'shoot', 'kill', 'magic', 'skill', 'shield', 'heal']);
let muted = false;
try { muted = localStorage.getItem('chimera-mute') === '1'; } catch { /* storage may be blocked */ }

// 소리 크기(2026-12-30): 다섯 칸, 네 번째가 기본. 효과음과 배경음악을 따로
export const VOLUME = [0.3, 0.55, 0.8, 1, 1.35];
export const readLevel = (k) => { try { const n = +localStorage.getItem('chimera-vol-' + k); return n >= 1 && n <= 5 ? Math.round(n) : 4; } catch { return 4; } };
export const saveLevel = (k, n) => { try { localStorage.setItem('chimera-vol-' + k, String(n)); } catch { /* 저장소가 막혀 있어도 이번에는 바뀜 */ } };
let sfxLevel = readLevel('sfx'), sfxVol = null;
export const getSfxLevel = () => sfxLevel;
export function setSfxLevel(n) { sfxLevel = Math.max(1, Math.min(5, n)); saveLevel('sfx', sfxLevel); if (sfxVol) sfxVol.gain.value = VOLUME[sfxLevel - 1]; }

function ensure() {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5;
  sfxVol = ctx.createGain(); sfxVol.gain.value = VOLUME[sfxLevel - 1]; sfxVol.connect(master);
  sfxDuck = ctx.createGain(); sfxDuck.gain.value = 1; sfxDuck.connect(sfxVol);
  bus = sfxDuck;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  loadAll();   // fetch the map; files decode one at a time in the background (synth plays until ready)
  loadQ.pump();
  return ctx;
}

/** Call from any user gesture so browsers allow sound. */
export function unlockAudio() {
  try { const c = ensure(); if (c && c.state === 'suspended') c.resume()?.catch?.(() => {}); } catch { /* 소리를 못 켜도 게임은 계속 */ }
  for (const f of unlockHooks) { try { f(); } catch { /* 배경음악 쪽 오류가 효과음·단추를 막지 않게 */ } }
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m; try { localStorage.setItem('chimera-mute', m ? '1' : '0'); } catch { /* ignore */ }
  for (const f of muteHooks) { try { f(); } catch { /* 위와 같음 */ } }
}
// 배경음악(bgm.js)이 같은 소리 장치를 쓰도록: 첫 터치(unlock)·소리 켜기/끄기 알림, 소리 장치 꺼내 쓰기
const unlockHooks = new Set(), muteHooks = new Set();
export function onAudioUnlock(fn) { unlockHooks.add(fn); return () => unlockHooks.delete(fn); }
export function onMuteChange(fn) { muteHooks.add(fn); return () => muteHooks.delete(fn); }
/** 소리 장치(첫 터치 전엔 null). 배경음악은 master 에 물려 효과음과 같은 압축기를 거친다. */
export function getAudio() { return ctx && master ? { ctx, master, sfx: sfxVol } : null; }

// ---- real sound files ----------------------------------------------------------------------------
// sound name -> files in public/assets/sfx/ (several files = variants, played in turn). All of them are Kenney CC0
// (see docs/에셋_출처.md). Anything that fails to load simply keeps the synthesized sound below.
export const SOUND_FILES = {
  clear: { files: ['win'] },
};
/** File map from public/data/sfx.json (plinkfx drafts). Empty until applySfxConfig runs or the file is fetched. */
export let SFX_MAP = {};
export function applySfxConfig(cfg) {
  const next = {};
  const sounds = cfg && (cfg.sounds || cfg);
  if (!sounds || typeof sounds !== 'object') { SFX_MAP = next; return SFX_MAP; }
  const dir = (cfg && cfg.dir) ? String(cfg.dir).replace(/^\/|\/$/g, '') : 'real';
  for (const [name, d] of Object.entries(sounds)) {
    if (!d || typeof d !== 'object') continue;
    const files = (d.files || []).map((f) => {
      const s = String(f).replace(/\.(ogg|mp3)$/i, '');
      return s.includes('/') ? s : `${dir}/${s}`;
    }).filter(Boolean);
    if (!files.length) continue;
    next[name] = { files, db: (typeof d.db === 'number' && isFinite(d.db) ? d.db : 0) };
  }
  SFX_MAP = next;
  prefetchStarted = false;   // new files can join the idle queue; do not decode them all at once
  return SFX_MAP;
}
const FILE_BASE = 'assets/sfx/';
const buffers = {};        // 'dir/file' -> AudioBuffer (only when loaded and decoded)
const rotate = {};         // name -> index of the variant played last
let mapStarted = false;
let prefetchStarted = false;
export const DECODE_PARALLEL = 1;   // 첫 탭에서 53개를 한꺼번에 풀지 않음(태블릿 버벅임, #132)

/** Serial decode queue. `load(file)` may return a promise. Only `parallel` files run at once. */
export function createLoadQueue(load, parallel = DECODE_PARALLEL) {
  const q = [], seen = new Set(), inflight = new Set();
  const pump = () => {
    while (inflight.size < parallel && q.length) {
      const f = q.shift();
      if (inflight.has(f)) continue;
      inflight.add(f);
      Promise.resolve().then(() => load(f)).catch(() => {}).finally(() => { inflight.delete(f); pump(); });
    }
  };
  return {
    want(file, urgent = false) {
      if (!file) return;
      if (!seen.has(file)) {
        seen.add(file);
        if (urgent) q.unshift(file); else q.push(file);
      } else if (urgent) {
        const i = q.indexOf(file);
        if (i > 0) { q.splice(i, 1); q.unshift(file); }
      }
      pump();
    },
    pump,
    get active() { return inflight.size; },
    get queued() { return q.length; },
    get started() { return seen.size; },
  };
}

const loadQ = createLoadQueue(async (file) => { if (ctx) await loadFile(file); });
export const sfxLoadQueue = loadQ;
const dbg = () => (typeof window !== 'undefined' && window.__sfxDebug ? (window.__sfxPlays ??= {}) : null);
export const SFX_PLAYS = [];   // headless/browser log of names actually started (tests and tools/sfx-count.mjs)

function fetchBuf(url) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('GET', url); x.responseType = 'arraybuffer';
    x.onload = () => ((x.status === 200 || (x.status === 0 && x.response && x.response.byteLength)) ? res(x.response) : rej(new Error('http ' + x.status)));
    x.onerror = () => rej(new Error('network'));
    x.send();
  });
}
async function loadFile(file) {
  const key = file;
  if (buffers[key]) return;
  for (const ext of ['ogg', 'mp3']) {
    try {
      const raw = await fetchBuf(encodeURI(`${FILE_BASE}${file}.${ext}`));
      buffers[key] = await new Promise((res, rej) => ctx.decodeAudioData(raw, res, rej));
      return;
    } catch { /* try the next format, then give up quietly (synth stays) */ }
  }
}
function listMappedFiles() {
  const seen = new Set();
  for (const d of Object.values(SOUND_FILES)) for (const f of d.files) seen.add(f);
  for (const d of Object.values(SFX_MAP)) for (const f of d.files) seen.add(f);
  return [...seen];
}
function scheduleIdlePrefetch() {
  if (prefetchStarted || !ctx) return;
  prefetchStarted = true;
  // Only preload general effects. Each fight warms its own cast and boss.
  const kick = () => { for (const f of listMappedFiles()) if (!f.startsWith('voice/')) loadQ.want(f, false); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(kick, { timeout: 1200 });
  else setTimeout(kick, 0);
}
function fetchSfxMap() {
  if (mapStarted || typeof window === 'undefined') return;
  mapStarted = true;
  fetch(encodeURI('data/sfx.json')).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))).then((cfg) => {
    applySfxConfig(cfg);
    scheduleIdlePrefetch();
  }).catch(() => { /* keep Kenney + synth */ scheduleIdlePrefetch(); });
}
function loadAll() {
  if (!ctx) return;
  fetchSfxMap();
  scheduleIdlePrefetch();
}
/** AudioBuffer to play for `name`, rotating through variants; null when no file is loaded (-> synth). */
function pickFrom(d, rotKey) {
  if (!d) return null;
  const n = d.files.length;
  for (let k = 1; k <= n; k++) {
    const i = ((rotate[rotKey] ?? -1) + k) % n;
    const b = buffers[d.files[i]];
    if (b) { rotate[rotKey] = i; return { b, file: d.files[i], db: d.db ?? 0 }; }
  }
  return null;
}
function pickBuffer(name) {
  const mapped = SFX_MAP[name], kenney = SOUND_FILES[name];
  if (mapped) for (const f of mapped.files) loadQ.want(f, true);
  if (kenney) for (const f of kenney.files) loadQ.want(f, true);
  return pickFrom(mapped, name + ':map') || pickFrom(kenney, name + ':kenney');
}
function playBuffer(b, db, dest) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = b;
  src.playbackRate.value = 1 + (Math.random() * 2 - 1) * PITCH_JITTER;
  g.gain.value = Math.pow(10, db / 20);
  src.connect(g); g.connect(dest || sfxDuck || master);
  src.start(t);
}

function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(type, f0, f1, dur, vol = 0.3, delay = 0, opts = {}) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * (opts.glide ?? 1));
  if (opts.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = opts.vib; lg.gain.value = opts.vibDepth ?? 12; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
  let node = o;
  if (opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
  node.connect(g); g.connect(bus);
  env(g, t, opts.attack ?? 0.005, vol, dur);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, vol = 0.3, delay = 0, filt = { type: 'bandpass', f: 1200, q: 1 }, sweepTo = null) {
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filt.type; f.frequency.setValueAtTime(filt.f, t); f.Q.value = filt.q ?? 1;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ctx.createGain();
  s.connect(f); f.connect(g); g.connect(bus);
  env(g, t, 0.003, vol, dur);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

const N = (n) => 440 * Math.pow(2, (n - 69) / 12);

// 2026-11-27: 밝은 소리로 바꿈 — 낮은 톱니파·둔탁한 저음 대신 삼각파·사인파, 장조 음, 위로 올라가는 '퐁·띵·뿅'.
// 아이들 게임이라 맞기·쓰러짐·보스도 무섭지 않게(만화처럼 통통 튀게).
const jit = (f) => f * (1 + (Math.random() * 2 - 1) * 0.06);
const SOUNDS = {
  click: () => tone('triangle', 1200, 1500, 0.05, 0.13),
  // 맞기: 통! 하고 튀는 소리(위로 살짝)
  hit: () => { const f = jit(620); tone('triangle', f, f * 1.6, 0.06, 0.16); noise(0.04, 0.12, 0, { type: 'highpass', f: 4500 }); },
  slash: () => { noise(0.09, 0.2, 0, { type: 'highpass', f: 2500 }, 9000); tone('sine', jit(1500), jit(2200), 0.07, 0.06, 0.02); },
  shoot: () => tone('sine', jit(650), jit(1500), 0.08, 0.12),   // 뿅
  magic: () => { tone('sine', 900, 1800, 0.16, 0.13, 0, { vib: 18, vibDepth: 40 }); tone('triangle', N(91), N(91), 0.14, 0.06, 0.05); tone('triangle', N(96), N(96), 0.12, 0.05, 0.1); },
  note: () => { const r = [76, 79, 81, 84][Math.floor(Math.random() * 4)]; tone('triangle', N(r), N(r), 0.18, 0.12); tone('sine', N(r + 12), N(r + 12), 0.12, 0.05, 0.02); },
  bolt: () => { noise(0.12, 0.2, 0, { type: 'highpass', f: 4000 }); tone('triangle', 2200, 900, 0.12, 0.08); tone('sine', N(88), N(88), 0.1, 0.05, 0.08); },
  fire: () => { noise(0.25, 0.18, 0, { type: 'bandpass', f: 2200, q: 1.5 }, 5000); tone('triangle', 500, 1100, 0.2, 0.06); },
  coin: () => { tone('sine', 1319, 1319, 0.07, 0.15); tone('sine', 1976, 1976, 0.2, 0.14, 0.06); },
  // 쓰러뜨림: 퐁 + 반짝(위로)
  kill: () => { const f = jit(700); tone('triangle', f, f * 2, 0.09, 0.18); tone('sine', N(91), N(91), 0.16, 0.08, 0.06); },
  bigKill: () => { [72, 76, 79, 84, 88].forEach((n, i) => tone('triangle', N(n), N(n), 0.35, 0.13, i * 0.07)); noise(0.5, 0.08, 0.1, { type: 'highpass', f: 6000 }); tone('sine', N(96), N(96), 0.6, 0.06, 0.4, { vib: 6, vibDepth: 8 }); },
  summon: () => [72, 76, 79, 84].forEach((n, i) => tone('triangle', N(n), N(n), 0.14, 0.12, i * 0.07)),
  reveal: () => { tone('sine', N(84), N(84), 0.5, 0.12, 0, { vib: 6, vibDepth: 6 }); tone('sine', N(91), N(91), 0.5, 0.08, 0.06); },
  // 진화: 아래에서 위로 쭉 올라가는 도-미-솔-도-미 + 위로 휘익 + 반짝(점점 올라감)
  evolve: () => { tone('sine', 400, 1600, 0.35, 0.08, 0, { glide: 1 }); [72, 76, 79, 84, 88].forEach((n, i) => tone('triangle', N(n), N(n), 0.28, 0.12, 0.05 + i * 0.07)); tone('sine', N(96), N(96), 0.5, 0.06, 0.42, { vib: 6, vibDepth: 8 }); noise(0.5, 0.05, 0.1, { type: 'highpass', f: 7000 }); },
  spirit: () => { [60, 67, 72, 76, 79, 84].forEach((n, i) => tone('sine', N(n + 5), N(n + 5), 1.0, 0.11, i * 0.08, { vib: 5, vibDepth: 4 })); tone('triangle', N(96), N(96), 1.2, 0.06, 0.5); },
  // 키메라: 휘리릭 올라가는 바람 + 반짝이는 장조 화음
  chimera: () => { noise(0.4, 0.15, 0, { type: 'bandpass', f: 800, q: 3 }, 6000); [72, 76, 79, 84, 88].forEach((n, i) => tone('triangle', N(n), N(n), 0.45, 0.08, 0.3 + i * 0.07)); },
  // 슬라임(실패): 무섭지 않은 만화 '뾰옹~'
  weak: () => { tone('triangle', 700, 380, 0.22, 0.13, 0, { vib: 9, vibDepth: 30 }); tone('triangle', 520, 300, 0.4, 0.12, 0.22, { vib: 7, vibDepth: 40 }); },
  // 포효: 귀여운 '어흥'(낮지 않게, 떨림)
  roar: () => { tone('triangle', 520, 330, 0.45, 0.2, 0, { lp: 3000, vib: 24, vibDepth: 22 }); noise(0.3, 0.1, 0, { type: 'bandpass', f: 1500, q: 1 }); },
  // 쾅: 통통 튀는 '봉!'
// 우두머리 한 방(2026-12-24): 낮게 '쿵' 떨어지는 울림 + 짧은 '퍽' + 바깥 부서지는 소리 / 휘두르는 바람
  alphaHit: () => { tone('sine', jit(150), 40, 0.34, 0.5); tone('triangle', jit(92), 46, 0.2, 0.26, 0.015); noise(0.14, 0.34, 0, { type: 'lowpass', f: 1100, q: 1 }); noise(0.05, 0.24, 0, { type: 'highpass', f: 2600, q: 1 }); },
  alphaSwing: () => { noise(0.2, 0.12, 0, { type: 'bandpass', f: 620, q: 1.4 }); },
  slam: () => { tone('sine', jit(260), jit(520), 0.14, 0.32); noise(0.08, 0.16, 0, { type: 'bandpass', f: 1600, q: 1 }); tone('triangle', N(84), N(84), 0.1, 0.06, 0.05); },
  // 보스의 무거운 소리(2026-12-28, 파일은 tools/build_awe_sfx.py): 쿵 · 기가 모임 · 포효 · 부서져 흩어짐
  aweBoom: () => { tone('sine', 150, 38, 0.6, 0.5); tone('triangle', 92, 44, 0.3, 0.3, 0.01); noise(0.35, 0.3, 0, { type: 'lowpass', f: 700, q: 1 }); },
  aweRise: () => { tone('sine', 60, 190, 1.4, 0.16); noise(1.3, 0.08, 0, { type: 'bandpass', f: 500, q: 1 }, 2600); },
  aweRoar: () => { tone('sawtooth', 110, 66, 1.0, 0.2, 0, { lp: 900, vib: 28, vibDepth: 14 }); noise(0.8, 0.12, 0, { type: 'bandpass', f: 700, q: 1 }); },
  aweAsh: () => { noise(1.5, 0.1, 0, { type: 'bandpass', f: 900, q: 0.8 }, 4200); for (let i = 0; i < 9; i++) tone('sine', [1568, 1976, 2349, 2637, 3136][i % 5], null, 0.12, 0.05, 0.12 + i * 0.13); },
  stampede: () => { for (let i = 0; i < 5; i++) { tone('sine', 280 + i * 40, 520 + i * 60, 0.1, 0.18, i * 0.08); noise(0.05, 0.08, i * 0.08, { type: 'bandpass', f: 1800 }); } },
  howl: () => tone('sine', 520, 980, 0.8, 0.16, 0, { glide: 0.4, vib: 5, vibDepth: 18, attack: 0.12 }),
  tongue: () => tone('sine', 300, 1300, 0.14, 0.2),
  charm: () => [88, 91, 95].forEach((n, i) => tone('sine', N(n), N(n), 0.2, 0.08, i * 0.05)),
  hold: () => { tone('triangle', 1300, 1000, 0.05, 0.12); tone('triangle', 1600, 1300, 0.05, 0.08, 0.06); },   // 톡톡(나무 막대)
  stance: () => { tone('sine', 500, 1000, 0.3, 0.13); tone('triangle', 1000, 1000, 0.3, 0.05, 0.1, { vib: 8 }); },
  crow: () => { tone('triangle', 900, 1500, 0.1, 0.11); tone('triangle', 1300, 1800, 0.18, 0.09, 0.1, { vib: 12, vibDepth: 40 }); },
  shield: () => { tone('sine', 1200, 1200, 0.45, 0.1, 0, { vib: 9, vibDepth: 20 }); tone('sine', 1800, 1800, 0.4, 0.05); },
  shatter: () => { noise(0.4, 0.25, 0, { type: 'highpass', f: 4000 }, 9000); [96, 100, 103].forEach((n, i) => tone('sine', N(n), N(n), 0.25, 0.06, i * 0.03)); },
  // 보스가 졸개를 부름: 마법 휘리릭(무섭지 않게)
  bossSummon: () => { tone('sine', 500, 1300, 0.35, 0.1, 0, { vib: 10, vibDepth: 40 }); [84, 88].forEach((n, i) => tone('triangle', N(n), N(n), 0.15, 0.06, 0.2 + i * 0.08)); },
  // 교전 시작: 밝은 나팔 셋
  wave: () => [[72, 0], [76, 0.14], [79, 0.28]].forEach(([n, t]) => tone('square', N(n), N(n), 0.18, 0.06, t, { lp: 3200, attack: 0.02 })),
  // 보스 등장: 웅장하지만 밝은 장조 팡파르
  boss: () => { [[60, 0], [64, 0.18], [67, 0.36], [72, 0.6]].forEach(([n, t]) => { tone('square', N(n), N(n), 0.32, 0.07, t, { lp: 2600, attack: 0.02 }); tone('triangle', N(n - 12), N(n - 12), 0.34, 0.08, t); }); tone('sine', N(84), N(84), 0.8, 0.05, 0.6, { vib: 5, vibDepth: 6 }); },
  leak: () => { tone('sine', 880, 660, 0.12, 0.12); tone('sine', 660, 520, 0.18, 0.1, 0.12); },   // 앗(살짝)
  down: () => { tone('triangle', N(79), N(74), 0.16, 0.1); tone('sine', N(86), N(86), 0.12, 0.04, 0.1); },   // 퓨~(가볍게)
  respawn: () => [67, 72, 79].forEach((n, i) => tone('triangle', N(n), N(n), 0.12, 0.1, i * 0.06)),
  dodge: () => { noise(0.12, 0.15, 0, { type: 'bandpass', f: 1200, q: 2 }, 5000); tone('sine', 1200, 2000, 0.08, 0.05, 0.03); },
  heal: () => tone('sine', N(84), N(88), 0.3, 0.06, 0, { vib: 6 }),
  bond: () => { tone('sine', N(81), N(81), 0.15, 0.12); tone('sine', N(85), N(85), 0.25, 0.12, 0.12); },
  clang: () => { tone('triangle', 1760, 1760, 0.12, 0.08); tone('sine', 2640, 2640, 0.2, 0.05, 0.01, { vib: 14, vibDepth: 30 }); noise(0.05, 0.12, 0, { type: 'highpass', f: 6000 }); },
  clash: () => { noise(0.08, 0.15, 0, { type: 'highpass', f: 5000 }); tone('triangle', 1200, 1600, 0.08, 0.08); },
  hundred: () => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone('triangle', N(n + 5), N(n + 5), 0.25, 0.1, i * 0.06)),
  clear: () => [[72, 0], [72, 0.15], [72, 0.3], [76, 0.45], [79, 0.7], [76, 0.9], [79, 1.05], [84, 1.25]].forEach(([n, t]) => { tone('square', N(n), N(n), 0.2, 0.07, t, { lp: 3000 }); tone('triangle', N(n - 12), N(n - 12), 0.22, 0.08, t); }),
  // 졌을 때: 슬프지 않게 '아이고~' 정도(부드러운 삼각파, 끝은 장조로 다독임)
  lose: () => { [[76, 0], [72, 0.22], [69, 0.44]].forEach(([n, t]) => tone('triangle', N(n), N(n), 0.3, 0.09, t)); tone('sine', N(72), N(72), 0.6, 0.06, 0.72, { vib: 5, vibDepth: 5 }); tone('sine', N(76), N(76), 0.6, 0.05, 0.72); },
  skill: () => SOUNDS.magic(),
  bait: () => { tone('sine', 700, 1000, 0.1, 0.12); tone('sine', 1000, 1400, 0.1, 0.1, 0.08); },
  // New names (plinkfx drafts). Synth aliases so a missing file never goes silent.
  hurt: () => SOUNDS.hit(),
  meteor: () => SOUNDS.bigKill(),
  chain: () => SOUNDS.bolt(),
  wall: () => SOUNDS.skill(),
  drum: () => SOUNDS.skill(),
  guard: () => SOUNDS.evolve(),
  hourglass: () => SOUNDS.skill(),
  snare: () => SOUNDS.magic(),
  gust: () => SOUNDS.skill(),
  spirit1: () => SOUNDS.spirit(),
  spirit2: () => SOUNDS.spirit(),
  spirit3: () => SOUNDS.spirit(),
  spirit4: () => SOUNDS.spirit(),
  spirit5: () => SOUNDS.spirit(),
  kingSlime: () => SOUNDS.weak(),
  slimeSplit: () => SOUNDS.weak(),
  slimeReform: () => SOUNDS.evolve(),
  swallow: () => SOUNDS.hit(),
  slimeCopy: () => SOUNDS.evolve(),
  slimeGone: () => SOUNDS.down(),
  crown: () => SOUNDS.note(),
  companion: () => SOUNDS.summon(),
  menuOpen: () => SOUNDS.click(),
  menuClose: () => SOUNDS.click(),
  // 재질 겉소리(2026-12-02 손맛 2단계): 맞는 소리 위에 살짝 얹음 — 뼈 딱 · 돌 쿵 · 넋 샤랑 · 말랑 뽀용 · 쇠 챙(밝게)
  matBone: () => { tone('triangle', jit(1500), jit(1150), 0.045, 0.1); noise(0.03, 0.08, 0, { type: 'highpass', f: 5000 }); tone('triangle', jit(1900), jit(1500), 0.04, 0.06, 0.05); },
  matStone: () => { tone('triangle', jit(330), jit(210), 0.12, 0.16); noise(0.1, 0.12, 0, { type: 'bandpass', f: 700, q: 1.2 }); },
  matGhost: () => { tone('sine', jit(1100), jit(1700), 0.14, 0.07, 0, { vib: 14, vibDepth: 30 }); noise(0.12, 0.05, 0, { type: 'highpass', f: 6500 }); },
  matSoft: () => tone('sine', jit(420), jit(260), 0.12, 0.14, 0, { vib: 16, vibDepth: 35 }),
  matMetal: () => { tone('triangle', N(93), N(93), 0.14, 0.07); tone('sine', N(100), N(100), 0.1, 0.04, 0.01); noise(0.04, 0.06, 0, { type: 'highpass', f: 7000 }); },
  // 동물 울음(2026-12-02): 파일(voice/voice_<종>)이 없을 때만 쓰는 대신 소리
  voice_tiger: () => SOUNDS.roar(),
  voice_tiger_appear: () => SOUNDS.roar(),
  voice_tiger_attack: () => SOUNDS.roar(),
  voice_bear: () => SOUNDS.roar(),
  voice_bear_appear: () => SOUNDS.roar(),
  voice_bear_attack: () => SOUNDS.roar(),
  voice_fox: () => SOUNDS.note(),
  voice_fox_appear: () => SOUNDS.note(),
  voice_fox_attack: () => SOUNDS.note(),
  voice_snake: () => SOUNDS.note(),
  voice_snake_appear: () => SOUNDS.note(),
  voice_snake_attack: () => SOUNDS.note(),
  voice_rabbit: () => SOUNDS.note(),
  voice_rabbit_appear: () => SOUNDS.note(),
  voice_rabbit_attack: () => SOUNDS.note(),
  voice_rooster: () => SOUNDS.note(),
  voice_rooster_appear: () => SOUNDS.note(),
  voice_rooster_attack: () => SOUNDS.note(),
  voice_crow: () => SOUNDS.note(),
  voice_crow_appear: () => SOUNDS.note(),
  voice_crow_attack: () => SOUNDS.note(),
  voice_bison: () => SOUNDS.roar(),
  voice_bison_appear: () => SOUNDS.roar(),
  voice_bison_attack: () => SOUNDS.roar(),
  voice_wolf: () => SOUNDS.roar(),
  voice_wolf_appear: () => SOUNDS.roar(),
  voice_wolf_attack: () => SOUNDS.roar(),
  voice_eagle: () => SOUNDS.note(),
  voice_eagle_appear: () => SOUNDS.note(),
  voice_eagle_attack: () => SOUNDS.note(),
  voice_bighorn: () => SOUNDS.roar(),
  voice_bighorn_appear: () => SOUNDS.roar(),
  voice_bighorn_attack: () => SOUNDS.roar(),
  voice_frog: () => SOUNDS.note(),
  voice_frog_appear: () => SOUNDS.note(),
  voice_frog_attack: () => SOUNDS.note(),
  voice_grasshopper: () => SOUNDS.note(),
  voice_grasshopper_appear: () => SOUNDS.note(),
  voice_grasshopper_attack: () => SOUNDS.note(),
  voice_ant: () => SOUNDS.note(),
  voice_ant_appear: () => SOUNDS.note(),
  voice_ant_attack: () => SOUNDS.note(),
  voice_dog: () => SOUNDS.roar(),
  voice_dog_appear: () => SOUNDS.roar(),
  voice_dog_attack: () => SOUNDS.roar(),
  voice_monkey: () => SOUNDS.note(),
  voice_monkey_appear: () => SOUNDS.note(),
  voice_monkey_attack: () => SOUNDS.note(),
  done: () => SOUNDS.coin(),
  train: () => SOUNDS.evolve(),
  page: () => SOUNDS.click(),
};

/**
 * Play a named sound. File roles: at most 3 starts within 0.3 s, optional `db` volume offset, pitch jitter in playBuffer.
 * Battle synths (SYNTH_ONLY): old MIN_GAP only, no overlap cap, no pitch jitter, `db` ignored (exact old sound).
 */
export function sfx(name, db = 0) {
  if (muted || !SOUNDS[name]) {
    if (typeof window !== 'undefined' && window.__sfxLog) window.__sfxLog.push({ name, skipped: muted ? 'mute' : 'unknown' });
    return;
  }
  const c = ensure();
  const now = c ? c.currentTime : _testNow;
  if (now - (last[name] ?? -9) < minGapFor(name)) return;
  pruneActive(now);
  const ex = isSfxCapException(name);
  if (!ex && activePlays.filter((a) => !a.ex && a.end > now).length >= SFX_CONCURRENT_MAX) return;
  if (!c) {
    // Node / no AudioContext: record the call so tests and the count tool can see it.
    const dur = typeof name === 'string' && name.endsWith('_appear') ? 2.0 : 0.4;
    last[name] = now;
    activePlays.push({ end: now + dur, ex });
    if (isSfxDuckTrigger(name)) scheduleDuck(dur);
    SFX_PLAYS.push(name);
    return;
  }
  if (c.state !== 'running') return;   // browser audio still locked — do not count as a play
  loadAll();
  const p = pickBuffer(name);
  // File plays (including frequent battle roles) share the overlap cap so many hits do not pile up.
  // Synth fallback for SYNTH_ONLY keeps the old MIN_GAP-only path (#97).
  if (p || !SYNTH_ONLY.has(name)) {
    const r = (recent[name] ??= []).filter((t) => now - t < OVERLAP_WINDOW);
    recent[name] = r;
    if (r.length >= OVERLAP_MAX) return;
    r.push(now);
  }
  last[name] = now;
  const dur = (p && p.b && p.b.duration) ? p.b.duration : (typeof name === 'string' && name.endsWith('_appear') ? 2.0 : 0.4);
  activePlays.push({ end: now + dur, ex });
  SFX_PLAYS.push(name);
  if (isSfxDuckTrigger(name)) scheduleDuck(dur);
  const dd = dbg(); if (dd) ((dd.__t ??= {})[name] ??= []).push(+now.toFixed(3));
  if (typeof window !== 'undefined' && window.__sfxLog) window.__sfxLog.push({ name, file: !!(p && p.file), fileName: p?.file });
  const callDb = (typeof db === 'number' && isFinite(db) ? db : 0);
  const fileDb = (p && typeof p.db === 'number' ? p.db : 0);
  const lvl = SYNTH_ONLY.has(name) && !p ? 0 : (callDb + fileDb);
  const dest = isSfxDuckTrigger(name) ? (sfxVol || master) : (sfxDuck || master);
  try {
    if (p) { playBuffer(p.b, lvl, dest); if (dd) { (dd[name] ??= { file: 0, synth: 0, files: {} }).file++; dd[name].files[p.file] = (dd[name].files[p.file] ?? 0) + 1; } return; }
    const prev = bus;
    if (lvl) { bus = ctx.createGain(); bus.gain.value = Math.pow(10, lvl / 20); bus.connect(dest); }
    else bus = dest;
    try { SOUNDS[name](); } finally { bus = prev; }
    if (dd) (dd[name] ??= { file: 0, synth: 0, files: {} }).synth++;
  } catch { /* ignore audio errors */ }
}

/** 보스 대사 목소리(2026-12-04): 파일만 재생(음높이 흔들기·대신 소리 없음), 앞 대사가 남아 있으면 끊고 새로. 파일이 아직 없으면 false */
let voSrc = null;
export function voiceLine(name, db = 0) {
  if (muted) return false;
  const c = ensure();
  if (!c) { SFX_PLAYS.push(name); return false; }
  if (c.state !== 'running') return false;
  loadAll();
  const p = pickBuffer(name);
  if (!p) return false;
  try {
    try { voSrc?.stop(); } catch { /* 이미 끝남 */ }
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = p.b; g.gain.value = Math.pow(10, ((p.db ?? 0) + db) / 20);
    src.connect(g); g.connect(sfxVol || master); src.start(ctx.currentTime);
    voSrc = src; src.onended = () => { if (voSrc === src) voSrc = null; };
    scheduleDuck(p.b.duration);      // 말하는 동안 다른 효과음과 배경음악을 줄임(낮고 거친 목소리가 포효와 타격 소리에 묻히지 않게)
    SFX_PLAYS.push(name);
    if (typeof window !== 'undefined' && window.__sfxLog) window.__sfxLog.push({ name, file: true, fileName: p.file });
    return true;
  } catch { return false; }
}

/**
 * 도감 전용 재생: 효과음 끄기를 따르고, 앞 소리를 끊은 뒤 하나만 낸다(voiceLine).
 * 합성음으로 대신하지 않는다. 이름이 없거나 파일이 아직/없으면 false 로 조용히 넘어간다.
 * 첫 터치 전 잠금이면 잠금을 풀고, 파일이 곧 도착하면 한 번 더 시도한다.
 */
export function playCodexSfx(name) {
  if (!name) return false;
  try {
    unlockAudio();
    if (muted) return false;
    const c = ensure();
    if (!c) { SFX_PLAYS.push(name); return false; }   // Node 시험: 호출만 기록
    const go = () => { if (!muted) voiceLine(name); };
    if (c.state === 'suspended') {
      c.resume()?.then?.(() => tryCodexPlay(name, go)).catch?.(() => {});
      return false;
    }
    return tryCodexPlay(name, go);
  } catch { return false; }
}

function tryCodexPlay(name, go) {
  loadAll();
  if (pickBuffer(name)) { go(); return true; }
  const d = SFX_MAP[name] || SOUND_FILES[name];
  if (!d?.files?.length) return false;   // 매핑 없음 → 조용히
  const t0 = ctx.currentTime;
  const tick = () => {
    if (muted) return;
    if (pickBuffer(name)) { go(); return; }
    if (ctx.currentTime - t0 > 2) return;
    setTimeout(tick, 50);
  };
  setTimeout(tick, 30);
  return false;
}

/** 곧 쓸 소리 파일을 미리 받아 둠(첫 울음이 대신 소리로 나지 않게). 소리를 내지는 않음 */
export function warmSfx(names) {
  try { if (!ensure()) return; loadAll(); for (const n of names ?? []) { const m = SFX_MAP[n]; if (m) for (const f of m.files) loadQ.want(f, true); } } catch { /* 못 받아도 대신 소리 */ }
}

/** Play the spirit-grade birth sound (1 반딧불 … 5 은하수). Unknown/missing grade uses the generic spirit synth/file. */
export function sfxSpirit(grade) {
  const g = Math.round(+grade);
  if (g >= 1 && g <= 5) return sfx('spirit' + g);
  return sfx('spirit');
}

export const SOUND_NAMES = Object.keys(SOUNDS);
