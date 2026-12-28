// 스테이지 빛(src/logic/stageLight.js)과 앞 그림(tools/scenery/hanta_front.py) 검사
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STEPS, stepOf, lightAt, shadowAt } from '../src/logic/stageLight.js';
import FRONT from '../src/scenes/frontMeta.js';
const config = JSON.parse(fs.readFileSync(new URL('../public/data/config.json', import.meta.url), 'utf8')), LIGHT = config.gauntlet.light, ids = Object.keys(LIGHT).filter((k) => k !== 'note'), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
test('빛 값: 몸 색이 바뀌어 보일 만큼 세지 않고, 우리 동물이 한 단 밝음', () => {
  assert.ok(ids.length > 0);
  for (const id of ids) { const L = LIGHT[id]; for (const v of L.amb.slice(0, 3)) assert.ok(v > 0.7 && v < 1.25, id + ' 주변빛'); assert.ok(L.ally >= 1 && L.ally <= 1.2, id); assert.ok(L.shade.a <= 0.4 && L.shadow.a <= 0.6, id); for (const m of L.lamps) assert.ok(m.r > 0 && m.at.length === 2); }
});
test('맞는 빛은 세 단계로 줄어듦', () => { assert.equal(stepOf(1), STEPS); assert.equal(stepOf(0), 0); assert.equal(stepOf(-1), 0); let last = STEPS; for (let t = 1; t > 0; t -= 0.01) { assert.ok(stepOf(t) <= last); last = stepOf(t); } });
test('왼쪽을 보는 몸은 그림이 뒤집혀 있으므로 빛의 좌우도 뒤집힘', () => {
  const L = LIGHT[ids[0]], a = lightAt(L, 300, 400, 1), b = lightAt(L, 300, 400, -1); near(a.k1[0], -b.k1[0]); near(a.k1[1], b.k1[1]); near(a.k2[0], -b.k2[0]);
  assert.ok(a.k1[0] > 0, '빛이 오른쪽 위에 있음'); assert.ok(lightAt(L, 300, 400, 1, true).amb[0] > a.amb[0], '우리 동물이 밝음');
});
test('등불 가까이 가면 물들고, 맞은 자리 쪽 가장자리가 밝아졌다가 돌아옴', () => {
  const L = LIGHT['stage-5'], far = lightAt(L, 640, 400), gate = lightAt(L, 1120, 340); assert.ok(gate.c2[2] > gate.c2[1] && gate.k2[3] > far.k2[3], '차원문 쪽은 보랏빛');
  const hit = { x: 700, y: 400, r: 240, p: 1, col: [1, 0.5, 0.2], left: 1 }, h = lightAt(L, 640, 400, 1, false, [hit]); assert.ok(h.glow > 0.5 && h.k2[0] > 0.5, '맞은 쪽(오른쪽)'); assert.equal(lightAt(L, 640, 400, 1, false, [{ ...hit, left: 0 }]).glow, 0); assert.equal(lightAt(L, 200, 400, 1, false, [hit]).glow, 0);
});
test('몸 모양 그림자: 뜨면 작고 옅어지고, 빛이 뒤에서 오면 앞으로 누움', () => {
  const L = LIGHT['stage-5'], a = shadowAt(L, 400, 430), b = shadowAt(L, 400, 430, 90); assert.ok(a.k < 0); assert.ok(b.alpha < a.alpha && b.scale < a.scale && b.scale >= 0.72); assert.ok(Math.abs(a.angle) <= 34);
  assert.ok(shadowAt(L, 200, 430).angle * shadowAt(L, 1240, 430).angle < 0, '빛의 왼쪽과 오른쪽에서 반대로 기욺');
});
test('앞 그림: 두 귀퉁이만 가리고, 파일이 있음', () => {
  for (const [id, M] of Object.entries(FRONT)) { assert.ok(fs.existsSync(new URL(`../public/assets/hanta/front-${id}.webp`, import.meta.url)), id); const [, , lw, lh, lx, ly] = M.l, [, , rw, rh, rx, ry] = M.r; assert.ok(lx === 0 && lw <= 140 && rx + rw === 960 && rw <= 140, '가운데 싸움터를 가리지 않음'); assert.ok(ly + lh <= 540 && ry + rh <= 540); }
});
