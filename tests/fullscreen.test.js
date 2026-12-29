// 전체화면 단추(2026-12-25): 언제 보이는지, 자리, 켜고 끄기
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fullscreenState, fullscreenOn, installedApp, canToggle, everywhere, framed, toggleFullscreen } from '../src/logic/fullscreen.js';
import { fsOverlayPos, musicOverlayPos, FS_HIDE } from '../src/logic/homeBtn.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** 브라우저 흉내: can = 전체화면을 켤 수 있는지, mode = display-mode, ua = 기기 이름 */
function win({ can = true, mode = 'browser', ua = 'Android', refuse = false, inside = false } = {}) {
  const log = [];
  const document = {
    fullscreenEnabled: can, fullscreenElement: null,
    exitFullscreen() { log.push('exit'); this.fullscreenElement = null; return Promise.resolve(); },
  };
  document.documentElement = can ? { requestFullscreen(o) { log.push(['on', o]); if (refuse) return Promise.reject(new Error('no')); document.fullscreenElement = this; return Promise.resolve(); } } : {};
  const w = { document, log, navigator: { userAgent: ua }, screen: { orientation: { lock: (o) => { log.push(o); return Promise.reject(new Error('안 되는 기기')); } } } };
  w.top = inside ? {} : w;
  // 전체화면을 켜면 브라우저가 display-mode도 fullscreen이라고 답함
  w.matchMedia = (q) => ({ matches: q.includes(document.fullscreenElement ? 'fullscreen' : mode) });
  return w;
}

test('전체화면: 웹 주소로 열면 켜기, 켜지면 끄기, 설치한 앱·스토어 앱에서는 숨김', async () => {
  const w = win();
  assert.equal(fullscreenState(w, false), 'off');
  assert.equal(await toggleFullscreen(w), true);
  assert.equal(fullscreenOn(w.document), true);
  assert.equal(fullscreenState(w, false), 'on');
  assert.equal(installedApp(w), false, '단추로 켠 전체화면을 설치한 앱으로 치면 안 됨');
  assert.deepEqual(w.log, [['on', { navigationUI: 'hide' }], 'landscape'], '켜면 가로로 고정해 봄(안 돼도 오류 없음)');
  assert.equal(await toggleFullscreen(w), true);
  assert.equal(fullscreenState(w, false), 'off');
  assert.equal(fullscreenState(win({ mode: 'standalone' }), false), 'hide');
  assert.equal(fullscreenState(win({ mode: 'fullscreen' }), false), 'hide');
  assert.equal(fullscreenState(win(), true), 'hide');
});

test('전체화면: 설치한 앱이라도 다른 사이트 안이면 단추를 보임(위에 ✕·주소 줄이 생겨 화면이 작아짐)', async () => {
  for (const mode of ['standalone', 'fullscreen', 'minimal-ui', 'browser']) {
    const w = win({ mode, inside: true });
    assert.equal(fullscreenState(w, false), 'off', mode);
    await toggleFullscreen(w); assert.equal(fullscreenState(w, false), 'on', mode);
    assert.equal(fullscreenState(win({ mode, inside: true, can: false }), false), 'other', mode + ' 켤 수 없어도 숨기지 않음');
  }
  assert.ok(framed({ get top() { throw new Error('다른 사이트'); } }), '바깥을 못 보면 안에 들어 있는 것');
  assert.ok(!framed(win()) && framed(win({ inside: true })));
  assert.ok(everywhere('on') && everywhere('off') && everywhere('other') && !everywhere('iphone') && !everywhere('hide'));
});

test('전체화면: 켤 수 없는 브라우저는 안내만(아이폰은 홈 화면에 추가), 거절되면 false', async () => {
  assert.equal(fullscreenState(win({ can: false, ua: 'iPhone; CPU iPhone OS 18_0' }), false), 'iphone');
  assert.equal(fullscreenState(win({ can: false }), false), 'other');
  assert.ok(!canToggle('iphone') && !canToggle('other') && !canToggle('hide') && canToggle('on') && canToggle('off'));
  assert.equal(await toggleFullscreen(win({ refuse: true })), false);
  const T = JSON.parse(read('public/data/text.json'));
  assert.match(T['fs.helpIphone'], /홈 화면에 추가/);
  assert.equal(T['fs.on'], '전체화면');
  assert.equal(T['fs.off'], '전체화면 해제');
  for (const k of ['fs.helpTitle', 'fs.helpOther', 'fs.helpOk']) assert.ok(T[k], k);
});

test('게임 안에서 전체화면을 켜면 바깥 창에도 신호가 와도 한 번에 해제한다', async () => {
  const w = win({ inside: true });
  w.bichumScreen = { on: false, toggle: () => { throw Error('바깥 창은 다시 전환하지 않는다'); } };
  assert.equal(await toggleFullscreen(w), true);
  w.bichumScreen.on = true;
  assert.equal(fullscreenState(w, false), 'on');
  assert.equal(await toggleFullscreen(w), true);
  w.bichumScreen.on = false;
  assert.equal(fullscreenState(w, false), 'off');
  assert.equal(w.log.at(-1), 'exit');
});

test('전체화면 단추 자리: 🏠 · 음악 · 게임 안내와 겹치지 않음, 로딩·오프닝·예전 전투에서는 없음', () => {
  for (const k of FS_HIDE) assert.equal(fsOverlayPos([k]), null, k);
  const menu = fsOverlayPos(['Codex', 'HomeOverlay']), music = musicOverlayPos(['Codex']);
  assert.ok(menu.x - menu.w / 2 >= music.x + 26, '음악 단추(너비 52)와 겹침');
  assert.deepEqual(fsOverlayPos(['Gauntlet']), menu, '전투에서도 같은 자리');
  const top = fsOverlayPos(['Title']);
  assert.ok(top.x - top.w / 2 >= 148 + 154 / 2, "처음 화면 '게임 안내'와 겹침");
  assert.ok(top.x + top.w / 2 <= 591 - 304 / 2, '제목 그림과 겹침');
});

test('전체화면: 손을 뗄 때 켬(누르는 순간은 폰 브라우저가 거절), 아이콘은 24칸 도트', () => {
  const btn = read('src/scenes/fullscreenBtn.js');
  assert.match(btn, /zone\.on\('pointerup', async/);
  const ui = read('src/scenes/ui.js');
  for (const n of ['fsOn', 'fsOff']) {
    const i = ui.indexOf(`\n  ${n}:`), rows = [...ui.slice(ui.indexOf('rows:', i), ui.indexOf('] }', i)).matchAll(/'([^']*)'/g)].map((m) => m[1]);
    assert.equal(rows.length, 24, n);
    assert.ok(rows.every((r) => r.length === 24), n);
  }
});

test('새 도트를 찍은 뒤 화면 자르기 네모를 되돌림(왼쪽 아래만 그려지던 문제)', () => {
  const s = read('src/rig/alive/alive.js');
  assert.match(s, /E\.wait\.delete\(v\);[^\n]*\n[^\n]*uncut\(r\);[^\n]*rebind\(\)/);
});
