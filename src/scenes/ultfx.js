import { facing, toward, wallSites, drawRampart } from './battleLine.js';
// 역할별 필살기 화면(2026-11-29). 규칙은 logic/ultimates.js, 값은 public/data/ultimates.json — 여기는 그리기만.
//  · 브루저: 도발(분노 표시) · 날려 보내기(화면 밖으로 휙 → 3초 뒤 쿵 착지) · 황금 방패 벽 · 창진 · 방석 쾅(충격파)
//  · 딜러:   연속 베기 · 낙뢰 · 관통 광선 · 여우불 회오리   (기존 신화급·키메라 연출 3단계 — 기 모으기·발동·타격 — 에 새 발동 모양으로 끼움)
//  · 서포터: 달 구멍 함정 · 끈끈이 장판 · 치유 장판 · 버프 깃발
// 모든 그림은 코드로 찍는 도트(굵은 외곽선, 외부 그림 없음). 장판·구멍·깃발·벽은 규칙 상태(state)를 매 프레임 읽어 그려서 게임 속도·멈춤과 늘 맞음.
// 동시에 터지는 큰 이펙트는 limits.maxBigFx개까지(넘으면 가벼운 연출 — 날려 보내기 같은 '규칙'은 가벼워도 그대로 그림).
import Phaser from 'phaser';
import { SkillFX } from './skillfx.js';

const PX = 3;
const hexs = (c) => '#' + c.toString(16).padStart(6, '0');
const ok = (v) => !!(v && v.c && v.c.scene);
const feet = (v) => v.c.y + 34;

export class UltFX {
  constructor(scene, cfg) {
    this.sc = scene; this.cfg = cfg ?? null;
    this.pending = new Map(); this.big = 0; this.walls = []; this.taunt = null; this.stats = { runs: 0, lite: 0, flights: 0 };
    this.gz = scene.add.graphics().setDepth(94);     // 땅 위(동물 뒤)
    this.gt = scene.add.graphics().setDepth(1598);   // 동물 앞
    this.healAt = new Map();
    window.__ultfx = this;   // 시험용
  }

  reset() {
    this.pending.clear();
    this.walls.length=0;
    this.taunt=null;
  }

  get on() { return !!this.cfg && this.cfg.enabled !== false; }
  get S() { return this.sc.state; }
  get K() { return this.sc.skfx; }
  th(name) { return this.K.theme(name); }

  // ---------- 사건 ----------
  onEvent(ev) {
    if (!this.on) return;
    switch (ev.type) {
      case 'ultFx': {
        if (!ev.fx) return;
        // Show the shield on the same combat tick its damage reduction starts.
        if(ev.fx.kind==='wall') this.startWall(ev.fx.dur ?? 4);
        // Several allies may cast before the first charge animation finishes.
        this.pending.set(ev.seq,ev);
        this.sc.time.delayedCall(2800, () => {
          if(this.pending.get(ev.seq)===ev)this.finish(ev.seq);
        });
        break;
      }
      case 'ultAwayBack': this.land(ev.eid); break;
      case 'ultResist': { const v = this.sc.eViews.get(ev.eid); if (ok(v)) { v.kick = { t: 0, dur: 0.3, px: 16 }; this.sc.floatAt(v.c.x, v.c.y - 104, '버텼다!', '#ffd84d', 17, 1); } break; }
      default: break;
    }
  }

  /** skillfx 발동 모양에서 부름: 이 필살기의 사건을 꺼내 그림 */
  release(kind, plan, ctx) {
    const ev=this.pending.get(ctx.seq);
    if(!ev || ev.fx?.kind!==kind){
      if(ctx.seq==null)return this.run({fx:{kind,uid:null},name:''},{plan,ctx},false);
      return;
    }
    this.pending.delete(ctx.seq);
    return this.run(ev,{plan,ctx},false);
  }

  // Lite plans skip the release animation. Land their effect with the hit.
  finish(seq){
    const ev=this.pending.get(seq);
    if(!ev)return;
    this.pending.delete(seq);
    this.run(ev,null,true);
  }

  /** 시그니처 필살기(ultField.js)가 그림을 맡을 때: 옛 그림 없이 규칙이 바꾼 것만 화면에 옮김(날려 보내기·도발·방패 벽) */
  settle(kind, seq) {
    const ev = this.pending.get(seq); if (!ev) return; this.pending.delete(seq); if (ev.fx?.kind !== kind) return; const fx = ev.fx; this.stats.runs++;
    const cv = this.caster({ uid: fx.uid }), x = cv?.c?.x ?? 300, d = this.sc.ultField?.dirOf(fx.uid) ?? facing(cv);      // 들소는 적을 지나쳐 달리므로 지금 자리가 아니라 돌진한 쪽으로 날림
    if (kind === 'launch') { this.eviews(fx.eids).forEach((v, i) => this.sc.time.delayedCall(i * 60, () => this.flyAway(v, i, d))); for (const b of this.eviews(fx.bosses)) b.kick = { t: 0, dur: .35, px: 18 * d }; }
    else if (kind === 'taunt') { this.taunt = { uid: fx.uid, until: this.S.time + (fx.dur ?? 3) }; for (const v of this.eviews(fx.enemies)) v.kick = { t: 0, dur: .25, px: 8 * toward(x, v.c.x) }; }
    else if (kind === 'wall' && !this.walls.length) this.startWall(fx.dur ?? 4);
  }

  beginBig() {
    const max = this.cfg?.limits?.maxBigFx ?? 2;
    if (this.big >= max) { this.stats.lite++; return false; }
    this.big++; this.sc.time.delayedCall(1100, () => { this.big = Math.max(0, this.big - 1); });
    return true;
  }

  caster(ev) { return ev.uid != null ? this.sc.uViews.get(ev.uid) : null; }
  eviews(ids) { return (ids ?? []).map((id) => this.sc.eViews.get(id)).filter(ok); }

  run(ev, extra, late) {
    const fx = ev.fx; if (!fx) return;
    this.stats.runs++;
    const big = this.beginBig();
    const cv = this.caster({ uid: fx.uid });
    const plan = extra?.plan ?? null;
    const themeOf = { launch: 'earth', taunt: 'fire', wall: 'gold', spears: 'amber', quake: 'water', pit: 'moon', sticky: 'amber', healField: 'light', flag: 'sound', slash: 'moon', thunder: 'thunder', beam: 'fire', whirl: 'foxfire' };
    const th = this.th(plan?.theme ?? (fx.kind === 'whirl' && fx.species === 'snake' ? 'water' : themeOf[fx.kind]) ?? 'light');   // 뱀 회오리는 물빛(여우불 아님)
    const at = cv ? [cv.c.x, cv.c.y] : [300, 420];
    const tg = this.eviews(fx.eids ?? (fx.eid != null ? [fx.eid] : []));
    const M = { launch: this.fLaunch, taunt: this.fTaunt, wall: this.fWall, spears: this.fSpears, quake: this.fQuake, pit: this.fPit, sticky: this.fSticky, healField: this.fHeal, flag: this.fFlag, slash: this.fSlash, thunder: this.fThunder, beam: this.fBeam, whirl: this.fWhirl }[fx.kind];
    try { M?.call(this, { ev, fx, cv, at, tg, th, big, plan, late }); } catch (e) { console.warn('ultfx', fx.kind, e); }
  }

  // ---------- 조각 도구 ----------
  /** 도트 막대(외곽선 + 색) */
  blk(g, x, y, w, h, fill, line = 0x1a1020) { g.fillStyle(line, 1).fillRect(x - PX, y - PX, w + PX * 2, h + PX * 2); g.fillStyle(fill, 1).fillRect(x, y, w, h); }
  puffs(x, y, n = 5, th = null) { this.K.emit(th ? 'earth' : 'earth', 'pix', 'pop', x, y, n, 3); }

  // ---------- 브루저 ----------
  /** 날려 보내기: 들소가 돌진해 땅을 울리면 앞줄 적이 빙글빙글 화면 밖으로, 3초 뒤 하늘에서 쿵 */
  fLaunch({ fx, cv, at, tg, th, big }) {
    const sc = this.sc;
    const forward=toward(at[0],tg[0]?.c.x,facing(cv));
    if (cv) cv.lunge = { t: 0, dur: 0.42, reach: 70*forward };
    const ty = tg[0] ? tg[0].c.y : at[1];
    if (big) {
      for (let i = 0; i < 3; i++) this.K.ring(at[0] + forward*(40 + i * 90), ty + 34, 60 + i * 26, th, { flat: 0.35, dur: 460, delay: i * 70, px: 3, depth: 40 });
      this.K.emit('earth', 'rock', 'burst', at[0] + forward*50, ty + 26, 7, 3);
      this.K.crack(at[0] + forward*30, ty + 36, at[0] + forward*340, ty + 40, th);
      this.K.shake(260, 0.007);
    }
    tg.forEach((v, i) => sc.time.delayedCall(150 + i * 90, () => this.flyAway(v, i,toward(at[0],v.c.x,forward))));
    for (const id of fx.bosses ?? []) { const b = sc.eViews.get(id); if (ok(b)) { b.kick = { t: 0, dur: 0.35, px: 18*toward(at[0],b.c.x,forward) }; this.K.ring(b.c.x, b.c.y + 34, 50, th, { flat: 0.4, dur: 380, px: 3 }); } }
  }
  flyAway(v, i, forward=1) {
    if (!ok(v) || v.away) return;
    const e = v.eRef; if (!e || !((e.awayLeft ?? 0) > 0)) return;
    this.stats.flights++;
    v.away = true; v.awayDir=forward;
    v.rig?.inst?.play?.(v.rig.inst.anims.hit ? 'hit' : 'idle');
    const sx = v.c.x, sy = v.c.y, dir = i % 2 ? -0.35 : 0.1;
    this.K.emit('earth', 'pix', 'pop', sx, sy + 20, 6, 3);
    this.K.emit('gold', 'star', 'burst', sx, sy - 20, 4, 3);
    const trail = this.sc.time.addEvent({ delay: 45, loop: true, callback: () => { if (!ok(v) || !v.away) { trail.remove(); return; } this.K.emit('light', 'star', 'pop', v.c.x, v.c.y, 1, 2); } });
    this.sc.tweens.add({ targets: v.c, x: sx + forward*(560 + i * 90), y: sy - 430 + dir * 60, angle: 720 * (i % 2 ? -1 : 1), alpha: 0, duration: 560, ease: 'Cubic.out',
      onComplete: () => { trail.remove(); if (ok(v)) { v.c.setVisible(false); v.c.setAngle(0); } } });
    if (i === 0) this.sc.floatAt(sx + 40, sy - 110, '휘이이잉~', '#ffe066', 22, 1);
  }
  land(eid) {
    const v = this.sc.eViews.get(eid);
    if (!ok(v) || !v.away) return;
    const e = v.eRef, home = [v.baseX ?? v.c.x, v.baseY ?? v.c.y];
    if (!e || e.hp <= 0) { v.away = false; v.c.setVisible(true).setAlpha(1); return; }
    this.sc.tweens.killTweensOf(v.c);
    v.c.setPosition(home[0] + (v.awayDir??1)*140, home[1] - 440).setAngle(-360).setAlpha(1).setVisible(true);
    this.K.emit('light', 'star', 'rise', home[0] + (v.awayDir??1)*140, 90, 4, 3);
    this.sc.tweens.add({ targets: v.c, x: home[0], y: home[1], angle: 0, duration: 420, ease: 'Quad.in',
      onComplete: () => {
        v.away = false;
        if (!ok(v)) return;
        v.kick = { t: 0, dur: 0.3, px: -12*(v.awayDir??1) };
        this.K.emit('earth', 'pix', 'pop', home[0], home[1] + 30, 8, 3);
        this.K.ring(home[0], home[1] + 34, 52, this.th('earth'), { flat: 0.4, dur: 360, px: 3 });
        this.sc.cameras.main.shake(110, 0.004);
        this.sc.floatAt(home[0], home[1] - 100, '쿵!', '#ffd0a0', 20, 1);
      } });
  }

  /** 도발: 으르렁 고리 + 모든 적 머리에 화난 표시(규칙이 도는 동안) */
  fTaunt({ fx, cv, at, tg, th, big }) {
    const s = this.S;
    this.taunt = { uid: fx.uid, until: s.time + (fx.dur ?? 3) };
    for (let i = 0; i < (big ? 3 : 1); i++) this.K.ring(at[0], at[1] + 34, 150 + i * 40, th, { flat: 0.5, dur: 520, delay: i * 120, px: 3, from: 0.2, depth: 40 });
    this.K.emit('fire', 'ember', 'burst', at[0], at[1] - 20, big ? 10 : 4, 3);
    if (cv) cv.lunge = { t: 0, dur: 0.3, reach: 16*facing(cv) };
    this.K.shake(160, 0.004);
    for (const id of fx.enemies ?? []) { const v = this.sc.eViews.get(id); if (ok(v)) v.kick = { t: 0, dur: 0.25, px: 8*toward(at[0],v.c.x) }; }
  }

  startWall(dur) {
    const until=this.S.time+dur;
    const active=this.walls.find(w=>w.until>this.S.time);
    if(active) active.until=Math.max(active.until,until);
    else this.walls=[{born:this.sc.time.now,until}];
  }

  fWall({ fx, cv, at, th, big }) {
    if (!this.walls.length && fx.uid == null) this.startWall(fx.dur ?? 4);
    if (big) {
      this.K.ring(at[0],at[1]+34,120,th,{flat:.4,dur:460,px:3});
      for(const site of wallSites(this.sc))this.K.emit('gold','shard','rise',site.x,site.y-18,8,3);
      this.K.shake(180,.005);
    }
    if (cv) cv.lunge = { t:0,dur:.3,reach:18*facing(cv) };
  }

  /** 창진: 앞줄 적 발밑에서 창이 솟음 */
  fSpears({ fx, tg, th, big }) {
    const list = this.eviews(fx.all ?? []);
    tg.forEach((v, i) => {
      const x = v.c.x, y = feet(v);
      for (const dx of [-26, -9, 9, 26]) {
        this.K.draw(x + dx, y, (g) => {
          g.fillStyle(0x1a1020, 1).fillRect(-4, -92, 8, 92); g.fillStyle(0x8a5a2b, 1).fillRect(-2, -88, 4, 88);
          g.fillStyle(0x1a1020, 1).fillTriangle(-9, -86, 9, -86, 0, -116); g.fillStyle(0xdfe6ee, 1).fillTriangle(-6, -88, 6, -88, 0, -108);
        }, { scaleY: { from: 0.05, to: 1 }, alpha: { from: 1, to: 0 }, duration: 900, delay: i * 70 + (dx + 26) * 2, ease: 'Back.out' }, 1597);
      }
      if (big) this.K.emit('amber', 'pix', 'pop', x, y, 6, 3);
    });
    if (big) for (const v of list.slice(0, 5)) this.K.ring(v.c.x, feet(v), 40, th, { flat: 0.4, dur: 380, px: 3 });
    this.K.shake(150, 0.004);
  }

  /** 방석 쾅: 개구리가 내려앉아 퍼지는 충격파와 갈라진 땅 */
  fQuake({ fx, cv, at, tg, th, big }) {
    const dir=toward(at[0],tg[0]?.c.x,facing(cv));
    if (cv) cv.lunge = { t: 0, dur: 0.4, reach: 30*dir };
    for (let i = 0; i < (big ? 4 : 2); i++) this.K.ring(at[0] + dir*30, at[1] + 34, 80 + i * 70, th, { flat: 0.32, dur: 560, delay: i * 90, px: 3, from: 0.2, to: 1.8, depth: 40 });
    if (big) { this.K.crack(at[0], at[1] + 38, at[0] + dir*420, at[1] + 44, th); this.K.crack(at[0], at[1] + 30, at[0] + dir*340, at[1] + 70, th); this.K.emit('water', 'drop', 'burst', at[0] + dir*20, at[1], 10, 3); }
    this.K.shake(260, 0.007);
    tg.forEach((v, i) => this.sc.time.delayedCall(120 + i * 60, () => { if (ok(v)) { v.kick = { t: 0, dur: 0.35, px: 22*toward(at[0],v.c.x,dir) }; this.K.emit('water', 'drop', 'burst', v.c.x, v.c.y, 4, 3); } }));
  }

  // ---------- 서포터 ----------
  /** 달 구멍: 적 발밑이 꺼지며 구멍(규칙이 도는 동안 그림)·흙먼지 */
  fPit({ tg, th, big }) {
    tg.forEach((v, i) => {
      const x = v.c.x, y = feet(v);
      this.sc.time.delayedCall(i * 90, () => {
        this.K.ring(x, y, 60, th, { flat: 0.4, dur: 420, px: 3 });
        this.K.emit('earth', 'rock', 'burst', x, y, big ? 6 : 3, 3);
        this.K.emit('moon', 'star', 'rise', x, y - 10, 3, 3);
      });
    });
    if (tg[0]) this.sc.floatAt(tg[0].c.x, tg[0].c.y - 108, '허우적~', '#cfd8ff', 20, 1);
    this.K.shake(120, 0.003);
  }

  /** 끈끈이: 분신 연기 + 적 발밑에 번지는 장판(규칙이 도는 동안 그림) */
  fSticky({ fx, cv, at, th, big, plan, ev }) {
    const s = this.S;
    if (plan) try { this.K.r_clones(plan, { at, targets: this.eviews(this.S.enemies.filter((e) => e.hp > 0).map((e) => e.eid)).slice(0, 3).map((v) => [v.c.x, v.c.y]), allies: [] }, th); } catch { /* */ }
    for (const e of s.enemies) { const v = this.sc.eViews.get(e.eid); if (e.hp > 0 && ok(v)) { this.K.emit('amber', 'drop', 'burst', v.c.x, feet(v), big ? 3 : 1, 3); this.K.ring(v.c.x, feet(v), 46, th, { flat: 0.4, dur: 360, px: 3 }); } }
  }

  /** 치유 장판: 빛기둥과 퍼지는 고리(장판은 규칙이 도는 동안 그림) */
  fHeal({ cv, at, th, big }) {
    for (let i = 0; i < (big ? 3 : 1); i++) this.K.ring(at[0], at[1] + 34, 90 + i * 70, th, { flat: 0.4, dur: 560, delay: i * 110, px: 3, from: 0.3, to: 2 });
    this.K.column(at[0], at[1] + 34, 200, 34, th, 520);
    this.K.emit('light', 'cross', 'rise', at[0], at[1], big ? 8 : 3, 3);
  }

  /** 버프 깃발: 깃발이 꽂히고 음표가 튐 */
  fFlag({ cv, at, th, big }) {
    this.K.ring(at[0], at[1] + 34, 110, th, { flat: 0.4, dur: 480, px: 3 });
    this.K.emit('sound', 'note', 'rise', at[0], at[1] - 30, big ? 8 : 3, 3);
    this.K.emit('gold', 'star', 'burst', at[0] - 40, at[1] - 40, 5, 3);
    if (cv) cv.lunge = { t: 0, dur: 0.3, reach: 12 };
  }

  // ---------- 딜러 ----------
  slashMark(x, y, ang, th, len = 130, delay = 0, w = 1) {
    return this.K.draw(x, y, (g) => {
      const pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push({ x: (k - 0.5) * len, y: Math.sin(k * Math.PI) * -22 }); }
      g.lineStyle(14 * w, th.o, 1).strokePoints(pts); g.lineStyle(9 * w, th.c[1], 1).strokePoints(pts); g.lineStyle(3 * w, th.c[0], 1).strokePoints(pts);
      g.setAngle(ang);
    }, { scaleX: { from: 0.15, to: 1.15 }, alpha: { from: 1, to: 0 }, duration: 300, delay, ease: 'Cubic.out' }, 1620);
  }
  /** 연속 베기: 한 적을 다섯 번, 마지막은 X자 */
  fSlash({ fx, cv, tg, th, big }) {
    const v = tg[0] ?? this.sc.eViews.get(fx.eid); if (!ok(v)) return;
    const n = fx.n ?? 5, dir=toward(cv?.c.x ?? 0,v.c.x);
    if (cv) cv.lunge = { t: 0, dur: 0.5, reach: dir*Math.min(88,Math.max(20,Math.abs(v.c.x-cv.c.x)-76)) };
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      this.sc.time.delayedCall(i * 95, () => {
        if (!ok(v)) return;
        const x=v.c.x,y=v.c.y-24,a = dir*(last ? -40 : [-28, 24, -12, 34][i % 4]);
        this.slashMark(x + (i % 2 ? 8 : -8), y + (i % 3) * 6, a, th, last ? 190 : 130, 0, last ? 1.3 : 1);
        if (last) this.slashMark(x, y, dir*40, th, 190, 40, 1.3);
        this.K.emit('moon', 'pix', 'pop', x, y, big ? 4 : 2, 3);
        v.kick = { t: 0, dur: 0.1, px: dir*(8 + i * 2) };
        if (i % 2 === 0) this.sc.cameras.main.shake(60, 0.002);
      });
    }
    this.sc.time.delayedCall(n * 95 + 40, () => { if (!ok(v)) return; this.K.star(v.c.x, v.c.y-24, 60, th); this.K.shake(160, 0.006); this.K.flash(th, 0.18); });
  }

  /** 낙뢰: 하늘에서 번개가 서로 다른 적에게 */
  fThunder({ tg, th, big }) {
    tg.forEach((v, i) => this.sc.time.delayedCall(i * 140, () => {
      if (!ok(v)) return;
      const x = v.c.x, y = v.c.y - 10;
      this.K.bolt(x + 30, 20, x, y, th, 4); if (big) this.K.bolt(x - 24, 10, x, y, th, 3);
      this.K.draw(x, feet(v), (g) => { g.fillStyle(0x1a1020, 0.55).fillEllipse(0, 0, 100, 28); g.lineStyle(4, th.c[1], 1).strokeEllipse(0, 0, 100, 28); }, { scale: { from: 0.4, to: 1.4 }, alpha: { from: 1, to: 0 }, duration: 520 }, 41);
      this.K.star(x, y - 8, 56, th, 300);
      this.K.emit('thunder', 'star', 'burst', x, y, big ? 6 : 3, 3);
      this.K.shake(120, 0.005);
      if (i === 0) this.K.flash(th, 0.22);
      v.kick = { t: 0, dur: 0.15, px: 10 };
    }));
  }

  /** 관통 광선은 맞은 대상 쪽으로 발사한다. 양쪽에 대상이 있으면 나눠 쏜다. */
  fBeam({ cv, at, tg, th, big }) {
    const origin=at[0], y=at[1]-18;
    const sides=new Set(tg.map(v=>toward(origin,v.c.x,facing(cv))));
    if(!sides.size)sides.add(facing(cv));
    for(const dir of sides){
      const group=tg.filter(v=>toward(origin,v.c.x,facing(cv))===dir);
      const x0=origin+dir*18;
      const far=group.sort((a,b)=>dir*(b.c.x-a.c.x))[0];
      const dx=dir*Math.max(96,Math.abs((far?.c.x??(x0+dir*240))-x0)+68);
      const dy=(far?.c.y??at[1])-at[1], len=Math.hypot(dx,dy);
      this.K.draw(x0,y,g=>{
        g.setRotation(Math.atan2(dy,dx));
        for(const [h,col] of [[23,th.o],[18,th.c[2]],[11,th.c[1]],[5,th.c[0]]])
          g.fillStyle(col,1).fillRect(0,-h,len,h*2);
        g.fillStyle(th.c[0],1).fillCircle(0,0,25);
      },{scaleY:{from:.1,to:1,duration:140},alpha:{from:1,to:0},duration:480,ease:'Cubic.out'},1620);
      this.K.star(x0,y,64,th,360);
      for(const v of group){
        const {x,y:Y}=v.c;
        this.K.emit('fire','ember','burst',x,Y-18,big?6:3,3);
        this.K.star(x,Y-18,48,th,280);
        v.kick={t:0,dur:.18,px:dir*14};
      }
    }
    this.K.shake(260,.006); this.K.flash(th,.2);
  }

  /** 여우불 회오리: 적 무리 한가운데 불꽃 회오리 */
  fWhirl({ fx, tg, th, big }) {
    if (!tg.length) return;
    const cx = tg.reduce((a, v) => a + v.c.x, 0) / tg.length, cy = tg.reduce((a, v) => a + feet(v), 0) / tg.length;
    const g = this.sc.add.graphics().setDepth(1615);
    const dur = big ? 900 : 600;
    this.sc.tweens.addCounter({ from: 0, to: 1, duration: dur, onUpdate: (tw) => {
      const k = tw.getValue(); g.clear();
      const grow = Math.min(1, k * 4), fade = k > 0.75 ? (1 - k) / 0.25 : 1;
      for (let i = 0; i < 9; i++) {
        const h = i * 20 * grow, r = (22 + i * 9) * grow, ph = k * 14 + i * 0.7, ox = Math.sin(ph) * r * 0.35;
        g.lineStyle(10, th.o, fade).strokeEllipse(cx + ox, cy - h, r * 2, r * 0.5);
        g.lineStyle(5, th.c[i % 2 ? 1 : 2], fade).strokeEllipse(cx + ox, cy - h, r * 2, r * 0.5);
      }
    }, onComplete: () => g.destroy() });
    this.K.emit(fx?.species === 'snake' ? 'water' : 'foxfire', 'wisp', 'rise', cx, cy, big ? 10 : 4, 3);
    for (const v of tg) { v.kick = { t: 0, dur: 0.25, px: 8*toward(cx,v.c.x) }; this.K.emit('fire', 'ember', 'burst', v.c.x, v.c.y, 2, 3); }
    this.K.shake(240, 0.005);
  }

  // ---------- 매 프레임: 상태를 읽어 그리는 것들 ----------
  update() {
    const g = this.gz, t = this.gt;
    g.clear(); t.clear();
    const sc = this.sc, s = this.S;
    if (!this.on || !s || s.phase !== 'fight') { this.walls.length = 0; this.taunt = null; return; }
    const now = sc.time.now, th = this.th.bind(this), F = sc.ultField, art = (n) => !!F?.has(n);   // 새 그림이 있으면 구멍·장판·깃발은 ultField.marks가 그림
    if (F?.before('rabbit', 'monkey', 'rooster', 'grasshopper')) return this.standing(g, t, now);
    // 구멍(함정): 발밑이 파이고 허우적
    for (const e of s.enemies) {
      if (!(e.pitLeft > 0) || e.hp <= 0) continue;
      const v = sc.eViews.get(e.eid); if (!ok(v) || v.away) continue;
      const x = v.c.x, y = feet(v), sw = 1 + Math.sin(now / 80 + e.eid) * 0.05;
      if (!art('hole')) { g.fillStyle(0x1a1020, 1).fillEllipse(x, y, 98 * sw, 34); g.fillStyle(0x4a3220, 1).fillEllipse(x, y, 84 * sw, 26); g.fillStyle(0x0a0610, 1).fillEllipse(x, y + 2, 64 * sw, 18);
      g.lineStyle(3, 0x8d7a5a, 1).strokeEllipse(x, y, 98 * sw, 34); }
      v.c.setAngle(Math.sin(now / 70 + e.eid) * 9).setScale(v.c.scaleX, v.c.scaleY * 0.82);
      if (Math.random() < 0.08) this.K.emit('earth', 'pix', 'pop', x + Phaser.Math.Between(-26, 26), y, 1, 2);
    }
    for (const z of s.ultZones ?? []) {
      const k = Math.min(1, (z.dur - z.left) / 0.3, z.left / 0.5);   // 나타나고 사라지는 부드러움
      if (z.kind === 'sticky') {
        for (const e of s.enemies) {
          if (e.hp <= 0 || (e.awayLeft ?? 0) > 0) continue;
          const v = sc.eViews.get(e.eid); if (!ok(v)) continue;
          if (art('goo')) continue;
          const x = v.c.x, y = feet(v), w = 110 + Math.sin(now / 240 + e.eid) * 6;
          g.fillStyle(0x3a2208, 0.9 * k).fillEllipse(x, y, w + 8, 36); g.fillStyle(0xc98a1b, 0.85 * k).fillEllipse(x, y, w, 28); g.fillStyle(0xf2c24e, 0.9 * k).fillEllipse(x - 10, y - 3, w * 0.5, 12);
          for (let i = 0; i < 3; i++) { const b = ((now / 600 + i * 0.33 + e.eid) % 1); g.fillStyle(0xffe08a, (1 - b) * k).fillCircle(x - 28 + i * 28, y - 4 - b * 16, 3 + (i % 2)); }
          if (Math.random() < 0.015) this.K.emit('amber', 'drop', 'pop', x + Phaser.Math.Between(-30, 30), y - 6, 1, 2);
        }
      } else if (z.kind === 'healField') {
        const us = s.field.filter((u) => !u.down && !u.resting).map((u) => sc.uViews.get(u.uid)).filter(ok);
        if (!us.length) continue;
        const cx = us.reduce((a, v) => a + v.c.x, 0) / us.length, cy = us.reduce((a, v) => a + feet(v), 0) / us.length;
        g.fillStyle(0x9cff9a, 0.05 * k).fillEllipse(cx, cy, 420, 190); g.lineStyle(2, 0xfff2a8, 0.4 * k).strokeEllipse(cx, cy, 420, 190);   // 전투 화면을 가리지 않게 아주 옅은 테두리만(선생님 '초록 타원이 캐릭터를 가림')
        for (const v of us) {
          const y = feet(v);
          g.lineStyle(2, 0xfff2a8, 0.55 * k).strokeEllipse(v.c.x, y, 78 + Math.sin(now / 160) * 6, 24);
          if (now - (this.healAt.get(v.c) ?? 0) > 420) { this.healAt.set(v.c, now); this.K.emit('light', 'cross', 'rise', v.c.x + Phaser.Math.Between(-18, 18), y - 8, 1, 2); }
        }
      } else if (z.kind === 'flag') {
        const bv = sc.uViews.get(z.by); if (!ok(bv)) continue;
        if (!art('flag')) this.drawFlag(t, bv.c.x - 52, feet(bv), now, k);
        if (now - (this.healAt.get('f' + z.id) ?? 0) > 500) { this.healAt.set('f' + z.id, now); this.K.emit('sound', 'note', 'rise', bv.c.x - 40, feet(bv) - 80, 1, 2); }
      }
    }
    this.standing(g, t, now);
  }
  /** 방패 벽과 도발 표시 */
  standing(g, t, now) {
    const sc = this.sc, s = this.S;
    this.walls = this.walls.filter((w) => s.time < w.until);
    for (const w of this.walls) this.drawWall(g, w, now, s.time);
    // 도발: 적 머리에 화난 표시 + 도발한 동물 발밑 붉은 고리
    if (this.taunt && s.time < this.taunt.until) {
      const left = this.taunt.until - s.time;
      const bv = sc.uViews.get(this.taunt.uid);
      if (ok(bv)) { t.lineStyle(4, 0xff5a3a, Math.min(1, left)).strokeEllipse(bv.c.x, feet(bv), 96 + Math.sin(now / 90) * 8, 28); }
      for (const e of s.enemies) {
        if (e.hp <= 0 || (e.awayLeft ?? 0) > 0) continue;
        const v = sc.eViews.get(e.eid); if (!ok(v)) continue;
        this.drawAngry(t, v.c.x, v.c.y - 92 + Math.sin(now / 110 + e.eid) * 3, Math.min(1, left * 2));
      }
    } else this.taunt = null;
  }

  drawAngry(g, x, y, a) {   // 도트 '!' (붉은 마름모 + 느낌표)
    this.blk(g, x - 3, y - 15, 6, 15, 0xff4a3a); this.blk(g, x - 3, y + 3, 6, 6, 0xff4a3a);
    g.fillStyle(0xffd0c0, a).fillRect(x - 1, y - 12, 2, 8);
  }

  drawFlag(g, x, yFeet, now, k) {
    const grow = Math.min(1, k * 1.6), H = 96 * grow;
    this.blk(g, x - 2, yFeet - H, 6, H, 0x8a5a2b);
    this.blk(g, x - 6, yFeet - 4, 14, 6, 0x5a3a1b);
    const top = yFeet - H;
    for (let i = 0; i < 6; i++) {
      const wav = Math.sin(now / 130 + i * 0.9) * 3 * (i / 5 + 0.3);
      this.blk(g, x + 4 + i * 9, top + 2 + wav, 9, 30 * grow, i % 2 ? 0xe5484d : 0xf6c445);
    }
    g.fillStyle(0xfff2a8, 1).fillRect(x + 22, top + 12 + Math.sin(now / 130 + 2) * 2, 9, 9);
    g.fillStyle(0xffd84d, 1).fillTriangle(x - 2, top - 3, x + 6, top - 3, x + 2, top - 14);
  }

  drawWall(g, w, now, tNow) {
    const rise=Math.min(1,(now-w.born)/320);
    const alpha=Math.min(1,(w.until-tNow)/.42);
    for(const site of wallSites(this.sc))drawRampart(g,site,rise,alpha,now);
  }
}

/** 새 발동 모양을 SkillFX 에 끼워 넣음(기존 모양 r_* 은 그대로) */
function installUltReleases(SkillFX) {
  const map = { u_taunt: 'taunt', u_launch: 'launch', u_wall: 'wall', u_spears: 'spears', u_quake: 'quake', u_pit: 'pit', u_sticky: 'sticky', u_heal: 'healField', u_flag: 'flag', u_slash: 'slash', u_thunder: 'thunder', u_beam: 'beam', u_whirl: 'whirl' };
  for (const [name, kind] of Object.entries(map)) {
    SkillFX.prototype['r_' + name] = function (plan, ctx) { const u = this.sc.ultfx; if (u) u.release(kind, plan, ctx); else this.r_slam(plan, ctx, this.theme(plan.theme)); };
  }
}

installUltReleases(SkillFX);
