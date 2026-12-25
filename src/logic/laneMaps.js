import {post,lane,has,LANES} from './lineup.js';

const maps={
  'forest-1':['brush','수풀','첫 기습이 빨라요'],
  'forest-2':['mud','진흙','날지 못하면 느려져요'],
  'forest-3':['peak','고지','원거리로 모든 길의 약한 적을 저격해요'],
  'stage-4':['wind','순풍','돌진과 원거리 공격이 빨라져요'],
  'stage-5':['ice','빙판','힘싸움에서 더 많이 밀려요'],
  'stage-6':['storm','번개','번개가 떨어질 길을 미리 알려 줘요'],
  'stage-7':['lava','용암','길이 잠시 닫히면 옆으로 피해요'],
  'stage-8':['fog','안개','가려진 적은 전투에서 드러나요'],
  'stage-9':['grave','무덤','첫 쓰러진 적이 다른 길에 한 번 되살아나요'],
  'stage-10':['gate','차원문','위아래의 자유로운 동물이 자리를 바꿔요'],
  'stage-11':['tunnel','좁은 굴','덩치 큰 전열이 느려져요'],
  'stage-12':['pulse','맥동','느려지는 길이 주기적으로 바뀌어요'],
  'stage-13':['rift','균열','갈라졌다가 가운데로 모여요']
};
export function terrain(s) {
  const [kind,name,tip]=maps[s.stage?.id]??['plain','평지','가까운 길에서 싸워요'];
  const i=kind==='rift'?1:kind==='brush'||kind==='peak'?0:(s.enc??0)%3;
  return {kind,name,tip,i,next:6};
}
export function laneFactor(s,x) {
  const f=s.fronts,m=f.map;
  const ally=x.uid!=null;
  if (lane(s,x)!==m.i) return 1;
  const free=ally&&f.perks.feather;
  switch (m.kind) {
    case 'brush':return s.encTime<4 && (has(x,'fox')||x.style==='skirm'||x.stats?.range>1)?1.18:1;
    case 'mud':return free||x.stats?.flyer||x.flying?1:.8;
    case 'wind':return post(s,x)?.to!=null||x.ranged||x.stats?.range>1?1.14:1;
    case 'lava':return m.closed!=null&&!free?.64:1;
    case 'tunnel':return !free&&(x.boss||x.style==='bruiser'||x.kind==='chimera'||x.stage==='spirit'||has(x,'bear')||has(x,'bison'))?.85:1;
    case 'pulse':return !free?.8:1;
    default:return 1;
  }
}
export function fieldTick(s,us,es,api,move,announce) {
  const f=s.fronts,m=f.map,t=s.encTime;
  if (m.kind==='storm') {
    m.warn=s.hazardT<=2.5 ? s.hazardT : null;
    return;
  }
  if (m.kind==='grave' && !m.spent) {
    const fallen=s.enemies.find(e=>e.hp<=0&&!e.boss&&!e.minion);
    if (fallen && es.length && !m.ghost) {
      m.ghost=fallen.id; m.i=(lane(s,fallen)+1)%3; m.next=t+2;
    }
    if (!m.ghost || t<m.next) { m.warn=m.ghost?m.next-t:null; return; }
    m.spent=true; m.warn=null;
    const seat=[m.i,m.i+3,m.i+6].find(k=>s.eSeats[k]==null);
    if (seat==null) return;
    const ghost=api.spawn(fallen.id,seat);
    if (ghost) {
      ghost.hp=ghost.maxHp=Math.max(1,Math.round(.22*ghost.maxHp));
      ghost.minion=true;
      s.events.push({type:'summon',eid:ghost.eid,n:1});
      announce(s,m.i,'적이 되살아나요!');
    }
    return;
  }
  if (!['lava','gate','pulse','rift'].includes(m.kind)) return;
  m.warn=m.next-t<=2?m.next-t:null;
  if (m.closed!=null && t>=m.open) m.closed=null;
  if (t<m.next) return;
  m.next=t+7; m.warn=null;
  if (m.kind==='lava') { m.closed=m.i; m.open=t+3; }
  if (m.kind==='pulse') m.i=(m.i+1)%3;
  if (m.kind==='rift') m.split=!m.split;
  let n=0;
  for (const x of [...us,...es]) {
    const i=lane(s,x);
    if (x.boss || (x.uid!=null&&f.perks.feather)) continue;
    if (m.kind==='gate'&&i!==1) move(s,x,2-i,true);
    if (m.kind==='rift') move(s,x,m.split?(n++%2)*2:1,true);
    if (m.kind==='lava'&&i===m.i) move(s,x,i===1?0:1,true);
  }
  announce(s,m.i,m.kind==='rift'?(m.split?'갈라져요!':'모여요!'):m.name+' 발동!');
}

// 보스의 기존 필살기와 동시 피해를 피하기 위해 돌파는 전선·행동 게이지에만 영향을 준다.
export const BREAKS={
  boss_boar:['엄니 돌진','center'],boss_bat:['초음파','thin'],boss_shadow:['그림자 습격','back'],
  boss_bone:['뼈 창벽','crowd'],boss_frost:['서리 밀기','strong'],boss_lich:['망자의 행진','thin'],
  boss_lava:['화산 쇄도','crowd'],boss_witch:['독안개','back'],boss_knight:['흑기사 돌격','strong'],
  boss_gate:['차원 역류','thin'],boss_mole:['땅굴 습격','back'],overlord:['심장 파동','crowd'],destroyer:['세계 분단','strong']
};
function aim(f,us,s,rule) {
  const rows=f.rows.filter(r=>r.allies>0);
  if (!rows.length) return 1;
  if (rule==='center') return 1;
  if (rule==='back') return lane(s,[...us].sort((a,b)=>b.seat-a.seat)[0]);
  const score=r=>rule==='strong'?r.pressure:rule==='thin'?-r.allies:r.allies;
  return rows.sort((a,b)=>score(b)-score(a))[0].i;
}
export function interruptLine(s,e) {
  const f=s.fronts;
  if (!f?.warning || f.warning.eid!==e.eid) return false;
  f.warning=null;
  f.report.blocks++;
  f.counter={i:lane(s,e),until:s.encTime+3};
  f.message={i:lane(s,e),text:'차단! 반격 기회',until:s.encTime+2};
  return true;
}
export function bossTick(s,us,es,api,teamfight,announce) {
  const f=s.fronts, t=s.encTime;
  const boss=es.find(e=>e.id===s.stage.boss && e.boss);
  if (f.counter?.until<=t) f.counter=null;
  if (!boss || !us.length) { f.warning=null; return; }
  const [name,rule]=BREAKS[boss.id]??['강습','center'];
  if (f.warning) {
    const w=f.warning;
    if (t<w.at) return;
    f.warning=null;
    let stopped=false;
    for (const i of w.lanes) {
      const friends=us.filter(u=>lane(s,u)===i);
      const wall=friends.find(u=>api.styleOf(u)==='bruiser'&&!(u.stunLeft>0));
      const order=f.order?.i===i?f.order.id:null;
      if (wall || order==='guard'||order==='back') {
        f.report.blocks++; stopped=true;
        f.rows[i].pressure=Math.min(.95,f.rows[i].pressure+.24);
      } else {
        f.report.misses++;
        f.rows[i].pressure=Math.max(-1,f.rows[i].pressure-.58);
        for (const u of friends) u.gauge=Math.max(0,u.gauge-.35);
      }
    }
    if (stopped) {
      boss.stunLeft=Math.max(boss.stunLeft||0,1);
      f.counter={i:lane(s,boss),until:t+3};
      teamfight(s,lane(s,boss),'차단! 지금 반격!',true);
    } else announce(s,w.lanes[0],'돌파당했어요!');
    return;
  }
  // 마지막 반격과 동시에 체력선을 넘으면 기존 반격을 먼저 예고한다.
  if (boss.counterPending || boss.pressure && !boss.countered && boss.hp<=boss.maxHp*boss.pressure.counter.at) return;
  const phase=f.charges??0;
  if (phase>=2 || boss.hp/boss.maxHp>(phase===0?.65:.30) || t<(f.after??0) || s.bossWarn) return;
  const i=aim(f,us,s,rule), lanes=[i];
  if (phase===1) {
    const second=f.rows.filter(r=>r.i!==i).sort((a,b)=>b.allies-a.allies)[0];
    lanes.push(second.i);
  }
  f.warning={lanes,eid:boss.eid,at:t+3,name};
  f.charges=phase+1; f.after=t+5;
  announce(s,i,name+' · '+lanes.map(l=>LANES[l]).join('·'));
}
