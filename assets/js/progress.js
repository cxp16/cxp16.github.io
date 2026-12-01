// Shared progress store: found secrets, achievements, personal bests, counters, settings.
// Pure logic, no DOM. Works with any Storage-like object, and falls back to memory
// when localStorage is unavailable (private mode, blocked cookies, etc).

export const STORAGE_KEY = 'chk.progress.v1';

export function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
}

export function safeStorage() {
  try {
    const s = globalThis.localStorage;
    const t = '__chk_probe';
    s.setItem(t, '1');
    s.removeItem(t);
    return { storage: s, persistent: true };
  } catch {
    return { storage: memoryStorage(), persistent: false };
  }
}

const blank = () => ({
  found: {},
  achievements: {},
  best: {},
  counters: {},
  settings: { sound: false, unhinged: false },
  finale: false,
});

export const TIERS = [5, 10, 15];

export function createProgress({ storage, eggs, achievements = [], finaleAt = 20, now = () => Date.now() }) {
  const eggById = new Map(eggs.map((e) => [e.id, e]));
  const achById = new Map(achievements.map((a) => [a.id, a]));
  const listeners = new Set();
  let state = load();

  function load() {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return blank();
      const p = JSON.parse(raw);
      const b = blank();
      if (!p || typeof p !== 'object') return b;
      return {
        found: { ...(p.found || {}) },
        achievements: { ...(p.achievements || {}) },
        best: { ...(p.best || {}) },
        counters: { ...(p.counters || {}) },
        settings: { ...b.settings, ...(p.settings || {}) },
        finale: !!p.finale,
      };
    } catch {
      return blank();
    }
  }

  function save() {
    try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full or blocked: keep going in memory */ }
  }

  function emit(type, detail) {
    for (const fn of [...listeners]) {
      try { fn(type, detail); } catch (e) { console.error(e); }
    }
  }

  const isFound = (id) => !!state.found[id];
  const foundCount = () => Object.keys(state.found).filter((id) => eggById.has(id)).length;
  const tierFor = (n) => TIERS.filter((t) => n >= t).length;

  function find(id) {
    if (!eggById.has(id)) throw new Error(`Unknown secret: ${id}`);
    if (isFound(id)) return false;
    const before = tierFor(foundCount());
    state.found[id] = now();
    save();
    const n = foundCount();
    emit('egg', { egg: eggById.get(id), count: n, total: eggs.length });
    const after = tierFor(n);
    if (after > before) emit('tier', { tier: after, count: n });
    check();
    return true;
  }

  function hintFor(id) {
    const egg = eggById.get(id);
    if (!egg) return null;
    if (isFound(id)) return { found: true };
    const needs = (egg.hintAfter || []).filter((p) => !isFound(p));
    if (needs.length) return { locked: true, needs: needs.map((p) => eggById.get(p)) };
    return { locked: false, text: egg.hint };
  }

  function counter(name) { return state.counters[name] || 0; }
  function bump(name, by = 1) {
    state.counters[name] = counter(name) + by;
    save();
    check();
    return state.counters[name];
  }

  function best(game) { return state.best[game]; }
  function setBest(game, value, { lowerIsBetter = false } = {}) {
    const prev = state.best[game];
    const better = prev == null || (lowerIsBetter ? value < prev : value > prev);
    if (better) {
      state.best[game] = value;
      save();
      emit('best', { game, value, prev });
    }
    check();
    return better;
  }

  function hasAchievement(id) { return !!state.achievements[id]; }
  function unlock(id) {
    if (!achById.has(id)) throw new Error(`Unknown achievement: ${id}`);
    if (hasAchievement(id)) return false;
    state.achievements[id] = now();
    save();
    emit('achievement', { achievement: achById.get(id) });
    return true;
  }

  let checking = false;
  function check() {
    if (checking) return;
    checking = true;
    try {
      for (const a of achievements) {
        if (!hasAchievement(a.id) && typeof a.test === 'function' && a.test(api)) unlock(a.id);
      }
      if (!state.finale && foundCount() >= finaleAt) {
        state.finale = true;
        save();
        emit('finale', { count: foundCount() });
      }
    } finally {
      checking = false;
    }
  }

  function setting(k) { return state.settings[k]; }
  function setSetting(k, v) {
    state.settings[k] = v;
    save();
    emit('setting', { key: k, value: v });
  }

  function reset() {
    const settings = { ...state.settings, unhinged: false };
    state = blank();
    state.settings = settings;
    save();
    emit('reset', {});
  }

  function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  const api = {
    eggs, achievements, finaleAt,
    find, isFound, foundCount, hintFor,
    tier: () => tierFor(foundCount()),
    counter, bump, best, setBest,
    hasAchievement, unlock,
    setting, setSetting,
    finaleReached: () => state.finale,
    foundAt: (id) => state.found[id] || null,
    reset, on,
    reload() { state = load(); },
  };
  return api;
}
