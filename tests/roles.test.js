// 2026-11-29: 역할 균형(탱커 < 딜러, 응원은 살리는 몫) · 종마다 다른 특색(연전에서 안 돌던 기술 되살림 + 종 특기)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadLaneData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';
import { makeUnit } from '../src/logic/battle.js';
import { effDamage } from '../src/logic/mods.js';
import { a2Of } from '../src/logic/moves.js';
import { unitStats } from '../src/logic/stats.js';
import { hitsOf, hitMult } from '../src/logic/matchup.js';
import { roleUlt } from '../src/logic/ultimates.js';

let D = loadData(); D.config.gauntlet.relay = { on: false }; const HANTA = D;   // 이어치기의 '약해짐'이 늑대의 사냥 신호와 겹쳐서 끔(이어치기는 relay.test.js)
const TANK = ['bear', 'bison', 'dog', 'bighorn', 'frog', 'ant'], DEAL = ['tiger', 'wolf', 'eagle', 'crow', 'fox', 'monkey'], SUP = ['rabbit', 'rooster', 'grasshopper'];
/** 원하는 동물들로 교전을 엶. list = [[종, 단계], …] */
function setup(list, stage = 'forest-3', seed = 5, enemies = null) {
  const st = G.createGauntlet(D, stage, seed, {});
  const us = list.map(([sp, stg]) => Object.assign(makeUnit(st, D, { kind: 'base', speciesId: sp, stage: stg ?? 'adult', parts: null, traits: [] }), { tactic: null, gauge: 0, ultGauge: 0, elCd: 0, skillT: {}, statusT: {} }));
  st.field = us; st.bench = st.bench.map(() => null);
  st.seats = G.autoSeat(st, us);
  if(enemies)st.plan[st.enc].ids=enemies;
  G.startEncounter(st, D);
  st.events.length = 0;
  return st;
}
const tick = (st, sec, keep = false) => { const evs = []; let t = 0; while (st.phase === 'fight' && t < sec) { G.tickGauntlet(st, D, 0.1); evs.push(...st.events); st.events.length = 0; t += 0.1; } return evs; };
const tough = (st, hp = 1e7) => { for (const e of st.enemies) { e.hp = e.maxHp = hp; } };
const of = (st, sp) => st.field.find((u) => u.speciesId === sp);

test('역할 균형: 종마다 피해 배수(mul)가 곱으로 걸리고, 더하는 보너스가 붙어도 비율이 유지됨', () => {
  const g = G.gcfg(D);
  for (const sp of [...TANK, ...DEAL, ...SUP]) { const t = g.speciesTune[sp]; assert.ok(t?.mul > 0, `${sp} 배수`); assert.ok(t.pro && t.con, `${sp} 장점·단점 한 줄`); }
  const st = setup([['bear', 'adult'], ['tiger', 'adult']]);
  const bear = of(st, 'bear'), tiger = of(st, 'tiger');
  assert.equal(bear.dmgK, g.speciesTune.bear.mul); assert.equal(tiger.dmgK, g.speciesTune.tiger.mul);
  const r0 = effDamage(tiger) / effDamage(bear);
  bear.mods.dmg += 60; tiger.mods.dmg += 60;   // 유물·단련처럼 똑같이 더해지는 보너스
  const r1 = effDamage(tiger) / effDamage(bear);
  assert.ok(r1 / r0 > 0.85, `더하는 보너스가 붙어도 탱커가 딜러를 따라잡지 못함 ${r0.toFixed(2)} → ${r1.toFixed(2)}`);
});

test('역할 균형: 같은 단계에서 딜러의 초당 피해는 모든 탱커보다 크고, 응원은 탱커를 넘지 않음', () => {
  const dps = (sp, stg) => { const st = setup([[sp, stg], ['bear', stg]]); const u = of(st, sp); return (effDamage(u) / (u.stats.interval * Math.max(0.25, 1 + (u.mods?.interval ?? 0) / 100))); };
  for (const stg of ['young', 'teen', 'adult']) {
    const t = Math.max(...TANK.map((sp) => dps(sp, stg))), d = Math.min(...DEAL.map((sp) => dps(sp, stg)));
    assert.ok(d > t * 1.15, `${stg}: 가장 약한 딜러(${d.toFixed(0)})가 가장 센 탱커(${t.toFixed(0)})보다 셈`);
  }
});

test('종 특기: 15종 모두 이름이 다른 특기가 있음(성장기부터)', () => {
  const names = new Set();
  for (const sp of [...TANK, ...DEAL, ...SUP]) {
    const a2 = a2Of({ kind: 'base', speciesId: sp, stats: D.unitById[sp] }, D.config);
    assert.ok(a2?.name && a2.mult > 0, `${sp} 특기`);
    assert.ok(!names.has(a2.name), `${sp} 특기 이름이 겹침: ${a2.name}`); names.add(a2.name);
  }
  assert.equal(names.size, 15);
});

test('여우: 독 피해가 여우 몫으로 딜 미터에 잡힘 · 성체는 홀려서 적이 제 편을 침', () => {
  const st = setup([['bear', 'adult'], ['fox', 'adult']]);
  tough(st);
  const fox = of(st, 'fox');
  const evs = tick(st, 14);
  const pois = (st.hpLog ?? []).filter((r) => r.side === 'e' && r.cause === 'poison');
  assert.ok(pois.length > 0, '독이 들어감');
  assert.ok(pois.every((r) => r.by?.side === 'u' && r.by.id === fox.uid), '독 피해는 여우 몫');
  assert.ok(evs.some((e) => e.type === 'sig' && e.kind === 'charm' && e.uid === fox.uid), '홀리기 발동');
  const hit = evs.find((e) => e.type === 'charmHit');
  assert.ok(hit && hit.uid === fox.uid && hit.dmg > 0 && hit.eid !== hit.to, '홀린 적이 다른 적을 침');
  assert.ok((st.hpLog ?? []).some((r) => r.side === 'e' && r.cause === '홀리기' && r.by?.id === fox.uid), '그 피해도 여우 몫');
});

test('뱀: 돌 눈빛은 홀리지 않고 가장 센 적을 굳힘 · 영물(용)은 셋 · 때리는 유형은 이빨(2026-12-13)', () => {
  const st = setup([['bear', 'adult'], ['snake', 'adult']]);
  tough(st);
  const snake = of(st, 'snake');
  assert.ok(snake.stats.effects.some((e) => e.type === 'petrify') && !snake.stats.effects.some((e) => e.type === 'confuse'), '뱀 기술은 굳히기(여우 홀리기 복사본 아님)');
  let stunned = 0;
  const evs = [];
  for (let i = 0; i < 140 && st.phase === 'fight'; i++) {
    G.tickGauntlet(st, D, 0.1);
    const sig = st.events.find((e) => e.type === 'sig' && e.kind === 'stone' && e.uid === snake.uid);
    if (sig) { const hit = st.enemies.filter((e) => sig.eids.includes(e.eid)); assert.equal(hit.length, 1, '성체는 하나'); assert.ok(hit.every((e) => e.stunLeft > 0), '굳은 적은 기절 상태'); stunned++; }
    evs.push(...st.events); st.events.length = 0;
  }
  assert.ok(stunned >= 1, '돌 눈빛 발동');
  const sig = evs.find((e) => e.type === 'sig' && e.kind === 'stone');
  assert.equal(sig.name, '돌 눈빛', "기술 이름이 '홀리기'로 뜨지 않음");
  assert.ok(!evs.some((e) => e.type === 'sig' && e.kind === 'charm'), '홀리기는 안 나옴');
  assert.ok(!evs.some((e) => e.type === 'charmHit') && st.enemies.every((e) => !(e.charmLeft > 0)), '적이 홀리지 않음');
  // 영물(용): 여의주 → 셋
  const dragon = unitStats({ uid: 1, kind: 'base', speciesId: 'snake', stage: 'spirit', parts: null }, D);
  assert.equal(dragon.effects.find((e) => e.type === 'petrify').targets, 3);
  assert.ok(!dragon.effects.some((e) => e.type === 'petrifyTargets'), '수식 효과는 접혀서 사라짐');
  // 때리는 유형: 이빨(독니) → 상성이 붙음
  assert.deepEqual(hitsOf({ kind: 'base', speciesId: 'snake' }, D), ['fang']);
  assert.equal(hitMult(['fang'], 'fur', D).tag, 'strong');
});

test('뱀 필살기: 회오리 뒤 피해는 화상이 아니라 독(물 속성)', () => {
  const st = setup([['bear', 'adult'], ['snake', 'adult']]);
  tough(st);
  const snake = of(st, 'snake');
  const out = roleUlt(st, D, snake, 'snake', { aliveE: (e) => e.hp > 0, fighters: () => st.field, target: st.enemies[0], base: 100 });
  assert.equal(out.done, false, '종별 효과(셋 굳히기)가 뒤에 이어짐');
  assert.ok(out.hits.length > 0);
  for (const [e] of out.hits) { assert.ok(e.poisonLeft > 0 && e.poisonDps > 0 && e.poisonBy === snake.uid, '독'); assert.ok(!(e.burnLeft > 0), '화상 아님'); }
  // 여우는 그대로 화상
  const st2 = setup([['bear', 'adult'], ['fox', 'adult']]);
  const out2 = roleUlt(st2, D, of(st2, 'fox'), 'fox', { aliveE: (e) => e.hp > 0, fighters: () => st2.field, target: st2.enemies[0], base: 100 });
  for (const [e] of out2.hits) assert.ok(e.burnLeft > 0 && !(e.poisonLeft > 0));
});

// 두 옆길에만 적이 나오는 산길에서는 먼저 통로를 건너야 한다.
// 들이받기와 응원 타이밍, 같은 적 연타 자체는 중앙 길 1:1 전열에서 검증한다.
const headOn=list=>setup(list,'forest-3',5,['normal']);

test('산길의 양 옆에 적이 나오면 들소는 벽을 통과하지 않고 길이 이어진 뒤 들이받는다',(t)=>{
  D=loadLaneData(); t.after(()=>{D=HANTA;});      // 예전 길 셋 전장
  const st=setup([['bison','adult'],['fox','adult']]);
  tough(st);
  const burst=e=>e.type==='sig'&&e.kind==='burst';
  assert.equal(st.clashes.length,0);
  assert.ok(!tick(st,2).some(burst));
  const hits=tick(st,6).filter(burst);
  assert.equal(hits.length,1);
  assert.equal(hits[0].uid,of(st,'bison').uid);
  assert.ok(hits[0].dmg>0);
});
test('들소: 성체는 힘싸움을 시작하며 들이받고 한 발 앞서 감', () => {
  const st = headOn([['bison', 'adult'], ['fox', 'adult']]);
  tough(st);
  const evs = tick(st, 4);
  const b = evs.find((e) => e.type === 'sig' && e.kind === 'burst');
  assert.ok(b && b.uid === of(st, 'bison').uid && b.dmg > 0, '들이받기');
  assert.equal(evs.filter((e) => e.type === 'sig' && e.kind === 'burst' && e.eids[0] === b.eids[0]).length, 1, '같은 힘싸움에서는 한 번만');
});

test('까마귀: 같은 적을 이어서 치면 쌓이고, 성체가 쓰러뜨리면 금화', () => {
  const st = headOn([['bear', 'adult'], ['crow', 'adult']]);
  tough(st);
  const crow = of(st, 'crow');
  let most = 0; for (let i = 0; i < 20; i++) { tick(st, 0.5); most = Math.max(most, crow.sameTargetN ?? 0); }
  assert.ok(most >= 1, '같은 표적 횟수가 쌓임');
  const gold0 = st.gold;
  for (const e of st.enemies) e.hp = 1;
  const evs = tick(st, 12);
  const got = evs.filter((e) => e.type === 'sig' && e.kind === 'gold' && e.uid === crow.uid).length;
  if (evs.some((e) => e.type === 'kill' && e.by === crow.uid)) assert.ok(got >= 1, '까마귀가 잡으면 금화 표시');
  assert.ok(st.gold >= gold0 + got);
});

test('수탉·베짱이: 성체는 교전이 시작되면 모두를 북돋움', () => {
  const st = setup([['bear', 'adult'], ['rooster', 'adult'], ['grasshopper', 'adult']]);
  assert.ok(st.allyBuffs.some((b) => b.stat === 'interval' && b.percent < 0), '꼬끼오: 빨라짐');
  assert.ok(st.allyBuffs.some((b) => b.stat === 'dmg' && b.percent > 0), '앙코르: 피해');
});

test('곰: 신화급은 쓰러질 듯하면 버팀(받는 피해 ↓ + 체력이 참), 시간이 지나면 풀림', () => {
  const st = setup([['bear', 'spirit'], ['fox', 'adult']]);
  tough(st);
  tick(st, 2);
  const bear = of(st, 'bear');
  for (const e of st.enemies) e.attack = 0;
  bear.hp = bear.maxHp * 0.2;
  const evs = tick(st, 1);
  assert.ok(evs.some((e) => e.type === 'sig' && e.kind === 'guard' && e.uid === bear.uid), '겨울잠 직전 발동');
  assert.ok(bear.temp.length === 1 && bear.mods.taken <= -50, `받는 피해 감소가 걸림 ${bear.mods.taken}`);
  const hp1 = bear.hp;
  tick(st, 2);
  assert.ok(bear.hp > hp1, '체력이 참');
  tick(st, 5);
  assert.equal(bear.temp.length, 0, '시간이 지나면 풀림');
  bear.hp = bear.maxHp * 0.2;
  assert.ok(!tick(st, 1).some((e) => e.type === 'sig' && e.kind === 'guard'), '쉬는 시간 동안은 다시 안 걸림');
});

test('토끼: 성체는 피할 때마다 반격 · 늑대: 성체에게 맞은 적은 잠깐 약해짐', () => {
  const st = setup([['rabbit', 'adult'], ['wolf', 'adult'], ['bear', 'adult']]);
  tough(st);
  const evs = tick(st, 25);
  const rabbit = of(st, 'rabbit'), wolf = of(st, 'wolf');
  const dodged = evs.filter((e) => e.type === 'act' && e.side === 'e' && e.dodged && e.uid === rabbit.uid).length;
  const counters = evs.filter((e) => e.type === 'sig' && e.kind === 'counter' && e.uid === rabbit.uid).length;
  if (dodged) assert.equal(counters, dodged, '피한 만큼 반격');
  assert.ok(evs.some((e) => e.type === 'sig' && e.kind === 'mark' && e.uid === wolf.uid), '사냥 신호');
  const marked = st.enemies.find((e) => e.markLeft > 0);
  if (marked) { marked.markLeft = 0.05; G.tickGauntlet(st, D, 0.1); if (!(marked.markLeft > 0)) assert.equal(marked.markPct, 0, '시간이 지나면 풀림'); }
});

test('큰뿔양: 성체는 박치기로 밀치면 기절', () => {
  const st = setup([['bighorn', 'adult'], ['fox', 'adult']]);
  tough(st);
  for (const e of st.enemies) e.attack = 0.001;   // 힘싸움에서 계속 밀려 기절하면 한 번도 못 침 — 박치기만 보려고 적 힘을 뺌
  const evs = tick(st, 25);
  assert.ok(evs.some((e) => e.type === 'sig' && e.kind === 'push' && e.name.includes('기절') && e.uid === of(st, 'bighorn').uid));
});

test('힘싸움 중인 신화급은 그 힘싸움이 끝날 때까지 탱 태세를 지킴(막대가 사라졌다 생기지 않게)', () => {
  let ends = 0, stanceDrops = 0;
  for (const seed of [3, 7, 11]) {
    const st = setup([['bear', 'spirit'], ['bison', 'spirit'], ['wolf', 'spirit'], ['rabbit', 'spirit']], 'stage-6', seed);
    tough(st);
    let t = 0;
    while (st.phase === 'fight' && t < 30) {
      const before = new Map(st.field.map((u) => [u.uid, u.stance]));
      G.tickGauntlet(st, D, 0.1); t += 0.1;
      for (const ev of st.events) if (ev.type === 'clashEnd') { ends++; const u = st.field.find((x) => x.uid === ev.uid); if (u && !u.down && before.get(u.uid) === 'tank' && u.stance !== 'tank' && u.hp / u.maxHp >= 0.3) stanceDrops++; }
      st.events.length = 0;
    }
  }
  assert.equal(stanceDrops, 0, `태세를 바꾸느라 끊긴 힘싸움 ${stanceDrops} / 끝난 힘싸움 ${ends}`);
});

test('응원 타이밍: 완벽 > 좋아 > 빗나감, 한 교전 8번을 모두 완벽으로 눌러도 힘싸움을 혼자 끝내지는 못함', () => {
  const push = (q) => { const st = headOn([['bear', 'adult'], ['fox', 'adult']]); tough(st); tick(st, 2.5); const c = st.clashes[0]; assert.ok(c, '힘싸움이 생김'); const p0 = c.push; st.cheerAt = -9; const r = G.cheerClash(st, c.uid, D, q); assert.ok(r.ok && r.q === q); return c.push - p0; };
  const P = push('perfect'), Gd = push('good'), M = push('miss');
  assert.ok(P > Gd && Gd > M && M > 0, `${P} > ${Gd} > ${M}`);
  assert.ok(P * 8 < 1, `완벽 여덟 번(${(P * 8).toFixed(2)})으로도 한 번 이기기(밀기 1)에 못 미침`);
  assert.equal(G.cheerClash(setup([['bear', 'adult']]), 999, D, 'perfect').ok, false);
});
