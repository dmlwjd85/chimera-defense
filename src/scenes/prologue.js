// 맛보기의 차례와 연출(2026-12-30 시안 2). 팀과 세기는 logic/prologue.js. 싸움은 진짜 전투 화면 그대로, 단추는 이어치기만 남김
//  ① 지구본이 보여 주는 앞날 ② 이어치기 배우기 ③ 해태의 합체기 ④ 한 번 더 이어치기 ⑤ 파괴의 왕이 앞날을 깨뜨림 → 강아지와 어린 양 → 1스테이지
import { prologueHold, prologueFire, PROLOGUE } from '../logic/prologue.js';
import { guideOn, destinyWish } from '../logic/destiny.js';
import { tasteCfg, tastePair } from '../logic/fuse.js';
import { pairKey } from '../logic/data.js';
import { cutsReady, faceClash } from './fuseCut.js';
import { rush, rushBlock } from '../logic/hanta.js';
import { brushTitle } from './brushTitle.js';
import { button, speciesImage, style, titleStyle } from './ui.js';
import { queueArt } from './lazyArt.js';
import { writeSave } from '../logic/meta.js';
import { startStage } from './StoryScene.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';

const TOP = 3400;
/** 새 판을 열 때: 이 장면에서 본 해태가 1스테이지의 목표(운명의 짝)가 됨. 전부터 하던 사람은 이 장면 대신 다음 판 첫 교전에서 맛보기를 한 번 */
export function goalStart(sc) {
  const s = sc.state, sv = sc.save, D = sc.D; if (sc.special || !guideOn(D)) return; const old = Object.values(sv.stages ?? {}).some((q) => q?.cleared);
  if (!old && sv.prologueSeen && PROLOGUE.hero.every((id) => s.pool.includes(id))) { s.destiny = { ids: PROLOGUE.hero.slice(), mine: true }; destinyWish(s, D); } else if (old && !sv.prologueSeen && !sv.tasted && tasteCfg(D)) s.tasteDue = true;
}
/** 맛보기로 시작하는 판: 두 부모의 얼굴이 먼저 부딪히고 그 뒤에 전장이 열림(갑자기 바뀌어 당황하지 않게). 보여 주면 true */
export function tasteCut(sc, go) {
  const s = sc.state, p = s.tasteDue && !s.enc && !sc.tasteOn ? tastePair(s, sc.D) : null, ids = p?.map((u) => u.speciesId); if (!p || !cutsReady(sc, ids)) return false; sc.tasteOn = true;
  faceClash(sc, ids, { hold: 1500, ink: sc.cutInk(ids), name: sc.D.recipeByPair[pairKey(...ids)].name, sub: '지구본이 앞날을 잠깐 보여 줘요', depth: 3010, onOpen: go }); return true;
}
export class Prologue {
  constructor(sc) {
    this.sc = sc; this.t = 0; this.step = 0; this.at = 0; this.over = false; this.rushAt = 0; const ph = !!sc.phone; this.relayN = 0; sc.save.relayTaught = false;
    this.cap = sc.add.text(860, ph ? 652 : 660, '', titleStyle(ph ? 34 : 29, '#fff3d0', { stroke: '#140c22', strokeThickness: 8, align: 'center', lineSpacing: 4, wordWrap: { width: 700, useAdvancedWrap: true } })).setOrigin(0.5).setDepth(TOP).setAlpha(0);          // 이어치기 단추(왼쪽 아래)를 안 가리게 오른쪽에
    this.skip = button(sc, ph ? 1172 : 1184, ph ? 40 : 36, ph ? 196 : 152, ph ? 56 : 42, '건너뛰기 ⏭', () => this.leave(true), { size: ph ? 25 : 18, depth: TOP + 2, variant: 'ghost' });
    this.hide = () => { if (this.gone) return; for (const o of [sc.speedBtn, sc.meterBtn, sc.hudInfo, sc.hudMode, sc.modeBg, sc.hudEnc, sc.manaText, sc.spellG, sc.logBtn, sc.liveMeterBtn, ...(sc.spellBtns ?? [])]) o?.setVisible?.(false); };
    sc.events.on('postupdate', this.hide); sc.events.once('shutdown', () => { sc.events.off('postupdate', this.hide); this.over = this.gone = true; });
  }
  say(text, ms = 2600) { const c = this.cap, T = this.sc.tweens; if (!c.scene) return; T.killTweensOf(c); c.setText(text).setAlpha(0).setScale(1.12); T.add({ targets: c, alpha: 1, scale: 1, duration: 200, ease: 'Cubic.out' }); T.add({ targets: c, alpha: 0, delay: ms, duration: 260 }); }
  next() { this.step++; this.at = this.t; }
  /** 규칙이 알린 일: 이어치기를 끝까지 했나 */
  on(ev) { if (ev.type === 'relayEnd' && !ev.auto && ev.n >= 1) this.relayN++; }
  update(real) {
    const sc = this.sc, s = sc.state; if (this.over || !s || s.phase !== 'fight') return; const b = prologueHold(s); if (sc.opening || sc.awe?.q || (sc.paused ?? 0) > 0.6) return; this.t += real; const t = this.t - this.at, hero = s.field.find((u) => u.kind === 'chimera'), open = !!s.relay?.open;
    if (!open && !rushBlock(s) && this.t > this.rushAt && this.step !== 1) { rush(s); this.rushAt = this.t + 3; }
    s.encTime = Math.min(s.encTime, 40); if (s.relay && this.step !== 1 && this.step !== 4 && !open) s.relay.v = Math.min(s.relay.v, 0.6);
    if (this.step === 0 && t > 0.5) { this.say('지구본이 앞날을 보여 줘요.\n다 자란 해태가 파괴의 왕과 맞서고 있어요!', 3400); this.next(); return; }
    if (this.step === 1) { if (t > 2.6 && s.relay && s.relay.v < 1 && !open && !this.relayN) s.relay.v = 1; if (this.relayN || t > 24) { this.next(); sc.save.relayTaught = true; } return; }
    if (this.step === 2) { if (t > 1.3) { this.say('두 마음이 하나가 되면… 합체기!', 1700); this.next(); } return; }
    if (this.step === 3) { if (t > 0.9 && !this.fired) { this.fired = true; if (s.hanta?.beat === 'face') rush(s); prologueFire(s, hero, 'X'); } if (this.fired && t > 2.4 && !(sc.fuseSeen?.size) && t < 7) { if (!this.again || t - this.again > 1) { this.again = t; prologueFire(s, hero, 'X'); } } if (sc.fuseSeen?.size ? t > 3.4 : t > 7) this.next(); return; }
    if (this.step === 4) { if (t > 0.6 && s.relay && s.relay.v < 1 && !open && this.relayN < 2) { s.relay.v = 1; if (!this.told) { this.told = true; this.say('한 번 더! 빛나는 친구를 차례로', 2200); } } if (this.relayN >= 2 && !open || t > 11) { this.next(); for (const u of s.field) if (u !== hero) prologueFire(s, u, 'E'); } return; }
    if (this.step === 5 && t > 2.2) this.finale(b);
  }
  /** 파괴의 왕이 앞날을 깨뜨림 */
  finale(b) {
    const sc = this.sc, s = sc.state; this.step = 6; this.over = true; this.skip?.destroy(); this.cap.setAlpha(0); sc.paused = 999; sc.relay?.reset(); const v = b ? sc.eViews.get(b.eid) : null, hv = sc.uViews.get(s.field.find((u) => u.kind === 'chimera')?.uid), at = (ms, fn) => sc.time.delayedCall(ms, () => sc.sys.isActive() && fn()), cam = sc.cameras.main;
    const cover = sc.add.zone(640, 360, 1280, 720).setInteractive().setDepth(TOP); void cover; if (v) { v.hlUntil = sc.time.now + 4000; try { sc.awe?.shout(v); } catch { /* */ } const r = v.rig?.inst; for (const c of ['ult', 'roar', 'skill']) if (r?.anims?.[c]) { r.timeScale = 0.9; r.play(c); break; } }
    sfx('vo_destroyer_ult', 5); sfx('aweRoar', 3); vibe([80, 60, 160]); cam.shake(900, 0.012); const dark = sc.add.rectangle(640, 360, 1400, 800, 0x2a0408, 0).setDepth(890); sc.tweens.add({ targets: dark, fillAlpha: 0.72, duration: 700 });
    at(1050, () => {
      const f = sc.add.rectangle(640, 360, 1400, 800, 0xfff2dc, 1).setDepth(TOP + 1); sfx('aweBoom', 5); sfx('shatter', 4); cam.shake(500, 0.02); const g = sc.add.graphics().setDepth(TOP + 3), C = []; let x = 640, y = 330; for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, L = [[x, y]]; let r = 0; while (r < 900) { r += 60 + ((i * 37 + r) % 50); L.push([640 + Math.cos(a + ((i * 13 + r) % 11 - 5) / 42) * r, 330 + Math.sin(a + ((i * 7 + r) % 9 - 4) / 42) * r]); } C.push(L); }      // 앞날에 금이 감
      for (const L of C) { g.lineStyle(9, 0x2a1020, 1).beginPath(); L.forEach(([X, Y], k) => (k ? g.lineTo(X, Y) : g.moveTo(X, Y))); g.strokePath(); g.lineStyle(3, 0xffffff, 1).beginPath(); L.forEach(([X, Y], k) => (k ? g.lineTo(X, Y) : g.moveTo(X, Y))); g.strokePath(); }
      sc.tweens.add({ targets: f, fillAlpha: 0, duration: 520 }); if (hv?.c) hv.c.setVisible(false);
      const X = hv?.c.x ?? 560, Y = (hv?.c.y ?? 420) - 40; for (const [col, dx, dy] of [[0xff7a3a, -300, 190], [0xe0b070, 280, 210]]) { const o = sc.add.container(X, Y).setDepth(TOP + 2); for (const [r, a] of [[46, 0.22], [28, 0.45], [14, 1]]) o.add(sc.add.circle(0, 0, r, r === 14 ? 0xffffff : col, a)); sc.tweens.add({ targets: o, x: X + dx, duration: 1300, ease: 'Sine.out' }); sc.tweens.add({ targets: o, y: { from: Y - 60, to: Y + dy }, duration: 1300, ease: 'Quad.in' }); }
      const t = brushTitle(sc, '합체가 풀렸다', { size: 150, a: 0xff7a3a, b: 0xe0b070, x: 640, y: 200 }).setDepth(TOP + 4).setAlpha(0); sc.tweens.add({ targets: t, alpha: 1, scale: { from: t.k * 1.5, to: t.k }, delay: 360, duration: 160, ease: 'Cubic.in' });
    });
    at(2750, () => { cam.fadeOut(520, 0, 0, 0); cam.once('camerafadeoutcomplete', () => this.after()); });
  }
  /** 작아진 둘이 숲 어귀에서 눈을 뜸 */
  after() {
    const sc = this.sc, ph = !!sc.phone, bg = 'story-forest-1', root = sc.add.container(0, 0).setDepth(9000), draw = () => {
      if (!sc.sys.isActive()) return; root.add(sc.add.rectangle(640, 360, 1280, 720, 0x0a0812, 1)); const pic = ['story-forest-1', 'bg-forest-1'].find((k) => sc.textures.exists(k)); if (pic) root.add(sc.add.image(640, 330, pic).setDisplaySize(1280, 720).setTint(0x9a94b8));
      const g = sc.add.graphics(); g.fillGradientStyle(0x0a0812, 0x0a0812, 0x0a0812, 0x0a0812, 0, 0, 0.96, 0.96).fillRect(0, 330, 1280, 390); root.add(g);
      PROLOGUE.hero.forEach((id, i) => { const o = speciesImage(sc, id, 'young', 0, 0, 170); if (!o) return; o.setPosition(i ? 1400 : -120, 520).setFlipX(!!i); root.add(o); sc.tweens.add({ targets: o, x: i ? 742 : 538, duration: 900, ease: 'Sine.out' }); sc.tweens.add({ targets: o, y: 508, yoyo: true, repeat: 3, duration: 112 }); });
      const T = sc.add.text(640, ph ? 594 : 588, '', titleStyle(ph ? 38 : 32, '#fff3d0', { stroke: '#140c22', strokeThickness: 7, align: 'center', lineSpacing: 6, wordWrap: { width: 1120, useAdvancedWrap: true } })).setOrigin(0.5); root.add(T); const L = ['해태가 되기 한참 전, 작은 강아지와 어린 양이 숲 어귀에 있었어요.', '함께 자라고 마음을 합치면 언젠가 그 모습이 될 거예요.\n지구본지기, 준비됐나요?']; let i = -1; const step = () => { i++; if (i >= L.length) return this.leave(false); T.setText(L[i]).setAlpha(0); sc.tweens.add({ targets: T, alpha: 1, duration: 260 }); if (i === 1) { const b = button(sc, 640, ph ? 674 : 668, ph ? 380 : 320, ph ? 68 : 60, '모험 시작!', () => this.leave(false), { size: ph ? 34 : 28, depth: 9002, variant: 'primary' }); root.add([]); void b; } sfx('page'); };
      const z = sc.add.zone(640, 360, 1280, 720).setInteractive(); root.add(z); z.on('pointerup', () => { if (i < 1) step(); }); step(); sc.time.delayedCall(3800, () => { if (i < 1 && sc.sys.isActive()) step(); }); sc.cameras.main.fadeIn(420, 0, 0, 0);
    };
    if (sc.textures.exists(bg)) draw(); else { queueArt(sc, [bg]); let done = false; const go = () => { if (!done) { done = true; draw(); } }; sc.load.once('complete', go); sc.load.start(); sc.time.delayedCall(1800, go); }
  }
  leave(skipped) { const sc = this.sc; if (this.gone) return; this.gone = true; this.over = true; sc.save.prologueSeen = true; writeSave(sc.registry.get('storage'), sc.save); void skipped; sfx('click'); sc.leaving = true; startStage(sc, 'forest-1'); }
}
void style;
