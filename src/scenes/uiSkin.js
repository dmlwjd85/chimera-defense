// UI 도트 그림을 게임 화면에 올리는 곳(2026-12-25). 그림 계산은 dotgen.js, 여기는 크기별로 한 번만 찍어 두고 나눠 쓰는 일.
// 한 칸(도트) 크기 DOT: 화면 배율이 1.5(폰)일 때는 4/3칸 → 화면에서 늘 정수 칸으로 떨어져 도트가 고르게 보임.
import Phaser from 'phaser';
import { menuTexture } from './menuSurface.js';
import * as G from './dotgen.js';

const K = () => (typeof window !== 'undefined' && window.__K) || 1;
export const DOT = () => (Math.abs(K() - 1.5) < 0.01 ? 4 / 3 : 1);
const users = new Map();      // 그림 이름 → 쓰는 물건 수
const idle = [];              // 아무도 안 쓰는 그림(오래된 것부터 지움)
const IDLE_MAX = 90;

function toTexture(scene, key, D) {
  const tex = scene.textures.createCanvas(key, D.w, D.h);
  tex.context.putImageData(new ImageData(D.d, D.w, D.h), 0, 0);
  tex.refresh(); tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return tex;
}
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
const flat = kind => kind === 'btn' || kind === 'card' || kind === 'panel';
/** 그림 이름(없으면 만듦). kind: 'btn' | 'panel' | 'card' */
export function skinKey(scene, kind, w, h, o = {}) {
  const d = flat(kind) ? 1 : DOT(), W = Math.max(8, Math.round(w / d)), H = Math.max(8, Math.round(h / d));
  const key = `skin|${kind}|${W}x${H}|${Object.keys(o).sort().map((k) => k + o[k]).join(',')}`;
  if (scene.textures.exists(key)) return key;
  if (flat(kind)) {
    const t = menuTexture(scene, key, kind, W, H, o, kind === 'btn' ? G.BTN_PAD : 0);
    t.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  else if (kind === 'niche') toTexture(scene, key, G.dotNiche(W, H, rgb(o.rim), { seed: o.seed ?? 1, on: o.on !== false }));
  else if (kind === 'glow') toTexture(scene, key, G.dotGlow(W >> 1, rgb(o.rim)));
  else if (kind === 'pad') toTexture(scene, key, G.dotPad(W, H, rgb(o.rim)));
  return key;
}
function hold(scene, key) { const i = idle.indexOf(key); if (i >= 0) idle.splice(i, 1); users.set(key, (users.get(key) ?? 0) + 1); }
function free(scene, key) {
  const n = (users.get(key) ?? 1) - 1; if (n > 0) { users.set(key, n); return; }
  users.delete(key); idle.push(key);
  const tm = scene.sys?.game?.textures ?? scene.textures;
  while (idle.length > IDLE_MAX) { const k = idle.shift(); if (!users.has(k) && tm?.exists(k)) tm.remove(k); }
}
/** 화면 좌표 (x, y)가 왼쪽 위인 그림. 물건 자리는 (0,0)이라 예전 그래픽스처럼 setPosition(옮긴 만큼)으로 움직임 */
export function skinImage(scene, kind, x, y, w, h, o = {}, pad = 0) {
  const im = scene.add.image(0, 0, skinKey(scene, kind, w, h, o)); let cur = null;
  im.skin = (o2) => {
    const key = skinKey(scene, kind, w, h, o2); if (key === cur) return im;
    if (cur) free(scene, cur); cur = key; hold(scene, key); im.setTexture(key);
    const d = flat(kind) ? 1 : DOT(), p = pad * d;
    const dw = flat(kind) ? w + 2 * p : im.frame.realWidth * d;
    const dh = flat(kind) ? h + 2 * p : im.frame.realHeight * d; im.setDisplaySize(dw, dh); im.sx0 = im.scaleX; im.sy0 = im.scaleY; im.setOrigin(-(x - p) / dw, -(y - p) / dh); return im;
  };
  im.skin(o); im.once('destroy', () => { if (cur) free(scene, cur); cur = null; });
  return im;
}
