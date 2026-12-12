// 배경음악만 켜기/끄기 단추(2026-12-04). 효과음·진동 단추와 별개. 상태는 setMusicMuted → localStorage(chimera-music-mute).
// 아이콘은 ui.js 의 24칸 도트(musicOn / musicOff, 동그란 머리+기둥+깃발). 외부 그림·글꼴 아이콘은 쓰지 않음.
import { button, pixIcon } from './ui.js';
import { isMusicMuted, setMusicMuted, onMusicMuteChange } from './bgm.js';
import { unlockAudio } from './sfx.js';

const tipOf = (scene) => {
  const T = scene.registry?.get('T');
  return T?.('hud.musicTip') ?? '음악 켜기/끄기 (효과음과 따로)';
};

const labOf = (scene) => {
  const T = scene.registry?.get('T');
  return isMusicMuted() ? (T?.('pause.musicOff') ?? '음악 끔') : (T?.('pause.musicOn') ?? '음악 켬');
};

const hook = (scene, paint, destroyExtras) => {
  const off = onMusicMuteChange(paint);
  return () => { off?.(); destroyExtras?.(); };
};

/** 화면 어디에나 같은 모양의 음악 단추(아이콘만). 기본 크기 52×48(태블릿에서 누르기 쉽게). */
export function musicToggleButton(scene, x, y, opts = {}) {
  const w = opts.w ?? 52, h = opts.h ?? 48;
  const depth = opts.depth ?? 10;
  const size = Math.round(Math.min(w, h) * 0.78);
  const btn = button(scene, x, y, w, h, '', () => {
    setMusicMuted(!isMusicMuted());
    unlockAudio();
    paint();
  }, { depth, size: 1, fill: opts.fill, stroke: opts.stroke, tip: tipOf(scene) });
  btn.text.setText('');
  let icon = null;
  const paint = () => {
    icon?.destroy();
    icon = pixIcon(scene, isMusicMuted() ? 'musicOff' : 'musicOn', btn.x, btn.y, size);
    if (icon) icon.setDepth(depth + 2).setVisible(btn.text.visible);
  };
  paint();
  const unhook = hook(scene, paint, () => icon?.destroy());
  const origDestroy = btn.destroy;
  const origVisible = btn.setVisible;
  btn.setVisible = (b) => { origVisible(b); icon?.setVisible(b); return btn; };
  const origMove = btn.moveTo;
  btn.moveTo = (nx, ny) => { origMove(nx, ny); icon?.setPosition(nx, ny); return btn; };
  btn.destroy = () => { unhook(); origDestroy(); };
  scene.events?.once?.('shutdown', () => { try { btn.destroy(); } catch { /* 이미 지움 */ } });
  return btn;
}

/** 일시정지 창용 넓은 단추: 왼쪽에 같은 음표 아이콘, 오른쪽에 '음악 켬/끔' 글자. */
export function musicLabeledButton(scene, x, y, w, h, opts = {}) {
  const depth = opts.depth ?? 23;
  const btn = button(scene, x, y, w, h, '', () => {
    setMusicMuted(!isMusicMuted());
    unlockAudio();
    paint();
  }, { depth, size: opts.size ?? 17, fill: opts.fill, stroke: opts.stroke, tip: tipOf(scene) });
  let icon = null;
  const iconX = x - w / 2 + 28;
  const paint = () => {
    btn.set('    ' + labOf(scene));
    icon?.destroy();
    icon = pixIcon(scene, isMusicMuted() ? 'musicOff' : 'musicOn', iconX, y, 32);
    if (icon) icon.setDepth(depth + 2).setVisible(btn.text.visible);
  };
  paint();
  const unhook = hook(scene, paint, () => icon?.destroy());
  const origDestroy = btn.destroy;
  btn.destroy = () => { unhook(); origDestroy(); };
  scene.events?.once?.('shutdown', () => { try { btn.destroy(); } catch { /* 이미 지움 */ } });
  return btn;
}
