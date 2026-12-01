// Shared UI: toasts, overlays (Escape + focus restore), synthesized sound (off by default), motion prefs.

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

export function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
}

/* ---------- Toasts ---------- */
let toastHost;
export function toast(title, body = '', { icon = '✨', kind = '', ms = 4800 } = {}) {
  if (!toastHost) {
    toastHost = el('div', { class: 'toasts', 'aria-live': 'polite', role: 'status' });
    document.body.append(toastHost);
  }
  const t = el('button', { class: `toast ${kind}`, type: 'button', 'aria-label': `${title}. ${body}. Dismiss.` },
    el('span', { class: 'toast-icon', 'aria-hidden': 'true', text: icon }),
    el('span', { class: 'toast-text' }, el('strong', { text: title }), body ? el('span', { text: body }) : null));
  const kill = () => {
    if (!t.isConnected) return;
    t.classList.add('out');
    setTimeout(() => t.remove(), reducedMotion() ? 0 : 260);
  };
  t.addEventListener('click', kill);
  toastHost.append(t);
  while (toastHost.children.length > 3) toastHost.firstElementChild.remove();
  setTimeout(kill, ms);
  return kill;
}

/* ---------- Overlays ---------- */
const stack = [];
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])';

export function openOverlay({ title, className = '', label, render, onClose, closeLabel = 'Exit' }) {
  const returnTo = document.activeElement;
  const closeBtn = el('button', { class: 'ov-close', type: 'button', 'aria-label': `${closeLabel} (Escape)` },
    el('span', { 'aria-hidden': 'true', text: '✕' }), el('span', { class: 'ov-close-text', text: ` ${closeLabel}` }), el('kbd', { class: 'ov-esc', text: 'Esc' }));
  const body = el('div', { class: 'ov-body' });
  const panel = el('div', { class: `ov-panel ${className}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label || title },
    el('div', { class: 'ov-head' }, el('h2', { class: 'ov-title', text: title }), closeBtn), body);
  const root = el('div', { class: 'overlay' }, panel);
  let cleanup = null;
  let closed = false;

  function close() {
    if (closed) return;
    closed = true;
    try { cleanup && cleanup(); } catch (e) { console.error(e); }
    try { onClose && onClose(); } catch (e) { console.error(e); }
    const i = stack.indexOf(entry);
    if (i >= 0) stack.splice(i, 1);
    root.remove();
    if (!stack.length) document.documentElement.classList.remove('ov-open');
    if (returnTo && returnTo.isConnected && typeof returnTo.focus === 'function') returnTo.focus({ preventScroll: true });
  }
  const entry = { root, panel, close };

  closeBtn.addEventListener('click', close);
  root.addEventListener('mousedown', (e) => { if (e.target === root) close(); });
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...panel.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  document.body.append(root);
  document.documentElement.classList.add('ov-open');
  stack.push(entry);
  cleanup = render ? render(body, close, entry) : null;
  const auto = panel.querySelector('[autofocus]') || closeBtn;
  if (!panel.contains(document.activeElement)) auto.focus({ preventScroll: true });
  requestAnimationFrame(() => { if (!panel.contains(document.activeElement)) auto.focus({ preventScroll: true }); });
  return entry;
}

export const overlayOpen = () => stack.length > 0;

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stack.length) {
    e.preventDefault();
    stack[stack.length - 1].close();
  }
});

/* ---------- Sound (WebAudio synth; nothing loads until enabled) ---------- */
let ctx = null;
let soundOn = false;

export function setSound(on) {
  soundOn = !!on;
  if (soundOn && !ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx) (soundOn ? ctx.resume() : ctx.suspend()).catch(() => {});
}
export const soundEnabled = () => soundOn;

function tone({ f = 440, f2, type = 'sine', dur = 0.15, vol = 0.12, delay = 0 }) {
  if (!soundOn || !ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.1, delay = 0 }) {
  if (!soundOn || !ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = vol;
  s.buffer = buf;
  s.connect(g).connect(ctx.destination);
  s.start(ctx.currentTime + delay);
}

const SFX = {
  egg: () => { tone({ f: 660, type: 'triangle', dur: 0.1 }); tone({ f: 990, type: 'triangle', dur: 0.18, delay: 0.09 }); },
  achievement: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'square', vol: 0.05, dur: 0.14, delay: i * 0.08 })),
  gavel: () => { noise({ dur: 0.08, vol: 0.25 }); tone({ f: 140, f2: 60, type: 'sine', dur: 0.2, vol: 0.3 }); },
  quack: () => { tone({ f: 520, f2: 300, type: 'sawtooth', dur: 0.12, vol: 0.08 }); tone({ f: 500, f2: 280, type: 'sawtooth', dur: 0.14, vol: 0.08, delay: 0.16 }); },
  whistle: () => tone({ f: 2400, f2: 2200, type: 'sine', dur: 0.35, vol: 0.06 }),
  good: () => tone({ f: 880, type: 'triangle', dur: 0.08, vol: 0.08 }),
  bad: () => tone({ f: 180, f2: 110, type: 'square', dur: 0.22, vol: 0.06 }),
  tick: () => tone({ f: 1200, type: 'square', dur: 0.03, vol: 0.03 }),
  drop: () => { tone({ f: 80, f2: 40, type: 'sine', dur: 0.5, vol: 0.35 }); noise({ dur: 0.3, vol: 0.08 }); },
  riser: () => tone({ f: 200, f2: 1600, type: 'sawtooth', dur: 0.6, vol: 0.04 }),
  chomp: () => { noise({ dur: 0.06, vol: 0.2 }); tone({ f: 90, type: 'square', dur: 0.08, vol: 0.12 }); },
  fanfare: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'square', vol: 0.05, dur: 0.18, delay: i * 0.13 })),
};
export function sfx(name) { try { SFX[name] && SFX[name](); } catch { /* audio is a bonus */ } }

/* ---------- Helpers ---------- */
export function once(fn) { let done = false; return (...a) => { if (done) return; done = true; return fn(...a); }; }

// Run fn when the tab is hidden (for pausing games). Returns unsubscribe.
export function onHidden(fn) {
  const h = () => { if (document.hidden) fn(); };
  document.addEventListener('visibilitychange', h);
  window.addEventListener('blur', fn);
  return () => { document.removeEventListener('visibilitychange', h); window.removeEventListener('blur', fn); };
}

// Long-press helper with touch + mouse; calls fn after ms. Returns unsubscribe.
export function onLongPress(node, fn, ms = 650) {
  let t = null;
  let fired = false;
  const start = (e) => { if (e.button > 0) return; fired = false; clear(); t = setTimeout(() => { fired = true; fn(e); }, ms); };
  const clear = () => { if (t) clearTimeout(t); t = null; };
  const swallow = (e) => { if (fired) { e.preventDefault(); e.stopImmediatePropagation(); fired = false; } };
  node.addEventListener('pointerdown', start);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) node.addEventListener(ev, clear);
  node.addEventListener('click', swallow, true);
  node.addEventListener('contextmenu', (e) => { if (t || fired) e.preventDefault(); });
  return () => { clear(); node.removeEventListener('pointerdown', start); node.removeEventListener('click', swallow, true); };
}

/* ---------- Shared art ---------- */
export const DUCK_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><ellipse cx="50" cy="68" rx="34" ry="22" fill="#fee123"/><path d="M20 62 Q8 50 18 46 Q26 56 32 58Z" fill="#e8c91a"/><circle cx="62" cy="38" r="18" fill="#1f7a4c"/><path d="M78 36 L96 40 L78 46Z" fill="#ff9f1c"/><circle cx="68" cy="33" r="3.4" fill="#111"/><circle cx="69" cy="32" r="1.1" fill="#fff"/><path d="M40 66 Q52 78 66 64" stroke="#e8c91a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M42 88 l-6 8 M58 88 l6 8" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round"/></svg>`;
