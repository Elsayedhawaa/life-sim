/* v624 - THE LAST SETTLED MONTH, WHICHEVER RECORD HOLDS IT. A business's settled months live in up to three places and
   they do not always agree: a construction company's own ledger is written newest first and can stop a month short (his
   save settled 1997-05 into the month statement and the generic history while the ledger still ended at April, so the
   loss line read -11,109 against the month's real -15,068); the generic history is written oldest first; and the month
   statement (lastPL) is a single row. The last settled month is the newest DATED row across all three, so no array order
   and no missing row can move the figure. Every runway, loss line and countdown reads this one helper. */
export function lastSettledNet(biz) {
  let newest = null; let newestKey = -Infinity;
  const take = row => {
    if (!row) return; /* Number(null) is 0, so a null row must be skipped before any Number() call, not after */
    const n = Number(row.net);
    if (!Number.isFinite(n)) return;
    const key = (Number(row.year) || 0) * 12 + (Number(row.month) || 0);
    if (key >= newestKey) { newestKey = key; newest = n; }
  };
  for (const row of (biz?.construction?.treasury?.history || [])) take(row);
  for (const row of (biz?.history || [])) take(row);
  take(biz?.lastPL);
  return newest === null ? 0 : newest;
}
