// The web edition runs inside Bichum's first-party session. No account data is exchanged.
(() => {
  if (location.hostname !== 'dmlwjd85.github.io') return;
  const site = 'https://bichum.net';
  const link = new URL('/playground/', site);
  const game = 'chimera';
  const play = '';
  link.searchParams.set('game', game);
  const root = document.documentElement;
  root.inert = true;
  root.style.visibility = 'hidden';
  if (window === top) {
    location.replace(link.href);
    return;
  }

  // Do not start the game until this tab has received its own save.
  const channel = crypto.randomUUID();
  let active = false;
  let start;
  window.bichumReady = new Promise(resolve => { start = resolve; });
  const send = (type, extra) => parent.postMessage({ type, game, play, channel, ...extra }, site);
  // The playground hides its floating control when the game owns the button.
  // It can already be fullscreen when the frame loads (or reloads after an update).
  let screenReply;
  function toggleHostScreen() {
    if (!active || screenReply) return Promise.resolve(false);
    return new Promise(resolve => {
      const timeout = setTimeout(() => screenReply?.(false), 2500);
      screenReply = ok => {
        clearTimeout(timeout);
        screenReply = null;
        resolve(ok);
      };
      send('bichum:screen', { op: 'toggle' });
    });
  }
  const slots = new Map();
  let dirty = false;
  let privateSession = false;
  let timer;
  function publish(finished = false, detail = '') {
    if (!active || (!dirty && !finished)) return;
    clearTimeout(timer);
    dirty = false;
    // rest: keep the result and upgrades open; the playground asks again at the next stage.
    // A guest may explicitly open an independent Chimera account. Only the
    // end of the trial is reported then, never any fields from that account.
    if (privateSession) {
      if (finished) send('bichum:finish', { rest: true, separate: true });
      return;
    }
    send(finished ? 'bichum:finish' : 'bichum:save', { slots: Object.fromEntries(slots), detail, rest: finished });
  }
  function changed() {
    if (privateSession) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(publish, 160);
  }
  // The frame receives game fields only. Other settings, lobby identities,
  // network session keys and backups never leave this document.
  function mount(data) {
    const allowed = new Set(data.keys);
    const transient = new Map();
    // Light graphics belong to this device, not to the child: a slow tablet stays light for everyone.
    const device = 'chimera-light';
    let disk;
    try { disk = window.localStorage; const kept = disk.getItem(device); if (kept) transient.set(device, kept); } catch { disk = null; }
    const keep = (key, value) => {
      if (key !== device) return;
      try { value === null ? disk?.removeItem(key) : disk?.setItem(key, value); } catch { /* blocked storage */ }
    };
    const values = key => allowed.has(key) ? slots : transient;
    for (const [key, value] of Object.entries(data.slots)) {
      if (allowed.has(key) && typeof value === 'string') slots.set(key, value);
    }
    const storage = {
      get length() { return slots.size + transient.size; },
      key(n) { return [...slots.keys(), ...transient.keys()][n] ?? null; },
      getItem(key) { return values(key).get(key) ?? null; },
      setItem(key, value) {
        value = String(value);
        if (values(key).get(key) === value) return;
        values(key).set(key, value);
        keep(key, value);
        if (allowed.has(key)) changed();
      },
      removeItem(key) {
        keep(key, null);
        if (values(key).delete(key) && allowed.has(key)) changed();
      },
      clear() { transient.clear(); if (slots.size) { slots.clear(); changed(); } },
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
    window.bichumGuest = data.guest === true;
    window.bichumStars = data.stars === true;
    // A signed-in child's record belongs to Bichum regardless of billing.
    // Older hosts passed owned:false for masters and installed web apps.
    window.bichumOwned = data.guest === false || data.owned === true || window.bichumGuest;
    if (data.guest === false && data.records === true) {
      window.bichumRecords = () => {
        if (!active) return;
        publish();
        send('bichum:records');
      };
    }
    if (window.bichumGuest) {
      window.bichumGuestAccount = {
        login() {
          if (!active || privateSession) return;
          publish();
          send('bichum:login');
        },
        separate() {
          if (!active || privateSession) return false;
          publish();
          privateSession = true;
          slots.clear();
          transient.clear();
          return true;
        },
        get separateActive() { return privateSession; },
      };
    }
  }
  addEventListener('message', event => {
    const data = event.data;
    if (event.source !== parent || parent !== top || event.origin !== site) return;
    if (data?.game !== game || data.play !== play || data.channel !== channel) return;
    if (data.type === 'bichum:screen' && active && window.bichumScreen && typeof data.fullscreen === 'boolean') {
      window.bichumScreen.on = data.fullscreen;
      screenReply?.(!data.failed);
      document.dispatchEvent(new Event('bichum:screenchange'));
      return;
    }
    if (data.type !== 'bichum:enter' || active) return;
    if (!start || !Array.isArray(data.keys) ||
        !data.keys.includes('chimera-defense-save-v1') || !data.slots || typeof data.slots !== 'object' || Array.isArray(data.slots)) return;
    if (typeof data.fullscreen === 'boolean') window.bichumScreen = { on: data.fullscreen, toggle: toggleHostScreen };
    mount(data);
    start();
    start = null;
    active = true;
    root.inert = false;
    root.style.removeProperty('visibility');
  });
  addEventListener('pagehide', () => {
    publish();
    active = false;
    screenReply?.(false);
    root.inert = true;
    root.style.visibility = 'hidden';
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) publish(); });
  addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
  addEventListener('bichum:finish', event => {
    // Settlement may write rewards synchronously after announcing the result.
    queueMicrotask(() => publish(true, event.detail));
  });
  addEventListener('bichum:next', () => {
    if (!active) return;
    publish();
    send('bichum:next');
  });
  if (parent === top) send('bichum:ready', { fullscreenControl: true });
})();
