// 전체화면 단추(2026-12-25). 상태와 켜고 끄기는 src/logic/fullscreen.js, 자리는 src/logic/homeBtn.js(fsOverlayPos).
// 아이콘은 ui.js 의 24칸 도트(fsOn 바깥 모서리 / fsOff 안쪽 모서리).
import { button, pixIcon, panel, style } from './ui.js';
import { PAL, TXT, TYPE } from './tokens.js';
import { fullscreenState, canToggle, everywhere, toggleFullscreen } from '../logic/fullscreen.js';

const FALLBACK = { 'fs.on': '전체화면', 'fs.off': '전체화면 해제' };
const say = (scene, k) => scene.registry?.get('T')?.(k) ?? FALLBACK[k] ?? '';

/** 메뉴 화면 윗줄에서 전체화면 단추 자리만큼 옆 것을 비킴. 단추가 없는 기기(앱·아이폰)는 0 */
export const fsGap = (n) => (everywhere(fullscreenState()) ? n : 0);

/**
 * 전체화면 단추. label=true면 아이콘 + 글자, 아니면 아이콘만.
 * opts.onFail(상태): 켤 수 없을 때(아이폰 · 앱 속 브라우저 등) 부름
 */
export function fullscreenButton(scene, x, y, w, h, opts = {}) {
  const depth = opts.depth ?? 10, label = !!opts.label;
  const size = Math.round(Math.min(h, 46) * (label ? 0.62 : 0.72));
  const btn = button(scene, x, y, w, h, '', null, { depth, size: opts.size ?? TYPE.body, variant: opts.variant ?? 'secondary' });
  let icon = null, shown = true, armed = false, busy = false, at = null;
  const paint = () => {
    at = fullscreenState();
    const on = at === 'on';
    if (label) {
      btn.set(say(scene, on ? 'fs.off' : 'fs.on'));
      const room = w - size - 26; // 아이콘 오른쪽에 글자가 들어갈 너비
      btn.text.setScale(Math.min(1, room / Math.max(1, btn.text.width), (h - 6) / Math.max(1, btn.text.height)));
      btn.text.setX(btn.x + size / 2 + 3);
    }
    icon?.destroy();
    const ix = label ? btn.text.x - btn.text.displayWidth / 2 - size / 2 - 6 : btn.x;
    icon = pixIcon(scene, on ? 'fsOff' : 'fsOn', ix, btn.y - 2, size);
    icon?.setDepth(depth + 2).setVisible(shown);
  };
  paint();
  // 켜고 끄기는 손을 뗄 때: 누르는 순간에는 폰 브라우저가 전체화면을 허락하지 않음
  btn.zone.on('pointerdown', () => { armed = true; });
  btn.zone.on('pointerout', () => { armed = false; });
  btn.zone.on('pointerup', async () => {
    if (!armed || busy) return;
    armed = false;
    const st = fullscreenState();
    if (!canToggle(st)) { opts.onFail?.(st); return; }
    busy = true;
    const ok = await toggleFullscreen();
    busy = false;
    if (!ok && btn.zone.scene) opts.onFail?.('other');
  });
  // Esc · 뒤로 밀기로 꺼도 아이콘이 따라감
  const sync = () => { if (btn.zone.scene && fullscreenState() !== at) paint(); };
  const EV = ['fullscreenchange', 'webkitfullscreenchange', 'bichum:screenchange'];
  EV.forEach((e) => document.addEventListener(e, sync));
  const off = () => EV.forEach((e) => document.removeEventListener(e, sync));
  scene.events?.once?.('shutdown', off);
  const { setVisible, destroy } = btn;
  btn.setVisible = (b) => { if (b !== shown) { shown = b; armed = false; setVisible(b); icon?.setVisible(b); } if (b) sync(); return btn; };
  btn.destroy = () => { off(); scene.events?.off?.('shutdown', off); icon?.destroy(); destroy(); };
  return btn;
}

/** 전체화면을 켤 수 없는 기기에 방법을 알려 주는 작은 창. 돌려줌 = 창을 이루는 것들(destroy로 닫음) */
export function fullscreenHelp(scene, state, onClose) {
  const T = (k) => say(scene, k), D = 50;
  const cover = scene.add.rectangle(640, 360, 1280, 720, PAL.ink, 0.7).setInteractive().setDepth(D);
  const box = panel(scene, 330, 220, 620, 280, { depth: D + 1 });
  const head = scene.add.text(640, 266, T('fs.helpTitle'), style(TYPE.h2, TXT.title)).setOrigin(0.5).setDepth(D + 2);
  const body = scene.add.text(640, 348, T(state === 'iphone' ? 'fs.helpIphone' : 'fs.helpOther'), style(TYPE.h3, TXT.main, { align: 'center', lineSpacing: 8, wordWrap: { width: 560 } })).setOrigin(0.5).setDepth(D + 2);
  const ok = button(scene, 640, 452, 200, 52, T('fs.helpOk'), () => onClose?.(), { depth: D + 2, size: TYPE.h3, variant: 'jade' });
  return [cover, box, head, body, ok];
}
