// 덱 대결 몰입 요소(2026-12-25): 작전 가위바위보 · 천적 · 진 쪽 교체 · 함성 · 막판 · 실시간 함성 맞추기
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from '../tools/sim.mjs';
import { duelData, DUEL, encodeDeck, decodeDeck, myDuelBench, myDuelDeck, presetFoes } from '../src/logic/duel.js';
import { planAdv, planCounter, DUEL_PLANS, preyTag, preyPairs, dcfg, duelFracs, shoutHeal, canShout, foeSwap, duelHit } from '../src/logic/duelRules.js';
import { createGauntlet, nextEncounter, tickGauntlet, setPlan, moveAnimal, duelShout, nextPreview } from '../src/logic/gauntlet.js';
import { makeSync, syncStep, syncPress, syncReceive, SYNC } from '../src/logic/liveSync.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import { applyGuestPick, stateHash } from '../src/logic/liveDuel.js';
import { defaultSave } from '../src/logic/meta.js';

const D0 = loadData();
const A = ['fox', 'rabbit', 'bear', 'tiger', 'eagle', 'dog'], B = ['wolf', 'rooster', 'bison', 'snake', 'crow', 'bighorn'];
const deck = (ids) => ids.map((id) => ({ id, stage: 'adult', build: null }));
function make({ mine = A, foe = B, bench = ['frog', 'ant'], foeBench = ['monkey', 'grasshopper'], live = false, seed = 77 } = {}) {
  const dd = duelData(D0, { deck: deck(foe), bench: foeBench, plan: 'front' }), D = dd.data;
  const s = createGauntlet(D, 'arena', seed, { pool: mine, levels: Object.fromEntries([...mine, ...bench].map((x) => [x, 99])), builds: {}, spells: [], plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: DUEL.need, foePlan: dd.foePlan, foeBench: dd.foeBench, bench, live }, prelude: true });
  return { s, D };
}
const fight = (s, D, on = () => {}) => { nextEncounter(s, D); for (let i = 0; i < 2000 && s.phase === 'fight'; i++) { tickGauntlet(s, D, 0.05); on(s); } };

test('작전은 물고 물림: 셋 다 이기는 상대 하나, 지는 상대 하나', () => {
  for (const p of DUEL_PLANS) {
    assert.equal(DUEL_PLANS.filter((q) => planAdv(p, q) === 1).length, 1); assert.equal(DUEL_PLANS.filter((q) => planAdv(p, q) === -1).length, 1);
    assert.equal(planAdv(p, p), 0); assert.equal(planAdv(planCounter(p), p), 1);
  }
  assert.equal(planAdv('hunt', 'front'), 1); assert.equal(planAdv('front', 'guard'), 1); assert.equal(planAdv('guard', 'hunt'), 1);
});

test('천적: 모든 종이 센 상대 둘 · 무서운 상대 하나 이상, 서로 천적인 짝은 없음, 까닭 글이 있음', () => {
  const P = dcfg(D0).prey, ids = D0.units.map((u) => u.id);
  assert.deepEqual(Object.keys(P).sort(), [...ids].sort());
  for (const a of ids) {
    assert.equal(Object.keys(P[a]).length, 2, a);
    assert.ok(ids.some((b) => P[b][a]), a + '를 이기는 동물');
    for (const [b, why] of Object.entries(P[a])) { assert.ok(ids.includes(b)); assert.ok(!P[b][a], `${a}↔${b}`); assert.ok(why.length > 4); assert.equal(preyTag(D0, [a], [b]), 1); assert.equal(preyTag(D0, [b], [a]), -1); }
  }
  assert.equal(preyPairs(D0, ['fox'], ['rooster', 'dog']).good.length, 1); assert.equal(preyPairs(D0, ['fox'], ['rooster', 'dog']).bad.length, 1);
});

test('싸움이 시작되면 두 작전을 맞대어 이긴 쪽 피해만 늘고, 천적을 때리면 더 아픔', () => {
  const { s, D } = make({ live: true });
  setPlan(s, D, 'hunt'); s.duel.foePlan = 'front';
  nextEncounter(s, D);
  assert.equal(s.duel.adv, 1); assert.ok(s.events.some((e) => e.type === 'duelPlan' && e.adv === 1));
  const u = s.field.find((x) => x.speciesId === 'fox'), prey = s.enemies.find((e) => e.animal === 'rooster'), other = s.enemies.find((e) => e.animal === 'bison');
  const k = (d) => duelHit(s, D, 'u', u, d);
  assert.ok(Math.abs(k(prey) / k(other) - (1 + dcfg(D).preyDmg / 100)) < 1e-9);
});

test('라운드를 진 쪽만 후보 한 마리와 바꿀 수 있고, 되돌리면 횟수가 돌아옴', () => {
  const { s, D } = make({ live: true });
  const swap = (i, seat) => moveAnimal(s, D, { where: 'bench', index: i }, { where: 'seat', index: seat });
  assert.equal(s.bench.filter(Boolean).length, 2);
  assert.equal(swap(0, s.field[0].seat).reason, 'duelBenchFirst');
  fight(s, D, (x) => { for (const u of x.field) u.hp = Math.min(u.hp, 1); });
  assert.equal(s.losses, 1); assert.equal(s.duel.swap.u, 1); assert.equal(s.duel.swap.e, 0);
  const out = s.field[0], inn = s.bench[0], seat = out.seat;
  assert.ok(swap(0, seat).ok); assert.ok(s.field.includes(inn) && !s.field.includes(out)); assert.equal(inn.hp, inn.maxHp);
  assert.equal(swap(1, s.field[1].seat).reason, 'duelBenchUsed');
  assert.ok(swap(0, seat).ok); assert.equal(s.duel.swap.u, 1); assert.ok(s.field.includes(out));
  assert.equal(moveAnimal(s, D, { where: 'seat', index: seat }, { where: 'bench', index: 2 }).reason, 'duelBenchPair');
});

test('이긴 쪽은 교체 없음 · 컴퓨터 덱은 지면 스스로 바꾸거나 그대로, 명단은 늘 여섯', () => {
  const { s, D } = make();
  fight(s, D, (x) => { for (const e of x.enemies) e.hp = Math.min(e.hp, 1); });
  assert.equal(s.wins, 1); assert.equal(s.duel.swap.u, 0);
  assert.equal(moveAnimal(s, D, { where: 'bench', index: 0 }, { where: 'seat', index: s.field[0].seat }).reason, 'duelBenchWinner');
  const p = s.plan[s.enc]; assert.equal(new Set(p.ids).size, 6); assert.equal(s.duel.foeBench.length, 2);
  assert.ok(p.ids.every((id) => p.seats[id] != null)); assert.ok(nextPreview(s, D));
  assert.ok(s.duel.last.win && s.duel.last.mine.length === 6);
});

test('함성: 라운드마다 한 번, 밀릴수록 많이 참', () => {
  const { s, D } = make({ live: true });
  nextEncounter(s, D);
  assert.equal(canShout(s, D, 'u'), false);
  while (s.phase === 'fight' && !canShout(s, D, 'u')) tickGauntlet(s, D, 0.05);
  const even = shoutHeal(s, D, 'u');
  for (const u of s.field) u.hp = u.maxHp * 0.3;
  assert.ok(shoutHeal(s, D, 'u') > even);
  const f0 = duelFracs(s).u; assert.ok(duelShout(s, D, 'u').ok); assert.ok(duelFracs(s).u > f0);
  assert.equal(duelShout(s, D, 'u').ok, false); assert.ok(canShout(s, D, 'e'));
});

test('막판에는 양쪽 피해가 커지고, 연전에는 대결 규칙이 없음', () => {
  const { s, D } = make({ live: true });
  nextEncounter(s, D); s.encTime = dcfg(D).heat.after + 5; tickGauntlet(s, D, 0.05);
  assert.ok(s.duel.heat > 0.2); assert.ok(s.events.some((e) => e.type === 'duelHeat'));
  assert.equal(duelHit({ duel: null }, D, 'u'), 1);
});

test('덱 코드에 후보가 담기고, 후보 없는 예전 코드도 그대로 읽힘', () => {
  const old = encodeDeck(deck(A), 'hunt', D0), now = encodeDeck(deck(A), 'hunt', D0, null, ['frog', 'ant']);
  assert.ok(now.startsWith(old)); assert.deepEqual(decodeDeck(now, D0).bench, ['frog', 'ant']); assert.deepEqual(decodeDeck(old, D0).bench, []);
  assert.deepEqual(decodeDeck(now, D0).deck.map((u) => u.id), A); assert.ok(now.length <= 40);
  assert.ok(decodeDeck(now.slice(0, -1) + (now.at(-1) === '1' ? '2' : '1'), D0).error, '확인 글자가 틀리면 오류');
  for (const f of presetFoes(D0)) assert.ok(!decodeDeck(f.code, D0).error);
  const S = defaultSave(D0), ids = new Set(myDuelDeck(S, D0).map((u) => u.id)); assert.ok(myDuelBench(S, D0).every((id) => !ids.has(id)));
});

test('실시간: 손님 교체·자리를 방장 판에 넣음', () => {
  const { s, D } = make({ live: true });
  fight(s, D, (x) => { for (const e of x.enemies) e.hp = Math.min(e.hp, 1); });
  const out = s.plan[s.enc].ids[0], inn = s.duel.foeBench[0];
  applyGuestPick(s, { plan: 'guard', swap: { out, in: inn }, seats: { [inn]: 8 } }, D);
  assert.ok(s.plan[s.enc].ids.includes(inn) && !s.plan[s.enc].ids.includes(out)); assert.equal(s.plan[s.enc].seats[inn], 8);
  assert.equal(foeSwap(s, D, s.plan[s.enc].ids[1], s.duel.foeBench[0]), false, '한 번만');
});

test('실시간 함성: 제때 닿든 늦게 닿든 두 기기 결과가 같음', () => {
  const { s, D } = make({ live: true }), snap = snapshotRun(s);
  const run = (delayA, delayB) => {
    const mk = () => { const st = restoreRun(snap, D); nextEncounter(st, D); return makeSync(st, D); };
    const a = mk(), b = mk(), mail = [], log = [];
    for (let i = 0; i < 60 * 70 && (a.state.phase === 'fight' || b.state.phase === 'fight'); i++) {
      if (i === 700) { const x = syncPress(a, 'u'); mail.push([i + delayA, b, x]); }
      if (i === 900) { const x = syncPress(b, 'e'); mail.push([i + delayB, a, x]); }
      for (const m of mail) if (m[0] === i) syncReceive(m[1], m[2]);
      syncStep(a); syncStep(b); a.state.events.length = 0; b.state.events.length = 0;
      if (i > 1200 && i % 60 === 0) log.push(stateHash(a.state) === stateHash(b.state));
    }
    return { a, b, log };
  };
  const fast = run(10, 12); assert.ok(fast.log.length > 3 && fast.log.every(Boolean)); assert.equal(fast.a.redo + fast.b.redo, 0);
  const late = run(SYNC.lead + 90, SYNC.lead + 150); assert.ok(late.log.every(Boolean)); assert.equal(late.a.redo, 1); assert.equal(late.b.redo, 1);
  assert.equal(stateHash(fast.a.state), stateHash(late.a.state), '늦게 닿아도 같은 결과'); assert.equal(late.a.state.wins, late.b.state.wins);
});

test('공정: 서로 다른 덱 24판에서 왼쪽 승률이 25~75%(예전 99%) — 벗어나면 tools/duel-sim.mjs로 다시 맞출 것', async () => {
  const { duel, decks } = await import('../tools/duel-sim.mjs');
  const ds = decks(12, 77); let w = 0;
  for (let i = 0; i < 12; i++) for (const j of [1, 5]) w += duel({ a: ds[i], b: ds[(i + j) % 12], seed: i * 131 + j }).win;
  assert.ok(w >= 6 && w <= 18, `왼쪽 ${w}/24`);
});
