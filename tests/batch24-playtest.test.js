/* Batch24 slice C playtest/audit: lives and tabs read for long pages,
   menus and cards, hard words, illogical choices and exact-looking
   estimate money. Roots found and fixed:
   - Shopping, All, Egypt 2026: the fold itself was the long page - 82
     shelf heads to scroll past (Furniture alone 21), about 930 visible
     words before a tap. Shelves of one category folded under that
     category on the plain All shelf (15 category heads, about 400
     visible words). Slice D goes category-first: the opening page is
     the 15 category cards alone, zero item rows and zero folds, and a
     chosen category or a search pages its rows 12 at a time; every
     count and price stays.
   - Two shop rows (a Dyson vacuum, a Breville espresso station) sat in
     a category of their own, "Appliance", beside "Appliances", so the
     Appliances shelf never held them. One category now. Shelf names
     are plural the same way every time: Phones, Watches, Laptops,
     Tablets, Desktops, TVs.
   - The divorce card said "Arrears", "Asset award", "Transfers" with
     raw kinds ("business-equity 25%") and "Support basis:". It says
     support still owed, share paid to former spouse, what was also
     given (by name), and how the support was worked out.
   - "Your having no job insurance starts", "Having no job benefit",
     "ends your having no job benefit claim": pay while you have no
     job, in the journal, the monthly line and the moving line.
   - Home money choices: "Proportional" and the tap message
     "Household split: shared 50 50" (a code, not words). Share by
     income / one pays for all / shared 50/50, on the button and in
     the message. "Sponsor Family Reunification" is now "Bring your
     family to live in ...", and its ledger line says the same.
   - Exact-looking estimates: a company's Brand value, its Sold for
     parts figure and the Put it up for sale button printed the
     valuation to the last pound beside a Value row that already said
     about. All three read about now; an actual buyer offer and a set
     asking price stay exact, as money that will really move.
   - Illogical titles from lives played: "Principal International
     School system Specialist", "Director of Diagnostic", a
     psychologist promoted to "Head Psychiatrist", and labels with
     plain-words replacements gone wrong ("Sovereign Wealth &
     Private Your share", "Pro Sports Recovery help"). Occupation
     tracks use their own ranks; labels use the real term.
   - Sweep of 18 lives to 66 (3,552 scenes, 824 tab renders): a
     parents' home printed its price twice, exact in the row and
     about on the button ("12,490 EGP / Buy for about 12,500 EGP");
     the row price is gone, the confirm still names the exact cash.
     "1 months' pay" on Your standing, and "End-of-service accrual
     settles... withhold" in plain words now. Long university
     choices and folded list text were read and left: every fact on
     the choice is one the player needs to choose. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { cycleHouseholdSplit } from '../src/systems/marriageFamilyEngine.js';
import { extraTrackTitles, getMergedCareerTracks } from '../src/systems/careerEducationEngine.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderEducationTabHtml,
  renderWorkTabHtml, renderRealEstateTabHtml, renderFinanceTabHtml,
  renderLifestyleTabHtml, renderMedicalTabHtml, renderWorldTabHtml,
  shopCategoryLabel } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function visibleHtml(h) {
  const tokens = h.split(/(<details\b[^>]*>|<\/details>|<summary\b[^>]*>|<\/summary>)/g);
  let out = ''; const stack = [];
  const hidden = () => stack.some(d => !d.open && !d.inSummary);
  for (const t of tokens) {
    if (/^<details/.test(t)) { const open = /\sopen[\s>]/.test(t); if (!hidden()) out += t; stack.push({ open, inSummary: false }); }
    else if (t === '</details>') { stack.pop(); if (!hidden()) out += t; }
    else if (/^<summary/.test(t)) { if (stack.length) stack[stack.length - 1].inSummary = true; if (!hidden()) out += t; }
    else if (t === '</summary>') { if (!hidden()) out += t; if (stack.length) stack[stack.length - 1].inSummary = false; }
    else if (!hidden()) out += t;
  }
  return out;
}
const visibleWords = h => strip(visibleHtml(h)).trim().split(' ').filter(Boolean).length;
const COUNTRIES = ['egy','sau','uae','gbr','usa','deu','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
function life(country, birthYear, tier, gender, seed, age, cash) {
  const S = createNewLifeState({ country, birthYear, seed, familyTier: tier, gender });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Shop menu: category cards first, zero rows until one is chosen. */
{
  const S = life('egy', 1991, 'rich', 'm', 7, 35, 5000000);
  S.year = 2026;
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: '' });
  const pill = Number((html.match(/hud-pill">(\d+) items/) || [])[1]);
  const ids = [...html.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  const shelves = [...html.matchAll(/data-catalogue-group="shop"/g)];
  const folds = [...html.matchAll(/data-panel="shop-cat-fold/g)];
  const cats = [...html.matchAll(/data-action="shop-category" data-cat="([^"]+)">[\s\S]*?<span>([^<]+)<\/span><span class="muted">(\d+) items?<\/span>/g)]
    .map(m => ({ cat: m[1], label: m[2], count: Number(m[3]) }));
  ok(pill > 500 && ids.length === 0,
    `no shop item rows before a category is chosen (${pill} counted)`);
  ok(shelves.length === 0 && folds.length === 0,
    'no shelf folds and no category folds on the opening page');
  ok(html.includes(`Choose a category, or search, to see items. ${pill} items on sale in 2026.`),
    'the opening page says, in one whole sentence, how to reach the items and how many there are');
  ok(cats.length >= 10 && cats.reduce((a, c) => a + c.count, 0) === pill,
    `category cards first: ${cats.length} cards, counts add up to the header count`);
  ok(visibleWords(html) < 700, `shop opens short: ${visibleWords(html)} visible words (was about 930)`);
  const txt = strip(html);
  ok(!/· (Phone|Watch|Laptop|Tablet|Desktop|Appliance) ·/.test(txt)
    && !cats.some(c => ['Phone', 'Watch', 'Laptop', 'Tablet', 'Desktop', 'Appliance'].includes(c.label))
    && cats.some(c => c.label === 'Phones') && cats.some(c => c.label === 'Watches')
    && cats.filter(c => c.label === 'Appliances').length === 1,
    'category names plural, one Appliances card');
  /* A chosen category pages its rows; a search shows its matches. */
  const furn = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'furniture', shopQuery: '' });
  const furnPill = Number((furn.match(/hud-pill">(\d+) items/) || [])[1]);
  const furnIds = [...furn.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  ok(furnIds.length === 12 && new Set(furnIds).size === furnIds.length
    && !furn.includes('data-panel="shop-cat-fold') && !furn.includes('data-catalogue-group="shop"'),
    'one chosen category shows one page of 12 rows, not a fold');
  ok(furn.includes(`Showing 1–12 of ${furnPill} items · page 1 of ${Math.ceil(furnPill / 12)}`),
    'the pager says, in one whole line, which rows of how many this page holds');
  const found = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all', shopQuery: 'vacuum' });
  ok(!found.includes('data-panel="shop-cat-fold') && !found.includes('data-catalogue-group="shop"')
    && [...found.matchAll(/data-shop-item="/g)].length > 0 && /Dyson/.test(found),
    'a search shows its matches, not a folded menu');
}
{
  ok(!SHOP_MEGA_CATALOG.some(i => i.category === 'appliance'),
    'no shop row sits in a lone Appliance category');
  ok(SHOP_MEGA_CATALOG.filter(i => i.category === 'appliances').length > 100
    && SHOP_MEGA_CATALOG.some(i => i.category === 'appliances' && /V15 Detect/.test(i.name)),
    'the Dyson vacuum is on the Appliances shelf');
  ok(shopCategoryLabel('phone') === 'Phones' && shopCategoryLabel('watch') === 'Watches'
    && shopCategoryLabel('tv') === 'TVs' && shopCategoryLabel('furniture') === 'Furniture',
    'one plural label per shop category');
}

/* Divorce card in plain words, transfers by name. */
{
  const S = life('gbr', 1990, 'middle', 'f', 12, 36, 100000);
  S.year = 2026;
  const ex = Object.values(S.people).find(p => p.id !== 'player');
  S.marriage.divorceOrders = [{ id: 'd1', spouseId: ex.id, year: 2025, month: 6,
    country: 'gbr', legalFees: 3000, spouseAward: 40000, arrears: 1200,
    monthlySupport: 600, childIds: [], custody: 'shared', payer: 'player',
    soldAssets: [], keptAssets: [], supportBasisLabel: 'a share of income',
    financialTransfers: [{ kind: 'business-equity', name: 'Corner Bakery', percent: 25 },
      { kind: 'private-pension', value: 9000 }] }];
  const txt = strip(renderFinanceTabHtml(S, { finSub: 'cashflow' }));
  ok(txt.includes('Support still owed') && txt.includes('Share paid to former spouse')
    && txt.includes('Also given to former spouse') && txt.includes('Corner Bakery 25%')
    && txt.includes('Private pension') && txt.includes('How the support was worked out:'),
    'divorce card says what each figure is, in plain words');
  ok(!/Arrears|Asset award|business-equity|private-pension|Support basis/.test(txt),
    'no arrears, asset award, raw kinds or support basis on the card');
}

/* Pay while you have no job; home money in words, not codes. */
{
  const S = life('deu', 1980, 'middle', 'm', 4242, 46, 10000);
  S.year = 2026; S.month = 3;
  S.career.employed = true;
  S.career.job = { id: 'job-1', title: 'Accountant', employer: 'Fixture GmbH',
    monthlyGross: 4000, monthsInRole: 204, performance: 70, contract: { kind: 'permanent' } };
  S.career.jobLoss ||= { lastJob: null };
  makeRedundant(S, { force: true });
  const journal = (S.journal || []).map(e => e.text || '').join('\n');
  ok(journal.includes('Pay while you have no job starts:')
    && !/having no job/i.test(journal),
    'the no-job pay line reads as English: ' + (journal.match(/Pay while[^\n]*/) || [''])[0]);
  const msgs = [cycleHouseholdSplit(S).msg, cycleHouseholdSplit(S).msg, cycleHouseholdSplit(S).msg];
  ok(msgs.every(m => /^Home money: (one pays for all|shared 50\/50|share by income)\.$/.test(m))
    && new Set(msgs).size === 3,
    'home money tap says the choice in words: ' + msgs.join(' '));
}

/* One price for a parents' home; leaving pay singular at one month. */
{
  const S = life('egy', 1986, 'middle', 'm', 3, 40, 5000000);
  S.year = 2026;
  const people = strip(renderPeopleTabHtml(S, {}));
  ok(people.includes('Buy your parents a home: the homes and prices are on Real Estate. See homes for your parents')
    && !people.includes('Buy for about'),
    "People points to Real Estate for parents' homes, with no home prices of its own");
  const estate = strip(renderRealEstateTabHtml(S, {}));
  ok(estate.includes('Buy your parents a home with cash, in their names')
    && (estate.match(/Buy for about/g) || []).length >= 1
    && !/m², [\d,]+ EGP Buy for about/.test(estate),
    "a parents' home on Real Estate carries one about price, not an exact one beside it");
  const deu = life('deu', 1980, 'middle', 'm', 4242, 46, 10000);
  deu.year = 2026; deu.month = 3; deu.career.employed = true;
  deu.career.job = { id: 'job-1', title: 'Accountant', employer: 'Fixture GmbH',
    monthlyGross: 4000, monthsInRole: 24, performance: 70, contract: { kind: 'permanent' } };
  const work = strip(renderWorkTabHtml(deu, {}));
  ok(work.includes('(1 month’s pay') && !/1 months’ pay/.test(work),
    "leaving pay at one month reads 1 month's pay");
}

/* Job titles a person could hold; labels in real words. */
{
  ok(extraTrackTitles({ id: 'edtech_curriculum', label: 'International School system & EdTech Leadership' })[2] === 'Academic Director'
    && extraTrackTitles({ id: 'radiology_imaging', label: 'Diagnostic & Interventional Radiology' })[3] === 'Head of Radiology'
    && extraTrackTitles({ id: 'clinical_psych', label: 'Clinical Psychology & Behavioral Health' })[1] === 'Clinical Psychologist',
    'occupation tracks use their own ranks, not glued labels');
  const tracks = getMergedCareerTracks(2026, 'egy');
  const labels = Object.values(tracks).map(x => x.label).join(' | ');
  const titles = Object.values(tracks).flatMap(x => x.rungs.map(r => r.title)).join(' | ');
  ok(!/Private Your share|Recovery help/.test(labels) && labels.includes('Private Equity'),
    'track labels in real words: Private Equity, not Private Your share');
  ok(!/Head Psychiatrist|International School system Specialist|Director of Diagnostic/.test(titles)
    && titles.includes('Chief Psychologist'),
    'a psychologist is not promoted into a psychiatrist');
}

/* Every tab, every country: clean tokens, no hard-word class, short open page.
   A child is not offered adult menus. */
{
  const tiers = ['poor', 'middle', 'rich', 'ultra_rich'];
  const tabs = [['life', s => renderLifeTabHtml(s, {})], ['people', s => renderPeopleTabHtml(s, {})],
    ['education', s => renderEducationTabHtml(s, {})], ['work', s => renderWorkTabHtml(s, {})],
    ['home', s => renderRealEstateTabHtml(s, {})], ['money', s => renderFinanceTabHtml(s, {})],
    ['cars', s => renderLifestyleTabHtml(s, { lifeSub: 'cars' })],
    ['medical', s => renderMedicalTabHtml(s)], ['world', s => renderWorldTabHtml(s, {})]];
  for (let ci = 0; ci < COUNTRIES.length; ci++) {
    const c = COUNTRIES[ci];
    const S = life(c, [1960, 1975, 1990, 2005][ci % 4], tiers[ci % 4], ci % 2 ? 'f' : 'm', 1100 + ci, 40, 500000);
    for (const [name, fn] of tabs) {
      const html = fn(S);
      const txt = strip(html);
      assert.ok(!/undefined|NaN|Infinity|\[object/.test(txt), `${c} ${name} clean tokens`);
      assert.ok(!/\b(arrears|asset award|having no job|proportional|reunification|eligibility|remittances)\b/i.test(txt),
        `${c} ${name} no hard-word class`);
      assert.ok(visibleWords(html) < 1600, `${c} ${name} opens short (${visibleWords(html)} visible words)`);
    }
  }
  ok(true, 'all 18 countries: adult tabs clean, plain, short open pages');
  for (const c of ['egy', 'usa', 'gbr']) {
    const kid = life(c, 2016, 'middle', 'f', 5, 10, 0);
    kid.year = 2026;
    const people = strip(renderPeopleTabHtml(kid, {}));
    const money = strip(renderFinanceTabHtml(kid, {}));
    assert.ok(!people.includes('Relationships & Marriage'), `${c} child: no marriage menu`);
    assert.ok(!/Credit Cards|Banks, deposits and loans/.test(money), `${c} child: no bank contracts menu`);
  }
  ok(true, 'a 10-year-old is not offered marriage or bank contracts');
}
console.log('batch24 playtest: all ok');
