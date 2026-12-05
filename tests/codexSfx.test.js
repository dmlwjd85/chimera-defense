import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadData } from './helpers.js';
import { CODEX_SFX, chimeraHeadSpecies, codexSfxName, codexSfxFiles } from '../src/logic/codexSfx.js';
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

test('자동 키메라는 look(힘이 센 쪽 모습)의 울음을 고른다', () => {
  const samples = ['auto_bear_fox', 'auto_fox_tiger', 'auto_bear_bison'];
  for (const id of samples) {
    const r = D.recipeById[id];
    assert.ok(r?.look, `look 없음 ${id}`);
    assert.equal(chimeraHeadSpecies(r), r.look);
    assert.equal(codexSfxName('chimera', id, D), `voice_${r.look}`);
  }
  // 표에 없는 자동 키메라도 look 으로 연결되고, 그 울음 파일이 있다
  const autos = [...D.recipes, ...D.crossRecipes].filter((r) => r.auto);
  assert.ok(autos.length > 0);
  for (const r of autos) {
    const name = codexSfxName('chimera', r.id, D);
    assert.equal(name, `voice_${r.look}`);
    const files = codexSfxFiles(name, sfxCfg);
    assert.ok(files.length, `${r.id} look=${r.look} 파일 매핑 없음`);
    for (const f of files) assert.ok(existsSync(oggOf(f)), `없는 파일 ${f}.ogg`);
  }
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
