// 성벽·차원문 막대에 넣을 값(2026-12-27). 숫자만, 그림은 scenes/gateBars.js. 시험 tests/gateView.test.js
import { baseState } from './bases.js';

const comma = (n) => String(Math.max(0, Math.ceil(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** 막대에 넣을 값. { u, e } 저마다 { f 0~1, text, cuts 칸 나눔(0~1), low } · 안 보이는 판이면 null */
export function gateValues(s) {
  if (!s || s.duel || s.endless && !s.hanta) return null;      // 무제한 도전도 한타 전장이면 문 체력으로 이기고 짐
  const g = baseState(s)?.gate;
  if (!g) return null;
  const one = k => ({
    f: Math.max(0,g[k].hp/Math.max(1,g[k].max)),
    text: `${comma(g[k].hp)} / ${comma(g[k].max)}`, cuts: [1/3,2/3],
  });
  return { u:one('u'), e:one('e') };
}
