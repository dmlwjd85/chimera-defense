// 훈수(2026-12-26 "선수 혼자의 시야에서는 안 보이는 최선의 플레이를 내가 훈수를 두는 전략 한 수"): 승부가 갈리는 때에 판이 멈추고 두 팀이 한 수씩 고름.
// 감독 눈에는 안개 속 적도 보임. 고른 뒤에는 그 순간부터 실제로 여러 번 미리 돌려 본 결과로 채점(rate).
import { KIT, T } from './kit.js';
import { josa } from './cast.js';
import { cloneMatch, step, giveOrder, winProb, up, foesOf, palsOf, D, power, mergeUnits, callJoker, addXp, tower, rnd } from './sim.js';

export const PLAN = { front: { icon: '💪', name: '정면 돌파', line: '이니시가 문을 열고 다 같이 들어가요' }, hunt: { icon: '🎯', name: '뒷줄 물기', line: '탱커를 지나 딜러와 서포터부터 노려요' }, guard: { icon: '🛡', name: '받아치기', line: '기다렸다가 뛰어드는 적을 받아쳐요' } };
export const BEATS = { hunt: 'front', front: 'guard', guard: 'hunt' };
const nm = (names, S, i) => names[S.u[i].sp] ?? S.u[i].sp, ga = (w) => josa(w, '이', '가'), reul = (w) => josa(w, '을', '를');
const best = (L, f) => L.reduce((a, b) => (a == null || f(b) > f(a) ? b : a), null);

/** 이 순간 물어볼 것이 있나 → S.ask를 채움. names = 종 이름표 */
export function lookForAsk(S, names, mixOf = () => null) {
  if (S.ask || S.over || S.mute) return null; const gap = S.t - (S.askT ?? -99), did = (S.asked ??= {});
  const open = (kind, opts, info = {}) => { S.ask = { id: S.asks++, kind, t: S.t, opts, pick: [null, null], ...info }; S.askT = S.t; did[kind] = (did[kind] ?? 0) + 1; return S.ask; };
  const near = S.ev.find((e) => e.k === 'gankNear');
  if (near && !did.gank && S.t < T.warn2 - 4) {
    const a = near.side, d = 1 - a, g = S.u[near.i], q = S.u[near.tg], lane = q.lane, help = best(palsOf(S, d).filter((u) => u.lane === 'mid' && !u.flee), (u) => power(u) - D(u, q) / 300), G = nm(names, S, g.i), Q = nm(names, S, q.i), o = [null, null];
    S.team[a].gank && (S.team[a].gank.hold = true);
    o[d] = [{ k: 'back', icon: '🏃', name: '뒤로 빼!', line: `${Q}에게 알려서 탑까지 물러나요. ${G}만 헛걸음해요`, lane }, ...(help ? [{ k: 'counter', icon: '🪤', name: '모르는 척 받아쳐!', line: `${nm(names, S, help.i)}도 몰래 불러서 덮치는 순간 되받아쳐요`, i: help.i, tg: q.i, lane }] : []), { k: 'trade', icon: '🏰', name: '다른 길을 밀어!', line: `${josa(Q, '은', '는')} 버티고, 그 사이 나머지가 적 탑을 부숴요`, lane }];
    o[a] = [{ k: 'go', icon: '⚡', name: '지금 덮쳐!', line: `${ga(G)} 바로 ${reul(Q)} 물어요` }, { k: 'lurk', icon: '🌫', name: '더 기다려!', line: `안개 속에 숨어 ${ga(Q)} 깊이 나올 때까지 기다려요` }, { k: 'leave', icon: '🌱', name: '돌아와 커!', line: '들켰을지 몰라요. 돌아와서 성장해요' }];
    return open('gank', o, { side: a, i: g.i, tg: q.i, title: a === 0 ? ['기습 기회예요', '적이 안개 속에서 다가와요'] : ['적이 안개 속에서 다가와요', '기습 기회예요'] });
  }
  if (S.orb?.hp > 0 && !did.orb && S.t >= T.orb + 0.6) return open('orb', [0, 1].map(() => [{ k: 'orb', icon: '🌙', name: '다 모여 정령!', line: '먼저 잡으면 45초 동안 우리 편이 세져요' }, { k: 'wait', icon: '🪤', name: '먼저 치게 두고 덮쳐!', line: '적이 정령과 싸워 지쳤을 때 옆에서 덮쳐요' }, { k: 'push', icon: '🏰', name: '정령은 주고 탑을 밀어!', line: '적이 정령에 모인 사이 탑을 부숴요' }]), { title: ['달빛 정령이 나타났어요', '달빛 정령이 나타났어요'] });
  if (S.phase === 2 && !did.plan) return open('plan', [0, 1].map((s) => ['front', 'hunt', 'guard'].map((p) => { const L = palsOf(S, s), w = p === 'front' ? best(L, (u) => (KIT[u.sp].role === '이니시' ? 9 : 0) + (KIT[u.sp].job === 'tank' ? 4 : 0) + power(u)) : p === 'hunt' ? best(L, (u) => (KIT[u.sp].role === '암살' ? 9 : 0) + KIT[u.sp].gank + power(u)) : best(L, (u) => (KIT[u.sp].role === '지킴이' ? 9 : 0) + (KIT[u.sp].job === 'aid' ? 5 : 0) + power(u)); return { k: 'plan', plan: p, icon: PLAN[p].icon, name: PLAN[p].name, line: PLAN[p].line, who: w?.i ?? null }; })), { title: ['아랫길도 무너졌어요. 이제 가운데 한타!', '아랫길도 무너졌어요. 이제 가운데 한타!'] });
  if (S.phase === 2 && S.fight && gap > 16 && (did.clutch ?? 0) < 2 && S.t - S.fight.t0 > 1.6 && [0, 1].every((s) => palsOf(S, s).filter((u) => Math.abs(u.x - S.fight.x) < 300).length >= 3)) {
    return open('clutch', [0, 1].map((s) => { const L = palsOf(S, s), c = best(L.filter((u) => KIT[u.sp].job === 'deal'), power) ?? L[0], r = L.filter((u) => u.lv >= 6 && u.ult >= 1); return [{ k: 'all', icon: '⚡', name: r.length ? '필살기를 연달아!' : '지금 몰아쳐!', line: r.length ? `${r.slice(0, 3).map((u) => nm(names, S, u.i)).join(', ')} 필살기를 한꺼번에 쏟아요` : '한 적에게 힘을 모아 끝내요' }, { k: 'peel', icon: '🛡', name: `${reul(nm(names, S, c.i))} 지켜!`, line: '모두 둘러싸고, 붙는 적부터 떼어 내요', who: c.i }, { k: 'back', icon: '↩', name: '한 발 빼고 다시!', line: '적의 기술만 빼고 물러났다가 다시 걸어요', dur: 3 }]; }), { title: ['한타가 한창이에요. 한마디 해 줘요', '한타가 한창이에요. 한마디 해 줘요'], x: S.fight.x, y: S.fight.y });
  }
  if (S.phase === 2 && S.fightEnd && S.fightEnd.big && S.fightEnd.t !== S.usedEnd && S.t - S.fightEnd.t < 1.5 && S.fightEnd.win >= 0 && gap > 12 && (did.after ?? 0) < 2) {
    S.usedEnd = S.fightEnd.t; const w = S.fightEnd.win, o = [null, null];
    for (const s of [0, 1]) { const t = S.team[s], L = [], mine = palsOf(S, s), pair = t.used ? null : mixPair(S, s, mixOf), J = t.used ? null : t.joker, off = J ? best(S.u.filter((u) => u.side === s && u.dead > 3 && u.dead < 1e5), (u) => u.dead) : null;
      if (s === w) L.push({ k: 'push', icon: '🏰', name: '진영까지 밀어!', line: tower(S, 1 - s, 'mid') ? '이 기세로 탑을 부수러 가요' : '이제 수정을 깨면 이겨요!' }, { k: 'reset', icon: '💚', name: '빠져서 회복해!', line: '무리하지 않고 체력과 필살기를 채워요' }); else L.push({ k: 'hold', icon: '🛡', name: '탑 옆에서 버텨!', line: '돌아오는 친구들과 함께 받아쳐요' }, { k: 'raid', icon: '🎯', name: '지친 적을 물어!', line: '체력이 빠진 적이 빠지기 전에 덮쳐요' });
      if (off) L.push({ k: 'joker', icon: J.kind === 'chimera' ? '🧬' : '✨', name: `동행! ${J.name}`, line: `쓰러진 ${nm(names, S, off.i)} 자리에 바로 들어와요. 한 판에 한 번뿐이에요`, i: off.i }); else if (pair) L.push({ k: 'merge', icon: '🧬', name: `합체! ${pair.name}`, line: `${josa(nm(names, S, pair.a), '과', '와')} ${ga(nm(names, S, pair.b))} 하나로 합쳐져요. 한 판에 한 번뿐이에요`, a: pair.a, b: pair.b, id: pair.id }); else if (mine.length) L.push(s === w ? { k: 'hunt', icon: '🎯', name: '달아나는 적을 쫓아!', line: '돌아가 회복하기 전에 마저 잡아요' } : { k: 'split', icon: '🌱', name: '시간을 끌어!', line: '싸움을 피하면서 모두 돌아올 때까지 커요' }); o[s] = L; }
    return open('after', o, { side: w, title: w === 0 ? ['한타를 이겼어요!', '한타를 졌어요'] : ['한타를 졌어요', '한타를 이겼어요!'] });
  }
  return null;
}
/** 합체할 둘: 살아 있고 합치면 이름이 있는 짝 가운데 힘을 가장 덜 잃는 짝 */
export function mixPair(S, side, mixOf) { const L = palsOf(S, side).filter((u) => !u.mix); let b = null; for (const x of L) for (const y of L) { if (x.i >= y.i) continue; const m = mixOf(x.sp, y.sp); if (!m) continue; const v = Math.max(power(x), power(y)) - Math.min(power(x), power(y)) * 0.8 + (KIT[x.sp].job !== KIT[y.sp].job ? 0.3 : 0); if (!b || v > b.v) b = { v, a: x.i, b: y.i, id: m.id, name: m.name }; } return b; }

function apply(S, side, o) {
  const t = S.team[side], g = S.ask?.kind === 'gank' ? t.gank : null; t.lastAdvice = o.k;
  if (o.k === 'go' && g) { g.hold = false; } else if (o.k === 'lurk' && g) { g.hold = true; g.till = S.t + 3.2; } else if (o.k === 'leave' && g) { S.u[g.i].sneak = false; t.gank = null; t.gankT = S.t + 16; for (const p of palsOf(S, side)) addXp(S, p, 45); }
  else if (o.k === 'plan') t.plan = o.plan;
  else if (o.k === 'reset') { t.surge = 0; t.reset = S.t + 9; t.mode = 'group'; for (const p of palsOf(S, side)) p.flee = true; } else if (o.k === 'raid') giveOrder(S, side, 'hunt', { dur: 9 }); else if (o.k === 'split') giveOrder(S, side, 'hold', { dur: 12 });
  else if (o.k === 'merge') mergeUnits(S, side, o.a, o.b, o.id);
  else if (o.k === 'joker') { callJoker(S, side, o.i); giveOrder(S, side, side === S.ask?.side ? 'push' : 'hold', {}); }
  else giveOrder(S, side, o.k, { ...(o.dur ? { dur: o.dur } : {}), lane: o.lane, i: o.i, tg: o.tg });
  if (o.k === 'raid' || o.k === 'hunt') { const e = foesOf(S, side).sort((a, b) => a.hp - b.hp)[0]; if (e) { t.commit = S.t + 6; t.cx = e.x; t.cy = e.y; } }
}
/** 한 팀의 답. 둘 다 고르면 판이 이어짐 → true */
export function answer(S, side, idx) {
  const a = S.ask; if (!a || a.pick[side] != null) return false; a.pick[side] = Math.max(0, Math.min(a.opts[side].length - 1, idx | 0)); if (a.pick.some((p) => p == null)) return false;
  for (const s of [0, 1]) apply(S, s, a.opts[s][a.pick[s]]);
  if (a.kind === 'plan') { const [p, q] = S.team.map((t) => t.plan); S.team[0].adv = BEATS[p] === q ? 1 : 0; S.team[1].adv = BEATS[q] === p ? 1 : 0; for (const t of S.team) t.group = S.t; if (!S.mute) S.ev.push({ k: 'plans', t: S.t, a: p, b: q, adv: S.team[0].adv - S.team[1].adv }); }
  S.lastAsk = a; S.ask = null; return true;
}
const LOOK = { gank: 12, orb: 22, plan: 26, clutch: 13, after: 18 };
/** 미리 돌려 보기 일감: 내 수 × 상대 수마다 runs번. 조금씩 나눠 돌리려고 하나씩 꺼내 씀 */
export function lookJobs(S, runs = 4) { const a = S.ask, jobs = []; for (let r = 0; r < runs; r++) for (let i = 0; i < a.opts[0].length; i++) for (let j = 0; j < a.opts[1].length; j++) jobs.push({ i, j, r }); const base = cloneMatch(S); return { jobs, base, M: a.opts[0].map(() => a.opts[1].map(() => ({ n: 0, p: 0 }))), sec: LOOK[a.kind] ?? 14 }; }
export function lookOne(L, ms = 1e9, now = () => 0) {
  const t0 = now();
  for (;;) {
    if (!L.cur) { const q = L.jobs.shift(); if (!q) return false; const S = cloneMatch(L.base); S.seed = (S.seed ^ Math.imul(q.r + 1, 0x9E3779B1)) | 0; answer(S, 0, q.i); answer(S, 1, q.j); L.cur = { q, S, end: S.t + L.sec }; }
    const { q, S, end } = L.cur; let n = 0; while (S.t < end && step(S)) if (++n % 10 === 0 && now() - t0 > ms) return true;   // 조금 돌리고 다음 장면에 이어서(휴대폰에서 끊기지 않게)
    const c = L.M[q.i][q.j]; c.n++; c.p += winProb(S); L.cur = null; L.done = (L.done ?? 0) + 1; if (ms >= 1e9 || now() - t0 > ms) return true;
  }
}
/** 내 수마다 이길 확률. foe = 상대가 고른 수(모르면 고루 섞음) */
export function rate(L, side, foe = null) { const n = side ? L.M[0].length : L.M.length, m = side ? L.M.length : L.M[0].length; return Array.from({ length: n }, (_, i) => { let p = 0, k = 0; for (let j = 0; j < m; j++) { if (foe != null && j !== foe) continue; const c = side ? L.M[j][i] : L.M[i][j]; if (c.n) { p += (side ? 1 - c.p / c.n : c.p / c.n); k++; } } return k ? p / k : 0.5; }); }
/** 컴퓨터의 수: 미리 돌려 본 가장 좋은 수를 자주, 가끔은 다른 수 */
export function cpuPick(S, L, side, sharp = 0.65) { const v = rate(L, side), b = v.indexOf(Math.max(...v)); return rnd(S) < sharp ? b : Math.floor(rnd(S) * v.length); }
/** 채점: 0 아쉬운 수 · 1 괜찮은 수 · 2 좋은 훈수 · 3 신의 한 수 */
export function grade(v, i) { const mx = Math.max(...v), avg = v.reduce((a, b) => a + b, 0) / v.length; if (v[i] >= mx - 1e-9 && mx - avg > 0.05) return 3; if (v[i] >= mx - 0.02) return 2; return v[i] >= avg - 0.01 ? 1 : 0; }
