// 제목 화면의 🔑 로그인 버튼과 "어느 기록을 쓸까요" 창
import { button, panel, style, modal, hideTip } from './ui.js';
import { warmup, loadConfig, signIn, signInEmail, signUpEmail, resetPassword, signOutNow, deleteAccountNow, watchUser, resume, readCloud, uploadNow, startSync, syncedUser, shortName, currentUser, lastUpload, authErrorKo, ID_LOGIN, isIdAccount } from '../net/account.js';
import { isNativeApp } from '../logic/nativeApp.js';
import { inPlayground } from '../logic/playTurn.js';
import { nativeGoogleAvailable } from '../native/googleSignIn.js';
import { newerOf, pickSource, readBeforeDeadline } from '../logic/cloud.js';
import { buildData } from '../logic/data.js';
import { savedRegroup } from '../logic/runSave.js';
import { defaultSave, hasSaveData, keepSyncBackup, loadSave, replaceSaveRaw, listBackups, restoreBackup, saveHealth, writeSave, saveProgress as curProgress } from '../logic/meta.js';
import { carryBought } from '../logic/playPacks.js';
import { openLoginOverlay, closeLoginOverlay } from './loginOverlay.js';

// 스토어 앱 안에서 '구글로 들어가기'를 보여 줄지(설정이 켜져 있고, 어린이 포함 앱이면 나이 확인을 지난 뒤에만). 웹에서는 늘 보임
let nativeGoogle = false;
if (isNativeApp()) nativeGoogleAvailable().then((v) => { nativeGoogle = v; }).catch(() => {});

const AUTO_KEY = 'chimera-autoRecent';
const OWNER_KEY = 'chimera-save-owner';
export const autoRecent = () => { try { return localStorage.getItem(AUTO_KEY)!=='0'; } catch { return true; } };
export const setAutoRecent = on => { try { localStorage.setItem(AUTO_KEY,on?'1':'0'); } catch { /* optional */ } };
/** 다음에 제목 화면이 열릴 때 보여 줄 알림 */
export const queueToast = msg => { pendingToast=msg; };
let pendingToast=null, pendingChoice=null, skipInitialRetry=false;

// Start the server read during the loading animation, before any title-screen
// migrations or interactions can give an older device save today's timestamp.
export const readStartupAccount = () => readBeforeDeadline(async()=>{
  const u=await resume();
  return u ? readCloud(u.uid) : null;
});

function compare(registry,record) {
  const local=registry.get('save');
  let owner;
  try { owner=registry.get('storage')?.getItem(OWNER_KEY); } catch { /* storage disabled */ }
  const differentOwner=owner && owner!==record.uid && hasSaveData(local);
  const act=differentOwner?'ask':pickSource(local,record.cloud,autoRecent());
  return {...record,act,local:curProgress(local),remote:curProgress(record.cloud),differentOwner};
}

function selectRecord(registry,r,act) {
  if (r.uid!==currentUser()?.uid) return false;
  if (act==='download' && r.cloud?.runSave && !savedRegroup(r.cloud,buildData(registry.get('raw')))) return false;
  const storage=registry.get('storage'), local=registry.get('save');
  // The other version is recoverable even if the two have identical star counts.
  const other=act==='download'?local:r.cloud;
  if (act!=='same' && other && !keepSyncBackup(storage,other)) return false;
  // 돈으로 산 재화는 어느 기록을 골라도 남는다. 이 기기 기록이 다른 계정 것이면 이 계정으로 옮기지 않는다.
  let moved=0;
  if (act==='download') {
    const next=r.cloud??defaultSave();
    if (!r.differentOwner) moved=carryBought(next,local);
    if (!replaceSaveRaw(storage,JSON.stringify(next))) return false;
    registry.set('save',loadSave(storage));
  } else if (act==='upload' && carryBought(local,r.cloud) && !writeSave(storage,local,{preserveTime:true})) return false;
  try { storage.setItem(OWNER_KEY,r.uid); } catch { /* optional */ }
  startSync(r);
  if (moved || (act==='upload' && hasSaveData(local))) uploadNow(registry.get('save')).catch(()=>{});
  return true;
}

const offlineNote='계정 기록을 확인하지 못해 이 기기의 기록을 열었어요.';
const storageNote='저장 기록을 안전하게 불러올 수 없어 기기 기록을 유지했어요.';
export function applyStartupAccount(registry,record) {
  if (!record) return true;
  if (record.offline || currentUser()?.uid!==record.uid) {
    skipInitialRetry=true;
    pendingToast=offlineNote;
    return true;
  }
  const r=compare(registry,record);
  if (r.act==='ask') { pendingChoice=r; return false; }
  if (!selectRecord(registry,r,r.act)) {
    skipInitialRetry=true;
    pendingToast=storageNote;
    return false;
  }
  if (r.act==='download') pendingToast='최근 계정 기록을 불러왔어요.';
  return true;
}

const fmt = (p) => `⭐ ${p.stars}  ·  깬 판 ${p.cleared}  ·  에센스 ${p.essence}`;
export const when = (at) => { if (!at) return '날짜 모름'; const d = new Date(at); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

export function accountButton(scene, x, y) {
  const guest = globalThis.bichumGuestAccount;
  if (inPlayground() && !guest) {
    scene.choosingSave = false;
    const tip = '스테이지와 동물 도감이 비춤넷에서 선택한 아이의 우주에 자동 저장돼요.';
    return button(scene, x, y, 164, 42, '✓ 비춤넷 연결됨', globalThis.bichumRecords ?? (() => toast(scene, tip)), { size: 16, variant: 'secondary', tip: globalThis.bichumRecords ? '예전 키메라 기록 가져오기' : tip });
  }
  const b = button(scene, x, y, 164, 42, '🔑 로그인', () => onTap(), { size: 16, variant: 'secondary', tip: '들어가면 다른 기기에서도 이어서 해요' });
  let alive = true;
  scene.choosingSave=false;
  if (pendingToast) { const m = pendingToast; pendingToast = null; scene.time.delayedCall(400, () => toast(scene, m)); }
  b.setVisible(!!guest);
  loadConfig().then((c) => { if (c && alive) { b.setVisible(true); warmup(); } });   // 쉬는 틈에 로그인 코드 미리 받기
  let reading=false;
  const check = async u => {
    if (!alive || !u || syncedUser()===u.uid || reading || scene.choosingSave) return;
    reading=true;
    if (guest) {
      // Do not compare a family tablet's guest save with a private account
      // or let the timestamp picker overwrite an older personal record.
      scene.input.enabled = false;
      scene.choosingSave = true;
      const record = await readBeforeDeadline(() => readCloud(u.uid));
      if (!alive) return;
      reading = scene.choosingSave = false;
      scene.input.enabled = true;
      if (u.uid !== currentUser()?.uid) return;
      if (record.offline || (record.cloud?.runSave && !savedRegroup(record.cloud, buildData(scene.registry.get('raw'))))) {
        await signOutNow();
        if (alive) toast(scene, '키메라 계정 기록을 열지 못했어요. 다시 로그인해 주세요.');
        return;
      }
      if (!guest.separate()) return;
      const storage = scene.registry.get('storage');
      replaceSaveRaw(storage, JSON.stringify(record.cloud ?? defaultSave()));
      scene.registry.set('save', loadSave(storage));
      startSync(record);
      pendingToast = '키메라 계정에 따로 저장해요. 비춤넷 기록은 그대로예요.';
      scene.scene.restart();
      return;
    }
    const local=scene.registry.get('save'), at=local.savedAt;
    const result=await readBeforeDeadline(()=>readCloud(u.uid));
    reading=false;
    if (!alive || !scene.scene.isActive() || u.uid!==currentUser()?.uid ||
        scene.registry.get('save')!==local || local.savedAt!==at) return;
    if (result.offline) return toast(scene,offlineNote);
    const r=compare(scene.registry,result);
    if (r.act==='ask') return ask(scene,r);
    applySelection(scene,r,r.act);
  };
  const online=()=>check(currentUser());
  const off = watchUser(u=>{
    if (!alive) return;
    if (!u && guest?.separateActive) return location.reload();
    b.set(u ? `👤 ${shortName(u)}` : '🔑 로그인');
    if (u) closeLoginOverlay();
    if (skipInitialRetry) { skipInitialRetry=false; return; }
    if (pendingChoice && pendingChoice.uid===u?.uid) {
      const r=pendingChoice;
      pendingChoice=null;
      return ask(scene,r);
    }
    check(u);
  });
  window.addEventListener('online',online);
  scene.events.once('shutdown', () => { alive=false; off(); window.removeEventListener('online',online); closeLoginOverlay(); });

  async function onTap() {
    const u = currentUser();
    if (u) return showMine(scene, u);
    scene.input.keyboard.enabled = false;
    hideTip(scene);
    warmup(true);   // 창을 여는 동안 준비
    openLoginOverlay({
      onBichum: guest?.login,
      onGoogle: async () => {
        const r = await signIn();
        if (!r.ok && r.why === 'error') return { ...r, msg: authErrorKo(r.code) };
        return r;
      },
      onEmail: (email, password) => signInEmail(email, password),
      onSignUp: (email, password, nick) => signUpEmail(email, password, nick),
      onReset: (email) => resetPassword(email),
      onClose: () => { if (scene.input?.keyboard) scene.input.keyboard.enabled = true; },
      idLogin: ID_LOGIN,   // 테스트 단계에서만 아이디로도 들어감(account.js ID_LOGIN)
      google: !isNativeApp() || nativeGoogle,   // 스토어 앱에서는 앱용 구글 로그인이 켜져 있을 때만(아니면 이메일·아이디 로그인만)
    });
  }
  return b;
}

function applySelection(scene,r,act) {
  if (!selectRecord(scene.registry,r,act)) return toast(scene,storageNote);
  if (act==='download') {
    pendingToast='최근 계정 기록을 불러왔어요.';
    scene.scene.restart();
  }
}

function toast(scene, msg) {
  const t = scene.add.text(640, 676, msg, style(15, '#0d1222', { backgroundColor: '#ffe066', padding: { x: 12, y: 6 } })).setOrigin(0.5).setDepth(4500);
  scene.tweens.add({ targets: t, alpha: 0, delay: 3200, duration: 600, onComplete: () => t.destroy() });
}

export function ask(scene, r) {
  scene.choosingSave=true;
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.65).setInteractive().setDepth(4000));
  objs.push(panel(scene, 230, 110, 820, 500, { depth: 4001 }));
  objs.push(scene.add.text(640, 150, '어느 기록으로 이어할까요?', style(26, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 188, r.differentOwner ? '다른 계정의 기기 기록이 있어요. 이 계정에서 쓸 기록을 골라 주세요.' : '선택한 기록으로 동기화해요. 이전 기록은 기록 되살리기에 남겨요.', style(15, '#ffb0a0')).setOrigin(0.5).setDepth(4002));
  const done = () => { scene.choosingSave=false; objs.forEach((o) => o.destroy()); btns.forEach((o) => o.destroy()); };
  const newer = r.differentOwner ? null : newerOf(r);
  const card = (cx, id, head, p, label, fill, go) => {
    const hot = newer === id;
    objs.push(panel(scene, cx - 180, 218, 360, 250, { depth: 4002, stroke: hot ? 0xffe066 : 0x8fd3ff }));
    objs.push(scene.add.text(cx, 248, head, style(22, '#ffffff')).setOrigin(0.5).setDepth(4003));
    objs.push(scene.add.text(cx, 290, '마지막 저장', style(13, '#aabbcc')).setOrigin(0.5).setDepth(4003));
    objs.push(scene.add.text(cx, 316, when(p.at), style(20, hot ? '#ffe066' : '#ffffff')).setOrigin(0.5).setDepth(4003));
    if (hot) objs.push(scene.add.text(cx + 168, 226, '🕒 더 최근', style(13, '#0d1222', { backgroundColor: '#ffe066', padding: { x: 6, y: 2 } })).setOrigin(1, 0).setDepth(4004));
    objs.push(scene.add.text(cx, 356, fmt(p), style(16, '#ffd84d')).setOrigin(0.5).setDepth(4003));
    return button(scene, cx, 420, 240, 50, label, () => { done(); go(); }, { depth: 4004, size: 18, fill });
  };
  let remember = false;   // 다시 묻지 않기(고른 쪽이 '더 최근'일 때만 기억)
  const keep = (id) => { if (remember && newer && id === newer) setAutoRecent(true); };
  const btns = [
    card(440, 'local', '📱 이 기기', r.local, '이 기기 기록으로', 0x1d4a6a, () => { keep('local'); applySelection(scene,r,'upload'); }),
    card(840, 'remote', '☁️ 계정', r.remote, '계정 기록으로', 0x2a5a2a, () => { keep('remote'); applySelection(scene,r,'download'); }),
  ];
  if (newer) {
    // 🕒 최근 플레이로 이어하기: 마지막 저장이 더 최근인 쪽을 바로 고름
    btns.push(button(scene, 520, 512, 340, 46, '🕒 최근 플레이로 이어하기', () => { done(); if (remember) setAutoRecent(true); applySelection(scene,r,newer==='remote'?'download':'upload'); }, { depth: 4004, size: 18, fill: 0x6a5a1d, stroke: 0xffe066 }));
    const box = scene.add.text(720, 512, '☐ 다시 묻지 않기', style(16, '#ffe2b8')).setOrigin(0, 0.5).setDepth(4004).setInteractive({ useHandCursor: true });
    box.on('pointerdown', () => { remember = !remember; box.setText(`${remember ? '☑' : '☐'} 다시 묻지 않기`); });
    objs.push(box, scene.add.text(720, 534, '다음부터 더 최근 기록으로 바로 이어해요', style(12, '#aabbcc')).setOrigin(0, 0.5).setDepth(4004));
  }
  // 계정과 잇지 않고 지금처럼 기기에만 저장: 두 기록 모두 그대로 둠
  btns.push(button(scene, 640, 572, 420, 40, '📱 기기에만 저장할래요 (로그인 안 함)', async () => { done(); await signOutNow(); }, { depth: 4004, size: 15, fill: 0x3a3f4a }));
}

export function showMine(scene, u) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.55).setInteractive().setDepth(4000));
  objs.push(panel(scene, 340, 220, 600, 340, { depth: 4001 }));
  objs.push(scene.add.text(640, 262, `👤 ${u.displayName ?? shortName(u)}`, style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 300, isIdAccount(u.email) ? `아이디 ${u.email.split('@')[0]} (테스트용)` : u.email ?? '', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 334, syncedUser()===u.uid?'☁️ 진행 기록이 계정에 저장돼요':'기기 기록으로 플레이 중이에요. 연결 후 다시 확인해 주세요.', style(17, '#b8f0a0')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 364, `📱 기기 저장 ${when(scene.registry.get('save')?.savedAt)}${lastUpload() ? `  ·  ☁️ 계정 저장 ${when(lastUpload())}` : ''}`, style(13, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
  const auto = scene.add.text(640, 396, '', style(14, '#ffe2b8')).setOrigin(0.5).setDepth(4002).setInteractive({ useHandCursor: true });
  const paint = () => auto.setText(autoRecent() ? '☑ 기록이 둘이면 최근 플레이로 바로 이어하기 (누르면 다시 물어요)' : '☐ 기록이 둘이면 최근 플레이로 바로 이어하기');
  paint(); auto.on('pointerdown', () => { setAutoRecent(!autoRecent()); paint(); });
  objs.push(auto);
  const bs = [
    button(scene, 540, 446, 170, 46, '로그아웃', async () => { close(); await uploadNow(scene.registry.get('save')).catch(() => {}); await signOutNow(); }, { depth: 4003, size: 17, fill: 0x5c1f1f }),
    button(scene, 740, 446, 170, 46, '닫기', close, { depth: 4003, size: 17 }),
    // 2026-12-13 앱 안에서 계정 지우기(스토어 심사 요건)
    button(scene, 640, 514, 220, 38, '🗑 계정 삭제', () => { close(); showDelete(scene, u); }, { depth: 4003, size: 14, fill: 0x3a3f4a }),
  ];
}

/** 계정 삭제 확인 창: 무엇이 지워지는지 알려 주고, 「지울게요」를 눌러야 지움 */
export function showDelete(scene, u) {
  const objs = [], bs = [];
  const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.7).setInteractive().setDepth(4000));
  objs.push(panel(scene, 320, 170, 640, 390, { depth: 4001 }));
  objs.push(scene.add.text(640, 210, '🗑 계정을 지울까요?', style(26, '#ff9a8a')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 248, `👤 ${u.displayName ?? shortName(u)}`, style(16, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  const lines = ['지우면 되돌릴 수 없어요.', '', '• 로그인 계정(이메일·이름)', '• 계정에 저장된 진행 기록', '• 서버 등수 기록(별명·덱·승패)', '', '이 기기에 저장된 기록은 그대로 남아요.'];
  objs.push(scene.add.text(640, 350, lines.join('\n'), { ...style(17, '#e8e2d2'), align: 'center', lineSpacing: 5 }).setOrigin(0.5).setDepth(4002));
  const msg = scene.add.text(640, 452, '', style(15, '#ffd84d')).setOrigin(0.5).setDepth(4002);
  objs.push(msg);
  let busy = false;
  bs.push(
    button(scene, 520, 506, 200, 48, '지울게요', async () => {
      if (busy) return;
      busy = true; msg.setText('지우는 중…');
      const r = await deleteAccountNow();
      busy = false;
      if (!msg.active) return;
      if (r.ok) { close(); modal(scene, '🗑 계정을 지웠어요', [['계정과 계정에 저장된 기록, 등수 기록을 지웠어요.'], ['이 기기의 기록으로 계속 놀 수 있어요.']]); return; }
      if (r.why === 'relogin') {
        // 로그인한 지 오래됐으면 아무것도 지우지 않음 → 로그아웃해 두고 다시 로그인하게 안내
        await signOutNow();
        msg.setText('안전을 위해 다시 로그인한 뒤, 바로 계정 삭제를 눌러 주세요');
        return;
      }
      msg.setText(r.msg ?? '계정을 지우지 못했어요. 잠시 뒤 다시 해 주세요');
    }, { depth: 4003, size: 18, fill: 0x8a1f1f }),
    button(scene, 760, 506, 200, 48, '그만둘게요', close, { depth: 4003, size: 18 }),
  );
}


/**
 * 💾 기록 되살리기(제목 화면): 남겨 둔 기록(날마다 하나 · 진행이 줄기 직전) 가운데 지금보다 더 진행한 것이 있을 때만 버튼이 보임.
 * 기록이 사라졌거나 초기화를 잘못 눌렀을 때 되돌림.
 */
export function restoreButton(scene, x, y) {
  const storage = scene.registry.get('storage'), cur = scene.registry.get('save');
  const now = curProgress(cur);
  const list = listBackups(storage).filter((b) => (b.key==='sync' && b.at!==now.at) || b.stars > now.stars || (b.stars === now.stars && b.cleared > now.cleared)).slice(0, 3);
  if (saveHealth.restored) { const r = saveHealth.restored; saveHealth.restored = null; modal(scene, '💾 기록을 되살렸어요', [['저장된 기록을 읽지 못해서, 남겨 둔 기록으로 열었어요.'], [`${r.day} 기록 · ⭐ ${r.stars}`, '#ffd84d']]); }
  if (!list.length) return null;
  return button(scene, x, y, 164, 42, '💾 기록 되살리기', () => {
    const objs = [];
    objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setInteractive().setDepth(4000));
    objs.push(panel(scene, 340, 150, 600, 150 + list.length * 74, { depth: 4001 }));
    objs.push(scene.add.text(640, 186, '💾 남겨 둔 기록', style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
    objs.push(scene.add.text(640, 218, '고르면 그 기록으로 돌아가요 (지금 기록도 남겨 둬요)', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
    const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
    const bs = list.map((b, i) => button(scene, 640, 272 + i * 74, 520, 58, `${b.at ? when(b.at) : b.day}   ⭐ ${b.stars} · 깬 판 ${b.cleared} · 에센스 ${b.essence}`, () => {
      close();
      if (restoreBackup(storage, b.key)) {
        const restored=loadSave(storage);
        carryBought(restored,cur);
        scene.registry.set('save',restored);
        writeSave(storage,restored);
        scene.scene.restart();
      }
    }, { depth: 4003, size: 16, fill: 0x1d4a6a }));
    bs.push(button(scene, 640, 272 + list.length * 74, 160, 44, '닫기', close, { depth: 4003, size: 16 }));
  }, { size: 16, variant: 'secondary', tip: '사라졌거나 잘못 지운 기록을 되돌려요' });
}
