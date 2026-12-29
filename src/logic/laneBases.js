import { key, post } from './lineup.js';
import { feet, sight } from './terrain.js';
import { makeGates } from './bases.js';

const alive = x => x.hp > 0 && !x.down && !x.resting;
const priority = { skirm:0, ranged:1, bruiser:2, support:3 };

export function beginLaneBases(s, cfg) {
  if (!s.fronts || !cfg?.on || s.duel || s.endless || s.daily || s.special) return;
  s.fronts.bases = {
    gate:makeGates(s.field.filter(alive),s.enemies,cfg.gate,s.plan[s.enc].boss),
    target:null, runners:{u:null,e:null},
  };
}

// 한쪽에 한 마리. 사수·치료·도발·힘겨루기·다리를 건너는 중에는 공성에 빼지 않는다.
function available(s,x) {
  const p = post(s,x), ally = x.uid != null;
  return p && !p.missing && !p.bridge && p.to == null && !p.locked && !x.boss && !x.splitGen &&
    !x.diveMark && !x.chase && x.raidFor == null && x.pinnedBy == null && !(x.stunLeft > 0) &&
    (!ally || (s.teamwork?.aid?.from !== x.uid && !s.fronts.watch?.includes(x.uid) &&
      !s.fronts.order?.targets?.includes(x.uid))) &&
    !s.clashes.some(c=>ally ? c.uid===x.uid : c.eid===x.eid || c.helpers?.includes(x.eid));
}

export function assignRaid(s,us,es,style,move) {
  const f = s.fronts, b = f.bases;
  if (!b) return;
  function select(side, ours, foes, ordered) {
    if (!ours.length || !foes.length || (!ordered && (s.encTime < 6 || ours.length < 2))) return null;
    const free = ours.filter(x=>available(s,x));
    const open = i => i !== f.ground.closed && !foes.some(x=>post(s,x)?.at===i);
    const rank = x => key(x)===b.runners[side] ? -1 : priority[x.uid!=null ? style(x) : x.style] ?? 3;
    const list = free.sort((a,c)=>rank(a)-rank(c));
    const runner = list.find(x=>open(post(s,x).at) && (ordered || rank(x)<=1));
    if (runner) return key(runner);
    // 길이 막혔을 때만, 지시를 받은 한 마리가 실제 다리를 찾아 우회한다.
    if (ordered && !ours.some(x=>post(s,x)?.to!=null && open(post(s,x).to))) {
      for (const x of list) for (const {i} of f.rows) if (open(i) && move(s,x,i,true)) return null;
    }
    return null;
  }
  const was = b.runners.e;
  b.runners.e = select('e',es,us,false);
  // 별도 지시가 없을 때는 아군이 한타에서 멋대로 이탈하지 않는다.
  b.runners.u = b.target==='e' ? select('u',us,es,true) : null;
  const threat = b.runners.e && es.find(x=>key(x)===b.runners.e);
  if (threat && was!==b.runners.e && (b.warnAt ?? 0) <= s.encTime) {
    b.warnAt = s.encTime+6;
    s.events.push({type:'baseThreat',eid:threat.eid,lane:post(s,threat).at});
  }
  if (b.target==='u' && threat) {
    const i = post(s,threat).at;
    const help = us.filter(x=>available(s,x)).sort((a,c)=>Number(style(c)==='bruiser')-Number(style(a)==='bruiser'));
    if (!us.some(x=>post(s,x)?.to===i)) {
      help.some(x=>move(s,x,i,true));
    }
  }
}

export function raidingBase(s,x) {
  const b = s.fronts?.bases;
  return !!b && b.runners[x.uid!=null?'u':'e'] === key(x);
}

// 세 길 끝에 각각 성벽/차원문의 입구가 있다. 끝을 향해 걸어간 뒤 사거리와 시야를 모두 확인한다.
export function inGateRange(s,x) {
  if (!raidingBase(s,x) || !available(s,x)) return false;
  const p=post(s,x),g=s.fronts.ground,tx=x.uid!=null?1110:170;
  if (p.at===g.closed || Math.abs(tx-p.x)>Math.min(p.range,p.ranged?260:100)) return false;
  const foes = x.uid!=null ? s.enemies : s.field;
  if (foes.some(y=>alive(y) && !post(s,y)?.missing && post(s,y)?.at===p.at)) return false;
  const t={x:tx,y:feet(g,p.at,tx)};
  return Math.hypot(t.x-p.x,t.y-p.y)<=p.range && sight(g,p,t);
}
