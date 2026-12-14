import { codexCardPath } from '../logic/codexCards.js';

// Order within the 4 x 4 serpent portrait atlas. These are the only lineages
// with no large codex painting. Keep the atlas separate from discovery data.
export const serpentIds = [
  'snake', 'auto_frog_snake', 'auto_bear_snake', 'auto_snake_tiger',
  'auto_fox_snake', 'auto_rabbit_snake', 'auto_rooster_snake', 'auto_crow_snake',
  'auto_bison_snake', 'auto_snake_wolf', 'auto_eagle_snake', 'auto_bighorn_snake',
  'auto_grasshopper_snake', 'auto_ant_snake', 'auto_dog_snake', 'auto_monkey_snake',
];

// Original card art faces both ways. Stage the pair looking into the cut.
const leftFacing = new Set([
  'bear', 'tiger', 'wolf', 'ant', 'dog', 'ant_dog', 'ant_eagle', 'ant_frog',
  'ant_grasshopper', 'ant_rooster', 'ant_tiger', 'ant_wolf', 'bear_fox',
  'bear_grasshopper', 'bear_rooster', 'bighorn_bison', 'bighorn_frog',
  'bighorn_monkey', 'bison_monkey', 'bison_rabbit', 'bison_rooster', 'bison_tiger',
  'crow_frog', 'dog_fox', 'dog_grasshopper', 'dog_rooster', 'dog_tiger',
  'eagle_grasshopper', 'fox_rabbit', 'fox_rooster', 'frog_tiger', 'grasshopper_monkey',
  'monkey_rooster', 'rabbit_rooster', 'rooster_wolf',
]);

export function portraitOf(unit) {
  if (!unit || (unit.kind !== 'chimera' && unit.stage !== 'spirit')) return null;
  const id = unit.speciesId;
  const cell = serpentIds.indexOf(id);
  if (cell >= 0) return { path: 'assets/codex/cuts/serpents.webp', cell, left: false };
  const path = codexCardPath(unit.kind === 'chimera' ? 'chimera' : 'spirit', id);
  return path ? { path, cell: -1, left: leftFacing.has(id.replace(/^auto_/, '')) } : null;
}

// Crop ratios exclude the baked-in nameplate and stars. Do not scale the
// whole card into the panel, especially when a third participant is present.
export function sourceBox(image, cell, aspect) {
  const grid = cell < 0 ? 1 : 4;
  const w = image.naturalWidth / grid, h = image.naturalHeight / grid;
  const x = cell < 0 ? 0 : (cell % 4) * w;
  const y = cell < 0 ? 0 : Math.floor(cell / 4) * h;
  const width = Math.min(w * .94, h * (cell < 0 ? .74 : .92) * aspect);
  const height = width / aspect;
  return [x + (w - width) / 2, y + h * (cell < 0 ? .4 : .5) - height / 2, width, height];
}
