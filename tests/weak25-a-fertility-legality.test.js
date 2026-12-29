/* Weak25-A fertility / donor / surrogacy legality.
   Before (measured): every country gave the same dead end, "Donor
   and surrogate routes are not covered", in Egypt and the USA alike.
   Now a modelled legality table decides: third-party conception
   banned in Egypt/Saudi/UAE/Turkey, surrogacy banned across most of
   Europe/Japan/Singapore with donor allowed (sperm only in
   Germany/Switzerland/Japan), altruistic-only in the UK/Canada/
   Australia/Netherlands/Brazil, commercial modelled in the USA,
   India commercial to 2020 then altruistic-only. Every figure and
   stance is modelled and labelled, never sourced law. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  fertilityLegality, donorQuote, startDonorCycle,
  surrogacyQuote, surrogacyStanding, startSurrogacy, cancelSurrogacy,
  tickMarriageAndFamilyMonthly,
} from '../src/systems/marriageFamilyEngine.js';
import { undergoSurgeryOrFertility } from '../src/systems/completeLifeSystems.js';
import { heirsOf } from '../src/systems/estateShares.js';
import { personMind } from '../src/systems/personMind.js';
import { COUNTRY_IDS, formatMoney } from '../src/data/countries.js';
import { renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'usa', year = 2026, age = 36) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.player.gender = 'm';
  S.money.cash = 1e9; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function spouse(S, { age = 32, wants = true } = {}) {
  const sp = createPerson(S, { age, role: 'spouse', gender: 'f', nationality: S.country });
  sp.alive = true; sp.residenceCountry = S.country; sp.city = S.city;
  S.people[sp.id] = sp; S.relations.spouseIds.push(sp.id);
  personMind(S, sp).wantsChildren = wants;
  return sp;
}
const advance = (S, months) => {
  for (let i = 0; i < months; i++) {
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
    tickMarriageAndFamilyMonthly(S);
  }
};

/* The table, all 18 countries, whole sentences. */
{
  const expect = {
    egy: [false, false, 'banned'], sau: [false, false, 'banned'],
    uae: [false, false, 'banned'], tur: [false, false, 'banned'],
    deu: [false, true, 'banned'], che: [false, true, 'banned'],
    jpn: [false, true, 'banned'], fra: [true, true, 'banned'],
    ita: [true, true, 'banned'], swe: [true, true, 'banned'],
    sgp: [true, true, 'banned'], gbr: [true, true, 'altruistic'],
    can: [true, true, 'altruistic'], aus: [true, true, 'altruistic'],
    nld: [true, true, 'altruistic'], bra: [true, true, 'altruistic'],
    ind: [true, true, 'altruistic'], usa: [true, true, 'commercial'],
  };
  for (const c of COUNTRY_IDS) {
    const legal = fertilityLegality(life(c));
    assert.deepEqual([legal.donorEgg, legal.donorSperm, legal.surrogacy], expect[c], c);
    assert.ok(legal.line.includes('(modelled)'), c + ' legality is labelled modelled');
  }
  assert.equal(fertilityLegality(life('egy')).line,
    'Donor egg and donor sperm conception are not lawful in Egypt in this game (modelled): treatment here uses the married couple\'s own egg and sperm only. Surrogacy is not lawful in Egypt in this game (modelled), paid or unpaid.');
  assert.equal(fertilityLegality(life('gbr')).line,
    'Donor egg and donor sperm conception are allowed for a married couple in United Kingdom in this game (modelled). Only altruistic surrogacy is allowed in United Kingdom in this game (modelled): expenses and legal costs, no fee for the surrogate.');
  /* Era: donor-egg IVF from 1984, UK surrogacy from 1985, Italy donor
     ban 2004-2014, India commercial before 2021. */
  assert.equal(fertilityLegality(life('usa', 1975)).donorEgg, false);
  assert.equal(fertilityLegality(life('usa', 1975)).surrogacy, 'not_yet');
  assert.equal(fertilityLegality(life('gbr', 1980)).surrogacy, 'not_yet');
  assert.equal(fertilityLegality(life('ita', 2010)).donorEgg, false);
  assert.equal(fertilityLegality(life('ita', 2020)).donorEgg, true);
  assert.equal(fertilityLegality(life('ind', 2015)).surrogacy, 'commercial');
  assert.equal(fertilityLegality(life('ind', 2026)).surrogacy, 'altruistic');
}

/* The old dead end is gone, and the refusal names the country's rule. */
{
  const S = life('egy'); spouse(S, { age: 47 });
  assert.equal(undergoSurgeryOrFertility(S, 'ivf', 'ivf_cycle').msg,
    'Own-egg chance of a baby cycles are covered only below age 46. Donor egg and donor sperm conception are not lawful in Egypt in this game (modelled): treatment here uses the married couple\'s own egg and sperm only. Surrogacy is not lawful in Egypt in this game (modelled), paid or unpaid.');
  const U = life('usa'); spouse(U, { age: 47 });
  assert.equal(undergoSurgeryOrFertility(U, 'ivf', 'ivf_cycle').msg,
    'Own-egg chance of a baby cycles are covered only below age 46. A donor-egg cycle is a clinic route here for a married couple (modelled).');
  const cash = S.money.cash;
  assert.equal(startDonorCycle(S, 'donor_egg').ok, false);
  assert.equal(startSurrogacy(S).ok, false);
  assert.equal(S.money.cash, cash, 'a banned route charges nothing');
}

/* Donor cycles: consent, age caps, quote = charge, pregnancy record. */
{
  const S = life('usa'); const wife = spouse(S, { age: 47 });
  const q = donorQuote(S, 'donor_egg');
  assert.ok(q.fee > 0 && q.modelled);
  let pregnant = false;
  for (let i = 0; i < 24 && !pregnant; i++) {
    const cash = S.money.cash;
    const r = startDonorCycle(S, 'donor_egg');
    assert.equal(r.ok, true, r.msg);
    assert.equal(cash - S.money.cash, q.fee, 'donor quote = charge');
    pregnant = !!S.marriage.pregnancy;
    if (!pregnant) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } }
  }
  assert.ok(pregnant, 'a donor-egg cycle can conceive past the own-egg cap');
  assert.equal(S.marriage.pregnancy.conceptionRoute, 'donor_egg');
  assert.equal(S.marriage.pregnancy.motherId, wife.id);
}
{
  const S = life('usa'); spouse(S, { age: 51 });
  assert.equal(startDonorCycle(S, 'donor_egg').msg,
    'Donor-egg cycles are modelled only below age 50 for the mother who carries the pregnancy.');
  const reluctant = life('usa'); spouse(reluctant, { wants: false });
  assert.match(startDonorCycle(reluctant, 'donor_sperm').msg,
    /^.+ does not want children, so no donor cycle is booked\.$/);
  const single = life('usa');
  assert.equal(startDonorCycle(single, 'donor_sperm').msg,
    'This donor route is modelled for a married couple living together, and you have no spouse of the opposite sex at home. Single and same-sex routes are not modelled here.');
  const germany = life('deu'); spouse(germany, { age: 47 });
  assert.equal(startDonorCycle(germany, 'donor_egg').ok, false,
    'donor egg is not a route in Germany in this game (modelled)');
  assert.match(startDonorCycle(germany, 'donor_egg').msg,
    /Donor sperm conception is allowed in Germany in this game, donor egg is not \(modelled\)\./);
}

/* Surrogacy: staged quote = charge, matching then pregnancy, child
   record and inheritance truth; altruistic cheaper than commercial. */
{
  const S = life('usa'); const wife = spouse(S, { age: 47 });
  const q = surrogacyQuote(S);
  assert.equal(q.kind, 'commercial');
  assert.equal(q.donorEgg, true, 'past 46 the arrangement includes a donor egg');
  assert.equal(q.stages.reduce((a, b) => a + b, 0), q.totalFee, 'stages add up to the quote');
  const cash0 = S.money.cash;
  const started = startSurrogacy(S);
  assert.equal(started.ok, true, started.msg);
  assert.equal(started.msg,
    `Surrogacy arrangement signed (commercial, modelled). Matching about 6 months; ${formatMoney(q.stages[0], 'usa')} paid of ${formatMoney(q.totalFee, 'usa')}.`);
  assert.equal(startSurrogacy(S).ok, false, 'one arrangement at a time');
  advance(S, 6);
  assert.equal(S.marriage.surrogacy.stage, 'pregnant');
  assert.equal(cancelSurrogacy(S).msg,
    'The surrogate is pregnant. This arrangement cannot be cancelled now (modelled).');
  advance(S, 9);
  assert.equal(S.marriage.surrogacy, null, 'the arrangement completes at birth');
  assert.equal(S.relations.childIds.length, 1);
  const baby = S.people[S.relations.childIds[0]];
  assert.equal(baby.conceptionRoute, 'surrogacy_donor_egg');
  assert.deepEqual(baby.legalParentIds, ['player', wife.id]);
  assert.equal(baby.inheritsAsChild, true);
  assert.ok(heirsOf(S, 'player').children.some(c => c.id === baby.id),
    'a surrogacy child inherits as a child');
  assert.equal(cash0 - S.money.cash, q.totalFee, 'surrogacy quote = charge across stages');
  assert.ok(S.journal.some(j => j.text.includes(
    'the parentage order records you and')), 'parentage is journalled in a whole sentence');
}
{
  const uk = life('gbr'); spouse(uk);
  const q = surrogacyQuote(uk);
  assert.equal(q.kind, 'altruistic');
  assert.equal(q.matchingMonths, 12);
  const us = life('usa'); spouse(us);
  assert.ok(q.totalFee < surrogacyQuote(us).totalFee,
    'altruistic expenses are modelled below a commercial arrangement');
  assert.equal(startSurrogacy(uk).ok, true);
  assert.match(cancelSurrogacy(uk).msg,
    /^Surrogacy arrangement ended\. The .+ already paid is not returned \(modelled\)\.$/);
  const france = life('fra'); spouse(france);
  assert.equal(startSurrogacy(france).ok, false);
  assert.match(startSurrogacy(france).msg,
    /Surrogacy is not lawful in France in this game \(modelled\), paid or unpaid\./);
}

/* Old-save repair and the clinic screen. */
{
  const S = life('usa'); spouse(S);
  S.marriage.surrogacy = { stage: 'pregnant', monthsLeft: 'soon', totalFee: -1, paid: 0 };
  tickMarriageAndFamilyMonthly(S);
  assert.equal(S.marriage.surrogacy, null, 'a corrupt surrogacy record is dropped, not charged');
}
{
  const S = life('egy'); spouse(S);
  const html = text(renderMedicalAndSurgeriesSubtabHtml(S));
  assert.ok(html.includes(
    'Donor egg and donor sperm conception are not lawful in Egypt in this game (modelled): treatment here uses the married couple\'s own egg and sperm only.'),
    'the clinic states the country rule in a whole sentence');
  assert.ok(!html.includes('Donor-egg IVF cycle ·'), 'no donor button where it is banned');
  assert.ok(!html.includes('NaN'));
  const U = life('usa'); spouse(U);
  const htmlU = text(renderMedicalAndSurgeriesSubtabHtml(U));
  assert.ok(htmlU.includes('Donor-egg IVF cycle ·'), 'donor route offered where lawful');
  assert.ok(htmlU.includes('Commercial surrogacy ·'), 'surrogacy offered where lawful');
  assert.ok(htmlU.includes('paid in three stages that add up to the quoted total'),
    'the staged quote is printed before signing');
  assert.ok(!htmlU.includes('NaN'));
}

console.log('weak25-a fertility/donor/surrogacy legality ok');
