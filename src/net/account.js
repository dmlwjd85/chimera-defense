// 구글 계정 로그인 + 계정 저장(Firebase Auth · Firestore).
// 설정값은 public/data/firebase.json(공개되어도 되는 웹 설정). 비어 있으면 로그인 기능이 꺼진 채로 둠.
// Firebase 코드는 로그인 버튼을 처음 누를 때만 불러옴(첫 화면을 무겁게 하지 않음).
import { setSaveListener } from '../logic/meta.js';
import { pickSource, progressOf } from '../logic/cloud.js';

const UPLOAD_DELAY = 8000;   // 저장이 몰릴 때 8초에 한 번만 올림
let cfgP = null, fb = null, user = null, timer = null, pending = null, uploadedAt = 0, cloudProg = null;
const watchers = new Set();

/** 공개 웹 설정 읽기. apiKey·projectId가 없으면 null */
export function loadConfig() {
  cfgP ??= fetch('data/firebase.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((c) => (c?.apiKey && c?.projectId ? c : null));
  return cfgP;
}

async function boot() {
  if (fb) return fb;
  const cfg = await loadConfig();
  if (!cfg) return null;
  const [{ initializeApp }, auth, store] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(cfg);
  fb = { auth, store, a: auth.getAuth(app), db: store.getFirestore(app) };
  auth.onAuthStateChanged(fb.a, (u) => { user = u; for (const w of watchers) w(u); });
  try { await auth.getRedirectResult(fb.a); } catch { /* 리다이렉트로 돌아온 경우만 */ }
  return fb;
}

export const currentUser = () => user;
export const shortName = (u) => (u?.displayName || u?.email || '').split(/[ @]/)[0].slice(0, 8);

/** 로그인 상태가 바뀔 때마다 부름(장면이 닫히면 돌려받은 함수로 끔) */
export function watchUser(fn) { watchers.add(fn); fn(user); return () => watchers.delete(fn); }

/** 예전에 로그인한 적이 있으면 조용히 이어 붙임(버튼을 누르지 않아도) */
export async function resume() {
  try { if (localStorage.getItem('chimera-login') === '1') await boot(); } catch { /* */ }
}

/** 구글 로그인. 팝업이 막히면 페이지 이동 방식으로 */
export async function signIn() {
  const f = await boot();
  if (!f) return { ok: false, why: 'noConfig' };
  const p = new f.auth.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try {
    await f.auth.signInWithPopup(f.a, p);
  } catch (e) {
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') { await f.auth.signInWithRedirect(f.a, p); return { ok: false, why: 'redirect' }; }
    return { ok: false, why: e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request' ? 'cancel' : 'error', code: e?.code };
  }
  try { localStorage.setItem('chimera-login', '1'); } catch { /* */ }
  return { ok: true };
}

export async function signOutNow() {
  stopSync();
  try { localStorage.removeItem('chimera-login'); } catch { /* */ }
  if (fb) await fb.auth.signOut(fb.a);
}

const ref = () => fb.store.doc(fb.db, 'saves', user.uid);

export async function readCloud() {
  if (!fb || !user) return null;
  const snap = await fb.store.getDoc(ref());
  if (!snap.exists()) return null;
  try { return JSON.parse(snap.data().save); } catch { return null; }
}

export async function uploadNow(save) {
  if (!fb || !user || !save) return false;
  const p = progressOf(save);
  await fb.store.setDoc(ref(), { save: JSON.stringify(save), at: p.at || Date.now(), stars: p.stars, cleared: p.cleared, name: shortName(user), v: 1 });
  uploadedAt = Date.now(); cloudProg = p;
  return true;
}
/** 이번 실행에서 계정에 마지막으로 올린 시각(없으면 0) */
export const lastUpload = () => uploadedAt;

/** 로그인 직후: 기기·계정 기록을 비교해 할 일을 돌려줌 ('upload'면 이미 올림) */
export async function reconcile(local) {
  const cloud = await readCloud();
  cloudProg = cloud ? progressOf(cloud) : null;
  const act = pickSource(local, cloud);
  if (act === 'upload') await uploadNow(local);
  return { act, cloud, local: progressOf(local), remote: progressOf(cloud) };
}

/** 저장할 때마다 계정에도 올림(몰리면 한 번에) */
export function startSync() {
  setSaveListener((s) => {
    if (!user) return;
    // 별·깬 판이 계정 기록보다 줄어든 저장(초기화·기록 사라짐)은 올리지 않음 → 계정 기록이 남아 다음 로그인 때 고를 수 있음
    const p = progressOf(s);
    if (cloudProg && (p.stars < cloudProg.stars || p.cleared < cloudProg.cleared)) return;
    pending = s;
    if (timer) return;
    timer = setTimeout(() => { timer = null; const x = pending; pending = null; uploadNow(x).catch(() => {}); }, UPLOAD_DELAY);
  });
  addEventListener('pagehide', flush);
}
export function stopSync() { setSaveListener(null); if (timer) clearTimeout(timer); timer = null; pending = null; removeEventListener('pagehide', flush); }
function flush() { if (pending && user) { const x = pending; pending = null; uploadNow(x).catch(() => {}); } }
