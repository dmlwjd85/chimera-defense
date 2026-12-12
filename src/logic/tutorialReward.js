// 동물 합류·배치 등은 카드 선택 뒤에도 이어지므로 다른 종류를 확정했을 때만 취소한다.
const expected = { globe: 'globe', globe2: 'globe', globe3: 'globe', food: 'food', relic: 'relic' };

export function clearSkippedLesson(t, taken) {
  if (!expected[t.wait] || !taken || expected[t.wait] === taken) return false;
  t.wait = null;
  t.now = null;
  return true;
}
