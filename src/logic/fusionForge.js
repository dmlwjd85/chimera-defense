// 공방은 보유한 두 마리를 실제로 합친다. 미리보기에는 난수를 쓰지 않는다.
import { pairKey } from './data.js';
import { geneCtx } from './genes.js';
import { mergeOdds, truthPair, truthIds } from './merge.js';
import { campaign, mealsLeft, teamLinks } from './deckChoices.js';

export const fused = u => !!u && !u.legend && !u.companion && (u.kind==='chimera' || u.stage==='spirit');
export const deployed = u => fused(u) && !u.resting && !u.down && u.hp>0;
export const bossCamp = s => campaign(s) && !s.prelude && !!s.plan[s.enc]?.boss;
export const needsFusion = s => bossCamp(s) && !s.field.some(deployed);
export const wardLayers = s => 3-Math.min(2,Math.max(0,...s.field.filter(deployed).map(u=>u.practice??0)));

export function beginWard(s) {
  s.ward=null;
  if(!bossCamp(s))return;
  const boss=s.enemies.find(e=>e.id===s.stage.boss);
  if(boss)s.ward={eid:boss.eid,left:wardLayers(s)};
}
export function strikeWard(s,u) {
  if(!s.ward?.left || !deployed(u))return;
  const w=s.ward;
  w.left--;
  if (w.left === 0 && s.bossReview && s.bossReview.eid === w.eid && s.bossReview.firstBreak == null) {
    s.bossReview.firstBreak = s.encTime;
    s.bossReview.breaker = u.stats.name;
  }
  s.events.push({type:'wardHit',uid:u.uid,eid:w.eid,left:w.left});
}
export function trainFusions(s) {
  if(!campaign(s) || s.plan[s.enc]?.boss)return;
  for(const u of s.field)if(deployed(u))u.practice=Math.min(2,(u.practice??0)+1);
}

export function forgeOptions(s,data) {
  if(!campaign(s) || s.phase!=='regroup' || s.prelude)return [];
  const rescue=needsFusion(s);
  const all=[...s.field,...s.bench].filter(Boolean);
  const pool=all.filter(u=>u.kind==='base' && u.stage!=='spirit');
  const cfg=data.config.gauntlet??{}, ctx=geneCtx(s,data);
  const plans=[];
  if(rescue)for(const u of all.filter(fused)){
    plans.push({key:'deploy-'+u.uid,deploy:true,a:u,art:u,name:u.stats.name,desc:'대기 중이거나 다친 친구를 전열로 복귀시킵니다.',cost:0,ready:true});
  }
  const emergency=rescue && !plans.length;
  function propose(a,b,loan=false){
    const same=a.speciesId===b.speciesId, mate=data.unitById[a.speciesId];
    const recipe=!same && data.recipeByPair[pairKey(a.speciesId,b.speciesId)];
    if(!same&&!recipe)return;
    const cost=mealsLeft(a,cfg)+mealsLeft(b,cfg);
    const injured=a.down||a.resting||b.down||b.resting;
    const odds=mergeOdds({...b,stage:'adult'},{...a,stage:'adult'},data,ctx);
    const assist=emergency && (cost>0 || injured || loan || odds.chance<100);
    const art=same?{kind:'base',stage:'spirit',speciesId:a.speciesId}:
      {kind:'chimera',stage:'adult',speciesId:recipe.id,parts:recipe.parts};
    const field=s.field.filter(u=>u!==a&&u!==b);
    const links=teamLinks({...s,field:[...field,{...art,hp:1}]}).map(l=>l.name);
    plans.push({key:a.uid+'-'+b.uid,a,b,loan,assist,art,links,cost,injured,odds,
      ready:assist || (!cost&&!injured&&odds.chance===100),
      name:same?mate.stageNames.spirit:recipe.name,desc:same?mate.baseSkillDesc:recipe.desc});
  }
  for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++) {
    const a=pool[i],b=pool[j];
    // One ingredient must occupy a seat so the result can enter combat.
    if(s.field.includes(a) || (emergency && !pool.some(u=>s.field.includes(u))))propose(a,b);
  }
  // 키메라끼리: 진키메라 확정(모습은 둘 중 하나). 보스 앞 구조 상황에서는 먼저 출전부터 시킴
  if(!rescue) {
    const mix=all.filter(u=>fused(u)&&u.kind==='chimera');
    for(let i=0;i<mix.length;i++)for(let j=i+1;j<mix.length;j++) {
      const [a,b]=s.field.includes(mix[i])?[mix[i],mix[j]]:[mix[j],mix[i]];
      if(!s.field.includes(a)||!truthPair(a,b,data))continue;
      const ids=truthIds(b,a), rs=ids.map(id=>data.recipeById[id]), injured=!!(a.down||a.resting||b.down||b.resting);
      plans.push({key:a.uid+'-'+b.uid,truth:true,a,b,cost:0,injured,odds:mergeOdds(b,a,data,ctx),ready:!injured,
        art:{kind:'chimera',stage:'adult',speciesId:ids[0],parts:rs[0].parts,grade:6},links:[],
        name:rs.map(r=>r.name).join(' 또는 '),desc:'키메라 둘이 하나가 되어 진키메라가 꼭 태어나요. 두 부모의 스킬을 모두 써요.'+(ids.length>1?' 모습은 둘 중 하나예요.':'')});
    }
  }
  if(emergency&&!plans.length) {
    const a=pool[0];
    if(a)propose(a,{...a,uid:-1,stage:'adult',down:false,resting:false},true);
    else {
      // Only slimes left: restore the original pair, even with a full bench.
      const sl=all.find(u=>u.kind==='weak' && u.parts?.length===2) ??
        all.find(u=>u.legend && u.kind==='chimera' && u.parts?.length===2);
      const r=sl && data.recipeByPair[pairKey(...sl.parts)];
      if(r)plans.push({key:'retry-'+sl.uid,a:sl,loan:true,rebind:!!sl.legend,retry:true,assist:true,ready:true,cost:0,
        name:r.name,desc:r.desc,art:{kind:'chimera',speciesId:r.id},links:[]});
    }
  }
  return plans.sort((x,y)=>Number(!!y.truth&&y.ready)-Number(!!x.truth&&x.ready)||Number(y.ready)-Number(x.ready)||Number(!!x.assist)-Number(!!y.assist)||
    x.cost-y.cost||(y.links?.length??0)-(x.links?.length??0));
}
