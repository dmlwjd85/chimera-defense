// 덱 대결(1안): 내 대표 덱 코드 만들기 · 친구 덱 코드 넣기 · 전적. 서버 없이 코드만 주고받음.
// 덱은 싱글 스토리에서 해금한 동물만(모두 기본 성체). 2026-12-26부터 대결은 하늘섬 한 판(scenes/pro/ProScene.js): 밴픽 → 세 갈래 길 → 한타.
import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import { PAL, BORDER } from './tokens.js';
import Phaser from 'phaser';
import { button, title, style, panel, cardImage, speciesImage, unitToken } from './ui.js';
import { buildData } from '../logic/data.js';
import { writeSave } from '../logic/meta.js';
import { myDuelDeck, myDuelBench, encodeDeck, decodeDeck, PLANS, foeLabel, myCompanions, duelCompanion, presetFoes } from '../logic/duel.js';
import { companionInst } from '../logic/gauntlet.js';
import { rosterPool } from '../logic/meta.js';
import { BENCH_MAX } from '../logic/duelRules.js';
import { PLAN } from '../logic/pro/advice.js';
import { sfx } from './sfx.js';
import { queueMotionSheets } from './rigs.js';

const PLAN_LABEL = Object.fromEntries(PLANS.map((p) => [p, `${PLAN[p].icon} ${PLAN[p].name}`]));   // 하늘섬 한타 작전 이름

export default class DuelScene extends Phaser.Scene {
  constructor() { super('Duel'); }

  // 덱·동행 초상화용 도트 시트(아직 안 불러온 것만). 실패해도 글자 표시로 넘어감
  preload() {
    try {
      const D = buildData(this.registry.get('raw')), S = this.registry.get('save');
      const ids = [...myDuelDeck(S, D).map((u) => u.id), ...(rosterPool(S, D) ?? D.units.map((u) => u.id)), ...myCompanions(S, D).flatMap((c) => c.kind === 'chimera' ? [c.id, ...(D.recipeById[c.id]?.parts ?? [])] : [c.id])];
      queueMotionSheets(this, ids);
    } catch (e) { console.warn('duel sheets', e); }
  }

  create(d) {
    this.D = buildData(this.registry.get('raw'));
    this.S = this.registry.get('save');
    this.S.duel ??= { wins: 0, losses: 0, foes: {}, plan: 'front' };
    this.cameras.main.setBackgroundColor('#101820');
    if (this.textures.exists('bg-title')) this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720).setAlpha(0.3);
    helpButton(this, 201 + fsGap(24), 36, 'duel');
    title(this, 640, 40, '⚔ 덱 대결', 34);
    this.add.text(640, 78, '선수를 뽑고(밴픽), 하늘섬에서 키우고, 훈수 한마디로 한타를 이겨요', style(15, '#d8d2c2')).setOrigin(0.5);
    this.layer = [];
    this.paint(d?.last ?? null);
    button(this, 120, 686, 180, 44, '← 지도', () => this.scene.start('StageSelect'));
    button(this, 640, 686, 240, 48, '🏅 서버 등수', () => this.scene.start('Ladder'), { size: 18, fill: 0x3a7bd5 });
    button(this, 1010, 686, 300, 48, '📡 실시간 대결 (방 번호)', () => this.scene.start('LiveDuel'), { size: 18, fill: 0x8a3a14, stroke: PAL.gold });
  }

  /** 데려가기 고르기(2026-12-10 "데려가기만 도감에서 한 마리"): 도감에 오른 신화급·키메라를 그림으로 늘어놓고 눌러서 하나 */
  pickCompanion(last) {
    const { D, S } = this, comps = myCompanions(S, D), cur = duelCompanion(S, D);
    if (!comps.length) return;
    const objs = [], add = (o) => { objs.push(o); return o; };
    const close = () => { objs.forEach((o) => o.destroy()); };
    add(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(60).setInteractive()).on('pointerup', close);
    const cols = 6, rows = Math.ceil(comps.length / cols), h = Math.min(560, 120 + rows * 116);
    add(panel(this, 110, 360 - h / 2, 1060, h, { depth: 61, alpha: 1 })); add(this.add.zone(640, 360, 1060, h).setDepth(61).setInteractive());
    const top = 360 - h / 2;
    add(this.add.text(640, top + 26, '📖 도감에서 데려갈 한 마리', style(22, '#ffe6b0')).setOrigin(0.5).setDepth(62));
    comps.slice(0, cols * 4).forEach((c, i) => {
      const x = 640 - ((Math.min(cols, comps.length) - 1) * 168) / 2 + (i % cols) * 168, y = top + 110 + Math.floor(i / cols) * 116, on = cur && cur.kind === c.kind && cur.id === c.id;
      add(this.add.rectangle(x, y, 156, 106, on ? 0x4a3a14 : 0x2a2140, 1).setStrokeStyle(2, on ? PAL.gold : 0x6a5a8a).setDepth(62).setInteractive({ useHandCursor: true }))
        .on('pointerup', () => { S.duel.companion = { kind: c.kind, id: c.id }; this.save(); close(); this.paint(last); sfx('click'); });
      const inst = companionInst(D, c);
      if (inst) { const t = add(unitToken(this, { ...inst, stats: {} }, D)); t.setPosition(x, y - 14).setScale(0.62).setDepth(63); }
      add(this.add.text(x, y + 34, `${c.kind === 'chimera' ? '🧬' : '✨'} ${c.name}`, style(13, on ? '#ffd84d' : '#ffffff')).setOrigin(0.5).setDepth(63));
      if (c.gradeName) add(this.add.text(x, y + 50, c.gradeName, style(11, '#c9b8e8')).setOrigin(0.5).setDepth(63));
    });
    add(button(this, 640, top + h - 30, 160, 40, '닫기', close, { size: 16, fill: 0x3a3f4a })).setDepth?.(63);
  }

  /** 후보 고르기(2026-12-25): 밴픽에 덱과 함께 나오는 동물 둘(2026-12-26) */
  pickBench(slot, last) {
    const { D, S } = this, deck = new Set(myDuelDeck(S, D).map((u) => u.id)), cur = myDuelBench(S, D);
    const list = (rosterPool(S, D) ?? D.units.map((u) => u.id)).filter((id) => !deck.has(id));
    if (!list.length) { this.toast('아직 후보가 없어요. 스토리에서 새 동물을 만나 봐요'); return; }
    const objs = [], add = (o) => { objs.push(o); return o; }, close = () => objs.forEach((o) => o.destroy());
    const cols = 5, rows = Math.ceil(list.length / cols), h = 150 + rows * 128;
    add(this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setDepth(60).setInteractive()).on('pointerup', close);
    add(panel(this, 190, 360 - h / 2, 900, h, { depth: 61, alpha: 1 })); add(this.add.zone(640, 360, 900, h).setDepth(61).setInteractive());
    const top = 360 - h / 2;
    add(this.add.text(640, top + 32, '🔁 밴픽에 같이 나올 후보', style(24, '#ffe6b0')).setOrigin(0.5).setDepth(62));
    list.forEach((id, i) => {
      const x = 640 - ((Math.min(cols, list.length) - 1) * 168) / 2 + (i % cols) * 168, y = top + 126 + Math.floor(i / cols) * 128, at = cur.indexOf(id);
      add(this.add.rectangle(x, y, 156, 118, at >= 0 ? 0x4a3a14 : 0x2a2140, 1).setStrokeStyle(2, at >= 0 ? PAL.gold : 0x6a5a8a).setDepth(62).setInteractive({ useHandCursor: true }))
        .on('pointerup', () => { const nx = [...cur]; if (at >= 0) [nx[at], nx[slot]] = [nx[slot], nx[at]]; else nx[slot] = id; S.duel.bench = nx.filter(Boolean); this.save(); close(); this.paint(last); sfx('click'); });
      const im = speciesImage(this, id, 'adult', x, y - 14, 76); if (im) add(im).setDepth(63);
      add(this.add.text(x, y + 42, D.unitById[id].name, style(17, at >= 0 ? '#ffd84d' : '#ffffff')).setOrigin(0.5).setDepth(63));
    });
    add(button(this, 640, top + h - 32, 160, 44, '닫기', close, { size: 18, depth: 63 }));
  }

  save() { writeSave(this.registry.get('storage'), this.S); }
  toast(msg, color = '#ffd84d') {
    const t = this.add.text(640, 620, msg, style(18, color, { backgroundColor: '#0d1222dd', padding: { x: 14, y: 6 } })).setOrigin(0.5).setDepth(50);
    this.time.delayedCall(1800, () => t.destroy());
  }

  paint(last) {
    this.layer.forEach((o) => o.destroy()); this.layer = [];
    const add = (o) => { this.layer.push(o); return o; };
    const { D, S } = this;
    // ---- 왼쪽: 내 대표 덱 ----
    add(panel(this, 40, 100, 590, 552, { vine: 'leaf' }));
    add(this.add.text(64, 116, '🐾 내 대표 덱 · 모두 기본 성체', style(20, '#ffe6b0')));
    const deck = myDuelDeck(S, D);
    deck.forEach((u, i) => {
      const x = 112 + (i % 3) * 138, y = 186 + Math.floor(i / 3) * 112;
      const im = speciesImage(this, u.id, u.stage, x, y - 14, 76); if (im) add(im);
      add(this.add.text(x, y + 36, `${D.unitById[u.id].stageNames?.adult ?? D.unitById[u.id].name}`, style(14, '#ffffff')).setOrigin(0.5));
    });
    // ---- 후보 둘(2026-12-25): 덱 여섯과 함께 선수 명단이 됨 ----
    const bench = myDuelBench(S, D);
    add(cardImage(this, 478, 131, 132, 222, { rim: 0x58b0ff }));
    add(this.add.text(544, 142, '🔁 후보', style(16, '#8fd3ff')).setOrigin(0.5));
    for (let i = 0; i < BENCH_MAX; i++) {
      const id = bench[i], y = 192 + i * 98;
      if (id) { const im = speciesImage(this, id, 'adult', 544, y - 8, 64); if (im) add(im); add(this.add.text(544, y + 34, D.unitById[id].name, style(15, '#ffffff')).setOrigin(0.5)); }
      else add(this.add.text(544, y, '비어 있음', style(14, '#8899aa')).setOrigin(0.5));
      add(this.add.zone(544, y, 124, 94).setInteractive({ useHandCursor: true })).on('pointerup', () => { sfx('click'); this.pickBench(i, last); });
    }
    // ---- 동행 칸(2026-11-29): 해금한 신화급·키메라 한 마리. 덱 6마리와 따로 한 칸 ----
    const comps = myCompanions(S, D), comp = duelCompanion(S, D);
    add(cardImage(this, 60, 364, 550, 92, comp ? { rim: PAL.gold } : {}));
    add(this.add.text(72, 370, '🤝 데려가기 한 마리 (도감에서 고르기)', style(15, '#ffd84d')));
    if (comp) {
      const inst = companionInst(D, comp);
      const tok = add(unitToken(this, { ...inst, stats: {} }, D)); tok.setPosition(112, 420).setScale(0.85);
      add(this.add.text(160, 396, `${comp.kind === 'chimera' ? `🧬 키메라${comp.gradeName ? ` · ${comp.gradeName}` : ''}` : `✨ 신화급${comp.gradeName ? ` · ${comp.gradeName}` : ''}`} ${comp.name}`, style(17, '#ffffff')));
      add(this.add.text(160, 422, '한타 뒤 훈수로 한 번 불러요 · 쓰러진 친구 자리에 나와요', style(12, '#c9b8e8')));
    } else add(this.add.text(84, 404, comps.length ? '비어 있어요. 📖 도감을 눌러 골라요' : '아직 없어요. 스토리에서 신화급이나 키메라를 만들어 봐요', style(14, '#a89cc0')));
    const bp = add(button(this, 500, 410, 104, 40, '📖 도감', () => this.pickCompanion(last), { size: 16, fill: 0x3a2a5a, stroke: PAL.gold })); bp.setEnabled?.(comps.length > 0);
    const bx = add(button(this, 588, 410, 60, 36, '비우기', () => { S.duel.companion = null; this.save(); this.paint(last); }, { size: 12, fill: 0x4a2a2a })); bx.setEnabled?.(!!comp);
    add(this.add.text(64, 466, '친구가 내 덱과 싸울 때 한타에서 자주 쓰는 작전', style(14, '#d8d2c2')));
    PLANS.forEach((p, i) => add(button(this, 140 + i * 160, 504, 150, 38, (S.duel.plan === p ? '✔ ' : '') + PLAN_LABEL[p], () => { S.duel.plan = p; this.save(); this.paint(last); }, { size: 15, fill: S.duel.plan === p ? 0x5a4a14 : 0x24303f })));
    const code = encodeDeck(deck, S.duel.plan ?? 'front', D, comp, bench);
    add(this.add.text(335, 566, code, style(30, '#9cff6b', { backgroundColor: '#0d1222', padding: { x: 12, y: 6 } })).setOrigin(0.5));
    add(button(this, 335, 622, 200, 38, '📋 코드 복사', async () => { try { await navigator.clipboard.writeText(code); this.toast('복사했어요! 친구에게 알려 주세요'); } catch { this.toast('복사가 안 되면 칠판에 적어 주세요'); } sfx('click'); }, { size: 15, fill: 0x2e5a3a }));
    // ---- 오른쪽: 친구 덱과 싸우기 ----
    add(panel(this, 650, 100, 590, 552, { vine: 'leaf' }));
    add(this.add.text(674, 116, `⚔ 친구 덱과 싸우기   전적 ${S.duel.wins}승 ${S.duel.losses}패`, style(20, '#ffe6b0')));
    if (last) add(this.add.text(674, 150, last.win ? `🎉 방금 대결 승리!${last.score ? ` 처치 ${last.score.join(' : ')}` : ''}` : `😣 방금 대결 패배${last.score ? ` 처치 ${last.score.join(' : ')}` : ''} 선수를 바꿔 다시!`, style(16, last.win ? '#ffd84d' : '#ff8a7a')));
    add(button(this, 945, 196, 300, 46, '➕ 친구 코드 넣기', () => this.addFoe(), { size: 18, fill: 0x3a7bd5 }));
    // 연습 상대 셋(친구 코드 없이도 바로) + 넣은 친구 덱(최근 4개)
    const presets = presetFoes(D), pcodes = new Set(presets.map((p) => p.code));
    const rows = [...presets.map((p) => [p.code, { ...(S.duel.foes?.[p.code] ?? { w: 0, l: 0 }), name: p.name }]), ...Object.entries(S.duel.foes ?? {}).filter(([c]) => !pcodes.has(c)).slice(-4).reverse()];
    if (rows.length === presets.length) add(this.add.text(945, 248 + rows.length * 56 + 10, '친구 코드를 넣으면 여기에 생겨요', style(13, '#8899aa')).setOrigin(0.5, 0));
    rows.forEach(([c, f], i) => {
      const y = 240 + i * 56, dec = decodeDeck(c, D);
      if (i === presets.length) add(this.add.rectangle(945, y - 6, 540, 2, 0x5a6a7a, 0.7));
      add(this.add.text(674, y, f.name ?? foeLabel(c), style(16, '#ffffff')));
      if (!dec.error) dec.deck.forEach((u, k) => { const im = speciesImage(this, u.id, u.stage, 690 + k * 32, y + 32, 28); if (im) add(im); });
      if (!dec.error && dec.companion) { const ci = companionInst(D, dec.companion); if (ci) { const t = add(unitToken(this, { ...ci, stats: {} }, D)); t.setPosition(690 + dec.deck.length * 32 + 6, y + 30).setScale(0.45); } }
      add(this.add.text(900, y + 6, `${f.w}승 ${f.l}패 · ${PLAN_LABEL[dec.plan] ?? ''}`, style(13, '#cfe8ff')));
      add(button(this, 1150, y + 22, 130, 40, '▶ 대결', () => this.fight(c, f.name), { size: 16, fill: 0x8a6a1a, stroke: PAL.gold }));
    });
  }

  /** 친구 코드 넣기(2026-12-09): 폰·앱에서 막히는 window.prompt 대신 화면 위 입력 칸 */
  addFoe() {
    if (this.form) return;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font-family:inherit';
    wrap.innerHTML = `<div style="background:#141a2e;border:2px solid #d4b06a;border-radius:16px;padding:18px 20px;width:min(88vw,420px);color:#fff;box-sizing:border-box">
      <div style="font-size:18px;font-weight:700;margin-bottom:10px;color:#ffe2b8">➕ 친구 덱 코드</div>
      <input data-k="code" placeholder="예: KE3U-0M" autocomplete="off" autocapitalize="characters" spellcheck="false" style="width:100%;box-sizing:border-box;font-size:22px;padding:10px;border-radius:10px;border:1px solid #58b0ff;background:#0d1222;color:#9cff6b;letter-spacing:2px;text-transform:uppercase">
      <input data-k="name" placeholder="친구 이름(안 적어도 돼요)" maxlength="8" style="width:100%;box-sizing:border-box;font-size:16px;padding:8px 10px;margin-top:8px;border-radius:10px;border:1px solid #3a4656;background:#0d1222;color:#fff">
      <div data-k="err" style="min-height:20px;margin-top:6px;font-size:14px;color:#ff8a7a"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px">
        <button data-k="no" style="font-size:16px;padding:9px 16px;border-radius:10px;border:0;background:#3a3f4a;color:#fff">취소</button>
        <button data-k="ok" style="font-size:16px;padding:9px 18px;border-radius:10px;border:0;background:#3a7bd5;color:#fff;font-weight:700">넣기</button></div></div>`;
    document.body.appendChild(wrap);
    const q = (k) => wrap.querySelector(`[data-k="${k}"]`);
    const kb = this.input.keyboard; if (kb) kb.enabled = false;
    const close = () => { wrap.remove(); this.form = null; if (kb) kb.enabled = true; };
    this.form = wrap;
    this.events.once('shutdown', () => { if (this.form) close(); });
    const ok = () => {
      const r = decodeDeck(q('code').value, this.D);
      if (r.error) { q('err').textContent = r.error; sfx('down'); return; }
      const code = encodeDeck(r.deck, r.plan, this.D, r.companion, r.bench), name = q('name').value.trim().slice(0, 8) || null;
      this.S.duel.foes[code] ??= { w: 0, l: 0, name };
      if (name) this.S.duel.foes[code].name = name;
      close(); this.save(); this.paint(null); this.toast('친구 덱을 넣었어요! ▶ 대결'); sfx('click');
    };
    q('ok').onclick = ok; q('no').onclick = close;
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
    wrap.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); if (e.key === 'Escape') close(); });
    setTimeout(() => q('code').focus(), 50);
  }

  fight(code, name = null) {
    const r = decodeDeck(code, this.D);
    if (r.error) { this.toast(r.error, '#ff8a7a'); return; }
    this.scene.start('Pro', { duel: { code, foe: r, name: name ?? this.S.duel.foes[code]?.name ?? null } });
  }
}
