// 상세보기 · 마력 표시 · 정비 돈 오류 · 6마리 목록 · 추천 배치 (2026-11-29)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, tickGauntlet, takeReward, buyExtraReward, extraCost } from '../src/logic/gauntlet.js';
import { spendMsg } from '../src/logic/spendMsg.js';

const D = loadData();
const fightOut = (st) => { let n = 0; while (st.phase === 'fight' && n++ < 2000) { tickGauntlet(st, D, 0.1); st.events.length = 0; } };

function regroupWithReward(seed = 21) {
  const st = createGauntlet(D, 'forest-3', seed, {});
  st.charging = false; tickGauntlet(st, D, 0.5);
  fightOut(st);
  assert.equal(st.phase, 'regroup');
  assert.ok(st.offer, '보상이 열림');
  return st;
}

test('돈 오류 재현: 하나 더를 다 쓴 뒤엔 금화가 충분해도 "더 못 고름"이지 "금화 부족"이 아님', () => {
  const st = regroupWithReward();
  st.gold = 9999;
  const kind = ['food', 'globe', 'relic'].find((k) => st.offer[k] && st.offer.dropped !== k);
  const arg = kind === 'food' ? st.field[0].uid : kind === 'globe' ? 0 : st.offer.relic[0].id;
  assert.ok(takeReward(st, D, kind, arg).ok);
  const max = D.config.gauntlet.extraMax ?? 2;
  for (let i = 0; i < max; i++) {
    const r = buyExtraReward(st, D);
    assert.ok(r.ok, `${i + 1}번째 하나 더`);
    st.offer.taken = 'food';   // 다시 하나를 고른 것으로 침(여기서 보려는 건 '하나 더' 상한)
  }
  assert.ok(st.gold >= extraCost(st, D), '금화는 충분한데');
  const r = buyExtraReward(st, D);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'max');
  const msg = spendMsg('extra', r.reason);
  assert.ok(!/모자|부족/.test(msg), `"${msg}"가 금화 부족처럼 보이면 안 됨`);
});

test('돈 오류: 진짜 금화가 모자랄 때만 "금화가 모자람"', () => {
  const st = regroupWithReward(22);
  st.gold = 0;
  const kind = ['food', 'globe', 'relic'].find((k) => st.offer[k] && st.offer.dropped !== k);
  assert.ok(takeReward(st, D, kind, kind === 'food' ? st.field[0].uid : kind === 'globe' ? 0 : st.offer.relic[0].id).ok);
  const r = buyExtraReward(st, D);
  assert.equal(r.reason, 'gold');
  assert.match(spendMsg('extra', r.reason), /모자/);
});

test('돈 오류: 떠돌이 상점 새로 진열 값은 한 곳(REROLL_COST)에서 — 글자와 실제 값이 같음', async () => {
  const M = await import('../src/logic/meta.js');
  assert.equal(typeof M.SHOP_REROLL_COST, 'number');
  const save = M.defaultSave(D); save.deck = ['bear', 'tiger', 'eagle'];
  save.pouch = M.SHOP_REROLL_COST - 1;
  assert.equal(M.rerollShop(save, D).ok, false);
  save.pouch = M.SHOP_REROLL_COST;
  assert.ok(M.rerollShop(save, D).ok);
  assert.equal(save.pouch, 0);
});

test('돈 오류: 알 수 없는 사유는 "금화 부족"이라고 하지 않음', () => {
  for (const kind of ['extra', 'train', 'heal', 'healAll', 'treat', 'reroll', 'shop', 'shopReroll']) {
    for (const reason of ['max', 'noOffer', 'notTaken', 'notFound', 'full', 'notRegroup', 'taken', 'dropped', 'whatever']) {
      assert.ok(!/모자|부족/.test(spendMsg(kind, reason)), `${kind}/${reason}`);
    }
    assert.match(spendMsg(kind, 'gold'), /모자|부족/, `${kind}/gold`);
  }
});

test('마법: 모든 마법에 마력 소모량이 숫자로 있고, 화면 글자도 그 값(특성으로 줄면 줄어든 값)', async () => {
  const { spellCost } = await import('../src/logic/spells.js');
  const list = D.config.spells.list;
  assert.ok(list.length >= 3);
  const st = createGauntlet(D, 'forest-1', 5, {});
  for (const def of list) {
    assert.ok(Number.isFinite(def.cost) && def.cost > 0, `${def.id} 마력`);
    assert.equal(spellCost(st, D, def), def.cost, '특성이 없으면 기본값');
  }
  const src = (await import('node:fs')).readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
  assert.match(src, /마력 \$\{mp\}/, '전투 마법 단추에 마력 숫자');
});
