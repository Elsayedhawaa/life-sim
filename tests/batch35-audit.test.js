/* Batch35 slice C audit: seeded lives read on every tab/subtab,
   visible words counted before. Worst before: New Life 320 (wizard
   pickers pinned), Shop 312 (pinned first shelf), Travel 297 (pinned
   first shelf), Life 270 (pinned stakes/routines/journal), Where to
   live 200, Banks poor 186, Cars 185, My home 153, employed Jobs
   136, Legacy 133, World passports 103, Land 99, Medical 69,
   Appearance 66, Children 54, Courts 44, Marriage 36.
   Root classes fixed:
   1. Facts printed twice. A citizen at home read "Citizenship: Egypt
      Status: citizen" (the moving line under it is pinned, batch18); the estate total repeated the Estate line to the
      pound when nothing was taken out first; a single player read the
      two meet buttons as a sentence and then as buttons; the
      passbook printed "Bank certificates (0) 0 EGP" and "No
      movements posted yet. Nothing has been deposited"; an employed
      life read "0 pieces of work done" over "No open piece of work".
   2. A head promised choices the page did not hold. The medical fold
      said "medicines (30)" while inside only medicines for an illness
      on record show (none, for a well life); the head now counts what
      is inside, and the line above it that repeated the head is gone.
   3. Hard words and counts. "yr(s)"/"yrs" abroad and at work, "1m
      left" and "deferred while enrolled" on a loan, "Hearing pending
      · 1 mo", "Waived", "Frozen", "File traced-funds claim", a
      collection note about "Simulation" and "the current model",
      SINGLE in capitals, "Clean Record", "in this household",
      "tap a kind", and a third "Looks and clothes" heading under the
      banner and the pill of the same name.
   Numbers, prices and buttons unchanged; no judge test edited.
   World 102, Banks poor 174, employed Jobs 132, Legacy 127, Medical
   67, Appearance 65, Children 51, Marriage 24, Cars 184 (one plain
   word), Courts 45 (No court record, one word bought).
   Left, named: New Life summary/era/home and goal cards (w365,
   batch10 pins), shop/travel first shelves, Life what-moves-it x5
   and "1 moments recorded" (batch32/v676 pins), cash beside You
   hold, Health cover: None , no cover (batch33 pin), Counsel
   Retainer/Review 3 mo/retainer lock/Counsel costs (w424 pins),
   Current Work heading (batch26 pin), held-against lines (batch18/
   25/28 pins), Final Estate/Legacy Score (w124 pin), Renew new
   passport (batch31 pin), moving-citizenship line (batch18 pin),
   renew pointer on the passports page (batch20 pin), Years living
   here legally / Citizenship after (batch12 pins), Salonat/Qa'ima/Sharia Al-Fara'id,
   gross/rungs, banner titles, Go to Career (batch17 pin). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorldTabHtml, renderMedicalTabHtml, renderLifestyleTabHtml,
  renderLegacyScreenHtml, renderPeopleTabHtml, renderWorkTabHtml,
  renderFinanceTabHtml } from '../src/ui/views.js';
import { recordCivilLoss } from '../src/systems/civilClaims.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<select[\s\S]*?<\/select>/g, ' ')
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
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
function life(country, year, age, cash, tier = 'rich', gender = 'f') {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: tier, gender, siblingCount: 1 }) /* seed-7 fixture had one older sibling; estate shares pin that family */;
  ensureExtendedState(S);
  S.year = year; S.player.age = age; S.age = age; S.money.cash = cash;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* World, citizen at home: citizenship once, renew pointer on-page. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderWorldTabHtml(S, {});
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Living in Egypt You are a citizen of Egypt. Moving does not give you a new citizenship or passport. Your passport booklet Expired · renew below · tap to open Renew Egyptian new passport · 1,632 EGP · valid to 2033 Egyptian citizen. Passport valid to 1993. No citizenship-by-residence route is recorded here. You are tax resident in Egypt: about 0 days here this year on the record, and 183 days is the usual line. Embassy Visa Desk: tourist and business visas They check your bank money, your job and home here, and a clean record Your passport is expired. Renew it in Passports & Legal Status above. Visas and travel wait until then. See the 12 visas Passport expired')
    && !vis.includes('Status: citizen')
    && !vis.includes('fingerprints and checks'),
    `citizen at home said once: ${visibleWords(html)} visible words (was 112, weak21 citizenship/tax lines measured 154: 12 visas)`);
  /* Abroad the moving line and the years stay, in plain words. */
  S.country = 'usa';
  S.legal.residency = { kind: 'work_visa', permitName: 'Work visa', expiresYear: 2028, expiresMonth: 6, yearsInCountryLegally: 1 };
  const abroad = strip(renderWorldTabHtml(S, {}));
  ok(abroad.includes('Citizenship: Egypt Status: work visa')
    && abroad.includes('Moving does not give you a new citizenship or passport.')
    && abroad.includes('Years living here legally in the United States: 1 year')
    && abroad.includes('You can stay for good after 5 years · Citizenship after 10 years.')
    && !abroad.includes('yr(s)') && !abroad.includes(' yrs'),
    'abroad years plain and singular, moving line kept');
}

/* Medical: fold head counts the medicines actually inside. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderMedicalTabHtml(S);
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Tests (36) and medicines for your illness (0) ⓘ Operations and help having a baby')
    && !vis.includes('medicines (30)') && !vis.includes('Checkups · tests'),
    `well life fold head true: ${visibleWords(html)} visible words (was 69)`);
  S.medical.conditions = [{ id: 'migraine', label: 'Migraine' }];
  const sick = strip(visibleHtml(renderMedicalTabHtml(S)));
  ok(sick.includes('Tests (36) and medicines for your illness (2)'),
    'sick life fold head counts its two medicines');
}

/* Courts: plain pill, plain claim rows and note, fee unchanged. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'legal' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Courts and the law No court record No dispute is on file. A case shows here when someone broke a deal and you can prove the loss. Break the law (11 ways)')
    && !vis.includes('Clean Record'),
    `courts pill plain: ${visibleWords(html)} visible words (was 44)`);
  recordCivilLoss(S, 'deposit', 100000, 'Test landlord', { frozenLocal: 100000, defendantName: 'Test landlord' });
  const claim = strip(renderLifestyleTabHtml(S, { lifeSub: 'legal' }));
  ok(claim.includes('Counsel Retainer: 25,124 EGP · Review 3 mo · Loss 100,000 EGP Their money is held back. A hearing in 3 months can pay you up to the held money. · Held for you: 100,000 EGP Claim the held money')
    && !claim.includes('Simulation') && !claim.includes('traced-funds'),
    'claim note plain, pinned fee words kept, money exact');
  S.legal.civilLosses[0].status = 'filed';
  S.legal.civilLosses[0].dueAt = S.year * 12 + S.month + 1;
  const filed = strip(renderLifestyleTabHtml(S, { lifeSub: 'legal' }));
  ok(filed.includes('Claim · Waiting for the hearing · 1 month')
    && !filed.includes('Hearing pending'),
    'filed claim plain and singular');
}

/* Legacy: estate total once when nothing was taken out first. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderLegacyScreenHtml(S);
  const vis = strip(visibleHtml(html));
  ok(vis.includes('cash in hand 5,000,000 EGP Estate 5,000,000 EGP Zeina Kamel, mother (33.33%) 1,666,667 EGP Essam Farouk, father (66.67%) 3,333,333 EGP Final Estate: 5,000,000 EGP')
    && !vis.includes('Total to the heirs'),
    `estate total once: ${visibleWords(html)} visible words (was 133)`);
}

/* Marriage single: buttons say it, status in plain case. */
{
  const S = life('egy', 2026, 40, 5000000);
  const html = renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Relationships & Marriage (Egypt) Single Next step: meet someone through friends, a family introduction, or a dating app where the era has them. Meeting is not a promise. Meet through friends Traditional Family / Salonat Match')
    && !vis.includes('SINGLE'),
    `single marriage with weak18-A next-step signpost: ${visibleWords(html)} visible words (was 36 before the signpost)`);
  const kids = renderPeopleTabHtml(S, { peopleSub: 'children' });
  ok(strip(visibleHtml(kids)).includes('Children No children yet. Before there is a child here')
    && !strip(visibleHtml(kids)).includes('household'),
    `children plain: ${visibleWords(kids)} visible words (was 54)`);
}

/* Jobs employed: years plain, zero work said once. */
{
  const S = life('egy', 2030, 32, 100000, 'middle', 'm');
  S.career.employed = true; S.career.yearsExperience = 6;
  S.career.job = { employer: 'Nile Trading Co.', title: 'Senior Analyst', track: 'finance',
    level: 3, monthlyGross: 42000, startYear: 2027, monthsInRole: 18, performance: 72,
    workMode: 'normal', bossId: null };
  const html = renderWorkTabHtml(S, { workSub: 'jobs' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Egypt · 6 years of work')
    && vis.includes('Current Work No open piece of work right now. The next one arrives with the new month.')
    && !vis.includes('yrs experience') && !vis.includes('0 pieces of work done'),
    `employed jobs plain: ${visibleWords(html)} visible words (was 136)`);
}

/* Banks poor: no zero certificate row, movements said once;
   a loan row in plain singular words. */
{
  const S = life('egy', 2026, 40, 2000, 'poor', 'm');
  const html = renderFinanceTabHtml(S, { finSub: 'banks' });
  const vis = strip(visibleHtml(html));
  ok(vis.includes('Cash in hand 2,000 EGP No movements posted yet. Deposits & Certificates')
    && !vis.includes('Bank certificates (0)') && !vis.includes('Nothing has been deposited'),
    `passbook facts once: ${visibleWords(html)} visible words (was 186)`);
  S.money.loans = [{ label: 'Personal loan', balance: 10000, monthlyPayment: 500, remainingMonths: 1 }];
  const loan = strip(renderFinanceTabHtml(S, { finSub: 'banks' }));
  ok(loan.includes('Personal loan : 10,000 EGP remaining (500 EGP/mo · 1 month left)')
    && !loan.includes('1m left'),
    'loan row plain and singular, figures exact');
}

/* Appearance and cars: heading not a third copy, type not kind. */
{
  const S = life('egy', 2026, 40, 5000000);
  const app = renderLifestyleTabHtml(S, { lifeSub: 'appearance' });
  ok(strip(visibleHtml(app)).includes('Looks & clothes Pets Your look Looks: 51% · People skills: 45')
    && !strip(visibleHtml(app)).includes('Looks and clothes'),
    `appearance heading once: ${visibleWords(app)} visible words (was 66)`);
  /* Cars (category-first): type cards only, zero new-car rows until a
     type is chosen; the type counts sum to the headed total. Then the
     chosen type pages 12 rows and its card count is the page total. */
  const cars = renderLifestyleTabHtml(S, { lifeSub: 'cars' });
  const carsText = strip(visibleHtml(cars));
  const carsHeaded = Number((carsText.match(/New cars \((\d+) cars\)/) || [])[1]);
  const typeCounts = [...carsText.matchAll(/(?:Small|Compact|Family|Executive|Luxury|Sports) cars (\d+) cars|SUVs (\d+) cars|Trucks (\d+) car\b|Family vans (\d+) cars|Vans (\d+) car\b/g)]
    .map(m => Number(m.slice(1).find(Boolean)));
  const carsDrawn = (cars.match(/data-panel="car-/g) || []).length;
  ok(carsHeaded === 167 && typeCounts.length === 10
    && typeCounts.reduce((a, b) => a + b, 0) === carsHeaded
    && carsDrawn === 0
    && carsText.includes('New cars (167 cars) · choose a type, or search, to see cars Small cars 9 cars Compact cars 21 cars Family cars 7 cars SUVs 101 cars Executive cars 9 cars Luxury cars 6 cars Sports cars 9 cars Trucks 1 car Family vans 3 cars Vans 1 car')
    && !carsText.includes('tap a kind'),
    `cars category-first: head says ${carsHeaded}, type cards sum to it, page draws ${carsDrawn} new-car rows, ${visibleWords(cars)} visible words`);
  const chosen = renderLifestyleTabHtml(S, { lifeSub: 'cars', carClass: 'suv', carPage: 0 });
  const chosenText = strip(visibleHtml(chosen));
  const chosenDrawn = (chosen.match(/data-panel="car-/g) || []).length;
  ok(chosenDrawn === 12
    && chosenText.includes('Showing 1–12 of 101 cars · page 1 of 9')
    && chosenText.includes('Nissan Magnite (CROSS · 100 HP) Cash with registration: 885,800 EGP')
    && !chosenText.includes('tap a kind'),
    `cars chosen type pages its rows: SUV card says 101, page draws ${chosenDrawn}, ${visibleWords(chosen)} visible words`);
}
console.log('batch35 audit ok');
