import { mountExpedition } from './ui.js';
import { writeSave } from '../logic/meta.js';
import { turnStart, turnEnd } from '../logic/playTurn.js';
import { sfx } from '../scenes/sfx.js';

export function openExpedition(scene) {
  const save = scene.registry.get('save'),
    storage = scene.registry.get('storage');
  const overlay = scene.scene.isActive('HomeOverlay');
  const api = mountExpedition({
    record: save.expedition,
    rewardNote: '얻은 만큼 본편 강화에 쓰는 조각도 받아요.',
    cost: window.bichumStars === true,
    start: turnStart,
    end: turnEnd,
    sound: sfx,
    write(record, delta) {
      save.expedition = record;
      save.shards = (save.shards ?? 0) + delta;
      if (!writeSave(storage, save)) throw Error('save unavailable');
    },
    close() {
      scene.events.off('shutdown', api.close);
      if (overlay) scene.scene.resume('HomeOverlay');
      scene.scene.resume('Title');
    },
  });
  scene.events.once('shutdown', api.close);
  if (overlay) scene.scene.pause('HomeOverlay');
  scene.scene.pause('Title');
}
