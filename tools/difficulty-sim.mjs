// 난이도 점검(2026-12-17 사용자 "이것 때문에 쉬워지지 않게 난이도 점검 … 머리 쓰면서 깨는 맛"): 리더 스킬 켬/끔, 생각한 플레이/막 한 플레이를
// 같은 씨앗으로 나란히 재는 봇. 칸(스테이지 × 난이도 × 성장 × 플레이 × 리더)마다 따로 프로세스를 띄워 함께 돌림.
//  node tools/difficulty-sim.mjs --stage=forest-3,stage-5 [--tier=normal,hard] [--profile=fresh,mid,high,maxed] [--play=smart,plain,sloppy]
//                                [--leader=off,none,fit,<종 id>,all] [--runs=16] [--set=경로=값,...] [--jobs=4] [--table]
//  성장(profile): fresh = 새 계정 · mid = 종 Lv3·별 20개·정 2 · high = 종 Lv6·별 45개·정 4 · maxed = 종 Lv10·별 전부·정 5
//  플레이(play):  smart = 그 스테이지 추천 덱 + 진형 맞수 자리 + 표적 찍기 + 톡 응원 / plain = 시작 덱 + 추천 자리 + 표적 찍기 / sloppy = 안 맞는 덱 + 아무 자리 + 표적 안 찍음
//  리더(leader):  off = 리더(소울펫) 없음 · none = 리더는 세웠지만 팀 전체 리더 스킬만 끔(리더 스킬이 들어오기 전) · fit = 덱 첫 동물 · <id> = 그 동물(덱에 없으면 마지막 칸과 바꿈)
//                 -<id> = 그 동물을 리더로 세우되 리더 스킬만 끔 · all = 16마리 모두 켬 · -all = 16마리 모두 끔(둘을 나란히 돌려 견줌)
//  --set 은 hard-sim.mjs와 같음(파일은 안 바꾸고 읽은 데이터만 덮어씀). 결과: 칸마다 한 줄 JSON(클리어 %, 평균 도달 교전/전체, 남은 생명, 쓰러짐).
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dataWith } from './hard-sim.mjs';
import { createGauntlet, autoRun } from '../src/logic/gauntlet.js';
import { bestDeck } from '../src/logic/matchup.js';

const argv = process.argv.slice(2);
const arg = (k, d) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;

const PROFILE = { fresh: { lv: 0, stars: 0, favor: 0 }, mid: { lv: 3, stars: 20, favor: 2 }, high: { lv: 6, stars: 45, favor: 4 }, maxed: { lv: 10, stars: 999, favor: 5 } };

/** 별 n개를 슬라임 가지를 뺀 여섯 가지에 고르게(가지마다 앞 별부터 한 등급씩) */
export function talentsFor(D, stars) {
  const lines = D.talents.branches.filter((b) => b.id !== 'slime').map((b) => b.nodes.flatMap((n) => Array(n.max ?? D.talents.maxRank ?? 1).fill(n.id)));
  const out = [];
  for (let k = 0; out.length < stars && lines.some((l) => l[k]); k++) for (const l of lines) if (l[k] && out.length < stars) out.push(l[k]);
  return out;
}

export function runCell(D, OFF, cell, runs) {
  const P = PROFILE[cell.profile] ?? PROFILE.fresh;
  const stage = D.stageById[cell.stage], all = D.units.map((u) => u.id);
  const base = cell.play === 'smart' ? bestDeck(stage, D, all) : cell.play === 'sloppy' ? bestDeck(stage, D, all, 6, true) : [...D.config.roster.starter];
  const skillOff = cell.leader === 'none' || cell.leader.startsWith('-');   // '-fox' = 여우를 리더로 세우되 팀 전체 리더 스킬만 끔(같은 덱·같은 씨앗으로 견줌)
  const want = cell.leader.replace(/^-/, '');
  const leaderId = cell.leader === 'off' ? null : want === 'none' || want === 'fit' ? base[0] : want;
  const pool = leaderId && !base.includes(leaderId) ? [...base.slice(0, 5), leaderId] : base;
  const data = skillOff ? OFF : D;
  const spells = (D.config.spells?.list ?? []).slice(0, 1 + D.stages.findIndex((s) => s.id === cell.stage)).map((s) => s.id);
  const levels = P.lv ? Object.fromEntries(D.units.map((u) => [u.id, P.lv])) : undefined;
  const favor = P.favor ? Object.fromEntries(D.units.map((u) => [u.id, P.favor])) : undefined;
  const talents = P.stars ? talentsFor(D, P.stars) : undefined;
  const tier = cell.tier === 'hardcore' || cell.tier === 'god' ? cell.tier : undefined;
  let clear = 0, enc = 0, life = 0, downs = 0, total = 0, time = 0, wins = 0; const reach = {};
  for (let i = 1; i <= runs; i++) {
    const st = createGauntlet(data, cell.stage, i * 7919, { hard: cell.tier === 'hard', tier, godRule: 'none', spells, pool, levels, favor, talents, soul: leaderId ? { id: leaderId, favor: P.favor, path: null } : undefined });
    if (cell.play === 'smart') { st.botSeat = 'smart'; st.cheerBot = true; }
    else if (cell.play === 'sloppy') { st.botSeat = 'random'; st.noCommandBot = true; }
    else st.botSeat = 'auto';
    autoRun(st, data);
    total = st.plan.length;
    const done = st.result === 'clear';
    if (done) clear++;
    const got = done ? total : st.enc;   // 이긴 교전 수(깨면 전체)
    enc += got; life += Math.max(0, st.life); downs += st.downs; time += st.time; reach[got] = (reach[got] ?? 0) + 1; wins += st.wins ?? 0;
  }
  return { ...cell, runs, clear: Math.round((clear / runs) * 100), enc: +(enc / runs).toFixed(2), total, life: +(life / runs).toFixed(2), downs: +(downs / runs).toFixed(1), wins: +(wins / runs).toFixed(2), sec: Math.round(time / runs), reach };
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const sets = arg('set', '');
  if (arg('cell', null)) {
    const D = dataWith(sets), OFF = dataWith(sets); OFF.config = { ...OFF.config, leader: null };
    console.log(JSON.stringify(runCell(D, OFF, JSON.parse(arg('cell')), +arg('runs', 16))));
    process.exit(0);
  }
  const D = dataWith(sets);
  const list = (k, d) => arg(k, d).split(',').filter(Boolean);
  const leaders = list('leader', 'off').flatMap((l) => (l === 'all' ? D.units.map((u) => u.id) : l === '-all' ? D.units.map((u) => '-' + u.id) : [l]));
  const cells = [];
  for (const stage of list('stage', 'forest-3')) for (const tier of list('tier', 'normal')) for (const profile of list('profile', 'fresh')) for (const play of list('play', 'smart')) for (const leader of leaders) cells.push({ stage, tier, profile, play, leader });
  const jobs = +arg('jobs', cpus().length), runs = arg('runs', '16');
  const results = Array(cells.length); let next = 0;
  await new Promise((done) => {
    let running = 0;
    const launch = () => {
      if (next >= cells.length && running === 0) return done();
      while (running < jobs && next < cells.length) {
        const ix = next++; running++;
        const p = spawn(process.execPath, [fileURLToPath(import.meta.url), `--cell=${JSON.stringify(cells[ix])}`, `--runs=${runs}`, `--set=${sets}`]);
        let buf = ''; p.stdout.on('data', (d) => (buf += d)); p.stderr.on('data', (d) => process.stderr.write(d));
        p.on('close', () => { try { results[ix] = JSON.parse(buf.trim().split('\n').at(-1)); if (!argv.includes('--table')) console.log(JSON.stringify(results[ix])); } catch { console.error('실패', JSON.stringify(cells[ix]), buf); } running--; launch(); });
      }
    };
    launch();
  });
  if (argv.includes('--table')) for (const r of results) if (r) console.log(`${r.stage.padEnd(9)} ${r.tier.padEnd(8)} ${r.profile.padEnd(6)} ${r.play.padEnd(6)} 리더 ${String(r.leader).padEnd(11)} 클리어 ${String(r.clear).padStart(3)}%  교전 ${r.enc.toFixed(2).padStart(5)}/${r.total}  생명 ${r.life.toFixed(2)}  쓰러짐 ${String(r.downs).padStart(4)}  ${r.sec}초`);
}
