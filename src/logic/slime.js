// 슬라임 반전(2026-11-29 선생님 "슬라임이 나오면 죽는 줄 알았는데 쪼개져서 또 싸우고"). 숫자는 public/data/slime.json.
// 등급 0 슬라임 · 1 왕 슬라임 · 2 신화급 슬라임. 역전의 슬라임(약점이 다 뒤집힘)은 한 등급 위(최대 신화급).
// 여기 함수는 화면 없이 상태만 바꾸고, 전투(gauntlet.js)가 불러 씀.
import { eco } from './relics.js';

export const slimeCfg = (data) => data?.slime ?? null;

/** 슬라임 등급 0~2(슬라임이 아니면 -1). inst.slimeTier가 없으면 왕 슬라임 = 1 */
export function slimeTier(u) {
  if (!u || u.kind !== 'weak') return -1;
  const base = u.slimeTier ?? (u.king ? 1 : 0);
  return Math.max(0, Math.min(2, base + (u.reversal ? 1 : 0)));
}

/** 등급 정보(slime.json grades[등급]) */
export function gradeOf(u, data) {
  const c = slimeCfg(data), t = slimeTier(u);
  return c && t >= 0 ? c.grades[Math.min(t, c.grades.length - 1)] : null;
}

/** 합성 실패로 나온 슬라임의 등급: 같은 짝 슬라임 둘이 또 실패하면 둘 중 높은 등급 + 1(왕 → 신화급) */
export function failTier(a, b) {
  const ta = a?.kind === 'weak' ? a.slimeTier ?? (a.king ? 1 : 0) : -1, tb = b?.kind === 'weak' ? b.slimeTier ?? (b.king ? 1 : 0) : -1;
  if (ta >= 0 && tb >= 0) return Math.min(2, Math.max(ta, tb) + 1);
  return Math.max(0, ta, tb);   // 슬라임 + 부모 성체: 슬라임 등급 그대로
}

const fill = (s, a, b) => s.replace(/\{a\}/g, a).replace(/\{b\}/g, b);

/** 실패 슬라임 별명(뻘하게 웃긴 이름)과 놀리는 한마디. 이름 a·b는 부모 이름 */
export function slimeNick(data, rng, a, b) {
  const c = slimeCfg(data);
  if (!c?.names?.length) return null;
  const pick = (arr) => arr[Math.floor(rng() * arr.length) % arr.length];
  return { nick: fill(pick(c.names), a, b), tease: c.teases?.length ? fill(pick(c.teases), a, b) : '', hint: c.hints?.length ? pick(c.hints) : '' };
}

/** 쪼개질 수 있는 세대 수(등급 + 특성 '한 번 더 쪼개짐') */
export function maxGens(state, data, u) {
  const g = gradeOf(u, data);
  return g ? (g.gens ?? 1) + (eco(state, data, 'slimeGen') ?? 0) : 0;
}

/** 쪼개진 조각의 몫(엄마 대비, 0~1): 체력 keep%, 피해 dmgKeep% (+ 특성 '쪼개기 연습') */
export function splitShare(state, data, u) {
  const g = gradeOf(u, data), up = eco(state, data, 'slimeKeep') ?? 0;
  return { hp: Math.min(0.9, ((g?.keep ?? 45) + up) / 100), dmg: Math.min(0.95, ((g?.dmgKeep ?? 60) + up) / 100) };
}

/** 삼키기 대기(초): 등급 cd × (1 - 특성 %) */
export function swallowCd(state, data, u) {
  const sw = swallowProfile(data,u);
  if (!sw) return null;
  return sw.cd * Math.max(0.3, 1 - (eco(state, data, 'slimeSwallowCd') ?? 0) / 100);
}

/** 삼킬 수 있는 적인가: 보스·중간 보스는 안 됨, 체력이 hpPct% 이하 */
export function canSwallow(sw, e) {
  return !!sw && !!e && e.hp > 0 && !e.boss && !e.miniboss && e.hp <= e.maxHp * sw.hpPct / 100;
}

/** 변신으로 얻는 힘(%): 등급 power × (보스면 bossCap%) */
export function copyPower(data, u, e) {
  const g = gradeOf(u, data), c = slimeCfg(data);
  if (!g?.copy) return 0;
  return Math.round(g.copy.power * (e?.boss ? (c.transform?.bossCap ?? 50) / 100 : 1));
}

/** 자람(교전을 이길 때마다): 특성 '슬라임 자람' %/회, 최대 grow.max회 */
export function growPct(state, data, u) {
  const per = eco(state, data, 'slimeGrow') ?? 0, c = slimeCfg(data);
  return per * Math.min(u.slimeGrow ?? 0, c?.grow?.max ?? 5);
}

// Roles belong to the original slime. A split must never mint extra charges.
export const slimeRoles = {
  guard: { name:'수호형', color:0x64e2ff },
  echo: { name:'모방형', color:0xd4a1ff },
  feast: { name:'포식형', color:0xffaf69 },
};
export function slimePaths(state, data) {
  const c=slimeCfg(data);
  return !state.duel && c?.on!==false ? c?.paths : null;
}
export const originalSlime = u => u?.kind==='weak' && !u.splitGen && !u.splitRoot;
export function selectSlimeRole(state,data,uid,role) {
  if(state.phase!=='regroup' || !slimePaths(state,data))return {ok:false,reason:'notRegroup'};
  const u=[...state.field,...state.bench].find(x=>x?.uid===uid);
  if(!originalSlime(u) || !Object.hasOwn(slimeRoles,role))return {ok:false,reason:'notFound'};
  u.slimeRole=role;
  return {ok:true};
}

export function memoryBlock(state,data,u) {
  const cfg=slimePaths(state,data);
  if(!cfg || state.phase!=='regroup' || state.prelude || !originalSlime(u))return 'notRegroup';
  if((u.slimeGrow??0)<cfg.wins)return 'wins';
  if(state.slimeMemory)return 'pending';
  if(state.godRule==='trio')return 'banned';
  if(state.field.includes(u) && !state.field.some(x=>x!==u && !x.down && !x.resting))return 'last';
  if(!canPin(state.offer) && !state.endless && state.enc>=state.plan.length-1)return 'lastDraw';
  return null;
}
const canPin = offer => offer?.globe?.length && !offer.taken && offer.dropped!=='globe';

// Borrow an existing reward slot. Keep its traits on rerolls, even when the
// player pins a second card. A blocked draft never spends the memory.
export function pinParent(state,data,offer,roll,keep=null) {
  const id=state.slimeMemory;
  if(!id || !data.unitById[id] || !canPin(offer))return;
  const i=offer.globe.findIndex(x=>x.speciesId===id);
  const slot=i>=0 && i===keep ? i : keep===0 && offer.globe.length>1 ? 1 : 0;
  if(i>=0)[offer.globe[slot],offer.globe[i]]=[offer.globe[i],offer.globe[slot]];
  else offer.globe[slot]={speciesId:id,traits:roll(id,data,state.rng)};
  offer.globe[slot].memory=true;
}

export function swallowProfile(data,u) {
  const regular=gradeOf(u,data)?.swallow, path=slimeCfg(data)?.paths?.feast;
  if(!path || !originalSlime(u) || u.slimeRole!=='feast')return regular;
  return regular ? {...regular,cd:regular.cd*path.cdScale,hpPct:regular.hpPct+path.bonus} : path.basic;
}

export function readySlime(live,role) {
  return live.find(u=>originalSlime(u) && u.slimeRole===role && !u.slimeSpent && !(u.stunLeft>0));
}
