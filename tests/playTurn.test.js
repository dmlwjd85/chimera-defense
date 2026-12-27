// 비춤 놀이터의 별 하나 = 열린 스테이지 한 번 도전(2026-12-28). 앱과 다른 주소에서는 아무 일도 없어야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { turnUsed, leaveCosts, turnEnd, turnStart } from '../src/logic/playTurn.js';

const code = readFileSync(new URL('../public/bichum-trial.js', import.meta.url), 'utf8');

/** 게임 쪽 틀만 떼어 돌림: 부모 창(비춤 놀이터)으로 보낸 글을 모음 */
function open(hostname) {
  const win = new EventTarget(), sent = [], style = { removeProperty() {} };
  const parent = { postMessage: (m, to) => sent.push({ ...m, to }) };
  Object.assign(win, { parent, top: parent, location: { hostname }, crypto: globalThis.crypto, URL, Event, Map, Set, Object, JSON, Promise, queueMicrotask, setTimeout, clearTimeout, console });
  win.document = Object.assign(new EventTarget(), { documentElement: { style }, hidden: false });
  win.window = win; win.globalThis = win;
  for (const k of ['addEventListener', 'dispatchEvent']) win[k] = win[k].bind(win);
  vm.runInNewContext(code, win);
  const enter = (extra = {}) => {
    const e = new Event('message');
    Object.assign(e, { source: parent, origin: 'https://bichum.net', data: { type: 'bichum:enter', game: 'chimera', play: '', channel: sent[0].channel, keys: ['chimera-defense-save-v1'], slots: {}, ...extra } });
    win.dispatchEvent(e);
  };
  return { win, sent, enter, types: () => sent.map((m) => m.type) };
}

test('첫 교전을 마치기 전에 나오면 도전으로 치지 않는다', () => {
  assert.equal(turnUsed({ enc: 0, wins: 0 }), false);
  assert.equal(turnUsed({ enc: 1, wins: 0 }), true);
  assert.equal(turnUsed({ enc: 6, wins: 5 }), true);
  assert.equal(turnUsed(null), false);
});

test('나갈 때 별 이야기는 놀이터에서 별로 놀 때만 한다', () => {
  assert.equal(leaveCosts({ enc: 3 }, { bichumStars: true }), true);
  assert.equal(leaveCosts({ enc: 0 }, { bichumStars: true }), false);
  assert.equal(leaveCosts({ enc: 3 }, { bichumStars: false }), false);   // 비회원·마스터
  assert.equal(leaveCosts({ enc: 3 }, {}), false);                      // 앱
});

test('도전이 끝나면 정산한 기록과 함께 한 번 알리고, 새 도전 앞에서 바뀐 기록부터 보낸다', async () => {
  const g = open('dmlwjd85.github.io');
  g.enter({ stars: true });
  assert.equal(g.win.bichumStars, true);
  const key = 'chimera-defense-save-v1';
  g.win.dispatchEvent(new Event('bichum:finish'));
  g.win.localStorage.setItem(key, 'after-reward');   // 끝났다고 알린 바로 뒤에 보상을 적음
  await null; await null;
  const end = g.sent.at(-1);
  assert.equal(end.type, 'bichum:finish');
  assert.equal(end.rest, true);
  assert.equal(end.slots[key], 'after-reward');
  g.win.localStorage.setItem(key, 'after-upgrade');   // 결과 화면에서 강화
  g.win.dispatchEvent(new Event('bichum:next'));
  assert.deepEqual(g.types().slice(-2), ['bichum:save', 'bichum:next']);
  assert.equal(g.sent.at(-2).slots[key], 'after-upgrade');
  assert.equal(g.types().filter((t) => t === 'bichum:finish').length, 1);
});

test('앱과 다른 주소에서는 신호를 보내도 듣는 곳이 없다', async () => {
  const app = open('localhost');
  app.win.dispatchEvent(new Event('bichum:finish'));
  app.win.dispatchEvent(new Event('bichum:next'));
  await null;
  assert.deepEqual(app.sent, []);
  assert.equal(app.win.bichumStars, undefined);
  assert.doesNotThrow(() => { turnEnd(); turnStart(); });
});
