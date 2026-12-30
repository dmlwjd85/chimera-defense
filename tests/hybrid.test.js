// 하이브리드 키메라(2026-12-27 "키메라는 부모영물 필살기와 역할을 다 수행 가능한걸로 해줘")
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';
import { jobOfSpecies, jobsOf, dutyOf, wantJob, pickUltPart, ultNeedOf, hyOf, hybridText, JOB_LABEL } from '../src/logic/hybrid.js';
import { animalDetail } from '../src/logic/detail.js';

const data = loadData();
const mk = (id, st = { nextUid: 1, talents: [], favor: {}, levels: {}, relics: [] }) => { const r = data.recipeById[id]; return makeUnit(st, data, { kind: 'chimera', speciesId: id, stage: 'adult', parts: [...r.parts], traits: [] }); };
const all = Object.values(data.recipeById);

/** 스킬셋(kits.js)을 끈 데이터: 여기서는 두 부모의 일과 강타가 번갈아 오는 박자만 봄. 스킬셋은 kits.test.js */
const plain = { ...data, kits: null };
/** 실제 교전 하나에 키메라 하나를 세움 */
function field(id, seat = 0, seed = 7, data = plain) {
  const st = G.createGauntlet(data, 'forest-3', seed, { pool: ['bear', 'wolf', 'rabbit', 'crow', 'ant', 'fox'] });
  st.life = 99;
  const u = mk(id, st); Object.assign(u, { tactic: null, gauge: 0, ultGauge: 0, elCd: 0, skillT: {}, statusT: {}, seat });
  const old = st.field.find((x) => x.seat === seat); st.field = st.field.filter((x) => x !== old); st.field.push(u); st.seats[seat] = u.uid;
  G.startEncounter(st, data); st.events.length = 0;
  return { st, u: st.field.find((x) => x.uid === u.uid) };
}

test('종마다 타고난 일은 연전의 싸움 모양과 같음', () => {
  for (const sp of data.units) assert.equal(jobOfSpecies(sp), G.nativeStance({ kind: 'base', speciesId: sp.id, stage: 'spirit', stats: sp }), sp.id);
});

test('모든 키메라의 앞일은 두 부모 가운데 하나의 일이고, 두 부모의 일을 다 맡음', () => {
  for (const r of all) {
    const u = mk(r.id), jobs = r.parts.map((p) => jobOfSpecies(data.unitById[p])), main = G.nativeStance(u), d = dutyOf(u, main);
    assert.ok(jobs.includes(main), `${r.id}: ${main}`);
    assert.deepEqual([...new Set(jobs)].sort(), [...jobsOf(u)].sort(), r.id);
    assert.equal(d.side ?? main, jobs.find((j) => j !== main) ?? main, r.id);
    assert.notEqual(d.mainPart, d.sidePart, r.id);
  }
});

test('필살기: 첫 번째는 더 필요한 쪽, 두 번째는 꼭 다른 부모', () => {
  const u = { parts: ['bear', 'rooster'], ultUsed: 0, ultLast: null };
  const ctx = (o) => ({ avgHp: 1, down: false, losing: false, raid: false, warn: false, foes: 2, boss: false, weak: false, ...o });
  const pick = (c) => pickUltPart(u, (id) => ultNeedOf(data.ultimates.species[id].role, id, c), 'bear');
  assert.equal(pick(ctx({ losing: true })), 'bear');
  assert.equal(pick(ctx({ down: true })), 'rooster');
  assert.equal(pick(ctx({ avgHp: 0.4 })), 'rooster');
  u.ultUsed = 1; u.ultLast = 'rooster';
  assert.equal(pick(ctx({ down: true })), 'bear');
});

test('실제 싸움에서 두 부모의 필살기가 번갈아 나오고 첫 번째 뒤에는 게이지가 남음', () => {
  const { st, u } = field('auto_bear_rabbit');
  const seen = []; let left = null;
  u.maxHp = u.hp = 1e7; for (const e of st.enemies) e.hp = e.maxHp = 1e7; for (const g of Object.values(st.hanta.gate)) g.hp = g.max = 1e9;
  for (let i = 0; i < 900 && seen.length < 4 && st.phase === 'fight'; i++) {
    u.ultGauge = Math.max(u.ultGauge ?? 0, i % 8 === 7 ? 1e3 : 0); u.hp = u.maxHp;
    G.tickGauntlet(st, data, 0.1);
    for (const ev of st.events) if (ev.type === 'ultFx' && ev.uid === u.uid) { seen.push(ev.kind); if (seen.length === 1) left = u.ultGauge; }
    st.events.length = 0;
  }
  assert.equal(seen.length, 4);
  assert.notEqual(seen[0], seen[1]); assert.notEqual(seen[2], seen[3]);
  assert.ok(left >= G.ultNeed(st, u, data) * hyOf(data).carry * 0.99, '첫 필살기 뒤 게이지');
});

test('곁일: 막는 곰토끼도 센 공격(세 번째마다) 차례를 두 부모가 번갈아 — 곁일 차례엔 친구를 채워 주고 제자리를 안 떠남', () => {
  const { st, u } = field('auto_bear_rabbit');
  let acts = 0, side = 0, cheer = 0; const stance = new Set();
  for (let i = 0; i < 600 && st.phase === 'fight'; i++) {
    G.tickGauntlet(st, plain, 0.1); stance.add(u.stance);
    for (const ev of st.events) { if (ev.type === 'act' && ev.uid === u.uid && ev.side === 'u' && ev.move !== 'ult' && ev.move !== 'skill') { acts++; if (ev.hy) { side++; assert.equal(ev.hy.job, 'support'); assert.equal(ev.hy.part, 'rabbit'); assert.equal(ev.name, data.config.moves.a2BySpecies.rabbit.name); } } if (ev.type === 'cheer' && ev.uid === u.uid) { cheer++; assert.ok(ev.side); } }
    st.events.length = 0;
  }
  assert.ok(acts >= 3 && side >= 1, `${acts}/${side}`); assert.ok(cheer >= 1 && cheer <= side); assert.ok(Math.abs(side - acts / 6) <= 1.5, `${acts}/${side}`);
  assert.deepEqual([...stance], ['tank']);
});

test('막기 + 때리기: 막을 이가 모자라면 막고, 다 막히면 돌아옴. 힘싸움 중에는 안 바꿈', () => {
  const H = hyOf(data), c = (o) => ({ clash: false, foes: 2, freeFoe: 0, walls: 1, mate: true, hp: 1, ...o });
  assert.equal(wantJob('deal', c({ freeFoe: 2 }), H), 'tank');
  assert.equal(wantJob('deal', c({ freeFoe: 1 }), H), 'deal');
  assert.equal(wantJob('deal', c({ freeFoe: 2, hp: 0.2 }), H), 'deal');
  assert.equal(wantJob('deal', c({ clash: true }), H), 'tank');
  assert.equal(wantJob('tank', c({ foes: 0 }), H), 'deal');
  assert.equal(wantJob('tank', c({ foes: 0, mate: false }), H), 'tank');
  assert.equal(wantJob('tank', c({}), H), 'tank');
});

test('태세 고르기는 자동과 두 부모의 일만', () => {
  const { st, u } = field('auto_bear_rabbit'); st.phase = 'regroup';
  const seen = []; for (let i = 0; i < 3; i++) seen.push(G.cyclePrefStance(st, u.uid).pref);
  assert.deepEqual(new Set(seen), new Set([null, 'tank', 'support']));
});

test('끄면(config.gauntlet.hybrid.on = false) 부모 일을 안 담음', () => {
  const D = { ...data, config: { ...data.config, gauntlet: { ...data.config.gauntlet, hybrid: { on: false } } } };
  const r = data.recipeById.auto_bear_rabbit;
  assert.equal(makeUnit({ nextUid: 1, talents: [], favor: {}, levels: {}, relics: [] }, D, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], traits: [] }).stats.jobs, null);
});

test('상세 보기: 두 부모의 역할·기술·필살기가 모두 적힘', () => {
  for (const id of ['auto_bear_rabbit', 'auto_bear_snake', 'auto_eagle_snake', 'bear_tiger']) {
    const u = mk(id), t = JSON.stringify(animalDetail(u, data)), h = hybridText(u, G.nativeStance(u));
    assert.ok(t.includes(h.title), id);
    for (const p of data.recipeById[id].parts) { assert.ok(t.includes(data.ultimates.species[p].name), `${id} ${p} 필살기`); assert.ok(t.includes(data.config.moves.a2BySpecies[p].name), `${id} ${p} 기술`); }
    for (const j of jobsOf(u)) assert.ok(h.title.includes(JOB_LABEL[j]));
  }
});
