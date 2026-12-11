import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { COUNTRY_IDS, formatMoney } from '../src/data/countries.js';
import { professionalAssociationQuote, registerProfessionalSyndicate } from '../src/systems/completeLifeSystems.js';
import { buildHealthcareGraduateScene } from '../src/systems/careerEducationEngine.js';
import { renderEducationTabHtml } from '../src/ui/views.js';

/* The join card priced the fee by plain FX conversion of 185 USD while the
   charge scaled that 185 by cost of living and era, so in 2026 the card and
   the charge disagreed in 17 of the 18 countries (Egypt quoted 10,329 EGP and
   charged 990; the UAE quoted 679 and charged 720, so the button was live for
   a fee the player could not pay). One pricer now feeds the card, the
   disabled gate, the refusal, the charge, the ledger, the journal and the
   record, and the fee is labelled modelled because no country's published
   membership fee is on the record. */

assert.equal(COUNTRY_IDS.length, 18, 'the class is the existing 18 countries');

function state(country, year, cash) {
  const S = createNewLifeState({ country, seed: 11, birthYear: year - 40, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 5; S.player.age = 40;
  S.money.cash = cash;
  S.education.degrees = ['business'];
  S.journal = []; S.ledger = [];
  return S;
}

function joinButton(html) {
  const m = html.match(/<button[^>]*data-action="register-syndicate"[^>]*>[\s\S]*?<\/button>/);
  assert.ok(m, 'the join button renders');
  return m[0];
}

let checked = 0;
for (const country of COUNTRY_IDS) {
  for (const year of [1970, 2010, 2026]) {
    const probe = state(country, year, 0);
    const quote = professionalAssociationQuote(probe);
    assert.equal(quote.modelled, true, `${country} ${year}: the fee is marked modelled at the pricer`);
    assert.ok(quote.fee > 0, `${country} ${year}: fee is positive`);
    const money = formatMoney(quote.fee, country);

    /* Exactly the quoted fee in cash: the card shows that figure, the button
       is live, and joining charges exactly it everywhere it is written. */
    const S = state(country, year, quote.fee);
    const html = renderEducationTabHtml(S, {});
    const btn = joinButton(html);
    assert.ok(btn.includes(money), `${country} ${year}: card quotes ${money}, got: ${btn}`);
    assert.ok(!/\bdisabled\b/.test(btn), `${country} ${year}: holding the quoted fee leaves the button live`);
    assert.match(html, /Association fee is modelled, not sourced/, `${country} ${year}: card labels the fee modelled`);

    const res = registerProfessionalSyndicate(S);
    assert.equal(res.ok, true, `${country} ${year}: joining succeeds on the quoted fee`);
    assert.ok(res.msg.includes(money), `${country} ${year}: result names ${money}: ${res.msg}`);
    assert.equal(S.money.cash, 0, `${country} ${year}: charge equals quote to the unit`);
    assert.equal(S.syndicate.feePaid, quote.fee, `${country} ${year}: record keeps the fee paid`);
    assert.equal(S.syndicate.joinedCountry, country, `${country} ${year}: record keeps the country the fee was paid in`);
    assert.equal(S.syndicate.feeModelled, true, `${country} ${year}: record keeps the modelled mark`);
    const ledger = S.ledger.find(r => /association|syndicate/i.test(r.label));
    assert.ok(ledger, `${country} ${year}: a ledger row is written`);
    assert.equal(ledger.delta, -quote.fee, `${country} ${year}: ledger delta equals quote`);
    assert.ok(ledger.label.includes(money), `${country} ${year}: ledger label names ${money}: ${ledger.label}`);
    assert.ok(S.journal[0].text.includes(money), `${country} ${year}: journal names ${money}: ${S.journal[0].text}`);
    assert.match(S.journal[0].text, /modelled/, `${country} ${year}: journal labels the fee modelled`);

    /* The card after joining reads the record back, not a fresh price. */
    const after = joinButton(renderEducationTabHtml(S, {}));
    assert.ok(after.includes(money), `${country} ${year}: joined card shows the fee paid ${money}: ${after}`);

    /* One unit short: the button is disabled and the refusal names the same
       figure, with nothing charged and no record granted. */
    const short = state(country, year, quote.fee - 1);
    const shortBtn = joinButton(renderEducationTabHtml(short, {}));
    assert.ok(shortBtn.includes(money), `${country} ${year}: short card still quotes ${money}`);
    assert.ok(/\bdisabled\b/.test(shortBtn), `${country} ${year}: one unit short disables the button`);
    const refused = registerProfessionalSyndicate(short);
    assert.equal(refused.ok, false, `${country} ${year}: one unit short is refused`);
    assert.ok(refused.msg.includes(money), `${country} ${year}: refusal names ${money}: ${refused.msg}`);
    assert.equal(short.money.cash, quote.fee - 1, `${country} ${year}: refusal charges nothing`);
    assert.ok(!short.syndicate.registered, `${country} ${year}: refusal grants no record`);
    checked++;
  }
}
assert.equal(checked, 54, '18 countries x 3 eras checked');

/* The other writer of the same record: the Egyptian Takleef scene grants
   syndicate registration with no fee. That stays, but it is now stated on
   the card and in the journal, and the record says feePaid 0 rather than
   leaving the price blank, so quoted (none) equals charged (none). */
for (const choice of [0, 1]) {
  const S = createNewLifeState({ country: 'egy', seed: 6 });
  ensureExtendedState(S);
  S.player.age = 25; S.education.degrees = ['medicine'];
  S.career.employed = false; S.career.job = null; S.legal.military.status = 'completed';
  S.money.cash = 12345; S.journal = []; S.ledger = [];
  const scene = buildHealthcareGraduateScene(S, { majorId: 'medicine', uniName: 'Fixture Medical College', pay: 6000, year: S.year, country: 'egy' });
  assert.ok(scene, 'Takleef scene builds');
  assert.match(scene.text, /No membership fee is charged on this route/, 'Takleef card states the zero fee');
  scene.choices[choice].effect(S);
  assert.equal(S.syndicate.registered, true, `Takleef choice ${choice} registers`);
  assert.equal(S.syndicate.feePaid, 0, `Takleef choice ${choice} records the zero fee`);
  assert.equal(S.syndicate.joinedCountry, 'egy', `Takleef choice ${choice} records the country`);
  assert.equal(S.money.cash, 12345, `Takleef choice ${choice} charges nothing`);
  assert.match(S.journal[0].text, /No membership fee was charged/, `Takleef choice ${choice} journal states the zero fee`);
}

console.log('Professional association: card, gate, refusal, charge, ledger, journal and record carry one modelled figure in 18 countries x 3 eras; Takleef zero fee is stated and recorded');
