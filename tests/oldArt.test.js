// 옛 그림이 다시 나오지 않게(2026-12-26 "치즈도둑이 나왔는데 완전 옛날 시안이 나왔어")
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { buildData } from '../src/logic/data.js';
import { mixArtIds } from '../src/logic/mixArt.js';
import { STILLS } from '../src/scenes/stillRows.js';
const J = (f) => JSON.parse(readFileSync(new URL('../public/' + f, import.meta.url)));
const raw = Object.fromEntries(readdirSync(new URL('../public/data', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), J('data/' + f)]));
if (!Array.isArray(raw.units)) raw.units = raw.units.units;
const D = buildData(raw), alive = J('data/alive/index.json').ids, all = [...D.recipes, ...D.crossRecipes];

test('덱에서 만들 수 있는 키메라는 그림을 모두 미리 받음(강이 다른 이야기 키메라까지)', () => {
  const ids = new Set(mixArtIds(D, D.units.map((u) => u.id)));
  for (const r of all) assert.ok(ids.has(r.id), r.name + ' 그림이 목록에서 빠짐');
  for (const id of ['cheese_thief', 'bullfrog', 'slime', 'slime_king']) assert.ok(ids.has(id), id);
  assert.ok(mixArtIds(D, ['fox', 'crow']).includes('cheese_thief'));
  assert.ok(!mixArtIds(D, ['fox', 'bear']).includes('cheese_thief'));
});

test('새 그림이 있는 모든 동물·영물·키메라는 멈춘 그림도 있음(못 받았을 때 예전 그림 대신)', () => {
  for (const [id, stages] of Object.entries(alive)) if (!id.startsWith('en_')) for (const n of stages) assert.ok(STILLS[n], n + ': python3 tools/carddot/stills.py');
  const old = [...D.units.map((u) => u.id), ...all.map((r) => r.id)].filter((id) => !alive[id]);
  assert.ok(old.every((id) => id === 'snake' || id.includes('snake')), '새 그림이 없는 종: ' + old.join());      // 뱀 식구만 아직 예전 도트
});

test('예전 조각 그림·한 장 그림은 묶음과 화면 코드에 없음', () => {
  assert.match(readFileSync(new URL('../tools/pack-art.mjs', import.meta.url), 'utf8'), /\^\(rig\|unit\)-/);
  for (const f of ['ui.js', 'rigs.js']) assert.doesNotMatch(readFileSync(new URL('../src/scenes/' + f, import.meta.url), 'utf8'), /'unit-'|`unit-\$|'rigR-'/, f);
  assert.ok(existsSync(new URL('../public/assets/units/stills-mix.webp', import.meta.url)) && J('assets/manifest.json').images['stills-mix']);
});
