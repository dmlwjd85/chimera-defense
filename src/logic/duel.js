// 덱 대결(1안, 2026-11-27): 내 대표 덱을 짧은 코드로 나누고, 친구 덱 코드를 넣으면 그 덱(컴퓨터가 움직임)과 3판 2선승으로 싸움.
// 서버 없이 코드만 주고받음. 덱은 싱글 스토리에서 해금한 동물만, 출전 단계는 종 레벨(성장기까지)만큼.
import { previewStats, baseStyle, BUILDS, SEATS, seatOrder, companionInst, companionScale, companionDeckCut } from './gauntlet.js';
import { rosterPool } from './meta.js';
import { deckOf } from './soul.js';
import { DUEL_PLANS, PLAN_ICON, PLAN_NAME, BENCH_MAX, dcfg } from './duelRules.js';

const ABC = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // 헷갈리는 I·O 뺌
const STAGES = ['young', 'teen'];
/** 덱 대결은 모두 기본 성체(2026-12-10 "덱 대결은 기본 성체로 하고 데려가기만 도감에서 한 마리"): 레벨·빌드 없이 같은 조건 */
export const DUEL_STAGE = 'adult';
const BUILD_KEYS = [null, ...Object.keys(BUILDS)];
export const PLANS = DUEL_PLANS;
export const PLAN_LABEL = Object.fromEntries(DUEL_PLANS.map((p) => [p, `${PLAN_ICON[p]} ${PLAN_NAME[p]}`]));
export const DUEL = { hpMul: 6, cpuBonus: 1.6, rounds: 3, need: 2 };   // cpuBonus: 컴퓨터가 움직이는 친구 덱 보정(같은 덱끼리 봇 승률 약 50%)

/** 내 대표 덱: 해금한 동물 중 덱 6마리(부족하면 해금 목록에서 채움), 단계는 레벨 기준(성장기까지), 고급 빌드 반영 */
export function myDuelDeck(save, data) {
  const open = rosterPool(save, data) ?? data.units.map((u) => u.id);
  const ids = deckOf(save, data, open).filter((id) => open.includes(id));
  for (const id of open) if (ids.length < 6 && !ids.includes(id)) ids.push(id);
  return ids.slice(0, 6).map((id) => ({ id, stage: DUEL_STAGE, build: null }));
}

/** 후보 둘(2026-12-25): 라운드를 지면 덱의 한 마리와 바꿀 수 있는 동물. 고른 것(save.duel.bench)이 먼저, 모자라면 덱에 없는 해금 동물로 채움 */
export function myDuelBench(save, data) {
  const open = rosterPool(save, data) ?? data.units.map((u) => u.id), deck = new Set(myDuelDeck(save, data).map((u) => u.id));
  const want = (save?.duel?.bench ?? []).filter((id) => open.includes(id) && !deck.has(id));
  return [...new Set([...want, ...open.filter((id) => !deck.has(id))])].slice(0, BENCH_MAX);
}

const sum = (s) => [...s].reduce((a, c) => a + ABC.indexOf(c) * 7 + 3, 0) % ABC.length;
const N = ABC.length;
const chimList = (data) => [...data.recipes, ...(data.crossRecipes ?? [])];   // 동행 키메라 번호(이야기·자동·기적 순)
/** 동행 후보(2026-11-29): 싱글에서 한 번이라도 태어난 신화급(도감 spirits)과 키메라(도감 recipes) — 해금한 것만 */
export function myCompanions(save, data) {
  const out = [];
  const gc = data.config.spiritGrade && data.config.spiritGrade.on !== false ? data.config.spiritGrade : null;
  for (const id of save?.codex?.spirits ?? []) if (data.unitById[id] && !out.some((c) => c.kind === 'spirit' && c.id === id)) {
    const grade = gc ? Math.max(1, Math.min(gc.grades.length, save.codex.spiritGrades?.[id] || gc.defaultGrade || 2)) : null;   // 도감에 남은 그 종 최고 등급
    out.push({ kind: 'spirit', id, grade, gradeName: grade ? gc.grades.find((x) => x.g === grade)?.name ?? null : null, name: data.unitById[id].stageNames?.spirit ?? data.unitById[id].name });
  }
  for (const id of save?.codex?.recipes ?? []) { const r = data.recipeById?.[id]; if (r && companionInst(data, { kind: 'chimera', id }) && !out.some((c) => c.kind === 'chimera' && c.id === id)) {
    const cgOn = data.config.chimeraGrade && data.config.chimeraGrade.on !== false;
    const grade = gc && cgOn ? Math.max(1, Math.min(gc.grades.length, save.codex.chimeraGrades?.[id] || gc.defaultGrade || 1)) : null;
    out.push({ kind: 'chimera', id, grade, gradeName: grade ? gc.grades.find((x) => x.g === grade)?.name ?? null : null, name: r.name });
  } }
  return out;
}
/** 지금 고른 동행(해금 목록에 없으면 null — 저장값이 낡아도 안전) */
export function duelCompanion(save, data) {
  const c = save?.duel?.companion;
  if (!c) return null;
  return myCompanions(save, data).find((x) => x.kind === c.kind && x.id === c.id) ?? null;
}
/** 후보 덧붙이기(2026-12-25): 코드 끝에 'Z' + 후보마다 1자 + 확인 1자. 예전 코드(후보 없음)는 그대로 읽힘 */
const benchTail = (bench, data) => {
  const xs = (bench ?? []).slice(0, BENCH_MAX).map((id) => ABC[data.units.findIndex((x) => x.id === id)]).filter(Boolean).join('');
  return xs ? `Z${xs}${ABC[sum('Z' + xs)]}` : '';
};
function splitBench(s, data) {
  const m = s.match(/^(K.*)Z([0-9A-Z]{1,2})([0-9A-Z])$/);
  if (!m || ABC[sum('Z' + m[2])] !== m[3]) return null;
  const ids = [...m[2]].map((c) => data.units[ABC.indexOf(c)]?.id);
  return ids.every(Boolean) && !decodeCore(m[1], data).error ? { core: m[1], bench: ids } : null;
}
/** 덱(+동행) → 짧은 코드(2026-12-09 "코드 조금 간단하게"): 보통 9자(예: KC3A-7QX2-C), 동행이 있으면 11자.
 *  K + 머리 1자(작전·동행·빌드 유무) + [동행 2자] + 동물마다 1자(종·단계) [+ 빌드 1자] + 확인 1자. 번호가 커서 안 들어가면 예전 긴 코드로 */
export function encodeDeck(deck, plan, data, companion = null, bench = null) {
  const core = encodeCore(deck, plan, data, companion), tail = benchTail(bench, data);
  return tail ? `${core}-${tail}` : core;
}
function encodeCore(deck, plan, data, companion = null) {
  const pi = Math.max(0, PLANS.indexOf(plan)), hasB = deck.some((u) => u.build), comp = companion ? 1 : 0;
  let body = 'K' + ABC[10 + pi * 4 + comp * 2 + (hasB ? 1 : 0)];
  if (companion) {
    const list = companion.kind === 'chimera' ? chimList(data) : data.units, ci = list.findIndex((x) => x.id === companion.id);
    if (ci < 0) throw new Error('unknown companion ' + companion.id);
    if (ci >= N) return encodeDeckLong(deck, plan, data, companion);
    body += ABC[(companion.kind === 'chimera' ? 6 : 0) + Math.max(0, Math.min(5, +companion.grade || 0))] + ABC[ci];
  }
  for (const u of deck) {
    const si = data.units.findIndex((x) => x.id === u.id);
    if (si < 0) throw new Error('unknown animal ' + u.id);
    if (si * 2 + 1 >= N) return encodeDeckLong(deck, plan, data, companion);
    body += ABC[si * 2 + Math.max(0, STAGES.indexOf(u.stage))] + (hasB ? ABC[Math.max(0, BUILD_KEYS.indexOf(u.build ?? null))] : '');
  }
  body += ABC[sum(body)];
  return body.match(/.{1,4}/g).join('-');
}
/** 예전 긴 코드(K1·K2) — 이미 친구에게 준 코드도 읽히게 남겨 둠 */
export function encodeDeckLong(deck, plan, data, companion = null) {
  const pi = PLANS.indexOf(plan) < 0 ? 0 : PLANS.indexOf(plan);
  let body = 'K' + (companion ? '2' : '1') + ABC[pi];
  if (companion) {
    const list = companion.kind === 'chimera' ? chimList(data) : data.units, ci = list.findIndex((x) => x.id === companion.id);
    if (ci < 0 || ci >= N * N) throw new Error('unknown companion ' + companion.id);
    body += ABC[companion.kind === 'chimera' ? 1 : 0] + ABC[Math.floor(ci / N)] + ABC[ci % N] + ABC[Math.max(0, Math.min(9, +companion.grade || 0))];
  }
  for (const u of deck) {
    const si = data.units.findIndex((x) => x.id === u.id);
    if (si < 0) throw new Error('unknown animal ' + u.id);
    body += ABC[si] + ABC[Math.max(0, STAGES.indexOf(u.stage))] + ABC[Math.max(0, BUILD_KEYS.indexOf(u.build ?? null))];
  }
  body += ABC[sum(body)];
  return body.match(/.{1,4}/g).join('-');
}
/** 코드 → { deck, plan, companion } 또는 { error } (예전 K1 코드도 그대로 읽음) */
export function decodeDeck(code, data) {
  const s = String(code ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  const b = splitBench(s, data);   // 뒤에 후보가 붙어 있으면 떼어 읽음
  const r = decodeCore(b ? b.core : s, data);
  return r.error ? r : { ...r, bench: (b?.bench ?? []).filter((id) => !r.deck.some((u) => u.id === id)) };
}
function decodeCore(s, data) {
  if (s.length < 4 || s[0] !== 'K') return { error: '코드가 아니에요' };
  const body = s.slice(0, -1), chk = s.slice(-1);
  if (ABC[sum(body)] !== chk) return { error: '코드 글자가 하나 틀렸어요' };
  const h = ABC.indexOf(s[1]) - 10;
  if (h >= 0 && h < 12) return decodeShort(body, h, data);
  if (s[1] !== '1' && s[1] !== '2') return { error: '코드가 아니에요' };
  const plan = PLANS[ABC.indexOf(body[2])] ?? 'front';
  let i = 3, companion = null;
  if (s[1] === '2') {
    const k = ABC.indexOf(body[3]), ci = ABC.indexOf(body[4]) * N + ABC.indexOf(body[5]);
    const x = k === 1 ? chimList(data)[ci] : k === 0 ? data.units[ci] : null;
    const gr = ABC.indexOf(body[6]);
    companion = x ? { kind: k === 1 ? 'chimera' : 'spirit', id: x.id, ...(gr > 0 ? { grade: Math.min(5, gr) } : {}) } : null;   // 예전 키메라 코드는 등급 칸이 0이라 필드 없음
    if (!companion || !companionInst(data, companion)) return { error: '모르는 동행이 들어 있어요' };
    i = 7;
  }
  const deck = [];
  for (; i + 2 <= body.length - 1; i += 3) {
    const u = data.units[ABC.indexOf(body[i])], st = STAGES[ABC.indexOf(body[i + 1])], b = BUILD_KEYS[ABC.indexOf(body[i + 2])];
    if (!u || !st || b === undefined) return { error: '모르는 동물이 들어 있어요' };
    deck.push({ id: u.id, stage: DUEL_STAGE, build: null });   // 덱 대결은 모두 기본 성체(2026-12-10) — 예전 코드의 단계·빌드는 무시
  }
  if (deck.length < 3 || deck.length > 6) return { error: '동물 수가 맞지 않아요' };
  return { deck, plan, companion };
}

/** 짧은 코드 읽기 */
function decodeShort(body, h, data) {
  const plan = PLANS[h >> 2] ?? 'front', comp = (h >> 1) & 1, hasB = h & 1;
  let i = 2, companion = null;
  if (comp) {
    const kg = ABC.indexOf(body[2]), ci = ABC.indexOf(body[3]), chim = kg >= 6, gr = kg % 6;
    const x = (chim ? chimList(data) : data.units)[ci];
    companion = x ? { kind: chim ? 'chimera' : 'spirit', id: x.id, ...(gr > 0 ? { grade: gr } : {}) } : null;
    if (!companion || !companionInst(data, companion)) return { error: '모르는 동행이 들어 있어요' };
    i = 4;
  }
  const step = hasB ? 2 : 1, deck = [];
  if ((body.length - i) % step) return { error: '코드 길이가 맞지 않아요' };
  for (; i < body.length; i += step) {
    const v = ABC.indexOf(body[i]), u = data.units[v >> 1], st = STAGES[v & 1], b = hasB ? BUILD_KEYS[ABC.indexOf(body[i + 1])] : null;
    if (v < 0 || !u || b === undefined) return { error: '모르는 동물이 들어 있어요' };
    deck.push({ id: u.id, stage: DUEL_STAGE, build: null });   // 덱 대결은 모두 기본 성체(2026-12-10) — 예전 코드의 단계·빌드는 무시
  }
  if (deck.length < 3 || deck.length > 6) return { error: '동물 수가 맞지 않아요' };
  return { deck, plan, companion };
}

/** 연습 상대(2026-12-09 "도전 먹통인데 실제 할 수 있도록"): 친구 코드가 없어도 바로 싸워 볼 수 있는 덱 셋 */
export const PRESET_FOES = [
  { key: 'p1', name: '🐣 연습 상대', ids: ['rabbit', 'rooster', 'frog', 'ant'], plan: 'front', bench: [] },
  { key: 'p2', name: '🐺 늑대 무리', ids: ['wolf', 'dog', 'fox', 'crow', 'bighorn'], plan: 'hunt', bench: ['rooster'] },
  { key: 'p3', name: '🐯 산군 친위대', ids: ['tiger', 'bear', 'fox', 'monkey', 'snake', 'rooster'], plan: 'guard', bench: ['bison', 'rabbit'] },
];
export function presetFoes(data) {
  return PRESET_FOES.map((p) => {
    const deck = p.ids.filter((id) => data.unitById[id]).map((id) => ({ id, stage: DUEL_STAGE, build: null }));
    return deck.length >= 3 ? { ...p, code: encodeDeck(deck, p.plan, data, null, (p.bench ?? []).filter((id) => data.unitById[id])) } : null;
  }).filter(Boolean);
}

/** 동행 보정 값(config.companion) */
export const companionCfg = (data) => data.config.companion ?? {};

/** 대결용 데이터: 친구 동물을 '적' 칸에 세우는 가짜 적 정의와 대결장 스테이지를 더한 사본 */
export function duelData(data, foe) {
  const g = data.config.gauntlet ?? {};
  const enemyById = { ...data.enemyById }, enemyRole = { ...(g.enemyRole ?? {}) };
  const C = companionCfg(data), cpu = data.config.duel?.cpuBonus ?? DUEL.cpuBonus;   // 컴퓨터가 움직이는 친구 덱 보정(config.duel.cpuBonus가 있으면 그 값)
  const bench = (foe.bench ?? []).filter((id) => data.unitById[id] && !foe.deck.some((u) => u.id === id)).slice(0, BENCH_MAX);   // 후보(진 라운드 뒤 한 마리 교체)
  const list = [...foe.deck, ...bench.map((id) => ({ id, stage: DUEL_STAGE, build: null, bench: true })), ...(foe.companion && companionInst(data, foe.companion) ? [{ id: foe.companion.id, stage: foe.companion.kind === 'chimera' ? 'chimera' : 'spirit', build: null, companion: true, grade: foe.companion.grade ?? null }] : [])];
  const deckStats = foe.deck.map((u) => { const p = previewStats(data, u.id, u.stage, u.build); return { hp: p.hp, damage: p.atk, interval: 1 / Math.max(0.1, p.spd) }; });
  const ids = list.map((u, i) => {
    const chim = u.stage === 'chimera', id = `foe${i}_${u.id}`, a = chim ? data.recipeById[u.id] : data.unitById[u.id], p = previewStats(data, u.id, u.stage, u.build, u.grade ?? null);
    const style = baseStyle(chim ? { kind: 'chimera', speciesId: u.id, stats: a } : { kind: 'base', speciesId: u.id, stats: a, build: u.build });
    const So = data.config.solo?.on ? data.config.solo : null;   // 큰 한 마리 보정도 똑같이(내 쪽과 같은 규칙)
    const ck = u.companion ? companionScale(data, { hp: p.hp, damage: p.atk, interval: 1 / Math.max(0.1, p.spd) }, deckStats, u.grade) : 1;   // 동행 힘 상한
    const fk = u.companion ? (C.foe ?? 1) : 1;   // 친구 동행은 스킬 없이 능력치만 → 그만큼 메워 줌(config.companion.foe)
    const sh = !u.companion && foe.companion ? C.foeDeck ?? companionDeckCut(data, foe.companion.id) : null;   // 동행 몫: 동행을 데려온 친구 덱도 똑같이 힘을 나눠 씀
    const hk = u.companion ? (1 + (C.hp ?? 0) / 100) * (1 + (So?.hp ?? 0) / 100) * ck * fk : 1 + (sh?.hp ?? 0) / 100, dk = u.companion ? (1 + (C.dmg ?? 0) / 100) * (1 + (So?.dmg ?? 0) / 100) * ck * fk : 1 + (sh?.dmg ?? 0) / 100;
    // 오른쪽(적 규칙) 보정: 종마다 '적 규칙'으로 싸울 때 약해지는 정도가 달라 따로 메움(duel.foe 배수) + 종 균형(duel.tune %, 왼쪽과 똑같이)
    const fair = u.companion ? 1 : (dcfg(data).foe?.[u.id] ?? 1) * (1 + (dcfg(data).tune?.[u.id] ?? 0) / 100);
    const name = chim ? a.name : u.stage === 'spirit' ? a.stageNames?.spirit ?? a.name : a.name;
    enemyById[id] = { id, name, grade: u.grade ?? null, animal: chim ? null : u.id, chimera: chim ? { id: u.id, parts: [...a.parts] } : null, companion: !!u.companion, stage: chim ? 'adult' : u.stage, build: u.build, raw: true, hp: Math.round(p.hp * DUEL.hpMul * cpu * fair * hk), attack: Math.round(p.atk * cpu * fair * dk),
      interval: Math.round((1 / Math.max(0.1, p.spd)) * 100) / 100, speed: 1, gold: 0, leak: 1, flying: false, spawnCount: 1, blockSlots: 1,
      heal: style === 'support' ? { every: 3, percent: 6, radius: 3 } : null, boss: false, scaleWithWave: false, holdFactor: 1, slowFactor: 1, color: a.color, desc: '', codex: '' };
    enemyRole[id] = style;
    return id;
  });
  // 친구 덱의 자리: 추천 배치(브루저 1열·딜러 2열·응원 3열)
  const benchIds = ids.filter((_, i) => list[i].bench), field = ids.filter((_, i) => !list[i].bench);
  const seats = {}; const used = new Set();
  for (const st of ['bruiser', 'support', 'ranged', 'skirm']) field.forEach((id) => { if (enemyRole[id] !== st || seats[id] != null) return; const k = seatOrder(st).find((x) => !used.has(x)); used.add(k); seats[id] = k; });
  field.forEach((id) => { if (seats[id] == null) { const k = [...Array(SEATS).keys()].find((x) => !used.has(x)); used.add(k); seats[id] = k; } });
  const arena = { id: 'arena', name: '⚔ 덱 대결', mult: 1, zones: ['plains', 'forest', 'village'], climate: 'clear', par: 600, art: 'forest-1', waves: [{ mix: {}, extra: [] }], boss: null };
  const plan = Array.from({ length: DUEL.rounds }, () => ({ ids: [...field], wave: 1, boss: false, seats: { ...seats } }));
  return {
    data: { ...data, enemyById, stageById: { ...data.stageById, arena }, config: { ...data.config, gauntlet: { ...g, enemyRole, mvpGrow: false } } },
    plan, foePlan: foe.plan, foeBench: benchIds,
  };
}

/** 친구 덱 이름(코드 앞자리로) */
export const foeLabel = (code) => `친구 덱 ${String(code).slice(0, 7)}`;
