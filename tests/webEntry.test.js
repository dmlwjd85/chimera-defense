import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { splitWebArt } from '../tools/web-entry.mjs';

test('첫 화면 묶음에서 다음 장면을 분리하고 모바일은 작은 그림부터 찾는다', (t) => {
  const root = mkdtempSync(join(process.cwd(), '.test-art-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = (f) => join(root, 'assets', f);
  mkdirSync(file('m'), { recursive: true });
  const keys = ['story-op-1', 'bg-stage-9', 'lm-forest-1-top', 'garden-tree', 'bg-title-c', 'rig-old'];
  const images = Object.fromEntries(keys.map((k) => [k, 'assets/' + k + '.png']));
  writeFileSync(file('manifest.json'), JSON.stringify({ images }));
  for (const k of keys.slice(0, 4)) writeFileSync(file(k + '.png'), 'large');
  writeFileSync(file('m/story-op-1.png'), 'small');
  const pack = Object.fromEntries(keys.slice(0, 5).map((k) => [k, 'data:image/png;base64,AA==']));
  for (const name of ['art-pack.json', 'art-pack-m.json']) writeFileSync(file(name), JSON.stringify(pack));
  splitWebArt(root);
  splitWebArt(root);
  for (const mobile of [true, false]) {
    const output = JSON.parse(readFileSync(file(mobile ? 'art-pack-m.json' : 'art-pack.json')));
    assert.equal(output['bg-title-c'], pack['bg-title-c']);
    assert.deepEqual(Object.keys(output).sort(), ['__later', 'bg-title-c']);
    assert.equal(output.__later['story-op-1'], mobile ? 'assets/m/story-op-1.png' : images['story-op-1']);
    for (const k of keys.slice(1, 4)) assert.equal(output.__later[k], images[k]);
    assert.equal(Object.keys(output.__later).length, 4);
  }
});
