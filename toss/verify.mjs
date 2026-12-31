// Read the archive that will be uploaded, not just Vite's intermediate folder.
import { AITReader } from '@apps-in-toss/ait-format';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { FX_FILE } from '../src/rig/actionFrames.js';
import { artIds } from '../src/expedition/rules.js';

const name = process.env.TOSS_APP_NAME || 'chimera-defense';
const data = readFileSync(name + '.ait');
const reader = AITReader.fromBuffer(data);
assert.equal(reader.appName, name);
assert.deepEqual(reader.permissions, []);
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').replace(/^dist\//, ''));
for (const id of artIds) assert.ok(files.includes('data/alive/' + id + '.json'));
for (const file of ['index.html', FX_FILE, ...['hit', 'slam', 'shield'].map(id => 'assets/sfx/real/' + id + '_1.ogg')]) {
  assert.ok(files.includes(file), file);
}
assert.deepEqual(
  reader
    .listEntries()
    .filter((f) => f.startsWith('sources/'))
    .sort(),
  files.map((f) => 'sources/' + f).sort(),
);
for (const file of files) {
  const bytes = await reader.readEntry('sources/' + file);
  assert.ok(bytes.byteLength > 0 && readFileSync('dist/' + file).equals(bytes), file);
}
console.log(
  name,
  reader.deploymentId,
  files.length,
  'files',
  data.length,
  'bytes',
  createHash('sha256').update(data).digest('hex'),
);
