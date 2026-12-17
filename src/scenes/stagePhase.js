// 보스 단계에 맞춰 바뀌는 전장과 보스 겉모습(2026-12-18 선생님 "화산 폭발부터").
// 7스테이지(불의 산 기슭): 평소 → 분노(화산재 구름·용암 한 줄기·불티) → 각성(불기둥·용암 세 줄기·용암탄·재).
// 용암 바위 거인: 분노·각성 때 몸 색·테두리·갈라진 틈의 빛·발밑 고리·불꽃 기운·크기.
// 그림을 새로 그리거나 잘라 붙이지 않음: 있는 그림 위에 색·빛·알갱이만 얹음(작업 안내 CLAUDE.md).
// 단계는 규칙이 이미 가진 값을 읽기만 함(src/logic/bossPhase.js), 숫자는 battlefield.json stagePhase.
// 화면 효과가 잘못돼도 전투는 멈추지 않게: 오류가 나면 이 효과만 스스로 꺼짐.
import { bossPhase, fieldPhase, phaseMix, phaseStep, fieldLook, bossLook, mixColor, mulColor, colorOf, riverPath, walkPath } from '../logic/bossPhase.js';

const W = 1280, H = 720;
const LAVA = [0xffe6a8, 0xffbe4e, 0xff8a24, 0xf24c10, 0x7a1608];   // 뜨거운 쪽 → 식은 쪽
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const pair = (v, a, b) => (Array.isArray(v) && v.length >= 2 ? [Number(v[0]) || 0, Number(v[1]) || 0] : [a, b]);

/** 4px 네모 알갱이(도트 느낌) 그림을 한 번 만들어 둠 */
function dotTex(sc) {
  if (!sc.textures.exists('sp-dot')) {
    const g = sc.make.graphics({ add: false });
    g.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4); g.generateTexture('sp-dot', 4, 4); g.destroy();
  }
  return 'sp-dot';
}

/** 화산재 구름 그림 2장(위는 평평, 아래는 뭉게뭉게)을 한 번 만들어 둠. 한 색으로 꽉 채운 덩이라 겹쳐도 얼룩이 안 짐. 확대해도 도트가 또렷하게(NEAREST) */
const CLOUD_W = 120, CLOUD_H = 48;
const LUMPS = [[[14, 20, 12], [34, 25, 16], [58, 28, 19], [82, 23, 15], [102, 24, 14]], [[18, 23, 14], [40, 27, 18], [64, 22, 15], [86, 28, 18], [106, 20, 12]]];
function cloudTex(sc, i) {
  const key = 'sp-cloud-' + i;
  if (!sc.textures.exists(key)) {
    const g = sc.make.graphics({ add: false });
    g.fillStyle(0xffffff, 1).fillRect(6, 0, CLOUD_W - 12, 24);
    for (const [x, y, r] of LUMPS[i]) g.fillCircle(x, y, r);
    g.generateTexture(key, CLOUD_W, CLOUD_H); g.destroy();
    sc.textures.get(key)?.setFilter?.(1);   // 1 = NEAREST
  }
  return key;
}

/** 알갱이 내보내기 세기(초당 개수)를 맞춤. 거의 0이면 멈춤 */
function flow(em, rate) {
  if (!em) return;
  if (!(rate > 0.05)) { if (em.emitting) em.stop(); em._rate = 0; return; }
  if (!em._rate || Math.abs(rate - em._rate) / em._rate > 0.08) { em._rate = rate; em.frequency = 1000 / rate; }
  if (!em.emitting) em.start();
}

// ---------- 전장: 화산 ----------
class Volcano {
  constructor(sc, cfg) {
    this.sc = sc; this.cfg = cfg; this.built = false; this.bombs = []; this.bombT = 1.2; this.pulse = 0; this.riverN = [];
    this.crater = pair(cfg.crater, 640, 114);
  }

  build() {
    const sc = this.sc, c = this.cfg, [cx, cy] = this.crater, dot = dotTex(sc);
    this.built = true;
    // 하늘: 위에서 아래로 옅어지는 검붉은 막(배경 그림 바로 위, 어두운 막 아래)
    const sky = c.sky ?? {}, skyCol = colorOf(sky.color, 0x1c0508), skyB = sky.bottom ?? 400;
    this.sky = sc.add.graphics().setDepth(-19).setAlpha(0);
    this.sky.fillGradientStyle(skyCol, skyCol, skyCol, skyCol, 1, 1, 0, 0).fillRect(0, 0, W, skyB);
    // 화산재 구름: 화면 위에서 내려와 걸림. 분화구 위 3장은 분노부터, 나머지는 각성 때 하늘을 덮음.
    // 뒷줄(밝은 색 = 분화구 불빛을 받은 구름 밑)이 앞줄(어두운 색)보다 조금 아래로 보여 두 겹으로 읽힘
    this.clouds = [];
    {
      const cl = c.clouds ?? {}, sc3 = cl.scale ?? 3, top = cl.top ?? -86, front = colorOf(cl.color, 0x24120f);
      this.cloudBack = [colorOf(cl.back, 0x4d2418), colorOf(cl.backHot, 0x6a2c16)];
      const put = (x, y, i, back, first) => {
        const o = sc.add.image(x, y, cloudTex(sc, i % 2)).setOrigin(0.5, 0).setDepth(back ? -18 : -17.5).setScale(sc3 * (i % 3 === 1 ? -1 : 1), sc3).setTint(back ? this.cloudBack[0] : front).setVisible(false);
        this.clouds.push({ o, x, y, back, first, sway: i * 1.7, drift: back ? 14 : 24 });
      };
      [-176, 8, 190].forEach((dx, i) => { put(cx + dx + 30, top + 24 + (i % 2) * 8, i + 1, true, true); put(cx + dx, top + (i === 1 ? 6 : 0), i, false, true); });
      [70, 330, 950, 1210].forEach((x, i) => { put(x + 40, top + 26 + (i % 2) * 6, i + 2, true, false); put(x, top - 4 + (i % 3) * 5, i + 3, false, false); });
    }
    // 분화구 빛(어두운 막 위 = 제 밝기)
    if (sc.textures.exists('fx-flare')) {
      this.glow = sc.add.image(cx, cy, 'fx-flare').setDepth(-9.7).setTint(0xff5a14).setBlendMode('ADD').setAlpha(0);
      this.core = sc.add.image(cx, cy + 2, 'fx-flare').setDepth(-9.65).setTint(0xffe6a8).setBlendMode('ADD').setAlpha(0);
    }
    // 용암 줄기: 도트로 찍은 길(바뀔 때만 다시 그림) + 흘러내리는 밝은 알갱이(매 프레임 몇 개)
    this.rivers = (Array.isArray(c.rivers) ? c.rivers : []).map((r, i) => {
      const to = pair(r.to, cx, cy + 180), w = Math.max(2, r.w ?? 3);
      return { pts: walkPath(riverPath([cx, cy + 6], to, 24, r.sway ?? 14, i * 2.1 + 0.7), 2), w, reach: pair(r.reach, 0, 1) };
    });
    this.gRiver = sc.add.graphics().setDepth(-9.6);
    this.gBead = sc.add.graphics().setDepth(-9.55);
    // 불기둥(분화구에서 솟는 불티): 분노는 드문드문, 각성은 줄기차게
    this.fount = sc.add.particles(cx, cy - 2, dot, {
      x: { min: -7, max: 7 }, angle: { min: 251, max: 289 }, speed: { min: 130, max: 310 }, gravityY: 400,
      lifespan: { min: 700, max: 1350 }, scale: { start: 1.5, end: 0.5 }, alpha: { start: 1, end: 0.15 },
      color: LAVA, colorEase: 'quad.out', blendMode: 'ADD', frequency: 200, emitting: false,
    }).setDepth(-9.5);
    // 용암탄: 먼 산비탈에만 떨어짐(싸우는 줄로는 오지 않음 — 보스 공격으로 헷갈리지 않게)
    this.trail = sc.textures.exists('fx-puff') ? sc.add.particles(0, 0, 'fx-puff', {
      speed: { min: 4, max: 16 }, lifespan: 750, scale: { start: 0.1, end: 0.28 }, alpha: { start: 0.42, end: 0 }, tint: 0x3a2018, emitting: false,
    }).setDepth(-9.45) : null;
    this.splash = sc.add.particles(0, 0, dot, {
      angle: { min: 205, max: 335 }, speed: { min: 50, max: 150 }, gravityY: 320, lifespan: { min: 320, max: 620 },
      scale: { start: 1.2, end: 0.4 }, alpha: { start: 1, end: 0 }, color: LAVA, blendMode: 'ADD', emitting: false,
    }).setDepth(-9.4);
    // 땅에서 올라오는 붉은 빛
    const gr = c.ground ?? {}, grCol = colorOf(gr.color, 0xff5a14), grTop = gr.top ?? 430;
    this.ground = sc.add.graphics().setDepth(-9.3).setBlendMode('ADD').setAlpha(0);
    this.ground.fillGradientStyle(grCol, grCol, grCol, grCol, 0, 0, 1, 1).fillRect(0, grTop, W, H - grTop);
    // 화면 전체에 옅은 붉은 기운(날씨 색 막과 같은 층)
    const gd = c.grade ?? {};
    this.grade = sc.add.rectangle(W / 2, H / 2, W, H, colorOf(gd.color, 0xff4a14), 1).setDepth(-4).setAlpha(0);
    // 재(천천히 내림)와 불티(아래에서 떠오름): 동물·적 뒤에서만 — 싸움을 가리지 않게
    this.ash = sc.add.particles(0, 0, dot, {
      x: { min: 0, max: W + 160 }, y: -8, speedY: { min: 50, max: 95 }, speedX: { min: -46, max: -12 }, lifespan: 8000,
      scale: { min: 0.5, max: 1 }, alpha: { start: 0.6, end: 0 }, tint: 0x9a8f88, frequency: 300, emitting: false,
    }).setDepth(6);
    this.embers = sc.add.particles(0, 0, dot, {
      x: { min: 40, max: W - 40 }, y: { min: 470, max: 610 }, speedY: { min: -130, max: -60 }, speedX: { min: -26, max: 26 },
      lifespan: { min: 2200, max: 3800 }, scale: { start: 0.9, end: 0.25 }, alpha: { start: 0.95, end: 0 },
      color: LAVA, blendMode: 'ADD', frequency: 300, emitting: false,
    }).setDepth(7);
  }

  /** 단계가 올라가는 순간: 분화구가 한 번 크게 터짐(화면 번쩍임은 넣지 않음 — 어린이도 하는 게임) */
  onPhase(to, up) {
    if (!up) return;
    if (!this.built) this.build();
    this.pulse = 1;
    this.fount?.emitParticleAt?.(0, 0, to >= 3 ? 34 : 14);
    this.bombT = Math.min(this.bombT, 0.5);
  }

  update(k, real) {
    if (!this.built) { if (!(k > 0)) return; this.build(); }
    const sc = this.sc, c = this.cfg, t = sc.time.now / 1000;
    const calm = sc.calm?.() ? 0.5 : 1;
    this.pulse = Math.max(0, this.pulse - real * 1.6);
    // 하늘·구름
    const sky = c.sky ?? {};
    this.sky.setAlpha(phaseMix(k, ...pair(sky.alpha, 0.32, 0.6)));
    const backCol = mixColor(this.cloudBack[0], this.cloudBack[1], clamp01(k - 1) * (0.5 + 0.5 * Math.sin(t * 1.9)));   // 각성 때 구름 밑이 불빛에 어른거림
    for (const q of this.clouds) {
      const fade = clamp01(q.first ? k : k - 1), ease = fade * fade * (3 - 2 * fade);
      q.o.setVisible(fade > 0.01).setPosition(q.x + Math.sin(t * 0.05 + q.sway) * q.drift, q.y - (1 - ease) * 150);   // 위에서 내려옴
      if (q.back) q.o.setTint(backCol);
    }
    // 분화구 빛
    if (this.glow) {
      const beat = 1 + 0.07 * Math.sin(t * 2.3) + this.pulse * 0.55;
      const gl = c.glow ?? {};
      this.glow.setAlpha(phaseMix(k, ...pair(gl.alpha, 0.45, 0.7))).setScale(phaseMix(k, ...pair(gl.size, 1.5, 2.6)) * beat);
      this.core.setAlpha(phaseMix(k, 0.45, 0.8)).setScale(phaseMix(k, 0.45, 0.8) * beat);
    }
    this.drawRivers(k, t);
    // 불기둥·용암탄
    flow(this.fount, phaseMix(k, ...pair(c.fountain?.rate, 4, 24)));
    this.stepBombs(k, real);
    // 땅 빛·붉은 기운
    const gr = c.ground ?? {};
    this.ground.setAlpha(phaseMix(k, ...pair(gr.alpha, 0.07, 0.15)) * (0.85 + 0.15 * Math.sin(t * 1.7)));
    this.grade.setAlpha(phaseMix(k, ...pair(c.grade?.alpha, 0.04, 0.08)));
    // 재·불티(차분한 전투면 절반)
    flow(this.ash, phaseMix(k, ...pair(c.ash?.rate, 3.5, 8)) * calm);
    flow(this.embers, phaseMix(k, ...pair(c.embers?.rate, 3, 8)) * calm);
    // 성·차원문도 붉은 빛을 받음
    const lt = mixColor(0xffffff, colorOf(c.landmarkTint, 0xffd9c0), clamp01(k / 2));
    if (lt !== this.lastLm) {
      this.lastLm = lt;
      for (const o of sc.landmarks ?? []) {
        if (!o?.active || String(o.texture?.key ?? '').endsWith('-rim')) continue;   // 테두리 그림은 제 색 그대로
        if (lt === 0xffffff) o.clearTint?.(); else o.setTint?.(lt);
      }
    }
  }

  drawRivers(k, t) {
    // 길이가 바뀔 때만 다시 찍음(분노·각성으로 넘어가는 동안 용암이 산을 타고 내려옴)
    const ns = this.rivers.map((r) => Math.round(r.pts.length * clamp01(phaseMix(k, r.reach[0], r.reach[1]))));
    if (ns.some((n, i) => n !== this.riverN[i])) {
      this.riverN = ns;
      const g = this.gRiver; g.clear();
      this.rivers.forEach((r, i) => {
        const n = ns[i]; if (n < 2) return;
        const sq = (j, s, col, a) => { const [x, y] = r.pts[j]; g.fillStyle(col, a).fillRect(Math.round((x - s / 2) / 2) * 2, Math.round((y - s / 2) / 2) * 2, s, s); };
        for (let j = 0; j < n; j += 2) sq(j, r.w + 4, 0x7a1608, 0.5);                                   // 식어 가는 가장자리
        for (let j = 0; j < n; j++) sq(j, r.w, j / r.pts.length < 0.45 ? 0xff8a24 : 0xf24c10, 0.95);    // 흐르는 용암
        for (let j = 0; j < Math.min(n, r.pts.length * 0.62); j++) sq(j, Math.max(2, r.w - 2), 0xffbe4e, 0.95);   // 뜨거운 속
        sq(n - 1, r.w, 0xffe6a8, 1);                                                                       // 맨 앞머리
      });
    }
    this.gRiver.setAlpha(0.9 + 0.1 * Math.sin(t * 3.1));
    const b = this.gBead; b.clear();
    this.rivers.forEach((r, i) => {
      const n = ns[i]; if (n < 12) return;
      for (let q = 0; q < 3; q++) {
        const j = Math.floor(((t * 0.16 + q / 3 + i * 0.21) % 1) * n), [x, y] = r.pts[j];
        b.fillStyle(0xffe6a8, 0.9).fillRect(Math.round(x / 2) * 2 - 2, Math.round(y / 2) * 2 - 2, 4, 4);
      }
    });
  }

  stepBombs(k, real) {
    const sc = this.sc, c = this.cfg.bombs ?? {}, [cx, cy] = this.crater;
    const every = Math.max(0.6, Number(c.every) || 2.2);
    if (k > 1.5 && c.enabled !== false && this.bombs.length < (c.max ?? 3)) {
      this.bombT -= real;
      if (this.bombT <= 0) {
        this.bombT = every * (0.7 + Math.random() * 0.7);
        const land = Array.isArray(c.land) && c.land.length >= 2 ? c.land : [[380, 250], [900, 310]];
        const tx = land[0][0] + Math.random() * (land[1][0] - land[0][0]), ty = land[0][1] + Math.random() * (land[1][1] - land[0][1]);
        const G = 300, T = 1.5 + Math.random() * 0.5;   // 포물선: T초 뒤 (tx, ty)에 닿음
        const head = sc.add.image(cx, cy, 'sp-dot').setDepth(-9.42).setScale(2).setTint(0xffe6a8);
        const halo = sc.textures.exists('fx-flare') ? sc.add.image(cx, cy, 'fx-flare').setDepth(-9.43).setScale(0.2).setTint(0xff5a14).setBlendMode('ADD').setAlpha(0.7) : null;
        this.bombs.push({ head, halo, x: cx, y: cy, vx: (tx - cx) / T, vy: (ty - cy) / T - G * T / 2, G, ty, smoke: 0 });
      }
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.vy += b.G * real; b.x += b.vx * real; b.y += b.vy * real; b.smoke -= real;
      b.head.setPosition(Math.round(b.x / 2) * 2, Math.round(b.y / 2) * 2); b.halo?.setPosition(b.x, b.y);
      if (b.smoke <= 0) { b.smoke = 0.07; this.trail?.emitParticleAt?.(b.x, b.y, 1); }
      if ((b.vy > 0 && b.y >= b.ty) || b.y > H || b.x < -40 || b.x > W + 40) {
        this.splash?.emitParticleAt?.(b.x, Math.min(b.y, b.ty), 7);
        b.head.destroy(); b.halo?.destroy(); this.bombs.splice(i, 1);
      }
    }
  }
}

const FIELDS = { volcano: Volcano };

// ---------- 보스 겉모습 ----------
class BossLook {
  constructor(sc, v, cfg) {
    this.sc = sc; this.v = v; this.cfg = cfg; this.k = 0; this.built = false; this.gone = false;
    this.accent = colorOf(cfg.accent, 0xff7a2a); this.hot = colorOf(cfg.hot, 0xffe2a0);
  }

  build() {
    const sc = this.sc, v = this.v, c = this.cfg, px = v.px ?? 165, dot = dotTex(sc);
    this.built = true;
    this.look0 = v.look?.scale ?? 1;
    if (v.look) v.look = { ...v.look };
    const view = v.rig?.view, spr = view?.sprite ?? null;   // 도트 그림 한 장(시트)일 때만 테두리·빛을 겹침
    this.view = spr ? view : null; this.spr = spr;
    this.tint0 = this.view ? this.view.tint ?? null : null;
    // 발밑 고리 + 몸 뒤 불꽃 기운(묶음 맨 뒤에 넣어 몸·체력바를 가리지 않음)
    this.ring = sc.add.ellipse(0, 36, (v.size ?? 60) * 2.6, 26).setStrokeStyle(3, this.accent, 1).setAlpha(0);   // 원래 있는 발밑 고리(size×2.4)보다 한 겹 바깥
    const aura = (Array.isArray(c.aura) ? c.aura : []).map((x) => colorOf(x, 0xff5a12));
    this.aura = sc.add.particles(0, 0, dot, {
      x: { min: -px * 0.42, max: px * 0.42 }, y: { min: 34 - px * 0.78, max: 34 - px * 0.06 },
      speedY: { min: -112, max: -46 }, speedX: { min: -14, max: 14 }, lifespan: { min: 480, max: 900 },
      scale: { start: 2.4, end: 0.6 }, alpha: { start: 0.85, end: 0 }, color: aura.length >= 2 ? aura : [0xffc552, 0xff5a12, 0x7a1608],
      blendMode: 'ADD', frequency: 200, emitting: false,
    });
    v.c.addAt(this.aura, 0); v.c.addAt(this.ring, 0);
    if (spr && v.holder) {
      // 색 테두리: 같은 그림을 한 색으로 채워 상하좌우로 한 칸씩 비켜 몸 뒤에 깖(성·차원문 테두리와 같은 방식)
      this.rim = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => { const o = sc.add.image(0, 0, spr.texture.key, spr.frame.name).setAlpha(0); v.holder.addAt(o, 0); return { o, dx, dy }; });
      // 갈라진 틈의 빛: 같은 그림을 주황빛으로 더해 밝은 곳(용암)이 더 달아오름
      this.heat = sc.add.image(0, 0, spr.texture.key, spr.frame.name).setBlendMode('ADD').setAlpha(0);
      v.holder.add(this.heat);
    }
  }

  drop() {
    if (this.gone) return; this.gone = true;
    if (!this.built) return;
    for (const o of [this.ring, this.aura, this.heat, ...(this.rim ?? []).map((r) => r.o)]) { try { o?.destroy?.(); } catch { /* 이미 사라짐 */ } }
    if (this.view && this.v.rig?.view === this.view) this.view.tint = this.tint0 ?? undefined;
    if (this.v.look) this.v.look.scale = this.look0;
  }

  update(goal, real, perSec) {
    if (this.gone) return;
    this.k = phaseStep(this.k, goal, real, perSec);
    if (!this.built) { if (!(this.k > 0)) return; this.build(); }
    const c = this.cfg, k = this.k, v = this.v, t = this.sc.time.now / 1000, col = mixColor(this.accent, this.hot, clamp01(k - 1));
    // 크기(보스는 조금만 — battlefield.json enemyLook.bossMaxScale과 같은 뜻)
    if (v.look) v.look.scale = this.look0 * (1 + phaseMix(k, ...pair(c.scale, 0.04, 0.08)));
    // 몸 색
    if (this.view) {
      const [b2, b3] = Array.isArray(c.body) && c.body.length >= 2 ? [colorOf(c.body[0]), colorOf(c.body[1])] : [0xffebe0, 0xebbdbd];
      const body = k <= 1 ? mixColor(0xffffff, b2, k) : mixColor(b2, b3, k - 1);
      this.view.tint = body === 0xffffff ? this.tint0 ?? undefined : this.tint0 ? mulColor(this.tint0, body) : body;
    }
    // 발밑 고리·불꽃
    this.ring.setStrokeStyle(3, col, 1).setAlpha(phaseMix(k, 0.5, 0.9) * (0.75 + 0.25 * Math.sin(t * 4.2))).setScale(1 + 0.05 * Math.sin(t * 2.1));
    flow(this.aura, phaseMix(k, ...pair(c.auraRate, 5, 26)));
    // 테두리·틈새 빛: 지금 그려진 몸 그림(동작 칸·방향·자리)을 그대로 따라감
    const s = this.spr;
    if (s && this.rim) {
      const flat = !!s.tintFill, dark = flat && s.tintTopLeft !== 0xffffff;   // 한 색으로 칠해진 순간: 하얀 번쩍임이면 틈새 빛만, 검은 그림자면 테두리도 숨김
      const show = s.visible !== false && s.active !== false, off = phaseMix(k, ...pair(c.outline, 2, 3)), ra = phaseMix(k, ...pair(c.outlineAlpha, 0.7, 1)) * (s.alpha ?? 1);
      const ha = phaseMix(k, ...pair(c.glow, 0.28, 0.6)) * (0.8 + 0.2 * Math.sin(t * 5.3)) * (s.alpha ?? 1);
      const follow = (o, dx, dy) => {
        if (o.frame !== s.frame) o.setTexture(s.texture.key, s.frame.name);
        o.setOrigin(s.originX, s.originY).setFlipX(s.flipX).setScale(s.scaleX, s.scaleY).setRotation(s.rotation).setPosition(s.x + dx, s.y + dy).setVisible(show);
      };
      for (const r of this.rim) { follow(r.o, r.dx * off, r.dy * off); r.o.setTintFill(col).setAlpha(dark ? 0 : ra); }
      follow(this.heat, 0, 0); this.heat.setTint(col).setAlpha(flat ? 0 : ha);
    }
  }
}

// ---------- 묶음 ----------
export class StagePhase {
  constructor(sc) {
    this.sc = sc; this.k = 0; this.phase = 1; this.looks = new Map(); this.off = false;
    const bf = sc.BF ?? sc.D?.battlefield;
    this.bf = bf;
    this.perSec = 1 / Math.max(0.2, bf?.stagePhase?.fadeSec ?? 1.4);
    const f = fieldLook(bf, sc.art), K = f ? FIELDS[f.kind] : null;
    this.field = K ? new K(sc, f) : null;
    this.any = !!this.field || !!(bf?.stagePhase?.enabled !== false && bf?.stagePhase?.bosses && Object.keys(bf.stagePhase.bosses).length);
  }

  /** 매 프레임(real = 흐른 실제 시간, 초) */
  update(real) {
    if (this.off || !this.any) return;
    try { this.step(Math.max(0, Math.min(0.1, real || 0))); }
    catch (err) { this.off = true; console.warn('stagePhase 꺼짐:', err); }
  }

  step(real) {
    const sc = this.sc, s = sc.state;
    if (!s) return;
    if (this.field) {
      const to = fieldPhase(s);
      if (to !== this.phase) { const up = to > this.phase; this.phase = to; this.field.onPhase(to, up); }
      this.k = phaseStep(this.k, to - 1, real, this.perSec);
      this.field.update(this.k, real);
    }
    // 보스 겉모습: 설정에 있는 보스만
    for (const e of s.enemies ?? []) {
      if (!e.boss || !(e.hp > 0) || this.looks.has(e.eid)) continue;
      const cfg = bossLook(this.bf, e.id), v = sc.eViews?.get(e.eid);
      if (cfg && v) this.looks.set(e.eid, new BossLook(sc, v, cfg));
    }
    for (const [eid, L] of this.looks) {
      const v = sc.eViews?.get(eid), e = v?.eRef;
      const swapped = L.built && L.spr && v?.rig?.view?.sprite !== L.spr;   // 몸 그림이 새로 만들어졌으면 다시 붙임
      if (!v || v !== L.v || !v.c?.active || v.dying || swapped || !e || !(e.hp > 0)) { L.drop(); this.looks.delete(eid); continue; }
      L.update(s.phase === 'fight' ? bossPhase(e) - 1 : 0, real, this.perSec);
    }
  }
}
