import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadData } from './helpers.js';
import { allRecipes } from '../src/logic/chimeraGrade.js';
import { portraitOf, sourceBox } from '../src/scenes/portraitArt.js';
import { PortraitBank } from '../src/scenes/PortraitCut.js';

test('every spirit and chimera resolves to a distinct illustration in the game', () => {
  const data = loadData();
  const units = [
    ...data.units.map(u => ({ kind:'base', stage:'spirit', speciesId:u.id })),
    ...allRecipes(data).map(r => ({ kind:'chimera', speciesId:r.id })),
  ];
  const art = units.map(unit => {
    const entry = portraitOf(unit);
    assert.ok(entry, unit.speciesId);
    assert.ok(existsSync(new URL('../public/' + entry.path, import.meta.url)), entry.path);
    return entry.path + '#' + entry.cell;
  });
  assert.equal(new Set(art).size, 136);
  assert.equal(portraitOf({ kind:'base', speciesId:'tiger', stage:'adult' }), null);
  assert.equal(portraitOf({ kind:'chimera', speciesId:'future' }), null);
});

test('all panel shapes stay clear of borders, card lettering and adjacent portraits', () => {
  for (const width of [641, 542, 540, 448, 446]) {
    const aspect = width / 485;
    const card = { naturalWidth:512, naturalHeight:512 };
    const [x,y,w,h] = sourceBox(card, -1, aspect);
    assert.ok(x > 0 && y > 0 && x+w < 512 && y+h < 405);
    for (let i=0; i<16; i++) {
      const atlas = { naturalWidth:1254, naturalHeight:1254 };
      const [left,top,sw,sh] = sourceBox(atlas, i, aspect);
      const x0 = i%4 * 313.5, y0 = Math.floor(i/4)*313.5;
      assert.ok(left > x0 && top > y0 && left+sw < x0+313.5 && top+sh < y0+313.5);
      assert.ok(Math.abs(sw / sh - aspect) < 1e-8);
    }
  }
});

test('the encounter cache shares a sheet and falls back if a file is missing', t => {
  const original = globalThis.Image;
  t.after(() => { if (original) globalThis.Image = original; else delete globalThis.Image; });
  globalThis.Image = class { complete=false; naturalWidth=0; };
  const bank = new PortraitBank();
  const snake = { kind:'base', stage:'spirit', speciesId:'snake' };
  const fusion = { kind:'chimera', speciesId:'auto_fox_snake' };
  bank.prepare([snake, fusion]);
  assert.equal(bank.images.size, 1);
  assert.equal(bank.get(snake), null);
  const image = [...bank.images.values()][0];
  image.complete = true;
  assert.equal(bank.get(fusion), null);
  image.naturalWidth = 1344;
  assert.equal(bank.get(fusion).cell, 4);
  bank.prepare([]);
  assert.equal(bank.images.size, 0);
});
