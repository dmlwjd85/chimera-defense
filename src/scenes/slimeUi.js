// 슬라임 반전 화면(2026-11-29): 등급 오라 · 쪼개짐 · 꿀꺽 · 변신 · 실패 이름 카드. 규칙은 src/logic/slime.js, 숫자·문구는 public/data/slime.json
import { enemyRig } from './rigs.js';
import { style } from './ui.js';
import { sfx } from './sfx.js';
import { gradeOf, slimeTier, slimeRoles, slimePaths } from '../logic/slime.js';

const hexN = (h, d = 0x9cff6b) => (h ? parseInt(h.slice(1), 16) : d);

/** 변신한 슬라임: 따라 한 적의 그림(우리 쪽을 보게 뒤집고, 등급 색을 살짝 입혀 '우리 편 젤리'로 보이게). 그림이 없으면 null */
export function disguiseRig(scene, u, parent, scale) {
  if (!u.copy || !scene.D?.enemyById?.[u.copy.id]) return null;
  const def = scene.D.enemyById[u.copy.id];
  const fake = { id: u.copy.id, eid: -u.uid, boss: u.copy.boss, lookTier: u.copy.lookTier ?? 0, skin: def.skin, speed: def.speed ?? 1, tint: null };
  const px = (u.copy.boss ? 60 : 34) * 2.2 * 1.3 * (u.copy.boss ? 0.62 : 1);   // 보스 모습은 칸에 맞게 줄임(옆 칸을 덮지 않게)
  const rig = enemyRig(scene, fake, parent, px, scale * (u.copy.boss ? 0.62 : 1));
  if (!rig) return null;
  rig.inst.setFacing?.(-(rig.inst.facing ?? 1));
  const g = gradeOf(u, scene.D);
  if (rig.view && 'tint' in rig.view) rig.view.tint = lighten(hexN(g?.body), 0.2);
  parent.setAlpha?.(0.78);   // 젤리처럼 살짝 비침(우리 편 변신 표시) + 발밑 등급 오라
  return rig;
}
const lighten = (c, k) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (x) => Math.round(x + (255 - x) * k); return (f(r) << 16) | (f(g) << 8) | f(b); };

/** 등급 오라: 발밑에 은은한 빛 타원 + (왕·신화급) 천천히 떠오르는 작은 빛 몇 개. 차분한 전투(#97)에 맞게 작고 느리게 */
export function slimeAura(scene, u) {
  const g = gradeOf(u, scene.D);
  if (!g) return null;
  const role=slimeRoles[u.slimeRole];
  const col = role?.color ?? hexN(g.aura), c = scene.add.container(0, 0);
  if(role){
    const badge=scene.add.graphics();
    badge.fillStyle(0x131931,.88).fillCircle(-33,30,13);
    badge.lineStyle(2,col).strokeCircle(-33,30,13);
    badge.fillStyle(col);
    if(u.slimeRole==='guard'){
      badge.fillRect(-40,23,14,8).fillTriangle(-40,30,-26,30,-33,38);
      badge.fillStyle(0x243355).fillRect(-34,24,2,10);
    }else if(u.slimeRole==='echo'){
      badge.strokeCircle(-36,28,5).strokeCircle(-30,32,5);
    }else{
      badge.fillTriangle(-42,26,-34,26,-37,35).fillTriangle(-32,26,-24,26,-29,35);
    }
    c.add(badge);
  }
  const glow = scene.add.ellipse(0, 34, 92, 26, col, g.auraAlpha ?? 0.3);
  const rim = scene.add.ellipse(0, 34, 92, 26).setStrokeStyle(2, col, Math.min(1, (g.auraAlpha ?? 0.3) + 0.35));
  c.add([glow, rim]);
  scene.tweens.add({ targets: glow, alpha: { from: (g.auraAlpha ?? 0.3) * 0.55, to: g.auraAlpha ?? 0.3 }, scaleX: { from: 0.94, to: 1.04 }, yoyo: true, repeat: -1, duration: 1100, ease: 'Sine.inOut' });
  const n = u.splitGen ? 0 : g.sparkle ?? 0;
  for (let i = 0; i < n; i++) {
    const dot = scene.add.circle(0, 0, 2.2, col, 0.9);
    c.add(dot);
    const loop = () => { if (!dot.scene) return; dot.setPosition(-30 + Math.random() * 60, 30); dot.setAlpha(0); scene.tweens.add({ targets: dot, y: -30 - Math.random() * 40, alpha: { from: 0.95, to: 0 }, duration: 1600 + Math.random() * 900, delay: i * 420, onComplete: loop }); };
    loop();
  }
  return c;
}

/** 쪼개짐: 엄마 자리에서 젤리 방울이 튀고, 조각은 엄마 자리에서 통 튀어나와 제자리로(그 위치는 sync가 처리) */
export function onSplit(scene, ev) {
  const p = scene.posOf('u', ev.uid); if (!p) return;
  const g = gradeOf(scene.state.field.find((x) => x.uid === ev.uid) ?? {}, scene.D), col = hexN(g?.body);
  scene.fx.burst?.('puff', p[0], p[1] + 20, 8, col);
  for (let i = 0; i < 6; i++) {
    const b = scene.add.circle(p[0], p[1], 5 + Math.random() * 4, col, 0.9).setDepth(1650);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 40 + Math.random() * 50;
    scene.tweens.add({ targets: b, x: p[0] + Math.cos(a) * d, y: p[1] + Math.sin(a) * d + 30, alpha: 0, scale: 0.4, duration: 520, ease: 'Quad.out', onComplete: () => b.destroy() });
  }
  (scene.splitFrom ??= new Map());
  for (const k of ev.kids ?? []) scene.splitFrom.set(k, { x: p[0], y: p[1] });
  scene.say(p[0], p[1] - 100, ev.gen > 1 ? '또 쪼개짐!' : '쪼개짐!', col, { size: 18, hold: 520, pri: 2, force: true });
  sfx('slimeSplit');
}

/** sync에서 조각 그림을 처음 만들 때: 엄마 자리에서 작게 시작해 통 커지며 튀어나옴 */
export function splitArrive(scene, v, uid) {
  const from = scene.splitFrom?.get(uid); if (!from) return;
  scene.splitFrom.delete(uid);
  v.c.setPosition(from.x, from.y);
  v.z = 0.35;
  scene.tweens.add({ targets: v, z: 1, duration: 420, ease: 'Back.out' });
}

/** 꿀꺽: 적이 슬라임 쪽으로 빨려 들어가며 작아짐 + '꿀꺽!' */
export function onSwallow(scene, ev) {
  const a = scene.posOf('u', ev.uid), ev2 = scene.eViews.get(ev.eid);
  if (!a) return;
  const u = scene.state.field.find((x) => x.uid === ev.uid), col = hexN(gradeOf(u ?? {}, scene.D)?.aura);
  if (ev2?.c?.scene) { ev2.swallowed = true; scene.tweens.add({ targets: ev2.c, x: a[0] + 10, y: a[1], scale: 0.1, alpha: 0, duration: 380, ease: 'Quad.in' }); }
  scene.fx.ring?.(a[0], a[1] + 24, 'green', 1.2, 420);
  scene.fx.burst?.('puff', a[0], a[1] + 10, 6, col);
  scene.floatAt(a[0], a[1] - 140, '꿀꺽!', '#' + col.toString(16).padStart(6, '0'), 24, 2);   // 말풍선 줄 서기(say)에 밀리지 않게 바로 띄움
  sfx('swallow');
}

/** 변신: 연기 펑 + '○○ 흉내!' (그림은 sync가 key로 새로 만듦) */
export function onCopy(scene, ev) {
  const p = scene.posOf('u', ev.uid); if (!p) return;
  const name = scene.D.enemyById?.[ev.id]?.name ?? '';
  scene.fx.burst?.('puff', p[0], p[1] + 10, 14, 0xffffff);
  scene.fx.burst?.('star', p[0], p[1] - 30, 5, 0xffe066);
  scene.say(p[0], p[1] - 120, `펑! ${name} 흉내${ev.boss ? ' (보스는 겉모습만 크게)' : ''}`, 0xffe9a8, { size: 17, hold: 900, pri: 2, force: true });
  sfx('slimeCopy');
}

/** 조각이 다 쓰러짐: 그 슬라임은 쓰러진 것(다시 안 뭉침) */
export function onGone(scene, ev) {
  const p = scene.posOf('u', ev.uid); if (!p) return;
  scene.floatAt(p[0], p[1] - 90, '조각이 다 쓰러짐…', '#b0bec5', 14, 1);
  sfx('slimeGone');
}

/** 다시 뭉침(교전 끝) */
export function onReform(scene, ev) {
  const p = scene.posOf('u', ev.uid); if (!p) return;
  scene.floatAt(p[0], p[1] - 90, `다시 뭉침! ❤${ev.pct}%`, '#9cff6b', 15, 2);
  sfx('slimeReform');
}

/** 합성 실패 → 슬라임 이름 카드: 뻘한 이름 + 살짝 놀림 + 반전 힌트. 누르거나 3.2초 뒤 닫힘 */
export function slimeCard(scene, r, extra = '', onClose = null) {
  const u = r.unit, g = gradeOf(u, scene.D), col = g?.body ?? '#9cff6b';
  const root = scene.add.container(640, 300).setDepth(2900);
  const w = 560, h = 210;
  const dim = scene.add.rectangle(0, 60, 1280 * 2, 720 * 2, 0x000000, 0.55);   // 뒤 안내 말풍선과 겹쳐 보이지 않게 화면을 살짝 가림
  const bg = scene.add.graphics();
  bg.fillStyle(0x0d141d, 0.94).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
  bg.lineStyle(3, hexN(col), 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  const head = scene.add.text(0, -h / 2 + 26, r.king ? (slimeTier(u) >= 2 ? '🌟 신화급 슬라임 탄생?!' : '👑 슬라임끼리 뭉쳤어요') : `🫠 합성 실패 (성공 ${r.chance ?? '?'}%)${extra ? ' · ' + extra : ''}`, style(16, '#cfd8dc', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5);
  const name = scene.add.text(0, -h / 2 + 66, `"${u.stats.name}"`, style(28, col, { stroke: '#000', strokeThickness: 5 })).setOrigin(0.5);
  const tease = scene.add.text(0, -h / 2 + 112, r.tease?.tease ?? '', style(16, '#ffffff', { stroke: '#000', strokeThickness: 3, wordWrap: { width: w - 60 }, align: 'center' })).setOrigin(0.5);
  const hint = scene.add.text(0, h / 2 - 34, `💡 반전: ${r.tease?.hint ?? '쓰러지면 쪼개져서 또 싸워요'}`, style(15, '#ffe9a8', { stroke: '#000', strokeThickness: 3, wordWrap: { width: w - 60 }, align: 'center' })).setOrigin(0.5);
  if(slimePaths(scene.state,scene.D))hint.setText('정비 때 슬라임을 눌러 진화하거나 부모를 기억하세요.');
  root.add([dim, bg, head, name, tease, hint]);
  root.setScale(0.6).setAlpha(0);
  scene.tweens.add({ targets: root, scale: 1, alpha: 1, duration: 260, ease: 'Back.out' });
  scene.tweens.add({ targets: name, angle: { from: -3, to: 3 }, yoyo: true, repeat: 3, duration: 180, delay: 300 });
  const close = () => { if (!root.scene || root.closing) return; root.closing = true; onClose?.(); scene.tweens.add({ targets: root, alpha: 0, scale: 0.9, duration: 200, onComplete: () => root.destroy(true) }); };
  const z = scene.add.zone(0, 60, 1280 * 2, 720 * 2).setInteractive({ useHandCursor: true }); root.add(z); z.on('pointerdown', close);
  scene.time.delayedCall(3200, close);
  return root;
}
