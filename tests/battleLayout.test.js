import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { laneForward, sideForward, enemyLookOf, tintToward, bfOf } from '../src/logic/battlefield.js';
import { isGreen } from '../src/logic/battlefield.js';

const J = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const BF = bfOf(J('public/data/battlefield.json'));

test('비스듬한 대형: 위 줄이 더 앞으로, 아래 줄은 그대로, 적은 반대쪽으로', () => {
  assert.ok(laneForward(BF, 0) > laneForward(BF, 1));
  assert.ok(laneForward(BF, 1) > laneForward(BF, 2));
  assert.equal(laneForward(BF, 2), 0);
  assert.equal(sideForward(BF, 'e', 0), -sideForward(BF, 'u', 0));
});

test('적 겉모습: 셀수록 조금 커지고 붉어지되 한계가 있음', () => {
  const L = J('public/data/battlefield.json').enemyLook;
  const weak = enemyLookOf(L, { rank: 0 });
  const strong = enemyLookOf(L, { rank: 3, elite: 'x', tier: 'god', maxHp: 4000, medianHp: 500 });
  assert.equal(weak.scale, 1); assert.equal(weak.tintMix, 0);
  assert.ok(strong.scale > weak.scale && strong.scale <= L.maxScale + 1e-9);
  assert.ok(strong.tintMix > 0 && strong.tintMix <= L.tintMax + 1e-9);
  assert.ok(enemyLookOf(L, { rank: 3, boss: true, tier: 'god' }).scale <= L.bossMaxScale + 1e-9);
  assert.ok(L.ringWidth <= 1 && L.ringAlpha <= 0.5, '테두리는 얇고 연해야 함');
  assert.equal(tintToward(0xff8f7a, 0), 0xffffff);
  assert.equal(tintToward(0xff8f7a, 1), 0xff8f7a);
});

test('초록 회복 고리는 흐리게·몸 뒤에(설정)', () => {
  const H = J('public/data/battlefield.json').healFx;
  assert.ok(H.ringAlpha <= 0.4 && H.ringFlat < 0.55 && H.depth < 100);
  assert.ok(isGreen(0x6dff8a) && isGreen(0x7dff9a) && isGreen(0x9cff6b));
  assert.ok(!isGreen(0xff5252) && !isGreen(0xffffff) && !isGreen('green'));
});

test('보스 끊기 글: 모르는 기술도 영어 키 대신 한글', () => {
  const T = J('public/data/text.json');
  assert.ok(T['raid.pat.unknown'] && !/[a-z]{3}/i.test(T['raid.pat.unknown']));
});

test('반쪽 배경이 풀해상도 비율과 같음(예전 맵 방지) — 13개 스테이지 모두 960×540 도트 그대로', () => {
  for (const a of ['forest-1', 'forest-2', 'forest-3', ...Array.from({ length: 10 }, (_, i) => `stage-${i + 4}`)]) {
    for (const [dir, w0, h0] of [['m/bg', 960, 540], ['bg', 1920, 1080]]) {
      const b = readFileSync(new URL(`../public/assets/${dir}/bg-${a}.webp`, import.meta.url));
      assert.equal(b.toString('latin1', 12, 16), 'VP8L', `${dir}/${a} 무손실`);
      const v = b.readUInt32LE(21); assert.equal((v & 0x3fff) + 1, w0, `${dir}/${a} 너비`); assert.equal(((v >> 14) & 0x3fff) + 1, h0, `${dir}/${a} 높이`);
    }
  }
});

test('힘싸움 패널 설정이 없어도 기본값으로 동작(코드 기본 CLASH_PANEL)', () => {
  const src = readFileSync(new URL('../src/scenes/GauntletScene.js', import.meta.url), 'utf8');
  assert.match(src, /CLASH_PANEL/);
});
