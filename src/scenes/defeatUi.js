// 졌을 때의 화면(2026-12-30 "져도 배우면서 다시 도전하면 전진할 수 있게"): '패배' 대신 어디까지 왔고, 무엇을 배웠고, 다음에 무엇을 하면 되는지.
//  위: 걸어온 길(교전마다 점, 깃발, 보스) · 왼쪽: 오늘 배운 것(카드가 뒤집히며 한 단계 자람) · 오른쪽: 다음에 할 것 하나 · 아래: 깃발에서 다시(가장 큼)
//  자세한 숫자·가호·보스 공략·전술 분석은 '자세히' 안으로. 규칙은 logic/climb.js
import { climbCfg, learnText, flagOf, flagsOf, flagAid } from '../logic/climb.js';
import { ROMAN } from '../logic/kits.js';
import { button, dotIcon, speciesImage, style, titleStyle } from './ui.js';
import { showShop } from './shopUi.js';
import { showUnlockPicker } from './unlockFx.js';
import { unlockGauge } from '../logic/meta.js';
import { sfx, warmSfx } from './sfx.js';
import { vibe } from './feel.js';

const INK = 0x140c22, RANK_INK = { S: '#ffe14d', A: '#8ee69c', B: '#8fd0ff', C: '#d6c4ad' };
/** 이 화면을 쓰나: 보통 스테이지에서 싸우다 졌을 때(그만두기·무제한·일일 도전은 예전 화면) */
export const defeatOn = (d) => !d.report.clear && !!d.gauntlet && !d.report.endless && !d.report.daily && !d.special && !!d.report.root;

export function drawDefeat(sc, d) {
  const D = sc.D, r = d.report, save = sc.registry.get('save'), storage = sc.registry.get('storage'), ph = !!sc.phone, C = climbCfg(D), stage = D.stageById[d.stageId], bg = 'bg-hanta-' + d.stageId, T = (x, y, t, s, c, o = {}) => sc.add.text(x, y, t, (o.title ? titleStyle : style)(s, c, { stroke: '#140c22', strokeThickness: o.th ?? 5, ...(o.wrap && { wordWrap: { width: o.wrap, useAdvancedWrap: true }, lineSpacing: 5 }) })).setOrigin(o.ox ?? 0.5, o.oy ?? 0.5);
  if (sc.textures.exists(bg)) sc.add.image(640, 360, bg).setDisplaySize(1280, 720).setTint(0x6a5a86); sc.add.rectangle(640, 360, 1280, 720, 0x120a1e, 0.62);
  const total = d.total ?? 12, at = Math.min(total - 1, Math.max(0, (d.wave ?? 1) - 1)), far = r.farBefore ?? 0, more = at > far && far > 0, boss = at === total - 1, flag = flagOf(save, d.stageId, 'normal'), late = (f, ms) => sc.time.delayedCall(ms, () => sc.sys.isActive() && f()); warmSfx?.(['evolve', 'crown', 'page']);
  T(640, ph ? 40 : 34, boss ? '보스 앞까지 왔어요!' : more ? '지난번보다 멀리 왔어요!' : at >= total * 0.6 ? '아깝다, 거의 다 왔는데!' : '괜찮아요, 하나 배웠어요', ph ? 48 : 42, '#ffe7b0', { title: true, th: 9 });
  // 걸어온 길
  const x0 = 214, x1 = 1130, y = ph ? 141 : 134, step = (x1 - x0) / (total - 1), g = sc.add.graphics(), flags = d.hard ? [] : flagsOf(total, D);
  g.lineStyle(14, INK, 0.95).lineBetween(x0, y, x1, y).lineStyle(8, 0x4a3d62, 1).lineBetween(x0, y, x1, y); const run = sc.add.graphics(), dot = sc.add.graphics(), Q = { k: 0 };
  const paint = () => {
    const X = x0 + step * at * Q.k; run.clear().lineStyle(8, 0xffc93c, 1).lineBetween(x0, y, X, y); dot.clear();
    for (let i = 0; i < total; i++) { const px = x0 + step * i, on = px <= X + 1, last = i === total - 1, R = last ? 19 : 11; dot.fillStyle(INK, 1).fillCircle(px, y, R + 4).fillStyle(i === at && Q.k >= 1 ? 0xff5a4a : on ? 0xffc93c : 0x5b4c78, 1).fillCircle(px, y, R); }
    if (far > 0 && far !== at) { const fx = x0 + step * Math.min(total - 1, far); dot.lineStyle(3, 0xffffff, 0.55).strokeCircle(fx, y, 18); }
  };
  const lead = save.soulPet ?? (d.team ?? [])[0]?.speciesId ?? D.config.roster.starter[0], pet = D.unitById[lead] ? speciesImage(sc, lead, 'adult', x0, y, ph ? 64 : 62) : null; pet?.setDepth?.(4);          // 앞장선 친구가 그만큼 걸어감
  const walk = () => { paint(); if (pet) pet.setPosition(x0 + step * at * Q.k, y - 13 - Math.abs(Math.sin(Q.k * at * 3.2)) * 9 * (Q.k < 1 ? 1 : 0)); };
  walk(); sc.tweens.add({ targets: Q, k: 1, duration: 420 + at * 40, ease: 'Sine.inOut', onUpdate: walk, onComplete: () => { walk(); sfx('done', -4); } });
  for (const f of flags) { const px = x0 + step * f, set = !!flag && flag.of === total && f <= flag.enc; dot.setDepth(1); const p = sc.add.graphics().setDepth(2); p.lineStyle(5, INK, 1).lineBetween(px, y - 10, px, y - 48).lineStyle(2.5, 0xf4e2ba, 1).lineBetween(px, y - 12, px, y - 46).fillStyle(INK, 1).fillTriangle(px, y - 50, px + 29, y - 38, px, y - 25).fillStyle(set ? 0x45d08a : 0x6a5a86, 1).fillTriangle(px + 1, y - 46, px + 23, y - 38, px + 1, y - 29); }
  dotIcon(sc, '👑', x1, y - 34, ph ? 34 : 28)?.setDepth(3); T(x0 + step * at, y + 40, boss ? '보스!' : `${at + 1}번째 교전`, ph ? 26 : 20, '#ffb4a0'); if (far > 0 && far !== at) T(x0 + step * Math.min(total - 1, far), y + 40, Math.abs(far - at) * step > 130 ? '지난 최고' : '', ph ? 22 : 17, '#cfc4e4');
  // 배운 것
  const L = r.learned ?? [], py = ph ? 202 : 194, h = ph ? 240 : 228, card = (X, w, head, col) => { const q = sc.add.graphics(); q.fillStyle(INK, 0.94).fillRoundedRect(X, py, w, h, 18).lineStyle(3, col, 0.95).strokeRoundedRect(X + 1, py + 1, w - 2, h - 2, 17); const t = T(X + 26, py + 28, head, ph ? 28 : 22, '#' + col.toString(16).padStart(6, '0'), { ox: 0 }); return [q, t]; };
  card(70, 560, L.length > 1 ? '두 가지나 배웠어요' : L.length ? '오늘 배운 것' : '다 배웠어요', 0xffd84d);
  if (!L.length) T(96, py + 120, '이 스테이지의 배움은 모두 끝까지 자랐어요.\n이제 정말 실력으로 깰 차례예요!', ph ? 28 : 22, '#fff3d0', { ox: 0, wrap: 510 });
  L.forEach((q, i) => {
    const K = C.cards[q.key], two = L.length > 1, cy = py + (two ? 88 + i * 82 : 126), s = two ? 62 : 104, box = sc.add.container(70 + 26 + s / 2, cy), b = sc.add.graphics(), ic = dotIcon(sc, K.icon, 0, 0, s * 0.62), cap = T(70 + 52 + s, cy - (two ? 17 : 34), `${K.name} ${ROMAN[Math.max(1, q.from)] ?? ''}`, two ? (ph ? 30 : 26) : ph ? 40 : 34, '#ffffff', { ox: 0, title: true, th: 6 }), tx = T(70 + 52 + s, cy + (two ? 15 : 26), learnText(D, q.key, q.to), two ? (ph ? 25 : 20) : ph ? 29 : 23, '#cfeec9', { ox: 0, wrap: 560 - s - 78 });
    const face = (up) => b.clear().fillStyle(up ? 0xffd84d : 0x6a5a86, 1).fillRoundedRect(-s / 2 - 4, -s / 2 - 4, s + 8, s + 8, 14).fillStyle(up ? 0x5a3a86 : 0x2c2140, 1).fillRoundedRect(-s / 2, -s / 2, s, s, 11); face(false); box.add([b, ic].filter(Boolean)); if (q.from < 1) cap.setText('? ? ?'); tx.setAlpha(0);
    late(() => { sc.tweens.add({ targets: box, scaleX: 0, duration: 110, ease: 'Sine.in', onComplete: () => { face(true); cap.setText(`${K.name} ${ROMAN[q.to] ?? ''}`).setColor('#ffe14d'); sfx('evolve', -2); vibe(20); sc.tweens.add({ targets: box, scaleX: 1.16, scaleY: 1.16, duration: 150, ease: 'Back.out', yoyo: true, hold: 60, onComplete: () => box.setScale(1) }); sc.tweens.add({ targets: tx, alpha: 1, duration: 200 }); } }); }, 620 + i * 340);
  });
  T(96, py + h - 22, `${stage?.name ?? '이 스테이지'}에서 계속 통해요`, ph ? 21 : 16, '#b9aed0', { ox: 0, th: 4 });
  // 다음에 할 것 하나
  const cause=d.why?.measured || d.why?.magic ? d.why : r.root;
  card(650,560,cause.measured ? '다음 작전 · '+cause.order : '다음엔 이렇게',0x6fe0c8);
  const why=T(676,py+74,cause.why,ph?26:21,'#ffd6a8',{ox:0});
  if (why.width>508) why.setScale(508/why.width);
  const tip=T(676,py+100,cause.tip,ph?32:26,'#ffffff',{ox:0,oy:0,wrap:508,th:5});
  const limit=h-(cause.measured?171:116);
  if (tip.height>limit) tip.setScale(limit/tip.height);
  if (cause.measured) {
    const note=T(676,py+h-31,cause.counter || cause.detail,ph?25:21,'#95f7d9',{ox:0});
    if (note.width>508) note.setScale(508/note.width);
  }
  // 이번 판 한 줄
  const rk = ['S', 'A', 'B', 'C'].map((k) => [k, (r.ranks ?? []).filter((x) => x === k).length]).filter(([, n]) => n), my = ph ? 470 : 446; let mx = 84; const say = (t, c, s = ph ? 25 : 20) => { const o = T(mx, my, t, s, c, { ox: 0 }); mx += o.width + 14; };
  for (const [k, n] of rk) say(`${k} ${n}`, RANK_INK[k], ph ? 30 : 25); if (r.relay?.best > 1) say(`이어치기 최고 ${r.relay.best}이음`, '#ffb4e0'); say(`에센스 +${r.essence}`, '#d9c8ff'); if (r.shards) say(`조각 +${r.shards}`, '#d9c8ff');
  // 단추
  const go = (extra) => { sfx('click'); sc.scene.start('Gauntlet', { stageId: d.stageId, hard: !!d.hard, tier: d.tier ?? null, ...extra }); }, by = ph ? 556 : 540;
  if (flag) { const b = button(sc, 392, by, 600, 104, `깃발에서 다시\n${flag.enc === total - 1 ? '보스부터 바로' : `${flag.enc + 1}번째 교전부터`} · 지원군 +${flagAid(flag, D, true)}`, () => go({ flag: true }), { size: ph ? 32 : 28, variant: 'primary' }); sc.tweens.add({ targets: b.text, scale: b.text.scale * 1.04, yoyo: true, repeat: -1, duration: 620, ease: 'Sine.inOut' }); button(sc, 962, by, 480, 104, '처음부터 다시\n새 팀으로 별 셋까지', () => go({}), { size: ph ? 28 : 24, variant: 'secondary' }); sc.input.keyboard?.on('keydown-ENTER', () => go({ flag: true })); }
  else { button(sc, 640, by, 760, 104, '다시 도전!', () => go({}), { size: ph ? 40 : 36, variant: 'primary' }); sc.input.keyboard?.on('keydown-ENTER', () => go({})); }
  const small = ph ? 76 : 58, sy = ph ? 664 : 650, pend = unlockGauge(save, D).pending, row = [['덱 바꾸기', () => sc.scene.start('Deck', { stageId: d.stageId }), 'secondary'], ['강화' + ((save.shards ?? 0) > 0 ? ` 💎${save.shards}` : ''), () => sc.scene.start('Talent', { back: 'StageSelect' }), 'secondary'], pend ? [`새 친구 ${pend}`, () => showUnlockPicker(sc, D, save, storage, () => sc.scene.restart(d)), 'jade'] : [`상점 💰${save.pouch ?? 0}`, () => showShop(sc, D, save, storage, () => sc.scene.restart(d)), 'secondary'], ['지도', () => sc.scene.start('StageSelect'), 'secondary'], ['자세히', () => sc.scene.restart({ ...d, plain: true }), 'ghost']];
  row.forEach(([t, f, v], i) => button(sc, 178 + i * 231, sy, 216, small, t, f, { size: ph ? 27 : 21, variant: v }));
  sc.input.keyboard?.on('keydown-R', () => go(flag ? { flag: true } : {})); sc.input.keyboard?.on('keydown-ESC', () => sc.scene.start('StageSelect'));
}
export function queueDefeat(sc, d) { const k = 'bg-hanta-' + d.stageId; if (!sc.textures.exists(k)) sc.load.image(k, `assets/hanta/${globalThis.__artHalf ? 'm/' : ''}bg-${d.stageId}.webp`); }

/** 이긴 교전의 평가 도장: 큰 글자가 쿵 찍히고, 세 막대(빠르기 · 덜 다침 · 이어치기)가 차오름 */
export function stampRank(sc, ev) {
  const ph = !!sc.phone, x = 640, y = ph ? 348 : 336, box = sc.add.container(x, y).setDepth(2480), g = sc.add.graphics(), col = RANK_INK[ev.rank], big = sc.add.text(-150, 0, ev.rank, titleStyle(ph ? 150 : 132, col, { stroke: '#140c22', strokeThickness: 16 })).setOrigin(0.5).setScale(2.6).setAlpha(0), rows = [['빠르기', ev.parts.time / 40, 0xffb35e], ['덜 다침', ev.parts.hurt / 30, 0x8ee69c], ['이어치기', ev.parts.relay / 30, 0xd6b0ff]];
  g.fillStyle(INK, 0.86).fillRoundedRect(-250, -92, 500, 184, 22).lineStyle(3, parseInt(col.slice(1), 16), 0.9).strokeRoundedRect(-249, -91, 498, 182, 21); box.add([g, big]); const bars = sc.add.graphics(); box.add(bars);
  rows.forEach(([t], i) => box.add(sc.add.text(-62, -52 + i * 46, t, style(ph ? 26 : 21, '#fff3d0', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0, 0.5))); if (ev.pay) box.add(sc.add.text(226, 74, `💰 +${ev.pay}`, style(ph ? 24 : 19, '#ffd95e', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(1, 0.5));
  const Q = { k: 0 }, draw = () => { bars.clear(); rows.forEach(([, v, c], i) => { const w = 176; bars.fillStyle(0x3a2f50, 1).fillRoundedRect(50, -61 + i * 46, w, 18, 7).fillStyle(c, 1).fillRoundedRect(50, -61 + i * 46, Math.max(12, w * Math.min(1, v) * Q.k), 18, 7); }); }; draw(); box.setScale(0.8).setAlpha(0);
  sc.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 140, ease: 'Back.out' }); sc.tweens.add({ targets: Q, k: 1, duration: 420, delay: 100, onUpdate: draw });
  sc.tweens.add({ targets: big, scale: 1, alpha: 1, delay: 430, duration: 130, ease: 'Cubic.in', onComplete: () => { sfx(ev.rank === 'S' ? 'crown' : 'done', ev.rank === 'S' ? 2 : -1); vibe(ev.rank === 'S' ? [30, 20, 50] : 20); sc.cameras.main.shake(ev.rank === 'S' ? 160 : 90, ev.rank === 'S' ? 0.007 : 0.003); if (ev.rank === 'S') sc.fx.burst?.('star', x - 150, y, 18, 0xffe58a); } });
  sc.tweens.add({ targets: box, alpha: 0, delay: 1650, duration: 220, onComplete: () => box.destroy() });
}

/** 깃발 소식(꽂았어요 · 깃발에서 다시): 위에서 내려오는 작은 판. 정비 창이나 성장 카드보다 위에 뜨고, 눌러서 막지 않음 */
export function flagPlate(sc, head, sub, ms = 2900) {
  const ph = !!sc.phone, h = ph ? 84 : 70, box = sc.add.container(640, -70).setDepth(9200), a = sc.add.text(0, ph ? -17 : -14, head, titleStyle(ph ? 34 : 28, '#8affc4', { stroke: '#140c22', strokeThickness: 7 })).setOrigin(0, 0.5), b = sc.add.text(0, ph ? 20 : 17, sub, style(ph ? 25 : 19, '#fff3d0', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0, 0.5), w = Math.max(a.width, b.width) + 128, g = sc.add.graphics(), f = sc.add.graphics();
  g.fillStyle(INK, 0.96).fillRoundedRect(-w / 2, -h / 2, w, h, 16).lineStyle(3, 0x45d08a, 1).strokeRoundedRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 15); a.x = b.x = -w / 2 + 92;
  f.lineStyle(7, INK, 1).lineBetween(0, 26, 0, -28).lineStyle(4, 0xf4e2ba, 1).lineBetween(0, 25, 0, -27).fillStyle(0x45d08a, 1).fillTriangle(2, -27, 34, -15, 2, -3); f.setPosition(-w / 2 + 40, 0).setScale(1, 0); box.add([g, f, a, b]);
  sc.tweens.add({ targets: box, y: ph ? 104 : 98, duration: 260, ease: 'Back.out' }); sc.tweens.add({ targets: f, scaleY: 1, delay: 200, duration: 220, ease: 'Back.out', onStart: () => { sfx('crown', -3); vibe(18); } }); sc.tweens.add({ targets: box, y: -80, delay: ms, duration: 220, ease: 'Cubic.in', onComplete: () => box.destroy() }); return box;
}
