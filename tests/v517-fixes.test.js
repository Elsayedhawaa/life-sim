import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { buyPlot, startProject, advancePropertyDevelopment, rentVacantIn, sellVacantIn, vacantUnitsIn, unitHeldBy, unitRentNow, ensurePropertyDev } from '../src/systems/propertyDev.js';
import { rentBusinessPremises, renderBusinessPremisesSection } from '../src/systems/businessPremises.js';
import { renderDevelopSubtabHtml } from '../src/ui/propertyDevView.js';
import { formatMoney } from '../src/data/countries.js';

const esc = (x) => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bare = (v) => formatMoney(v, 'egy').replace(/\s+[A-Z]{3}$/, '');

/* A mixed building he built himself, with a cafe of his standing in one of its ground-floor shops.
   The same setup for each case, so every case reads the real path a player takes. */
function world(seed) {
  const s = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 9e9; s.city = 'Alexandria';
  const bought = buyPlot(s, { country: 'egy', era: 2026, city: 'Alexandria', sizeSqm: 600, floors: 3, district: 'Borg El Arab', perPlotSqm: 2000 });
  assert(bought.ok, 'plot: ' + bought.msg);
  const plot = ensurePropertyDev(s).plots.slice(-1)[0];
  const sp = startProject(s, plot.id, { unitTypeId: 'apartment', buildKind: 'mixed' });
  assert(sp.ok, 'start: ' + sp.msg);
  for (let i = 0; i < 40 && ensurePropertyDev(s).projects.some(p => !p.done); i++) advancePropertyDevelopment(s);
  const shops = ensurePropertyDev(s).units.filter(u => u.kind === 'shop');
  assert(shops.length >= 2, 'shop floors built: ' + ensurePropertyDev(s).units.map(u => u.kind).join(','));
  const held = shops[0];
  createBusiness(s, 'cafe', 'Harbour cafe', {});
  const cafe = s.career.businesses.filter(b => b.typeId === 'cafe').slice(-1)[0];
  const moved = rentBusinessPremises(s, cafe, 'dev:' + held.id);
  assert(moved.ok, 'cafe into the unit: ' + moved.msg);
  assert.equal(unitHeldBy(s, held).id, cafe.id);
  return { s, cafe, held, pn: held.projectName || '' };
}

/* A — a cafe standing in his own unit does not get a district picker, and the card says where the district came from */
{
  const { s, cafe } = world(5171);
  assert.equal(cafe.premises.districtFromUnit, true, 'district comes from the unit');
  const html = renderBusinessPremisesSection(s, cafe);
  assert(!html.includes('biz-set-district'), 'A: no district picker button on a unit-bound shop');
  assert(!/Not placed/.test(html), 'A: the card never offers "Not placed" for a unit-bound shop');
  assert(html.includes(`${cafe.premises.district} (from the unit)`), 'A: the district says it came from the unit');
}

/* C — the card carries the rent the shop gives up, in the card line, not only behind a tap */
{
  const { s, cafe, held } = world(5172);
  const giveUp = unitRentNow(s, held);
  assert(giveUp > 0, 'the unit has a sourced rent');
  const html = renderBusinessPremisesSection(s, cafe);
  assert(/Owned, no rent/.test(html), 'C: the card still reads as owned');
  const cardLine = html.slice(html.indexOf('Owned, no rent'), html.indexOf('Condition:'));
  assert(cardLine.includes(bare(giveUp)), `C: the let figure ${bare(giveUp)} is on the card itself: ${cardLine}`);
  assert(/which you give up/.test(cardLine), 'C: it reads as rent given up, not rent charged');
}

/* B — a held unit is not vacant: the header, the rent total and the sell total all exclude it, and the buttons do what the card says */
{
  const { s, cafe, held, pn } = world(5173);
  const vacantNow = vacantUnitsIn(s, pn);
  assert(!vacantNow.some(u => u.id === held.id), 'B: the held unit is not in the vacant list');
  const rentDry = rentVacantIn(s, pn, true);
  const sellDry = sellVacantIn(s, pn, true);
  assert.equal(rentDry.count, vacantNow.length);
  assert.equal(sellDry.count, vacantNow.length);

  const html = renderDevelopSubtabHtml(s);
  const at = html.indexOf(esc(pn));
  assert(at >= 0, 'B: the building card is on the page');
  const card = html.slice(at);

  const head = card.match(/(\d+) vacant/);
  assert(head, 'B: the card states a vacancy count');
  assert.equal(Number(head[1]), rentDry.count, `B: card vacancy ${head[1]} equals the action's ${rentDry.count}`);
  const used = card.match(/(\d+) used by your shop/);
  assert(used && Number(used[1]) === 1, 'B: the card names the held unit as used by the shop');

  const rentLine = card.match(/Rent the (\d+) vacant · ([\d,]+) [A-Z]{3} a month/);
  assert(rentLine, 'B: the rent line is on the card');
  assert.equal(Number(rentLine[1]), rentDry.count, 'B: the rent button offers the action count');
  assert.equal(rentLine[2], bare(rentDry.monthlyRent), 'B: the rent figure is the action figure');

  const sellLine = card.match(/Sell the (\d+) vacant · ([\d,]+) [A-Z]{3} total/);
  assert(sellLine, 'B: the sell line is on the card');
  assert.equal(Number(sellLine[1]), sellDry.count, 'B: the sell button offers the action count');
  assert.equal(sellLine[2], bare(sellDry.total), 'B: the sell figure is the action figure');

  // the letting the button runs leaves the held unit alone
  const letIt = rentVacantIn(s, pn);
  assert(letIt.ok, 'rent: ' + letIt.msg);
  assert.equal(letIt.count, rentDry.count);
  assert.equal(letIt.monthlyRent, rentDry.monthlyRent);
  assert.equal(held.rented, false, 'B: the held unit stays out of the letting');
  assert.equal(unitHeldBy(s, held).id, cafe.id, 'B: the cafe still trades from it');
}

/* B, the sale side — on a fresh building, the sale pays the figure the card showed and still skips the held unit */
{
  const { s, cafe, held, pn } = world(5174);
  const sellDry = sellVacantIn(s, pn, true);
  const cash = s.money.cash;
  const sold = sellVacantIn(s, pn);
  assert(sold.ok, 'sell: ' + sold.msg);
  assert.equal(sold.count, sellDry.count, 'B: the sale sells the count the card offered');
  assert.equal(sold.total, sellDry.total, 'B: the sale pays the figure the card showed');
  assert.equal(s.money.cash - cash, sold.total, 'B: the money that moves is that figure');
  assert.equal(held.sold, false, 'B: the held unit is not sold');
  assert.equal(unitHeldBy(s, held).id, cafe.id, 'B: the cafe still trades from it');
}
console.log('v517 fixes ok');
