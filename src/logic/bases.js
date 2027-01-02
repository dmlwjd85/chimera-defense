// 성벽과 차원문은 한 교전 동안만 유지된다. 한타 전장과 세 길 전장이 같은 피해/승패 판정을 쓴다.
import { post } from './lineup.js';

export const baseState = s => s?.hanta?.gate ? s.hanta : s?.fronts?.bases;
export const gateLost = s => {
  const g = baseState(s)?.gate;
  return !g ? null : g.u.hp <= 0 ? 'u' : g.e.hp <= 0 ? 'e' : null;
};
export function makeGates(us, es, cfg, boss) {
  const one = (list, ratio) => {
    const max = Math.max(1,Math.round(list.reduce((n,x)=>n+x.maxHp,0)*ratio));
    return { hp:max, max };
  };
  // 보스가 살아 있어도 문을 칠 수 있다. 보스전에서는 호위 병력까지 반영해 단단해진다.
  return { u:one(us,cfg.u), e:one(es,boss ? cfg.boss ?? .85 : cfg.e) };
}
export function orderBase(s, target) {
  const b = baseState(s);
  if (!b || s.phase !== 'fight' || gateLost(s) || !['u','e'].includes(target)) return false;
  b.target = b.target === target ? null : target;
  b.pickAt = -99;
  if (b.runners && b.target !== 'e') b.runners.u = null;
  if (b.siegers && b.target === 'u') b.siegers.u.clear();
  return true;
}
export function damageGate(s,x,amount,style,sneak=false) {
  const b = baseState(s);
  if (!b || gateLost(s) || s.phase !== 'fight' || x.hp <= 0 || x.down || x.resting || x.stunLeft > 0) return;
  x.gauge=0;
  applyHit(s,b,x,amount,style,sneak);
}
export function portalHit(s,amount) {
  const b=baseState(s);
  if (!b || gateLost(s) || s.phase!=='fight') return;
  applyHit(s,b,null,amount,'portal',false);
}
function applyHit(s,b,x,amount,style,sneak) {
  const side = x?.uid != null ? 'e' : 'u', gate = b.gate[side];
  const floor=side==='e' && s.spellSeal?.left ? 1 : 0;
  const was = gate.hp/gate.max, dmg = Math.min(Math.max(0,gate.hp-floor),Math.max(1,Math.round(amount)));
  if(!dmg)return;
  if (side==='u' && s.orders) {
    s.orders.gateHits++;
    // Attacks after a wipe are the consequence, not the cause.
    if (s.field.some(u=>!u.resting && !u.down && u.hp>0)) {
      s.orders.contested++;
      if (sneak) s.orders.sneakHits++;
    }
  }
  gate.hp -= dmg; (gate.by ??= { sneak: 0, siege: 0 })[sneak ? 'sneak' : 'siege'] += dmg;
  const left = gate.hp/gate.max;
  s.events.push({ type:'gateHit',side,uid:x?.uid,eid:x?.eid,dmg,left,style,sneak,lane:x?post(s,x)?.at:undefined });
  for (const k of [2/3,1/3]) if (was > k && left <= k && left > 0)
    s.events.push({ type:'gateCrack',side,stage:k > .5 ? 1 : 2 });
  if (!left) {
    b.broken = side;
    s.events.push({type:'gateDown',side,uid:x?.uid,eid:x?.eid});
  }
}
