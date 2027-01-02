import { WEEK_LINKS, ROWS } from './worlds.js';

const live = u => !!u && !u.down && !u.resting && u.hp>0;
const ready = u => live(u) && u.seat!=null;
const wing = u => u.seat%3;

// 결전만 여섯 자리. 덱에 없는 지원군은 판정이 끝나면 수집·경험치 결산 전에 돌려보낸다.
export function councilTeam(s,makeGuest,hunter=s.huntLoan?.uid) {
  const active=s.field.filter(ready);
  const chosen=active.slice(0,6);
  if (hunter!=null && !chosen.some(x=>x.uid===hunter)) {
    const u=active.find(x=>x.uid===hunter);
    if(u)chosen[5]=u;
  }
  const original={field:s.field,bench:s.bench,seats:s.seats,loans:[]};
  s.councilTeam=original;
  s.field=chosen; s.bench=s.bench.map(()=>null); s.seats=s.seats.map(()=>null);
  for(const u of chosen)s.seats[u.seat]=u.uid;
  const reserve=original.bench.filter(live);
  const pool=[...new Set([...s.pool,'dog','rabbit','fox','rooster','bear','crow','tiger'])];
  while(chosen.length<6){
    const seat=[1,0,2,4,3,5,6,7,8].find(i=>s.seats[i]==null);
    const guest=pool.find(k=>!chosen.some(u=>u.speciesId===k)) ?? pool[0];
    const u=reserve.shift() ?? makeGuest(guest);
    if(u.councilGuest)original.loans.push(u.uid);
    u.seat=seat; s.seats[seat]=u.uid; chosen.push(u);
  }
}
export function releaseTeam(s) {
  const before=s.councilTeam;
  if(!before)return;
  for (const u of before.bench) if(u)u.seat=null;
  s.field=before.field; s.seats=before.seats; s.bench=before.bench;
  delete s.councilTeam;
}

// 세 보스가 동시에 싸운다. 각자 다른 패턴을 유지하되 한 명이 경고 중일 때 다른 광역기는 기다린다.
export function prepareCouncil(s) {
  const [king,...guards]=s.enemies;
  const budget=king.maxHp, power=king.attack;
  const split=[.72,.32,.32], intensity=[.76,.40,.40];
  // 노멀 전용 최종 보스 체력 2배와 각 난이도 보정을 거친 뒤의 수치다.
  // 상위 세계에서는 체력과 공격력을 따로 조정해 첫 일격에 전멸하는 상황을 줄인다.
  const [health,force]={normal:[1,1],hard:[2.35,1.20],hardcore:[2.65,1.28],god:[2.85,1.38]}[s.world.w];
  for(const [i,b] of [king,...guards].entries()){
    b.maxHp=b.hp=Math.max(1,Math.round(budget*split[i]*health));
    b.attack=Math.max(1,Math.round(power*intensity[i]*force));
    b.councilIndex=i;
    if(b.raid) for(const p of Object.values(b.raid.pats)) p.t+=i*2;
  }
  s.council={ids:s.enemies.map(e=>e.eid), defeats:0};
}
export function beginWorldBattle(s) {
  const m=s.world;
  s.worldFight=null;
  if(!m||m.w==='normal')return;
  const f=s.worldFight={count:0};
  if(m.w==='hard'){
    const herald=s.enemies.find(e=>!e.boss && wing(e)===m.row) ?? s.enemies.find(e=>!e.boss) ?? s.enemies.at(-1);
    if(!herald)return;
    f.herald=herald.eid;
    f.window=m.at+(s.plan[s.enc].boss?3:0);
    f.deadline=s.hanta?.beat==='face'?null:f.window;
    f.rally=null;
    f.order='wall';
    if(s.orders)s.orders.title=m.name;
  }
  if(m.w==='hardcore') {
    f.tides=[[m.at,m.at+m.duration,m.row]];
    if(m.next>=0)f.tides.push([m.at+m.duration+6,m.at+2*m.duration+6,m.next]);
    f.flood=null; f.detours={};
  }
  if(m.w==='god')f.links=[null,null];
}
export function worldOrder(s) {
  const f=s.worldFight;
  if(!f)return null;
  if(f.order==='cycle')return ['middle','medic','gate'][Math.floor(Math.max(0,s.encTime-f.deadline)/5)%3];
  return f.order;
}
export function bannerTarget(s,u,es,style) {
  const f=s.worldFight;
  if(f?.herald==null || f.rally!==null || style==='bruiser'||wing(u)!==s.world.row)return;
  return es.find(e=>e.eid===f.herald && (!e.flying || u.stats.canHitFlying || u.stats.range>1));
}
const air = u => u.flying || u.stats?.flyer || ['eagle','crow'].includes(u.speciesId);
const token=u=>u.uid!=null?'u'+u.uid:'e'+u.eid;
export function tideTrip(s,u) {return s.worldFight?.detours?.[token(u)];}
export function tickWorldBattle(s,style) {
  const f=s.worldFight,m=s.world,t=s.encTime;
  if(!f)return;
  if(f.herald!=null && f.rally===null){
    const e=s.enemies.find(x=>x.eid===f.herald);
    // 대치가 최장 9초라 봉화의 5~8초는 한쪽이 돌격한 순간부터 센다.
    if(f.deadline==null && (s.hanta?.beat!=='face'||!live(e)))f.deadline=t+f.window;
    if(f.deadline!=null && (!live(e)||t>=f.deadline)) {
      f.rally=live(e); f.order=f.rally?m.order:'front';
      if(f.rally) {
        if(s.hanta?.waves?.length)s.hanta.waves=s.hanta.waves.map((w,i)=>i===s.hanta.wave?{...w,at:1}:w);
        if(s.hanta)s.hanta.grab=Math.max(-1,s.hanta.grab-.22);
      } else {
        if(s.hanta)s.hanta.grab=Math.min(1,s.hanta.grab+.22);
        s.worldMerit=(s.worldMerit??0)+1;
      }
    }
  }
  if(f.tides) {
    const current=f.tides.find(([a,b])=>a<=t&&t<b);
    const row=current?.[2]??null;
    if(row!==f.flood) {
      f.flood=row; f.detours={};
      if(row==null) { f.ebb=t+3; return; }
      f.count++;
      // 하나로 합류하는 한타 전장. 침수된 길의 지상 근접조는 가장 가까운 열린 길로 우회한다.
      for(const u of [...s.field,...s.enemies]){
        if(!ready(u)||wing(u)!==row||air(u)||u.boss)continue;
        const role=u.uid!=null?style(u):u.style;
        if(role==='ranged'||role==='support')continue;
        const bypass=row===1?(u.seat<3?0:2):1;
        f.detours[token(u)]={from:row,to:bypass,at:t,until:t+(role==='skirm'?1.15:1.85)};
      }
      s.clashes=s.clashes.filter(c=>!f.detours['u'+c.uid]&&!f.detours['e'+c.eid]);
    }
  }
}
export const crossingTide=(s,u)=>s.encTime<tideTrip(s,u)?.until;
export function worldPace(s,u) {
  const f=s.worldFight;
  if(!f)return 1;
  if(f.tides && f.ebb>s.encTime && u.uid!=null && s.hanta?.at!=null && s.time-s.hanta.at<4)return 1.20;
  if(f.rally===false && u.eid!=null && s.encTime<f.deadline+2)return .86;
  return 1;
}

// hpNote 원본만 사용한다. 화면 효과, 스스로 회복, 지속 피해는 연계 횟수에 넣지 않는다.
export function worldNote(s,row,style) {
  const f=s.worldFight,m=s.world;
  if(!f?.links||f.joined||s.phase!=='fight'||!row.by)return;
  const hit=row.side==='e'&&row.by.side==='u'&&row.d<0&&row.kind==='hit';
  const heal=row.side==='u'&&row.by.side==='u'&&row.by.id!==row.id&&row.kind==='heal'&&row.d>0;
  const hurt=row.side==='u'&&row.by.side==='e'&&(row.d<0||row.blocked>0);
  if(!hit&&!heal&&!hurt)return;
  const uid=hurt?row.id:row.by.id,u=s.field.find(x=>x.uid===uid);
  if(!u)return;
  const tags=[];
  if(hit) {
    tags.push('hit','strike',style(u)==='ranged'||u.stats.range>1?'range':'melee');
    if(row.big)tags.push('skill');
    if(u.kind==='chimera'||u.stage==='spirit')tags.push('myth');
  }
  if(heal)tags.push('heal');
  if(hurt&&row.d<0)tags.push('wound');
  if(hurt&&row.blocked>0)tags.push('block');
  const chains=[[m.first,m.last],WEEK_LINKS[s.godRule]];
  for(const [i,chain] of chains.entries()){
    if(!chain)continue;
    const [first,last]=chain, a=f.links[i];
    if(a && a.uid!==uid && s.time-a.t<=5 && tags.includes(last) &&
      (last!=='hit'||row.id===a.id) && (last!=='heal'||row.id===a.uid)){
      f.joined=[a.uid,uid]; f.weekly=!!i;
      s.worldMerit=(s.worldMerit??0)+1;
      // 한 번만 차오르는 마나. 이미 진행 중인 보스 시전과 판정 시각은 그대로 둔다.
      const value=Math.min(s.dataRef?.config.spells?.max??100,s.mana+10);
      f.mana=Math.floor(value)-Math.floor(s.mana);
      s.mana=value;
      break;
    }
    if(tags.includes(first))f.links[i]={uid,id:row.id,t:s.time};
  }
}
export function forecast(s){
  if(!s.worldFight?.joined)return null;
  let next=null;
  for(const e of s.enemies) if(live(e)&&e.raid) {
    for(const p of e.raid.def.patterns??[]){
      const timer=e.raid.pats[p.id];
      if(!timer||timer.t<=0||(p.phase??1)>e.raid.phase+1||(p.once&&timer.n))continue;
      if(!next||timer.t<next.left)next={left:timer.t,id:e.id,pattern:p.id};
    }
  }
  return next;
}
export function worldStatus(s,T) {
  const f=s.worldFight;
  if(!f)return '';
  if(f.herald!=null){
    if(f.rally!==null)return f.rally?'봉화 점화 · 적 공세':'전령 차단 · 적 분산';
    const time=f.deadline==null?'격돌 후 '+f.window:Math.max(0,Math.ceil(f.deadline-s.encTime));
    return '⚑ '+ROWS[s.world.row]+' 전령 · '+time+'초';
  }
  if(f.tides){
    if(f.flood!=null)return '밀물 · '+ROWS[f.flood]+' 우회';
    if(f.ebb>s.encTime)return '간조 · 지금 돌격';
    const q=f.tides.find(([at])=>s.encTime<at);
    return q?'☾ '+ROWS[q[2]]+' 밀물  '+Math.ceil(q[0]-s.encTime)+'초':'밀물 종료 · 전선 합류';
  }
  if(f.joined) {
    const p=forecast(s);
    return p&&p.left<=5?'★ '+T('raid.pat.'+p.id+'.'+p.pattern)+' 임박':'★ 별자리 완성'+(f.mana?' · 마력 +'+f.mana:'');
  }
  return f.links?.some(a=>a&&s.time-a.t<=5)?'★ ☆  동료와 연결해요':'☆ ☆  '+s.world.name;
}
