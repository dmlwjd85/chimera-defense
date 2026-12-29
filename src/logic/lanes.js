// 한 교전만 유지되는 전선. 전투 시계로 이동·합류·복귀를 결정하고 렌더러는 결과만 보간한다.
import { assignRaid, raidingBase } from './laneBases.js';
import { home, key, post, lane, has, LANES, ORDERS } from './lineup.js';
import { terrain, fieldTick, laneFactor, bossTick } from './laneMaps.js';
import { crossing } from './routes.js';
import { initGround, placeOnGround, roadTick, beginTrip, haltTrip, route, canSoar, contact } from './terrain.js';
import { supportEvent, opening } from './tacticReport.js';
import { eco } from './relics.js';

const cap = (x,n=1) => Math.max(-n,Math.min(n,x));
const hp = x=>x.hp/x.maxHp;
const flank = x=>['fox','wolf','eagle','monkey','crow'].some(id=>has(x,id));
const rowOf = (s,x)=>s.fronts?.rows[lane(s,x)];
const sides = [0,1,2];

export function beginFronts(s,D) {
  if (s.duel || !s.teamwork || s.hanta) { s.fronts=null; return; }   // 한타 전장(hanta.js)에는 길이 없음
  const perks={};
  for (const k of ['boots','snare','oath','feather','pack','bastion']) perks[k]=!!eco(s,D,'lane_'+k);
  s.fronts={
    rows:sides.map(i=>({i,pressure:0,shift:0,allies:0,foes:0,break:0,lock:0})),
    posts:{}, perks, map:terrain(s), next:0, nextSpeech:0, ready:0, order:null, join:null,
    report:{won:0,lost:0,rotations:0,fights:0,blocks:0,misses:0,orders:0}
  };
  initGround(s,D);
  for(const x of [...s.field,...s.enemies])placeOnGround(s,x);
}
function announce(s,i,text,u=null) {
  const f=s.fronts;
  f.message={i,text,until:s.encTime+1.8};
  s.events.push({type:'lanePlay',i,text,uid:u?.uid});
}
function teamfight(s,i,text,force=false) {
  const f=s.fronts;
  if (!force && (f.join || f.ready>s.encTime)) return;
  f.join={i,until:s.encTime+4};
  f.ready=s.encTime+7;
  f.report.fights++;
  announce(s,i,text);
}
// 실제 두더지 보스의 이번 잠복에만 유효하다. 이동·기절 중인 동물은 길목을 지킬 수 없다.
function mole(s) {
  return s.fronts?.ground?.id==='stage-11'&&s.enemies.find(e=>e.hp>0&&e.boss&&e.id==='boss_mole'&&e.raid);
}
export function sealStatus(s,style) {
  const boss=mole(s);
  if(!boss)return null;
  const g=s.fronts.ground,side=opening(g);
  if(!side)return {reason:'7초에 위, 14초에 아래 샛굴이 열려요'};
  const stationed=(x,i)=>{
    const p=post(s,x);
    return x.seat!=null&&x.hp>0&&!x.resting&&!x.down&&p?.at===i&&!p.missing&&!p.bridge&&p.to==null;
  };
  const guards=s.field.filter(x=>stationed(x,1)&&style(x)==='bruiser');
  const scouts=s.field.filter(x=>stationed(x,side.i));
  if(!guards.length)return {reason:'가운데 길에 방패 역할이 필요해요'};
  if(!scouts.length)return {reason:LANES[side.i]+'쪽 길에 동료가 필요해요'};
  if(guards.every(x=>x.stunLeft>0)||scouts.every(x=>x.stunLeft>0))return {reason:'기절이 풀리면 샛굴을 막을 수 있어요'};
  const left=Math.min(g.until-s.encTime,boss.raid.hide-s.time);
  if(!(left>0))return {reason:'보스가 땅속에 숨었을 때만 봉쇄해요'};
  return {i:side.i,boss,left,reason:side.name+' · 지금 막으면 잠복이 풀려요!'};
}

// 지휘할 수 없는 길에는 자원을 쓰지 않는다. 전군 이동은 전열부터 출발한다.
export function mobilize(s,i,id,style) {
  if(s.fronts.map.closed===i)return [];
  if(id==='seal'){
    const cut=sealStatus(s,style);
    return cut?.boss&&cut.i===i?[cut.boss]:[];
  }
  const live=s.field.filter(u=>u.hp>0 && !u.down && !u.resting && u.seat!=null);
  const here=live.filter(x=>lane(s,x)===i);
  const send=live.filter(x=>lane(s,x)!==i && !post(s,x)?.locked && !post(s,x)?.bridge && !(x.stunLeft>0) && route(s,x,i)?.length);
  if (id==='call') {
    const side=opening(s.fronts.ground);
    const score=x=>Math.abs(lane(s,x)-i)+
      (side&&i===1&&lane(s,x)===side.i?-2:0)+
      (side&&lane(s,x)===1&&style(x)==='bruiser'?3:0)+
      (s.fronts.rows[lane(s,x)].allies<=1&&s.fronts.rows[lane(s,x)].foes?3:0)-
      (has(x,'eagle')?1:0)-(style(x)==='support'||has(x,'dog')?.5:0);
    return send.sort((x,y)=>score(x)-score(y)).slice(0,1);
  }
  if (id==='shift') return send;
  return here;
}
export function giveOrder(s,i,id,targets) {
  const f=s.fronts;
  if(id==='seal'){
    const boss=targets[0];
    boss.raid.hide=0;
    s.events.push({type:'raidHideEnd',eid:boss.eid});
    f.tactics.cuts++;
    f.sealedUntil=s.encTime+1.8;
    f.report.orders++;
    announce(s,i,'샛굴 봉쇄! 잠복 해제!');
    return;
  }
  f.order={id,i,until:s.encTime+5,targets:targets.map(x=>x.uid),at:s.encTime};
  for (const x of targets) {
    const p=post(s,x);
    if (p && p.to!=null && (id==='guard'||id==='back'||id==='press'||p.to!==i)) haltTrip(s,x);
  }
  f.report.orders++;
  if (id==='shift') teamfight(s,i,'전원 집결!',true);
  else if (id==='call') announce(s,i,'도와줘!');
  else announce(s,i,ORDERS[id][0]);
  if (id==='back') {
    f.rows[i].pressure=Math.max(-.8,f.rows[i].pressure-.22);
    for (const x of s.field) if (lane(s,x)===i && post(s,x)) post(s,x).dodge=true;
  }
}
const ordered = (f,i)=>f.order?.i===i ? f.order.id : null;
export function defendLane(s,x,amount) {
  const f=s.fronts;
  if (!f) return amount;
  const p=post(s,x), order=ordered(f,lane(s,x));
  if (p?.dodge && order==='back') { p.dodge=false; return .4*amount; }
  if (order==='guard') return .8*amount;
  return amount;
}
export function laneSpeed(s,x) {
  if (!s.fronts) return 1;
  const moving=post(s,x)?.to!=null;
  return laneFactor(s,x) * (moving?.78:1);
}
function force(s,x,style) {
  const st=x.uid!=null?style(x):x.style;
  const k=st==='bruiser'?1.35:st==='support'?.65:1;
  return k*(x.boss?1.7:1)*(.48+.52*hp(x))*(x.stunLeft>0?.4:post(s,x)?.to!=null?.45:1);
}
export function linePush(s,c,dp) {
  const f=s.fronts;
  if (!f) return dp;
  const row=f.rows[c.lane], order=ordered(f,c.lane);
  const slide=f.map.kind==='ice' && c.lane===f.map.i ? 1.3 : 1;
  const k=order==='press'&&dp>0?1.35:order==='guard'&&dp<0?.45:1;
  return dp*slide*k + row.pressure*.035*Math.abs(dp);
}
function fronts(s,us,es,style,dt) {
  const f=s.fronts;
  for (const r of f.rows) {
    const i=r.i, a=us.filter(x=>lane(s,x)===i), b=es.filter(x=>lane(s,x)===i);
    r.allies=a.length; r.foes=b.length;
    const total=xs=>xs.reduce((v,x)=>v+force(s,x,style),0);
    let ours=total(a), theirs=total(b);
    const order=ordered(f,i);
    if (s.form?.u==='eo'&&i===1 && s.encTime<6) ours*=1.18;
    if (s.form?.u==='wing'&&i!==1&&a.length>=2) ours*=1.3;
    if (a.some(x=>has(x,'bison'))) ours+=.28;
    if (r.pressure<0 && a.some(x=>has(x,'bear'))) ours+=.5;
    if (a.length>1 && a.some(x=>has(x,'ant'))) ours+=.32;
    if (us.some(x=>has(x,'ant')&&has(x,'bear')&&Math.abs(lane(s,x)-i)===1)) ours+=.42;
    if (order==='press'&&a.length) ours+=1;
    if (order==='back') ours*=.55;
    const c=s.clashes.find(c=>c.lane===i);
    let diff=cap((ours-theirs)/Math.max(ours+theirs,1)+(c?.push??0)*.4);
    if (diff<0) {
      if (a.some(x=>style(x)==='bruiser') && crossing(s,i,i===1?0:1)<.8) diff*=.77;
      if (order==='guard') diff*=.2;
      if (s.form?.u==='bang'&&us.some(x=>Math.abs(lane(s,x)-i)===1)) diff*=.68;
      if (i===1 && s.form?.u==='hak' && s.encTime<4) diff*=1.3;
    }
    const k=f.map.kind==='ice'&&f.map.i===i?1.35:1;
    const decay=ours+theirs===0?.55:Math.abs(diff)<.12?.22:.055;
    r.pressure=cap(r.pressure+(diff*.39*k-r.pressure*decay)*dt);
    if (b.length&&!a.length && f.perks.snare) {
      f.perks.snare=false;
      b[0].stunLeft=Math.max(b[0].stunLeft||0,b[0].boss?.6:1.8);
      r.pressure=0;
      announce(s,i,'덫 발동!');
    }
    if (r.pressure>-.7 && r.pressure<.7) r.break=0;
    if (Math.abs(r.pressure)<.82 || r.break || r.lock>s.encTime) continue;
    r.lock=s.encTime+5;
    r.break=Math.sign(r.pressure);
    if (r.break>0) {
      f.report.won++;
      const target=f.rows.filter(t=>t.i!==i && es.some(x=>lane(s,x)===t.i))
        .sort((a,b)=>Math.abs(i-a.i)-Math.abs(i-b.i)||a.pressure-b.pressure)[0];
      if (target) teamfight(s,target.i,LANES[i]+' 돌파! 협공');
    } else {
      f.report.lost++;
      if (i===1 && f.perks.bastion) {
        f.perks.bastion=false;
        for (const u of us) u.shieldT=Math.max(u.shieldT||0,s.time+2);
        r.pressure=-.3;
        announce(s,i,'최후의 보루!');
      } else if (us.length>1) teamfight(s,i,'길이 뚫려요!');
    }
  }
}

// 도착한 순간에만 합류 기술을 발동. 새 명령으로 이동을 반복해도 교전당 한 번만 가능하다.
function arrive(s,x,p,us,es,api) {
  const f=s.fronts;
  p.at=p.to; p.to=null; p.free=s.encTime+2.8;
  if (p.raid) p.raidUntil=s.encTime+3.5;
  if (x.uid==null) return;
  f.report.rotations++;
  if (f.order && f.order.i===p.at && f.order.targets.includes(x.uid)) {
    f.report.helper=x.stats.name;
    f.message={i:p.at,text:x.stats.name+' 합류!',until:s.encTime+1.8};
  }
  if (f.order?.id==='call' && f.order.i===p.at && f.rows[p.at].foes) teamfight(s,p.at,'지원 도착!',true);
  if (p.used) return;
  p.used=true;
  const friends=us.filter(u=>lane(s,u)===p.at).sort((a,b)=>hp(a)-hp(b));
  const enemies=es.filter(e=>lane(s,e)===p.at).sort((a,b)=>b.seat-a.seat);
  const target=enemies[0];
  const rescue=has(x,'dog')||f.perks.oath;
  if (rescue&&friends.some(u=>u!==x)) {
    const ally=friends.find(u=>u!==x);
    if(!(ally.shieldT>=s.time+1.4)) supportEvent(f,x,ally,'cover');
    ally.shieldT=Math.max(ally.shieldT||0,s.time+1.4);
    if (!has(x,'dog')) f.perks.oath=false;
  }
  if (target && (has(x,'tiger')||has(x,'monkey'))) target.gauge=Math.max(0,target.gauge-.45);
  if (has(x,'bighorn')||has(x,'bison')) {
    f.rows[p.at].pressure=cap(f.rows[p.at].pressure+.3);
    for (const c of s.clashes) if (c.lane===p.at) c.push=Math.min(.95,c.push+.14);
  }
  if (has(x,'rabbit')) for (const u of friends.slice(0,has(x,'rooster')?9:1)) {
    const amt=api.healA(s,u,.045*u.maxHp,x,'순회 치료');
    if (amt) api.aid(s,'heal',x,u,{amt});
  }
  if (has(x,'grasshopper')) for (const u of friends) u.gauge=Math.min(1,u.gauge+.22);
  if (s.encTime>f.nextSpeech && !f.order) {
    announce(s,p.at,rescue?'지켜 줄게!':has(x,'rabbit')?'치료할게!':flank(x)?'뒤를 칠게!':'같이 가자!',x);
    f.nextSpeech=s.encTime+1.6;
  }
}
// 앞줄 가운데에 놓은 방패는 자동 추격·호위·한타가 서로 다른 길로 끌고 갈 수 없다.
// 적이 들어올 때는 선봉이 길을 받는다. 산길에서 중앙이 비면 먼저 이동한 동료를 따라간다.
function holdCenter(s,x,p,dest,ordered) {
  const f=s.fronts;
  if(f.lead!==x.uid||x.uid==null||p.at!==1||f.ground.closed===1||ordered)return false;
  if(f.order?.i===1&&f.order.id==='guard')return true;
  const foe=s.enemies.some(e=>{
    const q=post(s,e);
    return e.hp>0&&q&&!q.missing&&(q.to===1||q.at===1&&q.to==null);
  });
  if(foe)return true;
  if(f.ground.id!=='forest-3')return false;
  if(s.encTime<3.5)return true;
  const friends=s.field.filter(a=>a!==x&&a.hp>0&&!a.down&&!a.resting&&post(s,a)&&!post(s,a).missing);
  if(!friends.length)return false;
  const joining=friends.some(a=>(post(s,a).to??lane(s,a))===dest);
  if(joining)return false;
  // 사거리 밖의 적이 끝까지 나오지 않는 경우에도 교착을 만들지 않는다.
  return s.encTime<6 || friends.some(a=>s.enemies.some(e=>e.hp>0&&lane(s,e)===(post(s,a).to??lane(s,a))));
}
function move(s,x,i,urgent=false,pursue=false) {
  const f=s.fronts,p=post(s,x);
  if (!p || p.locked&&!pursue || p.at===i || p.to!=null || !urgent && p.free>s.encTime) return false;
  // 양쪽이 서로의 빈 원래 길을 쫓으면 다리 양끝에서 계속 엇갈린다.
  // 먼저 출발한 쪽이 건너올 때 받는 쪽은 그 길에서 기다린다.
  const ordered=x.uid!=null&&f.order?.targets.includes(x.uid);
  if(holdCenter(s,x,p,i,ordered))return false;
  if(!ordered&&x.uid!=null&&f.watch?.includes(x.uid)&&p.at===home(x))return false;
  const mustMove=p.at===f.ground.closed||ordered||s.teamwork?.aid?.from===x.uid&&x.uid!=null;
  if(!mustMove){
    const enemies=x.uid!=null?s.enemies:s.field;
    if(enemies.some(y=>y.hp>0&&!y.down&&!y.resting&&post(s,y)?.to===p.at))return false;
  }
  const fly=canSoar(f.ground,x,s.encTime);
  const quick=x.uid!=null && (f.perks.boots||f.perks.pack&&f.join);
  const travel=beginTrip(s,x,i,(fly?315:238)*(quick?1.35:1)*laneFactor(s,x));
  if(travel&&!ordered&&x.uid!=null&&x.uid===f.lead&&p.at===1&&f.ground.id==='forest-3'){
    const escort=s.field.some(a=>a!==x&&a.hp>0&&!a.down&&!a.resting&&(post(s,a)?.to??lane(s,a))===i);
    announce(s,i,x.stats.name+(escort?' 호위하러 가요!':' 적을 막으러 가요!'),x);
  }
  return travel;
}
function rotate(s,us,es,style) {
  const f=s.fronts, rows=f.rows, time=s.encTime;
  const full=rows.filter(r=>r.foes);
  if (!full.length) return;
  const crisis=rows.filter(r=>r.foes>0).sort((a,b)=>a.pressure-b.pressure)[0];
  if (s.form?.u==='hak' && !f.trap && rows[1].foes && time>=2.5) {
    f.trap=true; teamfight(s,1,'양쪽에서 포위!');
  }
  // 맞붙은 전열은 유지하고, 비어 버린 길에는 한 명만 먼저 보낸다.
  const backup=new Set(us.map(u=>post(s,u).to).filter(i=>i!=null));
  const wounded=us.filter(x=>hp(x)<.65).sort((a,b)=>hp(a)-hp(b))[0];
  for (const x of us) {
    const p=post(s,x),r=rows[p.at], tank=style(x)==='bruiser';
    if (raidingBase(s,x) || p.locked || p.to!=null || s.teamwork?.aid?.from===x.uid) continue;
    const order=f.order;
    if (order?.id==='guard'&&p.at===order.i) continue;
    if (es.some(e=>e.raid?.shield?.mode==='lanes') && !order) {
      move(s,x,home(x),true);
      continue;
    }
    if (order?.id==='call' || order?.id==='shift') {
      const wait=order.id==='call'||tank?0:style(x)==='support'?.5:.25;
      if (order.targets.includes(x.uid)&&time>=order.at+wait) move(s,x,order.i,true);
      continue;
    }
    if (order?.id==='press' && p.at===order.i && r.pressure<.72) continue;
    if (order?.id==='back' && p.at===order.i) continue;
    if (time<2.2 || p.free>time) continue;
    if (f.lead===x.uid&&f.ground.id==='forest-3'&&!order) {
      if(p.at!==1&&!r.foes&&rows[1].foes&&move(s,x,1))continue;
      if(p.at===1&&!r.foes&&time>=3.5){
        const friend=us.filter(a=>a!==x).sort((a,b)=>hp(a)-hp(b)).find(a=>{
          const i=post(s,a).to??lane(s,a);
          return i!==1&&rows[i].foes;
        });
        if(friend&&move(s,x,post(s,friend).to??lane(s,friend)))continue;
      }
    }
    const global=has(x,'eagle')||x.stats?.flyer;
    if (has(x,'rabbit')&&wounded && wounded!==x && !p.used) { move(s,x,lane(s,wounded)); continue; }
    if ((has(x,'dog')||has(x,'tiger')) && crisis.pressure<-.22 && (global||Math.abs(crisis.i-p.at)<=1)) {
      if (move(s,x,crisis.i)) continue;
    }
    if (f.map.closed===p.at) { move(s,x,p.at===1?0:1); continue; }
    const pack=has(x,'fox')&&has(x,'wolf');
    if (f.join && f.join.i===r.i) continue;
    if (f.join && (f.perks.pack||flank(x)||!r.foes||style(x)==='support'||f.trap) && !(tank&&r.foes&&r.allies===1)) {
      if (move(s,x,f.join.i)) continue;
    }
    if (tank&&r.foes) continue;
    if (crisis.allies===0 && crisis.pressure<-.35 && !backup.has(crisis.i) && r.allies>=2 && !flank(x)) {
      if (move(s,x,crisis.i)) { backup.add(crisis.i); continue; }
    }
    const wide=flank(x)&&crossing(s,p.at,p.at===1?0:1)>=.95;
    const free=!r.foes && (time>=3.45||r.pressure>.48||flank(x)&&time>=(wide?2.2:2.7));
    if (free || (flank(x)&&r.allies>1 && r.pressure>.32)) {
      const goal=full.filter(t=>t.i!==r.i).sort((a,b)=>Math.abs(a.i-r.i)-Math.abs(b.i-r.i)||a.pressure-b.pressure)[0];
      if (goal && move(s,x,goal.i)) {
        p.raid=flank(x)||r.pressure>.7;
        if (pack && p.raid) teamfight(s,goal.i,'협공 사냥!');
      }
    }
  }
  for (const e of es) {
    const p=post(s,e), r=rows[p.at];
    if (raidingBase(s,e) || p.locked || e.chase || e.boss || r.allies || r.pressure>-.7) continue;
    const target=rows.filter(t=>t.allies).sort((a,b)=>Math.abs(a.i-r.i)-Math.abs(b.i-r.i)||a.allies-b.allies)[0];
    if (target) { p.raid=true; move(s,e,target.i); }
  }
}

function passives(s,us,es) {
  for (const u of us) {
    const p=post(s,u), r=rowOf(s,u);
    if (has(u,'rooster') && !p.song && s.encTime>2) {
      p.song=true;
      for (const x of us) if (Math.abs(lane(s,x)-p.at)<=1) x.gauge=Math.min(1,x.gauge+.12);
    }
    const victim=es.find(e=>contact(s,u,e,200) && !e.boss);
    if (has(u,'snake') && victim && !p.trap) {
      p.trap=true;
      victim.slowLeft=Math.max(victim.slowLeft||0,2);
      victim.slowPct=Math.max(victim.slowPct||0,20);
    }
    if (has(u,'frog') && !p.hook && !r.foes && s.encTime>=1.8) {
      const t=es.find(e=>!e.boss && Math.abs(lane(s,e)-p.at)===1 && !post(s,e).locked);
      if (t&&move(s,t,p.at)) {
        p.hook=true;
        if (has(u,'snake')) {
          t.poisonLeft=Math.max(t.poisonLeft||0,2);
          t.poisonDps=Math.max(t.poisonDps||0,t.maxHp*.018);
          t.poisonBy=u.uid;
        }
        announce(s,p.at,'이리 와!',u);
      }
    }
  }
}
export function tickFronts(s,dt,us,es,api) {
  const f=s.fronts;
  if (!f) return;
  const t=s.encTime;
  f.lead=us.find(x=>x.seat===1&&api.styleOf(x)==='bruiser')?.uid;
  // 첫 잠복 때 위에 배치한 동료 한 명이 길목을 지킨다. 직접 이동 지시와 치료 요청은 우선한다.
  if(f.ground.id==='stage-11'){
    const boss=mole(s);
    if(boss&&t<7&&!f.watch){
      const anchor=us.find(x=>home(x)===1&&api.styleOf(x)==='bruiser');
      const scout=us.find(x=>home(x)===0&&api.styleOf(x)!=='support')??us.find(x=>home(x)===0);
      f.watch=anchor&&scout?[anchor.uid,scout.uid]:[];
    }
    if(!boss||t>=14||t>=7&&!(boss.raid.hide>s.time))f.watch=null;
    else if(f.watch)f.watch=f.watch.filter(id=>us.some(x=>x.uid===id)&&s.teamwork?.aid?.from!==id&&!f.order?.targets.includes(id));
  }
  roadTick(s,dt,us,es,move,(x,p)=>arrive(s,x,p,us,es,api),api.styleOf);
  if (f.order?.until<=t) f.order=null;
  if (f.order?.id==='press' && f.rows[f.order.i].pressure>=.72) {
    const goal=f.rows.filter(r=>r.i!==f.order.i&&r.foes).sort((a,b)=>a.pressure-b.pressure)[0];
    if (goal) {
      for (const x of us) if (f.order.targets.includes(x.uid)&&move(s,x,goal.i,true)) post(s,x).raid=true;
      teamfight(s,goal.i,'돌파! 뒤를 쳐!',true);
      f.order=null;
    }
  }
  if (f.join?.until<=t) f.join=null;
  if (f.next<=t) {
    const step=f.last==null?dt:t-f.last;
    f.last=t; f.next=t+.2;
    for (const x of [...us,...es]) {
      const p=f.posts[key(x)]??={at:home(x),to:null,free:0};
      if (p.raidUntil<=t && p.to==null) p.raid=false;
      const c=s.clashes.find(a=>x.uid!=null?a.uid===x.uid:a.eid===x.eid||a.helpers.includes(x.eid));
      p.locked=!!c||!!x.diveMark||x.pinnedBy!=null||x.stunLeft>0;
      if (c && !p.bridge) haltTrip(s,x);
    }
    fronts(s,us,es,api.styleOf,step);
    fieldTick(s,us,es,api,move,announce);
    bossTick(s,us,es,api,teamfight,announce);
    passives(s,us,es);
    assignRaid(s,us,es,api.styleOf,move);
    rotate(s,us,es,api.styleOf);
  }
  for (const r of f.rows) {
    const goal=r.pressure*110;
    r.shift+=cap((goal-r.shift)*3,65)*dt;
  }
}
export function laneTarget(s,x,list,style) {
  const f=s.fronts,p=post(s,x);
  if (!p || p.locked || p.to!=null) return null;
  const ally=x.uid!=null;
  const pool=list.filter(t=>!ally||!t.flying||x.stats.canHitFlying||x.stats.range>1);
  const local=pool.filter(t=>lane(s,t)===p.at);
  if (!local.length) return null;
  const rear=t=>['support','ranged'].includes(ally?t.style:style(t));
  const weak=xs=>xs.sort((a,b)=>hp(a)-hp(b))[0];
  if (ally && f.counter?.i===p.at && local.some(e=>e.boss)) return local.find(e=>e.boss);
  if (p.raid || ally && flank(x) && f.join?.i===p.at) {
    return weak(local.filter(rear))??weak(local);
  }
  if (ally && has(x,'crow') && pool.some(t=>hp(t)<.28)) return weak(pool);
  if (ally && f.map.kind==='peak' && p.at===f.map.i && x.stats.range>1) return weak(pool);
  if (ally && x.stats.range<=1 && pool.some(t=>t.style==='bruiser')) return weak(local.filter(t=>!rear(t)));
  if (ally && style(x)==='ranged') return weak(local.filter(t=>t.flying))??weak(local);
  if (!ally && (x.style==='skirm' || !x.advance && !p.raid)) return null;
  return weak(local);
}
export function lanePatient(s,u,us) {
  if (!s.fronts) return null;
  return us.filter(x=>hp(x)<.95 && (has(u,'rabbit')||lane(s,x)===lane(s,u)))
    .sort((a,b)=>hp(a)-hp(b))[0];
}
export function lineSummary(f) {
  if (!f) return '';
  const a=f.report;
  return (a.helper?a.helper+' 합류  ·  ':'')+'돌파 '+a.won+'  ·  밀림 '+a.lost+'  ·  합류 '+a.rotations+'  ·  한타 '+a.fights+(a.blocks+a.misses?'  ·  차단 '+a.blocks:'');
}

// 한타 선택지는 현재 실행할 수 있는 두 가지 지시만 보여 준다. 지나치면 원래 역할 AI가 계속 싸운다.
export function turningPoint(s,style) {
  const f=s.fronts;
  if (!f || f.ground?.warn && f.ground.future.closed!=null || f.order || s.charging || s.encTime<2.8 || s.bossWarn || f.warning || f.map.warn!=null) return null;
  // 첫 잠복이 끝날 때까지 일반 제안이 봉쇄 지휘를 먼저 소모하지 않게 한다.
  const boss=mole(s);
  if(boss&&(s.encTime<7||boss.raid.hide>s.time))return null;
  const choices=[];
  function add(i,id) {
    if (i==null || f.map.closed===i || choices.some(x=>x.i===i&&x.id===id)) return;
    const group=mobilize(s,i,id,style);
    if (!group.length) return;
    const verb={press:'돌파',guard:'사수',call:'지원',shift:'집결',back:'후퇴'}[id];
    choices.push({i,id,label:LANES[i]+' '+verb});
  }
  const busy=f.rows.filter(r=>r.foes&&r.allies);
  const weak=f.rows.filter(r=>r.foes && (r.pressure<-.32 || r.foes>r.allies && r.pressure<-.1)).sort((a,b)=>a.pressure-b.pressure)[0];
  const strong=busy.sort((a,b)=>b.pressure-a.pressure)[0];
  let title;
  const side=opening(f.ground);
  // 샛굴이 열릴 때까지 일반 제안을 아껴 둔다. 밀리는 길과 보스 반격은 우선한다.
  if (f.ground.id==='stage-11'&&!f.counter&&!weak) {
    if(!side||f.ground.warn)return null;
    const middle=busy.find(r=>r.i===1);
    const outer=busy.find(r=>r.i===side.i);
    if(middle||outer){
      const to=middle&&f.rows[side.i].allies?1:side.i;
      add(to,'call');add(middle?1:side.i,'guard');
      if(choices.length===2)return {title:side.name+' 개방!',choices,sidePhase:f.ground.n};
      choices.length=0;
    }
  }
  if (f.counter) {
    title='보스가 휘청여요!';
    add(f.counter.i,'shift'); add(f.counter.i,'press'); add(f.counter.i,'guard');
  } else if (weak) {
    title=LANES[weak.i]+' 길이 위험해요';
    add(weak.i,'call'); add(weak.i,'guard');
    add(strong?.i,'press'); add(weak.i,'shift');
  } else if (f.join) {
    title=LANES[f.join.i]+' 한타 기회';
    add(f.join.i,'shift'); add(f.join.i,'press'); add(strong?.i,'guard');
  } else if (strong && strong.foes+strong.allies>=4 && s.encTime>=5.5) {
    title=LANES[strong.i]+' 정면 승부';
    add(strong.i,'press'); add(strong.i,'guard');
  }
  return choices.length>=2?{title,choices:choices.slice(0,2)}:null;
}
