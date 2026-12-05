/* v676t - A RENEWAL IS A DECISION LIKE ANY OTHER: IT HOLDS THE MONTH, IT SAYS WHEN THE ANSWER IS DUE, AND IT CANNOT BE LOST.

   A renewal used to live on the property card alone. queueScene could refuse it (the per-life and per-title anti-spam caps),
   and a save that lost the card's snapshot came back with no card while renewalOffered stayed true: his working save carries
   two of those, Sophie Turner at prop_84 and Luke Walker at prop_275, standing with an empty sceneQueue and the month moving
   on regardless. Worse, both carried a reply mark against a key the next term reuses, so even a card that did open had a
   choice that silently did nothing.

   Now: the card is rebuilt from the life (leaseRenewalScene) and is recurring, so the caps cannot eat it; the month the answer
   is due is computed once (leaseRenewalDeadline) and printed in the game's own M/YYYY; reconcileLeaseRenewalScenes guarantees
   one card per standing renewal on load, after any card is set aside, and after any decision is answered; and a renewal and a
   scene waiting at once are both answered before the month moves, neither clearing the other. */
import assert from 'node:assert/strict';
import { openSave, closeScene, SAVE_KEY } from './fixtures/v676o-his-save.mjs';
import { queueScene } from '../src/core/schema.js';
import { resolveActiveSceneChoice, saveGameToStorage, loadGameFromStorage, advanceSingleTurn } from '../src/core/gameLoop.js';
import { renderBottomDockHtml } from '../src/ui/views.js';
import { reconcileLeaseRenewalScenes, leaseRenewalDeadline, leaseRenewalScene, renewLease, tickLandlordMonth } from '../src/systems/propertyLandlord.js';

const dockBlocked = S => /Answer the decision first/.test(renderBottomDockHtml(S, 'life'));
const tenantOf = (S, id) => S.housing.properties.find(p => p.id === id).landlord.tenant.name;

/* ---- his save: two renewals standing, and now two cards ---- */
const S = openSave();
assert.equal(S.year, 1998); assert.equal(S.month, 5);
assert.equal(S.activeScene && S.activeScene.key, 'lease_renew_prop_84_1', 'the first renewal is the open decision');
assert.ok(S.sceneQueue.some(q => q.key === 'lease_renew_prop_275_1'), 'the second is waiting behind it');
assert.ok(dockBlocked(S), 'a waiting renewal holds the month the way a scene does');

/* the deadline, in the game's own words, and the same on the card and on the panel */
const due84 = leaseRenewalDeadline(S, S.housing.properties.find(p => p.id === 'prop_84'));
assert.equal(due84.text, 'Answer before May 1998 closes, or they leave.', 'the answer is due by this month close');
assert.ok(S.activeScene.text.includes(due84.text), 'the card prints it');
assert.ok(!/0 months left/.test(S.activeScene.text), 'and never claims a lease that has already run out');
const due275 = leaseRenewalDeadline(S, S.housing.properties.find(p => p.id === 'prop_275'));
assert.equal(due275.text, due84.text, 'both renewals name the same close');

/* ---- the caps cannot eat it, and a second reconcile adds nothing ---- */
const p275 = S.housing.properties.find(p => p.id === 'prop_275');
const capTitle = `Lease ending, ${p275.name}`;
S.titleCounts[capTitle] = 9; S.sceneCounts[capTitle] = 9;
const built = leaseRenewalScene(S, p275);
assert.equal(built.recurring, true, 'a game-scheduled renewal is recurring, so the anti-spam caps do not apply to it');
assert.equal(reconcileLeaseRenewalScenes(S), 0, 'a second pass queues nothing new');
const all = [S.activeScene, ...S.sceneQueue].filter(Boolean).filter(q => String(q.key).startsWith('lease_renew_'));
assert.equal(all.length, 2, 'one card per standing renewal, never two for one');

/* ---- a renewal and a scene waiting at once: both answered, neither clearing the other ---- */
assert.equal(queueScene(S, {
  key: 'v676t_other_decision', title: 'A different decision, v676t', category: 'life', text: 'x',
  choices: [{ label: 'Yes', effect: st => { st.__v676tOtherAnswered = true; } }]
}), true, 'a scene waits behind the renewal');
assert.equal(resolveActiveSceneChoice(S, 0).ok, true, 'the first renewal is answered');
/* v676t - A TENANT WITH NO PAY TAKES THE NO-PAY ROUTE, NOT A RENEWAL. Answering the first card gives Sophie three months to
   find work. The lease is not renewed at a rent, so no 12-month term is written behind the player and the card is answered
   by the time given, not by a full-rent signature. */
const s84 = S.housing.properties.find(p => p.id === 'prop_84');
assert.equal(s84.landlord.lease.renewalOffered, true, 'the no-pay answer does not sign a renewal');
assert.equal(s84.landlord.tenant.graceMonthsLeft, 3, 'they have three months to find work instead');
assert.equal(s84.landlord.lease.monthsLeft, 0, 'and no 12-month term was written behind the player');
assert.equal(S.activeScene && S.activeScene.key, 'lease_renew_prop_275_1', 'the second renewal takes the slot, so the month stays held');
assert.equal(resolveActiveSceneChoice(S, 0).ok, true, 'the second renewal is answered');
assert.equal(S.activeScene && S.activeScene.key, 'v676t_other_decision', 'and the waiting scene opens rather than being left behind');
assert.ok(dockBlocked(S), 'the month is still held with a decision waiting');
assert.equal(resolveActiveSceneChoice(S, 0).ok, true, 'the scene is answered');
assert.equal(S.__v676tOtherAnswered, true, 'its own effect ran');
assert.equal(S.activeScene, null, 'and only then is the month free');
assert.equal(dockBlocked(S), false, 'Next Month is live again');

/* ---- one month ahead, naming the tenant and the place ---- */
const W = openSave(); closeScene(W);
const p84 = W.housing.properties.find(p => p.id === 'prop_84');
/* v676t - THE WATCH STARTS ON A TERM THAT HAS NOT RUN OUT. His save's standing offer is Sophie's no-pay card, and signing a
   rent she cannot carry is exactly what v676au forbids, so the watch starts from a lease still running: the offer is cleared
   and the term set two months from its end. */
p84.landlord.lease.renewalOffered = false; p84.landlord.lease.renewalWaitFrom = undefined;
p84.landlord.lease.monthsLeft = 2;
const before = W.journal.length;
tickLandlordMonth(W, p84, null);                  /* 2 -> 1: the month before the lease ends */
const warned = W.journal.slice(0, W.journal.length - before).map(j => j.text).filter(t => /ends next month/.test(t));
assert.equal(warned.length, 1, 'the month the lease falls to one month left, one warning is written');
assert.ok(warned[0].includes(tenantOf(W, 'prop_84')), 'naming the tenant');
assert.ok(warned[0].includes(p84.name), 'and the property');
assert.ok(/Answer before June 1998 closes, or they leave\./.test(warned[0]), 'with the month the card will print');
const mid = W.journal.length;
W.month = 6;                                      /* the next month's tick, as the advance would run it */
tickLandlordMonth(W, p84, null);                  /* 1 -> 0: the offer itself */
assert.equal(W.journal.slice(0, W.journal.length - mid).filter(j => /ends next month/.test(j.text)).length, 0, 'and it is not repeated');
const offer = W.activeScene || W.sceneQueue.find(q => q && q.key === 'lease_renew_prop_84_1');
assert.ok(offer, 'the card is waiting');
assert.ok(offer.text.includes('Answer before June 1998 closes, or they leave.'), 'and it prints the same month the warning named');

/* ---- the reply mark from a past term cannot silence this one, and a load keeps the card ---- */
const R = openSave();
assert.equal(R.housing.landlordSceneReplies.lease_renew_prop_84_1, undefined, 'the stale answer on file is cleared');
assert.equal(R.activeScene.key, 'lease_renew_prop_84_1', 'the card is there after the load');
saveGameToStorage(R);
const R2 = loadGameFromStorage();
assert.equal(R2.activeScene && R2.activeScene.key, 'lease_renew_prop_84_1', 'and after a save and reload');
assert.equal(R2.activeScene.choices.length, 2, 'with its two ways out: time to find work, or the tenancy ends');
assert.equal(resolveActiveSceneChoice(R2, 0).ok, true, 'and it answers');
/* v676t - THE NO-PAY ANSWER GIVES TIME, IT DOES NOT SIGN A RENT. A tenant with no pay takes the path the scene already has. */
assert.equal(R2.housing.properties.find(p => p.id === 'prop_84').landlord.tenant.graceMonthsLeft, 3, 'with three months to find work');
assert.equal(R2.housing.properties.find(p => p.id === 'prop_84').landlord.lease.renewalOffered, true, 'and no full-rent term written behind the player');


console.log('v676t a renewal holds the month like a decision: ok');
