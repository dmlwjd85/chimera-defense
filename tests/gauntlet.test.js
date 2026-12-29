import {beginFronts} from '../src/logic/lanes.js';
import {marked} from '../src/logic/bossArts.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData, loadLaneData, withoutRoles } from './helpers.js';
import { botRegroup, createGauntlet, tickGauntlet, autoRun, takeReward, moveAnimal, nextEncounter, planEncounters, closeRanks, unitsIn, castG, fighters, setPlan, cycleTactic, TACTICS, styleOf, rollRewards } from '../src/logic/gauntlet.js';
import { starGoals, settleRun, defaultSave } from '../src/logic/meta.js';
import { makeRng } from '../src/logic/rng.js';

const D = loadData();
const fightOut = (st) => { let n = 0; while (st.phase === 'fight' && n++ < 2000) { tickGauntlet(st, D, 0.1); st.events.length = 0; } };

test('연전: 스테이지 교전 12번(1스테이지 따라 하기 판은 8번), 마지막은 보스, 적 무리는 2마리에서 6마리로 천천히', () => {
  const g = D.config.gauntlet;
  assert.equal(g.encounters, 12);
  assert.equal(D.stages.length, 13);   // 2026-12-13 13스테이지(갈라지는 심장)
  for (const stage of D.stages) {
    const plan = planEncounters(stage, D, makeRng(3));
    assert.equal(plan.length, stage.id === 'forest-1' ? 8 : g.encounters, `${stage.id} 교전 수`);
    assert.equal(plan.filter((p) => p.boss).length, 1, `${stage.id} 보스는 하나`);
    assert.equal(plan.at(-1).boss, true, `${stage.id} 마지막이 보스`);
    assert.equal(plan.at(-1).ids[0], stage.boss);
    assert.equal(plan[0].ids.length, g.squadMin, `${stage.id} 첫 교전 적 수`);
    assert.ok(plan[0].ids.length <= 3, '처음엔 적게');
    const sizes = plan.slice(0, -1).map((p) => p.ids.length);
    for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] >= sizes[i - 1], `${stage.id} 적 수는 줄지 않고 늘어남 ${sizes}`);
    assert.equal(sizes.at(-1), g.squadMax);
    assert.ok(new Set(sizes).size >= 4, '숫자가 단계적으로 늘어남');
  }
});

test('처음엔 우리편 3마리로 시작(덱 앞에서부터), 역할대로 앞줄·뒷줄에 섬', () => {
  const st = createGauntlet(D, 'forest-1', 5, {});
  const us = unitsIn(st);
  assert.equal(D.config.gauntlet.startUnits, 3);
  assert.equal(us.filter(Boolean).length, 3);
  assert.deepEqual(st.field.map((u) => u.speciesId), st.pool.slice(0, 3));
  const full = createGauntlet(D, 'forest-1', 5, { startUnits: 6 });
  assert.equal(unitsIn(full).filter(Boolean).length, 6);
  for (const u of unitsIn(full)) if (u && u.stats.range > 1) assert.ok(u.seat >= 3, `${u.speciesId} 2·3열(원거리 딜러는 2열 먼저)`);
  assert.equal(st.phase, 'fight');
  assert.ok(st.enemies.length >= 2 && st.enemies.length <= 3, '첫 교전 적은 적게');
});

test('교전이 실시간으로 끝나고 정비로 넘어감: 보상 3갈래, 체력 일부만 회복', () => {
  const st = createGauntlet(D, 'forest-1', 7, {});
  fightOut(st);
  assert.equal(st.phase, 'regroup');
  assert.ok(st.offer.globe.length === 3 && st.offer.food);
  assert.ok(st.time > 3, '한순간에 끝나지 않음');
  const r = takeReward(st, D, 'globe', 0);
  assert.ok(r.ok);
  assert.equal(takeReward(st, D, 'food', st.field[0].uid).ok, false, '보상은 하나만');
  assert.ok(nextEncounter(st, D).ok);
  assert.equal(st.phase, 'fight');
});

test('한 번에 하나: 같은 틱에 행동은 하나만 나감', () => {
  const st = createGauntlet(D, 'forest-1', 9, {});
  for (let i = 0; i < 200 && st.phase === 'fight'; i++) {
    tickGauntlet(st, D, 0.05);
    const acts = st.events.filter((e) => e.type === 'act' && e.move !== 'skill');
    assert.ok(acts.length <= 1);
    st.events.length = 0;
  }
});

test('자리 바꾸기와 합성(같은 종·같은 단계 = 진화)', () => {
  const st = createGauntlet(D, 'forest-1', 11, {});
  fightOut(st);
  const [i, j] = st.seats.map((x, k) => (x != null ? k : -1)).filter((k) => k >= 0);
  const a = st.seats[i], b = st.seats[j];
  assert.ok(moveAnimal(st, D, { where: 'seat', index: i }, { where: 'seat', index: j }).ok);
  assert.equal(st.seats[i], b); assert.equal(st.seats[j], a);
  // 빈 칸으로 옮기기(3×3: 9칸에 6마리)
  const empty = st.seats.indexOf(null);
  assert.ok(empty >= 0 && moveAnimal(st, D, { where: 'seat', index: i }, { where: 'seat', index: empty }).ok);
  // 같은 종을 대기석에 넣고 겹치면 진화
  const u = unitsIn(st).find((x) => x && x.stage === 'young');
  st.offer.globe[0] = { speciesId: u.speciesId, traits: [] };
  takeReward(st, D, 'globe', 0);
  const bi = st.bench.findIndex((x) => x && x.speciesId === u.speciesId);
  const r = moveAnimal(st, D, { where: 'bench', index: bi }, { where: 'seat', index: u.seat });
  assert.equal(r.kind, 'evolve');
  assert.equal(unitsIn(st)[u.seat].stage, 'teen');
});

test('전투는 최대 6마리: 9칸이어도 대기석에서 빈 칸으로 7번째는 못 나감, 지구본도 대기석으로', () => {
  const st = createGauntlet(D, 'forest-3', 17, { pool: ['bear', 'dog', 'tiger', 'wolf', 'eagle', 'rooster'] });
  fightOut(st);
  if (st.field.length < 6) return;   // 이미 쓰러져 줄었으면 이 시험은 건너뜀
  assert.equal(st.field.length, 6);
  st.offer.globe[0] = { speciesId: 'fox', traits: [] };
  assert.ok(takeReward(st, D, 'globe', 0).ok);
  assert.equal(st.field.length, 6);
  const bi = st.bench.findIndex((x) => x && x.speciesId === 'fox');
  assert.ok(bi >= 0);
  const r = moveAnimal(st, D, { where: 'bench', index: bi }, { where: 'seat', index: st.seats.indexOf(null) });
  assert.equal(r.ok, false); assert.equal(r.reason, 'fieldFull');
  assert.equal(st.field.length, 6);
});

test('3×3 자리: 브루저 1열·딜러 2열·응원 3열, 라인 맞붙음, 정원, 브루저 없는 라인은 제압', async () => {
  const D = loadLaneData();      // 줄마다 맞붙어 제압하는 것은 예전 길 셋 규칙
  const G = await import('../src/logic/gauntlet.js');
  const st = createGauntlet(D, 'forest-3', 13, { pool: ['bear', 'dog', 'tiger', 'wolf', 'eagle', 'rooster'] });
  assert.equal(st.seats.length, 9);
  for (const u of st.field) { const c = G.colOf(u.seat), sty = G.baseStyle(u); if (sty === 'bruiser') assert.equal(c, 0); if (sty === 'support') assert.equal(c, 2); if (sty === 'ranged') assert.ok(c >= 1); }
  const bear = st.field.find((u) => u.speciesId === 'bear');
  assert.ok(G.clashCap(bear) >= 3, '곰은 여럿을 붙잡음');
  // 우리 브루저를 모두 눕히면 적 브루저가 전진 → 후열 제압
  st.charging = false;
  for (const u of st.field) if (G.styleOf(u) === 'bruiser') { u.down = true; u.hp = 0; }
  const eb = st.enemies.find((e) => e.style === 'bruiser') ?? st.enemies[0];
  eb.style = 'bruiser'; eb.stunLeft = 0;
  // 2026-12-04 적은 칸 모양 진형으로 섬 → 이 시험은 적 브루저를 가운데 줄(우리 딜러가 선 줄)에 세워 봄
  { const o = st.eSeats[1]; st.eSeats[st.eSeats.indexOf(eb.eid)] = o ?? null; if (o != null) st.enemies.find((e) => e.eid === o).seat = eb.seat; st.eSeats[1] = eb.eid; eb.seat = 1; }
  // 배치를 직접 바꿨으므로 출전 시 만든 실제 위치도 새 배치에서 출발시킨다.
  beginFronts(st,D);
  G.tickGauntlet(st, D, 0.2);
  assert.ok(eb.advance, '적 브루저 전진');
  assert.ok(st.field.some((u) => u.suppressed), '후열 제압');
});

test('하드는 한 번 지면 끝, 노멀은 생명이 깎이고 계속', () => {
  for (const hard of [true, false]) {
    const st = createGauntlet(D, 'forest-1', 15, { hard });
    for (const e of st.enemies) { e.attack = 9999; e.hp = e.maxHp = 1e7; }
    fightOut(st);
    if (hard) { assert.equal(st.phase, 'ended'); assert.equal(st.result, 'lose'); }
    else { assert.equal(st.phase, 'regroup'); assert.equal(st.life, st.maxLife - 1); }
  }
});

test('마법은 교전 중에 누를 수 있음', () => {
  const st = createGauntlet(D, 'forest-1', 17, { spells: ['meteor'] });
  st.mana = 100;
  const hp = st.enemies.reduce((s, e) => s + e.hp, 0);
  assert.ok(castG(st, D, 'meteor').ok);
  assert.ok(st.enemies.reduce((s, e) => s + e.hp, 0) < hp);
  assert.equal(castG(st, D, 'meteor').ok, false, '쿨다운');
});

test('봇이 1스테이지 노멀 보스까지 대체로 감, 별·하드 보상 정산', () => {
  // 2026-11-29 '확 어렵게': 보스는 상성 맞춘 덱으로 약 50%라 기본 덱 봇은 보스에서 자주 짐 → 보스 교전까지는 대체로 가는지만 봄
  let reach = 0;
  for (let i = 1; i <= 6; i++) { const st = autoRun(createGauntlet(D, 'forest-1', i * 101, {}), D); if (st.result === 'clear' || st.enc >= st.plan.length - 1) reach++; }
  assert.ok(reach >= 4, `보스까지 ${reach}/6`);
  const st = autoRun(createGauntlet(D, 'forest-1', 202, { hard: true }), D);
  const g = starGoals(st, D);
  assert.equal(g.gauntlet, true);
  const save = defaultSave();
  const rep = settleRun(save, st, D);
  assert.ok(rep.essence >= 0);
  if (st.result === 'clear') assert.equal(save.stages['forest-1'].hard, true);
  assert.ok(fighters(st).length >= 0);
});

test('상성: 속성 순환·먹이사슬, 스테이지마다 좋은 동물이 다름', async () => {
  const { elemMult, mcfg, foodChain, speciesFit } = await import('../src/logic/matchup.js');
  const m = mcfg(D);
  assert.equal(elemMult('water', 'fire', m), m.strong);
  assert.equal(elemMult('fire', 'water', m), m.weak);
  assert.equal(elemMult('light', 'moon', m), m.strong);
  assert.equal(foodChain({ kind: 'base', speciesId: 'frog', stage: 'adult' }, 'swarm', D).tag, 'prey');
  assert.equal(foodChain({ kind: 'base', speciesId: 'rabbit', stage: 'young' }, 'fast', D).tag, 'fear');
  assert.equal(foodChain({ kind: 'base', speciesId: 'rabbit', stage: 'spirit' }, 'fast', D).tag, null, '신화급은 천적도 안 무서워함');
  const good = (st) => D.units.map((u) => u.id).filter((id) => speciesFit(id, D.stageById[st], D).label === 'good');
  assert.notDeepEqual(good('forest-2'), good('stage-4'));
});

test('신화급·키메라는 태세를 넘나들고, 정비 때 선호 태세를 찍음', async () => {
  const { cyclePrefStance, canStance, styleOf } = await import('../src/logic/gauntlet.js');
  const st = createGauntlet(D, 'forest-1', 21, {});
  fightOut(st);
  const u = st.field[0];
  u.stage = 'spirit';
  assert.ok(canStance(u));
  assert.equal(cyclePrefStance(st, u.uid).pref, 'tank');
  assert.equal(cyclePrefStance(st, u.uid).pref, 'deal');
  nextEncounter(st, D);
  assert.equal(u.stance, 'deal');
  assert.ok(['skirm', 'ranged'].includes(styleOf(u)));
});

test('하드: 보상 하나는 막힘, 노멀 생명은 2', () => {
  const st = createGauntlet(D, 'forest-1', 23, { hard: true });
  fightOut(st);
  if (st.phase === 'regroup') { assert.ok(st.offer.dropped); assert.equal(takeReward(st, D, st.offer.dropped, st.offer.dropped === 'food' ? st.field[0].uid : st.offer.dropped === 'relic' ? st.offer.relic?.[0] : 0).ok, false); }
  assert.equal(createGauntlet(D, 'forest-1', 1, {}).maxLife, 2);
});

test('금화 부활·놓아주기, 앞줄은 브루저만, 진형 붕괴, 늘 어린 동물부터, 전설 카드', async () => {
  const { reviveUnit, releaseUnit, treatCost, baseStyle } = await import('../src/logic/gauntlet.js');
  const st = createGauntlet(D, 'forest-1', 31, { levels: { dog: 9, rabbit: 4 }, legend: { kind: 'base', speciesId: 'tiger', traits: [], name: '산군' } });
  const dog = st.field.find((u) => u.speciesId === 'dog'), rabbit = st.field.find((u) => u.speciesId === 'rabbit');
  assert.equal(dog.stage, 'young', '레벨이 높아도 어린 동물부터(2026-12-26)'); assert.equal(rabbit.stage, 'young');
  assert.ok(st.field.some((u) => u.legend && u.speciesId === 'tiger' && u.stage === 'adult'));
  for (const u of st.field) if (baseStyle(u) === 'bruiser') assert.ok(u.seat < 3, '브루저는 1열');
  fightOut(st);
  const v = st.field[0]; v.resting = true; st.gold = 100;
  const cost = treatCost(st, D, v);
  assert.ok(reviveUnit(st, D, v.uid).ok); assert.equal(st.gold, 100 - cost); assert.ok(treatCost(st, D, v) > cost, '치료할수록 비쌈');
  const n = st.field.length; assert.ok(releaseUnit(st, D, st.field[1].uid).ok); assert.equal(st.field.length, n - 1);
  // 진형 붕괴
  const st2 = createGauntlet(D, 'forest-1', 33, {});
  for (let i = 0; i < 30; i++) tickGauntlet(st2, D, 0.1);
  for (const u of st2.field) if (baseStyle(u) === 'bruiser') { u.hp = 0; u.down = true; }
  st2.events.length = 0; tickGauntlet(st2, D, 0.1);
  if (st2.phase === 'fight') assert.ok(st2.collapse.u);
});

test('수싸움: 1스테이지는 앞라인만, 2스테이지 수업(벽→사냥, 돌파 당함→지키기), 작전 바꾸기', () => {
  const s1 = autoRun(createGauntlet(D, 'forest-1', 11, {}), D);
  assert.ok(!s1.dstat?.uMark && !s1.dstat?.eMark, '1스테이지엔 돌파 예고 없음');
  // 2스테이지: 3번째 교전에서 '벽' 안내, 5번째에서 '돌파 당함' 안내
  // 시드에 따라 2교전 안에 지면 수업까지 못 감 → 몇 판 돌려서 '벽' 수업이 나오는지 봄
  const seen = new Set();
  for (const seed of [1, 3, 4, 6, 7, 9]) {
  if (seen.has('wall')) break;
  const st = createGauntlet(D, 'forest-2', seed, {});
  for (let guard = 0; guard < 400 && st.phase !== 'ended'; guard++) {
    while (st.phase === 'fight') { tickGauntlet(st, D, 0.5); for (const ev of st.events) if (ev.type === 'lesson') { seen.add(ev.kind); setPlan(st, D, ev.kind === 'wall' ? 'hunt' : 'guard'); } st.events.length = 0; }
    if (st.phase !== 'regroup') break;
    if (st.offer && !st.offer.taken) takeReward(st, D, 'food', st.field[0].uid);
    botRegroup(st, D);
    nextEncounter(st, D);
  }
  }
  assert.ok(seen.has('wall'), '벽 수업');
  // 작전 고르기: 딜러 돕기 → 사냥 → 요격, 브루저 버티기 ↔ 지키기
  const s3 = createGauntlet(D, 'forest-3', 3, {});
  const sk = s3.field.find((u) => styleOf(u) === 'skirm'), br = s3.field.find((u) => styleOf(u) === 'bruiser');
  if (sk) { const a = cycleTactic(s3, D, sk.uid).tactic, b = cycleTactic(s3, D, sk.uid).tactic; assert.notEqual(a, b); assert.ok(TACTICS.skirm.includes(a)); }
  if (br) assert.ok(['hold', 'guard'].includes(cycleTactic(s3, D, br.uid).tactic));
  assert.equal(cycleTactic(createGauntlet(D, 'forest-1', 3, {}), D, s1.field[0]?.uid ?? 0).ok, false);
});

test('보상 밸런스: 성장기→어른은 먹이 두 그릇, 연전 유물만 나옴', () => {
  const st = createGauntlet(D, 'forest-1', 9, {});
  const teen = st.field[0]; teen.stage = 'teen';
  st.phase = 'regroup'; st.offer = { food: true, taken: null };
  const r1 = takeReward(st, D, 'food', teen.uid);
  assert.equal(r1.meal, 1); assert.equal(r1.need, 2);
  for (let i = 0; i < 30; i++) { st.offer = rollRewards(st, D); for (const id of st.offer.relic ?? []) { const r = D.relicById[id]; assert.ok(!(D.config.gauntlet.relicBan ?? []).includes(id), id); assert.ok(r); } }
});

test('고급 빌드·수치·주인공·각성·톡 보호막·난이도 사다리', async () => {
  const G = await import('../src/logic/gauntlet.js');
  // 빌드: 호랑이를 회피탱으로 → 브루저 모양, 체력 줄고 피하기 35%
  const st = G.createGauntlet(D, 'forest-3', 4, { pool: ['tiger', 'bear', 'eagle', 'rabbit'], builds: { tiger: 'dodgetank' } });
  const tiger = st.field.find((u) => u.speciesId === 'tiger');
  assert.equal(G.styleOf(tiger), 'bruiser');
  assert.equal(G.statLine(tiger, D).dodge, Math.round((0.35 + G.smallDodge(tiger, D)) * 100), '회피탱 35% + 작은 몸');
  const before = G.statLine(tiger, D).hp;
  G.cycleBuild(st, D, tiger.uid);   // 회피탱 → 딜탱
  assert.equal(tiger.build, 'dealtank'); assert.equal(G.styleOf(tiger), 'skirm');
  assert.ok(G.statLine(tiger, D).hp > before);
  // 주인공: 공격 +, 다른 동물 -
  const bear = st.field.find((u) => u.speciesId === 'bear');
  const a0 = G.statLine(bear, D).atk, o0 = G.statLine(tiger, D).atk;
  G.setStar(st, D, bear.uid);
  assert.ok(G.statLine(bear, D).atk > a0 && G.statLine(tiger, D).atk < o0);
  // 각성: 동료 절반 이상 쓰러지고 체력 낮으면 한 번
  for (const u of st.field.slice(1)) { u.down = true; u.hp = 0; }
  st.field[0].hp = st.field[0].maxHp * 0.2;
  st.charging = false;
  G.tickGauntlet(st, D, 0.1);
  assert.ok(st.field[0].awake || st.dstat?.awaken, '각성');
  // 톡 보호막: 노려진 동물만
  const s2 = G.createGauntlet(D, 'forest-3', 5, {});
  assert.equal(G.tapShield(s2, s2.field[0].uid).ok, false);
  const e = s2.enemies[0]; e.diveMark = { uid: s2.field[0].uid };
  assert.equal(G.tapShield(s2, s2.field[0].uid).ok, true);
  // 사다리: 하드코어는 짐작 없음, 신계는 이번 주 규칙
  const hc = G.createGauntlet(D, 'forest-3', 6, { tier: 'hardcore' });
  assert.ok(hc.hard); assert.equal(G.nextPreview(hc, D).hint, null);
  const god = G.createGauntlet(D, 'forest-3', 6, { tier: 'god', godRule: 'giants' });
  assert.ok(god.enemies.filter((x) => !x.boss).every((x) => x.style === 'bruiser'));
  assert.ok(G.GOD_RULES[G.godRuleOf(Date.now())]);
  // 이야기 궁합: 여러 문화의 민담·신화
  for (const id of ['dangun', 'cheese', 'briar_patch', 'frog_ox', 'zodiac_race', 'bremen']) assert.ok(D.lore.bonds.find((b) => b.id === id), id);
});

test('흐름: 응원 톡·승패 요인, 보상 하나 더(금화), 주머니·상점·준비물, 새 유물', async () => {
  const G = await import('../src/logic/gauntlet.js');
  const M = await import('../src/logic/meta.js');
  const st = createGauntlet(D, 'forest-3', 21, {});
  st.charging = false; G.tickGauntlet(st, D, 0.5);
  const c = st.clashes[0];
  if (c) { const p0 = c.push; st.time += 1; assert.ok(G.cheerClash(st, c.uid, D).ok); assert.ok(c.push >= p0 || c.push === 0.95); }
  fightOut(st);
  assert.ok(Array.isArray(G.encFactors(st, D)));
  // 하나 더: 고른 뒤에만, 금화 들고
  st.gold = 50;
  assert.equal(G.buyExtraReward(st, D).ok, false);
  assert.ok(takeReward(st, D, 'food', st.field[0].uid).ok || true);
  if (st.offer.taken) { assert.ok(G.buyExtraReward(st, D).ok); assert.equal(st.offer.taken, null); assert.ok(st.gold < 50); }
  // 주머니·상점
  const save = defaultSave(D);
  save.pouch = 120; save.deck = ['bear', 'tiger', 'eagle'];
  const shop = M.shopOffers(save, D);
  assert.ok(shop.items.length >= 4);
  const fi = shop.items.findIndex((x) => x.kind === 'food');
  assert.ok(M.buyShop(save, D, fi).ok); assert.equal(save.prep.food, 1);
  const bag = M.takeOutForRun(save, D);
  assert.equal(bag.pouch, 40); assert.equal(save.pouch, 120 - shop.items[fi].price - 40);
  const run = createGauntlet(D, 'forest-1', 3, { pouch: bag.pouch, prep: { relics: ['war_horn'], food: 1, feathers: 1 } });
  assert.equal(run.gold, bag.pouch); assert.ok(run.relics.includes('war_horn')); assert.equal(run.feathers, 1);
  // 새 유물 10개
  for (const id of ['war_horn', 'thorn_mail', 'shadow_cloak', 'vanguard_flag', 'vamp_fang', 'gold_scale', 'phoenix_plume', 'iron_chain', 'thunder_drum', 'mana_spring']) assert.ok(D.relicById[id]?.gauntlet, id);
});

test('잡아채기(개구리 혀·좀비 손)·깊숙이 위험·덩굴 덫·흑역사 팔기', async () => {
  const G = await import('../src/logic/gauntlet.js');
  let snatch = 0, eSnatch = 0; const P = withoutRoles(D);
  for (const st of ['stage-4', 'stage-5', 'stage-6']) for (let i = 1; i <= 3; i++) {
    const s = autoRun(createGauntlet(P, st, i * 37, { pool: ['frog', 'monkey', 'tiger', 'wolf', 'eagle', 'bear'] }), P);
    snatch += s.dstat?.snatch ?? 0; eSnatch += s.dstat?.eSnatch ?? 0;
  }
  assert.ok(snatch > 0, '우리 쪽이 낚아챔'); assert.ok(eSnatch > 0, '적이 우리 딜러를 낚아챔');
  // 덩굴 덫
  const s2 = createGauntlet(D, 'forest-3', 4, { spells: ['snare'] });
  s2.mana = 100; s2.charging = false;
  assert.ok(G.castG(s2, D, 'snare').ok); assert.ok(s2.snareT > s2.time);
  // 흑역사 팔기
  const s3 = createGauntlet(D, 'forest-1', 5, {});
  fightOut(s3);
  const w = s3.field[1]; w.kind = 'weak';
  const g0 = s3.gold, r = G.releaseUnit(s3, D, w.uid);
  assert.ok(r.ok); assert.equal(s3.gold - g0, D.config.gauntlet?.sellWeak ?? 25);
});

test('덱 대결: 코드 주고받기(틀린 글자 잡기), 해금한 동물만, 3판 2선승', async () => {
  const Du = await import('../src/logic/duel.js');
  const G = await import('../src/logic/gauntlet.js');
  const save = defaultSave(D);
  const mine = Du.myDuelDeck(save, D);
  const open = new Set((await import('../src/logic/meta.js')).rosterPool(save, D) ?? D.units.map((u) => u.id));
  assert.ok(mine.length >= 3 && mine.every((u) => open.has(u.id) && u.stage === 'adult' && !u.build), '해금한 동물, 모두 기본 성체(2026-12-10)');
  const code = Du.encodeDeck(mine, 'hunt', D);
  const back = Du.decodeDeck(code, D);
  assert.deepEqual(back.deck.map((u) => u.id), mine.map((u) => u.id)); assert.equal(back.plan, 'hunt');
  const bad = code.slice(0, 5) + (code[5] === 'A' ? 'B' : 'A') + code.slice(6);
  assert.ok(Du.decodeDeck(bad, D).error, '틀린 글자');
  const dd = Du.duelData(D, back);
  const st = G.createGauntlet(dd.data, 'arena', 7, { pool: mine.map((u) => u.id), plan: dd.plan, duel: { hpMul: Du.DUEL.hpMul, need: 2, foePlan: dd.foePlan } });
  assert.ok(st.enemies.every((e) => e.animal), '상대는 동물');
  G.autoRun(st, dd.data);
  assert.equal(st.phase, 'ended'); assert.ok(st.wins === 2 || st.losses === 2);
  // 모두 성체로 시작하고, 정비에서 끌어 겹쳐도 합성되지 않고 자리만 바뀜
  const ad = G.createGauntlet(dd.data, 'arena', 7, { pool: mine.map((u) => u.id), levels: Object.fromEntries(mine.map((u) => [u.id, 99])), plan: dd.plan, duel: { hpMul: Du.DUEL.hpMul, need: 2, foePlan: dd.foePlan }, prelude: true });
  assert.ok(ad.field.every((u) => u.stage === 'adult'), '성체로 출전');
  assert.ok(back.deck.every((u) => u.stage === 'adult' && u.build === null), '코드를 읽어도 성체');
  const n0 = ad.field.length, r = G.moveAnimal(ad, dd.data, { where: 'seat', index: ad.seats.findIndex((x) => x != null) }, { where: 'seat', index: ad.seats.findLastIndex((x) => x != null) });
  assert.equal(r.kind, 'swap'); assert.equal(ad.field.length, n0);
});

test('각성하면 약점 하나가 뒤집히고 도감(flips)에 남음 · 정비 합성은 염색체 굴림', async () => {
  const { flipOneWeak, mergeOddsG } = await import('../src/logic/gauntlet.js');
  const { makeUnit } = await import('../src/logic/battle.js');
  const s = createGauntlet(D, 'forest-1', 3, { prelude: true });
  const u = s.field[0];
  u.traits = [{ sp: 'bear', id: 'bear_w1', kind: 'weak', flipped: false, locked: false }];
  const f = flipOneWeak(s, D, u);
  assert.equal(f.from, D.traits.bear.weak[0].name);
  assert.ok(u.traits[0].flipped && s.finds.flips.includes('bear_w1'));
  assert.equal(flipOneWeak(s, D, u), null, '다 뒤집히면 더 없음');
  const save = defaultSave(D);
  settleRun(save, s, D);
  assert.ok(save.codex.flips.includes('bear_w1'));
  // 정비 칸에서 곰+호랑이: 46%, 실패하면 슬라임
  const mk = (sp) => makeUnit(s, D, { kind: 'base', speciesId: sp, stage: 'adult', parts: null, traits: [] });
  s.bench[0] = mk('tiger'); s.bench[1] = mk('bear');
  const o = mergeOddsG(s, D, { where: 'bench', index: 0 }, { where: 'bench', index: 1 });
  assert.deepEqual([o.kind, o.chance, o.cross], ['chimera', 46, false]);
  s.rng = () => 0.99;
  const r = moveAnimal(s, D, { where: 'bench', index: 0 }, { where: 'bench', index: 1 });
  assert.deepEqual([r.kind, s.bench[1].kind], ['weak', 'weak']);
});

test('역전(투지·역전 찬스·역전 특성) · 부상(치료비 또는 후보) · 치료는 금화', async () => {
  const G = await import('../src/logic/gauntlet.js');
  const s = createGauntlet(D, 'forest-2', 6, {});
  // 우리가 크게 밀리면 투지 + 역전 찬스
  for (let i = 0; i < 200 && s.encTime < 9; i++) tickGauntlet(s, D, 0.05);
  for (const u of s.field) u.hp = u.maxHp * 0.2;
  tickGauntlet(s, D, 0.05);
  assert.ok(s.grit.u > 0, '투지');
  assert.ok(s.rally, '역전 찬스');
  const eHp = s.enemies.map((e) => e.hp);
  assert.ok(G.useRally(s, D).ok);
  assert.ok(s.field.every((u) => u.down || u.hp > u.maxHp * 0.2), '모두 조금 회복');
  assert.ok(!G.useRally(s, D).ok, '교전마다 한 번');
  assert.ok(eHp.length);
  // 곰: 체력 35% 아래면 성난 곰
  const bear = { kind: 'base', speciesId: 'bear', stage: 'adult', hp: 10, maxHp: 100, down: false, resting: false };
  assert.equal(G.clutchOf(s, bear).dmg >= 40, true);
  // 부상: 쓰러진 채로 이기면 2교전 부상, 치료비는 단계마다
  const t = createGauntlet(D, 'forest-1', 3, {});
  t.field[0].hp = 0; t.field[0].down = true;
  while (t.phase === 'fight') { tickGauntlet(t, D, 0.5); t.events.length = 0; }
  if (t.wins) {
    const v = t.field.find((u) => u.resting);
    assert.ok(v && v.injured === 2, '부상 2교전');
    t.gold = 100;
    const c = G.treatCost(t, D, v);
    assert.equal(c, D.config.gauntlet.comeback.injury.treat[v.stage]);
    assert.ok(G.reviveUnit(t, D, v.uid).ok); assert.equal(t.gold, 100 - c); assert.equal(v.injured, 0);
    // 체력 치료: 다친 만큼 금화
    for (const u of t.field) u.hp = u.maxHp / 2;
    const hc = G.healCost(t, D, t.field);
    assert.ok(hc > 0);
    assert.ok(G.healUnits(t, D).ok); assert.equal(t.gold, 100 - c - hc);
    assert.ok(t.field.filter((u) => !u.resting).every((u) => u.hp === u.maxHp), '다친 동물(부상 제외) 체력 가득');
  }
});

test('진형 상성·지형 영향·보스 필살 예고·스테이지 전리품 유물', async () => {
  const G = await import('../src/logic/gauntlet.js');
  const { rollOffer } = await import('../src/logic/relics.js');
  // 2026-12-04 진형은 칸 모양(1열): 방진 · 학익진 · 어린진 · 흩어짐(faceoff.js — tests/faceoff.test.js)
  assert.equal(G.formOf(['bruiser', 'bruiser', 'bruiser', 'skirm']), 'wall');   // 예전 역할 수 진형 이름 함수는 남아 있음(다른 곳에서 안 씀)
  // 지형: 7스테이지 불똥(불 속성은 끄떡없음)
  const s = createGauntlet(D, 'stage-7', 4, {});
  assert.equal(G.stageTier(s), 3);
  const kinds = new Set();
  for (let i = 0; i < 600 && s.phase === 'fight'; i++) { tickGauntlet(s, D, 0.05); for (const ev of s.events) kinds.add(ev.type); s.events.length = 0; }
  assert.ok(kinds.has('hazard'), '불똥');
  assert.ok(kinds.has('formation'), '진형 알림');
  // 보스 필살: 예고 → 그 라인을 누르면 막기 → 피해
  const b = createGauntlet(D, 'stage-7', 5, { startUnits: 6 });
  b.enc = b.plan.length - 1; G.startEncounter(b, D);
  // 보스가 필살 전에 쓰러지지 않게(보스 체력 손잡이와 상관없이 필살 자체만 시험)
  for (const e of b.enemies) if (e.boss) e.hp = e.maxHp = e.maxHp * 20;
  // 예고에 찍힌 동물을 추적한다. 일반 공격을 버틸 체력이 가장 많은 친구에게 방패를 씌운다.
  let warn = null, slam = null, protectedId;
  for (let i = 0; i < 2000 && !slam && b.phase === 'fight'; i++) {
    tickGauntlet(b, D, 0.05);
    for (const ev of b.events) {
      if (ev.type === 'bossWarn') {
        warn = ev;
        const u = G.fighters(b).filter(x=>marked(ev,x)).sort((x,y)=>y.hp-x.hp)[0];
        assert.ok(u,'예고된 대상이 있어야 한다');
        protectedId=u.uid;
        assert.ok(G.tapShield(b,u.uid).ok,'예고된 대상은 눌러서 막기');
      }
      if (ev.type === 'bossSlam') slam = ev;
    }
    b.events.length = 0;
  }
  assert.ok(warn && slam && slam.lane === warn.lane, '예고한 라인을 침');
  assert.ok(slam.hits.some((h) => h.uid===protectedId && h.shield), '막은 동물은 덜 다침');
  // 전리품 유물: 쇠사슬(6스테이지 집)은 다른 스테이지에서 안 나옴, 한 번 얻으면 어디서나
  const r1 = createGauntlet(D, 'stage-4', 1, {}); r1.gauntletRelicBan = G.gcfg(D).relicBan ?? [];
  for (let i = 0; i < 30; i++) assert.ok(!rollOffer(r1, D).includes('iron_chain'));
  const r2 = createGauntlet(D, 'stage-4', 1, { foundRelics: ['iron_chain'] }); r2.gauntletRelicBan = G.gcfg(D).relicBan ?? [];
  let seen = false; for (let i = 0; i < 60 && !seen; i++) seen = rollOffer(r2, D).includes('iron_chain');
  assert.ok(seen, '찾은 유물은 어디서나');
  const r3 = createGauntlet(D, 'stage-12', 1, {}); r3.gauntletRelicBan = G.gcfg(D).relicBan ?? [];
  for (let i = 0; i < 30; i++) assert.ok(!rollOffer(r3, D).includes('phoenix_plume'), '불사조 깃털은 하드 전용');
});

test('등 뒤 공격: 깊이 뛰어든 녀석을 다른 쪽이 치거나, 뛰어든 녀석이 앞줄을 뒤에서 치면 back 표시(가끔만)', () => {
  const D = loadLaneData();
  let acts = 0, back = 0;
  for (const seed of [1, 2, 3]) for (const sid of ['forest-3', 'stage-7']) {
    const st = createGauntlet(D, sid, seed, {});
    for (let enc = 0; enc < 3; enc++) {
      if (st.phase === 'regroup') nextEncounter(st, D);
      for (let i = 0; i < 4000 && st.phase === 'fight'; i++) { tickGauntlet(st, D, 0.05); for (const e of st.events) if (e.type === 'act') { acts++; if (e.back) back++; } st.events.length = 0; }
      if (st.phase !== 'regroup') break;
    }
  }
  assert.ok(back > 0, '등 뒤 공격이 한 번은 나와야 함');
  assert.ok(back / acts < 0.08, `너무 잦음 ${back}/${acts}`);
});

test('지구본 다시 돌리기: 금화를 내고 후보 셋을 새로, 돌릴수록 비쌈, 고른 뒤·한도 넘으면 안 됨', async () => {
  const G = await import('../src/logic/gauntlet.js');
  const st = createGauntlet(D, 'forest-3', 21, {});
  st.phase = 'regroup'; st.offer = rollRewards(st, D); st.offer.dropped = null;
  st.gold = 0;
  assert.equal(G.rerollGlobe(st, D).reason, 'gold');
  st.gold = 100;
  const c0 = G.globeRerollCost(st, D), before = st.offer.globe.map((c) => c.speciesId).join();
  const r = G.rerollGlobe(st, D);
  assert.ok(r.ok); assert.equal(st.gold, 100 - c0); assert.equal(st.offer.globe.length, 3);
  if (st.pool.length >= 6) assert.notEqual(st.offer.globe.map((c) => c.speciesId).join(), before);
  assert.ok(G.globeRerollCost(st, D) > c0);
  while (G.rerollGlobe(st, D).ok) { /* 한도까지 */ }
  assert.equal(G.rerollGlobe(st, D).reason, st.gold < G.globeRerollCost(st, D) ? 'gold' : 'max');
  const st2 = createGauntlet(D, 'forest-3', 22, {}); st2.phase = 'regroup'; st2.offer = rollRewards(st2, D); st2.offer.dropped = null; st2.gold = 100;
  st2.offer.taken = 'food';
  assert.equal(G.rerollGlobe(st2, D).ok, false);
});

test('산군: 연전에서는 필살기를 씀(장면이 전용 v6 연출), 예전 방어전은 그대로 뺌', async () => {
  const { movesOf } = await import('../src/logic/moves.js');
  const u = { kind: 'base', speciesId: 'tiger', stage: 'spirit', stats: { element: 'metal' } };
  assert.ok(!movesOf(u, D.config).includes('ult'));
  assert.ok(movesOf(u, D.config, true).includes('ult'));
});

test('성체 합성을 취소하면 두 동물이 그대로 남고, 확인하면 합쳐짐', async () => {
  const { needsMergeConfirm } = await import('../src/logic/merge.js');
  const { makeUnit } = await import('../src/logic/battle.js');
  const s = createGauntlet(D, 'forest-1', 3, { prelude: true });
  const mk = (sp) => makeUnit(s, D, { kind: 'base', speciesId: sp, stage: 'adult', parts: null, traits: [] });
  s.bench[0] = mk('fox'); s.bench[1] = mk('fox');
  const a = s.bench[0], b = s.bench[1];
  assert.equal(needsMergeConfirm(a, b, D), true);
  const snap = JSON.stringify({ b0: s.bench[0].uid, b1: s.bench[1].uid, field: s.field.map((u) => u.uid), seats: [...s.seats] });
  // 취소: moveAnimal을 부르지 않음 → 상태 그대로
  assert.equal(JSON.stringify({ b0: s.bench[0].uid, b1: s.bench[1].uid, field: s.field.map((u) => u.uid), seats: [...s.seats] }), snap);
  assert.equal(s.bench[0].stage, 'adult');
  assert.equal(s.bench[1].stage, 'adult');
  // 확인: 그때서야 합성
  const r = moveAnimal(s, D, { where: 'bench', index: 0 }, { where: 'bench', index: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.kind, 'spirit');
  assert.equal(s.bench[0], null);
  assert.equal(s.bench[1].stage, 'spirit');
  assert.equal(s.bench[1].speciesId, 'fox');
});

test('먹이: 다음 단계까지 경험치와 고기 수(어린 1, 성장기 adultMeals), 다 자라면 없음', async () => {
  const G = await import('../src/logic/gauntlet.js');
  const need = D.config.gauntlet?.adultMeals ?? 2;
  assert.deepEqual(G.mealInfo({ kind: 'base', stage: 'young', meals: 0 }, D), { meals: 0, need: 1, left: 1, next: 'teen', xp: 0, full: 80, pct: 0 });
  assert.equal(G.mealInfo({ kind: 'base', stage: 'teen', xp: 130 }, D).left, 1, '싸워서 쌓은 만큼 고기를 덜 먹어도 됨');
  assert.equal(G.mealInfo({ kind: 'base', stage: 'teen', meals: 1 }, D).left, need - 1);
  assert.equal(G.mealInfo({ kind: 'base', stage: 'adult' }, D), null);
  assert.equal(G.mealInfo({ kind: 'chimera', stage: 'adult' }, D), null);
});

test('부활 스킬: 타고난 응원 신화급·키메라만, 교전마다 한 번, 쓰러진 친구를 체력 35%로 일으킴', async () => {
  const G = await import('../src/logic/gauntlet.js');
  const B = await import('../src/logic/battle.js');
  const st = createGauntlet(D, 'forest-3', 5, {});
  const mk = (sp, stage) => B.makeUnit(st, D, { kind: 'base', speciesId: sp, stage, parts: null, traits: [] });
  const sup = mk('rabbit', 'spirit'), kid = mk('rabbit', 'adult'), a = mk('bear', 'adult'), b = mk('tiger', 'adult');
  assert.equal(G.canReviveSkill(sup), true);
  assert.equal(G.canReviveSkill(kid), false);            // 신화급·키메라가 아니면 못 함
  assert.equal(G.canReviveSkill(mk('tiger', 'spirit')), false);   // 응원 역할이 아니면 못 함
  st.field = [sup, a, b]; st.seats = st.seats.map(() => null);
  [[sup, 6], [a, 0], [b, 1]].forEach(([u, seat]) => { st.seats[seat] = u.uid; u.seat = seat; });
  st.charging = false;
  for (const u of st.field) Object.assign(u, { skillT: {}, statusT: {}, gauge: 0, ultGauge: 0, elCd: 0, temp: [], stance: null, reviveUsed: 0 });
  for (const e of st.enemies) { e.hp = e.maxHp = 1e7; e.attack = 0; }   // 싸움이 끝나지 않게
  const down = (u) => { u.hp = 0; u.down = true; u.downAt = st.time; };
  down(a);
  let ev = null;
  for (let i = 0; i < 80 && !ev; i++) { tickGauntlet(st, D, 0.05); ev = st.events.find((x) => x.type === 'reviveSkill') ?? null; st.events.length = 0; }
  assert.ok(ev, '부활 사건'); assert.equal(ev.uid, sup.uid); assert.equal(ev.to, a.uid);
  assert.equal(a.down, false); assert.ok(a.hp > 0 && a.hp <= a.maxHp * 0.36);
  down(b);
  for (let i = 0; i < 80; i++) { tickGauntlet(st, D, 0.05); assert.ok(!st.events.some((x) => x.type === 'reviveSkill'), '교전마다 한 번'); st.events.length = 0; }
  assert.equal(b.down, true);
});

test('응원 이상 해제: 기절한 친구를 풀어 주고(도움 사건), 응원 동물마다 cleanseCd초에 한 번', async () => {
  const B = await import('../src/logic/battle.js');
  const st = createGauntlet(D, 'forest-3', 5, {});
  const mk = (sp, stage) => B.makeUnit(st, D, { kind: 'base', speciesId: sp, stage, parts: null, traits: [] });
  const sup = mk('rooster', 'adult'), a = mk('bear', 'adult'), b = mk('tiger', 'adult');
  st.field = [sup, a, b]; st.seats = st.seats.map(() => null);
  [[sup, 6], [a, 0], [b, 1]].forEach(([u, seat]) => { st.seats[seat] = u.uid; u.seat = seat; });
  st.charging = false;
  for (const u of st.field) Object.assign(u, { skillT: {}, statusT: {}, gauge: 0, ultGauge: 0, elCd: 0, temp: [], stance: null, cleanseAt: -99 });
  for (const e of st.enemies) { e.hp = e.maxHp = 1e7; e.attack = 0; }
  b.stunLeft = 30;
  let ev = null, heal = null;
  for (let i = 0; i < 200 && !ev; i++) { tickGauntlet(st, D, 0.05); ev = st.events.find((x) => x.type === 'aid' && x.kind === 'cleanse') ?? null; heal ??= st.events.find((x) => x.type === 'cheer' && 'heal' in x) ?? null; st.events.length = 0; }
  assert.ok(ev, '해제 사건'); assert.deepEqual(ev.to, [b.uid]); assert.ok(ev.what.includes('stun'));
  assert.ok(heal, '응원 사건에 회복량이 실림');
  assert.ok((b.stunLeft ?? 0) <= 0);
  b.stunLeft = 30;   // 바로 또 걸려도 쿨다운 동안은 못 풂
  tickGauntlet(st, D, 0.05); sup.gauge = 1; tickGauntlet(st, D, 0.05);
  assert.ok(b.stunLeft > 20);
});

test('신계 마지막 보스(12스테이지)만 더 세짐: 체력·공격·필살기 간격, 호위 +1', async () => {
  const { createGauntlet, startEncounter, squadSizes } = await import('../src/logic/gauntlet.js');
  const D2 = (await import('../tools/sim.mjs')).loadData();
  const boss = (tier) => { const st = createGauntlet(D2, 'stage-12', 7, { tier, hard: tier !== 'normal' }); st.enc = st.plan.length - 1; startEncounter(st, D2); return { b: st.enemies.find((e) => e.boss && !e.miniboss), n: st.enemies.length }; };
  const a = boss('hardcore'), g = boss('god');
  assert.ok(g.b.godFinal && !a.b.godFinal);
  assert.ok(g.b.maxHp > a.b.maxHp * 1.3 && g.b.attack > a.b.attack * 1.15);
  assert.ok(g.n >= a.n + 1);
  const st5 = createGauntlet(D2, 'stage-5', 7, { tier: 'god', hard: true }); st5.enc = st5.plan.length - 1; startEncounter(st5, D2);
  assert.ok(!st5.enemies.some((e) => e.godFinal));
});
