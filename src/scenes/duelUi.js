// 덱 대결 화면(2026-12-25 "덱 대결 몰입 요소 … 전체 진행해줘"): 정비 오른쪽 판(상대 덱·천적·지난 라운드·교체) · 작전 공개 · 함성 단추 · 막판 알림
import { button, style, speciesImage, unitToken } from './ui.js';
import { PAL, BORDER } from './tokens.js';
import { setPlan, moveAnimal, duelShout, roleOfEnemy, gcfg, styleOf } from '../logic/gauntlet.js';
import { DUEL_PLANS, PLAN_ICON, PLAN_NAME, PLAN_BEATS, planCounter, preyPairs, preyWhy, preyTag, kindsOf, canShout, shoutHeal, duelFracs, dcfg } from '../logic/duelRules.js';
import { sfx } from './sfx.js';

const lab = (p) => `${PLAN_ICON[p]} ${PLAN_NAME[p]}`;
const ROLE = { bruiser: '🛡', skirm: '⚔', ranged: '🏹', support: '✚' };
/** 이 기기 사람이 보는 쪽: 실시간 손님만 오른쪽 */
export const mySide = (sc) => (sc.live?.role === 'guest' ? 'e' : 'u');
const nm = (D, id) => D.unitById[id]?.name ?? id;
const fit = (t, w) => { if (t.width > w) t.setScale(w / t.width); return t; };
/** 받침에 맞는 조사 */
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

/** 덱 한 종의 천적 관계: { good: 내가 이기는 상대, bad: 나를 이기는 상대 } (그림·글 안내용) */
export function preyLine(D, foeId, mine) {
  const good = mine.filter((m) => preyTag(D, [m], [foeId]) > 0), bad = mine.filter((m) => preyTag(D, [foeId], [m]) > 0);
  return { good, bad };
}

/** 추천 교체(왼쪽 = 이 기기 사람): 상대 덱에 천적 점수가 가장 좋아지는 짝. 없으면 null */
export function swapTip(s, D) {
  if (!(s.duel?.swap?.u > 0)) return null;
  const foes = (s.plan[s.enc]?.ids ?? []).flatMap((id) => kindsOf(D.enemyById[id]));
  const sc = (u) => foes.reduce((a, f) => a + preyTag(D, u, [f]), 0), rep = s.duel.last?.mine ?? [];
  const share = (u) => { const i = rep.findIndex((m) => m.uid === u.uid); return i < 0 ? 0 : i / Math.max(1, rep.length - 1); };   // 지난 라운드 활약이 적을수록 1
  let best = null, bs = 0.5;
  s.bench.forEach((b, i) => { if (b) for (const u of s.field) if (!u.companion && u.seat != null) {
    const same = styleOf(u) === styleOf(b), v = sc(b) - sc(u) + (same ? 0.4 : styleOf(u) === 'bruiser' ? -1.2 : 0) + share(u) * 0.6;
    if (v > bs) { bs = v; best = { bench: i, seat: u.seat, inn: b.speciesId, out: u.speciesId }; }
  } });
  return best;
}

/** 정비 화면 오른쪽 판(방장·혼자). 손님 화면은 liveDuelUi가 따로 */
export function duelPanel(sc) {
  const s = sc.state, D = sc.D, d = s.duel, X = 684, W = 552;
  const add = (o) => sc.addUi(o), T = (x, y, t, size, color, o = {}) => add(sc.add.text(x, y, t, style(size, color, o)).setDepth(2002));
  const spec = s.plan[s.enc], ids = spec?.ids ?? [], mine = s.field.filter((u) => u.kind === 'base').map((u) => u.speciesId);
  const foes = ids.map((id) => ({ id, def: D.enemyById[id] })), foeSp = foes.flatMap((f) => (f.def.companion ? [] : kindsOf(f.def)));
  // ---- 상대 덱: 그림 + 천적 표시 ----
  const pp = preyPairs(D, mine, foeSp);
  T(X, 134, '상대 덱', 20, '#ffe2b8');
  T(X + W, 136, `천적  👍 ${pp.good.length}   😱 ${pp.bad.length}`, 18, pp.good.length > pp.bad.length ? '#9cff6b' : pp.good.length < pp.bad.length ? '#ff9f8a' : '#d8d2c2').setOrigin(1, 0);
  const n = foes.length, gap = 8, w = Math.floor((W - gap * (n - 1)) / n), h = 116, y0 = 164;
  const why = T(X + 12, y0 + h + 20, '', 17, '#f4f1e8', { wordWrap: { width: W - 24 } }).setDepth(2003);
  const box = add(sc.add.graphics().setDepth(2001)); box.fillStyle(0x1f1733, 1).fillRoundedRect(X, y0 + h + 10, W, 44, 10);
  const say = (sp) => {
    const { good, bad } = preyLine(D, sp, mine), N = nm(D, sp), t = [];
    if (bad.length) t.push(`😱 ${N} → 내 ${bad.map((m) => nm(D, m)).join('·')}${bad.length === 1 ? ` (${preyWhy(D, sp, bad[0]) ?? ''})` : ''}`);
    if (good.length) t.push(`👍 내 ${good.map((m) => nm(D, m)).join('·')} → ${N}${good.length === 1 ? ` (${preyWhy(D, good[0], sp) ?? ''})` : ''}`);
    why.setScale(1).setText(t.length ? t.join('   ') : `${N}: 내 덱과 천적 사이가 아니에요`); fit(why, W - 24);
  };
  const cg = add(sc.add.graphics().setDepth(2001));
  let sel = null;
  const frame = () => { cg.clear(); foes.forEach((f, i) => { const x = X + i * (w + gap), sp = f.def.animal, { good, bad } = sp && !f.def.companion ? preyLine(D, sp, mine) : { good: [], bad: [] };
    cg.fillStyle(bad.length > good.length ? 0x4a2030 : good.length > bad.length ? 0x1f3f2c : 0x2a2140, 1).fillRoundedRect(x, y0, w, h, 10).lineStyle(sel === i ? 4 : BORDER.outline, sel === i ? PAL.gold : bad.length > good.length ? 0xff8a7a : good.length > bad.length ? 0x9cff6b : 0x6a5a8a, 1).strokeRoundedRect(x, y0, w, h, 10); }); };
  foes.forEach((f, i) => {
    const x = X + i * (w + gap), cx = x + w / 2, sp = f.def.animal, fresh = d.swapped?.e?.in === f.id;
    if (f.def.companion) { const t = add(unitToken(sc, { kind: f.def.chimera ? 'chimera' : 'base', speciesId: f.def.chimera?.id ?? sp, stage: f.def.stage, parts: f.def.chimera?.parts ?? null, stats: {} }, D)); t.setPosition(cx, y0 + 46).setScale(0.8).setDepth(2002); }
    else { const im = speciesImage(sc, sp, f.def.stage ?? 'adult', cx, y0 + 44, 74); if (im) add(im.setDepth(2002).setFlipX(true)); }
    fit(T(cx, y0 + h - 34, f.def.name, 17, '#ffffff', { stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 0), w - 6);
    T(x + 5, y0 + 3, ROLE[roleOfEnemy(gcfg(D), f.id, f.def)] ?? '', 16, '#ffd84d');
    const pl = sp && !f.def.companion ? preyLine(D, sp, mine) : { good: [], bad: [] };
    if (pl.good.length || pl.bad.length) T(x + w - 4, y0 + 3, `${pl.bad.length ? '😱' : ''}${pl.good.length ? '👍' : ''}`, 16, '#ffffff').setOrigin(1, 0);
    if (fresh) T(cx, y0 - 9, '🔁 새로', 15, '#0d1222', { backgroundColor: '#ffd84d', padding: { x: 6, y: 1 } }).setOrigin(0.5, 0).setDepth(2004);
    if (sp && !f.def.companion) add(sc.add.zone(x, y0, w, h).setOrigin(0, 0).setDepth(2004).setInteractive({ useHandCursor: true })).on('pointerdown', () => { sel = i; frame(); say(sp); sfx('click'); });
  });
  frame();
  why.setText(pp.good.length + pp.bad.length ? `천적을 때리면 피해 +${dcfg(D).preyDmg ?? 0}%. 상대 동물을 눌러 봐요` : '서로 천적이 없어요. 작전 싸움이에요!');
  // ---- 가운데: 첫 라운드 = 규칙 셋 · 그 뒤 = 지난 라운드 ----
  const y1 = y0 + h + 64;
  if (!d.last) {
    ['🎭 작전은 싸움이 시작될 때 둘이 함께 공개', '📣 함성은 라운드마다 한 번, 밀릴수록 세져요', '🔁 라운드를 지면 후보 한 마리와 바꿀 수 있어요'].forEach((t, i) => T(X + 4, y1 + i * 30, t, 18, '#e8e2d2'));
  } else lastRound(sc, X, y1, W, T, add);
  // ---- 교체 ----
  const y2 = 452;
  const foeSw = d.swapped?.e;
  if (d.swap?.u > 0 && s.bench.some(Boolean)) {
    const tip = swapTip(s, D);
    const bg = add(sc.add.graphics().setDepth(2001)); bg.fillStyle(0x5a4414, 1).fillRoundedRect(X, y2 - 6, W, 48, 10).lineStyle(3, PAL.gold, 1).strokeRoundedRect(X, y2 - 6, W, 48, 10);
    fit(T(X + 12, y2 + 6, tip ? `🔁 진 쪽 교체 1번!  ${nm(D, tip.out)} → ${nm(D, tip.inn)} 어때요?` : '🔁 진 쪽 교체 1번!  왼쪽 아래 후보를 끌어 올려요', 18, '#ffe6b0'), tip ? 380 : W - 24);
    if (tip) add(button(sc, X + W - 78, y2 + 18, 140, 40, '바꾸기', () => { const r = moveAnimal(s, D, { where: 'bench', index: tip.bench }, { where: 'seat', index: tip.seat }); if (r.ok) { sfx('evolve'); sc.toast(`🔁 ${nm(D, tip.out)} → ${nm(D, tip.inn)} 출전!`, '#9cff6b'); redraw(sc); } }, { depth: 2003, size: 18 }));
    const b = sc.benchBox?.(); if (b) { const r = add(sc.add.rectangle(b.x, b.y, b.w, b.h).setStrokeStyle(4, PAL.gold, 1).setDepth(64)); sc.tweens.add({ targets: r, alpha: { from: 1, to: 0.25 }, yoyo: true, repeat: -1, duration: 420 }); }
  } else if (d.swapped?.u) {
    const inn = s.field.find((u) => u.uid === d.swapped.u.in);
    T(X + 4, y2 + 4, `🔁 ${jo(inn?.stats.name ?? '', '이', '가')} 새로 나가요 (다시 끌면 되돌리기)`, 18, '#9cff6b');
  } else if (foeSw) fit(T(X + 4, y2 + 4, `🔁 상대가 ${jo(D.enemyById[foeSw.out].name, '을', '를')} 빼고 ${jo(D.enemyById[foeSw.in].name, '을', '를')} 넣었어요`, 18, '#ffca8b'), W - 8);
}

function lastRound(sc, X, y, W, T, add) {
  const s = sc.state, L = s.duel.last, D = sc.D;
  const bg = add(sc.add.graphics().setDepth(2001)); bg.fillStyle(L.win ? 0x1f3f2c : 0x4a2030, 0.9).fillRoundedRect(X, y - 4, W, 96, 10);
  T(X + 12, y + 2, `${s.enc}라운드 ${L.win ? '이김' : '짐'}`, 20, L.win ? '#9cff6b' : '#ff9f8a');
  T(X + 12, y + 32, `나 ${lab(L.plan.u)}`, 17, '#ffffff'); T(X + 12, y + 58, `상대 ${lab(L.plan.e)}`, 17, '#ffca8b');
  T(X + 160, y + 44, L.adv > 0 ? '👍 작전 승' : L.adv < 0 ? '👎 작전 패' : '비김', 17, L.adv > 0 ? '#9cff6b' : L.adv < 0 ? '#ff9f8a' : '#d8d2c2');
  const star = (x, who, title, col) => { if (!who) return; const im = who.sp && speciesImage(sc, who.sp, 'adult', x + 30, y + 46, 58); if (im) add(im.setDepth(2002)); fit(T(x + 64, y + 8, title, 15, col), 88); fit(T(x + 64, y + 32, who.name, 17, '#ffffff'), 88); fit(T(x + 64, y + 58, who.heal > who.dmg ? `✚ ${who.heal}` : `⚔ ${who.dmg}`, 16, '#ffd84d'), 88); };
  star(X + 256, L.mine[0], '내 으뜸', '#9cff6b'); star(X + 404, L.foes[0], '상대 으뜸', '#ffca8b');
}

/** 바꾼 뒤 정비 화면 다시 */
export function redraw(sc) { sc.uViews.forEach((v) => v.c.destroy()); sc.uViews.clear(); sc.showRegroup(); }

/** 작전 단추 셋(고른 것 ✔) + 물고 물림 한 줄 */
export function duelPlanButtons(sc) {
  const s = sc.state, D = sc.D, btns = {};
  const paint = () => { for (const p of DUEL_PLANS) { const on = (s.duel.myPlan ?? 'front') === p; btns[p].set(`${on ? '✔ ' : ''}${lab(p)}`); btns[p].setVariant(on ? 'primary' : 'tab'); } };
  ['hunt', 'front', 'guard'].forEach((p, i) => { btns[p] = sc.addUi(button(sc, 744 + i * 134, 666, 128, 56, lab(p), () => { setPlan(s, D, p); s.events.length = 0; paint(); sc.toast(`${lab(p)}: ${PLAN_NAME[PLAN_BEATS[p]]}에 강하고 ${PLAN_NAME[planCounter(p)]}에 약해요`, '#9cff6b'); }, { depth: 2002, size: 17, variant: 'tab' })); });
  paint();
}
/** '다음 적' 상자 안 작전 안내 한 줄 */
export function planHintLine(s) {
  const L = s.duel?.planLog?.at(-1);
  return `🎯 > 💪 > 🛡 > 🎯${L ? `   ·   지난번 상대 ${PLAN_ICON[L.e]}` : ''}`;
}

// ---------- 싸움 ----------
/** 싸움 시작: 두 작전 카드가 양쪽에서 날아와 맞부딪힘 */
export function planReveal(sc, ev) {
  const me = mySide(sc), adv = me === 'u' ? ev.adv : -ev.adv, up = dcfg(sc.D).planAdv ?? 0;
  const mk = (x, p, col, who, from) => {
    const c = sc.add.container(from, 236).setDepth(2700), g = sc.add.graphics();
    g.fillStyle(0x0d1222, 0.95).fillRoundedRect(-120, -52, 240, 104, 16).lineStyle(5, col, 1).strokeRoundedRect(-120, -52, 240, 104, 16);
    c.add([g, sc.add.text(0, -32, who, style(17, '#d8d2c2')).setOrigin(0.5), sc.add.text(0, 10, lab(p), style(30, '#ffffff')).setOrigin(0.5)]);
    sc.tweens.add({ targets: c, x, duration: 260, ease: 'Back.easeOut' });
    return c;
  };
  const L = me === 'u' ? '내 작전' : '친구 작전', R = me === 'u' ? '상대 작전' : '내 작전';
  const a = mk(490, ev.u, ev.adv > 0 ? 0xffd84d : ev.adv < 0 ? 0x6a5a8a : 0x8fd3ff, L, -160), b = mk(790, ev.e, ev.adv < 0 ? 0xffd84d : ev.adv > 0 ? 0x6a5a8a : 0x8fd3ff, R, 1440);
  const objs = [a, b];
  sfx('hold');
  sc.time.delayedCall(300, () => {
    if (!sc.sys?.isActive()) return;
    const t = sc.add.text(640, 318, adv > 0 ? `👍 작전 승!  우리 피해 +${up}%` : adv < 0 ? `👎 작전에서 밀림  상대 피해 +${up}%` : '같은 작전! 힘으로 겨뤄요', style(26, adv > 0 ? '#ffd84d' : adv < 0 ? '#ff9f8a' : '#ffffff', { stroke: '#000', strokeThickness: 6 })).setOrigin(0.5).setDepth(2701).setScale(0.4);
    objs.push(t); sc.tweens.add({ targets: t, scale: 1, duration: 220, ease: 'Back.easeOut' });
    if (ev.adv) { const lose = ev.adv > 0 ? b : a, win = ev.adv > 0 ? a : b; sc.tweens.add({ targets: lose, alpha: 0.5, angle: ev.adv > 0 ? 7 : -7, duration: 200 }); sc.tweens.add({ targets: win, scale: { from: 1.15, to: 1 }, duration: 260 }); }
    sfx(adv > 0 ? 'spirit' : adv < 0 ? 'down' : 'click');
  });
  sc.time.delayedCall(1700, () => { if (!sc.sys?.isActive()) return; sc.tweens.add({ targets: objs, alpha: 0, y: '-=40', duration: 260, onComplete: () => objs.forEach((o) => o.destroy()) }); });
}

/** 📣 함성 단추: 싸우는 동안 아래 가운데. 밀릴 때 커지고 빛남 */
export function shoutUi(sc) {
  dropShout(sc);
  const me = mySide(sc);
  const X = 620, Y = 660;
  const ring = sc.add.circle(X, Y, 62, 0xffd84d, 0.2).setStrokeStyle(4, 0xffd84d, 1).setDepth(1899).setVisible(false);
  const b = button(sc, X, Y, 176, 64, '📣 함성', () => { const r = sc.live ? sc.livePress?.() : duelShout(sc.state, sc.D, me); if (r?.ok) { b.setEnabled(false); b.set('외쳤어요'); } }, { depth: 1901, size: 24, variant: 'primary' });
  const t = sc.add.text(X, Y - 40, '', style(20, '#ffe6b0', { stroke: '#000', strokeThickness: 5 })).setOrigin(0.5, 1).setDepth(1901);
  const foe = sc.add.text(1190, 82, '', style(18, '#ffca8b', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5).setDepth(1901);
  sc.shoutBox = { ring, b, t, foe, at: 0 };
}
export function dropShout(sc) { const o = sc.shoutBox; if (!o) return; sc.shoutBox = null; o.ring.destroy(); o.b.destroy(); o.t.destroy(); o.foe.destroy(); }
export function shoutTick(sc) {
  const o = sc.shoutBox, s = sc.state;
  if (!o) return;
  if (s?.phase !== 'fight') { dropShout(sc); return; }
  const now = sc.time.now;
  if (now < o.at) return;
  o.at = now + 120;
  const me = mySide(sc), fo = me === 'u' ? 'e' : 'u', left = s.duel.shout?.[me] ?? 0, can = canShout(s, sc.D, me) && !sc.live?.pressed;
  const f = duelFracs(s), gap = f[fo] - f[me], hot = can && gap > 0.12;
  o.b.setEnabled(can);
  if (!left || sc.live?.pressed) o.b.set('외쳤어요');
  o.t.setText(can ? `${hot ? '지금이 기회!  ' : ''}체력 +${Math.round(shoutHeal(s, sc.D, me))}%` : '').setColor(hot ? '#ffd84d' : '#ffe6b0');
  o.ring.setVisible(hot).setScale(1 + (now % 700) / 700).setAlpha(1 - (now % 700) / 700);
  o.foe.setText(s.duel.shout?.[fo] ? '상대 📣 남음' : '상대 📣 씀');
}

/** 함성이 터짐 */
export function shoutFx(sc, ev) {
  const mine = ev.side === mySide(sc), views = ev.side === 'u' ? sc.uViews : sc.eViews, col = mine ? 0xffd84d : 0x9b6cf0;
  sc.cameras.main.flash(180, mine ? 255 : 130, mine ? 230 : 70, mine ? 120 : 200); sc.cameras.main.shake(240, 0.01);
  for (const v of views.values()) { sc.fx.heal(v.c.x, v.c.y); sc.fx.ring(v.c.x, v.c.y + 20, col, 1.4, 420); }
  if (mine) sc.fx.cutIn('📣 함성!', col, ev.heal ? `체력 +${ev.heal}%, 잠깐 더 세짐` : '다시 일어선다!');
  sc.ticker(mine ? '📣 우리 편 함성! 다시 밀어붙여요' : '📣 상대가 함성을 외쳤어요!', mine ? '#ffd84d' : '#d0b4ff'); sfx(mine ? 'spirit' : 'hold');
  if (!sc.live) sc.slow = 0.35;
}
/** 막판 */
export function heatFx(sc) {
  sc.fx.banner('🔥 막판!', '#ffb27a', '모두 점점 세지고 회복은 줄어요'); sfx('hold');
  const g = sc.add.graphics().setDepth(1850); g.lineStyle(14, 0xff6b3a, 0.55).strokeRect(7, 7, 1266, 706);
  sc.tweens.add({ targets: g, alpha: { from: 1, to: 0.3 }, yoyo: true, repeat: -1, duration: 500 });
  sc.heatEdge = g;
}
export function dropHeat(sc) { sc.heatEdge?.destroy(); sc.heatEdge = null; }
