// 한 교전의 아군 행동만 센다. 적과 아군의 경로 탐색 횟수는 진단용 report에 따로 남긴다.
import { LANES } from './lineup.js';

export function newTactics() {
  return { waits:0, seconds:0, denied:0, retargeted:0, bypass:0, cuts:0, tunnel:0, aid:0, cover:0 };
}

export function supportEvent(f, who, ally, kind) {
  const a=f?.tactics;
  if (!a || who===ally) return;
  a[kind]++;
  const from=who.stats?.name, to=ally.stats?.name;
  if(from && to) a.support=from+' → '+to+(kind==='aid'?' 응급처치':' 합류 보호막');
}

// 판을 이어 할 때도 직전 교전과 합계만 보존한다. 부활·정비로 동물 이름이 바뀌어도 기록은 그대로다.
export function finishTactics(s, win) {
  const f=s.fronts;
  if (!f?.tactics || s.duel || f.counted) return;
  f.counted=true;
  const {won,lost,rotations,blocks,misses}=f.report;
  const last=s.lastTactics={...f.tactics,won,lost,rotations,blocks,misses,
    fights:1, wins:win?1:0, stage:s.stage.id};
  const all=s.tacticTotals??={};
  for (const [k,v] of Object.entries(last)) {
    if (typeof v==='number') all[k]=(all[k]??0)+v;
    else all[k]=v;
  }
}

const waitTime = seconds => seconds < .1 ? '0.1초 미만' : seconds.toFixed(1)+'초';
// 여러 마리의 누적 대기. 잠깐 양보한 한두 번 때문에 매번 다리 조언으로 바뀌지 않게 한다.
const congestion = r => r.waits > 0 && r.seconds >= Math.max(1, r.fights || 1);

export function tacticLines(r) {
  if(!r)return [];
  const wait=waitTime(r.seconds ?? 0);
  const issue=r.misses?'boss':r.denied && (!congestion(r) || r.denied>=r.waits)?'cover':congestion(r)?'queue':null;
  const advice=issue==='cover'?(r.stage==='stage-11'?
    '윗샛굴은 7초, 아랫샛굴은 14초에 열려요. 옆길로 합류해요.':
    '궁수를 적과 같은 길로 옮기거나 원숭이로 바위 너머를 노려요.'):
    issue==='queue'?(r.stage==='stage-13'?'가운데 다리가 이어질 때 두 무리로 나눠 건너요.':'한꺼번에 모이기 전에 빈 다리로 지원을 보내요.'):
    issue==='boss'?'보스가 노리는 길에 방패를 먼저 보내요.':
    r.lost>r.won?'공격이 밀리면 앞줄을 지키고 옆길에서 지원해요.':
    r.aid||r.cover?'치료와 보호가 닿도록 앞줄 가까이에 친구를 둬요.':
    '앞줄이 적을 붙잡으면 옆길로 돌아서 공격해요.';
  const facts=[
    r.cuts && '샛굴 봉쇄로 보스 잠복 해제 '+r.cuts+'번',
    r.waits && '다리 대기 '+r.waits+'번 · 아군 합계 '+wait,
    r.denied && '엄폐물에 막힌 아군 사격 기회 '+r.denied+'번',
    r.retargeted && '엄폐를 피해 바로 표적 변경 '+r.retargeted+'번',
    r.bypass && '덜 붐비는 다리로 우회 완료 '+r.bypass+'번',
    r.tunnel && '샛굴로 옆길과 가운데를 오간 횟수 '+r.tunnel+'번',
    r.support,
    (r.aid||r.cover) && '응급처치 '+r.aid+'번 · 합류 보호막 '+r.cover+'번',
    (r.blocks||r.misses) && '보스 차단 '+r.blocks+'번 · 놓침 '+r.misses+'번',
    '돌파 '+r.won+'번 · 밀림 '+r.lost+'번 · 합류 '+r.rotations+'번'
  ].filter(Boolean);
  return ['교전 '+r.fights+'번 · '+r.wins+'승 '+(r.fights-r.wins)+'패',...facts,'다음 작전',advice];
}

export function tunnelHint(g) {
  if(g.id!=='stage-11')return '';
  return ['7초에 위, 14초에 아래 샛굴이 열려요. 가운데에서 갈라져요.',
    '윗샛굴로 합류해 적의 옆을 노려요. 아래는 바깥길로 돌아가요.',
    '아랫샛굴로 합류해요. 굴이 닫히기 전에 앞줄을 지켜요.'][g.idx];
}
export function opening(g) {
  if(g.id!=='stage-11'||!g.idx)return null;
  const j=g.idx-1, i=j===0?0:2;
  return {i,j,x:g.gates[j][1],name:LANES[i]+' 샛굴'};
}

export function tacticHeadline(r) {
  if(r.cuts)return '샛굴 봉쇄 '+r.cuts+'번';
  if(r.bypass)return '다리 우회 '+r.bypass+'번';
  if(congestion(r))return '대기 합계 '+waitTime(r.seconds);
  if(r.denied)return '사격 막힘 '+r.denied+'번';
  if(r.tunnel)return '샛굴 통과 '+r.tunnel+'번';
  if(r.aid)return '응급처치 '+r.aid+'번';
  if(r.blocks)return '보스 차단 '+r.blocks+'번';
  return '돌파 '+r.won+' · 합류 '+r.rotations;
}
