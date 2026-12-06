// v676bh (play tester, May 1998 save): the New Town flat is in London, and its empty-home card read "the rent it would let for
// here is 11,596 EGP/mo, and at 40% of pay a tenant needs to earn 28,992 EGP/mo". Every figure was right and the sentence was
// wrong: 28,992 is a London tenant's pay converted into Egyptian money, so he read it against the best job on his own Career
// list (1,984) and concluded nobody could ever rent the flat. It lets, through UK wage candidates the card offers. The sentence
// now gives the home's own money first with the player's in brackets, names whose income it is, and says which country's pay it
// is; the numbers, the rent, the yield and the wage ladder are untouched.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderLandlordSectionHtml } from '../src/ui/propertyLandlord.js';
import { formatMoney } from '../src/data/countries.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function life() {
  const S = createNewLifeState({ country: 'egy', seed: 41, birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1998; S.month = 5; S.player.age = 28;
  return S;
}
function emptyHome(S, country, rentNative) {
  const p = {
    id: 'prop_' + country, name: country === 'gbr' ? 'New Town Georgian Terrace' : 'Katameya Villa', shape: 'terrace',
    country, city: country === 'gbr' ? 'London' : 'Cairo', valueInPlayerMoney: 2490197, nativeValue: 2490197,
    nativeMonthlyRent: rentNative, rentedOut: true, tenantMode: 'long_term', conditionPct: 32, areaM2: 120, rooms: 5,
    landlord: { tenant: null, deposit: { months: 0, amountLocal: 0, held: false }, lease: { termMonths: 12, monthsLeft: 12, count: 0 }, damage: [], pendingMoves: [] }
  };
  S.housing.properties = [p];
  return p;
}

/* A home abroad: the requirement is the home's money, with the player's in brackets, and the sentence says whose pay it is. */
{
  const S = life(); emptyHome(S, 'gbr', 2202);
  const text = plain(renderLandlordSectionHtml(S));
  assert.match(text, /The rent it would let for here is 2,202 GBP\/mo \(11,643 EGP\)\s*, and at 40% of pay a tenant in the United Kingdom needs to earn 5,505 GBP\/mo \([\d,]+ EGP\)/,
    'the home money leads and the player money is in brackets: ' + text.slice(text.indexOf('The rent it would let'), text.indexOf('The rent it would let') + 320));
  assert.match(text, /That is pay in the United Kingdom, not in Egypt\./, 'and the sentence says whose income it is');
  assert.ok(!/a tenant needs to earn 5,505 GBP/.test(text.replace(/a tenant in the United Kingdom needs to earn 5,505 GBP/, '')),
    'the requirement is never printed without the country it belongs to');
}

/* A home at home: one money, no brackets, no second country, exactly as it read before. */
{
  const S = life(); const p = emptyHome(S, 'egy', 9250);
  const { rentAffordability } = await import('../src/systems/propertyLandlord.js');
  const a = rentAffordability(S, p);
  const text = plain(renderLandlordSectionHtml(S));
  const rentText = `${formatMoney(a.rentNative, 'egy')}/mo`;
  assert.ok(text.includes(`The rent it would let for here is ${rentText} ,` ) || text.includes(`The rent it would let for here is ${rentText},`), 'the home country reads in one money: ' + text.slice(text.indexOf('The rent it would let'), text.indexOf('The rent it would let') + 240));
  assert.ok(!/EGP\/mo \(/.test(text), 'and nothing is bracketed as a second currency');
  assert.ok(!/That is pay in/.test(text), 'and there is no second country to name');
}

/* The rent and the requirement are the same numbers the affordability gate reads, only said differently. */
{
  const S = life(); const p = emptyHome(S, 'gbr', 2202);
  const { rentAffordability, tenantPayNeededNative } = await import('../src/systems/propertyLandlord.js');
  const a = rentAffordability(S, p);
  const needNative = tenantPayNeededNative(S, p);
  const text = plain(renderLandlordSectionHtml(S));
  assert.ok(text.includes(`${formatMoney(a.rentNative, 'gbr')}/mo`), 'the rent printed is the gate\'s rent in the home\'s money');
  assert.ok(text.includes(`${formatMoney(needNative, 'gbr')}/mo`), 'the requirement printed is the gate\'s requirement in the home\'s money');
  assert.equal(needNative, Math.ceil(a.rentNative / 0.4), 'and it is still 40% of pay, not a new rule');
}
console.log('v676bh: an empty home abroad names whose income the requirement is, in the home\'s own money');
