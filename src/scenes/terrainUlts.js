// 지형 필살기(2026-12-25 "보스마다 지형지물과 어울리는 필살기 하나씩"): 스테이지 배경의 지형지물이 무기가 됨.
// 판정·피해는 규칙(bossArts.js 'all' 전원)이 정하고 여기서는 그림만. 예고 동안 step이 남은 시간(초)을 받아 그림을 움직이고, 터지는 순간 cast.
// 그림: tools/dotpaint/boss/terrain_fx.py → public/assets/fx/bossart/ter_<이름>.png
const clamp = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, u) => a + (b - a) * u;
const span = (k) => { const p = k.party(), xs = p.map((v) => v.c.x), ys = p.map((v) => v.c.y); return p.length ? { x0: Math.min(...xs), x1: Math.max(...xs), y: ys.reduce((a, b) => a + b, 0) / ys.length, y1: Math.max(...ys) } : { x0: 360, x1: 640, y: 480, y1: 520 }; };
const fade = (k, o, ms, delay = 0, more = {}) => { if (o?.scene) k.scene.tweens.add({ targets: o, alpha: 0, duration: ms, delay, ...more, onComplete: () => o.destroy() }); };

// 발밑에서 큰 손이 솟아 움켜쥐고 끌어내림(늪·무덤)
const hands = (home, dark, splash) => ({
    home,
    warn(k, st) { st.t = k.party().map((v, i) => { const o = k.sprite('hand', v.c.x, v.c.y + 50, { oy: 192 / 210, s: 0.62, depth: v.c.depth - 0.5, dir: i % 2 ? 1 : -1, alpha: 0 }); if (o) k.scene.tweens.add({ targets: o, alpha: 1, duration: 260 }); return { o, v, i }; }); st.shade = k.shade(dark, 0.5, 900); },
    step(k, st, left, now) { for (const q of st.t) { q.o?.show(Math.floor(now / 150 + q.i) % 4); if (q.v.c?.scene) q.o?.setPosition?.(q.v.c.x, q.v.c.y + 50); } },
    cast(k, T, st) {
      for (const q of st.t ?? []) { let i = 4; const d = q.i * 60; k.later(d + 1, () => { if (!q.o?.scene) return; const c = q.v.c, live = !!c?.scene, dp = live ? c.depth + 0.5 : 1200; q.o.setDepth(dp); const ev = k.scene.time.addEvent({ delay: 72, loop: true, callback: () => { if (!q.o?.scene || i > 13) { ev.remove(); q.o?.destroy?.(); } else q.o.show(i++); } }); if (live) k.fx(splash, c.x, c.y + 56, { s: 0.75, oy: 0.95, depth: dp + 0.1 }); }); }
      T.forEach((t, i) => { k.later(120 + i * 60, () => k.toss(t.v, 0, 62, 0.62)); k.fx('hit', t.x, t.y - 10, { s: 0.85, delay: 330 + i * 60 }); });
      k.later(300, () => { k.shake(480, 0.017); k.sfx('slam'); }); st.shade?.stop(900, 300);
    },
    cancel(k, st) { for (const q of st.t ?? []) fade(k, q.o, 260, 0, { y: '+=30' }); st.shade?.stop(300); },
});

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
    warn(k, st) { st.shade = k.shade(0x05030e, 0.74, 1500); if (k.home) st.o = k.sprite('gulp', 853, 141, { depth: -9, s: 1.55 }); },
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
  // 5 얼어붙은 호수: 발밑 얼음판에 금이 번지다 와장창, 얼음판이 벌떡 일어섬
  lakebreak: {
    home: 'stage-5',
    warn(k, st) { const a = span(k); Object.assign(st, a); const w = Math.max(320, a.x1 - a.x0 + 220); st.o = k.sprite('crack', (a.x0 + a.x1) / 2, a.y + 40, { s: w / 520, depth: 97.5 }); st.p = k.sprite('crack', k.b.x + k.dir * 60, k.ground + 4, { s: 0.7, depth: 97.4 }); st.o?.show(0); st.shade = k.shade(0x16365f, 0.26, 700); },
    step(k, st, left, now, warn) { const u = clamp(1 - left / Math.max(0.1, warn)); st.p?.show(Math.floor(u * 2.2 * 9)); const i = Math.floor(u * 9); st.o?.show(i); if (i > (st.i ?? 0)) { st.i = i; k.shake(90, 0.003 + i * 0.0006); } },
    cast(k, T, st) {
      for (const o of [st.o, st.p]) fade(k, o, 500, 700);
      T.forEach((t, i) => { const d = i * 55; k.fx('slab', t.x, t.y + 52, { s: 1.0, oy: 0.9, delay: d, depth: t.d - 0.5, dir: i % 2 ? 1 : -1 }); k.fx('splash', t.x, t.y + 52, { s: 1.2, oy: 0.9, delay: d + 40, depth: t.d + 0.5 }); k.later(Math.max(1, d), () => k.toss(t.v, 8, 78, 0.62)); });
      for (let i = 0; i < 4; i++) k.fx('slab', lerp(st.x0 - 70, st.x1 + 90, i / 3), st.y1 + 74, { s: 0.6, oy: 0.9, delay: 60 + i * 60, depth: 1280, dir: i % 2 ? 1 : -1 });
      k.shake(560, 0.020); st.shade?.stop(700);
    },
    cancel(k, st) { fade(k, st.o, 300); fade(k, st.p, 300); st.shade?.stop(300); },
  },
  // 6 폭풍의 묘지: 친구들 뒤로 묘비가 솟고, 묘비마다 벼락이 내리꽂힘
  thunder: {
    home: 'stage-6',
    warn(k, st) { st.t = k.party().map((v, i) => { const o = k.sprite('tomb', v.c.x + 34 * (i % 2 ? 1 : -1), v.c.y + 34, { oy: 92 / 104, s: 1.0, depth: v.c.depth - 0.6 }); o?.show(0); return { o, v, i }; }); st.shade = k.shade(0x0a0618, 0.6, 1000); st.rain = k.streaks(0xb8a8e0, 40, { ang: k.dir < 0 ? 1.9 : 1.24, len: 46, a: 0.35, v: 1100 }); },
    step(k, st, left, now) { const lit = left < 0.9 ? 2 + (Math.floor(now / 90) % 3) : 3; for (const q of st.t) q.o?.show(now - (st.t0 ??= now) < 330 ? Math.floor((now - st.t0) / 110) : left < 0.9 ? 3 + (lit % 3) : 3); if (left < 1.4 && now > (st.next ?? 0)) { st.next = now + 420; k.tint(0xc79bff, 0.22, 120); } },
    cast(k, T, st) {
      k.tint(0xe8dcff, 0.5, 160);
      T.forEach((t, i) => { const d = i * 80; k.fx('bolt', t.x, t.y + 52, { s: 1.35, oy: 250 / 260, delay: d, depth: t.d + 0.6 }); k.fx('hit', t.x, t.y + 6, { s: 1.15, delay: d + 40 }); k.fx('ring', t.x, t.y + 42, { s: 0.7, oy: 0.685, delay: d + 30, depth: t.d - 0.7 }); k.later(Math.max(1, d), () => k.toss(t.v, 6, 58, 0.52)); });
      for (const q of st.t ?? []) { let i = 5; const ev = k.scene.time.addEvent({ delay: 95, loop: true, callback: () => { if (!q.o?.scene || ++i > 11) { ev.remove(); q.o?.destroy?.(); } else q.o.show(i); } }); }
      k.shake(560, 0.018); k.later(260, () => k.tint(0xc79bff, 0.3, 140)); st.shade?.stop(800); st.rain?.stop(900);
    },
    cancel(k, st) { for (const q of st.t ?? []) fade(k, q.o, 300, 0, { y: '+=30' }); st.shade?.stop(300); st.rain?.stop(300); },
  },
  // 7 화산 기슭: 뒤에 선 화산이 부글거리다 터지고, 불덩이가 하늘에서 쏟아짐
  volcano: {
    home: 'stage-7',
    warn(k, st) { const a = span(k); Object.assign(st, a); st.shade = k.shade(0x6a1206, 0.42, 1200); if (k.home) { st.o = k.sprite('fount', 640, 133, { oy: 0.96, s: 1, depth: -8, dir: 1 }); st.r = k.sprite('flow', 640, 123, { oy: 0, s: 0.5, depth: -8.5, dir: 1 }); st.r?.show(0); } st.ash = k.streaks(0xffa04a, 34, { ang: k.dir < 0 ? 1.95 : 1.2, len: 16, a: 0.55, v: 420 }); },
    step(k, st, left, now, warn) { const u = clamp(1 - left / Math.max(0.1, warn)); st.o?.show(Math.floor(now / 62) % 12); st.r?.show(Math.floor(u * 8) + (u > 0.9 ? Math.floor(now / 110) % 3 : 0)); if (now > (st.next ?? 0)) { st.next = now + 300 - 160 * u; k.shake(120, 0.003 + 0.004 * u); if (st.o) k.fly('meteor', { x: 640, y: 105 }, { x: 640 + (((now * 7) % 620) - 310), y: -90 }, 420, { s: 0.6, aim: true, depth: -7 }); } },
    cast(k, T, st) {
      T.forEach((t, i) => { const d = i * 90; k.fly('meteor', { x: t.x - k.dir * 260, y: -140 }, { x: t.x, y: t.y + 10 }, 300, { s: 1.55, aim: true, delay: d + 1, hit: () => { k.fx('boom', t.x, t.y - 8, { s: 1.12 }); k.fx('ring', t.x, t.y + 42, { s: 0.75, oy: 0.685, depth: t.d - 0.7 }); k.fx('smoke', t.x, t.y + 48, { s: 1.1, oy: 1, delay: 280 }); k.toss(t.v, 24, 70, 0.6); k.shake(260, 0.018); } }); });
      for (let i = 0; i < 6; i++) { const x = lerp(st.x0 - 60, st.x1 + 110, ((i * 37) % 60) / 60), y = st.y1 + 30 + (i % 3) * 22; k.fly('meteor', { x: x - k.dir * 200, y: -120 }, { x, y }, 300, { s: 1.05, aim: true, delay: 60 + i * 95, hit: () => k.fx('boom', x, y - 6, { s: 0.7 }) }); }
      const o = st.o; if (o?.scene) { let i = 0; const ev = k.scene.time.addEvent({ delay: 62, loop: true, callback: () => { if (!o.scene) ev.remove(); else o.show(i++ % 12); } }); fade(k, o, 500, 900); } const r = st.r; if (r?.scene) { let i = 0; const ev = k.scene.time.addEvent({ delay: 110, loop: true, callback: () => { if (!r.scene) ev.remove(); else r.show(8 + (i++ % 3)); } }); fade(k, r, 900, 1300); } st.shade?.stop(900, 500); st.ash?.stop(1200);
    },
    cancel(k, st) { fade(k, st.o, 300); fade(k, st.r, 600); st.shade?.stop(300); st.ash?.stop(300); },
  },
  // 8 안개 늪: 발밑 늪에서 이끼 낀 손들이 꿈틀거리다 불쑥 솟아 움켜쥐고 끌어내림
  grasp: hands('stage-8', 0x0c2616, 'splash'),
  // 9 황량한 묘지: 무덤 흙을 뚫고 해골 손들이 솟아 붙잡음
  graves: hands('stage-9', 0x0a0c22, 'dust'),
  // 10 마계의 문턱: 허공에 뜬 부러진 기둥들이 친구들 머리 위로 몰려와 하나씩 떨어져 부서짐
  pillars: {
    home: 'stage-10',
    warn(k, st) { Object.assign(st, span(k)); st.t = k.party().map((v, i) => { const x = v.c.x, o = k.sprite('col', x + (i % 2 ? 300 : -300), 40, { s: 0.62, depth: 1282 + i, alpha: 0, dir: i % 2 ? 1 : -1 }), m = k.sprite('ring', x, v.c.y + 42, { s: 0.42, oy: 0.685, depth: 98.4, alpha: 0.7 }); m?.show(2); return { o, m, v, i }; }); st.shade = k.shade(0x1a0a34, 0.5, 1000); },
    step(k, st, left, now, warn) {
      const u = clamp(1 - (left - 0.25) / Math.max(0.1, warn - 0.25)), e = 1 - (1 - u) ** 3, sh = left < 0.45 ? 3 : 0;
      for (const q of st.t) { if (!q.v.c?.scene) continue; const s = q.i % 2 ? 1 : -1; q.o?.show(Math.floor(now / 130 + q.i) % 5); q.o?.setAlpha?.(clamp(u * 3)); q.o?.setPosition?.(q.v.c.x + s * 300 * (1 - e) + sh * Math.sin(now / 16 + q.i), 40 + (q.v.c.y - 218) * e * 0.55 + 7 * Math.sin(now / 240 + q.i * 1.7)); q.m?.setPosition?.(q.v.c.x, q.v.c.y + 42); q.m?.setAlpha?.(0.35 + 0.35 * Math.sin(now / 90)); }
    },
    cast(k, T, st) {
      for (const q of st.t ?? []) {
        const c = q.v.c, d = 1 + q.i * 95; q.m?.destroy?.(); if (!q.o?.scene) continue; if (!c?.scene) { fade(k, q.o, 300); continue; }
        const y1 = c.y + 52 - 91 * 1.24; k.scene.tweens.add({ targets: q.o, x: c.x, y: y1, duration: 170, delay: d, ease: 'Quad.in', onComplete: () => {
          let i = 5; q.o.show?.(i); q.o.setDepth?.(c.scene ? c.depth + 0.6 : 1290); const ev = k.scene.time.addEvent({ delay: 62, loop: true, callback: () => { if (!q.o?.scene || ++i > 13) { ev.remove(); q.o?.destroy?.(); } else q.o.show(i); } });
          k.fx('ring', c.x, c.y + 46, { s: 0.6, oy: 0.685, depth: 98.5 }); k.fx('hit', c.x, c.y - 4, { s: 0.95 }); k.fx('dust', c.x - 30, c.y + 58, { s: 0.9, oy: 1, delay: 60, depth: 1291 }); k.toss(q.v, 10, 54, 0.54); k.shake(200, 0.016); k.sfx('slam');
        } });
      }
      st.shade?.stop(900, 500);
    },
    cancel(k, st) { for (const q of st.t ?? []) { fade(k, q.o, 300, 0, { y: '-=60' }); fade(k, q.m, 200); } st.shade?.stop(300); },
  },
  // 11 땅속 길: 굴 깊은 곳에서 수정을 가득 실은 광차가 불똥을 튀기며 달려 나와 우리 편을 들이받고 터짐
  cart: {
    home: 'stage-11',
    warn(k, st) {
      const a = span(k); Object.assign(st, a); st.y = a.y1 + 58; st.from = k.home ? { x: 657, y: 232, s: 0.16 } : { x: k.b.x - k.dir * 420, y: st.y, s: 1.0 }; st.to = { x: (k.dir < 0 ? a.x1 : a.x0) - k.dir * 210, y: st.y, s: 1.0 };
      st.r = Array.from({ length: 4 }, (_, i) => { const o = k.sprite('rail', st.to.x + k.dir * (i * 236 - 120), st.y + 2, { s: 0.5, depth: 97.6, alpha: 0 }); if (o) k.scene.tweens.add({ targets: o, alpha: 0.95, duration: 260, delay: 120 + i * 90 }); return o; });
      st.o = k.sprite('cart', st.from.x, st.from.y, { oy: 0.965, s: st.from.s, depth: k.home ? -7 : 1287, alpha: 0 }); st.shade = k.shade(0x0c0a14, 0.5, 900);
    },
    step(k, st, left, now) {
      const u = clamp(1 - (left - 0.02) / 1.15), e = u * u; st.o?.show(Math.floor(now / 45) % 6); if (!u) return; st.o?.setAlpha?.(clamp(u * 5));
      st.o?.setPosition?.(lerp(st.from.x, st.to.x, u ** 1.4), lerp(st.from.y, st.to.y, e)); st.o?.setScale?.(lerp(st.from.s, st.to.s, e)); if (e > 0.25) st.o?.setDepth?.(1287);
      if (now > (st.next ?? 0)) { st.next = now + 110; k.shake(110, 0.002 + 0.006 * u); if (e > 0.3) k.fx('dust', lerp(st.from.x, st.to.x, u ** 1.4) - k.dir * 60 * e, lerp(st.from.y, st.to.y, e) + 4, { s: 0.6 * e, oy: 1, depth: 1286 }); }
    },
    cast(k, T, st) {
      const o = st.o, end = (k.dir < 0 ? st.x0 : st.x1) + k.dir * 130, d = Math.abs(end - st.to.x) || 1, ms = 460, t0 = k.scene.time.now;
      const crash = () => { o?.destroy?.(); k.fx('boom', end, st.y - 70, { s: 1.35 }); k.fx('shard', end, st.y - 30, { s: 1.5, delay: 40, depth: 1296 }); k.fx('shard', end - k.dir * 60, st.y - 60, { s: 1.2, delay: 130, depth: 1296 }); k.fx('dust', end, st.y + 10, { s: 1.4, oy: 1, delay: 90 }); k.shake(480, 0.022); k.sfx('slam'); };
      if (o?.scene) { o.setPosition(st.to.x, st.y).setScale(1).setDepth(1287).setAlpha(1); k.scene.tweens.add({ targets: o, x: end, duration: ms, ease: 'Linear', onUpdate: () => o.show(Math.floor((k.scene.time.now - t0) / 40) % 6), onComplete: crash }); } else k.later(ms, crash);
      for (const t of T) { const w = Math.max(1, clamp(Math.abs(t.x - st.to.x) / d) * ms - 40); k.fx('hit', t.x, t.y - 6, { s: 1.05, delay: w }); k.later(w, () => { k.toss(t.v, 54, 78, 0.6); k.shake(140, 0.013); }); }
      for (const r of st.r ?? []) fade(k, r, 600, 900); st.shade?.stop(900, 400);
    },
    cancel(k, st) { fade(k, st.o, 260); for (const r of st.r ?? []) fade(k, r, 300); st.shade?.stop(300); },
  },
  // 12 지구의 심장: 뒤에 솟은 붉은 수정 심장이 점점 빨리 뛰다가 크게 한 번 뛰면, 용암 핏줄이 바닥을 갈라 달려와 발밑에서 붉은 수정이 솟구침
  heartbeat: {
    home: 'stage-12',
    warn(k, st) { Object.assign(st, span(k)); st.h = k.home ? { x: 640, y: 176 } : { x: k.b.x, y: k.b.y - 60 }; st.t = k.party().map((v, i) => { const m = k.sprite('ring', v.c.x, v.c.y + 44, { s: 0.5, oy: 0.685, depth: 98.4, alpha: 0 }); m?.show(2); return { m, v, i }; }); st.shade = k.shade(0x2a0408, 0.5, 1000); st.at = 0; st.ph = 0; },
    step(k, st, left, now, warn) {
      const u = clamp(1 - left / Math.max(0.1, warn));
      if (now > st.at) { st.at = now + 520 - 330 * u; st.beat = now; k.fx('pulse', st.h.x, st.h.y, { s: 0.7 + 0.7 * u, depth: k.home ? -8 : 1285, dir: 1 }); k.shake(110, 0.003 + 0.006 * u); if (k.home) k.shade(0xff3a2a, 0.05 + 0.10 * u, 60).stop(260, 60); }
      const b = clamp(1 - (now - (st.beat ?? 0)) / 260); for (const q of st.t) { if (!q.v.c?.scene) continue; q.m?.setPosition?.(q.v.c.x, q.v.c.y + 44); q.m?.setAlpha?.(0.25 + 0.65 * b); q.m?.setScale?.(0.46 + 0.10 * b + 0.06 * u); }
    },
    cast(k, T, st) {
      const h = st.h; k.fx('boom', h.x, h.y, { s: 1.5, depth: k.home ? -7.5 : 1285 }); for (let i = 0; i < 3; i++) k.fx('pulse', h.x, h.y, { s: 1.5 + i * 0.7, delay: i * 80, depth: k.home ? -7.6 : 1284, dir: 1 }); k.shake(420, 0.014); k.sfx('slam');
      for (const q of st.t ?? []) {
        const c = q.v.c; if (!c?.scene) { q.m?.destroy?.(); continue; }
        const x1 = c.x, y1 = c.y + 48, x0 = k.home ? h.x + (x1 - h.x) * 0.12 : h.x, y0 = k.home ? 252 : k.ground, n = 3, a = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, L = Math.hypot(x1 - x0, y1 - y0);
        for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; k.fx('vein', lerp(x0, x1, u), lerp(y0, y1, u), { s: Math.max(0.24, L / n / 262) * (0.85 + 0.15 * u), angle: a, delay: 40 + i * 55 + q.i * 40, depth: 97.8, dir: 1 }); }
        const d = 220 + q.i * 70; k.later(d, () => { q.m?.destroy?.(); if (!c.scene) return; k.fx('crystal', c.x, c.y + 56, { s: 0.74, oy: 162 / 180, depth: c.depth + 0.5, dir: q.i % 2 ? 1 : -1 }); k.fx('ring', c.x, c.y + 46, { s: 0.7, oy: 0.685, depth: 98.5 }); k.fx('hit', c.x, c.y - 6, { s: 0.95, delay: 40 }); k.toss(q.v, 8, 76, 0.62); k.shake(200, 0.017); k.sfx('slam'); });
      }
      st.shade?.stop(900, 700);
    },
    cancel(k, st) { for (const q of st.t ?? []) fade(k, q.m, 260); st.shade?.stop(300); },
  },
  // 13 갈라진 심장: 떠다니던 붉은 수정 조각이 머리 위로 몰려오고, 심장의 틈을 두 손으로 마저 찢어 쏟아붓음
  rend: {
    home: 'stage-13',
    warn(k, st) {
      st.h = k.home ? { x: 643, y: 150 } : { x: k.b.x, y: k.b.y - 90 }; st.shade = k.shade(0x2a0408, 0.5, 900); st.at = 0;
      st.t = k.party().map((v, i) => { const o = k.sprite('shard', st.h.x, st.h.y, { s: 0.2, depth: 1288, dir: i % 2 ? 1 : -1 }), m = k.sprite('pulse', v.c.x, v.c.y + 46, { s: 0.4, depth: 98.4, alpha: 0 }); m?.show(3); return { o, m, v, i, x: st.h.x, y: st.h.y }; });
    },
    step(k, st, left, now, warn) {
      const u = clamp(1 - left / Math.max(0.1, warn)), e = clamp(u * 1.5), g = 1 - (1 - e) ** 3;
      if (now > st.at) { st.at = now + 430 - 270 * u; st.beat = now; k.fx('pulse', st.h.x, st.h.y, { s: 0.5 + 0.7 * u, depth: k.home ? -8 : 1285, dir: 1 }); k.shake(120, 0.003 + 0.007 * u); if (u > 0.35) k.fx('vein', st.h.x + (Math.round(now / 97) % 5 - 2) * 70, k.home ? 262 : k.ground, { s: 0.4 + 0.4 * u, depth: 97.8, dir: 1, angle: (Math.round(now / 61) % 3 - 1) * 24 }); }
      const b = clamp(1 - (now - (st.beat ?? 0)) / 240), jit = left < 0.45 ? 3 : 0;
      for (const q of st.t) {
        const c = q.v.c; if (!c?.scene || !q.o?.scene) continue;
        q.x = lerp(st.h.x, c.x + Math.sin(now / 420 + q.i) * 8, g) + (Math.floor(now / 40) % 2 ? jit : -jit); q.y = lerp(st.h.y, c.y - 176 + Math.sin(now / 300 + q.i * 1.7) * 8, g) - 70 * Math.sin(Math.PI * g);
        q.o.setPosition(q.x, q.y); q.o.setScale(0.45 + 0.75 * g); if (left > 0.45) q.o.show(Math.floor(now / (70 + 60 * u) + q.i) % 8); else q.o.show(0);
        if (q.m?.scene) { const s = 0.30 + 0.05 * b; q.m.setPosition(c.x, c.y + 46).setScale(s, s * 0.42).setAlpha(0.2 + 0.7 * u); }
      }
    },
    cast(k, T, st) {
      const h = st.h, P = (st.t ?? []).filter((q) => q.v.c?.scene), mx = P.reduce((a, q) => a + q.v.c.x, 0) / Math.max(1, P.length), my = P.reduce((a, q) => a + q.v.c.y, 0) / Math.max(1, P.length);
      k.fx('cleft', h.x, h.y, { s: 1.0, angle: 103, dir: 1, depth: k.home ? -7.4 : 1290 }); k.fx('boom', h.x, h.y + 40, { s: 1.4, depth: k.home ? -7.5 : 1285, delay: 60 }); for (let i = 0; i < 3; i++) k.fx('pulse', h.x, h.y, { s: 1.4 + i * 0.7, delay: i * 80, depth: k.home ? -7.6 : 1284, dir: 1 });
      k.later(90, () => { k.fx('cleft', mx, my - 6, { s: 1.5, depth: 1294, dir: 1 }); k.shake(420, 0.02); k.sfx('slam'); });
      for (const q of st.t ?? []) {
        const c = q.v.c, d = 130 + q.i * 70; k.later(d + 700, () => { q.o?.destroy?.(); q.m?.destroy?.(); });
        if (!c?.scene || !q.o?.scene) continue;
        k.scene.tweens.add({ targets: q.o, x: c.x, y: c.y + 4, duration: 130, delay: d, ease: 'Quad.in', onComplete: () => { q.o?.destroy?.(); q.m?.destroy?.(); if (!c.scene) return; k.fx('hit', c.x, c.y - 4, { s: 1.0 }); k.fx('crystal', c.x, c.y + 56, { s: 0.72, oy: 162 / 180, depth: c.depth + 0.5, dir: q.i % 2 ? 1 : -1 }); k.fx('boom', c.x, c.y - 10, { s: 0.6, delay: 60 }); k.toss(q.v, 0, 80, 0.62); k.shake(220, 0.018); k.sfx('slam'); } });
      }
      st.shade?.stop(900, 700);
    },
    cancel(k, st) { for (const q of st.t ?? []) { fade(k, q.o, 260, 0, { y: '+=40' }); fade(k, q.m, 260); } st.shade?.stop(300); },
  },
};
