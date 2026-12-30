// 진키메라 아우라(2026-12-30 "기존키메라 이미지를 재사용하되 아우라를 넣어줘"): 키메라 그림은 그대로 두고 둘레에만 빛을 더함
//  - 왼쪽 반은 앞 부모, 오른쪽 반은 뒤 부모의 빛깔(true_<종>.webp, tools/dotpaint/ult/aura.py) → 짝마다 두 빛깔이 다름
//  - 몸 뒤 = 감싸 오르는 영기 + 몸 윤곽을 따라 번지는 두 빛깔 테두리, 몸 앞 = 발치의 낮은 불꽃
//  - 가벼운 화면에서는 영기를 천천히, 윤곽은 두 겹만, 발치 불꽃은 없음
import { fxKey, fxFrames, queueFxSheet } from './fxSheet.js';
import { ULT_INK } from './animalUlts.js';

const id = (sp) => 'true_' + sp, light = () => !!globalThis.__light, STEP = 74, LAG = 5;
/** 그림을 받아 둠. 다 오면 done(). 다른 그림을 다 받는 순간에 부탁하면 잊히므로 올 때까지 다시 부탁함(12초까지) */
export function queueTrue(scene, parts, done = null) {
  const need = [...new Set(parts)].map(id); let n = 0;
  const ask = () => {
    const left = need.filter((k) => !scene.textures.exists(fxKey(k))); if (!left.length) { done?.(); return; }
    left.forEach((k) => queueFxSheet(scene, k)); if (!scene.load.isLoading()) scene.load.start(); if (n++ < 80) scene.time.delayedCall(150, ask);
  };
  ask();
}
/** 두 반쪽 한 겹(k = veil | lick). box에 넣고 { show(i) }를 돌려줌 */
function pair(scene, box, parts, k, s, alpha, tall = 1) {
  const L = parts.map((sp, i) => { const m = fxFrames(scene, id(sp), k); if (!m) return null; const o = scene.add.image(0, 0, fxKey(id(sp)), k + 0).setOrigin(i ? 1 - m.ox : m.ox, m.oy).setScale(s * m.z, s * tall * m.z).setFlipX(!!i).setAlpha(alpha); box.add(o); return { o, n: m.n, lag: i * LAG }; });
  return { show: (t) => L.forEach((q) => q?.o.scene && q.o.setFrame(k + ((t + q.lag) % q.n))) };
}
/**
 * 아우라 한 벌. h = 몸 높이, w = 몸 너비(화면 px). back은 몸 뒤, front는 몸 앞에 넣음(발 자리가 0,0).
 * tall = 불길 높이(초상화처럼 위가 좁은 곳은 낮게). view(rig/DotView.js)를 주면 몸 윤곽 테두리도 넣고, 몸이 앞으로 뛰어들거나 떠오르는 동작을 따라감
 * out() = 쓰러졌는가(그동안은 꺼 둠), calm() = 나란히 서 있는 정비 중인가(불길을 낮춰 뒤 동물과 숫자를 안 가림), max = 가장 크게 키울 배율(탄생 장면만 크게). 돌려주는 값 = { back, front, destroy }
 */
export function trueAura(scene, parts, { h = 110, w = h * 1.15, view = null, tall = 0.84, out = null, calm = null, max = 1.5 } = {}) {
  const back = scene.add.container(0, 0), front = scene.add.container(0, 0), extra = [], s = Math.max(0.24, Math.min(max, Math.max(h / 128, w / 158))); let ev = null, dead = false, lit = 1;
  const build = () => {
    if (dead || !back.scene) return; let t = Math.floor(Math.random() * 14); const layers = [pair(scene, back, parts, 'veil', s, 0.95, tall)]; if (!light()) layers.push(pair(scene, front, parts, 'lick', s, 0.9)); layers.forEach((l) => l.show(t));
    ev = scene.time.addEvent({ delay: STEP * (light() ? 2 : 1), loop: true, callback: () => { if (!back.scene) { ev.remove(); return; } if (!back.parentContainer?.visible && back.parentContainer) return; t++; layers.forEach((l) => l.show(t)); } });
    lit = 0; back.setAlpha(0); front.setAlpha(0); if (view) follow(); else scene.tweens.add({ targets: [back, front], alpha: 1, duration: 500 }); if (view?.sprite) rim();
  };
  /** 그 장에서 몸이 차지한 자리: 기준점(가운데·발밑)에서 몸 가운데까지, 발끝까지(그림 칸) */
  const seat = () => { const r = view.dot?.rects?.[view.frameName ?? view.sprite?.frame?.name]; return r ? [r[4] + r[2] / 2, r[5] + r[3]] : null; };
  /** 몸을 따라감: 뛰어들면 옆으로, 떠오르면 뒤쪽 영기만 위로 */
  const follow = () => {
    const x0 = back.x, y0 = back.y, rest = seat(); let x = 0, y = 0, low = calm?.() ? 1 : 0;
    const go = () => {
      const o = view.sprite; if (dead || !back.scene || !o?.scene) { scene.events.off('postupdate', go); return; } const q = seat(), dt = Math.min(0.05, (scene.game.loop.delta || 16) / 1000), k = 1 - Math.exp(-dt * 26);
      const tx = q && rest ? Math.max(-150, Math.min(150, (q[0] - rest[0]) * Math.abs(o.scaleX) * (o.flipX ? -1 : 1) + o.x)) : 0, ty = q && rest ? Math.max(-120, Math.min(0, (q[1] - rest[1]) * Math.abs(o.scaleY) + o.y)) : 0;
      x += (tx - x) * k; y += (ty - y) * k; { const off = !!out?.(); lit += ((off ? 0 : 1) - lit) * Math.min(1, dt * (off ? 16 : 5)); } low += ((calm?.() ? 1 : 0) - low) * Math.min(1, dt * 6); back.setPosition(x0 + x, y0 + y).setScale(1, 1 - 0.34 * low).setAlpha(lit * (1 - 0.2 * low)); front.setPosition(x0 + x, y0).setAlpha(lit * Math.max(0, 1 + y / 90) * (1 - 0.5 * low));
    };
    scene.events.on('postupdate', go); back.once('destroy', () => scene.events.off('postupdate', go));
  };
  /** 몸 윤곽(칸 이름이 같아도 칸 크기가 장마다 바뀌므로 늘 다시 맞춤): 같은 그림을 두 빛깔로 물들여 양옆·위로 조금씩 비켜 놓음(몸 바로 뒤). 몸 그림이 갈아입으면(DotView.adopt) 새 그림을 따라감 */
  const rim = () => {
    const box = view.sprite.parentContainer; if (!box) return; const col = parts.map((p) => ULT_INK[p] ?? 0xffd84d);
    const L = [[-3.4, 0.6, col[0], 0.8], [3.4, 0.6, col[1], 0.8], [-1.6, -3.2, col[0], 0.6], [1.6, -3.2, col[1], 0.6]].slice(0, light() ? 2 : 4).map(([dx, dy, c, a]) => { const m = view.sprite, o = scene.add.image(0, 0, m.texture.key, m.frame.name).setTintFill(c).setBlendMode('ADD').setAlpha(a); box.addAt(o, Math.max(0, box.getIndex(m))); extra.push(o); return { o, dx, dy, a }; });
    const sync = () => {
      const m = view.sprite; if (!m?.scene || dead) { off(); return; } const beat = 0.82 + 0.18 * Math.sin(scene.time.now / 260), k = 1 / Math.max(0.2, Math.abs(box.scaleY || 1));
      for (const { o, dx, dy, a } of L) { if (!o.scene) continue; if (o.texture.key !== m.texture.key) o.setTexture(m.texture.key, m.frame.name); else o.setFrame(m.frame.name); o.setOrigin(m.originX, m.originY).setScale(m.scaleX, m.scaleY).setFlip(m.flipX, m.flipY).setAngle(m.angle).setPosition(m.x + dx * k, m.y + dy * k).setAlpha(a * beat * m.alpha * lit).setVisible(m.visible); }
    };
    const off = () => scene.events.off('postupdate', sync); scene.events.on('postupdate', sync); back.once('destroy', off);
  };
  const destroy = () => { if (dead) return; dead = true; ev?.remove(); extra.forEach((o) => o.destroy()); back.destroy(); front.destroy(); };
  back.once('destroy', () => { dead = true; ev?.remove(); }); queueTrue(scene, parts, build); return { back, front, destroy };
}
/** 판을 나갈 때 그림 기억을 비움 */
export function dropTrue(scene) { for (const k of scene.textures.getTextureKeys()) if (k.startsWith(fxKey('true_'))) scene.textures.remove(k); }
