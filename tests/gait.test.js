import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { DotInstance, synthClip } from '../src/rig/DotInstance.js';
import {
  drawnClip, pickGait, strideOf, gaitPlan, advanceGait, noteTravel, lockClip, cycleOf, GAIT_WALK, GAIT_RUN,
} from '../src/logic/gait.js';

const tiger = () => aliveDot(JSON.parse(readFileSync(new URL('../public/data/alive/tiger.json', import.meta.url), 'utf8')), 'adult');
const frog = () => aliveDot(JSON.parse(readFileSync(new URL('../public/data/alive/frog.json', import.meta.url), 'utf8')), 'adult');
const chimera = () => aliveDot(JSON.parse(readFileSync(new URL('../public/data/alive/auto_fox_tiger.json', import.meta.url), 'utf8')), 'adult');

test('살아 있는 동물·키메라는 걷기와 뛰기 그림이 있고, 가짜 통통 걷기가 아니다', () => {
  for (const dot of [tiger(), frog(), chimera()]) {
    const inst = new DotInstance(dot, { stage: 'adult' });
    assert.ok(drawnClip(inst.anims, GAIT_WALK), dot.species + ' walk');
    assert.ok(drawnClip(inst.anims, GAIT_RUN), dot.species + ' run');
    assert.equal(inst.anims.move.fx?.bob, undefined);
    assert.ok(inst.anims.move.frames.length >= 8);
    assert.ok(inst.anims.run.frames.length >= 8);
  }
  const idle = { frames: ['a', 'b'], durs: [0.1, 0.1] };
  assert.equal(drawnClip({ move: synthClip({ idle }, 'move', []) }, 'move'), null);
});

test('짧은 거리는 걷기, 멀거나 빠른 이동은 뛰기 그림을 고른다', () => {
  const inst = new DotInstance(tiger(), { stage: 'adult' });
  assert.equal(pickGait(inst.anims, { dist: 40, speed: 70 }), GAIT_WALK);
  assert.equal(pickGait(inst.anims, { dist: 220, speed: 90 }), GAIT_RUN);
  assert.equal(pickGait(inst.anims, { dist: 30, speed: 40, run: true }), GAIT_RUN);
});

test('한 사이클을 재생하는 동안 자리는 보폭만큼만 옮겨진다', () => {
  const inst = new DotInstance(tiger(), { stage: 'adult' });
  for (const gait of [GAIT_WALK, GAIT_RUN]) {
    const plan = gaitPlan(gait, inst.anims[gait], 110, gait === GAIT_RUN ? 260 : 80);
    const v = { bx: 0, by: 0 };
    let traveled = 0;
    const dt = 1 / 60;
    const frames = Math.round(plan.cycle / plan.timeScale / dt);
    for (let i = 0; i < frames; i++) traveled += advanceGait(v, 4000, 0, dt, plan.speed);
    assert.ok(Math.abs(traveled - plan.stride) < plan.speed * dt * 1.2, `${gait} ${traveled} vs ${plan.stride}`);
    lockClip(inst, gait, traveled, plan.stride, plan.cycle);
    assert.equal(inst.motion, gait);
    assert.ok(inst.gaitLock);
    const phase = (traveled / plan.stride) % 1;
    assert.ok(Math.abs(inst.cur.t - phase * plan.cycle) < 1e-6 || Math.abs(phase) < 0.04 || Math.abs(phase - 1) < 0.04);
    const before = inst.cur.t;
    inst.update(0.2);
    assert.equal(inst.cur.t, before);
  }
});

test('이동이 끝나면 걷기 잠금이 풀리고 공격 동작은 시계로 진행된다', () => {
  const inst = new DotInstance(tiger(), { stage: 'adult' });
  const plan = gaitPlan(GAIT_WALK, inst.anims.move, 100, 80);
  const holder = { gait: null };
  noteTravel(holder, 12, plan);
  lockClip(inst, holder.gait, holder.gaitDist, holder.gaitStride, holder.gaitCycle);
  inst.play('attack');
  assert.equal(inst.gaitLock, false);
  const t0 = inst.cur.t;
  inst.timeScale = 1;
  inst.update(0.05);
  assert.ok(inst.cur.t > t0);
});

test('보폭은 몸 크기에 비례하고 뛰기 보폭이 걷기보다 길다', () => {
  assert.ok(strideOf(GAIT_RUN, 120) > strideOf(GAIT_WALK, 120));
  assert.ok(strideOf(GAIT_WALK, 140) > strideOf(GAIT_WALK, 70));
  assert.ok(cycleOf(new DotInstance(frog(), { stage: 'adult' }).anims.move) > 0.5);
});
