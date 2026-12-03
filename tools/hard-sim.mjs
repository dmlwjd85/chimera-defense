// 난이도 상향용 시뮬레이션(2026-11-29). 보스전과 일반 스테이지 끝까지 가기를 한 번에 잼.
//  node tools/hard-sim.mjs boss [--runs=40] [--stage=forest-1,stage-4] [--tiers=normal,hard,hardcore,god] [--seats=random] [--set=경로=값,...]
//  node tools/hard-sim.mjs run  [--runs=40] [--stage=...] [--deck=best|worst|starter] [--seats=random] [--set=...]
//  --set 예: config.gauntlet.enemyHp=26,raid.bosses.boss_boar.hpMult=1.6,formation.on=false (데이터를 읽은 뒤 덮어씀, 파일은 안 바꿈)
//  --seats=random : 정비 때마다 자리를 아무렇게나 섞음(배치·역할 보너스를 '안 쓴' 플레이)
//  보스: tools/boss-sim.mjs와 같은 방식 — 앞 교전은 보통 난이도·생명 99로 키우고, 보스 교전만 그 난이도(호위 마릿수·배율·기술 강화 포함)로 첫 도전(생명 1).
//  신계 주간 규칙은 주마다 바뀌므로 빼고 잼.
//  --decks=good,bad,starter : 잴 덱(기본 good,bad)
//  --cache=폴더 : 보스 직전 상태를 저장·재사용(보스 값 조정 때만).
//  --profile=maxed : 다 키운 사람(모든 종 정 5단계 + 별자리 나무 전부). 기본은 새로 시작한 사람(정·특성 없음). 신화급 등급 점수가 달라짐(2026-11-29)
//  결과에 신화급 수·등급 분포(sg.덱 = [반딧불,달빛,햇빛,별빛,은하수] 마릿수, 보스 직전 상태 기준)도 붙임
//  --slimes=3:1/1/2 : 등급을 마리마다(왕·왕·신화급) · --slimeTalents=max : 별자리 나무 슬라임 가지만 끝까지 찍은 셈
//  --slimes=2:0 : 보스 교전 직전에 출전 동물 2마리를 등급 0(보통) 슬라임으로 바꿔 잼(1 왕 · 2 신화급 · -1 그냥 빼기). 슬라임 반전 균형 보기(2026-11-29)
//  스테이지마다 따로 프로세스를 띄워 나란히 돌림(--jobs=8). 결과는 한 줄 JSON.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { serialize, deserialize } from 'node:v8';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadRaw } from './sim.mjs';
import { buildData } from '../src/logic/data.js';
import { planEncounters, createGauntlet, tickGauntlet, tapShield, fighters, laneOf, botPick, botRegroup, nextEncounter, useRally, castG, refreshMods } from '../src/logic/gauntlet.js';
import { raidTap, tierKey } from '../src/logic/raid.js';
import { makeRng } from '../src/logic/rng.js';
import { bestDeck } from '../src/logic/matchup.js';
import { makeUnit } from '../src/logic/battle.js';

const argv = process.argv.slice(2);
const arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;

export function dataWith(sets = '') {
  const raw = loadRaw();
  for (const kv of sets.split(',').filter(Boolean)) {
    const [k, v] = kv.split('='); const path = k.split('.'); let o = raw;
    for (const p of path.slice(0, -1)) o = o[p] ??= {};
    o[path.at(-1)] = v === 'true' ? true : v === 'false' ? false : v.includes(':') ? v.split(':').filter(Boolean) : isNaN(+v) ? v : +v;
  }
  return buildData(raw);
}

function shuffleSeats(st, D, rng) {
  const units = st.field.filter((u) => st.seats.includes(u.uid));
  const idx = [...Array(st.seats.length).keys()];
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  st.seats = Array(st.seats.length).fill(null);
  units.forEach((u, k) => { st.seats[idx[k]] = u.uid; u.seat = idx[k]; });
  refreshMods(st, D);
}

function step(st, D) {
  tickGauntlet(st, D, 0.5);
  st.events.length = 0;
  if (st.rally) useRally(st, D);
  if (st.bossWarn) for (const u of fighters(st).filter((x) => laneOf(x.seat) === st.bossWarn.lane)) tapShield(st, u.uid);
  for (const m of st.raidMarks ?? []) tapShield(st, m.uid);
  const c = st.enemies.find((e) => e.hp > 0 && e.raid?.cast?.need != null);
  if (c && c.raid.cast.botTap == null) { c.raid.cast.botTap = 1; raidTap(st, D, { bot: true }); }
  if (st.mana >= 40 && st.spells.length) castG(st, D, st.spells[0]);
}

/** --profile=maxed: 모든 종 정 5 + 별자리 나무 모든 별 끝 등급 */
export function profileOpts(D) {
  if (arg('profile', '') !== 'maxed') return {};
  const talents = D.talents.branches.flatMap((b) => b.nodes.flatMap((n) => Array(n.max ?? D.talents.maxRank ?? 1).fill(n.id)));
  return { talents, favor: Object.fromEntries(D.units.map((u) => [u.id, D.config.favor?.max ?? 5])) };
}
const spellsFor = (D, stageId) => (D.config.spells?.list ?? []).slice(0, 1 + D.stages.findIndex((s) => s.id === stageId)).map((s) => s.id);

/** 보스 직전 상태(앞 교전은 보통 난이도·생명 99) */
export function snapshot(D, stageId, deck, seed, random) {
  const st = createGauntlet(D, stageId, seed, { pool: deck, spells: spellsFor(D, stageId), ...profileOpts(D) });
  const sr = makeRng(seed + 17);
  if (random) shuffleSeats(st, D, sr);
  st.life = 99;
  const last = st.plan.length - 1;
  let guard = 0;
  while (st.phase !== 'ended' && guard++ < 200) {
    while (st.phase === 'fight') step(st, D);
    if (st.phase !== 'regroup') break;
    if (st.offer && !st.offer.taken) botPick(st, D);
    botRegroup(st, D);
    if (random) shuffleSeats(st, D, sr);
    if (st.enc === last) break;
    nextEncounter(st, D);
  }
  if (st.enc !== last || st.phase === 'ended') return null;
  const { rng, dataRef, ...rest } = st;
  return structuredClone(rest);
}
export function fightFrom(snap, D, seed, tier) {
  const st = structuredClone(snap);
  st.rng = makeRng(seed); st.dataRef = D;
  if (arg('slimes', null)) toSlimes(st, D, arg('slimes'));
  st.hard = tier !== 'normal'; st.tier = tier === 'hardcore' || tier === 'god' ? tier : null; st.life = 1;
  if (st.tier === 'god') st.godRule = 'none';   // 신계 주간 규칙은 주마다 바뀌므로 빼고 잼
  // 보스 교전의 적 구성(호위 마릿수)은 그 난이도 것으로 바꿔 끼움
  const last = st.plan.length - 1;
  st.plan[last] = planEncounters(st.stage, D, makeRng(seed), tierKey(st))[last];
  nextEncounter(st, D);
  let g = 0;
  while (st.phase === 'fight' && g++ < 2000) step(st, D);
  return !!st.lastWin;
}

/** 출전 동물 n마리를 그 자리의 슬라임으로(부모 = 그 동물 + 옆 동물). 앞줄·브루저는 남기고 뒤에서부터 바꿈 */
function toSlimes(st, D, spec) {
  const [ns, ts = '0'] = spec.split(':'), n = Number(ns), tiers = ts.split('/').map(Number);   // 3:1/1/2 = 왕·왕·신화급
  if (arg('slimeTalents', '') === 'max') { const b = D.talents.branches.find((x) => x.id === 'slime'); if (b) for (const nd of b.nodes) for (let k = 0; k < (nd.max ?? D.talents.maxRank ?? 1); k++) st.talents.push(nd.id); }
  const seated = st.seats.map((uid) => st.field.find((u) => u.uid === uid)).filter((u) => u && u.kind === 'base');
  const pick = [...seated].sort((a, b) => b.seat - a.seat).slice(0, n);
  for (const [ix, u] of pick.entries()) {
    const tier = tiers[ix % tiers.length];
    if (tier < 0) { st.seats[u.seat] = null; st.field = st.field.filter((x) => x !== u); continue; }   // -1: 그냥 빼기(비교용 — 실패로 두 마리를 잃고 아무것도 안 남은 셈)
    const mate = seated.find((x) => x !== u && x.speciesId !== u.speciesId) ?? u;
    const sl = makeUnit(st, D, { kind: 'weak', speciesId: null, stage: 'adult', parts: [u.speciesId, mate.speciesId], traits: [], slimeTier: tier, king: tier >= 1 });
    Object.assign(sl, { seat: u.seat, gauge: 0, skillT: {}, statusT: {}, ultGauge: 0, temp: [], tactic: null, elCd: 0 });
    sl.slimeGrow = Number(arg('slimeGrow', 0));   // --slimeGrow=N: 그동안 N번 이겨 자란 슬라임
    st.seats[u.seat] = sl.uid; st.field = st.field.filter((x) => x !== u); st.field.push(sl);
  }
  refreshMods(st, D);
}

/** 스테이지 처음부터 끝까지(보통, 실제 생명) */
function fullRun(D, stageId, seed, deckMode, random) {
  const all = D.units.map((u) => u.id), stg = D.stageById[stageId];
  const pool = deckMode === 'best' ? bestDeck(stg, D, all) : deckMode === 'worst' ? bestDeck(stg, D, all, 6, true) : undefined;
  const st = createGauntlet(D, stageId, seed, { spells: spellsFor(D, stageId), pool, ...profileOpts(D) });
  const sr = makeRng(seed + 17);
  if (random) shuffleSeats(st, D, sr);
  let guard = 0;
  while (st.phase !== 'ended' && guard++ < 200) {
    let g = 0;
    while (st.phase === 'fight' && g++ < 4000) step(st, D);
    if (st.phase !== 'regroup') break;
    if (st.offer && !st.offer.taken) botPick(st, D);
    botRegroup(st, D);
    if (random) shuffleSeats(st, D, sr);
    nextEncounter(st, D);
  }
  return { clear: st.result === 'clear', enc: st.enc, total: st.plan.length };
}

function one(mode, stageId) {
  const D = dataWith(arg('set', ''));
  const runs = +arg('runs', 40), random = arg('seats', '') === 'random';
  if (mode === 'boss') {
    const tiers = arg('tiers', 'normal,hard,hardcore,god').split(',');
    const R = D.raid.bosses[D.stageById[stageId].boss];
    const out = { stage: stageId, boss: D.stageById[stageId].boss };
    for (const dk of arg('decks', 'good,bad').split(',')) {   // starter = 새로 시작한 사람의 기본 덱(config.roster.starter)
      // --cache=폴더 : 보스 직전 상태를 저장해 두고 다시 씀(보스 값만 바꿔 볼 때 빠름. 앞 교전 값을 바꿨으면 폴더를 새로)
      const cdir = arg('cache', null), cf = cdir && `${cdir}/${stageId}.${dk}.${runs}${random ? '.rand' : ''}.bin`;
      let snaps;
      if (cf && existsSync(cf)) snaps = deserialize(readFileSync(cf));
      else { snaps = []; for (let i = 1; i <= runs; i++) { const s = snapshot(D, stageId, dk === 'starter' ? undefined : R[dk], i * 7919, random); if (s) snaps.push(s); } if (cf) { mkdirSync(cdir, { recursive: true }); writeFileSync(cf, serialize(snaps)); } }
      for (const t of tiers) { let w = 0; snaps.forEach((s, i) => { w += fightFrom(s, D, 1000 + i * 31, t) ? 1 : 0; }); out[`${t}.${dk}`] = Math.round((w / Math.max(1, snaps.length)) * 100); }
      out[`n.${dk}`] = snaps.length;
      { const sg = [0, 0, 0, 0, 0]; for (const s of snaps) for (const u of [...s.field, ...s.bench]) if (u && u.kind === 'base' && u.stage === 'spirit') sg[(u.stats?.grade ?? 2) - 1]++; out[`sg.${dk}`] = sg; }
    }
    return out;
  }
  const deck = arg('deck', 'starter');
  let clear = 0, enc = 0, total = 0; const reach = {};
  for (let i = 1; i <= runs; i++) { const r = fullRun(D, stageId, i * 7919, deck, random); clear += r.clear ? 1 : 0; enc += r.enc; total = r.total; reach[r.enc] = (reach[r.enc] ?? 0) + 1; }
  return { stage: stageId, deck, clear: Math.round((clear / runs) * 100), avgEnc: +(enc / runs).toFixed(1), total, reach };
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const mode = argv[0];
  if (arg('one', null)) { console.log(JSON.stringify(one(mode, arg('one')))); process.exit(0); }
  const D = dataWith(arg('set', ''));
  const stages = arg('stage', '') ? arg('stage').split(',') : D.stages.map((s) => s.id);
  const jobs = +arg('jobs', cpus().length);
  const pass = argv.filter((a) => a !== mode && !a.startsWith('--stage=') && !a.startsWith('--jobs='));
  const results = []; let next = 0;
  await new Promise((done) => {
    let running = 0;
    const launch = () => {
      if (next >= stages.length && running === 0) return done();
      while (running < jobs && next < stages.length) {
        const id = stages[next++]; running++;
        const p = spawn(process.execPath, [fileURLToPath(import.meta.url), mode, ...pass, `--one=${id}`]);
        let buf = ''; p.stdout.on('data', (d) => (buf += d)); p.stderr.on('data', (d) => process.stderr.write(d));
        p.on('close', () => { try { const r = JSON.parse(buf.trim().split('\n').at(-1)); results.push(r); console.log(JSON.stringify(r)); } catch { console.error('실패', id, buf); } running--; launch(); });
      }
    };
    launch();
  });
}
