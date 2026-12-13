// 보스 필살기 연출(2026-12-02 "보스 스킬 이펙트도 다양하게"): 보스마다 다른 그림·움직임.
// 그림: 제미나이 도트 시트 → 칸 단위 정리 → public/assets/fx/boss/<이름>.png (그림 1칸 = 화면 BFX_DOT px)
// 판정·피해는 그대로(gauntlet.js bossSlam). 여기서는 예고(bossWarn) 때 땅 표시, 터질 때(bossSlam) 보스별 장면만 그림.
import Phaser from 'phaser';

export const BFX_KEYS = ['bone', 'crack', 'crescent', 'dust', 'feather', 'gate', 'iceshard', 'icespike', 'lava', 'pit', 'poison', 'rock', 'rocks', 'shadow', 'skull', 'sonic', 'vine'];
const BFX_DOT = 3;   // 보스 필살기는 크게(아군 도트 1px·적 2px보다 굵어도 한순간이라 괜찮음)

/** 보스 → [예고 땅 표시, 터지는 모양, 예고 고리 색]
 *  rise = 발밑에서 솟음 · fall = 하늘에서 떨어짐 · fly = 보스에게서 날아감 · sweep = 라인을 가로지름 · ground = 땅이 깨지거나 꺼짐 · fog = 안개가 덮음 · slam = 문이 쾅 · roar = 해골 포효 */
export const BOSS_FX = {
  miniboss: { warn: 'crack', kind: 'rise', tex: 'vine', color: 0x8fbf4a },
  boss_boar: { warn: 'crack', kind: 'ground', tex: 'crack', color: 0xc9864a, rocks: true },
  boss_bat: { warn: null, kind: 'sonic', tex: 'sonic', color: 0xb388ff },
  boss_shadow: { warn: 'shadowPool', kind: 'rise', tex: 'shadow', color: 0x9b59ff },
  boss_bone: { warn: 'drop', kind: 'fall', tex: 'bone', color: 0xf3e5c0 },
  boss_frost: { warn: 'drop', kind: 'fall', tex: 'iceshard', color: 0x8fd3ff, after: 'icespike' },
  boss_lich: { warn: 'drop', kind: 'fly', tex: 'feather', color: 0x9b59ff },
  boss_lava: { warn: 'crack', kind: 'rise', tex: 'lava', color: 0xff7a2a, rocks: true },
  boss_witch: { warn: null, kind: 'fog', tex: 'poison', color: 0x8fcf4a },
  boss_knight: { warn: null, kind: 'sweep', tex: 'crescent', color: 0xbfe8ff },
  boss_gate: { warn: 'drop', kind: 'slam', tex: 'gate', color: 0xb388ff },
  boss_mole: { warn: 'crack', kind: 'ground', tex: 'pit', color: 0x8a6a4a, rocks: true },
  overlord: { warn: null, kind: 'roar', tex: 'skull', color: 0xff3b3b },
  destroyer: { warn: null, kind: 'roar', tex: 'skull', color: 0xff7a1a },   // 파괴의 왕(13스테이지)
};

export function queueBossFx(scene) {
  for (const k of BFX_KEYS) if (!scene.textures.exists('bfx-' + k)) scene.load.image('bfx-' + k, `assets/fx/boss/${k}.png`);
}
const ready = (scene) => BFX_KEYS.every((k) => scene.textures.exists('bfx-' + k));
const img = (scene, k, x, y, depth, s = BFX_DOT) => { scene.textures.get('bfx-' + k).setFilter(Phaser.Textures.FilterMode.NEAREST); return scene.add.image(x, y, 'bfx-' + k).setScale(s).setDepth(depth); };
const gone = (scene, o, delay, dur = 260) => scene.tweens.add({ targets: o, alpha: 0, delay, duration: dur, onComplete: () => o.destroy() });

/** 예고: 맞을 자리 땅에 보스별 표시(빨간 고리와 함께). 만든 것을 돌려줌(warnUi에 넣어 함께 지움) */
export function bossWarnMarks(scene, bossId, targets) {
  const f = BOSS_FX[bossId]; if (!f || !ready(scene)) return [];
  const out = [];
  for (const t of targets) {
    if (f.warn === 'crack') { const o = img(scene, 'crack', t.x, t.y + 34, 99 + t.y).setAlpha(0).setScale(BFX_DOT * 0.5); scene.tweens.add({ targets: o, alpha: 0.85, scale: BFX_DOT * 0.9, duration: 1600, ease: 'Sine.in' }); out.push(o); }
    else if (f.warn === 'shadowPool') { const o = scene.add.ellipse(t.x, t.y + 34, 40, 12, 0x2a0a4a, 0.75).setDepth(99 + t.y); scene.tweens.add({ targets: o, width: 120, height: 34, duration: 1600 }); out.push(o); }
    else if (f.warn === 'drop') { const o = scene.add.ellipse(t.x, t.y + 34, 20, 6, 0x000000, 0.5).setDepth(99 + t.y); scene.tweens.add({ targets: o, width: 96, height: 26, alpha: 0.7, duration: 2000, ease: 'Sine.in' }); out.push(o); }
  }
  return out;
}

/** 예고 고리 색(보스마다) */
export const bossWarnColor = (bossId) => BOSS_FX[bossId]?.color ?? 0xff3b3b;

/** 터질 때: 보스별 장면. boss = {x,y} 보스 자리, targets = [{x,y,d}] 맞는 친구 자리·깊이. 그림이 없으면 false(예전 연출로) */
export function bossSlamFx(scene, bossId, boss, targets) {
  const f = BOSS_FX[bossId]; if (!f || !ready(scene) || !targets.length) return false;
  const S = BFX_DOT;
  boss = { x: Math.min(1160, boss.x), y: boss.y };   // 보스가 화면 끝에 있어도 연출은 보이게
  const rocks = (t) => { for (let i = 0; i < 3; i++) { const r = img(scene, i ? 'rock' : 'rocks', t.x, t.y + 20, 1300); const dx = (i - 1) * 40 + Phaser.Math.Between(-10, 10); scene.tweens.add({ targets: r, x: t.x + dx, y: t.y - 60 - i * 14, angle: Phaser.Math.Between(-90, 90), duration: 260, ease: 'Quad.out', yoyo: true, hold: 40, onComplete: () => r.destroy() }); } };
  const dust = (t, k = 1) => { const o = img(scene, 'dust', t.x + 10, t.y + 30, 99 + t.y + 1, S * 0.8 * k).setOrigin(0.5, 1).setAlpha(0.9); scene.tweens.add({ targets: o, scale: S * 1.1 * k, alpha: 0, x: t.x + 30, duration: 700, onComplete: () => o.destroy() }); };
  targets.forEach((t, i) => {
    const delay = i * 70;
    scene.time.delayedCall(delay, () => {
      if (f.kind === 'rise') {   // 발밑에서 쑥 솟았다가 가라앉음 — 친구 바로 뒤 깊이(캐릭터를 가리지 않음)
        const o = img(scene, f.tex, t.x, t.y + 40, t.d - 0.5).setOrigin(0.5, 1).setScale(S, 0);
        scene.tweens.add({ targets: o, scaleY: S * 1.15, duration: 120, ease: 'Back.out', onComplete: () => scene.tweens.add({ targets: o, scaleY: S, duration: 90 }) });
        scene.tweens.add({ targets: o, scaleY: 0, alpha: 0, delay: 1100, duration: 260, onComplete: () => o.destroy() });
        if (f.rocks) rocks(t);
        dust(t, 0.7);
      } else if (f.kind === 'fall') {   // 하늘에서 떨어져 꽂힘 → 땅에 박혀 있다 사라짐
        const o = img(scene, f.tex, t.x + 30, t.y - 360, 1300).setOrigin(0.5, 1).setAngle(-8);
        scene.tweens.add({ targets: o, x: t.x + 6, y: t.y + 30, duration: 230, ease: 'Quad.in', onComplete: () => { o.setDepth(t.d + 0.5); scene.cameras.main.shake(70, 0.004); dust(t, 0.6); if (f.after) { const a = img(scene, f.after, t.x, t.y + 40, t.d - 0.5).setOrigin(0.5, 1).setScale(S, 0); scene.tweens.add({ targets: a, scaleY: S, duration: 120, ease: 'Back.out' }); gone(scene, a, 1000, 300); } gone(scene, o, 900, 300); } });
      } else if (f.kind === 'fly') {   // 보스에게서 깃털이 날아가 꽂힘(세 장씩)
        for (let k = 0; k < 3; k++) {
          const o = img(scene, f.tex, boss.x - 30, boss.y - 80 - k * 14, 1300, 2).setOrigin(0.5, 1).setAngle(60);   // 깃털 끝이 왼쪽 아래(친구 쪽)를 향함
          scene.tweens.add({ targets: o, x: t.x + (k - 1) * 22, y: t.y + 30 + k * 4, angle: 40, duration: 320 + k * 60, ease: 'Sine.in', onComplete: () => gone(scene, o, 800, 300) });
        }
      } else if (f.kind === 'ground') {   // 땅이 갈라지거나 꺼짐 → 돌이 튐
        const o = img(scene, f.tex, t.x, t.y + 36, 99 + t.y).setScale(S * 0.3);
        scene.tweens.add({ targets: o, scale: S * 1.05, duration: 140, ease: 'Back.out' }); gone(scene, o, 1300, 400);
        if (f.rocks) rocks(t); dust(t);
      } else if (f.kind === 'slam') {   // 돌문이 위에서 쾅 닫힘
        const o = img(scene, f.tex, t.x, t.y - 300, 1300).setOrigin(0.5, 1);
        scene.tweens.add({ targets: o, y: t.y + 40, duration: 200, ease: 'Quad.in', onComplete: () => { scene.cameras.main.shake(90, 0.006); dust(t); o.setDepth(t.d + 0.5).setAlpha(0.85); gone(scene, o, 800, 300); } });
      }
    });
  });
  // 라인 전체를 한 번에 덮는 것들
  const xs = targets.map((t) => t.x), ys = targets.map((t) => t.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = ys.reduce((a, b) => a + b, 0) / ys.length, w = Math.max(...xs) - Math.min(...xs) + 160;
  if (f.kind === 'sonic') {   // 보스에게서 보라 음파 고리가 겹겹이 퍼져 라인을 지나감
    for (let k = 0; k < 4; k++) {
      const o = img(scene, 'sonic', boss.x - 20, cy - 10, 1300).setScale(S * 0.9).setAlpha(0.95).setTintFill(k % 2 ? 0xe2c8ff : 0xb07cff);   // 그림이 어두워 밝은 보라로 칠함
      scene.tweens.add({ targets: o, x: cx - w / 2, scale: S * 2.4, alpha: 0, delay: k * 160, duration: 900, ease: 'Sine.out', onComplete: () => o.destroy() });
    }
  } else if (f.kind === 'sweep') {   // 커다란 초승달 참격이 오른쪽에서 왼쪽으로 라인을 벰
    const o = img(scene, 'crescent', boss.x, cy - 20, 1300).setScale(S * 1.3).setFlipX(true).setAlpha(0.95);
    scene.tweens.add({ targets: o, x: cx - w / 2 - 60, duration: 420, ease: 'Quad.in', onComplete: () => gone(scene, o, 120, 300) });
    targets.forEach((t, i) => scene.time.delayedCall(200 + i * 60, () => { const g = scene.add.rectangle(t.x, t.y - 20, 150, 6, 0xeaf6ff, 1).setAngle(-12).setDepth(1301); scene.tweens.add({ targets: g, scaleX: 1.4, scaleY: 0.2, alpha: 0, duration: 380, onComplete: () => g.destroy() }); }));   // 베인 자리 흰 줄
    scene.cameras.main.flash(90, 200, 230, 255);
  } else if (f.kind === 'fog') {   // 독안개가 라인 위로 뭉게뭉게 덮었다 걷힘
    for (let k = 0; k < 5; k++) {
      const x = cx - w / 2 + (k + 0.5) * w / 5, o = img(scene, 'poison', x + 60, cy + 40, 1300).setOrigin(0.5, 1).setScale(S * 0.4).setAlpha(0);
      scene.tweens.add({ targets: o, x, scale: S * (0.8 + (k % 2) * 0.2), alpha: 0.6, delay: k * 70, duration: 380, ease: 'Sine.out', onComplete: () => gone(scene, o, 900, 500) });
    }
  } else if (f.kind === 'roar') {   // 보스 머리 위로 붉은 해골이 크게 울부짖고, 충격파가 라인을 덮침
    const o = img(scene, 'skull', boss.x - 10, boss.y - 120, 1300).setScale(S * 0.6).setAlpha(0);
    scene.tweens.add({ targets: o, scale: S * 1.4, alpha: 0.95, duration: 240, ease: 'Back.out', onComplete: () => scene.tweens.add({ targets: o, x: '-=12', yoyo: true, repeat: 5, duration: 55, onComplete: () => gone(scene, o, 300, 350) }) });
    for (let k = 0; k < 3; k++) { const r = scene.add.ellipse(boss.x - 40, cy + 34, 60, 18).setStrokeStyle(5, 0xff3b3b, 0.9).setDepth(1299); scene.tweens.add({ targets: r, x: cx - w / 2, width: 260, height: 70, alpha: 0, delay: 200 + k * 120, duration: 520, onComplete: () => r.destroy() }); }
  }
  return true;
}
