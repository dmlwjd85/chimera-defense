// 져도 전진하나 재기(2026-12-30): 새로 시작한 사람이 스테이지를 깰 때까지 몇 번 도전하나.
//  node tools/climb-sim.mjs [사람 수 6] [--skill=child,mid,good] [--stages=forest-1,…] [--tries=8] [--set=config.경로=값,…] [--jobs=2] [--verbose]
//  사람처럼: 번쩍이는 것을 조금 늦게, 가끔만 누름(child 30% · mid 60% · good 90%). 판이 끝나면 받은 조각·에센스로 별과 정을 올리고, 게이지가 차면 새 동물을 고름
//  앞 스테이지에서 자란 만큼 들고 다음 스테이지로 감. 한 스테이지를 --tries번 안에 못 깨면 깬 셈 치고 넘어감(표에는 못 깬 것으로 셈)
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as G from '../src/logic/gauntlet.js';
import { rush, rushBlock, hantaScore } from '../src/logic/hanta.js';
import { sneakBlock, sneakOpen, swapBlock } from '../src/logic/siege.js';
import { roleTaps } from '../src/logic/roleBeats.js';
import { raidTap } from '../src/logic/raid.js';
import { forgeOptions, needsFusion } from '../src/logic/fusionForge.js';
import * as M from '../src/logic/meta.js';
import { flagDue, setFlag, flagOf } from '../src/logic/climb.js';
import { makeRng } from '../src/logic/rng.js';
import { dataWith } from './hard-sim.mjs';

/** 사람 셋: relay = 이어치기(go 알아채고 시작하는 비율 · late 늦는 초 · pick 가장 좋은 친구를 고르는 비율(아니면 아무나) · just 딱! 비율 · hold 큰 때를 기다려 아껴 씀) · p = 번쩍이는 것을 알아채고 누르는 비율, late = 누르기까지 걸리는 시간(전투 시계 초), rush = 돌격을 기다리는 좋은 때 수와 참는 시간 */
export const SKILL = {
  none: { relay: null, p: 0, late: 9, rush: [9, 99], spell: 0, sneak: 0, swap: 0, merge: 0.6, seat: 'auto', grow: true },
  child: { relay: { go: 0.6, late: 1.4, pick: 0.15, just: 0.15 }, p: 0.3, late: 0.8, rush: [0, 2.5], spell: 0.35, sneak: 0.15, swap: 0.1, merge: 0.6, seat: 'auto', grow: true },
  mid: { relay: { go: 0.85, late: 0.8, pick: 0.5, just: 0.4 }, p: 0.6, late: 0.5, rush: [1, 4], spell: 0.7, sneak: 0.5, swap: 0.4, merge: 0.85, seat: 'auto', grow: true },
  good: { relay: { go: 0.97, late: 0.4, pick: 0.9, just: 0.75, hold: true }, p: 0.92, late: 0.25, rush: [2, 5], spell: 1, sneak: 0.9, swap: 0.8, merge: 1, seat: 'smart', grow: true },
};
const alive = (x) => x.hp > 0 && !x.down;
/** 이어치기를 사람처럼: 기운이 차면 조금 뒤에 시작해 한 박자(0.12초)마다 다음 친구를 누름 */
export function relayHand(s, D, R, rng, m) {
  const r = s.relay; if (!R || !r) return;
  const pick = () => { const L = G.relayChoices(s, D); if (!L.length) return null; return rng() < R.pick ? G.relayAdvice(s, D, true) : L[Math.floor(rng() * L.length)]; };
  if (r.open) { if (r.open.auto) return; if (s.time - r.open.t0 < 0.1) return; const p = pick(); if (p) G.tapRelay(s, D, p.uid, { just: rng() < R.just }); return; }
  if (r.v < 1) { m.at = null; return; } if (m.at == null) { m.at = s.time + R.late * (0.5 + rng()); m.go = rng() < R.go; }
  if (!m.go || s.time < m.at) return;
  if (R.hold && s.hanta?.beat === 'face' && s.time - m.at < 2) return;          // 돌격한 다음에 씀
  const p = pick(); if (p) G.tapRelay(s, D, p.uid); m.at = null;
}

/** 교전 하나를 사람처럼. rng는 사람의 것(전투 난수와 따로). hooks = 새 조작을 시험할 때 끼움 */
export function fight(s, D, K, rng, hooks = {}) {
  const seen = new Map(), mine = {}; let waited = 0, k = 0;
  const notice = (key, act) => { const o = seen.get(key); if (!o) { seen.set(key, { at: s.time + K.late * (0.6 + rng() * 0.8), go: rng() < K.p, done: false }); return; } if (o.done || !o.go || s.time < o.at) return; if (act() !== false) o.done = true; };
  while (s.phase === 'fight' && k++ < 6000) {
    G.tickGauntlet(s, D, 0.1); s.events.length = 0; if (s.phase !== 'fight') break; relayHand(s, D, K.relay, rng, mine);
    if (s.rally && rng() < 0.2 + K.p * 0.3) G.useRally(s, D);
    if (s.hanta && rushBlock(s) === null) { waited += 0.1; const q = hantaScore(s); if (q >= K.rush[0] && waited > 0.3 || waited > K.rush[1]) { if (K.rush[1] < 90) { rush(s); waited = 0; } } } else waited = 0;
    if (s.rb) for (const o of roleTaps(s, D, G.styleOf)) notice('r' + o.why + (s.rb.cast?.t0 ?? s.rb.cheer) + o.id, () => G.tapRole(s, D, o.side, o.id).ok);
    if (s.bossWarn) for (const u of G.fighters(s)) notice('w' + s.bossWarn.at + u.uid, () => G.tapShield(s, u.uid).ok);
    for (const m of s.raidMarks ?? []) notice('m' + m.at + m.uid, () => G.tapShield(s, m.uid).ok);
    for (const e of s.enemies) if (alive(e) && e.diveMark) notice('d' + e.eid + (e.diveMark.at ?? ''), () => G.tapShield(s, e.diveMark.uid).ok);
    if (k % 3 === 0) { const c = s.enemies.find((e) => alive(e) && e.raid?.cast?.need != null); if (c && rng() < K.p) raidTap(s, D, { eid: c.eid }); }
    if (s.hanta?.sneak?.e?.seen) notice('g' + s.hanta.sneak.e.at, () => G.guardGate(s).ok);
    if (k % 5 === 0) {
      if (K.sneak && sneakBlock(s, G.styleOf) === null && (sneakOpen(s) || K.sneak < 0.3) && rng() < K.sneak * 0.5) G.sneakOut(s);
      if (K.swap && rng() < K.swap * 0.4) { const i = s.bench.findIndex((b, j) => b && swapBlock(s, j) === null), low = G.fighters(s).some((u) => u.hp / u.maxHp < 0.35); if (i >= 0 && low) G.swapBench(s, D, i); }
      if (s.spells.length && rng() < K.spell * 0.35) { const L = [...s.spells].sort(() => rng() - 0.5); for (const id of L) if (G.castG(s, D, id).ok) break; }
      if (rng() < K.p * 0.5) for (const u of G.fighters(s)) if (G.ultReady(s, u, D) && !u.ultGo) { G.armUlt(s, u.uid, D); break; }
    }
    hooks.tick?.(s, D, K, rng, notice);
  }
}
/** 정비: 보상 고르기 · 합성 · 자리 → 다음 교전 */
function prepare(s, D, K, rng) {
  if (s.offer && !s.offer.taken) G.botPick(s, D); for (let i = 0; i < 4 && s.offer?.taken && G.freePicks(s); i++) { G.buyExtraReward(s, D); G.botPick(s, D); }
  if (rng() < K.merge) { const p = forgeOptions(s, D).find((x) => x.ready); if (p) G.forgeFusion(s, D, p.key); }
  G.botRegroup(s, D); G.botArrange(s, D, K.seat);
  if (needsFusion(s)) { const p = forgeOptions(s, D).find((x) => x.ready); if (p) G.forgeFusion(s, D, p.key); }
  return G.nextEncounter(s, D).ok;
}
/** 한 판. save를 주면 깃발을 꽂고, back = 깃발에서 이어 시작한 판 */
export function playRun(D, stageId, seed, opts, K, rng, hooks = {}, save = null, back = null) {
  const s = back ?? G.createGauntlet(D, stageId, seed, { ...opts, prelude: true }); s.fightsNow = 0; s.secNow = 0;
  if (back) { if (!prepare(s, D, K, rng)) return s; }
  else { s.prelude = false; s.phase = 'regroup'; hooks.start?.(s, D); s.prelude = true; if (K.seat !== 'auto') G.botArrange(s, D, K.seat); const r = G.nextEncounter(s, D); if (!r.ok) { s.prelude = false; G.startEncounter(s, D); } }
  let guard = 0; while (s.phase !== 'ended' && guard++ < 60) {
    fight(s, D, K, rng, hooks); s.fightsNow++; s.secNow += s.encTime; if (s.phase !== 'regroup') break;
    if (save && flagDue(s, D)) setFlag(save, s);
    if (hooks.atBoss && s.plan[s.enc]?.boss && hooks.atBoss(s) === false) break;
    if (!prepare(s, D, K, rng)) break;
  }
  return s;
}
/** 판 사이에 자라기: 새 동물 고르기 · 별(가장 싼 것부터) · 리더와 정 */
export function growUp(save, D, rng) {
  for (let i = 0; i < 6; i++) { const c = M.unlockCandidates(save, D); if (!c.length || !M.pickUnlock(save, D, c[Math.floor(rng() * c.length)]).ok) break; }
  for (let i = 0; i < 60; i++) { const L = D.talents.branches.filter((b) => b.id !== 'slime').flatMap((b) => b.nodes.map((n) => [n.id, M.talentState(save, D, n.id)])).filter(([, t]) => t.ok).sort((a, b) => a[1].cost - b[1].cost); if (!L.length) break; const n = L.filter((x) => x[1].cost === L[0][1].cost); M.buyTalent(save, D, n[Math.floor(rng() * n.length)][0]); }
  save.soulPet ??= D.config.roster.starter[Math.floor(rng() * 6)]; for (let i = 0; i < 5; i++) if (!M.buyFavor(save, D, save.soulPet).ok) break;
}
/** 한 사람의 여정. 돌려주는 값 = 스테이지마다 { id, tries: [{ enc, win }] } */
export function journey(D, stages, skill, seed, tries, hooks = {}) {
  const K = SKILL[skill], rng = makeRng(seed * 977 + 13), save = M.defaultSave(), out = []; save.tutorialDone = true; hooks.born?.(save);
  for (const id of D.stages.map((s) => s.id).filter((x) => x !== 'arena')) {
    const want = stages.includes(id); if (!want && stages.every((x) => D.stages.findIndex((s) => s.id === x) < D.stages.findIndex((s) => s.id === id))) break;
    const log = []; let ok = false;
    for (let t = 0; t < tries && !ok; t++) {
      const o = M.battleOptions(save, D, id); o.pouch = save.pouch ?? 0; save.pouch = 0;
      const back = flagOf(save, id, 'normal') ? G.resumeFlag(save, D) : null, s = playRun(D, id, Math.floor(rng() * 1e9), { ...o, ...(hooks.opts?.(save, D, id, t) ?? {}) }, K, rng, hooks, save, back);
      ok = s.result === 'clear'; log.push({ enc: ok ? s.plan.length : s.enc, win: ok, boss: s.enc === s.plan.length - 1, why: ok ? null : s.root?.key ?? s.why?.key ?? null, sec: Math.round(s.secNow), n: s.fightsNow, r: (s.ranks ?? []).join('') }); hooks.end?.(save, s, D, id, t);
      M.settleRun(save, s, D); growUp(save, D, rng);
    }
    if (!ok) save.stages[id] = { ...(save.stages[id] ?? {}), cleared: true, stars: 1 };
    out.push({ id, log });
  }
  return out;
}
export function table(rows, tries) {
  const by = {}; for (const r of rows) for (const x of r) (by[x.id] ??= []).push(x.log);
  return Object.entries(by).map(([id, L]) => { const n = L.length, at = (k) => Math.round(100 * L.filter((l) => l.findIndex((t) => t.win) >= 0 && l.findIndex((t) => t.win) < k).length / n), t = L.map((l) => { const i = l.findIndex((x) => x.win); return i < 0 ? tries + 1 : i + 1; }).sort((a, b) => a - b), e = [0, 1, 2, 3, 4].map((k) => { const q = L.filter((l) => l[k]); return q.length ? (q.reduce((a, l) => a + l[k].enc, 0) / q.length).toFixed(1) : '-'; }), why = {}; for (const l of L) for (const x of l) if (x.why) why[x.why] = (why[x.why] ?? 0) + 1;
    const F = L.map((l) => l.reduce((a, x) => a + (x.n ?? 0), 0)).sort((a, b) => a - b), rk = L.flat().map((x) => x.r ?? '').join(''), rs = 'SABC'.split('').map((k) => k + Math.round(100 * (rk.split(k).length - 1) / Math.max(1, rk.length))).join(' ');
    return `${id.padEnd(9)} 깸 1번째 ${String(at(1)).padStart(3)}% · 2 ${String(at(2)).padStart(3)}% · 3 ${String(at(3)).padStart(3)}% · 5 ${String(at(5)).padStart(3)}% · ${tries} ${String(at(tries)).padStart(3)}% | 가운데 ${t[Math.floor(n / 2)]}번 | 도달 ${e.join(' ')} | 싸운 교전 ${F[Math.floor(n / 2)]} | ${rs} | 진 까닭 ${Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + v).join(' ')}`; }).join('\n');
}
const argv = process.argv.slice(2), arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +(argv.find((a) => /^\d+$/.test(a)) ?? 6), tries = +arg('tries', 8), D = dataWith(arg('set', '')), stages = arg('stages', D.stages.map((s) => s.id).filter((x) => x !== 'arena').join(',')).split(','), hooksOf = async () => (arg('hooks') ? (await import(new URL(arg('hooks'), `file://${process.cwd()}/`))).default(D) : {});
  if (arg('one')) { const [sk, seed] = arg('one').split(':'); console.log(JSON.stringify(journey(D, stages, sk, +seed, tries, await hooksOf()))); process.exit(0); }
  const jobs = +arg('jobs', cpus().length), rest = argv.filter((a) => a.startsWith('--') && !/^--(skill|jobs)=/.test(a));
  for (const sk of arg('skill', 'child,mid').split(',')) {
    const Q = Array.from({ length: n }, (_, i) => i + 1), rows = [], t0 = Date.now();
    await Promise.all(Array.from({ length: jobs }, async () => { while (Q.length) { const i = Q.shift(); rows.push(await new Promise((ok, no) => { let o = ''; const p = spawn(process.execPath, [fileURLToPath(import.meta.url), `--one=${sk}:${i}`, ...rest], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => (o += d)); p.on('close', (c) => (c ? no(new Error('끝남 ' + c)) : ok(JSON.parse(o)))); })); } }));
    console.log(`\n[${sk}] ${n}명 · ${Math.round((Date.now() - t0) / 1000)}초\n${table(rows, tries)}`);
  }
}
