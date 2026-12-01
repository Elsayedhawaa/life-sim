// v409: Courts & Crime > Civil & Labor Courts on a clean record must not show a dead
// "Pay for review" button and a red "Nothing to file" error box per row. Unavailable
// claims render one muted line; a real recorded loss still gets the button and the box
// only where a real blocker exists (cash short).
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLifestyleTabHtml } from '../src/ui/views.js';
import { recordCivilLoss } from '../src/systems/civilClaims.js';
import { CIVIL_LAWSUITS } from '../src/data/megaCareerEduMedical.js';

const S = createNewLifeState({ seed: 99, country: 'egy', birthYear: 1990, gender: 'm' });
ensureExtendedState(S);
S.player.age = 30; S.year = 2026; S.money.cash = 500000;

// clean record: no red boxes, no dead buttons, one muted line per suit
const clean = renderLifestyleTabHtml(S, { lifeSub: 'legal' });
assert.ok(!clean.includes('Nothing to file'), 'red Nothing-to-file box still renders');
assert.ok(!clean.includes('Pay for review'), 'dead Pay-for-review button still renders');
assert.ok(!clean.includes('data-action="file-lawsuit"'), 'file-lawsuit button renders with no dispute');
const mutedLines = clean.match(/No dispute on file/g) || [];
assert.equal(mutedLines.length, CIVIL_LAWSUITS.length, `expected one muted line per suit (${CIVIL_LAWSUITS.length}), got ${mutedLines.length}`);
assert.ok(/<span class="muted">No dispute on file<\/span>/.test(clean), 'the line is not muted');

// a recorded loss: the row comes alive with the real fee and the button
recordCivilLoss(S, 'unpaid_wages', 8000, 'Test employer');
const withClaim = renderLifestyleTabHtml(S, { lifeSub: 'legal' });
assert.ok(withClaim.includes('data-action="file-lawsuit"'), 'button missing when a dispute exists');
assert.ok(withClaim.includes('Pay for review'), 'Pay-for-review label missing when a dispute exists');
assert.ok(withClaim.includes('Review 3 mo'), 'review window missing on the live row');
const remaining = withClaim.match(/No dispute on file/g) || [];
assert.equal(remaining.length, CIVIL_LAWSUITS.length - 1, 'other suits keep their quiet line');

// short cash: the button disables and the red box is the cash reason only
S.money.cash = 0;
const broke = renderLifestyleTabHtml(S, { lifeSub: 'legal' });
assert.ok(!broke.includes('Nothing to file'), 'Nothing-to-file box is back');
assert.ok(broke.includes('Not enough cash for the retainer'), 'cash lock reason missing');

// v415: warn when the retainer beats the maximum possible recovery (frozen funds when traced,
// else the recorded loss). The button stays live; the line only tells the truth about the math.
const W = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, gender: 'm' });
ensureExtendedState(W);
W.player.age = 30; W.year = 2026; W.money.cash = 50000;
// deposit suit: 450 USD retainer against a frozen recovery of 100 USD
recordCivilLoss(W, 'deposit', 100, 'Test landlord', { frozenLocal: 100, defendantName: 'Test landlord' });
const warnHtml = renderLifestyleTabHtml(W, { lifeSub: 'legal' });
const WARN = 'Counsel costs more than this claim could recover.';
assert.equal(warnHtml.split(WARN).length - 1, 1, 'fee-beats-recovery warning missing on the deposit row');
assert.ok(warnHtml.includes('data-action="file-lawsuit"'), 'button must stay live while the warning shows');
// a wage loss well above its retainer adds no warning
recordCivilLoss(W, 'unpaid_wages', 10000, 'Test employer', { frozenLocal: 10000, defendantName: 'Test employer' });
const bothHtml = renderLifestyleTabHtml(W, { lifeSub: 'legal' });
assert.equal(bothHtml.split(WARN).length - 1, 1, 'a recovery above the retainer must not warn');

// recovery exactly equal to the retainer: no warning (so a ">" to ">=" change goes red)
const E = createNewLifeState({ seed: 11, country: 'usa', birthYear: 1990, gender: 'm' });
ensureExtendedState(E);
E.player.age = 30; E.year = 2026; E.money.cash = 50000;
recordCivilLoss(E, 'deposit', 450, 'Test landlord', { frozenLocal: 450, defendantName: 'Test landlord' });
const equalHtml = renderLifestyleTabHtml(E, { lifeSub: 'legal' });
assert.equal(equalHtml.split(WARN).length - 1, 0, 'a recovery exactly equal to the retainer must not warn');

// big loss but only 100 frozen: warns, so comparing against the loss instead of the frozen funds goes red
const F = createNewLifeState({ seed: 12, country: 'usa', birthYear: 1990, gender: 'm' });
ensureExtendedState(F);
F.player.age = 30; F.year = 2026; F.money.cash = 50000;
recordCivilLoss(F, 'deposit', 5000, 'Test landlord', { frozenLocal: 100, defendantName: 'Test landlord' });
const frozenHtml = renderLifestyleTabHtml(F, { lifeSub: 'legal' });
assert.equal(frozenHtml.split(WARN).length - 1, 1, 'a traced loss far above the retainer must warn even though the loss itself is larger');

console.log('w424 ok');
