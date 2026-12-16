import assert from 'node:assert/strict';
/* v711 - A DEATH OUTSIDE THE MODELLED LAWS DIVIDES BY THE WILL, AND THE LIFE
   CONTINUES. The hand-over refused every country whose succession law the game
   does not model, so a USA life (or an Egyptian Christian one) reached its last
   page with a "Continue as" button that did nothing when clicked. Now the
   recorded plan decides: a named living heir takes the estate, and with nobody
   named it goes to the family - the spouse half and the children the other
   half, equally. The last page says which law divided it, and it never prints
   a button the death cannot honour. Birth years, never ages. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { estateSettlement, estateLawFor } = await import('../src/systems/estateShares.js');
const { renderLegacyScreenHtml } = await import('../src/ui/views.js');
const { continueAsChild } = await import('../src/systems/healthDirectorEngine.js');
const plain = (html) => String(html).replace(/&nbsp;/g, ' ').replace(/&#8722;/g, '-').replace(/[\u2212\u2013\u2014]/g, '-');

function build({ country = 'usa', religion = 'christian', year = 2024, spouse = true, children = true, primaryHeirId = null, cash = 900000, savings = 600000 }) {
  const S = ensureExtendedState(createNewLifeState({ seed: 31, country, birthYear: year - 64 }));
  S.year = year; S.month = 6; S.player.religion = religion; S.money.cash = cash; S.money.savings = savings;
  let wife = null, son = null, daughter = null;
  if (spouse) {
    wife = createPerson(S, { firstName: 'Nour', familyName: S.player.familyName, gender: 'f', role: 'wife', birthYear: year - 60 });
    S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  }
  if (children) {
    son = createPerson(S, { firstName: 'Karim', familyName: S.player.familyName, gender: 'm', role: 'child', birthYear: year - 34 });
    son.alive = true; S.people[son.id] = son; S.relations.childIds.push(son.id);
    daughter = createPerson(S, { firstName: 'Salma', familyName: S.player.familyName, gender: 'f', role: 'child', birthYear: year - 30 });
    daughter.alive = true; S.people[daughter.id] = daughter; S.relations.childIds.push(daughter.id);
  }
  S.willPlan = { charityPct: 0, primaryHeirId, draftedYear: year };
  S.player.alive = false; S.gameOver = true; S.player.deathCause = 'natural causes';
  return { S, wife, son, daughter };
}

/* 1. Nobody named: the spouse takes half, the children the other half equally,
   and the life continues. */
{
  const { S, wife, son, daughter } = build({});
  assert.equal(estateLawFor(S, 'player').law, 'will');
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok, 'a death outside the modelled laws settles');
  assert.equal(st.law, 'will');
  const half = Math.round(st.distributable / 2);
  assert.equal(st.lines.find(l => l.id === wife.id).amount, half, 'the spouse takes half');
  assert.equal(st.lines.find(l => l.id === son.id).amount, st.lines.find(l => l.id === daughter.id).amount, 'the children share the other half equally');
  assert.equal(st.lines.reduce((n, l) => n + l.amount, 0), st.distributable, 'the lines add to what was divided');
  const page = plain(renderLegacyScreenHtml(S));
  assert.ok(/You named no heir, so the estate is divided among your family/.test(page), 'the page says how it was divided');
  assert.ok(!/cannot be settled/.test(page), 'and never that it cannot be settled');
  assert.ok(/Continue as Karim/.test(page), 'the life can continue');
  assert.ok(continueAsChild(S, son.id), 'and the hand-over accepts it');
}

/* 2. A named living heir takes the estate, and the page says the will did it. */
{
  const { S, son, daughter } = build({ primaryHeirId: 'CHILD_ONE' });
  S.willPlan.primaryHeirId = daughter.id;
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok);
  assert.equal(st.lines.length, 1, 'one line: the named heir');
  assert.equal(st.lines[0].id, daughter.id, 'the named heir takes it');
  assert.equal(st.lines[0].amount, st.distributable, 'the whole estate');
  assert.equal(st.willHeirId, daughter.id, 'and the settlement names who took it');
  const page = plain(renderLegacyScreenHtml(S));
  assert.ok(page.includes(`The estate is divided by your will: ${daughter.name || 'Salma'}`), 'the page names the will and the heir');
  assert.ok(continueAsChild(S, son.id), 'the other child can still carry the story');
}

/* 3. A named heir who has died does not take anything: the family does. */
{
  const { S, wife, son, daughter } = build({});
  daughter.alive = false;
  S.willPlan.primaryHeirId = daughter.id;
  const st = estateSettlement(S, 'player');
  assert.ok(st.ok);
  assert.equal(st.lines.some(l => l.id === daughter.id), false, 'a dead heir takes no line');
  assert.equal(st.lines.length, 2, 'the spouse and the living child');
  assert.ok(st.lines.some(l => l.id === wife.id) && st.lines.some(l => l.id === son.id));
}

/* 4. Egypt is modelled for a Muslim death only; a Christian death there
   divides by the will, and the life continues. */
{
  const { S, son } = build({ country: 'egy', religion: 'christian' });
  assert.equal(estateLawFor(S, 'player').law, 'will');
  {const _r=estateSettlement(S, 'player');assert.ok(_r.ok,"estateSettlement(S, 'player') refused: "+_r.msg);}
  assert.ok(continueAsChild(S, son.id), 'the life continues');
  assert.ok(!(S.journal || []).some(j => /cannot be settled/.test(String(j.text || ''))));
}

/* 5. The one refusal left: nobody recorded to take the estate. The page says
   why and prints no button it cannot honour. */
{
  const { S } = build({ country: 'egy', religion: 'muslim', spouse: false, children: false });
  for (const p of Object.values(S.people)) if (p.role === 'mother' || p.role === 'father') p.alive = false;
  /* v654: a living brother or sister now inherits, so this life has none, to keep the case it tests. */
  for (const id of S.relations.siblingIds || []) if (S.people[id]) S.people[id].alive = false;
  const st = estateSettlement(S, 'player');
  assert.equal(st.ok, false, 'nobody to divide among');
  const page = plain(renderLegacyScreenHtml(S));
  assert.ok(!/Continue as/.test(page), 'no button that does nothing');
  assert.ok(/cannot be divided|nobody|No heir is recorded/i.test(page), 'and a sentence saying why');
  assert.ok(/Start a Brand-New Life/.test(page), 'a new life is still offered');
}
/* 6. Every death with a living child settles, in every country the game
   offers: that is why no last page can print a button that does nothing. */
for (const country of ['egy', 'sau', 'uae', 'tur', 'gbr', 'usa', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'deu']) {
  for (const religion of ['muslim', 'christian']) {
    const { S, son } = build({ country, religion });
    const st = estateSettlement(S, 'player');
    assert.ok(st.ok, `${country}/${religion}: a death with a living child settles`);
    /* One owner for "who inherits": where a law is modelled it answers, and the
       will path is unreachable there - no line is ever marked byWill. */
    const modelled = ['egy', 'sau', 'uae'].includes(country) && religion === 'muslim';
    if (modelled) assert.equal(st.law, 'faraid', `${country}/${religion}: the modelled law answers, not the will`);
    /* Elsayed's ruling 2026-12-16: Turkey divides by its civil code, Muslim
       family too — never fara'id there. */
    if (country === 'tur') assert.equal(st.law, 'turkey_civil', `${country}/${religion}: Turkish civil-law shares answer, not fara'id and not the will`);
    assert.equal(st.lines.some(l => l.byWill), st.law === 'will', `${country}/${religion}: the will path is taken only where no law is modelled`);
    assert.ok(st.lines.length >= 1, `${country}/${religion}: and prints at least one line`);
    assert.equal(st.lines.reduce((n, l) => n + l.amount, 0), st.distributable, `${country}/${religion}: the lines add to what was divided`);
    assert.ok(continueAsChild(S, son.id), `${country}/${religion}: the life continues`);
  }
}
console.log('will estate OK');
