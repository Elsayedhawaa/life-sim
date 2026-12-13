/* Batch21 slice C: next 42 long purposeless player texts cut/condensed,
   plain English, numbers and logic unchanged. Audit: longest player
   strings in src/ (divorce agreement 1,025 chars was the longest real
   one; estate scope note left whole, judge-pinned in v221/batch20).
   The only numbers dropped are the demand-basis history sentence
   (v611, 15/30 in 100, 45 m2) — model history, not a player rule.
   Judge-pinned words kept and named: "No sales at launch" + "does not
   guarantee customers" + "with a paid manager" + "demand usually
   takes a year or two to build, so early losses are normal"
   (v221 enterprise/ramp), "does not guarantee paying users" +
   "part-time" (v221 tech), "Loss risk" + "Scenario check: if sales
   match the assumed" + "sales may come in higher or lower than this
   estimate" (v221 loss-risk), "Low cash buffer" (v221 low-cash),
   "Still building customers" + "year or two" (v221 ramp),
   "The shelf it has to keep: the Goods line above, bought again
   every month." + "needs ... of the shop's own money to buy a
   month of it" + "run dry in its second month" (v839, reverted), "contested trade" (rival-contested-share),
   "Make the top floor a penthouse" (batch13 penthouse),
   "second wife" (v212), "Historical snapshot" +
   "before other housing" (property-deposit-budget, reverted),
   "per cent of your trade that comes back" + "nothing here is a
   second number" (shop-regulars-slice-three, reverted).
   No judge test edited. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
let count = 0;
const cut = (file, now, gone) => {
  const src = read(file); count++;
  ok(src.includes(now), count + ' short line in ' + file + ': ' + now.slice(0, 60));
  ok(!src.includes(gone), count + ' long words gone: ' + gone.slice(0, 60));
};

/* 1-8: family/company rule walls */
cut('src/systems/marriageFamilyEngine.js',
  'No prenup: homes bought after the wedding (even abroad), cars and cash gains split 50/50 after debts.',
  'post-wedding properties (including foreign homes), cars and liquid gains');
cut('src/systems/companyOwnership.js',
  'Company bills are paid before dividends or sale money is split.',
  'Money you may have to pay agreement');
cut('src/systems/companyDivorceShares.js',
  'Notes: 25% down, 12 payments, 0% interest; late fees apply.',
  'Notes:25%down,12monthly payments,0%interest');
cut('src/systems/businessEngine.js',
  'Nothing is earned until you pick a market, finish setting up and open',
  'A company earns nothing until you choose a market, finish preparation');
cut('src/systems/businessEngine.js',
  'Nothing is earned until you pick a product, finish the prototype and beta, and release it.',
  'A tech startup earns nothing until you choose a product');
cut('src/systems/companyReceivables.js',
  'Profit, tax and dividends count cash in, not unpaid bills.',
  'Cash-basis accounting: profit/tax/dividends use received cash');
cut('src/systems/companyMarital.js',
  'Baseline: owned at the wedding = separate; new = shared.',
  'Baseline: wedding-owned company separate, new company shared.');
cut('src/systems/companyContracts.js',
  'One new order a month. 30% held aside until delivery; rest paid when done.',
  'Fictional terms. One new order/month.');
/* 9-16: company panels */
cut('src/systems/companyFamily.js',
  'Switching replaces their pay; it is not a second job.',
  'Job-switch buttons replace their current income');
cut('src/systems/companyBranches.js',
  'No manager means no new sales or making; rent and wages still run.',
  'Without a manager, no new sales or production. Rent/wages still run.');
cut('src/systems/companyEstateReview.js',
  'A staffed company trading 24+ months can get 50% of its share of the tax back',
  'qualifying staffed companies trading 24+ months get 50% of allocated tax back');
cut('src/systems/companyHiring.js',
  'Promotion needs skill 60/85 and 3/6 months, then higher pay.',
  'Promotion needs skill60/85 and 3/6 months service');
cut('src/systems/companyServers.js',
  'The one that runs out first limits service.',
  'separate abstract resources');
cut('src/systems/companyServers.js',
  'Old per-user hosting still runs.',
  'Legacy per-user hosting still runs.');
cut('src/systems/techStartup.js',
  'Funding stays in the reserve and covers losses. You cannot take it out to spend.',
  'Funding stays in the startup reserve and covers operating losses. It cannot be withdrawn');
cut('src/systems/companyLifecycle.js',
  'The reserve covers losses; you cannot take it out to spend.',
  'Reserve covers operating losses and cannot be withdrawn for personal spending.');
/* 17-24: space/migration */
cut('src/systems/companySpace.js',
  'Off-site workers use handling places, not always desks.',
  'Layout allowances. Offsite workers use handling/base positions');
cut('src/systems/companySpace.js',
  'A busy warning shows after 2 full months with customers turned away.',
  'A busy-site warning appears after 2 capacity-filled months with unmet demand.');
cut('src/systems/companyMigration.js',
  'Current jobs and orders must finish first. No free assets or materials.',
  'Existing jobs/orders must clear. No free assets or materials.');
cut('src/systems/companyMigration.js',
  'No free stock, no extra setup charge.',
  'No free inventory or extra setup charge.');
/* 21-28: property/shop cards */
cut('src/ui/views.js',
  'become one penthouse with a ${pq.terraceM2} m² terrace.',
  'join into one penthouse with a ${pq.terraceM2} m² terrace.');
cut('src/ui/views.js',
  'You pay cash in full; the home is theirs.',
  'You pay the full price in cash, and the home is theirs.');
cut('src/ui/views.js',
  'Last month: ${esc(formatMoney(summary.income, S.country))} take-home pay.',
  'Last settled month: ${esc(formatMoney(summary.income, S.country))} take-home income.');
cut('src/ui/views.js',
  "Only this flat's rooms are below.",
  'Only its own rooms are listed below.');
cut('src/ui/businessScreens.js',
  'That is what the lease asks, not a promise, and not what your opening crew can serve.',
  'it is a requirement of the lease, not a promise about the floor');
cut('src/ui/businessScreens.js',
  'per cent is contested trade, and the row above says how much of it the shop opposite takes.',
  'which is what two shops on a street fight over');
cut('src/ui/businessScreens.js',
  'so the shop opposite has almost nothing to take.',
  'so there is almost nothing on this street for the shop opposite to take');
cut('src/ui/businessScreens.js',
  'so it would run dry in its second month. Put that in after opening, or open smaller.',
  'so it is about ${aboutMoney(aMonth - held');
/* 29-35: estimates and launch warnings */
cut('src/ui/propertyDevView.js',
  'it assumes 30 m² of rival supermarket per 1,000 people, which no source gives.',
  'the share rests on an assumed 30 m² of competing supermarket per 1,000 people');
cut('src/systems/businessCatalog.js',
  'Egyptian delivery platforms charge restaurants high-teens to low-thirties per cent',
  'Delivery platforms in Egypt charge restaurants a commission in the high teens');
cut('src/systems/companyDemandChain.js',
  'More than about one walker in seven is a queue on the pavement, not a shop, so fifteen is the ceiling.',
  'Before v611 this read 15 in 100');
cut('src/systems/businessEngine.js',
  'Profit unknown until month one settles.',
  'Profit is unknown until the first month settles.');
cut('src/systems/businessEngine.js',
  'Month one takes ${fmt(pmRev)} against ${fmt(pmCost)} of costs, but opening trade does not last.',
  'but that is opening trade and it does not last.');
cut('src/systems/businessEngine.js',
  'An uncovered loss is a missed bill; three close the business.',
  'A loss you cannot cover becomes a missed bill, and three missed bills close the business.');
cut('src/systems/businessEngine.js',
  'It stays capped unless bought bigger.',
  'It will be capped every month unless it is bought in a bigger format.');
/* 36-42: tabs */
cut('src/ui/views.js',
  'A list is used for its year and two years either side, never across a devaluation.',
  'A list is used for its own year and at most two years either side');
cut('src/systems/commute.js',
  'Getting there takes part of every day.',
  'the way you get there takes a slice of your day');
cut('src/ui/views.js',
  'Miss three payments and the bank can take and sell it.',
  'Miss three payments and the bank can take and sell the building.');
cut('src/ui/businessScreens.js',
  'Still building customers. A new business takes a year or two to fill up, so early losses are normal;',
  'usually takes a year or two to fill its capacity');
cut('src/systems/shopRegulars.js',
  "nothing here is a second number.",
  'the figure they stand for is the repeat rate the month prices');
cut('src/ui/propertyDevView.js',
  'Online orders open at 800 m², the supermarket size;',
  'The ordering app opens at the supermarket rung, 800 m²');
cut('src/ui/views.js',
  'The law here allows it if you can afford it, but your first wife will learn of it and can ask for a divorce.',
  'personal status law here permits a second marriage if financially capable');

ok(count === 42, 'exactly 42 texts cut: ' + count);
/* pinned words still present */
const be = read('src/systems/businessEngine.js'), bs = read('src/ui/businessScreens.js');
for (const pin of ['No sales at launch', 'does not guarantee customers',
  'does not guarantee paying users', 'with a paid manager',
  'demand usually takes a year or two to build, so early losses are normal',
  'Loss risk', 'Scenario check: if sales match the assumed',
  'sales may come in higher or lower than this estimate', 'Low cash buffer']) {
  ok(be.includes(pin), 'pinned kept in businessEngine: ' + pin);
}
for (const pin of ['Still building customers',
  'The shelf it has to keep: the Goods line above, bought again every month.',
  'contested trade']) {
  ok(bs.includes(pin), 'pinned kept in businessScreens: ' + pin);
}
ok(read('src/ui/views.js').includes('Make the top floor a penthouse'),
  'pinned kept in views: Make the top floor a penthouse');
console.log('batch21 long text: all ok');
