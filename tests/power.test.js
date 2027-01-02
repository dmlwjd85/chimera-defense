import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { softwareGpu, sharpness, FrameWatch, readLight, writeLight } from '../src/logic/power.js';
import { MAX_BONES } from '../src/rig/alive/AliveGL.js';
import { groundAt } from '../src/logic/terrain.js';
import { loadData } from './helpers.js';

test('그래픽 칩을 흉내만 내는 기기를 알아본다(진짜 칩은 그대로)', () => {
  for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)']) assert.ok(softwareGpu(n), n);
  for (const n of ['ANGLE (Intel, Intel(R) UHD Graphics 600 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Mali-G57', 'Adreno (TM) 610', 'Apple GPU', '', null]) assert.ok(!softwareGpu(n), String(n));
});
test('선명도: 폰 1.5 · 큰 화면 2, 메모리가 적거나 가벼운 화면이면 1', () => {
  assert.equal(sharpness({ fit: 2, touch: true }), 1.5); assert.equal(sharpness({ fit: 2, touch: false, memory: 8 }), 2); assert.equal(sharpness({ fit: 1, touch: true }), 1);
  assert.equal(sharpness({ fit: 2, touch: true, memory: 2 }), 1); assert.equal(sharpness({ fit: 2, touch: false, light: true }), 1); assert.equal(sharpness({ fit: 2, touch: true, memory: 4 }), 1.5);
});
test('느린 기기 알아보기: 계속 느릴 때만 한 번, 시작 직후·잠깐 끊김·30장면 기기는 그대로', () => {
  const run = (f, n = 400) => { const w = new FrameWatch(); const out = []; for (let i = 0; i < n; i++) if (w.push(f(i))) out.push(i); return out; };
  assert.equal(run(() => 70).length, 1); assert.ok(run(() => 70)[0] < 140); assert.deepEqual(run(() => 16.7), []); assert.deepEqual(run(() => 33.4), []);
  assert.deepEqual(run((i) => (i < 6 ? 400 : 17)), []); assert.deepEqual(run((i) => (i % 5 ? 17 : 90)), []); assert.deepEqual(run((i) => (i % 40 ? 17 : 5000)), []);   // 가끔 다른 앱에 다녀옴
  assert.equal(run(() => 2000, 20).length, 1); assert.ok(run(() => 700, 40)[0] < 14);      // 정말 멈추다시피 하는 기기는 금방
});
test('가벼운 화면은 두 주 동안만 기억한다', () => {
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }, day = 864e5;
  assert.equal(readLight(st), false); writeLight(st, true, 1000 * day); assert.ok(readLight(st, 1013 * day)); assert.ok(!readLight(st, 1015 * day)); writeLight(st, false); assert.ok(!readLight(st, 1000 * day)); assert.equal(readLight(null), false);
});
test('도트 찍는 코드는 한 벌: 모든 종의 뼈가 자리 수 안에 들고, 가장 약한 칩의 한도(128)에도 든다', () => {
  const dir = new URL('../public/data/alive/', import.meta.url); assert.ok(MAX_BONES * 2 + 8 <= 128);
  for (const f of readdirSync(dir)) if (f !== 'index.json') assert.ok(JSON.parse(readFileSync(new URL(f, dir))).nb <= MAX_BONES, f);
});
test('지형 그림은 세 단계가 되풀이되어 미리 세 장만 그리면 된다', () => {
  const D = loadData(); for (const s of D.stages.filter((x) => x.boss && x.id !== 'arena')) { const g = groundAt(s.id, 0, D.battlefield); for (let k = 0; k < 7; k++) { const a = groundAt(s.id, k * g.span, D.battlefield), b = groundAt(s.id, (k % 3) * g.span, D.battlefield); assert.deepEqual([a.idx, a.type, a.gates, a.closed, a.ys], [b.idx, b.type, b.gates, b.closed, b.ys]); } }
});
test('바뀌지 않은 글자는 다시 그리지 않는다: 글·색·크기·글꼴이 같으면 같은 표', async () => {
  const { textSignature, installTextDedupe, refreshAllText } = await import('../src/scenes/textDedupe.js');
  let n = 0; class Text { constructor(t) { this._text = t; this.canvas = {}; this.padding = { left: 0, top: 0, right: 0, bottom: 0 }; this.style = { _font: '16px a', color: '#fff', metrics: { ascent: 1, descent: 1, fontSize: 2 } }; } updateText() { n++; return this; } }
  installTextDedupe({ GameObjects: { Text } }); const t = new Text('가'); t.updateText(); t.updateText(); assert.equal(n, 1);
  t._text = '나'; t.updateText(); t.style.color = '#f00'; t.updateText(); t.style._font = '20px a'; t.updateText(); assert.equal(n, 4); t.updateText(); assert.equal(n, 4); refreshAllText(); t.updateText(); assert.equal(n, 5);
  t.style.color = { addColorStop() {} }; assert.equal(textSignature(t), null); t.updateText(); t.updateText(); assert.equal(n, 7);
});

test('그래픽 가속이 없는 큰 화면은 전장 선명도를 1.5까지 올린다', () => {
  assert.equal(sharpness({ fit: 1.77, touch: false, memory: 8, software: true }), 1.5);
  assert.equal(sharpness({ fit: 1.77, touch: false, memory: 8, software: false }), 2);
  assert.equal(sharpness({ fit: 1, touch: false, software: true }), 1);
});

test('한글은 전장과 따로 처음부터 두 배로 찍고 스타일이나 줄바꿈은 유지한다', async () => {
  const { initialTextStyle, installTextTheme } = await import('../src/scenes/textTheme.js');
  const text = { fontSize: '18px', wordWrap: { width: 380 } };
  const original = initialTextStyle(text, 1.5), hd = initialTextStyle(text, 2);
  assert.equal(original.resolution, 1.5);
  assert.equal(hd.resolution, 2);
  assert.deepEqual({ ...original, resolution: 2 }, hd);
  assert.equal(initialTextStyle({ raw: true, resolution: 3 }, 2).resolution, 3);
  assert.equal(text.resolution, undefined);
  class TextStyle {
    setStyle(s) { Object.assign(this, s); }
  }
  installTextTheme({ GameObjects: { TextStyle, Text: class {}, Graphics: class {} } }, 2);
  const menu = new TextStyle();
  menu.setStyle(text, false, true);
  assert.equal(menu.resolution, 2);
  menu.setStyle({ color: '#ffffff' });
  assert.equal(menu.resolution, 2);
  assert.equal(menu.fontSize, hd.fontSize);
  assert.deepEqual(menu.wordWrap, text.wordWrap);
});

test('느린 전투에서는 숫자만 화면에 맞추고, 설명과 정비 화면은 선명하게 유지한다', async () => {
  const { fitBattleCounter } = await import('../src/scenes/textDedupe.js');
  const t = { scene: { state: { phase: 'fight' }, sys: { game: { renderer: { gl: {} } } } },
    style: { resolution: 2 }, frame: { source: { resolution: 2 } } };
  const check = (text, want, light = true, scale = 1.5) => {
    t._text = text;
    fitBattleCounter(t, scale, light);
    assert.equal(t.style.resolution, want);
    assert.equal(t.frame.source.resolution, want);
  };
  check('111/250', 2, false);
  check('111/250', 1.5);
  check('1:30', 1.5);
  check('1:29 남음', 2);
  check('체력 회복 +23', 2);
  check('+23', 1.5);
  t.scene.state.phase = 'regroup';
  check('111/250', 2);
  t.scene.state.phase = 'fight';
  t.scene.sys.game.renderer.gl = null;
  check('1,350', 1, false, 1);
  check('성벽 방어', 2, false, 1);
});

test('제자리에 보관한 한글은 같은 크기라도 내용이 바뀌면 즉시 새로 그린다', async () => {
  const { installTextDedupe } = await import('../src/scenes/textDedupe.js');
  class Text {
    constructor() {
      this.canvas = {}; this._text = '성벽'; this.style = { resolution: 2 };
      this.padding = {}; this.frame = { texture: {} }; this._fit = { n: 6 };
    }
    updateText() { return this; }
  }
  installTextDedupe({ GameObjects: { Text } });
  const t = new Text();
  t.updateText();
  t._fit.n = 7;
  t.updateText();
  assert.equal(t._fit.n, 7);
  assert.equal(t.frame.texture._rev, 1);
  t._text = '방어';
  t.updateText();
  assert.equal(t._fit.n, 0);
  assert.equal(t.frame.texture._rev, 2);
});

test('가속을 쓸 수 없는 환경은 처음부터 입력을 우선하고 일반 기기는 두 배로 그린다', async () => {
  const { renderDetail } = await import('../src/logic/power.js');
  const gpu = 'Adreno (TM) 610';
  assert.deepEqual(renderDetail({ gpu, memory: 8 }), { cpu: false, light: false, density: 2 });
  for (const name of ['', 'SwiftShader']) {
    assert.deepEqual(renderDetail({ gpu: name }), { cpu: true, light: true, density: 1 });
    assert.equal(renderDetail({ gpu: name, requested: '0' }).density, 2);
    assert.equal(renderDetail({ gpu: name, forceGL: true }).density, 2);
  }
  assert.equal(renderDetail({ gpu, memory: 2 }).density, 1);
  assert.equal(renderDetail({ gpu, saved: true }).density, 1);
  assert.equal(renderDetail({ gpu, standard: true }).density, 1);
});
