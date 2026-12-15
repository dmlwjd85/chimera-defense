// Discovery is the key. Derive on open so old saves, newly settled runs and
// restored accounts all use the same unlocks without duplicating progress.
export function motionBook(D,save,spirits) {
  const c=save.codex ?? {}, known=new Set(c.units);
  const animal=(u,spirit)=>({
    key:u.id+(spirit?'_spirit':''), id:u.id, label:spirit?u.stageNames.spirit:u.name,
    actor:{speciesId:u.id,kind:'base',stage:spirit?'spirit':'adult'},
    unlocked:spirit?spirits.has(u.id):u.id==='dog'||known.has(u.id),
    hint:spirit?(known.has(u.id)?u.name+' 영물을 깨우거나 종 레벨 10 달성':'동물을 발견하고 영물을 깨우세요'):'전투에서 새 동물을 얻어 보세요',
  });
  const mix=[...D.recipes,...(D.crossRecipes ?? [])].map(r=>({
    key:r.id,id:r.id,label:r.name,actor:{speciesId:r.id,kind:'chimera',parts:r.parts,stage:'adult'},
    unlocked:!!c.recipes?.includes(r.id),hint:r.cross?'기적 합성으로 키메라를 완성하세요':'서로 다른 동물을 합성해 보세요',
  }));
  const monsters=D.enemies.map(e=>({
    key:'en_'+e.id,id:e.id,label:e.name,actor:{id:e.id,boss:!!e.boss},enemy:true,
    unlocked:!!c.enemies?.includes(e.id),hint:e.boss?'스테이지에서 이 보스와 맞서세요':'전투에서 이 적을 만나세요',
  }));
  const slime={key:'slime',id:'slime',label:'슬라임',actor:{speciesId:'slime',kind:'weak'},
    unlocked:!!c.failedPairs?.length,hint:'합성 중 슬라임을 발견하세요'};
  const groups=[
    ['동물',D.units.map(u=>animal(u,false))],
    ['영물',D.units.map(u=>animal(u,true))],
    ['키메라',mix],
    ['슬라임',[slime]],
    ['적',monsters.filter(e=>!e.actor.boss)],
    ['보스',monsters.filter(e=>e.actor.boss)],
  ];
  return groups.map(([title,rows])=>({
    title, count:rows.filter(r=>r.unlocked).length,
    rows:rows.sort((a,b)=>Number(b.unlocked)-Number(a.unlocked)),
  }));
}
