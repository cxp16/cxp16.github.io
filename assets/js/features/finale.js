// The ridiculous final reward: Hall of Fame induction ceremony.
import { el, openOverlay, sfx, reducedMotion } from '../ui.js';

const JACKET = `<svg class="jacket" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><linearGradient id="gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".5" stop-color="#fee123"/><stop offset="1" stop-color="#b8960c"/></linearGradient></defs>
<path d="M60 30 L100 50 L140 30 L180 60 L165 110 L150 100 L150 185 L50 185 L50 100 L35 110 L20 60Z" fill="url(#gold)" stroke="#7a6300" stroke-width="3"/>
<path d="M100 50 L85 110 L100 185 M100 50 L115 110 L100 185" stroke="#7a6300" stroke-width="3" fill="none"/>
<circle cx="100" cy="125" r="3" fill="#7a6300"/><circle cx="100" cy="145" r="3" fill="#7a6300"/>
<text x="128" y="82" font-family="Anton, Impact, sans-serif" font-size="16" fill="#1f7a4c">CHK</text>
<text x="60" y="82" font-size="18">🦆</text>
</svg>`;

export function open(app) {
  openOverlay({
    title: '🎖️ Hall of Fame Induction',
    className: 'finale',
    label: 'Hall of Fame induction ceremony',
    render(body, close) {
      const stage = el('div', { class: 'finale-stage', role: 'status', 'aria-live': 'polite' });
      body.append(stage);
      const lines = [
        el('p', { class: 'finale-line', text: 'Ladies and gentlemen… please rise.' }),
        el('p', { class: 'finale-line', text: 'Attorney. Sports agent. The producer behind MONSTA. A proud Oregon Duck.' }),
        el('p', { class: 'finale-line', text: 'And tonight, the visitor who found way too many secrets on his website for no reason at all.' }),
        el('p', { class: 'finale-line finale-big', text: 'Hall of Fame' }),
        el('div', { class: 'finale-line', html: JACKET }),
        el('p', { class: 'finale-line', text: 'Your gold jacket is a JPEG. You cannot wear it. You CAN, however, turn on Unhinged Mode: duck cursor, breaking news ticker, and headings that have clearly had a few.' }),
      ];
      const on = !!app.progress.setting('unhinged');
      const btns = el('div', { class: 'row finale-line', style: 'justify-content:center' },
        el('button', { class: 'btn btn-primary', type: 'button', text: on ? 'Keep Unhinged Mode on' : '🦆 Turn on Unhinged Mode', onclick: () => { app.progress.setSetting('unhinged', true); close(); } }),
        el('button', { class: 'btn btn-ghost', type: 'button', text: on ? 'Turn it off' : 'Stay normal (coward)', onclick: () => { app.progress.setSetting('unhinged', false); close(); } }));
      lines.push(btns, el('p', { class: 'finale-line tc-note', text: 'Toggle it any time in the Trophy Case → Settings. There are more secrets left if you want to go for the unanimous decision.' }));
      lines.forEach((l) => stage.append(l));

      const timers = [];
      const rm = reducedMotion();
      lines.forEach((l, i) => timers.push(setTimeout(() => {
        l.classList.add('in');
        if (!rm && i > 2) l.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        if (i === lines.length - 2) l.querySelector('button')?.focus({ preventScroll: true });
      }, rm ? 0 : 400 + i * 1100)));
      sfx('fanfare');
      timers.push(setTimeout(() => sfx('fanfare'), 3300));

      // Confetti of footballs and ducks. Runs ~5s then stops itself. Skipped for reduced motion.
      let raf = 0;
      let canvas = null;
      if (!rm) {
        canvas = el('canvas', { class: 'confetti', 'aria-hidden': 'true' });
        document.body.append(canvas);
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
        ctx.scale(dpr, dpr);
        const glyphs = ['🦆', '🏈', '⚖️', '🎧', '💰', '📜'];
        const bits = Array.from({ length: 70 }, () => ({
          x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6,
          vy: 1.5 + Math.random() * 3, vx: Math.random() * 2 - 1, r: Math.random() * 6, vr: Math.random() * 0.1 - 0.05,
          g: glyphs[Math.floor(Math.random() * glyphs.length)], s: 16 + Math.random() * 18,
        }));
        const t0 = performance.now();
        const loop = (t) => {
          ctx.clearRect(0, 0, innerWidth, innerHeight);
          for (const b of bits) {
            b.y += b.vy; b.x += b.vx; b.r += b.vr;
            ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.font = `${b.s}px serif`; ctx.fillText(b.g, 0, 0); ctx.restore();
          }
          if (t - t0 < 5500) raf = requestAnimationFrame(loop);
          else canvas.remove();
        };
        raf = requestAnimationFrame(loop);
      }
      return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); canvas?.remove(); };
    },
  });
}
