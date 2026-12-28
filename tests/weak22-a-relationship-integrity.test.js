import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  introducePartnerProspect, moveInTogetherCohabitation, proposeEngagement,
  celebrateWedding, engagementConsentStanding, initiateDivorce, proposalGate,
} from '../src/systems/marriageFamilyEngine.js';
import {
  playerAffairAction, playerAffairQuote, playerAffairStanding,
  tickRelationshipProgression, divorceGroundsFor, fileFamilyCase, relationshipAction,
} from '../src/systems/relationshipProgression.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const life = (country = 'usa', seed = 1, year = 2026) => {
  const s = createNewLifeState({ country, seed, gender: 'm', birthYear: year - 30 });
  ensureExtendedState(s);
  s.year = year; s.month = 6; s.player.age = 30; s.money.cash = 500000;
  s.activeScene = null; s.sceneQueue = [];
  s.career.employed = true; s.career.job = { title: 'Accountant' };
  return s;
};
const advance = (s, months = 1) => { s.month += months; while (s.month > 12) { s.month -= 12; s.year++; } };
const marry = (s, traits = {}) => {
  const sp = createPerson(s, { gender: 'f', age: 30, role: 'spouse', nationality: s.country, residenceCountry: s.country, traits });
  s.people[sp.id] = sp; s.relations.spouseIds = [sp.id];
  sp.rel.trust = 75; sp.rel.affection = 75; sp.rel.resentment = 5;
  sp.relationshipProgress = { stage: 'together' };
  return sp;
};
/* The other person can refuse; a refusal waits two months, so meeting
   may take a few approaches. Each approach is measured for its charge. */
const meetAffair = (s, channel = 'social') => {
  for (let i = 0; i < 24; i++) {
    const before = s.money.cash;
    const r = playerAffairAction(s, 'meet', channel);
    if (r.ok) return { ...r, charged: before - s.money.cash };
    assert.equal(s.money.cash, before, 'a refused approach charges nothing');
    advance(s, 2);
  }
  return null;
};
const journalText = s => (s.journal || []).map(j => j.text || '').join('\n');

/* No commitment, no affair: single, lawful polygamy, era and cash gates
   all refuse in whole sentences and create nobody. */
{
  const single = life();
  assert.equal(playerAffairAction(single, 'meet').msg,
    'You are not committed to anyone. Meeting someone new is ordinary dating, on the meeting buttons above.',
    'a single player is sent to ordinary dating, not a secret');
  assert.equal(single.relationshipIntegrity, undefined, 'no affair record is invented for a single player');

  const poly = life('egy', 3); poly.player.religion = 'muslim'; marry(poly);
  assert.equal(playerAffairStanding(poly).reason,
    'The law here allows you another wife openly. Use the meeting buttons above; a secret arrangement is not the lawful path.',
    'where a second wife is lawful, the secret path is refused in favour of the open one');

  const old = life('usa', 3, 1970); marry(old);
  assert.equal(playerAffairAction(old, 'meet', 'app').msg,
    'There are no dating apps in 1970. Meet through friends or work.',
    'a dating app affair in 1970 is refused with the era named');
  assert.equal(playerAffairAction(old, 'meet', 'family_intro').msg,
    'Meet through friends or work, or on a dating app where the era has them. Family introductions are not a door to a secret.',
    'a family introduction is not a channel to a secret relationship');

  const broke = life(); marry(broke); broke.money.cash = 0;
  const peopleBefore = Object.keys(broke.people).length;
  assert.equal(playerAffairAction(broke, 'meet').msg,
    'An evening out costs 182 USD (modelled) and you hold 0 USD in cash. Nothing was arranged and nothing was charged.',
    'with no cash the meeting is refused at the quoted price, never free');
  assert.equal(Object.keys(broke.people).length, peopleBefore, 'the refused meeting creates no person');
}

/* A refusal is recorded and cannot be rerolled inside two months. */
{
  let declined = null;
  for (let seed = 1; seed <= 40 && !declined; seed++) {
    const s = life('usa', seed); const sp = marry(s);
    const r = playerAffairAction(s, 'meet');
    if (r.declined) declined = [s, sp, r];
  }
  assert.ok(declined, 'someone approached by a married player says no');
  const [s, sp, r] = declined;
  assert.equal(r.msg, `${r.person.firstName} said no. They knew you are married to ${sp.firstName}, and that was the end of it.`,
    'the refusal names the marriage it refused to betray');
  assert.equal(playerAffairAction(s, 'meet').msg,
    'The last person you approached said no. Give it 2 more months.',
    'a second approach in the same month is refused with the wait named');
  advance(s, 2);
  assert.notEqual(playerAffairStanding(s).reason,
    'The last person you approached said no. Give it 2 more months.',
    'two months after a refusal the wait is over');
}

/* Meet and continue: quote equals charge both times, the record names
   the commitment, one meeting a month, and ending in secret stays secret. */
{
  const s = life('usa', 5); const sp = marry(s);
  const quote = playerAffairQuote(s);
  assert.equal(quote.modelled, true, 'the evening cost is labelled modelled');
  const met = meetAffair(s);
  assert.ok(met, 'a married player can meet someone in secret');
  assert.equal(met.charged, quote.cost, 'the cash taken for the first evening equals the quote');
  const a = s.relationshipIntegrity.playerAffair;
  assert.equal(a.status, 'hidden', 'the affair starts hidden');
  assert.deepEqual(a.committedTo, [{ id: sp.id, kind: 'spouse' }],
    'the record names the spouse the affair betrays');
  assert.equal(a.meetings, 1, 'the first meeting is on the record');
  assert.equal(a.spentLocal, quote.cost, 'the money spent is on the record');
  assert.equal(playerAffairAction(s, 'continue').msg,
    `You already met ${met.person.firstName} this month.`,
    'a second meeting in the same month is refused');
  advance(s);
  const before = s.money.cash;
  const cont = playerAffairAction(s, 'continue');
  assert.equal(cont.ok, true, 'continuing next month works');
  assert.equal(before - s.money.cash, playerAffairQuote(s).cost,
    'the cash taken for continuing equals the quote');
  assert.equal(a.meetings, 2, 'the second meeting is on the record');
  assert.equal(playerAffairAction(s, 'end').msg, `You ended things with ${met.person.firstName}.`,
    'ending the affair answers in a whole sentence');
  assert.equal(a.status, 'ended', 'the affair record ends');
  assert.equal(a.endedReason, 'player_ended', 'the ending reason is recorded');
  assert.equal(s.relationshipIntegrity.history[0].meetings, 2,
    'the ended affair is kept in the history with its meetings');
  assert.equal(sp.rel.trust, 75, 'an affair nobody knew about takes no trust from the spouse');
  assert.ok(journalText(s).includes('Nobody else ever knew'),
    'the journal records that the ended affair stayed secret');
}

/* Discovery is evidence and suspicion, not a timer: suspected first,
   discovered at varying months, evidence and reaction on the record. */
{
  const found = [];
  for (let seed = 1; seed <= 20; seed++) {
    const s = life('usa', seed); const sp = marry(s);
    const met = meetAffair(s);
    assert.ok(met, 'the sample affair begins');
    let suspectedAt = null, discoveredAt = null;
    for (let i = 1; i <= 24 && !discoveredAt; i++) {
      advance(s);
      if (i % 2 === 0) playerAffairAction(s, 'continue');
      tickRelationshipProgression(s);
      const a = s.relationshipIntegrity.playerAffair;
      if (a.status === 'suspected' && suspectedAt == null) suspectedAt = i;
      if (a.status === 'discovered') discoveredAt = i;
    }
    assert.ok(discoveredAt, 'a continued affair is eventually discovered');
    assert.ok(suspectedAt != null && suspectedAt < discoveredAt,
      'suspicion comes before discovery, not in the same month');
    const a = s.relationshipIntegrity.playerAffair;
    assert.ok(a.evidence.length >= 2, 'evidence accumulated before discovery');
    assert.ok(a.knownBy.includes(sp.id), 'the spouse is recorded as knowing');
    assert.ok(a.reactionBy[sp.id], 'the spouse reaction is recorded');
    found.push(discoveredAt);
  }
  assert.ok(new Set(found).size > 2, 'discovery months vary across lives instead of landing on one timer');
}

/* Confession to a proud, traditional spouse: she separates, grounds are
   recorded, knowledge spreads one named person a month, and she files
   on those grounds after three months apart. */
{
  const s = life('usa', 5);
  const sp = marry(s, { pride: 95, traditionalism: 95, warmth: 10 });
  const met = meetAffair(s);
  advance(s); playerAffairAction(s, 'continue');
  const confessed = playerAffairAction(s, 'confess');
  assert.equal(confessed.msg, `You confessed. ${sp.firstName} now knows about ${met.person.firstName}.`,
    'the confession answers naming both people');
  assert.equal(sp.relationshipProgress.stage, 'separated',
    'a proud spouse separates after the confession');
  assert.equal(sp.relationshipProgress.separatedBy, 'spouse', 'the separation is hers on the record');
  assert.equal(sp.relationshipProgress.separationReason, 'player_affair',
    'the separation reason is the affair');
  const grounds = divorceGroundsFor(s, sp.id);
  assert.equal(grounds[0].kind, 'adultery_player', 'the player affair is the first recorded ground');
  assert.equal(grounds[0].label,
    `${sp.firstName} knows you had an affair, because you confessed it; that is recorded as grounds.`,
    'the ground is stated in a whole sentence');
  const knownAtConfession = s.relationshipIntegrity.playerAffair.knownBy.length;
  advance(s); tickRelationshipProgression(s);
  assert.equal(s.relationshipIntegrity.playerAffair.knownBy.length, knownAtConfession + 1,
    'knowledge spreads to exactly one more named person in a month');
  const told = s.people[s.relationshipIntegrity.playerAffair.knownBy.at(-1)];
  assert.ok(journalText(s).includes(`Word reached ${told.firstName} about the affair`),
    'the spread names who was told in the journal');
  advance(s, 3); tickRelationshipProgression(s);
  const court = sp.relationshipProgress.courtCase;
  assert.ok(court, 'the separated spouse files after three months with trust still broken');
  assert.equal(court.filedBy, 'spouse', 'the case records that she filed it');
  assert.equal(court.grounds[0].kind, 'adultery_player',
    'the filed case carries the affair as its recorded ground');
  assert.ok(journalText(s).includes(`Divorce case filed in USA by ${sp.firstName}.`),
    'the journal says who filed the case');
}

/* The divorce plan card states the recorded grounds and keeps the
   no-money-penalty rule in the same breath. */
{
  const s = life('usa', 5);
  const sp = marry(s, { pride: 95, traditionalism: 95, warmth: 10 });
  meetAffair(s); playerAffairAction(s, 'confess');
  initiateDivorce(s, sp.id, 'standard', {});
  const card = s.activeScene || s.sceneQueue[0];
  assert.ok(card.text.includes(
    `Cheating adds no money penalty. Grounds on the record: ${sp.firstName} knows you had an affair, because you confessed it; that is recorded as grounds.`),
    'the divorce card names the grounds and the no-penalty rule together');
  const filed = fileFamilyCase(s, sp.id, 'standard', {});
  assert.equal(filed.ok, true, 'filing the case works');
  assert.equal(sp.relationshipProgress.courtCase.filedBy, 'player',
    'a player filing is recorded as the player filing');
  assert.equal(sp.relationshipProgress.courtCase.grounds[0].kind, 'adultery_player',
    'a player filing still records the affair ground honestly');
}

/* A warm spouse stays and demands it end; continuing after confession
   is a second betrayal on the record; ending then helps a little. */
{
  const s = life('usa', 6);
  const sp = marry(s, { pride: 20, traditionalism: 20, warmth: 95 });
  meetAffair(s);
  playerAffairAction(s, 'confess');
  assert.notEqual(sp.relationshipProgress.stage, 'separated',
    'a warm spouse does not separate over a confessed affair');
  const trustAfterConfession = sp.rel.trust;
  advance(s);
  assert.equal(playerAffairAction(s, 'continue').ok, true,
    'continuing after confession is possible and recorded as such');
  assert.ok(sp.rel.trust < trustAfterConfession,
    'continuing after confession takes more trust');
  assert.ok(s.relationshipIntegrity.playerAffair.evidence.some(e => e.kind === 'continued_after_known'),
    'continuing after it is known is its own evidence record');
  const trustBeforeEnd = sp.rel.trust;
  playerAffairAction(s, 'end');
  assert.equal(sp.rel.trust, trustBeforeEnd + 3,
    'ending a known affair returns a little trust, not all of it');
  const knownAfterEnd = s.relationshipIntegrity.playerAffair.knownBy.length;
  advance(s); tickRelationshipProgression(s);
  assert.equal(s.relationshipIntegrity.playerAffair.knownBy.length, knownAfterEnd + 1,
    'word keeps spreading after a known affair ends; ending it un-tells nobody');
}

/* Cohabitation: discovery moves the partner out, moving back in is
   refused while the affair continues, and allowed once it has ended
   and trust is rebuilt. */
{
  const s = life('usa', 8); s.housing.mode = 'rented';
  const met = introducePartnerProspect(s, 'social');
  met.partner.courtship.startedAt = s.year * 12 + s.month - 6;
  met.partner.rel.affection = 85; met.partner.rel.trust = 85;
  met.partner.traits = { ...met.partner.traits, pride: 95, traditionalism: 95, warmth: 10 };
  assert.equal(moveInTogetherCohabitation(s).ok, true, 'the partner moves in first');
  meetAffair(s);
  advance(s); playerAffairAction(s, 'continue');
  playerAffairAction(s, 'confess');
  assert.equal(met.partner.relationLabel, 'Romantic Partner',
    'the live-in partner moves out after the confession');
  assert.equal(met.partner.householdWith, met.partner.id,
    'the moved-out partner keeps their own household on the record');
  assert.equal(moveInTogetherCohabitation(s).msg,
    `${met.partner.firstName} knows about the affair and will not move in while it continues. End it first.`,
    'moving back in is refused in those words while the affair continues');
  playerAffairAction(s, 'end');
  met.partner.rel.affection = 85; met.partner.rel.trust = 85;
  assert.equal(moveInTogetherCohabitation(s).ok, true,
    'once the affair has ended and trust is rebuilt, moving in works again');
}

/* Engagement: a known affair is a named strain on consent, the wedding
   refuses while it continues, and ending it lightens but does not erase
   the strain. A dating partner who knows cannot be proposed to either. */
{
  const s = life('egy', 7);
  const met = introducePartnerProspect(s, 'family_intro');
  advance(s, 3);
  assert.equal(proposeEngagement(s, 'standard', true).ok, true, 'the engagement is agreed');
  s.housing.mode = 'rent';
  meetAffair(s);
  advance(s);
  playerAffairAction(s, 'confess');
  const standing = engagementConsentStanding(s);
  const betrayal = standing.reasons.find(r => r.id === 'betrayal');
  assert.ok(betrayal, 'the consent standing names the betrayal');
  assert.equal(betrayal.line, 'the affair is known and has not ended',
    'the betrayal strain is stated in plain words');
  assert.equal(betrayal.points, 6, 'a continuing known affair weighs six points on consent');
  advance(s, 2);
  assert.equal(celebrateWedding(s, 'family_home').msg,
    `${met.partner.firstName} knows about the affair and will not marry you while it continues. End it first.`,
    'the wedding refuses on top of a known continuing affair');
  playerAffairAction(s, 'end');
  const after = engagementConsentStanding(s).reasons.find(r => r.id === 'betrayal');
  assert.equal(after.line, 'the affair is over, but it happened during this engagement',
    'an ended affair still reads on consent, in softer words');
  assert.equal(after.points, 3, 'an ended affair weighs half as much on consent');

  const dating = life('usa', 9);
  const dm = introducePartnerProspect(dating, 'social');
  dm.partner.traits = { ...dm.partner.traits, pride: 20, traditionalism: 20, warmth: 95 };
  meetAffair(dating);
  playerAffairAction(dating, 'confess');
  assert.equal(proposalGate(dating, dm.partner).reason,
    `${dm.partner.firstName} knows about the affair. End it and rebuild trust before proposing.`,
    'the proposal button locks with the affair named');
}

/* A dating partner with no patience ends the courtship on the record. */
{
  const s = life('usa', 9);
  const met = introducePartnerProspect(s, 'social');
  met.partner.traits = { ...met.partner.traits, pride: 98, traditionalism: 98, warmth: 5 };
  meetAffair(s);
  advance(s); playerAffairAction(s, 'continue');
  advance(s); playerAffairAction(s, 'continue');
  playerAffairAction(s, 'confess');
  assert.equal(s.relations.partnerId, null, 'the betrayed dating partner leaves');
  assert.equal(met.partner.role, 'ex_partner', 'they are a former partner on the record');
  assert.equal(met.partner.courtship.endedReason, 'player_affair',
    'the courtship ending reason is the affair');
}

/* Neglect ends it too, and the end of the commitment ends the secret. */
{
  const s = life('usa', 5); marry(s);
  meetAffair(s);
  advance(s, 4); tickRelationshipProgression(s);
  assert.equal(s.relationshipIntegrity.playerAffair.status, 'ended',
    'four months without meeting ends the secret relationship');
  assert.equal(s.relationshipIntegrity.playerAffair.endedReason, 'drifted',
    'the drift ending is recorded as drift');

  const widowed = life('usa', 5); const sp = marry(widowed);
  meetAffair(widowed);
  sp.alive = false; widowed.relations.spouseIds = [];
  advance(widowed); tickRelationshipProgression(widowed);
  assert.equal(widowed.relationshipIntegrity.playerAffair.endedReason, 'commitment_ended',
    'when the commitment ends, the secret ends with it');
  assert.equal(widowed.relations.partnerId, null,
    'the affair partner does not become a partner by itself');
}

/* The spouse's side, residuals: confession instead of discovery,
   discussing it softer, asking them to end it as their choice, and
   knowledge spreading after it is discussed. */
{
  let confessed = null;
  for (let seed = 1; seed <= 60 && !confessed; seed++) {
    const s = life('gbr', seed); const sp = marry(s);
    sp.rel.trust = 60; sp.rel.affection = 60;
    sp.relationshipProgress.affair = { startedAt: s.year * 12 + s.month, status: 'hidden', evidence: [], knownBy: [] };
    for (let i = 0; i < 12; i++) {
      advance(s); tickRelationshipProgression(s);
      if (sp.relationshipProgress.affair.status === 'confessed') { confessed = [s, sp]; break; }
      if (sp.relationshipProgress.affair.status !== 'hidden') break;
    }
  }
  assert.ok(confessed, 'a spouse in a recovering marriage can confess instead of being found out');
  const [s, sp] = confessed;
  assert.equal(sp.relationshipProgress.affair.evidence[0].kind, 'confession',
    'the confession is the evidence on the record');
  assert.deepEqual(sp.relationshipProgress.affair.knownBy, ['player'],
    'only the player knows at confession');
  assert.equal(relationshipAction(s, sp.id, 'discuss').msg, 'Affair discussed · Trust −14',
    'discussing a confessed affair costs less trust than a discovered one');
  const knownBefore = sp.relationshipProgress.affair.knownBy.length;
  advance(s); tickRelationshipProgression(s);
  assert.equal(sp.relationshipProgress.affair.knownBy.length, knownBefore + 1,
    'knowledge of the spouse affair spreads one named person a month');
  sp.traits = { ...sp.traits, reliability: 98 };
  sp.rel.trust = 95; sp.rel.affection = 95; sp.rel.resentment = 0;
  assert.equal(relationshipAction(s, sp.id, 'ask-end-affair').msg,
    `${sp.firstName} agreed to end the affair.`,
    'a loyal spouse who still trusts agrees to end the affair when asked');
  assert.equal(sp.relationshipProgress.affair.status, 'ended', 'the spouse affair ends');
  assert.equal(sp.relationshipProgress.affair.endedReason, 'spouse_ended_when_asked',
    'the ending is recorded as their agreement');

  const refusing = life('gbr', 4); const rsp = marry(refusing);
  rsp.traits = { ...rsp.traits, reliability: 5 };
  rsp.rel.trust = 10; rsp.rel.affection = 10; rsp.rel.resentment = 90;
  rsp.relationshipProgress.affair = { startedAt: refusing.year * 12 + refusing.month - 6, status: 'discussed', evidence: [], knownBy: ['player'] };
  assert.equal(relationshipAction(refusing, rsp.id, 'ask-end-affair').msg,
    `${rsp.firstName} would not promise to end the affair.`,
    'a spouse with no trust left refuses to promise');
  assert.equal(rsp.relationshipProgress.affair.status, 'discussed',
    'the refused affair does not end by button');
  assert.ok(Number.isFinite(rsp.relationshipProgress.affair.refusedToEndAt),
    'the refusal is on the record');
  const grounds = divorceGroundsFor(refusing, rsp.id);
  assert.equal(grounds[0].kind, 'adultery_spouse',
    'the spouse affair is recorded as grounds on their side');
}

/* Spouse discovery leaves evidence; old saves invent nothing and a
   partial record starts its clock at load. */
{
  let discovered = null;
  for (let seed = 1; seed <= 40 && !discovered; seed++) {
    const s = life('gbr', seed); const sp = marry(s);
    sp.rel.trust = 40; sp.rel.affection = 40;
    sp.relationshipProgress.affair = { startedAt: s.year * 12 + s.month, status: 'hidden', evidence: [], knownBy: [] };
    for (let i = 0; i < 24; i++) {
      advance(s); tickRelationshipProgression(s);
      if (sp.relationshipProgress.affair.status === 'discovered') { discovered = [s, sp]; break; }
    }
  }
  assert.ok(discovered, 'a spouse affair is still discovered as before');
  const [, sp] = discovered;
  assert.ok(['messages', 'seen_together', 'told_by_someone', 'ledger']
    .includes(sp.relationshipProgress.affair.evidence[0].kind),
    'discovery records how it came out');
  assert.deepEqual(sp.relationshipProgress.affair.knownBy, ['player'],
    'discovery starts with only the player knowing');

  const oldSave = life('usa', 5); const osp = marry(oldSave);
  assert.equal(playerAffairStanding(oldSave).affair, null,
    'an old save with no integrity record has no affair');
  osp.rel.trust = 40; osp.rel.affection = 40;
  osp.relationshipProgress.affair = { status: 'hidden' };
  advance(oldSave); tickRelationshipProgression(oldSave);
  assert.equal(osp.relationshipProgress.affair.startedAtRecorded, false,
    'a spouse affair with no start date starts its clock at load, not in an invented past');
  assert.deepEqual(osp.relationshipProgress.affair.knownBy, [],
    'no knowledge is invented for the old record');

  const partial = life('usa', 5); marry(partial);
  const other = createPerson(partial, { gender: 'f', age: 29, role: 'friend' });
  partial.people[other.id] = other;
  partial.relationshipIntegrity = { playerAffair: { personId: other.id } };
  advance(partial); tickRelationshipProgression(partial);
  const pa = partial.relationshipIntegrity.playerAffair;
  assert.equal(pa.status, 'hidden', 'a partial player affair record reads as hidden');
  assert.equal(pa.startedAtRecorded, false, 'its clock starts at load');
  assert.deepEqual(pa.knownBy, [], 'nobody is invented as knowing');
}

/* The panel shows the doors with their price, then the secret with its
   status and the confess/end choices; the spouse card offers asking. */
{
  const s = life('usa', 5); const sp = marry(s);
  let html = renderPeopleTabHtml(s, { peopleSub: 'marriage' });
  assert.ok(html.includes('Meet someone in secret through friends or work · evening 182 USD modelled'),
    'the secret meeting door prints its modelled price');
  assert.ok(html.includes(`You are committed to ${sp.firstName}.`),
    'the panel names the commitment it would betray');
  const met = meetAffair(s);
  html = renderPeopleTabHtml(s, { peopleSub: 'marriage' });
  assert.ok(html.includes(`Secret relationship with ${met.person.fullName}`),
    'the panel names the secret relationship for the player');
  assert.ok(html.includes('Nobody else knows yet.'),
    'the panel states the secrecy plainly');
  assert.ok(html.includes(`Confess to ${sp.firstName}`),
    'the confess choice names the spouse');
  assert.ok(html.includes('End it'), 'the end choice is on the panel');

  sp.relationshipProgress.affair = { startedAt: 1, status: 'discussed', evidence: [{ kind: 'messages', at: 1, strength: 80, knownBy: ['player'] }], knownBy: ['player'] };
  html = renderPeopleTabHtml(s, { peopleSub: 'marriage' });
  assert.ok(html.includes(`Ask ${sp.firstName} to end the affair`),
    'the spouse card offers asking them to end their affair');
  assert.ok(html.includes('Evidence on the record: messages.'),
    'the spouse card prints the evidence kind');
}

console.log('weak22-a relationship integrity: player affair meet/continue/confess/end with quote=charge and refusal wait, evidence/suspicion/discovery spread, spouse reaction and recorded divorce grounds with spouse filing, cohabitation/engagement/dating interactions, spouse confession/ask-to-end/spread, old-save guards and panel all pass.');
