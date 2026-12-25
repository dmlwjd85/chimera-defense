// 우람멧돼지(1스테이지 보스) 공격 이펙트(2026-12-25 "공격 이펙트와 스타일도 다양하게, 단일 공격과 범위공격이 다양하게").
// 그림: tools/dotpaint/boar/fx.py → public/assets/fx/boar/*.png (가로로 늘어선 장, 오른쪽을 보는 그림). 판정·피해는 규칙(gauntlet.js)이 정하고 여기서는 장면만.
import Phaser from 'phaser';
import { sfx } from './sfx.js';

// 이름: [칸 너비, 높이, 장 수, 한 장 ms]
export const BOAR_FX = { gore: [116, 148, 7, 42], rip: [150, 90, 6, 40], sweep: [208, 124, 7, 44], bite: [96, 96, 6, 46], shock: [236, 108, 9, 52], spike: [108, 120, 10, 70], thorn: [104, 128, 11, 95], roar: [120, 136, 7, 55], dust: [112, 72, 8, 60] };
const DOT = 2;   // 이펙트 그림 1칸 = 화면 2px(보스 그림 한 칸과 비슷한 굵기)
export function queueBoarFx(scene) {
  for (const [k, [w, h]] of Object.entries(BOAR_FX)) if (!scene.textures.exists('boar-' + k)) scene.load.spritesheet('boar-' + k, `assets/fx/boar/${k}.png`, { frameWidth: w, frameHeight: h });
}
/** 이펙트 하나: 장을 차례로 넘기고 스스로 사라짐. dir -1 = 왼쪽을 봄 */
export function boarSprite(scene, k, x, y, { dir = 1, s = 1, depth = 1300, oy = 0.5, ox = 0.5, delay = 0, up = 1, angle = 0, pace = 1, alpha = 1 } = {}) {
  const f = BOAR_FX[k];
  if (!f || !scene.textures.exists('boar-' + k)) return;
  const go = () => {
    if (!scene.sys?.isActive()) return;
    scene.textures.get('boar-' + k).setFilter(Phaser.Textures.FilterMode.NEAREST);
    const o = scene.add.image(x, y, 'boar-' + k, 0).setOrigin(dir < 0 ? 1 - ox : ox, oy).setScale(DOT * s).setFlip(dir < 0, up < 0).setDepth(depth).setAngle(angle * dir).setAlpha(alpha);
    let i = 0; const ev = scene.time.addEvent({ delay: f[3] * pace, loop: true, callback: () => { if (!o.scene || ++i >= f[2]) { ev.remove(); o.destroy?.(); } else o.setFrame(i); } });
  };
  if (delay > 0) scene.time.delayedCall(delay, go); else go();
}
const foot = (p) => ({ x: p.x, y: p.y + 38 });
const dust = (scene, x, y, s = 0.8, delay = 0, dir = 1) => boarSprite(scene, 'dust', x, y + 8, { s, oy: 1, depth: 101 + y, delay, dir });
const pebbles = (scene, x, y, n = 6, spread = 90, lift = 90) => {
  if (!scene.textures.exists('bfx-rock')) return;
  for (let i = 0; i < n; i++) {
    const r = scene.add.image(x + Phaser.Math.Between(-20, 20), y, 'bfx-rock').setScale(Phaser.Math.FloatBetween(0.9, 1.8)).setDepth(1290); const dx = ((i + 0.5) / n - 0.5) * 2 * spread;
    scene.tweens.add({ targets: r, x: r.x + dx, angle: Phaser.Math.Between(-200, 200), duration: 520, ease: 'Linear' });
    scene.tweens.add({ targets: r, y: y - Phaser.Math.Between(lift * 0.5, lift), duration: 240, ease: 'Quad.out', yoyo: true, onComplete: () => r.destroy() });
  }
};

/** 동작이 시작될 때: 땅 긁는 먼지 · 들숨 */
export function boarWind(scene, id, v, dir, rate = 1) {
  const p = foot(v.c);
  if (id === 'charge') for (const [t, s] of [[0.17, 0.7], [0.34, 0.85], [0.5, 1.1]]) dust(scene, p.x - dir * 6, p.y, s, t * 1000 / rate, -dir);
  if (id === 'gore' || id === 'sweep') dust(scene, p.x - dir * 50, p.y, 0.6, 210 / rate, -dir);
}

/**
 * 기본 공격이 닿는 순간. v 보스, t 맞은 친구(없을 수 있음), extra 함께 맞은 친구들
 * 단일: gore 올려치기 · rip 찢기 · toss 물기 / 범위: stomp 내려찍기 · sweep 휩쓸기
 */
export function boarHit(scene, id, v, t, extra, dir) {
  const b = v.c, q = t?.c ?? { x: b.x + dir * 130, y: b.y }, cam = scene.cameras.main;
  if (id === 'gore') { boarSprite(scene, 'gore', b.x + dir * 98, b.y - 42, { dir, s: 1.05 }); pebbles(scene, q.x, q.y + 30, 5, 60, 130); cam.shake(170, 0.008); }
  else if (id === 'rip') { boarSprite(scene, 'rip', q.x, q.y - 14, { dir, s: 1.05, up: -1, angle: 12 }); cam.shake(110, 0.006); }
  else if (id === 'toss') { boarSprite(scene, 'bite', q.x, q.y - 4, { dir, s: 0.72, depth: b.depth + 0.5 }); cam.shake(110, 0.005); }
  else if (id === 'stomp') {
    const x = b.x + dir * 66, y = b.y + 40; boarSprite(scene, 'shock', x, y, { s: 1.12, oy: 0.68, depth: 98.5 }); dust(scene, x - 70, y, 1, 30, -1); dust(scene, x + 70, y, 1, 30); pebbles(scene, x, y, 9, 150, 120); cam.shake(300, 0.016); sfx('slam');
  } else if (id === 'sweep') { boarSprite(scene, 'sweep', b.x + dir * 104, b.y - 2, { dir, s: 1.12 }); for (const [i, p] of [t, ...extra].filter(Boolean).entries()) dust(scene, p.c.x, p.c.y + 34, 0.7, 40 + i * 50, dir); cam.shake(200, 0.011); }
  // 범위 공격에 휩쓸린 친구들: 보스 반대쪽으로 튕김
  for (const p of extra) { const away = p.c.x >= b.x ? 1 : -1; p.kick = { t: 0, dur: 0.34, px: away * (id === 'sweep' ? 46 : 16), hop: id === 'stomp' ? 44 : 18 }; p.frontUntil = scene.time.now + 600; scene.hitReact(p, true); scene.fx.hit?.(p.c.x, p.c.y - 10, 'orange', false); }
}
/** 두 번째 타격(찢기 되받아치기 · 물었다 내던지기) */
export function boarHit2(scene, id, v, t, dir) {
  const q = t?.c?.scene ? t.c : { x: v.c.x + dir * 130, y: v.c.y };
  if (id === 'rip') { boarSprite(scene, 'rip', q.x, q.y - 22, { dir: -dir, s: 1.2, angle: 16 }); scene.cameras.main.shake(150, 0.009); if (t?.c?.scene) { t.kick = { t: 0, dur: 0.32, px: dir * 40, hop: 26 }; scene.hitReact(t, true); } sfx('slam'); }
  else if (id === 'toss') {
    boarSprite(scene, 'gore', v.c.x + dir * 90, v.c.y - 60, { dir, s: 0.95 }); scene.cameras.main.shake(180, 0.01); sfx('slam');
    if (t?.c?.scene) { t.kick = { t: 0, dur: 0.62, px: dir * 74, hop: 150 }; scene.hitReact(t, true); scene.time.delayedCall(560, () => { if (t.c?.scene) { dust(scene, t.c.x, t.c.y + 36, 1); pebbles(scene, t.c.x, t.c.y + 30, 5, 60, 60); scene.cameras.main.shake(130, 0.008); } }); }
  }
}
/** 예고 필살기가 터질 때. kind: tusk(앞줄 엄니 쐐기) · quake(뒷줄 산사태) · thorn(가시덩굴) · lane(한 줄 돌진) */
export function boarCast(scene, kind, v, targets, dir) {
  const b = v.c, cam = scene.cameras.main;
  if (kind === 'thorn') {
    for (let k = 0; k < 5; k++) boarSprite(scene, 'roar', b.x + dir * 84, b.y - 62, { dir, s: 1.15 + k * 0.08, ox: 0.05, delay: k * 150, depth: b.depth + 0.4 });
    targets.forEach((t, i) => { boarSprite(scene, 'thorn', t.x, t.y + 46, { s: 1.2, oy: 0.93, depth: t.d - 0.5, delay: i * 80, dir: i % 2 ? -1 : 1 }); dust(scene, t.x, t.y + 34, 0.7, i * 80); }); cam.shake(620, 0.008); return;
  }
  if (kind === 'quake') {
    boarSprite(scene, 'shock', b.x + dir * 60, b.y + 42, { s: 1, oy: 0.68, depth: 98.5 }); pebbles(scene, b.x + dir * 60, b.y + 36, 8, 130, 130);
    targets.forEach((t, i) => { for (let k = 1; k <= 3; k++) { const u = k / 3, last = k === 3; boarSprite(scene, 'spike', b.x + (t.x - b.x) * u + (last ? 0 : dir * 14), b.y + (t.y - b.y) * u + 44, { s: last ? 1.15 : 0.6 + 0.1 * k, oy: 0.88, depth: last ? t.d - 0.5 : 99 + b.y + (t.y - b.y) * u, delay: k * 70 + i * 30, dir: k % 2 ? 1 : -1 }); } dust(scene, t.x, t.y + 36, 1, 210 + i * 30); });
    cam.shake(520, 0.018); return;
  }
  if (kind === 'tusk') { boarSprite(scene, 'gore', b.x + dir * 100, b.y - 42, { dir, s: 1.25 }); targets.forEach((t, i) => { boarSprite(scene, 'spike', t.x, t.y + 44, { s: 0.95, oy: 0.88, depth: t.d - 0.5, delay: 60 + i * 60 }); boarSprite(scene, 'gore', t.x, t.y - 26, { dir, s: 0.62, delay: 90 + i * 60 }); }); cam.shake(340, 0.014); return; }
  // lane: 온몸으로 들이받고 지나감
  boarSprite(scene, 'sweep', b.x + dir * 90, b.y - 6, { dir, s: 1.2 }); targets.forEach((t, i) => { boarSprite(scene, 'gore', t.x, t.y - 20, { dir, s: 0.8, delay: i * 70 }); dust(scene, t.x, t.y + 36, 1, i * 70, -dir); pebbles(scene, t.x, t.y + 30, 4, 60, 100); }); cam.shake(420, 0.017);
}
/** 달리는 동안 발밑 먼지 */
export function boarRunDust(scene, v, dir) { dust(scene, v.c.x - dir * 60, v.c.y + 38, 0.75, 0, -dir); }
