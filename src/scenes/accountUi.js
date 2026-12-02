// 제목 화면의 🔑 로그인 버튼(구글 · 네이버)과 "어느 기록을 쓸까요" 창
import { button, panel, style, modal } from './ui.js';
import { loadConfig, signIn, signOutNow, watchUser, resume, reconcile, uploadNow, startSync, shortName, currentUser, lastUpload, naverId, providerName } from '../net/account.js';
import { loadSave, replaceSaveRaw, listBackups, restoreBackup, saveHealth, saveProgress as curProgress } from '../logic/meta.js';

let settled = null;   // 이번 실행에서 기록 맞추기를 끝낸 계정(uid)

// 최근 플레이로 이어하기(2026-12-02 사용자 "최근 플레이 데이터도 이어하기 선택하게 해주고 다시 묻지 않기도"):
// '다시 묻지 않기'는 이 기기에만 기억(기록 자체가 바뀌어도 남게 기록 밖 localStorage). 계정 창에서 다시 켤 수 있음
const AUTO_KEY = 'chimera-autoRecent';
export const autoRecent = () => { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch { return false; } };
export const setAutoRecent = (on) => { try { on ? localStorage.setItem(AUTO_KEY, '1') : localStorage.removeItem(AUTO_KEY); } catch { /* 저장 못 해도 이번엔 그대로 */ } };
/** 두 기록 중 마지막 저장이 더 최근인 쪽: 'local' | 'remote' | null(같거나 모름) */
export const newerOf = (r) => (!r.local.at || !r.remote.at || r.local.at === r.remote.at ? null : r.local.at > r.remote.at ? 'local' : 'remote');

const fmt = (p) => `⭐ ${p.stars}  ·  깬 판 ${p.cleared}  ·  에센스 ${p.essence}`;
export const when = (at) => { if (!at) return '날짜 모름'; const d = new Date(at); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

export function accountButton(scene, x, y) {
  let naver = false;   // 네이버 로그인이 설정돼 있으면 '🔑 로그인' → 구글/네이버 고르기
  const idle = () => (naver ? '🔑 로그인' : '🔑 구글 로그인');
  const b = button(scene, x, y, 150, 32, idle(), () => onTap(), { size: 13, fill: 0x2a5a2a, stroke: 0xb8f0a0, tip: '로그인하면 다른 기기에서도 이어서 해요' });
  let alive = true;
  if (pendingToast) { const m = pendingToast; pendingToast = null; scene.time.delayedCall(400, () => toast(scene, m)); }
  b.setVisible(false);
  loadConfig().then((c) => { if (!c || !alive) return; naver = !!naverId(c); b.setVisible(true); if (!currentUser()) b.set(idle()); });
  const off = watchUser((u) => {
    if (!alive) return;
    b.set(u ? `👤 ${shortName(u)}` : idle());
    if (u && settled !== u.uid) settle(scene, u);
  });
  scene.events.once('shutdown', () => { alive = false; off(); });
  resume();

  async function go(kind) {
    b.set('🔑 여는 중…');
    const r = await signIn(kind);
    if (!alive) return;
    if (!r.ok && r.why !== 'redirect') {
      b.set(idle());
      if (r.why === 'error') modal(scene, '로그인하지 못했어요', [['잠시 뒤 다시 눌러 주세요.'], [`(${r.code ?? '알 수 없음'})`, '#8899aa']]);
    }
  }
  function onTap() {
    const u = currentUser();
    if (u) return showMine(scene, u);
    if (!naver) return go('google');
    chooser(scene, go);
  }
  return b;
}

/** 어느 아이디로 들어갈지 고르기(구글 · 네이버) */
function chooser(scene, go) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.55).setInteractive().setDepth(4000));
  objs.push(panel(scene, 390, 210, 500, 290, { depth: 4001 }));
  objs.push(scene.add.text(640, 250, '어느 아이디로 들어갈까요?', style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 282, '처음 고른 아이디에 기록이 저장돼요', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
  const bs = [
    button(scene, 640, 336, 340, 52, 'G  구글로 로그인', () => { close(); go('google'); }, { depth: 4003, size: 19, fill: 0x2a4a6a, stroke: 0xffffff }),
    button(scene, 640, 400, 340, 52, 'N  네이버로 로그인', () => { close(); go('naver'); }, { depth: 4003, size: 19, fill: 0x03c75a, stroke: 0xd8ffe6 }),
    button(scene, 640, 460, 140, 40, '닫기', close, { depth: 4003, size: 15 }),
  ];
}

async function settle(scene, u) {
  settled = u.uid;
  const storage = scene.registry.get('storage');
  let r;
  try { r = await reconcile(scene.registry.get('save')); } catch { settled = null; return; }
  if (r.act === 'download') return useCloud(scene, r.cloud, storage);
  if (r.act === 'ask') {
    const nw = newerOf(r);
    if (autoRecent() && nw) return pickRecent(scene, r, storage, nw, true);
    return ask(scene, r, storage);
  }
  startSync();
}

function useCloud(scene, cloud, storage) {
  replaceSaveRaw(storage, JSON.stringify(cloud));   // 기기 기록은 '기록 되살리기'에 남음
  const s = loadSave(storage);
  scene.registry.set('save', s);
  startSync();
  if (scene.scene.isActive()) scene.scene.restart();
}

/** 최근 플레이 쪽으로 이어하기. auto = '다시 묻지 않기'로 저절로 고른 때(잠깐 알림) */
function pickRecent(scene, r, storage, nw, auto) {
  const p = nw === 'local' ? r.local : r.remote;
  const note = () => { if (auto && scene.scene.isActive()) toast(scene, `🕒 최근 플레이(${nw === 'local' ? '이 기기' : acct()} · ${when(p.at)})로 이어했어요`); };
  if (nw === 'local') { uploadNow(scene.registry.get('save')).catch(() => {}); startSync(); note(); }
  else { if (auto) pendingToast = `🕒 최근 플레이(${acct()} · ${when(p.at)})로 이어했어요`; useCloud(scene, r.cloud, storage); }
}
const acct = () => `${providerName(currentUser())} 계정`;
let pendingToast = null;   // 계정 기록을 받으면 화면이 다시 열리므로, 알림은 다시 연 뒤에
function toast(scene, msg) {
  const t = scene.add.text(640, 676, msg + '  ·  🔑에서 바꿀 수 있어요', style(15, '#0d1222', { backgroundColor: '#ffe066', padding: { x: 12, y: 6 } })).setOrigin(0.5).setDepth(4500);
  scene.tweens.add({ targets: t, alpha: 0, delay: 3200, duration: 600, onComplete: () => t.destroy() });
}

export function ask(scene, r, storage) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.65).setInteractive().setDepth(4000));
  objs.push(panel(scene, 230, 110, 820, 500, { depth: 4001 }));
  objs.push(scene.add.text(640, 150, '어느 기록으로 이어할까요?', style(26, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 188, '고르지 않은 쪽은 덮어써요 (기기 기록은 💾 기록 되살리기에 남아요)', style(15, '#ffb0a0')).setOrigin(0.5).setDepth(4002));
  const done = () => { objs.forEach((o) => o.destroy()); btns.forEach((o) => o.destroy()); };
  const newer = newerOf(r);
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
    card(440, 'local', '📱 이 기기', r.local, '이 기기 기록으로', 0x1d4a6a, () => { keep('local'); uploadNow(scene.registry.get('save')).catch(() => {}); startSync(); }),
    card(840, 'remote', `☁️ ${acct()}`, r.remote, '계정 기록으로', 0x2a5a2a, () => { keep('remote'); useCloud(scene, r.cloud, storage); }),
  ];
  if (newer) {
    // 🕒 최근 플레이로 이어하기: 마지막 저장이 더 최근인 쪽을 바로 고름
    btns.push(button(scene, 520, 512, 340, 46, '🕒 최근 플레이로 이어하기', () => { done(); if (remember) setAutoRecent(true); pickRecent(scene, r, storage, newer, false); }, { depth: 4004, size: 18, fill: 0x6a5a1d, stroke: 0xffe066 }));
    const box = scene.add.text(720, 512, '☐ 다시 묻지 않기', style(16, '#ffe2b8')).setOrigin(0, 0.5).setDepth(4004).setInteractive({ useHandCursor: true });
    box.on('pointerdown', () => { remember = !remember; box.setText(`${remember ? '☑' : '☐'} 다시 묻지 않기`); });
    objs.push(box, scene.add.text(720, 534, '다음부터 더 최근 기록으로 바로 이어해요', style(12, '#aabbcc')).setOrigin(0, 0.5).setDepth(4004));
  }
  // 계정과 잇지 않고 지금처럼 기기에만 저장: 두 기록 모두 그대로 둠
  btns.push(button(scene, 640, 572, 420, 40, '📱 기기에만 저장할래요 (로그인 안 함)', async () => { done(); await signOutNow(); settled = null; }, { depth: 4004, size: 15, fill: 0x3a3f4a }));
}

export function showMine(scene, u) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.55).setInteractive().setDepth(4000));
  objs.push(panel(scene, 340, 220, 600, 290, { depth: 4001 }));
  objs.push(scene.add.text(640, 262, `👤 ${u.displayName || shortName(u)}`, style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 300, u.email ?? '', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 334, `☁️ 진행 기록이 ${providerName(u)} 계정에 저장돼요`, style(17, '#b8f0a0')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 364, `📱 기기 저장 ${when(scene.registry.get('save')?.savedAt)}${lastUpload() ? `  ·  ☁️ 계정 저장 ${when(lastUpload())}` : ''}`, style(13, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
  const auto = scene.add.text(640, 396, '', style(14, '#ffe2b8')).setOrigin(0.5).setDepth(4002).setInteractive({ useHandCursor: true });
  const paint = () => auto.setText(autoRecent() ? '☑ 기록이 둘이면 최근 플레이로 바로 이어하기 (누르면 다시 물어요)' : '☐ 기록이 둘이면 최근 플레이로 바로 이어하기');
  paint(); auto.on('pointerdown', () => { setAutoRecent(!autoRecent()); paint(); });
  objs.push(auto);
  const bs = [
    button(scene, 540, 446, 170, 46, '로그아웃', async () => { close(); await uploadNow(scene.registry.get('save')).catch(() => {}); await signOutNow(); settled = null; }, { depth: 4003, size: 17, fill: 0x5c1f1f }),
    button(scene, 740, 446, 170, 46, '닫기', close, { depth: 4003, size: 17 }),
  ];
}


/**
 * 💾 기록 되살리기(제목 화면): 남겨 둔 기록(날마다 하나 · 진행이 줄기 직전) 가운데 지금보다 더 진행한 것이 있을 때만 버튼이 보임.
 * 기록이 사라졌거나 초기화를 잘못 눌렀을 때 되돌림.
 */
export function restoreButton(scene, x, y) {
  const storage = scene.registry.get('storage'), cur = scene.registry.get('save');
  const now = curProgress(cur);
  const list = listBackups(storage).filter((b) => b.stars > now.stars || (b.stars === now.stars && b.cleared > now.cleared)).slice(0, 3);
  if (saveHealth.restored) { const r = saveHealth.restored; saveHealth.restored = null; modal(scene, '💾 기록을 되살렸어요', [['저장된 기록을 읽지 못해서, 남겨 둔 기록으로 열었어요.'], [`${r.day} 기록 · ⭐ ${r.stars}`, '#ffd84d']]); }
  if (!list.length) return null;
  return button(scene, x, y, 150, 32, '💾 기록 되살리기', () => {
    const objs = [];
    objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setInteractive().setDepth(4000));
    objs.push(panel(scene, 340, 150, 600, 150 + list.length * 74, { depth: 4001 }));
    objs.push(scene.add.text(640, 186, '💾 남겨 둔 기록', style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
    objs.push(scene.add.text(640, 218, '고르면 그 기록으로 돌아가요 (지금 기록도 남겨 둬요)', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
    const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
    const bs = list.map((b, i) => button(scene, 640, 272 + i * 74, 520, 58, `${b.at ? when(b.at) : b.day}   ⭐ ${b.stars} · 깬 판 ${b.cleared} · 에센스 ${b.essence}`, () => {
      close();
      if (restoreBackup(storage, b.key)) { scene.registry.set('save', loadSave(storage)); scene.scene.restart(); }
    }, { depth: 4003, size: 16, fill: 0x1d4a6a }));
    bs.push(button(scene, 640, 272 + list.length * 74, 160, 44, '닫기', close, { depth: 4003, size: 16 }));
  }, { size: 13, fill: 0x4a3a1d, stroke: 0xffd84d, tip: '사라졌거나 잘못 지운 기록을 되돌려요' });
}
