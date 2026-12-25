// Only sample the cast itself, before passives, cheers or the next action.
// The scene may be several seconds behind the simulation during a cut-in.
const ailments=['stunLeft','slowLeft','curseLeft','poisonLeft','burnLeft'];
export function beforeUlt(s){
  return {
    snare:s.snareT??0, mana:s.mana??0, events:s.events.length, buffs:s.allyBuffs.length,
    allies:s.field.map(u=>({u,hp:u.hp,down:u.down,shield:u.shieldT??0,deep:u.deepT??0})),
    foes:s.enemies.filter(e=>e.hp>0).map(e=>({e,was:ailments.map(k=>e[k]??0)}))
  };
}

export function ultEffects(s,before,fx){
  const effects=[];
  const add=(kind,n=1)=>{if(n>0)effects.push({kind,n});};
  const us=before.allies;
  add('revive',us.filter(({u,down})=>down&&!u.down).length);
  add('heal',Math.round(us.reduce((n,{u,hp,down})=>n+(down?0:Math.max(0,u.hp-hp)),0)));
  if(fx?.kind==='healField'||fx?.kind==='sticky')add(fx.kind,fx.dur);
  if(s.snareT>before.snare&&fx?.kind!=='sticky')add('snare');
  if(fx?.kind==='taunt')add('taunt',fx.dur);
  add('shield',us.filter(({u,shield})=>u.shieldT>shield).length);
  for(const b of s.allyBuffs.slice(before.buffs)){
    if(b.stat==='taken')add('guard',-b.percent);
    if(b.stat==='dmg')add('power',b.percent);
  }
  add('mana',Math.round(s.mana-before.mana));
  add('cleanse',s.events.slice(before.events).filter(e=>e.type==='aid'&&e.kind==='cleanse').reduce((n,e)=>n+e.to.length,0));
  add('hunt',us.filter(({u,deep})=>u.deepT>deep).length);
  for(const [i,key] of ailments.entries()){
    add(key,before.foes.filter(({e,was})=>e[key]>was[i]).length);
  }
  return effects;
}

// Count lost HP once per recipient. Exclude blocked HP, friendly thorns,
// delayed ticks and the slime's separate echo, even in the same sequence.
export function ultImpact(rows,act){
  const hits=new Map(), rest=[];
  let damage=0, strikes=0, kills=0;
  for(const r of rows){
    const direct=act.type==='clashUlt'
      ? r.cause==='clashUlt'||r.cause==='끈끈이 혀'||r.cause==='추격'
      : r.by?.id===act.uid&&(r.cause===act.name||r.cause==='eguard');
    if(!direct||r.side!=='e'||r.kind!=='hit'||r.by?.side!=='u'||r.d>=0){
      rest.push(r);
      continue;
    }
    const hit=hits.get(r.id)??{...r,d:0,blocked:0};
    hit.d+=r.d;
    hit.blocked+=r.blocked??0;
    hit.kill ||= r.kill;
    hits.set(r.id,hit);
    damage-=r.d;
    strikes++;
    if(r.kill)kills++;
  }
  return {hits:[...hits.values()],rest,damage:Math.round(damage),strikes,kills,effects:act.ultEffects??[]};
}
