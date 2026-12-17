// 리더 스킬 견주기: node tools/leader-sim.mjs [runs=20] [--stage=stage-4] [--hard] [--favor=0] [--lv=1] [--only=fox,tiger]
// 리더마다 같은 덱·같은 시드로 '리더 스킬 켬/끔' 클리어율과 평균 교전 수를 나란히 보여 줌(봇 자동 플레이).
// 끔 = 리더 본인 보너스(처치 기세·정)는 그대로 두고 팀 전체 리더 스킬만 뺀 판.
import { loadData } from './sim.mjs';
import { createGauntlet, autoRun } from '../src/logic/gauntlet.js';
import { leaderSkill } from '../src/logic/leader.js';

const args = process.argv.slice(2);
const runs = +(args.find((a) => /^\d+$/.test(a)) ?? 20);
const hard = args.includes('--hard');
const stage = args.find((a) => a.startsWith('--stage='))?.slice(8) ?? 'stage-4';
const favor = +(args.find((a) => a.startsWith('--favor='))?.slice(8) ?? 0);
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const lv = +(args.find((a) => a.startsWith('--lv='))?.slice(5) ?? 0);   // 동물 레벨(메타 성장). 기본 덱 Lv1은 뒤쪽 교전에서 막혀 차이가 안 보임 → 3~5쯤으로 견줌
const ON = loadData(), OFF = loadData();
OFF.config = { ...OFF.config, leader: null };
const spells = (ON.config.spells?.list ?? []).slice(0, 1 + ON.stages.findIndex((s) => s.id === stage)).map((s) => s.id);
const starter = ON.config.roster.starter;
const play = (D, id) => {
  let clear = 0, enc = 0, life = 0;
  for (let i = 1; i <= runs; i++) {
    const pool = [id, ...starter.filter((x) => x !== id)].slice(0, 6);
    const levels = lv ? Object.fromEntries(D.units.map((x) => [x.id, lv])) : undefined;
    const st = createGauntlet(D, stage, i * 7919, { hard, spells, pool, levels, soul: { id, favor, path: null } });
    autoRun(st, D);
    if (st.result === 'clear') clear++;
    enc += st.enc; life += st.life;
  }
  return { clear: Math.round((clear / runs) * 100), enc: (enc / runs).toFixed(1), life: (life / runs).toFixed(1) };
};
console.log(`${stage}${hard ? ' (하드)' : ''} · ${runs}판 · 정 ♥${favor}${lv ? ` · Lv${lv}` : ''}`);
for (const u of ON.units) {
  if (only && !only.includes(u.id)) continue;
  const a = play(OFF, u.id), b = play(ON, u.id), sk = leaderSkill(ON, u.id, favor);
  console.log(`${u.name.padEnd(4, '　')} ${sk.name.padEnd(7, '　')} 끔 ${String(a.clear).padStart(3)}% (${a.enc}교전, 생명 ${a.life})  →  켬 ${String(b.clear).padStart(3)}% (${b.enc}교전, 생명 ${b.life})`);
}
