// 싸우며 크기(2026-12-26): 제 일을 한 만큼 경험치, 고기 = 경험치 팩, 한 스테이지 안에서 이어짐
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, autoRun, botPick, addXp, takeReward, mealInfo } from '../src/logic/gauntlet.js';
import { XP, xpGain, xpOf, xpNeed, jobOf } from '../src/logic/growth.js';
const D = loadData(), ctx = { enemyHp: 1000, allyHp: 200, maxHp: 200, win: true, level: 1 };

test('제 일이 가장 크게 쳐짐: 같은 일을 해도 맡은 동물이 훨씬 많이 얻음', () => {
  const hit = { dmg: 420 }, wall = { taken: 100, block: 50 }, help = { heal: 100, buff: 50 };
  for (const [book, job] of [[hit, 'deal'], [wall, 'tank'], [help, 'aid']]) {
    const own = xpGain(book, job, ctx).gain;
    for (const other of ['deal', 'tank', 'aid']) if (other !== job) assert.ok(own > 1.6 * xpGain(book, other, ctx).gain, `${job} ${own} > ${other}`);
  }
  assert.deepEqual([jobOf('bruiser'), jobOf('skirm'), jobOf('ranged'), jobOf('support')], ['tank', 'deal', 'deal', 'aid']);
});
test('나가기만 하고 아무것도 안 하면 거의 안 크고, 끝없이 때려도 한도가 있음', () => {
  assert.ok(xpGain({}, 'deal', ctx).gain <= XP.base);
  assert.equal(xpGain({ dmg: 1e6 }, 'deal', ctx).gain, xpGain({ dmg: 1e7 }, 'deal', ctx).gain);
  assert.ok(xpGain({ dmg: 420 }, 'deal', { ...ctx, win: false }).gain < xpGain({ dmg: 420 }, 'deal', ctx).gain, '지면 조금 덜');
  assert.ok(xpGain({ dmg: 420 }, 'deal', { ...ctx, level: 8 }).gain > xpGain({ dmg: 420 }, 'deal', ctx).gain, '정든(레벨 높은) 종은 더 빨리');
});
test('경험치가 차면 자라고 남은 것은 다음 단계로, 다 자라면 0', () => {
  const s = createGauntlet(D, 'forest-1', 3), u = s.field[0];
  assert.equal(u.stage, 'young');
  const t = addXp(s, D, u, XP.need.young + 30); assert.deepEqual([t.stage, t.xp], ['teen', 30]);
  const a = addXp(s, D, t, 500); assert.deepEqual([a.stage, a.xp, xpNeed(a, D)], ['adult', 0, 0]);
  assert.ok(s.field.includes(a));
});
test('고기 하나 = 경험치 팩: 싸워서 쌓은 만큼 덜 먹어도 자람', () => {
  const s = createGauntlet(D, 'forest-1', 3); let t = addXp(s, D, s.field[0], XP.need.young + 110);
  assert.equal(mealInfo(t, D).left, 1); s.phase = 'regroup'; s.offer = { food: true, globe: [], taken: null };
  const r = takeReward(s, D, 'food', t.uid); assert.ok(r.grew); assert.equal(r.unit.stage, 'adult'); assert.equal(r.unit.xp, 0);
});
test('예전 저장(먹이 그릇 수)은 경험치로 이어짐', () => assert.equal(xpOf({ meals: 1 }, D), XP.meat));
test('한 스테이지 안에서 성장이 이어짐: 교전마다 줄지 않고, 모두 어린 동물로 시작', () => {
  const s = createGauntlet(D, 'forest-3', 11, { levels: Object.fromEntries(D.units.map((u) => [u.id, 9])) });
  assert.ok(s.field.every((u) => u.kind !== 'base' || u.stage === 'young'));
  const jobs = new Set(); let grew = 0;
  autoRun(s, D, (st, d) => { for (const r of st.xpLast ?? []) { if (r.score > 0) jobs.add(r.job); if (r.grew) grew++; assert.ok(r.grew || r.done || r.after >= r.before); } botPick(st, d); });
  assert.deepEqual([...jobs].sort(), ['aid', 'deal', 'tank']); assert.ok(grew >= 3, `자란 횟수 ${grew}`);
});
