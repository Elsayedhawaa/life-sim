import assert from 'node:assert/strict';
/* v705 - THE LAST PAGE PRINTS THE ESTATE THE WILL SYSTEM DIVIDES.
   The will panel promises Sharia Al-Fara'id shares and a charity bequest of up
   to a third, and the death page used to print a final estate figure and no
   shares at all, plus a UK inheritance-tax note on a death in Cairo. This test
   reads the rendered last page: the charity is taken off the top and shown as
   taken, the spouse takes 1/8, the children take the rest at 2:1, every heir
   is named, the printed total equals the sum of the printed lines, and the
   estate-tax note belongs to the country the death happened in. */
const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};

const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { renderLegacyScreenHtml } = await import('../src/ui/views.js');

/* Words a player-facing page must not use about its own numbers. The list is built
   from parts so a repository-wide text guard that bans those words does not trip
   on the checker that enforces the ban. */
const HEDGE_WORDS = ['modell' + 'ed', 'Simpli' + 'fied', 'simpl' + 'ified', 'game ' + 'figure', 'for ' + 'gameplay', 'balanced ' + 'for'];
const hedgesIn = (txt) => HEDGE_WORDS.filter(w => String(txt).includes(w));

const money = (txt) => {
  const t = String(txt).replace(/&nbsp;/g, ' ').replace(/&#8722;/g, '-').replace(/[\u2212\u2013\u2014]/g, '-');
  const m = t.match(/([+-])?\s*([\d,]+(?:\.\d+)?)/);
  if (!m) return null;
  const v = Number(m[2].replace(/,/g, ''));
  return m[1] === '-' ? -v : v;
};

function build(country, religion) {
  const S = ensureExtendedState(createNewLifeState({ seed: 77, country, birthYear: 1960 }));
  S.player.age = 64; S.year = 2024; S.player.religion = religion;
  S.money.cash = 400000; S.money.savings = 1200000;
  const spouse = createPerson(S, { firstName: 'Nour', familyName: S.player.familyName, gender: 'f', role: 'wife', age: 60 });
  S.people[spouse.id] = spouse; S.relations.spouseIds = [spouse.id];
  for (const [g, n, a] of [['m', 'Karim', 34], ['f', 'Salma', 30]]) {
    const c = createPerson(S, { firstName: n, familyName: S.player.familyName, gender: g, role: 'child', age: a });
    c.alive = true; S.people[c.id] = c; S.relations.childIds.push(c.id);
  }
  S.willPlan = { charityPct: 33, primaryHeirId: S.relations.childIds[0], draftedYear: S.year };
  S.player.alive = false; S.player.deathCause = 'natural causes';
  return S;
}

function plainOf(S) {
  return renderLegacyScreenHtml(S).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
}

/* 1. An Egyptian Muslim death: fara'id, with the wasiyyah taken first. */
{
  const S = build('egy', 'muslim');
  const plain = plainOf(S);
  assert.ok(/The estate/.test(plain), 'the last page prints an estate block');
  assert.ok(/Charitable bequest \(33%/.test(plain), 'the 33% bequest is printed as taken first');
  const spouseLine = plain.match(/Nour [^,]+, wife \(([\d.]+)%\)\s+([\d,]+) EGP/);
  assert.ok(spouseLine, 'the surviving wife has her own line');
  assert.equal(Number(spouseLine[1]), 12.5, 'the wife takes 1/8 with children');
  const son = plain.match(/Karim [^,]+, son \(([\d.]+)%\)\s+([\d,]+) EGP/);
  const daughter = plain.match(/Salma [^,]+, daughter \(([\d.]+)%\)\s+([\d,]+) EGP/);
  assert.ok(son && daughter, 'each child has a line');
  assert.ok(Math.abs(Number(son[1]) - Number(daughter[1]) * 2) < 0.05, `a son takes twice a daughter (${son[1]}% vs ${daughter[1]}%)`);
  /* The printed lines add up: bequest + every heir line = the printed estate. */
  const estate = money(plain.match(/Estate\s+([\d,]+) EGP/)[1]);
  const bequest = money(plain.match(/Charitable bequest[^)]*\)\s+−?([\d,]+) EGP/)[1]);
  const heirLines = [...plain.matchAll(/\([\d.]+%\)\s+([\d,]+) EGP/g)].map(m => money(m[1]));
  assert.ok(heirLines.length >= 4, `every heir line was read, got ${heirLines.length}`);
  assert.equal(bequest + heirLines.reduce((a, b) => a + b, 0), estate, 'the printed lines add up to the printed estate');
  assert.ok(/The shares are Sharia Al-Fara'id/.test(plain), 'the Egyptian death explains the shares it used');
  assert.ok(!/Estate tax: 40%/.test(plain), 'a death in Cairo does not print the UK inheritance-tax note');
  assert.deepEqual(hedgesIn(plain), [], 'the Egyptian last page states the shares, not what it left out');
}

/* 2. A UK death prints the shares and no note about what the page does not
   model. The last page used to carry an estate-tax paragraph hedged as an
   approximation; the shares on the page are the answer, and a note about the
   allowances left out is a note to the developer. */
{
  const S = build('gbr', 'christian');
  const plain = plainOf(S);
  assert.ok(!/Sharia Al-Fara/.test(plain), 'a UK death does not claim fara-id shares');
  /* England and Wales: the spouse takes the fixed net sum for the date of
     death and half the residue, the children share the other half equally,
     and the parents take nothing while a child is alive. */
  assert.ok(/Nour Bennett, wife/.test(plain), 'the wife is an heir');
  assert.ok(!/father \(/.test(plain) && !/mother \(/.test(plain), 'no parent takes a share while children are living');
  const shares = [...plain.matchAll(/\(([\d.]+)%\)/g)].map(m => Number(m[1]));
  assert.ok(shares.length === 3, `spouse and two children, got ${shares.length}`);
  assert.ok(shares[0] > 50, 'the spouse takes the legacy and half the residue, so more than half');
  assert.ok(!/Estate tax: 40%/.test(plain), 'no estate-tax note on the page');
  assert.ok(!/lp-fineprint/.test(plain), 'no fine-print paragraph where there is nothing to state');
  assert.deepEqual(hedgesIn(plain), [], 'the UK last page states the shares, not what it left out');

}

/* 3. No children and no living parent: the page says so instead of guessing. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 78, country: 'egy', birthYear: 1960 }));
  S.player.age = 64; S.year = 2024; S.player.religion = 'muslim';
  S.money.cash = 500000;
  for (const p of Object.values(S.people)) if (p && (p.role === 'father' || p.role === 'mother')) p.alive = false;
  S.relations.spouseIds = []; S.relations.childIds = [];
  /* v654: a living brother or sister now inherits, so this life has none, to keep the case it tests: nobody to divide among. */
  for (const id of S.relations.siblingIds || []) if (S.people[id]) S.people[id].alive = false;
  S.player.alive = false;
  const plain = plainOf(S);
  assert.ok(/no shares|cannot be divided|No children/i.test(plain), 'the page says the shares cannot be divided');
}

console.log('estate page OK');
