import { draftAdvice, inviteNow } from '../logic/storyFights.js';
import { skinImage } from './uiSkin.js';
import { BTN_PAD } from './dotgen.js';
import { readDetails } from './readingUi.js';
import { reachOf } from '../logic/reach.js';
import { activeBonds } from '../logic/mods.js';
import { helpButton } from './systemGuideUi.js';
import { forgeOptions, needsFusion, deployed, wardLayers } from '../logic/fusionForge.js';
import { fusionRisk, forgeFusion, wetlandTip, scoutSeat } from '../logic/gauntlet.js';
import { nicheImage, panel, style, titleStyle, speciesImage, button } from './ui.js';
import { portraitOf, sourceBox } from './portraitArt.js';
import { arrivalStage, stageTitle, draftGoal, bossPlan, links, teamLinks, featured } from '../logic/deckChoices.js';

export const draftRole = role => ({bruiser:'탱커', buffer:'지원', dealer:'공격', technician:'기술'})[role];
let serial=0;
// Load the existing codex illustration only while this offer is visible.
// No writes to the codex, even for an undiscovered recipe.
function showPortrait(sc, card, unit, x, y, depth=3002) {
  const art=portraitOf(unit);
  if(!art)return;
  const img=new Image();
  img.onload=()=>{
    if(!card.scene || !(sc.sys.isActive() || sc.sys.isPaused()))return;
    const key='draft-'+(++serial);
    const tex=sc.textures.createCanvas(key,320,224);
    if(!tex)return;
    tex.getContext().drawImage(img,...sourceBox(img,art.cell,320/224),0,0,320,224);
    tex.refresh();
    const view=sc.add.image(x,y,key).setDisplaySize(216,151).setDepth(depth);
    card.once('destroy',()=>{
      if(view.scene)view.destroy();
      if(sc.textures?.exists(key))sc.textures.remove(key);
    });
  };
  card.once('destroy',()=>{img.onload=null;});
  img.src=art.path;
}

export function draftCards(sc,add,cands,adv,cfg,colors,canRoll,onTake,onPin) {
  const s=sc.state, d=sc.D, boss=bossPlan(s,d), tier=arrivalStage(s,cfg);
  const text=(x,y,str,size,color='#fff5d9',width=334,head=false)=>{
    const t=add(sc.add.text(x,y,str,(head?titleStyle:style)(size,color)).setOrigin(.5).setDepth(3003));
    if(t.width>width)t.setScale(width/t.width);
    return t;
  };
  const phone = sc.phone && !sc.live;
  const lesson=String(sc.tut?.wait??'').startsWith('globe');
  text(640,45,lesson?'친구를 골라요 · 자유 선택':featured(s)?'특별 보상  ·  성체 한 마리 영입':'새 친구를 골라 보세요',32,'#ffe1a0',900,true);
  const tip=wetlandTip(s), invited=inviteNow(s,d);
  const deploy = scoutSeat(s,d) >= 0;
  const path = deploy ? '까마귀를 골라 바로 출전시켜요. 두더지가 숨어도 공격해요.' : invited && invited.name + ' 성체 둘을 합치면 ' + invited.stageNames.spirit + ' 탄생';
  if (path && !lesson) text(640,85,path,28,'#acf1bd',1000);
  else if (phone) text(640,85,'그림을 눌러 살펴보고, 데려올 친구를 골라요',28,'#cbdff9',1020);
  else if(tip || boss.tip)text(640,87,tip?.advice ?? boss.name+'   ·   '+boss.tip,19,'#cbdff9',1020);
  const W=352,H=437,gap=22,y=126,x0=640-(cands.length*(W+gap)-gap)/2;
  cands.forEach((c,i)=>{
    const sp=d.unitById[c.speciesId], x=x0+i*(W+gap),cx=x+W/2, tiles=reachOf({speciesId:sp.id,range:sp.range,stage:tier},d);
    const pair=i===0 && sc.tut?.wait==='globe3' && sc.tut.chimera;
    const partner=pair && [...s.field,...s.bench].find(u=>u?.uid===pair.uidA);
    const goal=partner ? draftGoal({...s,field:[{...partner,stage:'adult'}],bench:[]},d,sp.id,cfg)
      : draftGoal(s,d,sp.id,cfg);
    const rec=lesson?i===0:adv?.index===i,kept=sc.globeKeep===i,col=adv?.cols[i]??1;
    const g=add(sc.add.graphics().setDepth(3001));
    add(panel(sc,x,y,W,H,{depth:3000.5,alpha:1,vine:rec?'bloom':false,...(kept?{stroke:0xffffff}:{})}));   // 도트 카드(추천은 꽃덩굴)
    add(nicheImage(sc,x+15,y+12,88,92,rec?0x7fe0a0:0xffb84a,{depth:3000.8,seed:i+2}));
    g.fillStyle(0xf0c45c,.8).fillRect(x+20,y+109,W-40,1).fillStyle(0x5c3420,.9).fillRect(x+20,y+110,W-40,1);
    const im=speciesImage(sc,sp.id,tier,x+59,y+58,78);
    if(im)add(im.setDepth(3002));
    text(cx+(phone ? 14 : 29),y+(phone ? 36 : 33),sp.name,phone ? 36 : 25,'#fff6d6',154,true);
    const job=['막기','공격','응원'][col];
    if (phone) text(cx+14,y+78,job,28,colors[col],205);
    else text(cx+29,y+70,stageTitle[tier]+'  ·  '+['막기','공격','응원'][col]+'  ·  사정거리 '+tiles+'칸',16,colors[col],205);
    const guest = !lesson && sp === invited;
    const join = guest && deploy ? '까마귀 바로 출전' : null;
    if(rec || c.memory || guest){
      g.fillStyle(0xacf1bd).fillRoundedRect(cx-66,y-16,132,29,10);
      text(cx,y-2,c.memory?'유전자 기억':guest?(rec?'성체 추천':'성체'):lesson?'따라 하기':'추천',phone ? 24 : 16,'#102431',125);
    }
    if(!join && goal && !goal.same && goal.art?.speciesId) {
      const seen=s.previewRecipes ??= [];
      if (!seen.includes(goal.art.speciesId)) seen.push(goal.art.speciesId);
    }
    const chance=goal && (goal.first?'이번 판 첫 키메라 확정':goal.stone?'연성석 확정':goal.same?'영물 확정':'현재 성공률 '+goal.chance+'%');
    // A deploy action shows the actual reinforcement, not an optional fusion.
    if (join) {
      const scout = speciesImage(sc,sp.id,tier,cx,y+191,148);
      if (scout) add(scout.setDepth(3002));
      text(cx,y+277,'비행 · 샛굴 봉쇄',phone?32:24,'#ffdb87',328,true);
      text(cx,y+318,'가운데는 방패로 지켜요',phone?26:19,'#92efdd',326);
    }
    if (phone) {
      if (!join) {
        if (goal) showPortrait(sc,g,goal.art,cx,y+186);
        else text(cx,y+196,'어른 둘을 모아요',28);
        text(cx,y+279,goal ? '→ '+goal.name : '아직 짝이 없어요',32,'#ffdb87',328,true);
        text(cx,y+323,goal?.same && goal.cost ? '먹이 ' + goal.cost + '개 뒤 합성' : goal?.first ? '첫 키메라 100%' : chance || '다른 친구가 필요해요',28,'#92efdd',326);
      }
      g.fillStyle(0x221536,.96).fillRoundedRect(x+209,y+201,132,54,10);
      text(x+275,y+228,'자세히',28,'#fff5d9',126,true);
      const inspect = () => readDetails(sc, sp.name+' · '+job, [
        stageTitle[tier]+' · 사정거리 '+tiles+'칸', sp.baseSkillDesc,
        goal && goal.partner+' + '+sp.name+' → '+goal.name, chance,
        goal && (partner?'데려오면 둘 다 어른이 돼요.':goal.cost?'둘 다 어른이 되려면 먹이 '+goal.cost+'개가 필요해요.':'지금 합성할 수 있어요.'),
        goal?.desc, boss.good.includes(sp.id) && '보스를 상대하기 좋은 친구예요.', tip?.advice || boss.tip, canRoll && !c.memory && '핀을 누르면 다시 뽑아도 이 카드가 남아요.'
      ]);
      add(sc.add.zone(cx,y+172,W,344).setInteractive({useHandCursor:true}).setDepth(3004))
        .on('pointerdown',(_p,_x,_y,e)=>{e.stopPropagation();inspect();});
      add(button(sc,cx,y+392,320,76,join ?? sp.name+' 데려오기',()=>onTake(i,sp),{depth:3004,variant:rec?'jade':'primary'}));
    } else {
      if(!join && goal){
        showPortrait(sc,g,goal.art,cx,y+191);
        const role=draftRole(d.recipeById[goal.art?.speciesId]?.role);
        text(cx,y+276,goal.partner+' × '+sp.name+'  →  '+goal.name+(role?' · '+role:''),21,'#ffdb87',324,true);
        text(cx,y+308,chance+'   ·   '+(partner?'영입 시 둘 다 성체':goal.cost?'성체까지 먹이 총 '+goal.cost+'개':'지금 합성 가능'),16,'#92efdd');
      }else if(!join){
        text(cx,y+206,'다른 종의 성체가 필요해요',18);
        text(cx,y+268,sp.baseSkillDesc??'',15);
      }
      const desc=add(sc.add.text(cx,y+350,join ? '합성하지 않고 빈자리에 출전해요' : goal?.desc||sp.baseSkillDesc||'',style(15,'#d1d8e9',{align:'center',wordWrap:{width:312,useAdvancedWrap:true},lineSpacing:2})).setOrigin(.5).setDepth(3003));
      if(desc.height>52)desc.setScale(52/desc.height);
      add(skinImage(sc,'btn',x+16,y+378,W-32,46,{v:rec?'jade':'secondary',s:''},BTN_PAD).setDepth(3001.5));
      text(cx,y+398,join ?? sp.name+' 영입하기'+(boss.good.includes(sp.id)?'  ·  보스 추천':''),19,'#fff0c9',300,true);
      add(sc.add.zone(cx,y+H/2,W,H).setInteractive({useHandCursor:true}).setDepth(3004)).on('pointerdown',()=>onTake(i,sp));
    }
    if(canRoll && !c.memory){
      text(x+W-35,y+33,kept?'고정됨':'📌',kept?14:23,kept?'#9fffc6':'#ffffff',61);
      add(sc.add.zone(x+W-35,y+33,64,62).setInteractive({useHandCursor:true}).setDepth(3006)).on('pointerdown',(_p,_x,_y,e)=>{e.stopPropagation();onPin(i,kept);});
    }
  });
  const advice = invited && !lesson && draftAdvice(s, sc.save);
  if (advice) text(640,592,advice,25,'#ffe1a0',1110);
  else if (phone) text(640,592,lesson?'어떤 친구를 골라도 괜찮아요!':adv ? adv.name+' 추천 · '+adv.why : '한 마리를 골라 보세요',26,'#baf1bd',1120);
  else text(640,593,lesson?'첫 카드는 따라 하기용이에요. 다른 친구를 골라도 계속 진행돼요.':adv?adv.name+' 추천  ·  '+adv.why:'한 마리를 골라 보세요',18,'#baf1bd',1120);
}

// The user can inspect all six paths without leaving regroup or picking a map.
export function deckBook(sc,page=null){
  const s=sc.state,d=sc.D,active=teamLinks(s),boss=bossPlan(s,d);
  const all=[],add=o=>{all.push(sc.addUi(o));return o;};
  const close=()=>all.forEach(o=>o.destroy());
  const txt=(x,y,msg,size,color,w)=>{
    const o=add(sc.add.text(x,y,msg,style(size,color)).setOrigin(0,.5).setDepth(3112));
    if(o.width>w)o.setScale(w/o.width);
  };
  add(sc.add.rectangle(640,360,1280,720,0x040917,.9).setInteractive().setDepth(3110));
  const panel=add(sc.add.graphics().setDepth(3111));
  panel.fillStyle(0x141a31).fillRoundedRect(95,40,1090,634,18);
  panel.lineStyle(2,0xf4ca80).strokeRoundedRect(95,40,1090,634,18);
  const lit=new Map(activeBonds(s,d).map(({bond})=>[bond.id,bond]));
  const change=next=>{ close(); deckBook(sc,next); };
  const bonds=page!==null;
  add(helpButton(sc,921,88,bonds?'bonds':'links',{depth:3115}));
  add(button(sc,1084,88,125,46,'닫기',close,{depth:3115,size:18}));
  add(button(sc,725,88,188,46,bonds?'덱 연계  '+active.length:'동물 인연  '+lit.size,()=>change(bonds?null:0),{depth:3115,size:19,variant:'jade'}));
  if (bonds) {
    const known=new Set([...(sc.save.codex?.bonds??[]),...(s.finds?.bonds??[])]);
    const list=[...d.lore.bonds].sort((a,b)=>Number(lit.has(b.id))-Number(lit.has(a.id)));
    const pages=Math.ceil(list.length/6);
    txt(138,89,'동물 인연   '+lit.size+'개 활성',29,'#ffdd95',466);
    txt(138,136,'인연 셋  '+Math.min(3,known.size)+'/3     ·     이번 판 새로 발견  '+s.finds.bonds.length+'개     ·     판을 마치면 도감과 업적에 저장돼요.',19,'#c8d8ff',990);
    txt(138,176,'출전할 두 동물의 가로와 세로 거리를 더하세요. 대각선은 2칸이에요. 정비 후 교전에 들어가면 발견으로 기록돼요.',16,'#b8bfd6',996);
    list.slice(page*6,page*6+6).forEach((b,i)=>{
      const y=201+i*62,on=lit.get(b.id),info=on??b,clash=info.kind==='clash';
      const names=b.pair.map(id=>d.unitById[id].name).join(' + ');
      const label=on?(known.has(b.id)?'발동':'발동 예정'):known.has(b.id)?'발견함':'미발견';
      panel.fillStyle(on?(clash?0x482c30:0x194347):0x222b47).fillRoundedRect(128,y,1024,55,8);
      txt(146,y+27,label,18,on?(clash?'#ffa987':'#88ffd3'):'#acbdd5',112);
      txt(272,y+17,names,18,'#fff1cf',245);
      txt(272,y+39,b.sameTeam?'함께 출전':b.tiles+'칸 이내',15,'#bdcce5',245);
      txt(538,y+17,(clash?'⚡ ':info.flipped?'✨ ':'♥ ')+(on||known.has(b.id)?info.name:'???'),18,clash?'#ffab82':'#ffbbd5',566);
      txt(538,y+39,on||known.has(b.id)?info.desc:'두 동물을 함께 출전시켜 효과를 확인하세요.',16,'#e0e6f7',588);
    });
    add(button(sc,429,615,145,44,'이전',()=>change((page+pages-1)%pages),{depth:3115,size:18}));
    txt(608,615,(page+1)+' / '+pages,20,'#ffe6bb',93);
    add(button(sc,851,615,145,44,'다음',()=>change((page+1)%pages),{depth:3115,size:18}));
    return;
  }
  txt(138,89,'이번 덱의 연계     '+active.length+' / '+links.length,29,'#ffdd95',470);
  txt(138,136,[boss.name,boss.tip].filter(Boolean).join('   ·   '),20,'#c8d8ff',940);
  txt(138,176,'두 그룹에서 한 종씩 출전시키세요. 오른쪽 유물은 두 번째 그룹을 대신합니다. 키메라는 두 재료 모두 인정됩니다.',16,'#b8bfd6',990);
  const names=ids=>ids.map(id=>d.unitById[id]?.name??({weak:'슬라임',chimera:'키메라',spirit:'영물'})[id]).join('·');
  links.forEach((link,i)=>{
    const y=201+i*62,on=active.includes(link);
    panel.fillStyle(on?0x194347:0x222b47).fillRoundedRect(128,y,1024,55,8);
    txt(147,y+27,(on?'◆ ':'◇ ')+link.name,19,on?'#88ffd3':'#dedfee',162);
    txt(329,y+17,names(link.a)+'  +  '+names(link.b),17,'#fff1cf',586);
    txt(329,y+39,link.effect,15,'#bccce5',586);
    txt(938,y+28,d.relicById[link.relic].name,17,s.relics.includes(link.relic)?'#ffdd81':'#c1c5e5',192);
  });
  txt(140,615,s.tier==='god'?'신계의 공명  ·  재료 영물과 키메라가 함께 출전하면 양쪽 필살기 충전':s.tutorial?'5번째 정비에서 키메라 합성을 배우고 6번째 정비에서 특별 보상을 고릅니다.':'3 · 6 · 9교전 특별 보상     성체 영입   /   즉시 성체 성장   /   유물과 유전자 물약',17,'#fcda90',975);
}

// Each card describes the actual two animals and the resulting active links.
// The first tap selects a recipe. Only the separate confirmation spends animals.
export function forgeBook(sc,page=0,selected=-1) {
  const s=sc.state,d=sc.D,plans=forgeOptions(s,d),rescue=needsFusion(s),phone=sc.phone && !sc.live;
  sc.prepInspector?.close();
  sc.forgeOpen=true;
  const items=[],put=o=>{items.push(sc.addUi(o));return o;};
  const close=()=>{
    sc.forgeOpen=false;
    sc.noMenuUntil=sc.time.now+350;
    const old=new Set(items);
    sc.ui=sc.ui.filter(o=>!old.has(o));
    for(const o of items)o.destroy();
  };
  const label=(x,y,msg,size,ink='#ffefd3',width=1080)=>{
    const t=put(sc.add.text(x,y,msg,style(phone ? Math.max(28,size) : size,ink)).setOrigin(.5).setDepth(3203));
    if(t.width>width)t.setScale(width/t.width);
  };
  const btn=(x,y,w,txt,fn,color=0x304366)=>put(button(sc,x,y,w,phone ? 64 : 46,txt,fn,{depth:3207,size:18,fill:color}));
  const refresh=(pg,sel=-1)=>{close();forgeBook(sc,pg,sel);};
  put(sc.add.rectangle(640,360,1280,720,0x060815,.93).setDepth(3200).setInteractive());
  const panel=put(sc.add.graphics().setDepth(3201));
  panel.fillStyle(0x151c35).fillRoundedRect(52,26,1176,666,22);
  panel.lineStyle(2,0xb59256).strokeRoundedRect(52,26,1176,666,22);
  label(640,69,rescue?'보스 결계  ·  이번 판에 합성한 친구를 출전시키세요':'합성 공방    ·    보스 결계 준비',29,'#ffe09c',860);
  put(helpButton(sc, 144, 68, 'forge', {depth:3207}));
  btn(1136,68,118,'닫기',close);
  const carried = [...s.field,...s.bench].some(u=>u?.legend);
  label(640,116,carried ? '★ 지난 판 친구는 결계를 깰 수 없어요. 이번 판에 합성한 친구를 출전시켜요.' : phone ? '영물과 키메라가 움직이면 보스의 결계가 한 겹씩 깨져요' : '결계로 받는 피해 55% 감소   ·   영물·키메라 행동마다 한 겹 파괴   ·   보스 체력 40%에 두 겹 복구',18,'#c5d9fa');
  const status=s.field.some(deployed)?'출전 준비 완료   ·   남은 결계 '+wardLayers(s)+'겹':'결계 3겹   ·   합성 전력 필요';
  label(640,154,phone ? status+'  ·  연성석 '+(s.stones??0)+'개' : status+'       |       '+(s.firstFusion?'첫 키메라 확정    ·    ':'')+'연성석 '+(s.stones??0)+'개    ·    3교전마다 1개',18,'#9af0da');
  if(!plans.length)label(640,364,'합성할 짝을 영입하거나 이미 만든 영물·키메라를 출전시키세요.',21);
  const pages=Math.max(1,Math.ceil(plans.length/3));
  plans.slice(page*3,page*3+3).forEach((p,i)=>{
    const idx=page*3+i,hot=selected===idx,cx=277+i*363;
    const card=put(sc.add.graphics().setDepth(3201));
    card.fillStyle(hot?0x223f48:0x222b48).fillRoundedRect(cx-171,193,342,335,15);
    card.lineStyle(hot?3:1,hot?0xffda83:0x67769b).strokeRoundedRect(cx-171,193,342,335,15);
    const parent=p.rebind?'전설 재합성':p.deploy?'전열 복귀':p.retry?'슬라임 복원':p.a.stats.name+'  ×  '+(p.loan?'지원 성체':p.b.stats.name);
    label(cx,223,phone ? parent.replace(/(어린|성장기|성체) /g,'') : parent,18,'#c6daf3',310);
    showPortrait(sc,card,p.art,cx,322,3202);
    label(cx,424,p.name,23,'#ffdc87',303);
    label(cx,459,p.truth?(p.injured?'먼저 치료하세요':'진키메라 확정'):p.deploy?(p.a.resting||p.a.down||p.a.hp<=0?'무료 복귀 · 체력 50%':'대기석에서 무료 출전'):p.assist?'보스 지원  ·  성장과 합성 보장':p.injured?'먼저 치료하세요':p.cost?'성체까지 먹이 총 '+p.cost+'개':
      p.odds.first?'첫 키메라 확정':p.odds.stone?'연성석 1개 사용':p.ready?'확정 합성':'다음 연성석을 기다리세요',17,p.ready?'#90f5cd':'#ffbc98',307);
    label(cx,495,p.truth?'진키메라   ·   키메라끼리 합성':p.links?.length?'출전 연계   '+p.links.join(' · '):p.art.stage==='spirit'?'영물   ·   같은 종 합성':'키메라   ·   서로 다른 종',16,'#b9d6f7',308);
    put(sc.add.zone(cx,360,342,334).setDepth(3205).setInteractive({useHandCursor:true}))
      .on('pointerdown',(_p,_x,_y,ev)=>{ev.stopPropagation();refresh(page,idx);});
  });
  const p=plans[selected], risk=fusionRisk(s,d,p);
  if (phone) {
    label(540,564,risk || (p?.deploy ? '준비한 친구를 전투에 내보내요' : p ? '합성하면 재료로 쓴 두 친구가 하나가 돼요' : '그림을 눌러 어떤 친구가 되는지 살펴봐요'),28,risk?'#ffab86':'#e0e6fd',740);
    btn(1040,564,252,'합성 설명',()=>readDetails(sc,p?.name ?? '합성 공방',[
      risk,p?.desc,'연성석은 세 번 싸울 때마다 한 개 받아요.',
      '보스는 결계가 있으면 피해를 55% 덜 받아요.',
      '영물과 키메라가 행동할 때마다 한 겹을 깨요.',
      '보스의 체력이 40%까지 떨어지면 두 겹이 다시 생겨요.'
    ]));
  } else label(640,564,risk || p?.desc || '카드를 선택하면 결과를 확인할 수 있습니다. 합성하면 재료 두 마리가 한 마리로 바뀝니다.',18,'#e0e6fd',1000);
  if(pages>1){
    btn(190,633,132,'◀ 이전',()=>refresh((page+pages-1)%pages));
    label(314,633,(page+1)+' / '+pages,18);
    btn(1090,633,132,'다음 ▶',()=>refresh((page+1)%pages));
  }
  if(p?.ready)btn(640,633,422,p.deploy?'무료로 전열 복귀':p.name+'  ·  확정 합성',()=>{
    close();
    const r=forgeFusion(s,d,p.key);
    if(!r.ok){sc.toast('재료가 바뀌었어요. 다시 선택하세요.');return;}
    sc.showRegroup();sc.sync(0);
    if(!p.deploy)sc.celebrateMerge(r,r.to);
  },0x216555);
  else label(640,633,p?'준비가 끝나면 공방에서 확정 합성할 수 있어요':'합성할 카드를 선택하세요',19,'#ffd990',540);
}
