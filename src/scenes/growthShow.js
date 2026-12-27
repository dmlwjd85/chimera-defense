// 자라는 순간(2026-12-27 "전투 끝나고 성장할 때 애니메이션 넣어줘. 갑자기 바뀌니까 당황스럽네").
//  교전이 끝나도 필드의 모습은 그대로 두었다가(GauntletScene.holdGrowth), 여기서 한 번에 보여 줌:
//  폴짝 → 빛이 모임 → 하얀 실루엣이 어린 모습과 자란 모습을 점점 빠르게 오감 → 펑! 자란 모습 → 이름과 능력치. 누르면 바로 넘어감
import { style, titleStyle } from './ui.js';
import { unitRig } from './rigs.js';
import { phoneLayout } from '../logic/reading.js';
import { GROW_T, morphSide, growSpots } from '../logic/growMoment.js';
import { statLine } from '../logic/gauntlet.js';
import { GAUNTLET_UNIT_SCALE } from '../logic/bodySize.js';
import { unitSizeFix } from './unitSize.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';

const STAGE_KO = { young: '어린', teen: '성장기', adult: '성체' }, COL = { teen: 0x9cff6b, adult: 0xffd84d };
/** rows = state.xpLast 가운데 자란 줄. unitOf(uid) = 자란 동물. done() = 끝난 뒤. 돌려주는 함수를 부르면 바로 끝남 */
export function showGrowing(sc, rows, unitOf, done) {
  const list = rows.map((r) => ({ r, u: unitOf(r.uid) })).filter((q) => q.u).slice(0, 4); if (!list.length) { done(); return null; }
  const D0 = 3290, ph = phoneLayout(), spots = growSpots(list.length), foot = 486, objs = [], tws = [], add = (o) => { objs.push(o); return o; }; let open = true, t = 0, fading = false;
  const shade = add(sc.add.rectangle(640, 360, 1280, 720, 0x120a24, 0.93).setDepth(D0).setInteractive()), g = add(sc.add.graphics().setDepth(D0 + 1)), top = add(sc.add.graphics().setDepth(D0 + 5).setBlendMode('ADD'));
  const title = add(sc.add.text(640, 96, '어? 몸에서 빛이 나요!', titleStyle(ph ? 42 : 38, '#fff0b8', { stroke: '#140c22', strokeThickness: 8 })).setOrigin(0.5).setDepth(D0 + 6)), hint = add(sc.add.text(640, 682, '톡 누르면 넘어가요', style(ph ? 20 : 17, '#c9b8e8')).setOrigin(0.5).setDepth(D0 + 6));
  const items = list.map(({ r, u }, i) => {
    // 자란 모습의 키가 size px쯤 되게(작은 새도 큰 곰도 잘 보이게). 어린 모습은 같은 배율이라 작아 보임
    const base = GAUNTLET_UNIT_SCALE * unitSizeFix(sc, u, GAUNTLET_UNIT_SCALE), probe = sc.add.container(0, 0), pr = unitRig(sc, u, probe, base), tall = pr?.view?.topY ? Math.abs(pr.view.topY()) : 90; probe.destroy(true);
    const old = { ...u, stage: r.stage, copy: null }, at = { x: spots[i].x, size: Math.max(1.5, Math.min(4.2, spots[i].size / Math.max(40, tall))), h: spots[i].size }, mk = (who, z) => { const c = add(sc.add.container(at.x, foot).setDepth(D0 + z)), rig = unitRig(sc, who, c, GAUNTLET_UNIT_SCALE * unitSizeFix(sc, who, GAUNTLET_UNIT_SCALE) * at.size); rig?.inst.play('idle', { loop: true }); rig?.view.update(0); return { c, rig }; };
    const a = mk(old, 3), b = mk(u, 4); b.c.setVisible(false); const col = COL[r.now] ?? 0xffd84d, now = statLine(u, sc.D), was = r.old ?? now, w = list.length > 2 ? 270 : 380;
    const name = add(sc.add.text(at.x, foot + 52, r.from, style(ph ? 27 : 24, '#ffffff', { stroke: '#140c22', strokeThickness: 6 })).setOrigin(0.5).setDepth(D0 + 6)); if (name.width > w) name.setScale(w / name.width);
    const stat = add(sc.add.text(at.x, foot + 98, `❤ ${was.hp} → ${now.hp}   ⚔ ${was.atk} → ${now.atk}`, style(ph ? 22 : 19, '#ffe9a8', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5).setDepth(D0 + 6).setAlpha(0)); if (stat.width > w) stat.setScale(w / stat.width);
    return { r, u, a, b, at, col, name, stat, late: i * GROW_T.late, beat: 0, side: false, seed: i * 2.1 };
  });
  const end = items[items.length - 1].late + GROW_T.hello + GROW_T.gather + GROW_T.morph + GROW_T.show;
  const finish = () => { if (!open) return; open = false; sc.events.off('update', step); tws.forEach((x) => x?.remove?.()); objs.forEach((o) => o.destroy()); done(); };
  const fade = () => { if (fading || !open) return; fading = true; tws.push(sc.tweens.add({ targets: objs.filter((o) => o !== g && o !== top), alpha: 0, duration: 200, onComplete: finish })); g.clear(); top.clear(); };
  const white = (rig, on) => { const n = rig?.inst; if (n) { n.flashDur = 1; n.flashLeft = on ? 1 : 0; } };
  const pop = (q) => {
    const { at, b } = q; q.popped = true; q.a.c.setVisible(false); b.c.setVisible(true).setScale(1.34); white(b.rig, false); q.popAt = t; b.rig?.inst.play(b.rig.inst.anims.victory ? 'victory' : 'idle', { loop: true });
    tws.push(sc.tweens.add({ targets: b.c, scale: 1, duration: 420, ease: 'Back.out' })); q.name.setText(`${q.r.to}!`).setColor('#ffe27a').setScale(1); const w = list.length > 2 ? 270 : 380, k = Math.min(1, w / q.name.width) * 1.16; q.name.setScale(k * 1.7); tws.push(sc.tweens.add({ targets: q.name, scale: k, duration: 260, ease: 'Back.out' }), sc.tweens.add({ targets: q.stat, alpha: 1, duration: 220, delay: 260 }));
    q.sparks = Array.from({ length: 16 }, (_, i) => ({ a: (i / 16) * Math.PI * 2 + q.seed, v: 210 + ((i * 53) % 130), s: 5 + (i % 3) * 3 })); sc.cameras.main.shake(140, 0.005); sfx('evolve'); if (q.r.now === 'adult') sfx('crown', -4); vibe(30);
  };
  const step = (time, delta) => {
    if (!open || fading) return; const dt = Math.min(0.05, delta / 1000); t += dt; g.clear(); top.clear();
    title.setY(96 + Math.sin(t * 3) * 3).setScale(1 + 0.02 * Math.sin(t * 5)); if (items.every((q) => q.popped) && title.text[0] === '어') title.setText('무럭무럭 자랐어요!');
    for (const q of items) {
      const k = t - q.late, x = q.at.x, cy = foot - q.at.h * 0.46; if (k < 0) { q.a.rig?.view.update(dt); continue; }
      const T1 = GROW_T.hello, T2 = T1 + GROW_T.gather, T3 = T2 + GROW_T.morph, glow = Math.min(1, k / T2);
      // 발밑 빛 무대와 뒤쪽 빛살
      g.fillStyle(q.col, 0.1 + 0.12 * glow).fillEllipse(x, foot + 8, 250 * (0.7 + 0.3 * glow), 52).lineStyle(4, q.col, 0.35 + 0.5 * glow).strokeEllipse(x, foot + 8, 210 + 14 * Math.sin(k * 6), 42);
      if (k > T1) { const p = k < T3 ? (k - T1) / (T3 - T1) * 0.7 : Math.max(0.3, 1 - (k - T3) * 0.6), L = 330; g.fillStyle(q.col, 0.13 * p); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + k * 0.7; g.fillTriangle(x, cy, x + Math.cos(a - 0.09) * L, cy + Math.sin(a - 0.09) * L, x + Math.cos(a + 0.09) * L, cy + Math.sin(a + 0.09) * L); } }
      if (k < T1) { const h = Math.abs(Math.sin((k / T1) * Math.PI * 2)); q.a.c.y = foot - h * 22; q.a.rig?.view.update(dt); continue; }
      q.a.c.y = foot;
      if (!q.popped) {
        // 빛 알갱이가 몸으로 모여듦
        for (let i = 0; i < 12; i++) { const p = (k * 1.3 + i * 0.618) % 1, a = i * 2.4 + q.seed, R = (1 - p) * 190; top.fillStyle(i % 3 ? q.col : 0xffffff, 0.35 + p * 0.6).fillRect(x + Math.cos(a) * R - 4, cy + Math.sin(a) * R * 0.8 - 4, 8, 8); }
        const m = k - T2, on = k > T1 + GROW_T.gather * 0.45, side = m > 0 && morphSide(m); if (on && !q.lit) { q.lit = true; sfx('hold', -2); }
        if (side !== q.side) { q.side = side; sfx('note', -6 + Math.min(6, q.beat)); q.beat++; }
        const z = 1 + (m > 0 ? 0.05 + 0.07 * Math.min(1, m / GROW_T.morph) * Math.abs(Math.sin(k * 14)) : 0.03 * Math.sin(k * 20)), sh = m > 0 ? Math.sin(k * 46) * 3 * (m / GROW_T.morph) : 0;
        q.a.c.setVisible(!side).setScale(z).setX(x + sh); q.b.c.setVisible(side).setScale(z).setX(x + sh); white(q.a.rig, on); white(q.b.rig, on); (side ? q.b : q.a).rig?.view.update(dt * 0.5);
        if (k >= T3) { q.b.c.setX(x); pop(q); }
      } else {
        q.b.rig?.view.update(dt); const p = t - q.popAt;
        if (p < 0.5) { const e = 1 - (1 - p / 0.5) ** 3; top.fillStyle(0xffffff, 0.4 * (1 - p / 0.5)).fillCircle(x, cy, 50 + 90 * e).fillStyle(q.col, 0.28 * (1 - p / 0.5)).fillCircle(x, cy, 70 + 150 * e).lineStyle(8 * (1 - p / 0.5) + 1, q.col, 1 - p / 0.5).strokeCircle(x, cy, 60 + 230 * e); }
        if (p < 0.9) for (const s of q.sparks) { const d = s.v * (1 - (1 - p / 0.9) ** 2), a = 1 - p / 0.9; top.fillStyle(q.col, a).fillRect(x + Math.cos(s.a) * d - s.s / 2, cy + Math.sin(s.a) * d * 0.8 + 60 * p * p - s.s / 2, s.s, s.s); }
      }
    }
    if (t >= end) fade();
  };
  sc.events.on('update', step); sfx('companion', -4);
  shade.on('pointerup', () => { if (t < 0.25) return; if (items.every((q) => q.popped)) return fade(); for (const q of items) if (!q.popped) { white(q.a.rig, false); q.b.c.setX(q.at.x); pop(q); } t = Math.max(t, end - 1); });      // 한 번 누르면 자란 모습으로, 또 누르면 닫힘
  return finish;
}
