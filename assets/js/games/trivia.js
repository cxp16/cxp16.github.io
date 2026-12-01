// LAW OR SPORTS?: categorization trivia. Is the term from the courtroom, the field, or both?
import { el } from '../ui.js';

export const meta = {
  title: 'Law or Sports?',
  tagline: 'Trivia · 12 terms',
  goal: 'Is each term from LAW, SPORTS, or BOTH? Get 9 of 12 to pass the bar (this bar).',
  how: 'You get 8 seconds per term. Conrad lives where these two worlds overlap, so "BOTH" comes up more than you\'d think.',
  keys: '1 / L = Law · 2 / S = Sports · 3 / B = Both · P to pause · Esc to exit',
  pauseLine: 'Court is in recess. The jury went to get nachos.',
  formatBest: (v) => `${v} / 12`,
};

const L = 'law', S = 'sports', B = 'both';
export const QUESTIONS = [
  ['Holding', B, 'A 10-yard penalty in football, and the core legal principle a court decides in a case.'],
  ['Appeal', B, 'You appeal a ruling to a higher court. Players appeal to the umpire in baseball and cricket.'],
  ['Bench', B, 'Judges sit on the bench. Backups sit on the bench. Nobody wants to be sent to either.'],
  ['Draft', B, 'Lawyers draft contracts. Teams draft players. Conrad would like to do both, ideally at once.'],
  ['Penalty', B, 'Criminal penalties and penalty kicks. Both ruin someone\'s day.'],
  ['Interference', B, 'Pass interference on the field; "tortious interference" with a contract in court.'],
  ['Strike', B, 'Strike it from the record. Strike three. Same energy.'],
  ['Motion', B, 'File a motion in court. Put a receiver in motion before the snap.'],
  ['Court', B, 'Courtroom or basketball court. The dress codes differ slightly.'],
  ['Cross', B, 'Cross-examination in court; a cross into the box in soccer.'],
  ['Brief', L, 'A written legal argument. Famously, not brief.'],
  ['Tort', L, 'A civil wrong that causes harm. Not a pastry. That\'s a torte.'],
  ['Voir dire', L, 'Jury selection: questioning potential jurors. French for "lawyers asking you about your podcast habits."'],
  ['Deposition', L, 'Sworn out-of-court testimony. Snacks are usually bad.'],
  ['Discovery', L, 'Pretrial exchange of evidence. Also how you found half the secrets on this site.'],
  ['Habeas corpus', L, 'A court order to bring a detained person before a judge. Latin for "you have the body."'],
  ['Hearsay', L, 'An out-of-court statement offered to prove its own truth. Usually inadmissible. Like group chat screenshots.'],
  ['Plea', L, 'A defendant\'s formal answer to a charge: guilty, not guilty, or no contest.'],
  ['Sustained', L, 'What the judge says when your objection wins. Music to Conrad\'s ears.'],
  ['Double jeopardy', L, 'You can\'t be tried twice for the same offense. (Also a game show round, but we\'re not doing that.)'],
  ['Subpoena', L, 'A court order to show up or hand something over. Ignoring one is a bad idea.'],
  ['Hail Mary', S, 'A long, desperate pass at the end of a half. Also every law student\'s exam strategy.'],
  ['Pick six', S, 'An interception returned for a touchdown. Pain, but make it six points.'],
  ['Blitz', S, 'Sending extra rushers at the quarterback. Not to be confused with CXP\'s track "blitzk."'],
  ['Free agent', S, 'A player whose contract expired and can sign anywhere. An agent\'s favorite phrase.'],
  ['Clipping', S, 'An illegal block from behind in football. 15 yards.'],
  ['Offside', S, 'Being in an illegal position when play starts (or when the ball is played, in soccer).'],
  ['Fumble', S, 'Losing the ball. Also how some people describe their 1L year.'],
  ['Huddle', S, 'The team gathers to call a play. Lawyers call this "a meeting that could have been an email."'],
  ['Safety', S, 'Two points for tackling a ball carrier in their own end zone. Also a position. Football is confusing.'],
  ['Audible', S, 'The QB changes the play at the line of scrimmage. Peyton Manning made "Omaha!" famous.'],
  ['Hat trick', S, 'Three goals by one player in a game. Fans throw hats. In hockey, anyway.'],
];

const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ROUND = 12, PASS = 9, TIME = 8000;
const LABEL = { law: '⚖️ Law', sports: '🏈 Sports', both: '🤝 Both' };

export function create({ stage, hud, sfx, end }) {
  // Balanced deck: 4 law, 4 sports, 4 both, shuffled.
  const pick = (c) => shuffle(QUESTIONS.filter((q) => q[1] === c)).slice(0, 4);
  const deck = shuffle([...pick(L), ...pick(S), ...pick(B)]);
  let i = 0, score = 0, streak = 0;
  let answered = false;
  let deadline = 0, remaining = TIME, raf = 0, nextT = 0;

  const q = el('p', { class: 'tv-q', text: 'Is it…' });
  const term = el('div', { class: 'tv-term', 'aria-live': 'polite' });
  const bar = el('i');
  const timer = el('div', { class: 'tv-timer', 'aria-hidden': 'true' }, bar);
  const btns = {
    law: el('button', { type: 'button', 'data-a': L }, el('span', { text: '⚖️' }), 'LAW', el('kbd', { text: '1 / L' })),
    sports: el('button', { type: 'button', 'data-a': S }, el('span', { text: '🏈' }), 'SPORTS', el('kbd', { text: '2 / S' })),
    both: el('button', { type: 'button', 'data-a': B }, el('span', { text: '🤝' }), 'BOTH', el('kbd', { text: '3 / B' })),
  };
  const answers = el('div', { class: 'tv-answers' }, btns.law, btns.sports, btns.both);
  const explain = el('div', { class: 'tv-explain', role: 'status' });
  const next = el('button', { class: 'btn btn-ghost tv-next', type: 'button', text: 'Next →', hidden: true });
  stage.append(q, term, timer, answers, explain, next);
  Object.values(btns).forEach((b) => b.addEventListener('click', () => answer(b.dataset.a)));
  next.addEventListener('click', () => advance());

  const renderHud = () => hud.replaceChildren(
    el('span', {}, 'Term ', el('b', { text: `${Math.min(i + 1, ROUND)}/${ROUND}` })),
    el('span', {}, 'Score ', el('b', { text: `${score}` })),
    el('span', {}, 'Streak ', el('b', { text: streak >= 3 ? `🔥${streak}` : `${streak}` })));

  function ask() {
    answered = false;
    renderHud();
    const [t] = deck[i];
    term.textContent = t;
    explain.replaceChildren();
    next.hidden = true;
    Object.values(btns).forEach((b) => { b.disabled = false; b.classList.remove('right', 'wrong'); });
    remaining = TIME;
    deadline = performance.now() + remaining;
    tick();
  }

  function tick() {
    cancelAnimationFrame(raf);
    const loop = () => {
      const left = deadline - performance.now();
      bar.style.transform = `scaleX(${Math.max(0, left / TIME)})`;
      bar.style.background = left < 2500 ? 'var(--red)' : 'var(--yellow)';
      if (left <= 0) { answer(null); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function answer(a) {
    if (answered) return;
    answered = true;
    cancelAnimationFrame(raf);
    const [, correct, why] = deck[i];
    const ok = a === correct;
    if (ok) { score++; streak++; sfx('good'); } else { streak = 0; sfx('bad'); }
    Object.values(btns).forEach((b) => { b.disabled = true; if (b.dataset.a === correct) b.classList.add('right'); else if (b.dataset.a === a) b.classList.add('wrong'); });
    const head = a == null ? el('b', { class: 'no', text: 'Time! ' }) : ok ? el('b', { class: 'ok', text: streak >= 3 ? `Correct! ${streak} in a row. ` : 'Correct! ' }) : el('b', { class: 'no', text: `Nope, it's ${LABEL[correct]}. ` });
    explain.replaceChildren(head, why);
    renderHud();
    next.hidden = false;
    next.textContent = i + 1 >= ROUND ? 'See verdict →' : 'Next →';
    next.focus({ preventScroll: true });
    nextT = setTimeout(advance, ok ? 2200 : 3600);
  }

  function advance() {
    clearTimeout(nextT);
    if (!answered) return;
    i++;
    if (i >= ROUND) return finish();
    ask();
  }

  function finish() {
    cancelAnimationFrame(raf);
    const win = score >= PASS;
    const verdicts = [
      [12, 'Summa Cum Ducky', 'Perfect. You know the courtroom AND the end zone. Conrad would hire you, then ask you to be his agent.'],
      [10, 'Bar Passed', 'Excellent. You\'d make a fine sports lawyer. Or at least a dangerous trivia night teammate.'],
      [9, 'Passed (Barely)', 'You squeaked by. Like a field goal that dinks off the upright and goes in. Counts the same.'],
      [6, 'Mistrial', 'Not quite. The jury is confused. So are you. Run it back.'],
      [0, 'Held in Contempt', 'Rough. You thought a tort was a dessert, didn\'t you. Didn\'t you.'],
    ];
    const [, title, sub] = verdicts.find(([n]) => score >= n);
    end({ win, title, score: `${score} / ${ROUND} correct`, sub, bestValue: score });
  }

  return {
    start() { ask(); },
    pause() { if (!answered) { remaining = deadline - performance.now(); cancelAnimationFrame(raf); } clearTimeout(nextT); },
    resume() { if (!answered) { deadline = performance.now() + remaining; tick(); } else nextT = setTimeout(advance, 1500); },
    onKey(e, state) {
      if (state !== 'playing') return;
      const k = e.key.toLowerCase();
      const map = { 1: L, l: L, 2: S, s: S, 3: B, b: B };
      if (!answered && map[k]) { e.preventDefault(); answer(map[k]); }
      else if (answered && (k === 'enter' || k === ' ' || k === 'arrowright')) { e.preventDefault(); advance(); }
    },
    destroy() { cancelAnimationFrame(raf); clearTimeout(nextT); stage.replaceChildren(); },
  };
}
