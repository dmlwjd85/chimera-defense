// 밴픽 화면(2026-12-26 "롤 밴픽할 때 다들 소규모 전투와 대규모 한타를 염두에 두고 하잖아"): 서로 하나씩 금지 → 번갈아 다섯을 고름.
// 고를 때마다 두 팀의 초반 싸움·한타·성장·기습 막대가 바뀌고, 고른 동물이 상대의 누구를 이기는지 보임. 규칙은 logic/pro/draft.js
import { button, panel, cardImage, speciesImage, style, titleStyle, dotIcon, pxBox, title } from '../ui.js';
import { sfx } from '../sfx.js';
import { phoneLayout } from '../../logic/reading.js';
import { KIT, JOB } from '../../logic/pro/kit.js';
import * as F from '../../logic/pro/draft.js';
import { assignLanes } from '../../logic/pro/sim.js';
import { TEAM, TEAM_TXT } from './proUnit.js';
const INKT = { stroke: '#120a18', strokeThickness: 4 }, BAR = [['lane', '🌱 초반 싸움'], ['fight', '⚔ 한타'], ['late', '⭐ 성장'], ['gank', '🌫 기습']], LANE = { top: '윗길', mid: '가운데', bot: '아랫길' };

export class ProDraft {
  /** o = { d 밴픽 상태, me 내 쪽, cpu 상대가 컴퓨터인가, send(무엇, 값) 실시간 보내기, done(picks) } */
  constructor(sc, o) { Object.assign(this, o); this.sc = sc; this.o = []; this.sel = null; this.t0 = 0; this.paint(); this.next(); }
  add(q) { if (q) this.o.push(q); return q; }
  clear() { this.o.forEach((q) => q.destroy?.()); this.o = []; }
  get turn() { return F.turnOf(this.d); }
  get mine() { return this.turn === 'ban' ? this.d.bans[this.me] == null && !this.sentBan : this.turn === this.me; }
  /** 차례가 바뀔 때마다: 추천을 먼저 골라 두고, 상대가 컴퓨터면 잠깐 고민한 뒤 고름 */
  next() {
    const { d, me, sc } = this, f = 1 - me; this.left = 25; this.gen = (this.gen ?? 0) + 1; const gen = this.gen, later = (ms, fn) => sc.time.delayedCall(ms, () => { if (gen === this.gen && !this.over) fn(); });
    if (this.turn == null) return this.finish();
    this.sel = this.turn === 'ban' ? F.suggestBan(d, me) : this.turn === me ? F.suggest(d, me) : null; this.paint();
    if (this.cpu && this.turn === f) later(750 + ((d.n * 317) % 500), () => { F.pick(d, F.cpuChoose(d, f)); sfx('summon', -6); this.pop = [f, d.picks[f].length - 1]; this.next(); });
  }
  act() {
    if (!this.mine || !this.sel || this.over) return; const { d, me } = this; sfx('click');
    if (this.turn === 'ban') { if (this.cpu) { F.ban(d, me, this.sel); F.ban(d, 1 - me, F.cpuBan(d, 1 - me)); sfx('down'); this.next(); } else { this.sentBan = this.sel; this.send('ban', this.sel); this.paint(); } return; }
    if (this.cpu) { if (F.pick(d, this.sel)) { sfx('summon'); this.pop = [me, d.picks[me].length - 1]; this.next(); } } else if (!this.sentPick || this.sentPick !== d.n + 1) { this.sentPick = d.n + 1; this.send('pick', { n: d.n, id: this.sel }); }
  }
  /** 실시간: 방에 올라온 금지·고르기를 순서대로 넣음(두 기기가 같은 차례로 같은 상태) */
  sync(r) {
    const { d } = this; if (this.over) return; let ch = false; if (this.turn === 'ban' && r.ban?.h && r.ban?.g) { F.ban(d, 0, r.ban.h); F.ban(d, 1, r.ban.g); if (d.bans.some((b) => b == null)) { d.bans[0] ??= d.pools[1][0].id; d.bans[1] ??= d.pools[0][0].id; } sfx('down'); ch = true; }
    while (this.turn === 0 || this.turn === 1) { const id = r.pk?.[d.n], s = this.turn; if (!id) break; if (!F.pick(d, id)) F.pick(d, F.suggest(d, s)); sfx('summon', -3); this.pop = [s, d.picks[s].length - 1]; ch = true; }
    if (ch) this.next();
  }
  tick(dt) { if (this.over || this.cpu) return; this.left -= dt; const k = Math.max(0, Math.ceil(this.left)); if (this.clock?.scene && this.clock.text !== `⏱ ${k}`) this.clock.setText(`⏱ ${k}`); if (this.left <= 0 && this.mine) this.act(); if (this.left < -20) { this.left = 99; this.gone?.(); } }
  finish() {
    this.over = true; this.paint(); const { sc, d } = this; sfx('boss'); const b = this.add(sc.add.text(640, 318, '선수 입장!', titleStyle(60, '#ffe066', { strokeThickness: 9 })).setOrigin(0.5).setDepth(50).setScale(1.6).setAlpha(0)); sc.tweens.add({ targets: b, scale: 1, alpha: 1, duration: 240, ease: 'Back.out' }); this.done(d.picks);
  }
  prey(a, b) { return !!this.d.prey[a]?.[b]; }
  paint() {
    const { sc, d, me } = this, D = sc.D, nm = (id) => D.unitById[id].name, turn = this.turn; this.clear(); const ph = phoneLayout() ? 3 : 0;   // 휴대폰은 글자를 한 단계 크게
    this.add(sc.add.rectangle(640, 360, 1280, 720, 0x140e22, 0.62));
    const head = this.over ? '고르기가 끝났어요' : turn === 'ban' ? (this.sentBan ? '친구가 금지할 동물을 고르고 있어요' : '🚫 상대 선수 하나를 금지해요') : turn === me ? `내 차례! 선수를 골라요 (${d.picks[me].length + 1}/5)` : `${sc.names[1 - me]} 차례예요…`;
    this.add(title(sc, 640, 34, head, 34)); this.clock = !this.cpu && !this.over ? this.add(sc.add.text(1100, 34, `⏱ ${Math.ceil(this.left)}`, titleStyle(28, '#ffe066')).setOrigin(0.5)) : null;
    // 두 팀 줄: 왼쪽 0편 · 오른쪽 1편(경기 화면과 같은 쪽)
    for (const s of [0, 1]) {
      const x0 = s ? 1048 : 16, lanes = d.picks[s].length === 5 ? assignLanes(d.picks[s]) : null; this.add(panel(sc, x0, 66, 216, 646, { vine: 'leaf', alpha: 0.95 })); this.add(sc.add.text(x0 + 108, 90, sc.names[s], titleStyle(22, TEAM_TXT[s])).setOrigin(0.5)).setScale(1); { const t = this.o.at(-1); t.setScale(Math.min(1, 190 / t.width)); }
      for (let i = 0; i < 5; i++) {
        const id = d.picks[s][i], y = 146 + i * 76, now = turn === s && i === d.picks[s].length; this.add(cardImage(sc, x0 + 12, y - 35, 192, 70, { rim: now ? 0xffe066 : TEAM[s], sel: now, sunk: !id })); if (!id) { this.add(sc.add.text(x0 + 108, y, now ? '고르는 중…' : '', style(18, '#ffe066', INKT)).setOrigin(0.5)); continue; }
        const im = this.add(speciesImage(sc, id, 'adult', x0 + (s ? 168 : 48), y - 2, 62)); if (im && s) im.setFlipX(true); const tx = s ? x0 + 128 : x0 + 88, ox = s ? 1 : 0; this.add(sc.add.text(tx, y - 14, nm(id), style(20 + ph, '#ffffff', INKT)).setOrigin(ox, 0.5)); this.add(sc.add.text(tx, y + 13, `${JOB[KIT[id].job].icon} ${lanes ? LANE[lanes[i]] : KIT[id].role}`, style(17 + ph, lanes ? '#ffe066' : '#d6c4ad', INKT)).setOrigin(ox, 0.5));
        if (this.pop && this.pop[0] === s && this.pop[1] === i && im) { const k = im.scaleX, q = im.scaleY; im.setScale(k * 1.7, q * 1.7).setAlpha(0.2); sc.tweens.add({ targets: im, scaleX: k, scaleY: q, alpha: 1, duration: 260, ease: 'Back.out' }); }
      }
      // 팀 힘 막대: 고르는 동물을 넣어 본 값은 밝게
      const ids = d.picks[s], pv = turn === s && s === me && this.sel ? [...ids, this.sel] : ids, A = F.teamStats(ids), B = F.teamStats(pv), g = this.add(sc.add.graphics());
      BAR.forEach(([k, t], i) => { const y = 536 + i * 40; this.add(sc.add.text(x0 + 14, y, t, style(17 + ph, '#f0e2cc', INKT)).setOrigin(0, 0.5)); g.fillStyle(0x120a18, 1); pxBox(g, x0 + 14, y + 12, 188, 11, 3); const w = (v) => Math.round(184 * Math.min(1, v)); g.fillStyle(0xffffff, 0.75).fillRect(x0 + 16, y + 14, w(B[k]), 7); g.fillStyle(TEAM[s], 1).fillRect(x0 + 16, y + 14, Math.min(w(A[k]) || 0, w(B[k])), 7); });
    } this.pop = null;
    // 선수 명단 둘: 위 = 상대, 아래 = 나
    const card = (s, i, id, hire, y, big) => {
      const n = d.pools[s].length, w = big ? 92 : 84, h = big ? 124 : 96, x = 640 - ((n - 1) * (w + 6)) / 2 + i * (w + 6), ban = d.bans[1 - s] === id, used = d.picks[s].includes(id), can = !this.over && (turn === 'ban' ? s !== me && !this.sentBan : turn === me && s === me && !ban && !used), on = this.sel === id && (turn === 'ban' ? s !== me : s === me) && !this.over;
      const c = this.add(cardImage(sc, x - w / 2, y - h / 2, w, h, { rim: on ? 0xffe066 : can ? TEAM[s] : 0x5a4a6a, sel: on, on: !ban && !used })); void c; const im = this.add(speciesImage(sc, id, 'adult', x, y - (big ? 16 : 12), big ? 74 : 58)); if (im) im.setAlpha(ban ? 0.25 : used ? 0.35 : 1).setFlipX(s === 1);
      const t = this.add(sc.add.text(x, y + h / 2 - (big ? 34 : 18), nm(id), style((big ? 18 : 17) + ph, '#ffffff', INKT)).setOrigin(0.5)); t.setScale(Math.min(1, (w - 8) / t.width)); if (big) this.add(sc.add.text(x, y + h / 2 - 14, `${JOB[KIT[id].job].icon}${KIT[id].role}`, style(16 + ph, '#ffeccc', INKT)).setOrigin(0.5));
      if (hire) this.add(sc.add.text(x - w / 2 + 4, y - h / 2 + 2, '용병', style(14, '#ffd84d', INKT)));
      if (ban) { const b = this.add(dotIcon(sc, '🚫', x, y - 12, big ? 60 : 50)); void b; } if (used) this.add(sc.add.text(x, y - 10, '출전', titleStyle(20, TEAM_TXT[s])).setOrigin(0.5));
      if (s === me && !ban && !used && !this.over && turn !== 'ban') { const good = d.picks[1 - s].some((e) => this.prey(id, e)), bad = d.picks[1 - s].some((e) => this.prey(e, id)); if (good || bad) this.add(sc.add.text(x + w / 2 - 3, y - h / 2 + 1, `${good ? '👍' : ''}${bad ? '😱' : ''}`, style(20)).setOrigin(1, 0)); if (F.suggest(d, me) === id && turn === me) this.add(sc.add.text(x, y - h / 2 - 9, '추천', style(17, '#ffe066', INKT)).setOrigin(0.5)); }
      if (turn === 'ban' && s !== me && F.suggestBan(d, me) === id) this.add(sc.add.text(x, y - h / 2 - 9, '까다로워요', style(16, '#ff9c8a', INKT)).setOrigin(0.5));
      this.add(sc.add.zone(x, y, w + 4, h + 4).setInteractive({ useHandCursor: can })).on('pointerdown', () => { if (this.over) return; if (!can) { this.look = this.look === id ? null : id; this.paint(); return; } this.look = null; if (this.sel === id) return; this.sel = id; sfx('click'); this.paint(); });
    };
    this.add(sc.add.text(640, 76, `${sc.names[1 - me]} 선수들`, style(18, TEAM_TXT[1 - me], INKT)).setOrigin(0.5)); d.pools[1 - me].forEach((p, i) => card(1 - me, i, p.id, p.hire, 150, false)); d.pools[me].forEach((p, i) => card(me, i, p.id, p.hire, 556, true)); this.add(sc.add.text(640, 470, '내 선수들', style(18, TEAM_TXT[me], INKT)).setOrigin(0.5).setVisible(turn !== me));
    // 가운데: 고른 동물 설명
    const id = this.look ?? this.sel ?? d.picks[1 - me].at(-1) ?? null; this.add(panel(sc, 246, 212, 788, 240, { alpha: 0.95, vine: false }));
    if (id && !this.over) {
      const K = KIT[id], U = D.unitById[id], im = this.add(speciesImage(sc, id, 'spirit', 338, 322, 150)); void im; this.add(sc.add.text(338, 232, U.name, titleStyle(26, '#ffe9b8')).setOrigin(0.5, 0)); this.add(sc.add.text(338, 424, `${JOB[K.job].icon} ${JOB[K.job].name} · ${K.role}`, style(19 + ph, '#bfe6ff', INKT)).setOrigin(0.5));
      const row = (y, ic, t, l, c) => { const i = this.add(dotIcon(sc, ic, 452, y + 12, 30)); void i; this.add(sc.add.text(476, y, t, style(21 + ph, c, INKT))); const q = this.add(sc.add.text(476, y + 27, l, style(18 + ph, '#f0e2cc'))); q.setScale(Math.min(1, 540 / q.width)); }; row(226, '⚡', K.skill.name, K.skill.line, '#9fe0ff'); row(288, '🌟', `${U.stageNames?.spirit ?? U.name}의 필살기 · ${K.ult.name}`, K.ult.line, '#ffe066');
      const foes = d.picks[1 - me].length ? d.picks[1 - me] : d.pools[1 - me].map((p) => p.id), G = foes.filter((e) => this.prey(id, e)).map(nm), B = foes.filter((e) => this.prey(e, id)).map(nm), of = turn === 'ban' ? '우리' : '상대', G2 = turn === 'ban' ? d.pools[me].map((p) => p.id).filter((e) => this.prey(id, e)).map(nm) : G, B2 = turn === 'ban' ? d.pools[me].map((p) => p.id).filter((e) => this.prey(e, id)).map(nm) : B;
      const l1 = G2.length ? `👍 ${of} ${G2.join('·')}에게 강해요` : '', l2 = B2.length ? `😱 ${of} ${B2.join('·')}에게 약해요` : ''; const q = this.add(sc.add.text(452, 366, [l1, l2].filter(Boolean).join('   ') || `📈 ${JOB[K.job].xp}`.replace('📈', '⭐'), style(19 + ph, '#fff3d6', INKT)).setOrigin(0, 0.5)); q.setScale(Math.min(1, 566 / q.width));
      const g = this.add(sc.add.graphics()); BAR.forEach(([k, t], i) => { const x = 452 + i * 144; this.add(sc.add.text(x, 402, t, style(16 + ph, '#d6c4ad', INKT)).setOrigin(0, 0.5)); for (let j = 0; j < 5; j++) { g.fillStyle(0x120a18, 1).fillRect(x + j * 24, 418, 22, 12); g.fillStyle(j < K[k] ? 0xffc23c : 0x3f2a56, 1).fillRect(x + 1 + j * 24, 419, 20, 10); } });
    } else if (this.over) { this.add(sc.add.text(640, 400, '윗길 하나, 가운데 둘, 아랫길 둘로 나눠 서요', style(22, '#fff3d6', INKT)).setOrigin(0.5)); } else this.add(sc.add.text(640, 330, turn === 'ban' ? '…' : `${sc.names[1 - me]}의 선택을 지켜봐요`, style(24, '#d6c4ad', INKT)).setOrigin(0.5));
    const note = F.teamNote(d.picks[me]); if (!this.over && turn !== 'ban' && note && d.picks[me].length >= 2) this.add(sc.add.text(640, 476, `💡 ${note}`, style(19, '#ffca8b', INKT)).setOrigin(0.5));
    if (this.mine && this.sel) this.add(button(sc, 640, 672, 380, 64, turn === 'ban' ? `🚫 ${nm(this.sel)} 금지하기` : `${nm(this.sel)} 고르기`, () => this.act(), { size: 26, variant: turn === 'ban' ? 'danger' : 'primary' }));
  }
}
