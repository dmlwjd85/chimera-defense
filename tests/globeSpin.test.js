import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { globeNeedsSpin, markGlobeSpun, beginGlobeSpinSession, isGlobeSpinCurrent, endGlobeSpinSession } from '../src/logic/globeSpin.js';

const root = dirname(fileURLToPath(import.meta.url));

function timer() {
  return { removed: false, remove() { this.removed = true; } };
}

test('지구본 연출: 같은 보상 화면에서는 한 번만, 다시 돌리기로 새 후보가 나오면 다시', () => {
  const o = { globe: [{ speciesId: 'dog' }] };
  assert.equal(globeNeedsSpin(o), true, '처음엔 연출');
  markGlobeSpun(o);
  assert.equal(globeNeedsSpin(o), false, '같은 화면에서 두 번 안 함');
  o.rerolls = 1;
  assert.equal(globeNeedsSpin(o), true, '새 후보는 연출');
  assert.equal(globeNeedsSpin(null), false);
  assert.equal(globeNeedsSpin({}), false);
});

test('지구본 연출 판: 건너뛴 뒤 이전 타이머를 지워서 새 연출을 중간에 닫지 않음', () => {
  const a = beginGlobeSpinSession(null);
  const tA = timer();
  a.timers.push(tA);
  // 건너뛰기 = 이 판을 끝냄 → 2.9초 타이머도 지움
  const doneA = (sess, gen) => {
    if (!isGlobeSpinCurrent(sess, gen)) return 'stale';
    endGlobeSpinSession(sess);
    return 'ok';
  };
  assert.equal(doneA(a, a.gen), 'ok');
  assert.equal(tA.removed, true, '건너뛰면 남은 끝 타이머를 지움');
  assert.equal(doneA(a, a.gen), 'stale', '같은 판을 두 번 끝내지 않음');

  // 바로 다시 돌리기 → 새 판
  const b = beginGlobeSpinSession(a);
  const tB = timer();
  b.timers.push(tB);
  assert.equal(b.gen, a.gen + 1);
  assert.equal(isGlobeSpinCurrent(b, a.gen), false, '이전 판 번호는 더 이상 유효하지 않음');
  assert.equal(doneA(b, a.gen), 'stale', '이전 판의 늦은 끝이 새 판을 닫지 않음');
  assert.equal(b.closed, false);
  assert.equal(tB.removed, false, '새 판 타이머는 그대로');
  assert.equal(doneA(b, b.gen), 'ok');
  assert.equal(tB.removed, true);
});

test('지구본 연출 판: 새 판을 시작하면 이전 판 타이머를 바로 지움', () => {
  const a = beginGlobeSpinSession(null);
  const tA = timer();
  a.timers.push(tA);
  const b = beginGlobeSpinSession(a);
  assert.equal(tA.removed, true);
  assert.equal(a.closed, true);
  assert.equal(b.closed, false);
  assert.equal(isGlobeSpinCurrent(a, a.gen), false);
  assert.equal(isGlobeSpinCurrent(b, b.gen), true);
});

test('승리 보상 화면이 지구본 연출 판을 쓰고, 시계가 더뎌도 끝나게 함', () => {
  const src = readFileSync(join(root, '../src/scenes/GauntletScene.js'), 'utf8');
  assert.match(src, /beginGlobeSpinSession/);
  assert.match(src, /endGlobeSpinSession/);
  assert.match(src, /isGlobeSpinCurrent/);
  assert.match(src, /globeSpinLeft/, '화면 시계(update)로도 연출이 끝나야 함');
  assert.match(src, /stopGlobeSpin/, '정비 화면을 닫을 때 덮개를 지움');
});
