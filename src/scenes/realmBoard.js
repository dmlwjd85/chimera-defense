import { magicButton } from './grimoire.js';
import { chapter, prizeFor } from '../logic/spellTree.js';
import { WORLDS, WORLD_KEYS, WORLD_IDS, WEEK_LINKS, ROWS, mission, worldOpen, completed, nextWorldStage, worldWins, worldAfter } from '../logic/worlds.js';
import { GOD_RULES, godRuleOf } from '../logic/gauntlet.js';
import { SOUL_REWARD, FIRST_SEALS, REPEAT_SEALS } from '../logic/soulStore.js';
import { button, panel, style, titleStyle } from './ui.js';
import { readDetails, fitLine } from './readingUi.js';
import { showBossCard } from './raidfx.js';

const colors={
  hard:['#241829','#932e39','#ffac56','#28182c','#522037','#a44434'],
  hardcore:['#081936','#11406b','#59bdca','#0a203d','#174567','#328d9e'],
  god:['#171039','#57509d','#efb889','#291c53','#504481','#8b78bc'],
};
const islands=[
  [[92,508],[206,466],[310,533],[444,508],[590,529],[715,452],[584,391],[447,411],[316,360],[149,351],[221,241],[389,271],[552,213]],
  [[93,521],[216,443],[360,527],[533,518],[692,439],[540,363],[389,394],[269,319],[108,354],[164,212],[318,221],[474,227],[654,193]],
  [[102,478],[252,525],[374,455],[486,530],[634,506],[715,378],[574,339],[414,341],[237,374],[109,273],[282,209],[444,235],[605,187]],
];
const gold='#ffe5a0';
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const text=(sc,x,y,msg,size,c='#ffffff',title=false)=>sc.add.text(x,y,msg,title?titleStyle(size,c,{strokeThickness:4}):style(size,c)).setOrigin(0,.5).setDepth(6);

// 원래 전투 그림과 독립적인 지도 배경. 세 세계는 실루엣과 길 모양부터 다르게 그린다.
function landscape(sc,w) {
  const key='atlas-'+w;
  if (!sc.textures.exists(key)) {
    const tex=sc.textures.createCanvas(key,640,360), c=tex.context, p=colors[w];
    c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,640,360);
    // Phaser가 글자용 캔버스를 재사용할 수 있다. 전체 배경에는 글자 배경용 fillRect를 거치지 않는다.
    const wash=paint=>{c.fillStyle=paint;c.beginPath();c.rect(0,0,640,360);c.fill();};
    const grad=c.createLinearGradient(0,0,0,300);
    for (const [i,col] of p.slice(0,3).entries())grad.addColorStop(i*.5,col);
    wash(grad);
    const rect=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),b,h);};
    const orb=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
    const peak=(x,y,b,h,col)=>{for(let i=0;i<h;i+=2)rect(x-b*i/h,y+i,Math.ceil(2*b*i/h)+1,2,col);};
    for(let i=0;i<100;i++)rect((i*103)%637,(i*i*33)%170,1+i%2,1,'#ffffff75');
    orb(312,113,46,'#ffefb516');orb(312,113,37,'#fff5cd33');orb(312,113,31,w==='hardcore'?'#d8fff1':'#ffe9a3');
    if(w==='god')orb(303,104,28,'#7961a0');
    for(let i=0;i<32;i++){
      const x=i*97%602,y=64+i*39%99;
      rect(x,y,29+i%5*14,1,'#ffe8ac37');
      rect(x+18,y-1,19+i%3*9,1,'#ffe8ac46');
    }
    for(let i=0;i<28;i++)peak(i*27,125+42*Math.sin(i*7),54,140,p[5]);
    if(w==='hard') {
      for(let i=0;i<19;i++) {
        const x=i*33, y=154+Math.sin(i*.71)*36;
        rect(x,y,23,136,p[4]);rect(x-2,y,27,6,p[3]);
        for(let j=0;j<4;j++)rect(x+j*7,y-4,4,6,p[3]);
        rect(x+12,y-35,1,32,p[3]);rect(x+13,y-34,19,11,'#d63b2d');
        rect(x+6,y+11,3,7,'#ffc778');rect(x+15,y+11,3,7,'#ffc778');
      }
      for(let i=0;i<28;i++)peak(i*24,221+Math.sin(i*.6)*44,91,160,p[3]);
    } else if(w==='hardcore'){
      rect(0,158,640,205,p[4]);
      for(let i=0;i<140;i++)rect(i*53%627,159+i*61%194,8+i%23,1,i%5?'#67dcff36':'#caffff72');
      for(let i=0;i<9;i++){
        const x=i*74,y=181+Math.sin(i*13)*29;
        rect(x,y-64,15,89,p[3]);rect(x-3,y-62,21,6,p[4]);peak(x+7,y-82,16,19,p[3]);
        rect(x+5,y-51,5,12,'#ffe5ad');rect(x-11,y+25,40,2,'#89efff');
      }
    } else {
      for(let i=0;i<23;i++){
        const x=i*81%640,y=141+i*101%142;
        orb(x,y,22,'#fff2dd45');orb(x+22,y+6,20,'#fff1df45');rect(x-38,y+12,99,4,'#fff3df69');
      }
      for(let i=0;i<8;i++){
        const x=6+i*86,y=144+36*Math.sin(i*4);
        for(let j=0;j<3;j++){rect(x-15,y-j*15,31,19,p[3]);peak(x,y-16-j*15,24-j*3,16,p[4]);rect(x-22+j*3,y-j*15,46-j*6,2,'#ffe199');}
        for(let k=0;k<4;k++)rect(x-11+k*7,y+4,3,8,'#ffd889');
      }
    }
    const mist=c.createLinearGradient(0,130,0,360);mist.addColorStop(0,'#0813261a');mist.addColorStop(1,'#061127ed');wash(mist);
    c.restore();tex.refresh();tex.setFilter(1);
  }
  sc.add.image(640,360,key).setDisplaySize(1280,720);
}
export function realmLines(m,D,rule) {
  const w=m.w, list=[m.hint];
  if(w==='hard') list.push(ROWS[m.row]+' 줄에 출전한 딜러가 전령을 노려요. 깃발이 뜬 적을 직접 눌러도 돼요.',
    '격돌 후에도 전령이 제한 시간까지 살아남으면 증원이 빨라져요. 막으면 전진하며 유물을 차지하기 쉬워져요.');
  if(w==='hardcore') list.push('첫 밀물은 '+m.at+'초 뒤 '+ROWS[m.row]+'를 '+m.duration+'초 동안 덮어요.'+(m.next>=0?' 다음은 '+ROWS[m.next]+'예요.':''),
    '지상 근접조는 우회하는 동안 공격이 늦어져요. 비행과 사격은 계속돼요. 간조 직후 돌격하면 3초간 공격이 빨라져요.');
  if(w==='god') list.push('5초 안에 두 동물이 이으면 마력을 최대 10까지 얻고 보스의 다음 기술을 미리 봐요.',
    GOD_RULES[rule]?.name+' · '+GOD_RULES[rule]?.desc,'이번 주 추가 연계  ·  '+WEEK_LINKS[rule]?.[2]);
  if(m.final)list.push('마지막 6 대 3  ·  '+[D.stageById[m.id].boss,...WORLDS[w].pair].map(k=>D.enemyById[k].name).join(' · '),
    '마지막 정비에서 여섯 자리를 채워요. 빈자리는 대기 동물, 그다음 임시 지원군이 맡아요. 성문 없이 보스 셋을 모두 쓰러뜨려야 해요.');
  list.push('중앙 유물  ·  돌격으로 전선을 밀어요. 처음 차지하면 마력이 최대 15 오르고 적의 발이 느려져요.');
  return list;
}
export function realmBoard(sc,w,at) {
  const S=sc.S,D=sc.D, R=WORLDS[w], index=WORLD_KEYS.indexOf(w);
  const id=WORLD_IDS.includes(at)?at:nextWorldStage(S,w), m=mission(w,id), stage=D.stageById[id];
  const open=worldOpen(S,w,id),won=completed(S,w,id), rule=godRuleOf(Date.now());
  sc.registry.set('atlas',{w,id});sc.picked=id;
  const visit=(w,id)=>sc.scene.restart({realm:w,place:id});
  landscape(sc,w);
  const g=sc.add.graphics().setDepth(1), pts=islands[index-1];
  g.fillStyle(0x091325,.77).fillRect(0,0,1280,88);
  for (const [i,key] of WORLD_KEYS.entries()){
    const q=WORLDS[key];
    button(sc,300+i*262,44,250,64,q.symbol+' '+q.mode+'  '+worldWins(S,key)+'/13',()=>visit(key,id),{variant:w===key?'primary':'tab',size:25});
  }
  text(sc,53,130,R.name,42,gold,true);
  const prize=prizeFor(chapter(w,id),D);
  magicButton(sc,658,126,242,{label:won?'마법 트리':'보상 · '+prize.name,size:24,reward:prize});
  for (const [i,[x,y]] of pts.entries()){
    const place=WORLD_IDS[i], done=completed(S,w,place),ok=worldOpen(S,w,place), active=id===place;
    if(i){
      const [px,py]=pts[i-1];
      const n=Math.round(Math.hypot(px-x,py-y)/15);
      for(let j=1;j<n;j++) g.fillStyle(ok?R.color:0x8395a6,.88).fillCircle(px+(x-px)*j/n,py+(y-py)*j/n,3);
    }
    if(active){
      const rim=sc.add.circle(x,y,45,R.color,.27).setDepth(2);
      sc.tweens.add({targets:rim,scale:1.17,alpha:.08,duration:990,yoyo:true,repeat:-1});
    }
    const radius=i===12?38:31;
    g.fillStyle(0x091120,.65).fillEllipse(x,y+16,85,53);
    g.fillStyle(done?0x143d46:ok?0x26314b:0x182031,1).fillCircle(x,y,radius);
    g.lineStyle(active?5:3,active?0xffed95:done?0x58ecc1:ok?R.color:0x65728c,1).strokeCircle(x,y,radius);
    text(sc,x,y,String(i+1),i===12?35:31,ok?'#fff2c5':'#b4bed1',true).setOrigin(.5);
    if(done||!ok||i===12)text(sc,x+24,y-25,done?R.symbol:ok?'♛':'🔒',22,done?'#8effd7':gold,true).setOrigin(.5);
    sc.add.zone(x,y,88,84).setDepth(7).setInteractive({useHandCursor:true}).on('pointerdown',()=>visit(w,place));
  }
  // 시선은 현재 위치와 도전에 머물고, 배경은 길 아래로 보인다.
  panel(sc,790,103,456,595,{depth:4,alpha:1,stroke:R.color});
  const line=(y,msg,size,c,head=false)=>fitLine(text(sc,818,y,msg,size,c,head),398);
  line(150,m.n+'  ·  '+m.name,36,gold,true);
  line(193,stage.name.replace(/^\d+ · /,'')+'   /   '+(won?'정복 완료':open?'도전 가능':'미개방'),23,'#bad2ea');
  const bossIds=m.final?[stage.boss,...R.pair]:[stage.boss];
  bossIds.forEach((k,i)=>{
    const x=1018+128*(i-(bossIds.length-1)/2), key='enemy-'+k;
    if(sc.textures.exists(key)){
      const o=sc.add.image(x,270,key).setDepth(6);o.setScale(104/Math.max(o.width,o.height));
    }
    fitLine(text(sc,x,339,D.enemyById[k].name,22,'#ffc2a9').setOrigin(.5),m.final?122:342);
  });
  line(386,m.final?'6 대 3  ·  세 보스 동시 출현':w==='god'?GOD_RULES[rule].name:w==='hard'?ROWS[m.row]+' 전령  ·  격돌 후 '+m.at+'초':ROWS[m.row]+' 밀물  ·  '+m.at+'초 뒤',26,hex(R.color));
  const hint=text(sc,818,444,open?m.hint:m.n>1?(m.n-1)+'장을 먼저 깨세요':WORLDS[WORLD_KEYS[index-1]].mode+' 13장 결전 승리 후 열려요',25,'#f2f5ff');
  hint.setWordWrapWidth(398,true).setLineSpacing(6);
  line(508,'영혼석 +'+SOUL_REWARD[w]+(w==='god'?'    신계 인장 +'+(won?REPEAT_SEALS:FIRST_SEALS):''),23,gold);
  button(sc,911,565,190,58,'작전 보기',()=>readDetails(sc,m.name,realmLines(m,D,rule)),{variant:'jade',size:24});
  button(sc,1124,565,190,58,'보스 카드',()=>showBossCard(sc,D,stage),{size:24});
  const go=()=>sc.scene.start('Gauntlet',{stageId:id,worldPick:w});
  button(sc,1018,644,398,76,open?(won?'다시 도전':'출발  ▶'):'잠긴 전장',go,{variant:'primary',size:31}).setEnabled(open);
  button(sc,134,660,212,72,'← 이야기 땅',()=>visit('normal',id),{size:23});
  button(sc,363,660,222,72,'리더와 덱',()=>sc.scene.start('Deck',{stageId:id}),{size:23});
  const saved=S.runSave;
  if(saved)button(sc,619,660,260,72,'저장한 판 계속',()=>sc.scene.start('Gauntlet',{stageId:saved.stageId,continueRun:true}),{variant:'jade',size:23});
  else button(sc,619,660,260,72,'다음 도전',()=>visit(w,nextWorldStage(S,w)),{size:23});
}

// 13장의 결과에서만 세계를 넘긴다. 신계의 별자리 엔딩은 결과를 다시 열어도 보상을 더 지급하지 않는다.
export function worldResult(sc,d) {
  const r=d.report, m=r?.world;
  if(!r?.clear||!m||d.special)return false;
  const next=m.final?worldAfter(m.w):m.w, id=WORLD_IDS[m.final?0:m.n];
  const go=()=>sc.scene.start('StageSelect',{realm:next??'god',place:next?id:'stage-13'});
  if(!m.final){
    button(sc,1126,650,260,sc.phone?76:56,'다음 전장 ▶',go,{variant:'jade',size:23});
    return true;
  }
  if(d.worldSeen)return false;
  const bg=sc.add.graphics().setDepth(4000);
  bg.fillStyle(0x080e21,.96).fillRect(0,0,1280,720);
  const items=[bg,sc.add.zone(640,360,1280,720).setInteractive().setDepth(4001)];
  const add=o=>{items.push(o);return o;};
  const center=(y,title,size,c)=>add(text(sc,640,y,title,size,c,true).setDepth(4002).setOrigin(.5));
  center(86,WORLDS[m.w].name+'   ·   13장',31,'#d3e5ff');
  center(152,next?'세 왕을 쓰러뜨렸어요':'하늘에 새긴 우리들의 별자리',50,gold);
  if(!next){
    const stars=[[360,356],[284,243],[437,279],[523,226],[636,277],[759,226],[836,276],[998,239],[911,360],[793,424],[641,454],[484,421],[395,393]];
    stars.forEach(([x,y],i)=>sc.time.delayedCall(i*100,()=>{
      if(!bg.scene)return;
      if(i===12)bg.lineStyle(3,0xffdb8a,.83).lineBetween(x,y,...stars[0]);
      if(i)bg.lineStyle(3,0xffdb8a,.83).lineBetween(...stars[i-1],x,y);
      bg.fillStyle(0xffd859,.2).fillCircle(x,y,20).fillStyle(0xfffbd1).fillCircle(x,y,6);
    }));
  }
  const name=next??'god';
  center(next?311:360,next?WORLDS[name].symbol+'  '+WORLDS[name].name:'✦   네 세계의 수호자   ✦',41,hex(WORLDS[name].color));
  center(next?397:521,next?WORLDS[name].goal:'마지막 별이 떠오르고, 친구들은 다시 이야기 땅으로 돌아갑니다.',28,'#ffffff');
  if(r.spellPrize)center(next?479:450,'✦ 새 마법  ·  '+r.spellPrize.name+'   '+r.spellPrize.desc,25,gold);
  const close=()=>{
    sc.closeJourney=null;
    d.worldSeen=true;
    items.splice(0).forEach(o=>o.destroy());
  };
  sc.closeJourney=close;
  sc.events.once('shutdown',()=>{sc.closeJourney=null;});
  add(button(sc,443,610,290,80,'결과 보기',close,{depth:4004}));
  add(button(sc,823,610,400,80,next?'다음 세계로  ▶':'별궁 지도',go,{depth:4004,variant:'primary'}));
  return false;
}
