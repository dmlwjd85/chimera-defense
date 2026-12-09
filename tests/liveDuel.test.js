// 실시간 대결(2026-12-09): 라운드 번호 · 손님 자리 넣기 · 같은 판에서 고정 간격이면 결과가 같음
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from '../tools/sim.mjs';
import { presetFoes, duelData, DUEL } from '../src/logic/duel.js';
import { liveRound, applyGuestPick, stateHash, liveSetup, LIVE } from '../src/logic/liveDuel.js';
import { createGauntlet, nextEncounter, tickGauntlet } from '../src/logic/gauntlet.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';

const D0 = loadData();
const P = presetFoes(D0);

function setup() {
  const st = liveSetup({ host: { deck: P[1].code }, guest: { deck: P[2].code } }, D0);
  assert.ok(!st.error);
  const dd = duelData(D0, st.foe), D = dd.data;
  const s = createGauntlet(D, 'arena', 4242, { pool: st.host.deck.map((x) => x.id), levels: {}, builds: {}, spells: [], plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: DUEL.need, foePlan: dd.foePlan }, prelude: true });
  return { s, D };
}

test('라운드 번호와 손님 자리 넣기(잘못된 칸·겹침은 버림)', () => {
  const { s } = setup();
  assert.equal(liveRound(s), 1);
  const ids = s.plan[s.enc].ids;
  applyGuestPick(s, { plan: 'guard', seats: { [ids[0]]: 8, [ids[1]]: 8, bogus: 1, [ids[2]]: 99 } });
  assert.equal(s.duel.foePlan, 'guard');
  assert.equal(s.plan[s.enc].seats[ids[0]], 8);
  assert.notEqual(s.plan[s.enc].seats[ids[1]], 8, '같은 칸 두 번은 안 됨');
});

test('같은 판 글에서 고정 간격으로 돌리면 두 기기 결과가 같음', () => {
  const { s, D } = setup();
  const snap = snapshotRun(s);
  const run = () => { const st = restoreRun(snap, D); nextEncounter(st, D); const log = []; for (let i = 0; i < 60 * 40 && st.phase === 'fight'; i++) { tickGauntlet(st, D, LIVE.step); if (i % 60 === 0) log.push(stateHash(st)); } return { log, w: st.wins, l: st.losses, phase: st.phase }; };
  assert.deepEqual(run(), run());
});
