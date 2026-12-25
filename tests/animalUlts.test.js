// 필살기 무대(animalUlts.js): 종마다 장면이 있고, 쓰는 그림이 모두 그림판에 있어야 함
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import META from '../src/scenes/bossFxMeta.js';

const src = readFileSync(new URL('../src/scenes/animalUlts.js', import.meta.url), 'utf8');
const SPECIES = ['bear', 'bison', 'dog', 'ant', 'frog', 'tiger', 'fox', 'snake', 'rabbit', 'rooster', 'crow', 'wolf', 'eagle', 'bighorn', 'grasshopper', 'monkey'];
const body = (k) => { const a = src.indexOf(`\n  ${k}(k) {`); assert.ok(a > 0, k + ' 장면 없음'); return src.slice(a, src.indexOf('\n  },', a)); };

test('16종 모두 필살기 장면·색·맞는 때와 그림판이 있음', () => {
  for (const k of SPECIES) {
    assert.ok(body(k).includes('k.hit()'), k + ': 맞는 순간이 없음');
    assert.match(src, new RegExp(`ULT_INK = \\{[^}]*\\b${k}: 0x`)); assert.match(src, new RegExp(`HIT = \\{[^}]*\\b${k}: \\d`));
    assert.ok(META['ult_' + k], k + ': 칸 정보 없음'); assert.ok(existsSync(new URL(`../public/assets/fx/bossart/ult_${k}.webp`, import.meta.url)), k + ': 그림 없음');
  }
});

test('장면이 부르는 그림 이름이 그 종의 그림판에 다 있음', () => {
  for (const k of SPECIES) {
    const b = body(k), used = new Set(['rune', 'aura', 'ring', ...[...b.matchAll(/k\.(?:fx|front|floor|fly|sprite|live|drop)\((?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap((m) => [m[1], m[2]].filter(Boolean))]);
    if (b.includes('k.boom(')) { used.add('quake'); if (!b.includes('dust: null')) used.add('dust'); } if (b.includes('k.dome(')) used.add('dome');
    for (const n of used) assert.ok(META['ult_' + k][n], `${k}: ${n} 그림 없음`);
  }
});
