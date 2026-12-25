// 지형 필살기(2026-12-25 "보스마다 지형지물과 어울리는 필살기 하나씩"): 스테이지 배경의 지형지물이 무기가 됨.
// 판정·피해는 규칙(bossArts.js 'all' 전원)이 정하고 여기서는 그림만. 예고 동안 step이 남은 시간(초)을 받아 그림을 움직이고, 터지는 순간 cast.
// 그림: tools/dotpaint/boss/terrain_fx.py → public/assets/fx/bossart/ter_<이름>.png
const clamp = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, u) => a + (b - a) * u;
const span = (k) => { const p = k.party(), xs = p.map((v) => v.c.x), ys = p.map((v) => v.c.y); return p.length ? { x0: Math.min(...xs), x1: Math.max(...xs), y: ys.reduce((a, b) => a + b, 0) / ys.length, y1: Math.max(...ys) } : { x0: 360, x1: 640, y: 480, y1: 520 }; };
const fade = (k, o, ms, delay = 0, more = {}) => { if (o?.scene) k.scene.tweens.add({ targets: o, alpha: 0, duration: ms, delay, ...more, onComplete: () => o.destroy() }); };

export const TERRAIN = {
  // 1 숲 어귀: 뒤에 섰던 큰 나무가 흔들리다 우리 편 위로 쿵
  treefall: {
    home: 'forest-1',
    warn(k, st) { const a = span(k); st.x = k.dir < 0 ? a.x1 + 120 : a.x0 - 120; st.y = Math.max(a.y1, k.b.y) + 52; st.o = k.sprite('tree', st.x, st.y, { dir: -k.dir, ox: 240 / 340, oy: 234 / 248, depth: k.b.depth - 1.5, alpha: 0 }); k.scene.tweens.add({ targets: st.o, alpha: 1, duration: 260 }); },
    step(k, st, left, now) {
      const u = clamp(1 - left / 0.5), f = left > 0.5 ? Math.floor(now / 110) % 4 : 4 + Math.min(3, Math.floor(u * u * 4.4));
      st.o?.show(f); if (left < 0.32) st.o?.setDepth?.(1290);
      if (now > (st.next ?? 0)) { st.next = now + 240; k.fx('leaves', st.x + k.dir * 20, st.y - 250 + (now % 90), { s: 0.8, depth: k.b.depth - 1.4 }); }
    },
    cast(k, T, st) {
      const o = st.o; o?.setDepth?.(1290).setAlpha(1).show(8); k.later(90, () => o?.scene && o.show(9));
      for (let i = 0; i < 5; i++) { const x = st.x + k.dir * (70 + i * 88); k.fx('dust', x, st.y + 6, { s: 1.15, oy: 1, delay: Math.abs(i - 3) * 30, depth: 1289, dir: i % 2 ? 1 : -1 }); k.fx('leaves', x, st.y - 20, { s: 1.25, delay: i * 40, depth: 1295 }); }
      for (const t of T) k.toss(t.v, 6, 34, 0.5); k.shake(520, 0.022); fade(k, o, 420, 620); k.later(640, () => { for (let i = 0; i < 3; i++) k.fx('leaves', st.x + k.dir * (150 + i * 100), st.y - 10, { s: 1.3, depth: 1295, delay: i * 60 }); });
    },
    cancel(k, st) { fade(k, st.o, 300); },
  },
  // 2 비 오는 습지: 날갯짓에 늪물이 일어서 우리 편을 덮침
  flood: {
    home: 'forest-2',
    warn(k, st) { const a = span(k); Object.assign(st, a); st.y = a.y1 + 58; st.from = k.b.x - k.dir * 300; st.to = (k.dir < 0 ? a.x1 : a.x0) - k.dir * 60; st.o = k.sprite('wave', st.from, st.y, { oy: 1, s: 1.25, depth: 1288, alpha: 0 }); st.rain = k.streaks(0x9fd0c4, 60, { ang: 1.35, len: 44, a: 0.4 }); st.shade = k.shade(0x0e2a28, 0.34, 500); },
    step(k, st, left, now) { const u = clamp(1 - left / 0.85); st.o?.show(Math.floor(now / 80) % 8); st.o?.setPosition?.(lerp(st.from, st.to, u * u), st.y + 40 * (1 - u)); st.o?.setAlpha?.(clamp(u * 3)); if (u > 0 && now > (st.next ?? 0)) { st.next = now + 130; k.fx('splash', st.o.x + k.dir * 150, st.y + 4, { s: 0.7, oy: 0.9, depth: 1287 }); } },
    cast(k, T, st) {
      const o = st.o, end = (k.dir < 0 ? st.x0 : st.x1) + k.dir * 420, d = Math.abs(end - st.to), t0 = k.scene.time.now;
      if (o?.scene) k.scene.tweens.add({ targets: o, x: end, duration: 760, ease: 'Sine.out', onUpdate: () => o.show(Math.floor((k.scene.time.now - t0) / 70) % 8), onComplete: () => fade(k, o, 200) });
      for (const t of T) { const w = clamp(Math.abs(t.x - st.to) / d) * 520; k.fx('splash', t.x, t.y + 48, { s: 1.35, oy: 0.9, delay: w, depth: 1292 }); k.later(Math.max(1, w), () => k.toss(t.v, 66, 46, 0.6)); }
      k.shake(700, 0.014); st.rain?.stop(900); st.shade?.stop(700);
    },
    cancel(k, st) { fade(k, st.o, 260, 0, { y: st.y + 120 }); st.rain?.stop(300); st.shade?.stop(300); },
  },
  // 3 달밤의 산길: 하늘의 달을 삼켜 캄캄해지고, 어둠 속에서 물어뜯음
  maw: {
    home: 'forest-3',
    warn(k, st) { st.shade = k.shade(0x05030e, 0.74, 1500); if (k.home) st.o = k.sprite('gulp', 841, 85, { depth: -9, s: 1.25 }); },
    step(k, st, left, now, warn) { const u = clamp(1 - (left - 0.7) / Math.max(0.1, warn - 0.7)); st.o?.show(u < 1 ? Math.min(5, Math.floor(u * 6)) : 6 + Math.floor(now / 120) % 3); },
    cast(k, T, st) {
      const q = k.on('boss_shadow'); T.forEach((t, i) => { q.fx('maw', t.x, t.y - 16, { s: 0.95, delay: i * 70 }); q.fx('hit', t.x, t.y - 16, { s: 1.1, delay: 180 + i * 70 }); }); k.later(150, () => k.shake(460, 0.018));
      const o = st.o; if (o?.scene) { let i = 0; const ev = k.scene.time.addEvent({ delay: 110, loop: true, callback: () => { if (!o.scene) ev.remove(); else o.show(6 + (i++ % 3)); } }); fade(k, o, 420, 900); } st.shade?.stop(700, 750);
    },
    cancel(k, st) { fade(k, st.o, 260); st.shade?.stop(300); },
  },
  // 4 메마른 고원: 모래와 뼈가 섞인 돌개바람 둘이 우리 편을 훑음
  sandstorm: {
    home: 'stage-4',
    warn(k, st) { const a = span(k); Object.assign(st, a); st.y = a.y1 + 50; st.t = [[0, 1.3, 1288], [150, 0.95, a.y + 60]].map(([off, s, depth], i) => ({ o: k.sprite('twister', 0, 0, { oy: 0.94, s, depth, alpha: 0 }), off, i })); st.from = k.b.x - k.dir * 330; st.to = (k.dir < 0 ? a.x1 : a.x0) + k.dir * 20; st.wind = k.streaks(0xffe2a0, 46, { ang: k.dir < 0 ? Math.PI * 0.98 : 0.05, len: 90, a: 0.42, v: 1500 }); st.shade = k.shade(0xb8782c, 0.36, 900); },
    step(k, st, left, now) { const u = clamp(1 - left / 1.1); for (const q of st.t) { q.o?.show((Math.floor(now / 60) + q.i * 3) % 8); q.o?.setAlpha?.(clamp(u * 4)); q.o?.setPosition?.(lerp(st.from - k.dir * q.off, st.to - k.dir * q.off, u) + 14 * Math.sin(now / 130 + q.i), st.y - q.i * 46); } },
    cast(k, T, st) {
      const end = (k.dir < 0 ? st.x0 : st.x1) + k.dir * 360, d = Math.abs(end - st.to), t0 = k.scene.time.now;
      for (const q of st.t) if (q.o?.scene) k.scene.tweens.add({ targets: q.o, x: end - k.dir * q.off, duration: 900, ease: 'Sine.inOut', onUpdate: () => q.o.show((Math.floor((k.scene.time.now - t0) / 55) + q.i * 3) % 8), onComplete: () => fade(k, q.o, 220) });
      for (const t of T) { const w = 60 + clamp(Math.abs(t.x - st.to) / d) * 640; k.fx('sand', t.x, t.y + 48, { s: 1.05, oy: 1, delay: w, depth: 1291 }); k.later(w, () => k.toss(t.v, 20, 96, 0.7)); }
      k.shake(900, 0.010); st.wind?.stop(900); st.shade?.stop(900);
    },
    cancel(k, st) { for (const q of st.t ?? []) fade(k, q.o, 260); st.wind?.stop(300); st.shade?.stop(300); },
  },
};
