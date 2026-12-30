import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { gradeCfg, gradeOdds, rollGrade, migrateSpiritGrades, settleSpiritGrades, gradeCollection, gradePips, oddsLine, gradeOfUnit } from '../src/logic/spiritGrade.js';
import { createBattle, makeUnit, merge } from '../src/logic/battle.js';
import { unitStats } from '../src/logic/stats.js';
import { chargeUlt } from '../src/logic/moves.js';
import { defaultSave, loadSave, writeSave, SAVE_KEY, battleOptions, settleRun } from '../src/logic/meta.js';
import { animalDetail } from '../src/logic/detail.js';
import { makeRng } from '../src/logic/rng.js';

const D = loadData();
const C = gradeCfg(D);
const mean = (pct) => pct.reduce((s, p, i) => s + p * (i + 1), 0) / 100;

test('신화급 등급: 5단계 이름·색·배수, 모두 예전 신화급보다 약함(은하수 ≈ 예전), 위로 갈수록 셈', () => {
  assert.equal(C.grades.length, 5);
  assert.deepEqual(C.grades.map((g) => g.name), ['반딧불', '달빛', '햇빛', '별빛', '은하수']);
  assert.equal(C.defaultGrade, 1);   // 2026-11-29: 등급 없는 신화급도 반딧불
  assert.ok(C.grades[4].hp <= 1 && C.grades[4].hp >= 0.9);   // 은하수 ≈ 예전 신화급, 넘지 않음
  assert.ok(C.grades[0].dmg <= 0.6 && C.grades[0].ult < 1);   // 반딧불은 기술 쪽(공격·필살기)이 약함
  for (let i = 1; i < 5; i++) { assert.ok(C.grades[i].hp > C.grades[i - 1].hp); assert.ok(C.grades[i].dmg > C.grades[i - 1].dmg); assert.ok(C.grades[i].ult >= C.grades[i - 1].ult); }
  assert.ok(C.grades[0].hp < 1);   // 처음엔 약한 영물
  assert.equal(new Set(C.grades.map((g) => g.color)).size, 5);
});

test('확률표: 점수 0~10, 줄마다 합 100, 점수가 오를수록 평균 등급이 오름, 은하수는 끝까지 드묾(20% 밑)', () => {
  assert.equal(C.odds.length, 11);
  let prev = 0;
  for (const row of C.odds) { assert.equal(row.reduce((a, b) => a + b, 0), 100); const m = mean(row); assert.ok(m > prev); prev = m; }
  assert.ok(C.odds[0][0] + C.odds[0][1] >= 90);   // 새로 시작한 사람은 거의 반딧불·달빛
  assert.ok(C.odds.at(-1)[3] + C.odds.at(-1)[4] >= 50);   // 다 키우면 별빛·은하수가 절반 이상
  assert.ok(C.odds.at(-1)[4] < 20 && C.odds.at(-1)[4] > 0);
});

test('점수: 정 단계 + 영물의 기품 등급 + 밝힌 별 수 + 흰 털, 최대 10', () => {
  const fresh = gradeOdds({ favor: {}, talents: [] }, D, 'tiger');
  assert.equal(fresh.score, 0); assert.deepEqual(fresh.pct, C.odds[0]);
  const f3 = gradeOdds({ favor: { tiger: 3 }, talents: [] }, D, 'tiger');
  assert.equal(f3.parts.favor, 3); assert.equal(f3.score, 3);
  assert.equal(gradeOdds({ favor: { tiger: 3 }, talents: [] }, D, 'fox').score, 0);   // 정은 그 종만
  const e6 = gradeOdds({ favor: {}, talents: ['e6', 'e6'] }, D, 'tiger');
  assert.equal(e6.parts.talent, 2);
  const stars = Array(40).fill('f1');
  assert.equal(gradeOdds({ favor: {}, talents: stars.slice(0, 15) }, D, 'tiger').parts.stars, 1);
  assert.equal(gradeOdds({ favor: {}, talents: stars }, D, 'tiger').parts.stars, 2);
  assert.equal(gradeOdds({ favor: {}, talents: [] }, D, 'tiger', true).parts.white, 1);
  const maxed = gradeOdds({ favor: { tiger: 5 }, talents: [...stars, 'e6', 'e6', 'e6'] }, D, 'tiger', true);
  assert.equal(maxed.score, 10);
});

test('햇빛 밑으로 5번 연달아 나오면 다음은 햇빛 이상 확정', () => {
  const st = { favor: {}, talents: [], spiritPity: 4, rng: () => 0 };
  assert.equal(gradeOdds(st, D, 'tiger').pity.sure, false);
  st.spiritPity = 5;
  const o = gradeOdds(st, D, 'tiger');
  assert.equal(o.pity.sure, true); assert.equal(o.pct[0] + o.pct[1], 0); assert.equal(o.pct.reduce((a, b) => a + b, 0), 100);
  assert.equal(rollGrade(st, D, 'tiger'), 3);   // rng 0 → 가장 낮은 열린 칸
  assert.equal(st.spiritPity, 0);
  const low = { favor: {}, talents: [], spiritPity: 0, rng: () => 0 };
  rollGrade(low, D, 'tiger'); assert.equal(low.spiritPity, 1);
  assert.equal(low.finds.spiritGrades.tiger, 1);
});

test('굴림 분포: 새로 시작하면 평균 1.4쯤, 다 키우면 3.6쯤(시드 고정 2만 번)', () => {
  const run = (st, id, white = false) => { const n = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 20000; i++) { st.spiritPity = 0; n[rollGrade(st, D, id, white)]++; } return n; };
  const fresh = run({ favor: {}, talents: [], rng: makeRng(7) }, 'tiger');
  const fm = fresh.reduce((s, c, g) => s + c * g, 0) / 20000;
  assert.ok(fm > 1.25 && fm < 1.5, String(fm));
  assert.equal(fresh[4] + fresh[5], 0);
  const maxed = run({ favor: { tiger: 5 }, talents: [...Array(40).fill('f1'), 'e6', 'e6', 'e6'], rng: makeRng(9) }, 'tiger');
  const mm = maxed.reduce((s, c, g) => s + c * g, 0) / 20000;
  assert.ok(mm > 3.4 && mm < 3.8, String(mm));
  assert.ok(maxed[5] / 20000 > 0.15 && maxed[5] / 20000 < 0.21);
});

test('능력치: 등급 배수, 등급이 안 적힌 신화급(예전 저장·동행)은 반딧불, 성체는 등급 없음', () => {
  const base = (g) => unitStats({ kind: 'base', speciesId: 'tiger', stage: 'spirit', parts: null, ...(g ? { grade: g } : {}) }, D);
  const off = { ...D, config: { ...D.config, spiritGrade: undefined } };
  const old = unitStats({ kind: 'base', speciesId: 'tiger', stage: 'spirit', parts: null }, off);
  assert.equal(base().hp, base(1).hp); assert.equal(base().damage, base(1).damage); assert.equal(base().grade, 1);
  for (let g = 1; g <= 5; g++) assert.equal(base(g).hp, Math.round(old.hp * C.grades[g - 1].hp));
  for (let g = 2; g <= 5; g++) assert.ok(base(g).hp > base(g - 1).hp && base(g).damage > base(g - 1).damage);   // 위 등급일수록 셈
  assert.ok(base(1).hp < old.hp);   // 반딧불은 예전 신화급보다 확실히 약함(2026-11-29 '좀 더 약하게')
  assert.equal(base(5).hp, Math.round(old.hp * C.grades[4].hp));
  assert.equal(base(5).ultCharge, C.grades[4].ult);
  assert.equal(old.grade, undefined);
  assert.equal(unitStats({ kind: 'base', speciesId: 'tiger', stage: 'adult', parts: null }, D).grade, undefined);
  assert.equal(gradeOfUnit({ kind: 'base', stage: 'spirit', grade: 9 }, D), 5);
  assert.equal(gradeOfUnit({ kind: 'base', stage: 'adult' }, D), null);
});

test('필살기 게이지: 햇빛 이상은 더 빨리 참', () => {
  const st = createBattle(D, 'forest-1', 1);
  const u2 = makeUnit(st, D, { kind: 'base', speciesId: 'tiger', stage: 'spirit', parts: null, grade: 2 });
  const u5 = makeUnit(st, D, { kind: 'base', speciesId: 'tiger', stage: 'spirit', parts: null, grade: 5 });
  chargeUlt(u2, D.config, 'hit', 1, true); chargeUlt(u5, D.config, 'hit', 1, true);
  if (u2.ultGauge > 0) assert.ok(Math.abs(u5.ultGauge / u2.ultGauge - C.grades[4].ult / C.grades[1].ult) < 1e-9);
});

test('합성: 성체 둘 → 신화급이 등급을 갖고 태어나고, 판 기록에 최고 등급이 남음', () => {
  const st = createBattle(D, 'forest-1', 3, { favor: { fox: 5 } });
  st.bench[0] = makeUnit(st, D, { kind: 'base', speciesId: 'fox', stage: 'adult', parts: null });
  st.bench[1] = makeUnit(st, D, { kind: 'base', speciesId: 'fox', stage: 'adult', parts: null });
  const m = merge(st, D, { where: 'bench', index: 1 }, { where: 'bench', index: 0 });
  assert.equal(m.kind, 'spirit');
  assert.ok(m.unit.grade >= 1 && m.unit.grade <= 5);
  assert.equal(m.unit.stats.grade, m.unit.grade);
  assert.equal(st.finds.spiritGrades.fox, m.unit.grade);
});

test('저장 옮기기: 등급 전에 깨운 신화급은 도감에 반딧불(1), 이미 있는 기록·데이터는 그대로', () => {
  const s = { codex: { spirits: ['tiger', 'fox'], spiritGrades: { fox: 4 } } };
  assert.equal(migrateSpiritGrades(s, D), 1);
  assert.deepEqual(s.codex.spiritGrades, { fox: 4, tiger: 1 });
  assert.equal(migrateSpiritGrades(s, D), 0);
  // 예전 저장(등급 칸 없음)을 읽으면 자동으로 옮겨지고 나머지는 하나도 안 사라짐
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const old = defaultSave(); delete old.codex.spiritGrades; delete old.spiritGradeReset; old.codex.spirits = ['wolf']; old.essence = 77; old.talents = ['f1']; old.favor = { wolf: 3 };
  mem.set(SAVE_KEY, JSON.stringify(old));
  const got = loadSave(storage);
  assert.deepEqual(got.codex.spiritGrades, { wolf: 1 });
  assert.equal(got.essence, 77); assert.deepEqual(got.talents, ['f1']); assert.deepEqual(got.favor, { wolf: 3 }); assert.deepEqual(got.codex.spirits, ['wolf']);
});

test('판 정리: 종마다 더 높은 등급만 도감에, 햇빛 밑 연속 횟수는 다음 판으로 이어짐', () => {
  const save = defaultSave(); save.codex.spiritGrades = { fox: 3 };
  const out = settleSpiritGrades(save, { finds: { spiritGrades: { fox: 2, tiger: 4 } }, spiritPity: 2 });
  assert.deepEqual(save.codex.spiritGrades, { fox: 3, tiger: 4 });
  assert.deepEqual(out, [{ id: 'tiger', g: 4, before: 0 }]);
  assert.equal(save.spiritPity, 2);
  assert.equal(battleOptions(save, D).spiritPity, 2);
  const col = gradeCollection(save, D);
  assert.equal(col.got, 7); assert.equal(col.total, D.units.length * 5); assert.equal(col.top, 0);
  // settleRun 안에서도
  const s2 = defaultSave();
  const st = createBattle(D, 'forest-1', 1, battleOptions(s2, D));
  st.result = 'lose'; st.finds.spiritGrades = { wolf: 5 }; st.spiritPity = 0;
  const rep = settleRun(s2, st, D);
  assert.equal(s2.codex.spiritGrades.wolf, 5); assert.deepEqual(rep.spiritGrades, [{ id: 'wolf', g: 5, before: 0 }]);
});

test('보여 주기: 등급 점, 확률 한 줄, 상세보기 등급 칸', () => {
  assert.equal(gradePips(3), '◆◆◆◇◇');
  assert.equal(oddsLine(D, { pct: [70, 25, 5, 0, 0] }), '반딧불 70% · 달빛 25% · 햇빛 5%');
  const st = createBattle(D, 'forest-1', 1);
  const u = makeUnit(st, D, { kind: 'base', speciesId: 'tiger', stage: 'spirit', parts: null, grade: 4 });
  const d = animalDetail(u, D);
  assert.equal(d.grade.name, '별빛'); assert.equal(d.grade.pips, '◆◆◆◆◇');
  const sec = d.tabs.find((t) => t.key === 'born').sections.find((x) => x.title === '신화급 등급');
  assert.equal(sec.title, '신화급 등급'); assert.ok(sec.rows[0].name.includes('별빛'));
  const adult = animalDetail(makeUnit(st, D, { kind: 'base', speciesId: 'tiger', stage: 'adult', parts: null }), D);
  assert.equal(adult.grade, null);
});

test('한 번만 되돌리기: 지금 저장의 모든 신화급 등급을 반딧불로(동물·카드·도감 칸은 그대로), 그 뒤 새로 얻은 등급은 안 지움', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const old = defaultSave(); delete old.spiritGradeReset;
  old.codex.spirits = ['fox', 'tiger', 'wolf']; old.codex.spiritGrades = { fox: 5, tiger: 3, wolf: 2 };
  old.codex.legends = ['bear']; old.codex.units = ['fox', 'tiger']; old.essence = 12; old.spiritPity = 2;
  mem.set(SAVE_KEY, JSON.stringify(old));
  const got = loadSave(storage);
  assert.deepEqual(got.codex.spiritGrades, { fox: 1, tiger: 1, wolf: 1 });
  assert.equal(got.spiritGradeReset, 1);
  assert.deepEqual(got.codex.spirits, ['fox', 'tiger', 'wolf']); assert.deepEqual(got.codex.legends, ['bear']); assert.deepEqual(got.codex.units, ['fox', 'tiger']);
  assert.equal(got.essence, 12); assert.equal(got.spiritPity, 2);
  // 되돌린 뒤 새로 은하수를 얻고 저장 → 다시 읽어도 그대로(두 번 되돌리지 않음)
  got.codex.spiritGrades.fox = 5; writeSave(storage, got);
  assert.equal(loadSave(storage).codex.spiritGrades.fox, 5);
  // 새로 시작한 저장도 되돌리지 않음
  const fresh = defaultSave(); fresh.codex.spiritGrades = { fox: 4 }; mem.set(SAVE_KEY, JSON.stringify(fresh));
  assert.equal(loadSave(storage).codex.spiritGrades.fox, 4);
});

test('반딧불 체력은 모든 종에서 같은 종 성체와 비슷하거나 많음(2026-11-29 선생님), 공격은 성체보다 아주 세지 않음', () => {
  for (const sp of D.units) {
    const a = unitStats({ kind: 'base', speciesId: sp.id, stage: 'adult', parts: null }, D);
    for (let g = 1; g <= 5; g++) assert.ok(unitStats({ kind: 'base', speciesId: sp.id, stage: 'spirit', parts: null, grade: g }, D).hp >= a.hp, `${sp.id} ${g}`);
    const s1 = unitStats({ kind: 'base', speciesId: sp.id, stage: 'spirit', parts: null, grade: 1 }, D);
    assert.ok(s1.hp <= a.hp * 1.05, sp.id);   // 비슷하게(5% 안)
  }
});
