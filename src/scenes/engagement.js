// The gate run and the simulation's charge share one timeline. Both arrive
// on the collision tick, even when a player changes speed during the run.
import { clamp, ease } from './stormInk.js';
import { strideCurve } from '../logic/dashMotion.js';

export function entryProgress(remaining, duration, charge, elapsed, charging) {
  const gates = clamp(1 - remaining / duration);
  if (!charge) return gates;
  return .60*gates + .40*(charging ? clamp(elapsed/charge) : 1);
}

export function runFraction(progress, delay, clash) {
  const k = clamp((progress-delay)/(1-delay));
  // The last stride drives through contact. Back ranks brake into position.
  return clash ? k*k*(2.1-1.1*k) : strideCurve(k);
}

export function openingPair(state) {
  const pairs = (state.clashes ?? []).map(c=>({
    hero:state.field.find(u=>u?.uid===c.uid && u.hp>0 && !u.down && !u.resting),
    foe:state.enemies.find(e=>e.eid===c.eid && e.hp>0),
  })).filter(p=>p.hero && p.foe);
  const boss = state.enemies.find(e=>e.boss && e.hp>0);      // 보스 교전은 늘 보스의 얼굴(길이 달라 아직 맞붙지 않았어도: 위 글이 「보스 · 이름」, 2026-12-29)
  return pairs.find(p=>p.foe.boss) ?? (boss && pairs[0] ? {hero:pairs[0].hero,foe:boss} : pairs[0]);
}

/** 맞붙은 탱커가 없을 때도 매번 얼굴을 맞댐: 양쪽에서 맨 앞에 선 친구(탱커 먼저, 그다음 앞 열) */
export function frontPair(state, styleOf) {
  const pick=(list,style)=>list.filter(x=>x && x.hp>0 && !x.down && !x.resting && x.seat!=null)
    .sort((a,b)=>!!b.boss-!!a.boss || (style(b)==='bruiser')-(style(a)==='bruiser') || Math.floor(a.seat/3)-Math.floor(b.seat/3) || Math.abs(a.seat%3-1)-Math.abs(b.seat%3-1))[0];
  const hero=pick(state.field,styleOf), foe=pick(state.enemies,e=>e.style);
  return hero && foe ? {hero,foe} : undefined;
}

export function faceBeat(progress) {
  const enter=ease((progress-.105)/.10), exit=ease((progress-.555)/.115);
  return {enter, exit, alpha:enter*(1-exit), push:ease((progress-.14)/.48)};
}
