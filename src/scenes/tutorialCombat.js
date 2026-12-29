import { spellBlockG } from '../logic/gauntlet.js';
import { rushBlock, hantaScore } from '../logic/hanta.js';

// 교전 번호마다 하나씩(1 돌격 · 2 마법 · 3 힘싸움 — 힘싸움 누르기는 clashHold.on일 때만). 2026-12-30 세 갈래 길이 없어지면서 표적 찍기 대신 돌격을 맨 먼저 배움
export const LESSONS = [null, 'rush', 'spell', 'cheer'], order = LESSONS;
const success = {
  cheer: '영차! 👍  ⚡ 줄이 차면 필살기도 톡',
  spell: '마법 성공! ✨',
  rush: '⚔️ 모두 함께 덮쳤어요!',
};

// 성공한 입력만 받는다. 다른 안내를 보고 있을 때 미리 해 본 행동은 조용히 기록한다.
export function finishCombatAction(scene, id) {
  const t = scene.tut;
  if (!t || t.learned.includes(id)) return;
  if (t.wait === id || (!t.wait && order[t.fights] === id && !t.skipped)) {
    scene.tutLearn(id, success[id]);
  } else {
    t.learned.push(id);
  }
}

// 건너뛰어도 실제로 해낸 것으로 표시하지 않는다. 다음 교전의 안내는 그대로 둔다.
export function skipCombatLesson(scene) {
  const t = scene.tut;
  if (!t?.wait || t.wait !== order[t.fights]) return;
  t.skipped = true;
  t.wait = t.now = null;
  scene.lessonHold = false;
  scene.tutShow('');
}

function availableTarget(scene, id) {
  const { state: s, D, tut: t } = scene;
  // 입장 연출도 전투 시계에 맞춰 끝난다. 그동안 성공한 입력은 그대로 인정한다.
  if (scene.opening || s.charging) return;
  if (id === 'spell') {
    if (scene.time.now < t.spellAt) return;
    return scene.spellBtns?.find(b => (!t.wait || b.id === t.lessonTarget) && b.btn.zone.visible && !spellBlockG(s, D, b.id));
  }
  if (id === 'rush') {      // 좋은 때가 둘 겹칠 때 멈춰서 누르게 함. 오래 안 겹치면 하나만으로도
    const b = scene.hantaStage?.btn;
    if (s.encTime <= 1.5 || !b?.zone.visible || rushBlock(s) || hantaScore(s) < (s.encTime < 5 ? 2 : 1)) return;
    return { id: 'rush', x: scene.hantaStage.rushX, y: 675 };
  }
  if (id === 'cheer' && scene.holdOn && s.holdLeft > 0) {
    return scene.clashBars?.find(b => (!t.wait || b.uid === t.lessonTarget) && s.clashes.some(c => c.uid === b.uid));
  }
}

// 전투를 멈추면 마력과 재사용 시간도 멈춘다. 실제 누를 대상이 있을 때만 멈춘다.
export function tickCombatLesson(scene) {
  const { tut: t, state: s } = scene;
  const id = order[t.fights];
  if (!id || t.skipped || t.learned.includes(id) || (t.wait && t.wait !== id)) return;
  const target = s.phase === 'fight' && availableTarget(scene, id);
  if (t.wait === id) {
    if (!target) skipCombatLesson(scene);
    return;
  }
  if (!target || scene.lessonHold || scene.detailHold || scene.leaving) return;
  t.wait = t.now = id;
  t.lessonTarget = target.id ?? target.uid;
  scene.lessonHold = true;
  if (id === 'spell') {
    scene.tutShow('🔮 마법을 눌러요', target.x, target.y - 20, '싸우면 마력이 다시 차요');
  } else if (id === 'rush') {
    scene.tutShow('⚔️ 지금! 돌격을 눌러요', target.x, target.y - 20, '노란 불이 많이 켜질수록 세요');
  } else {
    scene.tutShow('💪 막대를 꾹 눌러요', target.x, target.y, scene.sys.game.device.input.touch ? '우리 편이 적을 밀어요' : '스페이스바로도 밀 수 있어요');
  }
}
