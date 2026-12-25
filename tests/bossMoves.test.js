// 보스 기본 공격 여러 가지(단일·범위)와 새 멧돼지 그림(2026-12-25)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { loadData, loadRaw } from './helpers.js';
import { nextBossMove, splashOf, bossMoveBook } from '../src/logic/bossMoves.js';
import { bossArts, chooseCast } from '../src/logic/bossArts.js';
import { DotInstance } from '../src/rig/DotInstance.js';

const D = loadData(), book = bossMoveBook(D, 'boss_boar');
const dot = (skin) => JSON.parse(readFileSync(new URL(`../public/data/dotm/en_boss_boar${skin}.dot.json`, import.meta.url), 'utf8'));
const field = [0, 1, 2, 3, 4, 7].map((seat) => ({ uid: seat + 1, seat }));

test('멧돼지는 단일 공격과 범위 공격을 번갈아 쓰고, 화나면 범위가 더 잦다', () => {
  const e = { id: 'boss_boar', boss: true }, seen = Array.from({ length: 10 }, () => nextBossMove(D, e));
  assert.deepEqual(seen.slice(0, 5).map((m) => m.id), book.order);
  assert.deepEqual(seen.slice(5).map((m) => m.id), book.order, '차례는 되풀이됨');
  const share = (list) => list.filter((id) => book.moves[id].area).length / list.length;
  assert.ok(share(book.order) >= 0.3 && share(book.order) <= 0.6);
  assert.ok(share(book.angry) > share(book.order));
  assert.equal(nextBossMove(D, { id: 'boss_boar', boss: true, raid: { phase: 1 } }).id, book.angry[0]);
  assert.equal(nextBossMove(D, { id: 'normal', boss: true }), null, '묶음이 없으면 예전 그대로');
});

test('범위 공격은 피해를 나눠 준다: 한 마리에 cap배까지, 다 합쳐도 단일보다 조금 큰 정도', () => {
  for (const [id, m] of Object.entries(book.moves)) {
    const hit = splashOf(m, field[1], field), sum = hit.reduce((a, h) => a + h.k, 0);
    if (!m.area) { assert.equal(hit.length, 0, id); continue; }
    assert.ok(hit.length >= 2, id);
    assert.ok(hit.every((h) => h.u !== field[1] && h.k <= m.cap), id);
    assert.ok((m.dmg ?? 1) + sum <= 1.3, `${id} ${(m.dmg ?? 1) + sum}`);
  }
  assert.deepEqual(splashOf(book.moves.sweep, field[1], field).map((h) => h.u.seat).sort(), [0, 2], '휩쓸기는 맨 앞줄');
  assert.deepEqual(splashOf(book.moves.stomp, field[1], [field[1]]), [], '혼자면 나눌 친구 없음');
});

test('필살기 넷(앞줄·뒷줄·한 줄·흩뿌리기)이 돌아가며 나온다', () => {
  const live = Array.from({ length: 9 }, (_, seat) => ({ uid: seat + 1, seat, hp: 50, maxHp: 100 })), e = { id: 'boss_boar' };
  const names = [0, 1, 2, 3, 4].map((n) => chooseCast(e, live, n, () => 'ranged', '돌진').name);
  assert.equal(new Set(names.slice(0, 4)).size, 4); assert.equal(names[4], names[0]);
  assert.ok(bossArts.boss_boar.some((a) => a?.[2] === 'thorn'));
});

const BOOKS = Object.entries(D.config.gauntlet.bossMoves).filter(([id]) => !id.startsWith('_'));
test('직접 그린 보스마다: 단일·범위를 섞어 쓰고, 세 난이도 옷에 모든 동작과 타격 장이 있다', async () => {
  const { BOSS_CLIPS } = await import('../src/scenes/rigs.js').catch(() => ({})), src = readFileSync(new URL('../src/scenes/rigs.js', import.meta.url), 'utf8');
  const list = BOSS_CLIPS ?? [...src.slice(src.indexOf('BOSS_CLIPS = ['), src.indexOf("'bm_' + k)")).matchAll(/'([a-z0-9_]+)'/g)].map((m) => 'bm_' + m[1]);
  for (const [id, b] of BOOKS) {
    const need = ['idle', 'move', 'run', 'push', 'hit', 'bm_stagger', 'down', ...Object.keys(b.moves).map((k) => 'bm_' + k), ...Object.values(b.casts).map((k) => 'bm_' + k), ...Object.values(b.raid ?? {}).map((k) => 'bm_' + k)];
    for (const o of [b.order, b.angry]) { const area = o.filter((k) => b.moves[k].area).length / o.length; assert.ok(area >= 0.25 && area <= 0.72, `${id} 범위 비율 ${area}`); }
    assert.ok(Object.values(b.moves).filter((m) => !m.area).length >= 2 && Object.values(b.moves).filter((m) => m.area).length >= 2, id + ' 단일 둘·범위 둘 이상');
    for (const m of Object.values(b.moves)) assert.ok((m.dmg ?? 1) + (m.area ? m.side : 0) <= 1.35, id);
    const live = Array.from({ length: 9 }, (_, seat) => ({ uid: seat + 1, seat, hp: 50, maxHp: 100 })), kinds = [0, 1, 2, 3].map((n) => chooseCast({ id }, live, n, () => 'ranged', '기본').fx ?? 'lane');
    for (const k of kinds) assert.ok(b.casts[k], `${id} ${k} 필살기 동작`);
    for (const t of ['', '_t1', '_t2']) {
      const d = JSON.parse(readFileSync(new URL(`../public/data/dotm/en_${id}${t}.dot.json`, import.meta.url), 'utf8')), inst = new DotInstance(d);
      for (const c of new Set(need)) { const a = inst.set[c] && inst.anims[c]; assert.ok(a, `${id}${t} ${c}`); assert.ok(a.frames.length >= 5 && a.frames.every((f) => d.rects[f]) && a.frames.length === a.durs.length, `${id}${t} ${c}`); }
      for (const m of Object.keys(b.moves)) { const a = inst.anims['bm_' + m], sum = a.durs.reduce((x, y) => x + y, 0), at = a.events.find((x) => x[1] === 'hit')?.[0]; assert.ok(at > 0.15 && at < sum - 0.15, `${id} ${m} 준비와 여운`); }
      for (const c of Object.keys(inst.set)) if (c.startsWith('bm_')) assert.ok(list.includes(c), `${c}가 rigs.js BOSS_CLIPS에 없음`);
    }
  }
});

test('보스 이펙트: 기술마다 장면이 있고, 장면이 쓰는 그림이 시트에 있다', async () => {
  const META = (await import('../src/scenes/bossFxMeta.js')).default, { ACTS } = await import('../src/scenes/bossActs.js');
  for (const [id, b] of BOOKS) {
    if (id === 'boss_boar') continue;
    assert.ok(META[id] && existsSync(new URL(`../public/assets/fx/bossart/${id}.png`, import.meta.url)), id);
    const used = new Set(), any = { x: 400, y: 300 }, k = { b: { x: 700, y: 300, depth: 400 }, dir: -1, ground: 338, scene: {}, fx: (n) => used.add(n), fly: (n, f, t, ms, o) => { used.add(n); o?.hit?.(); }, ghost: (a, b, c, d, ms, o) => o?.hit?.(), dust() {}, shake() {}, sfx() {}, toss() {}, tint() {}, later: (ms, fn) => fn() }, T = [{ x: 300, y: 300, d: 400 }, { x: 350, y: 380, d: 480 }], who = { c: any };
    for (const m of Object.keys(b.moves)) { assert.ok(ACTS[id].hit[m], `${id} ${m} 장면`); ACTS[id].hit[m](k, any, who, [who]); ACTS[id].hit2?.[m]?.(k, any, who); ACTS[id].wind?.[m]?.(k, 1); }
    for (const c of Object.keys(b.casts)) { assert.ok(ACTS[id].cast[c], `${id} ${c} 필살기 장면`); ACTS[id].cast[c](k, T); }
    for (const f of Object.values(ACTS[id].raid ?? {})) f(k, T);
    for (const n of used) assert.ok(META[id][n], `${id} 그림 ${n}`);
  }
});

test('세 난이도 옷 모두 모든 동작이 있고, 타격 장과 그림 칸이 맞다', () => {
  const need = ['idle', 'move', 'run', 'push', 'hit', 'bm_stagger', 'down', ...Object.keys(book.moves).map((k) => 'bm_' + k), ...Object.values(book.casts).map((k) => 'bm_' + k), 'bm_scrape'];
  for (const skin of ['', '_t1', '_t2']) {
    const d = dot(skin), inst = new DotInstance(d);
    for (const c of need) { assert.ok(inst.set[c], skin + ' ' + c); const a = inst.anims[c]; assert.ok(a.frames.length >= 5, c); assert.ok(a.frames.every((f) => d.rects[f]), c); assert.equal(a.frames.length, a.durs.length, c); }
    for (const id of Object.keys(book.moves)) { const a = inst.anims['bm_' + id], sum = a.durs.reduce((x, y) => x + y, 0), at = a.events.find((x) => x[1] === 'hit')?.[0]; assert.ok(at > 0.15 && at < sum - 0.15, id + ' 준비와 여운이 있음'); }
    for (const id of ['rip', 'toss']) assert.ok(inst.anims['bm_' + id].events.some((x) => x[1] === 'hit2'), id + ' 두 번째 타격');
  }
  for (const k of ['gore', 'rip', 'sweep', 'bite', 'shock', 'spike', 'thorn', 'roar', 'dust']) assert.ok(existsSync(new URL(`../public/assets/fx/boar/${k}.png`, import.meta.url)), k);
  assert.ok(loadRaw().config.gauntlet.bossMoves.boss_boar);
});
