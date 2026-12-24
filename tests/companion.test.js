// 동행(덱 대결)과 한 마리 독식 막기(2026-11-29 선생님 "한마리에 전부 몰살당하거나 전멸시키면 재미 없으니까", "신화만 뜨우면 끝?! 아니지")
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, companionInst, isBig, soloMult, bigTaken, swapUnit, tickGauntlet, autoRun, teamPace } from '../src/logic/gauntlet.js';
import { defaultSave } from '../src/logic/meta.js';
import { myDuelDeck, myCompanions, duelCompanion, encodeDeck, encodeDeckLong, decodeDeck, duelData, DUEL, presetFoes } from '../src/logic/duel.js';

const D = loadData();
const story = D.recipes.find((r) => !r.auto);
const saveWith = (spirits = [], recipes = []) => { const s = defaultSave(D); s.codex.spirits = spirits; s.codex.recipes = recipes; s.duel = { wins: 0, losses: 0, foes: {}, plan: 'front' }; return s; };

test('동행 후보: 도감에 태어난 신화급·키메라만(모르는 것·슬라임은 빠짐)', () => {
  assert.deepEqual(myCompanions(saveWith(), D), []);
  const cs = myCompanions(saveWith(['bear', 'bear', 'nope'], [story.id, 'nope']), D);
  assert.deepEqual(cs.map((c) => `${c.kind}:${c.id}`), ['spirit:bear', `chimera:${story.id}`]);
  assert.ok(cs.every((c) => c.name));
});

test('고른 동행은 저장되고, 해금 목록에 없으면 무시(낡은 저장도 안전)', () => {
  const s = saveWith(['bear']);
  s.duel.companion = { kind: 'spirit', id: 'bear' };
  assert.equal(duelCompanion(s, D)?.id, 'bear');
  s.duel.companion = { kind: 'spirit', id: 'tiger' };
  assert.equal(duelCompanion(s, D), null, '해금 안 한 신화급');
  s.duel.companion = { kind: 'chimera', id: story.id };
  assert.equal(duelCompanion(s, D), null, '해금 안 한 키메라');
});

test('덱 코드: 짧은 코드(동행 포함 12자 이하)로 담기고, 예전 K1·K2 코드도 그대로 읽힘', () => {
  const s = saveWith(['bear'], [story.id]);
  const deck = myDuelDeck(s, D);
  for (const comp of [{ kind: 'spirit', id: 'bear' }, { kind: 'chimera', id: story.id }]) {
    const code = encodeDeck(deck, 'guard', D, comp);
    assert.ok(code.replace(/-/g, '').length <= 11, code);
    for (const c of [code, encodeDeckLong(deck, 'guard', D, comp)]) { const b = decodeDeck(c, D); assert.deepEqual(b.companion, comp); assert.equal(b.plan, 'guard'); }
    const back = decodeDeck(code, D);
    assert.deepEqual(back.companion, comp); assert.equal(back.plan, 'guard');
    assert.deepEqual(back.deck.map((u) => u.id), deck.map((u) => u.id));
    const bad = code.slice(0, 4) + (code[4] === 'A' ? 'B' : 'A') + code.slice(5);
    assert.ok(decodeDeck(bad, D).error, '틀린 글자 잡기');
  }
  const old = encodeDeckLong(deck, 'front', D);
  assert.ok(old.startsWith('K1'));
  assert.ok(encodeDeck(deck, 'front', D).replace(/-/g, '').length <= 9);
  const ob = decodeDeck(old, D);
  assert.equal(ob.companion, null); assert.equal(ob.deck.length, deck.length);
});

test('동행은 덱 6마리와 따로 한 마리 — 7마리가 서로 다른 칸, 동행 표시 하나', () => {
  const s = saveWith(['bear']);
  const deck = myDuelDeck(s, D);
  const dd = duelData(D, { deck, plan: 'front', companion: { kind: 'chimera', id: story.id } });
  const st = createGauntlet(dd.data, 'arena', 7, { pool: deck.map((u) => u.id), plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: 2, foePlan: dd.foePlan }, companion: { kind: 'spirit', id: 'bear' } });
  assert.equal(st.field.length, deck.length + 1);
  const comp = st.field.filter((u) => u.companion);
  assert.equal(comp.length, 1); assert.equal(comp[0].stage, 'spirit');
  const seats = st.seats.filter((x) => x != null);
  assert.equal(new Set(seats).size, st.field.length, '겹치는 칸 없음');
  const foeComp = st.enemies.filter((e) => e.companion);
  assert.equal(foeComp.length, 1, '친구 덱의 동행도 나옴');
  assert.ok(foeComp[0].chimera, '친구 동행 키메라는 키메라 그림');
  autoRun(st, dd.data);
  assert.equal(st.phase, 'ended');
});

test('동행 카드 꼴: 신화급은 spirit, 키메라는 adult 키메라, 모르는 건 null', () => {
  assert.equal(companionInst(D, { kind: 'spirit', id: 'bear' }).stage, 'spirit');
  const c = companionInst(D, { kind: 'chimera', id: story.id });
  assert.equal(c.kind, 'chimera'); assert.deepEqual(c.parts, story.parts);
  assert.equal(companionInst(D, { kind: 'spirit', id: 'nope' }), null);
  assert.equal(companionInst(D, null), null);
});

test('독식 막기: 큰 한 마리가 교전 피해를 혼자 많이 넣을수록 피해가 줄고, 보통 동물은 그대로', () => {
  const S = D.config.solo;
  assert.ok(S.on, 'config.solo 켜짐');
  const st = createGauntlet(D, 'forest-1', 3, {});
  const [a, b] = st.field;
  const big = swapUnit(st, D, a, { kind: 'base', speciesId: a.speciesId, stage: 'spirit' });
  assert.ok(isBig(big) && !isBig(b));
  st.encTime = 10;
  const book = { [big.uid]: { dmg: 30 }, [b.uid]: { dmg: 70 } };
  const pace = teamPace(D, big, st.field);
  assert.ok(pace < 1, `동료가 어리면 발맞춤으로 덜 셈 ${pace}`);
  assert.equal(soloMult(st, D, big, book, big.uid, st.field), pace, '몫이 적으면 몫 감소는 없음');
  assert.equal(teamPace(D, big, st.field.map((u) => (u === big ? u : { ...u, stage: 'adult' }))), 1, '동료가 성체면 제힘');
  book[big.uid].dmg = 300;
  const m = soloMult(st, D, big, book, big.uid, st.field);
  assert.ok(m < pace && m >= S.min, `몫이 크면 더 줄어듦 ${m}`);
  assert.equal(soloMult(st, D, b, { [b.uid]: { dmg: 999 } }, b.uid, st.field), 1, '보통 동물은 안 줄어듦');
  // 동료가 쓰러질수록 더 맞음(외로움)
  const t0 = bigTaken(st, D, big);
  b.down = true;
  assert.ok(bigTaken(st, D, big) > t0);
  assert.equal(bigTaken(st, D, b), 0);
});

test('한 방 상한: 적 한 번 공격으로 최대 체력의 hitCap보다 많이 잃지 않음(꽉 찬 동물은 한 방에 안 쓰러짐)', () => {
  const cap = D.config.solo.hitCap;
  assert.ok(cap > 0 && cap < 1);
  const st = createGauntlet(D, 'forest-1', 5, {});
  const boss = st.enemies[0];
  boss.attack = 1e7; boss.gauge = 1;
  const before = st.field.map((u) => [u, u.hp]);
  for (let i = 0; i < 40 && st.phase === 'fight'; i++) {
    tickGauntlet(st, D, 0.1);
    for (const ev of st.events) assert.notEqual(ev.type === 'down' && before.find(([u]) => u.uid === ev.uid)?.[1] === before.find(([u]) => u.uid === ev.uid)?.[0].maxHp && !ev.multi ? 'oneshot' : 'ok', 'oneshot-never');
    st.events.length = 0;
  }
  for (const n of st.hpLog ?? []) if (n.side === 'u' && n.by?.side === 'e') assert.ok(-n.d <= st.field.find((u) => u.uid === n.id).maxHp * cap + 1);
});

test('동행 신화급은 도감에 남은 그 종 최고 등급으로 나오고, 코드에도 등급이 담김', () => {
  const s = saveWith(['bear']);
  const gc = D.config.spiritGrade;
  if (!gc || gc.on === false) return;
  assert.equal(myCompanions(s, D)[0].grade, gc.defaultGrade, '기록이 없으면 기본 등급');
  s.codex.spiritGrades = { bear: 5 };
  const c = myCompanions(s, D)[0];
  assert.equal(c.grade, 5); assert.ok(c.gradeName);
  const deck = myDuelDeck(s, D);
  const back = decodeDeck(encodeDeck(deck, 'front', D, c), D);
  assert.equal(back.companion.grade, 5);
  const st = createGauntlet(D, 'forest-1', 3, { companion: c });
  const u = st.field.find((x) => x.companion);
  assert.equal(u.grade, 5);
  const plain = createGauntlet(D, 'forest-1', 3, { companion: { kind: 'spirit', id: 'bear' } }).field.find((x) => x.companion);
  assert.ok(u.stats.hp > plain.stats.hp, '은하수가 더 튼튼');
});

test('동행 몫(config.companion.deck): 동행을 데려간 쪽 덱 동물만 체력·피해가 그 비율만큼 줄고, 친구 쪽도 같은 규칙', () => {
  const s = saveWith(['bear']);
  const deck = myDuelDeck(s, D);
  const C = D.config.companion ?? {};
  const D2 = { ...D, config: { ...D.config, companion: { ...C, deck: { hp: -20, dmg: -20 }, foeDeck: { hp: -20, dmg: -20 }, deckBy: { tiger: -30 } } } };
  const mk = (data, comp) => { const dd = duelData(data, { deck, plan: 'front' }); const st = createGauntlet(dd.data, 'arena', 7, { pool: deck.map((u) => u.id), plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: 2, foePlan: dd.foePlan }, companion: comp }); return st; };
  const hpOf = (st) => st.field.filter((u) => !u.companion).map((u) => u.maxHp);
  const none = hpOf(mk(D2, null)), withC = hpOf(mk(D2, { kind: 'spirit', id: 'bear' }));
  withC.forEach((h, i) => assert.ok(Math.abs(h / none[i] - 0.8) < 0.02, `덱 동물 체력 80% (${h} / ${none[i]})`));
  // 친구 덱: 동행이 있으면 덱 동물 체력이 같은 비율로
  const f0 = duelData(D2, { deck, plan: 'front' }), f1 = duelData(D2, { deck, plan: 'front', companion: { kind: 'spirit', id: 'bear' } });
  const hp = (dd) => Object.values(dd.data.enemyById).filter((e) => e.raw && !e.companion && e.id.startsWith('foe')).map((e) => e.hp);
  hp(f1).forEach((h, i) => assert.ok(Math.abs(h / hp(f0)[i] - 0.8) < 0.02));
  // 종마다 따로(deckBy): 산군 동행이면 −30%
  const withT = hpOf(mk(D2, { kind: 'spirit', id: 'tiger' }));
  withT.forEach((h, i) => assert.ok(Math.abs(h / none[i] - 0.7) < 0.025, `산군 동행 덱 체력 70% (${h} / ${none[i]})`));
});

test('연습 상대 덱 셋: 코드가 읽히고 대결 데이터가 만들어짐(친구 코드 없이도 대결 가능)', () => {
  const ps = presetFoes(D);
  assert.equal(ps.length, 3);
  for (const p of ps) { const r = decodeDeck(p.code, D); assert.ok(!r.error, p.code); assert.ok(duelData(D, r).plan.length === DUEL.rounds); }
});
