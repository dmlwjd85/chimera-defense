// A normal story run has three special drafts (two on the short first map).
// Move an existing draft to the marked fight, never grant a fourth one.
// [fight, title, counterplay, enemies in seat order, seats, story actor index, displaced draft]
const chapters = {
  'forest-1': [
    [6, '새벽의 돌진', '수탉 앞에 방패를 세워요', null, null, 0, 6],
  ],
  'forest-2': [
    [2, '낮게 나는 떼', '비행 적을 칠 친구를 둬요', ['flying','bat'], [3,5], 0, 3],
    [6, '박쥐 호위대', '후열의 박쥐부터 노려요', ['burr','fast','bat','flying'], [1,0,7,5], 1, 6],
  ],
  'forest-3': [
    [4, '달빛 매복', '양쪽에서 올 자객을 막아요', ['fast','fast','normal'], [0,2,4], 0, 3],
    [9, '그림자 술사', '가운데 치유사를 먼저 노려요', ['normal','healer','swarm','fast'], [1,7,4,2]],
  ],
  'stage-4': [
    [3, '해골 방진', '가운데 방패를 돌아가요', ['burr','skeleton','skeleton'], [1,3,5], 0, 3],
    [7, '언덕의 포병', '포수 쪽으로 돌파해요', ['normal','pinecone','skeleton','fast'], [2,6,4,1], 1, 6],
  ],
  'stage-5': [
    [5, '얼음 쐐기', '방패 뒤의 혼불을 노려요', ['tough','ghost','wisp'], [1,4,7], 0, 6],
    [9, '갈라진 빙판', '양 끝의 불꽃을 끊어요', ['wisp','ghost','wisp','normal','fast'], [6,1,8,0,2]],
  ],
  'stage-6': [
    [6, '망자의 기도', '치유사를 향해 이어쳐요', ['healer','ghost','skeleton','normal'], [7,3,5,1], 0, 6],
    [10, '혼불 행렬', '뭉친 뒷줄을 쓸어내요', ['wisp','wisp','skeleton','zombie','fast'], [6,7,8,1,2]],
  ],
  'stage-7': [
    [2, '불씨 추격전', '빠른 적을 앞에서 잡아요', ['fast','fast'], [0,1], 0, 3],
    [9, '잿빛 돌격대', '양옆으로 들어오는 적을 막아요', ['tough','fast','fast','swarm','normal'], [1,0,2,4,7]],
  ],
  'stage-8': [
    [5, '늪의 약초꾼', '버섯 주술사의 회복을 끊어요', ['zombie','healer','swarm'], [1,7,3], 0, 6],
    [9, '독안개 무리', '벌레 떼를 함께 공격해요', ['swarm','swarm','ghost','normal','zombie'], [3,4,5,1,2]],
  ],
  'stage-9': [
    [7, '기사의 결투장', '아래쪽 포수를 먼저 노려요', ['tough','pinecone','skeleton'], [1,8,5], 0, 6],
    [10, '검은 기병대', '전열 세 칸을 지켜요', ['fast','normal','fast','ghost','skeleton'], [0,1,2,4,7]],
  ],
  'stage-10': [
    [3, '세 갈래 습격', '비어 있는 줄을 메워요', ['fast','normal','fast'], [0,1,2], 0, 3],
    [7, '성문 돌파대', '가운데를 단단히 막아요', ['fast','burr','pinecone','normal'], [1,4,7,2]],
  ],
  'stage-11': [
    [3, '땅굴의 습격', '위쪽 자객을 막아요', ['fast','normal','skeleton'], [0,2,5], 0, 3],
    [6, '바위 틈 사냥', '아래쪽으로 파고들어요', ['tough','burr','healer','pinecone'], [0,1,8,3], 1, 6],
    [9, '동굴의 날개', '원거리로 박쥐를 노려요', ['bat','burr','fast','normal'], [5,1,0,4], 'crow', 9],
  ],
  'stage-12': [
    [4, '왕의 궁수대', '독수리로 포수를 노려요', ['normal','pinecone','skeleton'], [1,7,6], 0, 3],
    [9, '옥좌의 수비대', '호위병 뒤의 치유사를 잡아요', ['tough','burr','healer','skeleton','normal'], [0,1,7,5,2]],
  ],
  'stage-13': [
    [2, '첫 균열', '뱀을 지켜 성체로 키워요', ['fast','wisp'], [2,6], 0, 3],
    [6, '용의 시험', '한 줄을 관통해 보세요', ['burr','ghost','pinecone','fast'], [1,4,7,0], 0, 6],
    [10, '심장의 양 날개', '양옆의 비행 적을 잡아요', ['bat','flying','fast','skeleton','wisp','normal'], [3,5,1,7,6,2]],
  ],
};

// A single charge, or a reserve that springs from the portal. These are
// fractions of remaining portal health. No extra clones on story fights.
const reserveAt = {
  'forest-2': { 6: .75 }, 'forest-3': { 9: .55 }, 'stage-4': { 7: .70 },
  'stage-5': { 9: .45 }, 'stage-6': { 10: .75 }, 'stage-7': { 9: .60 },
  'stage-8': { 9: .50 }, 'stage-9': { 10: .80 }, 'stage-10': { 7: .55 },
  'stage-11': { 6: .70 }, 'stage-12': { 9: .65 }, 'stage-13': { 10: .40 },
};

export function storyWaves(spec, fallback) {
  const at = spec.storyFight?.reserveAt;
  if (at == null) return fallback.slice();
  return at ? [{ at, hold: .34 }] : [];
}

export function storyInvites(stageId, animals) {
  return (chapters[stageId] ?? []).flatMap(([fight, , , , , who]) =>
    animals[who] ? [{ fight, id: animals[who] }] : []);
}

// Bake the formations and the draft schedule into the run. Never rewrite
// a saved formation, a custom plan, a miniboss, or the final boss.
export function planStoryFights(s, data) {
  const id = s.stage.id;
  if (!chapters[id] || !s.storyAnimals.length || s.hard || s.special || s.duel || s.daily ||
      s.endless || s.lesson || s.plan.length !== (id === 'forest-1' ? 8 : 12) ||
      data.config.gauntlet?.deckChoices === false) return;
  for (const [fight, title, hint, ids, seats, who, replace] of chapters[id]) {
    const spec = s.plan[fight-1];
    if (spec.boss || spec.ids.some(k => data.enemyById[k]?.boss) ||
        ids?.some(k => !data.enemyById[k])) continue;
    if (ids) {
      spec.ids = [...ids];
      spec.storySeats = [...seats];
    }
    const guest = who === 'crow' ? caveScout(s,data) : s.storyAnimals[who];
    spec.storyFight = { title, hint };
    if (ids) spec.storyFight.reserveAt = reserveAt[id]?.[fight] ?? 0;
    if (guest && (s.pool.includes(guest) || guest === caveScout(s,data)) && data.unitById[guest]) {
      spec.storyFight.guest = guest;
      spec.storyFight.replace = replace;
    }
  }
}

export function specialDraft(s) {
  const event = s.plan?.[s.enc-1]?.storyFight;
  if (event?.guest) return true;
  return [3,6,9].includes(s.enc) && !s.plan?.some(p => p.storyFight?.replace === s.enc);
}

export function draftGuest(s) {
  if (s.tutorial && s.enc === 3) return null;
  return s.plan?.[s.enc-1]?.storyFight?.guest ?? null;
}

// After two losses on the same stretch, make one existing support pick
// flexible. A player can take an adult, mature their own unit, or keep a relic.
export function rallyDraft(s, tries, data) {
  if (tries < 2 || !s.plan.some(p => p.storyFight) || s.hard || s.special || s.duel) return null;
  const team = s.field.filter(u => !u.resting);
  const scout = caveScout(s,data);
  if (scout && !team.some(u => u.stats?.flyer)) return scout;
  const options = s.pool.filter(id => data.unitById[id]);
  const ready = s.storyAnimals.find(id => team.some(u =>
    u.kind === 'base' && u.speciesId === id && u.stage === 'adult'));
  const front = options.find(id => data.unitById[id].role === 'bruiser');
  return ready ?? front ?? s.storyAnimals.find(id => options.includes(id)) ?? null;
}

export function inviteNow(s, data) {
  const o = s.offer;
  if (!o?.invited || o.taken || o.bought || !o.featured ||
      !o.globe?.some(c => c.speciesId === o.invited)) return null;
  return data.unitById[o.invited];
}

// A starter can return as a guest even when the two story animals took its
// slot. This does not change the deck, wish odds on later rounds, or unlocks.
function caveScout(s, data) {
  return s.stage.id === 'stage-11' && data.config.roster?.starter?.includes('crow') &&
    data.unitById.crow?.flyer ? 'crow' : null;
}

export function fightNote(event) {
  if (!event || event.reserveAt == null) return event?.hint;
  return event.reserveAt
    ? '차원문 ' + Math.round(event.reserveAt * 100) + '%에 증원'
    : '한 번에 몰려와요';
}

// A chapter's badge can ask for a different choice from the spirit on the
// card. Explain the trade before the player spends their only pick.
export function draftAdvice(s, save) {
  if (!s.offer?.invited) return null;
  if (s.stage.id === 'stage-11' && s.offer.invited === 'crow')
    return '까마귀는 보스가 숨어도 공격해요. 지상 근접 공격은 피해가 10%만 들어가요.';
  if (save?.stages?.[s.stage.id]?.spiritSeal) return null;
  return ({
    'forest-2': '배지 도전  ·  여우와 까마귀를 함께 키워요. 둘을 합쳐도 돼요.',
    'forest-3': '배지 도전  ·  토끼는 키메라로 합치지 말고 성체나 옥토끼로 남겨요.',
    'stage-4': '배지 도전  ·  개미나 베짱이 한 마리는 다른 종과 합쳐 키메라로 만들어요.',
    'stage-5': '배지 도전  ·  들소 뒤에 사거리 2 이상인 친구 둘을 남겨요.',
    'stage-7': '배지 도전  ·  영물이나 키메라를 일찍 만들어 두 번 이상 싸워요.',
    'stage-11': '배지 도전  ·  곰끼리 또는 호랑이끼리 합쳐 웅녀나 산군을 출전시켜요.',
    'stage-12': '배지 도전  ·  독수리를 남기고 다른 친구로 키메라를 만들어요.',
    'stage-13': '배지 도전  ·  뱀 둘은 용으로, 다른 친구 둘은 키메라로 만들어요.',
  })[s.stage.id] ?? null;
}

export const autoReport = (s, save) => save.meterAuto ?? !s.plan?.some(p => p.storyFight);
