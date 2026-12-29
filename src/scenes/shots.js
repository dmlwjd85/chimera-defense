// 역할 구분(2026-12-25 "딜러는 원거리와 근접을 구분, 서포터는 맨 뒤에서 버프·응원·원거리 공격을 구분"):
// 원거리 공격은 쏘는 동작의 손·입·무기 끝에서 투사체가 나가고, 서포터는 버프(기 모으기)·응원(폴짝)·시그니처 포즈를 따로 씀.
// 그림: public/assets/fx/shots.png (tools/alive/proj.py), 동작: tools/alive/role.py
import Phaser from 'phaser';
import { SHOT_ROWS, SHOT_N, SHOT_W, SHOT_H } from './shotRows.js';
import { shotOf } from '../logic/shotKind.js';
import { growFx } from '../logic/blowTiers.js';
export { shotOf };
export const SHOT_KEY = 'shots';
export function queueShots(scene) { if (!scene.textures.exists(SHOT_KEY)) scene.load.spritesheet(SHOT_KEY, 'assets/fx/shots.png', { frameWidth: SHOT_W, frameHeight: SHOT_H }); }
/** 날아가는 모양(aim 가리키는 쪽 · spin 빙글 · wob 흔들) · 포물선 높이 · 맞을 때 색 · 흩어지는 조각 */
const FLY = {
  foxfire: ['aim', .1, 0x7fffd4, 'rise'], violet: ['aim', .1, 0xe08bff, 'rise'], sunfire: ['aim', .08, 0xffd35a, 'rise'], fire: ['aim', .1, 0xff8a3a, 'rise'], dusk: ['aim', .08, 0xa48cff, 'rise'],
  crow: ['aim', .06, 0x7a86c8, 'leaf'], eagle: ['aim', .06, 0xf0d2a0, 'leaf'], bolt: ['aim', 0, 0xfff07a, 'spark'], peach: ['spin', .3, 0xffa77a, 'puff'], carrot: ['aim', .16, 0xffa040, 'leaf'], moon: ['slow', .26, 0xfff0b0, 'star'],
  note: ['wob', .16, 0xffe066, 'note'], duet: ['wob', .16, 0x9cff6b, 'note'], song: ['aim', 0, 0xffe066, 'note'], chirp: ['aim', 0, 0x9cff6b, 'note'], slash: ['aim', 0, 0xffe9a0, 'spark'], gale: ['aim', 0, 0xa8ffe0, 'leaf'],
  leaf: ['aim', .12, 0x9cff6b, 'leaf'], water: ['aim', .12, 0x8fdcff, 'bubble'], rock: ['spin', .28, 0xd9c49a, 'puff'], star: ['spin', .14, 0xfff0a0, 'star'], cheese: ['spin', .28, 0xffdf7a, 'puff'],
  cone: ['spin', .3, 0xd9a35c, 'leaf'], needle: ['aim', .04, 0x9cff6b, 'leaf'], potion: ['spin', .34, 0x9be34a, 'bubble'], hex: ['wob', .12, 0xc79bff, 'star'], pollen: ['spin', .16, 0xf08ad0, 'star'], sonic: ['aim', 0, 0xa77bea, 'puff'],
  venom: ['aim', .1, 0x9be34a, 'bubble'], pearl: ['slow', .1, 0x7ff0e0, 'star'],
};
/** 쏘는 그림에서 투사체가 떠나는 곳(화면 좌표). 자료가 없으면 몸 앞쪽 */
export function muzzle(v, clip, dir = 1) {
  const r = v?.rig, d = r?.inst?.dot, m = d?.alive?.mz?.[clip], sp = r?.view?.sprite;
  if (!m || !sp?.scene) return [v.c.x + dir * 24, v.c.y - 40];
  const q = sp.getWorldTransformMatrix().transformPoint((m[0] - (d.anchorX ?? 0)) * (r.inst.facing ?? 1), m[1] - d.foot - 1); return [q.x, q.y];
}
/** 투사체 하나를 날림. n이 여럿이면 부채꼴로 잇따라(첫 발이 맞을 때 onHit) */
export function flyShot(scene, row, from, to, { big = false, n = 1, onHit = null, size = 1, lob = false } = {}) {
  const k0 = SHOT_ROWS.indexOf(row), F = FLY[row];
  if (k0 < 0 || !F || !scene.textures.exists(SHOT_KEY)) return false;
  const t = scene.textures.get(SHOT_KEY); if (!t._near) { t.setFilter(Phaser.Textures.FilterMode.NEAREST); t._near = true; }
  const [mode, arc, tint, bit] = F, fx = scene.fx, K = fx?.k ?? 1, sc = (big ? .92 : .68) * size * K, dir = to[0] >= from[0] ? 1 : -1, later = (f) => fx?.keep?.(f) ?? f;      // K = 쏘는 동물의 성장 단계(fx.sized)
  // 떠나는 순간: 번쩍 + 고리
  fx?.burst?.('flare', from[0], from[1], 1, tint); if (big) fx?.ring?.(from[0], from[1], tint, .5, 220);
  for (let i = 0; i < n; i++) scene.time.delayedCall(i * 75, later(() => {
    if (!scene.textures?.exists(SHOT_KEY)) { if (!i) onHit?.(); return; }
    const off = i ? (i % 2 ? -1 : 1) * 15 * K * Math.ceil(i / 2) : 0, tx = to[0], ty = to[1] + off * .7, sy = from[1] + off * .5, dist = Math.hypot(tx - from[0], ty - sy), lift = lob?Math.min(130,70+dist*.23):Math.min(120, dist * arc);
    const p = scene.add.image(from[0], sy, SHOT_KEY, k0 * SHOT_N).setDepth(1596).setScale(sc), sh = scene.add.ellipse(from[0], to[1] + 44, 26 * K, 7 * K, 0x000000, .24).setDepth(36), o = { k: 0 }; let px = from[0], py = sy, c = 0;
    const dress = (img, q, ang) => { img.setFlipY(false).setFlipX(false); if (mode === 'aim') { img.setRotation(ang); if (dir < 0) img.setFlipY(true); } else if (mode === 'spin') img.setRotation(q * 11 * dir); else if (mode === 'slow') img.setRotation(q * 2 * dir); else img.setRotation(Math.sin(q * 13) * .22); };
    dress(p, 0, Math.atan2(ty - sy, tx - from[0]));
    scene.tweens.add({ targets: o, k: 1, duration: 150 + Math.min(330, dist * .52), ease: 'Linear',
      onUpdate: later(() => {
        const q = o.k, x = from[0] + (tx - from[0]) * q, y = sy + (ty - sy) * q - Math.sin(q * Math.PI) * lift, ang = x === px && y === py ? p.rotation : Math.atan2(y - py, x - px);
        dress(p, q, ang); p.setPosition(x, y).setFrame(k0 * SHOT_N + (Math.floor(scene.time.now / 45) % SHOT_N)).setScale(sc * Math.min(1, .45 + q * 6)); sh.setPosition(x, to[1] + 44);
        if ((c++ & 1) === 0) { const g = scene.add.image(px, py, SHOT_KEY, p.frame.name).setDepth(1595).setScale(sc * .84).setRotation(p.rotation).setFlipY(p.flipY).setAlpha(.32); scene.tweens.add({ targets: g, alpha: 0, scale: sc * .45, duration: 170, onComplete: () => g.destroy() }); if (big) fx?.burst?.(bit, px, py, 1, tint); }
        px = x; py = y;
      }),
      onComplete: later(() => { p.destroy(); sh.destroy(); if (!i) onHit?.(); fx?.hit?.(tx, ty, tint, big); fx?.burst?.(bit, tx, ty, big ? 8 : 4, tint); if (big) fx?.ring?.(tx, ty, tint, 1.1, 320); }) });
  }));
  return true;
}
/** 쏘는 동작 이름(그 그림이 있을 때만): 기본 shot · 강타와 속성은 shot2 */
export const shotClip = (inst, move) => (!inst?.set?.shot ? null : move === 'a1' ? 'shot' : move === 'el' && inst.set.shot3 ? 'shot3' : ['a2', 'el'].includes(move) ? 'shot2' : null);

// ── 서포터: 버프·응원·시그니처
/** 시그니처 포즈의 한마디(키메라는 섞인 서포터 부모의 것) */
const CRY = { rabbit: '깡총깡총!', rooster: '꼬끼오오~!', grasshopper: '♪ 찌르르르~', rabbit_spirit: '쿵덕! 쿵덕!', rooster_spirit: '황금 부채춤!', grasshopper_spirit: '하나, 둘, 셋, 넷!', phoenix: '다시 타올라라!' };
export const cryOf = (u) => CRY[u?.stage === 'spirit' ? u.speciesId + '_spirit' : u?.speciesId] ?? CRY[(u?.parts ?? []).find((p) => CRY[p])] ?? null;
/**
 * 도움 동작을 하나 재생하고, 기운이 나가는 순간 go()를 부름. 쏘는 중이면 끝날 때까지 기다렸다가 이어서.
 * kind: 'buff' 기를 모아 나눠 주기(보호막·회복·이상 해제) · 'cheer' 폴짝폴짝 응원(두 번째, 그다음은 세 번마다 시그니처 포즈)
 */
export function castAid(scene, v, kind, col, go = null, u = null) {
  if (!v?.rig?.inst?.set?.[kind]) return false;
  const K = growFx(u ?? v.uRef ?? v.eRef, scene.D?.config?.gauntlet?.fxGrow), run = () => play(scene, v, kind, col, go, u); scene.time.delayedCall(16, () => (scene.fx.sized ? scene.fx.sized(K, run) : run()));      // 같은 차례의 공격(act)이 먼저 시작되게 한 박자 뒤에
  return true;
}
function play(scene, v, kind, col, go, u) {
  const r = v.rig?.inst, now = scene.time.now; if (!v.c?.scene || !r?.set) return;
  if ((v.castUntil ?? 0) > now) { scene.time.delayedCall(Math.max(0, (v.castAt ?? now) - now), () => go?.()); return; }      // 이미 응원 중: 그 동작에 실어 보냄
  const c = r.cur, busy = c && !c.done && !['idle', 'move', 'run'].includes(c.name), shot = busy && (c.name === 'shot' || c.name === 'shot2'), rate = Math.max(.2, scene.rigRate());
  if (busy && !shot) { scene.fx.ring(v.c.x, v.c.y + 30, col, .9, 360); go?.(); return; }
  const wait = shot ? Math.max(0, (c.dur - c.t) / (rate * (r.timeScale || 1))) * 1000 : 0; let name = kind;
  if (kind === 'cheer') { v.cheerN = (v.cheerN ?? 0) + 1; if (r.set.sig && v.cheerN % 3 === 2) name = 'sig'; }
  const clip = r.set[name], len = clip.durs.reduce((a, b) => a + b, 0) / rate * 1000, at = (clip.events?.[0]?.[0] ?? 0) / rate * 1000;
  v.castAt = now + wait + at; v.castUntil = now + wait + len;
  const keep = (f) => scene.fx.keep?.(f) ?? f;
  scene.time.delayedCall(wait, keep(() => {
    const q = v.rig?.inst; if (!v.c?.scene || !q || q.motion === 'down' || scene.state?.phase !== 'fight') { go?.(); return; }
    q.timeScale = 1; q.play(name); v.lunge = v.wind = null;
    if (name === 'buff') { scene.fx.ring(v.c.x, v.c.y + 30, col, 1.1, Math.max(300, at)); scene.fx.burst('rise', v.c.x, v.c.y + 26, 6, col); }
    else for (let i = 0; i < 3; i++) scene.time.delayedCall(at * .6 + i * 300 / rate, keep(() => { if (v.c?.scene) scene.fx.burst('note', v.c.x + (i - 1) * 14, v.c.y - 78 * Math.min(1, scene.fx.k ?? 1), 2, i % 2 ? 0x9cff6b : 0xffe066); }));
    if (name === 'sig') { const s = cryOf(u); if (s) scene.say(v.c.x, v.c.y - 128, s, 0xffe066, { size: 18, hold: 900, pri: 2 }); if (u) scene.voice?.(u); }
    scene.time.delayedCall(at, keep(() => { if (v.c?.scene && name !== 'cheer') { scene.fx.ring(v.c.x, v.c.y - 20, col, 1.5, 420); scene.fx.burst('star', v.c.x, v.c.y - 50, 4, col); } go?.(); }));
  }));
}
