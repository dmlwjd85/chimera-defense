// 큰 그림 늦게 불러오기(2026-12-02 최적화 점검).
// 예전엔 사연 그림 33장·스테이지 배경 12장을 켤 때 모두 그림 메모리에 올려서, 폰(반쪽 그림)도 전투 중 300MB쯤을 쥐고 있었음
// (그중 화면에 쓰는 건 15MB). 이제 이 그림들은 쓰는 화면이 열릴 때만 올리고, 그 화면이 닫히면 내림.
//  - 켤 때(BootScene): 아래 LAZY에 맞는 그림은 올리지 않고 주소만 적어 둠(stashArt)
//  - 쓰는 화면의 preload(): queueArt(this, [그림 이름…]) → Phaser가 create 전에 불러옴
//  - 같은 그림을 두 화면이 함께 쓰면 마지막 화면이 닫힐 때 내림
const LAZY = /^(story-|bg-stage-|bg-forest-|bg-garden|floor-|garden-|lm-)/;   // 무릉도원 배경 3장(2026-12-06 테마)도 그 화면에서만
const src = new Map();    // 그림 이름 → 주소(묶음의 data URI 또는 파일 길)
const users = new Map();  // 그림 이름 → 쓰는 화면 이름들

export const isLazyArt = (key) => LAZY.test(key);
export function stashArt(key, s) { if (s) src.set(key, s); }
export const hasLazyArt = (key) => src.has(key);
/** 적어 둔 그림 이름 가운데 조건에 맞는 것 */
export const lazyKeys = (test) => [...src.keys()].filter((k) => (test instanceof RegExp ? test.test(k) : k.startsWith(test)));

/** preload()에서 부름: 이 화면이 쓸 큰 그림을 줄 세움. 화면이 닫히면 저절로 내림 */
export function queueArt(scene, keys) {
  const me = scene.scene.key;
  let any = false;
  for (const k of new Set(keys)) {
    if (!k || !src.has(k)) continue;
    let set = users.get(k); if (!set) users.set(k, (set = new Set()));
    set.add(me); any = true;
    if (!scene.textures.exists(k)) scene.load.image(k, src.get(k));
  }
  if (any && !scene.__lazyHook) {
    scene.__lazyHook = true;
    scene.events.once('shutdown', () => { scene.__lazyHook = false; dropArt(scene); });
  }
}

/** 이 화면이 잡고 있던 큰 그림을 놓음(다른 화면이 아직 쓰면 남김) */
export function dropArt(scene) {
  const me = scene.scene.key;
  for (const [k, set] of users) {
    if (!set.delete(me) || set.size) continue;
    users.delete(k);
    if (scene.textures.exists(k)) scene.textures.remove(k);
  }
}

/** 점검용: 지금 올라와 있는 늦게 불러오는 그림 */
export const lazyLoaded = () => [...users.keys()];
