// The attackers can fire from the portal between waves. Deployment lays out
// the defence once. Swapping, injuries and borrowed animals never undo it.
import { campaignStage } from './enemyOrders.js';
import { portalHit, gateLost } from './bases.js';

const attacks = {
  top: ['위쪽 우회','위에 2마리','위 줄에 두 마리 이상 놓아 우회로를 지켜요.'],
  low: ['아래 우회','아래 2마리','아래 줄에 두 마리 이상 놓아 우회로를 지켜요.'],
  mid: ['중앙 돌파','가운데 앞 + 뒤','가운데 줄 맨 앞과 그 뒤에 한 마리씩 놓아요.'],
  wings: ['양쪽 기습','위·아래 맨 앞','위와 아래 줄의 맨 앞에 한 마리씩 세워요.'],
  spread: ['집중 포화','세 줄에 분산','위·가운데·아래에 한 마리씩 놓아요.'],
  pair: ['고립 사냥','한 줄에 2마리씩','혼자 남는 줄이 없게 둘이나 셋씩 붙여요.'],
  split: ['중앙 폭격','가운데 비우기','위와 아래로 나눠 서고 가운데 줄은 비워요.'],
  guard: ['성문 직격','성벽 방어 누르기','전투 중 성벽 방어를 켜 두면 포격을 막아요.'],
  rear: ['후방 침투','맨 뒤 2마리','맨 뒤 응원 칸에 두 마리 이상 놓아 뒤를 지켜요.'],
};

// Keys are one-based encounter numbers. Rest stops are safe to inspect:
// no RNG draws and no reference to concealed escorts or future rewards.
const waves = {
  'forest-3': {4:'top',9:'low',12:'wings'},
  'stage-4': {3:'split',7:'top',10:'spread',12:'low'},
  'stage-5': {5:'mid',8:'low',9:'split',12:'spread'},
  'stage-6': {4:'rear',6:'top',10:'wings',12:'pair'},
  'stage-7': {2:'mid',5:'low',8:'mid',9:'wings',12:'mid'},
  'stage-8': {3:'pair',5:'low',8:'pair',9:'top',12:'pair'},
  'stage-9': {3:'rear',6:'spread',7:'low',10:'wings',12:'rear'},
  'stage-10': {2:'guard',3:'spread',6:'guard',7:'mid',10:'wings',12:'guard'},
  'stage-11': {3:'top',5:'low',6:'split',9:'top',11:'low',12:'wings'},
  'stage-12': {2:'top',4:'rear',7:'spread',9:'pair',11:'low',12:'split'},
  'stage-13': {2:'low',4:'guard',6:'mid',8:'rear',10:'wings',11:'pair',12:'spread'},
};

function arranged(s,key) {
  const lines=[0,0,0], seats=new Set();
  for(const u of s.field) {
    if (u.resting || u.down || !(u.hp>0) || u.seat==null || u.seat<0 || s.seats[u.seat]!==u.uid) continue;
    lines[u.seat%3]++;
    seats.add(u.seat);
  }
  const [a,b,c]=lines;
  switch(key) {
    case 'top':return a>=2;
    case 'low':return c>=2;
    case 'mid':return b>=2 && seats.has(1);
    case 'wings':return seats.has(0)&&seats.has(2);
    case 'spread':return a*b*c>0;
    case 'pair':return seats.size>=2 && !lines.includes(1);
    case 'split':return a>0 && c>0 && b===0;
    case 'rear':return [...seats].filter(k=>k>=6).length>=2;
    default:return false;
  }
}
export function volleyPlan(s) {
  if(s.plan?.[s.enc]?.trio)return null;
  if(!campaignStage(s)||s.hard||s.tier||s.tutorial||s.lesson||s.special)return null;
  const key=waves[s.stage.id]?.[s.enc+1];
  if(!key)return null;
  const [name,hint,how]=attacks[key];
  const chapter=Number(s.stage.id.split('-')[1]);
  const pct=chapter===3?34:chapter<7?38:51;
  const prepared=arranged(s,key);
  return {key,name,hint,how,pct,prepared,counter:chapter>=7 && !!s.plan[s.enc]?.boss,at:chapter===3?7:6,period:chapter===3?10:9};
}
export function armVolley(s,v) {
  if (s.hanta?.gate && v) s.hanta.volley={...v,barrier:true,hits:0,stops:0,damage:0,contested:0};
}
export const volleyBlocked=(s,v)=>!v.enraged && (v.prepared || v.key==='guard' && s.hanta.target==='u');
export const volleyWindow=(s,v)=>s.encTime>=v.at-3 && s.encTime<=v.at;
// This shield is independent of the rush cooldown. One free charge per
// encounter, restored (never stacked) by taking the central objective.
export const BARRIER_MANA=20;
export function barrierOffer(s) {
  const v=s.hanta?.volley;
  if (!v || s.phase!=='fight' || s.charging || gateLost(s) || volleyBlocked(s,v)) return null;
  const left=v.at-s.encTime;
  if (left<0 || left>4) return null;
  const cost=v.barrier ? 0 : BARRIER_MANA;
  return {cost,ready:!cost || s.mana>=cost,seconds:Math.max(1,Math.ceil(left))};
}
export function defendVolley(s) {
  const offer=barrierOffer(s);
  if (!offer?.ready) return false;
  const v=s.hanta.volley;
  if (offer.cost) s.mana-=offer.cost;
  else v.barrier=false;
  resolve(s,v,'barrier');
  // A shield absorbs one projectile. Rush and perfect parry cancel the salvo.
  if (v.enraged && v.rageShots>=2) breakSalvo(s,'spent');
  return true;
}
export function interceptVolley(s) {
  const v=s.hanta?.volley;
  if(!v || volleyBlocked(s,v) || !volleyWindow(s,v))return;
  if (v.enraged) return breakSalvo(s,'rush');
  resolve(s,v,'rush');
}
function resolve(s,v,how) {
  if (v.enraged) v.rageShots++;
  if (how) v.stops++;
  else {
    const gate=s.hanta.gate.u, before=gate.hp;
    portalHit(s,gate.max*v.pct/100);
    if (v.enraged) v.rageHits++;
    v.damage+=before-gate.hp;
    if (s.field.some(u=>!u.resting && !u.down && u.hp>0)) v.contested+=before-gate.hp;
    v.hits++;
  }
  v.last=how||'hit';
  v.until=s.encTime+1.4;
  v.at+=v.enraged?7:v.period;
  s.events.push({type:'volley',how:v.last,key:v.key});
}
// A late boss can answer a burst once. The boosted portal lasts at most
// two shots. The first timed rush or perfect parry ends it immediately.
export function counterDamage(s,e,damage,hunter) {
  const v=s.hanta?.volley;
  if (!v?.counter || e.eid!==s.hanta.bossEid || !e.pressure?.counter || damage<=0) return damage;
  if (v.enraged) return damage*(hunter ? .4 : .12);
  const threshold=e.maxHp*e.pressure.counter.at;
  if (v.used || e.hp-damage>threshold || e.hp<=threshold) return damage;
  v.used=true;
  v.enraged=true;
  v.rageHits=0;
  v.rageShots=0;
  v.at=s.encTime+4;
  v.until=0;
  s.events.push({type:'salvoStart',eid:e.eid});
  return e.hp-threshold;
}
export function breakSalvo(s,how) {
  const v=s.hanta?.volley;
  if(!v?.enraged)return;
  v.enraged=false;
  if(how!=='spent') resolve(s,v,how);
  v.at=s.encTime+v.period;
}
export function tickVolley(s) {
  const v=s.hanta?.volley;
  if (!v || s.phase!=='fight' || gateLost(s) || s.encTime<v.at || s.charging) return;
  resolve(s,v,volleyBlocked(s,v)?'block':null);
  if (v.enraged && v.rageShots>=2) breakSalvo(s,'spent');
}
export function volleyLoss(s) {
  const v=s.hanta?.volley;
  if (!v?.hits || gateLost(s)!=='u' || v.contested<s.hanta.gate.u.max*.3) return null;
  const counter=v.rageHits>0;
  return {key:'gate',order:counter?'보스 반격포':v.name,measured:true,short:'포격 '+v.hits+'회',
    why:'포격 '+v.hits+'회 · 성벽 피해 '+Math.round(100*v.damage/s.hanta.gate.u.max)+'%',
    tip:counter?'반격포 예고까지 돌격을 아껴요.':v.how,
    detail:'발사 4초 전부터 포격 방어를 눌러요. 첫 방어는 무료, 다음은 마력 '+BARRIER_MANA+'이 들어요.'};
}
