// 서버 등수(2026-12-09): 등록된 덱을 승률 순으로 보고, 골라서 도전(그 덱은 컴퓨터가 대신 싸움). 한 덱에 하루 한 번.
import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import Phaser from 'phaser';
import { button, title, style, panel, speciesImage } from './ui.js';
import { PAL } from './tokens.js';
import { buildData } from '../logic/data.js';
import { writeSave } from '../logic/meta.js';
import { myDuelDeck, myDuelBench, encodeDeck, decodeDeck, duelCompanion } from '../logic/duel.js';
import { rankLadder, revengeList, pct, POINT } from '../logic/ladder.js';
import { listLadder, registerDeck, triedToday, startFight, removeMyLadder, fightsOnMe } from '../net/ladder.js';
import { makeSmoothScroll } from './smoothScroll.js';
import { askCode } from './askText.js';
import { sfx } from './sfx.js';

const MEDAL = ['🥇', '🥈', '🥉'];

export default class LadderScene extends Phaser.Scene {
  constructor() { super('Ladder'); }

  create(d) {
    this.D = buildData(this.registry.get('raw'));
    this.S = this.registry.get('save');
    this.S.duel ??= { wins: 0, losses: 0, foes: {}, plan: 'front' };
    this.busy = false; this.last = d?.last ?? null;
    this.cameras.main.setBackgroundColor('#101820');
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.3);
    helpButton(this, 201 + fsGap(24), 36, 'duel');
    title(this, 640, 36, '🏅 서버 등수', 32);
    this.add.text(640, 70, `내 덱을 등록하면 친구들의 도전을 컴퓨터가 대신 받아요 · 이기면 +${POINT.win}점, 지면 −${POINT.lose}점 · 한 덱에 하루 한 번`, style(14, '#d8d2c2')).setOrigin(0.5);
    button(this, 130, 686, 200, 44, '← 덱 대결', () => this.scene.start('Duel'));
    this.msg = this.add.text(640, 360, '불러오는 중…', style(20, '#ffffff')).setOrigin(0.5);
    this.load2();
  }

  myCode() { return encodeDeck(myDuelDeck(this.S, this.D), this.S.duel.plan ?? 'front', this.D, duelCompanion(this.S, this.D), myDuelBench(this.S, this.D)); }

  async load2() {
    const r = await listLadder();
    if (!this.sys.isActive()) return;
    if (r.error) { this.msg.setText(r.error); return; }
    const ranked = rankLadder(r.list), tried = await triedToday(ranked.filter((e) => e.uid !== r.me).map((e) => e.uid));
    const fights = ranked.some((e) => e.uid === r.me) ? await fightsOnMe() : [];
    if (!this.sys.isActive()) return;
    this.msg.destroy();
    this.paint(ranked, r.me, tried, fights);
  }

  paint(ranked, me, tried, fights = []) {
    const mine = ranked.find((e) => e.uid === me), code = this.myCode();
    // 내 칸
    panel(this, 40, 92, 1200, 74);
    if (this.last) this.add.text(640, 102, this.last.win ? `🎉 ${this.last.name ?? ''} 덱에 이겼어요!` : `😣 ${this.last.name ?? ''} 덱에 졌어요`, style(15, this.last.win ? '#ffd84d' : '#ff8a7a')).setOrigin(0.5, 0);
    this.add.text(64, 128, mine ? `내 덱 ${mine.rank}위 · ${mine.name} · ${mine.points}점 (${mine.w}승 ${mine.l}패)` : '새 등수가 열렸어요! 내 덱을 등록해 봐요', style(18, mine ? '#9cff6b' : '#cfd8e3')).setOrigin(0, 0.5);
    const changed = mine && mine.deck !== code;
    button(this, 1110, 128, 230, 46, mine ? (changed ? '📝 지금 덱으로 바꾸기' : '✔ 등록됨') : '📝 내 덱 등록', () => this.register(mine), { size: 16, fill: mine && !changed ? 0x2e4a3a : 0x8a6a1a, stroke: PAL.gold });
    if (mine) {
      // 2026-12-13: 별명 바꾸기(예전엔 구글 이름이 그대로 올라감) · 등수에서 빠지기(내 등수 기록 지우기)
      button(this, 925, 128, 110, 40, '✏ 별명', () => this.rename(), { size: 14, variant: 'secondary' });
      button(this, 805, 128, 110, 40, '🗑 빠지기', () => this.leave(), { size: 14, fill: 0x5c1f1f });
    }
    // 목록
    panel(this, 40, 176, 1200, 486);
    if (!ranked.length) { this.add.text(640, 400, '아직 등록된 덱이 없어요. 첫 번째로 등록해 보세요!', style(18, '#cfd8e3')).setOrigin(0.5); return; }
    const before = new Set(this.children.list);
    // 복수전(2026-12-25): 요즘 7일 동안 내 덱을 이긴 친구 — 바로 되갚기
    const rv = revengeList(fights, ranked, tried).slice(0, 3);
    const y0 = 190 + (rv.length ? rv.length * 66 + 34 : 0);
    if (rv.length) this.add.text(64, 184, '😤 복수전 · 요즘 내 덱을 이긴 친구', style(18, '#ffca8b'));
    rv.forEach((e, i) => {
      const y = 212 + i * 66, done = tried.has(e.uid);
      this.add.graphics().fillStyle(0x4a2030, 0.95).fillRoundedRect(56, y, 1168, 58, 10);
      this.add.text(80, y + 29, `${e.name ?? '이름 없음'}에게 ${e.lost}번 짐${e.held ? ` · ${e.held}번 막음` : ''}`, style(18, '#ffffff')).setOrigin(0, 0.5);
      const dec = decodeDeck(e.deck, this.D);
      if (!dec.error) dec.deck.forEach((u, k) => { speciesImage(this, u.id, u.stage, 520 + k * 44, y + 29, 40); });
      const b = button(this, 1130, y + 29, 150, 44, done ? '✔ 오늘 함' : '🔥 되갚기', () => { if (!done && !this.scrollDragged) this.fight(e, dec); }, { size: 17, fill: 0x8a3a14 });
      b.setEnabled?.(!done);
    });
    ranked.forEach((e, i) => {
      const y = y0 + i * 70, isMe = e.uid === me, done = tried.has(e.uid);
      const g = this.add.graphics();
      g.fillStyle(isMe ? 0x2a3a24 : i < 3 ? 0x3b3420 : 0x1e2530, 0.95).fillRoundedRect(56, y, 1168, 62, 10);
      this.add.text(100, y + 31, i < 3 && e.games ? MEDAL[i] : `${e.rank}`, style(i < 3 && e.games ? 28 : 20, '#ffd84d')).setOrigin(0.5);
      this.add.text(150, y + 31, `${e.name ?? '이름 없음'}${isMe ? ' (나)' : ''}`, style(18, '#ffffff')).setOrigin(0, 0.5);
      const dec = decodeDeck(e.deck, this.D);
      if (!dec.error) dec.deck.forEach((u, k) => { const im = speciesImage(this, u.id, u.stage, 400 + k * 44, y + 31, 40); void im; });
      this.add.text(830, y + 31, e.games ? `${e.w}승 ${e.l}패 · ${pct(e.rate)}` : '아직 없음', style(16, '#cfe8ff')).setOrigin(0.5);
      this.add.text(950, y + 31, e.games ? `${e.points}점` : '-', style(20, '#9cff6b')).setOrigin(0.5);
      if (!isMe) {
        const b = button(this, 1130, y + 31, 150, 46, done ? '✔ 오늘 함' : '⚔ 도전', () => { if (!done && !this.scrollDragged) this.fight(e, dec); }, { size: 16, fill: done ? 0x3a3f4a : 0x8a6a1a, stroke: done ? 0x5a6a7a : PAL.gold });
        b.setEnabled?.(!done);
      }
    });
    makeSmoothScroll(this, this.children.list.filter((o) => !before.has(o)), { x: 40, top: 182, w: 1200, h: 474, barX: 1232 });
  }

  async askName() {
    this.busy = true;
    const name = (await askCode(this, { title: '📝 등수에 보일 별명(8자까지) · 진짜 이름은 쓰지 마세요', placeholder: '예: 용감한호랑이' }))?.trim().slice(0, 8) || null;
    this.busy = false;
    if (!name || !this.sys.isActive()) return null;
    this.S.ladderName = name; writeSave(this.registry.get('storage'), this.S);
    return name;
  }

  async rename() {
    if (this.busy) return;
    const name = await this.askName();
    if (!name) return;
    this.busy = true;
    const r = await registerDeck(name, this.myCode());
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r.error) { this.toast(r.error); return; }
    this.scene.restart({ last: this.last });
  }

  async leave() {
    if (this.busy) return;
    if (!this.leaveArmed) { this.leaveArmed = true; this.toast('한 번 더 누르면 내 등수 기록(별명·덱·승패)을 지워요'); this.time.delayedCall(4000, () => { this.leaveArmed = false; }); return; }
    this.busy = true; this.leaveArmed = false;
    const r = await removeMyLadder();
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r.error) { this.toast(r.error); return; }
    this.scene.restart({});
  }

  async register(mine) {
    if (this.busy) return;
    // 2026-12-13: 구글 이름·이메일 앞부분은 쓰지 않음(실명이 등수에 공개될 수 있음) → 직접 정한 별명만
    let name = this.S.ladderName || null;
    if (!name) { name = await this.askName(); if (!name) return; }
    this.busy = true; sfx('click');
    const r = await registerDeck(name, this.myCode());
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r.error) { this.toast(r.error); return; }
    this.scene.restart({ last: this.last });
  }

  async fight(e, dec) {
    if (this.busy) return;
    if (dec.error) { this.toast('읽을 수 없는 덱이에요'); return; }
    this.busy = true; sfx('click');
    const r = await startFight(e.uid);
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r.error) { this.toast(r.error); return; }
    this.scene.start('Gauntlet', { duel: { code: e.deck, foe: dec, name: e.name ?? null, ladder: { id: r.id, target: e.uid } } });
  }

  toast(msg) { const t = this.add.text(640, 640, msg, style(17, '#ff8a7a', { backgroundColor: '#0d1222ee', padding: { x: 14, y: 6 } })).setOrigin(0.5).setDepth(50); this.time.delayedCall(2200, () => t.destroy()); }
}
