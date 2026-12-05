import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CODEX_CARDS, codexCardPath, codexCardKey, codexCardsForTab, codexBigCard } from '../src/logic/codexCards.js';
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
  assert.equal(codexCardsForTab('chimeras').length, 105);
  assert.deepEqual(codexCardsForTab('chimeras', new Set()), []);
  const some = codexCardsForTab('chimeras', ['phoenix', 'auto_bear_wolf', 'auto_no_such']);
  assert.deepEqual(some.map(([k]) => k), ['codex-list-chimera-phoenix', 'codex-list-chimera-auto_bear_wolf']);
});

test('카드 120종(영물 15 + 키메라 105)은 실제 게임 데이터에 있고, 그림 파일이 다 있으며 작다', () => {
  assert.equal(CODEX_CARDS.spirit.length, 15);
  assert.equal(CODEX_CARDS.chimera.length, 105);
  assert.equal(new Set(CODEX_CARDS.chimera).size, 105);
  for (const id of CODEX_CARDS.spirit) assert.ok(unitIds.includes(id), id);
  for (const id of CODEX_CARDS.chimera) assert.ok(recipeIds.includes(id), id);
  let n = 0;
  for (const kind of ['spirit', 'chimera']) for (const id of CODEX_CARDS[kind]) for (const size of ['list', 'card']) {
    const p = codexCardPath(kind, id, size), f = new URL('../public/' + p, import.meta.url);
    assert.ok(existsSync(f), p);
    assert.ok(statSync(f).size < 120000, p + ' 너무 큼');
    n++;
  }
  assert.equal(n, 120 * 2);
});

// 카드가 없는 새 키메라가 생겨도 예전 그림으로 보이므로(위 null 테스트) 여기서 막지 않음

test('도감 카드는 서비스 워커 미리 저장에서 빠진다', () => {
  const src = readFileSync(new URL('../tools/sw-precache.mjs', import.meta.url), 'utf8');
  assert.match(src, /assets\/codex\//);
});
