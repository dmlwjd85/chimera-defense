import { storyOf } from './stageStory.js';

// Each seal is a cosmetic challenge. Read existing end-of-run evidence only.
// A parent inside a chimera counts towards a species pair, never a spirit.
const grown = (team, id) => team.some(u =>
  (u.speciesId === id && ['adult','spirit'].includes(u.stage)) || (u.kind === 'chimera' && u.parts?.includes(id)));
const airTeam = t => Number(grown(t, 'fox')) + Number(grown(t, 'crow'));
const spirit = u => u.stage === 'spirit' && u.kind === 'base';
const mix = u => u.kind === 'chimera';
const stages = {
  'forest-1': ['첫 돌진을 막아라', '앞에서 버티는 동안 합성한 동물로 보호막을 깨세요.',
    '보스 보호막 깨기', s => s.bossReview?.firstBreak != null],
  'forest-2': ['하늘을 노려라', '여우와 까마귀를 키워 박쥐왕을 노리세요. 둘을 합친 키메라도 좋아요.',
    '여우·까마귀 성체 이상 출전', (_, t) => airTeam(t) === 2, (_, t) => airTeam(t) + '/2'],
  'forest-3': ['흩어지는 그림자', '표식이 뜨면 아군을 지키고 몰려오는 적은 한꺼번에 쳐요.',
    '토끼를 성체나 영물로 출전', (_, t) => t.some(u => u.speciesId === 'rabbit' && ['adult','spirit'].includes(u.stage))],
  'stage-4': ['해골 군단을 밀어라', '개미가 길을 막고 베짱이가 응원할 때 밀어붙이세요.',
    '개미나 베짱이로 만든 키메라 출전', (_, t) => t.some(u => mix(u) && u.parts?.some(p => ['ant','grasshopper'].includes(p)))],
  'stage-5': ['눈보라 너머로', '들소가 서리 망령을 붙드는 사이 멀리서 공격하세요.',
    '사거리 2 이상 두 마리 출전', (_, t) => t.filter(u => u.stats?.range >= 2).length >= 2],
  'stage-6': ['소환을 끊어라', '까막 사제의 시전을 끊고 필살기를 이어 쓰세요.',
    '직접 이어치기 한 번 성공', s => s.relayRun?.chains >= 1],
  'stage-7': ['용암을 가르는 선봉', '합성한 동물을 일찍 내보내 보호막 깨는 힘을 키워요.',
    '합성 후 두 교전을 뛴 동물 출전', (_, t) => t.some(u => (mix(u) || spirit(u)) && u.practice >= 2)],
  'stage-8': ['독안개 속 생존', '독이 퍼지기 전에 회복할 금화를 남겨 두세요.',
    '쓰러짐 5회 이하로 승리', s => s.downs <= 5, s => (s.downs ?? 0) + '회'],
  'stage-9': ['기사와의 결투', '표식이 뜬 동물을 지켜 한 번도 밀리지 않고 전진하세요.',
    '교전 패배 없이 승리', s => s.losses === 0, s => (s.losses ?? 0) + '패'],
  'stage-10': ['마계의 문을 열어라', '키메라를 일찍 키워 문지기의 보호막을 빠르게 벗겨요.',
    '보스 보호막을 12초 안에 깨기', s => s.bossReview?.firstBreak != null && s.bossReview.firstBreak <= 12],
  'stage-11': ['땅속의 사냥꾼', '땅굴 대왕이 숨으면 근접 공격이 약해져요. 노멀 9전 뒤 까마귀를 골라 보세요.',
    '웅녀 또는 산군 출전', (_, t) => t.some(u => spirit(u) && ['bear','tiger'].includes(u.speciesId))],
  'stage-12': ['왕의 군세를 갈라라', '독수리의 급강하와 키메라의 공격을 함께 쓰세요.',
    '독수리와 키메라 따로 출전', (_, t) => t.some(u => u.kind === 'base' && u.speciesId === 'eagle') && t.some(mix)],
  'stage-13': ['용이 지키는 심장', '뱀 두 마리를 성체로 키워 용을 노리고 키메라와 함께 싸워요.',
    '용과 키메라 함께 출전', (_, t) => t.some(u => spirit(u) && u.speciesId === 'snake') && t.some(mix)],
};

// Show the same check at regroup and settlement. Bench units and guests
// outside the deployed lineup cannot fill a required combat slot.
const lineup = s => (s.field ?? []).filter(u => u && !u.resting && !u.companion);
function inCampaign(s) {
  return s.mode === 'gauntlet' && !s.special && !s.daily && !s.endless && !s.duel && !s.quit;
}
export function challengeLine(s, save) {
  const goal = stages[s.stage?.id];
  if (!goal || !inCampaign(s) || save?.stages?.[s.stage.id]?.spiritSeal) return null;
  const [, , task, ready, count] = goal;
  const team = lineup(s);
  const label = ready(s, team) ? '현재 충족' : '선택 도전';
  return label + '  ·  ' + task + (count ? '  ' + count(s, team) : '');
}
export function sealWon(s) {
  const goal = stages[s.stage?.id];
  return !!goal && inCampaign(s) && !s.lesson && s.result === 'clear' && goal[3](s, lineup(s));
}
export function journey(D, save, id) {
  const st = D.stageById[id], cast = storyOf(D, id)?.animals;
  if (!stages[id] || !st || !cast?.length) return null;
  const [title, tip, task] = stages[id];
  const owned = new Set([...(D.config.roster?.starter ?? []), ...(save.unlockedAnimals ?? [])]);
  return {
    st, title, tip, task, earned: !!save.stages?.[id]?.spiritSeal,
    boss: D.enemyById[st.boss]?.name,
    actors: cast.map(key => ({ unit: D.unitById[key], guest: !owned.has(key) })),
    spells: (D.config.spells?.list ?? []).filter(m => m.stage === id).map(m => m.name),
  };
}
export function nextJourney(D, save, id) {
  const i = D.stages.findIndex(st => st.id === id);
  return i >= 0 && save.stages?.[id]?.cleared && D.stages[i+1] ? journey(D, save, D.stages[i+1].id) : null;
}
export const sealCount = (D, save) => D.stages.filter(st => save.stages?.[st.id]?.spiritSeal).length;
export function mapGuide(D, save) {
  const key = save.mapGuide;
  return key && D.stages.some(st => save.stages?.[st.id]?.spiritSeal && storyOf(D, st.id)?.animals.includes(key)) ? key : null;
}
