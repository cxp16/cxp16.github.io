// One-shot page effects. Lazy-loaded the first time any of them fires.
import { el, sfx, toast, reducedMotion, openOverlay, DUCK_SVG } from './ui.js';

const busy = new Set();
function guard(name, ms, fn) {
  if (busy.has(name)) return false;
  busy.add(name);
  setTimeout(() => busy.delete(name), ms);
  fn();
  return true;
}

/* ---------- OBJECTION → Lack of Foundation ---------- */
export function objection(app) {
  guard('objection', 1500, () => {
    const n = app.progress.bump('objections');
    const lines = ['Sustained.', 'Overruled.', 'LACK OF FOUNDATION'];
    const sub = n >= 3 && !app.progress.isFound('foundation') ? lines[2] : lines[(n - 1) % 2];
    const b = el('div', { class: 'objection', role: 'status' }, 'OBJECTION!', el('small', { text: sub }));
    document.body.append(b);
    sfx('gavel');
    setTimeout(() => sfx('gavel'), 140);
    setTimeout(() => b.classList.add('out'), 1100);
    setTimeout(() => b.remove(), 1500);
    app.progress.find('objection');
    if (sub === lines[2]) setTimeout(() => foundation(app), 900);
  });
}

function foundation(app) {
  const root = document.documentElement;
  if (reducedMotion()) {
    root.style.filter = 'grayscale(1)';
    setTimeout(() => { root.style.filter = ''; }, 1600);
  } else {
    root.classList.add('collapse');
    setTimeout(() => { root.classList.remove('collapse'); root.classList.add('rebuild'); }, 1700);
    setTimeout(() => root.classList.remove('rebuild'), 2700);
  }
  sfx('drop');
  setTimeout(() => {
    app.progress.find('foundation');
    toast('The website has been rebuilt.', 'Up to code. Mostly. Please stop objecting to the load-bearing sections.', { icon: '🏚️' });
  }, 1800);
}

/* ---------- Go Ducks ---------- */
export function duck(app) {
  guard('duck', 8000, () => {
    sfx('quack');
    const d = el('button', { class: 'duck', type: 'button', 'aria-label': 'A duck! Catch it!', html: DUCK_SVG });
    let caught = false;
    d.addEventListener('click', () => {
      if (caught) return;
      caught = true;
      const left = d.getBoundingClientRect().left;
      d.style.left = `${left}px`;
      d.classList.add('caught');
      sfx('quack');
      const first = app.progress.find('ducks');
      toast(first ? 'You caught the duck!' : 'Another duck, signed.', first ? 'It has an agent now. The agent is Conrad. Go Ducks.' : 'This duck wants a bigger signing bonus than the last one.', { icon: '🦆' });
      setTimeout(() => d.remove(), 750);
    });
    document.body.append(d);
    setTimeout(() => {
      if (caught) return;
      d.remove();
      toast('The duck got away.', 'It has a better agent. (Impossible. Try again: tap it while it waddles.)', { icon: '🦆' });
    }, 7600);
  });
}

/* ---------- Producer tag ---------- */
export function producerTag(app) {
  guard('tag', 2600, () => {
    const s = el('div', { class: 'tag-stamp', role: 'status' }, el('div', {}, el('div', { class: 'vinyl', 'aria-hidden': 'true' }), 'CXP', el('br'), 'ON THE TRACK'));
    document.body.append(s);
    sfx('riser');
    setTimeout(() => sfx('drop'), 600);
    setTimeout(() => s.remove(), 2300);
    app.progress.find('tag');
  });
}

/* ---------- MONSTA ---------- */
const MONSTER_SVG = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<path d="M20 300 C20 120 90 40 200 40 C310 40 380 120 380 300Z" fill="#1f7a4c"/>
<path d="M70 70 L95 10 L120 62Z M280 62 L305 10 L330 70Z" fill="#fee123"/>
<circle cx="140" cy="120" r="34" fill="#fff"/><circle cx="260" cy="120" r="34" fill="#fff"/>
<circle cx="150" cy="128" r="14" fill="#111"/><circle cx="250" cy="128" r="14" fill="#111"/>
<path d="M110 82 L170 100 M290 82 L230 100" stroke="#111" stroke-width="10" stroke-linecap="round"/>
<path d="M90 180 H310 V200 H90Z" fill="#300"/>
<path d="M90 180 L110 205 L130 180 L150 205 L170 180 L190 205 L210 180 L230 205 L250 180 L270 205 L290 180 L310 205 V180Z" fill="#fff"/>
<g class="jaw"><path d="M90 200 H310 C300 260 100 260 90 200Z" fill="#175c39"/>
<path d="M100 200 L118 180 L136 200 L154 180 L172 200 L190 180 L208 200 L226 180 L244 200 L262 180 L280 200 L298 180 L300 200Z" fill="#fff"/></g>
</svg>`;
export function monsta(app) {
  guard('monsta', 3600, () => {
    const m = el('div', { class: 'monster', html: MONSTER_SVG });
    const t = el('div', { class: 'monster-text', role: 'status', text: 'MONSTA' });
    document.body.append(m);
    requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add('up')));
    setTimeout(() => document.body.append(t), 350);
    [500, 800, 1100].forEach((ms) => setTimeout(() => sfx('chomp'), ms));
    setTimeout(() => {
      m.classList.remove('up');
      t.remove();
      document.getElementById('cxp-mark')?.classList.add('bitten');
    }, 2000);
    setTimeout(() => m.remove(), 2900);
    setTimeout(() => {
      app.progress.find('monsta');
      toast('Something took a bite out of the website.', 'Check the CXP logo. That\'s a MONSTA bite. It heals when you reload.', { icon: '👹' });
    }, 2200);
  });
}

/* ---------- Billable Hours Mode ---------- */
let billingStop = null;
export function billing(app) {
  if (billingStop) { billingStop(); return; }
  app.progress.find('billable');
  let hours = 0;
  const amt = el('b', { text: '0.0 hrs · $0' });
  const stop = el('button', { type: 'button', text: 'Stop the clock' });
  const box = el('div', { class: 'billing', role: 'status', 'aria-live': 'off' }, el('div', {}, '⏱ BILLING AT $1,000,000/HR', amt), stop);
  document.body.append(box);
  const fmt = (h) => `${h.toFixed(1)} hrs · $${(h * 1e6).toLocaleString('en-US')}`;
  const add = (h) => {
    hours += h;
    amt.textContent = fmt(hours);
    if (!reducedMotion()) { amt.classList.remove('bump'); void amt.offsetWidth; amt.classList.add('bump'); }
    sfx('tick');
  };
  const onClick = (e) => { if (!box.contains(e.target)) add(0.1); };
  let lastY = window.scrollY;
  const onScroll = () => { if (Math.abs(window.scrollY - lastY) > 400) { lastY = window.scrollY; add(0.1); } };
  const iv = setInterval(() => { if (!document.hidden) add(0.1); }, 6000);
  document.addEventListener('click', onClick);
  window.addEventListener('scroll', onScroll, { passive: true });
  toast('Billable Hours Mode', 'Every click, scroll, and 6 seconds of your life now bill at $1M/hr. In six-minute increments. Like a professional.', { icon: '⏱️', ms: 6000 });
  billingStop = () => {
    clearInterval(iv);
    document.removeEventListener('click', onClick);
    window.removeEventListener('scroll', onScroll);
    box.remove();
    billingStop = null;
    toast(`Final invoice: $${(hours * 1e6).toLocaleString('en-US')}`, hours > 1 ? 'Payment due upon receipt. Receipt is never. You are free.' : 'Barely worth the paper. Waived as a courtesy. Tell your friends.', { icon: '🧾' });
  };
  stop.addEventListener('click', () => billingStop && billingStop());
}

/* ---------- Touchdown ---------- */
const REF_SVG = `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><pattern id="stripes" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="16" fill="#111"/><rect x="8" width="8" height="16" fill="#fff"/></pattern></defs>
<rect x="76" y="62" width="48" height="70" rx="8" fill="url(#stripes)"/>
<circle cx="100" cy="42" r="18" fill="#e9c4a0"/><rect x="84" y="24" width="32" height="10" rx="4" fill="#111"/>
<g class="arm-l"><rect x="62" y="10" width="14" height="66" rx="7" fill="url(#stripes)"/></g>
<g class="arm-r"><rect x="124" y="10" width="14" height="66" rx="7" fill="url(#stripes)"/></g>
<rect x="82" y="132" width="14" height="50" fill="#111"/><rect x="104" y="132" width="14" height="50" fill="#111"/>
</svg>`;
export function touchdown(app) {
  guard('td', 3000, () => {
    const lines = ['6 points. Excessive celebration penalty waived for legal reasons.', 'The extra point is up… it\'s good. Conrad negotiated the uprights wider.', 'TOUCHDOWN. The defense has filed a grievance.'];
    const n = app.progress.bump('spikes');
    const box = el('div', { class: 'td', role: 'status' }, el('div', { class: 'td-inner', html: REF_SVG }, el('h3', { text: 'TOUCHDOWN' }), el('p', { text: lines[(n - 1) % lines.length] })));
    document.body.append(box);
    sfx('whistle');
    setTimeout(() => sfx('fanfare'), 300);
    const kill = () => box.remove();
    box.addEventListener('click', kill);
    setTimeout(kill, 2600);
    app.progress.find('touchdown');
  });
}

/* ---------- rm -rf: spoliation ---------- */
export function spoliation(app) {
  guard('rm', 6000, () => {
    const targets = [...document.querySelectorAll('.hero, main > section:not([hidden]), footer, .nav')];
    targets.forEach((t, i) => setTimeout(() => { t.classList.add(reducedMotion() ? 'wiped' : 'glitch'); setTimeout(() => { t.classList.remove('glitch'); t.classList.add('wiped'); }, 300); sfx('bad'); }, i * 260));
    const done = targets.length * 260 + 900;
    setTimeout(() => {
      targets.forEach((t) => t.classList.remove('wiped', 'glitch'));
      sfx('fanfare');
      app.progress.find('rmrf');
      toast('lol. lmao, even.', 'The site restored from backup. Spoliation of evidence is sanctionable. Fuck around and find out (that\'s discovery).', { icon: '🗑️', ms: 7000 });
    }, done);
  });
}

/* ---------- Dead Air invoice ---------- */
export function idleInvoice(app) {
  app.progress.find('idle');
  openOverlay({
    title: 'INVOICE #0000045',
    label: 'Idle invoice',
    closeLabel: 'Dispute',
    render(body, close) {
      const card = el('div', { class: 'idle-card', style: 'position:static;transform:none;width:auto;box-shadow:none' },
        el('h3', { text: 'PAST DUE' }),
        el('p', { text: 'Professional services rendered while you stared at the screen:' }),
        el('table', {},
          el('tr', {}, el('td', { text: 'Waiting for you to do something' }), el('td', { text: '0.1 hr' })),
          el('tr', {}, el('td', { text: 'Wondering if you were OK' }), el('td', { text: '0.1 hr' })),
          el('tr', {}, el('td', { text: 'Emotional damages (website)' }), el('td', { text: '$∞' })),
          el('tr', {}, el('td', { text: 'Courtesy discount (you\'re a friend)' }), el('td', { text: '−$∞' })),
        ),
        el('p', { style: 'font-size:13px;color:#555', text: 'Total due: $0.00. You were never in trouble. The site just got lonely.' }),
        el('button', { type: 'button', autofocus: true, text: 'Pay with a high five ✋', onclick: close }));
      body.append(card);
    },
  });
}
