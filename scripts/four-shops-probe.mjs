#!/usr/bin/env node
/* HIS FOUR SHOPS ON THE AS-SAVED PROBE. Reads the save the parent fixed (turn 126, August 1998) and prices one month on each
   of the four businesses he owns, next to what the save booked for them. The standing condition on every change that moves a
   number is that no shop he owns gets worse; this prints the reading, it does not judge it.
   Usage: node scripts/four-shops-probe.mjs [repoRoot] [savePath] */
import { readFileSync } from 'node:fs';
const root = process.argv[2] || new URL('..', import.meta.url).pathname;
const savePath = process.argv[3] || process.env.WL_SAVE || '/downloads/p4-save-30925aa7.json';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { ensureExtendedState } = await import(root.replace(/\/$/, '') + '/src/core/schema.js');
const { computeBusinessMonthFull } = await import(root.replace(/\/$/, '') + '/src/systems/businessMonthly.js');
const S = JSON.parse(readFileSync(savePath, 'utf8'));
ensureExtendedState(S);
console.log('state', S.year, S.month, 'turn', S.turn, 'cash', S.money.cash);
const ids = ['biz_1897', 'biz_591', 'biz_990', 'biz_1927'];
const booked = { biz_1897: 3069, biz_591: -767, biz_990: -750, biz_1927: 982 };
let worst = 0;
for (const id of ids) {
  const biz = S.career.businesses.find(b => b.id === id);
  if (!biz) { console.error(`four-shops: ${id} is not in this save; the probe cannot read a shop that is not there.`); process.exit(1); }
  const before = biz.lastPL ? { net: biz.lastPL.net, year: biz.lastPL.year, month: biz.lastPL.month } : null;
  const pl = computeBusinessMonthFull(S, biz);
  console.log(id, biz.name.slice(0, 40).padEnd(40), String(biz.typeId).padEnd(15), String(biz.mode || '').padEnd(9), 'staff', String((biz.staff || []).length).padStart(2),
    '| rev', String(Math.round(pl.revenue)).padStart(8), 'costs', String(Math.round(pl.costs)).padStart(8), 'net', String(Math.round(pl.net)).padStart(7),
    '| booked', String(booked[id]).padStart(6), '| lastPL', before ? before.net + ' (' + before.month + '/' + before.year + ')' : '-');
}
process.exit(0);
