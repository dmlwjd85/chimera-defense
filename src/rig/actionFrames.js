// Each cell is drawn facing right. Row order is shared by the atlas builder and battle renderer.
export const FX_FILE = 'assets/fx/action-strips.png';
export const CELL_W = 96,
  CELL_H = 80,
  CELLS = 9;
export const strips = [
  'slash',
  'claw',
  'bite',
  'rush',
  'quake',
  'flare',
  'ward',
  'counter',
  'mend',
  'dust',
  'venom',
  'moon',
  'bolt',
];
export function cell(kind, p) {
  const row = strips.indexOf(kind);
  if (row < 0) throw Error('unknown strike ' + kind);
  return row * CELLS + Math.min(CELLS - 1, Math.max(0, Math.floor(p * CELLS)));
}
export function strokeKind(move, enemy = false, actor = '') {
  if (enemy) return ['slam', 'push', 'horn'].includes(move) ? 'quake' : 'venom';
  if (move === 'shot') return ['fox', 'rooster'].includes(actor) ? 'flare' : 'moon';
  return (
    {
      claw: 'claw',
      bite: 'bite',
      grab: 'bite',
      push: 'rush',
      horn: 'rush',
      slam: 'quake',
      dive: 'claw',
      peck: 'rush',
      kick: 'moon',
    }[move] ?? 'slash'
  );
}
