// Tests for the shared progress system and secret data. Runs in the browser: open /tests/
import { createProgress, memoryStorage, STORAGE_KEY } from '../assets/js/progress.js';
import { EGGS, ACHIEVEMENTS } from '../assets/js/secrets-data.js';
import { QUESTIONS } from '../assets/js/games/trivia.js';

export const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const eq = (a, b, msg = '') => { if (a !== b) throw new Error(`${msg} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const ok = (v, msg = 'expected truthy') => { if (!v) throw new Error(msg); };

const mk = (storage = memoryStorage(), opts = {}) => createProgress({ storage, eggs: EGGS, achievements: ACHIEVEMENTS, ...opts });

test('there are at least 20 secrets, with unique ids and complete copy', () => {
  ok(EGGS.length >= 20, `only ${EGGS.length} secrets`);
  eq(new Set(EGGS.map((e) => e.id)).size, EGGS.length, 'unique ids:');
  for (const e of EGGS) ok(e.name && e.hint && e.desc && e.icon, `incomplete secret ${e.id}`);
});

test('hint prerequisites point at real secrets and never at themselves', () => {
  const ids = new Set(EGGS.map((e) => e.id));
  for (const e of EGGS) for (const p of e.hintAfter || []) { ok(ids.has(p), `${e.id} → unknown ${p}`); ok(p !== e.id, `${e.id} depends on itself`); }
});

test('finding a secret counts once, persists, and emits an event', () => {
  const s = memoryStorage();
  const p = mk(s);
  const events = [];
  p.on((t) => events.push(t));
  eq(p.find('ducks'), true);
  eq(p.find('ducks'), false, 'second find');
  eq(p.foundCount(), 1);
  ok(events.includes('egg'));
  eq(mk(s).isFound('ducks'), true, 'survives reload:');
});

test('unknown secret ids throw (catches typos in triggers)', () => {
  let threw = false;
  try { mk().find('nope'); } catch { threw = true; }
  ok(threw);
});

test('sealed hints unlock after their prerequisite is found', () => {
  const p = mk();
  const h = p.hintFor('foundation');
  eq(h.locked, true);
  eq(h.needs[0].id, 'objection');
  p.find('objection');
  eq(p.hintFor('foundation').locked, false);
  ok(p.hintFor('foundation').text.length > 0);
  p.find('foundation');
  eq(p.hintFor('foundation').found, true);
});

test('achievements unlock from counts, wins and personal bests', () => {
  const p = mk();
  p.find('chambers');
  ok(p.hasAchievement('first'));
  ok(!p.hasAchievement('snap-win'));
  p.bump('snap.wins');
  ok(p.hasAchievement('snap-win'));
  p.setBest('snap', 300, { lowerIsBetter: true });
  ok(p.hasAchievement('snap-fast'));
  p.setBest('trivia', 12);
  ok(p.hasAchievement('trivia-perfect'));
  p.setBest('signing', 21.5);
  ok(p.hasAchievement('signing-max'));
  ['snap', 'trivia', 'signing'].forEach((g) => p.bump(`${g}.plays`));
  ok(p.hasAchievement('three-sport'));
});

test('every achievement is earnable by some sequence of actions', () => {
  const p = mk();
  EGGS.forEach((e) => p.find(e.id));
  ['snap', 'trivia', 'signing'].forEach((g) => { p.bump(`${g}.plays`); p.bump(`${g}.wins`); });
  p.setBest('snap', 250, { lowerIsBetter: true });
  p.setBest('trivia', 12);
  p.setBest('signing', 25);
  for (const a of ACHIEVEMENTS) ok(p.hasAchievement(a.id), `${a.id} never unlocked`);
});

test('personal bests respect direction', () => {
  const p = mk();
  eq(p.setBest('snap', 400, { lowerIsBetter: true }), true);
  eq(p.setBest('snap', 450, { lowerIsBetter: true }), false);
  eq(p.setBest('snap', 380, { lowerIsBetter: true }), true);
  eq(p.best('snap'), 380);
  eq(p.setBest('trivia', 8), true);
  eq(p.setBest('trivia', 7), false);
  eq(p.best('trivia'), 8);
});

test('finale fires exactly once at the threshold, tiers fire at 5/10/15', () => {
  const p = mk();
  let finales = 0;
  const tiers = [];
  p.on((t, d) => { if (t === 'finale') finales++; if (t === 'tier') tiers.push(d.tier); });
  EGGS.forEach((e) => p.find(e.id));
  eq(finales, 1);
  eq(tiers.join(','), '1,2,3');
  ok(p.finaleReached());
});

test('reset clears progress but keeps the sound setting', () => {
  const s = memoryStorage();
  const p = mk(s);
  p.setSetting('sound', true);
  p.find('ducks');
  p.setBest('trivia', 10);
  p.reset();
  eq(p.foundCount(), 0);
  eq(p.best('trivia'), undefined);
  eq(p.setting('sound'), true);
  const q = mk(s);
  eq(q.foundCount(), 0, 'after reload:');
  eq(q.setting('sound'), true, 'after reload:');
});

test('corrupt or throwing storage never breaks the site', () => {
  const bad = memoryStorage();
  bad.setItem(STORAGE_KEY, '{not json');
  const p = mk(bad);
  eq(p.foundCount(), 0);
  p.find('ducks');
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() {} };
  const q = mk(throwing);
  eq(q.find('ducks'), true);
  eq(q.isFound('ducks'), true, 'still works in memory:');
});

test('unknown keys in saved data are ignored for counts', () => {
  const s = memoryStorage();
  s.setItem(STORAGE_KEY, JSON.stringify({ found: { ghost: 1, ducks: 2 } }));
  eq(mk(s).foundCount(), 1);
});

test('trivia has enough of each category for a balanced 4/4/4 round', () => {
  for (const c of ['law', 'sports', 'both']) ok(QUESTIONS.filter((q) => q[1] === c).length >= 4, `not enough ${c}`);
  eq(new Set(QUESTIONS.map((q) => q[0])).size, QUESTIONS.length, 'unique terms:');
});
