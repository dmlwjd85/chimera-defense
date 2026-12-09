// 실시간 대결 방(2026-12-09 "실시간 같은 화면과 결과를 확인할 수 있는 대결"): Firestore duelRooms/<4자리>.
// 방장이 방을 만들고, 손님이 번호를 넣어 들어옴. 라운드마다 손님 작전·자리(gpick) → 방장이 판 상태를 통째로(round.snap) 올림
// → 두 기기가 같은 상태에서 같은 규칙(고정 간격)으로 싸워 같은 장면·같은 결과. 점수는 방장 기록을 따름.
// 규칙: firestore.rules (방 번호를 아는 사람만 읽음, 방장·손님만 고침, 2시간 지난 방은 새로 만들 수 있음)
import { liveDb } from './account.js';

let ctx = null;
const db = async () => (ctx ??= await liveDb().catch((e) => { console.warn('liveDb', e); return null; }));
const ref = (c, code) => c.store.doc(c.db, 'duelRooms', code);
const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__.sha || __BUILD__.at : 'dev';

export const myUid = () => ctx?.uid ?? null;

/** 방 만들기: 빈(또는 2시간 지난) 4자리 번호를 골라 만듦. { code } 또는 { error } */
export async function createRoom(me) {
  const c = await db();
  if (!c) return { error: '인터넷 연결이나 로그인 설정을 확인해 주세요' };
  for (let i = 0; i < 6; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    try {
      await c.store.setDoc(ref(c, code), { v: 1, build: BUILD, at: c.store.serverTimestamp(), host: { uid: c.uid, name: me.name ?? null, deck: me.deck }, guest: null, seed: 1 + Math.floor(Math.random() * 900000), status: 'wait', round: null, gpick: null, hready: 0, final: null, left: null });
      return { code };
    } catch (e) { if (i === 5) { console.warn('createRoom', e); return { error: '방을 만들지 못했어요. 잠시 뒤 다시 해 주세요' }; } }
  }
  return { error: '방을 만들지 못했어요' };
}

/** 방 들어가기 */
export async function joinRoom(code, me) {
  const c = await db();
  if (!c) return { error: '인터넷 연결이나 로그인 설정을 확인해 주세요' };
  try {
    const snap = await c.store.getDoc(ref(c, code));
    if (!snap.exists()) return { error: '그런 방이 없어요' };
    const r = snap.data();
    if (r.host?.uid === c.uid) return { error: '내가 만든 방이에요' };
    if (r.guest && r.guest.uid !== c.uid) return { error: '이미 두 명이 있어요' };
    if (r.status !== 'wait') return { error: '이미 시작한 방이에요' };
    if (r.build !== BUILD) return { error: '서로 게임 버전이 달라요. 둘 다 🔄 업데이트 해 주세요' };
    await c.store.updateDoc(ref(c, code), { guest: { uid: c.uid, name: me.name ?? null, deck: me.deck } });
    return { ok: true };
  } catch (e) { console.warn('joinRoom', e); return { error: '들어가지 못했어요. 번호를 확인해 주세요' }; }
}

/** 방 지켜보기: 바뀔 때마다 cb(room). 끄는 함수를 돌려줌 */
export async function watchRoom(code, cb) {
  const c = await db();
  if (!c) return () => {};
  return c.store.onSnapshot(ref(c, code), (s) => cb(s.exists() ? s.data() : null), (e) => { console.warn('watchRoom', e); cb(null); });
}

/** 방 고치기(실패해도 게임은 계속) */
export async function patchRoom(code, patch) {
  const c = await db();
  if (!c) return false;
  try { await c.store.updateDoc(ref(c, code), patch); return true; } catch (e) { console.warn('patchRoom', e); return false; }
}
