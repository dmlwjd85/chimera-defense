// 누가 무엇을 쏘는가(그림 이름). 종 고유 → 키메라는 섞인 원거리 부모 것 → 속성. 화면과 시험이 같이 씀
const OWN = {
  fox: 'foxfire', fox_spirit: 'violet', crow: 'crow', crow_spirit: 'sunfire', eagle: 'eagle', eagle_spirit: 'bolt', monkey: 'peach', monkey_spirit: 'slash',
  rabbit: 'carrot', rabbit_spirit: 'moon', rooster: 'note', rooster_spirit: 'song', grasshopper: 'duet', grasshopper_spirit: 'chirp', frog: 'water', frog_spirit: 'water',
  snake: 'venom', snake_spirit: 'pearl',
  phoenix: 'fire', thunderbird: 'bolt', cheese_thief: 'cheese', jackalope: 'carrot', bullfrog: 'water',
};
// 졸개들이 쏘는 것(2026-12-25)
const FOE = { pinecone: 'cone', cactus: 'needle', toad: 'potion', imp: 'hex', gargoyle: 'rock', flying: 'pollen', bat: 'sonic', wisp: 'foxfire', healer: 'leaf', pumpkin: 'fire' };
const EL = { fire: 'fire', water: 'water', wind: 'gale', earth: 'rock', thunder: 'bolt', moon: 'moon', grass: 'leaf', light: 'star' };
export function shotOf(u) {
  const id = u?.speciesId ?? u?.id;
  if (!u?.speciesId && FOE[u?.skin ?? id]) return FOE[u.skin ?? id];
  if (u?.stage === 'spirit' && OWN[id + '_spirit']) return OWN[id + '_spirit'];
  if (OWN[id]) return OWN[id];
  const p = (u?.parts ?? []).find((k) => OWN[k]); if (p) return OWN[p];
  return EL[u?.stats?.element ?? u?.element] ?? (u?.speciesId ? 'star' : 'dusk');
}
/** 한 번에 몇 발: 까마귀·독수리는 깃털 세 발, 원숭이·토끼는 두 발(강타일 때) */
export const shotCount = (row, strong) => (!strong ? 1 : ['crow', 'eagle', 'sunfire', 'note', 'duet', 'needle', 'pollen', 'venom'].includes(row) ? 3 : ['peach', 'carrot', 'cheese', 'cone', 'potion'].includes(row) ? 2 : 1);
