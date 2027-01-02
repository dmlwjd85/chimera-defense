import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';
import { orderBase } from '../src/logic/bases.js';
import {
  operation,
  assessment,
  beginOperation,
  attackFactor,
  incomingFactor,
  siegeFactor,
  tickOperation,
  operationLoss,
} from '../src/logic/stageTactics.js';

const D = loadData();
function camp(n) {
  return G.createGauntlet(D, D.stages[n - 1].id, 471, { prelude: true, pool: [...D.config.roster.starter] });
}
function place(s, ...team) {
  s.seats = Array(9).fill(null);
  s.field = team.map(([sp, seat], i) => {
    const uid = i + 1;
    s.seats[seat] = uid;
    return {
      speciesId: sp,
      stats: D.unitById[sp],
      uid,
      seat,
      kind: 'base',
      stage: 'adult',
      hp: 100,
      maxHp: 100,
    };
  });
  return s;
}
function boss(n, ...team) {
  const s = place(camp(n), ...team);
  s.enc = s.plan.length - 1;
  s.hanta = {};
  beginOperation(s, G.stageStrategy(s));
  return s;
}

test('13곳마다 두 가지 실편성이 가능하며 다른 직업의 한 마리만으로는 부족하다', () => {
  const solutions = [
    ['dog0 rabbit3', 'dog2 fox8'],
    ['fox6 crow4', 'crow8 dog0'],
    ['dog1 rabbit7', 'wolf0 rooster3'],
    ['fox5 rabbit7', 'wolf4 dog0'],
    ['dog0 rooster8', 'fox0 dog8'],
    ['dog1 fox4', 'wolf0 eagle3'],
    ['dog1 rabbit7 fox5', 'dog1 monkey4 fox6'],
    ['rabbit6 fox3', 'rooster8 wolf2'],
    ['dog1 wolf7', 'dog0 crow6'],
    ['dog0 bear2 crow4', 'dog0 rooster8'],
    ['dog0 fox2', 'bear2 wolf0'],
    ['fox0 rooster8', 'wolf0 crow5'],
    ['dog1 fox0 rooster2', 'dog1 wolf0 fox5'],
  ];
  assert.equal(D.stages.length, solutions.length);
  assert.equal(new Set(D.stages.map((st) => operation(st.id).name)).size, 13);
  solutions.forEach((pairs, i) => {
    const paths = pairs.map((line, k) => {
      const s = place(camp(i + 1), ...line.split(' ').map((x) => [x.slice(0, -1), Number(x.slice(-1))]));
      if (i === 4 && k === 1) Object.assign(s.field[1], { stage: 'spirit', prefStance: 'support' });
      if (i === 11 && k === 0) s.field[0].stage = 'spirit';
      const op = G.stageStrategy(s);
      assert.ok(op.ready, s.stage.id + ' ' + line);
      assert.ok(!assessment(s.stage.id, [{ tags: 'TDSMKRPVC', seat: 1 }]).roles);
      return op.path;
    });
    assert.notEqual(paths[0], paths[1]);
  });
});

test('정찰은 저장 난수를 바꾸지 않으며 중반 전에는 불이익이 없다', () => {
  const s = camp(7),
    snap = snapshotRun(s);
  const op = G.stageStrategy(s);
  assert.equal(op.start, 6);
  assert.ok(!op.active);
  assert.equal(snapshotRun(s), snap);
  assert.deepEqual(G.stageStrategy(restoreRun(snap, D)), op);
  assert.ok(G.nextEncounter(s, D).ok);
  assert.equal(s.operation, null);
  assert.equal(attackFactor(s, {}), 1);
  for (const flag of ['hard', 'tier', 'special', 'endless', 'tutorial', 'lesson', 'daily', 'practice', 'duel'])
    assert.equal(G.stageStrategy({ ...s, [flag]: true }), null);
  assert.equal(G.stageStrategy({ ...s, campaignOrders: false }), null);
});
test('중앙 방어의 자리와 직업은 별도 판정한다. 대기석, 부상, 임시 지원은 출전으로 세지 않는다', () => {
  const s = place(camp(7), ['dog', 0], ['rabbit', 7], ['crow', 5]);
  const op = () => G.stageStrategy(s);
  assert.equal(op().roles, true);
  assert.equal(op().ready, false);
  const [tank, , ranged] = s.field;
  s.seats[0] = null;
  s.seats[1] = tank.uid;
  tank.seat = 1;
  assert.ok(op().ready);
  s.huntLoan = { uid: ranged.uid };
  assert.ok(!op().roles);
  s.huntLoan = null;
  ranged.resting = true;
  assert.ok(!op().roles);
  ranged.resting = false;
  s.bench[0] = s.field.pop();
  s.seats[5] = null;
  assert.deepEqual(op().help, [ranged.stats.name]);
});
test('키메라 곁일도 참여하지만 한 자리로 두 일을 동시에 채울 수 없다', () => {
  const s = place(camp(3), ['dog', 0], ['wolf', 1]);
  Object.assign(s.field[0], {
    kind: 'chimera',
    parts: ['dog', 'rabbit'],
    stats: { ...D.unitById.dog, jobs: ['tank', 'support'] },
  });
  assert.ok(G.stageStrategy(s).roles);
  assert.ok(!G.stageStrategy(s).ready);
  s.field.pop();
  assert.ok(!G.stageStrategy(s).roles);
});
test('첫 운영 보상에 없는 직업을 추천해도 사연 손님과 유전자 기억을 유지한다', () => {
  const s = place(camp(4), ['dog', 0], ['rabbit', 6]);
  s.enc = 2;
  s.pool = ['dog', 'rabbit', 'rooster'];
  s.slimeMemory = 'dog';
  s.offer = G.rollRewards(s, D, 'rabbit');
  assert.equal(s.offer.specialist, 'fox');
  assert.deepEqual(s.offer.globe.map((c) => c.speciesId).sort(), ['dog', 'fox', 'rabbit']);
});
test('수비, 돌격, 공세 전환은 전투 중의 실제 명령에 반응한다', () => {
  const a = boss(6, ['dog', 1], ['fox', 4]);
  a.hanta.q = 1;
  tickOperation(a);
  assert.ok(!a.operation.live);
  a.hanta.q = 2;
  tickOperation(a);
  assert.ok(a.operation.live);
  const b = boss(10, ['dog', 0], ['rooster', 8]);
  b.hanta.gate = { u: { hp: 100 }, e: { hp: 100 } };
  b.phase = 'fight';
  assert.ok(siegeFactor(b, { eid: 1 }) > 1);
  assert.ok(orderBase(b, 'u'));
  tickOperation(b);
  assert.ok(siegeFactor(b, { eid: 1 }) < 1);
  assert.equal(siegeFactor(b, { uid: 1 }), 1);
  const s = boss(13, ['dog', 1], ['fox', 0], ['rooster', 2]);
  assert.equal(s.operation.live, true);
  s.orders = { key: 'cycle' };
  for (const t of [1, 7, 13, 19]) {
    s.encTime = t;
    tickOperation(s);
    assert.equal(s.operation.live, t !== 13);
    if (t === 13) {
      s.hanta.target = 'u';
      tickOperation(s);
      assert.ok(s.operation.live);
      s.hanta.target = null;
    }
  }
});
test('양날개 매복은 5초마다 엄호 위치를 바꾸며 오배치 패인은 실제 방어량이 있을 때만 나온다', () => {
  const s = boss(11, ['dog', 0], ['wolf', 2]);
  const [up, down] = s.field;
  const damage = (u) => incomingFactor(s, u, G.styleOf);
  s.encTime = 2;
  assert.ok(damage(up) < damage(down));
  s.encTime = 6;
  assert.ok(damage(up) > damage(down));
  const miss = boss(11, ['dog', 1], ['wolf', 2]);
  assert.ok(attackFactor(miss, { boss: true }) < attackFactor(s, { boss: true }));
  assert.ok(siegeFactor(miss, up) < 1);
  assert.equal(operationLoss(miss), null);
  miss.operation.held = 100;
  assert.equal(operationLoss(miss).short, '배치');
  assert.equal(operationLoss(miss).tip, operation(s.stage.id).how);
});
test('5장 수탉과 개의 합성으로 연쇄 치유가 사라지면 공방에서 미리 경고한다', () => {
  const s = boss(5, ['bison', 0], ['dog', 1], ['rooster', 8]);
  const [, dog, rooster] = s.field;
  const plan = { a: dog, b: rooster, art: { kind: 'chimera', speciesId: 'auto_dog_rooster' } };
  const snap = snapshotRun(s);
  assert.match(G.fusionRisk(s, D, plan), /해빙 구조/);
  assert.equal(snapshotRun(s), snap);
  place(s, ['bison', 0], ['dog', 1], ['rooster', 8], ['grasshopper', 6]);
  assert.equal(G.fusionRisk(s, D, plan), null);
});
test('다친 탱커가 돌아오면 해빙 구조를 쓸 수 있게 치유사를 제안한다', () => {
  const s = place(camp(5), ['dog', 0], ['bison', 1]);
  s.enc = 11;
  s.prelude = false;
  s.pool = ['dog', 'bison', 'grasshopper', 'rooster'];
  for (const u of s.field) u.resting = true;
  const offer = G.rollRewards(s, D, null);
  assert.equal(offer.specialist, 'grasshopper');
});
test('출전 직전의 판정을 잠근다. 정비 중 변경한 배치와 전투의 판정이 같다', () => {
  const s = camp(3);
  s.prelude = false;
  s.enc = 6;
  const preview = G.stageStrategy(s);
  assert.ok(G.nextEncounter(s, D).ok);
  assert.equal(s.operation.ready, preview.ready);
  assert.equal(s.operation.roles, preview.roles);
  const before = { ...s.operation };
  for (let i = 0; i < 35; i++) G.tickGauntlet(s, D, 0.05);
  assert.equal(s.operation.ready, before.ready);
  assert.deepEqual(s.operation.ids, before.ids);
});
test('마지막 성문 공세를 방치한 뒤에도 늦은 방어 명령으로 반격할 수 있다', () => {
  const s = boss(13, ['dog', 1], ['fox', 0], ['rabbit', 2]);
  assert.equal(s.operation.live, true);
  s.orders = { key: 'cycle' };
  for (const t of [12, 15.5, 18.5]) {
    s.encTime = t;
    tickOperation(s);
    assert.equal(s.operation.live, false);
  }
  s.hanta.target = 'u';
  tickOperation(s);
  assert.equal(s.operation.live, true);
});
