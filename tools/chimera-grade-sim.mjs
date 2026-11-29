// 키메라 등급 힘 재기(2026-11-29). 보스 직전 상태에서 가장 튼튼한 한 마리를
// 이야기 키메라(기본 곰범)의 등급 1~5로 바꿔 끼우고 보스 첫 도전 승률을 잼.
// none = 바꾸지 않음, old = 등급 규칙을 끈 예전 키메라.
//  node tools/chimera-grade-sim.mjs [--runs=16] [--tiers=hard] [--stage=forest-1,...] [--deck=good] [--recipe=bear_tiger] [--jobs=8]
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dataWith, snapshot, fightFrom } from './hard-sim.mjs';
import { makeUnit } from '../src/logic/battle.js';

const argv = process.argv.slice(2);
const arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const VARIANTS = ['none', 'old', 'g1', 'g2', 'g3', 'g4', 'g5'];

function recipeOf(D) {
  const id = arg('recipe', 'bear_tiger');
  return D.recipeById?.[id] ?? D.recipes.find((r) => !r.auto) ?? D.recipes[0];
}

function swapIn(snap, D, g) {
  const st = structuredClone(snap);
  const cand = st.field.filter((u) => u.seat != null && st.seats[u.seat] === u.uid).sort((a, b) => b.maxHp - a.maxHp)[0];
  if (!cand) return null;
  const r = recipeOf(D);
  if (!r?.parts) return null;
  const u = makeUnit(st, D, { kind: 'chimera', speciesId: r.id, stage: 'adult', parts: [...r.parts], traits: (cand.traits ?? []).map((t) => ({ ...t })), ...(g ? { grade: g } : {}) });
  Object.assign(u, { tactic: cand.tactic ?? null, gauge: 0, ultGauge: 0, elCd: 0, skillT: {}, statusT: {}, seat: cand.seat, soul: cand.soul });
  st.field = st.field.map((x) => (x === cand ? u : x));
  st.seats[cand.seat] = u.uid;
  return st;
}

function countMade(snaps) {
  let n = 0, made = 0;
  for (const s of snaps) {
    n++;
    const ch = [...(s.field ?? []), ...(s.bench ?? [])].filter((u) => u && u.kind === 'chimera').length;
    if (ch) made++;
  }
  return { n, made };
}

function one(stageId) {
  const D = dataWith(arg('set', '')), Doff = dataWith(['config.chimeraGrade.on=false', arg('set', '')].filter(Boolean).join(','));
  const runs = +arg('runs', 16), tiers = arg('tiers', 'hard').split(','), dk = arg('deck', 'good');
  const R = D.raid.bosses[D.stageById[stageId].boss];
  const snaps = [];
  for (let i = 1; i <= runs; i++) { const s = snapshot(D, stageId, dk === 'starter' ? undefined : R[dk], i * 7919, false); if (s) snaps.push(s); }
  const out = { stage: stageId, n: snaps.length, ...countMade(snaps), recipe: recipeOf(D).id };
  for (const v of VARIANTS) {
    const DD = v === 'old' ? Doff : D;
    const g = v.startsWith('g') ? +v.slice(1) : null;
    const list = snaps.map((s) => (v === 'none' ? s : swapIn(s, DD, g))).filter(Boolean);
    for (const t of tiers) { let w = 0; list.forEach((s, i) => { w += fightFrom(s, DD, 1000 + i * 31, t) ? 1 : 0; }); out[`${t}.${v}`] = Math.round((w / Math.max(1, list.length)) * 100); }
  }
  return out;
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  if (arg('one', null)) { console.log(JSON.stringify(one(arg('one')))); process.exit(0); }
  const D = dataWith('');
  const stages = arg('stage', '') ? arg('stage').split(',') : D.stages.map((s) => s.id);
  const jobs = +arg('jobs', Math.min(8, cpus().length));
  const pass = argv.filter((a) => !a.startsWith('--stage=') && !a.startsWith('--jobs='));
  let next = 0, running = 0;
  await new Promise((done) => {
    const launch = () => {
      if (next >= stages.length && running === 0) return done();
      while (running < jobs && next < stages.length) {
        const id = stages[next++]; running++;
        const p = spawn(process.execPath, [fileURLToPath(import.meta.url), ...pass, `--one=${id}`]);
        let buf = ''; p.stdout.on('data', (d) => (buf += d)); p.stderr.on('data', (d) => process.stderr.write(d));
        p.on('close', () => { try { console.log(JSON.stringify(JSON.parse(buf.trim().split('\n').at(-1)))); } catch { console.error('실패', id, buf); } running--; launch(); });
      }
    };
    launch();
  });
}
