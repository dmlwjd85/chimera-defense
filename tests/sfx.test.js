import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SOUND_FILES, SOUND_NAMES, SFX_MAP, applySfxConfig, sfx, sfxSpirit, SFX_PLAYS, DECODE_PARALLEL, createLoadQueue, BASE_ANIMAL_IDS, animalSfxSpecies, minGapFor, isSfxCapException, isSfxDuckTrigger, SFX_CONCURRENT_MAX, DUCK_SFX_DB, DUCK_BGM_DB, DUCK_FADE, onSfxDuck, _setSfxTestNow, _resetSfxRuntime } from '../src/scenes/sfx.js';

const KENNEY_ROLES = ['clear'];
const SYNTH_ROLES = ['hit', 'slam', 'shoot', 'kill', 'magic', 'skill', 'shield', 'heal'];
const cfg = JSON.parse(readFileSync(new URL('../public/data/sfx.json', import.meta.url), 'utf8'));
const realDir = new URL('../public/assets/sfx/real/', import.meta.url);

test('sfx: Kenney fallback for clear is still wired (ogg and mp3)', () => {
  for (const r of KENNEY_ROLES) {
    assert.ok(SOUND_FILES[r], `${r} Kenney entry missing`);
    assert.ok(SOUND_NAMES.includes(r), `${r} has no synthesized fallback`);
  }
  for (const f of SOUND_FILES.clear.files) {
    const base = new URL(`../public/assets/sfx/${f}`, import.meta.url);
    assert.ok(existsSync(fileURLToPath(base) + '.ogg') && existsSync(fileURLToPath(base) + '.mp3'), `${f} missing`);
  }
});

test('sfx: battle roles still have a synth fallback (files are optional)', () => {
  for (const r of SYNTH_ROLES) {
    assert.ok(SOUND_NAMES.includes(r), `${r} has no synthesized sound`);
  }
  for (const f of ['hit_light', 'hit_heavy', 'shoot', 'kill', 'magic', 'shield', 'heal']) {
    const base = new URL(`../public/assets/sfx/${f}`, import.meta.url);
    assert.ok(!existsSync(fileURLToPath(base) + '.ogg') && !existsSync(fileURLToPath(base) + '.mp3'), `${f} should stay removed from the Kenney folder`);
  }
});

test('sfx: sfx.json maps every real recording, and every mapped file exists', () => {
  const map = applySfxConfig(cfg);
  assert.ok(Object.keys(map).length >= 50, 'too few mapped names');
  const used = new Set();
  for (const [name, d] of Object.entries(map)) {
    // 보스 대사(vo_*, 2026-12-04)는 대신 소리 없이 파일만(voiceLine)
    if (!name.startsWith('vo_')) assert.ok(SOUND_NAMES.includes(name), `sfx.json '${name}' has no synth fallback`);
    assert.ok(d.files.length, `${name} has no files`);
    for (const f of d.files) {
      used.add(f);
      const ogg = new URL(`../public/assets/sfx/${f}.ogg`, import.meta.url);
      assert.ok(existsSync(fileURLToPath(ogg)), `missing ${f}.ogg`);
    }
  }
  // 2026-12-03: 효과음은 모두 실제 녹음(real/, tools/build_real_sfx.py). 예전 plinkfx 합성음(plink/)은 지움
  assert.ok(!existsSync(fileURLToPath(new URL('../public/assets/sfx/plink/', import.meta.url))), 'plink folder should be gone');
  const real = readdirSync(realDir).filter((n) => n.endsWith('.ogg'));
  assert.ok(real.length >= 70, `expected the real recordings, got ${real.length}`);
  const unusedReal = real.filter((n) => !used.has(`real/${n.replace(/\.ogg$/, '')}`));
  assert.deepEqual(unusedReal, [], `real recordings not in sfx.json: ${unusedReal.join(', ')}`);
});

test('sfx: spirit grades 1-5 follow config.json order (반딧불·달빛·햇빛·별빛·은하수)', () => {
  applySfxConfig(cfg);
  const grades = JSON.parse(readFileSync(new URL('../public/data/config.json', import.meta.url), 'utf8')).spiritGrade.grades;
  const expect = { 1: '반딧불', 2: '달빛', 3: '햇빛', 4: '별빛', 5: '은하수' };
  for (const g of grades) assert.equal(g.name, expect[g.g], `grade ${g.g} is ${g.name}`);
  // 실제 녹음은 이름이 소리 이름(spiritN_1)이라 등급 번호와 바로 맞물림(햇빛 = 글로켄슈필, 별빛 = 풍경)
  for (let g = 1; g <= 5; g++) assert.equal(SFX_MAP['spirit' + g].files[0], `real/spirit${g}_1`);
  assert.ok(SOUND_NAMES.includes('spirit1') && SOUND_NAMES.includes('spirit5'));
});

test('sfx: missing file falls back to synth and never throws', () => {
  applySfxConfig({ sounds: { hit: { files: ['real/does-not-exist'] } } });
  const n = SFX_PLAYS.length;
  assert.doesNotThrow(() => { sfx('hit'); sfx('skill'); sfx('slimeReform'); sfx('nope'); sfxSpirit(3); sfxSpirit(); });
  assert.ok(SFX_PLAYS.length > n, 'headless sfx() should record plays');
  applySfxConfig(cfg);   // restore
});

test('sfx: no scene calls an undefined sound name', () => {
  const files = ['BattleScene', 'GauntletScene', 'TitleScene', 'StageSelectScene', 'OpeningScene', 'slimeUi', 'ui', 'animalDetail', 'shopUi', 'unlockFx', 'GardenScene', 'DuelScene', 'TalentScene'];
  for (const f of files) {
    const p = new URL(`../src/scenes/${f}.js`, import.meta.url);
    if (!existsSync(p.pathname)) continue;
    const src = readFileSync(p.pathname, 'utf8');
    for (const m of src.matchAll(/\bsfx\('([A-Za-z][A-Za-z0-9]*)'/g)) {
      assert.ok(SOUND_NAMES.includes(m[1]), `${f}: sfx('${m[1]}') is undefined`);
    }
  }
});

test('sfx: newly silent moments now have a call', () => {
  const read = (f) => readFileSync(new URL(`../src/scenes/${f}`, import.meta.url), 'utf8');
  const slime = read('slimeUi.js');
  assert.match(slime, /sfx\('slimeReform'\)/);
  assert.match(slime, /sfx\('slimeGone'\)/);
  assert.match(slime, /sfx\('slimeSplit'\)/);
  assert.match(slime, /sfx\('swallow'\)/);
  const g = read('GauntletScene.js');
  assert.match(g, /sfx\('companion'\)/);
  assert.match(g, /sfxSpirit\(/);
  assert.match(g, /sfx\('done'\)/);
  assert.match(g, /sfx\('train'\)/);
  const title = read('TitleScene.js');
  assert.match(title, /sfx\('page'\)/);
  const stage = read('StageSelectScene.js');
  assert.match(stage, /sfx\('page'\)/);
  const ui = read('ui.js');
  assert.match(ui, /sfx\('click'\)/);
  const detail = read('animalDetail.js');
  assert.match(detail, /sfx\('menuOpen'\)/);
  assert.match(detail, /sfx\('menuClose'\)/);
});

test('sfx: decode queue starts only one file at a time, even if 53 are requested', async () => {
  assert.equal(DECODE_PARALLEL, 1);
  let current = 0, max = 0, started = 0;
  const release = [];
  const load = () => {
    current++; started++;
    max = Math.max(max, current);
    return new Promise((res) => { release.push(() => { current--; res(); }); });
  };
  const q = createLoadQueue(load, 1);
  for (let i = 0; i < 53; i++) q.want('f' + i);
  await new Promise((r) => setImmediate(r));
  assert.equal(started, 1, 'must not start all decodes at once');
  assert.equal(q.active, 1);
  assert.equal(q.queued, 52);
  assert.equal(max, 1);
  release[0]();
  await new Promise((r) => setImmediate(r));
  assert.equal(started, 2);
  assert.equal(max, 1);
  assert.equal(q.active, 1);
  // urgent file jumps the queue
  q.want('hit-now', true);
  release[1]();
  await new Promise((r) => setImmediate(r));
  assert.equal(started, 3);
  assert.equal(max, 1);
});

test('sfx: ui.js imports unlockAudio and sfx so every button click can run', () => {
  const src = readFileSync(new URL('../src/scenes/ui.js', import.meta.url), 'utf8');
  assert.match(src, /import\s*\{[^}]*unlockAudio[^}]*\}\s*from\s*['\"]\.\/sfx\.js['\"]/);
  assert.match(src, /import\s*\{[^}]*\bsfx\b[^}]*\}\s*from\s*['\"]\.\/sfx\.js['\"]/);
  assert.match(src, /unlockAudio\(\)/);
  assert.match(src, /sfx\('click'\)/);
});

test('sfx: 보스 대사 목소리는 파일과 말풍선 글자가 짝으로 있음', () => {
  const map = applySfxConfig(cfg);
  const text = JSON.parse(readFileSync(new URL('../public/data/text.json', import.meta.url), 'utf8'));
  const vo = Object.keys(map).filter((n) => n.startsWith('vo_'));
  assert.ok(vo.length >= 9);
  for (const n of vo) {
    const [, id, kind] = n.match(/^vo_(.+)_(enter|ult|down|t[123])$/) ?? [];
    assert.ok(id && kind, n);
    assert.ok(text[`bossVo.${id}.${kind}`], `글자 없음: bossVo.${id}.${kind}`);
    for (const f of map[n].files) assert.ok(existsSync(fileURLToPath(new URL(`../public/assets/sfx/${f}.mp3`, import.meta.url))), `missing ${f}.mp3`);
  }
});

test('sfx: 기본 동물 등장·타격 파일은 OGG로 매핑되고 대신 소리가 있다', () => {
  const map = applySfxConfig(cfg);
  assert.equal(BASE_ANIMAL_IDS.length, 16);   // 2026-12-13 뱀 추가
  assert.ok(BASE_ANIMAL_IDS.includes('snake'));
  for (const id of BASE_ANIMAL_IDS) {
    for (const role of ['appear', 'attack']) {
      const name = `voice_${id}_${role}`;
      assert.ok(SOUND_NAMES.includes(name), `${name} has no synth fallback`);
      assert.ok(map[name], `${name} missing from sfx.json`);
      assert.equal(map[name].files.length, 1);
      const f = map[name].files[0];
      assert.equal(f, `voice/voice_${id}_${role}`);
      const ogg = new URL(`../public/assets/sfx/${f}.ogg`, import.meta.url);
      const mp3 = new URL(`../public/assets/sfx/${f}.mp3`, import.meta.url);
      assert.ok(existsSync(fileURLToPath(ogg)), `missing ${f}.ogg`);
      assert.ok(!existsSync(fileURLToPath(mp3)), `${f}.mp3 should not be added (OGG only)`);
    }
  }
});

test('sfx: 등장·타격은 기본 동물만, B 규칙 간격이 있다', () => {
  const g = readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
  const b = readFileSync(new URL('../src/scenes/BattleScene.js', import.meta.url), 'utf8');
  assert.equal(minGapFor('voice_tiger_appear'), 4.0);
  assert.equal(minGapFor('voice_bear_appear'), 4.0);
  assert.equal(minGapFor('voice_tiger_attack'), 0.55);
  assert.equal(minGapFor('voice_fox_attack'), 0.55);
  assert.equal(animalSfxSpecies('tiger'), 'tiger');
  assert.equal(animalSfxSpecies({ speciesId: 'bear' }), 'bear');
  assert.equal(animalSfxSpecies({ speciesId: 'bear_tiger', kind: 'chimera' }), null);
  assert.equal(animalSfxSpecies({ speciesId: 'tiger', kind: 'chimera' }), null);
  assert.equal(animalSfxSpecies('bear_tiger'), null);
  // 연전·이야기 전투: animalSfxSpecies로 기본 동물만 등장·타격
  assert.match(g, /animalSfxSpecies\(sp\.id\)/);
  assert.match(g, /animalSfxSpecies\(placing\)/);
  assert.match(g, /animalSfxSpecies\(u\)/);
  assert.match(b, /animalSfxSpecies\(u\)/);
  assert.match(b, /animalSfxSpecies\(su\)/);
  // 키메라 종 아이디로 넓히지 않음
  assert.doesNotMatch(g, /bear_tiger[\s\S]{0,80}voice_tiger_appear/);
  assert.doesNotMatch(g, /includes\('tiger'\)[\s\S]{0,80}voice_.*_attack/);
});

test('sfx: B 규칙 — 한 번에 6개 제한과 등장 간격, ducking 알림', () => {
  assert.equal(SFX_CONCURRENT_MAX, 6);
  assert.equal(DUCK_SFX_DB, -9);
  assert.equal(DUCK_BGM_DB, -4);
  assert.equal(DUCK_FADE, 0.08);
  assert.equal(isSfxCapException('voice_bear_appear'), true);
  assert.equal(isSfxCapException('boss'), true);
  assert.equal(isSfxCapException('skill'), true);
  assert.equal(isSfxCapException('voice_tiger'), true);
  assert.equal(isSfxCapException('hit'), false);
  assert.equal(isSfxCapException('voice_fox_attack'), false);
  assert.equal(isSfxDuckTrigger('voice_wolf_appear'), true);
  assert.equal(isSfxDuckTrigger('boss'), true);
  assert.equal(isSfxDuckTrigger('voice_fox_attack'), false);
  _resetSfxRuntime();
  SFX_PLAYS.length = 0;
  const ducks = [];
  const off = onSfxDuck((ev) => ducks.push(ev));
  _setSfxTestNow(0);
  // 이름이 다른 일반 효과음을 한 순간에 8개 내면 6개만 나고, 나머지 2개는 제한에 걸림
  for (const n of ['click', 'coin', 'slash', 'shoot', 'magic', 'note', 'dodge', 'hold']) sfx(n);
  assert.equal(SFX_PLAYS.length, 6, '한 번에 6개를 넘긴 일반 효과음은 건너뛰어야 함');
  // 등장은 예외라 6개가 차 있어도 남
  const before = SFX_PLAYS.length;
  sfx('voice_bear_appear');
  assert.equal(SFX_PLAYS.length, before + 1);
  assert.equal(ducks.length, 1);
  assert.equal(ducks[0].db, -4);
  assert.equal(ducks[0].fade, 0.08);
  // 같은 종 등장은 4초가 지나기 전에는 다시 안 남
  sfx('voice_bear_appear');
  assert.equal(SFX_PLAYS.length, before + 1);
  _setSfxTestNow(4.0);
  sfx('voice_bear_appear');
  assert.equal(SFX_PLAYS.length, before + 2);
  // 타격 0.55초 간격
  _resetSfxRuntime();
  SFX_PLAYS.length = 0;
  _setSfxTestNow(0);
  sfx('voice_fox_attack');
  sfx('voice_fox_attack');
  assert.equal(SFX_PLAYS.filter((n) => n === 'voice_fox_attack').length, 1);
  _setSfxTestNow(0.55);
  sfx('voice_fox_attack');
  assert.equal(SFX_PLAYS.filter((n) => n === 'voice_fox_attack').length, 2);
  off();
  _resetSfxRuntime();
});
