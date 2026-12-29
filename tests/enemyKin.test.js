// 새 졸개(like): 규칙은 원래 졸개와 같고, 스테이지에 섞여 나오며, 전투의 난수를 건드리지 않는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadRaw, loadData, withoutRoles } from './helpers.js';
import { buildData } from '../src/logic/data.js';
import { planEncounters, roleOfEnemy, gcfg, createGauntlet, autoRun } from '../src/logic/gauntlet.js';
import { readFileSync } from 'node:fs';
import { kinOf, castIds, castFor, castEncounters, debutOf, foeLooks, lookName, TIERS } from '../src/logic/enemyKin.js';
import { LOOKS, lookDot } from '../src/rig/alive/look.js';
import { bodyOf, stageEnemies, mcfg } from '../src/logic/matchup.js';
import { shotOf } from '../src/logic/shotKind.js';
import { SHOT_ROWS } from '../src/scenes/shotRows.js';
const raw = loadRaw(); raw.enemies = raw.enemies.map(({ soon, ...e }) => e);      // 그림을 기다리는 졸개(soon)도 규칙은 미리 봄
const D = withoutRoles(buildData(raw)), news = D.enemies.filter((e) => e.like), lcg = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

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
const T4 = TIERS, story = D.stages.filter((s) => s.boss && s.id !== 'arena'), mix = D.config.gauntlet.foeMix;
const row = (id) => { const r = roleOfEnemy(gcfg(D), id, D.enemyById[id]); return r === 'support' || r === 'ranged' ? 'back' : r; };
test('난이도마다 처음 만나는 새 졸개가 있고, 스테이지마다 그 난이도의 새 졸개가 원래 졸개와 섞여 나온다', () => {
  assert.deepEqual(T4.flatMap((t) => mix.debut[t]).sort(), news.map((e) => e.id).sort());
  for (const st of story) for (const t of T4) {
    const C = castFor(st, D, t); assert.ok(Object.values(C).some((o) => Object.keys(o).some((id) => debutOf(D, id) === t)), `${st.id} ${t} 새 얼굴`);
    for (const [id, o] of Object.entries(C)) { assert.ok(Object.values(o).reduce((a, b) => a + b, 0) <= mix.most + 3, `${st.id} ${t} ${id} 원래 졸개도 남음`); for (const to of Object.keys(o)) { assert.equal(row(to), row(id), `${st.id} ${id}→${to}`); assert.ok(T4.indexOf(debutOf(D, to)) <= T4.indexOf(t)); assert.ok(!mix.avoid[to]?.includes(st.id)); } }
    const w = stageEnemies(st, D, t); assert.ok(castIds(st, D, t).some((id) => w[id] > 0) && Object.values(w).every((v) => v >= 0));
  }
});
test('짜인 교전: 첫 교전은 원래 졸개만, 앞 난이도의 졸개도 계속 나오고, 난이도가 오르면 만나는 가짓수가 늘어난다', () => {
  const kinds = T4.map((t) => { const met = new Set(); for (const st of story) for (let s = 1; s < 24; s++) { const p = planEncounters(st, D, lcg(s * 977), t); assert.ok(!p[0].ids.some((id) => D.enemyById[id].like)); for (const x of p) for (const id of x.ids) if (D.enemyById[id].like) met.add(id); } return met; });
  T4.forEach((t, i) => { for (const [k, L] of Object.entries(mix.debut)) for (const id of L) assert.equal(kinds[i].has(id), T4.indexOf(k) <= i, `${t} ${id}`); });
});
test('변종: 색은 하드부터 어려울수록 자주, 거대는 정한 마릿수까지, 원래와 비슷한 색은 안 쓰고 이름이 겹치지 않는다', () => {
  const rate = T4.map((t) => { let n = 0, c = 0; for (const st of story) for (let s = 1; s < 24; s++) planEncounters(st, D, lcg(s * 977), t).forEach((x, i) => {
    const L = foeLooks(D, st, t, i, x.ids); assert.deepEqual(L, foeLooks(D, st, t, i, x.ids)); assert.ok(L.filter((q) => q?.size === 'giant').length <= mix.look.giants[t]); assert.ok(new Set(L.map((q) => q?.el).filter(Boolean)).size <= mix.look.kinds[t]);
    L.forEach((q, j) => { const id = x.ids[j], e = D.enemyById[id]; n++; if (i < mix.look.from || e.boss) assert.equal(q, null); if (!q) return; if (q.el) { c++; assert.ok(LOOKS[q.el] && D.config.elements.defs[q.el] && q.el !== e.elem && !mix.look.same[id]?.includes(q.el)); } const w = lookName(D, q, id).split(' '); assert.equal(new Set(w).size, w.length, w.join(' ')); assert.ok(w.join(' ').length <= 16, w.join(' ')); });
  }); return c / n; });
  assert.equal(rate[0], 0); assert.ok(rate[1] > .1 && rate[2] > rate[1] && rate[3] > rate[2], rate.join());
});
test('변종은 싸움에도 들어간다: 속성·덩치·이름이 바뀌고 정비 때와 교전 때가 같다', () => {
  let el = 0, big = 0; for (let s = 1; s <= 6; s++) { const G = createGauntlet(D, 'stage-10', s * 71, { tier: 'god', pool: ['frog', 'monkey', 'tiger', 'wolf', 'eagle', 'bear'] }); autoRun(G, D); for (const e of G.enemies) { if (!e.look) continue; if (e.look.el) { el++; assert.equal(e.element, e.look.el); assert.ok(e.name.includes(mix.look.names[e.look.el])); } if (e.look.size) { big++; assert.ok(e.look.scale !== 1); } } }
  assert.ok(el + big > 0);
});
test('색판 갈아 끼우기: 외곽선은 그대로, 몸 색은 바뀌고 자세·그림 자료는 함께 쓴다', () => {
  for (const id of ['normal', 'snowman', 'gargoyle', 'wisp']) { const o = JSON.parse(readFileSync(new URL(`../public/data/alive/en_${id}.json`, import.meta.url))), d = { sheet: 's', alive: o }; for (const el of Object.keys(LOOKS)) { const v = lookDot(d, el); assert.equal(v, lookDot(d, el)); assert.deepEqual(v.alive.pal[0], o.pal[0]); assert.equal(v.alive.pal.length, o.pal.length); assert.ok(v.alive.pal.every((c) => c.every((x) => Number.isInteger(x) && x >= 0 && x <= 255))); assert.ok(v.alive.pal.filter((c, i) => c.join() !== o.pal[i].join()).length >= o.pal.length * .3, id + el); assert.equal(v.alive.atlas, o.atlas); assert.equal(v.alive.from, o); assert.notEqual(v.sheet, d.sheet); } }
});
test('갈래를 바꿔도 전투의 난수 차례는 그대로다', () => {
  const st = D.stageById['stage-12'];
  let a = 0, b = 0; const r1 = lcg(5), r2 = lcg(5); planEncounters(st, D, () => (a++, r1()), 'god'); planEncounters({ ...st, cast: undefined }, D, () => (b++, r2()), 'god'); assert.equal(a, b);
  const out = [{ ids: ['fast', 'fast'] }, { ids: ['fast', 'fast', 'fast'] }]; assert.deepEqual(castEncounters(out, st, D, 1, 'god')[0], out[0]); assert.deepEqual(castEncounters(out, st, D, 1, 'god'), castEncounters(out, st, D, 1, 'god'));
});
test('원래 졸개의 규칙(해골·썩은 멧돼지의 낚아채기)은 그대로 살아 있다', () => {
  let n = 0; for (const st of ['stage-4', 'stage-6']) for (let i = 1; i <= 3; i++) n += autoRun(createGauntlet(D, st, i * 37, { pool: ['frog', 'monkey', 'tiger', 'wolf', 'eagle', 'bear'] }), D).dstat?.eSnatch ?? 0;
  assert.ok(n > 0);
});
test('그림을 기다리는 졸개(soon)는 도감에도 스테이지에도 안 나온다', () => {
  const R = loadData(), wait = loadRaw().enemies.filter((e) => e.soon).map((e) => e.id);
  assert.ok(wait.every((id) => !R.enemyById[id]));
  for (const st of R.stages) assert.ok(!castIds(st, R).some((id) => wait.includes(id)), st.id);
  for (const st of R.stages) if (st.boss) for (let s = 1; s < 6; s++) for (const x of planEncounters(st, R, lcg(s * 31))) assert.ok(x.ids.every((id) => R.enemyById[id]));
});
