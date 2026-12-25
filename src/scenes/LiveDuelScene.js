// 실시간 대결 대기실(2026-12-09 "실시간 같은 화면과 결과를 확인할 수 있는 대결"):
// 방 만들기(4자리 번호) / 번호 넣고 들어가기 → 방장이 ▶ 시작 → 두 기기가 같은 판(왼쪽 방장 · 오른쪽 손님)을 같이 봄.
// 2026-12-26부터 하늘섬 한 판(scenes/pro/ProScene.js): 밴픽을 번갈아 하고, 훈수 때마다 두 기기가 답을 주고받아 같은 판을 봄.
import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import Phaser from 'phaser';
import { button, title, style, panel, speciesImage } from './ui.js';
import { buildData } from '../logic/data.js';
import { myDuelDeck, myDuelBench, encodeDeck, duelCompanion } from '../logic/duel.js';
import { liveSetup } from '../logic/liveDuel.js';
import { createRoom, joinRoom, watchRoom, patchRoom, myUid } from '../net/duelRoom.js';
import { sfx } from './sfx.js';
import { askCode } from './askText.js';

export default class LiveDuelScene extends Phaser.Scene {
  constructor() { super('LiveDuel'); }

  create(d) {
    this.D = buildData(this.registry.get('raw'));
    this.S = this.registry.get('save');
    this.S.duel ??= { wins: 0, losses: 0, foes: {}, plan: 'front' };
    this.room = null; this.asking = false; this.busy = false; this.code = null; this.role = null; this.off = null; this.going = false;
    this.events.once('shutdown', () => { this.off?.(); this.off = null; });
    this.cameras.main.setBackgroundColor('#101820');
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.3);
    helpButton(this, 201 + fsGap(24), 36, 'duel');
    title(this, 640, 40, '📡 실시간 대결', 34);
    this.add.text(640, 78, '방 번호로 친구와 연결해서 같은 화면으로 한 판! 번갈아 선수를 뽑고, 승부처마다 서로 훈수를 둬요', style(15, '#d8d2c2')).setOrigin(0.5);
    const rec = this.S.live ?? { wins: 0, losses: 0 };
    this.add.text(640, 108, `내 실시간 전적 ${rec.wins}승 ${rec.losses}패`, style(15, '#9cff6b')).setOrigin(0.5);
    if (d?.last) this.add.text(640, 134, d.last.why ? `${d.last.win ? '🎉' : '😣'} ${d.last.why}` : d.last.win ? `🎉 방금 대결 승리! 처치 ${d.last.score?.join(' : ') ?? ''}` : `😣 방금 대결 패배 처치 ${d.last.score?.join(' : ') ?? ''}`, style(17, d.last.win ? '#ffd84d' : '#ff8a7a')).setOrigin(0.5);
    // 내 덱
    const deck = myDuelDeck(this.S, this.D), comp = duelCompanion(this.S, this.D);
    this.myCode = encodeDeck(deck, this.S.duel.plan ?? 'front', this.D, comp, myDuelBench(this.S, this.D));
    panel(this, 40, 160, 400, 490);
    this.add.text(64, 176, '🐾 내 덱', style(20, '#ffe6b0'));
    deck.forEach((u, i) => { const x = 110 + (i % 3) * 130, y = 260 + Math.floor(i / 3) * 120; const im = speciesImage(this, u.id, u.stage, x, y, 80); this.add.text(x, y + 46, this.D.unitById[u.id].name, style(14, '#ffffff')).setOrigin(0.5); void im; });
    if (comp) this.add.text(64, 500, `🤝 동행 ${comp.name}`, style(15, '#ffd84d'));
    this.add.text(64, 540, '덱은 ⚔ 덱 대결 화면 · 🐾 덱에서 바꿔요', style(13, '#a89cc0'));
    panel(this, 460, 160, 780, 490);
    this.area = [];
    this.paintStart();
    button(this, 130, 686, 200, 44, '← 덱 대결', () => this.scene.start('Duel'));
  }

  clearArea() { this.area.forEach((o) => o.destroy()); this.area = []; }
  add2(o) { this.area.push(o); return o; }
  me() { return { name: this.S.ladderName || this.S.nick || null, deck: this.myCode }; }

  paintStart(msg = null) {
    this.clearArea();
    this.add2(button(this, 850, 300, 380, 80, '🏠 방 만들기', () => this.hostRoom(), { size: 26, fill: 0x2e5a3a, stroke: 0x9cff6b }));
    this.add2(button(this, 850, 420, 380, 80, '🔑 방 번호 넣고 들어가기', () => this.joinWithCode(), { size: 24, fill: 0x3a7bd5 }));
    this.add2(this.add.text(850, 520, '한 명이 방을 만들고, 다른 한 명이 그 4자리 번호를 넣어요', style(15, '#cfd8e3')).setOrigin(0.5));
    if (msg) this.add2(this.add.text(850, 570, msg, style(16, '#ff8a7a')).setOrigin(0.5));
  }

  showWait(text) { this.clearArea(); this.add2(this.add.text(850, 400, text, style(22, '#ffffff')).setOrigin(0.5)); }

  async hostRoom() {
    if (this.busy) return; this.busy = true; sfx('click');
    this.showWait('방을 만드는 중…');
    const r = await createRoom(this.me());
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r.error) { this.paintStart(r.error); return; }
    this.code = r.code; this.role = 'host';
    this.listen();
  }

  async joinWithCode() {
    if (this.busy || this.asking) return;
    this.asking = true;
    const code = await askCode(this, { title: '🔑 방 번호(4자리)', placeholder: '예: 4827', digits: 4 });
    this.asking = false;
    if (!code || !this.sys.isActive()) return;
    this.busy = true; this.showWait('들어가는 중…');
    const r = await joinRoom(code, this.me());
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r.error) { this.paintStart(r.error); return; }
    this.code = code; this.role = 'guest';
    this.listen();
  }

  async listen() {
    this.off?.();
    this.off = await watchRoom(this.code, (room) => this.onRoom(room));
    this.onRoom(this.room);
  }

  onRoom(room) {
    if (!this.sys.isActive() || this.going) return;
    if (room === null && this.room) { this.paintStart('방이 없어졌어요'); this.off?.(); return; }
    if (!room) return;
    this.room = room;
    if (room.left && room.left !== myUid()) { this.off?.(); this.paintStart('친구가 방을 나갔어요'); return; }
    if (room.status === 'play') { this.go(room); return; }
    this.clearArea();
    this.add2(this.add.text(850, 200, '방 번호', style(20, '#cfd8e3')).setOrigin(0.5));
    this.add2(this.add.text(850, 262, this.code, style(72, '#ffd84d', { stroke: '#000', strokeThickness: 6 })).setOrigin(0.5));
    const hn = room.host?.name ?? '방장', gn = room.guest?.name ?? '손님';
    this.add2(this.add.text(850, 340, `👑 ${hn}${this.role === 'host' ? ' (나)' : ''}`, style(20, '#ffffff')).setOrigin(0.5));
    this.add2(this.add.text(850, 376, room.guest ? `⚔ ${gn}${this.role === 'guest' ? ' (나)' : ''}` : '⏳ 친구를 기다리는 중… 이 번호를 알려 주세요', style(room.guest ? 20 : 17, room.guest ? '#ffffff' : '#9fe0ff')).setOrigin(0.5));
    if (this.role === 'host' && room.guest) this.add2(button(this, 850, 470, 300, 70, '▶ 시작', () => { if (this.going) return; sfx('click'); patchRoom(this.code, { status: 'play' }); }, { size: 26, fill: 0x8a6a1a, stroke: 0xffd84d }));
    else if (this.role === 'guest') this.add2(this.add.text(850, 470, '방장이 ▶ 시작을 누르면 함께 시작해요', style(17, '#cfd8e3')).setOrigin(0.5));
    this.add2(button(this, 850, 580, 200, 44, '방 나가기', () => { patchRoom(this.code, { left: myUid() }); this.off?.(); this.off = null; this.code = null; this.paintStart(); }, { size: 15, fill: 0x5c1f1f }));
  }

  go(room) {
    const st = liveSetup(room, this.D);
    if (st.error) { this.paintStart(st.error); return; }
    this.going = true; this.off?.(); this.off = null;
    this.scene.start('Pro', { duel: { code: room.guest.deck, foe: st.foe, name: room.guest?.name ?? null, live: { code: this.code, role: this.role, seed: room.seed, host: st.host, names: [room.host?.name ?? '방장', room.guest?.name ?? '손님'] } } });
  }
}
