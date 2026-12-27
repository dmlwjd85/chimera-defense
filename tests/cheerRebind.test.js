// 2026-12-04 검수: 같은 접속에서 둘째 판부터 응원 막대·표적 찍기가 안 먹던 문제(장면 객체를 다시 쓰는데 cheerBound가 안 꺼짐).
// Phaser 장면은 node에서 못 띄우므로, 실제 소스의 create() 비우기 줄과 bindCheer()를 꺼내 가짜 장면에서 '두 번 시작'해 봄.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';

const SRC = readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
const method = (name) => {
  const i = SRC.indexOf(`  ${name}() {`); assert.ok(i >= 0, name);
  let d = 0, j = SRC.indexOf('{', i);
  for (let k = j; k < SRC.length; k++) { if (SRC[k] === '{') d++; else if (SRC[k] === '}' && --d === 0) return SRC.slice(j + 1, k); }
  throw new Error(name);
};
const createSrc = SRC.slice(SRC.indexOf('  create(d) {'), SRC.indexOf('  // ---------- 배경'));
const resetLine = createSrc.split('\n').find((l) => l.includes('cheerBound: false'));
const bindCheer = new Function(method('bindCheer'));
const reset = new Function(resetLine);

/** 가짜 장면: Phaser처럼 장면 객체는 그대로, 장면이 끝나면 입력 처리기가 모두 지워짐 */
function fakeScene() {
  const sc = { input: new EventEmitter(), state: null };
  sc.start = () => { reset.call(sc); sc.input.on('pointerdown', () => {}); bindCheer.call(sc); };   // create(): 비우기 → unlockAudio → begin()의 bindCheer
  sc.shutdown = () => sc.input.removeAllListeners();
  return sc;
}

test('create()에 응원·표적 장치 비우기 줄이 있음', () => {
  assert.ok(resetLine, 'cheerBound: false 줄');
  for (const k of ['cheerFn: null', 'clashG: null', 'clashTexts: new Map()', 'clashFinger: null', 'cheerNowT: null', 'spotShade: null', 'tickOn: false', 'lessonHold: false']) assert.ok(resetLine.includes(k), k);
});

test('장면을 두 번 시작해도 둘째 판에 응원 처리기가 붙음', () => {
  const sc = fakeScene();
  sc.start(); assert.equal(sc.input.listenerCount('pointerdown'), 2);
  sc.shutdown(); assert.equal(sc.input.listenerCount('pointerdown'), 0);
  sc.start(); assert.equal(sc.input.listenerCount('pointerdown'), 2, '둘째 판: unlockAudio + 응원');
  assert.ok(sc.input.listeners('pointerdown').includes(sc.cheerFn));
  sc.shutdown(); sc.start(); assert.equal(sc.input.listenerCount('pointerdown'), 2, '셋째 판');
});

test('한 판 안에서 bindCheer를 여러 번 불러도 처리기는 하나(무제한·덱 대결 경로)', () => {
  const sc = fakeScene(); sc.start();
  bindCheer.call(sc); bindCheer.call(sc);
  assert.equal(sc.input.listeners('pointerdown').filter((f) => f === sc.cheerFn).length, 1);
  assert.equal(sc.input.listenerCount('pointerdown'), 2);
});

test('지난 판의 지워진 막대 판(clashG)을 들고 오지 않음', () => {
  const sc = fakeScene(); sc.start(); sc.clashG = { destroyed: true }; sc.clashTexts.set(1, { old: true });
  sc.shutdown(); sc.start();
  assert.equal(sc.clashG, null); assert.equal(sc.clashTexts.size, 0);
});

test('덱 대결은 표적 단추 대신 함성·표적 소진 안내(실제 횟수)', () => {
  assert.ok(SRC.includes('덱 대결에서는 표적을 못 써요'));
  assert.ok(SRC.includes('표적은 교전마다 ${gcfg(this.D).command?.uses ?? 2}번이에요'));
  assert.ok(SRC.includes('this.cmdBtn.setVisible(show && !s.duel && !s.hanta)'));   // 2026-12-25: 덱 대결은 그 자리에 📣 함성 단추
});
