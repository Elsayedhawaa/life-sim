/* SUPPLIERS.
   A business buys each of its main inputs from one named supplier, and several suppliers are offered for each input, not
   four fixed tiers: two of them sit at the same tier and differ in reliability, because the real choice a shopkeeper makes
   is between a cheaper house that sometimes lets him down and a dearer one that does not.

   One record per supplier, read once a month by the month itself:
   - priceMult moves the cost of that input, so the goods line and the gross margin move with it;
   - quality moves the ticket and the share of customers who come back, through the business's own repeat rate;
   - reliabilityPct is the chance the delivery arrives. A missed delivery halves that input's stock for the month and the
     supplier is named on the month, so the player is told who let him down rather than finding an empty shelf.
   Prices are labelled assumptions, structure is exact: the same supplier always moves the same three numbers.

   The default for every input is the standard house, so a business that never opens this screen trades exactly as it did
   before suppliers existed. */

export const INPUT_SUPPLIERS = {
  beans: [
    { id: 'beans_budget', name: 'Delta Coffee Traders', tier: 'budget', priceMult: 0.85, quality: 30, reliabilityPct: 92, note: 'Cheaper beans, a plainer cup.' },
    { id: 'beans_standard', name: 'Nile Roast Supply', tier: 'standard', priceMult: 1.0, quality: 50, reliabilityPct: 96, note: 'The usual trade beans.' },
    { id: 'beans_house', name: 'Alexandria Coffee House', tier: 'standard', priceMult: 1.05, quality: 55, reliabilityPct: 99, note: 'A little dearer, almost never late.' },
    { id: 'beans_premium', name: 'Cairo Fine Foods', tier: 'premium', priceMult: 1.2, quality: 70, reliabilityPct: 95, note: 'Better beans, a better cup.' },
    { id: 'beans_specialty', name: 'Single-Origin Importers', tier: 'specialty', priceMult: 1.45, quality: 88, reliabilityPct: 88, note: 'Single-origin, small lots, deliveries can slip.' },
    { id: 'beans_direct', name: 'Farm Direct Collective', tier: 'specialty', priceMult: 1.35, quality: 82, reliabilityPct: 78, note: 'Bought direct from the farm, and it shows when they are late.' }
  ]
};

export const DEFAULT_SUPPLIER = { beans: 'beans_standard' };

/* The input a catalogue item is bought on. Coffee is bought as beans; everything else on the shelf is bought as goods. */
export function inputForItem(itemId) {
  const id = String(itemId || '');
  if (/espresso|americano|cappuccino|latte|mocha|flat_white|macchiato|filter|brew|tea|chai|hot_choc/.test(id)) return 'beans';
  return null;
}

export function supplierOptions(inputId) {
  return (INPUT_SUPPLIERS[inputId] || []).map(s => ({ ...s }));
}

export function chosenSupplier(biz, inputId) {
  const list = INPUT_SUPPLIERS[inputId] || [];
  if (!list.length) return null;
  const want = biz?.suppliers?.[inputId] || DEFAULT_SUPPLIER[inputId];
  return list.find(s => s.id === want) || list.find(s => s.id === DEFAULT_SUPPLIER[inputId]) || list[0];
}

/* One choice per input, and the choice is the record the month will read. */
export function setSupplier(S, biz, inputId, supplierId) {
  if (!biz) return { ok: false, msg: 'No business to supply.' };
  const list = INPUT_SUPPLIERS[inputId] || [];
  const supplier = list.find(s => s.id === supplierId);
  if (!supplier) return { ok: false, msg: 'No such supplier for that input.' };
  biz.suppliers = { ...(biz.suppliers || {}), [inputId]: supplier.id };
  return { ok: true, supplier, msg: `${biz.name} buys its ${inputId === 'beans' ? 'coffee' : inputId} from ${supplier.name}.` };
}

/* The month's roll for one input. A missed delivery halves what is on the shelf for that input and is named. */
export function rollDelivery(S, biz, inputId, rand) {
  const supplier = chosenSupplier(biz, inputId);
  if (!supplier) return { supplier: null, failed: false };
  const roll = typeof rand === 'function' ? rand(S) : 0.5;
  const failed = roll * 100 > Number(supplier.reliabilityPct || 100);
  return { supplier, failed, priceMult: Number(supplier.priceMult) || 1, quality: Number(supplier.quality) || 50 };
}

/* Every input the business buys, rolled once for the month. Returns the notes for the month's own screen line. */
export function applySupplierMonth(S, biz, rand) {
  const notes = [];
  if (!biz) return { notes, mult: {} };
  for (const inputId of Object.keys(INPUT_SUPPLIERS)) {
    if (!(biz.suppliers && biz.suppliers[inputId]) && !DEFAULT_SUPPLIER[inputId]) continue;
    const roll = rollDelivery(S, biz, inputId, rand);
    if (!roll.supplier) continue;
    if (roll.failed) {
      /* the delivery did not come: half of what this input has on the shelf is not there this month */
      const shelf = biz.shelf || {};
      let cut = 0;
      for (const itemId of Object.keys(shelf)) {
        if (inputForItem(itemId) !== inputId) continue;
        const before = Number(shelf[itemId]) || 0;
        shelf[itemId] = Math.floor(before / 2);
        cut += before - shelf[itemId];
      }
      notes.push(`${roll.supplier.name} missed the delivery: ${cut} units short this month.`);
    }
  }
  return { notes, mult: {} };
}

/* The price multiplier the goods line uses for one item, from the supplier that item is bought on. */
export function supplierPriceMult(biz, itemId) {
  const inputId = inputForItem(itemId);
  if (!inputId) return 1;
  const supplier = chosenSupplier(biz, inputId);
  return supplier ? Number(supplier.priceMult) || 1 : 1;
}

/* Quality moves the ticket and the share who come back, through the numbers the business already keeps. */
export function supplierQuality(biz, itemId) {
  const inputId = inputForItem(itemId);
  if (!inputId) return null;
  const supplier = chosenSupplier(biz, inputId);
  return supplier ? Number(supplier.quality) || 50 : null;
}
