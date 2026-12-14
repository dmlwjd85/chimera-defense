// Short-lived vector strokes. A single Graphics buffer per layer, no per-hit textures.
export const clamp = n => Math.max(0, Math.min(1, n));
export const ease = t => { const p = clamp(t); return p * p * (3 - 2 * p); };
export const mix = (a, b, p) => a + (b - a) * p;
export const warm = 0xffefbd;
export function edge(g, x, y, X, Y, col, w, a) {
  if (!(a > 0)) return;
  g.lineStyle(w + 5, col, .19 * a).lineBetween(x, y, X, Y);
  g.lineStyle(w, col, .92 * a).lineBetween(x, y, X, Y);
  if (w >= 4) g.lineStyle(w * .32, 0xffffff, .86 * a).lineBetween(x, y, X, Y);
}
export function slash(g, x, y, angle, len, ink, p, count = 3) {
  const dx = Math.cos(angle), dy = Math.sin(angle), a = 1 - ease((p - .18) / .82);
  const span = len * (.55 + .45 * ease(p * 5));
  for (let j = 0; j < count; j++) {
    const k = j ? (j & 1 ? 1 : -1) * span * .113 : 0;
    const u = x - k * dy, v = y + k * dx, r = span * (j ? .72 : 1);
    const b = j ? span * .045 : span * .09;
    g.fillStyle(ink, a * .8).fillTriangle(u - r * dx, v - r * dy, u + r * dx, v + r * dy, u - b * dy, v + b * dx);
    edge(g, u - r * dx, v - r * dy, u + r * dx, v + r * dy, j ? ink : warm, j ? 2 : 3, a);
  }
}
export function sparks(g, x, y, col, p, r, n = 12) {
  const a = (1 - p) ** 2;
  for (let i = 0; i < n; i++) {
    const k = 2.4 * i, d = r * (.44 + (i * .61 % .58));
    const dx = Math.cos(k) * d, dy = Math.sin(k) * d, h = 1 - a;
    const X = x + dx * h, Y = y + dy * h + .45 * p * p * r;
    g.lineStyle(i % 3 + 1, i % 3 ? col : warm, a).lineBetween(X, Y, X + dx * .21 * a, Y + dy * .21 * a);
  }
}
export function shield(g, x, y, r, ink, a) {
  const pts = [[0,-1], [.76,-.69], [.65,.31], [0,1], [-.65,.31], [-.76,-.69]].map(([i,j]) => ({x:x+i*r,y:y+j*r}));
  g.fillStyle(ink,.23*a).fillPoints(pts,true);
  g.lineStyle(5,ink,.9*a).strokePoints(pts,true);
  g.lineStyle(1.6,0xffffff,a).strokePoints(pts,true);
  edge(g,x-r*.28,y,x,y+r*.24,ink,4,a);
  edge(g,x,y+r*.24,x+r*.36,y-r*.32,ink,4,a);
}
export function bolt(g, x, y, X, Y, ink, a, phase) {
  let u=x, v=y;
  for (let i=1;i<=13;i++) {
    const p=i/13, b=Math.sin(i*52+phase)*Math.sin(p*Math.PI)*28;
    const dx=mix(x,X,p)+b, dy=mix(y,Y,p);
    edge(g,u,v,dx,dy,ink,5,a);
    if (i%4===0) g.lineStyle(2,ink,.7*a).lineBetween(u,v,dx+2*b,dy+32);
    u=dx;v=dy;
  }
}

// Tapered crescent, with a fine edge on the leading side of the stroke.
export function crescent(g,x,y,dir,high,r,ink,p) {
  const a = 1-ease((p-.26)/.74), start = -.96+1.5*ease((p-.32)/.68);
  const end = .02+1.28*ease(p/.39), sy = high ? -1 : 1;
  let X,Y;
  for(let i=0;i<=18;i++){
    const k=i/18, t=mix(start,end,k);
    const u=x+dir*r*(Math.cos(t)-.78), v=y+sy*r*.88*Math.sin(t);
    if(i){
      const w=Math.sin(Math.PI*(k-.027));
      g.lineStyle(2+22*w,ink,.19*a).lineBetween(X,Y,u,v);
      g.lineStyle(1+11*w,ink,a).lineBetween(X,Y,u,v);
      g.lineStyle(1+4*w,0xfffcec,a).lineBetween(X,Y,u,v);
      g.lineStyle(1.6,warm,.87*a).lineBetween(X+dir*14,Y,u+dir*14,v);
    }
    X=u;Y=v;
  }
}
