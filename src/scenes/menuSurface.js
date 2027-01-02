// 메뉴 배경만 캔버스로 찍어 크기·상태별로 재사용한다. 동물, 장비, 지도 도트는 기존 그림을 쓴다.
const colors = {
  primary:   ['#fff19a', '#ffbd43', '#fff4bd', '#ac5d18'],
  jade:      ['#176967', '#0e464e', '#71d8c3', '#0b2837'],
  secondary: ['#304460', '#1c2a43', '#8197b1', '#0c1628'],
  plum:      ['#56497c', '#362f5c', '#baa0ec', '#1e1f3c'],
  danger:    ['#a53c4c', '#78283b', '#ff97a0', '#44192a'],
  tab:       ['#212e48', '#162136', '#617693', '#0a1424'],
  ghost:     ['#202e43', '#111b2b', '#516980', '#0a1323'],
  off:       ['#27354b', '#1b2537', '#43526a', '#10192a'],
  dock:      ['#25374f', '#18263c', '#516681', '#0e1627'],
};
const color = n => '#' + n.toString(16).padStart(6, '0');
function gradient(c, h, top, bottom) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}
function box(c, w, h, radius, fill, line, weight = 1.5) {
  const r = Math.min(radius, w / 2, h / 2);
  c.beginPath();
  c.moveTo(r, 0);
  c.arcTo(w, 0, w, h, r);
  c.arcTo(w, h, 0, h, r);
  c.arcTo(0, h, 0, 0, r);
  c.arcTo(0, 0, w, 0, r);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (line) { c.strokeStyle = line; c.lineWidth = weight; c.stroke(); }
}
function keycap(c, w, h, { v, s }) {
  const [a, b, edge, shadow] = colors[v] ?? colors.secondary;
  const down = s === 'down', hot = s === 'hover', gold = v === 'primary';
  const r = Math.min(16, h * .24), lift = h > 52 ? 4 : 3;
  c.translate(1, 1);
  w -= 2; h -= 2;
  box(c, w, h, r, shadow, '#091323', 2);
  if (down) c.translate(0, lift - 1);
  h -= lift;
  box(c, w, h, r, gradient(c, h, down ? b : a, down ? a : b), hot ? '#fff0bf' : edge, gold ? 2.4 : 1.5);
  c.clip();
  if (hot || down) {
    c.fillStyle = hot ? 'rgba(255,255,255,.11)' : 'rgba(0,0,0,.1)';
    c.fillRect(0, 0, w, h);
  }
  if (gold && h > 48) {
    c.fillStyle = 'rgba(255,255,255,.14)';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .35, 0); c.lineTo(w * .18, h); c.lineTo(0, h); c.fill();
    c.translate(4, 4);
    box(c, w - 8, h - 8, r - 3, 'transparent', '#fff3a0', 1.5);
  }
}
function plate(c, w, h, o) {
  const r = o.thin ? 12 : 21;
  c.translate(1.5, 1.5);
  c.globalAlpha = o.alpha ?? 1;
  const bg = o.dark ? ['#18273f', '#0c1426'] : ['#20324b', '#111b31'];
  const rim = o.accent != null ? color(o.accent) : gradient(c, h, '#dec694', '#596983');
  box(c, w - 3, h - 3, r, gradient(c, h, ...bg), rim, o.thin ? 1.5 : 2);
  if (!o.thin && w > 320) {
    const tint = c.createLinearGradient(0, 0, w, 0);
    tint.addColorStop(0, 'transparent'); tint.addColorStop(.5, '#ffe09a'); tint.addColorStop(1, 'transparent');
    c.fillStyle = tint; c.fillRect(24, -1, w - 48, 3);
  }
}
export function menuTexture(scene, key, kind, w, h, o, pad) {
  // 작은 단추는 곡선을 부드럽게, 큰 판은 메모리 사용을 제한한다.
  const scale = w * h < 42000 ? 2 : 1;
  const W = Math.max(8, w + pad * 2), H = Math.max(8, h + pad * 2);
  const t = scene.textures.createCanvas(key, Math.ceil(W * scale), Math.ceil(H * scale));
  const c = t.context;
  c.save();
  c.scale(t.canvas.width / W, t.canvas.height / H);
  c.translate(pad, pad);
  if (kind === 'btn') keycap(c, w, h, o);
  else if (kind === 'panel') plate(c, w, h, o);
  else {
    const rim = o.sel ? '#ffda74' : o.rim != null ? color(o.rim) : '#536c8b';
    c.translate(2, 2);
    const bg = o.sel ? '#374353' : o.hover ? '#304766' : !o.on || o.sunk ? '#101c31' : '#223550';
    box(c, w - 4, h - 4, 12, bg, rim, o.sel ? 3 : 1.4);
  }
  c.restore();
  t.refresh();
  return t;
}
