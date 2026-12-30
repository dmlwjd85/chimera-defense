// 맛보기(2026-12-30 트리플A 시안 2): 처음 하는 사람이 오프닝 다음에 1분 동안, 지구본이 보여 주는 앞날에서 진키메라 해태로 파괴의 왕과 싸워 봄 → 앞날이 깨지며 해태가 강아지와 어린 양으로 갈라짐 → 1스테이지.
//  '맛보기(Taste of Power)': 처음에 끝의 힘을 잠깐 쥐여 주고 거두어, 되찾는 것을 목표로 만듦. 1분을 넘기지 않음(오래 쥐여 주면 어린 동물이 약해 보임)
//  해태인 까닭: 개와 큰뿔양은 처음 덱에 있어서 1스테이지에서 바로 다시 만들 수 있음(곰·호랑이는 한참 뒤에 만남). 구미호와 옥토끼도 처음 덱의 여우·토끼
// 여기는 팀과 세기만. 차례와 연출은 scenes/prologue.js. 지지도 이기지도 않음(정해진 때에 끝남)
import { createGauntlet, startEncounter, autoSeat, refreshMods } from './gauntlet.js';
import { makeUnit } from './battle.js';
import { kitOf } from './kits.js';

export const PROLOGUE = {
  stage: 'stage-13', boss: 'destroyer', hero: ['dog', 'bighorn'],
  team: [{ parts: ['dog', 'bighorn'] }, { sp: 'fox' }, { sp: 'rabbit' }],          // 막는 해태 · 때리는 구미호 · 돕는 옥토끼
  dmg: 1.7, hp: 3.4, foe: 0.42, bossHp: 21000, floor: 0.36, keep: 0.42,          // 우리 화력·체력 배수 · 적 공격 배수 · 보스 체력 · 보스가 더 안 깎이는 자리 · 우리가 더 안 다치는 자리
  sec: 46,          // 이어치기 두 번과 합체기를 보고도 남는 시간(화면 초)
};
/** 맛보기에 쓰는 그림: 우리 동물(키메라 id · 부모) */
export function prologueKinds(data) { const L = []; for (const q of PROLOGUE.team) { if (q.parts) L.push(idOf(data, q.parts), ...q.parts); else L.push(q.sp); } return [...new Set(L.filter(Boolean))]; }
const idOf = (data, parts) => (data.recipeByPair[[...parts].sort().join('+')] ?? data.recipeByPair[parts.join('+')])?.id;
/** 맛보기를 할 사람: 아직 아무 스테이지도 안 깬 새 기록에서 한 번만 */
export const prologueDue = (save) => !!save && !save.prologueSeen && !save.tutorialDone && !Object.values(save.stages ?? {}).some((q) => q?.cleared) && !save.runSave;
export function prologueState(data, seed = 11) {
  const P = PROLOGUE, s = createGauntlet(data, P.stage, seed, { pool: prologueKinds(data).filter((id) => data.unitById[id]) }); s.prologue = true;
  const us = P.team.map((q) => makeUnit(s, data, q.parts ? { kind: 'chimera', speciesId: idOf(data, q.parts), parts: [...q.parts], stage: 'adult', grade: 6, traits: [] } : { kind: 'base', speciesId: q.sp, stage: 'spirit', grade: 5, parts: null, traits: [] }));
  for (const u of us) Object.assign(u, { tactic: null, gauge: 0, ultGauge: 0, elCd: 0, skillT: {}, statusT: {} });
  s.field = us; s.bench = s.bench.map(() => null); s.seats = autoSeat(s, us); s.seats.forEach((id, i) => { const u = us.find((x) => x.uid === id); if (u) u.seat = i; }); refreshMods(s, data);
  s.enc = s.plan.length - 1; s.prelude = false; s.tutorial = false; s.spells = []; s.gold = 0; startEncounter(s, data); strengthen(s, data); s.rb = null; return s;          // 번쩍이는 친구 거들기는 여기서 안 가르침(이어치기 하나만)
}
/** 세기 맞춤(교전이 열린 직후 한 번): 크게 치고 덜 아프게 */
function strengthen(s, data) {
  for (const u of s.field) u.kitCd = Object.fromEntries((kitOf(u, data)?.active ?? []).filter((q) => q.slot === 'X' || q.slot === 'E').map((q) => [q.key, 9999]));          // 큰 기술은 연출이 부를 때까지 아껴 둠
  const P = PROLOGUE; for (const u of s.field) { u.maxHp = Math.round(u.maxHp * P.hp); u.hp = u.maxHp; u.stats = { ...u.stats, damage: u.stats.damage * P.dmg }; }
  for (const e of s.enemies) { e.attack = Math.max(1, Math.round(e.attack * P.foe)); if (e.id === P.boss) e.hp = e.maxHp = P.bossHp; else e.hp = e.maxHp = Math.round(e.maxHp * 0.6); }
}
/** 아껴 둔 큰 기술을 지금 쓰게 함 */
export function prologueFire(s, u, slot = 'X') { if (!u) return; const k = Object.keys(u.kitCd ?? {}); for (const q of k) u.kitCd[q] = q === slot || q.startsWith(slot + ':') ? 0 : Math.max(u.kitCd[q] ?? 0, s.time + 4); for (const q of ['Q', 'W', 'E']) if (slot !== q) for (const sp of u.parts ?? [u.speciesId]) u.kitCd[q + ':' + sp] = Math.max(u.kitCd[q + ':' + sp] ?? 0, s.time + 3); u.gauge = 1; u.beatN = 99; }
/** 매 장면: 우리는 안 쓰러지고 보스는 다 안 깎임(끝은 연출이 정함) */
export function prologueHold(s) {
  const P = PROLOGUE, b = s.enemies.find((e) => e.id === P.boss); if (b && b.hp < b.maxHp * P.floor) b.hp = b.maxHp * P.floor; for (const u of s.field) { if (u.hp < u.maxHp * P.keep) u.hp = u.maxHp * P.keep; u.down = false; u.resting = false; }
  const g = s.hanta?.gate; if (g) { g.u.hp = Math.max(g.u.hp, g.u.max * 0.8); g.e.hp = Math.max(g.e.hp, g.e.max * 0.7); } return b;
}
