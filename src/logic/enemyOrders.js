import { worldOrder } from './worldBattle.js';
// The campaign uses a single moving front. Centre/wing refer to the
// formation seats, not three separate battlefields.
const book = {
  'forest-1': ['front','선봉 포위','앞줄에 방패를 세워요','맨 앞 동물을 먼저 노려요. 탱커 뒤에 치료사를 둬요.'],
  'forest-2': ['air','대공 사냥','사수를 감싸요','날아다니는 적이 공중 공격수를 노려요. 사수를 둘로 나눠요.'],
  'forest-3': ['medic','치료사 급습','치료사 앞에 탱커','치료사를 뒤쫓아요. 앞에 탱커를 두고 지키기로 바꿔요.'],
  'stage-4': ['wall','방패 행진','적 방패부터 깨요','방패병이 서 있는 동안 함께 밀어요. 방패병부터 쓰러뜨려요.'],
  'stage-5': ['finish','부상자 추격','다친 친구를 교대해요','체력이 가장 적게 남은 친구를 쫓아요. 다치면 대기석과 교대해요.'],
  'stage-6': ['prize','보물 선점','먼저 돌격해요','보물을 빨리 빼앗아요. 적이 모이면 먼저 돌격해요.'],
  'stage-7': ['middle','중앙 총돌격','가운데를 두껍게','중앙을 일찍 밀어붙여요. 가운데 앞에 탱커를 놓고 뒤에서 회복해요.'],
  'stage-8': ['isolate','외톨이 포위','혼자 두지 마요','한 줄에 혼자 있는 친구를 노려요. 둘씩 같은 줄에 둬요.'],
  'stage-9': ['ace','주포 저격','주력 딜러를 지켜요','공격력 높은 친구를 집중 공격해요. 탱커에게 지키기를 맡겨요.'],
  'stage-10': ['gate','성문 직행','성벽 방어를 눌러요','기습조가 계속 성문으로 달려요. 성벽 방어를 누르고 탱커를 남겨요.'],
  'stage-11': ['flank','양옆 교대 습격','위아래를 번갈아 봐요','위부터 5초마다 아래와 번갈아 덮쳐요. 양쪽에 호위를 나눠요.'],
  'stage-12': ['myth','영물·키메라 추적','합성한 친구를 지켜요','영물과 키메라를 먼저 노려요. 탱커 뒤에 두고 교대를 준비해요.'],
  'stage-13': ['cycle','세 번의 공세','중앙 → 치료사 → 성문','6초마다 중앙 돌파 → 치료사 급습 → 성문 공격을 반복해요.'],
};

export const orderFor = id => {
  const row = book[id];
  if (!row) return null;
  const [key,title,hint,detail]=row;
  return {key,title,hint,detail};
};
export const tacticAt = s => worldOrder(s) ?? (s.orders?.key === 'cycle'
  ? ['middle','medic','gate'][Math.floor(s.encTime/6)%3] : s.orders?.key);
export const campaignStage = s => s.mode==='gauntlet' && !s.duel && !s.special && !s.daily && !s.endless &&
  !s.practice && (s.huntBattle ?? s.dataRef?.config?.gauntlet?.hanta?.on) && s.dataRef?.config?.gauntlet?.deckChoices!==false && !!book[s.stage?.id] &&
  (s.campaignOrders ?? !!s.storyAnimals?.length);
export function startOrders(s,style) {
  const order = campaignStage(s) && !s.lesson ? orderFor(s.stage.id) : null;
  const anchor=order && s.field.some(u=>u.seat===1 && u.hp>0 && !u.resting && !u.down && style(u)==='bruiser');
  s.orders = order ? {...order, anchor, hits:{}, gateHits:0, contested:0, sneakHits:0} : null;
}

const row = u => u.seat % 3;
const front = u => -Math.floor(u.seat/3);
const ratio = u => u.hp/Math.max(1,u.maxHp);
const air = u => u.stats.canHitFlying || u.stats.range>1;
const myth = u => u.kind==='chimera' || u.stage==='spirit';
// Called after forced taunts, clashes and telegraphed raid attacks. The
// caller has already removed unreachable units and undetected infiltrators.
export function markTarget(s,e,us,style) {
  if (!s.orders || !us.length || e.boss || e.heal) return null;
  const plan=tacticAt(s);
  const score = u => {
    switch(plan) {
      case 'front': return front(u);
      case 'air': return (e.flying || e.ranged) && air(u) ? 1 : 0;
      case 'medic': return style(u)==='support' ? 2 : style(u)==='ranged' ? 1 : 0;
      case 'wall': return (row(u)===row(e)?4:0) + front(u);
      case 'finish': return 1-ratio(u);
      case 'prize': return style(u)==='bruiser' ? 1 : 0;
      case 'middle': return (row(u)===1?4:0) + front(u);
      case 'isolate': return -us.filter(a=>row(a)===row(u)).length;
      case 'ace': return u.stats.damage ?? u.stats.attack ?? 0;
      case 'gate': return style(u)==='bruiser'?1:0;
      case 'flank': return row(u)===(Math.floor(s.encTime/5)%2)*2 ? 1:0;
      case 'myth': return myth(u)?1:0;
      default: return 0;
    }
  };
  const scores=us.map(score), best=Math.max(...scores);
  if (best===0 && ['air','medic','prize','gate','flank','myth'].includes(plan)) return null;
  return us.filter((_,i)=>scores[i]===best).sort((a,b)=>ratio(a)-ratio(b)||a.uid-b.uid)[0];
}

export function pressureMass(s,es,style) {
  switch(tacticAt(s)) {
    case 'middle': {
      const anchor=s.field.some(u=>!u.down && !u.resting && u.hp>0 && u.seat===1 && style(u)==='bruiser');
      return anchor ? 1.05 : 1.48;
    }
    case 'wall': return es.some(e=>e.style==='bruiser' && !(e.stunLeft>0)) ? 1.29 : 1;
    case 'gate': return s.hanta.target==='u' ? 1 : 1.32;
    default: return 1;
  }
}

export function notePressure(s,r) {
  const o=s.orders;
  if (!o || r.side!=='u' || r.by?.side!=='e' || !(r.d<0) || r.kind==='dot') return;
  const u=s.field.find(a=>a.uid===r.id);
  if (!u) return;
  const hit=o.hits[r.id]??={name:u.stats.name, n:0, damage:0, attackers:{}, plans:{}, row:row(u)};
  hit.n++; hit.damage-=r.d;
  const plan=tacticAt(s);
  hit.plans[plan]=(hit.plans[plan]??0)-r.d;
  const e=s.enemies.find(a=>a.eid===r.by.id);
  if(e)hit.attackers[e.id]=(hit.attackers[e.id]??0)-r.d;
}
export function pressureLoss(s,data) {
  const o=s.orders;
  if(!o)return null;
  const reason=(key,why,tip,short,detail)=>({key,why,tip,short,detail,order:o.title,measured:true});
  const h=s.hanta;
  if (o.contested && (h?.gate?.u?.hp<=0 && o.contested>=o.gateHits/2 || o.sneakHits>=2)) {
    const focus=o.sneakHits ? '기습 '+o.sneakHits+'회' : '공성 집중';
    return reason('gate','성문 피격 '+o.gateHits+'회 · '+focus,
      h?.target==='u'?'수비할 탱커를 더 남겨요':'성벽 방어를 먼저 눌러요','성문 '+o.gateHits+'회',
      '아군이 싸우는 동안 성문이 '+o.contested+'번 맞았어요. '+o.detail);
  }
  const hit=Object.values(o.hits).sort((a,b)=>b.n-a.n||b.damage-a.damage)[0];
  if(!hit || hit.n<3)return null;
  const [id]=Object.keys(hit.attackers).sort((a,b)=>hit.attackers[b]-hit.attackers[a]);
  const name=data.enemyById[id]?.name;
  const why=hit.name+' 피격 '+hit.n+'회'+(name?' · 주적 '+name:'');
  const hint={
    front:'탱커 뒤에 치료사를 둬요', air:'공중 공격수를 둘로 나눠요', medic:'치료사 앞에 탱커를 둬요',
    wall:'적 방패병부터 잡아요', finish:'다치면 대기석과 바꿔요', prize:'적이 모일 때 먼저 돌격해요',
    middle:'가운데 앞에 탱커를 둬요', isolate:'같은 줄에 둘씩 모아요',ace:'딜러 앞을 탱커로 막아요',
    gate:'앞줄에 탱커를 보강해요', flank:'위아래에 호위를 나눠요',myth:'합성한 친구를 뒤로 빼요',
  };
  // In the last chapter the phase that hurt us most can end long
  // before the gate falls. Recommend a response to that phase.
  const [plan]=Object.keys(hit.plans).sort((a,b)=>hit.plans[b]-hit.plans[a]);
  if (o.anchor) hint.middle='중앙 탱커를 제때 교대해요';
  if (id==='boss_mole') hint.flank='까마귀로 숨은 두더지를 노려요';
  const detail=['위','가운데','아래'][hit.row]+' 줄 · 피격 피해 '+Math.round(hit.damage);
  return {...reason('focus',why,hint[plan]??o.hint,hit.name+' '+hit.n+'회',detail),
    threat:id, plan, advice:o.detail};

}
