import test from 'node:test';
import assert from 'node:assert/strict';
import { D } from '../tools/journey-sim.mjs';
import { defaultSave, parseSave, settleRun } from '../src/logic/meta.js';
import {
  achList,
  addRunStats,
  checkAchievements,
  flawlessBoss,
  goalGuide,
  journeyGoal,
  starterRecipes,
} from '../src/logic/achievements.js';
import { createGauntlet, lossWhy } from '../src/logic/gauntlet.js';
import { wallet } from '../src/logic/soulStore.js';
import { gardenOf, THEMES, SEASONS } from '../src/logic/garden.js';

// 한 조건씩 경계값을 검사한다. 실제 전투 및 동산 조작을 포함하는 장기 검사는 tools/journey-*.mjs.
function point(a, n) {
  const s = defaultSave(),
    m = a.metric;
  const keys = Array.from({ length: n }, (_, i) => String(i));
  const groups = {
    species: 'units',
    flops: 'failedPairs',
    recipes: 'recipes',
    spirits: 'spirits',
    bonds: 'bonds',
    relics: 'relics',
    enemies: 'enemies',
    legends: 'legends',
    miracles: 'miracles',
  };
  const g = gardenOf(s);
  s.stats = {};
  if (groups[m]) s.codex[groups[m]] = keys;
  else if (m === 'flag') {
    if (a.id === 'firstSummon') s.stats.runs = n;
    if (a.id === 'flawlessBoss') s.stats.flawless = n;
    if (a.id === 'firstSpirit') s.codex.spirits = n ? ['fox'] : [];
  } else if (m.startsWith('clear:')) s.stages[m.slice(6)] = { cleared: !!n };
  else if (m.startsWith('tier:')) {
    s.stages.obsolete = { [m.slice(5)]: true };
    for (const st of D.stages.slice(0, n)) s.stages[st.id] = { [m.slice(5)]: true };
  } else if (m === 'starterRecipes')
    s.codex.recipes = [
      'other',
      ...starterRecipes(D)
        .slice(0, n)
        .map((r) => r.id),
    ];
  else if (m === 'stars')
    for (let i = 0; i * 3 < n; i++) s.stages[D.stages[i].id] = { stars: Math.min(3, n - i * 3) };
  else if (m === 'talents') s.talents = Object.keys(D.talentById).slice(0, n);
  else if (m === 'lv10')
    for (const u of D.units.slice(0, n))
      s.speciesXp[u.id] = ((9 * 10) / 2) * D.config.speciesLevel.xpPerLevel;
  else if (m === 'endless') s.endless = { best: n };
  else if (m === 'streak') s.stats.bestStreak = n;
  else if (m === 'gPets') s.stats.pets = n;
  else if (m === 'gAnimals') g.animals = D.units.slice(0, n).map((u) => ({ id: u.id, stage: 'young' }));
  else if (m === 'gProps') g.props = keys.map((k) => ({ id: 'pond', x: +k, y: 250 }));
  else if (m === 'gPages') g.pages = n;
  else if (m === 'gThemes') g.owned.themes = THEMES.slice(0, n);
  else if (m === 'gSeasons') g.owned.seasons = SEASONS.slice(0, n);
  else s.stats[m] = n;
  return s;
}

test('104개 업적 모두 목표 직전 미지급, 도달 시 한 번 지급, 재접속 후 중복 지급 없음', () => {
  const list = D.achievements.list;
  assert.equal(new Set(list.map((a) => a.id)).size, 104);
  assert.equal(starterRecipes(D).length, 7);
  for (const a of list) {
    const below = point(a, a.target - 1),
      at = point(a, a.target);
    assert.ok(!checkAchievements(below, D).some((x) => x.id === a.id), a.id + ' early');
    assert.ok(
      checkAchievements(at, D).some((x) => x.id === a.id),
      a.id + ' missing',
    );
    const reload = parseSave(JSON.stringify(at));
    const money = wallet(reload);
    assert.deepEqual(checkAchievements(reload, D), [], a.id);
    assert.deepEqual(wallet(reload), money);
    assert.equal(achList(reload, D).find((x) => x.id === a.id).value, a.target);
  }
});

test('무결점은 연전에서 잃은 생명을 확인하고 다회 보스는 각각 센다', () => {
  const st = { mode: 'gauntlet', result: 'clear', life: 2, maxLife: 2, losses: 0, bossKilled: true };
  assert.equal(flawlessBoss(st), true);
  assert.equal(flawlessBoss({ ...st, losses: 1 }), false);
  assert.equal(flawlessBoss({ ...st, bossKilled: false }), false);
  const s = defaultSave();
  addRunStats(s, { ...st, result: 'lose', special: 'endless', bossCount: 3 }, 0);
  assert.equal(s.stats.bosses, 3);
  assert.equal(s.stats.flawless ?? 0, 0);
});

test('포기, 특수 모드, 첫 교전 패배에는 수련 경험치가 없고 정상 패배는 최대 18', () => {
  function report(extra) {
    const s = defaultSave(),
      st = createGauntlet(D, 'forest-1', 122);
    const r = settleRun(
      s,
      Object.assign(st, { result: 'lose', wins: 4, life: 0, wavesCleared: 4 }, extra),
      D,
    );
    if (!extra.special) assert.ok(Number.isFinite(s.stages['forest-1'].bestWave));
    assert.equal(r.xp.length > 0, !!r.trainingXP);
    return r.trainingXP;
  }
  assert.equal(report({}), 8);
  assert.equal(report({ wins: 12 }), 18);
  for (const skip of [
    { wins: 1 },
    { quit: true },
    { special: 'endless' },
    { special: 'daily' },
    { duel: true },
    { tutorial: true },
  ])
    assert.equal(report(skip), 0);
});

test('선택한 업적을 유지하다 달성 후 다음 목표로 변경한다', () => {
  const s = defaultSave();
  s.trackedAchievement = 'allRecipes';
  const goal = journeyGoal(s, D);
  assert.equal(goal.id, 'allRecipes');
  assert.match(goalGuide(s, D, goal).tip, /\+/);
  s.codex.recipes = starterRecipes(D).map((a) => a.id);
  checkAchievements(s, D);
  assert.equal(journeyGoal(s, D).id, 'firstRun');
  s.achievements = D.achievements.list.map((a) => a.id);
  assert.equal(journeyGoal(s, D), undefined);
  assert.equal(goalGuide(s, D).scene, 'SoulStore');
});

test('소환 보스가 남아 있으면 결계와 졸개에 맞는 공략을 알려 준다', () => {
  const s = createGauntlet(D, 'stage-6', 118);
  const id = s.stage.boss;
  s.enc = s.plan.length - 1;
  s.enemies = [
    { id, name: D.enemyById[id].name, hp: 25, maxHp: 100 },
    { minion: true, hp: 20 },
  ];
  s.ward = { left: 2 };
  assert.match(lossWhy(s, D).why, /결계/);
  s.ward.left = 0;
  assert.match(lossWhy(s, D).why, /25%/);
});
