// 영물·키메라 시그니처 필살기: 종마다 몸동작·이펙트 그림·무대·전장판이 빠짐없이 있고, 닿는 때가 서로 맞는지
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ULT_FX } from '../src/scenes/ultFxMeta.js';

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), json = (p) => JSON.parse(read(p));
const kinds = Object.keys(json('public/data/ultimates.json').species), acts = read('src/scenes/ultActs.js'), field = read('src/scenes/ultField.js');
const ACT = Object.fromEntries([...acts.matchAll(/^ {2}([a-z]+): \{ T: ([\d.]+), hit: ([\d.]+)/gm)].map((m) => [m[1], { T: +m[2], hit: +m[3] }]));
const PACK = Object.fromEntries([...acts.match(/export const PACK = \{([^}]*)\}/)[1].matchAll(/([a-z]+): '([a-z]+)'/g)].map((m) => [m[1], m[2]]));
const alive = fs.readdirSync(new URL('../public/data/alive/', import.meta.url)).filter((f) => /_spirit\.json$|^auto_/.test(f));

test('필살기를 가진 열여섯 종 모두 무대와 전장 장면이 있음', () => {
  assert.equal(kinds.length, 16);
  for (const k of kinds) { assert.ok(ACT[k], k + ' 무대'); assert.ok(ACT[k].hit > .2 && ACT[k].hit < ACT[k].T - .4, k + ' 닿는 때'); assert.match(field, new RegExp(`^ {2}${k}: \\(F, s, m`, 'm'), k + ' 전장'); }
});

test('장면이 부르는 이펙트는 그 종의 묶음이나 공용 묶음에 있고, 그림 파일이 있음', () => {
  for (const g of Object.keys(ULT_FX)) assert.ok(fs.statSync(new URL(`../public/assets/fx/ult/${g}.webp`, import.meta.url)).size > 200, g);
  for (const [src, call] of [[acts, 'S'], [field, 'F']]) {
    const rows = src.split(/^ {2}(?=[a-z]+: (?:\{ T:|\(F, s, m))/m).slice(1);
    for (const row of rows) {
      const k = row.match(/^[a-z]+/)[0]; if (!kinds.includes(k)) continue;
      const have = { ...ULT_FX.base, ...(PACK[k] ? ULT_FX[PACK[k]] : {}) }, body = row.split(/^\};/m)[0];
      for (const m of body.matchAll(new RegExp(`\\b${call}\\.fx\\('([a-z0-9]+)'`, 'g'))) assert.ok(have[m[1]], `${k}: ${m[1]}`);
    }
  }
});

test('영물·키메라 그림마다 제 필살기 몸동작이 있고, 몸이 치는 때와 이펙트가 닿는 때가 같음', () => {
  assert.ok(alive.length > 100);
  for (const f of alive) {
    const o = json('public/data/alive/' + f), parts = f.startsWith('auto_') ? f.slice(5, -5).split('_') : [f.replace('_spirit.json', '')];
    for (const k of parts) {
      const c = o.clips[o.ults?.[k]]; assert.ok(c, `${f} ${k}`);
      const hit = c.d.slice(0, c.hit).reduce((a, b) => a + b, 0); assert.ok(Math.abs(hit - ACT[k].hit) < .09, `${f} ${k}: 몸 ${hit.toFixed(2)} 이펙트 ${ACT[k].hit}`);
    }
  }
});
