import { campaignStage } from './enemyOrders.js';
// Exact enemy IDs, not kin. A pinecone gunner may move like a butterfly
// without sharing its counters. Each entry also has an early roster option.
const chart = {
  normal: ['dog','tiger','wolf'],
  fast: ['dog','eagle','snake'],
  tough: ['rabbit','bear','bison'],
  swarm: ['rooster','frog','bighorn'],
  flying: ['crow','monkey','frog'],
  healer: ['dog','ant','snake'],
  miniboss: ['dog','tiger','wolf'],
  bat: ['fox','crow','eagle'],
  skeleton: ['rabbit','bear','bighorn'],
  ghost: ['rooster','fox','grasshopper'],
  zombie: ['dog','wolf','snake'],
  wisp: ['fox','rooster','grasshopper'],
  burr: ['bighorn','bison','bear'],
  pinecone: ['rabbit','bison','bighorn'],
  mud: ['dog','frog','ant'],
  toad: ['rooster','snake','ant'],
  pumpkin: ['fox','wolf','ant'],
  cactus: ['rooster','frog','snake'],
  scorpion: ['bighorn','bear','bison'],
  snowman: ['dog','snake','wolf'],
  gargoyle: ['fox','rooster','grasshopper'],
  salamander: ['dog','frog','ant'],
  imp: ['crow','eagle','tiger'],
  miner: ['dog','wolf','tiger'],
  boss_boar: ['bighorn','eagle','monkey'],
  boss_bat: ['crow','fox','eagle'],
  boss_shadow: ['rooster','fox','grasshopper'],
  boss_bone: ['bighorn','bear','bison'],
  boss_frost: ['rooster','grasshopper','monkey'],
  boss_lich: ['bighorn','rooster','fox'],
  boss_lava: ['bighorn','bear','bison'],
  boss_witch: ['rabbit','wolf','frog'],
  boss_knight: ['bighorn','bear','bison'],
  boss_gate: ['rooster','bison','bear'],
  boss_mole: ['crow','eagle','fox'],
  overlord: ['fox','bear','rooster'],
  destroyer: ['bighorn','snake','bear'],
};

export const predatorIds = id => chart[id] ?? [];
export const huntMode = s => s?.mode === 'gauntlet' && !s.duel && !s.lesson &&
  (s.huntBattle ?? s.dataRef?.config?.gauntlet?.hanta?.on ?? true);
export const huntPercent = (data, id) => data.enemyById[id]?.boss ? 12 : 20;

// The original hunting multiplier occupies the same slot. Two parents
// cover more targets, they never grant a second damage multiplier.
export function predatorOf(unit, id) {
  if (!unit || unit.companion) return null;
  const choices = chart[id];
  if (!choices) return null;
  if (unit.kind === 'chimera') return unit.parts?.find(k=>choices.includes(k)) ?? null;
  return unit.kind === 'base' && choices.includes(unit.speciesId) ? unit.speciesId : null;
}

// Only use the visible scouting board. Preview.list also contains concealed
// units in hard mode and under the marsh fog.
export function visibleFoes(preview, data) {
  if (!preview || preview.hidden) return [];
  const foes = new Map();
  for (const [i,cell] of (preview.cells ?? []).entries()) {
    if (!cell?.id || !chart[cell.id] || !data.enemyById[cell.id]) continue;
    if (!foes.has(cell.id)) foes.set(cell.id,{id:cell.id, lanes:[]});
    const lanes = foes.get(cell.id).lanes;
    if (!lanes.includes(i%3)) lanes.push(i%3);
  }
  return [...foes.values()].sort((a,b)=>Number(!!data.enemyById[b.id].boss)-Number(!!data.enemyById[a.id].boss));
}

// Distinguish a live counter from a benched or exhausted one. A short
// range chimera cannot inherit the ability to land an airborne basic hit.
export function huntRoster(state, data, enemyId) {
  const foe = data.enemyById[enemyId];
  const row = id => {
    const has = u => u && !u.companion &&
      (u.kind === 'chimera' ? u.parts?.includes(id) : u.kind === 'base' && u.speciesId === id);
    const field = (state?.field ?? []).filter(has);
    const ready = u => !u.resting && !u.down && u.hp > 0;
    const reaches = u => !foe.flying || u.stats.canHitFlying || u.stats.range > 1;
    const active = field.find(u=>ready(u) && reaches(u));
    const bench = (state?.bench ?? []).find(u=>has(u) && ready(u) && reaches(u));
    const unit = active ?? bench ?? field[0];
    const status = active ? '출전 중' : bench ? '대기석' :
      field.some(ready) ? '공중 공격 불가' : unit ? '치료 필요' : '';
    return {id, unit, status, active:!!active};
  };
  return predatorIds(enemyId).map(row).sort((a,b)=>Number(b.active)-Number(a.active));
}


// Boss names are public on the map even when the escort is hidden.
export const requiredPrey = s => campaignStage(s) && !s.prelude && s.plan?.[s.enc]?.boss &&
  chart[s.stage.boss] ? s.stage.boss : null;
export function fieldHunter(s,data) {
  const id=requiredPrey(s);
  return id && s.field.find(u=>s.seats.includes(u.uid) && !u.down && !u.resting && u.hp>0 &&
    predatorOf(u,id) && (!data.enemyById[id].flying || u.stats.canHitFlying || u.stats.range>1));
}
export function huntGuide(s,data,preview) {
  const foes=visibleFoes(preview,data), boss=requiredPrey(s);
  return boss ? [foes.find(e=>e.id===boss) ?? {id:boss}, ...foes.filter(e=>e.id!==boss)] : foes;
}
