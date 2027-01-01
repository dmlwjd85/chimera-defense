import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CODEX_CARDS, CODEX_SIL_SKIP, codexCardPath, codexCardKey, codexCardsForTab, codexBigCard, codexSilPath, codexSilKey, codexSilsForIds, visibleChimeraIds } from '../src/logic/codexCards.js';
import { loadData } from './helpers.js';

const D = loadData();
const unitIds = D.units.map((u) => u.id);
const recipeIds = [...D.recipes, ...D.crossRecipes].map((r) => r.id);

test('새 카드가 있는 id는 카드 경로를 돌려준다', () => {
  assert.equal(codexCardPath('spirit', 'fox'), 'assets/codex/card/spirit-fox.webp');
  assert.equal(codexCardPath('spirit', 'fox', 'list'), 'assets/codex/list/spirit-fox.webp');
  assert.equal(codexCardPath('spirit', 'frog'), 'assets/codex/card/spirit-frog.webp');            // 금와(4차본)
  assert.equal(codexCardPath('chimera', 'phoenix'), 'assets/codex/card/chimera-phoenix.webp');
  assert.equal(codexCardPath('chimera', 'bullfrog', 'list'), 'assets/codex/list/chimera-bullfrog.webp');
  assert.equal(codexCardPath('chimera', 'auto_bear_wolf'), 'assets/codex/card/chimera-auto_bear_wolf.webp');
  assert.equal(codexCardKey('chimera', 'cheese_thief', 'list'), 'codex-list-chimera-cheese_thief');
  assert.deepEqual(codexBigCard('chimera', 'auto_ant_monkey'), ['codex-card-chimera-auto_ant_monkey', 'assets/codex/card/chimera-auto_ant_monkey.webp']);
});

test('카드가 없는 id·크기는 null → 예전 그림을 씀', () => {
  assert.equal(codexCardPath('chimera', 'auto_no_such'), null);
  assert.equal(codexCardPath('spirit', 'bear', 'adult'), null);
  assert.equal(codexCardKey('spirit', 'no_such'), null);
  assert.equal(codexBigCard('chimera', 'auto_no_such'), null);
  assert.deepEqual(codexCardsForTab('units'), []);
});

test('탭을 열 때는 목록 그림만, 키메라는 찾은 칸만 불러온다', () => {
  assert.equal(codexCardsForTab('spirits').length, 15);
  assert.ok(codexCardsForTab('spirits').every(([k, p]) => k.startsWith('codex-list-') && p.includes('/list/')));
  assert.equal(codexCardsForTab('chimeras').length, 120);
  assert.deepEqual(codexCardsForTab('chimeras', new Set()), []);
  const some = codexCardsForTab('chimeras', ['phoenix', 'auto_bear_wolf', 'auto_no_such']);
  assert.deepEqual(some.map(([k]) => k), ['codex-list-chimera-phoenix', 'codex-list-chimera-auto_bear_wolf']);
});

test('카드 135종(영물 15 + 키메라 120)은 실제 게임 데이터에 있고, 그림 파일이 다 있으며 작다', () => {
  assert.equal(CODEX_CARDS.spirit.length, 15);
  assert.equal(CODEX_CARDS.chimera.length, 120);
  assert.equal(new Set(CODEX_CARDS.chimera).size, 120);
  for (const id of CODEX_CARDS.spirit) assert.ok(unitIds.includes(id), id);
  for (const id of CODEX_CARDS.chimera) assert.ok(recipeIds.includes(id), id);
  let n = 0;
  for (const kind of ['spirit', 'chimera']) for (const id of CODEX_CARDS[kind]) for (const size of ['list', 'card']) {
    const p = codexCardPath(kind, id, size), f = new URL('../public/' + p, import.meta.url);
    assert.ok(existsSync(f), p);
    assert.ok(statSync(f).size < 120000, p + ' 너무 큼');
    n++;
  }
  assert.equal(n, 135 * 2);
});

// 카드가 없는 새 키메라가 생겨도 예전 그림으로 보이므로(위 null 테스트) 여기서 막지 않음

test('도감 카드는 서비스 워커 미리 저장에서 빠진다', () => {
  const src = readFileSync(new URL('../tools/sw-precache.mjs', import.meta.url), 'utf8');
  assert.match(src, /assets\/codex\//);
});

test('미발견 실루엣 경로는 sil 폴더를 가리키고, 건너뛰는 칸·없는 id는 null → 예전 실루엣', () => {
  assert.equal(codexSilPath('chimera', 'auto_fox_grasshopper'), 'assets/codex/sil/chimera-auto_fox_grasshopper.webp');
  assert.equal(codexSilKey('spirit', 'fox'), 'codex-sil-spirit-fox');
  assert.equal(codexSilPath('chimera', 'auto_dog_rabbit'), 'assets/codex/sil/chimera-auto_dog_rabbit.webp');   // 다시 그린 원화의 윤곽(2027-01-02)
  assert.equal(codexSilPath('chimera', 'auto_fox_rabbit'), null);   // 풍경 배경이라 캐릭터만 가려 내지 못함
  assert.equal(codexSilPath('spirit', 'eagle'), null);
  assert.equal(codexSilPath('chimera', 'auto_no_such'), null);
  assert.deepEqual(CODEX_SIL_SKIP.chimera, ['auto_fox_rabbit']);
  assert.deepEqual(CODEX_SIL_SKIP.spirit, ['eagle']);
});

test('실루엣은 보이는 못 찾은 칸만 불러오고, 찾은 칸은 빼며, 파일이 있고 작다', () => {
  assert.deepEqual(codexSilsForIds('chimera', [], new Set()), []);
  const none = new Set();
  const visible = visibleChimeraIds(D, none);
  const sils = codexSilsForIds('chimera', visible, none);
  assert.ok(sils.every(([k, p]) => k.startsWith('codex-sil-') && p.includes('/sil/')));
  assert.ok(sils.every(([, p]) => !p.includes('auto_fox_rabbit')));
  assert.ok(sils.map(([k]) => k).includes('codex-sil-chimera-auto_dog_rabbit'));
  const found = new Set(['phoenix', 'auto_bear_wolf']);
  const some = codexSilsForIds('chimera', ['phoenix', 'auto_bear_wolf', 'bullfrog'], found);
  assert.deepEqual(some.map(([k]) => k), ['codex-sil-chimera-bullfrog']);
  const spiritSils = codexSilsForIds('spirit', unitIds, new Set());
  assert.equal(spiritSils.length, 14);   // 15 - 독수리(건너뜀)
  assert.ok(!spiritSils.some(([, p]) => p.includes('spirit-eagle')));
  let n = 0, bytes = 0;
  for (const kind of ['spirit', 'chimera']) for (const id of CODEX_CARDS[kind]) {
    const pth = codexSilPath(kind, id);
    if (!pth) continue;
    const f = new URL('../public/' + pth, import.meta.url);
    assert.ok(existsSync(f), pth);
    const sz = statSync(f).size;
    assert.ok(sz < 20000, pth + ' 너무 큼');
    n++; bytes += sz;
  }
  assert.equal(n, 135 - 2);   // 건너뛴 2칸 제외
  assert.ok(bytes < 260000, '실루엣 합계가 너무 큼');
});

test('키메라 탭 목록은 이야기·늘 보이는 기적/아이들·같은 강 자동을 포함하고, 못 찾은 이종 자동은 빼 둔다', () => {
  const all = visibleChimeraIds(D, new Set());
  assert.ok(all.includes('bear_tiger') && all.includes('phoenix') && all.includes('bullfrog'));
  assert.ok(all.includes('auto_fox_grasshopper'));   // 구미호 나비(이야기 기적, 늘 보임)
  assert.ok(all.includes('auto_ant_bear'));          // 불가사리
  const sameAuto = D.recipes.filter((r) => r.auto).map((r) => r.id);
  for (const id of sameAuto) assert.ok(all.includes(id), id);
  const hiddenCross = (D.crossRecipes ?? []).filter((r) => r.auto && !r.legend && !r.kid).map((r) => r.id);
  for (const id of hiddenCross) assert.ok(!all.includes(id), '못 찾은 이종 자동이 보이면 안 됨 ' + id);
  const foundOne = hiddenCross[0];
  if (foundOne) assert.ok(visibleChimeraIds(D, new Set([foundOne])).includes(foundOne));
});

test('보스 카드는 보스마다 하나씩 있고 목록·큰 카드 파일이 있으며, 실루엣·탭 목록에는 안 섞인다', () => {
  const bosses = D.enemies.filter((e) => e.boss).map((e) => e.id);
  assert.deepEqual([...CODEX_CARDS.boss].sort(), [...bosses].sort());   // 새 보스를 만들면 카드도 함께
  for (const id of CODEX_CARDS.boss) {
    assert.ok(bosses.includes(id), id);
    for (const size of ['list', 'card']) {
      const p = codexCardPath('boss', id, size), f = new URL('../public/' + p, import.meta.url);
      assert.equal(p, `assets/codex/${size}/boss-${id}.webp`);
      assert.ok(existsSync(f), p);
      assert.ok(statSync(f).size <= (size === 'list' ? 20000 : 50000), p + ' 너무 큼');
    }
    assert.equal(codexSilPath('boss', id), null);
  }
  assert.deepEqual(codexBigCard('boss', 'overlord'), ['codex-card-boss-overlord', 'assets/codex/card/boss-overlord.webp']);
  assert.equal(codexCardPath('boss', 'normal'), null);   // 졸개는 카드가 없어 초상화
});
