import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('양쪽 체력 창은 스테이지를 가리지 않고 켜진다(덱 대결만 빼고)', () => {
  const g = read('src/scenes/GauntletScene.js'), body = g.match(/get hpFrames\(\) \{([^}]*)\}/)?.[1];
  assert.ok(body, 'hpFrames가 있어야 함');
  assert.match(body, /!this\.duelIn/);
  assert.doesNotMatch(body, /stage|rb/, '스테이지나 역할 박자에 묶이면 안 됨');
  assert.notEqual(JSON.parse(read('public/data/config.json')).gauntlet.hpFrames, false);
  assert.match(read('src/scenes/roleActs.js'), /this\.frame\.update\(dt, sc\.hpFrames && s\?\.phase === 'fight'\)/);
});
