// The same choreography is used for story, daily, endless and arena encounters.
// The game decides hits and participants. These profiles only describe their art.
// Optional replacement art is loaded only for the active map. Missing files
// fall back to the game's original background in both the field and cut-in.
export const stageArt = { 'forest-2': 'storm-marsh' };
export const backdrop = sc => {
  const key = stageArt[sc.art];
  return key && sc.textures.exists(key) ? key : 'bg-' + sc.art;
};
export const climates = {
  'forest-1': ['grove', 0xbaff76, 0xffe7a0, 644, 225],
  'forest-2': ['rain', 0x75eaff, 0xe5fbff, 515, 110],
  'forest-3': ['moon', 0x84baff, 0xb9e8ff, 885, 93],
  'stage-4': ['sand', 0xffb94f, 0xffdb9b, 320, 240],
  'stage-5': ['ice', 0x53dfff, 0xffffff, 637, 351],
  'stage-6': ['storm', 0xae93ff, 0xaff0ff, 790, 190],
  'stage-7': ['lava', 0xff5c18, 0xffba57, 670, 163],
  'stage-8': ['mist', 0x65ffa9, 0xa2ffd2, 850, 316],
  'stage-9': ['wisp', 0x6edefd, 0x76ace4, 628, 292],
  'stage-10': ['rift', 0xcb73ff, 0xe5a2ff, 640, 366],
  'stage-11': ['crystal', 0x49cbff, 0xccab85, 655, 284],
  'stage-12': ['heart', 0xff862e, 0xffce62, 684, 277],
  'stage-13': ['rupture', 0xff3c2a, 0xffa837, 650, 284],
  arena: ['arena', 0xfdd172, 0xffdfae, 640, 335],
};
export const roleInk = { bruiser: 0x52dbff, skirm: 0xffb039, ranged: 0xffda6e, support: 0x72ffb6, enemy: 0xff626e };
export const motifs = {
  bear: ['bastion', 0x48bcff], dog: ['ward', 0x66ffe7], bison: ['rush', 0xff9237],
  bighorn: ['wall', 0x7fe4ff], ant: ['lances', 0xffb93a], frog: ['quake', 0x91fd44],
  tiger: ['pounce', 0xffae32], wolf: ['fang', 0x87baff], eagle: ['bolt', 0x59eeff],
  crow: ['ray', 0xffdf73], fox: ['vortex', 0xff75bb], snake: ['coil', 0x6bf7be],
  rabbit: ['moon', 0xc098ff], monkey: ['snare', 0xffda53], rooster: ['dawn', 0x77ffa2],
  grasshopper: ['anthem', 0x7efecc],
};
export function signature(u, kind) {
  const parts = u.kind === 'chimera' ? u.parts : [u.speciesId];
  const id = parts?.includes(kind) ? kind : parts?.[0];
  const second = parts?.find(k => k !== id);
  const [motion, ink] = motifs[id] ?? ['fang', 0xffb34a];
  const [echo, accent] = motifs[second] ?? [null, 0xffedb5];
  return { id, motion, ink, echo, accent };
}

export function partners(state, u, ev, bonds) {
  const valid = x => x && x !== u && !x.down && !x.resting && x.hp > 0;
  // Explicit follow-ups always take priority over a cosmetic bond cameo.
  if (ev.type === 'clashUlt') return (ev.join ?? []).flatMap(j => {
    const unit = state.field.find(x => x.uid === j.uid);
    return valid(unit) ? [{ unit, kind: j.kind, name: j.kind === 'chase' ? '합동 추격' : '회복 합창' }] : [];
  });
  for (const { bond, units } of bonds) {
    if (bond.kind === 'clash' || !Object.values(units).includes(u)) continue;
    const unit = Object.values(units).find(valid);
    if (unit) return [{ unit, name: bond.name, kind: 'bond' }];
  }
  // A spirit and its own fusion use a shared visual motif. This grants no
  // bond stats, discovery, extra hit or cooldown change.
  const unit = state.field.find(x => valid(x) && (
    (x.kind === 'chimera' && u.stage === 'spirit' && x.parts?.includes(u.speciesId)) ||
    (u.kind === 'chimera' && x.stage === 'spirit' && u.parts?.includes(x.speciesId))));
  return unit ? [{ unit, name: '영물 공명', kind: 'echo' }] : [];
}

export function travel(unit, movement, distance) {
  const wing = unit.parts?.some(id => ['eagle', 'crow'].includes(id));
  const peak = movement === 'fly' || wing ? 97 : movement === 'jump' ? 74 :
    ['tiger', 'wolf'].includes(unit.speciesId) || unit.parts?.includes('tiger') ? 41 : 0;
  return { lift: Math.min(peak, Math.abs(distance) * .43), speed: peak ? 575 : 505 };
}
