// 보스마다 기술 장면(그림 이름은 tools/dotpaint/boss/<보스>_fx.py). k = 장면 손(bossKit.js Kit), q = 맞은 자리, t = 맞은 친구, ex = 함께 맞은 친구들, T = 필살기 자리들
const mid = (T) => ({ x: T.reduce((a, t) => a + t.x, 0) / Math.max(1, T.length), y: T.reduce((a, t) => a + t.y, 0) / Math.max(1, T.length) });

export const ACTS = {
  // ---------- 2스테이지 박쥐왕: 할퀴고 물고 깔아뭉개는 단일, 바람과 배치기 범위, 소리·월식·박쥐 떼
  boss_bat: {
    wind: {
      gust: (k, r) => k.dust(k.b.x, k.ground, 0.7, 260 / r),
      belly: (k, r) => { k.dust(k.b.x - 40, k.ground, 0.7, 230 / r, -1); k.dust(k.b.x + 40, k.ground, 0.7, 230 / r); },
      dive: (k, r) => k.dust(k.b.x, k.ground, 0.8, 150 / r),
      screech: (k, r) => { k.dust(k.b.x, k.ground, 0.6, 180 / r); },
    },
    hit: {
      claw: (k, q) => { k.fx('claw', q.x - k.dir * 6, q.y - 16, { s: 1.05 }); k.shake(110, 0.006); },
      bite: (k, q, t) => { k.fx('bite', q.x, q.y - 6, { s: 0.85, depth: k.b.depth + 0.5 }); k.fx('drain', q.x, q.y + 40, { s: 0.8, oy: 0.95, delay: 160 }); k.shake(130, 0.007); if (t) k.toss(t, 12, 20, 0.5); },
      gust: (k, q, t, ex) => { k.fx('gust', k.b.x + k.dir * 40, k.b.y - 26, { s: 1.7, ox: 0.04 }); k.fx('gust', k.b.x + k.dir * 60, k.b.y + 14, { s: 1.4, ox: 0.04, delay: 90, up: -1 }); for (const p of [t, ...ex].filter(Boolean)) { k.dust(p.c.x, p.c.y + 34, 0.7, 60, k.dir); k.toss(p, 58, 22, 0.5); } k.shake(180, 0.008); },
      belly: (k, q, t, ex) => { const x = k.b.x + k.dir * 50; k.fx('quake', x, k.ground + 4, { s: 1.25, oy: 0.685, depth: 98.5 }); for (const d of [-90, -30, 40, 100]) k.dust(x + d, k.ground, 1, Math.abs(d), d < 0 ? -1 : 1); for (const p of [t, ...ex].filter(Boolean)) k.toss(p, 26, 58, 0.5); k.shake(340, 0.018); k.sfx('slam'); },
      dive: (k, q, t) => { k.fx('hit', q.x, q.y - 8, { s: 1.2 }); k.fx('ring', q.x, q.y - 8, { s: 1.5, delay: 40 }); k.dust(q.x, k.ground, 1); k.toss(t, 44, 40, 0.5); k.shake(220, 0.013); },
    },
    hit2: {
      claw: (k, q, t) => { k.fx('claw2', q.x - k.dir * 4, q.y - 20, { s: 1.15, up: -1, angle: 8 }); k.toss(t, 36, 24, 0.34); k.shake(150, 0.009); k.sfx('slam'); },
      gust: (k) => { k.fx('gust', k.b.x + k.dir * 50, k.b.y - 10, { s: 1.6, ox: 0.04 }); k.shake(140, 0.006); },
    },
    cast: {
      lane: (k, T) => { for (let i = 0; i < 5; i++) k.fx('sonic', k.b.x + k.dir * (56 + i * 26), k.b.y - 40, { s: 1.2 + i * 0.16, ox: 0.05, delay: i * 120, depth: k.b.depth + 0.4 }); T.forEach((t, i) => { k.fx('hit', t.x, t.y - 10, { s: 0.9, delay: 60 + i * 80 }); k.fx('ring', t.x, t.y - 10, { s: 1.05, delay: 120 + i * 80 }); }); k.shake(620, 0.010); },
      wave: (k, T) => { k.fx('ring', k.b.x + k.dir * 60, k.b.y - 54, { s: 1.5, depth: 97 }); k.fx('ring', k.b.x + k.dir * 60, k.b.y - 54, { s: 2.6, delay: 140, depth: 97 }); T.forEach((t, i) => { k.fx('sonic', t.x - k.dir * 90, t.y - 12, { s: 1.0, ox: 0.05, delay: i * 90 }); k.fx('sonic', t.x + k.dir * 90, t.y - 12, { s: 1.0, ox: 0.05, dir: -k.dir, delay: i * 90 }); k.fx('hit', t.x, t.y - 10, { s: 1.1, delay: 150 + i * 90 }); }); k.shake(520, 0.012); },
      eclipse: (k, T) => { k.tint(0x5a0a1c, 0.45, 1100); k.fx('eclipse', k.b.x + k.dir * 6, k.b.y - 150, { s: 1.5, depth: 97 }); T.forEach((t, i) => { k.fx('drain', t.x, t.y + 42, { s: 1.15, oy: 0.95, delay: 180 + i * 90, depth: t.d + 0.5 }); k.fly('bat', { x: t.x, y: t.y - 20 }, { x: k.b.x, y: k.b.y - 30 }, 420, { s: 1.2, delay: 380 + i * 90, wave: 8 }); }); k.shake(560, 0.010); },
      swarm: (k, T) => { T.forEach((t, i) => { for (let j = 0; j < 7; j++) k.fly('bat', { x: k.b.x + k.dir * (10 + j * 4), y: k.b.y - 70 + (j * 37) % 60 }, { x: t.x + ((j * 29) % 50) - 25, y: t.y - 30 + ((j * 23) % 44) }, 300 + (j * 53) % 160, { s: 1.7, delay: i * 60 + j * 45, wave: 12, hit: j % 3 ? null : () => k.fx('claw', t.x, t.y - 14, { s: 0.6, angle: j * 40 }) }); }); k.shake(700, 0.007); },
    },
    raid: {
      raidSummon: (k) => { for (let j = 0; j < 6; j++) k.fly('bat', { x: k.b.x, y: k.b.y - 60 }, { x: k.b.x - k.dir * (40 + j * 22), y: k.b.y - 120 + (j * 41) % 150 }, 420, { s: 1.4, delay: j * 40, wave: 14, fade: true }); },
      raidPhase: (k) => { for (let i = 0; i < 4; i++) k.fx('sonic', k.b.x + k.dir * 56, k.b.y - 44, { s: 1.4 + i * 0.12, ox: 0.05, delay: i * 130 }); k.shake(560, 0.010); },
      raidCastDone: (k) => { k.fx('ring', k.b.x, k.b.y - 30, { s: 2 }); },
      raidHide: (k) => k.dust(k.b.x, k.ground, 1.1),
    },
  },

  // ---------- 3스테이지 숲의 그림자: 긴 손톱과 뿔(단일), 휩쓸기와 그림자 송곳(범위), 분신·땅속·달 삼키기
  boss_shadow: {
    wind: {
      spikes: (k, r) => { for (const d of [-60, 0, 60]) k.fx('smoke', k.b.x + d, k.ground + 8, { s: 0.8, oy: 1, delay: (90 + Math.abs(d)) / r, depth: 99 }); },
      sink: (k, r) => { for (let i = 0; i < 3; i++) k.fx('smoke', k.b.x + (i - 1) * 30, k.ground + 8, { s: 1.1, oy: 1, delay: i * 110 / r, depth: k.b.depth + 1 }); },
      grab: (k, r) => k.fx('smoke', k.b.x, k.ground + 8, { s: 0.8, oy: 1, delay: 100 / r, depth: 99 }),
    },
    hit: {
      swipe: (k, q, t) => { k.fx('swipe', q.x - k.dir * 8, q.y - 18, { s: 1.1 }); k.toss(t, 40, 20, 0.36); k.shake(160, 0.009); },
      antler: (k, q, t) => { k.fx('horn', k.b.x + k.dir * 110, k.b.y - 44, { s: 1.15 }); k.toss(t, 30, 96, 0.56); k.shake(190, 0.010); },
      grab: (k, q, t) => { k.fx('crush', q.x, q.y - 12, { s: 0.75, angle: 90, dir: 1 }); if (t) k.toss(t, -10, 44, 0.62); k.shake(110, 0.005); },
      reap: (k, q, t, ex) => { k.fx('reap', k.b.x + k.dir * 104, k.b.y + 2, { s: 1.2 }); for (const p of [t, ...ex].filter(Boolean)) { k.fx('smoke', p.c.x, p.c.y + 40, { s: 0.6, oy: 1, delay: 50, depth: p.c.depth + 1 }); k.toss(p, 54, 24, 0.42); } k.shake(210, 0.011); },
      spikes: (k, q, t, ex) => { const x = k.b.x + k.dir * 60; k.fx('quake', x, k.ground + 2, { s: 1.15, oy: 0.685, depth: 98.5 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('spike', p.c.x, p.c.y + 46, { s: 0.95, oy: 0.9, delay: i * 60, depth: p.c.depth - 0.5, dir: i % 2 ? 1 : -1 }); k.toss(p, 14, 60, 0.5); }); k.shake(300, 0.015); k.sfx('slam'); },
    },
    hit2: { grab: (k, q, t) => { k.fx('hit', q.x, q.y - 12, { s: 1.2 }); k.fx('crush', q.x, q.y - 12, { s: 1.0, angle: 90, dir: 1 }); k.toss(t, 58, 34, 0.46); k.shake(210, 0.012); k.sfx('slam'); } },
    cast: {
      lane: (k, T) => { const m = mid(T); for (let i = 0; i < 6; i++) k.fx('spike', k.b.x + k.dir * (90 + i * 74), k.b.y + (m.y - k.b.y) * Math.min(1, i / 3) + 46, { s: 0.7 + i * 0.05, oy: 0.9, delay: i * 55, depth: 99 + m.y, dir: i % 2 ? 1 : -1 }); T.forEach((t, i) => { k.fx('spike', t.x, t.y + 46, { s: 1.1, oy: 0.9, delay: 120 + i * 70, depth: t.d - 0.5 }); k.fx('smoke', t.x, t.y + 48, { s: 0.6, oy: 1, delay: 150 + i * 70 }); }); k.shake(480, 0.014); },
      mirror: (k, T) => { T.forEach((t, i) => { const s = i % 2 ? -1 : 1; k.ghost(k.b.x, k.b.y + 40, t.x - k.dir * 70 * s, t.y + 40, 230, { delay: i * 70, hit: () => { k.fx('swipe', t.x, t.y - 16, { s: 0.95, dir: k.dir * s }); k.fx('smoke', t.x, t.y + 42, { s: 0.7, oy: 1 }); } }); }); k.shake(460, 0.011); },
      shade: (k, T) => { k.tint(0x0a0414, 0.55, 900); T.forEach((t, i) => { k.fx('hand', t.x, t.y + 46, { s: 1.15, oy: 0.9, delay: i * 80, depth: t.d + 0.5 }); k.fx('smoke', t.x, t.y + 50, { s: 0.65, oy: 1, delay: 40 + i * 80 }); }); k.shake(440, 0.012); },
      maw: (k, T) => { k.tint(0x0a0414, 0.5, 900); T.forEach((t, i) => { k.fx('maw', t.x, t.y - 16, { s: 1.25, delay: i * 90 }); k.fx('hit', t.x, t.y - 16, { s: 1.3, delay: 190 + i * 90 }); }); k.later(160, () => k.shake(420, 0.018)); },
    },
    raid: {
      raidShield: (k) => { for (const s of [-1, 1]) k.ghost(k.b.x, k.b.y + 40, k.b.x + s * 90, k.b.y + 40 + s * 14, 260, { alpha: 0.5 }); },
      raidSummon: (k) => { for (const s of [-1, 1]) k.ghost(k.b.x, k.b.y + 40, k.b.x + s * 110, k.b.y + 40 - s * 30, 300, { alpha: 0.6 }); },
      raidMark: (k, T) => T.forEach((t) => k.fx('smoke', t.x, t.y + 42, { s: 0.8, oy: 1 })),
      raidMarkHit: (k, T) => T.forEach((t) => k.fx('swipe', t.x, t.y - 16, { s: 1 })),
      raidPhase: (k) => { k.tint(0x1a0630, 0.5, 900); for (let i = 0; i < 4; i++) k.fx('smoke', k.b.x + (i - 1.5) * 50, k.ground + 8, { s: 1.2, oy: 1, delay: i * 90, depth: k.b.depth + 1 }); k.shake(520, 0.011); },
    },
  },
};
export { mid };
