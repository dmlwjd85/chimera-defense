import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { snapshotRun, restoreRun, runSaveDue, keepRun, savedRunOf, savedRegroup, savedRunKinds, clearRun, RUN_SAVE_AT } from '../src/logic/runSave.js';
import { defaultSave } from '../src/logic/meta.js';

const D = loadData();
const playTo = (st, n) => {
  let guard = 0;
  while (st.enc < n && st.phase !== 'ended' && guard++ < 200) {
    while (st.phase === 'fight') { G.tickGauntlet(st, D, 0.1); st.events.length = 0; }
    if (st.phase !== 'regroup' || st.enc >= n) break;
    if (st.offer && !st.offer.taken) G.botPick(st, D);
    G.botRegroup(st, D); G.nextEncounter(st, D);
  }
  while (st.phase === 'fight') { G.tickGauntlet(st, D, 0.1); st.events.length = 0; }
};

test('6웨이브 저장: 저장한 판을 되살려 끝까지 하면 저장 안 한 판과 똑같이 흘러감', () => {
  // 여섯 번째 정비까지 살아남는 판으로 견줌(전투 규칙을 고치면 씨앗이 바뀔 수 있음)
  const mk = (seed) => G.createGauntlet(D, 'forest-2', seed, { pool: ['dog', 'bighorn', 'fox', 'rabbit', 'crow', 'rooster'], levels: Object.fromEntries(D.units.map((u) => [u.id, 8])) });
  let a; for (let seed = 321; seed < 345; seed++) { a = mk(seed); playTo(a, RUN_SAVE_AT); if (a.phase === 'regroup') break; }
  assert.equal(a.phase, 'regroup'); assert.equal(a.enc, RUN_SAVE_AT);
  assert.ok(runSaveDue(a)); assert.ok(!runSaveDue(a, { tut: true }));
  const save=defaultSave();
  keepRun(save,a);
  assert.equal(savedRegroup(save,D).enc,RUN_SAVE_AT);
  const raw = snapshotRun(a);
  assert.ok(raw.length < 200000, `저장 크기 ${raw.length}`);
  const b = restoreRun(JSON.parse(JSON.stringify(raw)), D);
  assert.equal(b.stage.id, 'forest-2'); assert.equal(b.enc, a.enc); assert.equal(b.field.length, a.field.length);
  playTo(a, 99); playTo(b, 99);
  assert.equal(b.phase, 'ended'); assert.equal(b.result, a.result); assert.equal(b.enc, a.enc); assert.equal(b.gold, a.gold);
});

test('기록에 넣고 · 찾고 · 지움', () => {
  const st = G.createGauntlet(D, 'forest-2', 9, { pool: ['dog', 'fox', 'rabbit'], levels: {} });
  const sv = defaultSave();
  keepRun(sv, st);
  assert.equal(savedRunOf(sv, 'forest-2').stageId, 'forest-2');
  assert.equal(savedRunOf(sv, 'forest-3'), null);
  assert.ok(restoreRun(sv.runSave.snap, D));
  clearRun(sv); assert.equal(savedRunOf(sv), null);
  assert.equal(restoreRun('{깨짐', D), null);
});

test('접속 시 잘못된 정비 기록이나 전투 중 스냅샷은 자동으로 열거나 삭제하지 않는다',()=>{
  const s=defaultSave();
  keepRun(s,G.createGauntlet(D,'forest-2',9));
  assert.equal(savedRegroup(s,D),null);
  for (const snap of ['{깨짐','{}',JSON.stringify({stageId:'forest-2',mode:'gauntlet',phase:'regroup'})]) {
    s.runSave.snap=snap;
    assert.equal(savedRegroup(s,D),null);
    assert.equal(s.runSave.snap,snap);
  }
});

test('이어 할 판의 덱이 지금 덱과 달라도 그 판 동물의 그림을 미리 받는다(예전 도트로 나오지 않게)', () => {
  const sv = defaultSave(), st = G.createGauntlet(D, 'forest-2', 9, { pool: ['dog', 'bison', 'wolf'] }); playTo(st, 2); keepRun(sv, st);
  const k = savedRunKinds(sv, 'forest-2'); assert.deepEqual([...k.pool].sort(), ['bison', 'dog', 'wolf']); assert.ok(k.units.length); for (const u of st.field) for (const id of u.kind === 'chimera' ? [u.id, ...u.parts] : [u.speciesId]) assert.ok(k.units.includes(id), id);
  assert.deepEqual(savedRunKinds(sv, 'forest-3'), { pool: [], units: [] }); sv.runSave.snap = '{깨짐'; assert.deepEqual(savedRunKinds(sv, 'forest-2'), { pool: [], units: [] }); assert.deepEqual(savedRunKinds(defaultSave(), 'forest-2'), { pool: [], units: [] });
});
