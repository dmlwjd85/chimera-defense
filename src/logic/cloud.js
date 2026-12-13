// 계정 저장(Firebase) — 기기 기록과 계정 기록 중 무엇을 쓸지 정하는 규칙(화면·네트워크 없이 시험 가능)
import { saveProgress } from './meta.js';

/** 진행 정도: 별 합계, 깬 스테이지 수, 에센스, 마지막 저장 시각 */
export const progressOf = saveProgress;
const empty = (p) => p.stars === 0 && p.cleared === 0;

/**
 * 로그인했을 때 할 일.
 * 'upload' = 계정에 기록이 없거나 기기 쪽만 진행이 있음 → 기기 기록을 올림
 * 'download' = 기기가 새 판(진행 없음)이고 계정에 진행이 있음 → 계정 기록을 받음
 * 'same' = 같은 기록 · 'ask' = 둘 다 진행이 있고 다름 → 사람이 고름
 */
export function pickSource(local, cloud) {
  if (!cloud) return 'upload';
  const L = progressOf(local), C = progressOf(cloud);
  // 진행도가 같아도 보유 목록이나 사용 내역이 다르면 자동으로 덮어쓰지 않는다.
  if (JSON.stringify(local?.soulStore ?? {}) !== JSON.stringify(cloud.soulStore ?? {}) &&
      (local?.soulStore || !empty(L)) && (cloud.soulStore || !empty(C))) return 'ask';
  if (L.at && L.at === C.at) return 'same';
  if (empty(C) && !cloud.soulStore) return 'upload';
  if (empty(L)) return 'download';
  if (L.stars === C.stars && L.cleared === C.cleared && L.essence === C.essence) return 'upload';
  return 'ask';
}
