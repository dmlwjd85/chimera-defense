// 스토어 앱 설정(public/data/app.json) 읽기. 한 번만 받아 둔다. 못 읽으면 모두 꺼짐.
import { storeConfig } from '../logic/nativeApp.js';

let cfgP = null;
export function loadStoreConfig() {
  cfgP ??= fetch('data/app.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then(storeConfig);
  return cfgP;
}
