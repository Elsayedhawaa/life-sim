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
  push('wages', 'Wages', (Number(pl?.wages) || 0) + (Number(pl?.manager) || 0));
  push('goods', 'Goods', pl?.goods || 0, 'what the items sold cost');
  /* v559 - A SOFTWARE COMPANY'S BILLS HAVE NAMES TOO. Hosting and the platform fee sat inside one lump called other costs,
     so a studio with a 3,015 cloud bill read as 3,158 of nothing in particular. */
  push('cloud', 'Hosting and servers', pl?.cloud || 0, 'what the servers cost a month');
  push('platform', 'Platform and tools', pl?.fixed || 0, 'the software the product runs on');
  const oh = Array.isArray(pl?.overheads) ? pl.overheads : [];
  const ohTotal = oh.reduce((s, o) => s + (Number(o.amount) || 0), 0);
  for (const o of oh) push(o.id || o.label, o.label, o.amount, '');
  const named = (Number(pl?.goods) || 0) + ohTotal + (Number(pl?.cloud) || 0) + (Number(pl?.fixed) || 0);
  push('other', 'Other costs', (Number(pl?.other) || 0) - named);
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
