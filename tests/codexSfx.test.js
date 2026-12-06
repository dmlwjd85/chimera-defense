import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadData } from './helpers.js';
import { CODEX_SFX, chimeraHeadSpecies, namedAnimalsInTitle, codexSfxName, codexSfxFiles } from '../src/logic/codexSfx.js';
import { applySfxConfig, playCodexSfx, voiceLine, SFX_PLAYS, _resetSfxRuntime } from '../src/scenes/sfx.js';

const D = loadData();
const sfxCfg = JSON.parse(readFileSync(new URL('../public/data/sfx.json', import.meta.url), 'utf8'));
applySfxConfig(sfxCfg);

const oggOf = (file) => fileURLToPath(new URL(`../public/assets/sfx/${file}.ogg`, import.meta.url));

test('도감 소리 표와 로직 표가 같다', () => {
  const disk = JSON.parse(readFileSync(new URL('../public/data/codexSfx.json', import.meta.url), 'utf8'));
  assert.deepEqual(CODEX_SFX.chimeraHead, disk.chimeraHead);
});

test('기본 동물 15종과 신화급은 그 동물 울음으로 연결되고, 파일이 있다', () => {
  for (const u of D.units) {
    const unitName = codexSfxName('unit', u.id, D);
    const spiritName = codexSfxName('spirit', u.id, D);
    assert.equal(unitName, `voice_${u.id}`);
    assert.equal(spiritName, `voice_${u.id}`);
    const files = codexSfxFiles(unitName, sfxCfg);
    assert.ok(files.length, `${u.id} 울음 매핑 없음`);
    for (const f of files) assert.ok(existsSync(oggOf(f)), `없는 파일 ${f}.ogg`);
  }
});

test('이야기 키메라 7종은 도감 카드 얼굴 동물의 울음이다', () => {
  const want = {
    cheese_thief: 'fox',
    bear_tiger: 'tiger',
    wolf_in_sheep: 'wolf',
    jackalope: 'rabbit',
    thunderbird: 'eagle',
    phoenix: 'rooster',
    bullfrog: 'frog',
  };
  for (const [id, head] of Object.entries(want)) {
    const r = D.recipeById[id];
    assert.ok(r, `레시피 없음 ${id}`);
    assert.equal(chimeraHeadSpecies(r), head);
    assert.equal(codexSfxName('chimera', id, D), `voice_${head}`);
    const files = codexSfxFiles(`voice_${head}`, sfxCfg);
    assert.ok(files.length);
    for (const f of files) assert.ok(existsSync(oggOf(f)), `없는 파일 ${f}.ogg`);
  }
  // 둘째 동물이 얼굴인 세 종: parts[0]을 쓰면 틀린다
  assert.notEqual(D.recipeById.bear_tiger.parts[0], 'tiger');
  assert.notEqual(D.recipeById.thunderbird.parts[0], 'eagle');
  assert.notEqual(D.recipeById.bullfrog.parts[0], 'frog');
});

test('자동 키메라는 더 센 쪽(look)이 기본이고, 이름에 동물이 하나만 있으면 그 동물이 얼굴이다', () => {
  // 이름에 곰이 있고 look도 곰 → 그대로 곰
  assert.equal(D.recipeById.auto_bear_fox.name, '헛꾀곰');
  assert.equal(chimeraHeadSpecies(D.recipeById.auto_bear_fox, D), 'bear');
  // 이름에 동물 이름이 없음 → look
  assert.equal(chimeraHeadSpecies(D.recipeById.auto_fox_tiger, D), 'tiger'); // 호가호위
  assert.equal(chimeraHeadSpecies(D.recipeById.auto_bear_bison, D), 'bison'); // 꾸벅소
  // 이름과 look이 다르면 이름을 따름
  const nameWins = {
    auto_bison_fox: 'fox',      // 쿵쿵여우, look 들소
    auto_fox_monkey: 'fox',     // 말썽여우, look 원숭이
    auto_bear_eagle: 'bear',    // 날곰, look 독수리
    auto_eagle_fox: 'fox',      // 하늘여우, look 독수리
    auto_ant_fox: 'fox',        // 부지런여우, look 개미
    auto_crow_dog: 'dog',       // 개까비, look 까마귀
    auto_ant_bison: 'ant',      // 황소개미, look 들소
    auto_eagle_wolf: 'wolf',    // 하늘늑대, look 독수리
    auto_ant_eagle: 'ant',      // 날개미, look 독수리
    auto_ant_frog: 'ant',       // 개굴개미, look 개구리
    auto_dog_frog: 'dog',       // 개굴멍, look 개구리
  };
  for (const [id, head] of Object.entries(nameWins)) {
    const r = D.recipeById[id];
    assert.ok(r, `레시피 없음 ${id}`);
    assert.notEqual(r.look, head, `${id} look이 이미 ${head}`);
    assert.equal(chimeraHeadSpecies(r, D), head, `${id} ${r.name}`);
    assert.equal(codexSfxName('chimera', id, D), `voice_${head}`);
  }
  const autos = [...D.recipes, ...D.crossRecipes].filter((r) => r.auto);
  assert.ok(autos.length > 0);
  for (const r of autos) {
    const head = chimeraHeadSpecies(r, D);
    const name = codexSfxName('chimera', r.id, D);
    assert.equal(name, `voice_${head}`);
    const files = codexSfxFiles(name, sfxCfg);
    assert.ok(files.length, `${r.id} head=${head} 파일 매핑 없음`);
    for (const f of files) assert.ok(existsSync(oggOf(f)), `없는 파일 ${f}.ogg`);
  }
});

test('이름에 두 동물이 다 있거나 없으면 look을 쓰고, 짧은 이름(개)이 긴 이름(개구리)에 겹치지 않는다', () => {
  const u = D.unitById;
  assert.deepEqual(namedAnimalsInTitle('헛꾀곰', ['bear', 'fox'], u), ['bear']);
  assert.deepEqual(namedAnimalsInTitle('호가호위', ['fox', 'tiger'], u), []);
  assert.deepEqual(namedAnimalsInTitle('개구리개', ['dog', 'frog'], u).sort(), ['dog', 'frog']);
  // '개구리' 안의 '개'는 세지 않음 → 개구리만
  assert.deepEqual(namedAnimalsInTitle('개구리', ['dog', 'frog'], u), ['frog']);
  const both = { id: 'fake_both', name: '개구리개', parts: ['dog', 'frog'], look: 'frog' };
  assert.equal(chimeraHeadSpecies(both, D), 'frog');
  const none = { id: 'fake_none', name: '호가호위', parts: ['fox', 'tiger'], look: 'tiger' };
  assert.equal(chimeraHeadSpecies(none, D), 'tiger');
});

test('보스는 등장 소리를 쓰고, 일반 적·없는 id는 조용히 null', () => {
  const bosses = D.enemies.filter((e) => e.boss);
  assert.ok(bosses.length >= 13);
  for (const e of bosses) {
    const name = codexSfxName('boss', e.id, D);
    assert.equal(name, `vo_${e.id}_enter`);
    const files = codexSfxFiles(name, sfxCfg);
    assert.ok(files.length, `${e.id} 등장 소리 매핑 없음`);
    for (const f of files) assert.ok(existsSync(oggOf(f)), `없는 파일 ${f}.ogg`);
  }
  const normal = D.enemies.find((e) => !e.boss);
  assert.equal(codexSfxName('boss', normal.id, D), null);
  assert.equal(codexSfxName('unit', 'no_such', D), null);
  assert.equal(codexSfxName('chimera', 'no_such', D), null);
  assert.equal(codexSfxName('spirit', 'no_such', D), null);
  assert.equal(codexSfxName('legend', 'fox', D), null);
  assert.equal(chimeraHeadSpecies(null), null);
  assert.equal(chimeraHeadSpecies({ id: 'mystery' }), null);
});

test('도감 소리는 이름 없이·없는 이름에도 오류가 나지 않고, 연속 호출을 기록한다', () => {
  _resetSfxRuntime();
  SFX_PLAYS.length = 0;
  assert.equal(playCodexSfx(null), false);
  assert.equal(playCodexSfx(''), false);
  assert.doesNotThrow(() => playCodexSfx('voice_does_not_exist'));
  assert.doesNotThrow(() => voiceLine('voice_does_not_exist'));
  playCodexSfx('voice_fox');
  playCodexSfx('voice_tiger');
  // Node 에는 AudioContext 가 없어 playCodexSfx 가 이름만 기록한다
  assert.ok(SFX_PLAYS.includes('voice_fox'));
  assert.ok(SFX_PLAYS.includes('voice_tiger'));
  assert.equal(SFX_PLAYS.filter((n) => n === 'voice_fox').length, 1);
  assert.equal(SFX_PLAYS.filter((n) => n === 'voice_tiger').length, 1);
});
