// 하이브리드 키메라(2026-12-27 "키메라는 부모영물 필살기와 역할을 다 수행 가능한걸로 해줘 하이브리드").
//  - 일(역할): 두 부모의 일을 다 함. 앞일(main) = 서는 자리와 싸움 모양, 곁일(side) = 다른 부모의 일. every번째 공격마다 곁일 차례가 와서 그 부모의 기술을 씀
//      곁일 응원 = 가장 약한 친구 회복 · 힘싸움 밀어주기 / 곁일 때리기 = 센 한 방 / 곁일 막기 = 늘 덜 아프고, 앞이 비면 직접 나가 막음(다시 채워지면 돌아옴)
//  - 필살기: 두 부모 것을 다 씀. 둘 중 지금 더 필요한 쪽부터, 다음은 꼭 다른 쪽. 첫 번째를 쓰면 게이지가 조금 남아 두 번째가 빨리 옴
//  - 부모가 같은 일을 하면(곰+개미) 일은 하나, 기술과 필살기는 둘
// 값은 config.gauntlet.hybrid(없으면 아래). 화면은 이 파일의 결과(state 이벤트 hySide, u.ultPick)만 봄. 순수 계산만.

export const HYBRID = {
  on: true,
  every: 3,          // 몇 번째 공격마다 곁일 차례인가(박자 beat.js가 꺼져 있을 때만. 켜져 있으면 센 공격 차례를 두 부모가 번갈아)
  cheer: 1.5,        // 곁일 응원 세기(타고난 서포터의 응원 = 1). 박자를 켠 뒤로 차례가 절반으로 줄어 그만큼 세게
  deal: 1.5,         // 곁일 때리기 배수(강타 배수에 더 곱함)
  taken: -10,        // 곁일 막기: 늘 받는 피해 %
  hold: 3,           // 막으러 나가거나 돌아온 뒤 이만큼(초)은 안 바꿈
  minHp: 0.35,       // 체력이 이보다 낮으면 막으러 안 나감
  carry: 0.3,        // 첫 필살기를 쓴 뒤 남는 게이지(두 번째 부모 것이 빨리 오게)
};
export const hyOf = (data) => ({ ...HYBRID, ...(data?.config?.gauntlet?.hybrid ?? {}) });

/** 종의 타고난 일: tank(막기) · deal(때리기) · support(응원). gauntlet.baseStyle과 같은 규칙(개구리는 혀가 길어도 막는 동물) */
export const jobOfSpecies = (sp) => (!sp ? null : sp.id === 'frog' ? 'tank' : sp.role === 'buffer' ? 'support' : sp.range > 1 ? 'deal' : sp.role === 'bruiser' ? 'tank' : 'deal');
/** 키메라의 두 부모 일(순서 = parts). 능력치(stats.jobs)에 담아 두고 씀 */
export const parentJobs = (parts, data) => (hyOf(data).on === false || (parts ?? []).length !== 2 ? null : parts.map((id) => jobOfSpecies(data.unitById?.[id])));

const STYLE_JOB = { bruiser: 'tank', skirm: 'deal', ranged: 'deal', support: 'support' };
export const jobOfStyle = (st) => STYLE_JOB[st] ?? 'deal';
/** 하이브리드인가: 두 부모의 일을 아는 키메라 */
export const isHybrid = (u) => u?.kind === 'chimera' && Array.isArray(u.stats?.jobs);
/** 할 수 있는 일(겹치면 하나) */
export const jobsOf = (u) => (isHybrid(u) ? [...new Set(u.stats.jobs)] : []);
/** 레시피 모양이 두 부모 어느 쪽 일도 아니면(혀가 길어 '원거리'로 읽히던 개구리 짝 따위) 부모 일 가운데 막기 → 응원 → 때리기 차례로 바로잡음 */
export function hybridStyle(u, natural) {
  if (!isHybrid(u)) return natural;
  const jobs = u.stats.jobs;
  if (jobs.includes(jobOfStyle(natural))) return natural;
  return jobs.includes('tank') ? 'bruiser' : jobs.includes('support') ? 'support' : u.stats.range > 1 ? 'ranged' : 'skirm';
}
/** 지금 하는 일(cur)을 맡은 부모 · 곁일과 그 부모. 두 부모가 같은 일이면 side = null, sidePart는 다른 부모 */
export function dutyOf(u, cur) {
  if (!isHybrid(u)) return null;
  const J = u.stats.jobs, P = u.parts, i = Math.max(0, J.indexOf(cur));
  return { main: J[i], mainPart: P[i], side: J[1 - i] === J[i] ? null : J[1 - i], sidePart: P[1 - i] };
}
/** 이번 공격이 곁일 차례인가(필살기는 세지 않음). 부르면 셈이 하나 늚 */
export function sideTurn(u, H) { u.hyN = (u.hyN ?? 0) + 1; return u.hyN % Math.max(2, H.every) === 0; }

/**
 * 막기 + 때리기 키메라가 지금 막을까 때릴까. ctx = { clash: 힘싸움 중, freeFoe: 아무도 안 막는 적 탱커 수, walls: 나 말고 우리 탱커가 더 붙잡을 수 있는 수, foes: 살아 있는 적 탱커 수, mate: 다른 우리 탱커가 있음, hp: 체력 비율 }
 *  앞일이 막기: 막을 적 탱커가 있거나 우리 탱커가 나뿐이면 막고, 아니면 때리러 감 · 앞일이 때리기: 빈 우리 탱커보다 안 막힌 적 탱커가 많으면 나가 막고, 다 막히면 돌아옴
 */
export function wantJob(main, ctx, H) {
  if (ctx.clash) return 'tank';
  if (main === 'tank') return ctx.foes > 0 || !ctx.mate ? 'tank' : 'deal';
  return ctx.freeFoe > ctx.walls && ctx.hp > H.minHp ? 'tank' : 'deal';
}

/** 필살기가 지금 얼마나 필요한가(0~1.2). kind = ultimates.json의 role. ctx = { avgHp, down, losing, raid, warn, foes, boss, weak } */
export function ultNeedOf(role, id, ctx) {
  if (role === 'bruiser') return ctx.warn ? 0.95 : ctx.losing ? 0.9 : ctx.raid ? 0.75 : 0.45;
  if (role === 'dealer') return ctx.foes >= 3 ? 0.72 : ctx.boss || ctx.weak ? 0.65 : 0.5;
  if (id === 'rooster' && ctx.down) return 1.2;
  if (id === 'rooster') return ctx.avgHp < 0.6 ? 1 : 0.3;
  return ctx.avgHp < 0.5 ? 0.8 : ctx.foes >= 3 ? 0.68 : 0.4;
}
/** 다음에 쓸 부모(동물 id): 한 쌍 가운데 두 번째면 다른 부모, 첫 번째면 더 필요한 쪽(같으면 지금 하는 일을 맡은 부모) */
export function pickUltPart(u, score, mainPart) {
  const P = u.parts ?? [];
  if (P.length < 2) return P[0] ?? null;
  if ((u.ultUsed ?? 0) % 2 === 1 && u.ultLast) return P.find((x) => x !== u.ultLast) ?? P[0];
  const [a, b] = P.map((id) => score(id) + (id === mainPart ? 1e-6 : 0));
  return a >= b ? P[0] : P[1];
}

/** 화면 글: 일 이름과 아이콘 */
export const JOB_LABEL = { tank: '🛡 막기', deal: '⚔ 때리기', support: '✚ 응원하기' };
export const JOB_ICON = { tank: '🛡', deal: '⚔', support: '✚' };
const SIDE_TEXT = { tank: '때리는 중에도 덜 아프고, 앞이 비면 달려 나가 막아요', deal: '막거나 응원하다가 센 공격 차례가 오면 번갈아 한 방을 때려요', support: '싸우다가 센 공격 차례가 오면 번갈아 가장 아픈 친구를 채워 줘요' };
const SAME_TEXT = { tank: '두 부모가 모두 막는 동물이라 막기에 집중해요', deal: '두 부모가 모두 때리는 동물이라 때리기에 집중해요', support: '두 부모가 모두 응원하는 동물이라 응원에 집중해요' };
/** 도감·상세 글: 두 부모의 일. main = 타고난 태세(tank·deal·support). 돌려주는 값 = { title, jobs: [{ job, part, text }] } */
export function hybridText(u, main) {
  const d = dutyOf(u, main);
  if (!d) return null;
  if (!d.side) return { title: JOB_LABEL[d.main], jobs: [{ job: d.main, part: null, text: SAME_TEXT[d.main] }] };
  return { title: `${JOB_LABEL[d.main]} + ${JOB_LABEL[d.side]}`, jobs: [{ job: d.main, part: d.mainPart, text: { tank: '앞에서 적을 막아요', deal: '적을 때려요', support: '뒤에서 친구를 응원해요' }[d.main] }, { job: d.side, part: d.sidePart, text: SIDE_TEXT[d.side] }] };
}
