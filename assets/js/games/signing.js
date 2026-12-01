// SIGNING DAY: canvas arcade. Catch athletes in the briefcase, dodge ethics complaints, hit commission quota.
import { el, reducedMotion } from '../ui.js';

export const meta = {
  title: 'Signing Day',
  tagline: 'Arcade · 45 seconds',
  goal: 'Catch athletes in your briefcase. Earn $15M in commission in 45 seconds. 3 ethics strikes and you\'re out.',
  how: '🏈 prospect +$1M · 🌟 star +$3M · 📝 contract +$0.5M · 🦆 golden duck = 2× for 5s · 🎧 CXP beat drop = slow-mo · ⚖️ & 🧾 = strike · 📉 holdout = −$2M',
  keys: '← → or A / D to move · drag or touch anywhere to steer · P to pause · Esc to exit',
  stageClass: 'sd-stage',
  pauseLine: 'Negotiations paused. Everyone is pretending to check their phone.',
  formatBest: (v) => `$${v.toFixed(1)}M commission`,
};

const DURATION = 45, QUOTA = 15;
const TYPES = [
  { g: '🏈', kind: 'athlete', w: 40, v: 1, speed: 1 },
  { g: '🌟', kind: 'star', w: 7, v: 3, speed: 1.45 },
  { g: '📝', kind: 'contract', w: 16, v: 0.5, speed: 0.85 },
  { g: '🦆', kind: 'duck', w: 4, speed: 1.2 },
  { g: '🎧', kind: 'cxp', w: 4, speed: 1.1 },
  { g: '⚖️', kind: 'ethics', w: 14, speed: 1.05 },
  { g: '🧾', kind: 'billing', w: 10, speed: 0.95 },
  { g: '📉', kind: 'holdout', w: 8, speed: 1.15 },
];
const TOTAL_W = TYPES.reduce((a, t) => a + t.w, 0);
const QUOTES = ['"I\'d like to thank my agent."', '"Can my signing bonus be in Ducks?"', '"Is this the guy who made MONSTA?"', '"Read me the fine print. Slowly."', '"Do I get a gold jacket?"', '"My mom says you seem trustworthy."'];
const STRIKE_LINES = { ethics: 'ETHICS COMPLAINT', billing: 'BILLING DISPUTE' };

export function create({ stage, hud, sfx, end }) {
  const canvas = el('canvas', { class: 'sd-canvas', 'aria-label': 'Signing Day game field' });
  stage.append(canvas);
  const ctx = canvas.getContext('2d');
  let W = 600, H = 480, dpr = 1;
  const fit = () => {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(280, r.width); H = Math.max(320, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    player.y = H - 54;
    player.x = Math.min(Math.max(player.x, player.w / 2), W - player.w / 2);
  };
  const player = { x: 300, y: 420, w: 84, h: 46, target: null };
  const ro = new ResizeObserver(fit);

  let items = [], pops = [];
  let money = 0, strikes = 0, t = 0, spawnT = 0, mult = 1, multT = 0, slowT = 0, caught = 0;
  let raf = 0, last = 0, running = false, over = false;
  const keys = { left: false, right: false };

  const renderHud = () => hud.replaceChildren(...[
    el('span', {}, '⏱ ', el('b', { text: `${Math.max(0, Math.ceil(DURATION - t))}s` })),
    el('span', {}, '💰 ', el('b', { text: `$${money.toFixed(1)}M` }), ` / $${QUOTA}M`),
    el('span', {}, strikes ? '❌'.repeat(strikes) + '▫️'.repeat(3 - strikes) : '▫️▫️▫️'),
    mult > 1 ? el('b', { text: '🦆 2×', style: 'color:var(--yellow)' }) : null,
    slowT > 0 ? el('b', { text: '🎧 SLOW-MO', style: 'color:var(--green-hi)' }) : null].filter(Boolean));
  let hudAcc = 0;

  function spawn() {
    let r = Math.random() * TOTAL_W;
    const type = TYPES.find((ty) => (r -= ty.w) < 0) || TYPES[0];
    const base = 120 + t * 4.2;
    items.push({ ...type, x: 24 + Math.random() * (W - 48), y: -30, vy: base * type.speed * (0.85 + Math.random() * 0.3), wob: Math.random() * Math.PI * 2, size: type.kind === 'star' ? 34 : 30 });
  }

  function pop(x, y, text, color = '#fee123', big = false) {
    pops.push({ x, y, text, color, life: 1, big });
    if (pops.length > 14) pops.shift();
  }

  function collect(it) {
    const x = it.x, y = player.y - 20;
    switch (it.kind) {
      case 'athlete': case 'star': case 'contract': {
        const v = it.v * mult;
        money += v; caught++;
        sfx('good');
        pop(x, y, `+$${v.toFixed(1)}M`, it.kind === 'star' ? '#fff3a0' : '#fee123', it.kind === 'star');
        if (it.kind !== 'contract' && Math.random() < 0.35) pop(x, y - 26, QUOTES[Math.floor(Math.random() * QUOTES.length)], '#cfe9da');
        break;
      }
      case 'duck': mult = 2; multT = 5; sfx('quack'); pop(x, y, 'GO DUCKS! 2× COMMISSION', '#fee123', true); break;
      case 'cxp': slowT = 3.5; sfx('drop'); pop(x, y, 'CXP BEAT DROP: SLOW-MO', '#2aa266', true); break;
      case 'holdout': money = Math.max(0, money - 2); sfx('bad'); pop(x, y, 'HOLDOUT −$2M', '#ff5a4e', true); break;
      default:
        strikes++;
        sfx('bad');
        pop(x, y, `${STRIKE_LINES[it.kind]} · STRIKE ${strikes}`, '#ff5a4e', true);
        if (strikes >= 3) finish();
    }
    renderHud();
  }

  function finish() {
    if (over) return;
    over = true; running = false;
    cancelAnimationFrame(raf);
    const win = strikes < 3 && money >= QUOTA;
    let title, sub;
    if (strikes >= 3) { title = 'Disbarred'; sub = 'Three ethics strikes. You\'re banned from this game (temporarily) and from Signing Day (spiritually).'; }
    else if (money >= 20) { title = 'Max Contract'; sub = 'Twenty million plus. Conrad would like to know your secret. He\'d like to bill you for it.'; }
    else if (win) { title = 'Rainmaker'; sub = 'Quota hit. The firm is naming a conference room after you. It\'s a closet.'; }
    else { title = 'Missed Quota'; sub = `$${(QUOTA - money).toFixed(1)}M short. The athletes signed with a guy who has a podcast. Tragic.`; }
    end({ win, title, score: `$${money.toFixed(1)}M commission · ${caught} signings`, sub, bestValue: Math.round(money * 10) / 10 });
  }

  function update(dt) {
    const slow = slowT > 0 ? 0.45 : 1;
    t += dt;
    if (t >= DURATION) { renderHud(); return finish(); }
    if (multT > 0 && (multT -= dt) <= 0) { mult = 1; }
    if (slowT > 0) slowT -= dt;

    const speed = 560;
    if (keys.left) player.target = null, player.x -= speed * dt;
    if (keys.right) player.target = null, player.x += speed * dt;
    if (player.target != null) player.x += (player.target - player.x) * Math.min(1, dt * 16);
    player.x = Math.min(Math.max(player.x, player.w / 2), W - player.w / 2);

    spawnT -= dt;
    const rate = 0.85 - Math.min(0.45, t * 0.011);
    const narrow = Math.sqrt(Math.min(1.6, Math.max(1, 480 / W))); // phones: same field, fewer items at once
    if (spawnT <= 0) { spawn(); spawnT = rate * narrow * (0.7 + Math.random() * 0.6); }

    for (const it of items) {
      it.y += it.vy * dt * slow;
      it.wob += dt * 3;
      if (!it.done && it.y > player.y - player.h / 2 - 6 && it.y < player.y + player.h / 2 && Math.abs(it.x - player.x) < player.w / 2 + 10) {
        it.done = true;
        collect(it);
        if (over) return;
      }
    }
    items = items.filter((it) => !it.done && it.y < H + 40);
    for (const p of pops) { p.life -= dt * 0.9; p.y -= dt * 40; }
    pops = pops.filter((p) => p.life > 0);
    hudAcc += dt;
    if (hudAcc > 0.25) { hudAcc = 0; renderHud(); }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // field
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 2;
    const off = reducedMotion() ? 0 : (t * 60) % 60;
    for (let y = -60 + off; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    if (slowT > 0) { ctx.fillStyle = 'rgba(42,162,102,0.08)'; ctx.fillRect(0, 0, W, H); }
    // items
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // end zone
    const ez = ctx.createLinearGradient(0, H - 90, 0, H);
    ez.addColorStop(0, 'rgba(31,122,76,0)');
    ez.addColorStop(1, 'rgba(31,122,76,0.35)');
    ctx.fillStyle = ez;
    ctx.fillRect(0, H - 90, W, 90);
    ctx.fillStyle = 'rgba(254,225,35,0.07)';
    ctx.font = '400 34px Anton, Impact, sans-serif';
    ctx.fillText('SIGNING DAY', W / 2, H - 22);
    const HALO = { ethics: 'rgba(255,90,78,0.22)', billing: 'rgba(255,90,78,0.22)', holdout: 'rgba(255,90,78,0.16)', duck: 'rgba(254,225,35,0.25)', cxp: 'rgba(42,162,102,0.3)', star: 'rgba(254,225,35,0.2)' };
    for (const it of items) {
      const x = it.x + Math.sin(it.wob) * 4;
      if (HALO[it.kind]) {
        ctx.fillStyle = HALO[it.kind];
        ctx.beginPath(); ctx.arc(x, it.y, it.size * 0.72, 0, Math.PI * 2); ctx.fill();
      }
      ctx.font = `${it.size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.fillText(it.g, x, it.y);
    }
    // briefcase
    const { x, y, w, h } = player;
    ctx.fillStyle = '#3b2a1a';
    ctx.strokeStyle = '#fee123'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - w / 2 + 22, y - h / 2 - 12, w - 44, 14, 6); ctx.stroke();
    ctx.fillStyle = mult > 1 ? '#8a6d10' : '#5a3d22';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fee123';
    ctx.fillRect(x - 6, y - 4, 12, 8);
    ctx.font = '700 12px Anton, Impact, sans-serif';
    ctx.fillText('CHK', x, y + 13);
    // pops
    for (const p of pops) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.fillStyle = p.color;
      ctx.font = `${p.big ? '800 16px' : '600 13px'} Inter, sans-serif`;
      ctx.fillText(p.text, Math.min(Math.max(p.x, 90), W - 90), p.y);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    if (!running) return;
    draw();
    raf = requestAnimationFrame(loop);
  }

  // Controls
  const setTarget = (e) => { const r = canvas.getBoundingClientRect(); player.target = e.clientX - r.left; };
  const onDown = (e) => { e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } setTarget(e); };
  const onMove = (e) => { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0) setTarget(e); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  const map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  const kd = (e) => { if (map[e.key] && running) { e.preventDefault(); keys[map[e.key]] = true; } };
  const ku = (e) => { if (map[e.key]) keys[map[e.key]] = false; };
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  stage._debug = () => ({ items, player, W, H }); // read-only peek for automated play-testing

  return {
    start() {
      ro.observe(stage);
      fit();
      player.x = W / 2;
      renderHud();
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    pause() { running = false; cancelAnimationFrame(raf); keys.left = keys.right = false; },
    resume() { if (over) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    destroy() {
      running = false; cancelAnimationFrame(raf); ro.disconnect();
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      stage.replaceChildren();
    },
  };
}
