// A read-only session on the original game's authorised web origin. No game
// boot, writes, persistent login or automatic selection of a previous user.
import { initializeApp } from 'firebase/app';
import { initializeAuth, browserPopupRedirectResolver, inMemoryPersistence, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { authErrorKo, loadConfig, loginEmail } from './net/account.js';
import { sourceKey, transferable } from './logic/transfer.js';

const origin = 'https://bichum.net';
const form = document.querySelector('form');
const note = form.querySelector('p');
const channel = crypto.randomUUID();
const send = (action, info = {}) => parent.postMessage({ type:'chimera:transfer', action, channel, ...info }, origin);
let auth, db, preview, busy = false, connected = false;
function status(text, error = false) {
  note.textContent = text;
  note.classList.toggle('error', error);
}
function lock(on) {
  busy = on;
  for (const input of form.elements) input.disabled = on;
}
async function read(method) {
  if (!connected || busy || preview) return;
  lock(true);
  status('키메라에 저장된 기록을 확인하고 있어요.');
  try {
    let credential;
    if (method === 'google') {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt:'select_account' });
      credential = await signInWithPopup(auth, provider);
    } else {
      const email = loginEmail(form.elements.account.value);
      if (!email) throw Error('id');
      credential = await signInWithEmailAndPassword(auth, email, form.elements.pass.value);
    }
    const uid = credential.user.uid;
    const ref = doc(db, 'saves', uid);
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) throw Error('empty');
    const original = snap.data().save;
    const stages = JSON.parse(original)?.runSave ? await fetch('./data/stages.json').then(r => r.json()) : [];
    const { raw, stats } = transferable(original, stages);
    const source = await sourceKey(uid);
    preview = { original, raw, ref, source };
    status('기록을 찾았어요. 비춤넷에서 아이를 확인해 주세요.');
    send('preview', { method, source, stats });
  } catch (error) {
    if (auth.currentUser) await signOut(auth).catch(() => {});
    const message = {
      empty: '저장된 진행 기록이 없어요. 기존 키메라에서 계정 저장을 확인해 주세요.',
      id: '키메라 아이디나 이메일을 확인해 주세요.',
      'auth/popup-closed-by-user': 'Google 로그인을 취소했어요.',
      'auth/cancelled-popup-request': '로그인을 취소했어요.',
    }[error.message] || authErrorKo(error.code, '기록을 확인하지 못했어요. 원본은 그대로예요. 다시 시도해 주세요.');
    status(message, true);
    lock(false);
  } finally {
    form.elements.pass.value = '';
  }
}
async function copy() {
  const item = preview;
  if (!item) return;
  preview = null;
  try {
    const fresh = await getDocFromServer(item.ref);
    if (!fresh.exists() || fresh.data().save !== item.original) return send('changed');
    send('record', { source:item.source, raw:item.raw });
  } catch { send('unavailable'); }
  finally { await signOut(auth).catch(() => {}); }
}
form.addEventListener('submit', event => { event.preventDefault(); void read('id'); });
form.querySelector('#google').onclick = () => read('google');
window.addEventListener('message', event => {
  const d = event.data;
  if (event.origin !== origin || event.source !== parent || parent !== top ||
      d?.type !== 'chimera:transfer' || d.channel !== channel) return;
  if (d.action === 'hello' && auth && !connected) {
    connected = true;
    lock(false);
    status('로그인 정보는 키메라에서만 확인해요.');
  } else if (d.action === 'copy' && connected) void copy();
});
async function init() {
  lock(true);
  if (window === top || parent !== top) return status('비춤넷 놀이터의 키메라에서 열어 주세요.');
  const config = await loadConfig();
  if (!config) throw Error('no config');
  const app = initializeApp(config, 'chimera-transfer');
  auth = initializeAuth(app, { persistence:inMemoryPersistence, popupRedirectResolver:browserPopupRedirectResolver });
  db = getFirestore(app);
  send('ready');
}
init().catch(() => { status('키메라에 연결하지 못했어요.', true); send('unavailable'); });
