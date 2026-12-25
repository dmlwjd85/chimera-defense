// 살아 있는 도트(tools/alive/bake.py가 구운 자료) 검사: 동작이 다 있는지, 때리는 때가 동작 안에 있는지, 관절·그물 번호가 범위 안인지
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { aliveDot, bytes } from '../src/rig/alive/aliveData.js';
import { validateDot } from '../src/rig/dotData.js';
import { DotInstance } from '../src/rig/DotInstance.js';
import { CELL_W, CELL_H } from '../src/rig/alive/AliveGL.js';
const DIR = new URL('../public/data/alive/', import.meta.url);
const index = JSON.parse(fs.readFileSync(new URL('index.json', DIR), 'utf8'));
const all = Object.values(index.ids).flat();
const read = (n) => JSON.parse(fs.readFileSync(new URL(n + '.json', DIR), 'utf8'));
test('목차에 적힌 자료가 모두 있고 온전함', () => {
  assert.ok(all.length > 0);
  for (const n of all) {
    const o = read(n), stage = n.endsWith('_spirit') ? 'spirit' : n.endsWith('_baby') ? 'young' : n.endsWith('_teen') ? 'teen' : 'adult', d = aliveDot(o, stage);
    assert.deepEqual(validateDot({ ...d, sheet: 'dot-x' }), [], n);
    const v = bytes(o.vert), ix = new Uint16Array(bytes(o.idx).buffer);
    assert.equal(v.length, o.nv * 16, n); assert.ok(Math.max(...ix) < o.nv, n); for (let i = 0; i < o.nv; i++) for (let k = 8; k < 12; k++) assert.ok(v[i * 16 + k] < o.nb, n + ' 뼈 번호');
    assert.equal(bytes(o.mat).length, o.nf * o.nb * 12, n); assert.equal(bytes(o.atlas).length, o.aw * o.ah, n); assert.ok(o.pal.length <= 32, n + ' 색 수');
    assert.ok(d.mw <= CELL_W && d.mh <= CELL_H, `${n} 한 장이 너무 큼 ${d.mw}x${d.mh}`);
    for (const c of ['idle', 'move', 'run', 'attack', 'attack2', 'skill', 'hit', 'stagger', 'down', 'fall']) assert.ok(d.sets[stage][c]?.frames.length > 3, `${n} ${c}`);
    if (stage === 'spirit' || n.startsWith('auto_')) assert.ok(d.sets[stage].ult, n + ' 필살기');
  }
});
test('영물·키메라는 같은 기술도 번갈아 다른 동작', () => {
  const n = all.find((x) => x.endsWith('_spirit')), i = new DotInstance(aliveDot(read(n), 'spirit'), { stage: 'spirit' });
  const f = () => { i.play('attack'); return i.getPose().frame; }, a = f(), b = f(), c = f();
  assert.notEqual(a, b); assert.equal(a, c);
});
