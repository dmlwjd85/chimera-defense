// 정비 중에는 지난 교전이 끝날 때의 태세 대신 다음 출전 태세로 계산한다.
// 공격 차례와 필살기 순서를 정하는 함수는 상태를 바꾸므로 호출하지 않는다.
import { animalDetail, elementText } from './detail.js';
import { startStance, styleOf, mealInfo, hasUltG, ultMaxOf, ULTS } from './gauntlet.js';
import { dutyOf, jobOfStyle } from './hybrid.js';
import { a2Of, movesOf } from './moves.js';
import { ultInfo } from './ultimates.js';
import { campaign } from './deckChoices.js';
import { deployed } from './fusionForge.js';
import { slimeRoles, swallowProfile } from './slime.js';

const JOB = { tank: '탱커', deal: '딜러', support: '서포터' };
const COL = { tank: '1열 막기', deal: '2열 공격', support: '3열 응원' };
const TIP = {
  tank: '앞줄에서 적을 붙잡아 뒷줄을 지켜요.',
  deal: '탱커가 붙잡은 적을 집중 공격해요.',
  support: '뒷줄에서 아군을 도와 오래 싸우게 해요.',
  tank_deal: '앞줄에서 적을 막다가 강한 한 방을 날려요.',
  tank_support: '적을 막으면서 가장 아픈 아군을 치료해요.',
  deal_tank: '공격하다 앞줄이 비면 나서서 막아요.',
  deal_support: '공격 사이에 가장 아픈 아군을 치료해요.',
  support_deal: '아군을 돕다가 강타로 적을 공격해요.',
  support_tank: '받는 피해를 줄이며 아군을 도와요.',
};
const EFFECT = {
  bear:'도발과 아군 보호', dog:'도발과 아군 치료', bison:'앞줄 날리기', bighorn:'아군 전체 보호',
  ant:'앞줄 묶기와 감속', frog:'앞줄 기절과 해제', tiger:'적 행동 초기화', wolf:'한 적을 다섯 번 베기',
  eagle:'낙뢰와 뒷줄 기절', crow:'한 줄 관통과 화상', fox:'전체 화상과 매혹', snake:'전체 중독과 석화',
  rabbit:'앞줄 함정과 감속', monkey:'전체 감속과 포획', rooster:'전체 회복과 부활', grasshopper:'공격 강화와 마력 충전',
};
function skill(u, data, id) {
  const ult = ultInfo(data, id) ?? ULTS[id];
  return { id, name: data.unitById[id]?.name, strong: a2Of(u, data.config, id)?.name ?? '강타',
    ult: ult?.name ?? '필살기', effect: EFFECT[id] ?? ult?.desc ?? '' };
}

export function prepAnimal(unit, data, state = {}) {
  const u = { ...unit, stance: startStance(unit) }, d = animalDetail(u, data);
  const job = jobOfStyle(styleOf(u)), duty = dutyOf(u, job), side = duty?.side;
  const parents = duty ? [duty.mainPart, duty.sidePart].map((id,i) => ({
    ...skill(u, data, id), job: JOB[i ? side ?? job : job],
  })) : [];
  const role = side ? JOB[job] + ' + ' + JOB[side] : JOB[job] + (duty ? ' 특화' : '');
  const tip = job === 'deal' && side === 'tank' && u.prefStance === 'deal'
    ? '딜러 태세를 유지하며 받는 피해를 줄여요.'
    : TIP[side ? job + '_' + side : job];
  const meal = mealInfo(u, data);
  const note = campaign(state) && u.legend ? '이전 판 친구 · 보스 결계 공격 불가'
    : campaign(state) && deployed(u) ? '이번 판 합성 · 보스 결계 공격 가능'
    : meal ? '성장 경험치 ' + Math.floor(meal.xp) + ' / ' + meal.full : '';
  const rows = [];
  if (u.kind === 'weak') {
    const eat = swallowProfile(data, u);
    rows.push(['진화', slimeRoles[u.slimeRole]?.name ?? '관리에서 진화 방향 선택']);
    if (eat) rows.push(['꿀꺽', '체력 ' + eat.hpPct + '% 이하 일반 적 삼키기']);
    rows.push(['특성', '자세히에서 타고난 힘 확인']);
  } else if (!duty) {
    const a = skill(u, data, u.speciesId), moves = movesOf(u, data.config, true);
    const el = data.config.elements?.defs?.[u.stats.element];
    rows.push(['강타', a.strong, moves.includes('a2') ? '' : '성장기 해금']);
    if (el) rows.push(['속성', el.skill ?? el.name, moves.includes('el') ? elementText(el).split('속성: ').pop() : '성체 해금']);
    const count = ultMaxOf(state, u, data);
    rows.push(['필살기', a.ult, hasUltG(u, data) ? a.effect + (count < 99 ? ' · ' + count + '회' : '') : '신화급 해금']);
  }
  return { u, ...d, role, col: COL[job], tip, parents, rows, note };
}
