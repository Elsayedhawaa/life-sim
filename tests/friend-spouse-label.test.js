import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { introduceNpcPartner, tickNpcAutonomyYearly } from '../src/systems/soulEngine.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

/* A friend's spouse is their own person in the player's circle, not a
   possession of the friend: both a male friend's wife and a female
   friend's husband carry the same label, "Friend of the family". */
function marriedFriendSpouse(friendGender, seed) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed });
  ensureExtendedState(S);
  S.player.age = 33; S.year = 2023; S.month = 6; S.pacing = 'monthly';
  const friend = createPerson(S, {
    role: 'friend', age: 30, gender: friendGender, relationLabel: 'Friend',
    nationality: 'egy', residenceCountry: 'egy', city: S.city
  });
  friend.maritalStatus = 'single'; friend.spouseIds = []; friend.leftHome = true;
  friend.traits.warmth = 85; friend.traits.reliability = 85;
  S.people[friend.id] = friend; S.relations.friendIds = [friend.id];
  const partner = introduceNpcPartner(S, friend);
  ok(partner, 'friend has an introduced partner');
  ok(partner.gender !== friendGender, 'partner is the opposite gender');
  partner.traits.warmth = 85; partner.traits.reliability = 85;
  for (let y = 0; y < 30 && friend.partnerRecord?.stage !== 'married'; y++) {
    S.year++; S.player.age++; friend.age++; partner.age++;
    friend.partnerRecord.bond = 95; partner.partnerRecord.bond = 95;
    friend.career.savingsLocal = 1000000; partner.career.savingsLocal = 1000000;
    tickNpcAutonomyYearly(S);
  }
  ok(friend.partnerRecord?.stage === 'married', 'friend and partner married');
  ok(friend.spouseIds.includes(partner.id), 'spouse link recorded');
  return partner;
}

for (const [friendGender, seed] of [['m', 11], ['f', 23]]) {
  const spouse = marriedFriendSpouse(friendGender, seed);
  assert.equal(spouse.relationLabel, 'Friend of the family',
    `spouse of a ${friendGender === 'm' ? 'male' : 'female'} friend is labelled a friend of the family`);
  checks++;
  ok(spouse.relationLabel !== "Friend's Wife" && spouse.relationLabel !== "Friend's Husband",
    'neither possessive spouse label is produced');
}

console.log(`friend-spouse-label: ${checks} checks passed`);
