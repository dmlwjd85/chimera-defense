// 하드코어에서 🏠(처음 화면) 버튼이 사라지던 문제 재현.
// 원인: 결과 화면 등에서 🏠을 누르면 HomeOverlay가 scene.start('Title')을 호출하는데,
// Phaser의 start는 *지금 장면*을 끄므로 오버레이가 꺼지고, 그 다음 판부터 버튼이 안 보인다.
// 하드코어는 한 번 지면 바로 결과 화면이라 이 길이 자주 탄다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeBtnVisible, leaveHome, HOME_HIDE, canPause } from '../src/logic/homeBtn.js';

test('처음 화면·로딩·오프닝에서는 🏠를 숨긴다', () => {
  assert.equal(homeBtnVisible(['Title']), false);
  assert.equal(homeBtnVisible(['Boot']), false);
  assert.equal(homeBtnVisible(['Opening']), false);
  assert.equal(homeBtnVisible(['Title', 'HomeOverlay']), false);
});

test('하드코어 정비·전투·결과와 지도에서는 🏠가 보인다', () => {
  assert.equal(homeBtnVisible(['Gauntlet']), true);
  assert.equal(homeBtnVisible(['Gauntlet', 'HomeOverlay']), true);
  assert.equal(homeBtnVisible(['Result']), true);
  assert.equal(homeBtnVisible(['Result', 'HomeOverlay']), true);
  assert.equal(homeBtnVisible(['StageSelect']), true);
  for (const k of HOME_HIDE) assert.equal(homeBtnVisible(['Gauntlet', k]), false);
});

/** Phaser scene.start는 호출한 장면을 끈다. run은 끄지 않는다. */
function mockPlugin() {
  const stopped = new Set();
  let via = null;
  let title = false;
  return {
    stopped,
    get via() { return via; },
    get overlayOn() { return !stopped.has('HomeOverlay'); },
    get titleOn() { return title && !stopped.has('Title'); },
    stop(k) { stopped.add(k); if (k === 'Title') title = false; },
    start(k) {
      // Phaser ScenePlugin#start: 지금 장면(HomeOverlay)을 끄고 대상을 켠다
      stopped.add('HomeOverlay');
      via = 'start';
      if (k === 'Title') { stopped.delete('Title'); title = true; }
    },
    run(k) {
      via = 'run';
      if (k === 'Title') { stopped.delete('Title'); title = true; }
    },
    bringToTop() {},
  };
}

test('결과 화면에서 🏠로 나가도 오버레이는 꺼지지 않는다(재현: start를 쓰면 실패)', () => {
  const sc = mockPlugin();
  leaveHome(sc, ['Result', 'HomeOverlay']);
  assert.equal(sc.titleOn, true, '처음 화면은 켜져야 함');
  assert.equal(sc.overlayOn, true, '🏠 오버레이가 꺼지면 다음 판에서 버튼이 사라짐');
  assert.equal(sc.via, 'run', 'start는 오버레이 자신을 끄므로 run을 써야 함');
  assert.ok(sc.stopped.has('Result'));
});

test('연전이 아닌 지도·도감에서 나가도 오버레이는 남는다', () => {
  for (const keys of [['StageSelect', 'HomeOverlay'], ['Codex', 'HomeOverlay'], ['Talent', 'HomeOverlay']]) {
    const sc = mockPlugin();
    leaveHome(sc, keys);
    assert.equal(sc.overlayOn, true, keys[0]);
    assert.equal(sc.titleOn, true, keys[0]);
  }
});

test('⏸ 잠시 멈춤은 교전이 돌아가는 중에만', () => {
  assert.equal(canPause({ phase: 'fight' }), true);
  assert.equal(canPause({ phase: 'regroup' }), false);
  assert.equal(canPause({ phase: 'fight', result: 'win' }), false);
  assert.equal(canPause({ phase: 'fight', leaving: true }), false);
  assert.equal(canPause({ phase: 'fight', modal: true }), false);
  assert.equal(canPause({ phase: 'ended' }), false);
  assert.equal(canPause(), false);
});
