// v672b: the launch card's hero is "To open" with the cost, not the month a second time. With no district picked it is neutral:
// no tone, no money word (the district cards below carry their own months). Once a district is picked, tone and word follow that
// district's month, the one the table's bottom line prints. The month's figure prints once outside the way rows.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js'); const bs = await import('../src/ui/businessScreens.js');
const S = sc.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990, familyTier: 'wealthy', gender: 'm' });
sc.ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000;
const heroOf = h => (h.match(/<div class="bd-hero[^"]*">[\s\S]*?<\/em>\s*<\/div>/) || [''])[0];
const tones = new Set();
for (const t of ['cafe', 'gym', 'salon']) {
  const row = be.findVentureRow(S, t);
  const none = renderOf(row, {});
  function renderOf(r, ui) { return bs.renderLaunchScreen(S, r, ui); }
  const h0 = heroOf(none);
  assert.ok(/<span>To open<\/span><strong>[\d,]+ EGP<\/strong>/.test(h0), t + ': hero is the cost to open: ' + h0);
  assert.ok(/is-good|is-bad/.test(h0), t + ': no district picked prices the default district, tone follows it: ' + h0);
  assert.ok(/Loses money|Makes money/.test(h0) && !/A month/.test(h0), t + ': default district money word, no A month');
  for (const d of ['Nasr City', 'Mohandessin', 'Heliopolis', 'Maadi']) {
    const h = renderOf(row, { ['bizLaunchDistrict_' + t]: d });
    const hero = heroOf(h);
    assert.ok(/<span>To open<\/span><strong>[\d,]+ EGP<\/strong>/.test(hero), `${t}/${d}: hero is the cost to open`);
    assert.ok(!/A month/.test(hero), `${t}/${d}: the hero does not say "A month"`);
    const text = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const month = [...text.matchAll(/First month ([+\u2212-])([\d,]+) EGP/g)];
    assert.equal(month.length, 1, `${t}/${d}: the month prints once in the table`);
    const neg = month[0][1] !== '+';
    const tone = (hero.match(/is-(good|bad)/) || [])[1];
    assert.equal(tone, neg ? 'bad' : 'good', `${t}/${d}: tone follows this district's month (${month[0][1]}${month[0][2]})`);
    assert.ok(hero.includes(neg ? 'Loses money' : 'Makes money'), `${t}/${d}: the word agrees with the table`);
    assert.ok(hero.includes(d), `${t}/${d}: the picked district is named`);
    /* v799 moved this pin, it did not fix a fault: each way row now names what its own press takes, so "to open" appears
       once per row by design. What this test guards is the hero, so it reads the hero and everything above the way rows. */
    assert.ok(!/EGP to open/.test(hero.replace(/<[^>]+>/g, ' ')), `${t}/${d}: the hero carries the cost once, not a row price`);
    assert.ok(!/[\d,]+ EGP to open/.test(text.split('How you run it')[0]), `${t}/${d}: "to open" is not said above the way rows`);
    tones.add(tone);
  }
}
assert.equal(tones.size, 2, 'both tones were exercised: ' + [...tones]);
console.log('v672b hero says cost to open, tone follows the default district until one is picked - OK');
