import { magicButton } from './grimoire.js';
// 살아 있는 세계 지도(2026-12-30 트리플A 시안 3): 카드 목록 대신 한 장의 이야기 땅. 깬 곳은 밝고 아직 못 간 곳은 안개에 덮임
//  · 깨고 돌아오면 다음 땅의 안개가 걷히고 우리 동물들이 그리로 걸어감 · 땅을 누르면 옆에 안내판(보스 · 약점 반응 · 별 · 깃발 · 출발)
//  · 무릉도원(집) · 탄생 제단(키메라 도감) · 수련장(자연 반응표)이 지도 위에 있음. 예전 목록은 '목록' 단추로 그대로 볼 수 있음
// 그림: art-src/world_map.webp(제미나이, 길 위 동물과 표시는 메움) → public/assets/map/world.webp. 못 받으면 StageSelectScene이 예전 목록을 보여 줌
import { journey, mapGuide } from '../logic/stageJourney.js';
import { showJourney } from './journeyUi.js';
import { stageUnlocked, starsOf, totalStars, unlockGauge, writeSave } from '../logic/meta.js';
import { VIEW, talentsView, dailyChallengeAttention, doneLabel } from '../logic/doneState.js';
import { bossKnown } from '../logic/relayInfo.js';
import { flagOf, learnOf, trailOf } from '../logic/climb.js';
import { storyOf } from '../logic/stageStory.js';
import { deckOf } from '../logic/soul.js';
import { rosterPool } from '../logic/meta.js';
import { drawGauge, showUnlockPicker } from './unlockFx.js';
import { fsGap } from './fullscreenBtn.js';
import { helpButton } from './systemGuideUi.js';
import { readDetails } from './readingUi.js';
import { startStage } from './StoryScene.js';
import { showBossCard } from './raidfx.js';
import { button, panel, dotIcon, speciesImage, style, titleStyle } from './ui.js';
import { FAM_INK } from './relayStage.js';
import { fxCell } from './ultActs.js';
import { sfx, unlockAudio } from './sfx.js';

const KEY = 'world-map', INK = 0x140c22, HOME = [392, 556];
/** 땅마다 자리(1280×720)와 안내판을 둘 쪽 */
export const NODES = { 'forest-1': [214, 296], 'forest-2': [424, 392], 'forest-3': [446, 196], 'stage-4': [600, 296], 'stage-5': [792, 414], 'stage-6': [708, 208], 'stage-7': [858, 234], 'stage-8': [1036, 548], 'stage-9': [1122, 420], 'stage-10': [1070, 212], 'stage-11': [936, 312], 'stage-12': [1150, 140], 'stage-13': [1226, 236] };
const PLACES = [{ id: 'garden', name: '무릉도원', at: [178, 536], go: (sc) => sc.scene.start('Garden') }, { id: 'altar', name: '탄생 제단', at: [484, 500], go: (sc) => sc.scene.start('Codex', { tab: 'chimeras' }) }, { id: 'dojo', name: '수련장', at: [312, 648], go: (sc) => sc.scene.start('Codex', { tab: 'reacts' }) }];
export function queueWorld(sc) { if (!sc.textures.exists(KEY)) sc.load.image(KEY, `assets/map/${globalThis.__artHalf ? 'm/' : ''}world.webp`); }
export const worldReady = (sc) => sc.textures.exists(KEY);
/** 두 땅 사이의 길: 살짝 휜 점들 */
function road(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), n = Math.max(3, Math.round(d / 19)), mx = (a[0] + b[0]) / 2 - dy * 0.13, my = (a[1] + b[1]) / 2 + dx * 0.07; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * my + t * t * b[1]]; }); }

export class WorldMap {
  constructor(sc, d = {}) {
    this.sc = sc; this.D = sc.D; this.S = sc.S; this.ph = sc.phoneMap; this.t = 0; this.sheet = []; this.sel = null; const { D, S } = this, L = this.list = D.stages.filter((s) => NODES[s.id]); this.open = L.map((s) => stageUnlocked(S, D, s.id)); this.last = this.open.lastIndexOf(true); const seen = Math.min(this.last, S.mapSeen ?? (this.last > 0 && S.stages?.[L[this.last - 1]?.id]?.cleared && S.mapSeen != null ? this.last - 1 : this.last)); this.fresh = this.last > seen;
    const im = this.im = sc.add.image(640, 360, KEY).setDisplaySize(1280, 720).setDepth(0); void im; sc.phoneMap = this.ph; this.fogOld = this.fresh ? this.fog(seen) : null; this.fogNow = this.fog(this.last); if (this.fresh) this.fogNow.setAlpha(0);
    this.sky = sc.add.graphics().setDepth(6); this.path = sc.add.graphics().setDepth(4); this.low = sc.add.graphics().setDepth(9); this.nodes = L.map((s, i) => this.node(s, i)); this.places(); this.at = this.fresh ? seen : Math.max(0, d.at != null ? d.at : this.last); this.team(); this.hud(d);
    const cover = sc.add.zone(640, 360, 1280, 720).setInteractive().setDepth(1); cover.on('pointerup', () => this.closeSheet());
    if (this.fresh) { S.mapSeen = this.last; writeSave(sc.registry.get('storage'), S); sc.time.delayedCall(520, () => this.reveal()); } else { if (S.mapSeen !== this.last) { S.mapSeen = this.last; writeSave(sc.registry.get('storage'), S); } sc.time.delayedCall(950, () => sc.sys.isActive() && !sc.chal && this.sel == null && this.pick(d.at ?? this.last, true)); }          // 땅을 한 번 둘러본 다음 안내판
    sc.events.on('update', this.tick = (time, dt) => this.update(Math.min(0.05, dt / 1000))); sc.events.once('shutdown', () => { sc.events.off('update', this.tick); for (const k of sc.textures.getTextureKeys()) if (k.startsWith('mapfog-')) sc.textures.remove(k); });
    sc.input.keyboard?.on('keydown-LEFT', () => this.step(-1)); sc.input.keyboard?.on('keydown-RIGHT', () => this.step(1)); sc.input.keyboard?.on('keydown-ENTER', () => { if (!sc.closeJourney && this.sel != null && this.open[this.sel]) this.go(this.sel); });
  }
  pos(i) { return NODES[this.list[i].id]; }
  /** 안개: 온 지도를 어둡게 덮고 열린 땅과 집 둘레만 걷어 냄(반의반 크기 캔버스라 가벼움) */
  fog(upto) {
    const sc = this.sc, cv = document.createElement('canvas'), q = 0.5, key = 'mapfog-' + upto + '-' + Math.random().toString(36).slice(2, 6); cv.width = 640; cv.height = 360; const c = cv.getContext('2d'); c.scale(q, q); c.fillStyle = 'rgba(16,10,30,.86)'; c.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 46; i++) { const x = (i * 271) % 1280, y = (i * 163) % 720, r = 70 + (i * 37) % 90, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 3 ? 'rgba(120,104,164,.17)' : 'rgba(40,24,70,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    c.globalCompositeOperation = 'destination-out'; const hole = (x, y, r, a = 1) => { const g = c.createRadialGradient(x, y, r * 0.36, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    hole(230, 560, 330); hole(480, 540, 230); hole(330, 650, 230); for (let i = 0; i <= upto; i++) { const [x, y] = this.pos(i); hole(x, y, i === upto ? 200 : 236); hole(x, y - 60, 150, 0.8); if (i) for (const [a, b] of road(this.pos(i - 1), [x, y])) hole(a, b, 104, 0.6); }
    sc.textures.addCanvas(key, cv); return sc.add.image(640, 360, key).setDisplaySize(1280, 720).setDepth(3);
  }
  node(s, i) {
    const sc = this.sc, [x, y] = this.pos(i), ph = this.ph, box = sc.add.container(x, y).setDepth(20 + i), g = sc.add.graphics(), R = ph ? 27 : 22, rec = this.S.stages?.[s.id], open = this.open[i], n = starsOf(rec); box.add(g); const num = sc.add.text(0, 1, String(i + 1), titleStyle(ph ? 29 : 24, open ? '#ffffff' : '#9a8fb8', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5); box.add(num);
    const name = open ? sc.add.text(0, R + (ph ? 21 : 17), s.name.replace(/^\d+ · /, ''), style(ph ? 22 : 16, '#fff8e6', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0.5) : null; if (name) box.add(name); if (rec?.cleared) for (let k = 0; k < 3; k++) { const o = sc.add.text((k - 1) * (ph ? 21 : 17), -R - (ph ? 13 : 11) - (k === 1 ? 4 : 0), '★', style(ph ? 21 : 17, '#ffd95e', { stroke: '#140c22', strokeThickness: 4 })).setOrigin(0.5).setAlpha(k < n ? 1 : 0.25); box.add(o); }
    const fl = open && flagOf(this.S, s.id, 'normal'); if (fl) { const f = sc.add.graphics(); f.lineStyle(5, INK, 1).lineBetween(R - 2, 0, R - 2, -R - 14).lineStyle(2.5, 0xf4e2ba, 1).lineBetween(R - 2, 0, R - 2, -R - 13).fillStyle(INK, 1).fillTriangle(R - 2, -R - 17, R + 22, -R - 7, R - 2, -R + 4).fillStyle(0x45d08a, 1).fillTriangle(R - 1, -R - 14, R + 17, -R - 7, R - 1, -R); box.add(f); }
    const z = sc.add.zone(0, 6, Math.max(76, R * 3), R * 3).setInteractive({ useHandCursor: true }); box.add(z); z.on('pointerup', (p, a, b, ev) => { ev?.stopPropagation?.(); unlockAudio(); this.pick(i); }); return { box, g, R, i, open, done: !!rec?.cleared, name, num };
  }
  places() {
    const sc = this.sc, ph = this.ph; this.spots = PLACES.map((p) => { const [x, y] = p.at, t = sc.add.text(x, y, p.name, titleStyle(ph ? 25 : 20, '#d9ffe6', { stroke: '#140c22', strokeThickness: 6 })).setOrigin(0.5).setDepth(30), z = sc.add.zone(x, y + (p.id === 'altar' ? 34 : 18), p.id === 'garden' ? 300 : 170, p.id === 'garden' ? 170 : 110).setInteractive({ useHandCursor: true }).setDepth(12); z.on('pointerup', (q, a, b, ev) => { ev?.stopPropagation?.(); unlockAudio(); sfx('page'); p.go(sc); }); z.on('pointerover', () => t.setScale(1.1)); z.on('pointerout', () => t.setScale(1)); return t; });
  }
  /** 우리 동물들: 리더가 앞, 덱 친구 셋이 뒤 */
  team() {
    const sc = this.sc, { D, S } = this, guide = mapGuide(D, S), ids = [guide, S.soulPet, ...deckOf(S, D, rosterPool(S, D) ?? D.units.map((u) => u.id))].filter((id, k, a) => id && a.indexOf(id) === k).slice(0, 4), base = this.S.stages?.[this.list[0].id]?.cleared || this.S.tutorialDone ? this.pos(this.at) : HOME, h = this.ph ? 58 : 50; this.walk = null; this.pals = ids.map((id, k) => { const o = speciesImage(sc, id, id === guide ? 'spirit' : 'adult', 0, 0, id === guide ? h*1.32 : h); return o ? { o: o.setDepth(60 - k), k } : null; }).filter(Boolean); this.place(base[0], base[1]); this.here = [...base];
  }
  spot(k, x, y) { return [x - 34 - k * 25, y + (this.ph ? 34 : 28) + (k % 2) * 8]; }
  place(x, y) { for (const p of this.pals) { const [a, b] = this.spot(p.k, x, y); p.o.setPosition(a, b); p.bx = a; p.by = b; } }
  /** 땅에서 땅으로 걸어감 */
  travel(i, done) {
    const from = this.here, to = this.pos(i), chain = []; const a = this.at, seq = a === i ? [] : a < i ? Array.from({ length: i - a }, (_, k) => a + k + 1) : Array.from({ length: a - i }, (_, k) => a - k - 1); if (from[0] === HOME[0] && from[1] === HOME[1] && i === a) chain.push(...road(HOME, to)); else { let q = this.pos(a); for (const n of seq) { const r = a < i ? road(q, this.pos(n)) : road(this.pos(n), q).reverse(); chain.push(...r); q = this.pos(n); } }
    this.at = i; if (chain.length < 2) { this.here = [...to]; this.place(...to); done?.(); return; } const dur = Math.min(1.5, 0.35 + chain.length * 0.028); this.walk = { chain, t: 0, dur, done, to };
  }
  update(dt) {
    const sc = this.sc; this.t += dt; const t = this.t; if (!sc.sys.isActive()) return;
    if (this.walk) { const w = this.walk; w.t += dt; const f = Math.min(1, w.t / w.dur), at = f * (w.chain.length - 1); for (const p of this.pals) { const q = Math.max(0, at - p.k * 1.5), i0 = Math.floor(q), A = w.chain[i0], B = w.chain[Math.min(w.chain.length - 1, i0 + 1)], u = q - i0, X = A[0] + (B[0] - A[0]) * u, Y = A[1] + (B[1] - A[1]) * u, [sx, sy] = this.spot(p.k, ...w.to), z = Math.max(0, (f - 0.82) / 0.18), x = X + (sx - X) * z, y = Y + 26 + (sy - Y - 26) * z; if (Math.abs(x - p.o.x) > 0.4) p.o.setFlipX(x < p.o.x); p.o.setPosition(x, y - Math.abs(Math.sin(t * 13 + p.k)) * 7); } if (f >= 1) { this.walk = null; this.here = [...w.to]; this.place(...w.to); for (const p of this.pals) p.o.setFlipX(false); w.done?.(); } }
    else for (const p of this.pals) p.o.setY(p.by - Math.max(0, Math.sin(t * 2.6 + p.k * 1.3)) * 2.5);
    // 길: 지나온 곳은 금빛 점, 다음 땅으로 가는 점은 흐르며 반짝임
    const P = this.path.clear(); for (let i = 0; i <= Math.min(this.last, this.list.length - 1); i++) { const a = i ? this.pos(i - 1) : HOME, L = road(a, this.pos(i)), cur = i === this.last && !this.nodes[i].done; if (this.fresh && i === this.last && !this.shown) continue; L.forEach(([x, y], k) => { if (k < 1 || k > L.length - 2) return; const w = cur ? 0.5 + 0.5 * Math.sin(t * 5 - k * 0.7) : 1; P.fillStyle(INK, 0.7).fillCircle(x, y + 14, 4.6).fillStyle(cur ? 0xffffff : 0xffcf5a, cur ? 0.35 + 0.65 * w : 0.95).fillCircle(x, y + 14, 2.7); }); }
    // 땅 표시
    const G = this.low.clear(); for (const n of this.nodes) { const cur = n.i === this.last && !n.done, on = this.sel === n.i, [x, y] = this.pos(n.i), k = cur ? 1 + 0.06 * Math.sin(t * 4.4) : on ? 1.06 : 1, look = `${n.open}|${n.done}|${cur}|${on}`; n.box.setScale(k); if (cur || on) { const p = (t * 0.7) % 1; G.lineStyle(4 * (1 - p), cur ? 0xffffff : 0xffe14d, 0.8 * (1 - p)).strokeCircle(x, y, n.R + 6 + p * 26); } if (n.look === look) continue; n.look = look; n.g.clear().fillStyle(INK, 0.95).fillCircle(0, 0, n.R + 5).fillStyle(on ? 0xffe14d : n.done ? 0xffb42e : cur ? 0xffffff : n.open ? 0xd0c0ff : 0x4a3d62, 1).fillCircle(0, 0, n.R + 2).fillStyle(n.done ? 0x2f8f5b : cur ? 0xd9552b : n.open ? 0x5a4a86 : 0x261c38, 1).fillCircle(0, 0, n.R - 2).fillStyle(0xffffff, n.open ? 0.22 : 0.05).fillEllipse(0, -n.R * 0.42, n.R * 1.3, n.R * 0.62); }
    this.weather(t, dt);
  }
  /** 부드러운 빛(제단·묘지 번개·화산·마계 문) */
  makeGlows() { const sc = this.sc, L = {}; if (!sc.textures.exists('fx-flare')) return L; const f = sc.textures.getFrame('fx-flare'), mk = (k, x, y, w, h, c) => { const o = sc.add.image(x, y, 'fx-flare').setDepth(5).setBlendMode('ADD').setTint(c).setVisible(false); o.bx = w / f.realWidth; o.by = h / f.realHeight; L[k] = o; }; mk('altar', 484, 520, 190, 210, 0xffc878); mk('storm', 730, 130, 520, 380, 0xcdb8ff); mk('fire', 886, 134, 230, 200, 0xff8a3a); mk('gate', 1132, 50, 470, 190, 0xa050ff); return L; }
  /** 땅마다의 날씨: 묘지 번개 · 화산 불빛 · 습지 비 · 마계 소용돌이 · 제단 빛. 열린 땅에서만 */
  weather(t, dt) {
    const g = this.sky.clear(), S = globalThis.__light ? 0.5 : 1, see = (i) => i <= this.last - (this.fresh && !this.shown ? 1 : 0), L = this.glows ??= this.makeGlows(), glow = (k, on, a, z = 1) => { const o = L[k]; if (!o) return; o.setVisible(on); if (on) o.setAlpha(a).setScale(o.bx * z, o.by * z); }; void dt;
    { const p = 0.5 + 0.5 * Math.sin(t * 2.2); glow('altar', true, 0.1 + 0.08 * p, 1 + 0.06 * p); for (let i = 0; i < 6 * S; i++) { const k = (t * 0.35 + i / 6) % 1; g.fillStyle(i % 2 ? 0xffd27a : 0x9fe8ff, 1 - k).fillCircle(484 + Math.sin(t * 2 + i * 1.7) * (16 - k * 6), 540 - k * 110, 2.4); } }
    if (see(1)) { g.lineStyle(1.5, 0xbfe4ff, 0.42); for (let i = 0; i < 26 * S; i++) { const k = (t * 1.5 + i * 0.137) % 1, x = 330 + (i * 47) % 260 - k * 16, y = 210 + ((i * 71) % 190) + k * 60; g.lineBetween(x, y, x - 4, y + 13); } }
    if (see(4)) for (let i = 0; i < 18 * S; i++) { const k = (t * 0.16 + i * 0.217) % 1; g.fillStyle(0xffffff, 0.75 * (1 - Math.abs(k - 0.5))).fillCircle(610 + (i * 59) % 340 + Math.sin(t + i) * 9, 330 + k * 180, 1.7); }
    if (see(5)) { const c = t % 5.3, on = c < 0.09 || c > 0.16 && c < 0.24; glow('storm', on, 0.42); } else glow('storm', false);
    if (see(6)) { const p = 0.5 + 0.5 * Math.sin(t * 1.7); glow('fire', true, 0.16 + 0.12 * p, 1 + 0.08 * p); for (let i = 0; i < 9 * S; i++) { const k = (t * 0.4 + i / 9) % 1; g.fillStyle(i % 2 ? 0xffb050 : 0xff6a3a, 1 - k).fillCircle(886 + Math.sin(i * 2.1) * (8 + k * 40), 122 - k * 74, 2.4 * (1 - k) + 0.6); } }
    if (see(7)) for (let i = 0; i < 9 * S; i++) { const p = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.9); g.fillStyle(0x7dffb0, 0.5 * p).fillCircle(910 + (i * 83) % 250, 540 + (i * 47) % 130, 2.2 + p); }
    if (see(9)) { const p = 0.5 + 0.5 * Math.sin(t * 1.1); glow('gate', true, 0.2 + 0.16 * p, 1 + 0.05 * p); for (let i = 0; i < 12 * S; i++) { const a = t * 0.8 + i * 0.523, r = 1 - ((t * 0.2 + i / 12) % 1); g.fillStyle(0xe6c0ff, 0.8 * (1 - r)).fillCircle(1132 + Math.cos(a) * 150 * r, 44 + Math.sin(a) * 34 * r, 2); } }
    // 안개는 천천히 숨 쉼
    if (this.fogNow && !this.shifting) this.fogNow.setAlpha(0.965 + 0.035 * Math.sin(t * 0.8));
  }
  /** 새 땅이 열림: 안개가 걷히고 빛이 돌고 동물들이 걸어감 */
  reveal() {
    const sc = this.sc; if (!sc.sys.isActive()) return; const i = this.last, [x, y] = this.pos(i), n = this.nodes[i]; this.shifting = true; this.shown = true; sfx('reveal', 2); sfx('gust', -2); sc.tweens.add({ targets: this.fogNow, alpha: 1, duration: 900 }); if (this.fogOld) sc.tweens.add({ targets: this.fogOld, alpha: 0, duration: 1300, ease: 'Sine.inOut', onComplete: () => { this.fogOld.destroy(); this.fogOld = null; this.shifting = false; } });
    n.box.setScale(0); sc.tweens.add({ targets: n.box, scale: 1, delay: 420, duration: 380, ease: 'Back.out', onStart: () => { sfx('crown', -2); const g = sc.add.graphics().setDepth(40), q = { k: 0 }; sc.tweens.add({ targets: q, k: 1, duration: 620, onUpdate: () => { g.clear().lineStyle(6 * (1 - q.k), 0xffe58a, 1 - q.k).strokeCircle(x, y, 20 + q.k * 90); for (let j = 0; j < 12; j++) { const a = j * 0.5236, r = 20 + q.k * 110; g.fillStyle(0xfff3b0, 1 - q.k).fillCircle(x + Math.cos(a) * r, y + Math.sin(a) * r, 5 * (1 - q.k)); } }, onComplete: () => g.destroy() }); } });
    sc.time.delayedCall(820, () => { if (sc.sys.isActive()) this.travel(i, () => this.pick(i, true)); });
  }
  step(d) { if (this.sc.closeJourney || this.sc.chal || this.walk) return; const i = Math.max(0, Math.min(this.last, (this.sel ?? this.last) + d)); if (i !== this.sel) this.pick(i); }
  closeSheet() { if (this.sel == null) return; this.sel = null; const L = this.sheet; this.sheet = []; for (const o of L) (o.zone ?? o).disableInteractive?.(); this.sc.tweens.add({ targets: L.filter((o) => o.scene), alpha: 0, duration: 110, onComplete: () => L.forEach((o) => o.destroy()) }); }
  go(i) { const sc = this.sc; if (this.leaving || !this.open[i]) return; this.leaving = true; sfx('page'); const [x, y] = this.pos(i), c = sc.cameras.main; const run = () => { sc.tweens.add({ targets: this.sheet.filter((o) => o.scene), alpha: 0, duration: 100 }); c.pan(x, y, 260, 'Sine.easeIn'); c.zoomTo(1.7, 260, 'Sine.easeIn'); c.fadeOut(260, 10, 6, 18); c.once('camerafadeoutcomplete', () => { c.setZoom(1); startStage(sc, this.list[i].id); }); }; run(); }
  /** 땅을 고름: 동물들이 그리로 걸어가고 옆에 안내판이 펼쳐짐 */
  pick(i, quiet = false) {
    const sc = this.sc, { D, S, ph } = this; if (this.leaving || i == null || !this.list[i]) return; if (!quiet) sfx('page'); if (this.sel === i && this.sheet.length) return; this.sheet.forEach((o) => o.destroy()); this.sheet = []; this.sel = i; const s = this.list[i], open = this.open[i]; sc.picked = s.id; if (open && !this.walk && (this.at !== i || !this.S.stages?.[this.list[0].id]?.cleared)) this.travel(i);
    const path = journey(D, S, s.id);
    const [nx] = this.pos(i), W = ph ? 490 : 426, H = open ? (ph ? 512 : 462) : ph ? 252 : 218, left = nx > 640, X = left ? Math.min(nx - W - 146, 700) : Math.max(nx + 76, 300), Y = ph ? 112 : 124, x = Math.max(24, Math.min(1256 - W, X)), add = (o, z = 1) => { this.sheet.push(o.setDepth(200 + z)); return o; }, T = (dx, dy, t, size, col, o = {}) => { const q = add(sc.add.text(x + dx, Y + dy, t, (o.title ? titleStyle : style)(size, col, { stroke: '#140c22', strokeThickness: 4, ...(o.wrap && { wordWrap: { width: o.wrap, useAdvancedWrap: true }, lineSpacing: 4 }) })).setOrigin(o.ox ?? 0, 0.5), 2); if (o.max && q.width > o.max) q.setScale(o.max / q.width); return q; };
    add(panel(sc, x, Y, W, H, { alpha: 1, stroke: open ? 0xe3c78b : 0x7183aa }), 0);
    add(sc.add.zone(x + W / 2, Y + H / 2, W, H).setInteractive(), 0);
    this.sheet.push(button(sc, x + W - 39, Y + 34, 56, 48, '×', () => this.closeSheet(),
      { variant: 'ghost', depth: 205, size: 32 }));
    const peek = () => showJourney(sc, path, {
      depart: open ? () => this.go(i) : null,
      refresh: () => {
        const at = this.here;
        this.pals.forEach(p => p.o.destroy());
        this.team();
        this.here = at;
        this.place(...at);
      },
    });
    if (!open) {
      if (path) this.sheet.push(button(sc, x + W/2, Y + H - 48, W - 40, 64, path.title + '  ·  미리 보기', peek, {depth: 204, variant: 'jade', size: 25}));
      T(W / 2, 46, s.name, ph ? 34 : 27, '#cfc4e4', { ox: 0.5, title: true, max: W - 150 }); T(W / 2, H - 142, '아직 안개에 덮여 있어요', ph ? 26 : 19, '#b9aed0', { ox: 0.5 }); T(W / 2, H - 110, `${i}번째 땅을 깨면 열려요`, ph ? 25 : 18, '#ffdb87', { ox: 0.5 }); return this.popIn(); }
    const rec = S.stages?.[s.id], boss = D.enemyById[s.boss], clim = D.config.climates?.[s.climate], ph1 = ph ? 116 : 98, art = 'thumb-' + (s.art ?? s.id); if (sc.textures.exists(art)) { const im = add(sc.add.image(x + W / 2, Y + 4 + ph1 / 2, art), 1), k = (W - 8) / im.width; im.setScale(k); const ch = ph1 / k; im.setCrop(0, im.height * 0.34, im.width, ch); im.y = Y + 4 + ph1 / 2 + (im.height / 2 - (im.height * 0.34 + ch / 2)) * k; } const sh = add(sc.add.graphics(), 1); sh.fillGradientStyle(0x24163c, 0x24163c, 0x24163c, 0x24163c, 0, 0, 1, 1).fillRect(x + 4, Y + ph1 - 46, W - 8, 52);
    T(18, ph ? 88 : 76, s.name, ph ? 38 : 31, '#ffe7b0', { title: true, max: W - 160 }); T(W - 16, ph ? 90 : 78, `${clim?.icon ?? ''} ${clim?.name ?? ''}`, ph ? 23 : 17, '#cfe8ff', { ox: 1 }); const n = starsOf(rec); for (let k = 0; k < 3; k++) add(sc.add.text(x + 32 + k * (ph ? 38 : 31), Y + (ph ? 138 : 120), '★', style(ph ? 34 : 28, '#ffd95e')).setOrigin(0.5).setAlpha(k < n ? 1 : 0.2), 2); T(W - 16, ph ? 138 : 120, [rec?.hard && '하드 ✔', rec?.hardcore && '하드코어 ✔', rec?.god && '신계 ✔'].filter(Boolean).join(' ') || (rec?.cleared ? '깼어요' : trailOf(S, s.id) ? `${trailOf(S, s.id).n}번 도전 · ${Math.min(trailOf(S, s.id).far, trailOf(S, s.id).of)}/${trailOf(S, s.id).of}` : rec ? '도전 중' : '처음 가는 땅'), ph ? 22 : 16, rec?.cleared ? '#8ee69c' : '#ffdb87', { ox: 1 });
    // 보스와 약점 반응
    const by = ph ? 178 : 152, bh = ph ? 108 : 92; const bg = add(sc.add.graphics(), 1); bg.fillStyle(INK, 0.85).fillRoundedRect(x + 14, Y + by, W - 28, bh, 12); const bk = 'enemy-' + s.boss; if (sc.textures.exists(bk)) { const o = add(sc.add.image(x + 14 + bh / 2 + 4, Y + by + bh / 2, bk), 2); o.setScale((bh - 8) / Math.max(o.width, o.height)); } const K = bossKnown(D, s.boss, S.tastes ?? {}), bx = 14 + bh + 14; T(bx, by + (ph ? 32 : 27), `보스 ${boss?.name ?? ''}`, ph ? 28 : 22, '#ffb4a8', { max: W - bx - 30 }); if (K) { let wx = T(bx, by + (ph ? 74 : 62), '약점 반응', ph ? 22 : 16, '#ffe14d').width + bx + 10; for (const w of K.weak) { const c = w.seen ? fxCell(sc.textures, 'i_' + w.fam, 0) : null, r = ph ? 16 : 13; bg.fillStyle(w.seen ? FAM_INK[w.fam] : 0x6a5a86, 1).fillCircle(x + wx + r, Y + by + (ph ? 74 : 62), r).fillStyle(0x1f1433, 1).fillCircle(x + wx + r, Y + by + (ph ? 74 : 62), r - 3); if (c) { const o = add(sc.add.image(x + wx + r, Y + by + (ph ? 74 : 62), c.key, c.id), 3); o.setScale((r * 2 - 5) / Math.max(o.frame.realWidth, o.frame.realHeight)); } else T(wx + r, by + (ph ? 74 : 62), '?', ph ? 21 : 17, '#d8c8ff', { ox: 0.5 }); wx += r * 2 + 6; } }
    // 한 줄 소식: 깃발 · 배움 · 사연 친구
    const fl = flagOf(S, s.id, 'normal'), Ln = Object.entries(learnOf(S, s.id)).filter(([k]) => k !== 'n').reduce((a, [, v]) => a + v, 0), sy = storyOf(D, s.id), news = [fl && `깃발: ${fl.enc === fl.of - 1 ? '보스' : fl.enc + 1 + '번째 교전'}부터`, sy && sy.animals.map(id => D.unitById[id].name + ' → ' + D.unitById[id].stageNames.spirit).join('   '), Ln && `배움 ${Ln}`].filter(Boolean).slice(0, 2); T(W / 2, ph ? 312 : 266, news.join('   ·   '), ph ? 23 : 17, '#a8f0c0', { ox: 0.5, max: W - 34 });
    const b = (cx, cy, w, h, t, f, o) => { const q = button(sc, x + cx, Y + cy, w, h, t, f, { depth: 204, ...o }); this.sheet.push(q); return q; };
    if (path) b(W/2, ph ? 354 : 309, W-40, ph ? 50 : 48, path.title + (path.earned ? '  ·  동행 배지' : '  ·  진화 보기'), peek, { variant: 'jade', size: ph ? 25 : 21 });
    b(W / 2, ph ? 471 : 419, W - 40, ph ? 66 : 64, fl ? '깃발에서 이어 하기' : '출발!', () => (fl ? this.flag(i) : this.go(i)), { size: ph ? 36 : 30, variant: 'primary' }); const small = ph ? 48 : 40, sy2 = ph ? 407 : 357, k3 = (W - 40) / 3; const list = [['자세히', () => this.more(i)], ['보스 카드', () => showBossCard(sc, D, s, 3100)], fl ? ['처음부터', () => this.go(i)] : S.storySeen?.[s.id]?.intro ? ['이야기', () => sc.scene.start('Story', { stageId: s.id, parts: rec?.cleared && S.storySeen?.[s.id]?.outro ? ['intro', 'outro'] : ['intro'], replay: true, next: ['StageSelect', {}] })] : ['덱', () => sc.scene.start('Deck', { stageId: s.id })]]; list.forEach(([t, f], j) => b(20 + k3 * (j + 0.5), sy2, k3 - 8, small, t, f, { size: ph ? 23 : 17, variant: 'secondary' })); this.popIn();
  }
  flag(i) { if (this.leaving) return; this.leaving = true; sfx('page'); this.sc.scene.start('Gauntlet', { stageId: this.list[i].id, flag: true }); }
  popIn() { const sc = this.sc; for (const o of this.sheet) if (o.scene && (o.type === 'Text' || o.type === 'Image')) { const a = o.alpha; o.setAlpha(0); sc.tweens.add({ targets: o, alpha: a, duration: 140 }); } }
  /** 자세한 설명: 예전 아래 판에 있던 것 전부 */
  more(i) {
    const sc = this.sc, { D, S } = this, s = this.list[i], cfg = D.config, cl = cfg.climates?.[s.climate], el = (L) => (L ?? []).map((e) => cfg.elements.defs[e]?.icon ?? '').join(''), rec = S.stages?.[s.id], hz = cfg.gauntlet?.hazards?.[s.id], sp = (cfg.spells?.list ?? []).find((q) => q.stage === s.id), sy = storyOf(D, s.id), found = S.codex?.relics ?? [], home = Object.entries(cfg.gauntlet?.relicHome ?? {}).filter(([, id]) => id === s.id).map(([id]) => id), kinds = [...new Set(s.waves.flatMap((w) => Object.keys(w.mix)))].filter((id) => D.enemyById[id]?.resist || D.enemyById[id]?.revive).map((id) => D.enemyById[id].name);
    readDetails(sc, s.name, [`${cl?.icon ?? ''} ${cl?.name ?? ''}  ${cl?.strong?.length ? (cl.strong.length < 8 ? el(cl.strong) + ' 강해짐' : '모든 속성 강해짐') : ''}${cl?.weak?.length ? '  ' + el(cl.weak) + ' 약해짐' : ''}`, cl?.tale && `“${cl.tale}”`, `별 셋: 깨기 · 생명 ${cfg.stars?.life ?? 60}% 넘게 남기기 · 쓰러짐 ${cfg.gauntlet?.lowStars ?? 5}번까지`, kinds.length && `조심할 적: ${kinds.join(' · ')}`, hz && `지형: ${hz.icon} ${hz.name}`, home.length && `이 땅의 유물 ${home.filter((id) => found.includes(id)).length}/${home.length}`, sp && `${rec?.cleared ? '배운' : '깨면 배우는'} 마법: ${sp.icon} ${sp.name}`, sy && `사연 친구: ${sy.animals.map((id) => D.unitById[id].name).join(' · ')}`].filter(Boolean));
  }
  hud(d) {
    magicButton(this.sc,860,42,194,{h:64,depth:51});
    button(this.sc,1116,42,272,64,'세계 선택  ›',()=>{
      this.sc.scene.restart({realm:'hard'});
    },{variant:'jade',depth:51,size:28});
    const sc = this.sc, { D, S, ph } = this, x0 = 172 + fsGap(18), T = sc.add.text(x0, 30, '이야기 땅', titleStyle(ph ? 34 : 30, '#ffe7b0', { stroke: '#140c22', strokeThickness: 8 })).setOrigin(0, 0.5).setDepth(50), max = D.stages.length * 3; void d;
    const st = dotIcon(sc, '⭐', T.x + T.width + 34, 30, 30)?.setDepth(50); void st; sc.add.text(T.x + T.width + 54, 30, `${totalStars(S)}/${max}`, style(ph ? 26 : 21, '#ffd95e', { stroke: '#140c22', strokeThickness: 5 })).setOrigin(0, 0.5).setDepth(50); helpButton(sc, 62, ph ? 86 : 78, 'map', { width: ph ? 116 : 104, height: ph ? 46 : 36, label: '?  안내', depth: 50 });
    const gx = T.x + T.width + (ph ? 158 : 140), { pending, progress: pg } = unlockGauge(S, D), gw = ph ? 236 : 196; if (pending || pg.joined < pg.total) { const q = drawGauge(sc, gx, 32, gw, D, S, null, 50); if (ph) q.label.setFontSize(20).setY(5); } if (pending) button(sc, gx + gw / 2, ph ? 74 : 68, gw + 20, ph ? 44 : 34, `🎁 새 친구 고르기 ×${pending}`, () => showUnlockPicker(sc, D, S, sc.registry.get('storage'), () => sc.scene.restart()), { size: ph ? 21 : 16, depth: 52, variant: 'jade' });
    const y = ph ? 672 : 680, h = ph ? 72 : 58, tv = talentsView(S, D), attn = dailyChallengeAttention(S, D, Date.now(), sc.clearedCount()), pet = D.unitById[S.soulPet], B = [['← 처음', () => sc.scene.start('Title'), 'secondary'], ['목록', () => sc.scene.restart({ list: true }), 'ghost'], [`🐾 덱${pet && !ph ? ' · 👑' + pet.name : ''}`, () => sc.scene.start('Deck', { stageId: sc.picked ?? null }), 'secondary'], [attn ? '🏆 도전 ❗' : '🏆 도전', () => { this.closeSheet(); sc.showChallenges(); }, 'secondary'], [tv === VIEW.DONE ? doneLabel('✨ 강화') : `✨ 강화 💎${S.shards ?? 0}`, () => sc.scene.start('Talent', { back: 'StageSelect' }), 'secondary'], ['🛒 상점', () => sc.scene.start('SoulStore', { back: 'StageSelect' }), 'secondary']], w = [120, 98, 142, 134, 204, 128]; let bx = 1262 - w.reduce((a, q) => a + q + 6, -6); B.forEach(([t, f, v], i) => { button(sc, bx + w[i] / 2, y, w[i], h, t, f, { size: ph ? 26 : 22, depth: 50, variant: v }); bx += w[i] + 6; });
  }
}
