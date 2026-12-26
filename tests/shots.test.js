import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { shotOf, shotCount } from '../src/logic/shotKind.js';
import { SHOT_ROWS, SHOT_N, SHOT_W, SHOT_H } from '../src/scenes/shotRows.js';
import { aliveDot } from '../src/rig/alive/aliveData.js';
const load = (n) => JSON.parse(readFileSync(new URL('../public/data/alive/' + n + '.json', import.meta.url)));
const size = (f) => { const b = readFileSync(new URL('../public/' + f, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('투사체 그림: 줄마다 여섯 장, 쏘는 종마다 그림이 있다', () => {
  assert.deepEqual(size('assets/fx/shots.png'), [SHOT_W * SHOT_N, SHOT_H * SHOT_ROWS.length]);
  const all = [...['fox', 'crow', 'eagle', 'monkey', 'snake', 'rabbit', 'rooster', 'grasshopper'].flatMap((speciesId) => [{ speciesId, stage: 'adult' }, { speciesId, stage: 'spirit' }]), { speciesId: 'auto_bear_dog', parts: ['bear', 'dog'], stats: { element: 'earth' } }, { speciesId: 'auto_crow_tiger', parts: ['crow', 'tiger'] }, { id: 'imp' }];
  for (const u of all) { const r = shotOf(u); assert.ok(SHOT_ROWS.includes(r), JSON.stringify(u) + ' → ' + r); assert.ok(shotCount(r, true) >= shotCount(r, false)); }
  assert.equal(shotOf({ speciesId: 'auto_crow_tiger', parts: ['crow', 'tiger'] }), 'crow');
  assert.equal(shotOf({ speciesId: 'auto_bear_dog', parts: ['bear', 'dog'], stats: { element: 'earth' } }), 'rock');
});
test('원거리 딜러는 쏘는 동작, 서포터는 버프·응원·시그니처 포즈까지 있고 떠나는 곳이 몸 앞쪽이다', () => {
  for (const n of ['fox', 'crow', 'eagle', 'monkey', 'snake', 'rabbit', 'rooster', 'grasshopper', 'rabbit_spirit', 'rooster_spirit', 'grasshopper_spirit', 'phoenix']) {
    const o = load(n), set = Object.values(aliveDot(o, 'adult').sets)[0], help = !['fox', 'crow', 'eagle', 'monkey', 'snake'].includes(n);
    for (const m of ['shot', 'shot2', ...(help ? ['buff', 'cheer', 'sig'] : [])]) { assert.ok(set[m], n + ' ' + m); assert.equal(set[m].events[0][1], 'hit'); }
    for (const m of ['shot', 'shot2']) assert.ok(o.mz[m][0] > o.ax && o.mz[m][1] < o.foot, n + ' ' + m);
  }
  for (const n of ['wolf', 'tiger']) assert.equal(load(n).clips.shot, undefined);      // 근접 딜러는 쏘지 않음
});
test('영물과 키메라는 모두 쏘기·버프·응원 동작이 있다(태세를 바꿔 싸움)', () => {
  for (const f of readdirSync(new URL('../public/data/alive/', import.meta.url))) { if (!/_(spirit|baby|teen)\.json$|^auto_/.test(f) || /_(baby|teen)\.json$/.test(f)) continue; const c = load(f.slice(0, -5)).clips; for (const m of ['shot', 'shot2', 'buff', 'cheer']) assert.ok(c[m], f + ' ' + m); }
});
