import { createProgress, safeStorage } from './progress.js';
import { EGGS, ACHIEVEMENTS } from './secrets-data.js';
import { toast, sfx, setSound, overlayOpen, reducedMotion, onLongPress, el, DUCK_SVG } from './ui.js';

document.documentElement.classList.add('js');

const { storage, persistent } = safeStorage();
const progress = createProgress({ storage, eggs: EGGS, achievements: ACHIEVEMENTS, finaleAt: 20 });
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ---------- Lazy modules ---------- */
const fx = () => import('./effects.js');
const app = {
  progress,
  find: (id) => progress.find(id),
  openTrophy: () => import('./features/trophy.js').then((m) => m.open(app)),
  openTerminal: () => import('./features/terminal.js').then((m) => m.open(app)),
  openTos: () => import('./features/tos.js').then((m) => m.open(app)),
  openSignature: () => import('./features/signature.js').then((m) => m.open(app)),
  openFinale: () => import('./features/finale.js').then((m) => m.open(app)),
  openGame: (name) => import('./games/shell.js').then((m) => m.openGame(app, name)),
  fx: {
    objection: () => fx().then((m) => m.objection(app)),
    duck: () => fx().then((m) => m.duck(app)),
    tag: () => fx().then((m) => m.producerTag(app)),
    monsta: () => fx().then((m) => m.monsta(app)),
    billing: () => fx().then((m) => m.billing(app)),
    touchdown: () => fx().then((m) => m.touchdown(app)),
    spoliation: () => fx().then((m) => m.spoliation(app)),
  },
  revealVault,
  refreshBests,
};
window.__chkApp = app; // handy for debugging; harmless

/* ---------- Notifications from the shared system ---------- */
progress.on((type, d) => {
  if (type === 'egg') {
    sfx('egg');
    toast(`Secret found: ${d.egg.name}`, `${d.count} / ${d.total} · ${d.egg.desc.split('. ')[0]}.`, { icon: d.egg.icon });
    updateTrophy(true);
    applyTiers();
  } else if (type === 'achievement') {
    setTimeout(() => {
      sfx('achievement');
      toast(`Achievement: ${d.achievement.name}`, d.achievement.desc, { icon: d.achievement.icon, kind: 'achievement' });
    }, 700);
  } else if (type === 'tier') {
    const msgs = {
      1: ['The site noticed you.', 'Something in the hero section just changed. Look up.'],
      2: ['The site is uncomfortable.', 'A duck has started watching you. Let\'s Talk has concerns.'],
      3: ['Witness status: hostile.', 'Check the About facts. They know.'],
    };
    const [t, b] = msgs[d.tier] || [];
    if (t) setTimeout(() => toast(t, b, { icon: '👁️', kind: 'warn', ms: 6500 }), 1500);
  } else if (type === 'finale') {
    setTimeout(() => app.openFinale(), 2200);
  } else if (type === 'reset') {
    location.reload();
  }
});

/* ---------- Trophy button ---------- */
function updateTrophy(pop) {
  const li = $('.trophy-li');
  if (!progress.isFound('chambers')) { li.hidden = true; return; }
  li.hidden = false;
  $('#trophy-count').textContent = progress.foundCount();
  if (pop && !reducedMotion()) {
    const b = $('#trophy-btn');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
}
$('#trophy-btn').addEventListener('click', () => app.openTrophy());
$('#vault-trophy').addEventListener('click', () => {
  if (!progress.isFound('chambers')) {
    toast('The trophy case is locked.', 'It opens from the logo. You know what to do. (Tap it like it owes you money.)', { icon: '🔒' });
    return;
  }
  app.openTrophy();
});

/* ---------- Sound toggle ---------- */
const soundBtn = $('#sound-btn');
function renderSound() {
  const on = !!progress.setting('sound');
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.textContent = on ? '🔊 Sound: on' : '🔇 Sound: off';
}
soundBtn.addEventListener('click', () => {
  const on = !progress.setting('sound');
  progress.setSetting('sound', on);
  setSound(on);
  renderSound();
  if (on) sfx('good');
});
progress.on((type, d) => { if (type === 'setting' && d.key === 'sound') { setSound(d.value); renderSound(); } });
// Browsers need a gesture before audio. If sound was on last visit, arm it on the first interaction.
if (progress.setting('sound')) {
  const arm = () => { setSound(true); window.removeEventListener('pointerdown', arm); window.removeEventListener('keydown', arm); };
  window.addEventListener('pointerdown', arm);
  window.addEventListener('keydown', arm);
}
renderSound();

/* ---------- Page polish: reveal on scroll, active nav ---------- */
const reveals = $$('.reveal');
if ('IntersectionObserver' in window && !reducedMotion()) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  reveals.forEach((r) => io.observe(r));
} else reveals.forEach((r) => r.classList.add('in'));

const navLinks = $$('.nav ul a');
if ('IntersectionObserver' in window) {
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach((s) => spy.observe(s));
}

$('#yr').textContent = new Date().getFullYear();

/* ---------- Tiers: progressively stranger content ---------- */
let peekDone = false;
function applyTiers() {
  const t = progress.tier();
  const n = progress.foundCount();
  if (t >= 1) $('#eyebrow').textContent = 'Attorney · Sports Agent · Artist · Witness to Things';
  if (t >= 2) {
    $('#talk-h').textContent = "Let's Talk (You Know Too Much)";
    if (!peekDone && !reducedMotion()) {
      peekDone = true;
      const music = $('#music');
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const p = el('div', { class: 'duck-peek', 'aria-hidden': 'true', html: DUCK_SVG });
        document.body.append(p);
        requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
        setTimeout(() => p.classList.remove('on'), 2200);
        setTimeout(() => p.remove(), 3000);
      }, { threshold: 0.4 });
      io.observe(music);
    }
  }
  if (t >= 3) {
    let f = $('#fact-witness');
    if (!f) {
      f = el('div', { class: 'fact weird', id: 'fact-witness' }, el('small', { text: 'Witness Status' }), el('div'));
      $('#facts').append(f);
    }
    f.querySelector('div').textContent = `HOSTILE · ${n}/${EGGS.length} secrets in evidence`;
  }
}

/* ---------- Footer whisper: each clue points at the next door ---------- */
function updateWhisper() {
  const f = (id) => progress.isFound(id);
  const w = $('#whisper');
  if (!f('chambers')) w.textContent = 'Some things on this site are privileged. Tap the logo like it owes you money.';
  else if (!f('discovery')) w.textContent = 'The section numbers aren\'t decoration. Count to four. In order. Like a ref.';
  else if (!f('terminal')) w.textContent = 'There is a back entrance. Hold the crest, or press the key nobody uses.';
  else if (!progress.finaleReached()) w.textContent = `The terminal has a .secrets file. ${progress.finaleAt - progress.foundCount()} more and you're in the Hall of Fame.`;
  else if (progress.foundCount() < EGGS.length) w.textContent = 'Hall of Famer. There is nothing left to find. (There is. Check the trophy case.)';
  else w.textContent = 'Unanimous. You found every secret. Go outside. Touch grass. Ideally a football field.';
}
progress.on((type) => { if (type === 'egg') updateWhisper(); });

/* ---------- Unhinged mode (finale reward) ---------- */
function applyUnhinged() {
  const on = progress.finaleReached() && progress.setting('unhinged');
  document.documentElement.classList.toggle('unhinged', !!on);
  let tk = $('.ticker');
  if (on && !tk) {
    tk = el('div', { class: 'ticker', 'aria-hidden': 'true' }, el('span', {
      text: 'BREAKING: LOCAL ATTORNEY\'S WEBSITE HAS MORE SECRETS THAN A SEALED DEPOSITION ✦ DUCKS REMAIN UNDEFEATED IN THE COURT OF PUBLIC OPINION ✦ CXP ON THE TRACK ✦ A VISITOR FOUND 20 EASTER EGGS AND NOW CANNOT BE STOPPED ✦ THE H STILL WON\'T TALK ✦ OBJECTION ✦ SUSTAINED ✦ ',
    }));
    $('.nav').after(tk);
  } else if (!on && tk) tk.remove();
}
progress.on((type, d) => { if (type === 'setting' && d.key === 'unhinged') applyUnhinged(); });

/* ---------- Vault ---------- */
function refreshBests() {
  const fmt = {
    snap: (v) => `PB: ${Math.round(v)} ms avg`,
    trivia: (v) => `PB: ${v}/12`,
    signing: (v) => `PB: $${v.toFixed(1)}M`,
  };
  $$('[data-best]').forEach((n) => {
    const g = n.dataset.best;
    const v = progress.best(g);
    n.textContent = v == null ? 'No personal best yet' : fmt[g](v);
  });
}
function revealVault(animate) {
  const v = $('#vault');
  if (!v.hidden) return;
  v.hidden = false;
  refreshBests();
  if (animate && !reducedMotion()) v.classList.add('opening');
}
$$('.cabinet').forEach((c) => c.addEventListener('click', () => app.openGame(c.dataset.game)));
$('#vault-sign').addEventListener('click', () => app.openSignature());
progress.on((type) => { if (type === 'best') refreshBests(); });

/* =================================================================
   TRIGGERS. One block per secret. Each calls progress.find(id).
   ================================================================= */

/* chambers: tap the logo 5 times quickly. terminal: long-press the logo. */
const logo = $('#logo');
let logoTaps = [];
logo.addEventListener('click', () => {
  const now = Date.now();
  logoTaps = logoTaps.filter((t) => now - t < 2500).concat(now);
  if (!reducedMotion()) { logo.classList.add('bonk'); setTimeout(() => logo.classList.remove('bonk'), 120); }
  if (logoTaps.length >= 3 && logoTaps.length < 5 && !progress.isFound('chambers')) sfx('tick');
  if (logoTaps.length >= 5) {
    logoTaps = [];
    const first = progress.find('chambers');
    if (first) setTimeout(() => app.openTrophy(), 600);
    else app.openTrophy();
  }
});
onLongPress(logo, () => app.openTerminal(), 700);

/* terminal: backtick / tilde key */
window.addEventListener('keydown', (e) => {
  if ((e.key === '`' || e.key === '~') && !typingInField(e) && !overlayOpen()) {
    e.preventDefault();
    app.openTerminal();
  }
});

function typingInField(e) {
  const t = e.target;
  return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

/* Typed words + Konami. Ignores modifier shortcuts and form fields, never blocks keys. */
const WORDS = {
  objection: () => app.fx.objection(),
  quack: () => app.fx.duck(),
  cxp: () => app.fx.tag(),
  monsta: () => app.fx.monsta(),
  hire: () => app.openSignature(),
};
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let typed = '';
let kseq = [];
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || typingInField(e) || overlayOpen()) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  kseq = kseq.concat(k).slice(-KONAMI.length);
  if (KONAMI.every((x, i) => kseq[i] === x)) { kseq = []; app.fx.billing(); return; }
  if (k.length !== 1 || !/[a-z]/.test(k)) return;
  typed = (typed + k).slice(-12);
  for (const [w, fn] of Object.entries(WORDS)) {
    if (typed.endsWith(w)) { typed = ''; fn(); break; }
  }
});

/* Konami for touch: swipe ↑↑↓↓←→←→ starting on the hero */
(() => {
  const want = ['U', 'U', 'D', 'D', 'L', 'R', 'L', 'R'];
  let seq = [];
  let sx = 0, sy = 0, st = 0;
  const hero = $('#top');
  hero.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
  hero.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st > 800 || Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
    seq = seq.concat(dir).slice(-want.length);
    if (want.every((x, i) => seq[i] === x)) { seq = []; app.fx.billing(); }
  }, { passive: true });
})();

/* objection: Attorney pill. ducks: Oregon pill. tag: CXP pill. */
$('#pill-law').addEventListener('click', () => app.fx.objection());
$('#pill-duck').addEventListener('click', () => app.fx.duck());
$('#pill-cxp').addEventListener('click', () => app.fx.tag());
$('#monsta-word').addEventListener('click', () => app.fx.monsta());

/* hstands: what does the H stand for? */
(() => {
  const H = ['Hustle', 'Habeas', 'Hail Mary', 'Holding (10 yards, repeat the down)', 'Hearsay', 'HUT!', 'Hamstring (tight)', 'Hostile witness', 'Hydrate', 'Honorable (pending)', 'Hmm.', 'The H is protected by attorney–client privilege.'];
  let i = 0;
  let timer = null;
  const btn = $('#mid-h');
  btn.addEventListener('click', () => {
    btn.querySelector('.h-bubble')?.remove();
    const b = el('span', { class: 'h-bubble', role: 'status', text: `H is for… ${H[i % H.length]}` });
    btn.append(b);
    i++;
    clearTimeout(timer);
    timer = setTimeout(() => b.remove(), 2600);
    sfx('tick');
    if (i === 5) progress.find('hstands');
    if (i % H.length === 0) setTimeout(() => toast('The H has stopped talking.', 'It wants its lawyer. Its lawyer is Conrad. Conflict of interest.', { icon: '🤐' }), 600);
  });
})();

/* tos: the disclaimer opens the Terms */
$('#disclaimer').addEventListener('click', () => app.openTos());

/* copy */
let copyToasted = false;
document.addEventListener('copy', () => {
  if (overlayOpen()) return;
  progress.find('copy');
  if (!copyToasted) {
    copyToasted = true;
    setTimeout(() => toast('Cease and desist? Nah.', 'Copying is permitted under fair use. Conrad checked. (He didn\'t. Vibes-based fair use.)', { icon: '📋' }), 300);
  }
});

/* print */
window.addEventListener('beforeprint', () => progress.find('print'));

/* idle: 45 seconds of nothing while visible */
(() => {
  if (progress.isFound('idle')) return;
  let last = Date.now();
  const poke = () => { last = Date.now(); };
  const evs = ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'];
  evs.forEach((ev) => window.addEventListener(ev, poke, { passive: true }));
  document.addEventListener('visibilitychange', poke);
  const iv = setInterval(() => {
    if (document.hidden || overlayOpen()) { last = Date.now(); return; }
    if (Date.now() - last < 45000) return;
    clearInterval(iv);
    evs.forEach((ev) => window.removeEventListener(ev, poke));
    fx().then((m) => m.idleInvoice(app));
  }, 3000);
})();

/* comeback: leave the tab and return */
(() => {
  const original = document.title;
  const titles = ['📞 Your agent is calling…', '⚖️ Court is back in session', '🦆 the duck misses you', '📝 the contract won\'t sign itself'];
  let leftAt = 0, n = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      leftAt = Date.now();
      document.title = titles[n++ % titles.length];
    } else {
      document.title = original;
      if (leftAt && Date.now() - leftAt > 1500 && progress.find('comeback')) {
        toast('You came back!', 'The tab title was begging. It\'s embarrassing for everyone. Welcome back.', { icon: '📞' });
      }
    }
  });
})();

/* console */
(() => {
  const help = () => {
    progress.find('console');
    console.log('%cchk.help()', 'font:700 14px monospace;color:#fee123');
    console.log('chk.secrets()   how many secrets you have found\nchk.terminal()  open the back entrance\nchk.objection() you know\nchk.quack()     summon the mascot\n\nAlso: the site has a terminal. Press ` (backtick).');
    return '¯\\_(ツ)_/¯ welcome to discovery';
  };
  window.chk = {
    help,
    secrets: () => `${progress.foundCount()}/${EGGS.length} found`,
    terminal: () => { app.openTerminal(); return 'opening the back door…'; },
    objection: () => { app.fx.objection(); return 'SUSTAINED'; },
    quack: () => { app.fx.duck(); return '🦆'; },
  };
  console.log('%cCHK', 'font:48px Impact,Anton,sans-serif;color:#fee123;text-shadow:3px 3px 0 #1f7a4c');
  console.log('%cYou opened the console on a lawyer\'s website. Bold. Type chk.help()', 'font:13px monospace;color:#9aa49e');
})();

/* discovery: tap section numbers 01 → 04 in order */
(() => {
  let next = 1;
  const nums = $$('button.section-num');
  const clear = () => nums.forEach((n) => n.classList.remove('lit'));
  nums.forEach((b) => b.addEventListener('click', () => {
    const n = +b.dataset.n;
    if (n === next) {
      b.classList.add('lit');
      sfx('tick');
      next++;
      if (next === 5) {
        next = 1;
        setTimeout(clear, 900);
        progress.find('discovery');
        revealVault(true);
        sfx('fanfare');
        setTimeout(() => $('#vault').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }), 300);
      }
    } else {
      clear();
      next = 1;
      if (n === 1) { b.classList.add('lit'); next = 2; }
    }
  }));
})();

/* badgering: rage-click empty parts of the page */
(() => {
  let clicks = [];
  document.addEventListener('click', (e) => {
    if (overlayOpen() || e.target.closest('a,button,input,textarea,iframe,.overlay,.duck,label')) return;
    const now = Date.now();
    clicks = clicks.filter((t) => now - t < 1400).concat(now);
    if (clicks.length >= 6) {
      clicks = [];
      sfx('gavel');
      if (!reducedMotion()) { document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 450); }
      const first = progress.find('badgering');
      if (!first) toast('Asked and answered.', 'The page has already been badgered. Move on, counselor.', { icon: '🖱️' });
      else setTimeout(() => toast('Objection! Badgering the witness.', 'The witness is a website. It has feelings. Allegedly.', { icon: '🙋' }), 200);
    }
  });
})();

/* touchdown: spike the football in the footer */
$('#spike').addEventListener('click', () => app.fx.touchdown());

/* year1876: statute of limitations */
(() => {
  const now = new Date().getFullYear();
  const steps = [
    [now - 10, 'Statute of limitations: still running…'],
    [1999, 'Y2K prep. Conrad\'s site would have loaded in 40 minutes on dial-up.'],
    [1967, 'The first Super Bowl was played in January 1967. No word on the Ducks\' plans.'],
    [1920, 'Nothing here. Just vibes and sepia.'],
    [1876, null],
  ];
  let i = 0;
  const yr = $('#yr');
  $('#year').addEventListener('click', () => {
    if (i >= steps.length) { i = 0; yr.textContent = now; toast('Back to the present.', 'Time travel is not billable. Unfortunately.', { icon: '⏩' }); return; }
    const [y, msg] = steps[i++];
    yr.textContent = y;
    sfx('tick');
    if (y === 1876) {
      progress.find('year1876');
      toast('1876', 'The University of Oregon opens its doors. Conrad: not admitted to the bar yet. The Ducks: already ducks.', { icon: '⏳', ms: 7000 });
    } else toast(`© ${y}`, msg, { icon: '⏳' });
  });
})();

/* diligence: flip every Representation card */
(() => {
  const seen = new Set();
  $$('.card').forEach((card) => {
    const btn = card.querySelector('.flip');
    btn.addEventListener('click', () => {
      const on = card.classList.toggle('flipped');
      card.querySelector('.card-front').setAttribute('aria-hidden', String(on));
      card.querySelector('.card-back').setAttribute('aria-hidden', String(!on));
      btn.textContent = on ? '↺ Back' : '↻ Fine print';
      if (on) {
        seen.add(card.dataset.card);
        sfx('tick');
        if (seen.size === 4) progress.find('diligence');
      }
    });
  });
})();

/* deepfried: punish the CXP mark */
(() => {
  const mark = $('#cxp-mark');
  const wrap = $('#cxp-wrap');
  const EMO = ['😂', '👌', '💯', '🔥', '🅱️', '😳', '🦆', '‼️', '🤑', '👁️'];
  let level = 0;
  mark.addEventListener('click', (e) => {
    level++;
    if (level > 10) {
      level = 0;
      mark.style.filter = '';
      mark.style.transform = '';
      wrap.querySelectorAll('.fry-emoji').forEach((n) => n.remove());
      toast('Un-fried.', 'CXP has been returned to factory settings. It remembers, though.', { icon: '🧊' });
      return;
    }
    const f = level / 10;
    mark.style.filter = `saturate(${1 + f * 8}) contrast(${1 + f * 2.5}) brightness(${1 + f * 0.4}) hue-rotate(${f * -25}deg)`;
    if (!reducedMotion()) mark.style.transform = `rotate(${(Math.random() - 0.5) * f * 16}deg) scale(${1 + f * 0.12})`;
    const r = wrap.getBoundingClientRect();
    const em = el('span', { class: 'fry-emoji', 'aria-hidden': 'true', text: EMO[(level - 1) % EMO.length] });
    em.style.left = `${Math.random() * Math.max(10, r.width - 30)}px`;
    em.style.top = `${Math.random() * Math.max(10, r.height - 30)}px`;
    em.style.fontSize = `${22 + level * 3}px`;
    wrap.append(em);
    sfx(level === 10 ? 'drop' : 'tick');
    if (level === 10) {
      progress.find('deepfried');
      toast('CXP HAS ACHIEVED SENTIENCE', 'It says: "bro stop clicking me I am trying to make beats." Click once more to cool it down.', { icon: '🍳', ms: 6500 });
    }
  });
})();

/* ---------- Boot ---------- */
updateTrophy(false);
updateWhisper();
applyTiers();
applyUnhinged();
if (progress.isFound('discovery')) revealVault(false);
if (!persistent) console.info('Storage unavailable: secrets will be forgotten when you leave. The site still works.');
