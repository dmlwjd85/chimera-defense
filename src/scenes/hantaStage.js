import { WorldSigns } from './worldSigns.js';
import { tideTrip } from '../logic/worldBattle.js';
import { PrizeMark, PRIZE_Y } from './prizeMark.js';
import { volleyBlocked, volleyWindow, barrierOffer, defendVolley } from '../logic/siegeVolley.js';
// 한타 전장의 그림(2026-12-26). 규칙은 logic/hanta.js. 자리·보물·돌격 단추를 맡음.
// 자리: 탱커는 가운데 마당에서 밀고, 발 빠른 친구는 위·아래 옆길에서 노려보다가 돌격 때 적의 옆구리로 휘감아 들어감. 쏘는 친구와 응원은 뒤.
import { HANTA_FEET as F, rush, rushBlock, hantaSigns } from '../logic/hanta.js';
import { button, titleStyle, style } from './ui.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';
import META from './hantaMeta.js';
import { lookOf } from './hantaLook.js';
import { siegeOn, sieging, sneaking, guarding, sneakOpen } from '../logic/siege.js';
import { queueFront } from './stageDepth.js';
import { SiegeStage, queueGates, gateKey, siegeSpot, sneakSpot, guardSpot, lineShiftX } from './siegeStage.js';

export const bgKey = (id) => 'bg-hanta-' + id, artKey = (id) => 'hanta-' + id;
export function queueHanta(sc, id) {
  queueGates(sc, id); queueFront(sc, id);
  if (!META[id]) return; const m = globalThis.__artHalf ? 'm/' : '';
  if (!sc.textures.exists(bgKey(id))) sc.load.image(bgKey(id), `assets/hanta/${m}bg-${id}.webp`); if (!sc.textures.exists(artKey(id))) sc.load.image(artKey(id), `assets/hanta/${id}.webp`);
}
export function dropHanta(sc) { for (const k of sc.textures.getTextureKeys()) if (k.startsWith('bg-hanta-') || k.startsWith('hanta-') || k.startsWith(gateKey(''))) sc.textures.remove(k); }

const mix = (a, b, t) => a + (b - a) * t, CELL = 4 / 3;
/** 편마다 앞(탱커)·옆(근접 딜러)·쏘기·응원으로 나눔. 옆은 위·아래로 갈라 섬: 출발 칸이 윗줄이면 위, 아랫줄이면 아래, 가운데는 적은 쪽 */
export function groups(s, styleOf) {
  const h = s.hanta; if (h.slotAt === s.time && h.slots) return h.slots; const out = {};
  for (const side of ['u', 'e']) {
    const L = (side === 'u' ? s.field.filter((u) => !u.down && !u.resting && u.seat != null) : s.enemies.filter((e) => e.hp > 0 && e.seat != null)).sort((a, b) => a.seat - b.seat || (a.uid ?? a.eid) - (b.uid ?? b.eid));
    const n = { bruiser: 0, ranged: 0, support: 0 }, wing = [0, 0];
    for (const x of L) {
      const st = side === 'u' ? styleOf(x) : x.style, id = side + (x.uid ?? x.eid);
      if (st === 'skirm') { x.wing ??= x.seat % 3 === 0 ? 0 : x.seat % 3 === 2 ? 1 : wing[0] <= wing[1] ? 0 : 1; out[id] = { st, w: x.wing, i: wing[x.wing]++ }; } else out[id] = { st, i: n[st in n ? st : 'bruiser']++ };
    }
  }
  h.slotAt = s.time; h.slots = out; return out;
}
const FAN = [0, -1, 1, -2, 2, -3, 3];
/** 우리 동물이 크게 보이는 만큼 자리를 벌리는 몫 0~1(1.6배에서 1). 장면이 매번 알려 줌 */
let ROOM = 0; export const setRoom = (big) => { ROOM = Math.max(0, Math.min(1, (big - 1) / 0.6)); };
/** 앞줄 i번째 탱커의 발 높이 */
export const frontFeet = (i, R = 0) => F.mid + FAN[i % 7] * (46 + 12 * R) + (i > 2 ? 14 : 0);
/** 힘싸움하는 탱커의 발 높이: 옆에 선 다른 탱커와 같은 줄에 서지 않게 제 차례 그대로 */
export const clashFeet = (s, uid, styleOf, i) => frontFeet(groups(s, styleOf)['u' + uid]?.i ?? i, ROOM);
/** 설 자리(발 높이 기준). reach = 쏘는 친구가 물러서는 거리 */
export function hantaSpot(s, side, x, styleOf, reach = 250) {
  const h = s.hanta, sg = side === 'u' ? -1 : 1, q = groups(s, styleOf)[side + (x.uid ?? x.eid)] ?? { st: 'bruiser', i: 0 }, id = x.uid ?? x.eid, t = s.encTime, g = side === 'e' ? h.gather : 0, on = h.beat === 'clash', W = side === 'u' ? ROOM : ROOM * 0.4;      // W = 우리 동물이 크게 보이는 만큼 더 벌려 섬(적은 조금만)
  if (s.council && x.boss) {
    const [dx,py]=[[139,466],[270,363],[303,571]][x.councilIndex];
    return {x:640+dx+6*Math.sin(t*1.8+id),y:py};
  }
  const leg=tideTrip(s,x);
  if (leg) {
    const step=Math.min(1,(s.encTime-leg.at)/(leg.until-leg.at));
    const py=[F.top,F.mid,F.bot];
    return {x:640+lineShiftX(s)+sg*(115+Math.sin(step*Math.PI)*97),y:mix(py[leg.from],py[leg.to],step)};
  }
  if (siegeOn(s) && sneaking(s, x)) { const p = sneakSpot(s, side, x); if (p) return p; }
  if (guarding(s, x)) return guardSpot(s, side);
  if (siegeOn(s) && sieging(s, x)) return siegeSpot(s, side, x, q.st, side === 'u' ? ROOM : 0);
  let d, y;
  if (q.st === 'skirm') {
    const top = q.w === 0; d = 232 + 26 * W + q.i * (62 + 26 * W) + Math.sin(t * 0.9 + id) * 16; y = top ? F.top - q.i * 4 : F.bot + q.i * 2;
    if (side === 'e') { d = mix(d, 128 + q.i * 40, g); y = mix(y, top ? F.mid - 88 : F.mid + 62, g); }
    if (on) { d = side === 'u' ? -(132 + 16 * W + q.i * (44 + 26 * W)) : mix(96, 70, g) + q.i * 46; y = top ? F.mid - 98 - 10 * W - q.i * 6 : F.mid + 70 + 8 * W; }      // 돌격: 적의 옆구리로
    if (side === 'e' && s.enemies.some((e) => e.boss && e.hp > 0)) { d = top ? 338 + q.i * 48 : 76 + q.i * 74; y = top ? F.top + 26 : F.bot; }      // 큰 보스 뒤에 숨지 않게: 위는 보스 오른쪽, 아래는 보스 앞
  } else if (q.st === 'ranged') { d = Math.min(300, Math.max(205, reach)) + 34 * W + (q.i > 2 ? 46 : 0) - (on ? 46 : 0); y = F.mid + FAN[q.i % 7] * (40 + 16 * W) - 8; if (side === 'e') { d = mix(d, d * 0.88, g); y = mix(y, F.mid + FAN[q.i % 7] * 34, g); } }
  else if (q.st === 'support') { d = 352 + 40 * W + (q.i > 1 ? 40 : 0) - (on ? 60 : 0); y = F.mid + (q.i ? FAN[q.i] * (44 + 12 * W) : 14); if (side === 'e') { d = mix(d, 236, g); y = mix(y, F.mid - 12 + FAN[q.i % 7] * 30, g); } }
  else { d = 118 + 8 * W + (q.i > 0 ? 24 + 18 * W : 0); y = frontFeet(q.i, W); }
  if (x.boss && q.st !== 'bruiser' && q.st !== 'skirm') { d = 188; y = F.mid + 10; }      // 뒤에서 싸우는 큰 보스(사제·마녀): 오른쪽 위 적 체력 창에 얼굴이 가리지 않게 가운데 쪽에
  return { x: Math.max(236 + 24 * W, Math.min(1066, 640 + lineShiftX(s) + sg * d)), y: Math.max(F.min, Math.min(F.max, y)) };
}

const SIGNS = [['crowd', '뭉침'], ['spent', '빈틈'], ['ahead', '앞섬']], LOOKS = ['ghost', 'secondary', 'primary', 'danger'];
export class HantaStage {
  constructor(sc) {
    this.sc = sc; this.id = sc.stage.id; this.ice = []; this.look = lookOf(this.id); const M = META[this.id], key = artKey(this.id); this.M = M;
    if (M && sc.textures.exists(key)) {
      const tex = sc.textures.get(key); tex.setFilter(1); for (const [k, [x, y, w, h]] of Object.entries(M.at)) if (!tex.has(k)) tex.add(k, 0, x * 2, y * 2, w * 2, h * 2);
      const [, , , h] = M.at.n, add = (k) => sc.add.image(640, PRIZE_Y, key, k).setOrigin(0.5, (h - M.base) / h).setScale(CELL / 2).setDepth(66 + PRIZE_Y).setVisible(false);
      this.gem = { n: add('n'), u: add('u'), e: add('e') };
      this.halo = sc.add.image(640, PRIZE_Y - 52, 'fx-flare').setDepth(65 + PRIZE_Y).setBlendMode('ADD').setVisible(false);
    }
    // 돌격 단추: 좋은 때가 겹칠수록 색이 뜨거워짐
    this.shift = sc.phone ? 126 : 0;
    this.speedX = 566 - this.shift;
    const two = !!sc.D.config.gauntlet?.hanta?.siege?.on, X = this.rushX = (two ? 816 : 772) - this.shift;      // 성문 대 차원문이면 옆에 빈집털이 단추
    this.sneak = two ? button(sc, 664 - this.shift, 675, 118, 74, '빈집털이', () => this.siege.sendSneak(), { depth: 1812, size: 25, variant: 'jade' }).setVisible(false) : null;
    this.btn = button(sc, X, 675, two ? 172 : 252, 74, '돌격!', () => this.press(), { depth: 1812, size: two ? 36 : 40, variant: 'ghost' }).setVisible(false);
    this.W = sc.phone ? 96 : 76; this.H = sc.phone ? 36 : 30;
    this.shell=sc.add.text(X-20,584,'',titleStyle(sc.phone?28:24,'#ffefa8',{
      backgroundColor:'#40142a',padding:{x:10,y:5},stroke:'#140c22',strokeThickness:4,
    })).setOrigin(.5).setDepth(1812).setVisible(false);
    this.pills = SIGNS.map(([k, t], i) => { const x = X + (i - 1) * (this.W + 6) - (two ? 22 : 0), bg = sc.add.graphics().setDepth(1811).setVisible(false), tx = sc.add.text(x, 584, t, style(sc.phone ? 27 : 20, '#ffffff', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0.5).setDepth(1812).setVisible(false); return { k, x, bg, tx, on: null }; });
    this.prizeMark = new PrizeMark(sc);
    this.signs=new WorldSigns(sc);
    this.barrier = button(sc,X-24,579,310,62,'포격 방어',()=>{
      if (sc.opening || sc.modalOpen || sc.lessonHold || sc.detailHold) return;
      if (defendVolley(sc.state)) { sfx('shield'); vibe(25); }
    },{depth:1815,size:28,variant:'jade'}).setVisible(false);
    this.key = sc.input.keyboard?.addKey('SPACE'); this.onKey = () => this.press(); this.key?.on('down', this.onKey);
    this.siege = new SiegeStage(sc, this.id, (t, c, n) => this.call(t, c, n));
    sc.events.once('shutdown', () => { this.key?.off('down', this.onKey); sc.hantaStage = null; });
  }
  get h() { return this.sc.state?.hanta ?? null; }
  press() { const sc = this.sc, s = sc.state, learn = sc.tut?.wait === 'rush'; if (!this.h || rushBlock(s) || sc.opening || (sc.lessonHold && !learn) || sc.detailHold) return; if (rush(s).ok) sc.tutAt?.('rushed'); }
  /** 규칙이 알린 일 */
  on(ev) {
    const sc = this.sc, s = sc.state; this.siege.on(ev);
    if (ev.type === 'rush') {
      const mine = ev.side === 'u', q = ev.q, us = [...(mine ? sc.uViews : sc.eViews).values()].filter((v) => v.c?.visible && !v.dying && !v.onBench);
      this.call(mine && s.hanta?.volley?.last==='rush' && s.hanta.volley.until>s.encTime ? '포격 차단!' : mine ? (q >= 2 ? '지금이야, 돌격!!' : q ? '돌격!' : '너무 일러요!') : '적이 먼저 덮쳐요!', mine ? (q ? '#ffe066' : '#ffb4a0') : '#dcb4ff', q >= 2 ? 76 : 58); sfx(mine ? 'stampede' : 'roar'); if (q >= 2) sfx('clash', -2); vibe(q >= 2 ? [30, 40, 60] : 30);
      us.forEach((v, i) => sc.time.delayedCall(i * 45, () => { if (!v.c?.scene) return; v.teamRun = true; v.rushT = sc.time.now + 900; for (let k = 0; k < 3; k++) sc.time.delayedCall(k * 130, () => v.c?.scene && sc.fx.burst('puff', v.c.x - (mine ? 24 : -24), v.c.y + 32, 4, 0xe8f4ff)); }));
      if (mine && q) { sc.cameras.main.shake(180 + q * 90, 0.003 + q * 0.003); for (const e of s.enemies) { const v = sc.eViews.get(e.eid); if (v?.c?.scene && e.hp > 0) { v.kick = { t: 0, dur: 0.4, px: 14 + q * 12 }; if (q >= 2) sc.fx.impact?.(v.c.x - 12, v.c.y - 14, 0xffd84d, 0.9); } } }
      if (q >= 3) sc.cameras.main.flash(160, 255, 240, 190);
    } else if (ev.type === 'prize') {
      this.prizeMark.capture(sc,ev);
      const mine = ev.side === 'u', K = this.look; sc.fx.banner(mine ? K.name + ' 차지!' : K.name + '을 빼앗겼어요!', mine ? '#ffe066' : '#d7a8ff', mine ? ('적 감속'+(ev.mana?' · 마력 +'+Math.ceil(ev.mana):'')+(ev.recharge?' · 방어 충전':'')) : ev.free ? '천마의 깃털 덕에 발은 안 묶였어요!' : K.e); sfx(mine ? 'shatter' : 'chain'); vibe(24);
      for (let k = 0; k < 2; k++) sc.time.delayedCall(k * 120, () => sc.fx.ring?.(640, PRIZE_Y - 40, mine ? 'gold' : 'purple', 1.5 + k, 440)); sc.fx.burst('shard', 640, PRIZE_Y - 60, 22, mine ? 0xffe28a : 0xd0a0ff);
      const L = mine ? sc.eViews : sc.uViews; for (const id of ev.ids) { const v = L.get(id); if (v?.c?.scene) this.freeze(v); }
    } else if (ev.type === 'perk') {      // 유물의 힘
      this.call({ snare: '사냥꾼의 덫!', oath: '수호자의 맹세!', bastion: '최후의 보루!' }[ev.kind] ?? '', '#9cff9a', 44); sfx(ev.kind === 'snare' ? 'weak' : 'shield');
      const L = ev.kind === 'snare' ? sc.eViews : sc.uViews; for (const id of ev.ids) { const v = L.get(id); if (!v?.c?.scene) continue; if (ev.kind === 'snare') this.freeze(v); else sc.fx.ring?.(v.c.x, v.c.y, 'green', 1.2, 420); }
    } else if (ev.type === 'rushReady') sfx('drum', -4);
  }
  /** 돌격·성문 알림은 전투 화면 위쪽에 둔다. 실제 위치는 다른 안내와 함께 정한다. */
  call(text, color, size) {
    const sc=this.sc;
    if(sc.prologue)return;      // 맛보기에서는 돌격이 저절로라 알림도 없음
    this.word?.destroy();
    sc.mid?.clearKind?.('guide');
    const slim=!!sc.fightHud?.on;      // 화면을 비운 전투: 판 없이 굵은 글자만
    const t=this.word=sc.add.text(slim?640:665,slim?138:159,text,titleStyle(Math.min(46,size),color,{
      ...(slim?{stroke:'#0b0814',strokeThickness:10}:{strokeThickness:6,backgroundColor:'#201631ed'}),padding:{x:14,y:4}
    })).setOrigin(.5).setDepth(1810).setAlpha(0);
    t.pulse=.88;
    sc.tweens.add({targets:t,pulse:1,alpha:1,duration:140,ease:'Cubic.out'});
    sc.tweens.add({targets:t,alpha:0,delay:1160,duration:180,onComplete:()=>{
      t.destroy();if(this.word===t)this.word=null;
    }});
  }
  /** 빈집털이 단추: 보낼 수 있으면 비취색, 아니면 남은 시간 */
  drawSneak(show) {
    if (!this.sneak) return; const s = this.sc.state, why = show && siegeOn(s) ? this.siege.sneakWhy() : 'off', on = show && why !== 'off' && why !== 'boss'; if (on !== this.sneakOn) { this.sneakOn = on; this.sneak.setVisible(on); this.sneakT = null; } if (!on) return;
    const left = Math.max(0, s.hanta.sneakAt.u - s.time), t = why === 'cd' ? '빈집 ' + Math.ceil(left) : why === 'going' ? '터는 중' : '빈집털이', v = why ? 'ghost' : sneakOpen(s) ? 'jade' : 'secondary', key = t + v; if (key === this.sneakT) return; this.sneakT = key; this.sneak.setVariant(v); this.sneak.set(t); if (v === 'jade') this.sc.hintOnce?.('sneakOpen', '💡 힘싸움에서 밀고 있으면 적 탱커가 못 막아요. 초록일 때 빈집털이!');
  }
  /** 그 땅의 것(얼음·덩굴·모래 …)이 발을 붙잡음 */
  freeze(v) {
    if (!this.gem) return; const sc = this.sc, [, , , h] = this.M.at.foot0, w = Math.max(0.75, Math.min(1.5, (v.w ?? 60) * (v.c.scaleX || 1) / 84)), tall = 0.62 + 0.2 * w, im = sc.add.image(v.c.x, v.c.y + 36, artKey(this.id), 'foot' + (this.ice.length % 2)).setOrigin(0.5, (h - this.M.foot + 3) / h).setScale(CELL / 2 * w, 0).setDepth(v.c.depth + 1);
    sc.tweens.add({ targets: im, scaleY: CELL / 2 * tall, duration: 170, ease: 'Back.out' }); this.ice.push({ im, v, until: sc.state.time + this.h.H.prize.dur }); sc.fx.burst(this.look.bit[0], v.c.x, v.c.y + 30, 6, this.look.bit[1]);
  }
  update(dt) {
    this.siege.update(dt);
    const sc = this.sc, s = sc.state, h = this.h, fight = !!h && s.phase === 'fight', t = sc.time.now / 1000;
    this.ice = this.ice.filter((q) => { const live = fight && q.v.c?.scene && !q.v.dying && s.time < q.until; if (live) { q.im.setPosition(q.v.c.x, q.v.c.y + 36).setDepth(q.v.c.depth + 1); return true; } sc.fx.burst('shard', q.im.x, q.im.y - 8, 5, this.look.off); q.im.destroy(); return false; });
    const visible=fight && !sc.opening && !sc.prologue && !s.charging;
    this.prizeMark.update(s,t,visible);
    this.signs.update(s,t,visible);
    if (this.gem) {
      const g=h?.owner ? (h.owner==='u'?1:-1) : h?.grab ?? 0, seen=!!h && s.phase!=='regroup';
      this.shown= !seen || h.owner ? g : (this.shown ?? 0)+(g-(this.shown ?? 0))*Math.min(1,dt*5); const k = this.shown, bob = 1 + 0.012 * Math.sin(t * 2.4);
      this.gem.n.setVisible(seen); for (const [side, a] of [['u', k], ['e', -k]]) { const v = Math.max(0, Math.min(1, a)); this.gem[side].setVisible(seen && v > 0.02).setAlpha(v); }
      this.gem.n.setAlpha(.9);
      for (const o of Object.values(this.gem)) o.setScale(CELL * .36, CELL * .36 * bob);
      this.halo.setVisible(seen).setTint(k > 0.15 ? 0x60ffdb : k < -0.15 ? 0xff90b7 : this.look.halo).setAlpha((0.16 + 0.16 * Math.abs(k)) * (0.85 + 0.15 * Math.sin(t * 3))).setScale(1.7 + 0.4 * Math.abs(k));
    }
    // 이번 한타에 이미 썼으면 단추도 치움(보스전은 다시 모임)
    const show = fight && !sc.prologue && !sc.opening && !s.charging && (h.ready || h.readyAt !== Infinity); if (show !== this.on_) { this.on_ = show; this.btn.setVisible(show); this.shownPills = null; if (show && siegeOn(s)) sc.hintOnce?.('siege', '💡 적을 물리치고 차원문을 먼저 깨면 이겨요! 적이 뭉치면 「돌격!」'); }
    this.drawSneak(show);
    // Use the rush signals' space for imminent shots, including during boss HUD.
    const v=visible && h?.volley;
    const danger=v && !volleyBlocked(s,v);
    const interrupt=danger && volleyWindow(s,v) && !rushBlock(s);
    const offer=v && barrierOffer(s);
    if (!!offer!==this.showBarrier) { this.showBarrier=!!offer; this.barrier.setVisible(!!offer); }
    if (offer) {
      const what=v.enraged?'반격포':'포격';
      const cost=offer.cost?'마력 '+offer.cost:'무료';
      const caption=what+' '+offer.seconds+'초 · '+(offer.ready?'방어 '+cost:'마력 '+offer.cost+' 필요');
      if (caption!==this.barrier.text.text) this.barrier.set(caption);
      this.barrier.setEnabled(offer.ready);
    }
    const label=v && !offer && shellLabel(s,v,danger,interrupt);
    this.shell.setVisible(!!label);
    if(label && label!==this.shell.text){
      this.shell.setText(label).setColor(danger?'#ffe4aa':'#98ffcf');
      this.shell.setScale(Math.min(1,334/this.shell.width));
    }
    if(!!interrupt!==this.interrupt) { this.q=null; this.interrupt=!!interrupt; }
    const pills = show && !offer && !label && !rushBlock(s); if (pills !== this.shownPills) { this.shownPills = pills; for (const p of this.pills) { p.bg.setVisible(pills); p.tx.setVisible(false); p.on = null; } }
    if (!show) { this.q = null; return; }
    const can = !rushBlock(s), now = can ? hantaSigns(s) : {}, q = can ? +now.crowd + +now.spent + +now.ahead : -1; if (q !== this.q) { const up = q > (this.q ?? 0) && q >= 2; this.q = q; this.btn.setEnabled(can); if (can) this.btn.setVariant(interrupt?'jade':LOOKS[q]); if (can) this.btn.set(interrupt?'차단!':q >= 2 ? '돌격!!' : '돌격!'); if (up) { this.pulse = 1; sfx('drum', -6); } }
    if (!can) { const n = Math.max(1, Math.ceil(h.readyAt - s.time)); if (n !== this.n) this.btn.set((this.siege ? '쉼 ' : '숨 고르기 ') + (this.n = n)); } else this.n = null;
    this.pulse = Math.max(0, (this.pulse ?? 0) - dt * 3); const beat = q >= 2 ? 1 + 0.03 * Math.sin(t * 11) + 0.08 * this.pulse : 1; this.btn.text.setScale(beat);
    // 켜진 신호만 글자로, 꺼진 것은 작은 점(2026-12-30 화면 글자 줄이기)
    if (!pills) return;
    for (const p of this.pills) { const on = !!now[p.k]; if (p.on === on) continue; p.on = on; const { W, H } = this; p.bg.clear(); if (on) p.bg.fillStyle(0x140c22, 0.9).fillRoundedRect(p.x - W / 2, 584 - H / 2, W, H, 9).fillStyle(0xffb52e, 1).fillRoundedRect(p.x - W / 2 + 3, 587 - H / 2, W - 6, H - 6, 7); else p.bg.fillStyle(0x140c22, 0.75).fillRoundedRect(p.x - 17, 580, 34, 9, 4).fillStyle(0x6a5a86, 0.9).fillRoundedRect(p.x - 15, 582, 30, 5, 2); p.tx.setVisible(on).setColor('#fff8dc'); }
  }
}

function shellLabel(s,v,danger,interrupt) {
  if (v.until>s.encTime) {
    if (v.last==='barrier') return '방어 성공! 피해 0';
    if (v.last==='hit') return '포격! 성벽 '+Math.ceil(s.hanta.gate.u.hp/s.hanta.gate.u.max*100)+'%';
    if (v.last==='rush'||v.last==='parry') return '포격 차단!';
    if (v.stops!==1) return '';
    return v.key==='guard'?'성벽 방어 성공!':'배치 성공 · 포격 방어';
  }
  if (!danger) {
    if (v.counter&&!v.used && s.encTime<4.5) return '보스 40% · 돌격 아껴요';
    return s.encTime<2.8?'포격 방어 준비':'';
  }
  const left=Math.max(1,Math.ceil(v.at-s.encTime));
  if (left>5) return '';
  if (v.enraged && left>3) return '반격포 '+left+'초 · 방어 대기';
  const tip=v.key==='guard' && !v.enraged ? '성벽 방어!' : interrupt?'지금 차단!':v.enraged?'완벽 방어!':'돌격 대기';
  return (v.enraged?'반격포 ':'포격 ')+left+'초 · '+tip;
}
