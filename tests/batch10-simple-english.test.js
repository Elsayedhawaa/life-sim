/* Batch10 simple English: hard words stay out of player-facing text, building
   choices keep one short plain help line each, and ids/CSS are untouched. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const views = read('src/ui/views.js');
const land = read('src/systems/landSpec.js');

/* Building specs: plain labels, plain row titles, help line for each row. */
for (const plain of ['Standalone villa', 'Tower of flats', 'Shops and flats building',
  'Cheap contractor', 'Best contractor', 'Gate with a motor', 'helper room with bathroom',
  'stone-chip stairs', 'metal shutter door', 'name board', 'Empty kitchen, fit it later']) {
  assert.ok(land.includes(plain), 'plain building label missing: ' + plain);
}
for (const title of ['Lifts', 'Lift model', 'How many people fit in the lift', 'Lift inside finish',
  'Lobby', 'Lobby size', 'Lobby finish', 'Man at the door', 'Post boxes', 'Iron bars']) {
  assert.ok(views.includes(`'${title}'`), 'plain building row title missing: ' + title);
  assert.ok(new RegExp(`'${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}': '[^']{10,}'`).test(views),
    'one short plain help line missing for: ' + title);
}

/* Whole game: the hard word is gone, the plain words are in its place. */
const all = ['src/ui/views.js', 'src/ui/businessScreens.js', 'src/ui/propertyDevView.js',
  'src/ui/companyConstructionView.js', 'src/ui/careerMarket.js', 'src/ui/documents.js',
  'src/systems/completeLifeSystems.js', 'src/ui/ledgerHistory.js'] /* weak15-e: Money moves fold lives in the ledger-history leaf */
  .map(read).join('\n');
for (const [hard, plain] of [
  ['Consular Visa Desk', 'Embassy Visa Desk'],
  ['International Remittance Channels', 'Sending money home'],
  ['Transaction History', 'Money moves'],
  ['Fertility clinic', 'Clinic for help having a baby'],
  ['Current postgraduate study', 'Study after your first degree'],
  ['Core Life Ambition', 'Your big goal in life'],
  ['Staffing brief', 'Staff plan for the manager'],
  ['Gear is down', 'Equipment is down'],
  ['Holiday let', 'Rent to holiday guests'],
  ['Opt out of the pension', 'Stop the pension'],
  ['End Courtship', 'End dating'],
  ['Sell Position', 'Sell this investment'],
]) {
  assert.ok(!all.includes(hard), 'hard wording still shown: ' + hard);
  assert.ok(all.includes(plain), 'plain wording missing: ' + plain);
}

/* Renaming words must not rename ids or break CSS. */
for (const id of ['biz-premises-rent', 'dev-rent-vacant', 'send-remittance', 'set-ledger-filter', 'set-facade']) {
  assert.ok((views + read('src/main.js') + read('src/systems/businessPremises.js')).includes(id), 'action id changed: ' + id);
}
assert.ok(!/profit left[-:]/.test(all), 'CSS margin was renamed');
assert.ok(!/data-action="[^"]* [^"]*"/.test(all), 'an action id gained a space');
console.log('batch10 simple english ok');
