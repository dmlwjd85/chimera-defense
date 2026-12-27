// 비춤 놀이터의 별(2026-12-28 "1별로 할 수 있는 게임은 열린 것 중에 아무거나 1스테이지 도전할 수 있는 기회로"
// "1코인인데 이거는 앱이랑은 별개로 비춤에서만 통하는 규칙이야").
// 게임은 '도전이 끝났다'와 '새 도전을 시작한다'만 알린다. 듣는 곳은 비춤 놀이터 틀(public/bichum-trial.js)뿐이라
// 스토어 앱과 다른 주소에서는 아무 일도 일어나지 않는다. 별을 세고 빼는 일은 놀이터(picbook)가 한다.

const tell = (name) => globalThis.dispatchEvent?.(new Event(name));

/** 도전 한 번이 끝남(이김·짐·그만둠) → 놀이터에서 별 하나 */
export const turnEnd = () => tell('bichum:finish');
/** 새 도전을 시작함 → 지난 도전에 별을 썼으면 놀이터가 여기서 다시 물어봄. 결과·강화 화면은 그 전까지 볼 수 있음 */
export const turnStart = () => tell('bichum:next');

/** 그만둬도 도전 한 번으로 치는 때: 첫 교전을 마친 뒤(보상을 받고 나가므로). 잘못 고른 스테이지에서 바로 나오면 그대로 */
export const turnUsed = (state) => !!state && ((state.enc ?? 0) > 0 || (state.wins ?? 0) > 0);
/** 지금 나가면 별을 쓰는지: 놀이터에서 별로 놀고 있을 때만(앱·비회원·마스터는 아님) */
export const leaveCosts = (state, win = globalThis) => win.bichumStars === true && turnUsed(state);

/** 이 기록을 비춤 놀이터가 맡고 있는지(로그인한 아이의 우주, 또는 비회원 맛보기). 그동안은 게임의 자체 로그인을 쓰지 않는다:
 *  같은 태블릿에 남은 다른 아이의 로그인이 이 아이 기록과 바뀌지 않게(2026-12-28 "본인이 깨서 열린 것 중에 · 본인 계정에 다 저장").
 *  앱·설치한 웹앱·마스터 계정에서는 false → 예전 그대로 */
export const inPlayground = (win = globalThis) => win.bichumOwned === true;
