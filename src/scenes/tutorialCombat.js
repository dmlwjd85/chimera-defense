import { commandBlockG, spellBlockG } from '../logic/gauntlet.js';

const order = [null, 'cheer', 'spell', 'cmd'];
const success = {
  cheer: '영차! 👍  ⚡ 줄이 차면 필살기도 톡',
  spell: '마법 성공! ✨',
  cmd: '🎯 가능한 친구들이 집중해요!',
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
  if (t.wait === 'cmd') scene.cmdArmed = false;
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
  if (id === 'cmd') {
    if (s.encTime <= 1.2) return;
    for (const e of s.enemies) {
      if (t.wait && e.eid !== t.lessonTarget) continue;
      const v = scene.eViews.get(e.eid)?.c;
      if (!e.boss && v?.visible && !commandBlockG(s, D, e.eid)) return { id: e.eid, x: v.x, y: v.y };
    }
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
  } else if (id === 'cmd') {
    scene.cmdArmed = true;
    scene.tutShow('🎯 적을 톡!', target.x, target.y - 60, '친구들이 이 적을 먼저 공격해요');
  } else {
    scene.tutShow('💪 막대를 꾹 눌러요', target.x, target.y, scene.sys.game.device.input.touch ? '우리 편이 적을 밀어요' : '스페이스바로도 밀 수 있어요');
  }
}
