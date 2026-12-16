import { helpButton } from './systemGuideUi.js';
import { button, style, titleStyle, speciesImage } from './ui.js';
import { memoryReasons } from '../logic/systemGuide.js';
import { sfx } from './sfx.js';
import { slimePaths, slimeRoles, memoryBlock, selectSlimeRole, swallowProfile } from '../logic/slime.js';
import { rememberParent } from '../logic/gauntlet.js';
import { repertoire } from '../rig/repertoire.js';

const hex=n=>'#'+n.toString(16).padStart(6,'0');
const gold='#ffdb91', paper='#fff6e0', pale='#c7d7ea';

// Tiny stepped silhouettes for the three paths, independent of parent colour.
function mascot(g,x,y,role){
  const ink=0x121830,light=0xfff5ca,shine=0xffffff;
  const body=slimeRoles[role].color;
  const shade={guard:0x247ab6,echo:0x7457b9,feast:0xd45740}[role];
  const tile=(c,u,v,w=1,h=w)=>g.fillStyle(c).fillRect(x+u*5,y+v*5,w*5,h*5);
  const star=(u,v)=>{tile(light,u-1,v,3,1);tile(light,u,v-1,1,3);tile(shine,u,v);};
  const widths=[3,5,6,7,7,8,8,9,9,9,8,6];
  widths.forEach((w,i)=>tile(ink,-w-1,i-6,2*w+2,3));
  widths.forEach((w,i)=>tile(i<8?body:shade,-w,i-5,w*2,1));
  tile(body,-7,3,14,1);tile(body,-5,4,11,1);
  tile(shine,-5,-3,3,1);tile(shine,-6,-2,1,2);
  tile(light,-6,2,2,1);tile(light,4,2,2,1);
  for(const i of [-3,2]){tile(ink,i,-1,2,3);tile(shine,i,-1,1,1);}
  if(role==='guard'){
    tile(0xffc958,-4,-6,8,1);tile(0xffe59b,-4,-8,1,2);tile(0xffe59b,3,-8,1,2);
    tile(light,-1,-9,2,3);
    for(let i=0;i<8;i++){
      const w=4-Math.max(0,i-4);
      tile(ink,8-w-1,i,2*w+2,2);
      tile(0xffcd68,8-w,i,2*w,1);
      if(i && w>1)tile(shade,9-w,i,2*w-2,1);
    }
    tile(light,7,1,1,5);tile(light,5,3,5,1);star(-11,0);
  }else if(role==='echo'){
    tile(ink,-1,2,2,1);star(-10,-4);star(9,-6);
    for(const d of [-1,1]){
      const a=d*11;
      tile(shade,a-2,1,5,4);tile(body,a-1,0,3,4);tile(light,a,1,1,1);
    }
    tile(light,-3,-8,6,1);tile(shine,-4,-7,1,1);tile(shine,3,-7,1,1);
  }else{
    tile(ink,-4,1,8,4);tile(0xfb718e,-2,4,4,1);
    tile(shine,-3,1,1,2);tile(shine,2,1,1,2);
    for(const d of [-1,1]){
      tile(shade,d*6-1,-5,3,3);tile(0xffce70,d*7-1,-7,2,4);tile(light,d*7,-8);
    }
    star(11,0);star(-10,3);
  }
}

export function slimeWorkshop(sc,u,parent=null){
  const s=sc.state,d=sc.D,cfg=slimePaths(s,d);
  if(!cfg || s.phase!=='regroup')return;
  sc.forgeOpen=true;
  const objects=[];
  const add=o=>{objects.push(sc.addUi(o));return o;};
  const close=()=>{
    sc.forgeOpen=false;
    sc.noMenuUntil=sc.time.now+350;
    const set=new Set(objects);
    sc.ui=sc.ui.filter(o=>!set.has(o));
    objects.forEach(o=>o.destroy());
  };
  const redraw=id=>{close();slimeWorkshop(sc,u,id);};
  const label=(x,y,msg,size,color=paper,w=1050,title=false)=>{
    const t=add(sc.add.text(x,y,msg,(title?titleStyle:style)(size,color,{align:'center',lineSpacing:5})).setOrigin(.5).setDepth(3223));
    if(t.width>w)t.setScale(w/t.width);
  };
  const btn=(x,y,w,txt,fn,fill=0x35456c)=>add(button(sc,x,y,w,50,txt,fn,{size:20,depth:3225,fill}));
  const bg=add(sc.add.rectangle(640,360,1280,720,0x030913,.88).setDepth(3220).setInteractive());
  bg.on('pointerdown',(_p,_x,_y,e)=>e.stopPropagation());
  const g=add(sc.add.graphics().setDepth(3221));
  const panel=(x,y,w,h,fill,edge,l=2)=>{
    g.fillStyle(fill).fillRoundedRect(x,y,w,h,18);
    g.lineStyle(l,edge).strokeRoundedRect(x,y,w,h,18);
  };
  panel(57,26,1166,668,0x10182b,0xb6945f);
  label(638,69,u.stats.name+'   ·   슬라임 진화',33,gold,790,true);
  label(640,111,'정비 때마다 무료로 바꿀 수 있어요. 쪼개기와 재합성은 그대로 유지돼요.',18,pale);
  add(helpButton(sc, 151, 73, 'slime', {depth:3225, unit:u}));
  add(helpButton(sc, 300, 632, 'memory', {depth:3225, width:203, height:40, label:'?  기억 사용법', unit:u}));
  btn(1130,73,118,'닫기',close);
  const profile=swallowProfile(d,{...u,slimeRole:'feast'});
  const hasChimera=s.field.some(x=>x.kind==='chimera'&&!x.resting);
  const details={
    guard:['보스 강타의 표적이 아니면\n체력 비율이 가장 낮은 친구를 지켜요.', '교전당 한 번'],
    echo:['아군 키메라의 필살기를 따라 해\n같은 적에게 '+cfg.echoPct+'% 위력으로 공격해요.', hasChimera?'교전당 한 번':'아군 키메라 출전 필요'],
    feast:['체력 '+profile.hpPct+'% 이하인 일반 적을 삼키고\n내 최대 체력의 '+profile.heal+'%를 회복해요.', '기본 대기 '+profile.cd+'초'],
  };
  Object.entries(slimeRoles).forEach(([id,role],i)=>{
    const x=276+i*364,active=u.slimeRole===id,ink=hex(role.color);
    panel(x-170,145,340,299,active?0x243850:0x19243c,active?role.color:0x394968,active?3:2);
    mascot(g,x,205,id);
    label(x,269,role.name,26,ink,270,true);
    label(x,314,details[id][0],17,paper,315);
    label(x,359,details[id][1],16,pale);
    btn(x,404,272,active?'현재 선택':role.name+' 선택',()=>{
      if(selectSlimeRole(s,d,u.uid,id).ok){sfx('slimeCopy');redraw(null);}
    },active?0x225448:0x334773).setEnabled(!active);
  });
  panel(106,465,1068,198,0x171f34,0x535071);
  const need=cfg.wins,n=Math.min(need,u.slimeGrow??0),reason=memoryBlock(s,d,u);
  label(297,507,'유전자 기억    '+n+' / '+need+'승',23,gold,360,true);
  for(let i=0;i<need;i++)g.fillStyle(i<n?0xffce74:0x43516c).fillRoundedRect(135+i*327/need,532,327/need-6,7,3);
  label(298,576,'슬라임을 소모하면 다음 뽑기에\n선택한 부모가 반드시 등장해요.',17,pale,344);
  const options=[...new Set(u.parts)].filter(id=>d.unitById[id]);
  options.forEach((id,i)=>{
    const x=566+i*177,chosen=id===parent;
    const img=speciesImage(sc,id,'adult',x,513,68);
    if(img)add(img.setDepth(3222));
    btn(x,576,160,(chosen?'✓ ':'')+d.unitById[id].name,()=>redraw(chosen?null:id),chosen?0x8c6824:0x374973).setEnabled(!reason);
  });
  label(988,513,parent?d.unitById[parent].name+' 후보 확정':'부모 한 마리를 선택하세요',18,parent?gold:pale,285);
  btn(990,576,296,'슬라임 소모 확정',()=>{
    if(!parent)return;
    const result=rememberParent(s,d,u.uid,parent,sc.globeKeep);
    if(!result.ok){redraw(null);return;}
    close();
    if(s.offer?.globe?.[sc.globeKeep]?.memory)sc.globeKeep=null;
    sc.rewardActive=null;sc.dropMeat();
    sc.showRegroup();sfx('summon');
    sc.toast(d.unitById[parent].name+' 기억 완료 · 다음 뽑기에 등장해요','#afffce');
  },0x985330).setEnabled(!!parent && !reason);
  label(817,633,memoryReasons[reason]??'영입할 때까지 다시 뽑아도 유지돼요. 판매 금화는 받지 않아요.',16,reason?'#fab79e':'#b7eacb',680);
}

export function onSlimeCover(sc,cover) {
  const guard=sc.uViews.get(cover.uid),saved=sc.uViews.get(cover.saved);
  if(!guard || !saved)return;
  sc.motionFX.aid(guard,[saved],'shield');
  sc.fx.ring(saved.c.x,saved.c.y+22,0x64e2ff,1.1,420);
  sc.say(guard.c.x,guard.c.y-121,'내가 대신 맞을게!',0x89eeff,{size:19,hold:900,force:true});
  sc.floatAt(saved.c.x,saved.c.y-94,'보호받음','#adfbff',18);
  sfx('guard');
}

export function onSlimeEcho(sc,echo){
  const v=sc.uViews.get(echo.uid),caster=sc.uViews.get(echo.source);
  if(!v)return;
  const form=repertoire[echo.form];
  if(caster)sc.motionFX.aid(caster,[v],'link');
  sc.say(v.c.x,v.c.y-124,'나도! '+echo.name,0xe2caff,{size:17,hold:900,force:true});
  sc.fx.ring(v.c.x,v.c.y+19,0xc68dff,1,470);
  const seen=new Set();
  for(const hit of echo.hits){
    if(seen.has(hit.eid))continue;
    seen.add(hit.eid);
    const foe=sc.eViews.get(hit.eid);
    if(!foe)continue;
    const x=foe.c.x,y=foe.c.y-22;
    sc.motionFX.add('slimeEcho',540,{x,y,origin:v,lineage:form,ink:0xdeacff});
  }
  sfx('slimeCopy');
}
