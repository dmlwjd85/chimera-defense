// The expedition has its own deterministic combat clock. Campaign levels,
// purchases and frame rate never enter the result.
import { attack, fixedStep } from './choreography.js';
import { deploy, advance, target, distance, escortIds, alive as living } from './skirmish.js';
import reactions from '../../public/data/reactions.json' with { type: 'json' };

export const team = {
  dog: ['강아지', '방패', '불', 'fire', 286, 13, 1.55],
  bighorn: ['큰뿔양', '방패', '땅', 'earth', 255, 16, 1.5],
  rabbit: ['토끼', '치료', '달', 'moon', 161, 8, 1.65],
  fox: ['여우', '공격', '불', 'fire', 171, 23, 1.24],
  tiger: ['호랑이', '공격', '번개', 'thunder', 194, 27, 1.58],
  wolf: ['늑대', '공격', '달', 'moon', 158, 20, 1.06],
};
// Use the adventure's actual recipe keys (including its two named exceptions).
const twins = {
  'bighorn+dog': '해태',
  'bighorn+fox': '포도뿔',
  'bighorn+rabbit': '재칼로프',
  'bighorn+tiger': '백택',
  'bighorn+wolf': '양의 탈을 쓴 늑대',
  'dog+fox': '슬쩍멍',
  'dog+rabbit': '펄럭이',
  'dog+tiger': '범댕이',
  'dog+wolf': '울프독',
  'fox+rabbit': '엿듣귀',
  'fox+tiger': '호가호위',
  'fox+wolf': '연기대상',
  'rabbit+tiger': '떡하나범',
  'rabbit+wolf': '변장늑대',
  'tiger+wolf': '어흥아우',
};
export const pairKey = (a, b) => [a, b].sort().join('+');
export const recipes = Object.entries(twins).map(([key, name]) => ({
  key,
  name,
  id:
    { 'bighorn+rabbit': 'jackalope', 'bighorn+wolf': 'wolf_in_sheep' }[key] ?? 'auto_' + key.replace('+', '_'),
}));
export const foes = {
  normal: '꼬마 도깨비',
  fast: '여우 자객',
  tough: '바위 골렘',
  skeleton: '해골 병정',
  boss_boar: '우람멧돼지',
  destroyer: '파괴의 왕',
};
export const dayOf = (ms = Date.now()) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
export const relics = {
  claw: ['호랑이 발톱', '모든 공격 +22%'],
  dew: ['달빛 이슬', '전투마다 2초에 체력 4% 회복'],
  drum: ['천둥 북', '각 기술 재사용 1.5초 단축'],
  shell: ['돌 방패', '받는 피해 22% 감소'],
};
export const limits = [27, 27, 27, 27, 27, 45];
export const artIds = [
  ...Object.keys(team),
  ...recipes.map((x) => x.id),
  ...Object.keys(foes).map((k) => 'en_' + k),
];
export { fixedStep };
const fraction = (x) => x.hp / x.max;
const hurt = (s) => s.units.filter(living).sort((a, b) => fraction(a) - fraction(b))[0];
const ready = (x) => x.poseUntil || 0;
const fresh = (id) => {
  const [name, role, element, kind, max, power, speed] = team[id];
  return { id, name, element, kind, max, hp: max, power, speed, roles: [role] };
};
export function startRun(ids, day = dayOf()) {
  if (ids.length !== 3 || new Set(ids).size !== 3 || ids.some((k) => !Object.hasOwn(team, k)))
    throw Error('서로 다른 동물 셋을 골라요.');
  const seed = Number(day.replaceAll('-', ''));
  const mix = ['normal', 'fast', 'tough', 'skeleton'];
  const path = [...mix.slice(seed % 4), ...mix.slice(0, seed % 4), 'boss_boar', 'destroyer'];
  return {
    day,
    seed,
    path,
    units: ids.map(fresh),
    phase: 'ready',
    round: 0,
    clears: 0,
    score: 0,
    time: 0,
    chains: 0,
    counters: 0,
    events: [],
    relics: [],
    roster: ids.slice(),
    joins: 0,
    order: [],
  };
}
export function begin(s) {
  if (s.phase !== 'ready') return false;
  const r = s.round,
    id = s.path[r],
    max = [405, 720, 1050, 1390, 2070, 4780][r];
  s.phase = 'fight';
  s.clock = 0;
  s.events = [];
  s.order = [];
  s.window = 0;
  s.nextAid = 1.45;
  s.guard = 0;
  s.rush = 0;
  s.fragile = 0;
  s.attack = 0;
  s.counterAt = 0;
  s.armed = false;
  s.early = false;
  s.nextPulse = 2;
  s.foe = { id: 'en_' + id, name: foes[id], hp: max, max, next: 2.4, poseUntil: 0 };
  s.foes = [
    s.foe,
    ...escortIds(id).map((key, i) => {
      const hp = Math.round(max * (r === 5 ? 0.095 : 0.155));
      return { id: 'en_' + key, name: foes[key], hp, max: hp, count: 0, poseUntil: 0, next: i ? 1.65 : 1.05 };
    }),
  ];
  deploy(s);
  s.units.forEach((u) => {
    u.poseUntil = 0;
    u.stagger = 0;
    u.count = 0;
    u.action = null;
    u.start = null;
  });
  return true;
}
export function chargeTime(s) {
  return s.relics.includes('drum') ? 4.5 : 6;
}
export function seconds(s) {
  return Math.max(0, Math.ceil(limits[s.round] - s.clock));
}
function pose(s, u, move) {
  u.action = move;
  u.start = s.clock;
  u.poseUntil = s.clock + move.hold + move.recover;
}
function fx(s, kind, index, amount, text = '', motion, enemy = 0, source = null) {
  s.events.push({ kind, index, amount, text, t: s.clock, motion, enemy, source });
}
function heal(s, u, n, source = null) {
  if (!u || !living(u)) return;
  n = Math.min(u.max - u.hp, Math.round(n));
  if (n > 0) {
    u.hp += n;
    fx(s, 'heal', s.units.indexOf(u), n, '', null, 0, source);
  }
}
function damage(s, power, index, move = null, kind = 'hit', enemy = 0) {
  const victim = s.foes[enemy];
  if (!victim?.hp) return;
  const barrier = !enemy && s.round === 5 && !s.joins ? 0.7 : 1;
  const n = Math.min(
    victim.hp,
    Math.round(power * barrier * (s.fragile > s.clock ? 1.4 : 1) * (s.relics.includes('claw') ? 1.22 : 1)),
  );
  victim.hp -= n;
  fx(s, kind, index, n, '', move, enemy);
  victim.stagger = s.clock + 0.13;
  if (!victim.hp) {
    victim.downAt = s.clock;
    target(s);
  }
}
export const cooldown = (s, u) => Math.max(0, u.skillAt - s.clock);
export function relation(a, b) {
  return a.kind === b.kind ? reactions.same : reactions.list[pairKey(a.kind, b.kind)];
}
export function tapUnit(s, i) {
  const u = s.units[i];
  if (s.phase !== 'fight' || !u?.hp || cooldown(s, u) > 0) return false;
  if (s.order.includes(i)) resetChain(s);
  const prev = s.units[s.order.at(-1)];
  u.skillAt = s.clock + chargeTime(s);
  s.order.push(i);
  s.window = s.clock + 2.3;
  if (u.roles.includes('방패')) {
    s.guard = s.clock + 3.8;
    s.taunt = i;
    target(s);
    fx(s, 'peel', i, 0, '내가 막을게!');
  }
  if (u.roles.includes('치료')) for (const x of s.units) heal(s, x, x.max * 0.18, i);
  const move = { ...attack(u, u.count, true), target: u.aim };
  pose(s, u, move);
  const reaction = prev && relation(prev, u);
  let power = u.power * (u.roles.includes('공격') ? 2.15 : 1.55);
  if (reaction) {
    const fam = reaction.fam;
    s.chains++;
    if (fam === 'break') s.fragile = s.clock + 4;
    if (fam === 'push') {
      s.foe.next += 1.3;
      s.rush = s.clock + 3;
    }
    if (fam === 'spread') s.burn = s.clock + 3;
    if (fam === 'same') {
      for (const j of s.order) s.units[j].skillAt = Math.max(s.clock + 0.3, s.units[j].skillAt - 2);
    }
    power += fam === 'burst' ? 44 : 16;
    fx(s, 'link', i, 0, reaction.name);
  }
  damage(s, power, i, move, 'skill', move.target);
  if (s.order.length === s.units.filter(living).length) resetChain(s);
  if (!s.foe.hp) finishFight(s, true);
  return true;
}
function resetChain(s) {
  s.order = [];
  s.window = 0;
}
export function incoming(s) {
  const aoe = s.attack % 3 === 2;
  return { aoe, target: s.foe.aim, left: Math.max(0, s.foe.next - s.clock) };
}
// One attempt per telegraph. A success spends the next attack recovering.
// The target and area are read at contact, even when a combo delays the blow.
export function counterWindow(s) {
  if (s.phase !== 'fight') return 'off';
  if (s.armed) return 'armed';
  const left = s.foe.next - s.clock;
  if (left > 1.3 + 1e-6) return 'off';
  if (s.early) return 'early';
  if (s.attack < s.counterAt) return 'cooling';
  return left <= 0.5 + 1e-6 ? 'gold' : 'wait';
}
export function brace(s) {
  const mode = counterWindow(s);
  if (mode === 'wait') s.early = true;
  if (mode !== 'gold') return false;
  s.armed = true;
  return true;
}
function strike(s) {
  const { aoe, target: hitIndex } = incoming(s);
  const strength = [28, 38, 48, 59, 74, 111][s.round];
  const move = {
    ...attack(s.foe, s.attack),
    target: hitIndex,
    ranged: aoe || distance(s.foe, s.units[hitIndex]) > 249,
  };
  pose(s, s.foe, move);
  const counter = s.armed;
  if (counter) {
    s.counterAt = s.attack + 2;
    s.counters++;
    const u = s.units[hitIndex];
    fx(s, 'parry', hitIndex, 0, u.roles.includes('방패') ? '쳐내기' : '회피');
    damage(
      s,
      Math.round(strength * 0.4),
      hitIndex,
      { ...move, fx: 'counter', heavy: true, enemy: false },
      'counter',
    );
  }
  s.units.forEach((u, i) => {
    if (!living(u) || (!aoe && hitIndex !== i)) return;
    hurtUnit(s, i, strength * (aoe ? 0.74 : 1) * (counter ? (aoe ? 0.5 : 0) : 1), move, 0);
  });
  s.foe.lock = null;
  s.armed = false;
  s.early = false;
  s.attack++;
  s.foe.next = s.clock + (s.round === 5 ? 2.2 : 2.65);
  target(s);
}
function finishFight(s, win) {
  if (!win) {
    s.phase = 'lost';
    s.reason = s.units.some(living) ? '시간이 다 됐어요' : '동물들이 모두 쓰러졌어요';
    return;
  }
  s.clears++;
  s.score +=
    1000 +
    Math.round(10 * (limits[s.round] - s.clock)) +
    Math.round(90 * s.units.reduce((a, u) => a + fraction(u), 0));
  s.phase = s.clears === 6 ? 'won' : 'reward';
  s.order = [];
}
function hurtUnit(s, i, base, move, enemy) {
  const u = s.units[i];
  if (!u?.hp) return;
  const guarded = s.guard > s.clock;
  const n = Math.min(
    u.hp,
    Math.round(
      base *
        (guarded ? 0.35 : 1) *
        (u.roles.includes('방패') ? 0.78 : 1) *
        (s.relics.includes('shell') ? 0.78 : 1),
    ),
  );
  if (!n) return;
  u.hp -= n;
  u.stagger = s.clock + 0.21;
  if (!u.hp) u.downAt = s.clock;
  fx(s, 'hurt', i, n, '', guarded ? { ...move, fx: 'ward' } : move, enemy);
}

function engage(s, u, i) {
  const enemy = u.aim,
    victim = s.foes[enemy];
  if (!victim?.hp) return;
  const move = { ...attack(u, u.count), target: enemy };
  const range = distance(u, victim);
  if (!move.ranged && range > (s.round >= 4 && !enemy ? 231 : 197)) {
    if (!u.roles.includes('치료')) {
      u.next = s.clock + 0.16;
      return;
    }
    move.ranged = true;
    move.fx = 'moon';
  }
  // Recovery from a manual skill never cancels an attack or blocks a teammate.
  if (ready(u) > s.clock) {
    u.next = u.poseUntil + 0.18;
    return;
  }
  u.next = s.clock + u.speed * (s.rush > s.clock ? 0.68 : 1);
  u.count++;
  pose(s, u, move);
  damage(s, u.power * (u.count % 3 ? 1 : 1.4), i, move, 'hit', enemy);
}
function escort(s, e, j) {
  if (!e.hp || s.clock < e.next) return;
  const victim = s.units[e.aim];
  if (!victim?.hp) return;
  if (j === 2 && distance(e, victim) > 201) {
    e.next = s.clock + 0.19;
    return;
  }
  const move = { ...attack(e, e.count++), target: e.aim, ranged: j === 1 };
  if (move.ranged) {
    move.fx = 'venom';
    move.lift = 4;
  }
  pose(s, e, move);
  e.next = s.clock + (j === 1 ? 1.85 : 1.38);
  hurtUnit(s, e.aim, [7, 10, 13, 16, 19, 25][s.round] * (j === 2 ? 1.22 : 1), move, j);
}

export function step(s) {
  if (s.phase !== 'fight') return;
  const t = (s.clock = +(s.clock + fixedStep).toFixed(2));
  s.time = +(s.time + fixedStep).toFixed(2);
  s.events = s.events.filter((e) => e.t > t - 1.25);
  if (s.order.length && t >= s.window) resetChain(s);
  advance(s);
  if (t >= s.nextPulse) {
    if (s.relics.includes('dew')) for (const u of s.units) heal(s, u, 0.04 * u.max);
    if (s.burn >= t) damage(s, 24, -1);
    s.nextPulse += 2;
  }
  for (const [i, u] of s.units.entries()) {
    if (!living(u) || !s.foe.hp) continue;
    if (u.roles.includes('치료') && s.nextAid <= t) {
      const ally = hurt(s);
      if (fraction(ally) < 0.93 && distance(u, ally) < 535) {
        heal(s, ally, 21 + (u.parts ? 9 : 0), i);
        s.nextAid = t + 1.62;
      }
    }
    if (u.next <= t) engage(s, u, i);
  }
  if (!s.foe.hp) return finishFight(s, true);
  if (s.foe.next <= t) strike(s);
  if (!s.foe.hp) return finishFight(s, true);
  for (let j = 1; j < 3; j++) escort(s, s.foes[j], j);
  if (!s.units.some(living) || t >= limits[s.round]) finishFight(s, false);
}
export function choices(s) {
  if (s.phase !== 'reward') return [];
  const out = [];
  for (const [i, a] of s.units.entries())
    for (const [j, b] of s.units.entries()) {
      if (i >= j || a.parts || b.parts) continue;
      const recipe = recipes.find((x) => x.key === pairKey(a.id, b.id));
      const next = Object.keys(team).filter((x) => !s.roster.includes(x));
      if (!recipe || !next.length) continue;
      out.push({ type: 'mix', i, j, recipe, guest: next[(s.seed + s.joins) % next.length] });
    }
  out.push({ type: 'food' });
  const list = Object.keys(relics).filter((x) => !s.relics.includes(x));
  if (list.length) out.push({ type: 'relic', key: list[(s.seed + s.round) % list.length] });
  return out;
}
export function pickReward(s, index) {
  const choice = choices(s)[index];
  if (!choice) return false;
  for (const u of s.units)
    u.hp = Math.min(u.max, Math.max(u.hp, Math.ceil(u.max * 0.2)) + Math.round(u.max * 0.1));
  if (choice.type === 'food')
    for (const u of s.units) {
      u.max += 22;
      u.hp = Math.min(u.max, u.hp + Math.round(u.max * 0.47));
      u.power += 3;
    }
  if (choice.type === 'relic') s.relics.push(choice.key);
  if (choice.type === 'mix') {
    const { i, j, recipe, guest } = choice,
      a = s.units[i],
      b = s.units[j];
    const max = Math.round((a.max + b.max) * 0.88),
      roles = [...new Set([...a.roles, ...b.roles])];
    s.units[i] = {
      id: recipe.id,
      name: recipe.name,
      parts: [a.id, b.id],
      roles,
      max,
      hp: Math.round(max * (0.3 + 0.35 * (fraction(a) + fraction(b)))),
      power: Math.round((a.power + b.power) * 0.96),
      speed: Math.min(a.speed, b.speed),
      element: a.element,
      kind: a.kind,
    };
    s.units[j] = fresh(guest);
    s.roster.push(guest);
    s.joins++;
  }
  s.burn = 0;
  s.round++;
  s.phase = 'ready';
  return true;
}
// A replay can improve today's award but never duplicate it. No campaign unlocks.
export function settle(previous, s) {
  if (!['won', 'lost'].includes(s.phase)) return null;
  const old = previous ?? {},
    same = old.day === s.day;
  const best = Math.max(same ? old.best : 0, s.score);
  const prize = s.clears === 6 ? 10 : Math.max(1, s.clears);
  const earned = same ? old.earned : 0;
  const delta = Math.max(0, prize - earned);
  return {
    delta,
    record: {
      day: s.day,
      best,
      earned: earned + delta,
      total: (old.total ?? 0) + delta,
      attempts: (same ? old.attempts : 0) + 1,
      allTime: Math.max(old.allTime ?? 0, s.score),
    },
  };
}
