// Still paintings are used only for the opening beat. The combat rigs carry
// the entire charge, attack and recovery, even when a painting is unavailable.
import { portraitOf, sourceBox } from './portraitArt.js';
import { signature } from './combatStyle.js';
import { ease, edge, warm } from './stormInk.js';

const top = 124, height = 485;
const color = n => '#' + n.toString(16).padStart(6, '0');
let serial = 0;

export class PortraitBank {
  constructor() { this.images = new Map(); }

  prepare(units) {
    const paths = new Set(units.map(u => portraitOf(u)?.path).filter(Boolean));
    // Scene local, only the current field. One image for all snake hybrids.
    for (const key of this.images.keys()) if (!paths.has(key)) this.images.delete(key);
    for (const path of paths) {
      if (this.images.has(path)) continue;
      const image = new Image();
      image.decoding = 'async';
      image.src = path;
      this.images.set(path, image);
      image.decode?.().catch(() => {}); // A missed request leaves the dot opener intact.
    }
  }

  get(unit) {
    const spec = portraitOf(unit);
    const image = this.images.get(spec?.path);
    if (!image?.complete || !image.naturalWidth) return null;
    return { ...spec, image, ink: signature(unit).ink };
  }
}

function panel(ctx, art, i, stops, slant) {
  const x = stops[i], right = stops[i+1];
  const l = x ? slant : 0, r = right < 1280 ? slant : 0;
  const width = right + r - x + l;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x+l, 0);
  ctx.lineTo(right+r, 0);
  ctx.lineTo(right-r, height);
  ctx.lineTo(x-l, height);
  ctx.closePath();
  ctx.clip();
  ctx.translate(x-l, 0);
  // Compose around the middle of the slanted strip, not its bounding box.
  // Leave room for the serpent tails, horns and wings near the upper edge.
  const trio = stops.length === 4;
  const bias = trio && i ? (art.cell >= 0 ? 32 : 8) : 0;
  const center = l + (right - x) / 2 + bias;
  const frame = Math.min(art.cell < 0 ? 641 : 542, (right-x)*1.12);
  const h = trio ? height * .86 : height;
  const box = sourceBox(art.image, art.cell, frame / h);
  const navy = '#0a1124';
  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(center, (height-h)/2);
  if (art.left !== (i > 0)) ctx.scale(-1, 1);
  ctx.drawImage(art.image, ...box, -frame/2, 0, frame, h);
  ctx.restore();
  const blend = ctx.createLinearGradient(center-frame/2, 0, center+frame/2, 0);
  blend.addColorStop(.005, navy);
  blend.addColorStop(.105, '#0a112400');
  blend.addColorStop(.895, '#0a112400');
  blend.addColorStop(.995, navy);
  ctx.fillStyle = blend;
  ctx.fillRect(0, 0, width, height);
  if (trio) {
    const fade = ctx.createLinearGradient(0, 0, 0, height);
    fade.addColorStop(.075, navy);
    fade.addColorStop(.17, '#0a112400');
    fade.addColorStop(.83, '#0a112400');
    fade.addColorStop(.925, navy);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
  }
  // Gold dust echoes the gilded outer arc of the source painting.
  for (let j=0; j<74; j++) {
    const dx = (j%2 ? 1 : -1) * (frame * .42 + (j*137)%168);
    const y = (j*237 + j*j*7) % height;
    ctx.fillStyle = j%4 ? '#ffdd8a87' : '#fff0b8';
    ctx.fillRect(center + dx, y, j%3+1, j%3+1);
  }
  // Keep both faces clear. Only the edges pick up the cast's element.
  const ink = color(art.ink);
  const rim = ctx.createLinearGradient(0, 0, width, height * .25);
  rim.addColorStop(0, ink + '59');
  rim.addColorStop(.36, ink + '00');
  rim.addColorStop(.69, ink + '00');
  rim.addColorStop(1, ink + '52');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, '#05091a65');
  shade.addColorStop(.14, '#05091a00');
  shade.addColorStop(.71, '#05091a00');
  shade.addColorStop(1, '#05091aad');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// Bake the clipped illustration once, not once per frame. A single canvas
// texture works identically in Android WebGL and the fallback Canvas renderer.
export function opening(sc, root, bank, hero, mates, ink) {
  const cast = [hero, ...mates.map(m => m.unit)].map(u => bank.get(u));
  if (!cast[0]) return null;
  const arts = cast.filter(Boolean);
  const slant = arts.length === 3 ? 41 : 83;
  const stops = arts.length === 1 ? [0, 1280] : arts.length === 2 ? [0, 640, 1280] : [0, 435, 858, 1280];
  const key = 'cut-art-' + (++serial);
  const texture = sc.textures.createCanvas(key, 1280, height);
  if (!texture) return null;
  root.once('destroy', () => {
    if (sc.textures?.exists(key)) sc.textures.remove(key);
  });
  try {
    const ctx = texture.getContext();
    ctx.imageSmoothingQuality = 'high';
    arts.forEach((art, i) => panel(ctx, art, i, stops, slant));
    texture.refresh();
    const layer = sc.add.image(0, top, key).setOrigin(0);
    root.addAt(layer, root.getIndex(ink));
    return { layer, stops, arts, slant };
  } catch (error) {
    console.warn('portrait fallback', error);
    return null;
  }
}

export function reveal(view, g, p) {
  const { layer, stops, arts, slant } = view;
  if (p >= 1) { layer.setVisible(false); return; }
  const enter = ease(p / .16), leave = ease((p - .76) / .24);
  const a = 1 - leave;
  const x = -95 * (1 - enter) + leave * 128;
  layer.setVisible(true).setPosition(x, top).setAlpha(enter * a);
  const seams = stops.slice(1).filter(m => m < 1280);
  for (const [i, mid] of seams.entries()) {
    const col = arts[i].ink, other = arts[i+1]?.ink ?? warm;
    const u = mid + slant + x, v = mid - slant + x;
    edge(g, u-5, top, v-5, top+height, col, 9, a);
    edge(g, u+5, top, v+5, top+height, other, 6, a);
    edge(g, u, top, v, top+height, warm, 3, a);
    const k = (p * 1.44 + i*.32) % 1;
    const cx = u - 2 * slant * k, cy = top + height * k;
    const flare = Math.sin(k*Math.PI) * a;
    g.fillStyle(0xfffbdf, flare).fillTriangle(cx-91,cy+6,cx,cy-6,cx+91,cy-6)
      .fillTriangle(cx-4,cy,cx+4,cy,cx-21,cy+64);
    for (let j=0; j<17; j++) {
      const y = top + ((j*127+p*610) % height);
      const X = u - 2*slant*(y-top)/height + Math.sin(j*19+p*4) * (12+j*3);
      g.fillStyle(j%2 ? col : warm, .9*a).fillRect(X,y,3,j%4+2);
    }
  }
  // Fast diagonal wipe into the animated attack.
  for (let i=0; i<22; i++) {
    const left = i%2 === 0;
    const start = left ? 0 : 1280, y = top + (i*171)%height;
    const end = start + (left ? 1 : -1) * (32+170*(i*.631%1)+leave*475);
    g.lineStyle(1+i%3, i%3 ? warm : arts[0].ink, (.22+.52*leave)*a)
      .lineBetween(start, y, end, y-19);
  }
  if (leave > 0) {
    const cut = 1670*leave-150;
    edge(g,cut+177,top,cut-89,top+height,warm,27,Math.sin(leave*Math.PI));
  }
}
