// The Terms of Service nobody reads, with an I Agree button that would rather not.
import { el, openOverlay, sfx, isTouch } from '../ui.js';

const CLAUSES = [
  ['§1. Acceptance', 'By scrolling this website you agree that the Oregon Ducks are, at minimum, "pretty good," and at maximum, a lifestyle.'],
  ['§2. No Legal Advice', 'Nothing here is legal advice. If you are making legal decisions based on an Easter egg, the duck is not your lawyer. The duck is not anyone\'s lawyer. The duck failed the bar. Twice.'],
  ['§3. No Attorney–Client Relationship', 'Clicking things does not create an attorney–client relationship. Rage-clicking creates a hostile-witness relationship.'],
  ['§4. Music', 'Visitor agrees to stream at least one (1) CXP track. MONSTA is recommended. Skipping the intro is a material breach.'],
  ['§5. Billable Hours', 'All time spent here may be billed in six-minute increments, payable in high fives.'],
  ['§6. The Letter H', 'The middle initial is privileged and confidential. Do not ask the H questions. The H has been instructed not to answer.'],
  ['§7. Severability', 'If any part of these Terms is found unenforceable (all of it), the rest remains in full force and effect (none of it).'],
  ['§8. Governing Law', 'These Terms are governed by the laws of the State of Vibes and the unwritten rules of pickup basketball. Call your own fouls.'],
];
const LINES = ['I Agree', 'Wait, really?', 'Have you consulted counsel?', 'Counsel advises against', 'Ugh. FINE.'];

export function open(app) {
  openOverlay({
    title: 'Terms of Service (the real ones)',
    label: 'Terms of Service',
    render(body, close) {
      const scroll = el('div', { class: 'tos-scroll', tabindex: '0', 'aria-label': 'Terms text' });
      for (const [h, t] of CLAUSES) scroll.append(el('h4', { text: h }), el('p', { text: t }));
      const agree = el('button', { class: 'btn btn-primary tos-agree', type: 'button', text: LINES[0] });
      const arena = el('div', { class: 'tos-arena' }, agree);
      const msg = el('p', { class: 'tos-msg', role: 'status' });
      body.append(scroll, arena, msg);

      let tries = 0;
      const done = () => tries >= LINES.length - 1;
      function jump() {
        const a = arena.getBoundingClientRect();
        const b = agree.getBoundingClientRect();
        const maxX = Math.max(0, a.width - b.width - 16);
        const maxY = Math.max(0, a.height - b.height - 16);
        agree.style.left = `${8 + Math.random() * maxX}px`;
        agree.style.top = `${8 + Math.random() * maxY}px`;
        agree.style.transform = `rotate(${Math.random() * 16 - 8}deg)`;
      }
      // Desktop: it dodges the cursor (but only a few times, it gets tired).
      let dodges = 0;
      agree.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || done() || dodges >= 3) return;
        dodges++;
        jump();
      });
      agree.addEventListener('click', () => {
        if (!done()) {
          tries++;
          agree.textContent = LINES[tries];
          sfx('bad');
          if (!done()) jump();
          else { agree.style.left = '50%'; agree.style.top = '50%'; agree.style.transform = 'translate(-50%, -50%)'; }
          msg.textContent = done() ? 'The button has given up. Click it. You earned this.' : `Attempt ${tries} of ${isTouch() ? 'a few' : 'several'}. The button has trust issues.`;
          return;
        }
        sfx('fanfare');
        app.progress.find('tos');
        msg.textContent = 'Agreed. You are now legally a Duck. Welcome. Waddle with pride.';
        agree.disabled = true;
        agree.textContent = '✔ Agreed';
        setTimeout(close, 1400);
      });
    },
  });
}
