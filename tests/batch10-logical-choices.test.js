/* Batch 10: choices must make sense from the record. The tenant still
   chooses the shop business (batch 9, verified here), no button is dead,
   a child is not offered adult contracts, and adult choices match the
   household the player actually has. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { reviewBusinessRent, acceptBusinessRentReview, declineBusinessRentReview } from '../src/systems/businessPremises.js';
import { hireHouseholdStaff } from '../src/systems/completeLifeSystems.js';
import { renderFinanceTabHtml, renderWorkTabHtml, renderLifestyleTabHtml,
  renderRealEstateTabHtml, renderPeopleTabHtml, renderCarInsuranceHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const life = (birthYear, age, cash = 2000000) => {
  const S = createNewLifeState({ country: 'egy', birthYear, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  return S;
};

/* ---- batch 9 verified: owner rents the empty shop, tenant chooses ---- */
{
  const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  ok(src.includes('Rent to a business') && src.includes('the tenant chooses the business'),
    'shop button rents the empty room; screen says the tenant chooses the business');
  ok(!src.includes('Shop trade'), 'owner is never asked to choose the shop business');
}

/* ---- no dead buttons: every static data-action has a handler ---- */
{
  const walk = d => readdirSync(new URL(d, import.meta.url), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? walk(`${d}${e.name}/`) : e.name.endsWith('.js') ? [`${d}${e.name}`] : []);
  const ui = new Set();
  for (const f of walk('../src/')) {
    const t = readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const m of t.matchAll(/data-action=(?:\\?"([^"$]+)"|'([^'$]+)')/g)) ui.add(m[1] || m[2]);
  }
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const handled = new Set([...main.matchAll(/action\s*===?\s*'([a-z0-9-]+)'/g)].map(m => m[1]));
  for (const m of main.matchAll(/\[((?:'[^']+',?\s*)+)\]\.includes\(action\)/g))
    for (const a of m[1].matchAll(/'([^']+)'/g)) handled.add(a[1]);
  handled.add('dev-reassign'); handled.add('dev-abandon');
  handled.add('dev-abandon-confirm'); handled.add('dev-abandon-cancel'); // DEV_CLOSED_ACTIONS
  handled.delete('biz-branch-hire-manager'); // stripped signpost, never rendered
  const dead = [...ui].filter(a => !handled.has(a) && a !== 'biz-branch-hire-manager');
  ok(dead.length === 0, `no dead buttons (dead: ${dead.join(', ') || 'none'})`);
  for (const a of ['biz-premises-review', 'biz-premises-review-accept', 'biz-premises-review-decline'])
    ok(handled.has(a), `lease renewal button ${a} is wired`);
}

/* ---- lease renewal: landlord proposes, player accepts or declines ---- */
{
  const S = life(1990, 36);
  const biz = { id: 'b1', name: 'Cafe', city: 'Cairo', country: 'egy',
    premises: { kind: 'rented', label: 'Shop in Cairo', monthlyRentLocal: 10000, leaseMonthsLeft: 0 } };
  S.career.businesses = [biz];
  const r = reviewBusinessRent(S, biz);
  ok(r.ok && biz.premises.pendingReview, 'renewal proposed, nothing charged yet: ' + r.msg);
  const d = declineBusinessRentReview(S, biz);
  ok(d.ok && biz.premises.monthlyRentLocal === 10000 && biz.premises.leaseMonthsLeft === 3,
    'declining keeps the old rent for 3 months');
  biz.premises.leaseMonthsLeft = 0;
  reviewBusinessRent(S, biz);
  const a = acceptBusinessRentReview(S, biz);
  ok(a.ok && biz.premises.leaseMonthsLeft === 12 && !biz.premises.pendingReview,
    'accepting renews the lease for 12 months');
}

/* ---- a child is not offered adult contracts ---- */
{
  const S = life(2016, 10, 100000);
  for (const sub of ['banks', 'cards', 'markets']) {
    const html = renderFinanceTabHtml(S, { finSub: sub });
    ok(!/data-action="(buy-gold|buy-cd|bank-deposit|open-card|take-loan|switch-bank)"/.test(html),
      `child finance (${sub}) offers no bank/gold/card contract`);
  }
  const ventures = renderWorkTabHtml(S, { workSub: 'ventures' });
  ok(!ventures.includes('Open a business') && ventures.includes('from age 18'),
    'child is not offered opening a business');
  const gigs = renderWorkTabHtml(S, { workSub: 'gigs' });
  ok(!gigs.includes('grow-creator'), 'child is not offered a creator channel');
  const travel = renderLifestyleTabHtml(S, { lifeSub: 'travel' });
  ok(!travel.includes('data-action="take-trip"'), 'child is not offered booking a trip alone');
  const pets = renderLifestyleTabHtml(S, { lifeSub: 'pets' });
  ok(/data-action="adopt-pet"[^>]*disabled/.test(pets) && pets.includes('parents decide'),
    'pet adoption says the parents decide');
}

/* ---- adult choices match the record ---- */
{
  const S = life(1990, 36); // single, unemployed, living with parents, no car, no child
  const re = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  ok(re.includes('data-action="toggle-staff"') && !/data-role="nanny"/.test(re),
    'adult can pay for family-home staff, but no childcare with no young child');
  const cars = renderCarInsuranceHtml(S);
  /* Repin (Elsayed, 2026-12-17): first-car cover is chosen before the
     sale, so a carless player does get the insurance choice. */
  ok(cars.includes('data-action="set-auto-insurance"')
    && strip(cars).includes('You own no car yet. Choose your cover now, before your first car: where cover is compulsory the sale needs a policy first, and the premium only starts once you own the car.'),
    'no car yet, cover chosen before the first car');
  const people = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  ok(people.includes('Meet through friends') && !people.includes('Meet Through Work'),
    'unemployed player meets through friends, not through a job they do not have');
  const fin = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  ok(fin.includes('No primary heir named') && fin.includes('no business yet'),
    'heir line does not talk about businesses the player does not have');
  // parents gone: no monthly support row to send to nobody
  for (const id of [S.relations.fatherId, S.relations.motherId]) if (S.people[id]) S.people[id].alive = false;
  const fin2 = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  ok(!fin2.includes('data-action="set-remit"'), 'no living parent, no parent-support choice');
}
{
  // own home, no young child: staff yes, childcare no
  const S = life(1990, 36);
  S.housing.mode = 'own'; S.housing.currentHomeId = 'h1';
  const re = renderRealEstateTabHtml(S, { reSub: 'myhome' });
  ok(re.includes('data-action="toggle-staff"'), 'own home can hire staff');
  ok(!/data-role="nanny"/.test(re), 'no young child, no childcare hire');
  ok(!hireHouseholdStaff(S, ['nanny']).ok, 'engine refuses childcare with no young child');
}
{
  // duplicate save goals say what they save for; land has one button
  const S = life(1990, 36);
  const compounds = renderRealEstateTabHtml(S, { reSub: 'compounds' });
  ok(compounds.includes('Save for the full price') && !compounds.includes('>Set a goal<'),
    'compound save buttons say full price / deposit, not two vague goals');
  const lands = renderRealEstateTabHtml(S, { reSub: 'lands' });
  ok((lands.match(/data-action="save-for-listing"/g) || []).length >= 1
    && !lands.includes('Save for the deposit only'),
    'land has one save button (deposit would equal the full price)');
}
console.log('batch10 logical choices: all ok');
