// Phaser fits a 1280 × 720 scene into the available screen. Device pixel
// ratio affects sharpness, but has no effect on the size a player sees.
export function smallTouchScreen(width, height, touch) {
  return !!touch && Math.min(width / 1280, height / 720) < 0.88;
}

export function phoneLayout() {
  if (typeof window === 'undefined') return false;
  return smallTouchScreen(window.innerWidth, window.innerHeight,
    window.navigator?.maxTouchPoints || window.matchMedia?.('(pointer: coarse)').matches);
}

export function phoneButtonSize(height, requested) {
  const target = height >= 64 ? 36 : height >= 52 ? 32 : height >= 44 ? 28 : height >= 36 ? 24 : 20;
  return Math.max(requested, target);
}

// Keep each fact together if possible. Long facts continue onto a new page
// instead of squeezing the text down to fit.
export function readingPages(lines, wrap, limit = 7) {
  const pages = [];
  let page = [];
  for (const line of lines.filter(Boolean)) {
    const rows = String(line).split('\n').flatMap(wrap);
    if (page.length && page.length + rows.length > limit) {
      pages.push(page.join('\n'));
      page = [];
    }
    for (const row of rows) {
      if (page.length === limit) {
        pages.push(page.join('\n'));
        page = [];
      }
      page.push(row);
    }
  }
  if (page.length || !pages.length) pages.push(page.join('\n'));
  return pages;
}
