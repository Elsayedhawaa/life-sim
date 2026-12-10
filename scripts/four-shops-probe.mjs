#!/usr/bin/env node
/* HIS FOUR SHOPS ON THE AS-SAVED PROBE. Reads the save the parent fixed (turn 126, August 1998) and prices one month on each
   of the four businesses he owns, next to what the save booked for them. The standing condition on every change that moves a
   number is that no shop he owns gets worse; this prints the reading, and it fails on the three conditions below.
   Usage: node scripts/four-shops-probe.mjs [repoRoot] [savePath]

   THE THREE CONDITIONS IT FAILS ON - a probe that cannot fail is decoration:
     1. A SHOP WITH STAFF AND NO REVENUE. People on the payroll and nothing through the door is a broken month, whatever the
        reason: a shop that is open and staffed trades something.
     2. A LOSS NO LIMIT EXPLAINS. When the month loses money, one of the three things that can bind must have bound - the
        door (limit 'people'), the rota (limit 'staff') or the shelf (limit 'stock'). A loss with none of them binding is the
        model failing to charge something it should, not a shop in trouble.
     3. A COMPUTED MONTH MORE THAN FIFTY PER CENT AWAY FROM THE MONTH THE SAVE BOOKED, AND ONLY WHERE THAT BOOKED MONTH WAS
        SETTLED UNDER THE SAME RULESET. Every settled month carries the ruleset it was settled under (RULESET_VERSION in
        src/systems/businessMonthly.js). His save's booked months predate the demand anchor, the band, the shelf put-back and
        the ledger's spoilage rule, so comparing them with a month settled today measures the rules moving, not a fault. Those
        print as "booked under an older ruleset, not comparable" and do not fail. Fifty per cent is a sanity threshold for the
        comparable case, not an invariant: do not tighten it into one, and do not loosen it to make a red go away. If a shop
        trips it, the answer is to explain what moved, in units, price, goods, wages and spoilage, and to say so.
   It still prints every shop and every figure either way. */
import { readFileSync } from 'node:fs';
const root = process.argv[2] || new URL('..', import.meta.url).pathname;
const savePath = process.argv[3] || process.env.WL_SAVE || '/downloads/p4-save-30925aa7.json';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { ensureExtendedState } = await import(root.replace(/\/$/, '') + '/src/core/schema.js');
const { computeBusinessMonthFull, RULESET_VERSION } = await import(root.replace(/\/$/, '') + '/src/systems/businessMonthly.js');
const S = JSON.parse(readFileSync(savePath, 'utf8'));
ensureExtendedState(S);
console.log('state', S.year, S.month, 'turn', S.turn, 'cash', S.money.cash);
const ids = ['biz_1897', 'biz_591', 'biz_990', 'biz_1927'];
const booked = { biz_1897: 3069, biz_591: -767, biz_990: -750, biz_1927: 982 };
const LIMITS_THAT_EXPLAIN_A_LOSS = new Set(['people', 'staff', 'stock']);
const failures = [];
for (const id of ids) {
  const biz = S.career.businesses.find(b => b.id === id);
  if (!biz) { console.error(`four-shops: ${id} is not in this save; the probe cannot read a shop that is not there.`); process.exit(1); }
  const before = biz.lastPL ? { net: biz.lastPL.net, year: biz.lastPL.year, month: biz.lastPL.month, ruleset: biz.lastPL.rulesetV || null } : null;
  const comparable = !!before && before.ruleset === RULESET_VERSION;
  const pl = computeBusinessMonthFull(S, biz);
  const limit = pl.chain ? pl.chain.limit : null;
  const name = String(biz.name).slice(0, 40);
  console.log(id, name.padEnd(40), String(biz.typeId).padEnd(15), String(biz.mode || '').padEnd(9), 'staff', String((biz.staff || []).length).padStart(2),
    '| rev', String(Math.round(pl.revenue)).padStart(8), 'costs', String(Math.round(pl.costs)).padStart(8), 'net', String(Math.round(pl.net)).padStart(7),
    '| booked', String(booked[id]).padStart(6), '| limit', String(limit || '-').padEnd(6), '| lastPL', before ? before.net + ' (' + before.month + '/' + before.year + ')' : '-',
    '|', before ? (comparable ? 'same ruleset' : 'booked under an older ruleset, not comparable') : 'nothing booked');
  const staff = (biz.staff || []).length + (biz.manager ? 1 : 0);
  if (staff > 0 && !(pl.revenue > 0)) failures.push(`${id}: ${staff} on the payroll and no revenue`);
  if (pl.net < 0 && !LIMITS_THAT_EXPLAIN_A_LOSS.has(String(limit || ''))) failures.push(`${id}: loses ${Math.round(pl.net)} with no door, rota or shelf limit to explain it (limit ${limit || 'none'})`);
  const bookedNet = booked[id];
  if (comparable && bookedNet && Math.abs(Math.round(pl.net) - bookedNet) / Math.abs(bookedNet) > 0.5) {
    failures.push(`${id}: computes ${Math.round(pl.net)} against ${bookedNet} booked, ${Math.round(100 * Math.abs(Math.round(pl.net) - bookedNet) / Math.abs(bookedNet))} per cent away`);
  }
}
if (failures.length) {
  console.log('FAILED:');
  for (const f of failures) console.log('  -', f);
  process.exit(1);
}
console.log('ok four shops: no shop with staff and no revenue, every loss has a limit, and no comparable month is more than half away from the one the save booked');
process.exit(0);
