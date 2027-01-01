// This cover is outside Phaser so the first paint doesn't need decoded textures.
// Only the picture comes from the local save. Account sync still decides where
// play resumes, and only Boot loads or repairs a save.
import { SAVE_KEY } from '../logic/meta.js';
import { isNativeApp } from '../logic/nativeApp.js';

const ids = Array.from({ length: 13 }, (_, i) => (i < 3 ? 'forest-' : 'stage-') + (i + 1));
export function coverFor(save, updating) {
  if (updating) return 'stage-13-outro-1';
  const resume = save?.runSave?.stageId;
  const id = ids.includes(resume) ? resume : ids.find(k => !save?.stages?.[k]?.cleared);
  return id ? id + '-intro-3' : 'stage-13-outro-1';
}

export function launchCover(manual = false) {
  const root = document.getElementById('arrival');
  const image = root.querySelector('img');
  const status = root.querySelector('[role=status]');
  const line = root.querySelector('progress');
  let update = manual, save;
  try {
    if (!manual) {
      update = sessionStorage.getItem('chimera-updating') === '1';
      sessionStorage.removeItem('chimera-updating');
    }
  } catch { /* private storage */ }
  try { if (!update) save = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { /* new journey */ }
  const poster = coverFor(save, update);
  root.hidden = false;
  root.classList.toggle('updating', update);
  root.querySelector('strong').textContent = update ? '새로운 전장, 새로운 만남' : '키메라 디펜스';
  root.querySelector('small').textContent = update ? '키메라 디펜스  ·  업데이트' : '지구의 심장을 지켜라';
  root.querySelector('p').textContent = update
    ? '지도에서 ‘진화 보기’를 눌러 보세요. 성체가 언제 나오는지 보여요.'
    : '같은 종의 성체 둘을 합치면 영물이 돼요. 다른 종끼리는 키메라에 도전해요.';
  status.textContent = manual ? '최신 버전 확인 중' : update ? '새 버전 불러오는 중' : '전장 불러오는 중';
  line.removeAttribute('value');
  // The Android build trims raw art. Use its bundled picture, which is also
  // the offline fallback for webviews without the individual story file.
  if (!isNativeApp()) image.src = './assets/story/' + poster + '.webp';
  return {
    pack(pack) {
      const src = pack?.['story-' + poster];
      if (src && !image.naturalWidth) image.src = src;
    },
    progress(n) { line.value = Math.max(line.value, n); },
    checking() {
      line.removeAttribute('value');
      status.textContent = isNativeApp() ? '최근 저장 확인 중' : '버전과 최근 저장 확인 중';
    },
    close() {
      root.hidden = true;
      image.removeAttribute('src');
    },
  };
}
