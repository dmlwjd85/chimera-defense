// 실시간 대결(2026-12-09) — 연전 장면(GauntletScene) 안에서 도는 부분.
// 화면: 두 기기 모두 왼쪽 = 방장 덱, 오른쪽 = 손님 덱(같은 화면). 라운드마다
//   방장: 보통 정비 화면에서 자리·작전 → ▶ 출발   손님: 오른쪽 자리 칸을 눌러 자리 바꾸기 + 작전 → ✔ 준비
//   둘 다 준비(또는 시간 끝) → 방장이 판 상태를 통째로 올림 → 두 기기가 그 상태에서 고정 간격으로 똑같이 싸움.
import { button, style, speciesImage } from './ui.js';
import { snapshotRun, restoreRun } from '../logic/runSave.js';
import { nextEncounter, enemyLayout } from '../logic/gauntlet.js';
import { makeSync, syncStep, syncPress, syncReceive } from '../logic/liveSync.js';
import { canShout, kindsOf } from '../logic/duelRules.js';
import { preyLine } from './duelUi.js';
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

/** 고정 간격 규칙(두 기기 똑같이): 화면 속도와 상관없이 1/60초씩. 📣 함성은 칸 번호로 주고받음(liveSync.js) */
export function liveTick(sc, dt) {
  const L = sc.live, S = L.sync;
  if (!S || sc.state !== S.state) return;
  // 친구가 외친 함성(방에 올라온 것): 이 라운드 것이면 받아 넣음. 늦게 온 것은 되돌려 다시 계산
  { const x = L.room?.[L.role === 'host' ? 'shoutG' : 'shoutH']; if (x?.n === L.cur && sc.state.phase === 'fight') syncReceive(S, { side: L.role === 'host' ? 'e' : 'u', tick: x.tick }); }
  L.acc += dt;
  let n = 0;
  while (L.acc >= LIVE.step && n < LIVE.maxSteps && sc.state.phase === 'fight') {
    syncStep(S); L.acc -= LIVE.step; n++;
    L.ticks = (L.ticks ?? 0) + 1;
    if (L.ticks % 60 === 0 && globalThis.__liveLog) globalThis.__liveLog.push([L.ticks, stateHash(sc.state)]);   // 시험용: 1초마다 지문
  }
  if (n >= LIVE.maxSteps) L.acc = Math.min(L.acc, LIVE.step * 2);   // 너무 밀리면 그림만 늦게 따라감(규칙은 같음)
}

/** 📣 함성(이 기기 사람): 조금 뒤 칸에 잡아 두고 친구 기기에 알림 */
export function livePress(sc) {
  const L = sc.live, side = L.role === 'host' ? 'u' : 'e';
  if (!L.sync || L.pressed || !canShout(sc.state, sc.D, side)) return { ok: false };
  const x = syncPress(L.sync, side);
  if (!x) return { ok: false };
  L.pressed = true;
  patchRoom(L.code, { [L.role === 'host' ? 'shoutH' : 'shoutG']: { n: L.cur, tick: x.tick } });
  return { ok: true };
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
  sc.addUi(sc.add.text(L.role === 'host' ? 300 : 640, L.role === 'host' ? 118 : 66, L.role === 'host' ? `📡 왼쪽 나(👑) · 오른쪽 ${gn}` : `📡 왼쪽 👑${hn} · 오른쪽 나`, style(15, '#9fe0ff', { stroke: '#000', strokeThickness: 3, backgroundColor: '#0d1222aa', padding: { x: 8, y: 2 } })).setOrigin(0.5, 0).setDepth(2003));
  if (L.role === 'host') {
    sc.liveStatus = sc.addUi(sc.add.text(300, 146, '⏳ 친구가 자리·작전 고르는 중', style(17, '#ffd84d', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5, 0).setDepth(2002));
    if (L.room?.gpick?.n === n) sc.liveStatus.setText('🟢 친구 준비 끝! ▶ 출발을 눌러요');
    const t = sc.addUi(sc.add.text(568, 118, '', style(24, '#ffffff', { stroke: '#000', strokeThickness: 4 })).setOrigin(0.5, 0).setDepth(2002));
    sc.liveTimer = sc.time.addEvent({ delay: 250, loop: true, callback: () => { if (!t.active) return; const k = left(); t.setText(`⏱ ${k}`); if (k <= 0 && !L.hostReady) liveGo(sc); } });
    sc.time.delayedCall(0, () => liveOnRoom(sc, L.room));   // 늦게 끝난 쪽: 이미 와 있는 소식 처리
    return;
  }
  // 손님: 정비 화면을 걷어 내고 내 칸만
  sc.clearUi();
  const spec = s.plan[s.enc], lay = enemyLayout(s, sc.D, spec);
  L.pick = { n, plan: L.pick?.plan ?? s.duel.foePlan ?? 'front', seats: Object.fromEntries(spec.ids.map((id, i) => [id, lay.seats[i]])), swap: null };
  const ids = () => spec.ids.map((id) => (L.pick.swap?.out === id ? L.pick.swap.in : id)), bench = () => (s.duel.foeBench ?? []).map((id) => (L.pick.swap?.in === id ? L.pick.swap.out : id));
  const maySwap = (s.duel.swap?.e ?? 0) > 0 && bench().length > 0, foes = s.field.filter((u) => !u.companion).flatMap(kindsOf);
  const objs = [], ring = [], icon = {};
  let sel = null;
  const at = (k) => sc.seatXYe(k);
  const draw = () => {
    objs.forEach((o) => o.destroy()); objs.length = 0;
    for (let k = 0; k < 9; k++) { const p = at(k); const c = sc.add.ellipse(p.x, p.y + 30, 150 * p.s, 46 * p.s, 0x1f2a4a, 0.6).setStrokeStyle(3, 0x58b0ff, 0.9).setDepth(2001).setInteractive({ useHandCursor: true }); c.on('pointerup', () => tapSeat(k)); objs.push(c); ring[k] = c; }
    for (const id of ids()) {
      const k = L.pick.seats[id]; if (k == null) continue; const p = at(k), def = sc.D.enemyById[id];
      const im = speciesImage(sc, def.animal ?? def.chimera?.parts?.[0] ?? 'tiger', def.stage ?? 'young', p.x, p.y - 6, 124 * p.s);
      if (im) { im.setDepth(2002).setFlipX(true); objs.push(im); }
      const hit = sc.add.zone(p.x, p.y, 90, 100).setDepth(2003).setInteractive({ useHandCursor: true }); hit.on('pointerup', () => { if (sel && bench().includes(sel) && !def.companion) { doSwap(id, sel); return; } sel = sel === id ? null : id; draw(); }); objs.push(hit);
      const pl = def.companion || !def.animal ? null : preyLine(sc.D, def.animal, foes);   // good = 상대가 나를 이김, bad = 내가 상대를 이김(내 쪽에서 본 천적)
      const lab = sc.add.text(p.x, p.y + 58, `${pl?.bad.length ? '👍' : ''}${pl?.good.length ? '😱' : ''} ${def.name}`, style(15, sel === id ? '#ffd84d' : '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2003); objs.push(lab);
      icon[id] = p;
    }
    // 후보(진 라운드 뒤에만 바꿀 수 있음): 후보를 누르고 뺄 동물을 누름
    bench().forEach((id, i) => {
      const def = sc.D.enemyById[id], x = 1118 + i * 96, y = 118, on = sel === id;
      objs.push(sc.add.rectangle(x, y, 84, 84, on ? 0x5a4414 : 0x24303f, 0.95).setStrokeStyle(3, maySwap ? 0xffd84d : 0x58b0ff, maySwap ? 1 : 0.6).setDepth(2001));
      const im = speciesImage(sc, def.animal, 'adult', x, y - 10, 56); if (im) { im.setDepth(2002).setFlipX(true).setAlpha(maySwap ? 1 : 0.6); objs.push(im); }
      objs.push(sc.add.text(x, y + 30, def.name, style(14, '#ffffff', { stroke: '#000', strokeThickness: 3 })).setOrigin(0.5).setDepth(2003));
      const z = sc.add.zone(x, y, 84, 84).setDepth(2003).setInteractive({ useHandCursor: true }); z.on('pointerup', () => { if (L.sentPick === n) return; if (!maySwap) { sc.toast(s.duel.last ? '이긴 쪽은 그대로 싸워요' : '후보는 라운드를 진 뒤에 바꿀 수 있어요'); return; } sel = on ? null : id; draw(); }); objs.push(z);
    });
    if (bench().length) objs.push(sc.add.text(1066, 118, L.pick.swap ? '🔁 바꿨어요!\n같은 둘을 다시 누르면 되돌려요' : maySwap ? '🔁 진 쪽 교체 1번!\n후보를 누르고 뺄 동물을 눌러요' : '후보', style(18, maySwap ? '#ffd84d' : '#8fd3ff', { stroke: '#000', strokeThickness: 4, align: 'right' })).setOrigin(1, 0.5).setDepth(2003));
    if (sel) { const p = icon[sel]; if (p) objs.push(sc.add.circle(p.x, p.y - 10, 56, 0xffd84d, 0.18).setStrokeStyle(3, 0xffd84d).setDepth(2001)); }
  };
  /** out(출전) ↔ inn(후보). 방금 바꾼 짝을 다시 바꾸면 되돌리기 */
  const doSwap = (out, inn) => {
    if (L.sentPick === n) return;
    const undo = L.pick.swap && L.pick.swap.in === out && L.pick.swap.out === inn;
    if (L.pick.swap && !undo) { sc.toast('이번 라운드 교체는 다 썼어요'); sel = null; draw(); return; }
    const k = L.pick.seats[out]; delete L.pick.seats[out]; L.pick.seats[inn] = k;
    L.pick.swap = undo ? null : { out, in: inn }; sel = null; sfx('evolve'); draw();
  };
  const tapSeat = (k) => {
    if (!sel || bench().includes(sel) || L.sentPick === n) return;
    const other = Object.keys(L.pick.seats).find((id) => L.pick.seats[id] === k);
    if (other) L.pick.seats[other] = L.pick.seats[sel];
    L.pick.seats[sel] = k; sel = null; sfx('click'); draw();
  };
  sc.liveGuestObjs = objs;
  sc.events.once('liveclear', () => { objs.forEach((o) => o.destroy()); objs.length = 0; });
  draw();
  sc.addUi(sc.add.rectangle(960, 664, 620, 96, 0x0d1222, 0.92).setStrokeStyle(2, 0xd4b06a).setDepth(2000));
  const head = sc.addUi(sc.add.text(660, 624, `라운드 ${n} · 오른쪽이 내 덱! 동물을 누르고 칸을 누르면 자리가 바뀌어요`, style(16, '#ffe6b0')).setDepth(2002));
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
  if (gpick) applyGuestPick(s, gpick, sc.D);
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
  L.sync = makeSync(st, sc.D); L.cur = n; L.pressed = false; sc.livePress = () => livePress(sc);
  sc.startFightView();
}

/** 판이 끝났을 때(장면 finish에서): 기록하고 대기실로 */
export function liveFinish(sc, tries = 0) {
  const s = sc.state, L = sc.live;
  // 손님은 방장 결과를 따름(함성이 끝날 무렵 늦게 닿으면 서로 다를 수 있음): 4초까지 기다리고, 안 오면 이 기기 결과로
  if (L.role === 'guest' && !L.room?.final && tries < 16 && !L.over) { sc.time.delayedCall(250, () => liveFinish(sc, tries + 1)); return; }
  if (L.role === 'guest' && L.room?.final) { const f = L.room.final; liveOver(sc, !f.hostWin, null, [f.g, f.h]); return; }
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
