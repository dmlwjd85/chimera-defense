// 불러올 때 섞어 만드는 전투 자세(src/rig/alive/poses.js) 검사: 원래 장은 그대로인지, 이어질 때 튀지 않는지, 무기와 팔다리가 쪼그라들지 않는지
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addPoses, kindOf, POSES } from '../src/rig/alive/poses.js';
import { aliveDot, bytes } from '../src/rig/alive/aliveData.js';
import { DotInstance } from '../src/rig/DotInstance.js';
const DIR = new URL('../public/data/alive/', import.meta.url), read = (n) => JSON.parse(fs.readFileSync(new URL(n + '.json', DIR), 'utf8'));
const all = Object.values(JSON.parse(fs.readFileSync(new URL('index.json', DIR), 'utf8')).ids).flat();
const i16 = (s) => new Int16Array(bytes(s).buffer), some = [all.find((x) => x === 'wolf' || x.startsWith('wolf')), ...['two', 'serp'].map((k) => all.find((n) => kindOf(read(n)) === k)), all.find((x) => x.endsWith('_spirit'))].filter(Boolean);
// 장마다 점이 놓이는 자리
const points = (o, k) => {
  const vb = bytes(o.vert), vp = new Int16Array(vb.buffer), M = o._mat, L = [];
  for (let i = 0; i < o.nv; i++) { const x = vp[i * 8], y = vp[i * 8 + 1]; let X = 0, Y = 0; for (let j = 0; j < 4; j++) { const w = vb[i * 16 + 12 + j] / 255; if (!w) continue; const m = (k * o.nb + vb[i * 16 + 8 + j]) * 6; X += w * ((M[m] * x + M[m + 1] * y) / 8192 + M[m + 4] / 16); Y += w * ((M[m + 2] * x + M[m + 3] * y) / 8192 + M[m + 5] / 16); } L.push([X, Y]); }
  return L;
};
test('원래 장은 그대로 두고 네 동작만 더함. 두 번 불러도 한 번만', () => {
  assert.ok(some.length >= 3, some.join());
  for (const n of some) {
    const o = read(n), nf = o.nf, old = i16(o.mat); addPoses(o); const now = o.nf; addPoses(o); assert.equal(o.nf, now, n);
    for (const m of POSES) { const c = o.clips[m]; assert.ok(c && c.n > 3 && c.f >= nf && c.f + c.n <= o.nf && c.d.length === c.n, `${n} ${m}`); }
    for (let i = 0; i < old.length; i++) if (o._mat[i] !== old[i]) assert.fail(n + ' 원래 장이 바뀜');
    assert.equal(o._rect.length, o.nf * 4); assert.equal(o._ext.length, o.nf * 8);
  }
});
test('전투 자세: 보통 선 자세에서 시작하고, 한 장 사이에 확 튀지 않으며, 몸이 쪼그라들지 않음', () => {
  for (const n of some) {
    const o = addPoses(read(n)), c = o.clips, P = Array.from({ length: c.rdy.n }, (_, i) => points(o, c.rdy.f + i)), I = points(o, c.idle.f), far = (A, B) => Math.max(...A.map((p, i) => Math.hypot(p[0] - B[i][0], p[1] - B[i][1])));
    assert.ok(far(P[0], I) < 1.5, `${n} 시작 ${far(P[0], I)}`);
    const jump = Math.max(...P.map((A, i) => far(A, P[(i + 1) % P.length]))); assert.ok(jump < o.h * 0.2, `${n} 한 장에 ${jump}칸`);      // 가장 멀리 움직이는 곳은 무기 끝이나 날개 끝
    const move = Math.max(...P.map((A) => far(A, P[0]))); assert.ok(move > o.h * 0.04, `${n} 너무 안 움직임 ${move}`);      // 멍하니 서 있는 것으로 보이지 않을 만큼
    // 뼈마다 넓이(행렬식)가 보통 때의 6할 아래로 줄지 않아야 함
    for (let k = c.rdy.f; k < c.rdy.f + c.rdy.n; k++) for (let b = 0; b < o.nb; b++) { const m = (k * o.nb + b) * 6, r = (c.idle.f * o.nb + b) * 6, det = (q) => Math.abs(o._mat[q] * o._mat[q + 3] - o._mat[q + 1] * o._mat[q + 2]); if (det(r) > 0) assert.ok(det(m) > det(r) * 0.6, `${n} ${b}번 뼈가 쪼그라듦`); }
  }
});
test('싸울 때는 전투 자세, 끝나면 보통 선 자세로', () => {
  const n = some[0], d = aliveDot(read(n), 'adult'), i = new DotInstance(d, { stage: 'adult' }), at = () => i.getPose().frame;
  i.play('idle', { loop: true }); const a = at(); i.stand('rdy'); i.play('idle', { loop: true }); for (let k = 0; k < 8; k++) i.update(0.03);
  assert.ok(d.sets.adult.rdy.frames.includes(at()), '전투 자세'); assert.equal(i.motion, 'idle');
  i.stand(null); i.play('idle', { loop: true }); assert.ok(d.sets.adult.idle.frames.includes(at()), '보통 선 자세'); assert.ok(d.sets.adult.idle.frames.includes(a));
});
