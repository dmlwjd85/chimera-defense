// 서버 등수 순서(2026-12-09)
import test from 'node:test';
import assert from 'node:assert/strict';
import { rankLadder, rateOf, pct } from '../src/logic/ladder.js';
import { dayNo, fightId } from '../src/net/ladder.js';

test('승률 높은 순, 같으면 판 수 많은 순, 한 판도 안 한 덱은 뒤', () => {
  const r = rankLadder([{ uid: 'z', w: 0, l: 0, at: 1 }, { uid: 'a', w: 1, l: 1 }, { uid: 'b', w: 3, l: 1 }, { uid: 'c', w: 6, l: 2 }, { uid: 'd', w: 0, l: 3 }]);
  assert.deepEqual(r.map((e) => e.uid), ['c', 'b', 'a', 'd', 'z']);
  assert.equal(r[0].rank, 1); assert.equal(pct(rateOf({ w: 2, l: 1 })), '66.7%');
});

test('날짜 번호는 한국 시간 자정에 바뀜(규칙 today()와 같은 셈)', () => {
  const kstMidnight = Date.UTC(2026, 11, 9, 15, 0, 0);   // 12월 10일 0시(한국)
  assert.equal(dayNo(kstMidnight) - dayNo(kstMidnight - 1000), 1);
  assert.equal(fightId(5, 'me', 'you'), '5_me_you');
});
