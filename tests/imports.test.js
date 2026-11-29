// 2026-11-29: ui.js가 sfx·unlockAudio를 불러오지 않은 채 써서 모든 단추가 먹통(ReferenceError)이었음 → 장면 파일마다 쓰는 소리 함수를 불러왔는지 검사
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../src/scenes/', import.meta.url);
const NAMES = ['sfx', 'sfxSpirit', 'unlockAudio', 'isMuted', 'setMuted'];

test('장면 파일이 쓰는 소리 함수는 모두 불러와 있음', () => {
  const bad = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'sfx.js')) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    const imports = [...src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]+['"]/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()));
    const body = src.replace(/\/\/.*$/gm, '');
    for (const n of NAMES) if (new RegExp(`(^|[^\\w.])${n}\\(`).test(body) && !imports.includes(n) && !new RegExp(`(function|const|let)\\s+${n}\\b`).test(body)) bad.push(`${f}: ${n}`);
  }
  assert.deepEqual(bad, []);
});
