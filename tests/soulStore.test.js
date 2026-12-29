import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet } from '../src/logic/gauntlet.js';
import { defaultSave, settleRun, writeSave, loadSave } from '../src/logic/meta.js';
import { wallet, training, activeCover, storeAction, creditClear } from '../src/logic/soulStore.js';
import { pickSource } from '../src/logic/cloud.js';

const D = loadData();
const god = { hard: true, tier: 'god' };
const run = opts => createGauntlet(D, 'forest-1', 71, opts);
function finish(save, opts, result = 'clear') {
  const state = run(opts);
  Object.assign(state, { result, wins: result === 'clear' ? state.plan.length : 3, time: 120 });
  return settleRun(save, state, D);
}

test('신계 최초·반복 보상과 패배 시 교전 누적', () => {
  const save = defaultSave();
  for (const [result, gain] of [['lose', 0], ['clear', 10], ['clear', 3]]) {
    const before = wallet(save);
    const reward = finish(save, god, result);
    assert.equal(reward.sealGain, gain);
    assert.equal(reward.soulGain, wallet(save).soul - before.soul);
  }
  assert.equal(wallet(save).seal, 13);
  assert.equal(save.soulStore.soul, 20);
  assert.equal(training(save).wins, 19);
});

test('일반 난이도별 반복 보상과 도전 제외', () => {
  const save = defaultSave();
  for (const opts of [{}, { hard: true }, { tier: 'hardcore', hard: true }]) finish(save, opts);
  for (const special of ['endless', 'daily']) creditClear(save, { ...run(god), special, result: 'clear' }, true);
  assert.equal(save.soulStore.soul, 12);
  assert.equal(wallet(save).seal, 0);
});

test('기존 업적과 신계 기록 소급, 중복 구매 및 잔액 부족 차단', () => {
  const save = defaultSave();
  save.achievements = ['a', 'a', 'b'];
  save.stages = Object.fromEntries(D.stages.slice(0, 3).map(s => [s.id, { god: true }]));
  assert.deepEqual(wallet(save), { soul: 44, seal: 30 });
  assert.ok(training(save, D).level);
  const buy = id => storeAction(save, { type: 'buy', id }, () => true);
  assert.ok(buy('guardians'));
  assert.equal(buy('frost'), null);
  assert.ok(buy('frost'));
  assert.deepEqual(wallet(save), { soul: 44, seal: 20 });
});

test('저장 실패 시 미차감, 재접속 후 보유·장착 유지와 클라우드 충돌', () => {
  const save = defaultSave(), db = new Map();
  const storage = { setItem: (k, v) => db.set(k, v), getItem: k => db.get(k), removeItem: k => db.delete(k) };
  const buy = { type: 'buy', id: 'moon' };
  assert.ok(storeAction(save, buy, () => false));
  assert.equal(wallet(save).soul, 40);
  assert.equal(storeAction(save, buy, next => writeSave(storage, next)), null);
  const copy = loadSave(storage);
  assert.equal(activeCover(copy).id, 'moon');
  assert.equal(wallet(copy).soul, 0);
  assert.equal(pickSource(defaultSave(), copy), 'download');
  assert.equal(storeAction(copy, { type: 'default' }, () => true), null);
  assert.equal(activeCover(copy), undefined);
  assert.equal(pickSource(save, copy), 'ask');
  assert.equal(storeAction(copy, { type: 'equip', id: 'moon' }, () => true), null);
  assert.equal(wallet(copy).soul, 0);
});

test('수련은 20승부터 선택, 400승 상한, 신계 적 체력·공격력 감소, 도전 제외', () => {
  const save = { stats: { encWins: 19 } };
  const toggle = () => storeAction(save, { type: 'assist' }, () => true);
  assert.ok(toggle());
  save.stats.encWins++;
  assert.equal(training(save).reduction, 0);
  assert.equal(toggle(), null);
  assert.equal(training(save).reduction, 2);
  save.stats.encWins = 200;
  assert.equal(training(save).reduction, 20);
  save.stats.encWins = 500;
  const trainingPct = training(save).reduction;
  assert.equal(trainingPct, 40);
  const regular = run(god), easy = run({ ...god, trainingPct });
  assert.ok(regular.enemies.length);
  regular.enemies.forEach((enemy, i) => {
    for (const key of ['attack', 'maxHp']) assert.ok(Math.abs(easy.enemies[i][key] - enemy[key] * 0.6) <= 1.5, `${key} ${easy.enemies[i][key]} / ${enemy[key]}`);      // 한타 전장이 적을 한 번 더 세게 하며 반올림
  });
  for (const opts of [{ endless: true }, { daily: { rule: regular.godRule } }, { duel: true }]) {
    assert.equal(run({ ...opts, trainingPct }).trainingPct, 0);
  }
});

test('신계 13곳과 반복 2회로 신계 테마 전부 수집 가능', () => {
  const save = defaultSave();
  save.stages = Object.fromEntries(D.stages.slice(0, 13).map(s => [s.id, { god: true }]));
  assert.equal(wallet(save).seal, 130);
  finish(save, god);
  finish(save, god);
  for (const id of ['frost', 'guardians', 'dawn']) {
    assert.equal(storeAction(save, { type: 'buy', id }, () => true), null);
  }
  assert.equal(wallet(save).seal, 0);
  assert.equal(activeCover(save).id, 'dawn');
});

test('13스테이지 완주 보상은 과거 저장에도 열리고 재화나 영수증을 사용하지 않는다', async () => {
  const { FINALE } = await import('../src/logic/soulStore.js');
  const save = defaultSave();
  const select = () => storeAction(save, { type: 'equip', id: FINALE.id }, () => true, D);
  assert.ok(select());
  save.stages['stage-13'] = { cleared: true, stars: 1 };
  const money = wallet(save);
  assert.equal(select(), null);
  assert.equal(activeCover(save), FINALE);
  assert.deepEqual(wallet(save), money);
  assert.deepEqual(save.soulStore.owned, {});
  assert.equal(storeAction(save, { type: 'default' }, () => true, D), null);
  assert.equal(activeCover(save), undefined);
});
