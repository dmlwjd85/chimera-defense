// 음악 켜기/끄기 단추(2026-12-04): 자리·아이콘·문구·전투에서는 하나만
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { musicOverlayVisible, musicOverlayPos, homeBtnVisible } from '../src/logic/homeBtn.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const text = JSON.parse(read('public/data/text.json'));
const ui = read('src/scenes/ui.js');
const overlay = read('src/scenes/HomeOverlay.js');
const gauntlet = read('src/scenes/GauntletScene.js');
const title = read('src/scenes/TitleScene.js');
const map = read('src/scenes/StageSelectScene.js');
const garden = read('src/scenes/GardenScene.js');
const talent = read('src/scenes/TalentScene.js');
const story = read('src/scenes/StoryScene.js');
const btn = read('src/scenes/musicBtn.js');

const pixRows = (name) => {
  const i = ui.indexOf('\n  ' + name + ':');
  assert.ok(i >= 0, `${name} 없음`);
  const start = ui.indexOf('[', ui.indexOf('rows:', i));
  const end = ui.indexOf(']', start);
  return [...ui.slice(start, end).matchAll(/'([^']{24})'/g)].map((m) => m[1]);
};

test('음악 단추: 다국어 문구가 text.json 에 있음', () => {
  assert.equal(text['hud.musicTip'], '음악 켜기/끄기 (효과음과 따로)');
  assert.equal(text['pause.musicOn'], '음악 켬');
  assert.equal(text['pause.musicOff'], '음악 끔');
});

test('음악 단추: 음표는 24칸 도트(동그란 머리+기둥+깃발), 꺼짐은 빗금, 외부 아이콘 없음', () => {
  const on = pixRows('musicOn'), off = pixRows('musicOff');
  assert.equal(on.length, 24);
  assert.equal(off.length, 24);
  assert.ok(on.every((r) => r.length === 24));
  // 아래쪽(머리)에 금색 채움이 있고, 위쪽(깃발)에도 채움이 있음
  const fill = (rows, y0, y1, x0, x1) => rows.slice(y0, y1).some((r) => /[YyW]/.test(r.slice(x0, x1)));
  assert.ok(fill(on, 13, 22, 2, 16), '음표 머리가 아래 왼쪽에 없음');
  assert.ok(fill(on, 3, 9, 14, 24), '음표 깃발이 위 오른쪽에 없음');
  assert.ok(on.some((r) => /oYo|oY/.test(r.slice(14, 18))), '음표 기둥이 없음');
  assert.ok(off.some((r) => /rR|Rr/.test(r)), '꺼진 아이콘에 빨간 빗금이 없음');
  assert.doesNotMatch(btn, /fontawesome|material-icons|fa-/i);
});

test('음악 단추: 전투(연전·예전 전투)에서는 왼쪽 위 단추가 숨고, 아래 칸 하나만 있음', () => {
  assert.equal(musicOverlayVisible(['Title']), true);
  assert.equal(musicOverlayVisible(['StageSelect']), true);
  assert.equal(musicOverlayVisible(['Codex']), true);
  assert.equal(musicOverlayVisible(['Deck']), true);
  assert.equal(musicOverlayVisible(['Duel']), true);
  assert.equal(musicOverlayVisible(['Result']), true);
  assert.equal(musicOverlayVisible(['Unlock']), true);
  assert.equal(musicOverlayVisible(['Talent']), true);
  assert.equal(musicOverlayVisible(['Garden']), true);
  assert.equal(musicOverlayVisible(['Gauntlet']), false);
  assert.equal(musicOverlayVisible(['Gauntlet', 'HomeOverlay']), false);
  assert.equal(musicOverlayVisible(['Battle']), false);
  assert.equal(musicOverlayVisible(['Boot']), false);
  assert.equal(musicOverlayVisible(['Opening']), false);
  // UI 2차(2026-12-06): 음악·소리 단추는 아래 띠 한 줄에 나란히(예전엔 위아래로 쌓였음)
  assert.match(gauntlet, /musicToggleButton\(this, BAR\.music, BAR\.y/);
  assert.match(gauntlet, /this\.muteBtn = button\(this, BAR\.mute, BAR\.y, 52, BAR\.h/);
  assert.match(gauntlet, /const BAR = \{ y: 662, h: 48,/);
  assert.match(overlay, /musicOverlayVisible/);
  assert.match(overlay, /this\.musicBtn\?\.setVisible\(false\)/);
  assert.match(overlay, /hideTip\(this\)/);
  // 전투 장면에 왼쪽 위(136,30 등)로 음악 단추를 다시 꽂지 않음
  assert.doesNotMatch(gauntlet, /musicToggleButton\(this, 1[0-9]{2}, 30/);
});

test('음악 단추: 제목은 (30,30), 메뉴는 집 단추 옆 (80,30) — ⏸ 자리와 같으나 전투에서는 숨김', () => {
  assert.equal(homeBtnVisible(['Title']), false);
  assert.deepEqual(musicOverlayPos(['Title']), { x: 30, y: 30 });
  assert.equal(homeBtnVisible(['StageSelect']), true);
  assert.deepEqual(musicOverlayPos(['StageSelect']), { x: 80, y: 30 });
  assert.deepEqual(musicOverlayPos(['Codex']), { x: 80, y: 30 });
  assert.deepEqual(musicOverlayPos(['Result']), { x: 80, y: 30 });
  assert.match(overlay, /musicOverlayPos/);
});

test('음악 단추: 메뉴 제목·글자가 왼쪽 위 단추(80,30 · 52×48 → 오른쪽 106)와 겹치지 않게 자리를 비움(전체화면 단추가 있으면 그만큼 더)', () => {
  assert.match(map, /title\(this, 200 \+ fsGap\(18\), 31, '세계 지도'/);
  assert.match(garden, /add\.text\(170 \+ fsGap\(40\), 16, '🍑 무릉도원'/);
  assert.match(talent, /add\.text\(210 \+ fsGap\(24\), 50,/);
  assert.match(story, /add\.text\(170, 16,/);
  assert.match(title, /badge\(this, 16, 62,/);   // UI 2차: 조작 안내는 뱃지(위 끝 62 > 음악 단추 아래 끝 54)
});

test('음악 단추: 일시정지 창 글 단추 앞에 같은 음표 아이콘을 붙임', () => {
  assert.match(btn, /musicLabeledButton/);
  assert.match(overlay, /musicLabeledButton\(this, half \? 558 : 640, 358, half \? 156 : 320, 46/);      // 2026-12-30: 소리 크기 두 줄이 들어가며 한 칸 위로
  assert.match(btn, /pixIcon\(scene, isMusicMuted\(\) \? 'musicOff' : 'musicOn'/);
});

test('음악 단추: 아래 칸·왼쪽 위 모두 44px 이상(태블릿에서 누르기 쉽게)', () => {
  assert.match(gauntlet, /w: 52, h: BAR\.h/);
  assert.match(gauntlet, /const BAR = \{ y: 662, h: 48,/);
  assert.match(overlay, /w: 52, h: 48/);
});
