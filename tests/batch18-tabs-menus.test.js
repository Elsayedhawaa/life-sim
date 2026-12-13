/* Batch18 slice A: the long straight tabs read as cards first.
   Jobs, gigs, cars, visa desks and Gulf channels are one-line closed
   cards; tap opens the full card with its button. Shop sections hold
   twelve, with a sticky cash-and-search bar. Barber, clothes, zakat,
   the savings circle, insurance & will and medical operations fold
   into tap sections. Every action stays on the page; prices and
   logic are untouched. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  renderWorkTabHtml, renderLifestyleTabHtml, renderFinanceTabHtml,
  renderWorldTabHtml, renderMedicalTabHtml
} from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(country, birthYear, seed, age, cash) {
  const S = createNewLifeState({ country, birthYear, seed, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.pacing = 'monthly';
  S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
const S = life('egy', 1992, 7, 34, 900000);
const count = (h, re) => (h.match(re) || []).length;

/* Career: jobs are closed one-line cards, Apply still inside. */
{
  const h = renderWorkTabHtml(S, { workSub: 'jobs' });
  const cards = count(h, /<details class="job-card"/g);
  ok(cards >= 10, `${cards} job cards, closed first`);
  ok(count(h, /<details class="job-card"[^>]* open/g) === 0, 'no job card starts open');
  ok(h.includes('net/mo</span>'), 'closed job card shows net pay');
  ok(count(h, /data-action="apply-job"/g) > 0, 'Apply buttons still on the page');
  const searched = renderWorkTabHtml(S, { workSub: 'jobs', jobQuery: 'zzzznope' });
  ok(count(searched, /<details class="job-card"/g) === 0, 'job search still narrows the board');
}

/* Career: gigs are closed cards with a sticky search bar. */
{
  const h = renderWorkTabHtml(S, { workSub: 'gigs' });
  const cards = count(h, /<details class="item-row gig-card/g);
  ok(cards >= 30, `${cards} gig cards, closed first`);
  ok(count(h, /<details class="item-row gig-card[^>]* open/g) === 0, 'no gig card starts open');
  ok(h.includes('class="tap-bar"') && h.includes('data-filter="gigQuery"') && h.includes('Find a gig'),
    'sticky bar with gig search');
  ok(h.includes('open to you'), 'sticky bar counts gigs open to you');
  ok(count(h, /data-action="side-gig"/g) > 0, 'gig buttons still on the page');
  const none = renderWorkTabHtml(S, { workSub: 'gigs', gigQuery: 'zzzznope' });
  ok(count(none, /<details class="item-row gig-card/g) === 0
    && none.includes('Nothing matches. Clear the search to see every gig.'),
    'gig search with no match says so plainly');
  const word = (h.match(/gig-card[^>]*>\s*<summary[^>]*>[\s\S]*?font-weight:800[^>]*>([A-Za-z]+)/) || [])[1];
  const some = renderWorkTabHtml(S, { workSub: 'gigs', gigQuery: word });
  const someCards = count(some, /<details class="item-row gig-card/g);
  ok(word && someCards >= 1 && someCards < cards, `gig search "${word}" narrows ${cards} cards to ${someCards}`);
}

/* Lifestyle cars: showroom and used rows are closed cards. */
{
  const h = renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  const cars = count(h, /<details class="item-row" data-panel="car-/g);
  ok(cars >= 10, `${cars} showroom cars, closed first`);
  ok(count(h, /data-panel="car-[^"]*"[^>]* open/g) === 0, 'no car card starts open');
  ok(count(h, /data-action="buy-showroom-car"/g) >= cars, 'Cash and Auto Loan buttons still on the page');
  if (h.includes('Used cars this month')) {
    ok(count(h, /data-panel="used-/g) >= 1 && count(h, /data-action="buy-used-car"/g) >= 1,
      'used cars are closed cards with Buy inside');
  }
}

/* Lifestyle shop: twelve to a section, sticky cash and search. */
{
  const h = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  const pill = Number((h.match(/hud-pill">(\d+) items/) || [])[1]);
  ok(count(h, /data-shop-item="/g) === pill, 'every counted shop item is still on the page');
  const groups = [...h.matchAll(/data-catalogue-group="shop"( open)?><summary>([^<]+)/g)]
    .map(m => ({ open: !!m[1], label: m[2], n: Number((m[2].match(/· (\d+) items/) || [])[1]) }));
  ok(groups.filter(g => g.open).length === 1, 'only the first shop section is open');
  ok(groups.every(g => g.n <= (g.label.startsWith('New this year') ? 24 : 12)),
    'shop sections hold twelve, new-this-year keeps its run');
  ok(h.includes('catalog-filter-bar tap-bar') && h.includes('Cash <strong>'),
    'sticky shop bar carries the cash and the search');
}

/* Lifestyle looks: barber and clothes fold, buttons stay. */
{
  const h = renderLifestyleTabHtml(S, { lifeSub: 'appearance' });
  ok(h.includes('<details class="card tap-section" data-panel="looks-barber">')
    && h.includes('<details class="card tap-section" data-panel="looks-clothes">'),
    'Barber and salon and Clothes are tap sections');
  ok(count(h, /data-action="get-haircut"/g) > 0 && count(h, /data-action="buy-outfit"/g) > 0,
    'haircut and outfit buttons still on the page');
}

/* Finance: zakat, circle and insurance & will fold; statement open. */
{
  const h = renderFinanceTabHtml(S, { finSub: 'cashflow' });
  ok(h.includes('Monthly statement and rising prices'), 'monthly statement still leads the page');
  ok(h.includes('data-panel="fin-circle"') && h.includes('data-panel="fin-insurance-will"'),
    'savings circle and insurance & will are tap sections');
  if (h.includes('data-panel="fin-zakat"')) {
    ok(count(h, /data-action="pay-zakat"/g) === 1, 'zakat folds with its button inside');
  }
  ok(count(h, /data-action="join-gamiya"/g) > 0, 'circle join buttons still on the page');
  ok(count(h, /data-action="toggle-insurance"/g) > 0, 'insurance buttons still on the page');
}

/* Passport: visa desks and Gulf channels are closed cards. */
{
  const h = renderWorldTabHtml(S, { worldSub: 'passports' });
  const desks = count(h, /data-panel="visa-/g);
  ok(desks >= 3, `${desks} visa desks, closed first`);
  ok(count(h, /data-panel="visa-[^"]*"[^>]* open/g) === 0, 'no visa desk starts open');
  ok(count(h, /data-action="apply-tourist-visa"/g) === desks, 'every visa desk keeps its button');
  const g = renderWorldTabHtml(S, { worldSub: 'gulf' });
  const channels = count(g, /data-panel="gulf-/g);
  ok(channels >= 3 && count(g, /data-action="apply-gulf"/g) === channels,
    `${channels} Gulf channels, closed first, Apply inside each`);
}

/* Medical: operations fold, doctors stay open. */
{
  const h = renderMedicalTabHtml(S);
  ok(h.includes('Doctors and hospitals') && h.includes('data-panel="medical-operations"'),
    'operations and help having a baby is a tap section');
  ok(count(h, /data-action="surgery-ivf"/g) > 0, 'clinic and operation buttons still on the page');
  ok(count(h, /data-action="visit-hospital"/g) === 2, 'hospital checkup buttons still open on the page');
}

/* A second life, another country: the same cards, nothing Egypt-only. */
{
  const U = life('usa', 1986, 3, 40, 250000);
  const jobs = renderWorkTabHtml(U, { workSub: 'jobs' });
  const gigs = renderWorkTabHtml(U, { workSub: 'gigs' });
  const cars = renderLifestyleTabHtml(U, { lifeSub: 'cars' });
  ok(count(jobs, /<details class="job-card"/g) >= 5
    && count(gigs, /<details class="item-row gig-card/g) >= 30
    && count(cars, /data-panel="car-/g) >= 5,
    'USA life gets the same closed cards on jobs, gigs and cars');
}

console.log('batch18 tabs menus: all assertions passed');
