import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CODEX_CARDS, codexCardPath, codexCardKey, codexCardsForTab } from '../src/logic/codexCards.js';

const units = JSON.parse(readFileSync(new URL('../public/data/units.json', import.meta.url), 'utf8'));
const recipes = JSON.parse(readFileSync(new URL('../public/data/recipes.json', import.meta.url), 'utf8'));
const unitIds = (Array.isArray(units) ? units : units.units).map((u) => u.id);

test('새 카드가 있는 id는 카드 경로를 돌려준다', () => {
  assert.equal(codexCardPath('spirit', 'fox'), 'assets/codex/card/spirit-fox.webp');
  assert.equal(codexCardPath('spirit', 'fox', 'list'), 'assets/codex/list/spirit-fox.webp');
  assert.equal(codexCardPath('chimera', 'phoenix'), 'assets/codex/card/chimera-phoenix.webp');
  assert.equal(codexCardKey('chimera', 'cheese_thief', 'list'), 'codex-list-chimera-cheese_thief');
});

test('새 카드가 없는 id는 null → 예전 그림을 씀', () => {
  assert.equal(codexCardPath('spirit', 'frog'), null);          // 금와
  assert.equal(codexCardPath('chimera', 'bullfrog'), null);     // 황소개구리
  assert.equal(codexCardPath('chimera', 'auto_bear_wolf'), null); // 자동 키메라
  assert.equal(codexCardPath('spirit', 'bear', 'adult'), null);  // 다른 크기 이름
  assert.equal(codexCardKey('spirit', 'frog'), null);
  assert.deepEqual(codexCardsForTab('units'), []);
});

test('카드 id는 실제 게임 데이터에 있고, 그림 파일이 다 있으며 작다', () => {
  for (const id of CODEX_CARDS.spirit) assert.ok(unitIds.includes(id), id);
  for (const id of CODEX_CARDS.chimera) assert.ok(recipes.some((r) => r.id === id), id);
  const all = [...codexCardsForTab('spirits'), ...codexCardsForTab('chimeras')];
  assert.equal(all.length, (14 + 6) * 2);
  for (const [, p] of all) {
    const f = new URL('../public/' + p, import.meta.url);
    assert.ok(existsSync(f), p);
    assert.ok(statSync(f).size < 120000, p + ' 너무 큼');
  }
});

test('도감 카드는 서비스 워커 미리 저장에서 빠진다', () => {
  const src = readFileSync(new URL('../tools/sw-precache.mjs', import.meta.url), 'utf8');
  assert.match(src, /assets\/codex\//);
});
