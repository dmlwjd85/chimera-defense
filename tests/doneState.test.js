import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadData } from './helpers.js';
import { defaultSave } from '../src/logic/meta.js';
import { dailyOf } from '../src/logic/gauntlet.js';
import {
  VIEW, actionView, doneLabel, isShown, showAttention, isDone,
  unitTrainDone, fieldTrainView, unitTrainView, trainHintText,
  healAllView, extraRewardView, goldSpendHint,
  talentsView, shopView, shopItemView, favorView,
  unlockKeyDone, hintAvailable, unlockRowView, hintUnlockView, unlocksView,
  dailyChallengeAttention,
} from '../src/logic/doneState.js';

const D = loadData();

const unit = (extra = {}) => ({ uid: 1, trained: 0, hp: 100, maxHp: 100, resting: false, stage: 'adult', kind: 'base', ...extra });

describe('완료 표시 규칙', () => {
  it('actionView: 다 한 다시 볼 메뉴는 done, 한 번뿐인 안내는 hide', () => {
    assert.equal(actionView({ done: true, prompt: false }), VIEW.DONE);
    assert.equal(actionView({ done: true, prompt: true }), VIEW.HIDE);
    assert.equal(actionView({ done: false, afford: true }), VIEW.OPEN);
    assert.equal(actionView({ done: false, afford: false }), VIEW.WAIT);
    assert.equal(isShown(VIEW.HIDE), false);
    assert.equal(isShown(VIEW.DONE), true);
    assert.equal(showAttention(VIEW.OPEN), true);
    assert.equal(showAttention(VIEW.WAIT), false);
    assert.equal(isDone(VIEW.DONE), true);
  });

  it('doneLabel은 완료 ✔를 붙이고 겹쳐 쓰지 않음', () => {
    assert.equal(doneLabel('🔨 단련'), '🔨 단련 완료 ✔');
    assert.equal(doneLabel('🔨 단련 완료 ✔'), '🔨 단련 완료 ✔');
    assert.equal(doneLabel('정 붙이기', { mark: false }), '정 붙이기 완료');
    assert.equal(doneLabel('', { short: true }), '완료 ✔');
  });

  it('출전 동물을 다 단련하면 안내만 완료, 메뉴 항목은 숨김', () => {
    const a = unit({ uid: 1, trained: 3 }), b = unit({ uid: 2, trained: 3 });
    const half = unit({ uid: 3, trained: 1 });
    const s = { field: [a, b], gold: 80 };
    assert.equal(unitTrainDone(a, D), true);
    assert.equal(fieldTrainView(s, D), VIEW.DONE);
    assert.equal(trainHintText(s, D), '🔨 단련 완료 ✔');
    assert.equal(unitTrainView(a, s, D), VIEW.HIDE);
    const s2 = { field: [a, half], gold: 80 };
    assert.equal(fieldTrainView(s2, D), VIEW.OPEN);
    assert.match(trainHintText(s2, D), /동물을 눌러/);
    assert.equal(unitTrainView(half, s2, D), VIEW.OPEN);
    assert.equal(unitTrainView(a, s2, D), VIEW.HIDE);
    assert.equal(fieldTrainView({ field: [] }, D), VIEW.HIDE);
  });

  it('체력이 가득이면 치료는 완료, 하나 더를 다 쓰면 완료', () => {
    const u = unit({ hp: 100, maxHp: 100 });
    const full = { field: [u], gold: 80, phase: 'regroup', offer: { taken: 'relic', bought: 2 } };
    assert.equal(healAllView(full, D), VIEW.DONE);
    const hurt = { field: [unit({ hp: 10, maxHp: 100 })], gold: 80, phase: 'regroup' };
    assert.equal(healAllView(hurt, D), VIEW.OPEN);
    assert.equal(extraRewardView(full, D), VIEW.DONE);
    assert.equal(extraRewardView({ offer: { taken: 'relic', bought: 0 }, gold: 80 }, D), VIEW.OPEN);
    assert.equal(extraRewardView({ offer: { bought: 0 }, gold: 80 }, D), VIEW.HIDE);
  });

  it('단련과 하나 더를 다 쓰면 금화 안내를 끄고, 하나만 남으면 그것만 권함', () => {
    const trained = { field: [unit({ trained: 3 })], gold: 80, offer: { taken: 'relic', bought: 2 } };
    assert.equal(goldSpendHint(trained, D), null);
    const onlyTrain = { field: [unit({ trained: 0 })], gold: 80, offer: { taken: 'relic', bought: 2 } };
    assert.match(goldSpendHint(onlyTrain, D), /단련에 써 봐요/);
    const onlyExtra = { field: [unit({ trained: 3 })], gold: 80, offer: { taken: 'relic', bought: 0 } };
    assert.match(goldSpendHint(onlyExtra, D), /하나 더에 써 봐요/);
    const both = { field: [unit({ trained: 0 })], gold: 80, offer: { taken: 'relic', bought: 0 } };
    assert.match(goldSpendHint(both, D), /단련이나/);
    assert.equal(goldSpendHint({ ...both, gold: 10 }, D), null);
  });

  it('별자리 나무는 모두 찍으면 완료, 조각이 모자라면 완료가 아님', () => {
    const save = defaultSave();
    assert.equal(talentsView(save, D), VIEW.WAIT);
    save.shards = 99;
    assert.equal(talentsView(save, D), VIEW.OPEN);
    const ids = [];
    for (const b of D.talents.branches) for (const n of b.nodes) {
      const max = n.max ?? D.talents.maxRank ?? 1;
      for (let i = 0; i < max; i++) ids.push(n.id);
    }
    save.talents = ids; save.shards = 0;
    assert.equal(talentsView(save, D), VIEW.DONE);
  });

  it('상점: 다 샀고 새로 진열 값도 없으면 완료, 산 물건은 완료', () => {
    const save = defaultSave();
    save.pouch = 0;
    assert.equal(shopView(save), VIEW.WAIT);
    save.pouch = 40;
    assert.equal(shopView(save), VIEW.OPEN);
    save.shop = { items: [
      { price: 30, sold: true }, { price: 25, sold: true }, { price: 40, sold: true },
    ] };
    save.pouch = 5;
    assert.equal(shopView(save), VIEW.DONE);
    save.pouch = 20;
    assert.equal(shopView(save), VIEW.OPEN); // 새로 진열 가능
    assert.equal(shopItemView({ sold: true }), VIEW.DONE);
    assert.equal(shopItemView({ sold: false, price: 30 }), VIEW.OPEN);
  });

  it('정 붙이기를 끝까지 하면 완료, 아직 못 본 동물은 숨김', () => {
    const save = defaultSave();
    const id = D.units[0].id;
    assert.equal(favorView(save, D, id), VIEW.HIDE);
    save.codex.units = [id];
    save.essence = 0;
    assert.equal(favorView(save, D, id), VIEW.WAIT);
    save.essence = 99;
    assert.equal(favorView(save, D, id), VIEW.OPEN);
    save.favor = { [id]: D.config.favor.max };
    assert.equal(favorView(save, D, id), VIEW.DONE);
  });

  it('해금 칸이 최대이고 힌트가 없으면 완료(세이브를 바꾸지 않음)', () => {
    const save = defaultSave();
    const startN = D.config.unlocks.startGold.costs.length;
    const benchN = D.config.unlocks.bench.costs.length;
    assert.equal(unlockKeyDone(save, D, 'startGold'), false);
    assert.equal(unlockRowView(save, D, 'startGold'), VIEW.WAIT);
    save.essence = 999;
    assert.equal(unlockRowView(save, D, 'startGold'), VIEW.OPEN);
    save.unlocks.startGold = startN;
    save.unlocks.bench = benchN;
    assert.equal(unlockKeyDone(save, D, 'startGold'), true);
    assert.equal(unlockRowView(save, D, 'startGold'), VIEW.DONE);
    const before = JSON.stringify(save.hints);
    const left = hintAvailable(save, D);
    assert.equal(JSON.stringify(save.hints), before);
    if (left) {
      assert.equal(hintUnlockView(save, D), VIEW.OPEN);
      assert.equal(unlocksView(save, D), VIEW.OPEN);
      save.codex.recipes = D.recipes.map((r) => r.id);
      assert.equal(hintAvailable(save, D), false);
    }
    save.codex.recipes = D.recipes.map((r) => r.id);
    save.hints = Object.fromEntries(D.recipes.map((r) => [r.id, [...r.parts]]));
    assert.equal(hintAvailable(save, D), false);
    assert.equal(hintUnlockView(save, D), VIEW.DONE);
    assert.equal(unlocksView(save, D), VIEW.DONE);
  });

  it('일일 도전은 오늘 깼어도 다시 할 수 있어 완료 대신 알림만 끔', () => {
    const save = defaultSave();
    const now = Date.now();
    assert.equal(dailyChallengeAttention(save, D, now, 3), true);
    const dy = dailyOf(now, D, 3);
    save.daily = { day: dy.day, cleared: true };
    assert.equal(dailyChallengeAttention(save, D, now, 3), false);
  });
});
