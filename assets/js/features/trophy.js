// The secret collection panel ("trophy case").
import { el, openOverlay, toast } from '../ui.js';

const fmtBest = {
  snap: (v) => `${Math.round(v)} ms average`,
  trivia: (v) => `${v} / 12`,
  signing: (v) => `$${v.toFixed(1)}M commission`,
};
const GAME_NAMES = { snap: 'Snap Count', trivia: 'Law or Sports?', signing: 'Signing Day' };

export function open(app) {
  const p = app.progress;
  let tab = 'secrets';
  openOverlay({
    title: '🏆 Trophy Case',
    className: 'wide',
    label: 'Trophy case: secrets, achievements and personal bests',
    render(body, close) {
      const draw = () => {
        body.replaceChildren();
        const n = p.foundCount();
        const total = p.eggs.length;
        body.append(el('div', { class: 'tc-progress' },
          el('div', { class: 'tc-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': n, 'aria-label': 'Secrets found' }, el('i', { style: `width:${(n / total) * 100}%` })),
          el('span', { class: 'tc-count', text: `${n} / ${total} secrets` })));
        if (n < p.finaleAt) body.append(el('p', { class: 'tc-note', style: 'margin:-8px 0 14px', text: `Find ${p.finaleAt} to be inducted into the Hall of Fame. ${p.finaleAt - n} to go.` }));

        const tabs = el('div', { class: 'tc-tabs', role: 'tablist' });
        for (const [id, label] of [['secrets', 'Secrets'], ['achievements', 'Achievements'], ['bests', 'Personal bests'], ['settings', 'Settings']]) {
          tabs.append(el('button', { class: 'tc-tab', role: 'tab', type: 'button', 'aria-selected': String(tab === id), text: label, onclick: () => { tab = id; draw(); body.querySelector('[aria-selected="true"]')?.focus(); } }));
        }
        body.append(tabs);
        const pane = el('div', { role: 'tabpanel' });
        body.append(pane);

        if (tab === 'secrets') {
          const grid = el('div', { class: 'tc-grid' });
          for (const egg of p.eggs) {
            const h = p.hintFor(egg.id);
            if (h.found) {
              grid.append(el('div', { class: 'tc-item found' }, el('span', { class: 'tc-ico', 'aria-hidden': 'true', text: egg.icon }),
                el('div', {}, el('h4', { text: egg.name }), el('p', { text: egg.desc }), el('time', { text: `Found ${new Date(p.foundAt(egg.id)).toLocaleString()}` }))));
            } else if (h.locked) {
              grid.append(el('div', { class: 'tc-item' }, el('span', { class: 'tc-ico', 'aria-hidden': 'true', text: '🔒' }),
                el('div', {}, el('h4', { text: '???' }), el('p', { class: 'sealed', text: `SEALED EXHIBIT. Unseals when you find “${h.needs.map((x) => x.name).join('” and “')}”.` }))));
            } else {
              grid.append(el('div', { class: 'tc-item' }, el('span', { class: 'tc-ico', 'aria-hidden': 'true', text: '❔' }),
                el('div', {}, el('h4', { text: '???' }), el('p', { text: h.text }))));
            }
          }
          pane.append(grid);
        }

        if (tab === 'achievements') {
          const grid = el('div', { class: 'tc-grid' });
          for (const a of p.achievements) {
            const got = p.hasAchievement(a.id);
            grid.append(el('div', { class: `tc-item ${got ? 'found' : ''}` }, el('span', { class: 'tc-ico', 'aria-hidden': 'true', text: a.icon }),
              el('div', {}, el('h4', { text: got ? a.name : `${a.name} (locked)` }), el('p', { text: a.desc }))));
          }
          pane.append(grid);
        }

        if (tab === 'bests') {
          const grid = el('div', { class: 'tc-grid' });
          for (const g of ['snap', 'trivia', 'signing']) {
            const v = p.best(g);
            grid.append(el('div', { class: `tc-item ${v != null ? 'found' : ''}` },
              el('span', { class: 'tc-ico', 'aria-hidden': 'true', text: { snap: '🏈', trivia: '⚖️', signing: '💼' }[g] }),
              el('div', {}, el('h4', { text: GAME_NAMES[g] }),
                el('p', { text: v == null ? 'No personal best yet.' : `Best: ${fmtBest[g](v)}` }),
                el('p', { text: `Played ${p.counter(`${g}.plays`)}× · Won ${p.counter(`${g}.wins`)}×` }))));
          }
          pane.append(grid);
          if (p.isFound('discovery')) {
            const row = el('div', { class: 'tc-actions' });
            for (const g of ['snap', 'trivia', 'signing']) row.append(el('button', { class: 'btn btn-ghost', type: 'button', text: `Play ${GAME_NAMES[g]}`, onclick: () => { close(); app.openGame(g); } }));
            pane.append(row);
          } else {
            pane.append(el('p', { class: 'tc-note', text: 'The arcade is in a vault. The vault is in discovery. Discovery is a numbers game.' }));
          }
        }

        if (tab === 'settings') {
          const row = el('div', { class: 'tc-actions', style: 'border:0;padding-top:0;margin-top:0' });
          const sound = !!p.setting('sound');
          row.append(el('button', { class: 'switch', type: 'button', 'aria-pressed': String(sound), text: sound ? '🔊 Sound on' : '🔇 Sound off', onclick: () => { p.setSetting('sound', !sound); draw(); } }));
          if (p.finaleReached()) {
            const u = !!p.setting('unhinged');
            row.append(el('button', { class: 'switch', type: 'button', 'aria-pressed': String(u), text: u ? '🦆 Unhinged Mode: ON' : '🦆 Unhinged Mode: off', onclick: () => { p.setSetting('unhinged', !u); draw(); } }));
            row.append(el('button', { class: 'btn btn-ghost', type: 'button', text: '🎖️ Replay the induction', onclick: () => { close(); app.openFinale(); } }));
          }
          pane.append(row);
          let armed = false;
          const reset = el('button', { class: 'btn btn-danger', type: 'button', text: 'Reset all progress' });
          reset.addEventListener('click', () => {
            if (!armed) {
              armed = true;
              reset.textContent = 'Are you sure? Click again to destroy the evidence.';
              setTimeout(() => { armed = false; if (reset.isConnected) reset.textContent = 'Reset all progress'; }, 4000);
              return;
            }
            toast('Progress reset.', 'All evidence destroyed. Spoliation, but legal this time.', { icon: '🧹' });
            close();
            setTimeout(() => p.reset(), 400);
          });
          pane.append(el('div', { class: 'tc-actions' }, reset));
          pane.append(el('p', { class: 'tc-note', text: 'Reset clears secrets, achievements and personal bests on this device. Your sound setting stays.' }));
        }
        if (!body.closest('.ov-panel').contains(document.activeElement)) body.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
      };
      draw();
      const off = p.on((type) => { if (type !== 'reset') draw(); });
      return () => off();
    },
  });
}
