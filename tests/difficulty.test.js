// 난이도 올림(2026-12-18 사용자 "이것 때문에 쉬워지지 않게 난이도 점검해주고 전체적으로 어렵게 … 머리 쓰면서 깨는 맛"):
// 적 체력·공격(config.difficulty.enemyHp·enemyAttack)을 올리되 보스는 그 일부만(bossHp·bossAttack), 첫 스테이지 보통 난이도는 덜(firstStage).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadRaw, loadData } from './helpers.js';
import { buildData } from '../src/logic/data.js';
import { createGauntlet, startEncounter } from '../src/logic/gauntlet.js';
import { mcfg } from '../src/logic/matchup.js';

const dataWith = (edit) => { const raw = loadRaw(); edit(raw.config); return buildData(raw); };
/** 그 스테이지의 첫 교전(which 'first') 또는 보스 교전('boss')에 나오는 적들: [{ id, boss, hp, atk }] */
const foes = (D, stage, which, opts = {}) => {
  const s = createGauntlet(D, stage, 7, opts);
  s.prelude = false;
  if (which === 'boss') s.enc = s.plan.length - 1;
  startEncounter(s, D);
  return s.enemies.map((e) => ({ id: e.id, boss: !!D.enemyById[e.id]?.boss, hp: e.maxHp, atk: e.attack }));
};
const near = (got, want, slack, msg) => assert.ok(Math.abs(got - want) <= slack, `${msg}: ${got} (바라는 값 ${want})`);

test('bosses take only their own share of the raise; other enemies are untouched by it', () => {
  const full = dataWith((c) => { c.difficulty.bossHp = 1; c.difficulty.bossAttack = 1; });
  const half = dataWith((c) => { c.difficulty.bossHp = 0.5; c.difficulty.bossAttack = 0.5; });
  const a = foes(full, 'forest-2', 'boss'), b = foes(half, 'forest-2', 'boss');
  assert.equal(a.length, b.length);
  assert.ok(a.some((e) => e.boss), '보스 교전에 보스가 있어야 함');
  a.forEach((e, i) => {
    assert.equal(b[i].id, e.id);
    if (e.boss) { near(b[i].hp / e.hp, 0.5, 0.02, `${e.id} 보스 체력 비율`); near(b[i].atk, e.atk * 0.5, 1, `${e.id} 보스 공격`); }
    else assert.deepEqual(b[i], e, `${e.id}: 보스가 아닌 적은 그대로`);
  });
  assert.deepEqual(foes(half, 'forest-2', 'first'), foes(full, 'forest-2', 'first'), '보스 없는 교전은 그대로');
});

test('the first stage on normal difficulty is eased; later stages and hard mode are not', () => {
  const plain = dataWith((c) => { c.difficulty.firstStage = { hp: 1, attack: 1 }; });
  const eased = dataWith((c) => { c.difficulty.firstStage = { hp: 0.5, attack: 0.5 }; });
  const a = foes(plain, 'forest-1', 'first'), b = foes(eased, 'forest-1', 'first');
  assert.ok(a.length && a.length === b.length);
  a.forEach((e, i) => { near(b[i].hp / e.hp, 0.5, 0.05, `${e.id} 체력 비율`); assert.ok(b[i].atk <= e.atk, `${e.id} 공격`); });
  { const x = foes(plain, 'forest-1', 'boss').find((e) => e.boss), y = foes(eased, 'forest-1', 'boss').find((e) => e.boss); near(y.hp / x.hp, 0.5, 0.02, '첫 스테이지 보스 체력 비율'); }
  assert.deepEqual(foes(eased, 'forest-2', 'first'), foes(plain, 'forest-2', 'first'), '둘째 스테이지부터는 그대로');
  assert.deepEqual(foes(eased, 'forest-1', 'first', { hard: true }), foes(plain, 'forest-1', 'first', { hard: true }), '하드는 첫 스테이지도 그대로');
  const none = dataWith((c) => { delete c.difficulty.firstStage; delete c.difficulty.bossHp; delete c.difficulty.bossAttack; });
  assert.deepEqual(foes(none, 'forest-1', 'first'), foes(plain, 'forest-1', 'first'), '값이 없으면 1배');
});

test('shipped numbers: enemies are raised, bosses less than the rest, the first stage least, and the matchup numbers come from config', () => {
  const D = loadData(), d = D.config.difficulty;
  assert.ok(d.enemyHp > 1 && d.enemyAttack >= 1);
  assert.ok(d.bossHp > 0 && d.bossHp <= 1 && d.bossAttack > 0 && d.bossAttack <= 1, '보스는 다른 적보다 덜 올림');
  assert.ok(d.firstStage.hp > 0 && d.firstStage.hp <= 1 && d.firstStage.attack > 0 && d.firstStage.attack <= 1, '첫 스테이지 보통 난이도는 덜 올림');
  const m = mcfg(D);
  assert.equal(m.hitStrong, D.config.matchup.hitStrong);
  assert.equal(m.hitWeak, D.config.matchup.hitWeak);
  assert.ok(m.hitStrong > 1 && m.hitWeak < 1 && m.hitWeak > 0);
});
