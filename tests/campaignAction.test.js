import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyStroke, attackPose, strikeFor, beginStroke, releaseStroke, recoilOf } from '../src/scenes/animalMotion.js';
import { FX_FILE, CELL_W, CELL_H, strips, CELLS, cell, strokeKind } from '../src/rig/actionFrames.js';

test('타격 시트는 각 동작과 방향에 같은 9장의 시간 축을 쓴다', () => {
  const png = readFileSync(new URL('../public/' + FX_FILE, import.meta.url));
  assert.equal(png.readUInt32BE(16), CELL_W * CELLS);
  assert.equal(png.readUInt32BE(20), CELL_H * strips.length);
  const frames = new Set();
  for (const kind of strips) {
    for (let i = 0; i < CELLS; i++) frames.add(cell(kind, (i + .5) / CELLS));
    assert.equal(cell(kind, 2) - cell(kind, -1), CELLS - 1);
  }
  assert.equal(frames.size, strips.length * CELLS);
  assert.notEqual(strokeKind('bite'), strokeKind('claw'));
  assert.notEqual(strokeKind('shot', false, 'fox'), strokeKind('shot', false, 'crow'));
  assert.notEqual(strokeKind('claw'), strokeKind('claw', true));
});

test('달려들기와 반동은 전장 위치, 명중 시점, 밀림 거리를 바꾸지 않는다', () => {
  for (const dir of [-1,1]) {
    const c = Object.freeze({ x: 10, y: 245 }), kick = Object.freeze({t: 0, dur: .21, px: dir*24});
    const v = { c, kick, rig: {inst: {motion:'hit'}} }, body = {x:0, y:30, angle:0};
    applyStroke(v, body, 0, true);
    assert.ok(body.x*dir > 0 && body.angle*dir > 0);
    assert.equal(recoilOf({...kick,t:kick.dur}), 0);
    for (const motion of ['dodge','block','idle']) {
      v.rig.inst.motion = motion;
      applyStroke(v, body, 0, true);
      assert.equal(body.x, 0);
    }
    const s = strikeFor({speciesId:'wolf'},0);
    const stroke = beginStroke(v,s,dir,240,1);
    applyStroke(v,body,.12,true);
    assert.ok(body.x*dir < 0);
    applyStroke(v,body,.12,true);
    assert.equal(stroke.landed,false);
    releaseStroke(v,stroke);
    applyStroke(v,body,0,true);
    assert.ok(Math.abs(body.x - s.reach*dir) < 1e-8);
    applyStroke(v,body,s.seconds,true);
    assert.equal(body.x,0);
    assert.equal(v.c,c);
    assert.equal(v.kick,kick);
  }
});
test('발이 고정된 보스 그림과 동작 줄이기 설정을 존중한다', () => {
  for (const k of ['slam','bite','shot','push']) for (const p of [-.75,-.2,0,.4,.8]) {
    const a = attackPose({k,back:0,reach:0,arc:0,angle:0,boss:true}, p);
    assert.ok(!a.x && !a.y && !a.tilt);
  }
  const mm = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({matches:true});
    const body = {y:30,angle:0};
    applyStroke({kick:{t:0,dur:1,px:-25},rig:{inst:{motion:'hit'}}},body,0,true);
    assert.deepEqual(body,{x:0,y:30,angle:0});
  } finally { if (mm) globalThis.matchMedia = mm; else delete globalThis.matchMedia; }
});
