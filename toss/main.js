import { Storage, Game, Screen, closeView, graniteEvent } from '@apps-in-toss/web-framework';
import { mountExpedition } from '../src/expedition/ui.js';

const host = location.hostname.endsWith('.tossmini.com');
const key = 'expedition.v1';
const db = host ? Storage : localStorage;
const soundKey = 'expedition.sound';
let muted = true;
const sounds = new Map();
function stop() {
  for (const audio of sounds.values()) audio.pause();
}
function sound(id) {
  if (muted || document.hidden) return;
  if (!sounds.has(id)) {
    const impact = ['hit', 'slam', 'shield'].includes(id);
    const audio = new Audio('./assets/sfx/' + (impact ? 'real/' + id + '_1.ogg' : id + '.mp3'));
    if (impact) audio.volume = id === 'hit' ? 0.38 : 0.56;
    sounds.set(id, audio);
  }
  const audio = sounds.get(id);
  audio.currentTime = 0;
  audio.play().catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
async function start() {
  let record,
    available = true;
  try {
    record = JSON.parse((await db.getItem(key)) ?? 'null');
    muted = (await db.getItem(soundKey)) !== 'on';
  } catch {
    available = false;
  }
  if (host && Screen.setOrientation.isSupported()) Screen.setOrientation({ type: 'landscape' }).catch(() => {});
  document.getElementById('start')?.remove();
  mountExpedition({
    record,
    sound,
    rewardNote: '누적 10개에 금빛, 30개에 보랏빛 원정 문장이 열려요.',
    audio: {
      label: () => (muted ? '소리 끔' : '소리 켬'),
      toggle() {
        muted = !muted;
        stop();
        sound('click');
        Promise.resolve()
          .then(() => db.setItem(soundKey, muted ? 'off' : 'on'))
          .catch(() => {});
      },
    },
    write: async (rec) => {
      if (!available) throw Error('storage unavailable');
      await db.setItem(key, JSON.stringify(rec));
    },
    submit:
      host && Game.setLeaderboardScore.isSupported()
        ? (score) => Game.setLeaderboardScore({ score: String(score) })
        : null,
    board: host && Game.openLeaderboard.isSupported() ? () => Game.openLeaderboard() : null,
    onBack: host ? (back) => graniteEvent.addEventListener('backEvent', { onEvent: back }) : null,
    close() {
      stop();
      if (host) closeView().catch(() => location.reload());
      else location.reload();
    },
  });
}
start().catch(() => {
  document.body.textContent = '시작하지 못했어요. 미니앱을 다시 열어 주세요.';
});
