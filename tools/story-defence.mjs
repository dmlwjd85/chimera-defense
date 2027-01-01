// Optional story-play policy. The player can see the same plan before battle.
// Only drag to empty seats so a move cannot cause a fusion.
import assert from 'node:assert/strict';
import { moveAnimal } from '../src/logic/gauntlet.js';
import { volleyPlan } from '../src/logic/siegeVolley.js';
import { orderBase } from '../src/logic/bases.js';
import { rush, rushBlock } from '../src/logic/hanta.js';

export function respond(s,D) {
  const plan=volleyPlan(s);
  if (!plan || plan.prepared || plan.key==='guard') return;
  // Prefer fewer moves, then keep front/back roles where possible.
  const queue=[{seats:s.seats.slice(),path:[]}], visited=new Set();
  for (const {seats,path} of queue) {
    const field=s.field.map(u=>({...u,seat:seats.indexOf(u.uid)}));
    const key=seats.map(id=>{
      if (id==null) return '.';
      const u=field.find(x=>x.uid===id);
      return u && !u.resting && !u.down && u.hp>0 ? 'x' : 'r';
    }).join('');
    if (visited.has(key)) continue;
    visited.add(key);
    if (volleyPlan({...s,seats,field}).prepared) {
      for (const [from,to] of path) {
        assert.equal(s.seats[to],null);
        assert.ok(moveAnimal(s,D,{where:'seat',index:from},{where:'seat',index:to}).ok);
      }
      assert.ok(volleyPlan(s).prepared);
      return;
    }
    if (path.length>=4) continue;
    const candidates=[];
    for (const [from,id] of seats.entries()) if (id!=null) {
      for (const [to,occupant] of seats.entries()) if (occupant==null) {
        const next=seats.slice();
        next[to]=id;
        next[from]=null;
        const cost=Math.abs(Math.floor(from/3)-Math.floor(to/3));
        candidates.push({seats:next,path:[...path,[from,to]],cost});
      }
    }
    queue.push(...candidates.sort((a,b)=>a.cost-b.cost));
  }
}
export function defend(s) {
  if (s.hanta?.volley?.key==='guard') assert.ok(orderBase(s,'u'));
}
export function tactics(s,skill) {
  const v=s.hanta?.volley;
  if (!v?.counter) return [skill,{}];
  // Hold rush for the boss counter, react with two seconds left.
  return [{...skill,rush:[9,99]},{tick:s=>{
    if (v.used && (!v.enraged || v.at-s.encTime<=2) && !rushBlock(s)) rush(s);
  }}];
}
