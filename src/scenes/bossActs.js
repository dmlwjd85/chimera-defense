// 보스마다 기술 장면(그림 이름은 tools/dotpaint/boss/<보스>_fx.py). k = 장면 손(bossKit.js Kit), q = 맞은 자리, t = 맞은 친구, ex = 함께 맞은 친구들, T = 필살기 자리들
const mid = (T) => ({ x: T.reduce((a, t) => a + t.x, 0) / Math.max(1, T.length), y: T.reduce((a, t) => a + t.y, 0) / Math.max(1, T.length) });

export const ACTS = {
  // ---------- 연전 중간의 덤불멧돼지: 우람멧돼지와 같은 몸짓, 잎과 가시덩굴로 싸움
  miniboss: {
    wind: {
      gore: (k, r) => k.dust(k.b.x - k.dir * 40, k.ground, 0.6, 210 / r, -1),
      sweep: (k, r) => k.fx('puff', k.b.x - k.dir * 40, k.ground + 10, { s: 0.7, oy: 1, delay: 180 / r, dir: -k.dir }),
      stomp: (k, r) => k.dust(k.b.x, k.ground, 0.6, 240 / r),
      charge: (k, r) => { for (const [t, s] of [[170, 0.55], [340, 0.7], [500, 0.9]]) k.dust(k.b.x - k.dir * 6, k.ground, s, t / r, -k.dir); },
    },
    hit: {
      gore: (k, q, t) => { k.fx('gore', k.b.x + k.dir * 78, k.b.y - 30, { s: 0.95 }); k.fx('hit', q.x, q.y - 8, { s: 0.7, delay: 30 }); k.toss(t, 18, 72, 0.46); k.shake(160, 0.008); },
      rip: (k, q) => { k.fx('rip', q.x, q.y - 14, { s: 0.9, up: -1, angle: 12 }); k.shake(100, 0.006); },
      stomp: (k, q, t, ex) => { const x = k.b.x + k.dir * 56; k.fx('quake', x, k.ground + 4, { s: 0.98, oy: 0.685, depth: 98.5 }); k.fx('puff', x - 50, k.ground + 10, { s: 0.9, oy: 1, dir: -1 }); k.fx('puff', x + 50, k.ground + 10, { s: 0.9, oy: 1, dir: 1 }); for (const p of [t, ...ex].filter(Boolean)) { k.fx('hit', p.c.x, p.c.y - 4, { s: 0.6, delay: 40 }); k.toss(p, 14, 46, 0.42); } k.shake(260, 0.013); },
      sweep: (k, q, t, ex) => { k.fx('sweep', k.b.x + k.dir * 80, k.b.y - 2, { s: 0.92 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('puff', p.c.x, p.c.y + 42, { s: 0.65, oy: 1, delay: 40 + i * 50 }); k.toss(p, 46, 22, 0.38); }); k.shake(200, 0.010); },
    },
    hit2: { rip: (k, q, t) => { k.fx('rip', q.x, q.y - 20, { s: 1.0, dir: -k.dir, angle: 16 }); k.fx('hit', q.x, q.y - 10, { s: 0.7 }); k.toss(t, 38, 26, 0.34); k.shake(150, 0.009); k.sfx('slam'); } },
    cast: {
      lane: (k, T) => { k.fx('sweep', k.b.x + k.dir * 80, k.b.y - 6, { s: 1.0 }); T.forEach((t, i) => { k.fx('gore', t.x, t.y - 20, { s: 0.75, delay: i * 70 + 1 }); k.fx('puff', t.x, t.y + 44, { s: 0.9, oy: 1, delay: i * 70, dir: -k.dir }); k.later(i * 70 + 1, () => k.toss(t.v, 30, 60, 0.5)); }); k.shake(420, 0.014); k.sfx('slam'); },
      vine: (k, T) => { k.fx('quake', k.b.x + k.dir * 50, k.ground + 4, { s: 0.95, oy: 0.685, depth: 98.5 }); T.forEach((t, i) => { const d = 90 + i * 80; for (let j = 1; j < 3; j++) k.fx('puff', k.b.x + (t.x - k.b.x) * j / 3, k.ground + (t.y + 44 - k.ground) * j / 3, { s: 0.55, oy: 1, delay: j * 45 + i * 40, depth: 99 }); k.fx('bramble', t.x, t.y + 58, { s: 0.82, oy: 134 / 150, delay: d, depth: t.d + 0.5, dir: i % 2 ? 1 : -1 }); k.fx('hit', t.x, t.y - 8, { s: 0.8, delay: d + 240 }); }); k.shake(480, 0.012); k.sfx('slam'); },
      briar: (k, T) => { k.fx('puff', k.b.x, k.ground + 10, { s: 1.2, oy: 1 }); T.forEach((t, i) => { const d = i * 90; k.fx('quake', t.x, t.y + 46, { s: 0.6, oy: 0.685, delay: d + 1, depth: 98.5 }); k.fx('bramble', t.x, t.y + 60, { s: 1.0, oy: 134 / 150, delay: d + 40, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 8, { s: 0.9, delay: d + 280 }); k.fx('puff', t.x, t.y + 46, { s: 0.8, oy: 1, delay: d + 300 }); }); k.shake(560, 0.012); k.sfx('slam'); },
    },
    raid: { raidPhase: (k) => { k.fx('quake', k.b.x, k.ground + 4, { s: 1.1, oy: 0.685, depth: 98.5 }); k.shake(400, 0.010); } },
  },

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
    },
    raid: {
      raidShield: (k) => { for (const s of [-1, 1]) k.ghost(k.b.x, k.b.y + 40, k.b.x + s * 90, k.b.y + 40 + s * 14, 260, { alpha: 0.5 }); },
      raidSummon: (k) => { for (const s of [-1, 1]) k.ghost(k.b.x, k.b.y + 40, k.b.x + s * 110, k.b.y + 40 - s * 30, 300, { alpha: 0.6 }); },
      raidMark: (k, T) => T.forEach((t) => k.fx('smoke', t.x, t.y + 42, { s: 0.8, oy: 1 })),
      raidMarkHit: (k, T) => T.forEach((t) => k.fx('swipe', t.x, t.y - 16, { s: 1 })),
      raidPhase: (k) => { k.tint(0x1a0630, 0.5, 900); for (let i = 0; i < 4; i++) k.fx('smoke', k.b.x + (i - 1.5) * 50, k.ground + 8, { s: 1.2, oy: 1, delay: i * 90, depth: k.b.depth + 1 }); k.shake(520, 0.011); },
    },
  },

  // ---------- 4스테이지 해골 장군: 뼈 대검 가르기·찌르기·올려치기(단일), 회오리 칼춤·땅에 꽂기(범위), 해골 부대·뼈 감옥·일섬
  boss_bone: {
    wind: {
      cleave: (k, r) => k.dust(k.b.x - k.dir * 20, k.ground, 0.6, 330 / r, -1),
      thrust: (k, r) => k.dust(k.b.x - k.dir * 40, k.ground, 0.8, 340 / r, -1),
      quake: (k, r) => { k.dust(k.b.x - 34, k.ground, 0.7, 250 / r, -1); k.dust(k.b.x + 34, k.ground, 0.7, 250 / r); },
      cage: (k, r) => { k.dust(k.b.x - 34, k.ground, 0.7, 280 / r, -1); k.dust(k.b.x + 34, k.ground, 0.7, 280 / r); },
    },
    hit: {
      cleave: (k, q, t) => { k.fx('cleave', k.b.x + k.dir * 96, k.b.y - 18, { s: 1.15 }); k.fx('hit', q.x, q.y - 8, { s: 0.9, delay: 40 }); k.toss(t, 44, 22, 0.38); k.shake(200, 0.011); },
      thrust: (k, q, t) => { k.fx('pierce', k.b.x + k.dir * 60, k.b.y + 6, { s: 1.15, ox: 0.05 }); k.fx('hit', q.x, q.y - 8, { s: 0.8, delay: 50 }); k.toss(t, 72, 10, 0.4); k.shake(170, 0.010); },
      rise: (k, q, t) => { k.fx('rise', k.b.x + k.dir * 92, k.b.y - 30, { s: 1.15 }); k.dust(q.x, k.ground, 0.8); k.toss(t, 22, 104, 0.58); k.shake(200, 0.011); },
      whirl: (k, q, t, ex) => { k.fx('wheel', k.b.x + k.dir * 20, k.b.y + 6, { s: 1.35, depth: k.b.depth + 0.6 }); for (const p of [t, ...ex].filter(Boolean)) k.toss(p, 14, 16, 0.24); k.shake(120, 0.007); },
      quake: (k, q, t, ex) => { const x = k.b.x + k.dir * 76; k.fx('quake', x, k.ground + 4, { s: 0.9, oy: 0.685, depth: 98.5 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('spine', p.c.x, p.c.y + 46, { s: 1.05, oy: 0.9, delay: 40 + i * 70, depth: p.c.depth - 0.5, dir: i % 2 ? 1 : -1 }); k.fx('chip', p.c.x, p.c.y + 46, { s: 0.55, oy: 1, delay: 60 + i * 70 }); k.toss(p, 18, 70, 0.52); }); for (let i = 0; i < 3; i++) k.fx('spine', x + k.dir * (20 + i * 46), k.ground + 8, { s: 0.55 + i * 0.12, oy: 0.9, delay: i * 45, depth: 99, dir: i % 2 ? 1 : -1 }); k.shake(320, 0.016); k.sfx('slam'); },
    },
    hit2: { whirl: (k, q, t) => { k.fx('wheel', k.b.x + k.dir * 34, k.b.y + 2, { s: 1.6, depth: k.b.depth + 0.6, up: -1 }); k.fx('hit', q.x, q.y - 8, { s: 0.9 }); k.toss(t, 60, 34, 0.46); k.shake(220, 0.012); k.sfx('slam'); } },
    cast: {
      lane: (k, T) => { const m = mid(T); for (let i = 0; i < 7; i++) k.fx('spine', k.b.x + k.dir * (76 + i * 62), k.b.y + (m.y - k.b.y) * Math.min(1, i / 3) + 48, { s: 0.7 + (i % 3) * 0.16, oy: 0.9, delay: i * 50, depth: 99 + m.y, dir: i % 2 ? 1 : -1 }); T.forEach((t, i) => { k.fx('spine', t.x, t.y + 46, { s: 1.15, oy: 0.9, delay: 110 + i * 70, depth: t.d - 0.5 }); k.fx('chip', t.x, t.y + 48, { s: 0.6, oy: 1, delay: 140 + i * 70 }); }); k.shake(500, 0.014); },
      ranks: (k, T) => { T.forEach((t, i) => { for (let j = 0; j < 3; j++) k.fly('soldier', { x: k.b.x + k.dir * (20 - j * 44), y: k.b.y + 14 + j * 9 + (t.y - k.b.y) * 0.2 }, { x: t.x + k.dir * (70 + j * 20), y: t.y + 14 + j * 9 - 8 }, 520 + j * 50, { s: 1, delay: i * 70 + j * 90, depth: t.d + 0.2 + j * 0.1, loop: true, fade: true }); k.fx('pierce', t.x - k.dir * 20, t.y - 4, { s: 0.75, delay: 380 + i * 70 }); k.fx('hit', t.x, t.y - 8, { s: 0.9, delay: 430 + i * 70 }); }); k.later(380, () => k.shake(420, 0.012)); },
      cage: (k, T) => { T.forEach((t, i) => { k.fx('cage', t.x, t.y + 48, { s: 1.35, oy: 0.9, delay: i * 90, depth: t.d + 0.5 }); k.fx('spine', t.x, t.y + 34, { s: 1.2, oy: 0.9, delay: 50 + i * 90, depth: t.d - 0.5 }); k.fx('chip', t.x, t.y + 52, { s: 0.7, oy: 1, delay: 40 + i * 90 }); }); k.shake(420, 0.016); },
      sever: (k, T) => { const m = mid(T); k.tint(0x100818, 0.6, 620); k.fx('sever', m.x, m.y - 14, { s: 1.75, delay: 30 }); k.fx('cleave', k.b.x + k.dir * 90, k.b.y - 6, { s: 1.2 }); T.forEach((t, i) => k.fx('hit', t.x, t.y - 8, { s: 1.05, delay: 260 + i * 60 })); k.shake(140, 0.006); k.later(260, () => { k.shake(380, 0.018); k.sfx('slam'); }); },
    },
    raid: {
      raidSummon: (k) => { for (const s of [-1, 1]) { k.fx('spine', k.b.x + s * 78, k.ground + 8, { s: 0.7, oy: 0.9, depth: 99 }); k.fx('chip', k.b.x + s * 78, k.ground + 10, { s: 0.7, oy: 1 }); } },
      raidRally: (k) => { k.fx('wheel', k.b.x, k.ground, { s: 1.2, depth: 98.5 }); k.shake(360, 0.007); },
      raidCastDone: (k, T) => { T.forEach((t) => { k.fx('cage', t.x, t.y + 48, { s: 1.3, oy: 0.9, depth: t.d + 0.5 }); k.fx('chip', t.x, t.y + 52, { s: 0.7, oy: 1 }); }); k.shake(360, 0.014); },
      raidPhase: (k) => { k.tint(0x2a0a4a, 0.4, 900); k.fx('quake', k.b.x, k.ground + 4, { s: 1.3, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('spine', k.b.x + s * 52, k.ground + 8, { s: 0.6 + Math.abs(s) * 0.12, oy: 0.9, delay: Math.abs(s) * 80, depth: 99 }); k.shake(560, 0.012); },
    },
  },

  // ---------- 5스테이지 서리 망령: 지팡이 내려치기·얼음 손톱·얼음창(단일), 빙륜 회전·눈보라 숨결(범위), 서리 기둥과 유빙
  boss_frost: {
    wind: {
      spin: (k, r) => { for (const d of [-60, 60]) k.fx('snow', k.b.x + d, k.ground + 8, { s: 0.7, oy: 1, delay: 160 / r, depth: 99 }); },
      breath: (k, r) => { for (let i = 0; i < 3; i++) k.fx('snow', k.b.x + k.dir * (150 - i * 26), k.b.y - 60 + i * 16, { s: 0.5, delay: (90 + i * 80) / r, alpha: 0.8 }); },
      plant: (k, r) => k.fx('snow', k.b.x + k.dir * 40, k.ground + 8, { s: 0.8, oy: 1, delay: 300 / r, depth: 99 }),
    },
    hit: {
      smash: (k, q, t) => { k.fx('smash', k.b.x + k.dir * 104, k.b.y - 20, { s: 1.15 }); k.fx('spike', q.x + k.dir * 6, q.y + 48, { s: 0.75, oy: 0.9, delay: 30, depth: (t?.c.depth ?? 500) - 0.5 }); k.fx('snow', q.x, q.y + 50, { s: 0.7, oy: 1 }); k.toss(t, 26, 40, 0.42); k.shake(220, 0.012); k.sfx('slam'); },
      iceclaw: (k, q, t) => { k.fx('claw', q.x - k.dir * 8, q.y - 16, { s: 1.15 }); k.fx('hit', q.x, q.y - 8, { s: 0.7, delay: 50 }); k.toss(t, 42, 20, 0.38); k.shake(160, 0.009); },
      lance: (k, q, t) => { const y0 = k.b.y - 26, x0 = k.b.x + k.dir * 120; k.fx('pierce', x0 - k.dir * 20, y0, { s: 0.9, ox: 0.05 }); k.fly('spear', { x: x0, y: y0 }, { x: q.x, y: q.y - 8 }, 110, { s: 1.15, aim: true, hit: () => { k.fx('hit', q.x, q.y - 8, { s: 1.1 }); k.fx('block', q.x, q.y + 46, { s: 0.8, oy: 0.9, depth: (t?.c?.depth ?? 500) + 0.5 }); k.toss(t, 40, 14, 0.4); k.shake(170, 0.010); } }); },
      spin: (k, q, t, ex) => { k.fx('wheel', k.b.x, k.b.y + 20, { s: 1.45, depth: k.b.depth + 0.6 }); k.fx('quake', k.b.x, k.ground + 6, { s: 1.05, oy: 0.685, depth: 98.5, delay: 70 }); for (const p of [t, ...ex].filter(Boolean)) { k.fx('snow', p.c.x, p.c.y + 48, { s: 0.55, oy: 1, delay: 60 }); k.toss(p, 52, 30, 0.46); } k.shake(240, 0.012); },
      breath: (k, q, t, ex) => { const x = k.b.x + k.dir * 84, y = k.b.y - 34; for (let i = 0; i < 3; i++) k.fx('cone', x, y + 8 * i, { s: 1.35 + i * 0.2, ox: 0.04, delay: i * 110 }); k.fx('gust', x, y + 16, { s: 1.5, ox: 0.04, delay: 40 }); k.fx('gust', x, y + 40, { s: 1.4, ox: 0.04, delay: 170, up: -1 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('snow', p.c.x, p.c.y + 46, { s: 0.75, oy: 1, delay: 120 + i * 50 }); k.fx('block', p.c.x, p.c.y + 46, { s: 0.55, oy: 0.9, delay: 160 + i * 50, depth: p.c.depth + 0.5 }); k.toss(p, 34, 10, 0.5); }); k.shake(420, 0.007); },
    },
    cast: {
      lane: (k, T) => { for (let i = 0; i < 4; i++) k.fx('gust', k.b.x + k.dir * (70 + i * 80), k.b.y - 30 + (i % 2) * 34, { s: 1.5, ox: 0.04, delay: i * 80, up: i % 2 ? -1 : 1 }); T.forEach((t, i) => { k.fx('spike', t.x, t.y + 48, { s: 1.1, oy: 0.9, delay: 90 + i * 80, depth: t.d - 0.5 }); k.fx('snow', t.x, t.y + 50, { s: 0.8, oy: 1, delay: 130 + i * 80 }); }); k.shake(520, 0.012); },
      ice: (k, T) => { const m = mid(T); for (let i = 0; i < 6; i++) k.fx('spike', k.b.x + k.dir * (80 + i * 70), k.b.y + (m.y - k.b.y) * Math.min(1, i / 3) + 48, { s: 0.6 + (i % 2) * 0.18, oy: 0.9, delay: i * 45, depth: 99 + m.y, dir: i % 2 ? 1 : -1 }); T.forEach((t, i) => { k.fx('spike', t.x, t.y + 48, { s: 1.25, oy: 0.9, delay: 140 + i * 70, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 10, { s: 1, delay: 200 + i * 70 }); }); k.shake(440, 0.015); },
      hail: (k, T) => { T.forEach((t, i) => { for (let j = 0; j < 3; j++) k.fly('chunk', { x: t.x - k.dir * (120 - j * 40), y: -80 - j * 40 }, { x: t.x + (j - 1) * 30, y: t.y + 10 + (j % 2) * 14 }, 300, { s: 1.15 - j * 0.18, delay: i * 70 + j * 110, spin: 240, depth: 1300, hit: () => { k.fx('hit', t.x + (j - 1) * 30, t.y + 6, { s: 0.9 }); k.fx('snow', t.x + (j - 1) * 30, t.y + 46, { s: 0.75, oy: 1 }); k.shake(110, 0.010); } }); }); },
    },
    raid: {
      raidMark: (k, T) => T.forEach((t) => k.fx('snow', t.x, t.y + 46, { s: 0.7, oy: 1 })),
      raidMarkHit: (k, T) => T.forEach((t) => { k.fx('block', t.x, t.y + 48, { s: 1.1, oy: 0.9, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 8, { s: 0.9, delay: 60 }); }),
      raidBlizzard: (k) => { const s = k.streaks(0xffffff, 70, { ang: k.dir < 0 ? 2.7 : 0.45, len: 34, a: 0.6, v: 760 }), h = k.shade(k.scene.awe?.on ? 0x10306a : 0xbfe0ff, k.scene.awe?.on ? 0.36 : 0.28, 600); s.stop(3600); h.stop(900, 2400); },
      raidPhase: (k) => { k.tint(0x1b4a86, 0.42, 900); k.fx('quake', k.b.x, k.ground + 6, { s: 1.4, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('spike', k.b.x + s * 62, k.ground + 10, { s: 0.55 + Math.abs(s) * 0.14, oy: 0.9, delay: Math.abs(s) * 80, depth: 99 }); k.shake(560, 0.012); },
    },
  },

  // ---------- 6스테이지 까막 사제: 지팡이 후리기·저주 깃털·영혼 갈고리(단일), 까마귀 돌풍·무덤 불길(범위), 깃 비와 해골
  boss_lich: {
    wind: {
      toll: (k, r) => { for (const d of [-40, 40]) k.fx('smoke', k.b.x + d, k.ground + 8, { s: 0.7, oy: 1, delay: 220 / r, depth: 99 }); },
      squall: (k, r) => { for (let i = 0; i < 4; i++) k.fly('crow', { x: k.b.x - k.dir * (60 + i * 30), y: k.b.y - 90 - (i % 2) * 30 }, { x: k.b.x - k.dir * (10 - i * 16), y: k.b.y - 70 + i * 14 }, 300 / r, { s: 0.8, delay: i * 40 }); },
    },
    hit: {
      flog: (k, q, t) => { k.fx('flog', k.b.x + k.dir * 104, k.b.y - 14, { s: 1.12 }); k.fx('hit', q.x, q.y - 8, { s: 0.9, delay: 40 }); k.fx('flame', q.x, q.y + 46, { s: 0.6, oy: 0.9, delay: 60, depth: (t?.c?.depth ?? 500) + 0.5 }); k.toss(t, 46, 22, 0.4); k.shake(200, 0.011); },
      feather: (k, q, t) => { for (let j = 0; j < 5; j++) k.fly('quill', { x: k.b.x + k.dir * 90, y: k.b.y - 60 + j * 13 }, { x: q.x + (j - 2) * 7, y: q.y - 30 + j * 11 }, 110 + j * 14, { s: 1.05, aim: true, delay: j * 34, hit: () => { if (j === 0) { k.toss(t, 34, 14, 0.4); k.shake(140, 0.008); } k.fx('hit', q.x + (j - 2) * 9, q.y - 26 + j * 10, { s: 0.5 }); } }); },
      hook: (k, q, t) => { k.fx('pierce', k.b.x + k.dir * 70, k.b.y - 2, { s: 1.0, ox: 0.05 }); k.fx('hit', q.x, q.y - 8, { s: 0.7, delay: 40 }); if (t) k.toss(t, 6, 18, 0.3); k.shake(110, 0.006); },
      squall: (k, q, t, ex) => { k.fx('gust', k.b.x + k.dir * 40, k.b.y - 20, { s: 1.7, ox: 0.04 }); k.fx('gust', k.b.x + k.dir * 60, k.b.y + 18, { s: 1.4, ox: 0.04, delay: 90, up: -1 }); const P = [t, ...ex].filter(Boolean); for (let j = 0; j < 9; j++) { const p = P[j % Math.max(1, P.length)]?.c ?? q; k.fly('crow', { x: k.b.x + k.dir * 40, y: k.b.y - 80 + (j * 31) % 90 }, { x: p.x + k.dir * 60, y: p.y - 40 + (j * 23) % 60 }, 300 + (j * 37) % 120, { s: 1.05, delay: j * 38, wave: 8, hit: j < P.length ? () => { k.fx('claw', p.x, p.y - 14, { s: 0.7 }); } : null }); } P.forEach((p, i) => k.later(180 + i * 60, () => k.toss(p, 50, 26, 0.5))); k.shake(420, 0.007); },
      toll: (k, q, t, ex) => { k.fx('ring', k.b.x, k.ground + 6, { s: 1.2, oy: 0.685, depth: 98.5 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3; k.fx('flame', k.b.x + Math.cos(a) * 128, k.ground + 12 + Math.sin(a) * 40, { s: 0.55, oy: 0.9, delay: 60 + i * 26, depth: 100 + k.b.y + Math.sin(a) * 40 }); } [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('flame', p.c.x, p.c.y + 48, { s: 0.95, oy: 0.9, delay: 40 + i * 50, depth: p.c.depth + 0.5 }); k.toss(p, 26, 54, 0.5); }); k.shake(320, 0.016); k.sfx('slam'); },
    },
    hit2: { hook: (k, q, t) => { k.fx('claw', q.x, q.y - 14, { s: 1, dir: -k.dir }); k.fx('smoke', q.x, q.y + 46, { s: 0.6, oy: 1 }); k.toss(t, -62, 40, 0.42); k.shake(200, 0.011); } },
    cast: {
      lane: (k, T) => { T.forEach((t, i) => { for (let j = 0; j < 7; j++) k.fly('quill', { x: t.x - k.dir * (150 - j * 12), y: -60 - j * 22 }, { x: t.x - 34 + j * 11, y: t.y + 20 - (j % 3) * 16 }, 240 + j * 12, { s: 1.15, aim: true, delay: i * 70 + j * 36, hit: j % 2 ? null : () => k.fx('hit', t.x - 34 + j * 11, t.y + 8, { s: 0.55 }) }); k.fx('smoke', t.x, t.y + 48, { s: 0.7, oy: 1, delay: 220 + i * 70 }); }); k.later(180, () => k.shake(460, 0.011)); },
      feather: (k, T) => { T.forEach((t, i) => { for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; k.fly('quill', { x: t.x + Math.cos(a) * 170, y: t.y - 20 + Math.sin(a) * 110 }, { x: t.x + Math.cos(a) * 14, y: t.y - 14 + Math.sin(a) * 10 }, 190, { s: 1.15, aim: true, delay: i * 80 + 60 }); } k.fx('ring', t.x, t.y + 40, { s: 0.75, oy: 0.685, delay: 240 + i * 80, depth: t.d - 0.5 }); k.fx('hit', t.x, t.y - 12, { s: 1.15, delay: 250 + i * 80 }); }); k.later(240, () => k.shake(360, 0.013)); },
      skull: (k, T) => { k.tint(0x06180c, 0.5, 900); T.forEach((t, i) => { k.fx('skull', t.x, t.y - 26, { s: 1.35, delay: i * 110 }); k.fx('hit', t.x, t.y - 4, { s: 1.2, delay: 370 + i * 110 }); k.fx('flame', t.x, t.y + 48, { s: 0.85, oy: 0.9, delay: 400 + i * 110, depth: t.d - 0.5 }); }); k.later(370, () => { k.shake(400, 0.017); k.sfx('slam'); }); },
    },
    raid: {
      raidSummon: (k) => { for (const s of [-1, 1]) { k.fx('flame', k.b.x + s * 90, k.ground + 10, { s: 0.7, oy: 0.9, depth: 99 }); k.fx('smoke', k.b.x + s * 90, k.ground + 12, { s: 0.7, oy: 1 }); } },
      raidMark: (k, T) => T.forEach((t) => k.fx('smoke', t.x, t.y + 46, { s: 0.7, oy: 1 })),
      raidMarkHit: (k, T) => T.forEach((t) => k.fx('skull', t.x, t.y - 24, { s: 1.1 })),
      raidCastDone: (k, T) => { T.forEach((t) => k.fx('flame', t.x, t.y + 48, { s: 1, oy: 0.9, depth: t.d + 0.5 })); k.shake(300, 0.010); },
      raidPhase: (k) => { k.tint(0x0a3a18, 0.42, 900); k.fx('ring', k.b.x, k.ground + 6, { s: 1.5, oy: 0.685, depth: 98.5 }); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5; k.fly('crow', { x: k.b.x, y: k.b.y - 30 }, { x: k.b.x + Math.cos(a) * 420, y: k.b.y - 60 + Math.sin(a) * 240 }, 700, { s: 1.05, delay: j * 24, fade: true }); } k.shake(560, 0.012); },
    },
  },

  // ---------- 7스테이지 용암 바위 거인: 내려찍기·주먹·올려치기(단일), 불길 토하기·땅 구르기(범위), 단층과 화산탄
  boss_lava: {
    wind: {
      hammer: (k, r) => k.dust(k.b.x, k.ground, 0.9, 200 / r),
      breath: (k, r) => { for (let i = 0; i < 3; i++) k.fx('smoke', k.b.x + k.dir * (96 - i * 10), k.b.y - 60 - i * 10, { s: 0.4 + i * 0.1, oy: 1, delay: (120 + i * 90) / r }); },
      stomp: (k, r) => k.dust(k.b.x - k.dir * 40, k.ground, 0.7, 200 / r),
      upper: (k, r) => { for (let i = 0; i < 3; i++) k.fx('hit', k.b.x + k.dir * (-30 + i * 44), k.ground + 2, { s: 0.45, delay: (260 + i * 40) / r, depth: 99 }); },
    },
    hit: {
      hammer: (k, q, t) => { const x = k.b.x + k.dir * 128; k.fx('hammer', k.b.x + k.dir * 108, k.b.y - 22, { s: 1.25 }); k.fx('quake', x, k.ground + 4, { s: 0.72, oy: 0.685, depth: 98.5, delay: 30 }); k.fx('boom', q.x, q.y + 6, { s: 0.85, delay: 50 }); k.toss(t, 34, 44, 0.46); k.shake(280, 0.016); k.sfx('slam'); },
      punch: (k, q, t) => { k.fx('boom', q.x - k.dir * 6, q.y - 10, { s: 1.15 }); k.fx('hit', q.x, q.y - 10, { s: 1.3 }); for (let i = 0; i < 4; i++) k.fly('meteor', { x: q.x, y: q.y - 10 }, { x: q.x + k.dir * (80 + i * 34), y: q.y - 70 + i * 42 }, 300, { s: 0.45, aim: true, fade: true, delay: 40 }); k.toss(t, 78, 22, 0.46); k.shake(240, 0.014); k.sfx('slam'); },
      upper: (k, q, t) => { k.fx('upper', k.b.x + k.dir * 116, k.b.y - 30, { s: 1.25 }); k.fx('geyser', q.x, q.y + 50, { s: 1.05, oy: 0.9, delay: 30, depth: (t?.c?.depth ?? 500) - 0.5 }); k.fx('ember', q.x, q.y + 44, { s: 1.0, oy: 0.95, delay: 80, loop: 700 }); k.toss(t, 20, 116, 0.62); k.shake(240, 0.013); },
      breath: (k, q, t, ex) => { const x = k.b.x + k.dir * 86, y = k.b.y - 34; k.fx('jet', x, y + 10, { s: 1.55, ox: 0.02 }); k.fx('jet', x + k.dir * 20, y + 30, { s: 1.35, ox: 0.02, delay: 120, up: -1, depth: 1299 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('geyser', p.c.x, p.c.y + 50, { s: 0.7, oy: 0.9, delay: 190 + i * 70, depth: p.c.depth + 0.5 }); k.later(140 + i * 60, () => k.toss(p, 40, 14, 0.5)); }); k.shake(560, 0.008); },
      stomp: (k, q, t, ex) => { const x = k.b.x + k.dir * 60; k.fx('quake', x, k.ground + 6, { s: 1.35, oy: 0.685, depth: 98.5 }); k.fx('fissure', x + k.dir * 60, k.ground + 14, { s: 1.0, depth: 98.6 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('geyser', p.c.x, p.c.y + 50, { s: 0.85, oy: 0.9, delay: 60 + i * 70, depth: p.c.depth - 0.5 }); k.toss(p, 16, 72, 0.54); }); for (const d of [-90, 0, 100]) k.dust(x + d, k.ground, 1, Math.abs(d), d < 0 ? -1 : 1); k.shake(360, 0.020); k.sfx('slam'); },
    },
    cast: {
      lane: (k, T) => { for (let i = 0; i < 6; i++) k.fx('geyser', k.b.x + k.dir * (100 + i * 74), k.ground + 10 + (i % 2) * 8, { s: 0.62 + i * 0.07, oy: 0.9, delay: i * 60, depth: 99 + k.b.y, dir: i % 2 ? 1 : -1 }); T.forEach((t, i) => { k.fx('boom', t.x, t.y, { s: 1.0, delay: 160 + i * 80 }); k.fx('geyser', t.x, t.y + 50, { s: 1.0, oy: 0.9, delay: 150 + i * 80, depth: t.d - 0.5 }); }); k.shake(620, 0.016); },
      eruption: (k, T) => { const m = mid(T); k.fx('quake', k.b.x + k.dir * 110, k.ground + 4, { s: 0.9, oy: 0.685, depth: 98.5 }); for (let i = 0; i < 2; i++) k.fx('fissure', m.x + (i ? -1 : 1) * k.dir * 120, m.y + 44 + i * 10, { s: 1.35, delay: i * 90, depth: 98.6, pace: 1.5, dir: i ? -k.dir : k.dir }); T.forEach((t, i) => { k.fx('geyser', t.x, t.y + 50, { s: 1.35, oy: 0.9, delay: 120 + i * 90, depth: t.d + 0.5 }); k.fx('ember', t.x, t.y + 48, { s: 1.35, oy: 0.95, delay: 160 + i * 90, loop: 900 }); k.fx('boom', t.x, t.y + 10, { s: 0.8, delay: 200 + i * 90, depth: t.d - 0.5 }); }); k.shake(680, 0.019); k.sfx('slam'); },
      meteor: (k, T) => { for (let i = 0; i < 5; i++) k.fly('meteor', { x: k.b.x + (i - 2) * 16, y: k.b.y - 110 }, { x: k.b.x + (i - 2) * 90, y: -120 }, 240, { s: 1, aim: true, delay: i * 40 }); T.forEach((t, i) => { k.fly('meteor', { x: t.x - k.dir * (190 + i * 20), y: -110 }, { x: t.x, y: t.y + 8 }, 330, { s: 1.4, aim: true, delay: 210 + i * 130, hit: () => { k.fx('boom', t.x, t.y - 4, { s: 1.12 }); k.fx('quake', t.x, t.y + 42, { s: 0.55, oy: 0.685, depth: t.d - 0.7 }); k.fx('smoke', t.x, t.y + 46, { s: 0.9, oy: 1, delay: 260 }); k.shake(200, 0.016); k.sfx('slam'); } }); }); },
    },
    raid: {
      raidZone: (k, T) => { const P = T.length ? T : k.party().map((v) => ({ x: v.c.x, y: v.c.y, d: v.c.depth })), m = mid(P); k.fx('fissure', m.x, m.y + 48, { s: 1.6, depth: 98.6, pace: 1.8 }); P.forEach((t, i) => k.fx('ember', t.x, t.y + 46, { s: 0.8, oy: 0.95, delay: i * 60, loop: 600 })); k.shake(380, 0.010); },
      raidArmor: (k) => { for (const d of [-60, 0, 60]) k.fx('smoke', k.b.x + d, k.ground + 10, { s: 1.1, oy: 1, delay: Math.abs(d) * 2, depth: k.b.depth + 1 }); k.shake(260, 0.008); },
      raidArmorBreak: (k) => { k.fx('boom', k.b.x, k.b.y - 20, { s: 1.5 }); k.shake(320, 0.014); },
      raidCastDone: (k, T) => { T.forEach((t) => { k.fx('boom', t.x, t.y - 4, { s: 1.3 }); k.fx('ember', t.x, t.y + 46, { s: 1.0, oy: 0.95, loop: 700 }); if (t.v) k.toss(t.v, 60, 40, 0.5); }); k.shake(300, 0.015); },
      raidPhase: (k) => { k.tint(0x7a1c08, 0.42, 900); k.fx('quake', k.b.x, k.ground + 6, { s: 1.5, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('geyser', k.b.x + s * 74, k.ground + 12, { s: 0.6 + Math.abs(s) * 0.16, oy: 0.9, delay: Math.abs(s) * 90, depth: 99 }); k.shake(620, 0.014); },
    },
  },

  // ---------- 8스테이지 안개 늪의 마녀: 지팡이 후려치기·손톱·황금 공(단일), 안개 부채·독거품(범위), 독버섯과 늪의 숨결
  boss_witch: {
    wind: {
      thwack: (k, r) => k.dust(k.b.x - k.dir * 20, k.ground, 0.6, 330 / r, -1),
      fog: (k, r) => { for (let i = 0; i < 3; i++) k.fx('mist', k.b.x + k.dir * (120 - i * 20), k.b.y - 10 - i * 24, { s: 0.36, delay: (110 + i * 80) / r }); },
      boil: (k, r) => k.fx('bubble', k.b.x + k.dir * 30, k.ground + 12, { s: 0.6, oy: 0.88, delay: 120 / r, depth: 99 }),
      cackle: (k, r) => { for (const d of [-70, 0, 70]) k.fx('mist', k.b.x + d, k.ground + 12, { s: 0.6, oy: 1, delay: (200 + Math.abs(d)) / r, depth: 99 }); },
    },
    hit: {
      thwack: (k, q, t) => { k.fx('thwack', k.b.x + k.dir * 116, k.b.y - 10, { s: 1.12 }); k.fx('blast', q.x, q.y + 2, { s: 0.9, delay: 40 }); k.toss(t, 40, 26, 0.42); k.shake(220, 0.012); k.sfx('slam'); },
      scratch: (k, q, t) => { k.fx('claw', q.x - k.dir * 8, q.y - 16, { s: 1.1 }); k.fx('hit', q.x, q.y - 8, { s: 0.75, delay: 50 }); k.toss(t, 40, 20, 0.38); k.shake(160, 0.009); },
      lob: (k, q, t) => { k.fly('orb', { x: k.b.x + k.dir * 74, y: k.b.y - 84 }, { x: q.x, y: q.y - 10 }, 190, { s: 1.0, arc: 26, hit: () => { k.fx('spark', q.x, q.y - 12, { s: 1.15 }); k.toss(t, 52, 34, 0.46); k.shake(200, 0.012); k.sfx('slam'); k.fly('orb', { x: q.x, y: q.y - 14 }, { x: k.b.x - k.dir * 40, y: k.b.y - 60 }, 520, { s: 1.0, arc: 150 }); } }); },
      fog: (k, q, t, ex) => { const x = k.b.x + k.dir * 96, y = k.b.y - 30; k.fx('jet', x, y, { s: 1.45, ox: 0.02 }); k.fx('jet', x + k.dir * 14, y + 26, { s: 1.25, ox: 0.02, delay: 130, up: -1, depth: 1299 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('mist', p.c.x, p.c.y + 48, { s: 0.7, oy: 1, delay: 180 + i * 70 }); k.later(140 + i * 60, () => k.toss(p, 34, 10, 0.5)); }); k.shake(420, 0.006); },
      boil: (k, q, t, ex) => { k.fx('ring', k.b.x + k.dir * 40, k.ground + 6, { s: 1.25, oy: 0.685, depth: 98.5 }); for (const d of [-86, 20, 126]) k.fx('bubble', k.b.x + k.dir * d, k.ground + 16, { s: 0.7, oy: 0.88, delay: Math.abs(d), depth: d > 0 ? 1290 : 99 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('bubble', p.c.x, p.c.y + 52, { s: 0.8, oy: 0.88, delay: 40 + i * 60, depth: p.c.depth + 0.5 }); k.toss(p, 14, 62, 0.54); }); k.shake(300, 0.014); k.sfx('slam'); },
    },
    cast: {
      lane: (k, T) => { for (let i = 0; i < 5; i++) k.fx('bubble', k.b.x + k.dir * (90 + i * 84), k.ground + 14 + (i % 2) * 10, { s: 0.62 + (i % 2) * 0.12, oy: 0.88, delay: i * 70, depth: 99 + k.b.y }); T.forEach((t, i) => { k.fx('bubble', t.x, t.y + 52, { s: 1.0, oy: 0.88, delay: 130 + i * 80, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 4, { s: 0.9, delay: 200 + i * 80 }); }); k.shake(520, 0.011); },
      mushroom: (k, T) => { T.forEach((t, i) => { for (const [dx, dy, s] of [[-46, 6, 0.55], [48, 2, 0.6], [0, 22, 0.8]]) k.fx('shroom', t.x + dx, t.y + 50 + dy, { s, oy: 0.915, delay: i * 90 + Math.abs(dx), depth: dy > 10 ? t.d + 0.5 : t.d - 0.5 }); }); k.later(470, () => k.shake(380, 0.013)); },
      mist: (k, T) => { k.tint(0x0c2a14, 0.45, 1100); const m = mid(T), x = k.b.x + k.dir * 96; k.fx('jet', x, k.b.y - 24, { s: 1.6, ox: 0.02 }); for (let i = 0; i < 4; i++) k.fx('mist', m.x + (i - 1.5) * 74, m.y + 54, { s: 0.95 + (i % 2) * 0.2, oy: 1, delay: 140 + i * 80, depth: 1290 }); T.forEach((t, i) => { k.fx('bubble', t.x, t.y + 52, { s: 0.85, oy: 0.88, delay: 200 + i * 90, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 8, { s: 1.0, delay: 260 + i * 90 }); }); k.shake(560, 0.009); },
    },
    raid: {
      raidPoison: (k) => { k.party().forEach((v, i) => k.fx('mist', v.c.x, v.c.y + 48, { s: 0.6, oy: 1, delay: i * 60 })); },
      raidSummon: (k) => { for (const s of [-1, 1]) k.fx('bubble', k.b.x + s * 96, k.ground + 12, { s: 0.8, oy: 0.88, depth: 99 }); },
      raidMark: (k, T) => T.forEach((t) => k.fx('bubble', t.x, t.y + 52, { s: 0.6, oy: 0.88, depth: t.d - 0.5 })),
      raidMarkHit: (k, T) => T.forEach((t) => { k.fx('claw', t.x, t.y - 14, { s: 0.9, dir: -k.dir }); k.fx('mist', t.x, t.y + 48, { s: 0.7, oy: 1 }); }),
      raidPhase: (k) => { k.tint(0x16401c, 0.42, 900); k.fx('ring', k.b.x, k.ground + 6, { s: 1.4, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('bubble', k.b.x + s * 76, k.ground + 14, { s: 0.55 + Math.abs(s) * 0.14, oy: 0.88, delay: Math.abs(s) * 90, depth: 99 }); k.shake(560, 0.011); },
    },
  },

  // ---------- 9스테이지 그믐의 해골 기사: 가로 베기·어깨 돌파·머리 던지기(단일), 그믐 검기·혼불 폭발(범위), 결투와 십자 단죄
  boss_knight: {
    wind: {
      slash: (k, r) => k.dust(k.b.x - k.dir * 40, k.ground, 0.6, 320 / r, -1),
      bash: (k, r) => { k.dust(k.b.x - k.dir * 50, k.ground, 0.9, 330 / r, -1); k.dust(k.b.x - k.dir * 20, k.ground, 0.7, 360 / r, -1); },
      wraith: (k, r) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.fly('hit', { x: k.b.x + Math.cos(a) * 150, y: k.b.y - 70 + Math.sin(a) * 90 }, { x: k.b.x, y: k.b.y - 90 }, 260 / r, { s: 0.3, delay: (40 + i * 24) / r }); } },
    },
    hit: {
      slash: (k, q, t) => { k.fx('slash', k.b.x + k.dir * 100, k.b.y + 2, { s: 1.15 }); k.fx('hit', q.x, q.y - 8, { s: 0.8, delay: 40 }); k.toss(t, 50, 18, 0.4); k.shake(190, 0.011); },
      bash: (k, q, t) => { k.fx('ring', q.x, q.y - 6, { s: 0.6 }); k.fx('hit', q.x, q.y - 8, { s: 1.35 }); k.fx('dust', q.x, k.ground + 10, { s: 1.0, oy: 1, delay: 40 }); k.toss(t, 88, 30, 0.5); k.shake(260, 0.015); k.sfx('slam'); },
      headtoss: (k, q, t) => { k.fly('head', { x: k.b.x + k.dir * 120, y: k.b.y - 46 }, { x: q.x, y: q.y - 12 }, 210, { s: 0.95, hit: () => { k.fx('bite', q.x, q.y - 12, { s: 0.7 }); k.fx('hit', q.x, q.y - 12, { s: 0.9, delay: 60 }); k.toss(t, 30, 40, 0.46); k.shake(180, 0.011); k.fly('head', { x: q.x, y: q.y - 16 }, { x: k.b.x + k.dir * 92, y: k.b.y - 40 }, 420, { s: 0.95, arc: 90, delay: 130 }); } }); },
      moonwave: (k, q, t, ex) => { k.fx('up', k.b.x + k.dir * 104, k.b.y - 26, { s: 1.2 }); const P = [t, ...ex].filter(Boolean), y = P.length ? P.reduce((a, p) => a + p.c.y, 0) / P.length : q.y, x0 = k.b.x + k.dir * 110; for (let i = 0; i < 2; i++) k.fly('wave', { x: x0, y: y - 16 + i * 10 }, { x: x0 + k.dir * 560, y: y - 16 + i * 10 }, 520, { s: 1.05 - i * 0.25, delay: i * 90, fade: true }); P.forEach((p) => { const d = Math.min(420, Math.abs(p.c.x - x0) * 0.8); k.later(d + 1, () => { k.fx('hit', p.c.x, p.c.y - 8, { s: 0.85 }); k.toss(p, 46, 22, 0.46); }); }); k.shake(260, 0.009); },
      wraith: (k, q, t, ex) => { k.fx('soul', k.b.x, k.b.y - 96, { s: 1.25 }); k.fx('ring', k.b.x, k.ground + 6, { s: 1.35, oy: 0.685, depth: 98.5 }); for (let i = 0; i < 7; i++) { const a = i * 2 * Math.PI / 7 + 0.3; k.fx('ghost', k.b.x + Math.cos(a) * 126, k.ground + 12 + Math.sin(a) * 38, { s: 0.55, oy: 0.9, delay: 60 + i * 24, depth: 100 + k.b.y + Math.sin(a) * 38 }); } [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('ghost', p.c.x, p.c.y + 50, { s: 0.85, oy: 0.9, delay: 50 + i * 50, depth: p.c.depth + 0.5 }); k.toss(p, 40, 50, 0.5); }); k.shake(320, 0.016); k.sfx('slam'); },
    },
    cast: {
      lane: (k, T) => { const m = mid(T), x0 = k.b.x + k.dir * 110; k.fx('up', k.b.x + k.dir * 104, k.b.y - 26, { s: 1.25 }); for (let i = 0; i < 3; i++) k.fly('wave', { x: x0, y: m.y - 14 }, { x: x0 + k.dir * 620, y: m.y - 14 }, 520, { s: 1.35 - i * 0.2, delay: i * 120, fade: true }); T.forEach((t) => { const d = Math.min(420, Math.abs(t.x - x0) * 0.8); k.fx('hit', t.x, t.y - 8, { s: 1.0, delay: d + 1 }); k.fx('ghost', t.x, t.y + 50, { s: 0.8, oy: 0.9, delay: d + 40, depth: t.d - 0.5 }); }); k.shake(560, 0.011); },
      moon: (k, T) => { k.tint(0x080c26, 0.62, 1000); T.forEach((t, i) => { k.fx('moon', t.x, t.y - 96, { s: 1.2, delay: i * 90, dir: 1 }); k.fly('moon', { x: t.x, y: t.y - 96 }, { x: t.x, y: t.y + 4 }, 130, { s: 1.2, delay: 470 + i * 90, hit: () => { k.fx('hit', t.x, t.y - 6, { s: 1.5 }); k.fx('down', t.x - k.dir * 10, t.y - 14, { s: 0.95 }); k.fx('ring', t.x, t.y + 42, { s: 0.75, oy: 0.685, depth: t.d - 0.7 }); k.shake(340, 0.018); k.sfx('slam'); } }); }); },
      cross: (k, T) => { k.tint(0x0a0a24, 0.4, 700); T.forEach((t, i) => { k.fx('down', t.x - k.dir * 6, t.y - 14, { s: 1.0, delay: i * 40 }); k.fx('up', t.x - k.dir * 6, t.y - 14, { s: 1.05, delay: 210 + i * 40 }); k.fx('hit', t.x, t.y - 8, { s: 1.15, delay: 230 + i * 40 }); k.fx('ghost', t.x, t.y + 50, { s: 0.7, oy: 0.9, delay: 280 + i * 40, depth: t.d - 0.5 }); }); k.shake(140, 0.009); k.later(210, () => { k.shake(380, 0.017); k.sfx('slam'); }); },
    },
    raid: {
      raidMark: (k, T) => T.forEach((t) => k.fx('moon', t.x, t.y - 90, { s: 0.8, dir: 1 })),
      raidMarkHit: (k, T) => T.forEach((t) => { k.fx('down', t.x, t.y - 12, { s: 0.9 }); k.fx('hit', t.x, t.y - 8, { s: 1 }); }),
      raidSummon: (k) => { for (const s of [-1, 1]) { k.fx('ghost', k.b.x + s * 100, k.ground + 12, { s: 0.75, oy: 0.9, depth: 99 }); k.fx('dust', k.b.x + s * 100, k.ground + 14, { s: 0.8, oy: 1 }); } },
      raidCastDone: (k, T) => { T.forEach((t) => { k.fx('down', t.x - k.dir * 6, t.y - 14, { s: 1.1 }); k.fx('hit', t.x, t.y - 8, { s: 1.3 }); }); k.shake(320, 0.016); },
      raidPhase: (k) => { k.tint(0x141c54, 0.45, 900); k.fx('soul', k.b.x, k.b.y - 90, { s: 1.3 }); k.fx('ring', k.b.x, k.ground + 6, { s: 1.5, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('ghost', k.b.x + s * 74, k.ground + 12, { s: 0.55 + Math.abs(s) * 0.14, oy: 0.9, delay: Math.abs(s) * 90, depth: 99 }); k.shake(560, 0.012); },
    },
  },

  // ---------- 10스테이지 마계 문지기: 성문 밀기·모서리 찍기·방패 던지기(단일), 사슬 쓸기·쌍문 내려앉기(범위), 차원문과 쇠사슬. 뒤의 형제가 반 박자 늦게 한 번 더
  boss_gate: {
    wind: {
      ram: (k, r) => { k.dust(k.b.x - k.dir * 40, k.ground, 0.9, 330 / r, -1); k.dust(k.b.x - k.dir * 90, k.ground - 8, 0.7, 390 / r, -1); },
      fling: (k, r) => k.dust(k.b.x - k.dir * 30, k.ground, 0.6, 340 / r, -1),
    },
    hit: {
      ram: (k, q, t) => { k.fx('cone', k.b.x + k.dir * 118, k.b.y - 6, { s: 0.8 }); k.fx('hit', q.x, q.y - 6, { s: 1.2 }); k.fx('spark', q.x - k.dir * 14, q.y + 8, { s: 0.7, delay: 30 }); k.fx('dust', q.x, k.ground + 10, { s: 1.0, oy: 1, delay: 40 }); k.toss(t, 92, 24, 0.5); k.shake(260, 0.016); k.sfx('slam'); k.fx('hit', q.x + k.dir * 26, q.y - 16, { s: 0.75, delay: 130 }); },
      edge: (k, q, t) => { k.fx('edge', k.b.x + k.dir * 96, k.b.y - 34, { s: 0.95 }); k.fx('spark', q.x, q.y + 22, { s: 1.15, delay: 30 }); k.fx('quake', q.x, k.ground + 6, { s: 0.5, oy: 0.685, depth: 98.5 }); k.fx('hit', q.x, q.y - 8, { s: 0.85, delay: 130 }); k.toss(t, 18, 40, 0.46); k.shake(230, 0.015); k.sfx('slam'); },
      fling: (k, q, t) => { const a = { x: k.b.x + k.dir * 110, y: k.b.y - 26 }; k.fly('shield', a, { x: q.x, y: q.y - 10 }, 230, { s: 0.78, hit: () => { k.fx('spark', q.x, q.y - 10, { s: 1.0 }); k.fx('hit', q.x, q.y - 10, { s: 0.9 }); k.toss(t, 40, 34, 0.46); k.shake(200, 0.013); k.sfx('slam'); k.fly('shield', { x: q.x, y: q.y - 14 }, { x: k.b.x + k.dir * 96, y: k.b.y - 10 }, 380, { s: 0.78, arc: 100, delay: 20 }); } }); },
      sweepchain: (k, q, t, ex) => { k.fx('sweep', k.b.x + k.dir * 70, k.b.y + 6, { s: 0.88, ox: 10 / 270, oy: 0.48 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('hit', p.c.x, p.c.y - 6, { s: 0.85, delay: 40 + i * 50 }); k.fx('spark', p.c.x, p.c.y + 6, { s: 0.6, delay: 60 + i * 50 }); k.later(40 + i * 50, () => k.toss(p, 58, 26, 0.48)); }); k.shake(260, 0.012); },
      wallslam: (k, q, t, ex) => { const x = k.b.x + k.dir * 84; k.fx('quake', x, k.ground + 6, { s: 1.05, oy: 0.685, depth: 98.5 }); k.fx('dust', x - 50, k.ground + 12, { s: 1.1, oy: 1 }); k.fx('dust', x + 50, k.ground + 12, { s: 1.1, oy: 1, dir: -k.dir }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('hit', p.c.x, p.c.y - 4, { s: 0.85, delay: i * 40 }); k.toss(p, 34, 60, 0.54); }); k.shake(360, 0.020); k.sfx('slam'); k.later(120, () => { k.fx('quake', x - k.dir * 80, k.ground - 10, { s: 0.7, oy: 0.685, depth: 98.4 }); k.shake(220, 0.012); }); },
    },
    cast: {
      lane: (k, T) => { const m = mid(T), a = { x: k.b.x + k.dir * 110, y: k.b.y - 26 }, x1 = a.x + k.dir * 560; k.fly('shield', a, { x: x1, y: m.y - 6 }, 420, { s: 1.15 }); k.fly('shield', { x: x1, y: m.y - 6 }, { x: k.b.x + k.dir * 96, y: k.b.y - 10 }, 420, { s: 1.0, delay: 470, arc: 60 }); T.forEach((t) => { const d = 420 * Math.sqrt(Math.min(1, Math.abs(t.x - a.x) / 560)); k.fx('spark', t.x, t.y - 8, { s: 1.0, delay: d + 1 }); k.fx('hit', t.x, t.y - 8, { s: 1.1, delay: d + 30 }); k.fx('dust', t.x, t.y + 52, { s: 0.8, oy: 1, delay: d + 40 }); }); k.shake(520, 0.012); },
      gate: (k, T) => { k.tint(0x1c0836, 0.42, 900); T.forEach((t, i) => { k.fx('portal', t.x, t.y - 4, { s: 0.62, delay: i * 90, depth: t.d - 0.6 }); k.fx('rift', t.x, t.y + 52, { s: 0.9, oy: 0.92, delay: 260 + i * 90, depth: t.d + 0.5 }); k.fx('boom', t.x, t.y - 6, { s: 0.7, delay: 300 + i * 90 }); }); k.later(280, () => { k.shake(420, 0.016); k.sfx('slam'); }); },
      chain: (k, T) => { k.tint(0x1c0836, 0.36, 800); T.forEach((t, i) => { for (const s of [-1, 1]) { const x = t.x + s * 196, y = t.y - 122 + (s > 0 ? 14 : 0); k.fx('portal', x, y, { s: 0.34, depth: 1290 }); k.fx('shot', x, y, { s: 0.72, ox: 6 / 210, dir: -s, angle: 31, delay: 170 + i * 60, depth: 1296 }); } k.fx('hit', t.x, t.y - 8, { s: 1.0, delay: 300 + i * 60 }); k.fx('spark', t.x, t.y - 8, { s: 0.8, delay: 330 + i * 60 }); }); k.later(300, () => { k.shake(360, 0.013); k.sfx('slam'); }); },
    },
    raid: {
      raidShield: (k) => { for (const s of [-1, 1]) k.fx('portal', k.b.x + s * 120, k.b.y - 10, { s: 0.5, depth: k.b.depth - 0.5 }); k.fx('quake', k.b.x, k.ground + 6, { s: 1.0, oy: 0.685, depth: 98.5 }); },
      raidZone: (k, T) => { const P = T.length ? T : k.party().map((v) => ({ x: v.c.x, y: v.c.y, d: v.c.depth })), m = mid(P); k.fx('portal', m.x, m.y - 40, { s: 0.8, depth: 98.8, pace: 1.6 }); k.shake(300, 0.010); },
      raidCastDone: (k, T) => { T.forEach((t) => { k.fx('portal', t.x, t.y - 6, { s: 0.7, depth: t.d + 0.5 }); k.fx('boom', t.x, t.y - 6, { s: 0.8, delay: 320 }); }); k.shake(360, 0.015); },
      raidShieldBreak: (k) => { k.fx('spark', k.b.x + k.dir * 60, k.b.y, { s: 1.6 }); k.fx('hit', k.b.x + k.dir * 60, k.b.y, { s: 1.3, delay: 60 }); },
      raidPhase: (k) => { k.tint(0x3a1064, 0.45, 900); k.fx('quake', k.b.x, k.ground + 6, { s: 1.35, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('rift', k.b.x + s * 78, k.ground + 12, { s: 0.55 + Math.abs(s) * 0.12, oy: 0.92, delay: Math.abs(s) * 90, depth: 99 }); k.shake(560, 0.012); },
    },
  },

  // ---------- 11스테이지 땅굴 대왕: 할퀴기·물어뜯기·바위 던지기(단일), 땅울림·땅굴 돌진(범위), 발밑에서 솟는 발톱과 뒤집히는 지층
  boss_mole: {
    wind: {
      boulder: (k, r) => { k.fx('dirt', k.b.x - k.dir * 30, k.ground + 8, { s: 0.45, oy: 0.95, delay: 260 / r, depth: 99 }); k.dust(k.b.x - k.dir * 30, k.ground, 0.7, 300 / r, -1); },
      dive: (k, r) => { k.fx('dirt', k.b.x + k.dir * 20, k.ground + 12, { s: 0.8, oy: 0.95, delay: 260 / r, depth: 1290 }); for (let i = 0; i < 4; i++) k.fx('dust', k.b.x + k.dir * (24 + i * 18), k.ground + 14, { s: 0.6, oy: 1, delay: (380 + i * 70) / r, depth: 1290 }); k.later(280 / r, () => k.shake(420, 0.006)); },
      pound: (k, r) => k.dust(k.b.x, k.ground, 0.6, 330 / r),
    },
    hit: {
      maul: (k, q, t) => { k.fx('rake', k.b.x + k.dir * 92, k.b.y - 22, { s: 1.0 }); k.fx('hit', q.x, q.y - 8, { s: 0.9, delay: 30 }); k.toss(t, 46, 22, 0.42); k.shake(210, 0.013); },
      gnash: (k, q, t) => { k.fx('bite', q.x, q.y - 12, { s: 0.92 }); k.fx('hit', q.x, q.y - 12, { s: 0.7, delay: 110 }); k.toss(t, -14, 34, 0.5); k.shake(230, 0.014); k.later(170, () => k.fx('dust', q.x, k.ground + 10, { s: 0.6, oy: 1 })); },
      boulder: (k, q, t) => k.fly('rock', { x: k.b.x + k.dir * 60, y: k.b.y - 70 }, { x: q.x, y: q.y - 4 }, 330, { s: 1.15, arc: 90, hit: () => { k.fx('hit', q.x, q.y - 6, { s: 1.0 }); k.fx('dirt', q.x, q.y + 50, { s: 0.7, oy: 0.95 }); k.fx('dust', q.x, k.ground + 10, { s: 1.0, oy: 1, delay: 50 }); k.toss(t, 30, 44, 0.48); k.shake(230, 0.015); k.sfx('slam'); } }),
      pound: (k, q, t, ex) => { const x = k.b.x + k.dir * 74; k.fx('quake', x, k.ground + 6, { s: 1.15, oy: 0.685, depth: 98.5 }); k.fx('dust', x - 46, k.ground + 12, { s: 1.0, oy: 1 }); k.fx('dust', x + 46, k.ground + 12, { s: 1.0, oy: 1, dir: -k.dir }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('spike', p.c.x, p.c.y + 50, { s: 0.75, oy: 0.9, delay: 50 + i * 50, depth: p.c.depth - 0.5 }); k.later(50 + i * 50, () => k.toss(p, 14, 64, 0.52)); }); k.shake(360, 0.019); k.sfx('slam'); },
      dive: (k, q, t, ex) => { k.fx('dirt', k.b.x + k.dir * 66, k.ground + 12, { s: 1.15, oy: 0.95, depth: 1290 }); k.fx('quake', k.b.x + k.dir * 66, k.ground + 8, { s: 0.85, oy: 0.685, depth: 98.5 }); [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('hit', p.c.x, p.c.y - 6, { s: 0.9, delay: i * 45 }); k.fx('dirt', p.c.x, p.c.y + 52, { s: 0.55, oy: 0.95, delay: 30 + i * 60 }); k.later(1 + i * 45, () => k.toss(p, 40, 74, 0.56)); }); k.shake(340, 0.018); k.sfx('slam'); },
    },
    cast: {
      lane: (k, T) => { const m = mid(T); for (let i = 0; i < 7; i++) k.fx(i % 2 ? 'dirt' : 'spike', k.b.x + k.dir * (70 + i * 62), k.b.y + (m.y - k.b.y) * Math.min(1, i / 3) + 50, { s: 0.55 + (i % 3) * 0.1, oy: i % 2 ? 0.95 : 0.9, delay: i * 48, depth: 99 + m.y, dir: i % 2 ? 1 : -1 }); T.forEach((t, i) => { k.fx('spike', t.x, t.y + 50, { s: 0.95, oy: 0.9, delay: 120 + i * 70, depth: t.d - 0.5 }); k.fx('hit', t.x, t.y - 6, { s: 0.8, delay: 170 + i * 70 }); }); k.shake(520, 0.014); },
      pit: (k, T) => { k.tint(0x1a0e08, 0.35, 900); T.forEach((t, i) => { const d = i * 90; k.fx('pit', t.x, t.y + 58, { s: 0.95, oy: 146 / 170, delay: d, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 8, { s: 0.9, delay: d + 330 }); k.later(d + 270, () => { k.shake(260, 0.017); k.sfx('slam'); }); }); },
      strata: (k, T) => { const m = mid(T); for (let i = 0; i < 4; i++) k.fx('strata', m.x + k.dir * (i * 78 - 130), m.y + 62 + (i % 2) * 14, { s: 0.62 + (i % 2) * 0.12, oy: 0.9, delay: i * 70, depth: 99 + m.y + (i % 2 ? 40 : -40), dir: i % 2 ? 1 : -1 }); T.forEach((t, i) => { k.fx('strata', t.x, t.y + 54, { s: 0.95, oy: 0.9, delay: 90 + i * 70, depth: t.d - 0.5 }); k.fx('dust', t.x, t.y + 58, { s: 0.9, oy: 1, delay: 120 + i * 70 }); k.fx('hit', t.x, t.y - 6, { s: 0.75, delay: 170 + i * 70 }); }); k.shake(620, 0.017); k.sfx('slam'); },
    },
    raid: {
      raidHide: (k) => { k.fx('dirt', k.b.x, k.ground + 12, { s: 1.0, oy: 0.95, depth: 1290 }); k.fx('dust', k.b.x, k.ground + 14, { s: 1.3, oy: 1, delay: 120 }); k.shake(400, 0.010); },
      raidHideEnd: (k) => { k.fx('dirt', k.b.x, k.ground + 12, { s: 1.2, oy: 0.95, depth: 1290 }); k.fx('quake', k.b.x, k.ground + 6, { s: 1.1, oy: 0.685, depth: 98.5 }); k.shake(360, 0.016); },
      raidMark: (k, T) => T.forEach((t) => k.fx('dust', t.x, t.y + 54, { s: 0.6, oy: 1, depth: t.d - 0.5 })),
      raidMarkHit: (k, T) => { T.forEach((t) => { k.fx('pit', t.x, t.y + 58, { s: 0.9, oy: 146 / 170, depth: t.d + 0.5 }); k.fx('hit', t.x, t.y - 8, { s: 0.9, delay: 330 }); }); k.shake(300, 0.014); },
      raidRocks: (k) => { const P = k.party().map((v) => v.c); for (let i = 0; i < 6; i++) { const c = P[i % Math.max(1, P.length)], x = (c?.x ?? 480) + ((i * 67) % 120) - 60, y = (c?.y ?? 480) + 30; k.fly('rock', { x: x + 40, y: -90 }, { x, y }, 340, { s: 0.7 + (i % 3) * 0.12, delay: i * 110, hit: () => { k.fx('dust', x, y + 14, { s: 0.7, oy: 1 }); k.shake(110, 0.008); } }); } },
      raidPhase: (k) => { k.tint(0x3a2412, 0.45, 900); k.fx('quake', k.b.x, k.ground + 6, { s: 1.4, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('strata', k.b.x + s * 84, k.ground + 14, { s: 0.45 + Math.abs(s) * 0.1, oy: 0.9, delay: Math.abs(s) * 90, depth: 99, dir: s > 0 ? 1 : -1 }); k.shake(620, 0.014); },
    },
  },

  // ---------- 12스테이지 굶주린 왕: 낫으로 걸어 당기기·내려찍기·혼 던지기(단일), 왕좌 휩쓸기·굶주림의 파문(범위), 허공의 왕 이빨과 떨어지는 왕관
  overlord: {
    wind: {
      reap: (k, r) => k.dust(k.b.x - k.dir * 40, k.ground, 0.6, 320 / r, -1),
      chop: (k, r) => { k.dust(k.b.x, k.ground, 0.8, 250 / r); k.fx('ghost', k.b.x - k.dir * 40, k.ground + 10, { s: 0.45, oy: 0.9, delay: 120 / r, depth: 99 }); },
      sweep: (k, r) => { k.dust(k.b.x - k.dir * 60, k.ground, 0.9, 300 / r, -1); k.dust(k.b.x - k.dir * 20, k.ground, 0.7, 340 / r, -1); },
      devour: (k, r) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.fly('hit', { x: k.b.x + k.dir * 40 + Math.cos(a) * 130, y: k.b.y - 100 + Math.sin(a) * 80 }, { x: k.b.x + k.dir * 24, y: k.b.y - 96 }, 240 / r, { s: 0.28, delay: (40 + i * 26) / r }); } },
      stomp: (k, r) => k.dust(k.b.x - k.dir * 20, k.ground, 0.7, 330 / r),
    },
    hit: {
      reap: (k, q, t) => { k.fx('slash', k.b.x + k.dir * 104, k.b.y - 6, { s: 1.1 }); k.fx('hit', q.x, q.y - 8, { s: 0.85, delay: 40 }); k.toss(t, -34, 26, 0.5); k.later(150, () => { k.fx('spark', q.x - k.dir * 20, q.y - 4, { s: 0.6 }); k.fx('dust', q.x - k.dir * 20, k.ground + 10, { s: 0.7, oy: 1, dir: -k.dir }); }); k.shake(200, 0.012); },
      chop: (k, q, t) => { k.fx('down', k.b.x + k.dir * 96, k.b.y - 26, { s: 1.15 }); k.fx('hit', q.x, q.y - 4, { s: 1.2, delay: 20 }); k.fx('ring', q.x, k.ground + 6, { s: 0.62, oy: 0.685, depth: 98.5 }); k.fx('claw', q.x, q.y + 50, { s: 0.6, oy: 0.9, delay: 60, depth: 99 }); k.fx('dust', q.x, k.ground + 12, { s: 1.0, oy: 1, delay: 40 }); k.toss(t, 14, 46, 0.5); k.shake(280, 0.018); k.sfx('slam'); },
      devour: (k, q, t) => { const a = { x: k.b.x + k.dir * 110, y: k.b.y - 48 }; k.fly('soul', a, { x: q.x, y: q.y - 12 }, 230, { s: 0.92, hit: () => { k.fx('bite', q.x, q.y - 12, { s: 0.85 }); k.fx('hit', q.x, q.y - 12, { s: 0.8, delay: 110 }); k.toss(t, 22, 34, 0.46); k.shake(190, 0.012); k.fly('soul', { x: q.x, y: q.y - 18 }, { x: k.b.x + k.dir * 60, y: k.b.y - 60 }, 400, { s: 0.62, arc: 110, delay: 170 }); } }); },
      sweep: (k, q, t, ex) => { k.fx('wide', k.b.x + k.dir * 96, k.b.y + 26, { s: 0.92 }); const P = [t, ...ex].filter(Boolean), y = P.length ? P.reduce((a, p) => a + p.c.y, 0) / P.length : q.y, x0 = k.b.x + k.dir * 130; k.fly('wave', { x: x0, y: y - 8 }, { x: x0 + k.dir * 540, y: y - 8 }, 500, { s: 1.0, delay: 60, fade: true }); P.forEach((p) => { const d = 60 + Math.min(400, Math.abs(p.c.x - x0) * 0.75); k.later(d, () => { k.fx('hit', p.c.x, p.c.y - 8, { s: 0.85 }); k.toss(p, 52, 26, 0.48); }); }); k.fx('dust', k.b.x + k.dir * 90, k.ground + 12, { s: 1.0, oy: 1 }); k.shake(280, 0.012); },
      stomp: (k, q, t, ex) => { k.fx('ring', k.b.x, k.ground + 6, { s: 1.35, oy: 0.685, depth: 98.5 }); k.fx('ring', k.b.x, k.ground + 6, { s: 0.8, oy: 0.685, depth: 98.6, delay: 120 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; k.fx('ghost', k.b.x + Math.cos(a) * 140, k.ground + 10 + Math.sin(a) * 42, { s: 0.5, oy: 0.9, delay: 50 + i * 22, depth: 100 + k.b.y + Math.sin(a) * 42 }); } [t, ...ex].filter(Boolean).forEach((p, i) => { k.fx('claw', p.c.x, p.c.y + 50, { s: 0.75, oy: 0.9, delay: 60 + i * 50, depth: p.c.depth + 0.5 }); k.later(60 + i * 50, () => k.toss(p, 26, 58, 0.52)); }); k.shake(360, 0.018); k.sfx('slam'); },
    },
    cast: {
      lane: (k, T) => { const m = mid(T), x0 = k.b.x + k.dir * 120; k.fx('wide', k.b.x + k.dir * 96, k.b.y + 20, { s: 1.0 }); for (let i = 0; i < 3; i++) k.fly('wave', { x: x0, y: m.y - 10 }, { x: x0 + k.dir * 620, y: m.y - 10 }, 520, { s: 1.3 - i * 0.2, delay: i * 120, fade: true }); T.forEach((t) => { const d = Math.min(420, Math.abs(t.x - x0) * 0.8); k.fx('hit', t.x, t.y - 8, { s: 1.0, delay: d + 1 }); k.fx('ghost', t.x, t.y + 50, { s: 0.8, oy: 0.9, delay: d + 40, depth: t.d - 0.5 }); }); k.shake(560, 0.012); },
      fang: (k, T) => { k.tint(0x1a0830, 0.5, 1000); T.forEach((t, i) => { const d = i * 100; k.fx('jaws', t.x, t.y - 14, { s: 1.12, delay: d }); k.fx('boom', t.x, t.y - 10, { s: 0.9, delay: d + 190 }); k.later(d + 170, () => { k.shake(340, 0.019); k.sfx('slam'); }); k.fx('jaws', t.x, t.y - 14, { s: 0.9, delay: d + 380, dir: -k.dir }); k.fx('hit', t.x, t.y - 10, { s: 1.1, delay: d + 520 }); k.fly('soul', { x: t.x, y: t.y - 30 }, { x: k.b.x, y: k.b.y - 60 }, 460, { s: 0.55, arc: 90, delay: d + 560 }); }); },
      crown: (k, T) => { k.tint(0x1a0830, 0.42, 1000); T.forEach((t, i) => { const d = i * 110; k.fly('crown', { x: t.x + k.dir * 90, y: -120 }, { x: t.x, y: t.y - 6 }, 330, { s: 1.35, delay: d + 1, hit: () => { k.fx('boom', t.x, t.y - 10, { s: 1.0 }); k.fx('spark', t.x, t.y - 10, { s: 1.2 }); k.fx('ring', t.x, t.y + 42, { s: 0.75, oy: 0.685, depth: t.d - 0.7 }); k.fx('claw', t.x, t.y + 50, { s: 0.7, oy: 0.9, delay: 70, depth: t.d - 0.5 }); k.shake(260, 0.017); k.sfx('slam'); } }); }); },
    },
    raid: {
      raidSummon: (k) => { for (const s of [-2, -1, 1, 2]) k.fx('ghost', k.b.x + s * 78, k.ground + 12, { s: 0.7, oy: 0.9, delay: Math.abs(s) * 80, depth: 99 }); k.fx('ring', k.b.x, k.ground + 6, { s: 1.2, oy: 0.685, depth: 98.5 }); },
      raidShield: (k) => { k.fx('ring', k.b.x, k.ground + 6, { s: 1.2, oy: 0.685, depth: 98.5 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.fx('ghost', k.b.x + Math.cos(a) * 110, k.ground + 10 + Math.sin(a) * 32, { s: 0.55, oy: 0.9, delay: i * 40, depth: 100 + k.b.y + Math.sin(a) * 32 }); } },
      raidShieldBreak: (k) => { k.fx('spark', k.b.x + k.dir * 50, k.b.y - 20, { s: 1.6 }); k.fx('boom', k.b.x, k.b.y - 30, { s: 1.0, delay: 60 }); },
      raidMark: (k, T) => T.forEach((t) => k.fx('jaws', t.x, t.y - 14, { s: 0.8 })),
      raidMarkHit: (k, T) => { T.forEach((t) => { k.fx('jaws', t.x, t.y - 14, { s: 1.2 }); k.fx('hit', t.x, t.y - 8, { s: 1.1, delay: 190 }); }); k.shake(300, 0.015); },
      raidCastDone: (k, T) => { k.fly('soul', { x: k.b.x + k.dir * 160, y: k.b.y - 20 }, { x: k.b.x, y: k.b.y - 50 }, 300, { s: 0.7 }); T.forEach((t) => { k.fx('jaws', t.x, t.y - 14, { s: 1.0 }); k.fx('boom', t.x, t.y - 8, { s: 0.8, delay: 190 }); }); k.shake(340, 0.015); },
      raidPhase: (k) => { k.tint(0x3a1064, 0.45, 900); k.fx('boom', k.b.x, k.b.y - 60, { s: 1.4 }); k.fx('ring', k.b.x, k.ground + 6, { s: 1.5, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('claw', k.b.x + s * 80, k.ground + 12, { s: 0.5 + Math.abs(s) * 0.12, oy: 0.9, delay: Math.abs(s) * 90, depth: 99, dir: s > 0 ? 1 : -1 }); k.shake(580, 0.013); },
    },
  },

  // ---------- 13스테이지 파괴의 왕: 할퀴고 들이받고 움켜쥐는 단일, 내려찍기와 흑요석 가시 범위, 공간을 찢고 검은 해를 터뜨림
  destroyer: {
    wind: {
      claw: (k, r) => k.dust(k.b.x - k.dir * 30, k.ground, 0.7, 320 / r, -1),
      smash: (k, r) => { k.dust(k.b.x, k.ground, 0.8, 250 / r); for (const s of [-1, 1]) k.fx('geyser', k.b.x + s * 84, k.ground + 10, { s: 0.42, oy: 0.9, delay: 130 / r, depth: 99, dir: s }); },
      grab: (k, r) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.fly('hit', { x: k.b.x + k.dir * 10 + Math.cos(a) * 130, y: k.b.y - 60 + Math.sin(a) * 90 }, { x: k.b.x + k.dir * 6, y: k.b.y - 56 }, 230 / r, { s: 0.28, delay: (30 + i * 22) / r }); } },
      spikes: (k, r) => k.dust(k.b.x - k.dir * 30, k.ground, 0.8, 280 / r, -1),
      ram: (k, r) => { for (let i = 0; i < 3; i++) k.dust(k.b.x - k.dir * (50 + i * 34), k.ground, 0.9 - i * 0.12, (200 + i * 60) / r, -1); },
      howl: (k, r) => { k.tint(0x120408, 0.6, 2100 / r); k.fx('sun', k.b.x, k.b.y - 240, { s: 2.2, delay: 400 / r, pace: 600 / r / 540, depth: 99 });      // 검은 해가 뿔 뒤로 떠오름(얼굴을 가리지 않게)
        for (let i = 0; i < 6; i++) k.fx('geyser', k.b.x + (i - 2.5) * 52, k.ground + 8 + (i % 2) * 14, { s: 0.42, oy: 0.9, delay: (420 + i * 70) / r, depth: 99 }); },
    },
    hit: {
      claw: (k, q, t) => { k.fx('rake', k.b.x + k.dir * 112, k.b.y - 12, { s: 1.15 }); k.fx('hit', q.x, q.y - 8, { s: 0.9, delay: 40 }); k.later(70, () => k.fx('fissure', q.x, k.ground + 8, { s: 0.55, depth: 98.4 })); k.fx('dust', q.x + k.dir * 20, k.ground + 12, { s: 0.7, oy: 1, delay: 60 }); k.toss(t, 34, 26, 0.46); k.shake(200, 0.012); },
      smash: (k, q, t, ex) => { const x = k.b.x + k.dir * 96; k.fx('down', k.b.x + k.dir * 74, k.b.y - 34, { s: 1.15 }); k.fx('quake', x, k.ground + 6, { s: 1.35, oy: 0.685, depth: 98.5 }); k.fx('boom', x, k.ground - 34, { s: 0.85, delay: 30 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.fx('geyser', x + Math.cos(a) * 150, k.ground + 10 + Math.sin(a) * 46, { s: 0.5, oy: 0.9, delay: 60 + i * 24, depth: 100 + k.b.y + Math.sin(a) * 46, dir: i % 2 ? 1 : -1 }); } [t, ...ex].filter(Boolean).forEach((p, i) => k.later(40 + i * 45, () => { k.fx('hit', p.c.x, p.c.y - 6, { s: 0.85 }); k.toss(p, 20, 62, 0.54); })); k.shake(400, 0.021); k.sfx('slam'); },
      grab: (k, q, t) => { k.fx('crush', q.x, q.y - 26, { s: 0.7 }); k.toss(t, -26, 74, 0.72); k.later(150, () => k.fx('crush', q.x - k.dir * 14, q.y - 52, { s: 0.85 })); k.later(300, () => { const p = t?.c?.scene ? t.c : q; k.fx('boom', p.x, p.y - 34, { s: 0.75 }); k.fx('hit', p.x, p.y - 30, { s: 1.1 }); for (let i = 0; i < 4; i++) k.fly('shard', { x: p.x, y: p.y - 30 }, { x: p.x + (i - 1.5) * 70, y: k.ground + 16 }, 360, { s: 0.4, arc: 60, fade: true }); k.shake(260, 0.016); k.sfx('slam'); }); k.shake(120, 0.007); },
      spikes: (k, q, t, ex) => { const P = [t, ...ex].filter(Boolean), y = P.length ? P.reduce((a, p) => a + p.c.y, 0) / P.length : q.y, x0 = k.b.x + k.dir * 92; k.fx('quake', x0, k.ground + 6, { s: 0.8, oy: 0.685, depth: 98.5 }); k.fx('hit', x0, k.ground - 10, { s: 1.0 }); for (let i = 0; i < 7; i++) { const u = i / 6, yy = k.ground + (y + 50 - k.ground) * Math.min(1, u * 2); k.fx('spike', x0 + k.dir * (34 + i * 72), yy + (i % 2 ? 12 : -10), { s: 0.42 + 0.2 * Math.sin(u * 2.6), oy: 0.9, delay: 30 + i * 48, depth: 60 + yy, dir: i % 2 ? 1 : -1 }); } P.forEach((p) => k.later(60 + Math.min(330, Math.abs(p.c.x - x0) * 0.66), () => { if (!p.c.scene) return; k.fx('spike', p.c.x, p.c.y + 56, { s: 0.66, oy: 0.9, depth: p.c.depth + 0.5 }); k.fx('hit', p.c.x, p.c.y - 6, { s: 0.8, delay: 40 }); k.toss(p, 24, 66, 0.54); })); k.shake(360, 0.014); k.sfx('slam'); },
      ram: (k, q, t) => { k.fx('ram', k.b.x + k.dir * 128, k.b.y - 34, { s: 1.25 }); k.fx('hit', q.x, q.y - 10, { s: 1.25, delay: 20 }); k.fx('boom', q.x, q.y - 10, { s: 0.6, delay: 50 }); for (let i = 0; i < 4; i++) k.fx('dust', k.b.x - k.dir * (10 + i * 46), k.ground + 12, { s: 1.0 - i * 0.14, oy: 1, delay: i * 26, dir: -k.dir }); k.toss(t, 92, 40, 0.56); k.shake(300, 0.018); k.sfx('slam'); },
    },
    cast: {
      lane: (k, T) => { const m = mid(T), x0 = k.b.x + k.dir * 96; k.fx('quake', x0, k.ground + 6, { s: 1.2, oy: 0.685, depth: 98.5 }); k.fx('boom', x0, k.ground - 34, { s: 0.9 }); for (let i = 0; i < 4; i++) { const x = x0 + k.dir * (120 + i * 150); k.fx('fissure', x, m.y + 48, { s: 0.95, delay: i * 80, depth: 98.4 }); k.fx('geyser', x, m.y + 56, { s: 0.85, oy: 0.9, delay: 60 + i * 80, depth: m.y + 99 }); } T.forEach((t) => { const d = Math.min(420, Math.abs(t.x - x0) * 0.6); k.fx('hit', t.x, t.y - 8, { s: 1.0, delay: d + 1 }); k.later(d, () => k.toss(t.v, 26, 64, 0.54)); }); k.shake(560, 0.017); k.sfx('slam'); },
      rift: (k, T) => { k.tint(0x14041e, 0.55, 1100); k.fx('hit', k.b.x + k.dir * 60, k.b.y - 40, { s: 1.5 }); T.forEach((t, i) => { const d = i * 110; k.fx('tear', t.x, t.y - 26, { s: 1.0, delay: d + 1, depth: 1292, dir: i % 2 ? -1 : 1 }); k.fx('hit', t.x, t.y - 14, { s: 1.15, delay: d + 90 }); k.later(d + 60, () => { k.toss(t.v, 0, 58, 0.6); k.shake(260, 0.017); k.sfx('slam'); }); for (let j = 0; j < 4; j++) k.fly('shard', { x: t.x, y: t.y - 20 }, { x: t.x + (j - 1.5) * 90, y: t.y + 50 }, 420, { s: 0.42, arc: 70, delay: d + 120 + j * 20, fade: true }); k.fx('boom', t.x, t.y - 16, { s: 0.7, delay: d + 430 }); }); },
      nova: (k, T) => { const x = k.b.x + k.dir * 96; k.fx('flare', k.b.x, k.b.y - 236, { s: 1.9, depth: 1284 }); k.fx('quake', x, k.ground + 6, { s: 1.7, oy: 0.685, depth: 98.5 }); k.fx('quake', x, k.ground + 6, { s: 1.0, oy: 0.685, depth: 98.6, delay: 110 }); k.fx('boom', x, k.ground - 40, { s: 1.2 }); T.forEach((t, i) => { const d = 90 + i * 70, x1 = t.x, y1 = t.y + 50, a = Math.atan2(y1 - k.ground, (x1 - x) * k.dir) * 180 / Math.PI, L = Math.hypot(x1 - x, y1 - k.ground); for (let j = 0; j < 2; j++) k.fx('fissure', x + (x1 - x) * (j + 0.5) / 2, k.ground + (y1 - k.ground) * (j + 0.5) / 2, { s: Math.max(0.3, L / 2 / 262), angle: a, delay: 20 + j * 50, depth: 97.8 }); k.later(d, () => { k.fx('geyser', x1, y1 + 8, { s: 0.95, oy: 0.9, depth: t.d + 0.5 }); k.fx('boom', x1, t.y - 16, { s: 0.85, delay: 60 }); k.fx('hit', x1, t.y - 8, { s: 1.1 }); k.toss(t.v, 10, 84, 0.66); k.shake(220, 0.018); k.sfx('slam'); }); }); k.shake(760, 0.02); },
    },
    raid: {
      raidSummon: (k) => { for (const s of [-2, -1, 1, 2]) k.fx('spike', k.b.x + s * 84, k.ground + 14, { s: 0.55, oy: 0.9, delay: Math.abs(s) * 80, depth: 99, dir: s > 0 ? 1 : -1 }); k.fx('quake', k.b.x, k.ground + 6, { s: 1.2, oy: 0.685, depth: 98.5 }); },
      raidShield: (k) => { k.fx('quake', k.b.x, k.ground + 6, { s: 1.1, oy: 0.685, depth: 98.5 }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.fx('spike', k.b.x + Math.cos(a) * 120, k.ground + 12 + Math.sin(a) * 34, { s: 0.42, oy: 0.9, delay: i * 40, depth: 100 + k.b.y + Math.sin(a) * 34 }); } },
      raidShieldBreak: (k) => { k.fx('boom', k.b.x, k.b.y - 30, { s: 1.1 }); for (let i = 0; i < 8; i++) k.fly('shard', { x: k.b.x, y: k.b.y - 30 }, { x: k.b.x + (i - 3.5) * 64, y: k.ground + 20 }, 460, { s: 0.6, arc: 110, delay: i * 14, fade: true }); },
      raidMark: (k, T) => T.forEach((t) => k.fx('fissure', t.x, t.y + 48, { s: 0.7, depth: 98.4 })),
      raidMarkHit: (k, T) => { T.forEach((t) => { k.fx('quake', t.x, t.y + 46, { s: 0.75, oy: 0.685, depth: 98.5 }); k.fx('boom', t.x, t.y - 10, { s: 0.95 }); k.fx('hit', t.x, t.y - 8, { s: 1.1, delay: 60 }); }); k.shake(340, 0.018); k.sfx('slam'); },
      raidCastDone: (k, T) => { T.forEach((t) => { k.fx('crush', t.x, t.y - 14, { s: 1.0 }); k.fx('boom', t.x, t.y - 8, { s: 0.8, delay: 120 }); }); k.fx('geyser', k.b.x, k.ground + 10, { s: 1.0, oy: 0.9, delay: 160 }); k.shake(340, 0.015); },
      raidPhase: (k) => { k.fx('quake', k.b.x, k.ground + 6, { s: 1.6, oy: 0.685, depth: 98.5 }); for (const s of [-2, -1, 1, 2]) k.fx('geyser', k.b.x + s * 90, k.ground + 14, { s: 0.6 + Math.abs(s) * 0.12, oy: 0.9, delay: Math.abs(s) * 90, depth: 99, dir: s > 0 ? 1 : -1 }); k.shake(620, 0.015); },
    },
  },
};
export { mid };
