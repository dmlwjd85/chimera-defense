// 구글·이메일(테스트 단계엔 아이디도) 계정 로그인 + 계정 저장(Firebase Auth · Firestore).
// 설정값은 public/data/firebase.json(공개되어도 되는 웹 설정). 비어 있으면 로그인 기능이 꺼진 채로 둠.
// Firebase 코드는 로그인 버튼을 처음 누를 때만 불러옴(첫 화면을 무겁게 하지 않음).
import { setSaveListener } from '../logic/meta.js';
import { decodeCloud, progressOf } from '../logic/cloud.js';
import { isNativeApp } from '../logic/nativeApp.js';
import { inPlayground } from '../logic/playTurn.js';

const UPLOAD_DELAY = 8000;   // 저장이 몰릴 때 8초에 한 번만 올림
let cfgP = null, fb = null, user = null, timer = null, pending = null, uploadedAt = 0, sync = null;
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
  // 로그인에는 app·auth만 기다림. 계정 저장(firestore)은 필요할 때 따로(storeOf) — 첫 로그인이 9초 걸리던 것(2026-12-04)
  bootP ??= Promise.all([import('firebase/app'), import('firebase/auth')]).then(([{ initializeApp }, auth]) => {
    const app = inPlayground() ? initializeApp(cfg, 'bichum') : initializeApp(cfg);   // 놀이터: 이 기기에 남은 키메라 로그인을 읽지 않는 따로 된 자리(실시간 대결·등수의 익명 접속만 씀)
    // A guest's optional ID/Google session ends with this game frame. It
    // must not silently log in a sibling or replace the standalone session.
    const a = globalThis.bichumGuestAccount
      ? auth.initializeAuth(app, { persistence: auth.inMemoryPersistence, popupRedirectResolver: auth.browserPopupRedirectResolver })
      : auth.getAuth(app);
    fb = { auth, app, a, store: null, db: null };
    auth.onAuthStateChanged(fb.a, (u) => {
      const next = u && !u.isAnonymous ? u : null;
      if (user?.uid!==next?.uid) { stopSync(); uploadedAt=0; }
      user=next;
      if (user) rememberLogin();
      for (const w of watchers) w(user);
    });   // 실시간 대결용 익명 로그인은 '로그인'으로 치지 않음(계정 저장 안 함)
    // 리다이렉트 로그인으로 돌아왔을 때만 결과를 받음(평소엔 이 확인이 몇 초씩 걸려 기다리지 않음)
    let redir = false; try { redir = sessionStorage.getItem('chimera-redirect') === '1'; sessionStorage.removeItem('chimera-redirect'); } catch { /* */ }
    if (redir && !inPlayground()) fb.redirect = auth.getRedirectResult(fb.a).catch(() => null);
    return fb;
  });
  return bootP;
}
let bootP = null, storeP = null;
/** 계정 저장(firestore) 준비 — 처음 쓸 때 한 번 */
function storeOf() {
  storeP ??= import('firebase/firestore').then((store) => { fb.store = store; fb.db = store.getFirestore(fb.app); return fb; });
  return storeP;
}
/**
 * 미리 데우기: 로그인 단추가 보이면 쉬는 틈에 Firebase 코드를 받아 두고(설치 않음), 로그인 창을 열면 바로 준비.
 * 누른 뒤 기다리는 시간을 줄임.
 */
export function warmup(now = false) {
  const go = () => loadConfig().then((c) => { if (!c) return; boot().then(() => storeOf()).catch(() => {}); });
  if (now) return go();
  const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 1500));
  idle(go, { timeout: 4000 });
}

export const currentUser = () => user;

/** 실시간 대결(2026-12-09): Firestore와 내 uid. 로그인 안 했으면 익명으로 들어감(계정 저장과 상관없음). 못 하면 null */
export async function liveDb() {
  const f = await boot();
  if (!f) return null;
  await storeOf();
  if (!f.a.currentUser) await f.auth.signInAnonymously(f.a);
  return { store: f.store, db: f.db, uid: f.a.currentUser.uid };
}
export const shortName = (u) => (u?.displayName || u?.email || '').split(/[ @]/)[0].slice(0, 8);

/** 가입할 때 쓸 별명: 적은 값이 있으면 그대로, 없으면 이메일 @ 앞부분(12자) */
export function nickFrom(email, given) {
  const n = String(given ?? '').trim();
  if (n) return n.slice(0, 12);
  const fromMail = String(email ?? '').split('@')[0].trim();
  return (fromMail || '지구본지기').slice(0, 12);
}

/** Firebase Auth 오류 코드를 화면에 보여줄 한국어로 */
export const AUTH_ERR = {
  'auth/popup-blocked': '팝업을 허용하고 다시 눌러 주세요',
  'auth/invalid-email': '이메일 주소를 다시 확인해 주세요',
  'auth/invalid-id': '아이디는 영어 소문자·숫자로 3~20자예요',
  'auth/id-no-reset': '아이디 계정은 비밀번호 찾기가 안 돼요. 선생님께 말해 주세요',
  'auth/invalid-credential': '아이디(이메일) 또는 비밀번호가 맞지 않아요',
  'auth/invalid-login-credentials': '아이디(이메일) 또는 비밀번호가 맞지 않아요',
  'auth/wrong-password': '비밀번호가 맞지 않아요',
  'auth/user-not-found': '이 아이디(이메일)로 만든 계정이 없어요',
  'auth/email-already-in-use': '이미 있는 아이디(이메일)예요',
  'auth/weak-password': '비밀번호는 6자 이상이어야 해요',
  'auth/too-many-requests': '잠시 뒤에 다시 시도해 주세요',
  'auth/missing-password': '비밀번호를 입력해 주세요',
  'auth/missing-email': '아이디나 이메일을 입력해 주세요',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요',
  'auth/user-disabled': '이 계정은 사용할 수 없어요',
  'auth/operation-not-allowed': '지금은 이 방법으로 들어갈 수 없어요',
  'auth/unauthorized-domain': '이 주소에서는 로그인을 열 수 없어요',
};
export function authErrorKo(code, fallback = '로그인하지 못했어요. 잠시 뒤 다시 해 주세요') {
  return (code && AUTH_ERR[code]) || fallback;
}

function rememberLogin() { try { localStorage.setItem('chimera-login', '1'); } catch { /* */ } }
function fail(e, fallback) { return { ok: false, why: 'error', code: e?.code, msg: authErrorKo(e?.code, fallback) }; }
function looksLikeEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }

/** 아이디·비밀번호 로그인(2026-12-03, 테스트 단계에서만). 출시 전에 false로 바꾸면 이메일만 받음.
 *  아이디는 실제 메일이 아니라 <아이디>@id.chimera.test 로 Firebase 이메일 계정을 만듦(.test는 실제로 없는 주소). */
export const ID_LOGIN = true;
export const ID_DOMAIN = 'id.chimera.test';
const ID_RE = /^[a-z0-9][a-z0-9._-]{2,19}$/;
/** 적은 값 → 로그인에 쓸 이메일. @가 있으면 이메일 그대로, 없으면 아이디로 봄. 못 쓰면 null */
export function loginEmail(input) {
  const s = String(input ?? '').trim();
  if (s.includes('@')) return looksLikeEmail(s) ? s : null;
  const id = s.toLowerCase();
  return ID_LOGIN && ID_RE.test(id) ? `${id}@${ID_DOMAIN}` : null;
}
export const isIdAccount = (email) => String(email ?? '').toLowerCase().endsWith('@' + ID_DOMAIN);
function badId(raw) {
  const noAt = !String(raw ?? '').includes('@');
  return noAt && ID_LOGIN ? { ok: false, why: 'error', code: 'auth/invalid-id', msg: authErrorKo('auth/invalid-id') } : badMail();
}
function badMail() { return { ok: false, why: 'error', code: 'auth/invalid-email', msg: authErrorKo('auth/invalid-email') }; }

/** 로그인 상태가 바뀔 때마다 부름(장면이 닫히면 돌려받은 함수로 끔) */
export function watchUser(fn) { watchers.add(fn); fn(user); return () => watchers.delete(fn); }

/** 예전에 로그인한 적이 있으면 조용히 이어 붙임(버튼을 누르지 않아도) */
export async function resume() {
  if (inPlayground()) return null;
  let known=false;
  try { known=localStorage.getItem('chimera-login')==='1' || sessionStorage.getItem('chimera-redirect')==='1'; } catch { /* guest */ }
  if (!known) return null;
  const f=await boot();
  if (!f) throw new Error('Account unavailable');
  await f.redirect;
  await f.a.authStateReady();
  const u=f.a.currentUser;
  return u && !u.isAnonymous ? u : null;
}

/** 구글 로그인. 팝업이 막히면 페이지 이동 방식으로. 스토어 앱 안에서는 폰의 구글 계정으로(팝업이 막혀 있음) */
export async function signIn() {
  const f = await boot();
  if (!f) return { ok: false, why: 'noConfig' };
  if (isNativeApp()) {
    try {
      const { nativeGoogleIdToken } = await import('../native/googleSignIn.js');
      await f.auth.signInWithCredential(f.a, f.auth.GoogleAuthProvider.credential(await nativeGoogleIdToken()));
    } catch (e) {
      const code = String(e?.code ?? '');
      return { ok: false, why: /cancel/i.test(code + ' ' + (e?.message ?? '')) ? 'cancel' : 'error', code };
    }
    rememberLogin();
    return { ok: true };
  }
  const p = new f.auth.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try {
    await f.auth.signInWithPopup(f.a, p);
  } catch (e) {
    if (globalThis.bichumGuestAccount && e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request')
      return { ok: false, why: 'error', code: e?.code };
    if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') { try { sessionStorage.setItem('chimera-redirect', '1'); } catch { /* */ } await f.auth.signInWithRedirect(f.a, p); return { ok: false, why: 'redirect' }; }
    return { ok: false, why: e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request' ? 'cancel' : 'error', code: e?.code };
  }
  rememberLogin();
  return { ok: true };
}

/** 이메일·비밀번호로 들어가기 */
export async function signInEmail(email, password) {
  const raw = String(email ?? '').trim();
  if (!raw) return { ok: false, why: 'error', code: 'auth/missing-email', msg: authErrorKo('auth/missing-email') };
  const mail = loginEmail(raw);
  if (!mail) return badId(raw);
  if (!password) return { ok: false, why: 'error', code: 'auth/missing-password', msg: authErrorKo('auth/missing-password') };
  const f = await boot();
  if (!f) return { ok: false, why: 'noConfig' };
  try {
    await f.auth.signInWithEmailAndPassword(f.a, mail, password);
  } catch (e) { return fail(e); }
  rememberLogin();
  return { ok: true };
}

/** 이메일·비밀번호로 계정 만들기. 별명이 비면 이메일 앞부분을 씀 */
export async function signUpEmail(email, password, nick) {
  const raw = String(email ?? '').trim();
  if (!raw) return { ok: false, why: 'error', code: 'auth/missing-email', msg: authErrorKo('auth/missing-email') };
  const mail = loginEmail(raw);
  if (!mail) return badId(raw);
  if (!password) return { ok: false, why: 'error', code: 'auth/missing-password', msg: authErrorKo('auth/missing-password') };
  if (String(password).length < 6) return { ok: false, why: 'error', code: 'auth/weak-password', msg: authErrorKo('auth/weak-password') };
  const f = await boot();
  if (!f) return { ok: false, why: 'noConfig' };
  const name = nickFrom(mail, nick);
  try {
    await f.auth.createUserWithEmailAndPassword(f.a, mail, password);
    try { await f.auth.updateProfile(f.a.currentUser, { displayName: name }); } catch { /* 별명은 못 붙여도 로그인은 됨 */ }
    user = f.a.currentUser;
    for (const w of watchers) w(user);
  } catch (e) { return fail(e); }
  rememberLogin();
  return { ok: true };
}

/** 비밀번호 바꾸는 메일을 보냄 */
export async function resetPassword(email) {
  const mail = String(email ?? '').trim();
  if (!mail) return { ok: false, why: 'error', code: 'auth/missing-email', msg: authErrorKo('auth/missing-email') };
  if (!mail.includes('@') && ID_LOGIN) return { ok: false, why: 'error', code: 'auth/id-no-reset', msg: authErrorKo('auth/id-no-reset') };
  if (!looksLikeEmail(mail)) return badMail();
  const f = await boot();
  if (!f) return { ok: false, why: 'noConfig' };
  try {
    await f.auth.sendPasswordResetEmail(f.a, mail);
  } catch (e) { return fail(e, '메일을 보내지 못했어요'); }
  return { ok: true };
}

/** 계정 삭제는 로그인한 지 얼마 안 됐을 때만 됨(Firebase 규칙). 이 시간이 지났으면 다시 로그인부터 */
export const RECENT_LOGIN_MS = 4 * 60 * 1000;
export function needsRelogin(u, now = Date.now()) {
  const at = Date.parse(u?.metadata?.lastSignInTime ?? '');
  return !Number.isFinite(at) || now - at > RECENT_LOGIN_MS;
}

/**
 * 지금 들어간 계정을 지움(2026-12-13 앱 안 계정 삭제 화면): 계정 저장 기록 + 서버 등수 기록 + 로그인 계정.
 * 로그인한 지 오래됐으면 아무것도 지우지 않고 { why: 'relogin' } → 다시 로그인한 뒤 지움(반쯤 지워진 계정이 안 남게).
 */
export async function deleteAccountNow() {
  if (!fb || !user) return { ok: false, why: 'noUser' };
  if (needsRelogin(fb.a.currentUser)) return { ok: false, why: 'relogin', msg: '안전을 위해 다시 로그인한 뒤에 지울 수 있어요' };
  stopSync();
  try { await storeOf(); await fb.store.deleteDoc(ref()); } catch { /* 기록이 없어도 계정은 지움 */ }
  for (const c of ['duelLadder', 'duelLadder2']) try { await fb.store.deleteDoc(fb.store.doc(fb.db, c, user.uid)); } catch { /* 등수에 없으면 넘어감 */ }
  try { await fb.auth.deleteUser(fb.a.currentUser); } catch (e) {
    if (e?.code === 'auth/requires-recent-login') return { ok: false, why: 'relogin', msg: '안전을 위해 다시 로그인한 뒤에 지울 수 있어요' };
    return fail(e, '계정을 지우지 못했어요');
  }
  try { localStorage.removeItem('chimera-login'); } catch { /* */ }
  return { ok: true };
}

export async function signOutNow() {
  stopSync();
  try { localStorage.removeItem('chimera-login'); } catch { /* */ }
  if (fb) await fb.auth.signOut(fb.a);
}

const ref = () => fb.store.doc(fb.db, 'saves', user.uid);

// Read only. A slow or disconnected client must never turn a cache miss
// into permission to overwrite a server record.
export async function readCloud(uid) {
  await storeOf();
  if (!uid || uid!==user?.uid) throw new Error('Account changed');
  const snap=await fb.store.getDocFromServer(ref());
  if (uid!==user?.uid) throw new Error('Account changed');
  if (!snap.exists()) return {uid,raw:null,cloud:null};
  const raw=snap.data().save;
  return {uid,raw,cloud:decodeCloud(raw)};
}

export const lastUpload = () => uploadedAt;
export const syncedUser = () => sync?.uid;

// Serialize writes for this account. If another device saved after the read,
// leave both copies intact and compare again on the next visit to the title.
export async function uploadNow(save) {
  const session=sync;
  if (!session || user?.uid!==session.uid || !save) return false;
  const p=progressOf(save), raw=JSON.stringify(save), doc=ref();
  const payload={ save:raw, at:p.at||Date.now(), stars:p.stars, cleared:p.cleared, name:shortName(user), v:1 };
  const write=async()=>{
    if (session!==sync || user?.uid!==session.uid) return false;
    if (raw===session.raw) return true;
    const wrote=await fb.store.runTransaction(fb.db,async tx=>{
      const prev=await tx.get(doc);
      if (session!==sync || user?.uid!==session.uid) return false;
      if ((prev.exists()?prev.data().save:null)!==session.raw) return false;
      tx.set(doc,payload);
      return true;
    });
    if (session!==sync) return false;
    if (!wrote) { stopSync(); return false; }
    session.raw=raw;
    session.progress=p;
    uploadedAt=Date.now();
    return true;
  };
  session.queue=session.queue.then(write,write);
  return session.queue;
}

export function startSync({uid,raw,cloud}) {
  stopSync();
  if (user?.uid!==uid || !uid) return;
  sync={uid,raw,progress:progressOf(cloud),queue:Promise.resolve()};
  let checkpoint=cloud?.runSave?.at;
  setSaveListener(s=>{
    if (user?.uid!==uid || sync?.uid!==uid) return;
    const p=progressOf(s);
    if (p.stars<sync.progress.stars || p.cleared<sync.progress.cleared) return;
    pending=s;
    // A checkpoint or its final result is likely to be followed by closing the game.
    if (checkpoint!==s.runSave?.at) {
      checkpoint=s.runSave?.at;
      return flush();
    }
    if (!timer) timer=setTimeout(flush,UPLOAD_DELAY);
  });
  addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',flushHidden);
}
export function stopSync() {
  setSaveListener(null);
  clearTimeout(timer);
  timer=null; pending=null; sync=null;
  removeEventListener('pagehide',flush);
  document.removeEventListener('visibilitychange',flushHidden);
}
function flushHidden() { if (document.hidden) flush(); }
function flush() {
  clearTimeout(timer);
  timer=null;
  const save=pending; pending=null;
  if (save && user) uploadNow(save).catch(()=>{});
}

// 브라우저 콘솔·시험에서 계정 지우기: window.__chimeraAccount.deleteAccountNow()
if (typeof window !== 'undefined') window.__chimeraAccount = { currentUser, shortName, signOutNow, deleteAccountNow };
