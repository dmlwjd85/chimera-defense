// 한 장을 처음 깨면 다음 출전에 가져갈 주문이 바뀐다. 획득 기록은 왕관에서 읽고 선택만 저장한다.
import { WORLD_IDS, WORLD_KEYS, WORLDS, completed } from './worlds.js';

export const ARTS = ['meteor','wall','drum','chain','guard','hourglass','snare','gust'];
export const RUNES = ['변화','전술','숙련','각성'];
export const NAMES = {meteor:'별똥별', wall:'가시', drum:'응원',chain:'벼락',guard:'수호',hourglass:'감속',snare:'덫',gust:'바람'};
export const HUES = [0xff925c,0x83ed98,0xffcf66,0x88cfff,0x8dffdf,0xc3a1ff,0xb3ef63,0x81eaff];
// 변화와 전술은 독립적으로 조합한다. 숙련은 발동 조건을, 각성은 교전당 한 번 쓰는 고유 효과를 더한다.
export const EFFECT = {
  comet:'가장 튼튼한 적에 추가 충격', hunt:'체력이 낮은 적 하나에 추격타',
  thunder:'전령·치료사부터 2명 낙뢰', halo:'아군 전체 피해 12% 감소 · 3초',
  haste:'공격 간격 12% 단축 · 3초', roar:'아군 피해 14% 증가 · 3초',
  sap:'다친 둘 체력 9% 회복', rescue:'가장 위급한 아군 18% 회복',
  frost:'적 전체 25% 감속 · 3초', stall:'적 둘의 행동 게이지 절반 제거',
  shatter:'차단 +1과 일반 적 하나 기절', rush:'힘싸움 15% 전진',
  banner:'중앙 유물 점령 +18%', tide:'성벽 6% 복구 · 결전은 보호',
  pulse:'아군 둘의 행동 게이지 +35%', focus:'다른 주문 대기 2초 감소',
  battery:'마력 6 회수', warmth:'체력 절반 아래 아군 전부 8% 회복',
  siege:'적 앞줄에 추가 충격', chill:'적 뒷줄의 공격을 1초 지연',
  orbit:'적 전체에 두 번째 운석 충격', grove:'전열 보호와 힘싸움 30% 전진',
  anthem:'아군 전체 행동 게이지 +45%', sky:'전령·치료사부터 3명 강한 낙뢰',
  dawn:'가장 위급한 둘 16% 회복과 보호', eclipse:'적 전체 행동 게이지 절반 제거',
  sanctuary:'급습을 멈추고 성벽 10% 복구', cyclone:'보스 시전 차단 +2와 전장 감속',
};
// [이름, 효과]의 쌍. 이전 단계의 선택은 다음 단계에서 유지된다.
export const TREE = {
  meteor:[['쌍성 낙하','comet','별의 사냥','hunt'],['불꽃 전선','siege','별빛 깃발','banner'],['개전 유성','open','위기 반격','danger'],['은하 폭우','orbit']],
  wall:[['그늘 갑옷','halo','철벽 전진','rush'],['뿌리 샘','sap','성채 재생','tide'],['선봉 가시','open','역습 가시','danger'],['세계수 성채','grove']],
  drum:[['진격 북소리','pulse','전쟁 함성','roar'],['전선 장악','banner','회복 장단','warmth'],['선제 함성','open','연주 잇기','follow'],['천군 행진','anthem']],
  chain:[['추적 번개','thunder','침묵 뇌격','shatter'],['잔류 전류','stall','낙뢰 추격','hunt'],['전격 개시','open','전류 연결','follow'],['구름 위의 심판','sky']],
  guard:[['응급 광선','rescue','보호의 원','halo'],['성벽 봉합','tide','희망의 파동','pulse'],['위기 기도','danger','구원 연쇄','follow'],['새벽의 날개','dawn']],
  hourglass:[['행동 봉인','stall','겨울 시계','frost'],['시간 저축','battery','시곗바늘','focus'],['시작의 모래','open','시간 역행','danger'],['멈춰 버린 밤','eclipse']],
  snare:[['매복 덩굴','chill','반격 포자','thunder'],['약초 밭','sap','덩굴 깃발','banner'],['숲의 응답','follow','생존 본능','danger'],['정령의 숲','sanctuary']],
  gust:[['서릿바람','frost','파열 돌풍','shatter'],['순풍','haste','바람의 눈','focus'],['바람길','open','돌풍 잇기','follow'],['폭풍의 왕관','cyclone']],
};
Object.assign(EFFECT,{
  open:'첫 주문이면 마력 +10',
  follow:'다른 주문 후 12초 내 +8 마력',
  danger:'체력 40% 미만 시 둘 12% 회복',
});
export const LINKS = [
  ['wall','meteor','가시 화산','orbit'],['drum','chain','뇌신의 북','sky'],
  ['guard','gust','수호 폭풍','cyclone'],['hourglass','snare','얼어붙은 숲','sanctuary'],
  ['chain','meteor','천둥 혜성','orbit'],['snare','drum','기습 행진','anthem'],
  ['gust','wall','폭풍 요새','grove'],['meteor','guard','불새의 귀환','dawn'],
  ['hourglass','chain','시공 뇌격','sky'],['drum','gust','천둥 회오리','cyclone'],
  ['wall','guard','불멸의 성채','dawn'],['snare','hourglass','영원의 감옥','eclipse'],
  ['guard','drum','빛의 진군','anthem'],['gust','meteor','창세의 유성','orbit'],
];
export const chapter = (w,id)=>13*WORLD_KEYS.indexOf(w)+WORLD_IDS.indexOf(id)+1;
export function place(n){
  return n>0&&n<=52?WORLDS[WORLD_KEYS[Math.floor((n-1)/13)]].mode+' '+((n-1)%13+1)+'장':'';
}
export const runeStage=(id,k)=>7+ARTS.indexOf(id)+8*k;
export const spellAt=n=>ARTS[(n-7)%8];
export function prizeFor(n,D) {
  if(n<1||n>52)return null;
  if(n<7){
    const group=D.config.spells.list.filter(x=>x.stage===WORLD_IDS[n-1]);
    return {n,id:group[0].id,name:group.map(s=>s.name).join(' · '),desc:group.map(s=>s.role).join(' · ')};
  }
  if(n<39){
    const id=spellAt(n),k=Math.floor((n-7)/8),[a,x,b,y]=TREE[id][k];
    return {n,id,k,name:NAMES[id]+' '+RUNES[k],desc:b?a+' / '+b:a+' · '+EFFECT[x]};
  }
  const [a,b,name,fx]=LINKS[n-39];
  return {n,id:a,link:n-39,name,desc:NAMES[a]+' → '+NAMES[b]+' · '+EFFECT[fx]};
}
export function spellBook(save){
  const earned=[];
  for(const w of WORLD_KEYS)for(const id of WORLD_IDS)if(completed(save,w,id))earned.push(chapter(w,id));
  return {earned,choices:{...save.spellPaths}};
}
export function branches(book,id) {
  const path=book?.choices?.[id]??0;
  return TREE[id]?.map((pair,k)=>{
    if(!book?.earned.includes(runeStage(id,k)))return null;
    const i=k<3&&(path&(1<<k))?2:0;
    return {name:pair[i],key:pair[i+1]};
  })??[];
}
export const grade=(book,id)=>1+branches(book,id).filter(Boolean).length;
export function selectPath(save,id,k,b) {
  if(!ARTS.includes(id)||!Number.isInteger(k)||k<0||k>2||!spellBook(save).earned.includes(runeStage(id,k)))return false;
  const choices=save.spellPaths??={};
  choices[id]=((choices[id]??0)&~(1<<k))|(b?1<<k:0);
  return true;
}
export function sealPreview(s){
  if(!s.spellBook||!s.spells.length||!s.plan[s.enc]?.boss)return null;
  const tier=WORLD_KEYS.indexOf(s.tier??(s.hard?'hard':'normal'));
  const n=chapter(WORLD_KEYS[tier],s.stage.id);
  // 새 등급이 생긴 뒤에는 그 등급으로 도전. 이전 저장에는 필요 수만큼 실제 보유한 최고 등급을 적용한다.
  const count=Math.min(s.spells.length,[1,2,3,3][tier]);
  const grades=s.spells.map(id=>grade(s.spellBook,id)).sort((a,b)=>b-a);
  const need=Math.min(grades[count-1],1+Math.max(0,Math.ceil((n-7)/8)));
  const available=s.spells.filter(id=>grade(s.spellBook,id)>=need);
  // 직전에 열린 주문과 이번 장의 작전용 주문을 우선한다. 옛 저장에도 실제 가진 선택지만 제시한다.
  const recommended=['meteor','wall','drum','chain','guard','hourglass','gust','snare','guard','wall','chain','hourglass','gust'][WORLD_IDS.indexOf(s.stage.id)];
  const prev=n>39?LINKS[n-40].slice(0,2):n>7?[spellAt(n-1)]:[recommended];
  const sorted=[...available.slice(n%available.length),...available.slice(0,n%available.length)];
  const choices=[...new Set([...prev,recommended,...sorted])].filter(id=>available.includes(id)).slice(0,count+1);
  const pairs=tier===3 ? LINKS.filter(([a,b],i)=>s.spellBook.earned.includes(39+i)&&available.includes(a)&&available.includes(b)).reverse() : [];
  // 이번 장 직전에 얻은 연계기를 먼저 안내하되, 이미 배운 다른 조합도 인정한다.
  if(pairs.length){
    const i=pairs.findIndex(([a,b])=>a===prev[0]&&b===prev[1]);
    if(i>0)pairs.unshift(...pairs.splice(i,1));
  }
  return {need,count,choices,used:[],left:count,pairs};
}
export const sealed=s=>!!s.spellSeal?.left;
export const linkRequired=q=>!!q?.pairs?.length&&q.left===q.count;
export function sealSteps(s){
  const q=s.spellSeal;
  if(!sealed(s))return [];
  if(!linkRequired(q))return q.choices.filter(k=>!q.used.includes(k));
  const follow=q.pairs.filter(([a])=>a===s.arc?.last&&s.time-s.arc.at<=14);
  return [...new Set(follow.length?follow.map(p=>p[1]):q.pairs.map(p=>p[0]))];
}
export const cracks=(s,id)=>sealed(s)&&sealSteps(s).includes(id);
export function sealTip(q){
  if(linkRequired(q))return NAMES[q.pairs[0][0]]+' → '+NAMES[q.pairs[0][1]]+' 연계 후 황금 주문 하나를 써요';
  const names=q.choices.filter(k=>!q.used.includes(k)).map(k=>NAMES[k]);
  if(names.length===1)return names[0]+' 주문으로 봉인을 푸세요';
  return names.join('·')+' 중 '+q.left+'개를 하나씩 써요';
}
// 결제, 수련, 덱 공격력으로 대신할 수 없는 마지막 관문. 마지막 타격이 그 즉시 들어가도록 피해 판정보다 먼저 푼다.
export function breakSeal(s,id){
  const q=s.spellSeal;
  if(!sealed(s))return 0;
  if(linkRequired(q)){
    const pair=pairReady(s,id);
    if(!pair||!q.pairs.some(([a,b])=>a===pair[0]&&b===pair[1]))return 0;
    q.used.push(pair[0],id);
    q.left-=2;
    return 2;
  }
  if(!cracks(s,id))return 0;
  q.used.push(id);
  q.left--;
  return 1;
}
export const magicWard=s=>s.arc?.ward&&s.time>=s.arc.openUntil?s.arc.ward:0;
export function startMagic(s,D) {
  if(!s.spellBook)return;
  s.spellSeal=sealPreview(s);
  const ward=s.tier==='god'?4:s.tier==='hardcore'?3:0;
  const ranks=Object.fromEntries(s.spells.map(k=>[k,grade(s.spellBook,k)]));
  s.arc={used:[],last:null,link:null,ranks,openUntil:0,
    ward:ward&&Math.min(ward,Math.max(...Object.values(ranks)))};
  const floor=s.spellSeal?[0,44,66,86][s.spellSeal.count]:s.enc===0?40:16;
  s.mana=Math.min(D.config.spells.max,Math.max(floor,s.mana));
}
export function pairReady(s,id) {
  const a=s.arc;
  if(!a?.last||a.link||s.time-a.at>14)return;
  return LINKS.find(([p,q],i)=>p===a.last&&q===id&&s.spellBook.earned.includes(39+i));
}
export function magicCast(s,D,id,es,us,api,broken) {
  const a=s.arc;
  if(!a)return {};
  const pieces=branches(s.spellBook,id), pair=pairReady(s,id);
  const first=!a.used.includes(id), effects=[], marks=new Set();
  const mana=v=>{s.mana=Math.min(D.config.spells.max,s.mana+v);};
  const buff=(stat,percent,left)=>s.allyBuffs.push({stat,percent,left});
  const low=[...us].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp);
  const enemy=es.filter(e=>e.hp>0);
  const back=[...enemy].sort((x,y)=>score(y)-score(x));
  function score(e){return e.eid===s.worldFight?.herald?10:e.heal?6:e.style==='ranged'||e.style==='support'?5:(e.seat??0)*.1;}
  const heavy=[...enemy].sort((x,y)=>y.hp-x.hp), injured=[...enemy].sort((x,y)=>x.hp/x.maxHp-y.hp/y.maxHp);
  function damage(targets,pct){
    for(const e of targets)if(e.hp>0){api.hit(e,e.maxHp*(e.boss?Math.min(1.5,pct*.15):pct)/100);marks.add(e.eid);}
  }
  function heal(n,v){for(const u of low.slice(0,n))if(u.hp>0)api.heal(u,u.maxHp*v/100);}
  function barrier(){buff('taken',-12,3);}
  function repair(v){const g=s.hanta?.gate?.u;if(g)g.hp=Math.min(g.max,g.hp+g.max*v/100);else barrier();}
  function push(v){for(const c of s.clashes??[])c.push=Math.min(.95,c.push+v);}
  function slow(){for(const e of enemy){e.slowPct=Math.max(e.slowLeft>0?e.slowPct:0,25);e.slowLeft=Math.max(3,e.slowLeft??0);}}
  if(broken)mana(10*broken);
  function add(key){
    switch(key){
      case 'comet':damage(heavy.slice(0,1),13);break;
      case 'hunt':damage(injured.slice(0,1),16);break;
      case 'thunder':damage(back.slice(0,2),9);break;
      case 'halo':barrier();break;
      case 'haste':buff('interval',-12,3);break;
      case 'roar':buff('dmg',14,3);break;
      case 'sap':heal(2,9);break;
      case 'rescue':heal(1,18);break;
      case 'frost':slow();break;
      case 'stall':for(const e of back.slice(0,2))e.gauge*=.5;break;
      case 'shatter':api.cut(1);{const e=back.find(e=>!e.boss);if(e)e.stunLeft=Math.max(e.stunLeft??0,1);}break;
      case 'rush':push(.15);break;
      case 'banner':if(s.hanta&&!s.hanta.owner)s.hanta.grab=Math.min(1,s.hanta.grab+.18);break;
      case 'tide':repair(6);break;
      case 'pulse':for(const u of low.slice(0,2))u.gauge=Math.min(1,u.gauge+.35);break;
      case 'focus':for(const k in s.spellCds)if(k!==id)s.spellCds[k]=Math.max(s.time,s.spellCds[k]-2);break;
      case 'battery':mana(6);break;
      case 'warmth':for(const u of low)if(u.hp/u.maxHp<.5)api.heal(u,u.maxHp*.08);break;
      case 'siege':damage(enemy.filter(e=>e.seat<3),8);break;
      case 'chill':for(const e of enemy)if(e.seat>=3&&!e.boss)e.stunLeft=Math.max(1,e.stunLeft??0);break;
      case 'orbit':damage(enemy,10);break;
      case 'grove':barrier();push(.3);break;
      case 'anthem':for(const u of us)u.gauge=Math.min(1,u.gauge+.45);break;
      case 'sky':damage(back.slice(0,3),14);break;
      case 'dawn':heal(2,16);barrier();break;
      case 'eclipse':for(const e of enemy)e.gauge*=.5;break;
      case 'sanctuary':for(const e of enemy)if(e.diveMark||e.style==='skirm')e.stunLeft=Math.max(1.5,e.stunLeft??0);repair(10);break;
      case 'cyclone':api.cut(2);slow();break;
      case 'open':if(a.last)return;mana(10);break;
      case 'follow':if(!a.last||a.last===id||s.time-a.at>12)return;mana(8);break;
      case 'danger':if(!low.length||low[0].hp/low[0].maxHp>=.4)return;heal(2,12);break;
      default:return;
    }
    effects.push(key);
  }
  for(const [i,p] of pieces.entries())if(p&&(first||i!==3))add(p.key);
  if(pair){if(!linkRequired(s.spellSeal))a.link=pair[2];add(pair[3]);}
  a.last=id;a.at=s.time;if(first)a.used.push(id);
  const title=pair?.[2]??(first?pieces[3]?.name:null)??pieces[0]?.name;
  return {rune:title,source:pair?.[0],link:pair?.[2],awaken:!!(first&&pieces[3]),effects,extra:[...marks],crack:broken?(sealed(s)?'봉인 '+s.spellSeal.left+'겹 남음':'봉인 해제!'):null};
}
