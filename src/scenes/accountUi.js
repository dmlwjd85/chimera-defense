// 제목 화면의 🔑 구글 로그인 버튼과 "어느 기록을 쓸까요" 창
import { button, panel, style, modal } from './ui.js';
import { loadConfig, signIn, signOutNow, watchUser, resume, reconcile, uploadNow, startSync, shortName, currentUser } from '../net/account.js';
import { loadSave, SAVE_KEY } from '../logic/meta.js';

let settled = null;   // 이번 실행에서 기록 맞추기를 끝낸 계정(uid)

const fmt = (p) => `⭐ ${p.stars}  ·  깬 판 ${p.cleared}  ·  에센스 ${p.essence}`;
const when = (at) => { if (!at) return '날짜 모름'; const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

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
  storage?.setItem(SAVE_KEY, JSON.stringify(cloud));
  const s = loadSave(storage);
  scene.registry.set('save', s);
  startSync();
  if (scene.scene.isActive()) scene.scene.restart();
}

export function ask(scene, r, storage) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.65).setInteractive().setDepth(4000));
  objs.push(panel(scene, 250, 150, 780, 420, { depth: 4001 }));
  objs.push(scene.add.text(640, 190, '어느 기록으로 할까요?', style(26, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 228, '고르지 않은 쪽 기록은 사라져요', style(15, '#ffb0a0')).setOrigin(0.5).setDepth(4002));
  const done = () => { objs.forEach((o) => o.destroy()); btns.forEach((o) => o.destroy()); };
  const card = (cx, head, p, label, fill, go) => {
    objs.push(panel(scene, cx - 170, 260, 340, 220, { depth: 4002, stroke: 0x8fd3ff }));
    objs.push(scene.add.text(cx, 292, head, style(22, '#ffffff')).setOrigin(0.5).setDepth(4003));
    objs.push(scene.add.text(cx, 340, fmt(p), style(16, '#ffd84d')).setOrigin(0.5).setDepth(4003));
    objs.push(scene.add.text(cx, 372, `마지막 저장 ${when(p.at)}`, style(14, '#aabbcc')).setOrigin(0.5).setDepth(4003));
    return button(scene, cx, 435, 220, 48, label, () => { done(); go(); }, { depth: 4004, size: 18, fill });
  };
  const btns = [
    card(450, '📱 이 기기', r.local, '이 기기 기록', 0x1d4a6a, () => { uploadNow(scene.registry.get('save')).catch(() => {}); startSync(); }),
    card(830, '☁️ 구글 계정', r.remote, '계정 기록', 0x2a5a2a, () => useCloud(scene, r.cloud, storage)),
  ];
}

export function showMine(scene, u) {
  const objs = [];
  objs.push(scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.55).setInteractive().setDepth(4000));
  objs.push(panel(scene, 390, 220, 500, 270, { depth: 4001 }));
  objs.push(scene.add.text(640, 262, `👤 ${u.displayName ?? shortName(u)}`, style(24, '#ffe2b8')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 300, u.email ?? '', style(14, '#aabbcc')).setOrigin(0.5).setDepth(4002));
  objs.push(scene.add.text(640, 340, '☁️ 진행 기록이 계정에 저장돼요', style(17, '#b8f0a0')).setOrigin(0.5).setDepth(4002));
  const close = () => { objs.forEach((o) => o.destroy()); bs.forEach((o) => o.destroy()); };
  const bs = [
    button(scene, 540, 430, 170, 46, '로그아웃', async () => { close(); await uploadNow(scene.registry.get('save')).catch(() => {}); await signOutNow(); settled = null; }, { depth: 4003, size: 17, fill: 0x5c1f1f }),
    button(scene, 740, 430, 170, 46, '닫기', close, { depth: 4003, size: 17 }),
  ];
}

