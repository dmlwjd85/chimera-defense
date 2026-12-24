// 첫 화면·승리 화면·전투 준비 화면에 꾸민 것을 세우는 곳(2026-12-24 꾸미기 방): 날씨·축하 연출, 받침대 위의 내 영물, 진형 깔개.
import { SPRITES, airAt, cheerAt } from '../logic/showFx.js';
import { standArt } from '../logic/standArt.js';
import { matArt } from '../logic/matArt.js';
import { worn, standAnimal } from '../logic/cosmetics.js';
import { unitRig, queueMotionSheets, dropMotionSheets } from './rigs.js';
import { dressRig } from './skinSheets.js';

const ADD = 1;   // Phaser.BlendModes.ADD
function canvasTexture(scene, key, w, h, paint) {
  if (scene.textures.exists(key)) return key;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  paint(cv.getContext('2d')); scene.textures.addCanvas(key, cv); return key;
}
const near = (scene, key) => { scene.textures.get(key).setFilter?.(1); return key; };   // 도트는 번지지 않게(NEAREST)
const bitmap = (scene, key, art) => near(scene, canvasTexture(scene, key, art.w, art.h, (g) => { const im = g.createImageData(art.w, art.h); im.data.set(art.data); g.putImageData(im, 0, 0); }));
function sprite(scene, name) {
  const a = SPRITES[name]; if (!a) return null;
  const w = Math.max(...a.rows.map((r) => r.length));
  return near(scene, canvasTexture(scene, 'show-' + name, w, a.rows.length, (g) => a.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (a.pal[r[x]]) { g.fillStyle = a.pal[r[x]]; g.fillRect(x, y, 1, 1); } })));
}
const haloKey = (scene) => canvasTexture(scene, 'show-halo', 128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,0.69)'); q.addColorStop(0.35, 'rgba(255,255,255,0.31)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const bandKey = (scene) => canvasTexture(scene, 'show-band', 2, 128, (g) => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.82, 'rgba(255,255,255,0.82)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 2, 128); });

/** 연출 한 겹. ops(시간) → 그릴 것 목록(logic/showFx.js). 상점에서는 작은 칸에 줄여서(scale) 보여 준다 */
export class ShowLayer {
  constructor(scene, ops, { x = 0, y = 0, scale = 1, depth = 2 } = {}) {
    this.scene = scene; this.ops = ops; this.t = 0; this.pools = { glow: [], img: [] };
    this.glow = scene.add.container(0, 0); this.soft = scene.add.graphics().setBlendMode(ADD); this.solid = scene.add.graphics(); this.pics = scene.add.container(0, 0);
    this.box = scene.add.container(x, y, [this.glow, this.soft, this.solid, this.pics]).setScale(scale).setDepth(depth);
    haloKey(scene); bandKey(scene);
    this.tick = (_, dt) => { this.t += Math.min(0.1, dt / 1000); this.draw(); };
    scene.events.on('update', this.tick); scene.events.once('shutdown', () => this.destroy());
    this.draw();
  }
  take(pool, parent, i, key) { let o = this.pools[pool][i]; if (!o) { o = this.scene.add.image(0, 0, key); parent.add(o); this.pools[pool][i] = o; } if (o.texture.key !== key) o.setTexture(key); return o.setVisible(true); }
  draw() {
    if (this.dead) return;
    const { soft, solid } = this; let gi = 0, pi = 0; soft.clear(); solid.clear();
    for (const o of this.ops(this.t)) {
      if (o[0] === 'box') { (o[7] ? soft : solid).fillStyle(o[5], Math.max(0, Math.min(1, o[6]))).fillRect(o[1], o[2], o[3], o[4]); continue; }
      if (o[0] === 'halo') { this.take('glow', this.glow, gi++, 'show-halo').setBlendMode(ADD).setPosition(o[1], o[2]).setDisplaySize(o[3] * 2, o[3] * 2).setTint(o[4]).setAlpha(o[5]).setOrigin(0.5); continue; }
      if (o[0] === 'band') { this.take('glow', this.glow, gi++, 'show-band').setBlendMode(ADD).setOrigin(0, 0).setPosition(o[1], o[3]).setDisplaySize(o[2], Math.max(1, o[4] - o[3])).setTint(o[5]).setAlpha(Math.min(1, o[6])); continue; }
      const key = sprite(this.scene, o[1]); if (!key) continue;
      this.take('img', this.pics, pi++, key).setPosition(o[2], o[3]).setScale(o[4]).setAlpha(Math.max(0, Math.min(1, o[5]))).setBlendMode(o[6] ? ADD : 0).setFlipX(!!o[7]);
    }
    for (let i = gi; i < this.pools.glow.length; i++) this.pools.glow[i].setVisible(false);
    for (let i = pi; i < this.pools.img.length; i++) this.pools.img[i].setVisible(false);
  }
  destroy() { if (this.dead) return; this.dead = true; this.scene.events.off('update', this.tick); this.box.destroy(true); }
}
export const airLayer = (scene, key, opts) => new ShowLayer(scene, (t) => airAt(key, t), opts);
export const cheerLayer = (scene, key, opts) => new ShowLayer(scene, (t) => cheerAt(key, t), opts);

/** 화면 preload에서: 받침대를 샀으면 세울 영물의 동작 시트를 불러옴(화면이 닫히면 내림) */
export function queueStand(scene, animal = null) {
  const save = scene.registry.get('save');
  if (!animal && !worn(save, 'stand')) return;
  queueMotionSheets(scene, [(animal ?? standAnimal(save)) + '_spirit'], false);
  if (!scene.__standHook) { scene.__standHook = true; scene.events.once('shutdown', () => { scene.__standHook = false; dropMotionSheets(scene); }); }
}

/** 받침대 + 그 위의 영물. (x, y) = 받침대 바닥 가운데, px = 도트 한 칸. 돌려줌 { play(동작), destroy } */
export function placeStand(scene, x, y, { stand = worn(scene.registry.get('save'), 'stand'), animal = null, unit = null, skin, px = 2, depth = 2, motion = 'idle', tap = true } = {}) {
  const save = scene.registry.get('save'), box = scene.add.container(x, y).setDepth(depth);
  const art = stand && standArt(stand.key), top = art ? (art.foot + 1 - art.top - 3) * px : 0;
  if (art) box.add(scene.add.image(0, 0, bitmap(scene, 'show-stand-' + stand.key, art)).setOrigin(0.5, 1).setScale(px));
  const u = unit ?? { kind: 'base', speciesId: animal ?? standAnimal(save), stage: 'spirit', uid: -7, stats: {} }, sub = scene.add.container(0, -top); box.add(sub);
  const rig = unitRig(scene, u, sub, 0.22);
  if (rig?.dot) { rig.view.bare = true; rig.view.px = px / (rig.inst.stageDef.scale ?? 1); dressRig(scene, rig, u, { ...(skin === undefined ? {} : { skin }), fx: 7 }); }
  else if (!rig && !art) { box.destroy(); return null; }
  const play = (name, loop = false) => { const r = rig?.inst; if (r?.anims?.[name]) r.play(name, { loop }); };
  if (motion !== 'idle') play(motion, true);
  const tick = (_, dt) => rig?.view.update(Math.min(0.1, dt / 1000));
  scene.events.on('update', tick);
  if (tap && rig) { const z = scene.add.zone(0, -top - 40 * px, 90 * px, 90 * px).setInteractive({ useHandCursor: true }); let n = 0; z.on('pointerdown', () => play(['victory', 'attack', 'skill'][n++ % 3])); box.add(z); }
  let dead = false; const destroy = () => { if (dead) return; dead = true; scene.events.off('update', tick); rig?.view.destroy?.(); box.destroy(true); };
  scene.events.once('shutdown', destroy);
  return { box, rig, play, destroy };
}

/** 첫 화면·승리 화면에 산 날씨를 드리움. 산 것이 없으면 false(원래 불티를 그대로 씀) */
export function hangAir(scene, depth = 3) { const a = worn(scene.registry.get('save'), 'air'); if (a) airLayer(scene, a.key, { depth }); return !!a; }

/** 정비 화면의 진형 깔개 그림(산 전투 준비 꾸미기가 있을 때만). poly = 네 모서리 */
export function campMat(scene, poly, item = worn(scene.registry.get('save'), 'camp')) {
  const key = item && `show-mat-${item.mat}-${Math.round(poly[0][0])}-${Math.round(poly[2][1])}`; if (!key) return null;
  const at = (scene.__matAt ??= {});
  if (!scene.textures.exists(key) || !at[key]) { const m = matArt(item.mat, poly); if (!m) return null; bitmap(scene, key, m); at[key] = [m.x, m.y, m.px]; }
  const [x, y, px] = at[key];
  return scene.add.image(x, y, key).setOrigin(0, 0).setScale(px).setTint(0xdcdce6);   // 위에 선 동물·글자가 잘 보이게 조금 가라앉힘
}

const rgba = (c, a) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
/** 연출 한순간을 작은 그림으로(상점 카드). 움직이는 것 여덟을 한꺼번에 돌리지 않으려고 */
export function snapshot(scene, key, ops, [vx, vy, vw] = [0, 0, 1280], w = 296, h = 256) {
  for (const o of ops) if (o[0] === 'img') sprite(scene, o[1]);
  return canvasTexture(scene, key, w, h, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1a1440'); sky.addColorStop(0.7, '#3a2a63'); sky.addColorStop(1, '#5a3f6e'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.scale(w / vw, w / vw); g.translate(-vx, -vy); g.imageSmoothingEnabled = false;
    for (const o of ops) {
      const add = o[0] === 'img' ? o[6] : o[0] === 'box' ? o[7] : true; g.globalCompositeOperation = add ? 'lighter' : 'source-over';
      if (o[0] === 'box') { g.globalAlpha = Math.max(0, Math.min(1, o[6])); g.fillStyle = rgba(o[5], 1); g.fillRect(o[1], o[2], o[3], o[4]); }
      else if (o[0] === 'halo') { g.globalAlpha = Math.min(1, o[5]); const q = g.createRadialGradient(o[1], o[2], 0, o[1], o[2], o[3]); q.addColorStop(0, rgba(o[4], 0.69)); q.addColorStop(0.35, rgba(o[4], 0.31)); q.addColorStop(1, rgba(o[4], 0)); g.fillStyle = q; g.fillRect(o[1] - o[3], o[2] - o[3], o[3] * 2, o[3] * 2); }
      else if (o[0] === 'band') { g.globalAlpha = Math.min(1, o[6]); const q = g.createLinearGradient(0, o[3], 0, o[4]); q.addColorStop(0, rgba(o[5], 0)); q.addColorStop(0.82, rgba(o[5], 0.82)); q.addColorStop(1, rgba(o[5], 0)); g.fillStyle = q; g.fillRect(o[1], o[3], o[2], o[4] - o[3]); }
      else { const im = scene.textures.get('show-' + o[1]).getSourceImage(); g.globalAlpha = Math.max(0, Math.min(1, o[5])); g.save(); g.translate(o[2], o[3]); if (o[7]) g.scale(-1, 1); g.drawImage(im, -im.width * o[4] / 2, -im.height * o[4] / 2, im.width * o[4], im.height * o[4]); g.restore(); }
    }
  });
}
/** 받침대·깔개 그림 이름(상점 카드) */
export const standKey = (scene, key) => bitmap(scene, 'show-stand-' + key, standArt(key));
export const matKey = (scene, mat) => { const k = 'show-matcard-' + mat; return scene.textures.exists(k) ? k : bitmap(scene, k, matArt(mat, [[40, 0], [500, 0], [540, 230], [0, 230]])); };
