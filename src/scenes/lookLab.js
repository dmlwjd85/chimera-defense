// [시안 전용 — 배포 안 함] 그래픽 A급 제안을 실제 게임 위에서 보여 주는 실험판. 주소에 ?look=글자들
//  s 우리 동물 크게 · l 스테이지 빛 · h 몸 모양 그림자 · d 앞뒤 깊이 · u 화면 비우기 · c 도형 치우기
import Phaser from 'phaser';
const Q = (() => { try { return new URLSearchParams(location.search).get('look') ?? ''; } catch { return ''; } })();
export const lookOn = (k) => Q.includes(k);
const n2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** 스테이지마다 빛 하나씩: amb 주변빛(색, 채도) · at 주광이 오는 자리(게임 좌표) · c1/w1/a1 주광 색·폭·세기 · up 아래서 비추는 빛 · sh 그늘(폭, 세기, 푸르기) */
export const LIGHT = {
  'forest-1': { amb: [1.03, 1.0, .93, 1.04], at: [330, -260], c1: [1, .95, .74], w1: 3, a1: .62, c2: [.62, .80, .42], w2: 3, a2: .34, sh: [5, .30, .5], shadow: { a: 38, k: .34, col: 0x10220f, al: .42 } },
  'forest-2': { amb: [.60, .74, .98, .80], at: [515, 40], c1: [.74, .97, 1], w1: 3.2, a1: .95, c2: [.16, .46, .52], w2: 3, a2: .55, sh: [6, .34, .6], shadow: { back: 1, k: .46, col: 0x04101c, al: .55 }, lamps: [[320, 505, 92], [1037, 512, 92], [400, 562, 92], [920, 604, 92], [122, 505, 92], [1173, 560, 92]] },
  'stage-5': { amb: [.90, .97, 1.08, .92], at: [760, -120], c1: [1, 1, 1], w1: 2.6, a1: .72, c2: [.42, .78, 1], w2: 4, a2: .62, sh: [5, .26, .7], shadow: { back: 1, k: .40, col: 0x0c3357, al: .42 } },
  'stage-7': { amb: [.86, .68, .68, .96], at: [660, 120], c1: [1, .62, .26], w1: 3.2, a1: .90, c2: [1, .40, .10], w2: 4.6, a2: .78, sh: [5, .26, 0], shadow: { back: 1, k: .40, col: 0x140508, al: .58 } },
};
export function installLook(sc) {
  if (!Q) return; const art = sc.art ?? sc.stage?.art ?? sc.stage?.id, L = LIGHT[art]; window.__lab = { on: lookOn, clean: lookOn('c'), shadow: lookOn('h') };
  if (lookOn('l') && L) window.__look = (pad) => {
    const v = pad.view; if (!v?.container?.scene || v.container.scene !== sc) return null;
    const m = v.container.getWorldTransformMatrix(), x = m.tx, y = m.ty - 50, f = pad.face < 0 ? -1 : 1; let [dx, dy] = n2(L.at[0] - x, (L.at[1] - y) * 1.0);
    let c2 = L.c2, a2 = L.a2, k2 = [0, 1]; for (const [lx, ly, r] of L.lamps ?? []) { const d = Math.hypot(lx - x, (ly - m.ty) * 1.6); if (d < r * 1.9) { const [ax, ay] = n2(lx - x, (ly - y) * .8); k2 = [ax, ay]; c2 = [1, .66, .28]; a2 = .85 * (1 - d / (r * 1.9)) + .25; } }
    let amb = L.amb; if (sc.uViews && [...sc.uViews.values()].some((q) => q.rig?.view === v)) amb = [amb[0] * 1.14, amb[1] * 1.14, amb[2] * 1.12, amb[3]];      // 우리 동물은 한 단 밝게: 눈이 먼저 감
    for (const q of sc.labFlash ?? []) { const d = Math.hypot(q.x - x, q.y - y), k = q.k * Math.max(0, 1 - d / q.r); if (k > .12 && k > (a2 === 1 ? 1 : 0)) { const [ax, ay] = n2(q.x - x, q.y - y); k2 = [ax, ay]; c2 = q.c; a2 = Math.min(1, .35 + k); } }
    return { amb, k1: [dx * f, dy, L.w1, L.a1], c1: L.c1, k2: [k2[0] * f, k2[1], L.w2, a2], c2, sh: L.sh };
  };
  const pool = new Map();
  const shadowOf = (v, enemy) => {
    const view = v.rig?.view, sp = view?.sprite; if (!view?.pad || !sp?.scene) return;
    let S = pool.get(v); if (!S) { const im = sc.add.image(0, 0, sp.texture.key, 'now'); S = { im, o: sc.add.container(0, 0, [im]).setDepth(-2.6) }; pool.set(v, S); }
    const m = sp.getWorldTransformMatrix(), sx = Math.hypot(m.a, m.b), ground = v.c.y + (enemy ? 33 : 28) * v.c.scaleY, on = sp.visible && v.c.visible && !v.dying; S.o.setVisible(on); if (!on) return;
    if (S.im.texture.key !== sp.texture.key) S.im.setTexture(sp.texture.key, 'now'); S.im.setFrame('now');
    const H = L.shadow, dx = L.at[0] - v.c.x, dy = Math.max(120, ground - L.at[1]), lift = Math.max(0, ground - (m.ty)), skew = H.back ? Phaser.Math.Clamp(dx / dy, -.9, .9) * 34 : H.a;
    S.o.setPosition(v.c.x + (H.back ? -dx / dy * lift * .3 : lift * .35), ground - 2).setScale(1, H.back ? -H.k : H.k);
    S.im.setOrigin(sp.originX, sp.originY).setFlipX(sp.flipX).setScale(sx).setPosition(m.tx - v.c.x, 0).setAngle(H.back ? -skew : skew).setTintFill(H.col).setAlpha(H.al * Math.max(.25, 1 - lift / 150) * (v.c.alpha ?? 1));
  };
  const K = 1.6;
  const tick = () => {
    if (!sc.uViews) return; const fight = sc.state?.phase === 'fight';
    if (lookOn('s')) for (const v of sc.uViews.values()) if (v.rig?.view && !v._big) { v._big = 1; v.rig.view.px *= K; v.rig.view.frameName ??= null; v.ultI?.setY(v.ultI.y * 1.45); v.tag?.setY(v.tag.y * 1.5); }
    if (lookOn('h') && L) { const seen = new Set(); for (const v of sc.uViews.values()) { shadowOf(v); seen.add(v); } for (const v of sc.eViews.values()) { shadowOf(v, 1); seen.add(v); } for (const [v, S] of pool) if (!seen.has(v)) { S.o.destroy(true); pool.delete(v); } }
    if (lookOn('u')) tidy(sc, fight);
    if (lookOn('c')) {
      sc.motionFx ??= Object.values(sc).find((o) => o && o.front?.type === 'Graphics' && o.ground?.type === 'Graphics'); sc.motionFx?.front.setAlpha(0);
      for (const o of sc.children.list) if (o.type === 'ParticleEmitter' && o.texture?.key === 'fx-puff') o.setAlpha(0);
      for (const v of [...sc.uViews.values(), ...sc.eViews.values()]) { if (v.stat && !v.stat.text) v.stat.setVisible(false); for (const k of ['gBg', 'gBar', 'uBg', 'uBar']) v[k]?.setAlpha(0); if (v.barBg && !v._fr) { v._fr = 1; v.barBg.setStrokeStyle(3, 0x160d22, 1); } }
    }
    if (lookOn('c')) for (const v of [...sc.uViews.values(), ...sc.eViews.values()]) upright(v);
    if (lookOn('l')) flashes(sc);
  };
  sc.events.on('postupdate', tick); sc.events.once('shutdown', () => { sc.events.off('postupdate', tick); pool.clear(); window.__look = null; window.__lab = null; });
  if (lookOn('d')) { const k = `lab-front-${art}`; if (sc.textures.exists(k)) depth(sc, art, L); else { sc.load.image(k, `assets/temp/${k}.png`); sc.load.once('complete', () => { if (sc.sys?.isActive()) depth(sc, art, L); }); sc.load.start(); } }
}
/** 몸이 기울어도 체력 막대와 숫자는 반듯하게 */
function upright(v) {
  const r = v.c?.rotation || 0, c = Math.cos(r), n = Math.sin(r);
  for (const k of ['barBg', 'bar', 'hpT', 'tag', 'ultI']) {
    const o = v[k]; if (!o?.scene) continue; o._b ??= [o.x, o.y]; o._s ??= [o.x, o.y]; if (Math.abs(o.x - o._s[0]) > .01) o._b[0] = o.x; if (Math.abs(o.y - o._s[1]) > .01) o._b[1] = o.y;
    o._s = [o._b[0] * c + o._b[1] * n, -o._b[0] * n + o._b[1] * c]; o.setPosition(o._s[0], o._s[1]).setRotation(-r);
  }
}
/** 앞뒤 깊이: 먼 곳은 안개로 물리고, 화면 바로 앞에 어두운 풀·가지를 세우고, 가장자리를 가라앉힘 */
function depth(sc, art, L) {
  const D = { 'forest-1': { fog: 0xcfe8ff, a: .16, edge: 0x0a1a10 }, 'forest-2': { fog: 0x2f7f94, a: .26, edge: 0x020a14 }, 'stage-5': { fog: 0xdff2ff, a: .20, edge: 0x0a1c34 }, 'stage-7': { fog: 0xc24a1c, a: .20, edge: 0x120306 } }[art]; if (!D) return;
  const g = sc.add.graphics().setDepth(-12); g.fillGradientStyle(D.fog, D.fog, D.fog, D.fog, D.a, D.a, 0, 0).fillRect(0, 214, 1280, 96); g.fillGradientStyle(D.fog, D.fog, D.fog, D.fog, 0, 0, D.a, D.a).fillRect(0, 120, 1280, 94);
  const key = 'lab-vig-' + art; if (!sc.textures.exists(key)) { const t = sc.textures.createCanvas(key, 320, 180), c = t.getContext(), r = c.createRadialGradient(160, 92, 74, 160, 92, 190); const h = '#' + D.edge.toString(16).padStart(6, '0'); r.addColorStop(0, h + '00'); r.addColorStop(.62, h + '38'); r.addColorStop(1, h + 'd8'); c.fillStyle = r; c.fillRect(0, 0, 320, 180); t.refresh(); t.setFilter(Phaser.Textures.FilterMode.LINEAR); }
  sc.add.image(640, 360, key).setDisplaySize(1280, 720).setDepth(1160);
  const f = `lab-front-${art}`; if (sc.textures.exists(f)) sc.labFront = sc.add.image(0, 0, f).setOrigin(0).setDisplaySize(1280, 720).setDepth(1165);
}
/** 화면 비우기: 싸우는 동안에는 꼭 필요한 것만. 판(바탕)은 걷어 내고 위아래에 옅은 그늘만 */
function tidy(sc, fight) {
  const zero = (o) => { if (o && o.alpha !== 0) { o._a = o.alpha; o.setAlpha(0); } }, back = (o) => { if (o && o.alpha === 0 && o._a) o.setAlpha(o._a); };
  const top = sc.children.list.filter((o) => (o.depth >= 1792 && o.depth <= 1796) || (o.depth >= 1399 && o.depth <= 1402) || o.depth === 1804 || o.depth === 1805 || o.depth === 1806 || (o.depth === 1800 && o.type === 'Graphics' && o !== sc.labHud) || (o.type === 'Image' && o.depth === 1802 && o.texture.key === 'dot-icons'));
  const more = [sc.meterHud?.g, sc.hantaStage?.siege?.bars, sc.flowG, sc.flowL, sc.flowR, sc.timeBg, sc.timeBar, sc.timeText, sc.flowTitle, sc.pressureHint, sc.manaBar, sc.manaText, ...(sc.relicStrip ?? [])];
  const btn = (x) => sc.children.list.filter((o) => { if (o.depth < 1800 || o.type === 'Graphics' || !o.getBounds) return false; const b = o.getBounds(); return b.centerY > 610 && b.width < 120 && Math.abs(b.centerX - x) < 10; });
  for (const o of [...top, ...more, ...btn(432), ...btn(496)]) fight ? zero(o) : back(o);
  sc.labHud ??= sc.add.graphics().setDepth(1800); sc.labTime ??= sc.add.text(640, 47, '', { fontFamily: sc.hudEnc?.style.fontFamily, fontSize: '17px', color: '#ffffff', fontStyle: 'bold', stroke: '#1a1024', strokeThickness: 5 }).setOrigin(.5, 0).setDepth(1803);
  const g = sc.labHud.clear().setVisible(fight); sc.labTime.setVisible(fight); if (!fight) return;
  g.fillGradientStyle(0x0a0716, 0x0a0716, 0x0a0716, 0x0a0716, .78, .78, 0, 0).fillRect(0, 0, 1280, 84).fillGradientStyle(0x0a0716, 0x0a0716, 0x0a0716, 0x0a0716, 0, 0, .86, .86).fillRect(0, 588, 1280, 132);
  if (sc.state?.hanta) { sc.labTime.setText((sc.timeText?.text ?? '').replace(/[^\d:]/g, '')).setPosition(640, 18); return; }   // 성문·차원문 체력은 제자리 막대로 보이므로 위쪽 막대는 뺌
  const u = +(/(\d+)%/.exec(sc.flowL?.text ?? '')?.[1] ?? 50) / 100, x = 448, y = 26, w = 384, h = 14, m = Math.round(w * u / 2) * 2;
  g.fillStyle(0x160d22, 1).fillRect(x - 4, y - 2, w + 8, h + 4).fillRect(x - 2, y - 4, w + 4, h + 8).fillStyle(0xe0a63a, 1).fillRect(x - 2, y - 2, w + 4, 2).fillRect(x - 2, y + h, w + 4, 2);
  g.fillStyle(0xf2b932, 1).fillRect(x, y, m, h).fillStyle(0xffe27a, 1).fillRect(x, y, m, 4).fillStyle(0xb97a1e, 1).fillRect(x, y + h - 4, m, 4);
  g.fillStyle(0x8d57ee, 1).fillRect(x + m, y, w - m, h).fillStyle(0xc39bff, 1).fillRect(x + m, y, w - m, 4).fillStyle(0x5a30a8, 1).fillRect(x + m, y + h - 4, w - m, 4).fillStyle(0xffffff, 1).fillRect(x + m - 2, y - 4, 4, h + 8);
  sc.labTime.setText((sc.timeText?.text ?? '').replace(/[^\d:]/g, ''));
  const mk = Math.max(0, Math.min(1, (+(/(\d+)\//.exec(sc.manaText?.text ?? '')?.[1] ?? 0)) / 100)); g.fillStyle(0x160d22, 1).fillRect(1100, 690, 150, 10).fillStyle(0x4ea2ff, 1).fillRect(1102, 692, Math.round(146 * mk), 6);
}

/** 맞는 순간의 빛: 이펙트가 터진 자리에서 둘레 바닥과 동물까지 잠깐 밝힘 */
function flashes(sc) {
  if (!sc._fl) {
    sc._fl = []; sc.labFlash = sc._fl; const key = 'lab-glow'; if (!sc.textures.exists(key)) { const t = sc.textures.createCanvas(key, 128, 128), c = t.getContext(), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffffffff'); g.addColorStop(.35, '#ffffff70'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); t.refresh(); t.setFilter(Phaser.Textures.FilterMode.LINEAR); }
    const add = (x, y, col, p = 1) => { if (sc._fl.length > 4 || !Number.isFinite(x)) return; const o = sc.add.image(x, y + 30, key).setBlendMode('ADD').setDepth(-2.4).setTint(col).setDisplaySize(420 * p, 190 * p); const hx = Phaser.Display.Color.IntegerToColor(col); sc._fl.push({ x, y, r: 260 * p, k: 1, t: 0, d: .34, c: [Math.max(.5, hx.redGL), Math.max(.5, hx.greenGL), Math.max(.45, hx.blueGL)], o }); };
    const F = sc.fx, im = F.impact?.bind(F); if (im) F.impact = (x, y, col, p, ...a) => { add(x, y, col ?? 0xffe0a0, Math.min(1.4, .8 + .35 * (p ?? 1))); return im(x, y, col, p, ...a); };
    const bf = F.pfx?.bind(F); if (bf) F.pfx = (k, x, y, ...a) => { if (/crit|blunt|hit/.test(String(k))) add(x, y, 0xffd9a0, .8); return bf(k, x, y, ...a); };
  }
  const dt = Math.min(.05, (sc.realDt ?? .016)); for (const q of sc._fl) { q.t += dt; q.k = Math.max(0, 1 - q.t / q.d); q.o.setAlpha(q.k * .62); }
  for (let i = sc._fl.length - 1; i >= 0; i--) if (sc._fl[i].k <= 0) { sc._fl[i].o.destroy(); sc._fl.splice(i, 1); }
  // 빛이 있는 동안은 동물을 다시 칠함
  const hot = sc._fl.length > 0; if (hot || sc._hot) for (const v of [...sc.uViews.values(), ...sc.eViews.values()]) { const p = v.rig?.view?.pad; if (p?.k >= 0) p.e.wait.add(p); } sc._hot = hot;
}
