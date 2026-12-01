// SNAP COUNT: reflex game. Hike on "HUT!", not on the hard-count fakes.
import { el } from '../ui.js';

export const meta = {
  title: 'Snap Count',
  tagline: 'Reflex · 10 snaps',
  goal: 'Snap the ball the instant you see HUT! — 10 snaps, 3 flags and you\'re benched.',
  how: 'The QB will try to draw you offside with fake calls like HAT!, HUH! and HUTCH!. Jumping early = false start. Too slow = delay of game.',
  keys: 'Space / Enter / tap the field to snap · P to pause · Esc to exit',
  stageClass: 'snap-field',
  pauseLine: 'Timeout called. The defense is hydrating.',
  lowerIsBetter: true,
  bestNeedsWin: true,
  formatBest: (v) => `${Math.round(v)} ms average`,
};

const FAKES = ['HAT!', 'HUH!', 'HUTCH!', 'HURT!', 'HUB!', 'SHUT!', 'BUT!', 'HUNT!', 'HUTT?', 'HOOT!', 'HAM!'];
const CALLS = ['Blue 42…', 'Omaha…', 'Green 19…', 'Kill, kill…', 'Ducks 6…', 'Objection 88…', 'Set…'];
const SNAPS = 10;
const SLOW = 900;

function rate(ms) {
  if (ms < 200) return 'Is that even legal? (It is. Conrad checked.)';
  if (ms < 260) return 'ELITE get-off. Scouts are drooling.';
  if (ms < 330) return 'Clean snap. Starter material.';
  if (ms < 450) return 'Solid. Backup with upside.';
  if (ms < 650) return 'Mid. The defense had time to file a motion.';
  return 'Grandpa snap. He\'s still lacing up.';
}

export function create({ stage, hud, sfx, end }) {
  const call = el('div', { class: 'snap-call set', 'aria-live': 'assertive', text: 'Set…' });
  const sub = el('div', { class: 'snap-sub', role: 'status' });
  const hint = el('div', { class: 'snap-hint', text: 'Space · Enter · Tap' });
  stage.append(call, sub, hint);
  stage.setAttribute('tabindex', '-1');

  let snap = 0, flags = 0, times = [];
  let phase = 'idle'; // idle | waiting | live | between
  let hutAt = 0;
  let timers = [];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearAll = () => { timers.forEach(clearTimeout); timers = []; };

  const renderHud = () => {
    hud.replaceChildren(
      el('span', {}, 'Snap ', el('b', { text: `${Math.min(snap + 1, SNAPS)}/${SNAPS}` })),
      el('span', { class: 'flags', 'aria-label': `${3 - flags} flags left` }, '🚩'.repeat(flags) + '⚪'.repeat(3 - flags)),
      el('span', {}, 'Avg ', el('b', { text: times.length ? `${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} ms` : '—' })));
  };

  const flash = (cls) => {
    stage.classList.remove('snap-flash-good', 'snap-flash-bad');
    void stage.offsetWidth;
    stage.classList.add(cls);
    later(260, () => stage.classList.remove(cls));
  };

  function show(text, cls) {
    call.className = `snap-call ${cls}`;
    call.textContent = text;
  }

  function nextSnap() {
    clearAll();
    renderHud();
    phase = 'waiting';
    sub.textContent = '';
    show(CALLS[Math.floor(Math.random() * CALLS.length)], 'set');
    // Difficulty ramps: more fakes and tighter gaps as the drive goes on.
    const fakes = Math.min(4, Math.floor(snap / 2) + (Math.random() < 0.5 ? 1 : 0));
    const gap = Math.max(380, 820 - snap * 45);
    let t = 700 + Math.random() * 900;
    for (let i = 0; i < fakes; i++) {
      const word = FAKES[Math.floor(Math.random() * FAKES.length)];
      later(t, () => { if (phase === 'waiting') { show(word, 'fake'); sfx('tick'); } });
      t += gap + Math.random() * 500;
      later(t - 160, () => { if (phase === 'waiting') show('…', 'set'); });
    }
    later(t, () => {
      if (phase !== 'waiting') return;
      phase = 'live';
      hutAt = performance.now();
      show('HUT!', 'hut');
      sfx('whistle');
      later(SLOW + 300, () => { if (phase === 'live') penalty('DELAY OF GAME', 'The play clock hit zero. Your lineman is asleep.'); });
    });
  }

  function penalty(name, why) {
    clearAll();
    phase = 'between';
    flags++;
    sfx('bad');
    flash('snap-flash-bad');
    show('🚩', 'fake');
    sub.textContent = `${name}. ${why}`;
    renderHud();
    if (flags >= 3) {
      later(1100, () => finish(false));
      return;
    }
    later(1300, nextSnap);
  }

  function press() {
    if (phase === 'waiting') {
      const fake = call.classList.contains('fake');
      penalty('FALSE START', fake ? `You jumped on "${call.textContent}". That was not HUT. Five yards.` : 'Nobody said anything. You just… went. Five yards.');
    } else if (phase === 'live') {
      const ms = performance.now() - hutAt;
      if (ms > SLOW) return penalty('DELAY OF GAME', `${Math.round(ms)} ms. The ref is checking for a pulse.`);
      clearAll();
      phase = 'between';
      times.push(ms);
      snap++;
      sfx('good');
      flash('snap-flash-good');
      show(`${Math.round(ms)} ms`, 'hut');
      sub.textContent = rate(ms);
      renderHud();
      if (snap >= SNAPS) later(900, () => finish(true));
      else later(1000, nextSnap);
    }
  }

  function finish(win) {
    phase = 'idle';
    const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    if (win) {
      end({
        win: true, title: flags === 0 ? 'Perfect Drive' : 'Touchdown Drive',
        score: `${Math.round(avg)} ms average · ${flags} flag${flags === 1 ? '' : 's'}`,
        sub: avg < 280 ? 'That is an absurd get-off. Conrad is drafting your contract as we speak.' : avg < 380 ? 'Starting-caliber center. Your agent (Conrad) is pleased.' : 'You finished. The film session is going to be awkward though.',
        bestValue: avg,
      });
    } else {
      end({ win: false, title: 'Benched', score: `${snap}/${SNAPS} snaps before 3 flags`, sub: 'Three penalties. The coach is screaming into a laminated play sheet. Run it back.' });
    }
  }

  const onPointer = (e) => {
    if (e.target.closest('button,.g-screen')) return;
    e.preventDefault();
    press();
  };
  stage.addEventListener('pointerdown', onPointer);

  let pausedPhase = null;
  return {
    start() { renderHud(); nextSnap(); },
    pause() { pausedPhase = phase; clearAll(); phase = 'idle'; },
    resume() { if (pausedPhase && pausedPhase !== 'idle') { sub.textContent = 'Back from timeout. Reset the count.'; later(500, nextSnap); } pausedPhase = null; },
    onKey(e, state) {
      if (state !== 'playing') return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); }
    },
    destroy() { clearAll(); phase = 'idle'; stage.removeEventListener('pointerdown', onPointer); stage.replaceChildren(); },
  };
}
