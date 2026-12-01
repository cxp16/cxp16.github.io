// Shared game shell: overlay, HUD, title/pause/result screens, focus-loss pausing, cleanup.
// Each game module exports: meta { title, goal, keys, how } and create(ctx) → { start(), pause(), resume(), destroy() }.
import { el, openOverlay, onHidden, sfx } from '../ui.js';

const LOADERS = {
  snap: () => import('./snap.js'),
  trivia: () => import('./trivia.js'),
  signing: () => import('./signing.js'),
};

export async function openGame(app, name) {
  const mod = await LOADERS[name]();
  const { meta } = mod;
  openOverlay({
    title: meta.title,
    className: 'game',
    label: `${meta.title} mini game`,
    render(body) {
      const hudL = el('div', { class: 'g-hud-l' });
      const pauseBtn = el('button', { class: 'g-pause', type: 'button', text: '❚❚ Pause', hidden: true });
      const hud = el('div', { class: 'g-hud' }, hudL, pauseBtn);
      const stage = el('div', { class: `g-stage ${meta.stageClass || ''}` });
      body.append(hud, stage);

      let game = null;
      let state = 'title'; // title | playing | paused | over
      let screen = null;

      const showScreen = (...kids) => {
        screen?.remove();
        screen = el('div', { class: 'g-screen' }, ...kids);
        stage.append(screen);
        screen.querySelector('[data-primary]')?.focus({ preventScroll: true });
      };
      const hideScreen = () => { screen?.remove(); screen = null; };

      const pbLine = () => {
        const v = app.progress.best(name);
        return el('p', { class: 'g-pb', text: v == null ? 'No personal best yet.' : `Personal best: ${meta.formatBest(v)}` });
      };

      function title() {
        state = 'title';
        pauseBtn.hidden = true;
        hudL.replaceChildren(el('span', { text: meta.tagline }));
        showScreen(
          el('h3', { text: meta.title }),
          el('p', { class: 'g-goal', text: meta.goal }),
          el('p', { text: meta.how }),
          el('p', { class: 'g-keys', text: meta.keys }),
          pbLine(),
          el('div', { class: 'row' }, el('button', { class: 'btn btn-primary', type: 'button', 'data-primary': true, text: '▶ Play', onclick: start })));
      }

      function start() {
        hideScreen();
        game?.destroy();
        state = 'playing';
        pauseBtn.hidden = false;
        app.progress.bump(`${name}.plays`);
        game = mod.create({ stage, hud: hudL, sfx, end, app });
        game.start();
        stage.focus?.();
      }

      function pause() {
        if (state !== 'playing') return;
        state = 'paused';
        game?.pause();
        pauseBtn.textContent = '▶ Resume';
        showScreen(el('h3', { text: 'Timeout' }), el('p', { text: meta.pauseLine || 'Clock stopped. Nobody is billing you.' }),
          el('div', { class: 'row' }, el('button', { class: 'btn btn-primary', type: 'button', 'data-primary': true, text: '▶ Resume', onclick: resume }),
            el('button', { class: 'btn btn-ghost', type: 'button', text: '↺ Restart', onclick: start })));
      }
      function resume() {
        if (state !== 'paused') return;
        hideScreen();
        state = 'playing';
        pauseBtn.textContent = '❚❚ Pause';
        game?.resume();
      }
      pauseBtn.addEventListener('click', () => (state === 'paused' ? resume() : pause()));

      // result: { win, score, lines: [title, sub], bestValue, lowerIsBetter }
      function end(result) {
        state = 'over';
        pauseBtn.hidden = true;
        let isPB = false;
        if (result.win) app.progress.bump(`${name}.wins`);
        if (result.bestValue != null && (result.win || !meta.bestNeedsWin)) {
          isPB = app.progress.setBest(name, result.bestValue, { lowerIsBetter: !!meta.lowerIsBetter });
        }
        sfx(result.win ? 'fanfare' : 'bad');
        showScreen(
          el('h3', { class: result.win ? 'win' : 'lose', text: result.title }),
          el('p', { class: 'g-goal' }, result.score, isPB ? el('span', { class: 'g-new', text: 'NEW PB' }) : null),
          el('p', { text: result.sub }),
          pbLine(),
          el('div', { class: 'row' },
            el('button', { class: 'btn btn-primary', type: 'button', 'data-primary': true, text: '↺ Play again', onclick: start }),
            el('button', { class: 'btn btn-ghost', type: 'button', text: 'Rules', onclick: title })),
          el('p', { class: 'g-keys', text: 'Enter = play again · Esc = exit' }));
      }

      const offHidden = onHidden(pause);
      const onKey = (e) => {
        if ((e.key === 'p' || e.key === 'P') && (state === 'playing' || state === 'paused')) { e.preventDefault(); state === 'playing' ? pause() : resume(); }
        game?.onKey?.(e, state);
      };
      window.addEventListener('keydown', onKey);
      title();

      return () => {
        offHidden();
        window.removeEventListener('keydown', onKey);
        game?.destroy();
        game = null;
      };
    },
  });
}
