import { wardArt } from './manaArt.js';
// 성문 대 차원문의 그림(2026-12-26). 규칙은 logic/siege.js. 문 그림 네 단계 · 문 때리기 · 두 문 체력 막대 · 싸우며 교체하는 대기열.
import { stepGait, lockClip } from '../logic/gait.js';
import { aimAt } from '../logic/aim.js';
import { siegeOn, sieging, gateFrac, ready, swapBlock, swapTarget, sneakBlock, sneakOpen, swapWait } from '../logic/siege.js';
import { swapBench, sneakOut, guardGate, styleOf } from '../logic/gauntlet.js';
import { speciesImage, style, titleStyle } from './ui.js';
import { strikeFor, attackClip } from './animalMotion.js';
import { flyShot, muzzle, shotClip, shotOf } from './shots.js';
import { FALL } from '../logic/bossAwe.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';
import META from './siegeMeta.js';

const CELL = 4 / 3, SPAN = 300;
/** 전선이 밀린 만큼 무리 전체가 옮겨 가는 폭(px) */
export const lineShiftX = (s) => (siegeOn(s) ? s.hanta.line * SPAN : 0);
/** 문을 치는 자리(발 높이). 근접은 문 앞에 부채꼴로, 쏘는 친구는 조금 떨어져서. room = 크게 보이는 만큼 두 겹으로 벌림(0~1) */
const FRONT = [[0, 474], [-44, 556], [-30, 396], [-128, 520], [-118, 432], [-196, 560]], BACK = [[0, 440], [-34, 548], [-96, 378], [-112, 500], [-190, 430], [-200, 566]];
export function siegeSpot(s, side, x, st, room = 0) {
  const ids = [...s.hanta.siegers[side]], i = Math.max(0, ids.indexOf(x.uid ?? x.eid)), far = st === 'ranged' || st === 'support', row = [470, 530, 412, 556, 380, 500][i % 6];
  const x0 = far ? 812 - (i % 2) * 34 : 968 - (i % 2) * 34, y0 = far ? row - 14 : row; if (side === 'e') return { x: 1254 - x0, y: y0 };
  // 근접과 원거리를 따로 세어 앞뒤 두 겹으로(크게 보일 때 한 줄에 몰려 겹치지 않게)
  const k = ids.slice(0, i).filter((id) => { const u = s.field.find((q) => q.uid === id), r = u?.stats?.range ?? 1; return (r > 1) === far; }).length % 6, [dx, y1] = (far ? BACK : FRONT)[k];
  return { x: x0 + ((far ? 742 : 960) + dx - x0) * room, y: y0 + (y1 - y0) * room };
}
/** 문을 막아설 자리: 문과 털러 온 친구 사이 */
export function guardSpot(s, side) { const q = s.hanta.sneak[side === 'u' ? 'e' : 'u']; return { x: side === 'u' ? 236 : 1040, y: (q?.top ? 398 : 540) + 2 }; }
/** 빈집털이 길: 위나 아래 가장자리를 따라 살금살금 돌아 문 옆으로. null = 제 편으로 돌아가는 중 */
export function sneakSpot(s, side, x) {
  const q = s.hanta.sneak[side]; if (q.phase === 'back') return null; const u = side === 'u', end = u ? 984 : 268, edge = q.top ? 334 : 572, k = (s.time - q.at) / s.hanta.H.siege.sneak.go; q.x0 ??= Math.max(250, Math.min(1050, 640 + lineShiftX(s) + (u ? -210 : 210)));
  if (q.phase === 'hit' || k > 0.86) return { x: end + (q.guard ? (u ? -46 : 56) : 0), y: q.top ? 398 : 540 }; return k < 0.18 ? { x: q.x0, y: edge } : { x: q.x0 + (end - q.x0) * Math.min(1, (k - 0.18) / 0.62), y: edge };
}
export const gateKey = (id) => 'gates-' + id;
export const queueGates = (sc, id) => { if (META[id] && !sc.textures.exists(gateKey(id))) sc.load.image(gateKey(id), `assets/hanta/gates-${id}.webp`); };
/** 문이 맞는 자리(화면) */
const AT = { u: { x: 150, y: 392 }, e: { x: 1092, y: 380 } }, HIGH = { 'stage-11': { x: 118, y: 322 } };      // 11스테이지 성문은 돌계단 위
const gateSpot = (sc, side) => (side === 'u' && HIGH[sc.stageId]) || AT[side];

export class SiegeStage {
  constructor(sc, id, call) {
    this.sc = sc; this.call = call; this.gates = {}; this.leaving = []; const M = META[id], key = gateKey(id);
    if (M && sc.textures.exists(key)) {
      const tex = sc.textures.get(key); tex.setFilter(1);
      for (const side of ['u', 'e']) { M[side].f.forEach(([x, y, w, h], i) => { if (!tex.has(side + i)) tex.add(side + i, 0, x, y, w, h); }); const [cx, cy] = M[side].at; this.gates[side] = { im: sc.add.image(cx * CELL, cy * CELL, key, side + 0).setOrigin(0).setScale(CELL).setDepth(-8), x: cx * CELL, y: cy * CELL, stage: 0, shake: 0 }; }
      for (const o of sc.landmarks ?? []) o?.setVisible(false);
    }
    this.cards = []; this.tray = sc.add.graphics().setDepth(1801);
    this.bars = sc.add.graphics().setDepth(1803);
    // 몰래 오는 적을 누르는 자리(적을 따라다님)와 작은 글
    this.spy = sc.add.zone(0, 0, 130, 140).setDepth(1795).setInteractive({ useHandCursor: true }).setVisible(false); this.spy.on('pointerdown', (p, a, b, e) => { e?.stopPropagation?.(); this.callTank(); });
    this.hush = { u: this.whisper('#bfffd6'), e: this.whisper('#ffc9f2') }; this.ring = sc.add.graphics().setDepth(1698); sc.motionFX?.floor?.add(this.ring); this.beam = sc.add.graphics().setDepth(1697).setBlendMode('ADD');
  }
  get s() { return this.sc.state; }
  whisper(col) { const sc = this.sc; return sc.add.text(0, 0, '살금살금…', style(sc.phone ? 24 : 18, col, { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5).setDepth(1699).setVisible(false); }
  setStage(side, n, loud = true) {
    const g = this.gates[side]; if (!g || g.stage === n) return; const up = n > g.stage; g.stage = n; g.im.setFrame(side + n);
    if (side === 'e' && this.sc.portalSwirl) this.sc.portalSwirl.g.setVisible(n < 3);
    if (!loud || !up) return; const sc = this.sc, P = gateSpot(sc, side); g.shake = 1;
    for (let k = 0; k < 3; k++) sc.time.delayedCall(k * 90, () => { sc.fx.burst?.('shard', P.x + (k - 1) * 40, P.y - 90 + k * 50, 4, side === 'u' ? 0xb9c4d6 : 0xc07aff); sc.fx.burst?.('puff', P.x + (1 - k) * 46, P.y + 60, 6, side === 'u' ? 0xd8dde8 : 0x6a4aa0); });
    sc.cameras.main.shake(220, 0.006); sfx('slam'); sfx('shatter', -3);
  }
  /** 보스전에서는 보스가 부서져 흩어진 다음에 차원문이 무너짐(마지막 한 방이 닿기를 기다림, 길어도 4.8초) */
  afterBoss(fn) {
    const sc = this.sc, v = [...sc.eViews.values()].find((x) => x.eRef?.boss); if (!v || !sc.awe?.on) return fn(); this.focus = [v.c.x, v.c.y - 70]; let n = 0;
    const t = sc.time.addEvent({ delay: 60, loop: true, callback: () => { const q = sc.awe.out; if (++n < 80 && v.c?.scene && (!v.dying || q && q.t < FALL.gate)) return; t.remove(); if (sc.sys?.isActive()) fn(); } });
  }
  /** 문이 무너짐 */
  fall(side) {
    const sc = this.sc, P = gateSpot(sc, side); this.setStage(side, 3); if (!sc.awe?.fell) sc.cameras.main.flash(180, 255, 244, 220); sc.cameras.main.shake(620, 0.013); vibe([60, 50, 120]); sfx('bigKill'); sfx('meteor'); this.focus = [P.x, P.y - 30];
    for (let k = 0; k < 7; k++) sc.time.delayedCall(k * 80, () => { const x = P.x + (Math.random() - 0.5) * 190, y = P.y + (Math.random() - 0.6) * 210; sc.fx.impact?.(x, y, side === 'u' ? 0xffb45a : 0xd78aff, 1.6); sc.fx.burst?.('shard', x, y, 5, side === 'u' ? 0xaab4c6 : 0xb06cff); sc.fx.burst?.('puff', x, y + 40, 8, 0xe6ecf6); });
    sc.fx.ring?.(P.x, P.y, side === 'u' ? 'gold' : 'purple', 4.5, 620);
  }
  on(ev) {
    const sc = this.sc, s = this.s;
    if (ev.type === 'encStart') { this.focus = null; this.lagu = this.lage = 1; for (const k of ['u', 'e']) this.setStage(k, 0, false); this.freeLeaving(); return; }
    if (!siegeOn(s)) return;
    if (ev.type==='volley' && ev.how!=='hit') {
      const left=gateSpot(sc,'u'), right=gateSpot(sc,'e');
      const h=s.hanta;
      const stop=()=>{
        if(!sc.sys?.isActive() || sc.state.hanta!==h || sc.state.phase!=='fight')return;
        if(ev.how==='barrier') wardArt(sc,left.x+130,left.y-50);
        sc.fx.impact?.(left.x+130,left.y-50,0x79ffda,1.05);
        sfx('shield',-5);
      };
      if(!flyShot(sc,'violet',[right.x-34,right.y-48],[left.x+130,left.y-50],{big:true,onHit:stop}))stop();
    }
    if (ev.type === 'gateHit') drawGateHit(sc,ev,this.gates[ev.side]);
    else if (ev.type === 'gateCrack') { sc.time.delayedCall(320, () => this.setStage(ev.side, ev.stage)); if (ev.side === 'u') this.call('성문이 흔들려요!', '#ff9a8a', 56); }
    else if (ev.type === 'wave') { this.call('적의 추가 병력!', '#dcb4ff', 60); sfx('bossSummon'); vibe(40); const P = AT.e; for (let k = 0; k < 3; k++) sc.time.delayedCall(k * 130, () => { sc.fx.ring?.(P.x - 10, P.y + 20, 'purple', 1.6 + k * 0.8, 460); sc.fx.burst?.('rise', P.x, P.y + 40, 8, 0xb06cff); }); sc.cameras.main.shake(260, 0.006); }
    else if (ev.type === 'sortie') this.sortie(ev);
    else if (ev.type === 'sneak') { if (ev.side === 'u') { const u = s.field.find((q) => q.uid === ev.uid); sfx('gust'); sc.toast(`${u?.stats.name ?? ''} 차원문 털러 출발!`, '#bfffd6'); } }
    else if (ev.type === 'eyes') this.eyes(ev);
    else if (ev.type === 'guard') this.guard(ev);
    else if (ev.type === 'sneakIn') { if (ev.side === 'e') { if (!s.hanta.sneak.e?.guard) this.call('성문이 털려요! 톡 눌러 탱커를!', '#ff9ad8', 50); sfx('weak'); vibe([30, 40, 30]); } else { this.call('차원문을 털어요!', '#a8ffcf', 56); sfx('coin'); } }
    else if (ev.type === 'sneakSeen') this.seen(ev);
    else if (ev.type === 'encWin') { if (s.hanta.gate.e.hp <= 0) {
      if (s.hanta.broken) this.fall('e');
      else this.afterBoss(() => this.fall('e'));
    } }
    else if (ev.type === 'encLose') { if (s.hanta.gate.u.hp <= 0) this.fall('u'); }
  }
  viewOf(side, id) { return (side === 'u' ? this.sc.uViews : this.sc.eViews).get(id); }
  /** 어그로(2026-12-26 "빈집털이는 어그로 엄청 끄는 행동이야. 다 쳐다보게 해줘"): 상대가 한꺼번에 '!' 하고 돌아보고, 눈길이 그 친구에게 쏠림 */
  eyes(ev) {
    const sc = this.sc, mine = ev.side === 'u', v = this.viewOf(ev.side, mine ? ev.uid : ev.eid), foes = [...(mine ? sc.eViews : sc.uViews).values()].filter((w) => w.c?.scene && w.c.visible && !w.dying && !w.onBench && !((mine ? w.eRef?.hp : w.uRef?.hp) <= 0) && !w.uRef?.down); if (!v?.c?.scene) return;
    this.gazeAt = sc.time.now; this.gazers = foes.map((w, i) => ({ w, late: i * 55 })); sfx('weak'); vibe([20, 30, 20]); sc.cameras.main.shake(140, 0.004);
    foes.forEach((w, i) => sc.time.delayedCall(i * 55, () => { if (!w.c?.scene) return; w.glance = sc.time.now + 750; const o = sc.add.text(w.c.x, w.c.y - 86, '!', titleStyle(sc.phone ? 56 : 46, mine ? '#ff7a5c' : '#ffe066', { stroke: '#140c22', strokeThickness: 9 })).setOrigin(0.5, 1).setDepth(1702).setScale(0.2); sc.tweens.add({ targets: o, scale: 1.15, duration: 130, ease: 'Back.out' }); sc.tweens.add({ targets: o, alpha: 0, y: o.y - 18, delay: 620, duration: 240, onComplete: () => o.destroy() }); }));
    this.call(mine ? '모두 쳐다봐요!' : '저기 성문을 털러 와요!', mine ? '#ffb4a0' : '#ff9ad8', 50);
    if (!mine) sc.hintOnce?.('guard', '💡 성문을 터는 적을 톡! 탱커가 달려가 막아요');
  }
  /** 막으러 나선 탱커 */
  guard(ev) {
    const sc = this.sc, mine = ev.side === 'u', v = this.viewOf(ev.side, mine ? ev.uid : ev.eid); if (!v?.c?.scene) return; sc.landDash(v); v.lunge = v.wind = v.drive = v.kick = v.near = null; v.sumo = null; const r = v.rig?.inst; if (r) { r.timeScale = 1; r.play('idle', { loop: true }); }
    sfx('drum'); sc.fx.ring?.(v.c.x, v.c.y + 24, mine ? 'gold' : 'purple', 1.5, 380); sc.say?.(v.c.x, v.c.y - 116, mine ? '내가 막을게!' : '어딜!', mine ? '#ffe066' : '#ffb4a0', { size: 22, force: true });
  }
  /** 막힘·물러남 */
  seen(ev) {
    const sc = this.sc, mine = ev.side === 'u', v = this.viewOf(ev.side, mine ? ev.uid : ev.eid); if (!v?.c?.scene) return; if (ev.how !== 'tank') { sc.say?.(v.c.x, v.c.y - 116, mine ? '아야, 물러나자!' : '으악!', '#ffd0c0', { size: 20, force: true }); return; }
    const w = this.viewOf(mine ? 'e' : 'u', ev.guard), r = w?.rig?.inst, away = mine ? -1 : 1, gx = Math.max(196, Math.min(1090, v.c.x - away * 88)), far = !!w?.c?.scene && Math.hypot(w.c.x - gx, w.c.y - v.c.y) > 46;
    // 아직 못 닿았으면 마지막은 훌쩍 뛰어들어 문과 그 친구 사이에 내려섬
    if (far) { sc.landDash(w); w.lunge = w.wind = w.drive = w.kick = null; if (r) { r.timeScale = 1; r.play(r.anims.leap ? 'leap' : 'run'); } w.dive = { i: -1, t: 0, segs: [{ d: 0.26, to: [gx, v.c.y + 2], arc: 54 }] }; v.freezeUntil = sc.time.now + 240; }
    sc.time.delayedCall(far ? 250 : 0, () => this.bump(ev, v, w, mine, away));
  }
  /** 몸으로 막아 튕겨 냄 */
  bump(ev, v, w, mine, away) {
    const sc = this.sc, r = w?.rig?.inst; if (!v.c?.scene) return; if (r) { r.timeScale = 1; r.play(r.anims.block ? 'block' : 'attack'); w.goFace = 0; w.guardFace = [away, sc.time.now + 900]; }
    this.call(mine ? '탱커에게 막혔어요!' : '탱커가 막았어요!', mine ? '#ffb4a0' : '#ffe066', 56); sfx('shield'); vibe(40); sc.cameras.main.shake(200, 0.007); const x = w?.c?.scene ? (w.c.x + v.c.x) / 2 : v.c.x; sc.flashShield?.(x, v.c.y - 24, mine ? 0xd78aff : 0xffe066, 520); sc.fx.impact?.(x, v.c.y - 14, mine ? 0xd78aff : 0xffe066, 1.5); v.kick = { t: 0, dur: 0.5, px: away * 84, hop: 34 }; sc.hitReact?.(v, true);
  }
  /** 문을 털러 가는 친구: 처음에는 살금살금, 들키면 불빛 아래 모두의 눈길을 받음. 적이면 눌러서 탱커를 부를 자리를 띄움 */
  drawSneak(on) {
    const sc = this.sc, s = this.s, t = sc.time.now / 1000, g = this.ring.clear(), b = this.beam.clear(); let zone = false;
    for (const k of ['u', 'e']) {
      const q = on ? s.hanta.sneak?.[k] : null, v = q && this.viewOf(k, q.id), live = !!v?.c?.scene && q.phase !== 'back', old = this['ghost' + k], w = this.hush[k], seen = live && q.seen; if (old && old !== v && old.c?.scene) old.c.setAlpha(1); this['ghost' + k] = v ?? null;
      if (v?.c?.scene) v.c.setAlpha(live && !seen ? (k === 'u' ? 0.62 : 0.5) : 1); w.setVisible(live); if (!live) continue; const { x, y } = v.c, foes = k === 'u' ? s.enemies : s.field, n = foes.filter((z) => z.hp > 0 && !z.down && !z.resting).length;
      const say = !seen ? '살금살금…' : k === 'e' ? (q.guard ? '탱커가 가요!' : '톡! 탱커 부르기') : q.guard ? '적 탱커가 와요!' : `👀 ${n}`, col = !seen ? (k === 'u' ? '#bfffd6' : '#ffc9f2') : k === 'e' ? '#ffe066' : '#ffb4a0'; if (this['say' + k] !== say) { this['say' + k] = say; w.setText(say).setColor(col); }
      const low = k === 'e' && y < 400 && x < 420, hop = k === 'e' && seen && !q.guard ? Math.abs(Math.sin(t * 7)) * 8 : 0;      // 왼쪽 위는 딜 미터가 있어 발밑에 적음
      w.setPosition(x + (low ? 26 : 0), low ? y + 78 - hop : y - (seen ? 92 + hop : 74 - Math.sin(t * 5) * 3)).setAlpha(seen ? 1 : k === 'u' ? 0.95 : 0.75);
      if (!seen) { if (Math.floor(t * 4) !== this['step' + k]) { this['step' + k] = Math.floor(t * 4); sc.fx.burst?.('puff', x, y + 32, 1, 0xeaf4ff); } }
      else { const c = k === 'u' ? 0xffd27a : 0xff8ac8, p = 0.8 + 0.2 * Math.sin(t * 7); b.fillStyle(c, 0.17 * p).fillPoints([{ x: x - 16, y: 108 }, { x: x + 16, y: 108 }, { x: x + 74, y: y + 32 }, { x: x - 74, y: y + 32 }], true).fillStyle(c, 0.17 * p).fillPoints([{ x: x - 8, y: 108 }, { x: x + 8, y: 108 }, { x: x + 46, y: y + 32 }, { x: x - 46, y: y + 32 }], true).fillStyle(c, 0.36 * p).fillEllipse(x, y + 32, 148, 44); }
      if (k === 'e') { zone = !q.guard; this.spy.setPosition(x, y - 10); const r = 58 + Math.sin(t * 8) * 5, hot = q.phase === 'hit'; if (zone) g.lineStyle(hot ? 6 : 4, hot ? 0xff5ab4 : 0xffd0f0, hot ? 0.95 : seen ? 0.8 : 0.5).strokeEllipse(x, y + 30, r * 2, r * 0.62); if (hot) { const a = 0.16 + 0.12 * Math.sin(t * 9); g.fillStyle(0xff3b7a, a).fillRect(0, 108, 16, 494); } }
      // 돌아보는 순간: 저마다의 눈에서 그 친구에게로 눈길이 뻗음
      if (seen && this.gazers) { const age = sc.time.now - this.gazeAt; if (age > 900) this.gazers = null; else for (const { w: z, late } of this.gazers) { if (!z.c?.scene || (k === 'u') !== !!z.eRef) continue; const h = Math.max(0, Math.min(1, (age - late) / 160)), a = h * Math.max(0, 1 - Math.max(0, age - 480) / 420), ax = z.c.x, ay = z.c.y - 34, dx = (x - ax) * h, dy = (y - 24 - ay) * h, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 9, ny = dx / d * 9; b.fillStyle(k === 'u' ? 0xff7a5c : 0xffe066, 0.34 * a).fillTriangle(ax, ay, ax + dx + nx, ay + dy + ny, ax + dx - nx, ay + dy - ny); } }
    }
    this.spy.setVisible(zone); if (this.spy.input) this.spy.input.enabled = zone;
  }
  callTank() {
    const sc = this.sc, r = guardGate(this.s); if (r.ok) { vibe(30); sfx('tapCheer'); } else if (r.reason === 'noTank') sc.toast('막을 탱커가 없어요! 대기열에서 탱커를 내보내요');
  }
  sneakWhy() { return sneakBlock(this.s, styleOf); }
  sendSneak() {
    const sc = this.sc; if (sc.opening || sc.lessonHold || sc.detailHold) return; const open = sneakOpen(this.s), r = sneakOut(this.s); if (r.ok && !open) sc.toast('적 탱커가 지키고 있어요. 막힐 수 있어요!', '#ffb4a0');
    if (!r.ok) sc.toast({ cd: '조금 뒤에 다시 보낼 수 있어요', going: '벌써 몰래 가는 중이에요', face: '한타가 벌어지면 보낼 수 있어요', none: '몰래 갈 날쌘 친구가 없어요' }[r.reason] ?? '지금은 보낼 수 없어요');
  }
  /** 나가는 친구는 성문으로 달려 들어가고, 들어오는 친구는 성문에서 뛰어나옴(자리는 GauntletScene이 새 그림을 만들 때) */
  sortie(ev) {
    const sc = this.sc, v = sc.uViews.get(ev.out); sfx(ev.auto ? 'drum' : 'summon'); if (!ev.auto) vibe(20);
    if (v?.c?.scene) { sc.uViews.delete(ev.out); v.lunge = v.kick = v.dash = v.dive = null; if (ev.fell) { sc.fx.burst?.('puff', v.c.x, v.c.y + 20, 10, 0xeef3ff); sc.tweens.add({ targets: v.c, alpha: 0, y: v.c.y - 16, duration: 380, onComplete: () => v.c.destroy() }); } else { this.leaving.push(v); sc.runAnim(v); v.rig?.inst.setFacing?.(-1); if (v.rig?.inst) v.rig.inst.timeScale = 1; } }
    const u = this.s.field.find((q) => q.uid === ev.uid); if (u) sc.time.delayedCall(60, () => sc.fx.ring?.(150, 470, 'gold', 1.4, 420));
  }
  freeLeaving() { for (const v of this.leaving) v.c?.destroy(); this.leaving = []; }
  update(dt) {
    const sc = this.sc, s = this.s, on = siegeOn(s), fight = on && s.phase === 'fight';
    if(this.trio!==!!s.council){
      this.trio=!!s.council;
      for(const g of Object.values(this.gates))g.im.setVisible(!this.trio);
    }
    for (const g of Object.values(this.gates)) { g.shake = Math.max(0, g.shake - dt * 3.2); const a = g.shake > 0.02 ? Math.round(Math.sin(sc.time.now / 18) * 5 * g.shake) : 0; g.im.setPosition(g.x + a, g.y); }
    if (fight && !sc.opening) for (const k of ['u', 'e']) { const f = gateFrac(s, k), n = f > 2 / 3 ? 0 : f > 1 / 3 ? 1 : 2; if (n < (this.gates[k]?.stage ?? 0)) this.setStage(k, n, false); }
    this.leaving = this.leaving.filter((v) => { if (!v.c?.scene) return false; let d = Math.hypot(150 - v.c.x, 470 - v.c.y); const plan = sc.planGait(v, 999, 460, true), k = Math.min(1, 460 * dt / Math.max(1, d)); if (plan) { v.bx = v.c.x; v.by = v.c.y; stepGait(v, 150, 470, dt, plan); v.c.setPosition(v.bx, v.by); lockClip(v.rig.inst, v.gait, v.gaitPhase || 0, 1, v.gaitCycle); } else { v.c.x += (150 - v.c.x) * k; v.c.y += (470 - v.c.y) * k; } d = Math.hypot(150 - v.c.x, 470 - v.c.y); v.c.setDepth(100 + v.c.y); v.rig?.view.update(dt); if (d < 26) { v.c.destroy(); return false; } return true; });
    this.drawBars(fight); this.drawTray(fight && !sc.opening); this.drawSneak(fight && !sc.opening);
  }
  /** 위쪽 띠: 우리 성문 ▮▮▮ 대 ▮▮▮ 차원문. 바깥 끝에서 안쪽으로 차 있고 맞으면 바깥으로 줄어듦 */
  drawBars(on) {
    const sc = this.sc, g = this.bars.clear(); if (!on) return; const F = sc.hud2 ?? { x: 430, w: 520, y: 93 }, h = 16, w = F.w / 2 - 34, y = F.y, s = this.s;
    for (const [k, x, col, hot] of [['u', F.x, 0xffc93c, 0xff6b4a], ['e', F.x + F.w - w, 0xa25cf0, 0xff7ae0]]) {
      const f = gateFrac(s, k), L = (this['lag' + k] = Math.max(f, (this['lag' + k] ?? 1) - 0.006)), left = k === 'u';
      g.fillStyle(0x140c22, 1).fillRoundedRect(x - 3, y - h / 2 - 3, w + 6, h + 6, 8).fillStyle(0x3a2f52, 1).fillRect(x, y - h / 2, w, h);
      g.fillStyle(0xffffff, 0.85).fillRect(left ? x : x + w * (1 - L), y - h / 2, w * L, h).fillStyle(f < 1 / 3 ? hot : col, 1).fillRect(left ? x : x + w * (1 - f), y - h / 2, w * f, h).fillStyle(0xffffff, 0.35).fillRect(left ? x : x + w * (1 - f), y - h / 2, w * f, 4);
      g.fillStyle(0x140c22, 0.8); for (const q of [1 / 3, 2 / 3]) g.fillRect(Math.round(left ? x + w * q : x + w * (1 - q)) - 1, y - h / 2, 2, h);
    }
  }
  /** 두 문의 남은 체력 글(위쪽 띠의 왼쪽·가운데·오른쪽) */
  words() {
    const s = this.s, h = s.hanta, pc = (k) => Math.ceil(gateFrac(s, k) * 100), foes = s.enemies.some((e) => e.hp > 0);
    const mid = h.siegers.e.size || h.sneak?.e?.phase === 'hit' ? '막아요!' : h.siegers.u.size ? '쳐요!' : h.bossEid != null ? '보스!' : h.beat === 'face' ? '대치' : foes ? '한타!' : '돌진!';
    return [`성벽 ${pc('u')}%`, mid, `차원문 ${pc('e')}%`];
  }
  // ---- 대기열: 누르면 가장 지친 친구와 교체
  layout(n) { const slim = !!this.sc.fightHud, wide = n > 3, x0 = slim ? 88 : wide ? 24 : 200, room = slim ? (this.sc.phone ? 300 : 420) : wide ? 372 : 196, w = Math.min(62, Math.floor((room - (n - 1) * 5) / n)); return { x0, w, h: 66, gap: Math.min(8, Math.floor((room - w * n) / Math.max(1, n - 1))) }; }
  drawTray(on) {
    const sc = this.sc, s = this.s, g = this.tray.clear(), list = on ? s.bench.map((u, i) => [u, i]).filter(([u]) => u) : [];
    if (sc.meterHud && on) sc.meterHud.setVisible(!!sc.fightHud || list.length <= 3);
    const key = list.map(([u]) => u.uid + ':' + u.stage + ':' + (u.kind === 'chimera' ? u.id : u.speciesId)).join();
    if (key !== this.trayKey) { this.trayKey = key; for (const c of this.cards) for (const o of c.objs) o.destroy(); const L = this.layout(Math.max(1, list.length)); this.cards = list.map(([u, i], k) => { const x = L.x0 + L.w / 2 + k * (L.w + L.gap), y = 667, im = speciesImage(sc, u.kind === 'chimera' ? u.id : u.speciesId, u.stage, x, y - 5, L.w - 12)?.setDepth?.(1802), t = sc.add.text(x, y - 4, '', style(sc.phone ? 24 : 18, '#ffffff', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5).setDepth(1804); const z = sc.add.zone(x, y, L.w + 4, L.h + 6).setDepth(1805).setInteractive({ useHandCursor: true }); z.on('pointerdown', (p, a, b, e) => { e?.stopPropagation?.(); this.tap(i); }); return { u, i, x, y, w: L.w, h: L.h, im, t, objs: [im, t, z].filter(Boolean) }; }); }
    if (!on) return;
    const tired = swapTarget(s), need = tired && (tired.down || tired.hp / tired.maxHp < 0.35), cd = swapWait(s), t = sc.time.now / 1000;
    for (const c of this.cards) {
      const { u, x, y, w, h } = c, ok = ready(u), hot = ok && need && !cd, f = Math.max(0, Math.min(1, u.hp / (u.maxHp ?? u.stats.hp))), lift = hot ? Math.round(Math.sin(t * 7) * 2) - 3 : 0;
      g.fillStyle(0x140c22, 1).fillRoundedRect(x - w / 2 - 2, y - h / 2 - 2 + lift, w + 4, h + 4, 10).fillStyle(hot ? 0xffb52e : ok ? 0x6fd3a0 : 0x5a5070, 1).fillRoundedRect(x - w / 2, y - h / 2 + lift, w, h, 9).fillStyle(ok ? 0x3a2c5c : 0x2a2438, 1).fillRoundedRect(x - w / 2 + 3, y - h / 2 + 3 + lift, w - 6, h - 6, 7);
      g.fillStyle(0x140c22, 1).fillRect(x - w / 2 + 6, y + h / 2 - 12 + lift, w - 12, 6).fillStyle(f > 0.35 ? 0x7be08a : 0xff7a5a, 1).fillRect(x - w / 2 + 6, y + h / 2 - 12 + lift, (w - 12) * f, 6);
      c.im?.setAlpha?.(ok ? 1 : 0.4); c.im0 ??= c.im?.y; if (c.im) c.im.y = c.im0 + lift; const txt = !ok ? '쉬는 중' : cd > 0.05 ? String(Math.ceil(cd)) : hot ? '교체!' : ''; if (c.txt !== txt) { c.txt = txt; c.t.setText(txt).setColor(hot ? '#fff2b0' : '#ffffff'); if (c.t.width > w - 2) c.t.setScale((w - 2) / c.t.width); else c.t.setScale(1); } c.t.setY(y + (txt === '교체!' ? 8 : -4) + lift);
    }
  }
  tap(i) {
    const sc = this.sc, s = this.s; if (sc.opening || sc.lessonHold || sc.detailHold) return; const why = swapBlock(s, i);
    if (why) { sc.toast({ cd: '조금 뒤에 다시 바꿀 수 있어요', rest: '이 친구는 쉬는 중이에요', none: '아직 모두 튼튼해요' }[why] ?? '지금은 바꿀 수 없어요'); return; }
    const out = swapTarget(s), r = swapBench(s, sc.D, i); if (r.ok) { const u = s.field.find((q) => q.uid === r.uid); sc.toast(`${out.stats.name} 들어와! ${u.stats.name} 출동!`, '#ffe066'); }
  }
}

/** 문을 치는 한 방: 달려들어 치거나 쏨. 숫자와 흔들림은 닿는 순간 */
export function drawGateHit(sc,ev,g=null) {
  if (ev.style==='portal') {
    const left=gateSpot(sc,'u'), right=gateSpot(sc,'e');
    const land=()=>{
      if(!sc.sys?.isActive())return;
      if(g)g.shake=1;
      sc.fx.impact?.(left.x+28,left.y-48,0xff9261,1.15);
      popGate(sc,left.x+72,left.y-82,ev.dmg,false);
      sfx('slam',-3);
    };
    sfx('shoot',-4);
    if(!flyShot(sc,'fire',[right.x-34,right.y-48],[left.x+28,left.y-48],{big:true,size:1.3,onHit:land}))land();
    return;
  }
  const mine = ev.side === 'e', v = mine ? sc.uViews.get(ev.uid) : sc.eViews.get(ev.eid), P = gateSpot(sc, ev.side); if (!v?.c?.scene) return;
  const who = mine ? sc.state.field.find((u) => u.uid === ev.uid) : v.eRef, r = v.rig?.inst, turn = (v.attackTurn = (v.attackTurn ?? 0) + 1), far = ev.style === 'ranged' || ev.style === 'support', dir = mine ? 1 : -1, y = ev.lane == null ? P.y + ((turn * 37) % 90) - 40 : Math.max(246,Math.min(550,v.c.y-32));
  const by = (f) => sc.fx.by?.(sc.growOf?.(who) ?? 1, f) ?? f, land = by(() => { if (!sc.sys?.isActive()) return; if (g) g.shake = Math.min(1, g.shake + 0.45); sc.fx.impact?.(P.x - dir * 26, y, mine ? 0xe6b0ff : 0xffd08a, 0.9); sc.fx.burst?.('spark', P.x - dir * 20, y, 5, mine ? 0xb06cff : 0xaab4c6); popGate(sc,P.x - dir * 10, y - 46, ev.dmg, mine); sfx(mine ? 'matStone' : 'slam', -4); if (!mine) vibe(12); });
  // 아직 문 앞에 닿지 않았으면 마저 달려감(가다 말고 허공에 치지 않게)
  if (v.dash) sc.landDash(v);
  if (!far && Math.hypot((v.baseX ?? v.c.x) - (v.bx ?? v.c.x), (v.baseY ?? v.c.y) - (v.by ?? v.c.y)) > 56) return land();
  aimAt(v, { c: { x:P.x, y } }, sc.time.now); v.goFace = 0;      // 문을 보고 침
  if (far) {
    const clip = shotClip(r, 'a1'); if (r) { r.timeScale = 1; r.play(clip ?? 'attack'); }
    sc.syncHit(v, by(() => { if (!v.c?.scene) return land(); sfx('shoot', -4); if (!flyShot(sc, shotOf(who), muzzle(v, clip, dir), [P.x - dir * 24, y], { onHit: land })) land(); }), 180);
  } else {
    const st = strikeFor(who ?? {}, turn, { move: turn % 3 === 0 ? 'a2' : 'a1', melee: true, style: ev.style }); if (r) { r.timeScale = 1; r.play(r.set ? attackClip(r, st, turn % 3 === 0) : 'attack'); }
    v.lunge = { t: 0, dur: 0.3, reach: 30 * dir }; sc.syncHit(v, land, 170);
  }
}
function popGate(sc,x, y, n, mine) { const t = sc.add.text(x, y, '-' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','), style(26, mine ? '#f0c8ff' : '#ff8a7a', { stroke: '#140c22', strokeThickness: 6 })).setOrigin(0.5).setDepth(1690).setScale(1.4); sc.tweens.add({ targets: t, scale: 1, duration: 110 }); sc.tweens.add({ targets: t, y: y - 40, alpha: 0, delay: 360, duration: 380, onComplete: () => t.destroy() }); }
