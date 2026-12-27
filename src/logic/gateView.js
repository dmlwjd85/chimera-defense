// 성벽·차원문 막대에 넣을 값(2026-12-27). 숫자만, 그림은 scenes/gateBars.js. 시험 tests/gateView.test.js
import { siegeOn } from './siege.js';

const comma = (n) => String(Math.max(0, Math.ceil(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/** 막대에 넣을 값. { u, e } 저마다 { f 0~1, text, cuts 칸 나눔(0~1), low } · 안 보이는 판이면 null */
export function gateValues(s) {
  if (!s || s.duel || s.endless) return null;
  if (siegeOn(s)) {
    const g = s.hanta.gate, one = (k) => ({ f: Math.max(0, g[k].hp / Math.max(1, g[k].max)), text: `${comma(g[k].hp)} / ${comma(g[k].max)}`, cuts: [1 / 3, 2 / 3] });
    return { u: one('u'), e: s.hanta.bossEid != null ? { ...one('e'), text: '보스가 지키는 중' } : one('e') };
  }
  const all = s.plan?.length ?? 0, life = Math.max(1, s.maxLife ?? s.life ?? 1); if (!all) return null;
  const left = Math.max(0, all - s.enc - (s.phase === 'fight' ? 0 : s.result === 'clear' ? 1 : 0)), grid = (n) => (n > 1 && n <= 16 ? Array.from({ length: n - 1 }, (_, i) => (i + 1) / n) : []);
  return { u: { f: Math.min(1, s.life / life), text: `생명 ${s.life} / ${life}`, cuts: grid(life) }, e: { f: Math.min(1, left / all), text: `남은 교전 ${left}`, cuts: grid(all) } };
}
