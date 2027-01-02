import {hasImpact,paintImpact} from './impactSpells.js';
import { manaArt } from './manaArt.js';
// 플레이어 마법 화면(2026-11-29 "마법 이펙트 확실하게"): 쓰는 순간(시전) → 날아감(비행) → 맞는 순간(타격) 세 단계.
//  규칙은 logic/gauntlet.js castG · 수치는 config.json spells · 여기는 그리기만(코드로 찍는 도트, 외부 그림 없음).
//  모두 skillfx.js 의 도트 도구(링·별·번개·기둥·입자)를 재사용 — 한 번에 하나의 마법만 그려서(공통 대기 1.5초) 화면이 복잡해지지 않음.

const ok = (v) => !!(v && v.c && v.c.scene);
const PX = 3;

export class SpellFX {
  constructor(scene) { this.sc = scene; this.runs = 0; window.__spellfx = this; }
  get K() { return this.sc.skfx; }
  th(n) { return this.K.theme(n); }
  later(ms, fn) { this.sc.time.delayedCall(ms, () => { try { fn(); } catch (e) { console.warn('spellfx', e); } }); }
  eviews(ids) { return (ids ?? []).map((id) => this.sc.eViews.get(id)).filter(ok); }
  allies() { return [...this.sc.uViews.values()].filter(v=>ok(v) && v.c.visible && !v.onBench && !v.hidRest); }
  enemies() { return [...this.sc.eViews.values()].filter((v) => ok(v) && !v.dying); }
  /** 마법 단추 위치(시전 빛이 시작하는 곳) */
  origin(id) { const b = this.sc.spellBtns?.find((x) => x.id === id); return [b?.x ?? 1030, 640]; }
  avg(vs, dx = 0) { if (!vs.length) return [900, 420]; return [vs.reduce((a, v) => a + v.c.x, 0) / vs.length + dx, vs.reduce((a, v) => a + v.c.y, 0) / vs.length]; }

  /** 직접 그린 도트 그림을 잠깐 보였다 지움(상한 안에서) */
  sprite(x, y, paint, tween, depth = 1612) { return this.K.draw(x, y, paint, tween, depth); }
  blk(g, x, y, w, h, fill, line) { g.fillStyle(line, 1).fillRect(x - PX, y - PX, w + PX * 2, h + PX * 2); g.fillStyle(fill, 1).fillRect(x, y, w, h); }

  /** 시전: 마법 단추에서 빛이 솟아 전장으로 날아가는 구슬(모든 마법 공통, 색만 다름) */
  castOrb(id, th, to, ms = 280) {
    const [ox, oy] = this.origin(id), K = this.K;
    K.ring(ox, oy + 8, 46, th, { flat: 0.5, dur: 380, px: 3, depth: 1840 });
    K.emit(th === this.th('fire') ? 'fire' : 'light', 'star', 'rise', ox, oy, 6, 3);
    const g = this.sprite(ox, oy, (gg) => { gg.fillStyle(th.o, 1).fillCircle(0, 0, 15); gg.fillStyle(th.c[2], 1).fillCircle(0, 0, 12); gg.fillStyle(th.c[1], 1).fillCircle(-1, -1, 8); gg.fillStyle(th.c[0], 1).fillCircle(-3, -3, 4); },
      { x: to[0], y: to[1], duration: ms, ease: 'Cubic.in', alpha: { from: 1, to: 0.9 } }, 1840);
    const trail = this.sc.time.addEvent({ delay: 40, repeat: Math.floor(ms / 40), callback: () => { if (g?.scene) K.emit('light', 'pix', 'pop', g.x, g.y, 2, 3); } });
    void trail;
  }

  /** scene.spellFx 에서 부름. 처리했으면 true */
  cast(ev, def) {
    const M = { meteor: this.meteor, chain: this.chain, wall: this.thorns, drum: this.drum, guard: this.guard, hourglass: this.hourglass, snare: this.snare, gust: this.gust }[def?.effect];
    if (!M || !this.sc.skfx) return false;
    this.runs++;
    try {
      if(hasImpact(this.sc,ev.id)){
        const vs=ev.id==='wall'?this.enemies().filter(v=>v.eRef?.seat<3):this.eviews(ev.hits.map(h=>h.eid));
        paintImpact(this.sc,ev,vs.length?vs:this.enemies());
      }else M.call(this, ev, def);
    } catch (e) { console.warn('spellfx', def.effect, e); return false; }
    return true;
  }

  // ---------- ☄ 별똥별: 하늘에서 불덩이가 떨어져 앞줄을 쓸어 버림 ----------
  meteor(ev, def) {
    const K = this.K, th = this.th('fire'), hv = this.eviews(ev.hits?.map((h) => h.eid)), all = this.enemies();
    const front = hv.length ? hv : all, [tx, ty] = this.avg(front);
    K.emit('fire', 'ember', 'rise', tx, ty - 30, 6, 3);
    K.ring(tx, ty + 34, 150, th, { flat: 0.4, dur: 520, px: 3, from: 0.6, to: 1, depth: 40 });   // 떨어질 자리 표시
    manaArt(this.sc,def.effect,front);
    this.castOrb(def.id, th, [tx, 40], 240);
    const sx = tx - 260, sy = -90, T = 470;
    const g = this.sprite(sx, sy, (gg) => {
      gg.fillStyle(th.o, 1).fillCircle(0, 0, 40); gg.fillStyle(th.c[2], 1).fillCircle(0, 0, 34); gg.fillStyle(th.c[1], 1).fillCircle(-4, -4, 24); gg.fillStyle(th.c[0], 1).fillCircle(-8, -8, 11);
      for (let i = 0; i < 5; i++) { gg.fillStyle(th.o, 1).fillRect(-64 - i * 20, -28 + i * 10, 28, 22); gg.fillStyle(th.c[1 + (i % 2)], 1).fillRect(-61 - i * 20, -25 + i * 10, 22, 16); }
    }, { x: tx, y: ty - 10, duration: T, delay: 230, ease: 'Quad.in', scale: { from: 0.7, to: 1.2 } }, 1850);
    const trail = this.sc.time.addEvent({ delay: 35, repeat: Math.floor((T + 230) / 35), callback: () => { if (g?.scene && g.y > 0) K.emit('fire', 'flame', 'pop', g.x, g.y, 2, 3); } });
    void trail;
    this.later(230 + T, () => {
      K.star(tx, ty, 150, th, 420);
      for (let i = 0; i < 3; i++) K.ring(tx + (i - 1) * 40, ty + 34, 120 + i * 60, th, { flat: 0.4, dur: 520, delay: i * 90, px: 3, depth: 40 });
      K.emit('fire', 'flame', 'burst', tx, ty, 14, 3); K.emit('earth', 'rock', 'burst', tx, ty + 24, 8, 3);
      K.crack(tx - 160, ty + 36, tx + 160, ty + 40, th);
      K.flash(th, 0.2); K.shake(280, 0.01);
      for (const v of front) { K.star(v.c.x, v.c.y - 10, 54, th, 300); K.emit('fire', 'ember', 'burst', v.c.x, v.c.y, 5, 3); }
      for (const h of ev.hits ?? []) { const v = this.sc.eViews.get(h.eid); if (ok(v)) v.kick = { t: 0, dur: 0.35, px: 22 }; }
    });
  }

  // ---------- ⚡ 벼락 사슬: 구슬이 번개가 되어 적에서 적으로 건너뜀(맞은 적은 기절 별) ----------
  chain(ev, def) {
    const K = this.K, th = this.th('thunder'), vs = this.eviews(ev.hits?.map((h) => h.eid));
    if (!vs.length) return;
    manaArt(this.sc,def.effect,vs);
    this.castOrb(def.id, th, [vs[0].c.x, vs[0].c.y - 30], 230);
    K.bolt(vs[0].c.x - 60, -30, vs[0].c.x, vs[0].c.y - 40, th, 5);   // 하늘에서 첫 번째로 꽂힘
    vs.forEach((v, i) => this.later(230 + i * 130, () => {
      if (!ok(v)) return;
      const prev = i ? vs[i - 1] : null;
      if (prev && ok(prev)) K.bolt(prev.c.x, prev.c.y - 30, v.c.x, v.c.y - 30, th, 4);
      K.star(v.c.x, v.c.y - 26, 48, th, 260); K.ring(v.c.x, v.c.y + 34, 52, th, { flat: 0.4, dur: 340, px: 3 });
      K.emit('thunder', 'shard', 'burst', v.c.x, v.c.y - 20, 5, 3);
      v.kick = { t: 0, dur: 0.3, px: 14 };
      if (!v.eRef?.boss && (def.stun ?? 0) > 0) K.emit('light', 'star', 'rise', v.c.x, v.c.y - 70, 3, 3);   // 기절 별
      K.shake(70, 0.003);
    }));
    this.later(230 + vs.length * 130, () => K.flash(th, 0.18));
  }

  // ---------- 🌿 가시덤불: 앞줄 적 발밑에서 가시 덩굴이 솟아 묶음 ----------
  thorns(ev, def) {
    const K = this.K, th = this.th('grass'), front = this.enemies().filter((v) => v.eRef && Math.floor((v.eRef.seat ?? 1) / 3) === 0);
    const vs = front.length ? front : this.enemies();
    const [cx, cy] = this.avg(vs);
    manaArt(this.sc,def.effect,vs);
    this.castOrb(def.id, th, [cx - 40, cy + 30], 220);
    vs.forEach((v, i) => this.later(240 + i * 70, () => {
      if (!ok(v)) return;
      const x = v.c.x, y = v.c.y + 38;
      for (let k = -2; k <= 2; k++) {
        const h = 70 + (k === 0 ? 34 : 0) + (Math.abs(k) === 1 ? 10 : 0), bx = x + k * 16;
        this.sprite(bx, y, (g) => {
          g.fillStyle(th.o, 1).fillTriangle(-12, 0, 12, 0, k * 4, -h - 5);
          g.fillStyle(th.c[2], 1).fillTriangle(-8, 0, 8, 0, k * 4, -h);
          g.fillStyle(th.c[1], 1).fillTriangle(-3, 0, 4, 0, k * 4, -h + 8);
          g.fillStyle(0xfff0c0, 1).fillRect(k * 4 - 2, -h - 2, 4, 6);   // 가시 끝
        }, { scaleY: { from: 0.05, to: 1 }, alpha: { from: 1, to: 0.15 }, duration: Math.max(900, (def.stun ?? 3) * 300), ease: 'Back.out' }, 1612);
      }
      K.ring(x, y, 62, th, { flat: 0.4, dur: 420, px: 3 });
      K.emit('grass', 'leaf', 'burst', x, y - 10, 6, 3);
      if (!v.eRef?.boss) K.emit('light', 'star', 'rise', x, v.c.y - 74, 2, 3);
      v.kick = { t: 0, dur: 0.25, px: -8 };
    }));
    this.later(240, () => K.shake(160, 0.005));
    if ((this.state()?.clashes ?? []).length) this.later(300, () => this.sc.floatAt(cx - 80, cy - 130, '힘싸움 +20%', '#9cff6b', 18, 1));
  }
  state() { return this.sc.state; }

  // ---------- 🥁 응원의 북: 모든 아군에게 박자 파동 + 음표 ----------
  drum(ev, def) {
    const K = this.K, th = this.th('sound'), us = this.allies(), [cx, cy] = this.avg(us);
    manaArt(this.sc,def.effect,us);
    this.castOrb(def.id, th, [cx, cy - 20], 220);
    for (let b = 0; b < 3; b++) this.later(240 + b * 240, () => {
      K.ring(cx, cy + 40, 260 + b * 30, th, { flat: 0.45, dur: 600, px: 3, from: 0.1, depth: 40 });
      K.emit('sound', 'note', 'rise', cx, cy, 6, 3);
      for (const v of us) { K.ring(v.c.x, v.c.y + 34, 52, th, { flat: 0.4, dur: 360, px: 3 }); }
      K.shake(90, 0.004);
      this.sc.zoomPunch?.(.012);
    });
    this.later(300, () => { for (const v of us) { K.emit('sound', 'note', 'pop', v.c.x, v.c.y - 60, 2, 3); this.sc.floatAt(v.c.x, v.c.y - 96, '⚡빨라짐', '#ffe066', 14, null); } });
  }

  // ---------- 🛡 수호의 빛: 하늘에서 빛기둥이 내려 모두를 감쌈(쓰러진 동물은 더 크게 일어남) ----------
  guard(ev, def) {
    const K = this.K, th = this.th('light'), us = this.allies(), [cx, cy] = this.avg(us);
    manaArt(this.sc,def.effect,us);
    this.castOrb(def.id, th, [cx, cy - 40], 230);
    us.forEach((v, i) => this.later(250 + i * 60, () => {
      if (!ok(v)) return;
      K.column(v.c.x, v.c.y + 36, 230, 46, th, 640);
      K.ring(v.c.x, v.c.y + 34, 64, th, { flat: 0.4, dur: 480, px: 3 });
      K.emit('light', 'cross', 'rise', v.c.x, v.c.y, 4, 3);
      K.emit('light', 'star', 'rise', v.c.x, v.c.y + 20, 5, 3);
    }));
    this.later(250, () => { K.dome(cx, cy, 190, th, 900); K.flash(th, 0.22); });
  }

  // ---------- ⏳ 느린 모래시계: 적 한가운데 커다란 도트 모래시계가 나타나 모래가 흐르고 뒤집힘 ----------
  hourglass(ev, def) {
    const K = this.K, th = this.th('moon'), es = this.enemies(), [cx, cy] = this.avg(es, 10);
    manaArt(this.sc,def.effect,es);
    this.castOrb(def.id, th, [cx, cy - 120], 240);
    const g = K.shape(1614); if (!g) return;
    const paint = (sand) => {   // sand: 윗칸에 남은 모래 0~1
      g.clear();
      const U = 6, N = 11, half = 90;
      // 윗칸(뒤집힌 삼각형) · 아랫칸(삼각형): 가운데 목이 좁음
      const wAt = (y) => 1 + Math.abs(y) / half * 9;   // y: -90..90 → 폭(칸 수)
      for (let y = -half; y < half; y += U) {
        const w = Math.round(wAt(y + U / 2)) * U, yy = y;
        g.fillStyle(th.o, 1).fillRect(-w - 3, yy - 3, w * 2 + 6, U + 6);
      }
      for (let y = -half; y < half; y += U) {
        const w = Math.round(wAt(y + U / 2)) * U, top = y < 0;
        g.fillStyle(0x1b2a3a, 0.9).fillRect(-w, y, w * 2, U);
        const fill = top ? (-y) / half <= sand : (y / half) <= (1 - sand);   // 모래: 위는 줄고 아래는 쌓임
        if (fill) { g.fillStyle(th.c[1], 1).fillRect(-w + U, y, w * 2 - U * 2, U); g.fillStyle(th.c[0], 1).fillRect(-w + U, y, 2 * U, U); }
      }
      g.fillStyle(th.o, 1).fillRect(-N * U - 3, -half - 12, N * 2 * U + 6, 12).fillRect(-N * U - 3, half, N * 2 * U + 6, 12);   // 위·아래 받침
      g.fillStyle(th.c[2], 1).fillRect(-N * U, -half - 9, N * 2 * U, 6).fillRect(-N * U, half + 3, N * 2 * U, 6);
      g.fillStyle(th.c[1], 1).fillRect(-3, -half, 6, half * 2);   // 흐르는 모래 줄기
    };
    g.setPosition(cx, cy - 40).setScale(0.2).setAlpha(1).setAngle(0); paint(1);
    this.sc.tweens.add({ targets: g, scale: 1, duration: 260, delay: 240, ease: 'Back.out' });
    const st = { s: 1 };
    this.later(500, () => K.emit('moon', 'star', 'rise', cx, cy - 40, 8, 3));
    this.sc.tweens.add({ targets: st, s: 0.05, duration: 900, delay: 520, onUpdate: () => { if (g.scene) paint(st.s); } });
    this.sc.tweens.add({ targets: g, angle: 180, duration: 260, delay: 1500, ease: 'Cubic.inOut' });
    this.sc.tweens.add({ targets: g, alpha: 0, scale: 1.25, duration: 360, delay: 1800, onComplete: () => K.give(g) });
    // 적마다: 느려지는 고리 + 푸른 먼지, 머리 위 'zZ'
    es.forEach((v, i) => this.later(520 + i * 40, () => {
      K.ring(v.c.x, v.c.y + 34, 58, th, { flat: 0.4, dur: 520, px: 3, from: 1.1, to: 0.3 });   // 안으로 오므라드는 고리
      K.emit('moon', 'pix', 'rise', v.c.x, v.c.y, 4, 3);
      if (i < 5) this.sc.floatAt(v.c.x, v.c.y - 96, 'z Z', '#bcd6ff', 15, null);
    }));
    this.later(520, () => { K.flash(th, 0.2); });
  }

  // ---------- 🪤 덩굴 덫: 뒷줄 앞에 덩굴이 돋고, 노리던 적은 덩굴에 칭칭 ----------
  snare(ev, def) {
    const K = this.K, th = this.th('grass'), all = this.allies(), back = (this.state()?.field ?? []).filter((u) => !u.down && Math.floor((u.seat ?? 1) / 3) >= 1).map((u) => this.sc.uViews.get(u.uid)).filter(ok), us = back.length ? back : all, es = this.enemies();
    const [cx, cy] = this.avg(us);
    manaArt(this.sc,def.effect,us);
    this.castOrb(def.id, th, [cx + 30, cy + 30], 220);
    const vine = (x, y, h, dir) => this.sprite(x, y, (g) => {
      const pts = []; for (let i = 0; i <= 8; i++) pts.push({ x: Math.round(Math.sin(i * 0.9 + dir) * 12 / PX) * PX, y: -i * h / 8 });
      g.lineStyle(11, th.o, 1).strokePoints(pts); g.lineStyle(6, th.c[2], 1).strokePoints(pts); g.lineStyle(2, th.c[0], 1).strokePoints(pts);
      for (let i = 2; i <= 8; i += 3) { g.fillStyle(th.o, 1).fillRect(pts[i].x - 9, pts[i].y - 6, 18, 12); g.fillStyle(th.c[1], 1).fillRect(pts[i].x - 6, pts[i].y - 3, 12, 6); }
    }, { scaleY: { from: 0.1, to: 1 }, alpha: { from: 1, to: 0.2 }, duration: 1200, ease: 'Back.out' }, 1612);
    for (const v of us) this.later(240, () => { if (ok(v)) { vine(v.c.x + 46, v.c.y + 40, 70, 0); vine(v.c.x + 62, v.c.y + 42, 52, 2); K.emit('grass', 'leaf', 'burst', v.c.x + 50, v.c.y + 30, 4, 3); } });
    this.later(240, () => K.ring(cx + 40, cy + 40, 200, th, { flat: 0.45, dur: 620, px: 3, from: 0.2 }));
    for (const v of es) { const e = v.eRef; if (e && e.diveMark?.uid && (e.stunLeft ?? 0) > 0) this.later(420, () => { if (!ok(v)) return; vine(v.c.x - 14, v.c.y + 38, 96, 1); vine(v.c.x + 14, v.c.y + 38, 80, 3); K.emit('grass', 'leaf', 'burst', v.c.x, v.c.y, 6, 3); K.emit('light', 'star', 'rise', v.c.x, v.c.y - 70, 3, 3); this.sc.floatAt(v.c.x, v.c.y - 104, '낚았다!', '#9cff6b', 17, 1); }); }
  }

  // ---------- 🌬 되돌이 바람: 우리 쪽에서 큰 바람줄기가 휘몰아쳐 적 전체가 뒤로 밀림(보스 시전 끊김 표시) ----------
  gust(ev, def) {
    const K = this.K, th = this.th('wind'), es = this.enemies(), us = this.allies(), [ax, ay] = this.avg(us);
    manaArt(this.sc,def.effect,es);
    this.castOrb(def.id, th, [ax + 90, ay - 30], 220);
    for (let i = 0; i < 12; i++) {
      const y = 250 + i * 26 + (i % 3) * 7, len = 70 + (i % 4) * 26, x0 = ax + 40 + (i % 5) * 18;
      this.sprite(x0, y, (g) => {
        g.fillStyle(th.o, 1).fillRect(0, -5, len, 10); g.fillStyle(th.c[1], 1).fillRect(PX, -3, len - PX * 2, 6); g.fillStyle(th.c[0], 1).fillRect(len * 0.5, -1, len * 0.4, 2);
        g.fillStyle(th.o, 1).fillRect(len, -8, PX * 3, 16); g.fillStyle(th.c[1], 1).fillRect(len, -5, PX * 2, 10);   // 머리
      }, { x: x0 + 760, duration: 420 + (i % 3) * 70, delay: 220 + i * 25, alpha: { from: 1, to: 0.3 }, ease: 'Cubic.out' }, 1612);
    }
    this.later(240, () => { K.emit('wind', 'leaf', 'pop', ax + 120, ay, 8, 3); K.shake(140, 0.005); });
    es.forEach((v, i) => this.later(360 + i * 30, () => {
      if (!ok(v)) return;
      v.kick = { t: 0, dur: 0.5, px: v.eRef?.boss ? 22 : 56 };
      K.ring(v.c.x, v.c.y + 34, 56, th, { flat: 0.4, dur: 420, px: 3 });
      K.emit('wind', 'leaf', 'burst', v.c.x, v.c.y - 10, 5, 3);
      if (i < 4) this.sc.floatAt(v.c.x, v.c.y - 100, '↩ 되돌아가!', '#cfe8ff', 15, null);
    }));
    if (ev.cut) {
      const b = es.find((v) => v.eRef?.boss) ?? es[0];
      if (b) this.later(420, () => { K.star(b.c.x, b.c.y - 30, 90, this.th('light'), 380); K.ring(b.c.x, b.c.y + 34, 90, this.th('light'), { flat: 0.4, dur: 520, px: 3 }); this.sc.floatAt(b.c.x, b.c.y - 130, '기술 끊김!', '#fff08a', 26, 2); K.shake(200, 0.008); });
    }
  }
}

