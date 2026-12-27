import { gradeOf, slimeTier } from './slime.js';
import { autoTint } from './genes.js';
import { chimeraGradeMult } from './chimeraGrade.js';
import { parentJobs } from './hybrid.js';
const STATUS_FIELD = { slow: 'percent', aura: 'percent', haste: 'percent', poison: 'dps' };
const MODIFIERS = new Set(['confuseTargets', 'petrifyTargets', 'aoeRadiusSet', 'knockbackStun', 'respawnHalf', 'hasteRadiusSet', 'text']);

/** Round to one decimal place. */
export const round1 = (x) => Math.round(x * 10) / 10;

const copyAll = (effects) => effects.map((e) => ({ ...e }));
const uniq = (list) => [...new Set(list)];

/** Scale effect numbers by an evolution multiplier (returns new objects). */
export function scaleEffects(effects, mult) {
  return effects.map((e) => {
    const out = { ...e };
    if (e.type === 'hold') out.count = Math.round(e.count * mult.hold);
    const field = STATUS_FIELD[e.type];
    if (field) out[field] = round1(e[field] * mult.status);
    return out;
  });
}

/** Fold modifier effects into stats and drop modifiers/text from the effect list. */
export function applyModifiers(stats) {
  const find = (type) => stats.effects.find((e) => e.type === type);
  for (const m of stats.effects) {
    if (m.type === 'confuseTargets' && find('confuse')) find('confuse').targets = m.targets;
    else if (m.type === 'petrifyTargets' && find('petrify')) find('petrify').targets = m.targets;
    else if (m.type === 'knockbackStun' && find('knockback')) find('knockback').stun = m.stun;
    else if (m.type === 'aoeRadiusSet') stats.aoeRadius = m.radius;
    else if (m.type === 'respawnHalf') stats.respawn /= 2;
    else if (m.type === 'hasteRadiusSet' && find('haste')) find('haste').radius = m.radius;
  }
  stats.effects = stats.effects.filter((e) => !MODIFIERS.has(e.type));
  return stats;
}

/** Damage multiplier for a species from config.damageBoost by rarity (1 when not set). */
export function damageBoost(sp, config) {
  const b = config.damageBoost;
  return b && typeof b[sp.rarity] === 'number' ? b[sp.rarity] : 1;
}

/**
 * 종마다 능력치 차이 줄이기(2026-12-11 "개체별로도 이렇게 심한 걸 원하지 않아"): config.speciesSpread.k(0~1).
 * 체력과 초당 피해(피해×희귀도 보정÷간격)를 모든 종의 기하 평균 쪽으로 당김: 값' = 평균 × (값/평균)^k. k=1이면 예전 그대로.
 */
const spreadCache = new WeakMap();
function spreadOf(data) {
  const k = data.config.speciesSpread?.k ?? 1;
  if (k >= 1 || !data.units?.length) return null;
  let c = spreadCache.get(data);
  if (c && c.k === k) return c;
  const dps = (u) => (u.damage * damageBoost(u, data.config)) / u.interval;
  const gm = (f) => Math.exp(data.units.reduce((n, u) => n + Math.log(Math.max(1e-6, f(u))), 0) / data.units.length);
  c = { k, hp: gm((u) => u.hp), dps: gm(dps), dpsOf: dps, hpK: 1, dpsK: 1 };
  // 평균 힘은 그대로(줄인 뒤 산술 평균이 예전과 같게 한 번 곱함): 센 종은 줄고 약한 종은 늘되 전체 난이도는 그대로
  const mean = (f) => data.units.reduce((n, u) => n + f(u), 0) / data.units.length;
  c.hpK = mean((u) => u.hp) / mean((u) => c.hp * Math.pow(u.hp / c.hp, k));
  c.dpsK = mean(dps) / mean((u) => c.dps * Math.pow(dps(u) / c.dps, k));
  spreadCache.set(data, c);
  return c;
}
/** 줄인 기본 체력(성장 배수 곱하기 전) */
export function spHp(sp, data) {
  const c = spreadOf(data);
  return c ? Math.round(c.hp * c.hpK * Math.pow(sp.hp / c.hp, c.k)) : sp.hp;
}
/** 줄인 피해 배수(초당 피해를 평균 쪽으로 당긴 만큼, 피해에 곱함) */
export function spDmgMul(sp, data) {
  const c = spreadOf(data);
  if (!c) return 1;
  const d = c.dpsOf(sp);
  return d > 0 ? (c.dps * c.dpsK * Math.pow(d / c.dps, c.k)) / d : 1;
}

/** Look up both part species of a chimera or weak chimera. */
function partsOf(inst, data) {
  const parts = (inst.parts ?? []).map((id) => data.unitById[id]);
  if (parts.length !== 2 || parts.some((p) => !p)) throw new Error('unitStats: bad parts ' + inst.parts);
  return parts;
}

const tempoU = (data) => data.config.tempo?.unit ?? 1;
const tempoD = (data) => data.config.tempo?.unitDamage ?? tempoU(data);
const round2 = (v) => Math.round(v * 100) / 100;

/** 신화급 등급 정의(spiritGrade.js와 같은 규칙: 등급이 안 적혔으면 defaultGrade). 꺼져 있으면 null */
function spiritGradeDef(inst, data) {
  const c = data.config.spiritGrade;
  if (!c || c.on === false || !Array.isArray(c.grades)) return null;
  const g = Math.max(1, Math.min(c.grades.length, Math.round(+inst.grade || c.defaultGrade || 1)));
  return c.grades.find((x) => x.g === g) ?? null;
}

function baseStats(inst, data) {
  const sp = data.unitById[inst.speciesId];
  const m = data.config.stageMult[inst.stage];
  if (!sp || !m) throw new Error(`unitStats: bad base ${inst.speciesId}/${inst.stage}`);
  const adult = inst.stage === 'adult' || inst.stage === 'spirit';
  const spirit = inst.stage === 'spirit';
  const skillLine = (s) => `${s.name}: ${s.desc}`;
  const gr = spirit ? spiritGradeDef(inst, data) : null;   // 신화급 등급(config.spiritGrade): 체력·피해 배수, 필살기 게이지 배수
  return {
    name: sp.stageNames[inst.stage],
    hp: Math.round(spHp(sp, data) * m.damage * (gr?.hp ?? 1)), damage: round1(sp.damage * damageBoost(sp, data.config) * spDmgMul(sp, data) * m.damage * tempoD(data) * (gr?.dmg ?? 1)),
    ...(gr ? { grade: gr.g, gradeName: gr.name, gradeColor: gr.color, ultCharge: gr.ult ?? 1 } : {}),
    interval: round2(sp.interval * tempoU(data)), range: sp.range, aoeRadius: sp.aoeRadius, block: sp.block, respawn: sp.respawn,
    effects: [...scaleEffects(sp.baseSkill, m), ...(adult ? copyAll(sp.adultSkill.effects) : []), ...(spirit ? copyAll(sp.spiritSkill.effects) : [])],
    skills: [sp.baseSkillDesc, ...(adult ? [skillLine(sp.adultSkill)] : []), ...(spirit ? [skillLine(sp.spiritSkill)] : [])],
    skillTales: [['base', sp.baseSkillDesc], ...(adult ? [['adult', sp.adultSkill.desc]] : []), ...(spirit ? [['spirit', sp.spiritSkill.desc]] : [])].map(([k, desc]) => { const t = data.tales?.skills?.[`${sp.id}_${k}`]; return { name: t?.[0] ?? (k === 'adult' ? sp.adultSkill.name : k === 'spirit' ? sp.spiritSkill.name : '기본기'), tale: t?.[1] ?? '', desc }; }),
    element: sp.element ?? null, continents: [sp.continent], habitats: [sp.habitat], color: sp.color, image: sp.image ?? null, role: sp.role, flyer: !!sp.flyer,
  };
}

function chimeraStats(inst, data) {
  const r = data.recipeById[inst.speciesId];
  if (!r) throw new Error('unitStats: unknown recipe ' + inst.speciesId);
  const [a, b] = partsOf(inst, data);
  const m = data.config.stageMult.adult;
  // 기적의 키메라(강이 다른 짝): 능력치 +statUp%
  const up = r.cross ? 1 + (data.config.genes?.miracle?.statUp ?? 0) / 100 : 1;
  const gr = chimeraGradeMult(inst, data);   // 키메라 등급(영물 표 배수 × 키메라 보정). 꺼져 있으면 예전 값
  const hk = gr?.hp ?? 1, dk = gr?.dmg ?? 1;
  return {
    name: r.name,
    hp: Math.round(data.config.chimeraHpRatio * (spHp(a, data) + spHp(b, data)) * m.damage * up * hk),
    damage: round1(r.damage * ((damageBoost(a, data.config) + damageBoost(b, data.config)) / 2) * m.damage * tempoD(data) * up * dk),
    interval: round2(r.interval * tempoU(data)), range: r.range, aoeRadius: r.aoeRadius,
    block: r.block ?? Math.max(a.block, b.block), respawn: Math.max(a.respawn, b.respawn),
    effects: scaleEffects(r.effects, m), skills: [r.desc], skillTales: [{ name: r.name, tale: data.tales?.recipes?.[r.id] ?? r.codex ?? '', desc: r.desc }],
    element: r.element ?? null, continents: uniq([a.continent, b.continent]), habitats: uniq([a.habitat, b.habitat]), color: r.color, image: r.image ?? null, role: r.role, flyer: !!r.flyer,
    look: r.auto ? r.look : null, lookTint: r.auto ? autoTint(r, data) : null, cross: !!r.cross,
    jobs: parentJobs(inst.parts, data),   // 하이브리드: 두 부모의 일(hybrid.js)
    ...(gr ? { grade: gr.g, gradeName: gr.name, gradeColor: gr.color, ultCharge: gr.ult ?? 1, gradeKind: 'chimera' } : {}),
  };
}

function weakStats(inst, data) {
  const [a, b] = partsOf(inst, data);
  // 슬라임 반전(slime.json): 등급마다 체력·피해 배수(반전 매력), 별명(실패 이름), 쪼개진 조각은 몫(splitHp·splitDmg)만큼
  const g = gradeOf(inst, data), tier = slimeTier(inst);
  const gHp = g?.hp ?? 1, gDmg = g?.dmg ?? 1, kHp = inst.splitHp ?? 1, kDmg = inst.splitDmg ?? 1;
  const king = inst.king || tier >= 1;
  const prefix = g ? (inst.reversal ? '역전의 ' : '') + (tier >= 2 ? '신화급 ' : inst.king ? '왕 ' : '') : (inst.reversal ? '역전의 ' : '') + (inst.king ? '왕 ' : '');
  const plain = data.config.slimeName ? data.config.slimeName.replace('{a}', a.name).replace('{b}', b.name) : (data.config.weakNamePrefix ?? '') + a.name + b.name;
  const name = (inst.splitGen ? '꼬마 ' : '') + prefix + (g && inst.nick ? inst.nick : plain);
  return {
    name,
    hp: Math.max(1, Math.round(Math.min(spHp(a, data), spHp(b, data)) * (king ? data.config.genes?.miracle?.kingHp ?? 1.6 : 1) * gHp * kHp)), damage: round1(Math.min(a.damage * damageBoost(a, data.config) * spDmgMul(a, data), b.damage * damageBoost(b, data.config) * spDmgMul(b, data)) * tempoD(data) * (king ? data.config.genes?.miracle?.kingDmg ?? 1.3 : 1) * gDmg * kDmg),
    interval: round2(Math.max(a.interval, b.interval) * tempoU(data)), range: Math.min(a.range, b.range), aoeRadius: 0,
    block: Math.min(a.block, b.block), respawn: Math.max(a.respawn, b.respawn),
    effects: [], skills: [], skillTales: [],
    // 쪼개진 조각은 대륙·서식지 시너지를 세지 않음(머릿수 늘리기 방지)
    continents: inst.splitGen ? [] : uniq([a.continent, b.continent]), habitats: inst.splitGen ? [] : uniq([a.habitat, b.habitat]), color: g?.body ?? '#777777', image: null, role: 'weak',
    slimeTier: g ? tier : null,
  };
}

const BUILDERS = { base: baseStats, chimera: chimeraStats, weak: weakStats };

/** Final stats of a field/bench unit instance. */
export function unitStats(inst, data) {
  const build = BUILDERS[inst.kind];
  if (!build) throw new Error('unitStats: unknown kind ' + inst.kind);
  const s = applyModifiers(build(inst, data));
  return { kind: inst.kind, stage: inst.stage, ...s, canHitFlying: s.range >= data.config.flyingMinRange };
}
