import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { introducePartnerProspect, moveInTogetherCohabitation, maybeNpcRelationshipOpportunity } from '../src/systems/marriageFamilyEngine.js';
import { courtshipAction, courtshipCompatibility, courtshipDateQuote, reconnectCourtship } from '../src/systems/courtshipLife.js';
import { tickRelationshipProgression } from '../src/systems/relationshipProgression.js';

const life = (country = 'usa', seed = 1, year = 2026, age = 30, gender = 'm') => {
  const s = createNewLifeState({ country, seed, gender, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.month = 6; s.player.age = age; s.money.cash = 100000;
  s.activeScene = null; s.sceneQueue = [];
  return s;
};
const advance = (s, months) => { s.month += months; while (s.month > 12) { s.month -= 12; s.year++; } };

/* The reroll farm is closed: ending a courtship and meeting someone new
   in the same month no longer works, and the refusal names the wait. */
{
  const s = life();
  const first = introducePartnerProspect(s, 'social');
  assert.equal(first.ok, true, 'the first introduction meets a partner');
  assert.equal(courtshipAction(s, first.partner.id, 'end').ok, true, 'the player can end the courtship');
  const reroll = introducePartnerProspect(s, 'social');
  assert.equal(reroll.ok, false, 'a new introduction in the same month as the breakup is refused');
  assert.equal(reroll.msg, 'Your last courtship ended recently. Give it 2 more months before meeting someone new.',
    'the refusal sentence names the two-month wait');
  advance(s, 2);
  assert.equal(introducePartnerProspect(s, 'social').ok, true, 'two months after the breakup a new introduction is allowed again');
}

/* Channels are real: no dating apps before 2012, no invented channel,
   and an app meeting in its era is recorded as one. */
{
  const old = life('usa', 3, 1970);
  assert.equal(introducePartnerProspect(old, 'app').msg,
    'There are no dating apps in 1970. Meet through friends, work or family.',
    'a dating app in 1970 is refused with the era named');
  assert.equal(old.relations.partnerId, null, 'the refused app meeting creates no partner');
  assert.equal(introducePartnerProspect(old, 'carrier_pigeon').msg,
    'Meet through friends, a family introduction, or a dating app.',
    'an invented channel is refused instead of silently becoming a social meeting');
  const now = life('usa', 3, 2026);
  const met = introducePartnerProspect(now, 'app');
  assert.equal(met.ok, true, 'a dating app meeting works in 2026');
  assert.equal(met.partner.metChannel, 'app', 'the app meeting is recorded on the partner record');
}

/* Compatibility is one modelled score read from both records, and the
   starting affection and chemistry follow it instead of a flat 70. */
{
  const s = life();
  const met = introducePartnerProspect(s, 'social');
  const fit = courtshipCompatibility(s, met.partner);
  assert.equal(fit.modelled, true, 'the compatibility score is labelled modelled');
  assert.equal(met.partner.courtship.compatibilityAtMeet, fit.score,
    'the score at the meeting is the same score the compatibility owner computes now');
  assert.ok(met.partner.rel.affection < 70, 'starting affection is no longer a flat 70 for every partner');
  const twin = { ...met.partner, traits: { ...s.player.traits }, religion: s.player.religion, age: s.player.age };
  const opposite = { ...met.partner, traits: { warmth: 100 - s.player.traits.warmth, traditionalism: 100 - s.player.traits.traditionalism, materialism: 100 - s.player.traits.materialism, ambition: 100 - s.player.traits.ambition }, religion: 'other-faith', age: s.player.age + 25 };
  assert.ok(courtshipCompatibility(s, twin).score > courtshipCompatibility(s, opposite).score + 30,
    'a partner who matches the player on traits, faith and age scores far above an opposite');
}

/* The other person can say no: a traditional family introduction where
   the player's name is badly damaged ends at the meeting, with no
   couple record and no instant reroll. */
{
  let declined = null;
  for (let seed = 1; seed <= 30 && !declined; seed++) {
    const s = life('egy', seed);
    s.values.integrity = 5;
    const r = introducePartnerProspect(s, 'family_intro');
    if (r.declined) declined = [s, r];
  }
  assert.ok(declined, 'a badly damaged name is declined by a traditional family introduction');
  const [s, r] = declined;
  assert.equal(s.relations.partnerId, null, 'a declined introduction leaves the player single');
  assert.equal(s.marriage.couples.length, 0, 'a declined introduction opens no couple record');
  assert.equal(r.partner.courtship.endedReason, 'declined_introduction', 'the decline is on the courtship record');
  assert.equal(introducePartnerProspect(s, 'social').ok, false, 'a decline cannot be rerolled in the same month');
}

/* Date quote equals charge, the split bill is the partner's recorded
   choice, and tight cash becomes a walk at smaller gain, not a free date. */
{
  const s = life();
  const met = introducePartnerProspect(s, 'social');
  const quote = courtshipDateQuote(s, met.partner);
  assert.equal(quote.modelled, true, 'the date cost is labelled modelled');
  assert.ok(quote.playerCost > 0, 'a date out has a quoted cost');
  const before = s.money.cash;
  const done = courtshipAction(s, met.partner.id, 'time');
  assert.equal(done.ok, true, 'making time together works');
  assert.equal(before - s.money.cash, quote.playerCost, 'the cash taken for the date equals the quoted player share');
  assert.equal(courtshipAction(s, met.partner.id, 'time').ok, false, 'a second paid date in the same month is refused');

  const broke = life('usa', 4);
  const met2 = introducePartnerProspect(broke, 'social');
  broke.money.cash = 0;
  const walkQuote = courtshipDateQuote(broke, met2.partner);
  assert.equal(walkQuote.playerCost, 0, 'with no cash the quoted date cost is zero');
  assert.equal(walkQuote.lowCost, true, 'with no cash the quote is the low-cost walk');
  const affBefore = met2.partner.rel.affection;
  assert.equal(courtshipAction(broke, met2.partner.id, 'time').ok, true, 'the walk still counts as time together');
  assert.equal(met2.partner.rel.affection - affBefore, 2, 'the walk earns the smaller gain, not the paid-date gain');
  assert.equal(broke.money.cash, 0, 'the walk charges nothing');
}

/* A breakup lands on the other person and on the family list, and it
   is remembered when they are asked to meet again. */
{
  const s = life('egy', 11);
  const met = introducePartnerProspect(s, 'family_intro');
  assert.ok(s.relations.inLawIds.includes(met.partner.waliId), 'the partner father stands in the family list during the courtship');
  met.partner.courtship.startedAt = s.year * 12 + s.month - 24;
  const aff = met.partner.rel.affection, res = met.partner.rel.resentment || 0;
  assert.equal(courtshipAction(s, met.partner.id, 'end').ok, true, 'the player ends a two-year courtship');
  assert.ok(met.partner.rel.affection < aff, 'ending a two-year courtship lowers the former partner affection');
  assert.ok(met.partner.rel.resentment > res, 'ending a two-year courtship leaves resentment on the record');
  assert.equal(s.relations.inLawIds.includes(met.partner.waliId), false,
    'the former partner father leaves the family list when the courtship ends');
  advance(s, 6);
  met.partner.rel.trust = 90; met.partner.rel.affection = 90; met.partner.rel.resentment = 80;
  const again = reconnectCourtship(s, met.partner.id);
  assert.equal(again.msg, 'They do not want to start again.', 'high resentment refuses a reconnection even with trust and affection restored');
  assert.equal(s.relations.partnerId, null, 'the refused reconnection leaves the player single');
}

/* Age logic: an old partner is retired, and no father of 106 is created. */
{
  let sawPartner = false;
  for (let seed = 1; seed <= 10; seed++) {
    const s = life('egy', seed, 2026, 80);
    const r = introducePartnerProspect(s, 'family_intro');
    if (!r.ok) continue;
    sawPartner = true;
    assert.equal(r.partner.career.monthlyIncomeNative, 0, 'a partner in their late seventies draws no salary');
    assert.equal(r.partner.career.title, 'Retired', 'a partner in their late seventies is titled retired');
    const wali = r.partner.waliId ? s.people[r.partner.waliId] : null;
    assert.ok(!wali || wali.age <= 85, 'no guardian older than 85 is created');
  }
  assert.ok(sawPartner, 'an 80-year-old can still meet a partner');
}

/* Moving in needs the partner consent and cannot be farmed by tapping. */
{
  const s = life();
  s.housing.mode = 'rented';
  const met = introducePartnerProspect(s, 'social');
  assert.equal(moveInTogetherCohabitation(s).ok, false, 'moving in during the first month is refused');
  met.partner.courtship.startedAt = s.year * 12 + s.month - 6;
  met.partner.rel.affection = 20; met.partner.rel.trust = 20;
  assert.equal(moveInTogetherCohabitation(s).msg,
    `${met.partner.firstName} is not ready to move in together. Spend time together first.`,
    'a partner at low affection and trust refuses to move in, in a whole sentence');
  met.partner.rel.affection = 80; met.partner.rel.trust = 80;
  assert.equal(moveInTogetherCohabitation(s).ok, true, 'a settled partner agrees to move in');
  const aff = met.partner.rel.affection;
  assert.equal(moveInTogetherCohabitation(s).ok, false, 'moving in together a second time is refused');
  assert.equal(met.partner.rel.affection, aff, 'the refused second tap grants no affection');
}

/* The partner raising marriage and being refused ends the courtship on
   the record, not just the partner pointer. */
{
  const s = life();
  const met = introducePartnerProspect(s, 'social');
  met.partner.courtship.startedAt = s.year * 12 + s.month - 14;
  met.partner.rel.affection = 90;
  let scene = null;
  for (let i = 0; i < 60 && !scene; i++) {
    s.activeScene = null; s.sceneQueue = []; s.marriage.npcOpportunityCooldownUntil = 0;
    if (maybeNpcRelationshipOpportunity(s)) scene = s.activeScene || s.sceneQueue[0];
  }
  assert.ok(scene, 'a settled partner eventually raises marriage');
  scene.choices[2].effect(s);
  assert.equal(s.relations.partnerId, null, 'refusing marriage clears the partner');
  assert.equal(met.partner.role, 'ex_partner', 'refusing marriage makes them a former partner on the record');
  assert.equal(s.marriage.couples[0].stage, 'ended', 'refusing marriage ends the couple record');
}

/* A hidden affair is not discovered on a fixed two-month timer, a
   recovered marriage can end it in secret, and discovery still comes. */
{
  const mk = (seed) => {
    const s = life('gbr', seed);
    const sp = createPerson(s, { gender: 'f', age: 30, role: 'spouse', nationality: 'gbr', residenceCountry: 'gbr' });
    s.people[sp.id] = sp; s.relations.spouseIds = [sp.id];
    sp.rel.trust = 40; sp.rel.affection = 40;
    sp.relationshipProgress = { stage: 'together', affair: { startedAt: s.year * 12 + s.month, status: 'hidden' } };
    return [s, sp];
  };
  const discoveryMonths = [];
  for (let seed = 1; seed <= 40; seed++) {
    const [s, sp] = mk(seed);
    let found = null;
    for (let i = 1; i <= 36 && !found; i++) {
      advance(s, 1); tickRelationshipProgression(s);
      if (sp.relationshipProgress.affair.status === 'discovered') found = i;
    }
    discoveryMonths.push(found);
  }
  assert.ok(discoveryMonths.every(m => m != null), 'every hidden affair in the sample is eventually discovered');
  assert.ok(new Set(discoveryMonths).size > 3, 'discovery months vary instead of landing on one fixed timer');
  assert.ok(discoveryMonths.some(m => m !== 2), 'discovery is not always at exactly two months');

  const [s, sp] = mk(9);
  sp.rel.trust = 80; sp.rel.affection = 80;
  advance(s, 1); tickRelationshipProgression(s);
  assert.equal(sp.relationshipProgress.affair.status, 'ended',
    'a marriage recovered to high trust and affection ends the hidden affair in secret');
  assert.equal(sp.rel.trust, 80, 'the secretly ended affair takes no trust the player never knew about');
}

/* Old saves: a partner with no courtship record and no met channel
   still quotes a date and makes time without invented history. */
{
  const s = life();
  const met = introducePartnerProspect(s, 'social');
  delete met.partner.courtship; delete met.partner.metChannel;
  const quote = courtshipDateQuote(s, met.partner);
  assert.ok(quote.playerCost > 0, 'an old-save partner still gets a date quote');
  assert.equal(courtshipAction(s, met.partner.id, 'time').ok, true, 'an old-save partner can still make time together');
}

console.log('weak17-a: reroll cap, era channels, compatibility, decline, date quote=charge and walk, breakup memory and in-law cleanup, retired partner and no ancient wali, cohabitation consent, NPC-refusal breakup record, affair discovery spread and secret ending, old-save date all pass.');
