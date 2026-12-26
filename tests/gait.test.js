import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { DotInstance, synthClip } from '../src/rig/DotInstance.js';
import {
  drawnClip, pickGait, strideOf, gaitPlan, footing, stepGait, carryGait, lockClip, cycleOf, GAIT_WALK, GAIT_RUN, STEP_OFF,
} from '../src/logic/gait.js';
import { travelOf, feetAt, heightOf } from '../src/rig/alive/feet.js';
import { easeRoom } from '../src/logic/spacing.js';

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

const raw = (id) => JSON.parse(readFileSync(new URL(`../public/data/alive/${id}.json`, import.meta.url), 'utf8'));
const walkTo = (plan, dist, back = false, dt = 1 / 60) => { const v = { bx: 0, by: 0 }, log = []; for (let i = 0; i < 4000 && dist - Math.abs(v.bx) > 0.75; i++) { const d = stepGait(v, back ? -dist : dist, 0, dt, plan, back); log.push([d, v.gaitPhase]); } return { v, log }; };

test('자리는 그림이 나아간 만큼만 바뀐다: 거리 ÷ 보폭 = 바퀴 수', () => {
  const o = raw('tiger'), inst = new DotInstance(aliveDot(o, 'adult'), { stage: 'adult' });
  for (const [gait, clip] of [[GAIT_WALK, 'walk'], [GAIT_RUN, 'run']]) for (const want of [60, 160, 320]) {
    const plan = gaitPlan(gait, inst.anims[gait], 110, want, travelOf(o, clip)); let turns = 0, was = 0;
    const { v, log } = walkTo(plan, plan.stride * 4); for (const [, p] of log) { turns += ((p - was) % 1 + 1) % 1; was = p; }
    assert.ok(Math.abs(turns - 4) < 0.06, `${gait} ${want}: ${turns}바퀴`); assert.ok(Math.abs(v.bx - plan.stride * 4) < 1);
    const sp = log.slice(0, -2).map((q) => q[0]); assert.ok(Math.max(...sp) - Math.min(...sp) < 1e-6, '고른 빠르기');
  }
});

test('실제 그림: 디딘 발이 땅에 붙어 있다(네발·두발·성장 단계)', () => {
  for (const id of ['wolf', 'dog', 'tiger', 'bison', 'fox', 'monkey', 'bear_teen', 'dog_baby']) for (const clip of ['walk', 'run']) {
    const o = raw(id), h = heightOf(o), T = travelOf(o, clip), c = o.clips[clip], n = c.n, F = Array.from({ length: n }, (_, i) => feetAt(o, c.f + i)), step = T.stride * h / n; let slip = 0, k = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, s = F[i].map((q, m) => { const low = Math.min(...F.map((z) => z[m][1])); const near = clip === 'run' ? 8 : 5; return q[1] - low < near && F[j][m][1] - low < near ? Math.abs(F[j][m][0] - q[0] + step) : null; }).filter((x) => x != null); if (s.length) { slip += Math.min(...s); k++; } }
    assert.ok(slip / k < step * (clip === 'run' ? 0.7 : 0.35), `${id} ${clip}: 장마다 ${(slip / k).toFixed(1)}칸 / ${step.toFixed(1)}칸`);
    const old = (clip === 'run' ? 0.84 : 0.48); if (clip === 'run') assert.ok(T.stride > old * 1.15, `${id} 뛰기 보폭 ${T.stride}`);
  }
});

test('폴짝 걸음: 움츠린 동안은 제자리, 뛰는 동안만 나아가고 남은 거리에 딱 내려앉음', () => {
  const o = raw('frog'), inst = new DotInstance(aliveDot(o, 'adult'), { stage: 'adult' }), T = travelOf(o, 'walk'); assert.ok(T.hop); assert.ok(!travelOf(raw('wolf'), 'walk').hop);
  const plan = gaitPlan(GAIT_WALK, inst.anims.move, 90, 90, T), { v, log } = walkTo(plan, 130); assert.ok(Math.abs(v.bx - 130) < 1);
  for (const [d, p] of log) if (p > 0.02 && p < 0.29) assert.ok(d < 1e-9, '움츠린 채 미끄러지지 않음'); assert.ok(log.some(([d]) => d > 1.5));
});

test('뒷걸음은 그림을 거꾸로 돌린다 · 입장과 치고 빠지기도 옮긴 만큼 발을 놀린다', () => {
  const inst = new DotInstance(tiger(), { stage: 'adult' }), plan = gaitPlan(GAIT_WALK, inst.anims.move, 100, 60, { stride: 0.55 }), v = { bx: 0, by: 0, gait: GAIT_WALK, gaitPhase: 0.5 };
  stepGait(v, -200, 0, 0.05, plan, true); assert.ok(v.gaitPhase < 0.5 && v.bx < 0);
  const w = {}; carryGait(w, plan.stride / 4, plan); assert.ok(Math.abs(w.gaitPhase - 0.25) < 1e-9); carryGait(w, plan.stride / 4, plan, true); assert.ok(Math.abs(w.gaitPhase) < 1e-9);
});

test('발 디딤: 조금 어긋난 것은 서서 참고, 한 걸음쯤 벌어지면 걷고, 때리는 동안에는 발을 떼지 않음', () => {
  const v = { bx: 100, by: 400 }; assert.equal(footing(v, 100 + STEP_OFF - 2, 400), null); assert.deepEqual(footing(v, 160, 400), [160, 400]);
  assert.deepEqual(footing(v, 170, 404), [160, 400], '걷는 동안 목표가 흔들려도 걸음은 고르게'); assert.deepEqual(footing(v, 230, 400), [230, 400]);
  assert.equal(footing(v, 230, 400, { hold: true }), null); assert.equal(v.goal, null); assert.equal(v.bx, 100);
});

test('겹침 비키기: 쌓인 몫만큼 걸어서 비키고, 넉넉하면 천천히 돌아옴', () => {
  let r = 0; for (let i = 0; i < 60; i++) r = easeRoom(r, -30, 1 / 60); assert.ok(r < -60 && r >= -96); const was = r; for (let i = 0; i < 60; i++) r = easeRoom(r, 0, 1 / 60); assert.ok(r > was && r < -40);
});

test('이동이 끝나면 걷기 잠금이 풀리고 공격 동작은 시계로 진행된다', () => {
  const inst = new DotInstance(tiger(), { stage: 'adult' });
  const plan = gaitPlan(GAIT_WALK, inst.anims.move, 100, 80);
  const holder = { gait: null };
  carryGait(holder, 12, plan);
  lockClip(inst, holder.gait, holder.gaitPhase, 1, holder.gaitCycle);
  assert.equal(inst.motion, GAIT_WALK); assert.ok(inst.gaitLock); const before = inst.cur.t; inst.update(0.2); assert.equal(inst.cur.t, before);
  inst.play('attack');
  assert.equal(inst.gaitLock, false);
  const t0 = inst.cur.t;
  assert.equal(inst.timeScale, 1, '걷다가 맞거나 때려도 그림이 굳지 않음');
  inst.update(0.05);
  assert.ok(inst.cur.t > t0);
});

test('보폭은 몸 크기에 비례하고 뛰기 보폭이 걷기보다 길다', () => {
  assert.ok(strideOf(GAIT_RUN, 120) > strideOf(GAIT_WALK, 120));
  assert.ok(strideOf(GAIT_WALK, 140) > strideOf(GAIT_WALK, 70));
  assert.ok(cycleOf(new DotInstance(frog(), { stage: 'adult' }).anims.move) > 0.5);
});
