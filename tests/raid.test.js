// 보스 레이드(raid.json) 테스트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadData, loadRaw } from './helpers.js';
import { buildData } from '../src/logic/data.js';
import { createGauntlet, autoRun, balanceDefaults, gcfg } from '../src/logic/gauntlet.js';

const BASE = loadData();
// formation(배치·역할 보너스, 2026-11-29)은 이 비교와 상관없으니 끈 채로: 'raid.json이 비면 raid 도입 전과 같다'만 확인
// 2026-12-06 모든 동물 필살기(allUlt)도 예전 결과와 견줄 때는 끔
// 2026-12-11 성장 배수·종 차이 줄이기도 예전 값으로(지문은 그 전 숫자로 찍음)
const OLD_STAGE = { young: { damage: 1.0, hold: 1.0, status: 1.0 }, teen: { damage: 1.4, hold: 1.25, status: 1.1 }, adult: { damage: 1.8, hold: 1.5, status: 1.25 }, spirit: { damage: 3.2, hold: 2.0, status: 1.5 } };
// 기존 지문과 비교할 때만 당시의 종별 배율과 피해·체력 단위를 복원한다.
const oldBalance = { ...balanceDefaults(), stage: {}, dealer: {}, enemyHp: 1, bossHp: 1, openingHp: 1,
  openingBossHp: 1, enemyAttack: 1, tankDefense: 0, clashHit: 1, clashUlt: 1, fixedSkill: 1, bonusKnee: null };
const oldTune = gcfg(BASE).speciesTune;
const oldDamage = { bear: [0.64], bison: [0.72], dog: [0.55], ant: [0.85,20], frog: [1.25,15],
  bighorn: [1.15], tiger: [0.7,8], wolf: [1.36,5], eagle: [1.33,15], crow: [0.78,-10], fox: [1.8,50],
  monkey: [4.5,35], rabbit: [1,10], rooster: [0.7], grasshopper: [1.5] };
for (const [id, [mul, dmg = 0]] of Object.entries(oldDamage)) Object.assign(oldTune[id], { mul, dmg });
// 새 졸개 섞기(stages.json의 cast, 2026-12-25)도 뺌.
// 레이드 도입 당시의 정비와 전투 시간을 비교하므로 새 후반 강화·배치 인연·특별 보상·연계도 제외한다.
// 2026-12-18 난이도 올림(적 공격·보스 몫·첫 스테이지 덜 올림·상성 배수·진형 맞수 덤)도 예전 값으로
// 2026-12-27 네 단계 공격(박자·위력 beat.js, 필살기 효과 1.6배, 곰 앞발 후려치기)도 예전 값으로
const OLD_ULT = { bear: { taunt: 3, wall: 4, teamTaken: -20, teamDur: 4 }, dog: { taunt: 3, wall: 4, healWeak: 25 }, bison: { away: 3, landStun: .6, clashPush: .4 }, bighorn: { wall: 4, stopAdvance: 1.5 }, ant: { stun: 2, slow: 40, slowDur: 4, pin: 4 }, frog: { stun: 1.5, heal: 5 }, rabbit: { stun: 1.6, slowDur: 3, gauge: .25 }, monkey: { dur: 5, slow: 45 }, rooster: { heal: 5 }, grasshopper: { dur: 5, dmg: 18, interval: -12, mana: 20 } };
const oldUlts = (u) => u && ({ ...u, species: Object.fromEntries(Object.entries(u.species).map(([k, v]) => [k, { ...v, ...(OLD_ULT[k] ?? {}) }])) });
const oldUnits = (L) => L.map((u) => (u.id === 'bear' ? { ...u, adultSkill: { ...u.adultSkill, effects: u.adultSkill.effects.map((e) => ({ ...e, every: 6, amount: 20 })) } } : u));
const oldRaw = () => { const r = loadRaw(), g = r.config.gauntlet; g.hanta.on = false; g.relay = { on: false }; g.climb = { on: false }; return r; };      // 예전 결과와 견줄 때는 길 셋 전장, 이어치기·교전 평가 없이(2026-12-30)
const noAll = (r) => ({ ...r, units: oldUnits(r.units), ultimates: oldUlts(r.ultimates), stages: r.stages.map(({ cast, ...s }) => s), config: { ...r.config, matchup: null, difficulty: { ...(r.config.difficulty ?? {}), enemyHp: 1.45, enemyAttack: 1, bossHp: 1, bossAttack: 1, firstStage: null }, stageMult: OLD_STAGE, speciesSpread: { k: 1 }, gauntlet: { ...(r.config.gauntlet ?? {}), bodyguard: { on: false }, beat: { on: false }, roleBeats: { on: false }, formation: { ...(r.config.gauntlet?.formation ?? {}), adv: 20 }, pressure: null, formationBonds: false, deckChoices: false, teamwork: false, balance: oldBalance, speciesTune: oldTune, allUlt: { on: false }, supportDmg: 1, rangedDmg: 1, multCap: 99 } } });   // 2026-12-13 역할별 화력도 예전 값으로
const OFF = buildData(noAll({ ...oldRaw(), raid: {}, formation: null }));

function fp(D, id, seed, hard) {
  const st = createGauntlet(D, id, seed * 7919, { hard, spells: ['meteor', 'wall'] });
  st.noCommandBot = true;   // 지휘(표적 찍기, 2026-11-28)는 사람이 누르는 것 — 예전 결과와 견줄 때는 봇이 안 씀
  autoRun(st, D);
  return [id, seed, hard, st.result, st.enc, st.downs, st.life, Math.round(st.time * 100)].join(',');
}

test('raid.json이 비면 예전(main) 게임과 결과가 똑같다', () => {
  const want = readFileSync(new URL('./fixtures/raid-off-fingerprint.txt', import.meta.url), 'utf8').trim().split('\n');
  for (const line of want.filter((l) => l.startsWith('forest-1,'))) {
    const [id, seed, hard] = line.split(',');
    assert.equal(fp(OFF, id, +seed, hard === 'true'), line);
    assert.equal(fp(buildData(noAll({ ...oldRaw(), raid: null, formation: null })), id, +seed, hard === 'true'), line);
  }
});

test('늦은 보스 6마리도 속성이 생기고(raid.json), 파일이 비면 예전처럼 속성 없음', async () => {
  const { enemyElement } = await import('../src/logic/matchup.js');
  const want = { boss_lava: 'fire', boss_witch: 'water', boss_knight: 'moon', boss_gate: 'thunder', boss_mole: 'grass', overlord: 'fire' };
  for (const [id, el] of Object.entries(want)) {
    assert.equal(enemyElement(BASE, { id: 'x' }, id), el, id);
    assert.equal(enemyElement(OFF, { id: 'x' }, id), null, id);
  }
});

test('보스 레이드 유물은 raid.json에 보스가 있을 때만 나온다', async () => {
  const { loadRaw } = await import('./helpers.js');
  const { buildData } = await import('../src/logic/data.js');
  const on = buildData(loadRaw());
  const off = buildData({ ...loadRaw(), raid: {} });
  assert.ok(on.relicCfg.relics.some((r) => r.raid));
  assert.ok(!off.relicCfg.relics.some((r) => r.raid));
});

test('보스 카드·보스 대비: good 목록이면 +1, bad면 -1, raid 없으면 0', async () => {
  const { bossCard, bossFit } = await import('../src/logic/raid.js');
  const st = BASE.stageById['stage-7'];
  const c = bossCard(BASE, st);
  assert.equal(c.element, 'fire');
  assert.ok(c.patterns.length >= 3);
  assert.equal(bossFit(BASE, st, c.good[0]), 1);
  assert.equal(bossFit(BASE, st, c.bad.find((x) => !c.good.includes(x))), -1);
  assert.equal(bossFit(OFF, st, c.good[0]), 0);
  assert.equal(bossCard(OFF, st), null);
});

test('12교전 기준: 맛보기(tasteAt)는 1~4번, 미니보스는 8번째(5~8번), 보스는 12번째', async () => {
  const { planEncounters } = await import('../src/logic/gauntlet.js');
  const { makeRng } = await import('../src/logic/rng.js');
  const plan = planEncounters(BASE.stageById['stage-7'], BASE, makeRng(5));
  assert.equal(plan.length, 12);
  assert.equal(plan.findIndex((s) => s.ids.includes('miniboss')), 7);
  assert.ok(plan[11].boss);
  for (const i of BASE.raid.common.tasteAt) assert.ok(i >= 0 && i <= 3 && !plan[i].boss);
  // minibossAt으로 옮길 수 있음
  const moved = planEncounters(BASE.stageById['stage-7'], { ...BASE, raid: { ...BASE.raid, common: { ...BASE.raid.common, minibossAt: 5 } } }, makeRng(5));
  assert.equal(moved.findIndex((s) => s.ids.includes('miniboss')), 5);
});
