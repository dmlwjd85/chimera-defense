// 덱 대결 한 판 '하늘섬'(2026-12-26 "내가 고른 동물로 프로게이머들이 짧은 롤 한판을 하는 걸 보는 느낌으로… 내가 훈수를 두는 전략 한 수" → "그건 덱대결에 넣자").
// 밴픽(proDraft) → 다리 세 갈래 → 윗길·아랫길이 차례로 무너짐 → 가운데 한타 → 수정. 싸움은 logic/pro/sim.js가 0.05초씩 정하고, 여기는 보여 주기만 함.
// start 자료: { duel: { code, foe, name, ladder?: { id, target }, live?: { code, role, seed, host, names } } } (연전 장면이 받던 것과 같음)
import Phaser from 'phaser';
import { turnEnd, turnStart } from '../../logic/playTurn.js';
import { buildData, pairKey } from '../../logic/data.js';
import { writeSave } from '../../logic/meta.js';
import { bfOf } from '../../logic/battlefield.js';
import { myDuelDeck, myDuelBench, duelCompanion } from '../../logic/duel.js';
import { companionInst } from '../../logic/gauntlet.js';
import { reportFight } from '../../net/ladder.js';
import { watchRoom, patchRoom, myUid } from '../../net/duelRoom.js';
import { queueMotionSheets, dropMotionSheets, unitRig } from '../rigs.js';
import { queueShots } from '../shots.js';
import { titleStyle } from '../ui.js';
import { sfx, warmSfx } from '../sfx.js';
import { vibe } from '../feel.js';
import { KIT, T } from '../../logic/pro/kit.js';
import { TOWER_X, LANE, laneY, CORE } from '../../logic/pro/map.js';
import { makeMatch, step, winProb, visible, up, power } from '../../logic/pro/sim.js';
import { lookForAsk, lookJobs, lookOne, rate, cpuPick, grade, answer } from '../../logic/pro/advice.js';
import { roster, makeDraft } from '../../logic/pro/draft.js';
import { lineOf, Booth } from '../../logic/pro/cast.js';
import LAND from './landMeta.js';
import { ProFx, queueFx, dropFx, fireFx, zoneFx } from './proFx.js';
import META from './fxMeta.js';
import { StageLoad } from '../stageLoad.js';
import { ProUnit, TEAM } from './proUnit.js';
import { ProHud, sc_ui } from './proHud.js';
import { ProDraft } from './proDraft.js';
import { showResult } from './proResult.js';

const SPEEDS = [1, 1.5, 2], clamp = Phaser.Math.Clamp, now = () => performance.now();
export default class ProScene extends Phaser.Scene {
  constructor() { super('Pro'); }
  init(d) { this.duel = d?.duel ?? null; this.S = null; this.V = []; this.draft = null; this.uiOn = false; this.uiCam = null; this.leaving = false; this.done = false; for (const k of ['over', 'overSlow', 'recorded', 'win', 'eye', 'spotV', 'answ', 'lk', 'lkDone', 'orbV', 'orbR', 'orbM', 'room', 'sent', 'laneTw', 'dustEv', 'hud', 'slowT', 'fl']) this[k] = null;   // 장면은 다시 쓰이므로 지난 판 것을 모두 비움
    this.dead = []; this.speed = this.registry.get('proSpeed') ?? 1; this.live = d?.duel?.live ? { ...d.duel.live } : null; }
  preload() {
    const half = globalThis.__artHalf ? 'm/' : ''; for (const k of ['sky', 'land', 'bits']) if (!this.textures.exists('pro-' + k)) this.load.image('pro-' + k, `assets/pro/${half}${k}.webp`); this.bitK = globalThis.__artHalf ? 1 : 2; queueShots(this); try { queueMotionSheets(this, ['en_wisp'], false); } catch (e) { console.warn('wisp', e); } queueFx(this, ['rabbit']);
  }

  create() {
    turnStart();
    const D = (this.D = buildData(this.registry.get('raw'))), save = (this.save = this.registry.get('save')), L = this.live, foe = this.duel.foe; this.BF = bfOf(D.battlefield); save.duel ??= { wins: 0, losses: 0, foes: {}, plan: 'front' };
    this.events.once('shutdown', () => this.bye()); this.cameras.main.setBackgroundColor('#2a2348'); this.me = L ? (L.role === 'host' ? 0 : 1) : 0;
    this.names = L ? L.names.map((n, i) => `${n}${i === this.me ? ' (나)' : ''}`) : [save.ladderName || '우리 팀', this.duel.name ?? '친구 팀']; const mine = L ? L.host : null;
    const decks = [mine ? mine.deck.map((u) => u.id) : myDuelDeck(save, D).map((u) => u.id), foe.deck.map((u) => u.id)], bench = [mine ? mine.bench ?? [] : myDuelBench(save, D), foe.bench ?? []];
    this.jokers = [this.jokerOf(mine ? mine.companion : duelCompanion(save, D)), this.jokerOf(foe.companion)]; this.seed = L ? L.seed : 1 + Math.floor(Math.random() * 9e8); this.prey = D.config.duel?.prey ?? {}; this.mix = (a, b) => { const r = D.recipeByPair[pairKey(a, b)]; return r ? { id: r.id, name: r.name } : null; }; this.kinds = Object.fromEntries(D.units.map((u) => [u.id, u.name]));
    for (const k of ['sky', 'land', 'bits']) this.textures.get('pro-' + k).setFilter(Phaser.Textures.FilterMode.NEAREST); this.sky = this.add.image(640, 360, 'pro-sky').setDisplaySize(1300, 731).setDepth(-50); this.sky2 = this.add.image(640, 360 + 730, 'pro-sky').setDisplaySize(1300, 731).setFlipY(true).setDepth(-51); this.stage0 = this.add.image(640, 360, 'pro-land').setDisplaySize(1280, 720).setDepth(-40); warmSfx?.(['slam', 'roar', 'howl', 'bolt', 'fire', 'magic', 'heal', 'shield', 'evolve', 'slash', 'kill', 'bigKill']);
    this.coach = []; this.booth = new Booth(); this.fx = null; this.pfx = new ProFx(this); new StageLoad(this, () => !!this.S && !this.done);   // 화면 관리: 기기가 버거우면 되풀이되는 이펙트만 덜 냄
    this.draft = new ProDraft(this, { d: makeDraft([roster(decks[0], bench[0]), roster(decks[1], bench[1])], this.seed, this.prey), me: this.me, cpu: !L, send: (k, v) => this.sendDraft(k, v), gone: () => this.gone(), done: (p) => this.lineup(p) });
    if (L) { watchRoom(L.code, (r) => this.onRoom(r)).then((off) => { if (this.sys.isActive()) L.off = off; else off?.(); }); }
    if (typeof window !== 'undefined') window.__pro = this;
  }
  jokerOf(c) { if (!c || !companionInst(this.D, c)) return null; const r = c.kind === 'chimera' ? this.D.recipeById[c.id] : null, u = this.D.unitById[c.id], P = r ? [...r.parts].sort((a, b) => (KIT[b].job === 'tank') - (KIT[a].job === 'tank')) : [c.id]; return KIT[P[0]] ? { kind: c.kind, id: c.id, sp: P[0], with: P[1] ?? null, grade: c.grade ?? 1, name: r ? r.name : u.stageNames?.spirit ?? u.name } : null; }

  // ---------- 실시간(두 기기) ----------
  sendDraft(k, v) { const h = this.me ? 'g' : 'h'; patchRoom(this.live.code, k === 'ban' ? { ['ban.' + h]: v } : { ['pk.' + v.n]: v.id }); }
  onRoom(r) { if (!this.sys?.isActive() || !r) return; this.room = r; if (r.left && !this.done && !this.recorded) { this.gone(r.left !== myUid()); return; } if (this.draft && !this.draft.over) this.draft.sync(r); }
  /** 한쪽이 나감(win = 내가 남음). 답이 너무 오래 없는 친구도 나간 것으로 적음 → 그 기기에도 알려짐 */
  gone(win = true) { if (this.done || this.leaving || this.recorded) return; this.done = true; this.record(win); if (win && !this.room?.left) patchRoom(this.live.code, { left: this.room?.[this.me ? 'host' : 'guest']?.uid ?? 'x' }); const say = win ? '친구가 나갔어요' : '연결이 오래 끊겼어요'; this.ui(() => { this.add.rectangle(640, 360, 1280, 720, 0x120a18, 0.7).setDepth(4000); this.add.text(640, 340, `${say}. ${win ? '승리!' : '이번 판은 졌어요'}`, titleStyle(44, win ? '#ffd84d' : '#ffb0a0')).setOrigin(0.5).setDepth(4001); }); this.time.delayedCall(2200, () => this.exit({ win, why: say })); }

  /** 🏠·⏸(HomeOverlay)가 보는 상태: 경기 중에만 멈출 수 있음(실시간·훈수 창에서는 안 됨) */
  get state() { return { duel: { live: !!this.live }, phase: this.recorded ? 'ended' : this.S && !this.live ? 'fight' : 'draft', result: null }; }
  get modalOpen() { return !!this.S?.ask; }

  // ---------- 준비 ----------
  /** 다섯씩 정해지면: 그 동물들의 동작과 이펙트 그림을 받고 입장 */
  lineup(picks) {
    const ids = [...new Set(picks.flat())], go = () => { if (!this.sys.isActive() || this.S) return; this.time.delayedCall(Math.max(0, 1500 - (now() - t0)), () => this.begin(picks)); }, t0 = now(); queueMotionSheets(this, ids, true, true); queueFx(this, ids);
    for (const J of this.jokers) if (J) { queueMotionSheets(this, [J.id], J.kind === 'spirit', true); queueFx(this, [J.sp, J.with].filter(Boolean)); }
    this.load.once('complete', go); this.load.start(); if (!this.load.isLoading()) go();
  }
  ui(fn) { return sc_ui(this, fn); }
  begin(picks) {
    if (this.S || this.done) return; this.draft.clear(); this.draft = null; const K = this.cameras.main.zoom || 1; this.K = K; this.uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height).setZoom(K); this.uiCam.centerOn(640, 360);
    for (const o of this.children.list) o.cameraFilter |= this.uiCam.id; this.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, (o) => { o.cameraFilter |= this.uiOn ? this.cameras.main.id : this.uiCam.id; });
    this.land(); this.dim = this.add.rectangle(640, 360, 2200, 1500, 0x0a0616, 0).setDepth(880); this.bars = this.add.graphics().setDepth(950); this.low = this.add.graphics().setDepth(58);
    const S = (this.S = makeMatch({ picks, seed: this.seed, prey: this.prey, jokers: this.jokers })); this.V = S.u.map((u) => new ProUnit(this, u)); this.ui(() => { this.hud = new ProHud(this); if (!this.live) this.speedUi(); });
    this.cam = { x: 640, y: 380, z: 1.0 }; this.acc = 0; this.slow = 1; this.slowT = 0; this.hist = [{ t: 0, p: 0.5 }]; this.nums = {}; this.pw = 0.5; this.seen = S.u.map(() => true); this.multi = {}; this.say({ k: 'start' }); this.hud.banner('하늘섬 대결', '세 갈래 길에서 힘을 키워요'); sfx('boss');
    this.V.forEach((v, i) => { v.c.setAlpha(0); this.pfx.play(v.u.sp, 'ring', v.u.x, v.u.y, { s: 0.7, depth: 60, delay: (i % 5) * 90 }); });
  }
  speedUi() { this.hud.speed(`${this.speed}배속`, () => { this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]; this.registry.set('proSpeed', this.speed); this.ui(() => this.speedUi()); }); }
  bit(n, x, y, base = null) { const T0 = this.textures.get('pro-bits'), [X, Y, w, h] = LAND.at[n], k = this.bitK; if (!T0.has(n)) T0.add(n, 0, X * k, Y * k, w * k, h * k); return this.add.image(x, y, 'pro-bits', n).setScale(LAND.px / k).setOrigin(0.5, base == null ? 0.5 : (h - base) / h); }
  land() {
    this.stage0.setDepth(2);
    this.bitsOf = {}; for (const [lane, L] of Object.entries(LAND.chunks)) this.bitsOf[lane] = L.map(([n, x, y]) => { const o = this.bit(n, x, y).setDepth(lane === 'top' ? 1 : 3); o.y0 = y; return o; });
    this.tw = {}; for (const s of [0, 1]) { for (const l of LANE) { const y = laneY(l, TOWER_X[s]); this.tw[s + l] = this.bit(s ? 'tower_b' : 'tower_a', TOWER_X[s], y, LAND.base.tower).setDepth(100 + y); } const c = CORE[s]; this.tw[s + 'core'] = this.bit(s ? 'core_b' : 'core_a', c.x, c.y, LAND.base.core).setDepth(100 + c.y); }
  }
  nameOf(i) { const u = this.S.u[i]; if (!u) return ''; if (u.mix) return this.D.recipeById[u.mix.id]?.name ?? '키메라'; const d = this.D.unitById[u.sp]; return u.lv >= 6 ? d.stageNames?.spirit ?? d.name : d.name; }

  // ---------- 매 장면 ----------
  update(time, delta) {
    const dt = Math.min(0.1, delta / 1000); if (this.sky) this.sky.x = this.sky2.x = 640 + 8 * Math.sin(time / 9000); if (this.draft) { this.draft.tick(dt); return; } const S = this.S; if (!S) return;
    this.slowT = Math.max(0, this.slowT - dt); const ask = !!S.ask, want = this.over ? this.overSlow ?? 1 : this.slowT > 0 ? this.slowK : 1; this.slow += (want - this.slow) * Math.min(1, dt * 12); const rate0 = ask ? 0 : (this.live ? 1 : this.speed) * this.slow; this.fxRate = ask ? 0.8 : Math.max(0.3, rate0);
    if (ask) this.askTick(dt); else if (!S.over) { this.acc += dt * rate0; let n = 0; while (this.acc >= T.dt && n < 8 && !S.ask && !S.over) { this.acc -= T.dt; n++; this.tickRule(); } if (n >= 8) this.acc = 0; }
    const k = S.ask || S.over ? 1 : clamp(this.acc / T.dt, 0, 1), me = this.me; if (S.tick % 5 === 0 || ask) S.u.forEach((u) => { this.seen[u.i] = u.side === me || visible(S, me, u); });
    for (const v of this.V) { if (v.falling && up(v.u)) v.rise(); v.tick(dt * (ask ? 0.7 : 1), k, this.seen[v.i]); } this.pfx.tick(delta); this.orbTick(dt); this.drawBars(); this.numTick(dt); this.direct(dt); this.booth.tick(dt); if (this.booth.fresh) { this.booth.fresh = false; this.ui(() => this.hud.say(this.booth.cur)); } else if (!this.booth.cur && this.hud.talk) this.ui(() => this.hud.say(null)); this.ui(() => this.hud.feedTick(dt)); this.hud.tick(this.pw);
  }
  tickRule() {
    const S = this.S; step(S); if (!S.over) lookForAsk(S, this.kinds, this.mix); const E = S.ev; S.ev = []; for (const v of this.V) v.snap(); for (const e of E) { try { this.onEv(e); } catch (err) { console.warn('pro ev', e.k, err); } this.say(e); } if (S.tick % 10 === 0) { this.pw = winProb(S); } if (S.tick % 20 === 0) this.hist.push({ t: S.t, p: this.pw }); if (S.ask) this.openAsk(); if (S.over && !this.over) this.finale();
  }
  say(e) { const S = this.S, c = this.booth.ctx; c.calm = !S?.fight; const l = lineOf(e, (i) => (i >= 0 ? this.nameOf(i) : ''), (i) => S.u[i].side, this.names.map((n) => n.replace(' (나)', '')), c); this.booth.say(l); }

  // ---------- 사건 → 보이는 것 ----------
  A(u, x, y) { const V = this.V, S = this.S; return { fx: this.pfx, sc: this, v: V[u.i], sp: u.sp, x, y, d: V[u.i].face, pals: V.filter((q) => q.u.side === u.side && up(q.u)), foes: V.filter((q) => q.u.side !== u.side && up(q.u)), S }; }
  onEv(e) {
    const S = this.S, V = this.V, fx = this.pfx, u = e.i != null && e.i >= 0 ? S.u[e.i] : null, v = u ? V[e.i] : null, by = e.by != null && e.by >= 0 ? S.u[e.by] : null, bv = by ? V[e.by] : null, ctx = this.booth.ctx;
    switch (e.k) {
      case 'atk': v.play('atk'); break;
      case 'bolt': fx.shot(bv, { x: u.x, y: u.y - this.hopOf(v) }, by.sp, by.lv >= 6 ? 'spirit' : 'adult'); break;
      case 'chip': if (e.r) fx.shot(bv, { x: e.x, y: e.y - 30 }, by.sp, by.lv >= 6 ? 'spirit' : 'adult'); else fx.play(by.sp, 'hit', e.x, e.y - 34, { s: 0.45 }); break;
      case 'hit': { v.hit(e.sk > 0); if (bv && !(KIT[by.sp].range > 120 && !e.sk)) fx.play(by.sp, 'hit', v.c.x, v.c.y - 22 - this.hopOf(v), { s: e.sk ? 0.75 : 0.42 }); this.num(e.i, e.n + e.cut, e.sk); if (e.sk) sfx('hit', -4); break; }
      case 'heal': if (e.n > 30) { this.num(e.i, -e.n, 0); if (!v.healT || time0(this) - v.healT > 700) { v.healT = time0(this); fx.play(META[by.sp].heal ? by.sp : 'rabbit', 'heal', 0, 4, { s: 0.55, on: v }); } } break;
      case 'shield': fx.play(META[by.sp].dome ? by.sp : 'rabbit', META[by.sp].dome ? 'dome' : 'ring', 0, META[by.sp].dome ? 6 : 2, { s: 0.8, on: v, depth: 880 }); sfx('shield', -8); break;
      case 'buff': fx.play('grasshopper', 'aura', 0, 4, { s: 0.5, on: v, alpha: 0.8 }); break;
      case 'free': fx.play(by.sp, 'ring', v.c.x, v.c.y, { s: 0.8, depth: 62 }); break;
      case 'cc': if (e.kind === 'stun') fx.play('rabbit', 'star', v.c.x, v.c.y - 46, { s: 0.35 }); break;
      case 'cast': { const K = KIT[u.sp]; v.play(e.ult ? 'ult' : 'cast', { dur: e.dur }); if (e.ult) this.spot(v, K.ult.name); else fx.play(u.sp, 'ring', v.c.x, v.c.y, { s: 0.6, depth: 61 }); ctx.ultName = K.ult.name; break; }
      case 'fire': { const q = S.u[e.tg] ?? u; fireFx(this.A({ ...u, sp: e.sp }, q.x ?? e.x, q.y ?? e.y), e.ult); if (e.ult) this.unspot(); break; }
      case 'zone': zoneFx(fx, e, S.u[e.src].sp === kindOf[e.kind] ? S.u[e.src].sp : kindOf[e.kind] ?? S.u[e.src].sp, () => V.filter((q) => q.u.side !== e.side && up(q.u)), () => V.filter((q) => q.u.side === e.side && up(q.u))); break;
      case 'shot': if (e.on === 'feather') { fx.fly('crow', 'feather', { x: e.x, y: e.y - 24 }, { x: e.x + e.ux * e.len, y: e.y - 20 + e.uy * e.len / 1.4 }, e.len / e.v * 1000, { s: 0.9, aim: true, fade: true }); } break;
      case 'gift': fx.fly('rabbit', 'moon', { x: bv.c.x, y: bv.c.y - 26 }, { x: v.c.x, y: v.c.y - 20 }, 300, { s: 0.14, arc: 40, spin: 6 }); break;
      case 'decoy': fx.ghost(v, e.x, e.y, { f: 1, alpha: 0.85, ms: 2400, depth: 100 + e.y }); break;
      case 'slam': fx.boom('frog' in META && META.frog.quake ? 'frog' : 'bison', v.c.x, v.c.y, 1, 0.008); fx.play('frog', 'splash', v.c.x, v.c.y + 8, { s: 1 }); for (const q of V) if (q.u.side !== u.side && up(q.u) && Math.hypot(q.c.x - v.c.x, (q.c.y - v.c.y) * 1.4) < 140) fx.play('frog', 'geyser', q.c.x, q.c.y + 4, { s: 0.7 }); sfx('slam'); break;
      case 'slash': { const q = V[e.tg]; if (q) { fx.play('wolf', 'slash', q.c.x, q.c.y - 20, { s: 0.6, dir: e.n % 2 ? 1 : -1, angle: (e.n * 47) % 60 - 30, depth: 960 }); fx.ghost(v, q.c.x + (e.n % 2 ? 40 : -40), q.c.y, { f: 1.05, alpha: 0.8, ms: 380, tint: 0x9fd0ff, depth: 940 }); sfx('slash', -3); } break; }
      case 'hook': sfx('tongue'); break;
      case 'knock': fx.play(META[by.sp].dust ? by.sp : 'bison', 'dust', v.c.x, v.c.y + 2, { s: 0.6 }); break;
      case 'dodge': this.pop(v, '회피!', '#bfe6ff'); break;
      case 'cut': this.pop(v, e.ult ? '필살기 끊김!' : '끊김!', '#ff9c8a', e.ult); if (e.ult) { this.unspot(); this.hold(0.35, 0.5); } break;
      case 'fall': v.fall(); sfx('down'); vibe(20); this.hold(0.45, 0.6); this.look(u.x, u.y, 1.0); this.pop(v, '으아아!', '#ffb0a0', true); break;
      case 'lv': this.pop(v, `성장 ${e.lv}`, '#9cff6b'); fx.play(u.sp, 'ring', 0, 0, { s: 0.7, on: v, depth: 61 }); this.hud.refresh(u); break;
      case 'evolve': ctx.was = this.kinds[u.sp]; v.setRig(); fx.play(u.sp, 'rune', 0, 0, { s: 1.1, on: v, depth: 61 }); fx.play(u.sp, 'aura', 0, 6, { s: 0.9, on: v }); fx.play('rooster', 'column', 0, 6, { s: 0.8, on: v, depth: 96 }); this.pop(v, `${this.nameOf(e.i)}!`, '#ffe066', true); this.hud.refresh(u); sfx('evolve'); if (u.side === this.me) this.look(u.x, u.y, 1.2); break;
      case 'ultReady': if (u.side === this.me) this.pop(v, '필살기 준비!', '#ffe066'); break;
      case 'kill': { const m = (this.multi[e.by] = this.multi[e.by] && S.t - this.multi[e.by].t < 9 ? { t: S.t, n: this.multi[e.by].n + 1 } : { t: S.t, n: 1 }); ctx.multi = e.by >= 0 ? m.n : 0; this.ui(() => { this.hud.killFeed(by, u); if (e.by >= 0 && m.n >= 2) this.hud.banner(['', '', '둘 연속!', '셋 연속!!', '넷 연속!!!', '전멸시킴!!!!'][Math.min(5, m.n)], this.nameOf(e.by), by.side === this.me ? '#9fe0ff' : '#ffb0c8', 900); }); if (by) fx.play(by.sp, 'hit', v.c.x, v.c.y - 20, { s: 1.1 }); sfx(by && m.n >= 2 ? 'bigKill' : 'kill'); if (S.phase >= 2 && S.u.filter((q) => q.side === u.side && up(q)).length <= 1) this.hold(0.4, 0.5); break; }
      case 'back': v.rise(); fx.play(u.sp, 'ring', u.x, u.y, { s: 0.8, depth: 61 }); this.hud.refresh(u); break;
      case 'bye': v.setRig(); this.hud.refresh(u); break;
      case 'joker': case 'merge': { const J = this.D.recipeById[e.id]; ctx.mix = e.kind === 'spirit' ? null : J?.name; v.falling = false; v.down = 0; v.setRig(); v.rise(); if (e.with != null) this.pfx.play(S.u[e.with].sp, 'blast' in (META[S.u[e.with].sp] ?? {}) ? 'blast' : 'ring', V[e.with].c.x, V[e.with].c.y - 20, { s: 0.9 }); fx.play(u.sp, 'rune', 0, 0, { s: 1.5, on: v, depth: 61 }); fx.play(u.sp, 'aura', 0, 6, { s: 1.3, on: v }); fx.play('rooster', 'column', 0, 6, { s: 1.2, on: v, depth: 96 }); this.shakeIt(); this.ui(() => { this.hud.refresh(u); if (e.with != null) this.hud.refresh(S.u[e.with]); this.hud.banner(e.k === 'merge' ? `🧬 합체! ${this.nameOf(e.i)}` : `🤝 ${this.nameOf(e.i)} 등장!`, e.k === 'merge' ? '두 동물의 기술을 번갈아 써요' : '도감에서 데려온 비밀 병기예요', '#ffe066', 1500); }); this.look(u.x, u.y, 1.6); this.hold(0.5, 0.8); sfx('chimera'); break; }
      case 'zap': this.zap(e, v); break;
      case 'tower': this.towerDown(e); break;
      case 'warn': case 'warn2': this.shakeLane(e.lane); this.ui(() => this.hud.banner(e.lane === 'top' ? '⚠ 윗길이 흔들려요' : '⚠ 아랫길이 흔들려요', '선수들이 다른 길로 모여요', '#ffca8b')); sfx('slam', -6); break;
      case 'collapse': this.collapse(e.lane); break;
      case 'orb': this.makeOrb(); break;
      case 'orbHit': if (this.orbV) { fx.play('rabbit', 'ring', 640, 424, { s: 1.6, depth: 61 }); sfx('magic', -8); } break;
      case 'orbDown': this.dropOrb(e.side); break;
      case 'orbGone': this.dropOrb(null); break;
      case 'surge': for (const q of V) if (q.u.side === e.side && up(q.u)) fx.play(q.u.sp, 'aura', 0, 4, { s: 0.6, on: q, alpha: 0.8 }); this.ui(() => this.hud.banner(e.side === this.me ? '🔥 기세를 탔어요!' : '상대가 기세를 탔어요', e.side === this.me ? '지금이 밀어붙일 때예요' : '버텨야 해요', e.side === this.me ? '#9fe0ff' : '#ffb0c8')); break;
      case 'ace': this.ui(() => this.hud.banner(e.side === this.me ? '전멸!' : '전멸당했어요', '', e.side === this.me ? '#ffe066' : '#ff9c8a', 1300)); break;
      case 'heat': this.ui(() => this.hud.banner('🔥 막판!', '모두의 힘이 점점 세져요', '#ffb35e')); break;
      case 'plans': this.ui(() => this.hud.banner(e.adv === 0 ? '작전이 비겼어요' : (e.adv > 0) === (this.me === 0) ? '작전 승리!' : '작전을 읽혔어요', e.adv === 0 ? '실력으로 붙어요' : (e.adv > 0) === (this.me === 0) ? '한타 내내 더 세게 때려요' : '훈수로 뒤집어요', e.adv === 0 ? '#ffeccc' : (e.adv > 0) === (this.me === 0) ? '#9cff6b' : '#ff9c8a', 1500)); break;
      default: break;
    }
  }
  hopOf(v) { return v?.hop ?? 0; }
  shakeIt() { this.cameras.main.shake(260, 0.006); }
  quake(ms, k) { this.cameras.main.shake(ms, k * 0.8); }
  hold(k, t) { if (this.live) return; this.slowK = k; this.slowT = Math.max(this.slowT, t); }
  look(x, y, t) { this.eye = { x, y, t }; }
  /** 필살기: 쓰는 동물만 밝게(둘레를 어둡게) → 터지는 순간 모두 밝아져 무슨 일이 나는지 보임. 확대는 안 함 */
  spot(v, name) { const u = v.u; this.ui(() => this.hud.ultCard(u, name, this.nameOf(u.i))); sfx('hold', -4); if (this.spotV) this.spotV.spot = false; this.spotV = v; v.spot = true; this.tweens.killTweensOf(this.dim); this.tweens.add({ targets: this.dim, fillAlpha: 0.55, duration: 90 }); this.hold(0.55, 0.4); this.pfx.play(u.sp, 'rune', 0, 0, { s: 1.15, on: v, depth: 890 }); this.pfx.play(u.sp, 'aura', 0, 6, { s: 0.85, on: v, depth: 906 }); this.time.delayedCall(1300, () => { if (this.spotV === v) this.unspot(); }); }
  unspot() { const v = this.spotV; this.spotV = null; if (v) this.time.delayedCall(160, () => { if (this.spotV !== v) v.spot = false; }); this.tweens.killTweensOf(this.dim); this.tweens.add({ targets: this.dim, fillAlpha: 0, duration: 300 }); }
  tongue(v, x, y) { const g = this.add.graphics().setDepth(905), q = { k: 0 }, a = { x: v.c.x + v.face * 14, y: v.c.y - 22 }; this.tweens.add({ targets: q, k: 1, duration: 170, yoyo: true, hold: 60, onUpdate: () => { const X = a.x + (x - a.x) * q.k, Y = a.y + (y - 18 - a.y) * q.k; g.clear().lineStyle(9, 0x3a1024, 1).lineBetween(a.x, a.y, X, Y).lineStyle(6, 0xf06a92, 1).lineBetween(a.x, a.y, X, Y).lineStyle(2, 0xffc4d6, 1).lineBetween(a.x, a.y - 1, X, Y - 1); g.fillStyle(0x3a1024, 1).fillCircle(X, Y, 9).fillStyle(0xf06a92, 1).fillCircle(X, Y, 7).fillStyle(0xffc4d6, 1).fillCircle(X - 2, Y - 2, 2); }, onComplete: () => g.destroy() }); }

  // ---------- 글자 ----------
  num(i, n, sk) { const q = (this.nums[i] ??= { n: 0, h: 0, t: 0, sk: 0 }); if (n > 0) q.n += n; else q.h -= n; q.sk = Math.max(q.sk, sk); }
  numTick(dt) { for (const [i, q] of Object.entries(this.nums)) { q.t += dt; if (q.t < 0.5) continue; q.t = 0; const v = this.V[i]; if (q.n >= (q.sk ? 20 : 60)) { const big = q.sk && q.n > 170; this.floater(v.c.x + ((this.S.tick * 7) % 26) - 13, v.c.y + v.top - v.hop + 6, String(Math.round(q.n)), big ? 30 : q.sk ? 23 : 16, big ? '#ffe066' : q.sk ? '#ffd0a0' : '#fff4e0'); } if (q.h >= 20) this.floater(v.c.x + 20, v.c.y + v.top - v.hop + 14, `+${Math.round(q.h)}`, 20, '#8ef59c'); q.n = q.h = q.sk = 0; } }
  floater(x, y, t, size, col, life = 620) { if ((this.fl ??= 0) > 18) return; this.fl++; const o = this.add.text(x, y, t, titleStyle(size, col, { strokeThickness: 5 })).setOrigin(0.5).setDepth(970).setScale(1.35); this.tweens.add({ targets: o, scale: 1, duration: 90 }); this.tweens.add({ targets: o, y: y - 30, alpha: 0, duration: life, ease: 'Quad.in', delay: 120, onComplete: () => { o.destroy(); this.fl--; } }); }
  pop(v, t, col, big = false) { this.floater(v.c.x, v.c.y + v.top - v.hop - 12, t, big ? 28 : 19, col, big ? 1000 : 700); }

  // ---------- 막대 ----------
  drawBars() {
    const g = this.bars, S = this.S; g.clear(); this.low.clear();
    for (const v of this.V) { const u = v.u; if (!up(u) || v.falling || !(u.hide <= 0 || u.side === this.me)) continue; const x = Math.round(v.c.x), y = Math.round(v.c.y + v.top - v.hop - 6), w = u.mix || KIT[u.sp].job === 'tank' ? 58 : 50, r = Math.max(0, u.hp / u.mhp), X = x - w / 2; g.fillStyle(0x120a18, 1).fillRect(X - 2, y - 2, w + 4, 11); g.fillStyle(u.side === this.me ? 0x4fd07a : 0xf0506e, 1).fillRect(X, y, Math.round(w * r), 5); g.fillStyle(0xffffff, 0.4).fillRect(X, y, Math.round(w * r), 2); if (u.shT > 0 && u.sh > 0) g.fillStyle(0xe8f4ff, 0.95).fillRect(X, y, Math.round(w * Math.min(1, u.sh / u.mhp)), 2); if (u.lv >= 6) g.fillStyle(u.ult >= 1 ? 0xffe066 : 0x7a6ac0, 1).fillRect(X, y + 5, Math.round(w * Math.min(1, u.ult)), 2); }
    for (const w of S.tw) if (w.hp > 0) this.hpBar(g, w.x, w.y - 118, 66, w.hp / w.mhp, w.side); for (const c of S.core) if (c.hp > 0) this.hpBar(g, c.x, c.y - 142, 96, c.hp / c.mhp, c.side); if (this.orbV && S.orb?.hp > 0) this.hpBar(g, 640, 424 - 96, 110, S.orb.hp / S.orb.mhp, 2);
  }
  hpBar(g, x, y, w, r, s) { const X = Math.round(x - w / 2); g.fillStyle(0x120a18, 1).fillRect(X - 2, y - 2, w + 4, 11); g.fillStyle([...TEAM, 0xd8b0ff][s], 1).fillRect(X, y, Math.round(w * r), 7); g.fillStyle(0xffffff, 0.35).fillRect(X, y, Math.round(w * r), 2); }

  // ---------- 지형 ----------
  shakeLane(l) { const L = this.bitsOf[l]; this.laneTw = this.tweens.add({ targets: L, y: '+=2', duration: 70, yoyo: true, repeat: -1, delay: this.tweens.stagger(17) }); this.dustEv = this.time.addEvent({ delay: 380, loop: true, callback: () => { const o = L[Math.floor(Math.random() * L.length)]; this.pfx.play('rabbit', 'dust', o.x, o.y0 + 6, { s: 0.6, depth: 62, alpha: 0.8 }); } }); }
  collapse(l) {
    this.laneTw?.remove(); this.dustEv?.remove(); const L = this.bitsOf[l]; this.ui(() => this.hud.banner(l === 'top' ? '윗길이 무너졌어요!' : '아랫길도 무너졌어요!', l === 'top' ? '이제 길은 둘' : '이제 가운데 한 길에서 한타!', '#ffca8b', 1500)); sfx('shatter'); sfx('slam'); this.cameras.main.shake(900, 0.007); vibe([40, 60, 80]); this.look(640, l === 'top' ? 300 : 560, 1.4);
    L.forEach((o, i) => { const d = 60 + ((i * 7) % L.length) * 55; this.tweens.add({ targets: o, y: o.y0 + 300, angle: i % 2 ? 24 : -20, alpha: 0, scale: o.scale * 0.6, duration: 1000, delay: d, ease: 'Quad.in', onComplete: () => o.destroy() }); this.pfx.play('rabbit', 'dust', o.x, o.y0, { s: 0.9, depth: 62, delay: d }); });
    for (const s of [0, 1]) { const o = this.tw[s + l]; if (o) this.tweens.add({ targets: o, y: o.y + 300, angle: s ? 30 : -30, alpha: 0, duration: 1000, delay: 220, ease: 'Quad.in', onComplete: () => o.destroy() }); this.tw[s + l] = null; }
  }
  towerDown(e) { for (const s of [0, 1]) { const w = this.S.tw.find((q) => q.side === s && q.lane === e.lane), o = this.tw[s + e.lane]; if (!w || w.hp > 0 || !o || o.ruin) continue; const n = this.bit(s ? 'ruin_b' : 'ruin_a', w.x, w.y, LAND.base.ruin).setDepth(100 + w.y - 1); n.ruin = true; o.destroy(); this.tw[s + e.lane] = n; this.pfx.boom('bison', w.x, w.y, 1, 0.008); this.pfx.play('bison', 'burst', w.x, w.y - 40, { s: 1.1 }); this.ui(() => this.hud.banner(s === this.me ? '우리 탑이 무너졌어요' : '적 탑 파괴!', '', s === this.me ? '#ff9c8a' : '#9cff6b')); } sfx('shatter'); this.hold(0.5, 0.5); }
  zap(e, v) { const col = TEAM[e.side], y0 = e.y - (e.core ? 96 : 84), g = this.add.graphics().setDepth(945), q = { a: 1 }; const x1 = v.c.x, y1 = v.c.y - 22 - v.hop; this.tweens.add({ targets: q, a: 0, duration: 220, onUpdate: () => { g.clear().lineStyle(8, col, 0.35 * q.a).lineBetween(e.x, y0, x1, y1).lineStyle(3, 0xffffff, q.a).lineBetween(e.x, y0, x1, y1).fillStyle(col, 0.7 * q.a).fillCircle(e.x, y0, 10).fillStyle(0xffffff, q.a).fillCircle(e.x, y0, 5).fillCircle(x1, y1, 6); }, onComplete: () => g.destroy() }); sfx('bolt', -10); }
  makeOrb() { const c = (this.orbV = this.add.container(640, 424).setDepth(100 + 424)); const m = this.pfx.sprite('rabbit', 'moon', 0, -46, { s: 0.55, alpha: 0.55, glow: true }); if (m) { c.add(m); this.orbM = m; } const sub = this.add.container(0, 0); c.add(sub); try { this.orbR = unitRig(this, { kind: 'base', speciesId: 'en_wisp', stage: 'adult', parts: [], stats: {}, uid: 99 }, sub, 0.34); this.orbR?.inst.play('idle', { loop: true }); } catch (e) { console.warn('orb', e); } c.setScale(0.2).setAlpha(0); this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 500, ease: 'Back.out' }); this.pfx.play('rabbit', 'rune', 640, 426, { s: 1.6, depth: 60 }); this.pfx.play('rabbit', 'aura', 640, 430, { s: 1.4 }); this.ui(() => this.hud.banner('🌙 달빛 정령이 나타났어요', '먼저 잡으면 45초 동안 우리 편이 세져요', '#d6c8ff', 1400)); sfx('spirit'); }
  orbTick(dt) { if (!this.orbV) return; this.orbR?.view.update(dt); if (this.orbM) { this.orbM.angle += dt * 12; this.orbV.y = 424 + 4 * Math.sin(this.time.now / 420); } }
  dropOrb(side) { const c = this.orbV; if (!c) return; this.orbV = null; this.pfx.play('rabbit', 'star', 640, 380, { s: 1.4 }); if (side != null) { for (const q of this.V) if (q.u.side === side && up(q.u)) this.pfx.fly('rabbit', 'moon', { x: 640, y: 384 }, { x: q.c.x, y: q.c.y - 20 }, 420, { s: 0.16, arc: 60, hit: () => this.pfx.play('rabbit', 'aura', 0, 4, { s: 0.6, on: q }) }); this.ui(() => this.hud.banner(side === this.me ? '🌙 달빛 정령을 얻었어요!' : '상대가 달빛 정령을 얻었어요', '', side === this.me ? '#9fe0ff' : '#ffb0c8')); sfx('spirit'); } this.tweens.add({ targets: c, alpha: 0, scale: 1.6, duration: 350, onComplete: () => { this.orbR = this.orbM = null; c.destroy(); } }); }

  // ---------- 감독 카메라 ----------
  direct(dt) {
    const S = this.S, c = this.cam; let x = 640, y = 372, z = 1; const A = S.u.filter(up); if (this.eye) { this.eye.t -= dt; if (this.eye.t <= 0) this.eye = null; }
    if (S.ask) { const a = S.ask, p = a.kind === 'gank' ? S.u[a.tg] : a.kind === 'orb' ? { x: 640, y: 436 } : a.x ? a : this.mass(A); x = p.x; y = p.y + 96; z = 1.16; } else if (this.over) { x = CORE[1 - S.over.win].x + (S.over.win ? 150 : -150); y = 400; z = 1.22; } else if (this.eye) { x = this.eye.x; y = this.eye.y; z = 1.14; } else if (S.phase >= 2) { const m = this.mass(A), sp = Math.max(240, ...A.map((u) => Math.abs(u.x - m.x) * (power(u) > 0 ? 1 : 0)).sort((p, q) => q - p).slice(2)); x = m.x; y = 396; z = clamp(640 / (sp + 190), 1.08, 1.42); } else if (S.fight && S.t - S.fight.t0 > 0.6) { x = 640 + (S.fight.x - 640) * 0.7; y = 372 + (S.fight.y - 400) * 0.5; z = 1.1; }
    const k = Math.min(1, dt * (S.ask ? 5 : this.over ? 3.2 : 1.7)); c.x += (x - c.x) * k; c.y += (y - c.y) * k; c.z += (z - c.z) * k; const hw = 640 / c.z, hh = 360 / c.z, M = this.cameras.main; M.setZoom(this.K * c.z); M.centerOn(clamp(c.x, hw, 1280 - hw), clamp(c.y, hh, 720 - hh + (S.ask ? 150 : 0)));
  }
  mass(A) { let w = 0, x = 0, y = 0; for (const u of A) { const k = this.S.t - u.hurtT < 3 ? 3 : 1; w += k; x += u.x * k; y += u.y * k; } return w ? { x: x / w, y: y / w } : { x: 640, y: 436 }; }

  // ---------- 훈수 ----------
  openAsk() {
    const S = this.S, a = S.ask, fog = a.kind === 'gank' && a.side !== this.me; this.lk = lookJobs(S, 4); this.answ = { a, mine: null, foe: null, t: 0, shown: false }; if (fog) { const g = this.V[a.i]; this.pfx.play(g.u.sp, 'mark', 0, 2, { s: 1.2, on: g, depth: 61, loop: 4000, out: 300 }); }
    this.ui(() => this.hud.openAsk(a, this.me, (i) => this.advise(i), this.live ? 14 : 25, fog ? '👁 선수들 눈에는 안 보여요. 감독 눈에만 보여요!' : null));
  }
  advise(i) { const q = this.answ; if (!q || q.mine != null) return; q.mine = i; if (this.live) { patchRoom(this.live.code, { [`an.${q.a.id}.${this.me ? 'g' : 'h'}`]: i }); } }
  askTick(dt) {
    const q = this.answ, S = this.S; if (!q) return; if (this.lk) { if (!lookOne(this.lk, q.mine != null && !q.shown ? 14 : 7, now)) this.lkDone = true; } if (this.hud.askTick(dt) && q.mine == null) { this.hud.ask.done = true; this.hud.mark(0); this.advise(0); } if (q.mine == null) return; q.t += dt; const M = this.lk.M, full = M.every((r) => r.every((c) => c.n > 0));
    if (q.shown) { if (q.t > q.shown) this.settle(); return; } if (!full && q.t < 2.5) { if (q.t > 0.35 && !this.live) this.ui(() => this.hud.wait('🔍 앞날을 그려 보는 중…')); return; }
    if (q.foe == null) { if (this.live) { const r = this.room?.an?.[q.a.id]?.[this.me ? 'h' : 'g']; if (r == null) { if (q.t > 0.5) this.ui(() => this.hud.wait('⏳ 친구의 훈수를 기다려요')); if (q.t > 32) this.gone(); return; } q.foe = r; } else { const O = q.a.opts[1 - this.me], own = q.a.kind === 'plan' ? O.findIndex((x) => x.plan === this.duel.foe.plan) : -1; q.foe = own >= 0 && Math.random() < 0.5 ? own : cpuPick(S, this.lk, 1 - this.me, 0.62); } }
    const v = rate(this.lk, this.me, Math.min(q.foe, q.a.opts[1 - this.me].length - 1)), g = grade(v, q.mine), o = q.a.opts[this.me][q.mine]; this.coach.push({ t: S.t, kind: q.a.kind, name: o.name, g, p: v[q.mine], best: Math.max(...v) }); this.ui(() => this.hud.reveal(v, q.mine, g, q.a.opts[1 - this.me][q.foe]?.name)); q.shown = q.t + (this.live ? 1.7 : 1.9);
    for (const s of [0, 1]) { const x = q.a.opts[s][s === this.me ? q.mine : q.foe]; if (x?.k === 'merge') { queueMotionSheets(this, [x.id], false); this.load.start(); } }
  }
  settle() { const q = this.answ, S = this.S; if (this.load.isLoading() && q.t < q.shown + 3) return; this.answ = null; this.lk = null; this.ui(() => this.hud.closeAsk()); const p = [0, 1].map((s) => (s === this.me ? q.mine : q.foe)); answer(S, 0, p[0]); answer(S, 1, p[1]); this.acc = 0; const E = S.ev; S.ev = []; for (const v of this.V) v.snap(); for (const e of E) { this.onEv(e); this.say(e); } this.eye = null; }

  // ---------- 끝 ----------
  finale() {
    const S = this.S, w = S.over.win, l = 1 - w, c = CORE[l], win = w === this.me; this.over = true; this.overSlow = 0.35; this.hist.push({ t: S.t, p: w === 0 ? 1 : 0 }); this.pw = w === 0 ? 1 : 0; sfx('shatter'); vibe([40, 60, 120]);
    for (let i = 0; i < 6; i++) this.time.delayedCall(200 + i * 190, () => { this.pfx.play('bison', 'burst', c.x + ((i * 53) % 70) - 35, c.y - 20 - (i * 29) % 70, { s: 0.8 + i * 0.12, depth: 960 }); this.cameras.main.shake(160, 0.006 + i * 0.001); sfx('slam', -4); });
    this.time.delayedCall(1300, () => { const o = this.tw[l + 'core']; if (o) this.tweens.add({ targets: o, alpha: 0, scaleY: o.scaleY * 0.3, duration: 360, onComplete: () => o.setVisible(false) }); this.pfx.boom('bison', c.x, c.y, 1.4, 0.014); this.pfx.play('rabbit', 'star', c.x, c.y - 60, { s: 2 }); this.overSlow = 1; this.ui(() => this.hud.banner(win ? '승리!' : '패배…', win ? '수정을 깨뜨렸어요' : '수정이 깨졌어요', win ? '#ffd84d' : '#ff9c8a', 1500)); sfx(win ? 'clear' : 'lose'); for (const v of this.V) if (v.u.side === w && up(v.u)) { v.busy = 9; v.rig?.inst.play(v.rig.inst.anims.cheer ? 'cheer' : v.rig.inst.anims.jump ? 'jump' : 'idle', { loop: true }); } });
    this.record(win); this.time.delayedCall(3200, () => { if (this.sys.isActive() && !this.leaving) this.ui(() => showResult(this, win)); });
  }
  /** 전적 적기(연전 장면의 finish와 같은 자리): 친구 덱 = 전적과 친구 기록, 서버 등수 = 하루 한 번 결과, 실시간 = 실시간 전적 */
  record(win) {
    if (this.recorded) return; this.recorded = true; this.win = win; const save = this.save, d = this.duel; if (this.live) { const r = (save.live ??= { wins: 0, losses: 0 }); if (win) r.wins += 1; else r.losses += 1; } else { const r = (save.duel ??= { wins: 0, losses: 0, foes: {} }); if (win) r.wins += 1; else r.losses += 1; if (d.ladder) this.sent = reportFight(d.ladder.id, d.ladder.target, win); else { const f = ((r.foes ??= {})[d.code] ??= { w: 0, l: 0, name: d.name ?? null }); if (win) f.w += 1; else f.l += 1; } }
    writeSave(this.registry.get('storage'), save); turnEnd();
  }
  exit(last = null) { if (this.leaving) return; this.leaving = true; const t = this.S?.team, score = t ? [t[this.me].kills, t[1 - this.me].kills] : null, L = last ?? { win: this.win, score, name: this.duel.name, code: this.duel.code }; if (this.live) this.scene.start('LiveDuel', { last: L }); else if (this.duel.ladder) Promise.race([this.sent ?? true, new Promise((r) => setTimeout(r, 2500))]).then(() => this.scene.start('Ladder', { last: L })); else this.scene.start('Duel', { last: L }); }
  again() { if (this.live || this.duel.ladder || this.leaving) return; this.leaving = true; this.scene.restart({ duel: this.duel }); }
  /** 🏠: 도중에 나가면 진 것 */
  get midway() { return !this.recorded && !this.leaving; }
  quitHome() { if (this.midway) { if (this.live) patchRoom(this.live.code, { left: myUid() }); if (this.S || this.live || this.duel.ladder) this.record(false); } this.leaving = true; this.scene.start('Title'); }
  bye() { this.live?.off?.(); if (this.live) this.live.off = null; for (const v of this.V) v.destroy(); this.V = []; this.S = null; dropMotionSheets(this); dropFx(this); for (const k of ['sky', 'land', 'bits']) if (this.textures.exists('pro-' + k)) this.textures.remove('pro-' + k); this.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE); if (typeof window !== 'undefined' && window.__pro === this) window.__pro = null; }
}
const time0 = (sc) => sc.time.now;
/** 땅 기술 → 그림을 가진 종 */
const kindOf = { spear: 'ant', spearRing: 'ant', foxfire: 'fox', whirl: 'fox', poison: 'snake', stone: 'snake', claw: 'tiger', bolt: 'eagle', beam: 'crow', staff: 'monkey', moonpit: 'rabbit', dawn: 'rooster' };
