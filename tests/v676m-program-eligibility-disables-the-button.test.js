/* v676m: a card that says "Citizens only" over a live Buy button refuses the player after he commits. The rule lived only inside
   the press, so the card could not know it. One predicate, compoundProgramBlock, now serves the card and the engine: a non-citizen
   sees a disabled button with the reason beside it and the press never happens; a citizen sees a live button. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { buyCompoundOrDistrictUnit, compoundProgramBlock } = await import('../src/systems/completeLifeSystems.js');

const DEV = 'egy_sakan_masriyeen_oct'; /* Sakan Likull Al-Masriyeen, a citizen_subsidy programme in Egypt */
const make = (citizenships) => {
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1971, familyTier: 'middle', gender: 'm', ambition: 'entrepreneur' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 5; S.player.age = 55; /* the Sakan programme is on the market in the 2020s, not in 1998 */
  S.money.cash = 50000000; /* enough cash for any deposit here, so cash is never the reason */
  S.legal.citizenships = citizenships;
  return S;
};
const cardOf = (S) => {
  const html = renderRealEstateTabHtml(S, { reSub: 'compounds' });
  const rows = html.split('data-action="buy-compound-unit"');
  const idx = rows.findIndex(r => r.includes(`data-dev="${DEV}"`));
  assert.ok(idx > 0, 'the Sakan card renders');
  return rows[idx - 1] + 'data-action="buy-compound-unit"' + rows[idx];
};

/* A NON-CITIZEN: the card knows, and so does the engine. */
const outsider = make(['gbr']);
assert.equal(compoundProgramBlock(outsider, { program: 'citizen_subsidy' }, 'egy'), 'Citizens only', 'the predicate names the reason');
const outCard = cardOf(outsider);
const outBtn = (outCard.match(/<button[^>]*data-dev="egy_sakan_masriyeen_oct"[^>]*>/) || [''])[0];
assert.ok(/disabled/.test(outBtn), 'a non-citizen sees the Buy button disabled');
assert.ok(!/btn-primary/.test(outBtn), 'the disabled button is not styled as the live one');
assert.ok(/<span class="lock-reason">Citizens only<\/span>/.test(outCard), 'the reason stands beside the button, in the same short register');
const refused = buyCompoundOrDistrictUnit(outsider, { devId: DEV, country: 'egy', unitId: 'u1', finishId: 'f1', planId: 'p1' });
assert.equal(refused.ok, false, 'and the press is refused, so the two agree');
assert.ok(/Citizens only/.test(refused.msg), 'the refusal says the same words as the card');

/* A CITIZEN: live button, no lock line, and the purchase is not blocked by the programme. */
const citizen = make(['egy']);
assert.equal(compoundProgramBlock(citizen, { program: 'citizen_subsidy' }, 'egy'), '', 'a citizen is not blocked');
const inCard = cardOf(citizen);
const inBtn = (inCard.match(/<button[^>]*data-dev="egy_sakan_masriyeen_oct"[^>]*>/) || [''])[0];
assert.ok(!/disabled/.test(inBtn), 'a citizen sees a live Buy button');
assert.ok(/btn-primary/.test(inBtn), 'and it is styled as the live one');
assert.ok(!/Citizens only/.test(inCard), 'no lock line on a card he may sign for');

/* The other programmes keep their own words, and an unknown programme blocks nothing. */
assert.equal(compoundProgramBlock(make(['egy']), { program: 'expat_only' }, 'egy'), 'Egyptian expats only');
const youngSaudi = make(['sau']); youngSaudi.player.age = 19;
assert.equal(compoundProgramBlock(youngSaudi, { program: 'citizen_subsidy' }, 'sau'), 'Saudi citizens, from 20', 'the Saudi age rule speaks from the same predicate');
assert.equal(compoundProgramBlock(make(['sau']), { program: 'citizen_subsidy' }, 'sau'), '', 'a Saudi adult is not blocked by it');
assert.equal(compoundProgramBlock(make(['egy']), { program: 'offplan' }, 'egy'), '', 'a descriptive programme blocks nothing');
assert.equal(compoundProgramBlock(make(['egy']), { program: 'something_new' }, 'egy'), '', 'an unknown programme blocks nothing');
console.log('programme eligibility disables the button and the engine refuses with the same words');
