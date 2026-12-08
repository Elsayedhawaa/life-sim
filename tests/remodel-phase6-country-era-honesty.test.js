import assert from 'node:assert/strict';
import { ANCHOR_REGISTER, ANCHOR_LABELS, anchorRegisterCounts, anchorEntry } from '../src/data/anchorRegister.js';
import { getCountry, formatMoney, setUnknownCountryPolicy } from '../src/data/countries.js';
import { turnoverPerHeadYear } from '../src/data/ventureCatalog.js';
import { listAllBusinessVentures } from '../src/systems/businessEngine.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getBanksFor, getHospitalsFor, getSchoolsFor, getHousingFor } from '../src/data/institutions.js';
import { employerCandidates, internshipLockReason } from '../src/systems/careerEducationEngine.js';
import { employerSeedMap } from '../src/systems/npcCompanies.js';
import { INTERNSHIPS } from '../src/data/educationExtras.js';
import { purchaseShopCatalogItem, remittanceChannelsFor } from '../src/systems/completeLifeSystems.js';
import { OPS_MARKETING_CHANNELS } from '../src/systems/businessOperations.js';

/* Register: every entry labelled, counts add up, bookstore/gym named invented. */
const counts = anchorRegisterCounts();
assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), ANCHOR_REGISTER.length);
for (const e of ANCHOR_REGISTER) {
  assert.ok(ANCHOR_LABELS.includes(e.label), `${e.id} label ${e.label}`);
  assert.ok(e.basis && e.basis.length > 10, `${e.id} basis`);
  if (e.label === 'sourced') assert.ok(e.source, `${e.id} sourced needs a named source`);
}
assert.equal(anchorEntry('venture-row:bookstore').label, 'invented');
assert.equal(anchorEntry('venture-row:gym').label, 'invented');
assert.equal(anchorEntry('catalogue-baseline:gym').label, 'invented');
assert.equal(anchorEntry('turnover-per-head:gbr').label, 'sourced');
assert.equal(anchorEntry('turnover-per-head:egy').label, 'modelled');
assert.equal(anchorEntry('rent-flat-per-m2').label, 'elsayed');
console.log('anchor register', ANCHOR_REGISTER.length, counts);

/* No silent Egypt: missing/unknown country fails loudly in tests. */
setUnknownCountryPolicy('throw');
assert.throws(() => getCountry(null), /Unknown country/);
assert.throws(() => getCountry(''), /Unknown country/);
assert.throws(() => getCountry('xxx'), /Unknown country/);
assert.throws(() => formatMoney(100), /no country/);
assert.throws(() => turnoverPerHeadYear('xxx', 2026), /unknown country/);
assert.equal(getCountry('egy').id || 'egy', 'egy');
assert.equal(formatMoney(100, 'egy'), '100 EGP');
setUnknownCountryPolicy('auto');

/* Era gates: no venture before its from year, none after its to year. */
for (const year of [1960, 1980, 2000, 2026]) {
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S);
  S.year = year;
  for (const row of listAllBusinessVentures(S)) {
    if (row.from) assert.ok(year >= row.from, `${row.id} in ${year} before from ${row.from}`);
    if (row.to) assert.ok(year <= row.to, `${row.id} in ${year} after to ${row.to}`);
  }
}
const S1960 = createNewLifeState({ country: 'egy', seed: 5 });
ensureExtendedState(S1960); S1960.year = 1960;
const ids1960 = listAllBusinessVentures(S1960).map(r => r.id);
for (const id of ['software_startup', 'ecommerce', 'mobile_shop', 'cyber_cafe', 'solar_epc', 'ev_service_hub', 'saas_ai_agency', 'tech_founder']) {
  assert.ok(!ids1960.includes(id), `${id} must not exist in 1960`);
}
/* Era fixtures: paths that used to bypass the gated listing. */
for (const cc of ['egy','sau','uae','gbr','usa','deu','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur']) {
  for (const b of getBanksFor(cc, 1960)) assert.ok((b.founded || 1900) <= 1960, `${cc} bank ${b.name} founded ${b.founded} in 1960`);
  for (const h of getHospitalsFor(cc, 1960)) assert.ok((h.founded || 1900) <= 1960, `${cc} hospital ${h.name} founded ${h.founded} in 1960`);
  for (const sc of getSchoolsFor(cc, 1960)) assert.ok((sc.founded || 1900) <= 1960, `${cc} school ${sc.name} founded ${sc.founded} in 1960`);
  for (const h of getHousingFor(cc, 1960)) assert.ok((h.launchYear || 1900) <= 1960, `${cc} housing ${h.name} launched ${h.launchYear} in 1960`);
}
assert.ok(!getBanksFor('egy', 1960).some(b => /Commercial International|QNB Alahli|HSBC Egypt/.test(b.name)));
assert.equal(getHospitalsFor('uae', 1960).length, 0);
assert.ok(!employerCandidates('usa', 1960, 'software').includes('Google'));
for (const n of ['Careem', 'Noon Tech', 'G42 Abu Dhabi']) assert.ok(!employerCandidates('uae', 1970, 'software').includes(n), `${n} sponsor in 1970`);
assert.ok(!('Google' in employerSeedMap('usa', 1960)));
assert.ok(!('CIB (Commercial International Bank)' in employerSeedMap('egy', 1960)));
const googleIntern = INTERNSHIPS.find(i => i.id === 'google_intern');
assert.match(internshipLockReason({ year: 1960 }, googleIntern), /Not available until 1998/);
const shop1960 = createNewLifeState({ country: 'usa', seed: 5 }); ensureExtendedState(shop1960); shop1960.year = 1960; shop1960.money.cash = 1000000;
const iphone = purchaseShopCatalogItem(shop1960, 'sh_43', 'cash');
assert.equal(iphone.ok, false); assert.match(iphone.msg, /not sold in 1960|No shop here stocks Apple in 1960/);
const remit = year => remittanceChannelsFor({ country: 'usa', year, relations: { motherId: 'm', fatherId: null }, people: { m: { alive: true, residenceCountry: 'egy' } } }).channels.map(c => c.id);
assert.ok(!remit(1960).includes('swift_wire') && !remit(1960).includes('instapay_official'));
assert.ok(remit(2026).includes('swift_wire') && remit(2026).includes('instapay_official'));
assert.equal(OPS_MARKETING_CHANNELS.find(c => c.id === 'social').availableFrom, 2008);
console.log('PASS remodel-phase6-country-era-honesty');
