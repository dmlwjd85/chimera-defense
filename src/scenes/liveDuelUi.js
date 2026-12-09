// 실시간 대결(2026-12-09) — 연전 장면(GauntletScene) 안에서 도는 부분.
// 화면: 두 기기 모두 왼쪽 = 방장 덱, 오른쪽 = 손님 덱(같은 화면). 라운드마다
//   방장: 보통 정비 화면에서 자리·작전 → ▶ 출발   손님: 오른쪽 자리 칸을 눌러 자리 바꾸기 + 작전 → ✔ 준비
//   둘 다 준비(또는 시간 끝) → 방장이 판 상태를 통째로 올림 → 두 기기가 그 상태에서 고정 간격으로 똑같이 싸움.
import { button, style, speciesImage } from './ui.js';
import { snapshotRun, restoreRun } from '../logic/runSave.js';
import { tickGauntlet, nextEncounter, enemyLayout } from '../logic/gauntlet.js';
import { PLANS, PLAN_LABEL } from '../logic/duel.js';
import { liveRound, applyGuestPick, stateHash, LIVE } from '../logic/liveDuel.js';
import { watchRoom, patchRoom, myUid } from '../net/duelRoom.js';
import { writeSave } from '../logic/meta.js';
import { sfx } from './sfx.js';

/** 장면이 열릴 때: 방 지켜보기 시작 */
export async function liveBegin(sc) {
  const L = sc.live;
  L.sent = {}; L.started = {}; L.acc = 0; L.room = null;
  L.off = await watchRoom(L.code, (room) => liveOnRoom(sc, room));
  sc.events.once('shutdown', () => { L.off?.(); L.off = null; });
}

/** 고정 간격 규칙(두 기기 똑같이): 화면 속도와 상관없이 1/60초씩 */
export function liveTick(sc, dt) {
  const L = sc.live;
  L.acc += dt;
  let n = 0;
  while (L.acc >= LIVE.step && n < LIVE.maxSteps && sc.state.phase === 'fight') {
    tickGauntlet(sc.state, sc.D, LIVE.step); L.acc -= LIVE.step; n++;
    L.ticks = (L.ticks ?? 0) + 1;
    if (L.ticks % 60 === 0 && globalThis.__liveLog) globalThis.__liveLog.push([L.ticks, stateHash(sc.state)]);   // 시험용: 1초마다 지문
  }
  if (n >= LIVE.maxSteps) L.acc = Math.min(L.acc, LIVE.step * 2);   // 너무 밀리면 그림만 늦게 따라감(규칙은 같음)
}

/** 손님은 정비 때 왼쪽(방장) 동물을 못 건드림, 둘 다 싸우는 동안은 누르기 없음 */
export const liveLock = (sc) => !!sc.live && (sc.state?.phase === 'fight' || sc.live.role === 'guest');

function liveOnRoom(sc, room) {
  const L = sc.live;
  if (!sc.sys?.isActive() || !sc.state) return;
  if (!room) return;
  L.room = room;
  const me = myUid();
  if (room.left && room.left !== me && !L.over) { liveOver(sc, true, '친구가 나갔어요'); return; }
  const s = sc.state, n = liveRound(s);
  // 라운드 시작(방장이 올린 판)
  if (room.round?.n === n && !L.started[n] && s.phase === 'regroup') { liveStart(sc, room.round.snap, n); return; }
  if (L.role === 'host' && s.phase === 'regroup') {
    if (room.gpick?.n === n) sc.liveStatus?.setText('🟢 친구 준비 끝!' + (L.hostReady === n ? '' : ' ▶ 출발을 눌러요'));
    if (L.hostReady === n && !L.sent[n] && (room.gpick?.n === n || L.waitOver === n)) liveSend(sc, room.gpick?.n === n ? room.gpick : null, n);
  }
}

/** 정비 화면을 그린 뒤: 방장은 상태 줄, 손님은 자기 자리 고르기 칸 */
export function liveRegroup(sc) {
  const L = sc.live, s = sc.state, n = liveRound(s);
  L.prepAt = sc.time.now; L.hostReady = 0;
  sc.liveTimer?.remove(); sc.liveTimer = null;
  const left = () => Math.max(0, Math.ceil((L.prepAt + LIVE.prepSec * 1000 - sc.time.now) / 1000));
  const [hn, gn] = L.names ?? ['방장', '손님'];
  sc.addUi(sc.add.text(640, 76, L.role === 'host' ? `📡 왼쪽 나(👑) · 오른쪽 ${gn}` : `📡 왼쪽 👑${hn} · 오른쪽 나`, style(15, '#9fe0ff', { stroke: '#000', strokeThickness: 3, backgroundColor: '#0d1222aa', padding: { x: 8, y: 2 } })).setOrigin(0.5, 0).setDepth(2003));
  if (L.role === 'host') {
    sc.liveStatus = sc.addUi(sc.add.text(684, 172, '⏳ 친구가 자리·작전 고르는 중', style(15, '#ffd84d')).setDepth(2002));
    if (L.room?.gpick?.n === n) sc.liveStatus.setText('🟢 친구 준비 끝! ▶ 출발을 눌러요');
    const t = sc.addUi(sc.add.text(1240, 142, '', style(18, '#ffffff')).setOrigin(1, 0).setDepth(2002));
    sc.liveTimer = sc.time.addEvent({ delay: 250, loop: true, callback: () => { if (!t.active) return; const k = left(); t.setText(`⏱ ${k}`); if (k <= 0 && !L.hostReady) liveGo(sc); } });
    sc.time.delayedCall(0, () => liveOnRoom(sc, L.room));   // 늦게 끝난 쪽: 이미 와 있는 소식 처리
    return;
  }
  // 손님: 정비 화면을 걷어 내고 내 칸만
  sc.clearUi();
  const spec = s.plan[s.enc], lay = enemyLayout(s, sc.D, spec);
  L.pick = { n, plan: L.pick?.plan ?? s.duel.foePlan ?? 'front', seats: Object.fromEntries(spec.ids.map((id, i) => [id, lay.seats[i]])) };
  const objs = [], ring = [], icon = {};
  let sel = null;
  const at = (k) => sc.seatXYe(k);
  const draw = () => {
    objs.forEach((o) => o.destroy()); objs.length = 0;
    for (let k = 0; k < 9; k++) { const p = at(k); const c = sc.add.ellipse(p.x, p.y + 30, 150 * p.s, 46 * p.s, 0x1f2a4a, 0.6).setStrokeStyle(3, 0x58b0ff, 0.9).setDepth(2001).setInteractive({ useHandCursor: true }); c.on('pointerup', () => tapSeat(k)); objs.push(c); ring[k] = c; }
    for (const id of spec.ids) {
      const k = L.pick.seats[id]; if (k == null) continue; const p = at(k), def = sc.D.enemyById[id];
      const im = speciesImage(sc, def.animal ?? def.chimera?.parts?.[0] ?? 'tiger', def.stage ?? 'young', p.x, p.y - 6, 124 * p.s);
      if (im) { im.setDepth(2002).setFlipX(true); objs.push(im); }
      const hit = sc.add.zone(p.x, p.y, 90, 100).setDepth(2003).setInteractive({ useHandCursor: true }); hit.on('pointerup', () => { sel = sel === id ? null : id; draw(); }); objs.push(hit);
      const lab = sc.add.text(p.x, p.y + 58, def.name, style(13, sel === id ? '#ffd84d' : '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2003); objs.push(lab);
      icon[id] = p;
    }
    if (sel) { const p = icon[sel]; if (p) objs.push(sc.add.circle(p.x, p.y - 10, 56, 0xffd84d, 0.18).setStrokeStyle(3, 0xffd84d).setDepth(2001)); }
  };
  const tapSeat = (k) => {
    if (!sel || L.sentPick === n) return;
    const other = Object.keys(L.pick.seats).find((id) => L.pick.seats[id] === k);
    if (other) L.pick.seats[other] = L.pick.seats[sel];
    L.pick.seats[sel] = k; sel = null; sfx('click'); draw();
  };
  sc.liveGuestObjs = objs;
  sc.events.once('liveclear', () => { objs.forEach((o) => o.destroy()); objs.length = 0; });
  draw();
  sc.addUi(sc.add.rectangle(960, 664, 620, 96, 0x0d1222, 0.92).setStrokeStyle(2, 0xd4b06a).setDepth(2000));
  const head = sc.addUi(sc.add.text(660, 624, `라운드 ${n} · 오른쪽이 내 덱 — 동물을 누르고 빈 칸을 눌러 자리 바꾸기`, style(14, '#ffe6b0')).setDepth(2002));
  const planBtns = PLANS.map((p, i) => sc.addUi(button(sc, 730 + i * 122, 676, 116, 44, PLAN_LABEL[p], () => { if (L.sentPick === n) return; L.pick.plan = p; paintPlan(); sfx('click'); }, { depth: 2002, size: 15, fill: 0x1f2a4a })));
  const paintPlan = () => planBtns.forEach((b, i) => b.set?.((L.pick.plan === PLANS[i] ? '✔ ' : '') + PLAN_LABEL[PLANS[i]]));
  paintPlan();
  const t = sc.addUi(sc.add.text(1240, 624, '', style(16, '#ffffff')).setOrigin(1, 0).setDepth(2002));
  const ready = sc.addUi(button(sc, 1160, 676, 150, 50, '✔ 준비', () => send(), { depth: 2002, size: 20, fill: 0x2e6a3a, stroke: 0x9cff6b }));
  const send = () => {
    if (L.sentPick === n) return;
    L.sentPick = n; ready.set?.('기다리는 중'); head.setText('준비 끝! 방장이 ▶ 출발하면 시작해요'); sfx('click');
    patchRoom(L.code, { gpick: { ...L.pick, seats: { ...L.pick.seats } } });
  };
  sc.liveTimer = sc.time.addEvent({ delay: 250, loop: true, callback: () => { if (!t.active) return; const k = left(); t.setText(`⏱ ${k}`); if (k <= 0) send(); } });
  sc.time.delayedCall(0, () => liveOnRoom(sc, L.room));
}

/** ▶ 출발(방장) */
export function liveGo(sc) {
  const L = sc.live, s = sc.state, n = liveRound(s);
  if (L.role !== 'host' || L.hostReady === n) return;
  L.hostReady = n; sfx('click');
  sc.liveStatus?.setText(L.room?.gpick?.n === n ? '🟢 시작!' : '⏳ 친구 준비를 기다려요');
  patchRoom(L.code, { hready: n });
  sc.time.delayedCall(LIVE.waitSec * 1000, () => { if (liveRound(sc.state) === n && !L.sent[n]) { L.waitOver = n; liveOnRoom(sc, L.room); } });
  liveOnRoom(sc, L.room);
}

/** 방장: 손님 고른 것을 넣고 판 상태를 올림 */
function liveSend(sc, gpick, n) {
  const L = sc.live, s = sc.state;
  L.sent[n] = true;
  if (gpick) applyGuestPick(s, gpick);
  const snap = snapshotRun(s);
  patchRoom(L.code, { round: { n, snap } }).then((ok) => { if (!ok) { L.sent[n] = false; sc.toast('보내지 못했어요. 다시 ▶ 출발', '#ff8a7a'); L.hostReady = 0; } });
}

/** 두 기기 모두: 받은 판 상태로 바꾸고 싸움 시작 */
function liveStart(sc, snap, n) {
  const L = sc.live;
  const st = restoreRun(snap, sc.D);
  if (!st) { sc.toast('판을 읽지 못했어요', '#ff8a7a'); return; }
  L.started[n] = true; L.acc = 0;
  sc.liveTimer?.remove(); sc.liveTimer = null;
  sc.events.emit('liveclear');
  sc.state = st;
  const r = nextEncounter(st, sc.D);
  if (!r.ok) { sc.toast('출전할 동물이 없어요', '#ff8a7a'); return; }
  sc.startFightView();
}

/** 판이 끝났을 때(장면 finish에서): 기록하고 대기실로 */
export function liveFinish(sc) {
  const s = sc.state, L = sc.live;
  const hostWin = s.result === 'clear', iWin = L.role === 'host' ? hostWin : !hostWin;
  if (L.role === 'host') patchRoom(L.code, { status: 'done', final: { hostWin, h: s.wins, g: s.losses } });
  liveOver(sc, iWin, null, L.role === 'host' ? [s.wins, s.losses] : [s.losses, s.wins]);
}

/** 내가 나감(🏠) */
export function liveQuit(sc) { patchRoom(sc.live.code, { left: myUid() }); }

function liveOver(sc, iWin, why = null, score = null) {
  const L = sc.live;
  if (L.over) return;
  L.over = true; sc.leaving = true;
  const save = sc.save, rec = (save.live ??= { wins: 0, losses: 0 });
  if (iWin) rec.wins += 1; else rec.losses += 1;
  writeSave(sc.registry.get('storage'), save);
  sc.fx.banner(iWin ? '실시간 대결 승리!' : '실시간 대결 패배…', iWin ? '#ffd84d' : '#ff8a7a', why ?? (score ? `나 ${score[0]} : ${score[1]} 친구` : ''));
  sc.time.delayedCall(2400, () => sc.scene.start('LiveDuel', { last: { win: iWin, score, why } }));
}
