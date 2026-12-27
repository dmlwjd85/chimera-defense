// The save remembers the selected illustration only. Entitlements come from Android.
// 재화 꾸러미(playPacks.js)의 값과 받을 것도 같은 통로로 온다: packs { 상품: { price, pending, canBuy } } · grants [{ receipt, id, count }]
import { packOf } from './playPacks.js';
export const SKU = 'chimera.boss.themes.v1';
export const THEMES = [
  { id: 'boss-king', frame: 0, name: '굶주린 왕', tint: [0xffcd5c, 0xbb7dff] },
  { id: 'boss-lava', frame: 1, name: '용암의 거신', tint: [0xff652e, 0xffe695] },
  { id: 'boss-abyss', frame: 2, name: '심연의 지배자', tint: [0xb582ff, 0x73e1ff] },
];
export function createPlay(bridge) {
  const listeners = new Set();
  let snapshot = Object.freeze({ owned: false, canBuy: false, status: bridge ? 'checking' : 'unsupported', packStatus: bridge ? 'checking' : 'unsupported', packs: {}, grants: [] });
  const publish = state => {
    snapshot = Object.freeze(state);
    for (const listener of listeners) listener(snapshot);
  };
  const request = method => {
    if (!bridge) return;
    try { bridge.postMessage(method); }
    catch { publish({ ...snapshot, status: 'offline', packStatus: 'offline', canBuy: false }); }
  };
  if (bridge) {
    bridge.onmessage = event => {
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (data?.id !== SKU || typeof data.owned !== 'boolean') return;
      const price = typeof data.price === 'string' ? data.price : '';
      const owned = data.owned && !data.pending;
      const packs = {};
      for (const [id, row] of Object.entries(data.packs ?? {})) if (packOf(id) && row) {
        const cost = typeof row.price === 'string' ? row.price : '';
        packs[id] = { price: cost, pending: row.pending === true, canBuy: !!cost && !row.pending && row.canBuy === true };
      }
      publish({ owned, price, status: data.status,
        canBuy: !owned && !data.pending && !!price && data.canBuy === true,
        packs, packStatus: data.packStatus ?? data.status, grants: Array.isArray(data.grants) ? data.grants.filter(g => packOf(g?.id)) : [] });
    };
    request('listen');
  }
  return {
    state: () => snapshot,
    watch(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    refresh: () => request('refresh'),
    buy() {
      if (!snapshot.canBuy) return;
      publish({ ...snapshot, status: 'paying', canBuy: false });
      request('purchase');
    },
    buyPack(id) {
      if (!snapshot.packs[id]?.canBuy || snapshot.packStatus === 'paying') return;
      publish({ ...snapshot, packStatus: 'paying', canBuy: false });
      request('purchase:' + id);
    },
    granted: receipt => request('granted:' + receipt),
  };
}

export const android = import.meta.env?.MODE === 'android';
export const play = createPlay(android ? globalThis.ChimeraPlay : null);
export function selectedTheme(save, owned = play.state().owned) {
  return owned ? THEMES.find(p => p.id === save.soulStore?.active) : undefined;
}
export function applyTheme(save, id, persist, owned = play.state().owned) {
  if (!owned || !THEMES.some(p => p.id === id)) return false;
  const next = { ...save, soulStore: { ...save.soulStore, active: id } };
  if (!persist(next)) return false;
  Object.assign(save, next);
  return true;
}
