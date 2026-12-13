import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAGE_PAGE, pageCount, pageOfIndex, pageRange, clampPage, pageBreaks, onPage } from '../src/logic/paging.js';

const stages = JSON.parse(readFileSync(new URL('../public/data/stages.json', import.meta.url), 'utf8'));
const stageList = Array.isArray(stages) ? stages : stages.stages;

test('세계 지도: 한 장에 12칸 · 13번째 스테이지는 둘째 장에 있음(2026-12-13 "스테이지 13이 안 보여")', () => {
  assert.equal(STAGE_PAGE, 12);
  const n = stageList.length;
  assert.ok(n >= 13, '스테이지가 13개 이상');
  assert.equal(pageCount(n, STAGE_PAGE), Math.ceil(n / 12));
  assert.equal(pageOfIndex(11, STAGE_PAGE), 0);
  assert.equal(pageOfIndex(12, STAGE_PAGE), 1);
  assert.deepEqual(pageRange(13, 0, STAGE_PAGE), [0, 12]);
  assert.deepEqual(pageRange(13, 1, STAGE_PAGE), [12, 13]);
  // 모든 스테이지가 어느 한 장에 꼭 한 번 나옴
  const seen = [];
  for (let p = 0; p < pageCount(n, STAGE_PAGE); p++) { const [a, b] = pageRange(n, p, STAGE_PAGE); for (let i = a; i < b; i++) seen.push(i); }
  assert.deepEqual(seen, Array.from({ length: n }, (_, i) => i));
});

test('장 번호: 범위 밖·이상한 값은 안으로', () => {
  assert.equal(pageCount(0, 12), 1);
  assert.equal(pageCount(12, 12), 1);
  assert.equal(pageCount(25, 12), 3);
  assert.equal(clampPage(-1, 3), 0);
  assert.equal(clampPage(9, 3), 2);
  assert.equal(clampPage(undefined, 3), 0);
  assert.equal(clampPage('x', 3), 0);
  assert.equal(clampPage(1, 0), 0);
  assert.deepEqual(pageRange(13, 5, 12), [13, 13]);
});

// 도감 칸 자리(CodexScene.cell 과 같은 셈)
const cell = (i, cols, h) => { const t = 145 + Math.floor(i / cols) * (h + 6); return { t, b: t + h }; };
const WINDOW = 503;   // 도감 창에서 한 장에 보이는 높이

test('도감 장 나누기: 칸이 반으로 잘리지 않고, 모든 칸이 꼭 한 장에만 나옴', () => {
  const tabs = { units: [16, 4, 120], spirits: [16, 3, 122], chimeras: [125, 3, 120], traits: [16, 2, 214], flops: [30, 4, 92], bonds: [40, 3, 62], enemies: [30, 4, 100] };
  for (const [name, [n, cols, h]] of Object.entries(tabs)) {
    const items = Array.from({ length: n }, (_, i) => cell(i, cols, h));
    const pages = pageBreaks(items, WINDOW);
    for (const pg of pages) assert.ok(pg.end - pg.start <= WINDOW + 0.5, `${name}: 한 장이 창보다 큼`);
    for (const it of items) {
      const on = pages.filter((pg) => onPage(it, pg));
      assert.equal(on.length, 1, `${name}: 칸이 ${on.length}장에 걸침`);
      assert.ok(it.t >= on[0].start - 0.5 && it.b <= on[0].end + 0.5, `${name}: 칸이 잘림`);
    }
    for (let k = 1; k < pages.length; k++) assert.ok(pages[k].start >= pages[k - 1].end - 0.5, `${name}: 장이 겹침`);
  }
});

test('도감 장 나누기: 동물 16마리는 한 장, 키메라는 한 장에 네 줄씩', () => {
  assert.equal(pageBreaks(Array.from({ length: 16 }, (_, i) => cell(i, 4, 120)), WINDOW).length, 1);
  const chim = Array.from({ length: 125 }, (_, i) => cell(i, 3, 120));
  const pages = pageBreaks(chim, WINDOW);
  assert.equal(pages.length, 11);
  assert.equal(chim.filter((it) => onPage(it, pages[0])).length, 12);
});

test('도감 장 나누기: 빈 목록·창보다 큰 물건에도 멈추지 않음', () => {
  assert.deepEqual(pageBreaks([], 500), [{ start: 0, end: 0 }]);
  assert.deepEqual(pageBreaks(null, 500), [{ start: 0, end: 0 }]);
  const tall = pageBreaks([{ t: 0, b: 1800 }], 500);
  assert.equal(tall.length, 4);
  assert.equal(tall.at(-1).end, 1800);
  // 창보다 큰 뒷판이 섞여도 칸 자리에서 끊음
  const mixed = pageBreaks([{ t: 100, b: 2000 }, ...Array.from({ length: 12 }, (_, i) => ({ t: 110 + i * 130, b: 230 + i * 130 }))], 500);
  assert.equal(mixed[0].start, 110);
  assert.equal(mixed[1].start, 500);
  assert.ok(mixed.length < 20);
});

test('도감 장 나누기: 첫 장은 제자리에 그리므로 창 아래 끝까지만(firstLimit)', () => {
  // 첫 물건이 창 한가운데(371)에 있어도 한 장으로 끝남 — 위로 끌어올리지 않음
  assert.deepEqual(pageBreaks([{ t: 371, b: 389 }], 488, 648), [{ start: 371, end: 389 }]);
  // 머리글(140) 아래 칸 줄: 첫 장은 648에서, 다음 장부터는 창 높이만큼
  const items = [{ t: 140, b: 160 }, ...Array.from({ length: 24 }, (_, i) => cell(i, 3, 120))];
  const pages = pageBreaks(items, 499, 648);
  assert.equal(pages[0].start, 140);
  assert.ok(pages[0].end <= 648);
  for (const pg of pages.slice(1)) assert.ok(pg.end - pg.start <= 499.5);
  for (const it of items) assert.equal(pages.filter((pg) => onPage(it, pg)).length, 1);
});
