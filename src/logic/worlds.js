// 장소 ID와 난이도별 왕관은 이전 저장과 공유한다. 전투마다 다른 규칙은 출발할 때 복사한다.
export const WORLDS = {
  normal: { name:'이야기 땅', mode:'노멀', symbol:'✦', color:0x91edb5, goal:'동물을 모으고 첫 키메라를 만들어요', pair:['boss_boar','boss_shadow'] },
  hard: { name:'붉은 깃발의 왕국', mode:'하드', symbol:'⚑', color:0xffb277, goal:'전령을 먼저 잡아 적의 작전을 끊어요', pair:['boss_knight','boss_lava'] },
  hardcore: { name:'달이 잠긴 바다', mode:'하드코어', symbol:'☾', color:0x7ee8ff, goal:'밀물 전에 자리를 정하고 간조에 돌파해요', pair:['boss_frost','boss_mole'] },
  god: { name:'열세 별궁', mode:'신계', symbol:'★', color:0xffdf87, goal:'서로 다른 두 동물의 행동으로 별을 이어요', pair:['overlord','boss_gate'] },
};
export const WORLD_KEYS = Object.keys(WORLDS);
export const WORLD_IDS = Array.from({length:13},(_,i)=>(i<3?'forest-':'stage-')+(i+1));
export const completed = (save,world,id) => !!save.stages?.[id]?.[world==='normal'?'cleared':world];
export const worldWins = (save,w) => WORLD_IDS.filter(id=>completed(save,w,id)).length;
export const worldAfter = w => WORLD_KEYS[WORLD_KEYS.indexOf(w)+1] ?? null;

// 최초 전환 때만 옛 방식으로 열어 둔 곳을 보존한다. 새로 깬 1장이 다음 세계를 열지는 않는다.
export function importWorldAccess(save) {
  if (save.worldAccess) return;
  save.worldAccess = {};
  for (const [i,key] of WORLD_KEYS.entries()) if (i) {
    save.worldAccess[key] = WORLD_IDS.filter(id=>completed(save,WORLD_KEYS[i-1],id));
  }
}
export function worldOpen(save,w,id) {
  const i=WORLD_IDS.indexOf(id), t=WORLD_KEYS.indexOf(w);
  if (i<0 || t<0) return false;
  if (completed(save,w,id) || save.worldAccess?.[w]?.includes(id)) return true;
  return i ? completed(save,w,WORLD_IDS[i-1]) : !t || completed(save,WORLD_KEYS[t-1],WORLD_IDS[12]);
}
export function nextWorldStage(save,w) {
  const first=WORLD_IDS.find(id=>worldOpen(save,w,id)&&!completed(save,w,id));
  return first ?? (completed(save,w,'stage-13') ? 'stage-13' : 'forest-1');
}

// 작전에 성공한 전령이 바꾸는 우선 표적, 봉화 시각, 출발 줄, 호위와 돌파 부대.
const banners = [
  ['서쪽 목책','front',7,1,'tough','fast','방패 뒤에서 전령부터 쳐요'],
  ['갈대 망루','air',6,0,'bat','flying','날개 달린 전령을 사수로 잡아요'],
  ['두 갈래 봉화','middle',6,0,'fast','tough','위쪽 전령을 끊고 중앙을 버텨요'],
  ['무너진 보급로','wall',8,2,'skeleton','healer','아래쪽 방패병을 밀어내요'],
  ['서리 국경','finish',7,0,'snowman','fast','다친 친구를 교대해 추격을 피해요'],
  ['천둥 포대','prize',6,1,'wisp','tough','전령보다 먼저 보물을 차지해요'],
  ['용광로 성곽','gate',5,2,'salamander','imp','아래 공성대가 뜨면 성벽을 지켜요'],
  ['거짓 군기','isolate',7,0,'toad','ghost','깃발을 확인하고 둘씩 붙어 싸워요'],
  ['야습의 성문','ace',5,2,'fast','scorpion','주력 딜러를 감싸고 기병을 끊어요'],
  ['강철 공성로','gate',6,1,'miner','tough','전령을 놓쳤다면 성벽 방어로 받아요'],
  ['쌍둥이 갱도','flank',7,2,'miner','fast','양쪽 갱도에서 번갈아 몰려와요'],
  ['왕의 근위대','myth',6,0,'gargoyle','healer','영물 곁에 호위를 붙여요'],
  ['세 왕의 성채','cycle',6,1,'tough','gargoyle','봉화가 오르기 전에 지휘관을 집중 공격해요'],
];
// 첫 침수 줄, 첫 밀물 시각, 지속 시간, 다음 침수 줄(-1은 한 번), 조류를 타는 적.
const tides = [
  ['뿌리 여울',2,9,4,-1,'mud','가운데 길로 모여 첫 파도를 넘어요'],
  ['잠긴 갈대밭',1,8,5,-1,'bat','위아래로 사수를 나눠요'],
  ['월령 고개',0,7,5,-1,'fast','위 돌다리가 잠겨요. 가운데에 호위를 둬요'],
  ['소금 평원',2,6,7,-1,'skeleton','아래가 잠기기 전에 돌격해요'],
  ['빙하 아래 등불',0,9,6,2,'snowman','위에서 아래로 번지는 얼음을 피해요'],
  ['해저 종탑',1,8,4,0,'ghost','중앙과 위를 피해 아래에서 합류해요'],
  ['흑사장의 불꽃',2,7,6,1,'salamander','아래 다음은 가운데예요. 위에서 쏴요'],
  ['유령선 묘지',1,6,5,2,'wisp','위쪽 등불을 따라 치료사를 지켜요'],
  ['고래의 등',0,6,7,1,'scorpion','아래 안전지대에서 버텨요'],
  ['심연의 수문',2,8,5,0,'gargoyle','두 물결 사이에 중앙으로 돌파해요'],
  ['썰물 동굴',1,7,7,2,'miner','위쪽 피난로에 빠른 딜러를 둬요'],
  ['맥박 암초',0,8,4,1,'imp','짧은 간조에 맞춰 공격을 모아요'],
  ['세 갈래 해구',1,6,6,0,'toad','중앙에서 위로 파도가 옮겨가요. 아래로 모여요'],
];
// 별자리마다 첫 행동과 두 번째 행동이 다르다. 주간 규칙으로도 같은 별을 켤 수 있다.
const stars = [
  ['새싹궁','hit','hit','서로 다른 동물이 같은 적을 쳐요','burr'],
  ['비익궁','range','strike','원거리 공격 뒤 다른 동물이 공격해요','flying'],
  ['월영궁','block','heal','막아낸 동물을 동료가 치료해요','ghost'],
  ['석벽궁','melee','range','근접 공격에 사격을 이어요','skeleton'],
  ['유리궁','block','strike','피해를 막고 다른 동물이 반격해요','snowman'],
  ['뇌명궁','skill','hit','기술로 친 적에게 동료가 후속타를 넣어요','wisp'],
  ['태양궁','range','melee','원거리 공격 뒤 근접 동료가 덮쳐요','salamander'],
  ['운무궁','heal','strike','치료한 뒤 다른 동물이 공격해요','healer'],
  ['개기월식궁','wound','heal','다친 동물을 동료가 회복해요','scorpion'],
  ['천문궁','melee','skill','근접 공격에 다른 동물의 기술을 이어요','gargoyle'],
  ['지맥궁','wound','strike','피격 직후 동료가 반격해요','miner'],
  ['수호궁','myth','hit','영물이나 키메라가 친 적을 동료가 쳐요','imp'],
  ['창세궁','skill','skill','서로 다른 두 동물의 기술을 이어요','gargoyle'],
];
export const WEEK_LINKS = {
  giants:['melee','hit','근접 공격 뒤 같은 적을 협공'],
  swarm:['wound','strike','피격 뒤 동료의 반격'],
  noTaunt:['block','strike','막기 뒤 동료의 반격'],
  heroes:['heal','strike','치료 뒤 동료의 공격'],
  myth:['myth','strike','영물·키메라 뒤 동료의 공격'],
  glass:['range','hit','사격 뒤 같은 적을 협공'],
};
export const ROWS=['위','가운데','아래'];
export function mission(w,id) {
  const i=WORLD_IDS.indexOf(id);
  if(i<0 || !WORLDS[w]) return null;
  const base={w,id,n:i+1,final:i===12};
  if(w==='hard') {
    const [name,order,at,row,foe,second,hint]=banners[i];
    return {...base,name,order,at,row,foe,second,hint};
  }
  if(w==='hardcore'){
    const [name,row,at,duration,next,foe,hint]=tides[i];
    return {...base,name,row,at,duration,next,foe,hint};
  }
  if(w==='god'){
    const [name,first,last,hint,foe]=stars[i];
    return {...base,name,first,last,hint,foe};
  }
  return {...base,name:'이야기 땅',hint:'동물을 키워 덱을 완성해요'};
}
export function worldPlan(s,D) {
  if (!s.campaignOrders) return;
  const w=s.tier ?? (s.hard?'hard':'normal'), m=mission(w,s.stage.id);
  if (!m || (w==='normal'&&!m.final)) return;
  s.world=m;
  for (const [i,fight] of s.plan.entries()) {
    if (fight.boss && m.final) {
      const ids=[s.stage.boss,...WORLDS[w].pair];
      if(!ids.every(k=>D.enemyById[k]?.boss))continue;
      Object.assign(fight,{ids,storySeats:[1,0,2],trio:true});
      continue;
    }
    if(w==='normal'||fight.boss||fight.ids.some(k=>D.enemyById[k]?.boss))continue;
    // 보름달과 정예, 마지막 보스는 원래 순서에 둔다. 중간 교전은 각 장소의 부대가 맡는다.
    const row= w==='god' ? (m.n+i)%3 : w==='hardcore' && i%2 && m.next>=0 ? m.next : m.row;
    const flank=(row+1+i%2)%3, other=3-row-flank;
    const ids=[m.foe,m.second ?? (w==='hardcore'?'fast':'wisp')];
    const block=(i+m.n)%3;
    for (let j=0;j<Math.min(fight.ids.length,block===2?2:1);j++) {
      const k=ids[(block+j)%2];
      if(D.enemyById[k])fight.ids[j]=k;
    }
    if(w==='hard'&&m.n===2)fight.ids[0]='bat';
    fight.storySeats=[row,flank,other,row+3,flank+3,other+3,row+6,flank+6,other+6].slice(0,fight.ids.length);
  }
}
