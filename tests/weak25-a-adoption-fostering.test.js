/* Weak25-A adoption / kafala / fostering.
   Before (measured): one tap placed a child the same month, homeless,
   with cash for the fee and nothing to raise the child on, single in
   Egypt/Saudi kafala; a separated spouse's refusal blocked, an abroad
   spouse was named a parent; a kafala child counted as a child heir
   and fostering did not exist at all.
   All waits, age floors and fees are modelled and labelled. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  adoptChild, adoptionQuote, placementStanding, fosterChildAction,
  convertFosterPlacement, cancelPlacementApplication,
  tickMarriageAndFamilyMonthly,
} from '../src/systems/marriageFamilyEngine.js';
import { heirsOf } from '../src/systems/estateShares.js';
import { personMind } from '../src/systems/personMind.js';
import { formatMoney } from '../src/data/countries.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'usa', year = 2026, age = 36) {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.player.gender = 'm';
  S.money.cash = 1e9; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function spouse(S, { age = 32, wants = true, country = null, separated = false } = {}) {
  const sp = createPerson(S, { age, role: 'spouse', gender: 'f', nationality: S.country });
  sp.alive = true; sp.residenceCountry = country || S.country; sp.city = S.city;
  if (separated) sp.relationshipProgress = { stage: 'separated' };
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

/* Application, wait, completion: quote = charge across both stages. */
{
  const S = life('usa');
  const q = adoptionQuote(S);
  const cash0 = S.money.cash;
  const applied = adoptChild(S);
  assert.equal(applied.ok, true);
  assert.equal(S.relations.childIds.length, 0, 'no child is placed on the application tap');
  assert.equal(applied.msg,
    `Application lodged for adoption. Assessment about 6 months (modelled); ${formatMoney(6250, 'usa')} paid, ${formatMoney(18750, 'usa')} to complete.`);
  const waiting = adoptChild(S);
  assert.equal(waiting.ok, false);
  assert.equal(waiting.msg,
    `Your adoption application is being assessed. A placement can be completed in 6 months (modelled wait); the assessment fee of ${formatMoney(6250, 'usa')} is already paid.`);
  advance(S, 6);
  const done = adoptChild(S);
  assert.equal(done.ok, true, done.msg);
  assert.equal(S.relations.childIds.length, 1);
  assert.equal(cash0 - S.money.cash, q.fee, 'the two stages add up to the quoted fee');
  const child = S.people[S.relations.childIds[0]];
  assert.equal(child.adoptionKind, 'adoption');
  assert.equal(child.inheritsAsChild, true);
  assert.deepEqual(child.legalParentIds, ['player']);
  assert.equal(child.familyName, S.player.familyName);
  assert.ok(heirsOf(S, 'player').children.some(c => c.id === child.id),
    'an adopted child inherits as a child');
  assert.ok(S.journal.some(j => j.text.includes(
    `is your legal ${child.gender === 'f' ? 'daughter' : 'son'} now, with a child's place in inheritance.`)),
    'the journal states the legal truth in a whole sentence');
  assert.equal(adoptChild(S).ok, false, 'the next placement still settles for 12 months');
}

/* Eligibility: home, support, jail, kafala marital rule, consent. */
{
  const homeless = life('usa'); homeless.housing.mode = 'homeless';
  assert.equal(adoptChild(homeless).msg,
    'You have no home to bring a child to. Get housed first, then apply (modelled assessment).');
  const broke = life('usa');
  broke.money.cash = adoptionQuote(broke).fee; broke.career.employed = false; broke.career.job = null;
  assert.match(adoptChild(broke).msg,
    /^The assessment asks how the child will be supported: a job in the home, or .+ in cash \(the fee plus six modelled months of household costs\)\. You hold .+\.$/);
  const jailed = life('usa'); jailed.legal.jail = { monthsLeft: 4 };
  assert.equal(adoptChild(jailed).msg,
    'No child is placed with a parent in prison. Adoption waits until you are out (modelled).');
  const singleEgypt = life('egy');
  assert.equal(adoptChild(singleEgypt).msg,
    'Kafala here is granted to a married couple living together, or to a single woman of 30 or more (modelled). No child is placed outside that.');
  const singleWoman = life('egy'); singleWoman.player.gender = 'f'; singleWoman.player.age = 34;
  assert.equal(adoptChild(singleWoman).ok, true, 'a single woman of 30+ may apply for kafala (modelled)');
  const reluctant = life('usa'); spouse(reluctant, { wants: false });
  assert.match(adoptChild(reluctant).msg,
    /^.+ does not want children, so no child is placed with you both\.$/);
  const abroad = life('usa'); spouse(abroad, { country: 'gbr', wants: false });
  assert.equal(adoptChild(abroad).msg,
    'Your spouse is not living with you, so a joint placement cannot be assessed. Bring your family together first, or apply when you share a home (modelled).');
  const young = life('tur', 2026, 27);
  assert.equal(adoptChild(young).msg,
    'A single applicant here must be 30 or more; a married couple may apply younger (modelled).');
  const old = life('usa', 2026, 60);
  assert.equal(adoptChild(old).ok, true);
  advance(old, 6);
  const placed = adoptChild(old);
  assert.equal(placed.ok, true, placed.msg);
  assert.ok(placed.child.age >= 15,
    'a 60-year-old is placed an older child, never a baby (modelled 45-year gap)');
}

/* Kafala truth: name kept, no legal parenthood, no child inheritance. */
{
  const S = life('egy'); const wife = spouse(S);
  const cash0 = S.money.cash;
  assert.equal(adoptChild(S).ok, true);
  advance(S, 6);
  const done = adoptChild(S);
  assert.equal(done.ok, true, done.msg);
  const child = done.child;
  assert.equal(child.adoptionKind, 'kafala');
  assert.equal(child.inheritsAsChild, false);
  assert.deepEqual(child.legalParentIds, []);
  assert.deepEqual(child.guardianIds, ['player', wife.id]);
  assert.notEqual(child.familyName, S.player.familyName, 'the child keeps their own family name');
  assert.ok(!heirsOf(S, 'player').children.some(c => c.id === child.id),
    'a kafala child does not inherit as a child');
  assert.ok(!heirsOf(S, wife.id).children.some(c => c.id === child.id),
    'nor from the guardian spouse');
  assert.equal(cash0 - S.money.cash, adoptionQuote(S).fee, 'kafala quote = charge');
  assert.ok(S.journal.some(j => j.text.includes(
    'does not inherit from you as a child would.')), 'the journal says so in a whole sentence');
  assert.equal(placementStanding(S).line,
    'Kafala is guardianship, not adoption: the child keeps their own family name, is not made your legal child, and does not inherit from you as a child would (modelled).');
}

/* Fostering: assessment, allowance in monthly, placement ends,
   conversion to permanent after a year together. */
{
  const S = life('gbr'); spouse(S);
  const applied = fosterChildAction(S);
  assert.equal(applied.ok, true, applied.msg);
  assert.equal(S.relations.childIds.length, 0, 'fostering is assessed before a placement');
  advance(S, 9);
  const placed = fosterChildAction(S);
  assert.equal(placed.ok, true, placed.msg);
  const child = placed.child;
  assert.equal(child.adoptionKind, 'foster');
  assert.equal(child.inheritsAsChild, false);
  assert.ok(!heirsOf(S, 'player').children.some(c => c.id === child.id),
    'a foster child is no heir');
  const cash0 = S.money.cash;
  advance(S, 1);
  const line = S.ledger.filter(l => /Fostering allowance/.test(l.label || '')).at(-1);
  assert.ok(line && line.delta === child.fosterAllowance,
    'the monthly allowance paid is the allowance quoted');
  assert.ok(S.money.cash > cash0 - child.fosterAllowance, 'allowance comes in, not out');
  assert.match(convertFosterPlacement(S).msg,
    /^.+ has been with you \d+ months\. A permanent placement is assessed after 12 months together \(modelled\)\.$/);
  /* Run to 12 months together, extending the placement if it would end. */
  child.fosterEndsAt = Math.max(child.fosterEndsAt, S.year * 12 + S.month + 12);
  advance(S, 11);
  const converted = convertFosterPlacement(S);
  assert.equal(converted.ok, true, converted.msg);
  assert.equal(child.adoptionKind, 'adoption');
  assert.equal(child.inheritsAsChild, true);
  assert.equal(child.familyName, S.player.familyName);
}
{
  const S = life('gbr'); spouse(S);
  fosterChildAction(S); advance(S, 9);
  const placed = fosterChildAction(S);
  const child = placed.child;
  child.fosterEndsAt = S.year * 12 + S.month + 1;
  advance(S, 1);
  assert.ok(!S.relations.childIds.includes(child.id), 'the placement ends on its date');
  assert.equal(child.alive, true, 'the child goes back to their family, alive');
  assert.ok(S.journal.some(j => j.text.includes(
    "went back to")), 'the ending is journalled');
  assert.ok(S.journal.some(j => j.text.includes(
    'The allowance stops with the placement (modelled).')));
}

/* Withdrawal and old-save repair. */
{
  const S = life('usa');
  adoptChild(S);
  const cash = S.money.cash;
  assert.equal(cancelPlacementApplication(S).msg,
    `Application withdrawn. The ${formatMoney(6250, 'usa')} assessment fee is not returned (modelled).`);
  assert.equal(S.money.cash, cash, 'withdrawal charges and refunds nothing');
  assert.equal(placementStanding(S).application, null);
}
{
  const S = life('egy');
  const ch = createPerson(S, { age: 5, role: 'child', nationality: 'egy' });
  ch.alive = true; ch.adopted = true; ch.parentIds = ['player'];
  S.people[ch.id] = ch; S.relations.childIds.push(ch.id);
  S.marriage.placementApplication = { kind: 'adopt', fee: 'lots', paid: -3, readyAt: 'soon' };
  tickMarriageAndFamilyMonthly(S);
  assert.equal(ch.adoptionKind, 'kafala', 'an old kafala record is read back into shape');
  assert.equal(ch.inheritsAsChild, false);
  assert.deepEqual(ch.guardianIds, ['player']);
  assert.equal(S.marriage.placementApplication, null, 'a corrupt application is dropped, not charged');
  assert.ok(!heirsOf(S, 'player').children.some(c => c.id === ch.id));
}

/* The screen prints the wait, the stages and the legal truth. */
{
  const S = life('egy'); spouse(S);
  const html = text(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html.includes(
    'Kafala is guardianship, not adoption: the child keeps their own family name, is not made your legal child, and does not inherit from you as a child would (modelled).'),
    'the card states the kafala truth in a whole sentence');
  assert.ok(html.includes('Apply for kafala guardianship'), 'the apply button is on the card');
  assert.ok(html.includes('Apply to foster'), 'fostering is offered beside it');
  assert.ok(!html.includes('NaN'));
  adoptChild(S);
  const html2 = text(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html2.includes('assessment running, about 6 months left (modelled)'),
    'a running application prints its stage');
}

console.log('weak25-a adoption/kafala/fostering ok');
