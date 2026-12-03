// 동행·신화 밸런스 시뮬레이션(2026-11-29). "신화만 뜨우면 끝?! 아니지" 확인용.
//  node tools/companion-sim.mjs story [--runs=24] [--stage=forest-1,...] [--tiers=normal,hard] [--set=...]
//    보스 첫 도전(앞 교전은 보통 난이도로 키움). 덱마다 그대로 / 신화 한 마리로 바꿈(+myth)
//    good = 보스 상성 맞춘 덱, bad = 안 맞춘 덱. bad+myth = "약한 덱 + 신화 한 마리"
//  --grade=1~5 : 신화급 등급(반딧불~은하수, 기본은 달빛 2)
//  node tools/companion-sim.mjs run [--runs=24] [--stage=...] : 스테이지 처음부터 끝까지(노멀).
//    starter = 기본 덱, starter+myth = 기본 덱인데 첫 교전부터 신화 한 마리, best = 상성 맞춘 덱
//  node tools/companion-sim.mjs duel [--runs=40] --stage=spirit:bear,chimera:bear_tiger : 덱 대결(3판 2선승, 기본 대표 덱)
//    같은 덱끼리 / 내 덱+동행 / 친구 덱+동행 / 둘 다 동행 / 3마리+동행 vs 6마리
//  --seed0=k : 덱 대결 씨앗 묶음 바꾸기(여러 개를 나눠 돌려 판 수 늘릴 때)
//  결과 줄마다 JSON. 숫자 = 승률 %, top = 그 판에서 가장 많이 때린 한 마리의 피해 몫(평균 %), mythDown = 신화가 쓰러진 판 %
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serialize, deserialize } from 'node:v8';
import { fileURLToPath } from 'node:url';
import { dataWith } from './hard-sim.mjs';
import { planEncounters, createGauntlet, tickGauntlet, tapShield, fighters, laneOf, botPick, botRegroup, nextEncounter, useRally, castG, swapUnit, autoRun, moveAnimal } from '../src/logic/gauntlet.js';
import { raidTap, tierKey } from '../src/logic/raid.js';
import { makeRng } from '../src/logic/rng.js';
import { bestDeck } from '../src/logic/matchup.js';
import { duelData, DUEL, myDuelDeck } from '../src/logic/duel.js';
import { defaultSave } from '../src/logic/meta.js';

const argv = process.argv.slice(2);
const arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;

function step(st, D) {
  if (st.phase === 'fight' && Object.keys(st.dmgWave ?? {}).length) st.simBook = Object.fromEntries(Object.entries(st.dmgWave).map(([k, r]) => [k, { dmg: r.dmg }]));
  tickGauntlet(st, D, 0.5);
  for (const ev of st.events) if (ev.type === 'down' && st.mythUid != null && ev.uid === st.mythUid) st.mythDown = true;
  st.events.length = 0;
  if (st.rally) useRally(st, D);
  if (st.bossWarn) for (const u of fighters(st).filter((x) => laneOf(x.seat) === st.bossWarn.lane)) tapShield(st, u.uid);
  for (const m of st.raidMarks ?? []) tapShield(st, m.uid);
  const c = st.enemies.find((e) => e.hp > 0 && e.raid?.cast?.need != null);
  if (c && c.raid.cast.botTap == null) { c.raid.cast.botTap = 1; raidTap(st, D, { bot: true }); }
  if (st.mana >= 40 && st.spells.length) castG(st, D, st.spells[0]);
}
const spellsFor = (D, stageId) => (D.config.spells?.list ?? []).slice(0, 1 + D.stages.findIndex((s) => s.id === stageId)).map((s) => s.id);
const RANK = { young: 0, teen: 1, adult: 2, spirit: 3 };

/** 신화 한 마리: 가장 많이 자란 동물(같으면 브루저 먼저)을 신화급으로 */
function addMyth(st, D) {
  const cand = st.field.filter((u) => u.kind === 'base' && u.stage !== 'spirit').sort((a, b) => (RANK[b.stage] - RANK[a.stage]) || ((b.stats.role === 'bruiser') - (a.stats.role === 'bruiser')));
  if (!cand.length) return null;
  const n = swapUnit(st, D, cand[0], { kind: 'base', speciesId: cand[0].speciesId, stage: 'spirit', traits: cand[0].traits, ...(arg('grade', '') ? { grade: +arg('grade') } : {}) });
  st.mythUid = n.uid;
  return n;
}
/** 대기석 동물을 빈 자리로(최대 6마리) — 실제 사람처럼 꽉 채워 싸움(--fill=1) */
function fillField(st, D) {
  for (let i = 0; i < st.bench.length; i++) {
    if (!st.bench[i] || st.bench[i].resting || st.field.length >= (D.config.maxDeployed ?? 6)) continue;
    const seat = st.seats.findIndex((x) => x == null);
    if (seat < 0) break;
    moveAnimal(st, D, { where: 'bench', index: i }, { where: 'seat', index: seat });
  }
}
function topShare(st) {
  const book = st.simBook ?? st.dmgLast ?? {};
  const v = Object.values(book).map((r) => r.dmg), t = v.reduce((a, b) => a + b, 0);
  return t > 0 ? Math.max(...v) / t : 0;
}

function snapshot(D, stageId, deck, seed) {
  const st = createGauntlet(D, stageId, seed, { pool: deck, spells: spellsFor(D, stageId) });
  st.life = 99;
  const last = st.plan.length - 1; let guard = 0;
  while (st.phase !== 'ended' && guard++ < 200) {
    while (st.phase === 'fight') step(st, D);
    if (st.phase !== 'regroup') break;
    if (st.offer && !st.offer.taken) botPick(st, D);
    botRegroup(st, D);
    if (st.enc === last) break;
    nextEncounter(st, D);
  }
  if (st.enc !== last || st.phase === 'ended') return null;
  const { rng, dataRef, ...rest } = st;
  return structuredClone(rest);
}
function bossFight(snap, D, seed, tier, myth) {
  const st = structuredClone(snap);
  st.rng = makeRng(seed); st.dataRef = D;
  st.hard = tier !== 'normal'; st.tier = tier === 'hardcore' || tier === 'god' ? tier : null; st.life = 1;
  if (st.tier === 'god') st.godRule = 'none';
  const last = st.plan.length - 1;
  st.plan[last] = planEncounters(st.stage, D, makeRng(seed), tierKey(st))[last];
  if (arg('fill', '') === '1') fillField(st, D);
  if (myth) addMyth(st, D);
  nextEncounter(st, D);
  let g = 0;
  while (st.phase === 'fight' && g++ < 2000) step(st, D);
  const book = st.simBook ?? {};
  let tot = 0; for (const r of Object.values(book)) tot += r.dmg;
  return { win: !!st.lastWin, top: topShare(st), mythDown: !!st.mythDown, mythShare: myth && tot ? (book[st.mythUid]?.dmg ?? 0) / tot : 0 };
}

function fullRun(D, stageId, seed, deckMode, myth) {
  const all = D.units.map((u) => u.id), stg = D.stageById[stageId];
  const pool = deckMode === 'best' ? bestDeck(stg, D, all) : undefined;
  const st = createGauntlet(D, stageId, seed, { spells: spellsFor(D, stageId), pool, prelude: true });
  if (myth) addMyth(st, D);
  nextEncounter(st, D);
  let guard = 0, tops = [];
  while (st.phase !== 'ended' && guard++ < 200) {
    let g = 0;
    while (st.phase === 'fight' && g++ < 4000) step(st, D);
    tops.push(topShare(st)); st.simBook = null;
    if (st.phase !== 'regroup') break;
    if (st.offer && !st.offer.taken) botPick(st, D);
    botRegroup(st, D);
    nextEncounter(st, D);
  }
  return { clear: st.result === 'clear', enc: st.enc, top: tops.reduce((a, b) => a + b, 0) / Math.max(1, tops.length) };
}

// ---- 덱 대결 ----
const teenAt = (D) => D.config.gauntlet?.growLv?.teen ?? 4;
/** 동행 후보: 덱 종의 신화급 하나(가장 센 근접부터) 또는 키메라 하나 */
function pickCompanion(D, deck, kind) {
  if (kind === 'chimera') { const r = D.recipes.find((x) => !x.auto && x.parts.every((p) => D.unitById[p])) ?? D.recipes[0]; return { kind: 'chimera', id: r.id }; }
  const sp = deck.map((u) => D.unitById[u.id]).sort((a, b) => b.hp * b.damage - a.hp * a.damage)[0];
  return { kind: 'spirit', id: sp.id };
}
function duelOnce(D, mine, foe, seed, myComp = null) {
  const dd = duelData(D, foe);
  const st = createGauntlet(dd.data, 'arena', seed, {
    pool: mine.map((x) => x.id), levels: Object.fromEntries(mine.map((x) => [x.id, x.stage === 'teen' ? teenAt(D) : 1])),
    spells: [], plan: dd.plan, duel: { hpMul: DUEL.hpMul, need: DUEL.need, foePlan: dd.foePlan }, companion: myComp,
  });
  autoRun(st, dd.data);
  return { win: st.wins > st.losses, top: topShare(st), gw: st.wins, gl: st.losses };
}

function one(mode, stageId) {
  const D = dataWith(arg('set', ''));
  const runs = +arg('runs', 24);
  if (mode === 'story') {
    const R = D.raid.bosses[D.stageById[stageId].boss];
    const out = { stage: stageId };
    for (const t of arg('tiers', 'normal,hard').split(',')) for (const dk of ['good', 'bad']) {
      const cdir = arg('cache', null), cf = cdir && `${cdir}/${stageId}.${dk}.${runs}.bin`;
      const snaps = (one.cache ??= {})[dk] ??= (() => {
        if (cf && existsSync(cf)) return deserialize(readFileSync(cf));
        const a = []; for (let i = 1; i <= runs; i++) { const s = snapshot(D, stageId, R[dk], i * 7919); if (s) a.push(s); }
        if (cf) { mkdirSync(cdir, { recursive: true }); writeFileSync(cf, serialize(a)); }
        return a;
      })();
      for (const myth of [false, true]) {
        let w = 0, top = 0, md = 0, ms = 0;
        snaps.forEach((s, i) => { const r = bossFight(s, D, 1000 + i * 31, t, myth); w += r.win; top += r.top; md += r.mythDown; ms += r.mythShare; });
        const n = Math.max(1, snaps.length), k = `${t}.${dk}${myth ? '+myth' : ''}`;
        out[k] = Math.round((w / n) * 100); out[`${k}.top`] = Math.round((top / n) * 100); if (myth) { out[`${k}.mythDown`] = Math.round((md / n) * 100); out[`${k}.mythShare`] = Math.round((ms / n) * 100); }
      }
    }
    return out;
  }
  if (mode === 'run') {
    const out = { stage: stageId };
    for (const [k, dk, myth] of [['starter', 'starter', false], ['starter+myth', 'starter', true], ['best', 'best', false], ['best+myth', 'best', true]]) {
      let c = 0, top = 0, enc = 0;
      for (let i = 1; i <= runs; i++) { const r = fullRun(D, stageId, i * 7919, dk, myth); c += r.clear; top += r.top; enc += r.enc; }
      out[k] = Math.round((c / runs) * 100); out[`${k}.top`] = Math.round((top / runs) * 100); out[`${k}.enc`] = +(enc / runs).toFixed(1);
    }
    return out;
  }
  if (mode === 'duel') {
    // 같은 덱끼리 약 50%로 맞춘 기본 덱(새 저장의 대표 덱)으로 잼. --one=동행(spirit:bear, chimera:bear_tiger …)
    const [kind, cid] = stageId.split(':');
    const comp = { kind, id: cid, ...(kind === 'spirit' && arg('grade', '') ? { grade: +arg('grade') } : {}) };
    const good = myDuelDeck(defaultSave(D), D), weak = good.slice(0, 3);
    const foe = { deck: good, plan: 'front' };
    const cases = {
      'same': () => [good, foe, null],
      'mine+comp': () => [good, foe, comp],
      'foe+comp': () => [good, { ...foe, companion: comp }, null],
      'both+comp': () => [good, { ...foe, companion: comp }, comp],
      'weak3+comp': () => [weak, foe, comp],
    };
    const out = { comp: stageId };
    const only = arg('cases', '') ? arg('cases').split(',') : null;
    for (const [k, f] of Object.entries(cases)) {
      if (only && !only.includes(k)) continue;
      let w = 0, top = 0, gw = 0, gl = 0; const s0 = +arg('seed0', 0);
      for (let i = 1; i <= runs; i++) { const [m, fo, c] = f(); const r = duelOnce(D, m, fo, i * 131 + s0 * 100003, c); w += r.win; top += r.top; gw += r.gw; gl += r.gl; }
      out[k] = Math.round((w / runs) * 100); out[`${k}.n`] = runs; out[`${k}.w`] = w; out[`${k}.games`] = Math.round((gw / Math.max(1, gw + gl)) * 100);
    }
    return out;
  }
  throw new Error('mode?');
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const mode = argv[0];
  if (arg('one', null)) { console.log(JSON.stringify(one(mode, arg('one')))); process.exit(0); }
  const D = dataWith(arg('set', ''));
  const stages = arg('stage', '') ? arg('stage').split(',') : D.stages.map((s) => s.id);
  const jobs = +arg('jobs', cpus().length);
  const pass = argv.filter((a) => a !== mode && !a.startsWith('--stage=') && !a.startsWith('--jobs='));
  let next = 0;
  await new Promise((done) => {
    let running = 0;
    const launch = () => {
      if (next >= stages.length && running === 0) return done();
      while (running < jobs && next < stages.length) {
        const id = stages[next++]; running++;
        const p = spawn(process.execPath, [fileURLToPath(import.meta.url), mode, ...pass, `--one=${id}`]);
        let buf = ''; p.stdout.on('data', (d) => (buf += d)); p.stderr.on('data', (d) => process.stderr.write(d));
        p.on('close', () => { try { console.log(buf.trim().split('\n').at(-1)); } catch { console.error('실패', id, buf); } running--; launch(); });
      }
    };
    launch();
  });
}
