/* v459: an unknown country code must never price as Egypt without saying so.

   The old lookup was `COUNTRIES[id] || COUNTRIES.egy`, so a typo or a stale save
   priced, named and formatted a market as Egypt and no test could see it: the
   fallback looked like an ordinary value. These tests pin both sides of the new
   behaviour: loud in a test run, safe but never quiet in play, plus a guard that
   every country-keyed table only names real markets. */
import assert from 'node:assert/strict';
import {
  COUNTRIES, COUNTRY_IDS, getCountry, setUnknownCountryPolicy
} from '../src/data/countries.js';
import { COMPOUNDS_BY_COUNTRY, NEIGHBORHOODS_BY_COUNTRY } from '../src/data/megaRealEstate.js';
import { V1_COMPANIES_BY_COUNTRY } from '../src/data/megaCareerEduMedical.js';

const realError = console.error;
try {
  // 0. Pin the strict path explicitly, so this file is strict however it is run:
  //    plain `node tests/w459-unknown-country.test.js` included, not only under
  //    `node --test`. The auto default is strict outside a browser as well, but a
  //    test must not depend on that.
  setUnknownCountryPolicy('throw');

  // 1. A wrong code fails loudly.
  assert.throws(
    () => getCountry('zz'),
    err => {
      assert.match(err.message, /Unknown country code "zz"/);
      assert.ok(err.message.includes(COUNTRY_IDS.join(', ')), 'the message lists the real codes so the typo is obvious');
      return true;
    },
    'an unknown country code must throw in a test run instead of returning Egypt'
  );

  // A code that is nearly right is still wrong: no trimming, no guessing.
  assert.throws(() => getCountry('uae '), /Unknown country code "uae "/);
  assert.throws(() => getCountry('ARE'), /Unknown country code "ARE"/, 'the passport code is not the market code');

  // 2. Real codes still resolve, including upper case, and every one of them.
  for (const id of COUNTRY_IDS) {
    assert.equal(getCountry(id).id, id);
    assert.equal(getCountry(id.toUpperCase()).id, id);
  }

  // 3. A missing code is not a wrong code: the game reads it before a country is
  //    chosen, so it keeps the documented Egypt default.
  assert.throws(() => getCountry(undefined), /Unknown country code "undefined"/);
  assert.throws(() => getCountry(null), /Unknown country code/);
  assert.throws(() => getCountry(''), /Unknown country code/);

  // 4. In play a bad code stays safe but never silent: Egypt's numbers so the
  //    session survives, marked on the profile, and said once per code.
  setUnknownCountryPolicy('warn');
  const seen = [];
  console.error = (...args) => { seen.push(args.join(' ')); };
  try {
    const first = getCountry('zz');
    const second = getCountry('zz');
    assert.equal(first.currency, COUNTRIES.egy.currency, 'play keeps running on Egypt numbers');
    assert.equal(first.unknownCountry, 'zz', 'the profile carries the bad code so a screen or log can point at it');
    assert.equal(second.unknownCountry, 'zz');
    assert.equal(seen.length, 1, 'the console says it once per code, not once per render');
    assert.match(seen[0], /unknown country code "zz"/);
    getCountry('zz2');
    assert.equal(seen.length, 2, 'a second bad code is reported too');
  } finally {
    console.error = realError;
  }

  // 5. Every country-keyed table names real markets. A table keyed to a code
  //    that does not exist would be dead data, and would have priced as Egypt
  //    before this change.
  const tables = { COMPOUNDS_BY_COUNTRY, NEIGHBORHOODS_BY_COUNTRY, V1_COMPANIES_BY_COUNTRY };
  for (const [name, table] of Object.entries(tables)) {
    for (const key of Object.keys(table)) {
      assert.ok(COUNTRY_IDS.includes(key), `${name} is keyed "${key}", which is not one of ${COUNTRY_IDS.join(', ')}`);
    }
  }
  for (const name of ['COMPOUNDS_BY_COUNTRY', 'NEIGHBORHOODS_BY_COUNTRY']) {
    const table = tables[name];
    const empty = COUNTRY_IDS.filter(id => !(table[id] && table[id].length));
    assert.deepEqual(empty, [], `${name} has no rows for ${empty.join(', ')}`);
  }

  // 6. The policy switch refuses a value it does not know, so a typo in a test
  //    cannot quietly disable the loud path.
  assert.throws(() => setUnknownCountryPolicy('off'), /unknown country policy: off/);
} finally {
  console.error = realError;
  setUnknownCountryPolicy('auto');
}
console.log('unknown country codes throw in tests, stay safe and loud in play, and every table names a real market');
