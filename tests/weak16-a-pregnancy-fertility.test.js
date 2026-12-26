/* Weak16-A pregnancy / fertility / contraception.
   Before: turning "trying" off was perfect free contraception and the
   only state that could conceive was trying; the conception chance was
   unbounded (score 10000 -> 21.2, negative -> negative, father 17 ->
   0.17); a corrupt pregnancy record (dueMonths NaN) never counted down;
   checkup/delivery auto-bought private care with no quote, no route
   choice and health cover ignored; the clinic rolled its catalogue
   percentage flat at every maternal age, offered IUI in 1960, sold the
   same assessment monthly, and called a Clomid success an embryo
   transfer; five adoptions could land in one month.
   All new figures are modelled and labelled as such. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  setTryingForBaby, setContraception, contraceptionFor, contraceptionQuote,
  conceptionChanceMonthly, tickMarriageAndFamilyMonthly, normalizePregnancyRecord,
  pregnancyCareQuote, setPregnancyCareRoute, adoptChild, adoptionQuote,
} from '../src/systems/marriageFamilyEngine.js';
import { undergoSurgeryOrFertility, fertilityQuote, fertilityEraLock } from '../src/systems/completeLifeSystems.js';
import { personMind } from '../src/systems/personMind.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'egy', year = 2026, age = 34) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 11, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.player.gender = 'm';
  S.money.cash = 1e9; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function spouse(S, { age = 30, wants = true } = {}) {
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
    if (S.marriage.pregnancy) break;
  }
};

/* Conception chance is a probability, for adults. */
{
  const S = life(); const sp = spouse(S, { age: 28 });
  S.medical.fertilityScore = 10000;
  assert.ok(conceptionChanceMonthly(S, sp, S.player) <= 0.22,
    'a corrupt score of 10000 no longer makes a 21.2 chance');
  S.medical.fertilityScore = -50;
  assert.equal(conceptionChanceMonthly(S, sp, S.player), 0, 'a negative score is no chance, not a negative one');
  S.medical.fertilityScore = 85; S.player.age = 17;
  assert.equal(conceptionChanceMonthly(S, sp, S.player), 0, 'a father under 18 has no conception chance');
}

/* Contraception: quote = charge, monthly price paid monthly, era gates,
   consent, and trying as the opposite decision. */
{
  const S = life(); const sp = spouse(S);
  const q = contraceptionQuote(S, sp.id, 'barrier');
  assert.ok(q.monthly > 0 && q.modelled, 'barrier quote is priced and labelled modelled');
  assert.equal(setContraception(S, sp.id, 'barrier').ok, true);
  assert.equal(contraceptionFor(S, sp.id).method, 'barrier');
  tickMarriageAndFamilyMonthly(S);
  const line = S.ledger.find(l => /Barrier \(condoms\)/.test(l.label || ''));
  assert.ok(line, 'the monthly contraception charge is on the ledger');
  assert.equal(-line.delta, q.monthly, 'the monthly charge is the quoted monthly price');
  assert.equal(setTryingForBaby(S, true, sp.id).ok, true);
  assert.equal(contraceptionFor(S, sp.id), null, 'trying on ends the recorded method for that spouse');
}
{
  const old = life('egy', 1960); const sp = spouse(old);
  assert.equal(setContraception(old, sp.id, 'pill').ok, false, 'the pill is not offered in 1960');
  assert.equal(setContraception(old, sp.id, 'long_acting').ok, false, 'long-acting is not offered in 1960');
  assert.equal(setContraception(old, sp.id, 'barrier').ok, true, 'barrier exists in 1960');
  for (const c of COUNTRY_IDS) {
    const S = life(c); const w = spouse(S);
    assert.ok(contraceptionQuote(S, w.id, 'barrier').monthly > 0, c + ' barrier is priced locally');
    assert.equal(contraceptionQuote(S, w.id, 'pill').failureShare, 0.035, c + ' shares the modelled failure share');
  }
}
{
  const S = life(); const sp = spouse(S, { wants: false });
  const cash = S.money.cash;
  assert.equal(setContraception(S, sp.id, 'unprotected').ok, false,
    'going unprotected is refused when the spouse does not want children');
  assert.equal(S.money.cash, cash, 'the refusal charges nothing');
  assert.equal(setContraception(S, sp.id, 'pill').ok, true, 'protection is the joint decision instead');
}
{
  const S = life(); const sp = spouse(S);
  const q = contraceptionQuote(S, sp.id, 'sterilisation');
  const cash = S.money.cash;
  assert.equal(setContraception(S, sp.id, 'sterilisation').ok, true);
  assert.equal(cash - S.money.cash, q.oneOff, 'sterilisation charges its one-off quote exactly');
  assert.equal(setTryingForBaby(S, true, sp.id).ok, false, 'trying cannot switch on after sterilisation');
  assert.equal(setContraception(S, sp.id, 'barrier').ok, false, 'sterilisation cannot be switched back');
  assert.equal(undergoSurgeryOrFertility(S, 'ivf', 'ivf_cycle').ok, false, 'the clinic cannot help after sterilisation');
}

/* Old save, no record: no roll. Recorded unprotected: the chance rolls. */
{
  const S = life(); spouse(S);
  advance(S, 24);
  assert.equal(S.marriage.pregnancy, null, 'no contraception record keeps the old no-roll behaviour');
  const S2 = life(); const sp2 = spouse(S2);
  assert.equal(setContraception(S2, sp2.id, 'unprotected').ok, true);
  advance(S2, 60);
  assert.ok(S2.marriage.pregnancy || S2.relations.childIds.length > 0,
    'recorded unprotected not-trying can conceive');
}

/* Corrupt pregnancy record is read back into shape and counts down. */
{
  const S = life(); const sp = spouse(S);
  S.marriage.pregnancy = { motherId: sp.id, dueMonths: NaN, checkupsDone: 'x', babyCount: 99 };
  tickMarriageAndFamilyMonthly(S);
  assert.equal(S.marriage.pregnancy.dueMonths, 8, 'a NaN due date no longer means pregnant for life');
  assert.deepEqual(S.marriage.pregnancy.checkupsDone, []);
  assert.equal(S.marriage.pregnancy.babyCount, 3, 'baby count is clamped to the delivery range');
  assert.ok(normalizePregnancyRecord(S), 'the repaired record reads back');
}

/* Pregnancy care: a quoted route, health cover counted, public is free. */
{
  const S = life('usa'); const sp = spouse(S);
  S.marriage.pregnancy = { motherId: sp.id, dueMonths: 1, babyCount: 1, checkupsDone: [2, 4, 6, 8] };
  const uninsured = pregnancyCareQuote(S).delivery;
  S.medical.healthInsurance = true;
  const insured = pregnancyCareQuote(S).delivery;
  assert.ok(insured < uninsured, 'health cover cuts the delivery quote');
  assert.equal(setPregnancyCareRoute(S, 'public').ok, true);
  const cash = S.money.cash;
  tickMarriageAndFamilyMonthly(S);
  assert.equal(S.money.cash, cash, 'the chosen public route charges no private delivery bill');
  assert.equal(S.relations.childIds.length, 1, 'the baby is still born');
}

/* Clinic: age-adjusted modelled chance, IUI era, assessment yearly. */
{
  const S = life('gbr'); spouse(S, { age: 28 });
  const ivf = { id: 'ivf_cycle', successPct: 0.35 };
  const young = fertilityQuote(S, ivf, 28).successChance;
  const older = fertilityQuote(S, ivf, 44).successChance;
  assert.ok(older < young / 2, `IVF chance falls with maternal age (${young} at 28, ${older} at 44)`);
  assert.match(fertilityEraLock(life('egy', 1970), 'iui_cycle'), /1980/, 'IUI is era-gated');
  const old = life('egy', 1970); spouse(old);
  const cash = old.money.cash;
  assert.equal(undergoSurgeryOrFertility(old, 'ivf', 'iui_cycle').ok, false);
  assert.equal(old.money.cash, cash, 'an era-locked cycle charges nothing');
  assert.equal(undergoSurgeryOrFertility(S, 'ivf', 'fert_consult').ok, true);
  S.month += 1;
  const cash2 = S.money.cash;
  const again = undergoSurgeryOrFertility(S, 'ivf', 'fert_consult');
  assert.equal(again.ok, false, 'the same assessment is not sold monthly');
  assert.match(again.msg, /12 months/);
  assert.equal(S.money.cash, cash2, 'the refused assessment charges nothing');
}

/* Adoption: one placement settles before the next; a full home is full. */
{
  const S = life('usa');
  assert.equal(adoptChild(S).ok, true);
  assert.equal(adoptChild(S).ok, false, 'a second placement in the same month is refused');
  S.year += 1;
  assert.equal(adoptChild(S).ok, true, 'the next placement opens after 12 months');
  assert.ok(adoptionQuote(S).modelled, 'the fee is labelled modelled');
  const full = life('usa');
  for (let i = 0; i < 6; i++) {
    const ch = createPerson(full, { age: 5, role: 'child', nationality: 'usa' });
    ch.alive = true; full.people[ch.id] = ch; full.relations.childIds.push(ch.id);
  }
  assert.equal(adoptChild(full).ok, false, 'no placement into a home already raising six minors');
}

/* The screens print the decision and its modelled price. */
{
  const S = life(); const sp = spouse(S);
  setContraception(S, sp.id, 'pill');
  const html = text(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html.includes('The pill'), 'the marriage card names the recorded method');
  assert.ok(html.includes('modelled'), 'the marriage card labels the figures modelled');
  assert.ok(!html.includes('NaN'), 'no NaN on the marriage card');
}

console.log('weak16-a pregnancy/fertility/contraception ok');
