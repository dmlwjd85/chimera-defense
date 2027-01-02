import { guardLabel } from '../logic/stageTactics.js';
// 전투 준비와 작전 상세를 같은 판정 결과로 표시한다.
export const strategyState = (op) => (op.ready ? '배치 완료' : op.roles ? '자리 변경' : '직업 보강');
export function guidance(s, d, op) {
  if (!op) return null;
  if (op.ready) return op.combo;
  if (op.roles) return op.hint;
  if (op.help.length) return '대기석 · ' + op.help[0];
  const pick = s.offer?.specialist;
  if (!s.offer?.taken && pick && s.offer.globe.some((c) => c.speciesId === pick))
    return '친구 뽑기 · ' + d.unitById[pick].name;
  return op.paths[0];
}
export function strategyLines(s, d, op) {
  if (!op) return [];
  return [
    op.name + ' · ' + strategyState(op) + '  /  ' + op.start + '전부터 적용',
    op.how,
    op.ready ? '출전 · ' + op.pair.map((x) => x.name).join(' + ') : guidance(s, d, op),
    op.effect,
    '작전을 놓치면 적의 공격과 방어가 강해져요. ' + guardLabel(s.stage.id,s.plan?.[s.enc]?.trio) + (s.plan?.[s.enc]?.trio ? '' : ' · 차원문도 단단해져요.'),
    '서로 다른 동물을 배치해요. 키메라는 부모의 두 직업 중 하나로 참여해요. 출전 뒤의 이동이나 지원 천적은 배치를 바꾸지 않아요.',
    '직업이 부족하면 친구 뽑기에 덱이나 기본 동물이 추천돼요. 영물은 태세를 바꿀 수도 있어요.',
    op.paths.some((x) => x.includes('지속')) && '지속·연쇄·비 치유사는 음유시인, 새벽술사, 비술사예요.',
  ];
}
