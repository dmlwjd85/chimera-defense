// 비춤 놀이터의 별 하나 = 열린 스테이지 한 번 도전(2026-12-28). 앱과 다른 주소에서는 아무 일도 없어야 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fullscreenState, toggleFullscreen } from '../src/logic/fullscreen.js';
import { turnUsed, leaveCosts, turnEnd, turnStart, inPlayground } from '../src/logic/playTurn.js';

const code = readFileSync(new URL('../public/bichum-trial.js', import.meta.url), 'utf8');

/** 게임 쪽 틀만 떼어 돌림: 부모 창(비춤 놀이터)으로 보낸 글을 모음 */
function open(hostname, disk = null) {
  const win = new EventTarget(), sent = [], style = { removeProperty() {} };
  const parent = { postMessage: (m, to) => sent.push({ ...m, to }) };
  Object.assign(win, { parent, top: parent, location: { hostname }, crypto: globalThis.crypto, URL, Event, Map, Set, Object, JSON, Promise, queueMicrotask, setTimeout, clearTimeout, console });
  win.document = Object.assign(new EventTarget(), { documentElement: { style }, hidden: false });
  win.window = win; win.globalThis = win;
  if (disk) win.localStorage = { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) };
  for (const k of ['addEventListener', 'dispatchEvent']) win[k] = win[k].bind(win);
  vm.runInNewContext(code, win);
  const enter = (extra = {}) => {
    const e = new Event('message');
    Object.assign(e, { source: parent, origin: 'https://bichum.net', data: { type: 'bichum:enter', game: 'chimera', play: '', channel: sent[0].channel, keys: ['chimera-defense-save-v1'], slots: {}, ...extra } });
    win.dispatchEvent(e);
  };
  return { win, sent, enter, types: () => sent.map((m) => m.type) };
}

test('놀이터에서는 게임 단추 하나로 이미 켜진 전체화면을 해제하고 바깥 창의 변경도 반영한다', async () => {
  const g = open('dmlwjd85.github.io');
  assert.equal(g.sent[0].fullscreenControl, true);
  const state = () => fullscreenState(g.win, false);
  let changes = 0;
  g.win.document.addEventListener('bichum:screenchange', () => changes++);
  g.enter({ fullscreen: true });
  assert.equal(state(), 'on');
  const exit = toggleFullscreen(g.win);
  const request = g.sent.at(-1);
  assert.equal(request.type, 'bichum:screen');
  assert.equal(request.op, 'toggle');
  assert.equal(request.to, 'https://bichum.net');
  g.enter({ type: 'bichum:screen', channel: 'other', fullscreen: false });
  assert.equal(state(), 'on');
  g.enter({ type: 'bichum:screen', fullscreen: false });
  assert.equal(await exit, true);
  assert.equal(state(), 'off');
  const denied = toggleFullscreen(g.win);
  g.enter({ type: 'bichum:screen', fullscreen: false, failed: true });
  assert.equal(await denied, false);
  assert.equal(state(), 'off');
  g.enter({ type: 'bichum:screen', fullscreen: true });
  assert.equal(state(), 'on');
  g.enter({ type: 'bichum:screen', fullscreen: false });
  assert.equal(state(), 'off');
  assert.equal(changes, 4);
});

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

test('놀이터가 기록을 맡는 동안에만 게임의 자체 로그인을 끈다', () => {
  const g = open('dmlwjd85.github.io');
  assert.equal(inPlayground(g.win), false);
  g.enter({ owned: true });
  assert.equal(inPlayground(g.win), true);
  const master = open('dmlwjd85.github.io');
  master.enter({ guest: false, stars: false, owned: false });   // 마스터 · 설치한 웹앱
  assert.equal(inPlayground(master.win), true);
  assert.equal(master.win.bichumGuestAccount, undefined);
  assert.equal(inPlayground({}), false);   // 앱
  const account = readFileSync(new URL('../src/net/account.js', import.meta.url), 'utf8');
  assert.match(account, /inPlayground\(\) \? initializeApp\(cfg, 'bichum'\)/);
  assert.match(account, /export async function resume\(\) \{\s+if \(inPlayground\(\)\) return null;/);
});

test('기록과 소리 설정은 아이 계정으로, 가벼운 화면은 이 기기에만 남는다', async () => {
  const disk = new Map([['chimera-light', '111'], ['chimera-defense-save-v1', '이 기기에 남은 다른 아이 기록']]);
  const g = open('dmlwjd85.github.io', disk);
  g.enter({ keys: ['chimera-defense-save-v1', 'chimera-mute'], slots: { 'chimera-mute': '1' } });
  const st = g.win.localStorage;
  assert.equal(st.getItem('chimera-defense-save-v1'), null);   // 새 아이는 처음부터
  assert.equal(st.getItem('chimera-mute'), '1');
  assert.equal(st.getItem('chimera-light'), '111');
  st.setItem('chimera-light', '222');
  st.setItem('chimera-mute', '0');
  st.setItem('chimera-defense-save-v1', '내 기록');
  g.win.dispatchEvent(new Event('bichum:next'));
  const saved = g.sent.findLast((m) => m.type === 'bichum:save').slots;
  assert.deepEqual({ ...saved }, { 'chimera-mute': '0', 'chimera-defense-save-v1': '내 기록' });
  assert.equal(disk.get('chimera-light'), '222');
  assert.equal(disk.get('chimera-defense-save-v1'), '이 기기에 남은 다른 아이 기록');
  st.removeItem('chimera-light');
  assert.equal(disk.has('chimera-light'), false);
});

test('계정 기록이 올 때까지 기다리고 익명 저장으로 시작하지 않는다', () => {
  const game = open('dmlwjd85.github.io');
  for (const packet of [{ channel: '' }, { channel: 'stale' }, { keys: [] }, { slots: null }]) {
    game.enter(packet);
    assert.equal(game.win.bichumOwned, undefined);
    assert.equal(game.win.document.documentElement.inert, true);
  }
  game.enter({ guest: false, owned: true, stars: false });
  assert.ok(inPlayground(game.win));
  assert.equal(game.win.document.documentElement.inert, false);
});

test('비회원의 별도 키메라 로그인은 맛보기와 분리하고 종료 신호만 보낸다', async () => {
  const game = open('dmlwjd85.github.io');
  const key = 'chimera-defense-save-v1';
  game.enter({ guest: true, owned: false, slots: { [key]: 'guest' } });
  const account = game.win.bichumGuestAccount;
  assert.ok(inPlayground(game.win));
  account.login();
  assert.equal(game.sent.at(-1).type, 'bichum:login');
  assert.equal(game.sent.at(-1).to, 'https://bichum.net');
  assert.equal(account.separate(), true);
  assert.equal(game.win.localStorage.getItem(key), null);
  game.win.localStorage.setItem(key, 'private-record');
  game.win.dispatchEvent(new Event('bichum:finish'));
  await null;
  assert.equal(game.sent.at(-1).type, 'bichum:finish');
  assert.equal(game.sent.at(-1).slots, undefined);
  assert.equal(game.sent.at(-1).separate, true);
  assert.ok(!JSON.stringify(game.sent).includes('private-record'));
});
