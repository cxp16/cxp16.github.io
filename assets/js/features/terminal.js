// The back-entrance terminal.
import { el, openOverlay, sfx } from '../ui.js';

const FILES = {
  'about.txt': `NAME        Conrad H. Krueger
OCCUPATION  Attorney. Sports agent. Producer (CXP).
SCHOOL      University of Oregon. Go Ducks.
STATUS      Currently reading the fine print on your vibe.`,
  'contract.txt': `STANDARD REPRESENTATION AGREEMENT (v0.0.1-beta-final-FINAL2)

1. Agent shall negotiate on Athlete's behalf with the intensity of a man
   whose fantasy team is one point out of the playoffs.
2. Athlete shall not post "new agent who dis" on social media. Tacky.
3. Agent's commission shall be paid in money. Not exposure. Not NFTs.
   Not "a shoutout on the next mixtape." (Okay, maybe the shoutout.)
4. Any dispute shall be settled in court. Basketball court. First to 11.

SIGN HERE: ______________   (type \`hire\` to actually sign)`,
  'tracks.txt': `CXP — top tracks per the Spotify embed on this very page:
  ▸ MONSTA      (type its name on the main page. it bites.)
  ▸ JJJ Chroma
  ▸ blitzk
Go listen. Seriously. The man made beats AND passed the bar.`,
};
const HIDDEN = {
  '.secrets': null, // generated
};

const PROMPT = 'guest@chk:~$';

export function open(app) {
  const p = app.progress;
  p.find('terminal');
  const history = [];
  let hIdx = 0;

  openOverlay({
    title: 'chk — back entrance',
    className: 'term',
    label: 'Terminal',
    render(body, close) {
      const out = el('div', { class: 'term-out', role: 'log', 'aria-live': 'polite' });
      const input = el('input', { id: 'term-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', autofocus: true, 'aria-label': 'Terminal command', enterkeyhint: 'send' });
      const line = el('div', { class: 'term-line' }, el('label', { for: 'term-in', text: PROMPT }), input);
      const chips = el('div', { class: 'term-chips', 'aria-label': 'Suggested commands' });
      for (const c of ['help', 'ls -a', 'cat contract.txt', 'whoami', 'play snap', 'exit']) {
        chips.append(el('button', { type: 'button', text: c, onclick: () => { run(c); input.focus(); } }));
      }
      body.append(out, line, chips);

      const print = (text, cls = '') => { out.append(el('div', { class: cls, text })); out.scrollTop = out.scrollHeight; };
      const timers = [];
      const later = (ms, fn) => timers.push(setTimeout(fn, ms));

      print('CHK OS v6.9 — unauthorized access is extremely authorized.', 'y');
      print('Type `help` for commands. Esc or `exit` to leave.', 'm');

      const commands = {
        help: () => print(
`help              this
ls [-a]           list files (some are shy)
cat <file>        read a file
whoami            existential crisis
eggs              secret progress
play <game>       snap | trivia | signing
hire              sign Conrad (legally dubious)
objection         you know what this does
quack             summon the mascot
chk.help()        for people without a console
clear / exit      what they say on the tin
…and some commands that are definitely crimes.`),
        ls: (args) => {
          const files = Object.keys(FILES);
          if (args.includes('-a') || args.includes('-la') || args.includes('-al')) files.unshift('.', '..', '.secrets');
          print(files.join('    '));
        },
        cat: (args) => {
          const f = args[0];
          if (!f) return print('cat: what file, counselor?', 'r');
          if (f === '.secrets') return catSecrets();
          if (FILES[f]) return print(FILES[f]);
          if (f in HIDDEN) return catSecrets();
          print(`cat: ${f}: No such file. Objection: assumes facts not in evidence.`, 'r');
        },
        whoami: () => print(p.foundCount() >= 10 ? 'A person with way too much free time. Respectfully.' : 'guest. Unrepresented. Have you considered getting an agent?'),
        eggs: () => print(`${p.foundCount()} / ${p.eggs.length} secrets found. ${p.foundCount() >= p.finaleAt ? 'Hall of Famer.' : `${p.finaleAt - p.foundCount()} to the Hall of Fame.`}`, 'y'),
        play: (args) => {
          const g = { snap: 'snap', trivia: 'trivia', signing: 'signing', sign: 'signing' }[args[0]];
          if (!g) return print('usage: play snap | trivia | signing', 'r');
          print(`launching ${g}…`, 'p');
          later(250, () => { close(); app.openGame(g); });
        },
        hire: () => { print('Preparing the paperwork…', 'p'); later(250, () => { close(); app.openSignature(); }); },
        objection: () => { close(); app.fx.objection(); },
        quack: () => { close(); app.fx.duck(); },
        'chk.help()': () => { p.find('console'); print('¯\\_(ツ)_/¯ welcome to discovery. (Real devs: open your browser console and type chk.help().)', 'y'); },
        sudo: (args) => {
          sfx('gavel');
          p.find('sudo');
          print(`[sudo] password for guest: ********`, 'm');
          print(`guest is not in the sudoers file. This incident will be reported.`, 'r');
          print(`…to the judge. You are in CONTEMPT OF COURT for trying to "${args.join(' ') || 'be the judge'}".\nSentence: you have to listen to MONSTA twice.`, 'y');
        },
        rm: (args) => {
          const a = args.join(' ');
          if (!/-\w*r\w*f|-\w*f\w*r/.test(a)) return print('rm: missing the spirit. Try harder (recursively, forcefully).', 'r');
          const files = ['/evidence/receipts.pdf', '/evidence/smoking_gun.jpg', '/site/hero.css', '/site/about.html', '/site/the_duck.svg', '/site/everything'];
          files.forEach((f, i) => later(120 * i, () => { print(`removing ${f}`, 'r'); sfx('bad'); }));
          later(120 * files.length + 200, () => {
            print('…', 'm');
            close();
            app.fx.spoliation();
          });
        },
        date: () => print(`${new Date().toDateString()}. It's game day somewhere.`),
        reset: (args) => {
          if (args[0] !== '--confirm') return print('This wipes ALL your progress on this device. Type `reset --confirm` if you mean it.', 'r');
          print('Destroying evidence…', 'r');
          later(400, () => { close(); p.reset(); });
        },
        clear: () => out.replaceChildren(),
        exit: () => close(),
        cd: () => print('cd: you can\'t leave. (You can: Esc.)', 'm'),
        ping: () => print('pong. (The duck also says pong.)'),
        vim: () => print('You are now trapped in vim. Just kidding, this is a website. Esc works.', 'm'),
        hello: () => print('Hello. This conversation is privileged.'),
      };
      commands.hi = commands.hello;
      commands.quit = commands.exit;

      function catSecrets() {
        const unseen = p.eggs.filter((e) => { const h = p.hintFor(e.id); return !h.found && !h.locked; });
        if (!unseen.length) return print('.secrets is empty. You found everything there is to find (that\'s unsealed). Absolute menace.', 'y');
        print('-- .secrets (leaked from chambers) --', 'y');
        unseen.sort(() => Math.random() - 0.5).slice(0, 3).forEach((e) => print(`• ${e.hint}`));
      }

      function run(raw) {
        const cmd = raw.trim();
        if (!cmd) return;
        history.push(cmd);
        hIdx = history.length;
        print(`${PROMPT} ${cmd}`, 'p');
        if (cmd.startsWith('chk.help')) return commands['chk.help()']();
        const [name, ...args] = cmd.split(/\s+/);
        const fn = commands[name.toLowerCase()];
        if (fn) fn(args);
        else print(`${name}: command not found. Did you mean \`objection\`? You usually do.`, 'r');
      }

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { run(input.value); input.value = ''; }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hIdx > 0) input.value = history[--hIdx]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (hIdx < history.length - 1) input.value = history[++hIdx]; else { hIdx = history.length; input.value = ''; } }
      });
      return () => timers.forEach(clearTimeout);
    },
  });
}
