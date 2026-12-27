import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  introducePartnerProspect, proposeEngagement, celebrateWedding,
  maybeNpcRelationshipOpportunity, buildNpcProposalScene, buildWeddingCardScene,
  restoreNpcProposalScene, restoreWeddingCardScene, maritalHomeStanding,
  marriageNextStep, proposalGate, proposalObstacleCleared
} from '../src/systems/marriageFamilyEngine.js';
import { courtshipAction, courtshipDateQuote, reconnectCourtship } from '../src/systems/courtshipLife.js';
import { partnerLabelFor, inLawLabelFor } from '../src/core/stateTruth.js';
import { relationLabelText } from '../src/systems/soulEngine.js';
import { scenePeopleLabels, sceneContradictions, eventGatePasses } from '../src/systems/eventEngine.js';
import { familyTreeRows } from '../src/ui/familyTree.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';
import { EVENTS_EVERYDAY_FAMILY } from '../src/data/eventsEverydayFamily.js';
import { EVENTS_MONEY_HEALTH_CAREER } from '../src/data/eventsMoneyHealthCareer.js';

const life = (country = 'egy', seed = 7) => {
  const s = createNewLifeState({ country, seed, gender: 'm', birthYear: 1996 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 6; s.player.age = 30; s.money.cash = 5000000;
  s.activeScene = null; s.sceneQueue = [];
  s.career.employed = true; s.career.job = { title: 'Accountant' };
  return s;
};
const advance = (s, months) => { s.month += months; while (s.month > 12) { s.month -= 12; s.year++; } };
const engagedEgypt = () => {
  const s = life('egy', 7);
  const met = introducePartnerProspect(s, 'family_intro');
  assert.equal(met.ok, true, 'the family introduction meets a prospective match');
  advance(s, 3);
  const r = proposeEngagement(s, 'standard', true);
  assert.equal(r.ok, true, 'the proposal is accepted once the gate has passed');
  return [s, met.partner];
};

/* 1. Engagement leads to a wedding card, offered once the engagement is
   two months old, naming the next step and the cheapest venue's cash. */
{
  const [s, partner] = engagedEgypt();
  s.housing.mode = 'rent'; s.housing.currentHomeName = 'Rented flat';
  assert.equal(maybeNpcRelationshipOpportunity(s), false,
    'no wedding card is offered in the first two months of engagement');
  advance(s, 2);
  assert.equal(maybeNpcRelationshipOpportunity(s), true,
    'the wedding card is offered once the engagement is two months old');
  const card = s.activeScene || s.sceneQueue[0];
  assert.equal(card.title, `The wedding with ${partner.firstName}`,
    'the wedding card names the fiancée on the record');
  assert.equal(card.text.startsWith('Next step: choose a wedding venue on this panel'), true,
    'the wedding card opens with the next step in plain words');
  assert.equal(card.choices[0].label.startsWith('Hold the wedding at '), true,
    'the wedding card offers holding the wedding at the cheapest venue');
  s.activeScene = null; s.sceneQueue = [];
  assert.equal(maybeNpcRelationshipOpportunity(s), false,
    'the wedding card is not offered again month after month');
  advance(s, 6);
  assert.equal(maybeNpcRelationshipOpportunity(s), true,
    'the wedding card comes back six months after it was set aside');
  const card2 = s.activeScene || s.sceneQueue[0];
  card2.choices[0].effect(s);
  assert.equal(s.relations.spouseIds.includes(partner.id), true,
    'holding the wedding from the card marries the fiancée on the record');
  assert.equal(celebrateWedding(s).msg, 'Get engaged first before celebrating the wedding.',
    'the wedding gift envelopes are paid once, never twice for one wedding');
}

/* A stale wedding card marries nobody. */
{
  const [s, partner] = engagedEgypt();
  s.housing.mode = 'rent';
  advance(s, 3);
  const card = buildWeddingCardScene(s);
  s.marriage.engagement = null; s.relations.partnerId = null;
  assert.equal(restoreWeddingCardScene(s, card), null,
    'a wedding card does not survive the end of the engagement');
  card.choices[0].effect(s);
  assert.equal(s.relations.spouseIds.includes(partner.id), false,
    'pressing a stale wedding card does not marry the former fiancée');
}

/* 2. The family home in your name counts as an independent marital home,
   even with a stale parents mode; a let-out flat does not. */
{
  const [s, partner] = engagedEgypt();
  advance(s, 3);
  s.housing.mode = 'parents';
  s.housing.properties = [{ id: 'fam1', country: 'egy', name: 'Family flat', units: [{ kind: 'flat', ownerOccupied: true }] }];
  assert.equal(maritalHomeStanding(s).from, 'family_home',
    'the family flat in your name is read as your own home');
  const r = celebrateWedding(s, 'family_home');
  assert.equal(r.ok, true, 'the wedding goes ahead from the family home in your name');
  assert.equal(s.relations.spouseIds.includes(partner.id), true,
    'the marriage is on the record after the family-home wedding');

  const [s2] = engagedEgypt();
  advance(s2, 3);
  s2.housing.mode = 'parents';
  s2.housing.properties = [{ id: 'let1', country: 'egy', name: 'Let flat', rentedOut: true, units: [{ kind: 'flat', rentedOut: true }] }];
  assert.equal(maritalHomeStanding(s2).ok, false,
    'a flat let to someone else is not an independent marital home');
  assert.equal(celebrateWedding(s2, 'family_home').ok, false,
    'the wedding still waits when the only flat is let to a tenant');
}

/* 3. An obstacle refusal keeps the courtship open and the question is
   re-offered when the obstacle is gone, with no chance roll in between. */
{
  const s = life('egy', 9);
  s.career.employed = false; s.career.job = null; s.money.cash = 1000;
  const met = introducePartnerProspect(s, 'family_intro');
  advance(s, 3);
  const refused = proposeEngagement(s, 'standard', true);
  assert.equal(refused.ok, false, 'the father refuses while there is no steady work');
  assert.equal(refused.obstacle, 'steady', 'the refusal records the obstacle that stopped it');
  assert.equal(s.relations.partnerId, met.partner.id,
    'the courtship stays open after the obstacle refusal');
  assert.equal(met.partner.role, 'partner', 'the partner is not made a former partner by the refusal');
  assert.equal(proposalObstacleCleared(s, met.partner), false,
    'the obstacle is not cleared while there is still no work');
  s.career.employed = true; s.career.job = { title: 'Accountant' }; s.money.cash = 5000000;
  assert.equal(proposalObstacleCleared(s, met.partner), true,
    'getting the job clears the obstacle that stopped the proposal');
  s.marriage.npcOpportunityCooldownUntil = s.year * 12 + s.month + 6;
  assert.equal(maybeNpcRelationshipOpportunity(s), true,
    'the marriage question is re-offered at once when the obstacle is gone');
  const card = s.activeScene || s.sceneQueue[0];
  assert.equal(card.text.includes('what stopped it is settled now') || card.text.includes('the steady work that was asked for is there now'), true,
    'the re-offered card says the obstacle is settled');
  card.choices[0].effect(s);
  assert.equal(s.marriage.engagement?.partnerId, met.partner.id,
    'proposing from the re-offered card engages the same partner');
  assert.equal(met.partner.proposalObstacle, null,
    'the obstacle record is cleared by the engagement');
}

/* 4. No proposals to married or dead exes, and a stale proposal card
   names its person and acts on nobody else. */
{
  const s = life('usa', 3);
  const met = introducePartnerProspect(s, 'social');
  met.partner.courtship.startedAt = s.year * 12 + s.month - 14;
  met.partner.rel.affection = 90;
  const card = buildNpcProposalScene(s, met.partner.id);
  assert.equal(card.choices[0].label, `Propose to ${met.partner.firstName} now`,
    'the proposal card names the partner it is about');
  const other = createPerson(s, { gender: 'f', age: 28, role: 'partner' });
  s.people[other.id] = other; s.relations.partnerId = other.id;
  other.courtship = { startedAt: s.year * 12 + s.month - 14, lastTimeAt: 0, deferrals: 0, history: [] };
  other.rel.affection = 95; other.rel.trust = 95;
  assert.equal(restoreNpcProposalScene(s, card), null,
    'a proposal card does not survive a change of partner');
  card.choices[0].effect(s);
  assert.equal(s.marriage.engagement, null,
    'pressing a stale proposal card proposes to nobody, not to the current partner');

  const s2 = life('usa', 5);
  const met2 = introducePartnerProspect(s2, 'social');
  advance(s2, 4);
  const husband = createPerson(s2, { gender: 'm', age: 31 });
  s2.people[husband.id] = husband;
  met2.partner.maritalStatus = 'married'; met2.partner.spouseIds = [husband.id];
  /* Gate first: proposeEngagement closes the stale thread (role becomes
     ex_partner), after which the gate truthfully says former partner. */
  assert.equal(proposalGate(s2, met2.partner).reason,
    `${met2.partner.firstName} is married to someone else. There is no proposal to make.`,
    'the proposal button locks with the same sentence the engine refuses with');
  assert.equal(proposeEngagement(s2).msg,
    `${met2.partner.firstName} is married to someone else. There is no proposal to make.`,
    'proposing to a partner married to someone else is refused in those words');
  /* Fresh life: the married refusal above already closed s2's thread. */
  const s2b = life('usa', 5);
  const met2b = introducePartnerProspect(s2b, 'social');
  met2b.partner.alive = false;
  assert.equal(proposeEngagement(s2b).msg,
    `${met2b.partner.firstName} has died. That proposal is closed.`,
    'proposing to a dead partner is refused in main stale-thread words (weak18-on-main)');

  const s3 = life('usa', 6);
  const ex = createPerson(s3, { gender: 'f', age: 30, role: 'ex_partner' });
  s3.people[ex.id] = ex;
  ex.courtship = { startedAt: 1, endedAt: s3.year * 12 + s3.month - 24, history: [] };
  ex.maritalStatus = 'married';
  const exHusband = createPerson(s3, { gender: 'm', age: 31 });
  s3.people[exHusband.id] = exHusband; ex.spouseIds = [exHusband.id];
  assert.equal(reconnectCourtship(s3, ex.id).msg,
    `${ex.firstName} has married. They are not available.`,
    'a married former partner cannot be asked to meet again');
}

/* 5. A prospective match becomes a partner on the record. */
{
  const s = life('egy', 7);
  const met = introducePartnerProspect(s, 'family_intro');
  assert.equal(partnerLabelFor(s, met.partner), 'prospective match',
    'a family introduction starts as a prospective match');
  assert.equal(courtshipDateQuote(s, met.partner).kind, 'family visit',
    'making time with a prospective match is a family visit');
  advance(s, 1); courtshipAction(s, met.partner.id, 'time');
  advance(s, 1); courtshipAction(s, met.partner.id, 'time');
  assert.equal(partnerLabelFor(s, met.partner), 'prospective match',
    'two months of family visits is still a prospective match');
  advance(s, 1); courtshipAction(s, met.partner.id, 'time');
  assert.equal(Number.isFinite(met.partner.partnerConvertedAt), true,
    'the conversion to partner is stamped on the record');
  assert.equal(partnerLabelFor(s, met.partner), 'girlfriend',
    'after three months seeing each other she is a partner, not a prospective match');
  assert.equal(met.partner.relationLabel, 'Romantic Partner',
    'the recorded label converts with the relationship');
  assert.equal(courtshipDateQuote(s, met.partner).kind, 'date',
    'making time with a partner is a date, not a family visit');
  const journal = (s.journal || []).map(j => j.text || j.line || '').join('\n');
  assert.equal(journal.includes(`You and ${met.partner.firstName} are seeing each other properly now.`), true,
    'the conversion is written in the journal in a whole sentence');
}

/* 6. The marriage panel signposts the next step. */
{
  const [s, partner] = engagedEgypt();
  s.housing.mode = 'rent';
  advance(s, 3);
  const step = marriageNextStep(s);
  assert.equal(step.startsWith('Next step: choose a wedding venue on this panel'), true,
    'the next step for an engaged player names the venue choice');
  const html = renderPeopleTabHtml(s, { peopleSub: 'marriage' });
  assert.equal(html.includes(step), true,
    'the marriage panel prints the next-step sentence at the top');
  const single = life('usa', 2);
  assert.equal(marriageNextStep(single),
    'Next step: meet someone through friends, a family introduction, or a dating app where the era has them. Meeting is not a promise.',
    'the next step for a single player names the meeting doors');
  assert.equal(partner.firstName.length > 0, true, 'the engaged fixture has a named fiancée');
}

/* 7. Father-in-law only once married. */
{
  const s = life('egy', 7);
  const met = introducePartnerProspect(s, 'family_intro');
  const wali = s.people[met.partner.waliId];
  assert.equal(inLawLabelFor(s, wali), `${met.partner.firstName}'s father`,
    'before the wedding he is her father, not a father-in-law');
  assert.equal(relationLabelText(s, wali), `${met.partner.firstName}'s father`,
    'the People card calls him her father before the wedding');
  assert.equal(scenePeopleLabels({ title: wali.firstName, text: '' }, { inLaw: wali }, s)[0].label,
    `${met.partner.firstName}'s father`,
    'the event cast calls him her father before the wedding');
  const rows = familyTreeRows(s);
  const labels = rows.flatMap(r => r.entries.map(e => e.label));
  assert.equal(labels.includes('Father-in-law'), false,
    'the family tree has no father-in-law before the wedding');
  assert.equal(sceneContradictions(s, { title: 'Tea', text: 'Your father-in-law pours the tea.', choices: [] })
    .includes('in-law named, not married'), true,
    'a card naming a father-in-law before the wedding is a contradiction');
  advance(s, 3);
  assert.equal(proposeEngagement(s, 'standard', true).ok, true, 'the engagement is agreed');
  assert.equal(inLawLabelFor(s, wali), `${met.partner.firstName}'s father`,
    'an engagement does not make him a father-in-law yet');
  s.housing.mode = 'rent';
  advance(s, 3);
  assert.equal(celebrateWedding(s, 'family_home').ok, true, 'the wedding is held');
  assert.equal(inLawLabelFor(s, wali), 'Father-in-law',
    'after the wedding he is a father-in-law');
  assert.equal(relationLabelText(s, wali), 'Father-in-law',
    'the People card calls him father-in-law after the wedding');
  assert.equal(wali.relationLabel, 'Father-in-law',
    'the record itself is updated at the wedding');
}

/* 8. A wedding gift is given once, on the occasion, not years late. */
{
  const sibWedding = EVENTS_EVERYDAY_FAMILY.find(e => e.id === 'ev_family_sib_wedding');
  assert.equal(sibWedding.gates.afterEventMaxTurns, 24,
    'the sibling wedding card expires two years after the engagement');
  const s = life('egy', 4);
  const sib = (s.relations.siblingIds || []).map(id => s.people[id]).find(p => p && p.alive);
  assert.equal(!!sib, true, 'the fixture life has a living sibling');
  sib.age = 28; sib.residenceCountry = 'egy'; sib.city = s.city; sib.maritalStatus = 'engaged';
  s.eventOutcomes = { ev_family_sib_engaged: { choiceIndex: 0, year: 2020, month: 6, participants: { sib: sib.id } } };
  s.eventFiredTurns = { ev_family_sib_engaged: { turn: 1, year: 2020, month: 6 } };
  assert.equal(eventGatePasses(sibWedding, s), false,
    'a sibling wedding gift is not offered six years after the engagement');
  s.eventOutcomes.ev_family_sib_engaged.year = 2025;
  s.eventFiredTurns.ev_family_sib_engaged.year = 2025;
  assert.equal(eventGatePasses(sibWedding, s), true,
    'the sibling wedding card is offered inside its window');
  sib.maritalStatus = 'married';
  assert.equal(eventGatePasses(sibWedding, s), false,
    'the wedding gift card is not offered again once the sibling is married');

  const giftCash = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_wedding_gift_cash');
  assert.equal(giftCash.repeatable, false, 'the wedding gift of cash happens once in a life');
  assert.equal(giftCash.gates.afterEvent, 'ev_family_sib_wedding',
    'the wedding gift of cash is tied to the sibling wedding itself');
  assert.equal(giftCash.gates.afterEventMaxTurns, 2,
    'the wedding gift of cash does not arrive years after the wedding');
  const contribution = EVENTS_MONEY_HEALTH_CAREER.find(e => e.id === 'ev_money_wedding_contribution');
  assert.equal(contribution.gates.notAfterEvent, 'ev_family_sib_wedding',
    'the wedding contribution is not collected after the wedding has happened');
}

console.log('weak18-a marriage/wedding: all assertions passed');
