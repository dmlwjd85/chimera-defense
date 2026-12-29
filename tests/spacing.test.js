import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BITE, frontOf, strikeFront, contactGap, stayFor, pushShare, allowed, easeSep } from '../src/logic/spacing.js';
import { dashPlan, DASH_HOLD } from '../src/logic/dashMotion.js';
import { DotInstance } from '../src/rig/DotInstance.js';
import { foeDot } from './helpers.js';
const sheet = (k) => (k.startsWith('en_') ? foeDot(k.slice(3)) : JSON.parse(readFileSync(new URL(`../public/data/dotm/${k}.dot.json`, import.meta.url))));
const inst = (k, stage = 'adult') => new DotInstance(sheet(k), { stage });

test('때리기 전에 서는 거리: 공격 그림이 앞으로 나가는 만큼 더 떨어져 서서, 닿는 장에 입·발톱만 닿음', () => {
  const boar = inst('en_miniboss'), kt = 1.9 * boar.stageDef.scale / 0.34375;      // 화면에서 그림 한 칸의 크기(도트가 잘수록 작음)
  for (const sp of ['wolf', 'tiger']) for (const clip of ['attack', 'attack2', 'skill']) {
    const a = inst(sp), gap = contactGap(a, boar, { clip, kt }), hit = a.anims[clip].hold.frame;
    const into = frontOf(a, clip, hit) + frontOf(boar) * kt - gap;   // 때리는 장에서 앞 끝이 상대 안으로 들어간 px
    assert.ok(into <= BITE + 0.01 && into > -30, `${sp} ${clip} ${into}`);
    assert.ok(gap >= frontOf(a) + frontOf(boar) * kt - BITE, '서 있는 자세끼리도 안 겹침');
  }
});
test('작은 동물은 더 가까이, 큰 상대에게는 더 멀리', () => {
  const w = inst('wolf'), baby = inst('wolf', 'young'), boar = inst('en_miniboss');
  const kt = boar.stageDef.scale / 0.34375; assert.ok(contactGap(baby, boar, { kt }) < contactGap(w, boar, { kt })); assert.ok(contactGap(w, boar, { kt }) < contactGap(w, boar, { kt: 2 * kt }));
  assert.ok(strikeFront(w, 'attack2') > frontOf(w)); assert.equal(contactGap(null, boar), 84);
});
test('비켜서기: 때리는 쪽보다 맞는 쪽이 더 밀리고, 빨리 비키고 천천히 돌아옴', () => {
  const [a, b] = pushShare(true, false); assert.ok(a < b); assert.equal(a + b, 1); assert.deepEqual(pushShare(true, true), [0.5, 0.5]); assert.ok(allowed(true) > allowed(false));
  let go = 0, back = 40; for (let i = 0; i < 6; i++) { go = easeSep(go, 40, 1 / 60); back = easeSep(back, 0, 1 / 60); }
  assert.ok(go > 30 && back > 20); assert.equal(easeSep(10, 40, 0), 10);
});
test('두 번 때리는 큰 공격은 다 때린 뒤에 물러남: 표적 앞에 머무는 시간이 두 번째 타격보다 김', () => {
  for (const sp of ['wolf', 'tiger']) for (const clip of ['attack', 'attack2', 'skill']) {
    const a = inst(sp), c = a.anims[clip], len = c.durs.reduce((x, y) => x + y, 0) + c.hold.sec, stay = stayFor(a, clip), p = dashPlan(200, 0, { stay });
    assert.ok(stay > 0.55 && stay < len, `${sp} ${clip} ${stay}`); assert.ok(Math.abs((p.leave - p.arrive) * p.dur - stay) < 1e-6);
  }
  assert.ok(stayFor(inst('en_fast'), 'attack') < DASH_HOLD, '짧은 공격은 예전 시간 그대로'); const q = dashPlan(200, 0); assert.ok(Math.abs((q.leave - q.arrive) * q.dur - DASH_HOLD) < 1e-6);
});
