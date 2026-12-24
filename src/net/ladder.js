// 서버 등수(2026-12-09 "내 덱을 등록하고 다른 덱을 선택해서 도전… 승률로 등수, 등록된 덱에는 하루에 한 번만 도전"):
// duelLadder/<uid> = { name, deck(덱 코드), w, l, at, fight } · duelFights/<날짜>_<도전자>_<상대> = { by, target, day, result }
// 도전을 시작할 때 그날 그 상대 대결 문서를 만들고(이미 있으면 오늘은 끝), 끝나면 결과 + 두 덱 승패를 한 번에 적음(firestore.rules가 +1만 허용).
// 등록된 덱은 컴퓨터가 대신 싸워 줌(알아서 도전을 받음).
import { liveDb } from './account.js';

// 2026-12-25: 왼쪽(도전자)이 거의 늘 이기던 것을 고치면서 등수를 새로 시작. 예전 기록(duelLadder)은 지우지 않고 안 씀
const LADDER = 'duelLadder2';

let ctx = null;
const db = async () => (ctx ??= await liveDb().catch((e) => { console.warn('ladder db', e); return null; }));
export const ladderUid = () => ctx?.uid ?? null;
/** 한국 날짜 번호(규칙의 today()와 같은 셈) */
export const dayNo = (now = Date.now()) => Math.floor((now + 9 * 3600000) / 86400000);
export const fightId = (day, by, target) => `${day}_${by}_${target}`;

/** 등록된 덱 전부(최대 300) */
export async function listLadder() {
  const c = await db();
  if (!c) return { error: '인터넷 연결을 확인해 주세요' };
  try {
    const q = c.store.query(c.store.collection(c.db, LADDER), c.store.limit(300));
    const snap = await c.store.getDocs(q);
    return { me: c.uid, list: snap.docs.map((d) => ({ uid: d.id, ...d.data() })) };
  } catch (e) { console.warn('listLadder', e); return { error: '등수를 불러오지 못했어요' }; }
}

/** 내 덱 등록·바꾸기(승패는 그대로) */
export async function registerDeck(name, deck) {
  const c = await db();
  if (!c) return { error: '인터넷 연결을 확인해 주세요' };
  const ref = c.store.doc(c.db, LADDER, c.uid);
  try {
    const cur = await c.store.getDoc(ref);
    if (cur.exists()) await c.store.updateDoc(ref, { name, deck, at: Date.now() });
    else await c.store.setDoc(ref, { name, deck, w: 0, l: 0, at: Date.now(), fight: null });
    return { ok: true };
  } catch (e) { console.warn('registerDeck', e); return { error: '등록하지 못했어요' }; }
}

/** 내 등수 기록 지우기(계정 삭제·등수에서 빠지기). 기록이 없어도 ok */
export async function removeMyLadder() {
  const c = await db();
  if (!c) return { error: '인터넷 연결을 확인해 주세요' };
  try { await c.store.deleteDoc(c.store.doc(c.db, LADDER, c.uid)); return { ok: true }; }
  catch (e) { console.warn('removeMyLadder', e); return { error: '등수 기록을 지우지 못했어요' }; }
}

/** 오늘 이미 도전한 상대들(uid 목록) */
export async function triedToday(uids) {
  const c = await db();
  if (!c) return new Set();
  const d = dayNo(), out = new Set();
  await Promise.all(uids.map(async (u) => { try { const s = await c.store.getDoc(c.store.doc(c.db, 'duelFights', fightId(d, c.uid, u))); if (s.exists()) out.add(u); } catch { /* */ } }));
  return out;
}

/** 요즘(7일) 내 덱에 도전한 기록: [{ by, day, win }] — win = 내 덱이 이김. 새 것부터 */
export async function fightsOnMe(days = 7) {
  const c = await db();
  if (!c) return [];
  try {
    const d = dayNo(), q = c.store.query(c.store.collection(c.db, 'duelFights'), c.store.where('target', '==', c.uid), c.store.where('day', 'in', Array.from({ length: days }, (_, i) => d - i)), c.store.limit(100));
    const snap = await c.store.getDocs(q);
    return snap.docs.map((x) => x.data()).filter((x) => x.result).map((x) => ({ by: x.by, day: x.day, win: x.result === 'lose', at: x.at ?? 0 })).sort((a, b) => b.day - a.day || b.at - a.at);
  } catch (e) { console.warn('fightsOnMe', e); return []; }
}

/** 도전 시작: 오늘 이 상대 대결 문서를 만듦(하루 한 번). { id } 또는 { error } */
export async function startFight(target) {
  const c = await db();
  if (!c) return { error: '인터넷 연결을 확인해 주세요' };
  const day = dayNo(), id = fightId(day, c.uid, target);
  try {
    await c.store.setDoc(c.store.doc(c.db, 'duelFights', id), { by: c.uid, target, day, result: null, at: Date.now() });
    return { id };
  } catch (e) { console.warn('startFight', e); return { error: '오늘은 이 덱에 이미 도전했어요' }; }
}

/** 결과 적기: 대결 문서 + 내 덱 + 상대 덱 승패를 한 번에 */
export async function reportFight(id, target, win) {
  const c = await db();
  if (!c || !id) return false;
  try {
    const me = c.store.doc(c.db, LADDER, c.uid), op = c.store.doc(c.db, LADDER, target);
    const [ms, os] = await Promise.all([c.store.getDoc(me), c.store.getDoc(op)]);
    const b = c.store.writeBatch(c.db);
    b.update(c.store.doc(c.db, 'duelFights', id), { result: win ? 'win' : 'lose' });
    if (ms.exists()) { const m = ms.data(); b.update(me, win ? { w: m.w + 1, fight: id } : { l: m.l + 1, fight: id }); }
    if (os.exists()) { const o = os.data(); b.update(op, win ? { l: o.l + 1, fight: id } : { w: o.w + 1, fight: id }); }
    await b.commit();
    return true;
  } catch (e) { console.warn('reportFight', e); return false; }
}
