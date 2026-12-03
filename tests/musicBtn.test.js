// 음악 켜기/끄기 단추(2026-12-04): 자리·아이콘·문구·기존 음악 끄기 함수를 쓰는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const text = JSON.parse(read('public/data/text.json'));
const ui = read('src/scenes/ui.js');
const overlay = read('src/scenes/HomeOverlay.js');
const gauntlet = read('src/scenes/GauntletScene.js');
const title = read('src/scenes/TitleScene.js');
const btn = read('src/scenes/musicBtn.js');

test('음악 단추: 다국어 문구가 text.json 에 있음', () => {
  assert.equal(text['hud.musicTip'], '음악 켜기/끄기 (효과음과 따로)');
  assert.equal(text['pause.musicOn'], '음악 켬');
  assert.equal(text['pause.musicOff'], '음악 끔');
});

test('음악 단추: 음표 아이콘은 이 저장소에서 직접 찍은 16칸 도트(외부 아이콘 없음)', () => {
  for (const name of ['musicOn', 'musicOff']) {
    assert.match(ui, new RegExp(name + '\\s*:\\s*\\{'));
  }
  const block = ui.slice(ui.indexOf('musicOn:'), ui.indexOf('export function pixIcon'));
  const rows = [...block.matchAll(/'([.\w]{16})'/g)].map((m) => m[1]);
  assert.ok(rows.length >= 32, `도트 줄 수 ${rows.length}`);
  assert.ok(rows.every((r) => r.length === 16));
  assert.doesNotMatch(btn, /fontawesome|material-icons|fa-/i);
});

test('음악 단추: setMusicMuted 를 쓰고, 제목(오버레이)·전투 HUD·일시정지 창에 있음', () => {
  assert.match(btn, /setMusicMuted\(!isMusicMuted\(\)\)/);
  assert.match(btn, /musicToggleButton/);
  assert.match(overlay, /musicToggleButton\(this, 136, 30/);
  assert.match(overlay, /pause\.musicOff|pause\.musicOn/);
  assert.match(gauntlet, /musicToggleButton\(this, 770, 612/);
  assert.match(gauntlet, /this\.muteBtn = button\(this, 770, 662, 52, 48/);
  // 제목 화면 안내 글자가 왼쪽 위 음악 단추(136,30)와 겹치지 않게 아래로 옮김
  assert.match(title, /add\.text\(20, 78,/);
});

test('음악 단추: 아래 칸·왼쪽 위 모두 44px 이상(태블릿에서 누르기 쉽게)', () => {
  assert.match(gauntlet, /w: 52, h: 48/);
  assert.match(overlay, /w: 52, h: 48/);
});
