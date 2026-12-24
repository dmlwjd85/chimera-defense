// 스킨 칠하기: 칠하지 않고 남는 색이 없는지, 원래 그림의 모양을 지키는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SPIRIT_PARTS, autoParts, leftoverColors, skinKit, paintFrame, settleFill, TEX } from '../src/logic/skinPaint.js';
import { SPIRIT_SKINS, CHIMERA_SKINS, SKINS } from '../src/logic/skins.js';
import { layoutFrames, PAD } from '../src/logic/skinSheet.js';
import { FX_ART } from '../src/logic/skinFx.js';

const dir = new URL('../public/data/dotm/', import.meta.url), dot = (id) => JSON.parse(readFileSync(new URL(`${id}.dot.json`, dir)));
const ANIMALS = [...new Set(SPIRIT_SKINS.map((s) => s.animal))];

test('영물 열여섯: 색판의 모든 색에 칠할 자리가 있음(빈틈 없음)', () => {
  for (const a of ANIMALS) assert.deepEqual(leftoverColors(dot(`${a}_spirit`).palette, SPIRIT_PARTS[a]), [], a);
});

test('키메라 시트: 처음 보는 색판도 빠짐없이 나눔', () => {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.dot.json') && !x.includes('_spirit'))) { const { palette } = JSON.parse(readFileSync(new URL(f, dir))); assert.deepEqual(leftoverColors(palette, autoParts(palette)), [], f); }
});

test('스킨 표: 있는 재질과 있는 효과만 씀', () => {
  for (const s of SKINS) {
    for (const t of Object.values(s.look.tex ?? {})) assert.ok(TEX[t] || t === 'plain', `${s.id} ${t}`);
    if (s.fx) assert.ok(FX_ART[s.fx], `${s.id} ${s.fx}`);
    if (s.tier === 3) assert.ok(s.fx, s.id);
    assert.ok(s.look.A.every((h) => /^#[0-9a-f]{6}$/i.test(h)), s.id);
  }
});

test('칠한 뒤에도 원래 그림의 칸은 하나도 비지 않음', () => {
  const pal = dot('fox_spirit').palette, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), w = 24, h = 24, src = new Uint8ClampedArray(w * h * 4);
  for (let y = 3; y < 21; y++) for (let x = 3; x < 21; x++) { const c = rgb(pal[(x * 3 + y * 5) % pal.length]); src.set([...c, 255], (y * w + x) * 4); }
  for (const s of [...SPIRIT_SKINS.filter((k) => k.animal === 'fox'), ...CHIMERA_SKINS]) {
    const out = paintFrame(src, w, h, skinKit(pal, SPIRIT_PARTS.fox, s.look), 12, 12, 0);
    for (let i = 3; i < src.length; i += 4) if (src[i]) assert.ok(out[i] > 0, s.id);
  }
});

test('시트 자리: 칸이 겹치지 않고 한 장 안에 들어감', () => {
  for (const id of ['fox_spirit', 'tiger_spirit', 'bear_spirit']) {
    const { rects } = dot(id), L = layoutFrames(rects), seen = new Map();
    assert.ok(L.w <= 2048 && L.h <= 4096, `${id} ${L.w}×${L.h}`);
    const put = Object.values(L.rects);
    for (const [x, y, w, h] of put) seen.set(`${x},${y}`, [x, y, w, h]);
    const list = [...seen.values()];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const [a, b, c, d] = list[i], [e, f, g, k] = list[j]; assert.ok(a + c <= L.w && b + d <= L.h, id); assert.ok(a + c <= e || e + g <= a || b + d <= f || f + k <= b, `${id} 겹침`); }
  }
  assert.ok(PAD >= 0);
});

test('키메라: 흰 몸이어도 가장 넓은 덩어리가 스킨의 으뜸 색을 가짐', () => {
  const pal = ['#010208', '#fbfbfb', '#e4e4ea', '#b04a20', '#7d3012'], w = 20, h = 20, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 1; y < 19; y++) for (let x = 1; x < 19; x++) px.set(x < 14 ? [0xfb, 0xfb, 0xfb, 255] : [0xb0, 0x4a, 0x20, 255], (y * w + x) * 4);
  const look = CHIMERA_SKINS.find((s) => s.id === 'chimera-ocean').look, kit = settleFill(skinKit(pal, autoParts(pal, () => 9), look), [[px, w, h]]);
  assert.equal(kit.main, 'D'); assert.equal(kit.tex.D, 'scale');
});

test('키메라: 몸이 외곽선 색이어도 더 검은 얼굴·팔다리 선은 남고, 큰 몸 색이 여러 묶음으로 갈라지지 않음', () => {
  const pal = ['#2a1a1f', '#010208', '#4a2d24', '#5a4a48', '#213349'], w = 40, h = 40, px = new Uint8ClampedArray(w * h * 4);
  const put = (x, y, k) => px.set([...[1, 3, 5].map((i) => parseInt(pal[k].slice(i, i + 2), 16)), 255], (y * w + x) * 4);
  for (let y = 2; y < 38; y++) for (let x = 2; x < 38; x++) put(x, y, 0);
  for (let y = 8; y < 32; y++) put(20, y, 1);   // 팔다리 선
  const look = CHIMERA_SKINS.find((s) => s.id === 'chimera-ocean').look, kit = settleFill(skinKit(pal, autoParts(pal, () => 9), look), [[px, w, h]]), out = paintFrame(px, w, h, kit, 0, 0, 0);
  const lum = (x, y) => out[(y * w + x) * 4] + out[(y * w + x) * 4 + 1] + out[(y * w + x) * 4 + 2];
  for (let y = 10; y < 30; y++) assert.ok(lum(20, y) < 170 && lum(12, y) > lum(20, y) + 60 && lum(28, y) > lum(20, y) + 60, `${y}: ${lum(12, y)} ${lum(20, y)} ${lum(28, y)}`);
});

test('스킨을 입은 몸에는 굵은 덧그림(뱀 머리·목걸이·등 가시·공격 문양)이 얹히지 않음', async () => {
  const { SoulArt } = await import('../src/rig/soulArt.js');
  const draw = (bare, name, form) => {
    let big = 0; const ctx = new Proxy({}, { get: (t, k) => (k === 'fillRect' ? (x, y, w, h) => { if (w > 1 || h > 2) big++; } : t[k] ?? (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
    const im = () => new Proxy({}, { get: (t, k) => (k === 'scene' ? null : () => im1) }), im1 = im();
    const art = Object.assign(Object.create(SoulArt.prototype), { images: [im1, im1], texture: { context: ctx, refresh() {} } });
    const inst = { form: { a: 'F', b: 'S', pair: 'FS', id: 'auto_fox_snake' }, cur: { name, t: 0.5, dur: 1, clip: { form, big: name === 'ult', beat: 0.48 } }, dot: { rects: { f: [0, 0, 60, 60, -30, -60] } } };
    art.render({ inst, bare, skinLook: bare ? CHIMERA_SKINS[0].look : null, sprite: { x: 0, y: 0, width: 60, rotation: 0 }, scene: { game: { renderer: {} } } }, { frame: 'f', facing: 1, alpha: 1 }, 1);
    return big;
  };
  for (const [name, form] of [['idle', null], ['attack', 'x'], ['ult', 'x']]) { assert.equal(draw(true, name, form), 0, name); assert.ok(draw(false, name, form) > 20, `원래 모습은 그대로: ${name}`); }
});
