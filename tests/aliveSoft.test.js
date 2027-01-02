// 그래픽 칩 없이 새 도트를 찍는 쪽(2026-12-29 "왜 이전 이미지들이 나오지")
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AliveSoft } from '../src/rig/alive/AliveSoft.js';
import { COLORS, CELL_MAX } from '../src/rig/alive/AliveGL.js';
import { SoftDesk, EASE, rasterScale } from '../src/rig/alive/softDesk.js';
import { aliveDot } from '../src/rig/alive/aliveData.js';
import { lookDot } from '../src/rig/alive/look.js';
import { Kept, step5 } from '../src/logic/paintCache.js';

const DIR = new URL('../public/data/alive/', import.meta.url), read = (n) => JSON.parse(readFileSync(new URL(n + '.json', DIR)));
const INK = 2 * COLORS + 1, raw = (s) => new Uint8Array(Buffer.from(s, 'base64'));

test('모든 그림: 세모마다 그림판 자리와 원화 자리의 차이가 같음(셈으로 찍는 쪽이 기대는 약속)', () => {
  let bad = 0; for (const f of readdirSync(DIR)) {
    if (f === 'index.json') continue; const o = JSON.parse(readFileSync(new URL(f, DIR))), v = raw(o.vert), S = new Int16Array(v.buffer, 0, v.length >> 1), I = new Uint16Array(raw(o.idx).buffer);
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 8, I[i + 1] * 8, I[i + 2] * 8], du = S[a + 2] - S[a], dv = S[a + 3] - S[a + 1]; if (S[b + 2] - S[b] !== du || S[c + 2] - S[c] !== du || S[b + 3] - S[b + 1] !== dv || S[c + 3] - S[c + 1] !== dv) bad++; }
    if (o.pal.length > COLORS || !o.pal[0]) bad++;
  }
  assert.equal(bad, 0);
});

test('찍은 그림: 몸이 꽉 차고, 바깥은 모두 외곽선이 두름', () => {
  for (const [ss, n] of [[2, 'fox_teen'], [2, 'crow_baby'], [3, 'tiger'], [2, 'en_boss_boar'], [2, 'en_boss_gate']]) {
    const o = read(n); aliveDot(o, 'adult'); const g = new AliveSoft(ss), d = g.add(o);
    for (const m of o.boss ? ['idle', 'run', o.main, 'down'] : ['idle', 'a2', 'down', 'rdy']) for (const s of [0.55, 1]) {
      const c = o.clips[m], k = c.f + (c.n >> 1), { w, h, a } = g.draw(d, k, s); let body = 0, open = 0; const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = at(x, y); assert.ok(q <= INK); if (!q || q === INK) continue; body++; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!at(x + i, y + j)) open++; }
      assert.ok(body > w * h * 0.12, `${n} ${m} ${s}: ${body}/${w * h}`); assert.equal(open, 0, `${n} ${m} ${s} 외곽선이 끊김`);
    }
  }
});

test('색표: 외곽선 색은 등급대로, 한 색으로 칠하면 몸 전체가 그 색', () => {
  const o = read('fox_teen'); aliveDot(o, 'teen'); const g = new AliveSoft(2), d = g.add(o), f = g.draw(d, o.clips.idle.f, 0.6), n = f.w * f.h;
  const plain = AliveSoft.color(f, AliveSoft.table(d), new Uint32Array(n)), red = AliveSoft.color(f, AliveSoft.table(d, [255, 0, 0]), new Uint32Array(n)), white = AliveSoft.color(f, AliveSoft.table(d, undefined, [255, 255, 255]), new Uint32Array(n));
  for (let i = 0; i < n; i++) { if (!f.a[i]) { assert.equal(plain[i] | red[i] | white[i], 0); continue; } assert.equal(white[i], 0xffffffff); if (f.a[i] === INK) { assert.equal(red[i], 0xff0000ff); assert.equal(plain[i], 0xff1f1a29); } else assert.equal(red[i], plain[i]); }
});

// 화면 없이 책상만: 캔버스 대신 색을 받아 보는 흉내
const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
const pad = (dot, k, px, done = true) => ({ dot, k, px, s: 1, done, paint(e) { const f = e.frame(this); e.put(ctx, f, this.dot, this.solid); this.done = true; this.got = (this.got ?? 0) + 1; } });

test('책상: 되풀이되는 장은 한 번만 찍고, 등급·속성이 다른 같은 졸개도 같이 씀', () => {
  const dot = aliveDot(read('en_zombie'), 'adult'), fire = lookDot(dot, 'fire'), rank = { ...dot, line: [250, 180, 30] }, D = new SoftDesk({}, { now: () => 0 });
  for (let turn = 0; turn < 3; turn++) for (const q of [dot, fire, rank]) for (let k = 0; k < 5; k++) { D.wait.add(pad(q, k, 0.61)); D.run(); }
  assert.equal(D.made, 5); assert.equal(D.used, 40); assert.equal(D.wait.size, 0);
  D.wait.add(pad(dot, 0, 0.6101)); D.run(); assert.equal(D.made, 5, '1%보다 작은 크기 차이는 같은 장'); D.wait.add(pad(dot, 0, 0.7)); D.run(); assert.equal(D.made, 6);
  D.drop(); assert.equal(D.held, 0); assert.equal(D.kept.size, 0);
});

test('책상: 한 장면의 몫을 넘기면 다음 장면으로 미루되, 처음 나온 캐릭터는 바로 찍음', () => {
  let t = 0; const dot = aliveDot(read('fox_teen'), 'teen'), D = new SoftDesk({}, { now: () => (t += 2) }), L = Array.from({ length: 8 }, (_, k) => pad(dot, k, 0.6)), fresh = pad(dot, 20, 0.6, false); D.g.add(dot.alive);
  for (const v of [...L, fresh]) D.wait.add(v); D.run(); const once = L.filter((v) => v.got).length; assert.ok(once > 0 && once < 8, `${once}`); assert.equal(fresh.got, 1);
  for (let i = 0; i < 8 && D.wait.size; i++) D.run(); assert.ok(L.every((v) => v.got === 1), '밀린 것도 차례로 다 찍음');
});

test('책상: 모아 둔 양이 넘치면 오래된 것부터 버림', () => {
  const dot = aliveDot(read('fox_teen'), 'teen'), D = new SoftDesk({}, { cap: 60000, now: () => 0 }); for (let k = 0; k < 40; k++) { D.wait.add(pad(dot, k, 0.6)); D.run(); }
  assert.ok(D.held <= 60000); assert.equal([...D.kept.values()].reduce((a, f) => a + f.a.length, 0), D.held);
});

test('그림 창고: 다시 쓰고, 넘치면 오래된 것부터, 한 장면에 칠할 만큼만', () => {
  const K = new Kept(4000, 500); let n = 0; const make = () => ++n; K.turn();
  assert.equal(K.get('a', 100, make), 1); assert.equal(K.get('a', 100, make), 1); assert.equal(K.get('b', 300, make), 2); assert.equal(K.get('c', 200, make), null, '이번 장면 몫을 넘김'); K.turn(); assert.equal(K.get('c', 900, make), 3, '큰 것도 한 장면에 하나는 됨');
  assert.ok(K.held <= 4000); assert.ok(!K.M.has('a')); assert.equal(step5(0xffffff), 0xffffff); assert.equal(step5(0), 0); assert.ok(new Set(Array.from({ length: 256 }, (_, i) => step5(i))).size === 32);
});

test('책상: 보스가 버거운 기기에서만 보스를 조금 작게 찍음. 졸개와 빠른 기기는 그대로', () => {
  const boss = aliveDot(read('en_boss_shadow'), 'adult'), fox = aliveDot(read('fox_teen'), 'teen');
  for (const [ms, want] of [[3, 1], [6.5, 1], [12, EASE[3]], [60, EASE.at(-1)]]) {
    let t = 0; const D = new SoftDesk({}, { cap: 1, now: () => t }); D.g.draw = (d, k, s) => { t += ms * (d.id === 'en_boss_shadow' ? (s / 0.5) ** 1.6 : 1); return { w: 1, h: 1, a: new Uint8Array(1) }; };
    for (let i = 0; i < 400; i++) { const v = pad(boss, i % 40, 0.5); D.wait.add(v); D.run(); }
    assert.equal(D.ease, want, `한 장 ${ms}ms`); const v = pad(fox, 0, 0.5); D.wait.add(v); D.run(); assert.ok(Math.abs(v.s - 0.5) < 0.005);
  }
});

test('고해상도는 자세와 크기를 유지하고 가로 세로 두 배로 찍어 다시 쓴다', () => {
  const normal = new SoftDesk({}, { now: () => 0 });
  const hd = new SoftDesk({}, { now: () => 0, density: 2 });
  for (const id of ['dog_baby', 'fox_spirit', 'auto_dog_rooster', 'en_boss_gate']) {
    const dot = aliveDot(read(id), 'adult'), k = dot.alive.clips.idle.f;
    const x = pad(dot, k, .5), y = pad(dot, k, .5);
    const f = normal.frame(x), h = hd.frame(y);
    assert.equal(y.s, 2 * x.s, id);
    assert.ok(Math.abs(h.w - 2 * f.w) <= 1 && Math.abs(h.h - 2 * f.h) <= 1, id);
    assert.ok(h.a.some(n => n > 0 && n < INK), id);
    assert.equal(hd.frame(y), h);
  }
  assert.equal(hd.g.ss, 1);
  assert.equal(hd.g.cell.length, 0);
  assert.equal(hd.used, 4);
});

test('고해상도에서도 큰 자세는 그림판 경계 안에서 가로 세로 비율을 유지한다', () => {
  const dot = { mw: CELL_MAX * .8, mh: CELL_MAX / 2 };
  assert.equal(rasterScale(dot, 1, 2), 1.25);
  assert.equal(rasterScale(dot, .5, 2), 1);
  assert.equal(rasterScale(dot, .5, 1), .5);
});
