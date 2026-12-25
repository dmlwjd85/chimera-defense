// 새 졸개(like): 규칙은 원래 졸개와 같고, 스테이지에 섞여 나오며, 전투의 난수를 건드리지 않는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataWith } from '../tools/hard-sim.mjs';
import { planEncounters, roleOfEnemy, gcfg, createGauntlet, autoRun } from '../src/logic/gauntlet.js';
import { kinOf, castIds, castEncounters } from '../src/logic/enemyKin.js';
import { bodyOf, stageEnemies, mcfg } from '../src/logic/matchup.js';
import { shotOf } from '../src/logic/shotKind.js';
import { SHOT_ROWS } from '../src/scenes/shotRows.js';
const D = dataWith(''), news = D.enemies.filter((e) => e.like), lcg = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('새 졸개마다 원래 졸개·역할·몸·속성·설명이 있고 힘이 원래 졸개와 비슷하다', () => {
  assert.ok(news.length >= 12); const g = gcfg(D);
  for (const e of news) {
    const b = D.enemyById[e.like]; assert.ok(b && !b.like && !b.boss, e.id); assert.equal(kinOf(D, e.id), e.like);
    assert.equal(roleOfEnemy(g, e.id, e), roleOfEnemy(g, b.id, b), e.id + ' 역할');
    assert.ok(mcfg(D).bodies[bodyOf(D, e.id)], e.id + ' 몸'); assert.ok(mcfg(D).beats[e.elem], e.id + ' 속성');
    assert.ok(Math.abs(e.hp / b.hp - 1) <= .45 && e.desc.length <= 44 && e.codex, e.id);
    if (['ranged', 'support'].includes(roleOfEnemy(g, e.id, e))) assert.ok(SHOT_ROWS.includes(shotOf({ id: e.id })) && shotOf({ id: e.id }) !== 'dusk', e.id + ' 쏘는 것');
  }
});
test('스테이지마다 새 졸개가 섞여 나오고(첫 교전은 그대로), 모든 새 졸개가 어딘가에 나온다', () => {
  const met = new Set(), g = gcfg(D), row = (id) => ({ ranged: 'back', support: 'back' })[roleOfEnemy(g, id, D.enemyById[id])] ?? roleOfEnemy(g, id, D.enemyById[id]);
  for (const st of D.stages) {
    if (!st.boss || st.id === 'arena') continue; assert.ok(castIds(st).length, st.id);
    for (const [id, o] of Object.entries(st.cast)) for (const to of Object.keys(o)) assert.equal(row(to), row(id), `${st.id} ${id}→${to}`);      // 앞줄은 앞줄끼리, 뒷줄은 뒷줄끼리
    for (let s = 1; s < 30; s++) { const p = planEncounters(st, D, lcg(s * 977)); assert.ok(!p[0].ids.some((id) => D.enemyById[id].like)); for (const x of p) for (const id of x.ids) if (D.enemyById[id].like) met.add(id); }
    const w = stageEnemies(st, D); assert.ok(castIds(st).some((id) => w[id] > 0) && Object.values(w).every((v) => v >= 0));
  }
  assert.deepEqual(news.map((e) => e.id).filter((id) => !met.has(id)), []);
});
test('갈래를 바꿔도 전투의 난수 차례는 그대로다', () => {
  const st = D.stageById['stage-12'];
  let a = 0, b = 0; const r1 = lcg(5), r2 = lcg(5); planEncounters(st, D, () => (a++, r1())); planEncounters({ ...st, cast: undefined }, D, () => (b++, r2())); assert.equal(a, b);
  const out = [{ ids: ['fast', 'fast'] }, { ids: ['fast', 'fast', 'fast'] }]; assert.deepEqual(castEncounters(out, st, D)[0], out[0]); assert.deepEqual(castEncounters(out, st, D), castEncounters(out, st, D));
});
test('원래 졸개의 규칙(해골·썩은 멧돼지의 낚아채기)은 그대로 살아 있다', () => {
  let n = 0; for (const st of ['stage-4', 'stage-6']) for (let i = 1; i <= 3; i++) n += autoRun(createGauntlet(D, st, i * 37, { pool: ['frog', 'monkey', 'tiger', 'wolf', 'eagle', 'bear'] }), D).dstat?.eSnatch ?? 0;
  assert.ok(n > 0);
});
