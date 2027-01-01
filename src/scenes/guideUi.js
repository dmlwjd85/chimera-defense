// 초보자 안내 화면(2026-11-29): 영물 만들기·키메라 합성.
//  ① 처음 할 수 있게 된 순간 말풍선 + 손가락(한 번만)  ② ❓ 도움말 4쪽(그림 + 조합 미리보기)  ③ 못 합치는 까닭·모자란 재료
// 글은 public/data/guide.json, 규칙은 src/logic/guide.js. 기존 화면 파일에는 연결 한 줄씩만 둠.
import { PAL, BORDER } from './tokens.js';
import { button, style, speciesImage, panel, hideTip } from './ui.js';
import { writeSave } from '../logic/meta.js';
import { guideT, nextPrompt, craftOptions, swapReason, previewPair, classTable, nameOf } from '../logic/guide.js';
import { className, classOf, chromoOf } from '../logic/genes.js';

const DEPTH = 3100;
const GOOD = '#9cff6b', WARN = '#ffb27a', GOLD = '#ffd84d', SOFT = '#d8d2c2';

export const guideTextOf = (scene) => (scene._guideT ??= guideT(scene.cache.json.get('guide') ?? {}, scene.D));

function markSeen(scene, key) {
  const save = scene.save; if (!save) return;
  (save.guideSeen ??= {})[key] = true;
  try { writeSave(scene.registry.get('storage'), save); } catch { /* 저장 실패는 무시 */ }
}

const unitList = (s) => [...(s.field ?? []), ...(s.bench ?? [])].filter(Boolean);

// ---------- ② 도움말 ----------
/** ❓ 도움말 창 열기 (page 0~3). 정비 화면에서 언제든 다시 볼 수 있음 */
export function openGuideHelp(scene, page = 0) {
  if (scene.modalOpen) return false;
  scene.modalOpen = true;
  hideTip(scene);   // 누른 단추의 말풍선이 창 위에 남지 않게
  const T = guideTextOf(scene), D = scene.D, s = scene.state;
  const TOTAL = 4;
  const frame = [], pageObjs = [];
  const add = (o) => { pageObjs.push(o); return o; };
  const txt = (x, y, str, size, color = '#f4f1e8', extra = {}) => add(scene.add.text(x, y, str, style(size, color, { lineSpacing: 8, ...extra })).setDepth(DEPTH + 3));
  // 글을 위에서부터 차례로 쌓음: 앞 글이 두 줄이면 다음 글이 그만큼 내려감(칸을 정해 두니 두 줄짜리가 다음 글과 겹쳤음, 2026-12-28).
  // 그래도 bottom을 넘으면 줄 사이를 먼저 좁히고, 그다음에 글씨를 조금씩 줄임. 돌려줌 = 끝난 y
  const flow = (list, y, bottom, gap = 12) => {
    const fit = (k, g) => { let at = y; for (const o of list) { o.setY(at).setFontSize(Math.round(o.guideSize * k)); at += o.height + g; } return at - g; };
    list.forEach((o) => { o.guideSize = parseFloat(o.style.fontSize); });
    let k = 1, g = gap, end = fit(k, g); while (end > bottom && k > 0.7) { if (g > gap * 0.4) g -= 2; else k -= 0.04; end = fit(k, g); }
    return end;
  };
  const sprite = (id, stage, x, y, size) => {
    const img = speciesImage(scene, id, stage, x, y, size);
    if (img) { img.setDepth(DEPTH + 3); return add(img); }
    return add(scene.add.text(x, y, '🐾', style(Math.round(size * 0.6))).setOrigin(0.5).setDepth(DEPTH + 3));
  };
  // 예로 쓰는 동물: 내 동물 중 첫 종 (없으면 여우)
  const own = unitList(s).find((u) => u.kind === 'base')?.speciesId ?? 'fox';
  const exA = D.unitById[own] ? own : D.units[0].id;
  const exB = ['crow', 'tiger', 'fox'].find((id) => id !== exA && D.unitById[id]) ?? D.units[1].id;
  const nm = (id) => D.unitById[id].name;
  const big = (x, y, str, color) => add(scene.add.text(x, y, str, style(46, color ?? '#ffe6b0', { stroke: '#000', strokeThickness: 5 })).setOrigin(0.5).setDepth(DEPTH + 3));
  const arrowLabel = (x, y, str) => txt(x, y, str, 18, GOLD, { align: 'center' }).setOrigin(0.5);

  const pages = [
    // 1쪽: 자라기
    () => {
      const xs = [250, 470, 690, 910], st = ['young', 'teen', 'adult', 'spirit'];
      xs.forEach((x, i) => {
        sprite(exA, st[i], x, 262, i === 3 ? 130 : 100 + i * 8);
        txt(x, 330, T(`p1.s${i + 1}`), 24, i === 3 ? GOLD : '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5);
      });
      [0, 1, 2].forEach((i) => { big((xs[i] + xs[i + 1]) / 2, 245, '➜', '#d4b06a'); arrowLabel((xs[i] + xs[i + 1]) / 2, 292, T(`p1.a${i + 1}`)); });
      flow(['p1.l1', 'p1.l2', 'p1.l3', 'p1.l4'].map((k, i) => txt(170, 0, T(k), 22, i === 3 ? GOLD : '#f4f1e8', { wordWrap: { width: 940 } })), 376, 604, 16);
    },
    // 2쪽: 영물 만들기
    () => {
      sprite(exA, 'adult', 250, 232, 120); sprite(exA, 'adult', 520, 232, 120); sprite(exA, 'spirit', 860, 226, 150);
      big(385, 215, '＋'); big(690, 215, '＝', GOLD);
      txt(250, 300, T('p2.mat', { name: nm(exA) }), 20, '#ffffff').setOrigin(0.5);
      txt(520, 300, T('p2.mat', { name: nm(exA) }), 20, '#ffffff').setOrigin(0.5);
      txt(860, 306, T('p2.res', { name: D.unitById[exA].stageNames.spirit }), 22, GOLD, { fontStyle: 'bold' }).setOrigin(0.5);
      flow(['p2.l1', 'p2.l2', 'p2.l3', 'p2.l4', 'p2.l5', 'p2.l6'].map((k, i) => txt(170, 0, T(k), 22, i === 4 ? WARN : i === 5 ? '#cfe8ff' : '#f4f1e8', { wordWrap: { width: 940 } })), 342, 604, 14);
    },
    // 3쪽: 키메라 합성
    () => {
      sprite(exA, 'adult', 250, 215, 100); sprite(exB, 'adult', 450, 215, 100); big(350, 205, '＋');
      big(560, 205, '➜', '#d4b06a');
      add(scene.add.circle(700, 210, 46, 0x2a1d46, 0.95).setStrokeStyle(BORDER.outline, PAL.magic, 1).setDepth(DEPTH + 3));
      big(700, 208, '🧬'); txt(700, 268, T('p3.res'), 19, '#e0c4ff', { fontStyle: 'bold' }).setOrigin(0.5);
      add(scene.add.circle(900, 210, 46, 0x24331c, 0.95).setStrokeStyle(BORDER.outline, 0x9bb86a, 1).setDepth(DEPTH + 3));
      big(900, 208, '🫠'); txt(900, 268, T('p3.fail'), 19, '#c9f27a', { fontStyle: 'bold' }).setOrigin(0.5);
      txt(250, 272, T('p3.mat', { name: nm(exA) }), 18, '#ffffff').setOrigin(0.5);
      txt(450, 272, T('p3.mat', { name: nm(exB) }), 18, '#ffffff').setOrigin(0.5);
      const W = { wordWrap: { width: 470 } };
      txt(150, 300, T('p3.h1'), 22, GOLD, { fontStyle: 'bold' });
      flow([txt(150, 332, T('p3.c1'), 19, '#9fe0a0', W), txt(150, 424, T('p3.c2'), 19, '#e8a0ff', W)], 332, 492, 8);
      txt(670, 300, T('p3.h2'), 22, GOLD, { fontStyle: 'bold' });
      flow([txt(670, 332, T('p3.c3'), 19, '#cfe8ff', W), txt(670, 424, T('p3.c4'), 19, '#ffe6b0', W)], 332, 492, 8);
      txt(150, 498, T('p3.h3'), 22, GOLD, { fontStyle: 'bold' });
      flow([txt(150, 530, T('p3.c5'), 18, '#f4f1e8', { wordWrap: { width: 980 } })], 530, 608);
    },
    // 4쪽: 조합 미리보기 (동물 둘을 누르면 확률·결과·모자란 것)
    () => previewPage(),
  ];

  // --- 4쪽: 조합 미리보기 ---
  let picks = [];
  const previewObjs = [];
  const clearPreview = () => { previewObjs.splice(0).forEach((o) => o.destroy()); };
  function previewPage() {
    const ids = classTable(D).flatMap((c) => c.members.map((m) => ({ ...m, cls: c })));
    const opt = craftOptions(s, D).find((o) => o.kind === 'chimera' || o.kind === 'spirit');
    if (!picks.length && opt) { const U = unitList(s); picks = [U.find((u) => u.uid === opt.a).speciesId, U.find((u) => u.uid === opt.b).speciesId]; }
    txt(150, 142, T('p4.lead'), 20, SOFT, { wordWrap: { width: 980 } }).setLineSpacing(2);
    const stepX = 1000 / ids.length, chipRefs = [];
    ids.forEach((m, i) => {
      const x = 150 + stepX * (i + 0.5), y = 218;
      const ring = add(scene.add.graphics().setDepth(DEPTH + 2));
      const nameT = txt(x, y + 36, m.name, 14, '#ffffff').setOrigin(0.5, 0);
      sprite(m.id, 'adult', x, y - 6, 52);
      add(scene.add.text(x + 21, y - 30, m.cls.icon, style(13)).setOrigin(0.5).setDepth(DEPTH + 4));
      const zone = add(scene.add.zone(x, y + 8, stepX - 2, 76).setInteractive({ useHandCursor: true }).setDepth(DEPTH + 5));
      zone.on('pointerdown', () => { picks = picks.length >= 2 ? [m.id] : [...picks, m.id]; redraw(); });
      chipRefs.push({ x, y, ring, id: m.id, nameT });
    });
    const redraw = () => {
      chipRefs.forEach((c) => {
        c.ring.clear();
        const k = picks.indexOf(c.id), k2 = picks.lastIndexOf(c.id);
        if (k >= 0) { c.ring.fillStyle(k === 0 ? PAL.gold : PAL.info, 0.18).fillRoundedRect(c.x - stepX / 2 + 2, c.y - 44, stepX - 4, 97, 10).lineStyle(BORDER.outline, k2 > k ? PAL.success : k === 0 ? PAL.gold : PAL.info, 1).strokeRoundedRect(c.x - stepX / 2 + 2, c.y - 44, stepX - 4, 97, 10); }
        else c.ring.lineStyle(BORDER.inner, 0x3b4b5e, 0.8).strokeRoundedRect(c.x - stepX / 2 + 2, c.y - 44, stepX - 4, 97, 10);
      });
      clearPreview(); drawResult();
    };
    const put = (o) => { previewObjs.push(o); pageObjs.push(o); return o; };
    const ptxt = (x, y, str, size, color, extra = {}) => put(scene.add.text(x, y, str, style(size, color, { lineSpacing: 6, ...extra })).setDepth(DEPTH + 3));
    function drawResult() {
      const g = put(scene.add.graphics().setDepth(DEPTH + 2));
      g.fillStyle(0x0d1622, 0.9).fillRoundedRect(150, 286, 480, 200, 12).lineStyle(BORDER.outline, 0x3b4b5e, 1).strokeRoundedRect(150, 286, 480, 200, 12);
      g.fillStyle(0x0d1622, 0.9).fillRoundedRect(650, 286, 480, 200, 12).lineStyle(BORDER.outline, 0x3b4b5e, 1).strokeRoundedRect(650, 286, 480, 200, 12);
      ptxt(670, 296, T('p4.need'), 20, GOLD, { fontStyle: 'bold' });
      if (picks.length < 2) {
        ptxt(170, 300, T('p4.pick'), 21, '#ffffff', { wordWrap: { width: 440 } });
        ptxt(670, 334, picks.length ? '…' : '', 20, SOFT);
      } else {
        const [a, b] = picks, p = previewPair(s, D, a, b);
        const kindKey = p.kind === 'spirit' ? 'p4.kindSpirit' : p.cross ? 'p4.kindCross' : 'p4.kindChimera';
        const L = [], ltxt = (...q) => { const o = ptxt(...q); L.push(o); return o; }, R = [];
        ltxt(170, 296, `${nm(a)} ＋ ${nm(b)}`, 26, '#ffffff', { fontStyle: 'bold' });
        ltxt(170, 336, T(kindKey), 20, p.kind === 'spirit' ? GOLD : p.cross ? '#e8a0ff' : '#9fe0a0');
        ltxt(170, 368, p.sure ? T('p4.chanceSure') : T('p4.chance', { chance: p.chance }), 24, p.sure || p.chance >= 70 ? GOOD : p.chance >= 45 ? GOLD : '#ff9f6b', { fontStyle: 'bold' });
        ltxt(170, 406, p.resultName ? T('p4.result', { name: p.resultName }) : T('p4.resultUnknown'), 18, p.resultName ? '#ffe6b0' : '#c4a6ff', { wordWrap: { width: 440 } });
        [a, ...(a === b ? [] : [b])].forEach((id, i) => ltxt(170, 446 + i * 20, T('p4.chromo', { name: nm(id), cls: className(classOf(id, D), D).join(' '), n: chromoOf(id, D) ?? '-' }), 14, SOFT));
        p.needs.forEach((nl, i) => R.push(ptxt(670, 330 + i * 70, T(nl.key, nl.vars), 19, nl.ok ? GOOD : WARN, { wordWrap: { width: 440 } })));
        if (p.ready) R.push(ptxt(670, 330 + p.needs.length * 70 + 4, '👆 ' + T('p3.c6'), 15, '#8fd3ff', { wordWrap: { width: 440 } }));
        flow(L, 294, 480, 6); flow(R, 330, 480, 8);
      }
      // 지금 가진 동물로 할 수 있는 것
      ptxt(150, 498, T('p4.can'), 19, GOLD, { fontStyle: 'bold' });
      const U = unitList(s), byId = (id) => U.find((u) => u.uid === id);
      const lines = [], seen = new Set();
      for (const o of craftOptions(s, D)) {
        const A = byId(o.a), B = byId(o.b);
        const sig = `${o.kind}:${[A.speciesId ?? A.parts, B.speciesId ?? B.parts].map(String).sort().join('+')}`;
        if (seen.has(sig)) continue; seen.add(sig);
        if (o.kind === 'truth') lines.push(T('p4.canTruth', { a: nameOf(A, D), b: nameOf(B, D) }));
        else if (o.kind === 'spirit') lines.push(T('p4.canSpirit', { name: nameOf(A, D) }));
        else if (o.kind === 'chimera') lines.push(T('p4.canChimera', { a: nameOf(A, D), b: nameOf(B, D), chance: o.chance }));
        else if (o.kind === 'reslime') lines.push(T('p4.canReslime', { chance: o.chance }));
        else if (o.kind === 'evolve') lines.push(T('p4.canEvolve', { name: nameOf(A, D) }));
        if (lines.length >= 3) break;
      }
      flow(!lines.length ? [ptxt(150, 526, T('p4.canNone'), 17, SOFT, { wordWrap: { width: 980 } })]
        : lines.map((l, i) => ptxt(150, 526 + i * 26, '• ' + l, 18, '#f4f1e8', { wordWrap: { width: 980 } })), 526, 606, 4);
    }
    redraw();
  }

  // --- 틀: 바탕·제목·넘기기 ---
  const fr = (o) => { frame.push(o); return o; };
  fr(scene.add.rectangle(640, 360, 1280, 720, PAL.shade, 0.72).setInteractive().setDepth(DEPTH));
  fr(panel(scene, 120, 56, 1040, 610, { depth: DEPTH + 1, alpha: 0.98 }));
  const titleT = fr(scene.add.text(150, 76, '', style(32, '#ffe6b0', { fontStyle: 'bold', stroke: '#2a1a08', strokeThickness: 5 })).setDepth(DEPTH + 3));
  const pageT = fr(scene.add.text(1130, 84, '', style(20, SOFT)).setOrigin(1, 0).setDepth(DEPTH + 3));
  const leadT = fr(scene.add.text(150, 124, '', style(24, GOLD, { wordWrap: { width: 980 } })).setDepth(DEPTH + 3));
  const btns = [];
  let cur = 0, closed = false;
  const show = (i) => {
    cur = Math.max(0, Math.min(TOTAL - 1, i));
    pageObjs.splice(0).forEach((o) => o.destroy()); previewObjs.length = 0;
    titleT.setText(T(`p${cur + 1}.title`)); pageT.setText(T('help.page', { n: cur + 1, total: TOTAL }));
    leadT.setText(cur < 3 ? T(`p${cur + 1}.lead`) : '');
    pages[cur]();
    prev.setEnabled(cur > 0); next.setEnabled(cur < TOTAL - 1);
    if (!(scene.save?.guideSeen?.help)) markSeen(scene, 'help');
  };
  const close = () => {
    if (closed) return; closed = true;
    scene.input.keyboard?.off('keydown-ESC', onEsc); scene.input.keyboard?.off('keydown-LEFT', onLeft); scene.input.keyboard?.off('keydown-RIGHT', onRight);
    btns.forEach((b) => b.destroy()); pageObjs.splice(0).forEach((o) => o.destroy()); frame.forEach((o) => o.destroy());
    scene.modalOpen = false; scene.guideHelpOpen = false;
  };
  const onEsc = () => close(), onLeft = () => show(cur - 1), onRight = () => show(cur + 1);
  const prev = button(scene, 215, 636, 140, 44, T('help.prev'), () => show(cur - 1), { depth: DEPTH + 4, size: 18, fill: 0x1f2a4a });
  const next = button(scene, 1075, 636, 140, 44, T('help.next'), () => show(cur + 1), { depth: DEPTH + 4, size: 18, fill: 0x3a6b3a, stroke: PAL.success });
  const replay = button(scene, 470, 636, 270, 44, T('help.replay'), () => { if (scene.save) { delete scene.save.guideSeen; delete scene.save.guideOff; try { writeSave(scene.registry.get('storage'), scene.save); } catch { /* 무시 */ } markSeen(scene, 'help'); } scene.toast?.(T('help.replayDone'), '#9cff6b'); }, { depth: DEPTH + 4, size: 15, fill: 0x24303f, stroke: PAL.info });
  const closeB = button(scene, 880, 636, 130, 44, T('help.close'), close, { depth: DEPTH + 4, size: 18, fill: PAL.s2, stroke: 0xa8b0b8 });
  btns.push(prev, next, replay, closeB);
  scene.input.keyboard?.on('keydown-ESC', onEsc); scene.input.keyboard?.on('keydown-LEFT', onLeft); scene.input.keyboard?.on('keydown-RIGHT', onRight);
  scene.guideHelpOpen = true;
  show(page);
  return true;
}

/** 정비 화면의 ❓ 합치기 단추 (이미 있는 단추·글자와 안 겹치게 정해 둔 자리) */
export function addGuideButton(scene) {
  const T = guideTextOf(scene);
  const b = button(scene, 64, 128, 104, 32, T('help.button'), () => openGuideHelp(scene, 0), { depth: 62, size: 15, fill: 0x2a3a6a, stroke: PAL.info, tip: T('help.tip') });
  scene.slots.push(b);   // 정비 화면을 다시 그릴 때 같이 지워짐
  return b;
}

// ---------- ① 처음 안내 말풍선 + 손가락 ----------
function drawBubble(scene, live) {
  const T = guideTextOf(scene);
  live.objs?.forEach((o) => scene.tweens.killTweensOf(o));
  const objs = [];
  const mk = (o) => { objs.push(o); scene.addUi(o); return o; };
  const W = 560, X = 40, Y = 150;
  const text = mk(scene.add.text(X + 18, Y + 42, T(`prompt.${live.key}`, live.vars), style(20, '#0d1222', { lineSpacing: 6, wordWrap: { width: W - 36 } })).setDepth(2791));
  const H = text.height + 98;
  const g = mk(scene.add.graphics().setDepth(2790));
  g.fillStyle(PAL.shade, 0.35).fillRoundedRect(X + 3, Y + 5, W, H, 14).fillStyle(0xfff0b8, 0.98).fillRoundedRect(X, Y, W, H, 14).lineStyle(BORDER.outline, 0xd4a017, 1).strokeRoundedRect(X, Y, W, H, 14);
  mk(scene.add.text(X + 18, Y + 12, T('prompt.title'), style(16, '#8a5a00', { fontStyle: 'bold' })).setDepth(2791));
  const ok = button(scene, X + W - 255, Y + H - 28, 110, 34, T('prompt.ok'), () => dismiss(scene), { depth: 2792, size: 16, fill: 0x3a6b3a, stroke: PAL.success });
  const more = button(scene, X + W - 105, Y + H - 28, 130, 34, T('prompt.more'), () => { dismiss(scene); openGuideHelp(scene, live.page); }, { depth: 2792, size: 16, fill: 0x2a3a6a, stroke: PAL.info });
  objs.push(ok, more); scene.ui.push(ok, more);
  // 손가락: 첫째 동물에서 둘째 동물로 끌어 가는 모습
  if (live.a != null && live.b != null) {
    const pa = scene.posOf('u', live.a), pb = scene.posOf('u', live.b);
    if (pa && pb) {
      const hand = mk(scene.add.text(pa[0], pa[1] - 10, '👆', style(46)).setOrigin(0.5, 0).setDepth(2795));
      scene.tweens.add({ targets: hand, x: { from: pa[0], to: pb[0] }, y: { from: pa[1] - 10, to: pb[1] - 10 }, duration: 1100, hold: 350, repeat: -1, ease: 'Sine.inOut', repeatDelay: 300 });
      [pa, pb].forEach((p, i) => { const r = mk(scene.add.circle(p[0], p[1] + 16, 46).setStrokeStyle(BORDER.outline, i ? PAL.info : PAL.gold).setDepth(2794)); scene.tweens.add({ targets: r, alpha: { from: 1, to: 0.25 }, duration: 600, yoyo: true, repeat: -1 }); });
    }
  }
  live.objs = objs;
}

function dismiss(scene) {
  const live = scene.guideLive; scene.guideLive = null;
  live?.objs?.forEach((o) => { try { scene.tweens.killTweensOf(o); o.destroy(); } catch { /* 이미 지워짐 */ } });
  live?.timer?.remove?.();
}

/** showRegroup 끝에서 부름: 처음 할 수 있게 된 합치기가 있으면 말풍선(교전마다 최대 하나, 본 안내는 저장해서 다시 안 뜸) */
export function craftPrompt(scene) {
  const s = scene.state;
  if (!s || s.phase !== 'regroup' || scene.leaving || scene.modalOpen || !scene.save) return;
  const live = scene.guideLive;
  if (live && (live.enc !== s.enc || scene.time.now > live.until)) dismiss(scene);
  if (scene.guideLive) { drawBubble(scene, scene.guideLive); return; }
  if (s.duel || scene.tut || scene.save.guideOff || (s.tLevel ?? 2) === 0 || scene.guideEnc === s.enc) return;
  const p = nextPrompt(s, scene.D, scene.save.guideSeen ?? {});
  if (!p) return;
  scene.guideEnc = s.enc;
  markSeen(scene, p.key);
  startLive(scene, { ...p, enc: s.enc });
}

function startLive(scene, live) {
  live.until = scene.time.now + 20000;
  scene.guideLive = live;
  drawBubble(scene, live);
  live.timer = scene.time.delayedCall(20000, () => { if (scene.guideLive === live) dismiss(scene); });
}

/** 합친 직후: 말풍선을 치우고, 처음 슬라임이 되면 다시 합성 안내 */
export function afterMerge(scene, r) {
  dismiss(scene);
  if (r?.kind !== 'weak' || !scene.save || scene.save.guideOff || scene.save.guideSeen?.slime) return;
  markSeen(scene, 'slime');
  startLive(scene, { key: 'slime', page: 2, vars: {}, enc: scene.state.enc });
}

// ---------- ③ 못 합치는 까닭 ----------
/** 끌어서 다른 동물 위에 올렸는데 합칠 수 없을 때, 왜 안 되는지 한 줄(없으면 null) */
export function dropWhyText(scene, uid, toRef) {
  const s = scene.state, T = guideTextOf(scene);
  const a = unitList(s).find((u) => u.uid === uid);
  const b = toRef.where === 'seat' ? s.field.find((u) => u.uid === s.seats[toRef.index]) : s.bench[toRef.index];
  const r = swapReason(a, b, scene.D);
  return r ? T(r.key, r.vars) : null;
}
