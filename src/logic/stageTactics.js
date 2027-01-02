// 출전한 서로 다른 동물의 직업과 자리로 한타 작전을 짠다.
// 배치 판정은 출전 때 고정한다. 기절, 도발 이동, 전투 중 교대나 임시 천적은 판정을 바꾸지 않는다.
import { campaignStage, tacticAt } from './enemyOrders.js';
import { dutyOf, jobOfStyle, jobOfSpecies } from './hybrid.js';
import { jobKey } from './professions.js';

const row = (x) => x.seat % 3;
const front = (x) => x.seat < 3;
const together = (a, b) => row(a) === row(b);
const apart = (a, b) => row(a) !== row(b);
const wings = (a, b) => Math.abs(row(a) - row(b)) === 2;
const behind = (a, b) => together(a, b) && front(a) && !front(b);
const centre = (a, b, c) => a.seat === 1 && together(a, b) && apart(a, c);
const wide = (a, b, c) => a.seat === 1 && wings(b, c);
const rules = {
  'forest-1': [
    '선봉 엄호',
    ['TS', 'TR'],
    behind,
    '탱커 바로 뒤를 받쳐요',
    '맨 앞 탱커와 같은 줄 뒤에 서포터나 원거리 딜러를 둬요.',
    '선봉을 포위하는 공격에서 앞열을 보호해요.',
  ],
  'forest-2': [
    '교차 사격',
    ['RR', 'RT'],
    (a, b) => apart(a, b) && a.seat >= 6,
    '사수를 나눠요',
    '맨 뒤의 원거리 딜러와 다른 사수 또는 탱커를 서로 다른 줄에 놓아요.',
    '비행 적이 지르는 급강하를 막고 공중의 약점을 노려요.',
  ],
  'forest-3': [
    '치료사 호위',
    ['TS', 'PS'],
    behind,
    '치료사 앞을 막아요',
    '서포터와 같은 줄 맨 앞에 탱커나 물리 딜러를 둬요.',
    '적이 노리는 치료사의 피해를 줄여요.',
  ],
  'stage-4': [
    '방패 파쇄',
    ['MS', 'PT'],
    (a, b) => apart(a, b) && !front(a),
    '방패 양옆을 쳐요',
    '중간·뒤 열의 마법 딜러와 다른 줄 서포터, 또는 중간·뒤 열의 물리 딜러와 다른 줄 탱커를 짝지어요.',
    '방패병의 힘을 꺾고 방패 뒤의 적도 함께 밀어내요.',
  ],
  'stage-5': [
    '해빙 구조',
    ['TC', 'MK'],
    (a, b) => wings(a, b) && !front(b),
    '회복을 분산해요',
    '탱커와 지속·연쇄·비 치유사, 또는 마법 딜러와 결계사·수호사제를 위아래로 나눠요. 치료사는 맨 앞을 피해요.',
    '체력이 절반 아래인 동료가 추격을 더 오래 버텨요.',
  ],
  'stage-6': [
    '보물 역습',
    ['TM', 'PR'],
    (a, b) => together(a, b) && front(a),
    '같은 줄에서 돌격',
    '맨 앞 탱커 뒤에 마법 딜러, 또는 맨 앞 물리 딜러 뒤에 원거리 딜러를 둬요.',
    '돌격 신호가 2개 이상일 때 돌격하거나 먼저 중앙을 차지하면 적의 수비가 무너져요.',
  ],
  'stage-7': [
    '중앙 버티기',
    ['TSR', 'TPM'],
    centre,
    '가운데를 받쳐요',
    '가운데 맨 앞 탱커와 그 뒤 서포터를 다른 줄 원거리 딜러가 엄호해요. 서포터 대신 물리 딜러를 세우면 다른 줄에 마법 딜러를 둬요.',
    '중앙 돌파의 충격을 줄이고 가운데를 지켜요.',
  ],
  'stage-8': [
    '안개 속 동행',
    ['SM', 'CP'],
    (a, b) => together(a, b) && a.seat > b.seat,
    '같은 줄에 짝을 지어요',
    '서포터와 마법 딜러, 또는 지속·연쇄·비 치유사와 물리 딜러를 같은 줄에 둬요. 치유사가 딜러 뒤에 서요.',
    '줄에 둘 이상 모인 동료를 포위 공격에서 보호해요.',
  ],
  'stage-9': [
    '주포 호위',
    ['TP', 'TM'],
    (a, b) => behind(a, b) && b.seat >= 6,
    '맨 뒤 딜러를 지켜요',
    '같은 줄 맨 앞에 탱커, 맨 뒤에 물리 또는 마법 딜러를 둬요.',
    '맨 뒤에서 쏘는 딜러가 저격을 견디고 반격해요.',
  ],
  'stage-10': [
    '성문 수비대',
    ['TTR', 'TC'],
    (a, b, c) => wings(a, b) && (c ? row(c) === 1 : !front(b)),
    '두 줄로 성문 수비',
    '위아래에 탱커 둘과 가운데 원거리 딜러, 또는 위아래에 탱커와 지속·연쇄·비 치유사(맨 앞 제외)를 둬요. 성벽 방어를 켜요.',
    '수비 중에는 직접 받는 공성 피해와 기습 피해가 줄어요.',
  ],
  'stage-11': [
    '양날개 매복',
    ['TR', 'TP'],
    (a, b) => wings(a, b) && front(a) && front(b),
    '양쪽 맨 앞을 지켜요',
    '위·아래 맨 앞에 탱커와 물리 또는 원거리 딜러를 한 마리씩 둬요.',
    '기습당하는 쪽을 보호하고 잠복을 마친 두더지에게 반격해요.',
  ],
  'stage-12': [
    '추적 교란',
    ['VC', 'PM'],
    wings,
    '위아래로 나눠요',
    '영물·키메라와 지속·연쇄·비 치유사, 또는 물리 딜러와 마법 딜러를 위아래로 나눠요.',
    '합성 동료에게 쏠린 공격을 줄이고 추적자를 역공해요.',
  ],
  'stage-13': [
    '삼각 반격',
    ['TDS', 'TPM'],
    wide,
    '가운데 탱커와 두 날개',
    '가운데 맨 앞은 탱커. 위·아래에는 딜러와 서포터, 또는 물리와 마법 딜러를 나눠요.',
    '중앙 → 치료사 → 성문 순서예요. 성문 공세를 3초간 방치하면 성벽 방어를 켤 때까지 반격이 멈춰요. 반격포에는 돌격을 써요.',
  ],
};
const names = {
  T: '탱커',
  S: '서포터',
  R: '원거리',
  P: '물리',
  M: '마법',
  C: '지속·연쇄·비',
  K: '보호막·방어',
  D: '딜러',
  V: '영물·키메라',
};
const summary = (path) => [...path].map((k) => names[k]).join(' + ');
export function operation(id) {
  const rule = rules[id];
  if (!rule) return null;
  const [name, paths, , hint, how, effect] = rule;
  return { name, paths: paths.map(summary), hint, how, effect };
}
export function useOperation(s) {
  return !!s && !s.tutorial && !s.lesson && !s.hard && !s.tier && campaignStage(s) && !!rules[s.stage.id];
}
export function classTags(u, style) {
  const job = jobOfStyle(style(u)),
    side = dutyOf(u, job)?.side;
  let tags = u.kind === 'chimera' || u.stage === 'spirit' ? 'V' : '';
  for (const j of [job, side]) {
    if (j === 'tank') tags += 'T';
    if (j === 'support') {
      const spec = jobKey(u, j);
      tags += ['rain', 'song', 'chain'].includes(spec) ? 'SC' : ['armor', 'aegis'].includes(spec) ? 'SK' : 'S';
    }
    if (j === 'deal')
      tags +=
        'D' + (['fox', 'snake', 'crow'].includes(jobKey(u, j)) ? 'M' : 'P') + (u.stats.range > 1 ? 'R' : '');
  }
  return tags;
}
const standing = (u) => u && !u.down && !u.resting && u.hp > 0 && u.kind !== 'weak';
export const fieldCards = (s, style) =>
  s.field
    .filter((u) => standing(u) && u.uid !== s.huntLoan?.uid && u.seat >= 0 && s.seats[u.seat] === u.uid)
    .map((u) => ({ id: u.uid, seat: u.seat, tags: classTags(u, style), name: u.stats.name }));
function match(cards, path, position, chosen = []) {
  if (chosen.length === path.length) return !position || position(...chosen) ? chosen : null;
  for (const card of cards)
    if (!chosen.includes(card) && card.tags.includes(path[chosen.length])) {
      const found = match(cards, path, position, [...chosen, card]);
      if (found) return found;
    }
  return null;
}
export function assessment(id, cards) {
  const [, paths, position] = rules[id];
  let roles = null;
  for (const path of paths) {
    const pair = match(cards, path, position);
    if (pair) return { ready: true, roles: true, pair, path };
    if (!roles && match(cards, path)) roles = path;
  }
  return { ready: false, roles: !!roles, pair: [], path: roles };
}
export function stageBrief(s, style) {
  if (!useOperation(s)) return null;
  const id = s.stage.id,
    cards = fieldCards(s, style),
    check = assessment(id, cards);
  const start = Math.ceil(s.plan.length / 2);
  const help = [];
  if (!check.roles) {
    const more = (s.bench ?? [])
      .filter(standing)
      .map((u) => ({ tags: classTags(u, style), name: u.stats.name }));
    for (const x of more) if (assessment(id, [...cards, x]).roles) help.push(x.name);
  }
  return {
    ...operation(id),
    ...(s.plan[s.enc]?.trio ? {effect:'여섯 동물이 세 보스를 모두 쓰러뜨려야 해요. 전열과 두 날개를 갖추면 적의 방어를 무너뜨려요.'} : {}),
    ...check,
    start,
    help,
    active: s.enc + 1 >= start,
    combo: check.path ? summary(check.path) : null,
  };
}

// 보상 중 한 칸만 보충한다. 사연 손님, 슬라임 기억, 확정 합성은 먼저 보장한다.
export function tacticalPick(s, d, style) {
  if (!useOperation(s) || s.enc < 1) return null;
  const id = s.stage.id,
    cards = [...fieldCards(s, style), ...s.bench.filter(standing).map((u) => ({ tags: classTags(u, style) }))];
  if (assessment(id, cards).roles) return null;
  const candidate = (sp) => {
    const stats = d.unitById[sp];
    const job = jobOfSpecies(stats);
    const role =
      job === 'support' ? 'support' : job === 'tank' ? 'bruiser' : stats.range > 1 ? 'ranged' : 'skirm';
    return { tags: classTags({ speciesId: sp, kind: 'base', stats }, () => role) };
  };
  const ids = [...new Set([...s.pool, ...d.config.roster.starter])].filter((k) => d.unitById[k]);
  // 전멸 직후에는 치료를 받아 돌아올 수 있는 기존 동료도 함께 고려한다.
  const recovering = [...s.field, ...s.bench]
    .filter((u) => u && u.kind !== 'weak' && !standing(u))
    .map((u) => ({ tags: classTags(u, style) }));
  const complete =
    ids.find((k) => assessment(id, [...cards, candidate(k)]).roles) ??
    (recovering.length && !assessment(id, [...cards, ...recovering]).roles
      ? ids.find((k) => assessment(id, [...cards, ...recovering, candidate(k)]).roles)
      : null);
  if (complete) return complete;
  // 여러 직업을 잃은 경우 필요한 자리부터 한 칸씩 채운다.
  for (const path of rules[id][1])
    for (const k of path)
      if (!cards.some((x) => x.tags.includes(k))) {
        const sp = ids.find((x) => candidate(x).tags.includes(k));
        if (sp) return sp;
      }
  return null;
}

export function beginOperation(s, brief) {
  s.operation = null;
  if (s.lesson || !s.hanta || !brief?.active) return;
  const id = s.stage.id,
    boss = !!s.plan[s.enc].boss;
  const act = s.council ? null : id === 'stage-6' ? 'rush' : id === 'stage-10' ? 'guard' : id === 'stage-13' ? 'cycle' : null;
  const part = (s.enc + 1 - brief.start) / Math.max(1, s.plan.length - brief.start);
  s.operation = {
    id,
    boss,
    act,
    ready: brief.ready,
    roles: brief.roles,
    live: brief.ready && (!act || act === 'cycle'),
    name: brief.name,
    ids: brief.pair.map((x) => x.id),
    power: s.council ? .48 : boss ? 1 : 0.12 + part * 0.38,
    held: 0,
  };
}
export function tickOperation(s) {
  const q = s.operation;
  if (!q?.ready || !q.act) return;
  const h = s.hanta,
    defend = h.target === 'u';
  if (q.act === 'guard') q.live = defend;
  if (q.act === 'rush' && (h.q >= 2 || h.owner === 'u')) q.live = true;
  if (q.act === 'cycle') {
    // 성문을 지나친 경우에도 나중에 수비 명령으로 전열을 바로 회복할 수 있다.
    const gate = tacticAt(s) === 'gate';
    if (defend) q.breach = false;
    if (!gate || defend) q.openSince = null;
    else {
      q.openSince ??= s.encTime;
      if (s.encTime - q.openSince >= 3) q.breach = true;
    }
    q.live = !q.breach && (!gate || defend);
  }
}
const guards = { 'forest-1': 0.52, 'forest-2': 0.97, 'stage-13': 0.98 };
export const bossGuard = id => guards[id] ?? 0.925;
export const guardLabel = (id, trio=false) => '보스 피해 감소 ' + Number((100 * bossGuard(id)*(trio?.48:1)).toFixed(1)) + '%';
export function attackFactor(s, e, u) {
  const q = s.operation;
  if (!q) return 1;
  if (!q.live) {
    // 파티 전체의 화력으로 준비 부족을 덮기 어렵게 하되 실제 피해와 처치 판정은 그대로 둔다.
    const strength = !q.boss && q.id === 'forest-2' ? 0.7 : bossGuard(q.id);
    return 1 - strength * q.power * (q.boss && !e.boss ? 0.52 : 1);
  }
  if (q.id === 'forest-2' && e.flying) return 1.22;
  if (q.id === 'stage-4' && (e.style === 'bruiser' || e.shieldLeft > 0 || e.elite === 'shield')) return 1.26;
  if (q.id === 'stage-6' && s.hanta.owner === 'u') return 1.16;
  if (q.id === 'stage-9' && u?.seat >= 6) return 1.16;
  if (q.id === 'stage-11' && e.boss && !(e.raid?.hide > s.time)) return 1.38;
  if (q.id === 'stage-12' && u && q.ids.includes(u.uid)) return 1.13;
  return 1;
}
export function incomingFactor(s, u, style) {
  const q = s.operation;
  if (!q) return 1;
  const lane = row(u);
  if (!q.live) {
    const k = q.id === 'forest-1' ? 0.18 : q.id === 'stage-11' ? 0.28 : 0.42;
    return 1 + k * q.power;
  }
  switch (q.id) {
    case 'forest-1':
      return front(u) ? 0.85 : 1;
    case 'forest-2':
      return u.stats.range > 1 ? 0.88 : 1;
    case 'forest-3':
      return style(u) === 'support' ? 0.64 : 1;
    case 'stage-5':
      return u.hp <= u.maxHp * 0.5 ? 0.65 : 1;
    case 'stage-7':
      return lane === 1 ? 0.75 : 1;
    case 'stage-8':
      return s.field.some((x) => x !== u && standing(x) && row(x) === lane) ? 0.84 : 1;
    case 'stage-9':
      return u.seat >= 6 ? 0.75 : 1;
    case 'stage-11':
      return lane === (Math.floor(s.encTime / 5) % 2) * 2 ? 0.56 : 0.79;
    case 'stage-12':
      return u.stage === 'spirit' || u.kind === 'chimera' ? 0.76 : 1;
    case 'stage-13':
      return (tacticAt(s) === 'middle' ? lane === 1 : style(u) === 'support') ? 0.8 : 1;
    default:
      return 1;
  }
}
// 포격은 기존의 배치·마력 방어만으로 판정한다. 이 계수는 직접 성문을 칠 때만 적용한다.
export function siegeFactor(s, x) {
  const q = s.operation;
  if (!q) return 1;
  if (q.live)
    return x.uid == null && ['stage-10', 'stage-13'].includes(q.id) && s.hanta.target === 'u' ? 0.53 : 1;
  const power = q.power * (q.id === 'forest-1' ? 0.5 : 1);
  return x.uid != null ? 1 - 0.96 * power : 1 + 0.55 * power;
}
export function operationLoss(s) {
  const q = s.operation;
  if (!q || q.live || q.held < 1) return null;
  const plan = operation(q.id);
  const tip = q.ready ? plan.effect : plan.how;
  return {
    key: 'operation',
    why: q.name + ' 실패 · 적이 피해 ' + Math.round(q.held) + ' 흡수',
    short: q.ready ? '타이밍' : q.roles ? '배치' : '직업 조합',
    order: q.name,
    detail: plan.paths.join(' 또는 '),
    tip,
    measured: true,
  };
}
