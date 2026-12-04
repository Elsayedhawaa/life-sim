/* v646 - THE WORD "ABOUT" PROMISES A ROUNDED FIGURE.
   The People card read "Holds about 3,418,577 EGP in savings of their own":
   seven significant figures under the word "about", which is a precision the
   word denies. Every "about" money sentence now goes through one helper that
   rounds to three significant figures - 367,250 reads 367,000, 3,418,577 reads
   3.42M - and this reads the rendered People card, not the helper's arithmetic
   alone. */
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const money = await import('../src/data/countries.js');
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');

/* 1. One helper, three significant figures. */
assert.equal(typeof money.aboutMoney, 'function', 'there is one rounding helper for "about" figures');
{
  const cases = [
    [3418577, '3.42M EGP'],
    [367250, '367,000 EGP'],
    [50000, '50,000 EGP'],
    [12345, '12,300 EGP'],
    [1234567, '1.23M EGP'],
    [12345678, '12.3M EGP'],
    [999999, '1M EGP'],
    [0, '0 EGP'],
    [-367250, '\u2212367,000 EGP']
  ];
  for (const [n, want] of cases) assert.equal(money.aboutMoney(n, 'egy'), want, `${n} reads ${want}`);
}

/* 2. The rendered People card, three people at three sizes. */
const S = ensureExtendedState(createNewLifeState({ seed: 77, country: 'egy', birthYear: 1960 }));
S.player.age = 40; S.year = 2000;
const wife = createPerson(S, { firstName: 'Samar', familyName: S.player.familyName, gender: 'f', role: 'spouse', age: 36 });
wife.alive = true; wife.career.savingsLocal = 3418577;
S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
const bro = createPerson(S, { firstName: 'Hany', familyName: S.player.familyName, gender: 'm', role: 'sibling', age: 38 });
bro.alive = true; bro.career.savingsLocal = 367250;
S.people[bro.id] = bro; S.relations.siblingIds.push(bro.id);
const mom = Object.values(S.people).find(p => p.role === 'mother');
if (mom) mom.career.savingsLocal = 50000;

const html = String(renderPeopleTabHtml(S, {}));
assert.ok(html.includes('Holds about <strong>3.42M EGP</strong> in savings of their own.'), 'her card rounds the figure it calls about');
assert.ok(html.includes('Holds about <strong>367,000 EGP</strong> in savings of their own.'), 'his card rounds the figure it calls about');
assert.ok(!/Holds about <strong>3,418,577/.test(html), 'the exact seven-figure number is gone from the card');
if (mom) assert.ok(html.includes('Holds about <strong>50,000 EGP</strong>'), 'a five-figure number keeps its three significant figures');

/* 3. Nothing on the card that says "about" prints more than three significant figures. */
{
  const sigFigs = (txt) => {
    const num = String(txt).replace(/[^\d.]/g, '');
    const [int, frac = ''] = num.split('.');
    const whole = int.replace(/^0+/, '');
    const kept = frac.replace(/0+$/, '');
    if (kept) return (whole + kept).replace(/^0+/, '').length;
    return Math.max(1, whole.replace(/0+$/, '').length);
  };
  const figures = [...html.matchAll(/about\s+<strong>([^<]+)<\/strong>/g)].map(m => m[1]);
  assert.ok(figures.length >= 2, `the card states its "about" figures (found ${figures.length})`);
  for (const f of figures) assert.ok(sigFigs(f) <= 3, `"about ${f}" carries at most three significant figures`);
}

console.log('ok v646 about money');
