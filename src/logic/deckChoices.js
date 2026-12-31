import { specialDraft } from './storyFights.js';
// PvE reward paths use the existing one-of-three economy. No extra RNG draws.
import { pairKey } from './data.js';
import { geneCtx } from './genes.js';
import { mergeOdds } from './merge.js';
import { XP, xpOf } from './growth.js';

export const campaign = s => s.mode === 'gauntlet' && !s.duel && !s.daily && !s.endless && s.dataRef?.config?.gauntlet?.deckChoices !== false;
export const featured = s => !!s.offer?.featured && !s.offer.taken && !s.offer.bought;
export const arrivalStage = (s, cfg) => featured(s) ? 'adult' : s.enc >= (cfg.globeTeenAt ?? 5) ? 'teen' : 'young';
export const stageTitle = { young:'어린', teen:'성장기', adult:'성체', spirit:'영물' };

export function prepareChoices(s, data, spec) {
  if (!campaign(s) || spec.boss) return;
  if (s.enc === 1) s.firstFusion = true;
  if (s.enc>0 && s.enc%3===0 && (s.lastStoneAt??0)<s.enc) {
    s.stones=(s.stones??0)+1;
    s.lastStoneAt=s.enc;
  }
  if ((s.tutorial && s.enc===3) || !specialDraft(s)) return;
  s.offer.featured = true;
  // Preserve a blocked choice on hard difficulty and never duplicate an item.
  const list = s.offer.relic;
  if (s.tier === 'god' && s.enc === 6 && list?.length && s.offer.dropped !== 'relic' &&
      data.relicById.god_gene && !s.relics.includes('god_gene') && !list.includes('god_gene')) {
    list[list.length-1] = 'god_gene';
  }
}

export function bossPlan(s, data) {
  const id = s.stage?.boss, raid = data.raid?.bosses?.[id];
  const tips = {
    frontline2:'앞줄을 두 마리로 나눠 돌진에 대비하세요', antiAir:'박쥐 떼를 잡을 공중 공격을 남겨 두세요',
    spread:'한 줄에 몰리지 않게 분산하세요', push:'밀치기로 적의 전열을 흔드세요',
    ranged:'멀리서 공격할 딜러를 확보하세요', interrupt:'적의 시전을 끊고 후열을 지키세요',
    tankSwap:'두 번째 탱커를 준비해 교대하세요', healer:'회복으로 지속 피해를 버티세요',
    guard:'후열을 지킬 호위 동물을 남겨 두세요', allLanes:'세 줄을 모두 채워 빈틈을 막으세요',
    flyer:'날아다니는 동물을 준비하세요', allround:'막기와 회복, 광역 공격을 함께 준비하세요',
  };
  return { name:data.enemyById[id]?.name, tip:tips[raid?.need?.[0]], good:raid?.good ?? [] };
}

export function mealsLeft(u, cfg) {
  if (u.kind !== 'base') return 0;
  const c = cfg.xp ?? {}, meat = c.meat ?? XP.meat, need = { ...XP.need, ...c.need }, xp = xpOf(u, { config: { gauntlet: cfg } });
  return u.stage === 'young' ? Math.max(1, Math.ceil((need.young - xp) / meat)) + Math.ceil(need.teen / meat) :
    u.stage === 'teen' ? Math.max(1, Math.ceil((need.teen - xp) / meat)) : 0;
}

// Show one attainable goal for every candidate, favouring a partner already
// grown over a distant possibility. Previewing never discovers the recipe.
export function draftGoal(s, data, id, cfg) {
  const ctx = geneCtx(s, data);
  const candidate = {kind:'base',speciesId:id,stage:'adult',uid:-1};
  const cost = mealsLeft({...candidate,stage:arrivalStage(s,cfg)},cfg);
  const choices = [];
  for (const partner of [...s.field,...s.bench]) {
    if (!partner || partner.kind!=='base' || partner.stage==='spirit' || partner.down || partner.resting) continue;
    const mate = data.unitById[partner.speciesId], same = id === mate.id;
    const recipe = same ? null : data.recipeByPair[pairKey(id,mate.id)];
    if (!same && !recipe) continue;
    const odds = mergeOdds(candidate,{...partner,stage:'adult'},data,ctx);
    choices.push({ partner:mate.name, cost:cost+mealsLeft(partner,cfg),
      name:same ? mate.stageNames.spirit : recipe.name, base:odds.base??0, chance:odds.chance, first:odds.first, stone:odds.stone,
      art:same ? {kind:'base',stage:'spirit',speciesId:id} : {kind:'chimera',speciesId:recipe.id},
      same, desc:same ? mate.baseSkillDesc : recipe.desc });
  }
  // The chapter draft should show the promised spirit even if a different
  // partner is already grown. The player can still choose either fusion.
  if (featured(s) && s.offer.invited === id) {
    const spirit = choices.filter(c => c.same).sort((a,b) => a.cost - b.cost)[0];
    if (spirit) return spirit;
  }
  return choices.sort((a,b)=>a.cost-b.cost || b.chance-a.chance || Number(a.same)-Number(b.same) || b.base-a.base)[0];
}

// An animal can contribute both halves after fusion. A matching relic can
// stand in for the second half. Effects use control and recovery, not ATK.
export const links = [
  {id:'venom',name:'독안개',a:['fox','snake'],b:['frog','rabbit'],relic:'viper_fang',effect:'중독된 적을 치면 옆 적도 둔화'},
  {id:'wall',name:'버티고 반격',a:['dog','bear','bighorn','bison'],b:['ant','frog'],relic:'iron_hoof',effect:'힘싸움 타격으로 상대 행동 지연'},
  {id:'rush',name:'연속 사냥',a:['crow','tiger','wolf','eagle'],b:['rooster','grasshopper'],relic:'sharp_claw',effect:'세 번 적중하면 다음 행동이 빨라짐'},
  {id:'rescue',name:'구조대',a:['rabbit','monkey'],b:['dog','bighorn'],relic:'field_ration',effect:'공격하면 체력이 낮은 아군 보호'},
  {id:'slime',name:'슬라임 역전',a:['weak'],b:['snake','fox'],relic:'reversal_charm',effect:'슬라임이 공격하면 마력 회복'},
  {id:'bond',name:'인연의 메아리',a:['chimera'],b:['spirit'],relic:'comrades',effect:'키메라가 공격하면 아군 필살기 충전'},
];
const living = u => u && !u.down && !u.resting && u.hp>0;
function matches(u, ids) {
  if (ids.includes(u.kind) || ids.includes(u.stage)) return true;
  return u.kind==='chimera' ? u.parts?.some(id=>ids.includes(id)) : u.kind==='base' && ids.includes(u.speciesId);
}
export function teamLinks(s, relics=s.relics) {
  if (!campaign(s)) return [];
  const team=s.field.filter(living);
  return links.filter(l=>team.some(u=>matches(u,l.a)) && (relics.includes(l.relic) || team.some(u=>matches(u,l.b))));
}
export function relicLink(s, id) {
  const link=links.find(l=>l.relic===id);
  if(!link || !campaign(s))return null;
  const active=teamLinks(s);
  return { ...link, ready:teamLinks(s,[...s.relics,id]).includes(link), active:active.includes(link) };
}
export function beginLinks(s) {
  if(!campaign(s))return;
  s.deckTimers={};
  s.deckHits={};
  s.deckLinks=teamLinks(s).map(l=>l.id);
  if(s.tier==='god' && s.deckLinks.includes('bond') && s.field.some(u=>living(u) && u.kind==='chimera' &&
    s.field.some(o=>living(o) && o.stage==='spirit' && u.parts.includes(o.speciesId)))) {
    s.divineBond=true;
  } else s.divineBond=false;
}

export function triggerLinks(s,u,t,charge,maxMana=100) {
  if(!s.deckLinks?.length || !living(u))return [];
  const fired=[];
  for(const l of links) {
    if(!s.deckLinks.includes(l.id) || !matches(u,l.a) || s.deckTimers[l.id]>s.time)continue;
    if(!s.relics.includes(l.relic) && !s.field.some(o=>living(o) && matches(o,l.b)))continue;
    let target=u, cooldown=5;
    switch(l.id) {
      case 'venom': {
        if(!(t.poisonLeft>0))continue;
        const other=s.enemies.find(e=>e!==t && e.hp>0 && !(e.awayLeft>0) && !e.boss);
        if(!other)continue;
        other.slowPct=Math.max(other.slowLeft>0?other.slowPct:0,24);
        other.slowLeft=Math.max(other.slowLeft||0,1.6); target=other;
        break;
      }
      case 'wall':
        if(!s.clashes?.some(c=>c.uid===u.uid && c.eid===t.eid) || t.hp<=0 || t.gauge<=0)continue;
        t.gauge=Math.max(0,t.gauge-(t.boss ? .09 : .18)); target=t; cooldown=4; break;
      case 'rush':
        s.deckHits[u.uid]=(s.deckHits[u.uid]??0)+1;
        if(s.deckHits[u.uid]%3)continue;
        u.gauge=Math.min(1,u.gauge+.26); cooldown=0;break;
      case 'rescue':
        target=s.field.filter(living).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
        if(!target || target.hp>=target.maxHp*.65)continue;
        target.shieldT=Math.max(target.shieldT??0,s.time+1.25);cooldown=7;break;
      case 'slime':
        if(s.mana>=maxMana)continue;
        s.mana=Math.min(maxMana,s.mana+5);break;
      case 'bond':
        target=s.field.find(o=>living(o) && o.stage==='spirit') ?? s.field.find(o=>living(o) && o!==u);
        if(!target)continue;
        charge(target);
        if(s.divineBond)charge(u);
        break;
    }
    s.deckTimers[l.id]=s.time+cooldown;
    fired.push({name:l.id==='bond' && s.divineBond?'신계의 공명':l.name,uid:target.uid,eid:target.eid});
  }
  return fired;
}
