// 서로 지키기의 그림(2026-12-27). 규칙은 logic/bodyguard.js.
//  노림(prey): 적이 우리 친구 하나를 쏘아보고 그 친구가 움찔 → 지킴(act.cover): 탱커가 훌쩍 뛰어들어 막아섬 → 보답(act.pay)·이번엔 내가(peel.repay)
import { toward } from './battleLine.js';
import { sfx } from './sfx.js';
import { vibe } from './feel.js';

const GAP = 96, SPEED = 470;      // 친구와 막아선 탱커 사이(px) · 뛰어드는 빠르기(px/초)
const RED = 0xff7381, BLUE = 0x7deaff, GREEN = 0x76ffc1, GOLD = 0xffd669;
const LINES = {
  prey: ['히익!', '이쪽으로 와요!', '도와줘!', '무서워!'], cover: ['내 뒤로!', '어딜!', '내가 막을게!', '건드리지 마!', '물러서!'],
  close: ['안 돼!', '휴, 늦지 않았어!'], thanks: ['고마워!', '든든해!', '살았다!', '역시!'], pay: ['되갚아 줄게!', '같이 가자!', '이얍!'], repay: ['이번엔 내가!', '내가 도울게!', '조금만 버텨!'],
};
const alive = (v) => !!v?.c?.scene && v.c.visible && !v.dying && !v.onBench;

export class GuardActs {
  constructor(sc) { this.sc = sc; this.ink = sc.add.graphics().setDepth(1455); this.top = sc.add.graphics().setDepth(1456); this.reset(); }      // ink = 바닥 고리·점선, top = 머리 위 땀방울
  reset() { this.prey = []; this.n = {}; this.ink?.clear(); this.top?.clear(); }
  /** 같은 말이 이어지지 않게 돌아가며. every = 몇 번에 한 번 말하나 */
  word(kind, every = 1) { const k = (this.n[kind] = (this.n[kind] ?? -1) + 1); return k % every ? null : LINES[kind][Math.floor(k / every) % LINES[kind].length]; }
  say(v, kind, col, late = 0, dur = 0.62, every = 1) { const w = this.word(kind, every); if (w && alive(v)) this.sc.teamPlay.speak(v, w, col, late, dur); }

  on(ev) {
    const sc = this.sc;
    if (ev.type === 'prey') {
      const a = sc.eViews.get(ev.eid), b = sc.uViews.get(ev.uid); if (!alive(a) || !alive(b)) return;
      this.prey = this.prey.filter((p) => p.a !== a); this.prey.push({ a, b, at: sc.state.time });
      a.glare = sc.time.now + 700; if (!b.dash && !b.dive) b.kick = { t: 0, dur: 0.34, px: -13 * toward(b.c.x, a.c.x, 1), hop: 12 };
      this.say(b, 'prey', RED, 0.06, 0.6, 2); sfx('weak', -8);
    } else if (ev.type === 'act' && ev.side === 'u' && ev.pay) this.say(sc.uViews.get(ev.uid), 'pay', GOLD, 0, 0.55, 2);
    else if (ev.type === 'act' && ev.side === 'e') this.prey = this.prey.filter((p) => p.a !== sc.eViews.get(ev.eid));
    else if (ev.type === 'clashPart') this.part(ev);
  }
  /** 힘싸움에서 떨어짐: 서로 밀치며 한 발씩 물러남(친구를 구하러 갈 때는 우리 탱커만 뿌리치고 나감) */
  part(ev) {
    const sc = this.sc, a = sc.uViews.get(ev.uid), b = sc.eViews.get(ev.eid);
    for (const [v, dir] of [[a, -1], [b, 1]]) if (alive(v)) { v.sumo = null; if (v.rig) v.rig.inst.timeScale = 1; v.kick = { t: 0, dur: 0.36, px: dir * 44, hop: 10 }; }
    if (alive(a) && alive(b)) { sc.fx.burst?.('puff', (a.c.x + b.c.x) / 2, a.c.y + 26, 6, 0xd9c49a); if (ev.why === 'cover') sc.fx.impact?.(b.c.x - 20, b.c.y - 20, 0xffe066, 0.8); }
  }
  /**
   * 막아서기: 탱커 g가 노려진 친구 f의 앞(적 v 쪽)으로 훌쩍 뛰어듦.
   * 반환 { x, y, side, landed(), after(fn) } — 적의 공격은 이 자리로 오고, 내려선 다음에 맞음
   */
  leap(g, f, v, ev) {
    const sc = this.sc, side = toward(f.c.x, v.c.x, 1), fx = f.dash || f.dive ? f.baseX ?? f.c.x : f.bx ?? f.c.x, fy = f.dash || f.dive ? f.baseY ?? f.c.y : f.by ?? f.c.y;
    const gap = ev.melee ? Math.max(52, Math.min(GAP, Math.abs(v.c.x - fx) * 0.62)) : GAP;      // 적이 벌써 코앞이면 그 사이로 비집고 들어감
    const x = Math.max(150, Math.min(1130, fx + side * gap)), y = fy + 5, r = g.rig?.inst;
    sc.landDash(g); g.lunge = g.wind = g.drive = g.kick = g.near = null; g.sumo = null; if (r) r.timeScale = 1;
    const dist = Math.hypot(x - g.c.x, y - g.c.y), near = dist < 30, d = near ? 0.05 : Math.max(0.24, dist / SPEED), cov = { x, y, side, f, g, close: !!ev.close, t0: sc.time.now, max: 1000 * d * 2.4 + 500 };
    const land = () => {
      if (cov.done) return; cov.done = true; if (!g.c?.scene) return;
      g.frontUntil = sc.time.now + 700; g.guardFace = [side, sc.time.now + 900]; sc.playAny(g, ['block', 'push', 'attack']);
      if (!near) { sc.fx.burst?.('puff', g.c.x, g.c.y + 28, 7, 0xe6d3a8); sfx('step', -4); }
    };
    if (near) land();
    else {
      g.dive = { hero: true, i: -1, t: 0, segs: [{ d, to: [x, y], arc: Math.min(66, 26 + dist * 0.14), enter: () => { sc.playAny(g, ['leap', 'run', 'move']); sc.fx.burst?.('puff', g.c.x, g.c.y + 28, 5, 0xd9c49a); } }, { d: 0.62, to: 'stay', enter: land }] };
    }
    this.say(g, ev.close ? 'close' : 'cover', ev.close ? GOLD : BLUE, 0, 0.66); sfx('gust', -6);
    if (ev.close) sc.spot([g, f, v], 560);      // 아슬아슬: 셋만 남기고 잠깐 어둡고 느리게
    cov.landed = () => cov.done || !g.c?.scene || sc.time.now - cov.t0 > cov.max;
    cov.left = () => (cov.done ? 0 : Math.max(0, (g.dive?.segs?.[0]?.d ?? d) - (g.dive?.i === 0 ? g.dive.t : 0)));
    cov.before = (ms, fn) => { const tick = () => { if (!sc.sys?.isActive()) return; if (cov.landed() || cov.left() * 1000 <= ms) fn(); else sc.time.delayedCall(16, tick); }; tick(); };
    cov.after = (fn) => { const tick = () => { if (!sc.sys?.isActive()) return; if (cov.landed()) { land(); fn(); } else sc.time.delayedCall(16, tick); }; tick(); };
    return cov;
  }
  /** 막아 낸 순간: 방패 빛, 온 적은 튕겨 나가고, 뒤에 있던 친구는 폴짝 */
  block(cov, v, ev) {
    const sc = this.sc, { g, f, side } = cov; if (!alive(g)) return;
    sc.playAny(g, ['block', 'push', 'attack']); g.kick = { t: 0, dur: 0.24, px: -side * (ev.heavy ? 20 : 12) };
    sc.motionFX.add('blockPulse', 420, { b: g, repel: cov.close && ev.melee && !ev.boss, ink: cov.close ? 0xffdd72 : 0x83faff }); sc.fx.impact?.(g.c.x + side * 40, g.c.y - 20, cov.close ? 0xffe066 : 0x9fe8ff, ev.heavy ? 1.3 : 1);
    if (ev.melee && alive(v) && !ev.boss) { v.kick = { t: 0, dur: 0.46, px: side * (ev.heavy ? 88 : 64), hop: 26 }; sc.hitReact(v, false, false, 'basic'); }
    if (alive(f)) { if (!f.dash && !f.dive) f.kick = { t: 0, dur: 0.4, px: 0, hop: 20 }; this.say(f, 'thanks', GREEN, 0.28, 0.62, cov.close ? 1 : 2); if (cov.close) sc.fx.burst?.('heart', f.c.x, f.c.y - 62, 4, 0xff8fb0); }
    sc.cameras.main.shake(cov.close ? 150 : 90, cov.close ? 0.005 : 0.0028); sfx('shield'); vibe(cov.close ? 34 : 18); sc.freeze(g, 60); if (ev.melee) sc.freeze(v, 60);
  }
  /** 이번엔 내가: 지친 탱커를 구하러 */
  repay(p, f) { this.say(p, 'repay', GREEN, 0, 0.66); this.say(f, 'thanks', BLUE, 0.5, 0.6); }

  /** 노리는 동안: 적 → 친구로 붉은 점선이 달려가고 친구 발밑에 고리(닿을 때까지만) */
  update() {
    const g = this.ink.clear(), h = this.top.clear(), sc = this.sc, t = sc.state.time; if (sc.state.phase !== 'fight') { if (this.prey.length) this.prey = []; return; }
    this.prey = this.prey.filter((p) => t - p.at < 1.1 && alive(p.a) && alive(p.b));
    for (const { a, b, at } of this.prey) {
      const k = Math.min(1, (t - at) / 0.3), x0 = a.c.x, y0 = a.c.y + 30, x1 = b.c.x, y1 = b.c.y + 32, d = Math.hypot(x1 - x0, y1 - y0) || 1, p = 0.65 + 0.35 * Math.sin(t * 16);
      g.lineStyle(4, RED, 0.85 * p).strokeEllipse(x1, y1, 100 - 18 * k, 26 - 5 * k);
      for (let q = 26 + (t * 150) % 26; q < (d - 40) * k; q += 26) g.lineBetween(x0 + (x1 - x0) * q / d, y0 + (y1 - y0) * q / d, x0 + (x1 - x0) * (q + 12) / d, y0 + (y1 - y0) * (q + 12) / d);
      // 노려진 친구 머리 위 땀방울
      const dy = ((t - at) * 2.2) % 1; h.fillStyle(0x9fe0ff, 0.95 - dy * 0.6).fillCircle(x1 - 22, b.c.y - 58 + dy * 18, 4).fillTriangle(x1 - 26, b.c.y - 59 + dy * 18, x1 - 18, b.c.y - 59 + dy * 18, x1 - 22, b.c.y - 69 + dy * 18);
    }
  }
}
