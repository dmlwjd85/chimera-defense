// 2026-11-29: 패배 힌트(src/logic/hints.js, public/data/hints.json)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { hintContext, pickHints, josa } from '../src/logic/hints.js';
import { defaultSave } from '../src/logic/meta.js';
import * as G from '../src/logic/gauntlet.js';

const D = loadData(), H = D.hints;
const SCENES = ['Deck', 'Talent', 'Unlock', 'StageSelect'];

/** 아무 힌트도 안 걸리는 기본 묶음(테스트마다 필요한 칸만 바꿈) */
const BASE = {
  tier: null, special: null, stageId: 'forest-1', whyKey: null, enc: 2,
  save: { shards: 0, talentPoints: 3, talentBuyable: false, essence: 0, soulPet: 'dog', favor: null, unlock: false, pouch: 0 },
  field: { count: 6, young: 0, mixed: 1, merge: null, misplaced: 0, counts: { bruiser: 2, dealer: 2, support: 2 }, lanes: 1, trios: ['dealer'] },
  match: null, spells: { n: 1, casts: 2, mana: 10, max: 100, pick: { name: '☄별똥별', when: '적이 몰릴 때' } }, cmd: { used: 1, left: 2 },
  fm: D.formation, fav: { dmg: 4, chance: 4 },
};
const base = (over = {}) => {
  const out = { ...BASE, ...over };
  for (const k of ['save', 'field', 'spells']) out[k] = { ...BASE[k], ...(over[k] ?? {}) };
  return out;
};
const ids = (l) => l.map((h) => h.id);

test('hints.json: 모든 규칙에 판정이 있고 단추는 있는 화면만 가리킴', () => {
  assert.ok(H && H.rules.length >= 10);
  const seen = new Set();
  for (const r of H.rules) {
    assert.ok(!seen.has(r.id), '중복 ' + r.id); seen.add(r.id);
    assert.ok(Number.isFinite(r.pri));
    assert.ok(r.text || r.textBy, r.id);
    if (r.btn) assert.ok(r.btn.shop || SCENES.includes(r.btn.scene), r.id + ' 단추 화면');
  }
  for (const g of H.generic) if (g.btn) assert.ok(SCENES.includes(g.btn.scene));
  assert.ok(H.max >= 1 && H.max <= 2);
});

test('아무 문제 없으면 일반 힌트 하나, seed 로 돌려 가며', () => {
  const a = pickHints(base(), H, 0), b = pickHints(base(), H, 1);
  assert.equal(a.length, 1); assert.equal(b.length, 1);
  assert.ok(a[0].id.startsWith('g-')); assert.notEqual(a[0].id, b[0].id);
  assert.equal(pickHints(base(), H, H.generic.length)[0].id, a[0].id);
});

test('안 쓴 특성 조각 → "특성은 찍으셨나요?" 가 맨 위, 단추는 별자리 나무', () => {
  const l = pickHints(base({ save: { shards: 5, talentPoints: 0, talentBuyable: true } }), H);
  assert.equal(l[0].id, 'talentFirst');
  assert.match(l[0].text, /특성은 찍으셨나요/); assert.match(l[0].text, /5개/);
  assert.equal(l[0].btn.scene, 'Talent');
  // 이미 몇 개 찍었으면 문구가 달라짐
  const m = pickHints(base({ save: { shards: 4, talentPoints: 2, talentBuyable: true } }), H);
  assert.equal(m[0].id, 'talent'); assert.doesNotMatch(m[0].text, /찍으셨나요/);
  // 조각이 모자라 하나도 못 밝히면 안 나옴
  assert.ok(!ids(pickHints(base({ save: { shards: 0, talentPoints: 0, talentBuyable: false } }), H)).includes('talentFirst'));
});

test('에센스로 정 붙이기: 소울펫 먼저, 값·단계가 문구에 들어감', () => {
  const favor = { id: 'dog', name: '강아지', lv: 1, cost: 15, soul: true };
  const l = pickHints(base({ save: { essence: 40, favor } }), H);
  assert.equal(l[0].id, 'favorSoul');
  assert.match(l[0].text, /정을 붙여 보세요/); assert.match(l[0].text, /♥1→♥2/); assert.match(l[0].text, /💠15/); assert.match(l[0].text, /강아지/); assert.match(l[0].text, /피해·체력 \+4%, 나올 확률 \+4%/); assert.ok(l[0].text.length <= 80);
  assert.equal(l[0].btn.scene, 'Deck'); assert.equal(l[0].btn.args.sel, 'dog');
  // 소울펫이 아니면 우선순위 낮은 문구
  const d = pickHints(base({ save: { essence: 40, favor: { ...favor, soul: false } } }), H);
  assert.equal(d[0].id, 'favorDeck');
});

test('특성 → 에센스(정) 순서, 한 번에 두 줄까지', () => {
  const favor = { id: 'dog', name: '강아지', lv: 0, cost: 10, soul: true };
  const l = pickHints(base({ save: { shards: 3, talentPoints: 0, talentBuyable: true, essence: 30, favor }, field: { misplaced: 2 }, spells: { casts: 0 } }), H);
  assert.equal(l.length, 2);
  assert.deepEqual(ids(l), ['talentFirst', 'misplaced']);   // 자리 잘못(92) > 정(85)
});

test('자리 잘못 선 동물: 수치는 formation.json 에서', () => {
  const l = pickHints(base({ field: { misplaced: 3 } }), H);
  assert.equal(l[0].id, 'misplaced');
  const M = D.formation.misplace;
  assert.match(l[0].text, /3마리/); assert.match(l[0].text, new RegExp(`공격 −${Math.abs(M.dmg)}%`)); assert.match(l[0].text, new RegExp(`\\+${M.taken}%`)); assert.match(l[0].text, /추천 배치/);
});

test('상성: 보스 속성이면 보스 이름·이기는 속성, 유리한 동물이 있으면 안 나옴', () => {
  const match = { el: 'earth', icon: '⛰', name: '땅', good: 0, bad: 3, total: 6, boss: '우람멧돼지', counters: ['💧물', '🌿풀'] };
  const l = pickHints(base({ match }), H);
  assert.equal(l[0].id, 'matchup'); assert.match(l[0].text, /우람멧돼지/); assert.match(l[0].text, /💧물·🌿풀/); assert.equal(l[0].btn.args.stageId, 'forest-1');
  const plain = pickHints(base({ match: { ...match, boss: null } }), H);
  assert.match(plain[0].text, /⛰땅 속성 적이 많았/);
  assert.ok(!ids(pickHints(base({ match: { ...match, good: 2, bad: 1 } }), H)).includes('matchup'));
});

test('마법: 한 번도 안 씀 / 마력 남음, 보스에 졌을 땐 위로 올라옴', () => {
  assert.equal(pickHints(base({ spells: { casts: 0 } }), H)[0].id, 'spellUnused');
  assert.equal(pickHints(base({ spells: { casts: 3, mana: 90 } }), H)[0].id, 'spellMana');
  assert.ok(!ids(pickHints(base({ spells: { casts: 3, mana: 20 } }), H)).some((x) => x.startsWith('spell')));
  assert.ok(!ids(pickHints(base({ spells: { n: 0, casts: 0 } }), H)).some((x) => x.startsWith('spell')));
  const both = base({ whyKey: 'boss', spells: { casts: 0 }, save: { pouch: 100 } });
  assert.equal(pickHints(both, H)[0].id, 'spellUnused');
});

test('합치기·먹이·소울펫·줄·3마리·표적·상점·해금·난이도', () => {
  assert.equal(pickHints(base({ field: { mixed: 0, merge: { kind: 'spirit', a: '호랑이', b: '호랑이' } } }), H)[0].id, 'mergeAvail');
  assert.match(pickHints(base({ field: { mixed: 0, merge: { kind: 'chimera', a: '곰', b: '여우' } } }), H)[0].text, /키메라 도전/);
  assert.ok(!ids(pickHints(base({ field: { mixed: 1, merge: { kind: 'spirit', a: 'a', b: 'b' } } }), H)).includes('mergeAvail'));
  assert.equal(pickHints(base({ field: { young: 3 } }), H)[0].id, 'young');
  assert.equal(pickHints(base({ save: { soulPet: null } }), H)[0].id, 'noSoul');
  const lane = pickHints(base({ field: { lanes: 0, trios: ['dealer'] } }), H);
  assert.equal(lane[0].id, 'laneNone'); assert.match(lane[0].text, /공격 \+5%/); assert.match(lane[0].text, /−5%/);
  const trio = pickHints(base({ field: { counts: { bruiser: 2, dealer: 1, support: 1 }, trios: [] } }), H);
  assert.equal(trio[0].id, 'trio'); assert.match(trio[0].text, /브루저를 3마리/); assert.match(trio[0].text, /−6%/);
  assert.equal(pickHints(base({ cmd: { used: 0, left: 2 } }), H)[0].id, 'cmd');
  assert.equal(pickHints(base({ cmd: { used: 0, left: 2 }, whyKey: 'time', save: { pouch: 100 } }), H)[0].id, 'cmd');
  assert.equal(pickHints(base({ save: { pouch: 80 } }), H)[0].id, 'shop'); assert.ok(pickHints(base({ save: { pouch: 80 } }), H)[0].btn.shop);
  assert.equal(pickHints(base({ save: { unlock: true, essence: 50 } }), H)[0].id, 'unlockEssence');
  assert.equal(pickHints(base({ tier: 'god' }), H)[0].id, 'easier'); assert.match(pickHints(base({ tier: 'god' }), H)[0].text, /신계/);
});

test('문구에 안 채워진 {칸}이 남지 않음, 줄은 짧게', () => {
  const full = base({
    tier: 'hard', save: { shards: 9, talentPoints: 0, talentBuyable: true, essence: 90, favor: { id: 'dog', name: '강아지', lv: 2, cost: 20, soul: true }, unlock: true, pouch: 90, soulPet: null },
    field: { misplaced: 2, young: 4, mixed: 0, merge: { kind: 'evolve', a: 'a', b: 'b' }, lanes: 0, counts: { bruiser: 2, dealer: 2, support: 1 }, trios: [] },
    match: { el: 'fire', icon: '🔥', name: '불', good: 0, bad: 2, total: 6, boss: null, counters: ['💧물'] }, spells: { casts: 0 }, cmd: { used: 0, left: 2 },
  });
  const all = [];
  for (const r of H.rules) { const only = { ...H, rules: [r], max: 9 }; all.push(...pickHints(full, only)); }
  assert.ok(all.length >= 14, '규칙 대부분이 걸려야: ' + all.length);
  for (const h of all) { assert.doesNotMatch(h.text, /\{\w+\}/, h.id); assert.ok(h.text.length <= 90, `${h.id} ${h.text.length}자`); }
});

test('진짜 판 상태: 맨 처음 판이 져도 오류 없이 1~2줄이 나오고, 특성 조각을 쓸 수 있으면 특성 힌트가 먼저', () => {
  const save = defaultSave();
  const s = G.createGauntlet(D, 'forest-1', 3, { pool: D.config.roster.starter, spells: ['meteor'] });
  s.result = 'lose'; s.phase = 'ended';
  s.why = G.lossWhy(s, D);
  const ctx = hintContext(s, D, save, { stageId: 'forest-1', why: s.why, cmdLeft: G.commandLeft(s, D) });
  assert.equal(ctx.field.count, s.field.length); assert.equal(ctx.save.soulPet, null);
  const l = pickHints(ctx, D.hints, 0);
  assert.ok(l.length >= 1 && l.length <= 2); for (const h of l) assert.ok(h.text.length > 5);
  save.shards = 10;
  const l2 = pickHints(hintContext(s, D, save, { stageId: 'forest-1', why: s.why }), D.hints, 0);
  assert.equal(l2[0].id, 'talentFirst');
  // 일일·무제한은 덱 화면에 스테이지를 넘기지 않음
  assert.equal(hintContext(s, D, save, { stageId: 'forest-1', special: 'daily' }).stageId, null);
});

test('조사: 받침에 따라 은/는 · 이/가 · 을/를', () => {
  assert.equal(josa('우람멧돼지은(는) 땅'), '우람멧돼지는 땅');
  assert.equal(josa('땅 대왕은(는)'), '땅 대왕은');
  assert.equal(josa('곰이(가) 늑대을(를)'), '곰이 늑대를');
  assert.equal(josa('💧은(는)'), '💧는');
  assert.match(pickHints(base({ match: { el: 'earth', icon: '⛰', name: '땅', good: 0, bad: 2, total: 3, boss: '우람멧돼지', counters: ['💧물'] } }), H)[0].text, /^우람멧돼지는 /);
});
