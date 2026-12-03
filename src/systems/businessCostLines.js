/* v554 — ONE FUNCTION OWNS A MONTH'S COST TOTAL.
   The card a player reads and the settlement that takes his money must be the same list, not two lists that happen to
   agree today: the rows on the screen add up to the pound to the number the wallet moved, because both read this.
   Every line comes from the settled month's own fields, in the order a month runs. A saving is a negative line and
   prints with a plus, so a month that went right says which line did it. Money that landed in other costs without its
   own name still prints as its own line instead of vanishing into the total. */
export function businessCostLines(pl) {
  const rows = [];
  const push = (id, label, amount, detail = '') => {
    const a = Math.round(Number(amount) || 0);
    if (a !== 0) rows.push({ id, label, amount: a, detail });
  };
  push('rent', 'Rent', pl?.rent || 0);
  /* v568 - THE PAYROLL, AS THE THREE THINGS IT IS. The month paid wages to the roster, benefits on top, and the manager's
     own wage, once each. The old row added the manager into "Wages charged last month" and the roster already held him, so
     the same man was charged twice and no row on the screen said so. */
  push('wages', 'Wages charged last month', (Number(pl?.staffWages != null ? pl.staffWages : (Number(pl?.wages) || 0) - (Number(pl?.benefits) || 0))) || 0, 'the roster, at what it is paid');
  push('benefits', 'Benefits on the wages', pl?.benefits || 0);
  push('manager', 'Manager', pl?.manager || 0);
  push('goods', 'Goods', pl?.goods || 0, 'what the items sold cost');
  const oh = Array.isArray(pl?.overheads) ? pl.overheads : [];
  const ohTotal = oh.reduce((s, o) => s + (Number(o.amount) || 0), 0);
  for (const o of oh) push(o.id || o.label, o.label, o.amount, '');
  const named = (Number(pl?.goods) || 0) + ohTotal;
  /* the decisions he runs carry their own monthly cost; it sits inside other, and it is named before anything is left over */
  push('decisions', 'Services you run, fixed each month', pl?.decisionCost || 0);
  /* v574 - WHAT WAS TAKEN IS ITS OWN LINE. A robbery lands inside other, and a month that books 154 he cannot find on the
     screen is the same defect as any other number he cannot reconcile: the month must add up against the card it was
     priced at. */
  push('safety', 'Robbery loss', pl?.safetyCost || 0, 'taken, after what security stopped');
  push('other', 'Other costs', (Number(pl?.other) || 0) - named - (Number(pl?.decisionCost) || 0) - (Number(pl?.safetyCost) || 0));
  push('remote', 'Remote management', pl?.remote || 0);
  push('reinvest', 'Growth reinvestment', pl?.reinvest || 0);
  push('headOffice', 'Head office', pl?.headOffice || 0);
  push('regionalManager', 'Regional manager', pl?.regionalManager || 0);
  push('staffSavings', 'Staff savings', -(Number(pl?.staffSavings) || 0));
  push('supplyChainSaving', 'Supply-chain saving', -(Number(pl?.supplyChainSaving) || 0));
  return rows;
}
export function businessCostTotal(pl) {
  return businessCostLines(pl).reduce((s, r) => s + r.amount, 0);
}
