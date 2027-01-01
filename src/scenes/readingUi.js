import { button, dimmer, hideTip, panel, style, titleStyle } from './ui.js';
import { TXT, TYPE } from './tokens.js';
import { readingPages } from '../logic/reading.js';

export function fitLine(t, width) {
  return t.setScale(Math.min(1, width / Math.max(1, t.width)));
}

// Use HomeOverlay so the same back/escape handling works for all details.
// Own only the pause created here. Closing on release keeps the finger from
// choosing a reward or moving an animal under the button.
export function openReader(source, title, prepare) {
  const overlay = source.scene.get('HomeOverlay');
  const key = source.scene.key;
  if (!overlay || overlay.guide || overlay.ask || source.live || source.leaving) return;
  const ownPause = overlay.scene.isActive(key);
  if (!ownPause && !overlay.scene.isPaused(key)) return;
  const items = [];
  const add = o => { items.push(o); return o; };
  const close = () => {
    if (overlay.guide?.close !== close) return;
    overlay.guide = null;
    source.events.off('shutdown', close);
    overlay.events.off('shutdown', close);
    items.splice(0).forEach(o => o.destroy());
    if (ownPause && overlay.scene.isPaused(key)) overlay.scene.resume(key);
  };
  hideTip(overlay);
  hideTip(source);
  overlay.guide = { close };
  source.events.once('shutdown', close);
  overlay.events.once('shutdown', close);
  if (ownPause) overlay.scene.pause(key);
  try {
    add(dimmer(overlay, 100, .88));
    add(panel(overlay, 72, 32, 1136, 656, { depth:101, tone:'dark', alpha:1 }));
    fitLine(add(overlay.add.text(140, 103, title, titleStyle(TYPE.display, TXT.gold)).setOrigin(0,.5).setDepth(102)), 804);
    const { count, draw } = prepare(overlay,add);
    draw(0);
    const exit = add(button(overlay, 1060, 104, 192, 80, '닫기 ×', null, { depth:103, variant:'jade' }));
    let pressed;
    exit.zone.on('pointerdown', p => { pressed = p; });
    exit.zone.on('pointerout', () => { pressed = null; });
    exit.zone.on('pointerup', (p, x, y, e) => {
      if (p !== pressed) return;
      e.stopPropagation();
      close();
    });
    if (count > 1) {
      let index = 0;
      const number = add(overlay.add.text(640, 606, '', style(TYPE.h1, TXT.gold)).setOrigin(.5).setDepth(102));
      const prev = add(button(overlay, 286, 606, 292, 84, '◀ 이전', () => show(index-1), { depth:103 }));
      const next = add(button(overlay, 994, 606, 292, 84, '다음 ▶', () => show(index+1), { depth:103 }));
      function show(i) {
        index = i;
        prev.setEnabled(i > 0);
        next.setEnabled(i < count-1);
        number.setText((i+1)+' / '+count);
        draw(i);
      }
      number.setText('1 / '+count);
      prev.setEnabled(false);
    }
  } catch (e) { close(); throw e; }
}

export function readDetails(source, title, lines) {
  openReader(source,title,(overlay,add)=>{
    const body = add(overlay.add.text(140, 182, '', style(36, TXT.main, {
      wordWrap:{ width:1000, useAdvancedWrap:true }, lineSpacing:12,
    })).setDepth(102));
    const pages = readingPages(lines, line => body.getWrappedText(line));
    body.setWordWrapWidth(0);
    return { count:pages.length, draw:i=>body.setText(pages[i]) };
  });
}
