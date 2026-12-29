// The same choreography is used for story, daily, endless and arena encounters.
// The game decides hits and participants. These profiles only describe their art.
// Optional replacement art is loaded only for the active map. Missing files
// fall back to the game's original background in both the field and cut-in.
// (2026-12-25) 2번 습지도 세 갈래 길 새 배경(bg-forest-2)으로 바꿈: 지금은 대신 쓰는 그림이 없음
export const stageArt = {};
export const backdrop = sc => {
  const key = stageArt[sc.art];
  if (key && sc.textures.exists(key)) return key; const open = 'bg-hanta-' + sc.stageId;      // 한타 전장이면 싸우는 그 바닥
  return sc.hantaHere && sc.textures.exists(open) ? open : 'bg-' + sc.art;
};
export const climates = {
  'forest-1': ['grove', 0xbaff76, 0xffe7a0, 644, 225],
  'forest-2': ['rain', 0x75eaff, 0xe5fbff, 515, 141],
  'forest-3': ['moon', 0x84baff, 0xb9e8ff, 853, 141],
  'stage-4': ['sand', 0xffb94f, 0xffdb9b, 693, 176],
  'stage-5': ['ice', 0x53dfff, 0xffffff, 637, 351],
  'stage-6': ['storm', 0xae93ff, 0xaff0ff, 755, 130],
  'stage-7': ['lava', 0xff5c18, 0xffba57, 640, 126],
  'stage-8': ['mist', 0x65ffa9, 0xa2ffd2, 677, 133],
  'stage-9': ['wisp', 0x6edefd, 0x76ace4, 728, 190],
  'stage-10': ['rift', 0xcb73ff, 0xe5a2ff, 640, 366],
  'stage-11': ['crystal', 0x49cbff, 0xccab85, 655, 215],
  'stage-12': ['heart', 0xff862e, 0xffce62, 640, 170],
  'stage-13': ['rupture', 0xff3c2a, 0xffa837, 643, 170],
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

// Portraits represent participants in this cast, never passive bonds.
export function partners(state, u, ev) {
  if (ev.type !== 'clashUlt') return [];
  const seen = new Set([u.uid]);
  const crew = [];
  for (const { uid, kind } of ev.join ?? []) {
    if (seen.has(uid) || !['chase','chorus'].includes(kind)) continue;
    const unit = state.field.find(x => x.uid === uid);
    if (!unit || unit.down || unit.resting || !(unit.hp > 0)) continue;
    seen.add(uid);
    crew.push({ unit, kind, name: kind === 'chase' ? '합동 추격' : '회복 합창' });
    if (crew.length === 2) break;
  }
  return crew;
}

// One existing basic attack, one delivery. Never restart a run mid-stride.
export function huntingMove(u, ev) {
  if (!['a1','a2'].includes(ev.move) || !['ranged','skirm'].includes(ev.style)) return null;
  const id = (u.parts ?? [u.speciesId]).find(k => ['fox','wolf','tiger'].includes(k));
  if (!id) return null;
  if (ev.style === 'ranged') return 'shot';      // 원거리 딜러는 제자리에서 쏘기만, 근접 딜러는 달려가서 치기만(2026-12-25)
  return id === 'wolf' ? 'bite' : 'claw';
}

export function travel(unit, movement, distance) {
  const wing = unit.parts?.some(id => ['eagle', 'crow'].includes(id));
  const peak = movement === 'fly' || wing ? 63 : movement === 'jump' ? 48 :
    ['fox','tiger','wolf'].includes(unit.speciesId) || unit.parts?.includes('tiger') ? 26 : 0;
  return { lift: Math.min(peak, Math.abs(distance) * .24), speed: peak ? 438 : 400 };
}
