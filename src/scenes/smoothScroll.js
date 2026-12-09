// 매끄러운 세로 스크롤(2026-12-09 사용자 "도감 스크롤이 매끄럽게"): 도감·업적 화면이 같이 씀.
// - 손가락을 그대로 따라오고, 놓으면 그 속도로 미끄러지다 서서히 멈춤(관성)
// - 마우스 휠은 목표 위치로 부드럽게 따라감
// - 화면 밖 칸은 안 그림(많은 그림·움직이는 도트가 있어도 버벅이지 않게)
// - 고해상도(카메라 K배 확대)에서도 손가락 위치가 맞게 world 좌표로 셈
// - 끄는 중에 칸을 눌러도 열리지 않게 scene.scrollDragged 표시
import { style } from './ui.js';

/**
 * objs를 한 판(container)에 모아 [x, top, w, h] 창으로 스크롤.
 * @returns {{ page, scrollTo(v), maxScroll }}
 */
export function makeSmoothScroll(scene, objs, { x = 40, top = 136, w = 1200, h = 506, barX = 1232, barColor = 0xd4b06a, pad = 20 } = {}) {
  const page = scene.add.container(0, 0);
  const items = [];
  let bottom = 0;
  for (const o of objs) {
    page.add(o);
    const b = o.getBounds?.();
    if (b) { bottom = Math.max(bottom, b.bottom); items.push({ o, t: b.top, b: b.bottom, vis: o.visible !== false }); }
    else items.push({ o, t: -1e9, b: 1e9, vis: o.visible !== false });
  }
  const shape = scene.make.graphics({ add: false }); shape.fillStyle(0xffffff).fillRect(x, top - 4, w, h + 10);
  page.setMask(shape.createGeometryMask());
  const maxScroll = Math.max(0, bottom - (top + h) + pad);
  scene.scrollDragged = false;
  if (!maxScroll) return { page, scrollTo: () => {}, maxScroll: 0 };

  const bar = scene.add.rectangle(barX, top + 4, 8, 80, barColor, 0.8).setOrigin(0.5, 0);
  scene.add.text(barX, top + h + 6, '⇕', style(14, '#d4b06a')).setOrigin(0.5, 0);
  let sy = 0, target = null, vel = 0, drag = null, lastCull = null;
  const clamp = (v) => Math.max(-maxScroll, Math.min(0, v));
  const apply = () => {
    page.y = Math.round(sy);
    bar.y = top + 4 + (-sy / maxScroll) * (h - 88);
    // 화면 밖은 그리지 않음(8px 단위로만 다시 셈)
    const k = Math.round(sy / 8);
    if (k === lastCull) return;
    lastCull = k;
    for (const it of items) { if (!it.vis) continue; const on = it.b + sy > top - 60 && it.t + sy < top + h + 60; if (it.o.visible !== on) it.o.setVisible(on); }
  };
  apply();
  const wy = (p) => scene.cameras.main.getWorldPoint(p.x, p.y).y;
  const inside = (p) => { const wp = scene.cameras.main.getWorldPoint(p.x, p.y); return wp.y > top - 6 && wp.y < top + h + 6 && wp.x > x && wp.x < x + w; };

  scene.input.on('wheel', (p, o, dx, dy) => { vel = 0; target = clamp((target ?? sy) - dy * 0.9); });
  scene.input.on('pointerdown', (p) => {
    scene.scrollDragged = false;
    if (!inside(p)) return;
    vel = 0; target = null;
    drag = { y0: wy(p), s0: sy, lastY: wy(p), lastT: scene.time.now, v: 0 };
  });
  scene.input.on('pointermove', (p) => {
    if (!drag || !p.isDown) return;
    const y = wy(p), dt = Math.max(1, scene.time.now - drag.lastT);
    if (Math.abs(y - drag.y0) > 8) scene.scrollDragged = true;
    if (!scene.scrollDragged) return;
    let v = drag.s0 + (y - drag.y0);
    if (v > 0) v = v * 0.35; else if (v < -maxScroll) v = -maxScroll + (v + maxScroll) * 0.35;   // 끝에서 살짝 늘어남
    sy = v;
    drag.v = drag.v * 0.6 + ((y - drag.lastY) / dt) * 1000 * 0.4;   // 초당 px(부드럽게 평균)
    drag.lastY = y; drag.lastT = scene.time.now;
    apply();
  });
  const up = () => {
    if (!drag) return;
    if (scene.scrollDragged && scene.time.now - drag.lastT < 120) vel = drag.v; else vel = 0;
    drag = null;
    if (sy > 0 || sy < -maxScroll) { vel = 0; target = clamp(sy); }
  };
  scene.input.on('pointerup', up);
  scene.input.on('pointerupoutside', up);
  const tick = (t, dms) => {
    const dt = Math.min(0.05, dms / 1000);
    if (drag) return;
    if (Math.abs(vel) > 8) {
      sy += vel * dt; vel *= Math.pow(0.04, dt);   // 1초에 4%만 남음
      if (sy > 0 || sy < -maxScroll) { sy = clamp(sy); vel = 0; }
      apply();
    } else if (target != null) {
      sy += (target - sy) * Math.min(1, dt * 14);
      if (Math.abs(target - sy) < 0.5) { sy = target; target = null; }
      apply();
    }
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => scene.events.off('update', tick));
  return { page, scrollTo: (v) => { vel = 0; target = clamp(v); }, maxScroll };
}
