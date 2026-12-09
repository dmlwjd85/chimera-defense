// 장면을 다시 열 때 지난번 '열려 있음' 표시가 남아 단추가 먹통이 되던 문제(2026-12-09 도전 먹통)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const createOf = (f) => { const s = readFileSync(new URL(`../src/scenes/${f}`, import.meta.url), 'utf8'); const i = s.indexOf('\n  create('); return s.slice(i, i + 1500); };
test('다시 열 때 지난 창 표시를 지움', () => {
  assert.match(createOf('StageSelectScene.js'), /this\.chal = null/);
  assert.match(createOf('ResultScene.js'), /this\.meterCard = null/);
  assert.match(createOf('CodexScene.js'), /this\.cardLoading = false/);
  const g = createOf('GauntletScene.js');
  for (const k of ['lessonHold: false', 'detailHold: false', 'paused: 0', 'closing: false', 'modalOpen: false']) assert.ok(g.includes(k), k);
});
