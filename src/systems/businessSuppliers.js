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
  /* THE ROLL DOES NOT TOUCH THE MONTH'S DICE. Drawing from the game's stream here would shift every later draw of the
     month (variance, item mix) the moment a supplier existed, and a saved shop would settle differently for no reason.
     The roll is its own number, fixed by the life, the business, the input and the month, so the same month always
     delivers the same way and the month's own draws are untouched. */
  const roll = typeof rand === 'function' ? rand(S) : deliveryRoll(S, biz, inputId);
  const failed = roll * 100 > Number(supplier.reliabilityPct || 100);
  return { supplier, failed, priceMult: Number(supplier.priceMult) || 1, quality: Number(supplier.quality) || 50 };
}

/* Every input the business buys, rolled once for the month. Returns the notes for the month's own screen line. A missed
   delivery halves what that input has on the shelf; a business that keeps no shelf sells half the month's trade on that
   input instead, which is the same loss in the only place it can be charged. */
/* A stable 0-1 roll for one delivery, from the life's seed, the business, the input and the month. */
export function deliveryRoll(S, biz, inputId) {
  let h = 2166136261 >>> 0;
  const key = `${S?.seed ?? 0}:${biz?.id ?? ''}:${inputId}:${(Number(S?.year) || 0) * 12 + (Number(S?.month) || 0)}`;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h >>> 8) / 16777216;
}

export function applySupplierMonth(S, biz, rand, itemIds = null, opts = {}) {
  const notes = [];
  const misses = [];
  const off = Array.isArray(opts.off) ? opts.off : [];
  if (!biz) return { notes, shortInputs: {} };
  biz.supplierShortInputs = {};
  for (const inputId of Object.keys(INPUT_SUPPLIERS)) {
    if (!(biz.suppliers && biz.suppliers[inputId]) && !DEFAULT_SUPPLIER[inputId]) continue;
    /* a business only buys what it sells: an input no line on its shelf is bought on is not its business */
    const shelfItems = Object.keys(biz.shelf || {}).filter(id => inputForItem(id) === inputId);
    /* what the trade sells, when the caller can say: the catalogue is the honest list of what it buys */
    const buys = shelfItems.length > 0
      || (Array.isArray(itemIds) ? itemIds.some(id => inputForItem(id) === inputId) : !!(biz.suppliers && biz.suppliers[inputId]));
    if (!buys) continue;
    const roll = rollDelivery(S, biz, inputId, rand);
    if (!roll.supplier) continue;
    if (!roll.failed) continue;
    /* v615 - the line is priced by replaying the month with the miss switched off, so the miss has to be switchable */
    if (off.includes('late_delivery')) { misses.push({ inputId, supplierName: roll.supplier.name, units: 0 }); continue; }
    let cut = 0;
    const shelf = biz.shelf || {};
    for (const itemId of shelfItems) {
      const before = Number(shelf[itemId]) || 0;
      shelf[itemId] = Math.floor(before / 2);
      cut += before - shelf[itemId];
    }
    if (cut === 0) {
      /* no shelf to halve: the month itself carries the loss */
      biz.supplierShortInputs[inputId] = true;
      notes.push(`${roll.supplier.name} missed the delivery: half of this month's stock is not there.`);
      misses.push({ inputId, supplierName: roll.supplier.name, units: 0 });
    } else {
      notes.push(`${roll.supplier.name} missed the delivery: ${cut} units short this month.`);
      misses.push({ inputId, supplierName: roll.supplier.name, units: cut });
    }
  }
  return { notes, shortInputs: biz.supplierShortInputs, misses };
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

/* The quality of everything the business buys, as one multiplier on demand: 50 (the standard house) is 1.00, and each
   ten points of quality is one per cent more people through the door. One figure, read by the month. */
export function businessQualityMult(biz) {
  /* Weak9-B: only the inputs this business actually buys. Beans quality
     moved demand for a bakery that sells no coffee, because every
     input in the book was averaged for every shop. */
  const itemIds = [...new Set([
    ...(Array.isArray(biz?.catalog?.items) ? biz.catalog.items.map(it => it && it.id) : []),
    ...(Array.isArray(biz?.lastPL?.items) ? biz.lastPL.items.map(it => it && it.id) : []),
    ...Object.keys(biz?.shelf || {})
  ])];
  const ids = [...new Set(itemIds.map(id => inputForItem(id)).filter(Boolean))]
    .filter(id => Array.isArray(INPUT_SUPPLIERS[id]) && INPUT_SUPPLIERS[id].length > 0);
  let sum = 0, n = 0;
  for (const inputId of ids) {
    const sup = chosenSupplier(biz, inputId);
    if (!sup) continue;
    sum += 1 + (Number(sup.quality) || 50) / 1000 - 0.05;
    n += 1;
  }
  return n ? sum / n : 1;
}

/* The one line a month prints about who it buys from: the house, and what it does to the price. */
export function catalogSupplierLine(biz, itemIds = null) {
  /* v605 - THE LINE NAMES THE INPUT THE SHOP ACTUALLY BUYS. It was pinned to beans, so an electronics shop printed "Beans
     from Nile Roast Supply, the usual price" on its money card. The inputs come from the items the shop sells: the caller
     passes its catalogue's item ids, and a shop that buys nothing on a named input prints no line at all. */
  const ids = Array.isArray(itemIds) && itemIds.length
    ? itemIds
    : [...new Set([
      ...(Array.isArray(biz?.catalog?.items) ? biz.catalog.items.map(it => it && it.id) : []),
      ...(Array.isArray(biz?.lastPL?.items) ? biz.lastPL.items.map(it => it && it.id) : []),
      ...Object.keys(biz?.shelf || {})
    ])];
  const inputs = [...new Set(ids.map(id => inputForItem(id)).filter(Boolean))]
    .filter(id => Array.isArray(INPUT_SUPPLIERS[id]) && INPUT_SUPPLIERS[id].length > 0);
  const parts = [];
  for (const inputId of inputs) {
    const sup = chosenSupplier(biz, inputId);
    if (!sup) continue;
    const price = sup.priceMult < 1 ? `${Math.round((1 - sup.priceMult) * 100)}% cheaper than the usual house`
      : sup.priceMult > 1 ? `${Math.round((sup.priceMult - 1) * 100)}% dearer than the usual house`
      : 'the usual price';
    parts.push(`${inputId === 'beans' ? 'Beans' : inputId} from ${sup.name}, ${price}`);
  }
  return parts.join(' · ');
}
