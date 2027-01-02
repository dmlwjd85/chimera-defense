// 직업은 전투 태세와 부모로 결정한다. 시간·표적·방벽은 한 교전의 rb 안에만 보관한다.
import { dutyOf, jobOfStyle } from './hybrid.js';

const jobs = {
  cure: ['사제', '한 명에게 즉시 치유', '가장 위태로운 한 명을 바로 치료해요.'],
  song: ['음유시인', '3초 동안 4번 회복', '0.75초마다 한 명을 치료해요. 끝까지 받으면 즉시 치유의 1.5배예요.'],
  chain: [
    '새벽술사',
    '약해지며 3명까지 연쇄 치유',
    '다친 아군을 따라 0.38초 간격으로 75%, 45%, 28%만큼 이어져요.',
  ],
  rain: ['비술사', '치유의 비 · 3번 광역 회복', '0.5초 뒤부터 1초마다 사선이 닿는 아군을 3번 치료해요.'],
  aegis: [
    '결계사',
    '4초간 피해를 흡수하는 보호막',
    '한 명을 조금 치료하고 최대 체력의 16%까지 흡수하는 보호막을 걸어요. 겹치면 큰 것만 남아요.',
  ],
  armor: ['수호사제', '회복과 함께 3초간 방어 강화', '한 명을 조금 치료하고 3초간 받는 피해를 22% 줄여요.'],
  wolf: ['쌍검사', '같은 적 3타째에 이중 베기', '같은 적에게 세 번째 공격을 맞히면 위력이 36% 증가해요.', 0.71],
  tiger: [
    '광전사',
    '체력 40% 이하에 마무리 일격',
    '묵직한 한 방을 날려요. 체력이 40% 이하인 적에게 28% 더 강해요.',
    1.24,
  ],
  fox: [
    '화염술사',
    '3번째 주문이 주변까지 폭발',
    '세 번째 적중 때 26% 더 세게 때리고 가까운 다른 적 둘에게 16%씩 불꽃이 튀어요.',
    1.11,
    true,
  ],
  crow: [
    '흑마술사',
    '보호막과 방패를 깨는 저주',
    '기본 저주는 6%, 보호막·방패 정예에게는 42% 강해요. 마법 보너스도 받아요.',
    1.03,
    true,
  ],
  snake: [
    '독술사',
    '독이 3번에 걸쳐 피해를 줘요',
    '명중 후 0.65초마다 원래 위력의 7%씩 독 피해를 줘요.',
    0.97,
    true,
  ],
  eagle: [
    '명사수',
    '한 대상에 두 발마다 정밀 사격',
    '같은 적을 연속 조준하면 두 번째 화살이 30% 강해요.',
    1.07,
  ],
  monkey: [
    '투척수',
    '두 발마다 다른 적에게 튕겨요',
    '두 번째 공격이 사선 안의 다른 적 하나에게 26% 위력으로 튕겨요.',
    0.82,
  ],
  dog: [
    '호위대장',
    '광역기 때 가장 아픈 한 명 집중 보호',
    '모두 12%, 체력 비율이 가장 낮은 동료는 44% 막아요.',
  ],
  bear: ['철벽수호자', '광역기에 전원 방어 태세', '전원 19%, 자신은 32% 막아요.'],
  frog: ['물결지기', '광역기 때 서포터를 집중 보호', '서포터는 38%, 나머지는 13% 막아요.'],
  bison: ['선봉대장', '광역기에 앞줄을 사수', '앞 열은 32%, 나머지는 12% 막아요.'],
  bighorn: ['성기사', '광역기에 모두를 감싸는 방벽', '모든 아군의 광역 피해를 23% 막아요.'],
  ant: ['군단장', '광역기에 딜러를 집중 보호', '딜러는 30%, 나머지는 14% 막아요.'],
};
const dealers = ['wolf', 'tiger', 'fox', 'crow', 'snake', 'eagle', 'monkey'];
const tanks = ['dog', 'bear', 'frog', 'bison', 'bighorn', 'ant'];
export function jobKey(u, job) {
  const sp = dutyOf(u, job)?.mainPart ?? u.speciesId;
  if (job === 'tank') return tanks.includes(sp) ? sp : 'bear';
  if (job === 'deal') return dealers.includes(sp) ? sp : u.stats.range > 1 ? 'eagle' : 'tiger';
  const has = (id) => (u.parts ?? [sp]).includes(id);
  if (has('frog') || (has('rooster') && (has('grasshopper') || has('eagle')))) return 'rain';
  if (has('dog') || has('bighorn') || (has('rabbit') && has('rooster'))) return 'aegis';
  if (['bear', 'bison', 'ant', 'monkey'].some(has)) return 'armor';
  if (sp === 'grasshopper' || sp === 'snake') return 'song';
  return sp === 'rooster' || sp === 'crow' ? 'chain' : 'cure';
}
export const activeJobs = (s) => !!s.rb && !!s.hanta && !s.special;
export function profession(u, job) {
  const key = jobKey(u, job),
    [title, tip, info, pace = 1, magic] = jobs[key];
  const tag =
    job === 'tank'
      ? '탱커'
      : job === 'support'
        ? '서포터'
        : (magic ? '마법' : '물리') + (u.stats.range > 1 ? ' 원거리' : ' 근접');
  const condition =
    job !== 'deal'
      ? ''
      : magic
        ? '방패 정예와 보호막이 있는 적에게 주문 위력이 10% 증가해요.'
        : '사냥 표식이 있는 적에게 물리 위력이 8% 증가해요.';
  return { key, title, tip, info, tag, pace, condition };
}
export function cadence(u, style) {
  if (u.kind === 'weak' || jobOfStyle(style) !== 'deal') return 1;
  return jobs[jobKey(u, 'deal')][3];
}
// 연타는 한 타가 가볍고 느린 공격은 무겁다. 기술·필살기의 고유 배수는 보존한다.
export const weight = (rate) => 0.9 * rate;
const emit = (s, kind, by, more) => s.events.push({ type: 'profession', kind, by, ...more });
const queue = (s, p, delay) => (s.rb.pulses ??= []).push({ ...p, at: s.time + delay });
const life = (u) => u.hp / u.maxHp;
const standing = (u) => u.hp > 0 && !u.down && !u.resting && !(u.awayLeft > 0);
const weakFirst = (a, b) => life(a) - life(b) || a.uid - b.uid;

export function supportCast(s, u, to, rate, A) {
  const kind = jobKey(u, 'support'),
    by = u.uid,
    id = to.uid;
  rate = Math.min(0.16, rate);
  const p = { kind, by, id, rate };
  if (kind === 'song' || kind === 'rain') {
    const rain = kind === 'rain';
    const parts = rain ? 3 : 4;
    for (let i = 0; i < parts; i++)
      queue(s, { ...p, rate: rate * (rain ? 0.16 : 0.375) }, rain ? 0.5 + i : 0.75 * (i + 1));
    emit(s, 'cast', by, { id, spell: kind });
    return 0;
  }
  if (kind === 'chain') {
    queue(s, { ...p, seen: [id] }, 0.38);
    rate *= 0.75;
  }
  if (kind === 'aegis' || kind === 'armor') {
    const map = (s.rb[kind] ??= {}),
      size = to.maxHp * Math.min(0.16, rate * 1.25);
    if (kind === 'armor' || !(map[id]?.until > s.time && map[id].size > size)) {
      map[id] = { by, until: s.time + (kind === 'armor' ? 3 : 4), size };
      emit(s, kind, by, { id });
    }
    rate *= 0.45;
  }
  return A.localHeal(to, to.maxHp * rate, u, kind);
}

// 합동 회복은 한 번에 채우지 않는다. 실제 회복량을 시전한 동료끼리 나눠 기록한다.
function chorus(s, A, us, ids, rate, first = false) {
  const casters = us.filter((x) => ids.includes(x.uid) && standing(x));
  const factor = A.healFactor();
  const amts = us.map((x) => {
    if (!standing(x) || !casters.length) return 0;
    const part = Math.min((x.maxHp * rate) / ids.length, (x.maxHp - x.hp) / (casters.length * factor));
    const start = x.hp;
    for (const by of casters) A.healA(x, part, by, 'group');
    return Math.round(x.hp - start);
  });
  if (!first && casters.length) emit(s, 'group', casters[0].uid, { ids: us.map((x) => x.uid), amts });
  return amts;
}
export function groupCast(s, A, us, sup, rate) {
  const team = sup.map((x) => x.uid);
  for (let i = 1; i <= 3; i++) queue(s, { kind: 'group', team, rate: rate * 0.21 }, i * 0.75);
  return chorus(s, A, us, team, rate * 0.37, true);
}
export function aftercare(s, u, by, rate) {
  for (let i = 1; i <= 2; i++) queue(s, { kind: 'care', by: by.uid, id: u.uid, rate: rate / 2 }, i * 0.9);
}

export function tickProfessions(s, A) {
  const list = s.rb.pulses;
  if (!list?.length) return;
  const us = A.fighters().filter(standing);
  s.rb.pulses = [];
  for (const p of list) {
    if (s.time + 1e-8 < p.at) {
      s.rb.pulses.push(p);
      continue;
    }
    if (p.kind === 'group') {
      chorus(s, A, us, p.team, p.rate);
      continue;
    }
    const by = us.find((x) => x.uid === p.by);
    if (!by) continue;
    if (p.kind === 'venom') {
      const e = s.enemies.find((x) => x.eid === p.eid && standing(x));
      if (e) A.venom(by, e, p);
      continue;
    }
    const prev = us.find((x) => x.uid === p.id);
    if (!prev && p.kind !== 'rain') continue;
    let targets = [prev],
      rate = p.rate;
    if (p.kind === 'chain') {
      const next = us
        .filter((x) => x.hp < x.maxHp && !p.seen.includes(x.uid) && A.canAid(prev, x))
        .sort(weakFirst)[0];
      if (!next) continue;
      targets = [next];
      rate *= p.seen.length === 1 ? 0.45 : 0.28;
      if (p.seen.length === 1) queue(s, { ...p, id: next.uid, seen: [...p.seen, next.uid] }, 0.38);
    }
    if (p.kind === 'rain') targets = us.filter((x) => A.canAid(by, x));
    const amts = targets.map((x) =>
      p.kind === 'care' ? A.healA(x, x.maxHp * rate, by, p.kind) : A.pulseHeal(x, x.maxHp * rate, by, p.kind),
    );
    if (amts.some(Boolean)) emit(s, p.kind, by.uid, { from: p.id, ids: targets.map((x) => x.uid), amts });
  }
}

// 일반·강타·속성 공격의 첫 유효 표적만 한 번 센다. 추가타도 원래의 상성·천적·피해 제한을 거친다.
export function weaponHit(s, u, e, base, others, aw = 1) {
  const key = jobKey(u, 'deal'),
    book = (s.rb.strikes ??= {}),
    last = book[u.uid];
  const repeat = last?.eid === e.eid && last.key === key ? last.repeat + 1 : 1;
  const n = (last?.n ?? 0) + 1;
  book[u.uid] = { key, eid: e.eid, repeat, n };
  let k = 1,
    splash = 0;
  if (key === 'wolf' && repeat % 3 === 0) k = 1.36;
  if (key === 'tiger' && life(e) <= 0.4) k = 1.28;
  if (key === 'eagle' && repeat % 2 === 0) k = 1.3;
  if (key === 'crow') k = e.shieldLeft > 0 || e.elite === 'shield' ? 1.42 : 1.06;
  if (key === 'fox' && n % 3 === 0) {
    k = 1.26;
    splash = 0.16;
  }
  if (key === 'monkey' && n % 2 === 0) splash = 0.26;
  if (key === 'snake')
    for (let i = 1; i <= 3; i++)
      queue(s, { kind: 'venom', by: u.uid, eid: e.eid, base: base * aw * 0.07 }, i * 0.65);
  const extra = splash
    ? others()
        .slice(0, key === 'fox' ? 2 : 1)
        .map((x) => [x, base * splash])
    : [];
  const magic = !!jobs[key][4],
    shielded = e.shieldLeft > 0 || e.elite === 'shield';
  const bonus = magic ? (shielded ? 1.1 : 1) : e.markLeft > 0 ? 1.08 : 1;
  return { key, k: k * bonus, extra, proc: k > 1.1 || !!extra.length };
}

// 방벽은 공격 하나에 한 번만 선정하고 전원에게 같은 시점의 판정을 적용한다.
export function tankUltimate(s, u, style) {
  if (!activeJobs(s) || style !== 'bruiser' || u.kind === 'weak') return;
  (s.rb.bulwarks ??= {})[u.uid] = s.time + 6;
  emit(s, 'fortify', u.uid, { id: u.uid });
}
export function coverArea(s, us, style) {
  if (!activeJobs(s)) return null;
  const b = s.rb,
    armed = (x) => b.bulwarks?.[x.uid] > s.time;
  const tank = us
    .filter(
      (x) =>
        standing(x) &&
        !(x.stunLeft > 0) &&
        x.kind !== 'weak' &&
        style(x) === 'bruiser' &&
        (armed(x) || !(b.wallCd > s.time)),
    )
    .sort((a, z) => +armed(z) - +armed(a) || life(z) - life(a) || a.uid - z.uid)[0];
  if (!tank) return null;
  const by = tank.uid,
    key = jobKey(tank, 'tank'),
    enhanced = armed(tank);
  const low = us.filter((x) => x !== tank && standing(x)).sort(weakFirst)[0];
  b.wallCd = s.time + 9;
  if (enhanced) delete b.bulwarks[by];
  const rates = {};
  for (const x of us) {
    const job = jobOfStyle(style(x));
    const k = {
      dog: x === low ? 0.44 : 0.12,
      bear: x === tank ? 0.32 : 0.19,
      frog: job === 'support' ? 0.38 : 0.13,
      bison: x.seat < 3 ? 0.32 : 0.12,
      ant: job === 'deal' ? 0.3 : 0.14,
      bighorn: 0.23,
    }[key];
    rates[x.uid] = k + (enhanced ? 0.22 : 0);
  }
  const ev = { type: 'profession', kind: 'wall', by, enhanced, ids: [], amt: 0 };
  s.events.push(ev);
  return { by, rates, ev };
}

export function protect(s, x, amount, wall, credit) {
  const b = s.rb,
    id = x.uid;
  const reduce = (by, n, kind) => {
    const saved = Math.min(x.hp, amount) - Math.min(x.hp, amount - n);
    if (saved > 0) credit(by, saved, kind);
    amount -= n;
    return saved;
  };
  if (wall?.rates[id]) {
    const n = reduce(wall.by, amount * wall.rates[id], 'wall');
    if (n > 0) {
      wall.ev.ids.push(id);
      wall.ev.amt += n;
    }
  }
  const armor = b.armor?.[id],
    ward = b.aegis?.[id];
  if (armor?.until > s.time) reduce(armor.by, amount * 0.22, 'armor');
  if (ward?.until > s.time && ward.size > 0) {
    const absorbed = Math.min(amount, ward.size);
    reduce(ward.by, absorbed, 'aegis');
    ward.size -= absorbed;
  }
  return amount;
}
