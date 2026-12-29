import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { castG, createGauntlet, spellBlockG, tickGauntlet } from '../src/logic/gauntlet.js';
import { rush } from '../src/logic/hanta.js';
import { finishCombatAction, skipCombatLesson, tickCombatLesson } from '../src/scenes/tutorialCombat.js';

const D = loadData();
function scene(fights = 2, spells = ['meteor']) {
  const state = createGauntlet(D, 'forest-1', 5, { spells });
  state.mana = 100;
  state.charging = false;
  return {
    D, state, time: { now: 0 }, tut: { fights, spellAt: 1800, wait: null, learned: [] },
    spellBtns: spells.map((id,i) => ({ id, x: 900+i*80, y: 670, btn: { zone: { visible: true } } })),
    eViews: new Map(state.enemies.map(e => [e.eid, { c: { visible: true, x: e.eid*100, y: 400 } }])),
    lessonHold: false, hantaStage: { rushX: 816, btn: { zone: { visible: true } } },
    tutShow(text, x) { this.text = text; this.x = x; },
    tutLearn(id) { this.tut.learned.push(id); this.tut.wait = this.tut.now = null; this.lessonHold = false; },
  };
}

test('따라 하기 전에 쓴 별똥별은 한 번으로 인정하고 쿨타임과 마력을 유지한다', () => {
  const sc = scene();
  assert.ok(castG(sc.state,D,'meteor').ok);
  finishCombatAction(sc,'spell');
  const { mana, spellCds } = sc.state;
  sc.time.now = 1900;
  tickCombatLesson(sc);
  assert.equal(sc.tut.wait,null);
  assert.equal(sc.lessonHold,false);
  assert.deepEqual(sc.tut.learned,['spell']);
  assert.equal(sc.state.mana,mana);
  assert.equal(spellBlockG(sc.state,D,'meteor'),'cooldown');
  for (let i = 0; i < 40; i++) {
    if (!sc.lessonHold) tickGauntlet(sc.state,D,.1);
    tickCombatLesson(sc);
  }
  assert.ok(sc.state.encTime>3 && sc.state.time<spellCds.meteor);
  assert.equal(sc.lessonHold,false);
});

test('마력이 부족하거나 공통 대기 중이면 기다리지 않고, 쓸 수 있는 마법만 가리킨다', () => {
  const sc = scene(2,['meteor','chain']);
  sc.time.now = 1900;
  sc.state.mana = 0;
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold,false);
  sc.state.mana = 100;
  sc.state.spellCd = .1;
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold,false);
  sc.state.spellCd = 0;
  sc.state.spellCds.meteor = sc.state.time + 10;
  tickCombatLesson(sc);
  assert.equal(sc.tut.wait,'spell');
  assert.equal(sc.x,sc.spellBtns[1].x);
  assert.ok(sc.lessonHold);
  assert.equal(castG(sc.state,D,'meteor').ok,false);
  assert.deepEqual(sc.tut.learned,[]);
  assert.ok(castG(sc.state,D,'chain').ok);
  finishCombatAction(sc,'spell');
  assert.equal(sc.lessonHold,false);
});

test('전투 도중 버튼이 사라지면 배웠다고 기록하지 않고 즉시 계속한다', () => {
  const sc = scene();
  sc.time.now = 1800;
  tickCombatLesson(sc);
  assert.ok(sc.lessonHold);
  sc.spellBtns[0].btn.zone.visible = false;
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold,false);
  assert.deepEqual(sc.tut.learned,[]);
});

test('돌격은 좋은 때가 겹치고 단추가 보일 때만 멈춰서 가리키고, 누르면 이어진다', () => {
  const ready = (sc) => { Object.assign(sc.state, { charging: false, encTime: 2 }); sc.state.hanta.gather = 1; for (const e of sc.state.enemies) e.gauge = 1; };
  const sc = scene(1); ready(sc); sc.state.clashes = []; tickCombatLesson(sc); assert.equal(sc.lessonHold, false, '하나만 켜졌으면 조금 더 기다림');
  sc.state.clashes = [{ uid: 1, eid: 1, push: 0.6 }]; tickCombatLesson(sc); assert.ok(sc.lessonHold); assert.equal(sc.tut.wait, 'rush'); assert.equal(sc.x, 816);
  assert.ok(rush(sc.state).ok); finishCombatAction(sc, 'rush'); assert.equal(sc.lessonHold, false); assert.deepEqual(sc.tut.learned, ['rush']);
  for (const reason of ['early', 'off', 'used']) {
    const q = scene(1); ready(q); q.state.clashes = [{ uid: 1, eid: 1, push: 0.6 }];
    if (reason === 'early') q.state.encTime = 1; if (reason === 'off') q.hantaStage.btn.zone.visible = false; if (reason === 'used') { rush(q.state); finishCombatAction(q, 'rush'); }
    tickCombatLesson(q); assert.equal(q.lessonHold, false, reason);
  }
  const lost = scene(1); ready(lost); lost.state.clashes = [{ uid: 1, eid: 1, push: 0.6 }]; tickCombatLesson(lost); lost.hantaStage.btn.zone.visible = false; tickCombatLesson(lost); assert.equal(lost.lessonHold, false); assert.deepEqual(lost.tut.learned, []);
});

test('다른 행동은 현재 안내를 지우지 않으며 건너뛴 안내는 반복하지 않는다', () => {
  const sc = scene();
  sc.time.now = 1900;
  tickCombatLesson(sc);
  assert.ok(sc.lessonHold);
  finishCombatAction(sc,'rush');
  assert.equal(sc.tut.wait,'spell');
  assert.ok(sc.lessonHold);
  skipCombatLesson(sc);
  tickCombatLesson(sc);
  assert.equal(sc.tut.wait,null);
  assert.equal(sc.lessonHold,false);
  assert.deepEqual(sc.tut.learned,['rush']);
  assert.equal(sc.state.mana,100);
});

test('실제 힘싸움 막대와 남은 응원 시간이 있어야 안내가 멈춘다', () => {
  const sc = scene(3);
  sc.holdOn = true;
  sc.sys = {game:{device:{input:{touch:true}}}};
  Object.assign(sc.state,{charging:false,clashes:[{uid:1}],holdLeft:0});
  sc.clashBars=[{uid:1,x:210,y:300}];
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold,false);
  sc.state.holdLeft = 4;
  tickCombatLesson(sc);
  assert.ok(sc.lessonHold);
  sc.clashBars = [];
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold,false);
  assert.deepEqual(sc.tut.learned,[]);
});

test('느린 기기에서 안내 시각이 먼저 와도 입장 연출과 돌격이 끝나기 전에는 멈추지 않는다', () => {
  const sc = scene();
  sc.time.now = 2000;
  sc.opening = { progress: 0.4 };
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold, false);
  sc.opening = null;
  sc.state.charging = true;
  tickCombatLesson(sc);
  assert.equal(sc.lessonHold, false);
  sc.state.charging = false;
  tickCombatLesson(sc);
  assert.equal(sc.tut.wait, 'spell');
  assert.ok(sc.lessonHold);
});
