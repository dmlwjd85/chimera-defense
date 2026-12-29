// 리더 스킬(2026-12-17): 리더로 세운 동물마다 다른 팀 전체 효과. 소울펫(애착펫)을 키운 것.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { createGauntlet, startEncounter, refreshMods, fieldMax, globeWeights } from '../src/logic/gauntlet.js';
import { rush } from '../src/logic/hanta.js';
import { leaderSkill, leaderOf, leaderScale, leaderDeckFit, leaderLine } from '../src/logic/leader.js';
import { ownedRelics, eco } from '../src/logic/relics.js';
import { defaultSave, battleOptions } from '../src/logic/meta.js';
import { snapshotRun, restoreRun } from '../src/logic/runSave.js';

const D = loadData();
const POOL = ['dog', 'rabbit', 'fox', 'rooster', 'crow', 'bighorn'];
const run = (soul, opts = {}) => createGauntlet(D, opts.stage ?? 'forest-2', opts.seed ?? 5, { pool: opts.pool ?? POOL, soul: soul ? { id: soul, favor: opts.favor ?? 0, path: null } : null, ...opts.more });
const fight = (s) => { s.prelude = false; startEncounter(s, D); return s; };

test('every animal has its own leader skill, each of a different kind, with the numbers filled into the text', () => {
  const kinds = new Set(), names = new Set(), shapes = new Set();
  for (const u of D.units) {
    const sk = leaderSkill(D, u.id, 0);
    assert.ok(sk && sk.name && sk.kind && sk.tip && sk.desc, u.id);
    assert.ok(!/[{}]/.test(sk.desc), `${u.id}: 설명 글에 못 채운 자리가 남음 — ${sk.desc}`);
    assert.ok(sk.fx.length || Object.keys(sk.eco).length, `${u.id}: 효과가 비어 있음`);
    kinds.add(sk.kind); names.add(sk.name);
    shapes.add(JSON.stringify([Object.keys(sk.eco).sort(), sk.fx.map((l) => [l.who ?? null, Object.keys(l).filter((k) => k !== 'who').sort()])]));
  }
  assert.equal(kinds.size, D.units.length, '종류가 겹치는 리더 스킬이 있음');
  assert.equal(names.size, D.units.length);
  assert.equal(shapes.size, D.units.length, '효과 구성이 똑같은 리더 스킬이 있음');
  assert.equal(Object.keys(D.config.leader.skills).filter((id) => !D.unitById[id]).length, 0, '없는 동물의 리더 스킬');
});

test('favor grows the numbers of the leader skill, but not head counts', () => {
  const a = leaderSkill(D, 'fox', 0), b = leaderSkill(D, 'fox', 5);
  assert.equal(a.fx[0].dmg, D.config.leader.skills.fox.fx[0].dmg);
  assert.equal(b.fx[0].dmg, Math.round(a.fx[0].dmg * leaderScale(D, 5)));
  assert.ok(b.fx[0].dmg > a.fx[0].dmg);
  assert.ok(b.desc.includes(`+${b.fx[0].dmg}%`) && a.desc.includes(`+${a.fx[0].dmg}%`));
  assert.equal(leaderSkill(D, 'tiger', 5).eco.fieldPlus, 1);
  assert.equal(leaderSkill(D, 'eagle', 5).eco.cmdPlus, 1);
  assert.equal(leaderSkill(D, 'rabbit', 5).fx[0].interval < leaderSkill(D, 'rabbit', 0).fx[0].interval, true);
  assert.equal(leaderScale(D, 99), leaderScale(D, D.config.favor.max));
  assert.equal(leaderSkill(D, 'nobody', 3), null);
});

test('the leader skill is on only in a real run with a leader: not without one, not in a deck duel', () => {
  assert.equal(leaderOf(run(null), D), null);
  const s = run('fox');
  assert.equal(leaderOf(s, D)?.leader, 'fox');
  assert.ok(ownedRelics(s, D).some((r) => r.leader === 'fox'));
  { const line = leaderLine(D, leaderOf(s, D)); assert.ok(line.includes('여우') && line.includes('여우불 지휘')); }
  for (const id of Object.keys(D.config.leader.skills)) assert.ok(leaderLine(D, leaderSkill(D, id, 5)).length <= 40, `${id}: 판 시작 알림은 짧게(잠깐 떴다 사라짐)`);
  const duel = createGauntlet(D, 'forest-2', 5, { pool: POOL, soul: { id: 'tiger', favor: 5 }, duel: { need: 2 } });
  assert.equal(leaderOf(duel, D), null);
  assert.equal(fieldMax(duel, D), D.config.maxDeployed);
  assert.equal(duel.field.length, 6);
  assert.equal(leaderOf({ soul: { id: 'fox', favor: 0 }, relics: [], talents: [] }, D), null, '옛 길 디펜스 판에는 없음');
});

test('fox leader: every dealer hits harder, others do not', () => {
  const base = fight(run(null)), s = fight(run('fox'));
  const pct = leaderSkill(D, 'fox', 0).fx[0].dmg;
  for (const u of s.field) {
    const o = base.field.find((x) => x.speciesId === u.speciesId);
    const extra = u.mods.dmg - o.mods.dmg;
    if (u.stats.role === 'dealer') assert.ok(Math.abs(extra - pct) < 1e-6, `${u.speciesId} +${extra}`);
    else assert.equal(u.mods.dmg, o.mods.dmg, u.speciesId);
  }
  assert.ok(s.field.some((u) => u.stats.role === 'dealer') && s.field.some((u) => u.stats.role !== 'dealer'));
});

test('tiger leader: one more animal from the start and one more on the field', () => {
  const pool = ['tiger', ...POOL.slice(0, 5)];
  const base = run(null, { pool }), s = run('tiger', { pool });
  assert.equal(s.field.length, base.field.length + 1);
  assert.equal(fieldMax(s, D), fieldMax(base, D) + 1);
  assert.equal(new Set(s.field.map((u) => u.seat)).size, s.field.length, '자리가 겹치면 안 됨');
  assert.ok(s.field.every((u) => Number.isInteger(u.seat) && s.seats[u.seat] === u.uid));
  // 대가(2026-12-18 난이도 점검: 호랑이 리더만 유난히 쉬워져서): 모든 동물 체력 −%. 정이 올라도 대가는 그대로, 설명 글에 그 수치가 보임
  const sk = leaderSkill(D, 'tiger', 0), top = leaderSkill(D, 'tiger', D.config.favor.max);
  assert.ok(sk.fx[0].hp < 0, '출전 인원 +1에는 대가가 붙음');
  assert.equal(top.fx[0].hp, sk.fx[0].hp, '대가는 정으로 커지지 않음');
  assert.ok(sk.desc.includes(`체력 −${-sk.fx[0].hp}%`) && top.desc === sk.desc, sk.desc);
  const fb = fight(run(null, { pool })), fs = fight(run('tiger', { pool }));
  for (const u of fs.field) { const o = fb.field.find((x) => x.speciesId === u.speciesId); if (o) assert.equal(Math.round(u.mods.hp - o.mods.hp), sk.fx[0].hp, `${u.speciesId} 체력`); }
  assert.ok(fs.field.every((u) => u.maxHp > 0 && u.hp > 0));
});

test('snake leader: enemies come weaker, bosses only half as much', () => {
  const stats = (s) => s.enemies.map((e) => [e.maxHp, e.attack]);
  const base = fight(run(null, { seed: 11 })), s = fight(run('snake', { seed: 11 }));
  const sk = leaderSkill(D, 'snake', 0);
  assert.equal(s.enemies.length, base.enemies.length);
  stats(base).forEach(([hp, atk], i) => {
    const [h2, a2] = stats(s)[i];
    assert.ok(h2 < hp && a2 <= atk, `적 ${i}: ${hp}/${atk} → ${h2}/${a2}`);
    assert.ok(Math.abs(h2 / hp - (1 - sk.eco.foeHp / 100)) < 0.03, `체력 비율 ${h2 / hp}`);
  });
  // 보스 교전: 절반만
  const boss = (soul) => { const st = run(soul, { seed: 11 }); st.prelude = false; st.enc = st.plan.length - 1; startEncounter(st, D); return st.enemies.find((e) => D.enemyById[e.id]?.boss); };
  const b0 = boss(null), b1 = boss('snake');
  assert.ok(b0 && b1);
  assert.ok(Math.abs(b1.maxHp / b0.maxHp - (1 - sk.eco.foeHp / 100 * D.config.leader.bossCut)) < 0.01, `보스 체력 비율 ${b1.maxHp / b0.maxHp}`);
});

test('dog leader guards whoever stands in the front row', () => {
  const s = fight(run('dog')), sk = leaderSkill(D, 'dog', 0), base = fight(run(null));
  const front = s.field.filter((u) => Math.floor(u.seat / 3) === 0), back = s.field.filter((u) => Math.floor(u.seat / 3) !== 0);
  assert.ok(front.length && back.length);
  for (const u of s.field) {
    const o = base.field.find((x) => x.speciesId === u.speciesId);
    const isFront = front.includes(u);
    assert.equal(Math.round(u.mods.taken - o.mods.taken), isFront ? sk.fx[0].taken : 0, `${u.speciesId} 받는 피해`);
  }
});

test('team-wide leaders reach everyone: rabbit (dodge, speed), bear (health, one save a fight)', () => {
  const base = fight(run(null)), r = fight(run('rabbit')), sk = leaderSkill(D, 'rabbit', 0);
  for (const u of r.field) { const o = base.field.find((x) => x.speciesId === u.speciesId); assert.equal(u.mods.dodge - o.mods.dodge, sk.fx[0].dodge); assert.ok(u.mods.interval < o.mods.interval); }
  const b = fight(run('bear', { pool: ['bear', ...POOL.slice(0, 5)] }));
  assert.ok(eco(b, D, 'phoenix'));
  assert.ok(b.field.every((u) => u.mods.hp >= leaderSkill(D, 'bear', 0).fx[0].hp));
});

test('economy leaders: crow starts richer, grasshopper starts with mana, eagle rallies the rush sooner', () => {
  const base = run(null);
  assert.equal(run('crow').gold, base.gold + leaderSkill(D, 'crow', 0).eco.startGold);
  const sp = D.config.spells?.max ?? 0;
  if (sp) assert.equal(run('grasshopper', { pool: ['grasshopper', ...POOL.slice(0, 5)] }).mana, Math.min(sp, base.mana + leaderSkill(D, 'grasshopper', 0).eco.manaStart));
  const e0 = fight(run(null)), e1 = fight(run('eagle', { pool: ['eagle', ...POOL.slice(0, 5)] }));
  const wait = (s) => { s.charging = false; assert.ok(rush(s).ok); return s.hanta.readyAt - s.time; }, P = D.config.gauntlet.hanta;
  assert.equal(wait(e0), P.rush.again); assert.equal(wait(e1), P.rush.again - P.perk.banner);
  assert.equal(eco(run('bison', { pool: ['bison', ...POOL.slice(0, 5)] }), D, 'clashPow'), leaderSkill(D, 'bison', 0).eco.clashPow);
});

test('ant leader: animals already owned keep showing up in the globe', () => {
  const pool = ['ant', ...POOL.slice(0, 5)];
  const w = (s) => Object.fromEntries(globeWeights(s, D).map(([id, v]) => [id, v]));
  const base = run(null, { pool }), s = run('ant', { pool });
  const owned = base.field[0].speciesId, fresh = pool.find((id) => !base.field.some((u) => u.speciesId === id));
  assert.ok(w(base)[owned] < w(base)[fresh]);
  assert.equal(w(s)[owned], w(s)[fresh]);
});

test('the leader always starts on the field, even from a back slot of the deck', () => {
  const pool = ['dog', 'rabbit', 'fox', 'rooster', 'crow', 'bighorn'];
  for (const soul of ['crow', 'bighorn', 'rooster']) {
    const s = run(soul, { pool });
    assert.equal(s.field.length, D.config.gauntlet.startUnits);
    assert.equal(s.field.filter((u) => u.soul && u.speciesId === soul).length, 1, soul);
  }
  // 사연 동물 칸은 밀어내지 않음
  const st = createGauntlet(D, 'forest-2', 5, { pool, soul: { id: 'crow', favor: 0 }, story: ['dog', 'rabbit'] });
  assert.ok(['dog', 'rabbit', 'crow'].every((id) => st.field.some((u) => u.speciesId === id)));
  // 저장 → 이어 하기에도 리더 스킬이 살아 있음
  const back = restoreRun(snapshotRun(run('fox')), D);
  assert.equal(leaderOf(back, D)?.leader, 'fox');
});

test('the saved leader pet reaches the run with its favor, and the deck helper counts who the skill reaches', () => {
  const save = defaultSave(); save.soulPet = 'fox'; save.favor = { fox: 3 };
  const o = battleOptions(save, D, 'forest-1');
  const s = createGauntlet(D, 'forest-2', 3, o);
  assert.equal(leaderOf(s, D).favor, 3);
  assert.equal(leaderOf(s, D).fx[0].dmg, leaderSkill(D, 'fox', 3).fx[0].dmg);
  assert.deepEqual(leaderDeckFit(D, 'fox', ['fox', 'tiger', 'dog', 'rooster']), { n: 2, of: 4 });
  assert.deepEqual(leaderDeckFit(D, 'eagle', ['fox', 'tiger', 'dog', 'rooster']), { n: 2, of: 4 });
  assert.equal(leaderDeckFit(D, 'dog', POOL), null);
  assert.equal(leaderDeckFit(D, 'crow', POOL), null);
});
