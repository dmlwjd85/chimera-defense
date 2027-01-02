import assert from 'node:assert/strict';
import test from 'node:test';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { prepAnimal } from '../src/logic/prepAnimal.js';
import { meterPull, newMeter } from '../src/logic/meter.js';
import {
  supportCast,
  tickProfessions,
  coverArea,
  protect,
  tankUltimate,
  groupCast,
  weaponHit,
  cadence,
  activeJobs,
} from '../src/logic/professions.js';

const D = loadData();
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);
const make = (uid, speciesId, hp = 100) => ({
  uid,
  speciesId,
  hp,
  maxHp: 100,
  kind: 'base',
  stats: { range: 1 },
});
function party(sp) {
  const by = make(1, sp),
    a = make(2, 'dog', 10),
    b = make(3, 'wolf', 20),
    c = make(4, 'tiger', 30);
  const s = { rb: {}, hanta: {}, field: [by, a, b, c], time: 0, events: [], enemies: [] };
  const log = [];
  const heal = (x, n, who, kind) => {
    const got = Math.min(n, x.maxHp - x.hp);
    x.hp += got;
    if (got) log.push({ by: who.uid, id: x.uid, got, kind, t: s.time });
    return got;
  };
  const A = {
    fighters: () => s.field,
    canAid: () => true,
    localHeal: heal,
    pulseHeal: heal,
    healA: heal,
    healFactor: () => 1,
  };
  const step = (t) => {
    s.time = t;
    tickProfessions(s, A);
  };
  return { s, A, by, a, b, c, log, step, cast: () => supportCast(s, by, a, 0.1, A) };
}
test('16종과 키메라의 실제 출전 직업을 준비창에서 확인한다. 특수전에서는 표시하지 않는다', () => {
  const stage = D.stages[0],
    keys = new Set();
  for (const id of [...Object.keys(D.unitById), ...Object.keys(D.recipeById)]) {
    const u = G.previewAnimal(D, id, D.unitById[id] ? 'spirit' : 'chimera');
    const { spec, stats } = prepAnimal(u, D, { stage });
    keys.add(spec.key);
    assert.ok(stats.spd > 0 && spec.info && spec.tip);
    assert.doesNotMatch(spec.lines.join(' '), /undefined|NaN/);
  }
  assert.equal(keys.size, 19);
  assert.equal(activeJobs({ rb: {}, fronts: {} }), false);
  assert.equal(activeJobs({ rb: {}, hanta: {}, special: true }), false);
  assert.equal(activeJobs({ rb: {}, hanta: {} }), true);
  for (const mode of ['duel', 'tutorial', 'endless', 'daily', 'special']) {
    const s = { stage, [mode]: true };
    assert.equal(prepAnimal(G.previewAnimal(D, 'frog', 'spirit'), D, s).spec, null);
    assert.equal(activeJobs(s), false);
  }
});
test('즉시 치유 한 번보다 지속 치유 네 박자의 합이 크며 쓰러진 대상은 살리지 않는다', () => {
  const x = party('rabbit'),
    y = party('grasshopper');
  near(x.cast(), 10);
  near(y.cast(), 0);
  for (const t of [0.74, 0.75, 1.5, 2.25, 3]) y.step(t);
  assert.deepEqual(
    y.log.map((e) => e.t),
    [0.75, 1.5, 2.25, 3],
  );
  near(y.a.hp, 25);
  y.cast();
  y.a.hp = 0;
  y.a.down = true;
  y.step(6);
  near(y.a.hp, 0);
  assert.equal(y.s.rb.pulses.length, 0);
});
test('수탉의 연쇄는 지난 대상을 건너뛰고 실제 사선을 확인한다', () => {
  const x = party('rooster');
  x.cast();
  x.step(0.37);
  assert.equal(x.log.length, 1);
  x.step(0.38);
  x.step(0.76);
  assert.deepEqual(
    x.log.map((r) => r.id),
    [2, 3, 4],
  );
  for (const [i, n] of [7.5, 4.5, 2.8].entries()) near(x.log[i].got, n);
  const y = party('rooster');
  y.A.canAid = (a, b) => b !== y.b;
  y.cast();
  y.step(0.38);
  y.step(0.76);
  assert.deepEqual(
    y.log.map((r) => r.id),
    [2, 4],
  );
});
test('치유의 비는 세 번 위치를 확인하고 합동 회복은 초과량을 버리고 기여를 나눈다', () => {
  const x = party('frog');
  x.cast();
  x.step(0.5);
  x.A.canAid = (_, b) => b !== x.b;
  x.step(1.5);
  x.step(2.5);
  near(x.a.hp, 14.8);
  near(x.b.hp, 21.6);
  const y = party('rabbit');
  y.a.hp = 99;
  groupCast(y.s, y.A, y.s.field, [y.by, y.c], 0.3);
  assert.deepEqual(
    y.log.filter((e) => e.id === 2).map((e) => e.got),
    [0.5, 0.5],
  );
  near(y.b.hp, 31.1);
  y.step(2.25);
  near(y.b.hp, 50);
  near(y.a.hp, 100);
});
test('피해 흡수는 소모되고 방어 강화는 시간 만료된다. 중첩과 초과 방어는 기록하지 않는다', () => {
  const x = party('dog');
  x.a.hp = 75;
  x.cast();
  x.cast();
  const blocked = [];
  const take = (n) => protect(x.s, x.a, n, null, (id, q) => blocked.push([id, q]));
  near(take(8), 0);
  near(take(10), 5.5);
  near(take(10), 10);
  assert.deepEqual(blocked, [
    [1, 8],
    [1, 4.5],
  ]);
  x.by.speciesId = 'bear';
  x.cast();
  near(take(10), 7.8);
  x.step(3);
  near(take(10), 10);
  x.a.hp = 1;
  x.cast();
  const before = blocked.length;
  take(100);
  assert.equal(blocked.length, before);
});
test('광역 방벽은 공격마다 하나만 적용하고 기절·재사용·필살기 강화 시간을 지킨다', () => {
  const x = party('rabbit'),
    { s, a } = x;
  const wall = () => coverArea(s, s.field, (u) => (u === a ? 'bruiser' : 'support'));
  a.stunLeft = 0.5;
  assert.equal(wall(), null);
  a.stunLeft = 0;
  const w = wall();
  assert.equal(w.by, a.uid);
  near(w.rates[x.b.uid], 0.44);
  near(w.rates[a.uid], 0.12);
  const out = protect(s, x.b, 10, w, (id, n) => {
    near(n, 4.4);
    assert.equal(id, a.uid);
  });
  near(out, 5.6);
  near(w.ev.amt, 4.4);
  assert.deepEqual(w.ev.ids, [x.b.uid]);
  assert.equal(wall(), null);
  tankUltimate(s, a, 'bruiser');
  near(wall().rates[x.b.uid], 0.66);
  assert.equal(wall(), null);
  tankUltimate(s, a, 'bruiser');
  s.time = 6.05;
  assert.equal(wall(), null);
  s.time = 9;
  assert.ok(wall());
  s.rb = null;
  assert.equal(wall(), null);
});
test('물리는 사냥 표식, 마법은 방패에 강하고 연타는 표적을 바꾸면 초기화된다', () => {
  const x = party('wolf'),
    e = { eid: 9, hp: 100, maxHp: 100 },
    f = { ...e, eid: 5 };
  const attack = (t = e) => weaponHit(x.s, x.by, t, 100, () => [f]);
  assert.ok(cadence(x.by, 'skirm') < cadence(x.c, 'skirm'));
  attack();
  attack();
  assert.equal(attack(f).k, 1);
  attack(f);
  near(attack(f).k, 1.36);
  e.markLeft = 1;
  near(attack().k, 1.08);
  x.by.speciesId = 'tiger';
  e.hp = 40;
  near(attack().k, 1.28 * 1.08);
  x.by.speciesId = 'fox';
  e.shieldLeft = 1;
  near(attack().k, 1.1);
  const fx = [attack(), attack(), attack()].find((r) => r.extra.length);
  near(fx.extra[0][1], 16);
  x.by.speciesId = 'eagle';
  near(attack().k, 1.08);
  near(attack().k, 1.3 * 1.08);
  x.by.speciesId = 'snake';
  attack();
  x.s.enemies = [e];
  const seen = [];
  x.A.venom = (caster, t, p) => seen.push([caster.uid, t.eid, p.base]);
  x.step(0.65);
  x.step(1.3);
  e.hp = 0;
  x.step(1.95);
  assert.equal(seen.length, 2);
  near(seen[0][2], 7);
});
test('실제 교전의 광역 피해·연쇄 치유·직업 공격이 전투 기록과 일치한다', () => {
  const pool = ['dog', 'rabbit', 'fox', 'wolf', 'grasshopper', 'rooster'];
  const s = G.createGauntlet(D, 'stage-10', 1515, { prelude: true, startUnits: pool.length, pool });
  for (const u of [...s.field]) G.tutorGrow(s, D, u.uid, 'adult');
  s.enc = 8;
  s.prelude = false;
  s.seats = G.autoSeat(s, s.field);
  G.startEncounter(s, D);
  s.rb.i = 1;
  s.rb.next = 0;
  const m = newMeter(s.hpN ?? 0),
    ev = [];
  for (let i = 0; i < 360 && s.phase === 'fight'; i++) {
    G.tickGauntlet(s, D, 0.05);
    meterPull(m, s.hpLog);
    ev.push(...s.events.splice(0));
  }
  assert.ok(ev.some((e) => e.kind === 'wall' && e.amt > 0));
  assert.ok(ev.some((e) => e.weapon && e.hits.some((h) => h.dmg > 0)));
  assert.ok(ev.some((e) => e.type === 'rbGroup'));
  assert.ok(ev.some((e) => e.kind === 'chain' || e.kind === 'song'));
  for (const [uid, r] of Object.entries(s.clBook))
    for (const key of ['heal', 'block', 'dmg', 'taken']) near(r[key], m.units[uid]?.[key] ?? 0);
});
