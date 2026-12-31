// 살아 있는 도트(tools/alive/bake.py가 구운 자료) 검사: 동작이 다 있는지, 때리는 때가 동작 안에 있는지, 관절·그물 번호가 범위 안인지
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { aliveDot, bytes } from '../src/rig/alive/aliveData.js';
import { validateDot } from '../src/rig/dotData.js';
import { DotInstance } from '../src/rig/DotInstance.js';
import { CELL_MAX, COLORS, MAX_BONES } from '../src/rig/alive/AliveGL.js';
import { foeDot } from './helpers.js';
const DIR = new URL('../public/data/alive/', import.meta.url);
const index = JSON.parse(fs.readFileSync(new URL('index.json', DIR), 'utf8'));
const all = Object.values(index.ids).flat();
const read = (n) => JSON.parse(fs.readFileSync(new URL(n + '.json', DIR), 'utf8')), BOSS = /^en_(boss_|overlord$|destroyer$|miniboss$)/, kin = all.filter((n) => !BOSS.test(n));      // 보스는 뼈대와 동작 묶음이 달라 아래에서 따로 봄
test('목차에 적힌 자료가 모두 있고 온전함', () => {
  assert.ok(kin.length > 0);
  for (const n of kin) {
    const o = read(n), baked = o.nf, stage = n.endsWith('_spirit') ? 'spirit' : n.endsWith('_baby') ? 'young' : n.endsWith('_teen') ? 'teen' : 'adult', d = aliveDot(o, stage);
    assert.deepEqual(validateDot({ ...d, sheet: 'dot-x' }), [], n);
    const v = bytes(o.vert), ix = new Uint16Array(bytes(o.idx).buffer);
    assert.equal(v.length, o.nv * 16, n); assert.ok(Math.max(...ix) < o.nv, n); for (let i = 0; i < o.nv; i++) for (let k = 8; k < 12; k++) assert.ok(v[i * 16 + k] < o.nb, n + ' 뼈 번호');
    assert.equal(bytes(o.mat).length, baked * o.nb * 12, n); assert.equal((o._mat ?? new Int16Array(bytes(o.mat).buffer)).length, o.nf * o.nb * 6, n + ' 더한 자세까지'); assert.ok(o.nf > baked || o.clips.rdy.f < baked, n + ' 전투 자세');      // 졸개는 전투 자세도 구워 둠
    assert.equal(bytes(o.atlas).length, o.aw * o.ah, n); assert.ok(o.pal.length <= 32, n + ' 색 수');
    assert.ok(d.mw <= CELL_MAX && d.mh <= CELL_MAX, `${n} 한 장이 너무 큼 ${d.mw}x${d.mh}`);
    for (const c of ['idle', 'move', 'run', 'attack', 'attack2', 'skill', 'hit', 'stagger', 'down', 'fall', 'rdy', 'rdy2', 'sh', 'dz']) assert.ok(d.sets[stage][c]?.frames.length > 3, `${n} ${c}`);
    if (stage === 'spirit' || n.startsWith('auto_')) assert.ok(d.sets[stage].ult, n + ' 필살기');
  }
});
test('네 단계 공격: 평타는 짧게 번갈아, 강타와 스킬은 크게, 스킬은 기를 모았다가', () => {
  const hitOf = (c) => c.events.find((e) => e[1] === 'hit')[0], len = (c) => c.durs.reduce((x, y) => x + y, 0), ring = (c) => { const L = [c]; while (L.at(-1).next !== c) L.push(L.at(-1).next); return L; };
  for (const n of kin) {
    const st = n.endsWith('_spirit') ? 'spirit' : 'adult', set = aliveDot(read(n), st).sets[st], basic = ring(set.attack), heavy = ring(set.attack2), skill = ring(set.skill);
    assert.ok(basic.length >= 2 && heavy.length >= 2 && skill.length >= 2, n);
    for (const c of basic) assert.ok(len(c) < .62 && hitOf(c) < .24, `${n} 평타 ${len(c)}`);
    for (const c of heavy) assert.ok(len(c) > .95, `${n} 강타 ${len(c)}`);
    for (const c of skill) assert.ok(len(c) > 1.2, `${n} 스킬 ${len(c)}`);
    assert.ok(hitOf(skill[0]) > .7 && set.toss && set.hit.next, n);
    if (set.shot) assert.ok(len(set.shot) < .6 && len(set.shot3) > len(set.shot2), `${n} 쏘기`);
  }
});
test('영물 평타는 원투, 뛰어들기, 다리 걸기 네 동작이 순환한다', () => {
  const n = all.find((x) => x.endsWith('_spirit')), i = new DotInstance(aliveDot(read(n), 'spirit'), { stage: 'spirit' }), f = () => { i.play('attack'); return i.getPose().frame; }, L = Array.from({ length: 5 }, f);
  assert.equal(new Set(L.slice(0, 4)).size, 4); assert.equal(L[0], L[4]);
});
test('보스 열넷: 자료가 온전하고, 한 장이 그림판 안에 들고, 발이 땅 밑으로 안 내려감', () => {
  const list = all.filter((n) => BOSS.test(n)); assert.equal(list.length, 14);
  for (const n of list) {
    const o = read(n), d = foeDot(n.slice(3)), v = bytes(o.vert), ix = new Uint16Array(bytes(o.idx).buffer), at = bytes(o.atlas), ex = bytes(o.ex), set = d.sets.adult;
    assert.ok(o.boss, n); assert.deepEqual(validateDot({ ...d, sheet: 'dot-x' }), [], n); assert.equal(v.length, o.nv * 16, n); assert.equal(ex.length, o.nv * 4, n); assert.ok(o.nb <= MAX_BONES, `${n} 뼈 ${o.nb}`);
    for (const i of ix) assert.ok(i < o.nv, n); for (let i = 0; i < o.nv; i++) { let sum = 0; for (let k = 0; k < 4; k++) { sum += v[i * 16 + 12 + k]; if (v[i * 16 + 12 + k]) assert.ok(v[i * 16 + 8 + k] < o.nb, n + ' 뼈 번호'); } assert.ok(Math.abs(sum - 255) <= 2, n + ' 뼈 몫'); }
    assert.equal(bytes(o.mat).length, o.nf * o.nb * 16, n); assert.equal(at.length, o.aw * o.ah, n);
    assert.ok(o.pal.length <= COLORS && o.dark.length === o.pal.length, n + ' 색 수'); let top = 0; for (const k of at) if (k !== 255 && k > top) top = k; assert.ok(top < o.pal.length, n + ' 색 번호');
    assert.ok(d.mw <= CELL_MAX && d.mh <= CELL_MAX, `${n} 한 장이 너무 큼 ${d.mw}x${d.mh}`); assert.ok(fs.statSync(new URL(n + '.json', DIR)).size < 1.9e6, n + ' 무게');
    for (const c of ['idle', 'move', 'run', 'push', 'hit', 'down', 'attack', 'skill']) assert.ok(set[c]?.frames.length > 3, `${n} ${c}`);
    for (const c of ['idle', 'move', 'run', 'push']) for (const f of set[c].frames) { const [, , , h, , y] = d.rects[f]; assert.ok(y + h <= 20, `${n} ${c} 발이 땅 밑으로 ${y + h}칸`); }
  }
});
