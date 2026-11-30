// 제목 화면의 🔑 구글 로그인 버튼과 "어느 기록을 쓸까요" 창
import { button, panel, style, modal } from './ui.js';
import { loadConfig, signIn, signOutNow, watchUser, resume, reconcile, uploadNow, startSync, shortName, currentUser, lastUpload } from '../net/account.js';
import { loadSave, replaceSaveRaw, listBackups, restoreBackup, saveHealth, saveProgress as curProgress } from '../logic/meta.js';

let settled = null;   // 이번 실행에서 기록 맞추기를 끝낸 계정(uid)

const fmt = (p) => `⭐ ${p.stars}  ·  깬 판 ${p.cleared}  ·  에센스 ${p.essence}`;
export const when = (at) => { if (!at) return '날짜 모름'; const d = new Date(at); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

export function accountButton(scene, x, y) {
  const b = button(scene, x, y, 150, 32, '🔑 구글 로그인', () => onTap(), { size: 13, fill: 0x2a5a2a, stroke: 0xb8f0a0, tip: '구글 아이디로 들어가면 다른 기기에서도 이어서 해요' });
  let alive = true;
  b.setVisible(false);
  loadConfig().then((c) => { if (c && alive) b.setVisible(true); });
  const off = watchUser((u) => {
    if (!alive) return;
    b.set(u ? `👤 ${shortName(u)}` : '🔑 구글 로그인');
    if (u && settled !== u.uid) settle(scene, u);
  });
  scene.events.once('shutdown', () => { alive = false; off(); });
  resume();

  async function onTap() {
    const u = currentUser();
    if (u) return showMine(scene, u);
    b.set('🔑 여는 중…');
    const r = await signIn();
    if (!alive) return;
    if (!r.ok && r.why !== 'redirect') {
      b.set('🔑 구글 로그인');
      if (r.why === 'error') modal(scene, '로그인하지 못했어요', [['잠시 뒤 다시 눌러 주세요.'], [`(${r.code ?? '알 수 없음'})`, '#8899aa']]);
    }
  }
  return b;
}

async function settle(scene, u) {
  settled = u.uid;
  const storage = scene.registry.get('storage');
  let r;
  try { r = await reconcile(scene.registry.get('save')); } catch { settled = null; return; }
  if (r.act === 'download') return useCloud(scene, r.cloud, storage);
  if (r.act === 'ask') return ask(scene, r, storage);
  startSync();
}

function useCloud(scene, cloud, storage) {
  replaceSaveRaw(storage, JSON.stringify(cloud));   // 기기 기록은 '기록 되살리기'에 남음
  const s = loadSave(storage);
  scene.registry.set('save', s);
  startSync();
  if (scene.scene.isActive()) scene.scene.restart();
}

export function ask(scene, r, storage) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.65).setInteractive().setDepth(4000));
  objs.push(panel(scene, 230, 110, 820, 500, { depth: 4001 }));
  objs.push(scene.add.text(640, 150, '어느 기록으로 할까요?', style(26, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 188, '고르지 않은 쪽은 덮어써요 (기기 기록은 💾 기록 되살리기에 남아요)', style(15, '#ffb0a0')).setOrigin(0.5).setDepth(4002));
  const done = () => { objs.forEach((o) => o.destroy()); btns.forEach((o) => o.destroy()); };
  const newer = r.local.at === r.remote.at ? null : r.local.at > r.remote.at ? 'local' : 'remote';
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
  const btns = [
    card(440, 'local', '📱 이 기기', r.local, '이 기기 기록으로', 0x1d4a6a, () => { uploadNow(scene.registry.get('save')).catch(() => {}); startSync(); }),
    card(840, 'remote', '☁️ 구글 계정', r.remote, '계정 기록으로', 0x2a5a2a, () => useCloud(scene, r.cloud, storage)),
    // 계정과 잇지 않고 지금처럼 기기에만 저장: 두 기록 모두 그대로 둠
    button(scene, 640, 540, 420, 44, '📱 기기에만 저장할래요 (로그인 안 함)', async () => { done(); await signOutNow(); settled = null; }, { depth: 4004, size: 16, fill: 0x3a3f4a }),
  ];
}

export function showMine(scene, u) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.55).setInteractive().setDepth(4000));
  objs.push(panel(scene, 390, 220, 500, 270, { depth: 4001 }));
  objs.push(scene.add.text(640, 262, `👤 ${u.displayName ?? shortName(u)}`, style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 300, u.email ?? '', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 334, '☁️ 진행 기록이 계정에 저장돼요', style(17, '#b8f0a0')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 364, `📱 기기 저장 ${when(scene.registry.get('save')?.savedAt)}${lastUpload() ? `  ·  ☁️ 계정 저장 ${when(lastUpload())}` : ''}`, style(13, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
  const bs = [
    button(scene, 540, 430, 170, 46, '로그아웃', async () => { close(); await uploadNow(scene.registry.get('save')).catch(() => {}); await signOutNow(); settled = null; }, { depth: 4003, size: 17, fill: 0x5c1f1f }),
    button(scene, 740, 430, 170, 46, '닫기', close, { depth: 4003, size: 17 }),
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
