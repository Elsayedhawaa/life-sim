/* Weak14 slice E: pure finance-chart helpers, moved out of
   views.js byte-identical. Imports are the same leaves views.js
   already read (esc, formatMoney, MONTH_NAMES, ledger currency);
   this leaf sits outside every import cycle and views.js imports
   the names back, so every render is unchanged. */
import { esc } from './viewHelpers.js';
import { formatMoney } from '../data/countries.js';
import { MONTH_NAMES } from '../core/schema.js';
import { entryDelta, entryCurrencyIsCurrent } from '../core/ledgerCurrency.js';

/* --- Finance charts: every number comes from S.ledger / S.financeHistory.
   Income vs expenses aggregates CASH-account ledger lines only: a transfer
   between cash and savings writes two lines (one out of cash, one into
   savings), so summing every account would count the same money twice.
   The chart is labelled "cash in vs cash out" for exactly that reason. --- */
/* The money of the months whose lines have left the 400-row ledger. schema.recordLedgerEntry writes a dropped line's money into
   S.ledgerArchive before it goes, one total per month and currency, so a closed month's line in the chart is fixed instead of
   being rebuilt from whatever the cap still holds. v676y - before this, a closed year's out fell by 205,610 the month sixteen of
   its lines were pruned, and the chart's Total out fell with it. */
function financeArchivedEntries(S) {
  const out = [];
  const months = S && S.ledgerArchive && S.ledgerArchive.months;
  if (!months || typeof months !== 'object') return out;
  for (const slot of Object.values(months)) {
    if (!slot || typeof slot !== 'object') continue;
    const year = Number(slot.year) || 0; const month = Number(slot.month) || 1;
    if (!year) continue;
    for (const [cur, t] of Object.entries(slot.byCurrency || {})) {
      if (!t || typeof t !== 'object') continue;
      const base = { year, month, currency: cur || undefined, account: 'cash', archived: true };
      if (Number(t.in) > 0) out.push({ ...base, id: `archived:${year}-${month}:${cur}:in`, delta: Number(t.in) });
      if (Number(t.out) > 0) out.push({ ...base, id: `archived:${year}-${month}:${cur}:out`, delta: -Number(t.out) });
      if (Number(t.bizRevenue) > 0) out.push({ ...base, id: `archived:${year}-${month}:${cur}:biz`, delta: Number(t.bizRevenue), bizRevenue: true });
    }
  }
  return out;
}
function financeCashEntries(S) {
  const entries = Array.isArray(S.ledger) ? S.ledger : [];
  return entries.filter(e => e && e.category !== 'fx' && (e.account === 'cash' || !e.account)).map(e => entryCurrencyIsCurrent(S, e) ? e : { ...e, delta: entryDelta(S, e) }); /* a pure currency conversion is not money in or out */
}
/* Every cash line the money-in / money-out chart counts: the ones still in the ledger, plus the stored month totals of the ones
   that left it. The cash-balance chart keeps using the live lines, because an archived total has no running balance to plot. */
function financeChartEntries(S) {
  const archived = financeArchivedEntries(S).filter(e => !e.bizRevenue).map(e => entryCurrencyIsCurrent(S, e) ? e : { ...e, delta: entryDelta(S, e) });
  return [...financeCashEntries(S), ...archived];
}

function financeBuckets(entries) {
  // Monthly buckets when the history covers a year or less, yearly above
  // that. Returns { mode, buckets: [{ key, label, income, expenses }], truncated }
  const months = entries.map(e => ({ y: Number(e.year) || 0, m: Number(e.month) || 1, d: Number(e.delta) || 0 }));
  if (!months.length) return { mode: 'month', buckets: [], truncated: false };
  const keys = months.map(x => x.y * 12 + (x.m - 1));
  const span = Math.max(...keys) - Math.min(...keys);
  const byKey = new Map();
  const add = (key, label, d) => {
    if (!byKey.has(key)) byKey.set(key, { key, label, income: 0, expenses: 0 });
    const b = byKey.get(key);
    if (d > 0) b.income += d; else b.expenses += Math.abs(d);
  };
  if (span <= 11) {
    for (const x of months) add(x.y * 12 + (x.m - 1), `${MONTH_NAMES[(x.m - 1) % 12].slice(0, 3)} ${x.y}`, x.d);
    return { mode: 'month', buckets: [...byKey.values()].sort((a, b) => a.key - b.key), truncated: false };
  }
  for (const x of months) add(x.y, String(x.y), x.d);
  let buckets = [...byKey.values()].sort((a, b) => a.key - b.key);
  let truncated = false;
  if (buckets.length > 24) { buckets = buckets.slice(-24); truncated = true; }
  return { mode: 'year', buckets, truncated };
}

function financeGroupedBarSvg(S, buckets, opts) {
  const W = 760, H = 196, padL = 10, padR = 10, padT = 30, padB = 24;
  const maxV = Math.max(1, ...buckets.map(b => Math.max(b.income, b.expenses)));
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const gw = plotW / buckets.length;
  const barW = Math.max(6, Math.min(30, gw * 0.30));
  const yFor = v => (padT + plotH - (v / maxV) * plotH).toFixed(1);
  const bars = buckets.map((b, i) => {
    const cx = padL + gw * (i + 0.5);
    const inH = Math.max(0, (b.income / maxV) * plotH);
    const exH = Math.max(0, (b.expenses / maxV) * plotH);
    return `
      <g data-bucket="${esc(b.label)}" data-income="${Math.round(b.income)}" data-expenses="${Math.round(b.expenses)}">
        <rect x="${(cx - barW - 2).toFixed(1)}" y="${yFor(b.income)}" width="${barW.toFixed(1)}" height="${inH.toFixed(1)}" style="fill:var(--chart-green)" rx="2"/>
        <rect x="${(cx + 2).toFixed(1)}" y="${yFor(b.expenses)}" width="${barW.toFixed(1)}" height="${exH.toFixed(1)}" style="fill:var(--chart-terracotta)" rx="2"/>
      </g>`;
  }).join('');
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="180" role="img" aria-label="${esc(opts.ariaLabel)}" style="background:var(--bg-chart);border:1px solid var(--line-soft);border-radius:8px;display:block">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" style="stroke:var(--chart-grid)"/>
      ${bars}
    </svg>${(() => {
      /* Labels are page text at a readable size, not svg text scaled down with the chart: first, highest and last period only. */
      const hi = buckets.reduce((bi, b, i) => (b.income > buckets[bi].income ? i : bi), 0);
      const picks = [...new Set([0, hi, buckets.length - 1])].sort((x, y) => x - y);
      const part = (b) => `${esc(b.label)}: ${b.income > 0 ? `in ${esc(formatMoney(b.income, S.country))}` : ''}${b.income > 0 && b.expenses > 0 ? ', ' : ''}${b.expenses > 0 ? `out ${esc(formatMoney(b.expenses, S.country))}` : ''}${b.income <= 0 && b.expenses <= 0 ? 'nothing' : ''}`;
      return `<div class="chart-labels" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:0.78rem;margin-top:4px;color:var(--ink-secondary)">${picks.map(i => `<span>${part(buckets[i])}</span>`).join('')}</div>`;
    })()}`;
}

function financeLineSvg(S, pts, opts) {
  // pts: [{ label, value }] in chronological order. Honest flat-line guard:
  // callers only call this with >= 2 points.
  const W = 760, H = 170, padL = 10, padR = 10, padT = 28, padB = 24;
  const vals = pts.map(p => p.value);
  const minV = Math.min(...vals), maxV = Math.max(...vals);
  const span = (maxV - minV) || 1;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xFor = i => (padL + (pts.length === 1 ? plotW / 2 : (i / (pts.length - 1)) * plotW)).toFixed(1);
  const yFor = v => (padT + plotH - ((v - minV) / span) * plotH).toFixed(1);
  const points = pts.map((p, i) => `${xFor(i)},${yFor(p.value)}`).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${xFor(i)}" cy="${yFor(p.value)}" r="3" style="fill:${opts.color}" data-point-label="${esc(p.label)}" data-point-value="${Math.round(p.value)}"/>`).join('');
  return `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="160" role="img" aria-label="${esc(opts.ariaLabel)}" style="background:var(--bg-chart);border:1px solid var(--line-soft);border-radius:8px;display:block">
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" style="stroke:var(--chart-grid)"/>
      <polyline fill="none" style="stroke:${opts.color}" stroke-width="2.2" points="${points}"/>
      ${dots}
    </svg>${(() => {
      const hi = pts.reduce((bi, p, k) => (p.value > pts[bi].value ? k : bi), 0);
      /* v223 - ONE LABEL PER MONTH. The highest point and the last point can fall in the same
         month (his May 1998 held both the peak and the closing balance), which printed the month
         twice with two figures. Keep the closing point's label; the caption already names the
         highest and lowest cash figures. */
      const picked = [...new Set([0, hi, pts.length - 1])];
      const kept = [];
      for (const k of [...picked].sort((a, b) => b - a)) {
        if (!kept.some(j => pts[j].label === pts[k].label)) kept.push(k);
      }
      const picks = kept.sort((x, y) => x - y);
      return `<div class="chart-labels" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-size:0.78rem;margin-top:4px;color:var(--ink-secondary)">${picks.map(k => `<span>${esc(pts[k].label)}: ${opts.valueWord ? esc(opts.valueWord) + ' ' : ''}${esc(formatMoney(pts[k].value, S.country))}</span>`).join('')}</div>`;
    })()}`;
}

export { financeArchivedEntries, financeCashEntries, financeChartEntries,
  financeBuckets, financeGroupedBarSvg, financeLineSvg };
