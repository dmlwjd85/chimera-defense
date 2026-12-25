// 덱 대결 한 판 '하늘섬'(2026-12-26): 같은 씨앗이면 같은 판(두 기기), 밴픽 규칙, 훈수, 합체·동행, 양쪽 공정, 끝까지 도는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeMatch, step, cloneMatch, winProb, mergeUnits, callJoker, rnd, up, assignLanes } from '../src/logic/pro/sim.js';
import { lookForAsk, answer, lookJobs, lookOne, rate, grade, BEATS } from '../src/logic/pro/advice.js';
import { KIT, SPECIES, T } from '../src/logic/pro/kit.js';
import * as F from '../src/logic/pro/draft.js';
import { lineOf, Booth, josa } from '../src/logic/pro/cast.js';
import { buildData } from '../src/logic/data.js';
import { loadRaw } from './helpers.js';

const cfg = JSON.parse(readFileSync(new URL('../public/data/config.json', import.meta.url))), prey = cfg.duel.prey;
const A = ['bear', 'tiger', 'fox', 'rabbit', 'crow'], B = ['bison', 'wolf', 'snake', 'rooster', 'eagle'], mix = (a, b) => ({ id: `auto_${[a, b].sort().join('_')}`, name: a + b });
/** 끝까지: 훈수는 choose(물음, 편)대로 */
function run(S, choose = () => 0, each = null) { let n = 0; while (!S.over && n++ < 20000) { if (!step(S) && !S.ask) break; if (!S.ask) lookForAsk(S, {}, mix); each?.(S); S.ev.length = 0; if (S.ask) { const a = S.ask; answer(S, 0, choose(a, 0)); answer(S, 1, choose(a, 1)); } } return S; }
const print = (S) => JSON.stringify([S.t, S.over, S.core.map((c) => c.hp), S.u.map((u) => [u.sp, u.x, u.y, u.hp, u.xp, u.lv, u.st])]);

test('하늘섬: 선수표에 열여섯 종이 모두 있고 덱의 종과 같음', () => {
  const D = buildData(loadRaw()); assert.deepEqual([...SPECIES].sort(), D.units.map((u) => u.id).sort()); for (const id of SPECIES) assert.ok(KIT[id].skill.name && KIT[id].ult.name && ['tank', 'deal', 'aid'].includes(KIT[id].job), id);
});
test('하늘섬: 같은 씨앗 · 같은 훈수면 한 칸도 다르지 않음(두 기기가 따로 돌려도 같은 판)', () => {
  const pick = (a, s) => (a.id * 7 + s * 3) % a.opts[s].length, X = run(makeMatch({ picks: [A, B], seed: 77, prey }), pick), Y = run(makeMatch({ picks: [A, B], seed: 77, prey }), pick); assert.equal(print(X), print(Y)); assert.ok(X.over && X.t <= T.end + 1);
  assert.notEqual(print(X), print(run(makeMatch({ picks: [A, B], seed: 78, prey }), pick)));
});
test('하늘섬: 앞날을 미리 돌려 봐도 진짜 판은 그대로', () => {
  const S = makeMatch({ picks: [A, B], seed: 5, prey }), Z = makeMatch({ picks: [A, B], seed: 5, prey }); let seen = 0;
  for (let i = 0; i < 2400 && !S.over; i++) { step(S); step(Z); for (const Q of [S, Z]) if (!Q.ask) lookForAsk(Q, {}, mix); if (S.ask) { const L = lookJobs(S, 1); while (lookOne(L)); assert.ok(L.M.flat().every((c) => c.n === 1)); const v = rate(L, 0); assert.ok(v.every((p) => p >= 0 && p <= 1)); assert.ok([0, 1, 2, 3].includes(grade(v, 0))); seen++; for (const Q of [S, Z]) { answer(Q, 0, 0); answer(Q, 1, 0); } } }
  assert.ok(seen >= 2); assert.equal(print(S), print(Z)); const C = cloneMatch(S); for (let i = 0; i < 50; i++) step(C); assert.equal(print(S), print(Z));
});
test('하늘섬: 흐름 — 성체로 시작해 자라고, 윗길 · 아랫길 차례로 무너지고, 수정이 깨지면 끝', () => {
  const got = {}, S = makeMatch({ picks: [A, B], seed: 12, prey }); assert.ok(S.u.every((u) => u.lv === 1)); assert.deepEqual([...assignLanes(A)].sort(), ['bot', 'bot', 'mid', 'mid', 'top']);
  run(S, () => 0, (s) => { for (const e of s.ev) got[e.k] ??= e; for (const u of s.u) assert.ok(Number.isFinite(u.x) && Number.isFinite(u.y) && Number.isFinite(u.hp), u.sp); });
  assert.equal(got.collapse?.lane, 'top'); assert.ok(got.evolve && got.kill && got.orb && got.cast); assert.equal(S.phase, 2); assert.ok(S.over.how === 'time' || S.core[1 - S.over.win].hp <= 0);
});
test('하늘섬: 양쪽이 공정함(같은 조합끼리 왼쪽이 30~70%)', () => { let w = 0; const R = { seed: 3 }; for (let g = 0; g < 40; g++) w += run(makeMatch({ picks: [A, A], seed: Math.floor(rnd(R) * 1e9), prey })).over.win === 0; assert.ok(w >= 12 && w <= 28, `왼쪽 ${w}/40`); });
test('하늘섬: 합체와 동행은 합쳐서 한 판에 한 번, 동행은 쓰러지면 원래 동물로', () => {
  const S = makeMatch({ picks: [A, B], seed: 9, prey, jokers: [{ kind: 'spirit', id: 'wolf', sp: 'wolf', grade: 3, name: '펜리르' }, null] }); assert.equal(callJoker(S, 0, 1), false, '살아 있는 친구 자리에는 못 들어옴');
  S.u[1].hp = -1e5; step(S); assert.ok(S.u[1].dead > 0); assert.equal(callJoker(S, 0, 1), true); const u = S.u[1]; assert.ok(up(u) && u.sp === 'wolf' && u.lv === 6 && u.ult === 1); assert.equal(callJoker(S, 0, 1), false); assert.equal(mergeUnits(S, 0, 0, 2, 'x'), false, '동행을 불렀으면 합체는 못 함');
  u.inv = 0; u.hp = -1e5; for (let i = 0; i < 20 * 30 && !(up(u) && u.sp === 'tiger'); i++) step(S); assert.equal(u.sp, 'tiger'); assert.equal(u.lv, 1);
  assert.equal(mergeUnits(S, 1, 5, 6, 'auto_x'), true); assert.equal(S.u.filter((q) => q.side === 1 && q.dead > 1e5).length, 1); assert.ok(winProb(S) > 0 && winProb(S) < 1);
});
test('밴픽: 금지는 함께 공개 · 1-2-2-2-2-1 차례 · 금지와 고른 동물은 다시 못 고름 · 모자라면 용병', () => {
  assert.equal(F.roster(['bear', 'fox', 'rabbit']).length, 6); assert.ok(F.roster(['bear', 'fox', 'rabbit']).filter((p) => p.hire).length === 3); assert.equal(F.roster(SPECIES.slice(0, 6), SPECIES.slice(6, 8)).length, 8);
  const d = F.makeDraft([F.roster(A.concat('dog')), F.roster(B.concat('ant'))], 4, prey); assert.equal(F.turnOf(d), 'ban'); assert.ok(F.ban(d, 0, 'wolf')); assert.equal(F.turnOf(d), 'ban'); assert.equal(F.ban(d, 0, 'ant'), false); assert.equal(F.ban(d, 1, 'ant'), false, '제 명단은 금지 못 함'); assert.ok(F.ban(d, 1, 'fox'));
  const order = []; while (F.turnOf(d) != null) { const s = F.turnOf(d); order.push(s); assert.equal(F.pick(d, s ? 'wolf' : 'fox'), false); assert.ok(F.pick(d, F.cpuChoose(d, s))); } assert.deepEqual(order, d.first ? [1, 0, 0, 1, 1, 0, 0, 1, 1, 0] : [0, 1, 1, 0, 0, 1, 1, 0, 0, 1]); for (const p of d.picks) assert.equal(new Set(p).size, 5);
  assert.ok(F.teamStats(['bear', 'rabbit', 'fox', 'crow', 'tiger']).fight > F.teamStats(['fox', 'crow', 'tiger', 'wolf', 'eagle']).fight, '앞줄과 서포터가 있어야 한타가 셈'); assert.match(F.teamNote(['fox', 'crow']), /탱커/);
});
test('훈수: 작전은 서로 물고 물리고, 두 팀이 다 고르면 이어짐', () => {
  assert.equal(BEATS[BEATS[BEATS.front]], 'front'); const kinds = {}; for (const seed of [3, 4, 5, 6]) run(makeMatch({ picks: [A, B], seed, prey }), (a, s) => { kinds[a.kind] = (kinds[a.kind] ?? 0) + 1; assert.ok(a.opts[s].length >= 2 && a.opts[s].length <= 3 && a.title[s]); for (const o of a.opts[s]) assert.ok(o.icon && o.name && o.line, a.kind); return 0; }); assert.ok(kinds.orb && kinds.plan && kinds.clutch, JSON.stringify(kinds));
});
test('중계: 받침에 맞는 조사 · 급한 말이 먼저', () => {
  assert.equal(josa('곰', '이', '가'), '곰이'); assert.equal(josa('여우', '이', '가'), '여우가'); const b = new Booth(), n = (i) => ['곰', '여우'][i], l = lineOf({ k: 'kill', i: 0, by: 1, as: [] }, n, (i) => i, ['우리', '상대'], b.ctx); assert.ok(l.text.includes('여우') && l.text.includes('곰')); b.say(l); b.say({ who: 'owl', pri: 1, text: '작은 말' }); assert.equal(b.cur, l); b.say({ who: 'sq', pri: 9, text: '끝!' }); assert.equal(b.cur.text, '끝!');
});
