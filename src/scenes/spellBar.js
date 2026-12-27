// The boss HP strip ends above the left edge of this grid. Keep mana in the
// original header, and use the empty space beside the speed control below it.
export function spellGrid(count, phone) {
  const rows = count > 4 ? 2 : 1;
  const columns = phone ? Math.min(4, Math.max(1, count)) : 4;
  const left = phone && count > 1 ? 798 : 946;
  const gap = 8;
  const w = (1258 - left - (columns - 1) * gap) / columns;
  const h = rows === 1 ? 70 : phone ? 38 : 34;
  return { rows, slots: Array.from({length:count}, (_, i) => ({
    x: left + w / 2 + (i % columns) * (w + gap),
    y: (phone && rows === 2 ? 636 : 640) + h / 2 + Math.floor(i / columns) * (h + 4),
    w, h,
  })) };
}

const shortName = {
  meteor:'별똥별', chain:'벼락', wall:'가시', drum:'응원',
  guard:'수호', hourglass:'감속', snare:'덫', gust:'바람',
};

export function spellLabel(b, phone, mp, cd) {
  const cool = cd > .05;
  if (!phone) return b.def.icon + (b.rows === 2 ? ' ' : '\n') + (cool ? '⏳'+Math.ceil(cd) : mp);
  const name = b.w >= 180 ? b.def.name : shortName[b.id] ?? b.def.icon;
  const sep = b.rows === 1 && b.w < 180 ? '\n' : ' ';
  return name + sep + (cool ? Math.ceil(cd)+'초' : (b.w >= 180 ? '⚡' : '')+mp);
}
