// 2026-12-04 진영 대치: 칸 모양 진형 · 적 대열 정찰 · 줄 대결 · 선봉/받침 (src/logic/faceoff.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { shapeOf, shapeAdv, counterOf, pickShape, shapeSeats, laneDuel, isBraceSeat, isVanguardSeat, seatNote } from '../src/logic/faceoff.js';
import { loadData } from './helpers.js';
import * as G from '../src/logic/gauntlet.js';

const D = loadData();
const beats = D.config.gauntlet.formation.beats;
const occ = (...ks) => { const o = Array(9).fill(null); for (const k of ks) o[k] = 'x'; return o; };

test('1열 모양으로 진형을 정함(엄격): 방진·학익진·어린진·흩어짐', () => {
  assert.equal(shapeOf(occ(0, 1, 2)), 'bang');
  assert.equal(shapeOf(occ(0, 2, 4)), 'hak');
  assert.equal(shapeOf(occ(1, 4, 7)), 'eo');
  assert.equal(shapeOf(occ(0, 1)), null);    // 가운데+한쪽 = 흩어짐
  assert.equal(shapeOf(occ(0)), null);       // 한쪽 날개만 = 흩어짐
  assert.equal(shapeOf(occ(3, 4, 5)), null); // 1열이 비면 흩어짐
});

test('상성: 학익진 > 어린진 > 방진 > 학익진, 흩어짐은 비김', () => {
  assert.equal(shapeAdv('hak', 'eo', beats), 1);
  assert.equal(shapeAdv('eo', 'bang', beats), 1);
  assert.equal(shapeAdv('bang', 'hak', beats), 1);
  assert.equal(shapeAdv('eo', 'hak', beats), -1);
  assert.equal(shapeAdv(null, 'hak', beats), 0);
  assert.equal(shapeAdv('bang', 'bang', beats), 0);
  assert.equal(counterOf('hak', beats), 'bang');
  assert.equal(counterOf(null, beats), null);
});

test('shapeSeats는 고른 진형 모양을 그대로 만든다(앞 칸은 브루저·돌파꾼 먼저)', () => {
  const R = ['bruiser', 'skirm', 'ranged', 'support', 'bruiser', 'skirm', 'ranged'];
  for (let n = 1; n <= 7; n++) {
    const roles = R.slice(0, n);
    for (const sh of ['hak', 'eo', 'bang']) {
      if ((sh === 'bang' && n < 3) || (sh === 'hak' && n < 2)) continue;
      const seats = shapeSeats(sh, roles), o = Array(9).fill(null);
      seats.forEach((k, i) => { assert.ok(k != null, `${sh} ${n}`); assert.equal(o[k], null); o[k] = roles[i]; });
      assert.equal(shapeOf(o), sh, `${sh} ${n}`);
      const strong = roles.filter((r) => r === 'bruiser' || r === 'skirm').length, frontStrong = [0, 1, 2].filter((x) => o[x] === 'bruiser' || o[x] === 'skirm').length;
      if ([0, 1, 2].some((x) => o[x] === 'support' || o[x] === 'ranged')) assert.equal(frontStrong, strong, `${sh} ${n}: 약한 친구는 센 친구가 다 앞에 선 뒤에만 맨 앞`);
    }
  }
});

test('pickShape는 맨 앞에 설 친구가 모자라면 그 진형을 안 고름', () => {
  assert.equal(pickShape(['bruiser', 'bruiser', 'bruiser']), 'bang');
  assert.equal(pickShape(['skirm', 'skirm', 'ranged']), 'eo');
  assert.notEqual(pickShape(['support', 'ranged']), 'hak');      // 응원·원거리만 둘 → 학익진 안 됨
  assert.notEqual(pickShape(['bruiser', 'support', 'ranged']), 'bang');
  for (let i = 0; i < 6; i++) assert.ok(['hak', 'eo', 'bang'].includes(pickShape(['bruiser', 'skirm', 'ranged', 'support'], i)));
});

test('정비 때 보인 적 대열(enemyLayout·nextPreview) = 실제로 앉는 자리', () => {
  let checked = 0;
  for (const id of ['forest-1', 'forest-3', 'stage-6', 'stage-12']) for (const seed of [3, 11, 27]) {
    const st = G.createGauntlet(D, id, seed * 7919, { spells: ['meteor', 'wall'] });
    for (let k = 0; k < 6 && st.enc < st.plan.length; k++) {
      const spec = st.plan[st.enc];
      const lay = G.enemyLayout(st, D, spec);
      const p = G.nextPreview(st, D);
      G.startEncounter(st, D);
      const real = st.eSeats.map((eid) => st.enemies.find((e) => e.eid === eid)?.id ?? null); for (const e of st.hanta?.hold ?? []) real[e.seat] = e.id;      // 차원문 안에서 기다리는 몫까지
      assert.deepEqual(real, lay.occ, `${id}/${seed} 교전 ${st.enc}`);
      if (p?.cells) assert.deepEqual(p.cells.map((c) => c?.id ?? null), real, `${id}/${seed} 미리보기`);
      if (!spec.ids.some((x) => D.enemyById[x]?.boss)) assert.equal(st.form?.e ?? null, lay.shape);
      st.enc++; checked++;
    }
  }
  assert.ok(checked > 20);
});

test('줄 대결 안내: 빈 줄·힘싸움·받침·선봉·약한 앞줄', () => {
  const us = Array(9).fill(null), them = Array(9).fill(null);
  us[0] = 'bruiser'; us[3] = 'bruiser';   // 위 줄: 브루저 + 받침
  us[1] = 'skirm';                         // 가운데: 선봉
  them[0] = 'bruiser'; them[1] = 'bruiser'; them[2] = 'skirm';
  const d = laneDuel(us, them);
  assert.equal(d[0].kind, 'good'); assert.match(d[0].text, /받침/);
  assert.equal(d[1].kind, 'risk'); assert.match(d[1].text, /선봉/);
  assert.equal(d[2].kind, 'bad');          // 아래 줄이 비고 옆(가운데) 줄에 브루저가 없으면 적이 들어옴
  us[3] = null; us[1] = 'support'; us[4] = 'bruiser';
  const d2 = laneDuel(us, them);
  assert.equal(d2[1].kind, 'bad');         // 응원이 맨 앞
  assert.equal(d2[2].kind, 'cover');       // 가운데 줄 브루저가 옆 줄을 막아 줌
  them[2] = '?'; us[2] = 'skirm';
  assert.equal(laneDuel(us, them)[2].kind, 'unknown');
});

test('선봉·받침 자리 판정과 끌기 안내', () => {
  const st = Array(9).fill(null); st[1] = 'bruiser'; st[4] = 'bruiser'; st[0] = 'skirm';
  assert.ok(isBraceSeat(st, 4)); assert.ok(!isBraceSeat(st, 3));
  assert.ok(isVanguardSeat(st, 0)); assert.ok(!isVanguardSeat(st, 1));
  const lu = D.config.gauntlet.lineup;
  assert.match(seatNote(st, 4, 'bruiser', lu).text, /받침/);
  assert.ok(seatNote(st, 4, 'bruiser', lu).trick);
  assert.match(seatNote(st, 1, 'skirm', lu).text, /어린진 끝/);
  assert.equal(seatNote(st, 0, 'support', lu).good, false);
});
