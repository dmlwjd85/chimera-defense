// 배경음악(2026-12-04): 곡 표·파일·장면별 곡 고르기·'지금 곡만 풀기'(#135 방식)·소리 끄기 따르기·음악만 끄기
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  applyBgmConfig, BGM_TRACKS, BGM_CFG, BGM_CACHE_MAX, stageTrack, musicForScene, playBgm, stopBgm, bgmFight, sync,
  currentBgm, wantedBgm, bgmIO, bgmStats, setMusicMuted, isMusicMuted, _resetBgmForTest,
} from '../src/scenes/bgm.js';
import { setMuted } from '../src/scenes/sfx.js';

const J = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const map = J('public/data/bgm.json');
const cfg = J('public/data/config.json');
const stages = J('public/data/stages.json');
const tick = (ms = 8) => new Promise((r) => setTimeout(r, ms));

function fakeAudio() {
  const sources = [], gains = [];
  const mkGain = () => { const g = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} }, connect() {}, disconnect() {} }; gains.push(g); return g; };
  const ctx = {
    currentTime: 0, state: 'running', createGain: mkGain,
    createBufferSource() { const s = { buffer: null, loop: false, loopStart: 0, loopEnd: 0, started: false, stopped: false, connect() {}, disconnect() {}, start() { this.started = true; }, stop() { this.stopped = true; } }; sources.push(s); return s; },
    decodeAudioData(raw, res) { res({ duration: 40, raw }); },
  };
  return { audio: { ctx, master: { gain: { value: 0.5 } } }, sources, gains };
}
function setup() {
  _resetBgmForTest();
  setMuted(false);
  applyBgmConfig(map, cfg.bgm);
  const fa = fakeAudio();
  const urls = [];
  bgmIO.getAudio = () => fa.audio;
  bgmIO.fetchBuf = async (u) => { urls.push(u); return { url: u }; };
  return { fa, urls };
}

test('bgm: 곡 표 — 제목·보스·스테이지 12곡이 모두 있고 OGG 파일이 실제로 있음', () => {
  const need = ['title', 'boss', ...stages.map((s) => s.id)];
  for (const n of need) {
    const t = map.tracks[n];
    assert.ok(t, `곡 표에 ${n} 없음`);
    const p = new URL(`../public/assets/bgm/${t.file}.ogg`, import.meta.url);
    assert.ok(existsSync(p), `${t.file}.ogg 없음`);
    const buf = readFileSync(p);
    assert.equal(buf.subarray(0, 4).toString('latin1'), 'OggS', `${t.file}.ogg 가 OGG 아님`);
    assert.ok(buf.length > 200_000 && buf.length < 1_200_000, `${t.file}.ogg 용량 ${buf.length}`);
    assert.ok(t.seconds >= 85 && t.seconds <= 130, `${n} 길이 ${t.seconds}초는 85~130초 밖`);
    assert.ok(t.ko && t.src, `${n} 곡 이름·원곡 표시 없음`);
  }
  const total = need.reduce((a, n) => a + statSync(new URL(`../public/assets/bgm/${map.tracks[n].file}.ogg`, import.meta.url)).size, 0);
  assert.ok(total < 15_000_000, `곡 전체 용량 ${total}`);
});

test('bgm: 스테이지마다 자기 곡, 덱 대결 무대(arena)는 보스 곡, 모르는 스테이지는 제목 곡', () => {
  applyBgmConfig(map, cfg.bgm);
  for (const s of stages) assert.equal(stageTrack(s.id), s.id);
  assert.equal(stageTrack('arena'), 'boss');
  assert.equal(stageTrack('없는-곳'), 'title');
});

test('bgm: 음량은 효과음보다 작은 값이고 config 에 있음', () => {
  assert.ok(cfg.bgm && cfg.bgm.volume > 0 && cfg.bgm.volume <= 0.6, 'config.bgm.volume');
  applyBgmConfig(map, { volume: 9, fadeMs: -5 });
  assert.equal(BGM_CFG.volume, 1);
  assert.equal(BGM_CFG.fadeMs, 0);
  applyBgmConfig(map, null);
  assert.equal(BGM_CFG.volume, 0.4);
});

test('bgm: 장면별로 고르는 곡', () => {
  applyBgmConfig(map, cfg.bgm);
  for (const k of ['Title', 'StageSelect', 'Codex', 'Unlock', 'Talent', 'Deck', 'Duel']) assert.equal(musicForScene(k, {}).track, 'title', k);
  assert.equal(musicForScene('Garden', {}), null);   // 무릉도원은 테마 곡을 장면이 직접 틂
  assert.equal(musicForScene('Gauntlet', { stageId: 'stage-5' }).track, 'stage-5');
  assert.equal(musicForScene('Gauntlet', {}).track, 'forest-1');
  assert.equal(musicForScene('Gauntlet', { endless: true }).track, 'forest-1');
  assert.equal(musicForScene('Gauntlet', { daily: { stageId: 'stage-9' } }).track, 'stage-9');
  assert.equal(musicForScene('Gauntlet', { resume: { enc: 1, plan: [{ stageId: 'stage-2' }, { stageId: 'stage-7' }] } }).track, 'stage-7');
  assert.equal(musicForScene('Gauntlet', { duel: { code: 'x' } }).track, 'boss');
  assert.equal(musicForScene('Battle', { stageId: 'forest-3' }).track, 'forest-3');
  const r = musicForScene('Result', {});
  assert.equal(r.track, 'title'); assert.ok(r.delayMs >= 1000, '결과 화면은 승패 소리가 들리게 늦춰서');
  assert.equal(musicForScene('Story', {}).onlyIfSilent, true);
  assert.equal(musicForScene('Boot', {}), null);
  assert.equal(musicForScene('HomeOverlay', {}), null);
});

test('bgm: 첫 터치 전엔 아무것도 안 내려받고, 터치 뒤 지금 곡 하나만 풀어 반복(loop) 재생', async () => {
  const { fa, urls } = setup();
  const real = bgmIO.getAudio;
  bgmIO.getAudio = () => null;
  playBgm('forest-1');
  await tick();
  assert.deepEqual(urls, [], '소리 켜기 전에 내려받음');
  assert.equal(wantedBgm(), 'forest-1');
  bgmIO.getAudio = real;
  for (let i = 0; i < 6; i++) sync();   // 단추를 연달아 눌러도(unlockAudio 가 매번 부름) 다시 내려받지 않음
  await tick();
  assert.deepEqual(urls, ['assets/bgm/forest-1.ogg']);
  assert.equal(currentBgm(), 'forest-1');
  const live = fa.sources.filter((s) => s.started && !s.stopped);
  assert.equal(live.length, 1);
  assert.equal(live[0].loop, true);
  assert.equal(live[0].loopStart, 0);
  assert.equal(live[0].loopEnd, 40);
});

test('bgm: 곡을 바꿔도 풀어 둔 곡은 최대 2개, 이전 곡은 멈춤(한꺼번에 풀지 않음, #135)', async () => {
  const { fa, urls } = setup();
  playBgm('title'); await tick();
  playBgm('forest-1'); await tick();
  playBgm('boss'); await tick();
  playBgm('stage-12'); await tick();
  assert.deepEqual(bgmStats.fetched, ['title', 'forest-1', 'boss', 'stage-12']);
  assert.ok(bgmStats.decoded <= 4);
  assert.equal(currentBgm(), 'stage-12');
  assert.equal(fa.sources.filter((s) => s.started && !s.stopped).length, 1, '동시에 두 곡이 계속 울림');
  assert.equal(BGM_CACHE_MAX, 2);
  playBgm('stage-12'); await tick();
  assert.equal(urls.length, 4, '같은 곡을 또 부르면 다시 안 내려받음');
});

test('bgm: 전투 중 보스 교전이면 보스 곡, 아니면 스테이지 곡', async () => {
  const { urls } = setup();
  bgmFight(false, 'stage-4'); await tick();
  assert.equal(currentBgm(), 'stage-4');
  bgmFight(true, 'stage-4'); await tick();
  assert.equal(currentBgm(), 'boss');
  bgmFight(false, 'stage-4'); await tick();
  assert.equal(currentBgm(), 'stage-4');
  assert.ok(urls.length >= 2);
});

test('bgm: 소리 끄기(🔇)를 따르고 다시 켜면 이어서 틀며, 음악만 끄는 값도 먹힘', async () => {
  const { fa } = setup();
  playBgm('forest-2'); await tick();
  assert.equal(currentBgm(), 'forest-2');
  setMuted(true); await tick();
  assert.equal(currentBgm(), null, '소리를 껐는데 음악이 계속 남음');
  assert.ok(fa.sources.every((s) => s.stopped || !s.started));
  setMuted(false); await tick();
  assert.equal(currentBgm(), 'forest-2');
  setMusicMuted(true); await tick();
  assert.equal(isMusicMuted(), true);
  assert.equal(currentBgm(), null);
  setMusicMuted(false); await tick();
  assert.equal(currentBgm(), 'forest-2');
  stopBgm(10); await tick();
  assert.equal(currentBgm(), null);
});

test('bgm: 늦춰 틀기(결과 화면)는 기다린 뒤에 시작하고, 그 사이 단추를 눌러도 건너뛰지 않음', async () => {
  setup();
  playBgm('title', { delayMs: 60 });
  await tick(10);
  sync();   // 단추 터치가 부르는 동기화
  await tick(10);
  assert.equal(currentBgm(), null, '기다리는 중에 시작해 버림');
  await tick(90);
  assert.equal(currentBgm(), 'title');
});

test('bgm: 불러오기가 실패해도 오류 없이 조용히(게임은 계속)', async () => {
  const { fa } = setup();
  bgmIO.fetchBuf = async () => { throw new Error('network'); };
  assert.doesNotThrow(() => playBgm('forest-1'));
  await tick();
  assert.equal(currentBgm(), null);
  assert.equal(fa.sources.length, 0);
});

test('bgm: 서비스 워커 미리 받기 목록에서 bgm 폴더를 뺌(설치 때 3MB를 더 받지 않게)', () => {
  const src = readFileSync(new URL('../tools/sw-precache.mjs', import.meta.url), 'utf8');
  assert.match(src, /assets\/bgm\//);
});

test('bgm: 출처 장부(docs/에셋_출처.md)에 곡마다 파일·쓰는 곳·제미나이 출처가 적혀 있음', () => {
  const doc = readFileSync(new URL('../docs/에셋_출처.md', import.meta.url), 'utf8');
  assert.match(doc, /배경음악/);
  for (const [name, t] of Object.entries(map.tracks)) assert.ok(doc.includes(t.file) && doc.includes(t.ko), `장부에 ${name} 없음`);
});

test('bgm: 음악만 끈 동안에는 곡을 내려받지 않고, 다시 켜면 그 장면 곡이 페이드인', async () => {
  const prev = globalThis.localStorage;
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  try {
    const { urls } = setup();
    setMusicMuted(true);
    assert.equal(isMusicMuted(), true);
    assert.equal(store['chimera-music-mute'], '1');
    playBgm('forest-1'); await tick();
    assert.deepEqual(urls, [], '음악을 껐는데 곡을 내려받음');
    assert.equal(wantedBgm(), 'forest-1');
    assert.equal(currentBgm(), null);
    setMusicMuted(false); await tick();
    assert.equal(store['chimera-music-mute'], '0');
    assert.deepEqual(urls, ['assets/bgm/forest-1.ogg']);
    assert.equal(currentBgm(), 'forest-1');
  } finally {
    if (prev === undefined) delete globalThis.localStorage; else globalThis.localStorage = prev;
  }
});
