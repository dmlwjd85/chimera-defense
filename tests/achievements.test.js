import test from 'node:test';
import assert from 'node:assert/strict';
import { loadData } from './helpers.js';
import { defaultSave } from '../src/logic/meta.js';
import { checkAchievements } from '../src/logic/achievements.js';

import { readFileSync } from 'node:fs';
const D = loadData();
if (!D.achievements?.list?.length) D.achievements = JSON.parse(readFileSync(new URL('../public/data/achievements.json', import.meta.url), 'utf8'));

// 2026-12-13 "이미 달성한 업적은 한 걸로": 누적 기록을 세기 전에 깬 것도 스테이지 기록·도감에서 거꾸로 세어 줌
test('이미 해 둔 일은 누적 기록이 없어도 업적으로 쳐 줌', async () => {
  const { statFloor, flagDone } = await import('../src/logic/achievements.js');
  const save = defaultSave(D);
  save.stages = { 'forest-1': { cleared: true, hard: true }, 'forest-2': { cleared: true } };
  save.endless = { best: 6 }; save.essence = 120; save.codex.spirits = ['fox'];
  const f = statFloor(save, D);
  assert.equal(f.bosses, 3); assert.ok(f.runs >= 3); assert.ok(f.encWins >= 3 * 8 + 6); assert.ok(f.essence >= 120);
  assert.ok(flagDone(save, D, 'firstSummon') && flagDone(save, D, 'firstSpirit'));
  const got = checkAchievements(save, D).map((a) => a.id);
  for (const id of ['firstRun', 'boss_1', 'wins_10', 'essence_100', 'firstSummon', 'firstSpirit', 'endless_5']) assert.ok(got.includes(id), id + ' missing: ' + got.join(','));
  assert.ok(!got.includes('flawlessBoss'));
});
