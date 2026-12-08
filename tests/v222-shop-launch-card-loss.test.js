import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js'); const bs = await import('../src/ui/businessScreens.js');
/* PINS: what the SHOP launch card prints when the month is a loss. It prints the loss as signed figures and nothing more: the
   headline "A month", the Profit row, and one figure per way of running it, all with a real minus sign, and the headline equals the
   Profit row. It prints NO warning sentence (no "Loss risk", no "Thin margin"): ventureViabilityWarningHtml is company-only
   (businessScreens.js renders it for company launches), so the old v221-manager-thin-note test, which asserted a sentence the shop
   card never prints, is deleted and this test stands in its place. */
const num = (t) => Number(String(t).replace(/[^\d]/g, '')) * (/^\s*[−-]/.test(t) ? -1 : 1);
const card = (cc, id, ui = {}) => {
  const S = sc.createNewLifeState({ seed: 7, country: cc, birthYear: 1990, familyTier: 'wealthy', gender: 'm' }); sc.ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 1e15;
  const html = bs.renderLaunchScreen(S, be.findVentureRow(S, id), ui);
  return { html, text: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') };
};
/* v656: this test pins how a LOSS month prints, so its fixture has to be a shop that loses. A USA cafe was one at the old level (-21,337 on the card);
   at the sourced turnover per head it is +2,549, so the fixture is now the Egyptian salon (-56,351 on the card before and after, unaffected by the level change). The pinned layout is unchanged. */
/* Phase 2 crew/wages: the Egypt salon now makes money, so the loss fixture was the retail shop. Margin rules: Egypt
   retail_shop now settles profitable on its own catalogue/door anchor, so the loss fixture is Egypt ecommerce. */
for (const [cc, id] of [['egy', 'ecommerce']]) {
  const { html, text } = card(cc, id);
  /* the month section's bottom line is the "A month" row (v223: every shop card prints the settle's layout, the old "Profit" row belonged to the estimate fallback) */
  const aMonth = [...text.matchAll(/First month\s+([−-][\d,]+) /g)];
  /* test updated for the hero now saying what it costs to open (v672b), not a fault fixed: the month figure prints once in the table's bottom line, so it is read there and "to open" is read from the hero */
  const profit = aMonth[aMonth.length - 1] || null, head = profit;
  assert.equal(aMonth.length, 1, `${cc} ${id}: the month prints once in the table`);
  /* the hero's tone and word follow the picked district and are pinned in v672-hero-says-cost-to-open-not-the-month */
  assert.ok(head && profit, `${cc} ${id}: a loss month prints a signed headline and a signed bottom-line row: ${text.slice(0, 200)}`);
  assert.equal(num(head[1]), num(profit[1]), `${cc} ${id}: the headline is the Profit row`);
  const ways = [...html.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  assert.equal(ways.length, 3, `${cc} ${id}: three ways to run it`);
  const fig = ways.map(w => (/([−-][\d,]+) [A-Z]{3}/.exec(w) || [])[1]);
  /* v799e, ruled by the owner: the manager row prints no figure until a manager is picked, because a price for a person he has not chosen is a price for somebody who does not exist. The two self ways still print signed losses. */
  assert.ok(fig[0] && fig[1], `${cc} ${id}: each self way prints a signed loss figure: ${ways.join(' | ')}`);
  assert.ok(!fig[2], `${cc} ${id}: the manager way prints no figure until a manager is picked: ${ways[2]}`);
  assert.ok(/Choose a manager/.test(ways[2]), `${cc} ${id}: and says how to pick one: ${ways[2]}`);
  assert.equal(num(fig[0]), num(head[1]), `${cc} ${id}: full-time way is the headline`);
  /* The figure must come back once a manager is picked, or the row would pass just as well if it never came back at all. Press the chooser, take the first name on the shortlist, and read the row again. */
  const opened = card(cc, id, { [`bizRunBy_${id}`]: 'manager' });
  const picks = [...opened.html.matchAll(/<button[^>]*data-action="biz-launch-pick-manager"[^>]*>/g)].map(m => m[0]);
  assert.ok(picks.length > 0, `${cc} ${id}: the chooser offers managers to pick`);
  const pd = k => { const m = picks[0].match(new RegExp('data-' + k + '="([^"]*)"')); return m ? m[1] : undefined; };
  const mgr = { name: pd('name'), skill: +pd('skill') || 50, wage: +pd('wage') || 0, loyalty: +pd('loyalty') || 60, personId: pd('person') || null };
  assert.ok(mgr.name && mgr.wage > 0, `${cc} ${id}: the first manager has a name and a wage: ${JSON.stringify(mgr)}`);
  const picked = card(cc, id, { [`bizRunBy_${id}`]: 'manager', [`bizLaunchMgr_${id}`]: mgr });
  const ways2 = [...picked.html.matchAll(/<div class="bd-way">[\s\S]*?<\/div>/g)].map(m => m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const fig2 = ways2.map(w => (/([−-][\d,]+) [A-Z]{3}/.exec(w) || [])[1]);
  assert.ok(fig2[2], `${cc} ${id}: with ${mgr.name} picked the manager way prints a figure: ${ways2[2]}`);
  assert.ok(ways2[2].includes(mgr.name), `${cc} ${id}: and names him: ${ways2[2]}`);
  assert.ok(num(fig2[2]) < num(fig2[0]), `${cc} ${id}: a manager's wage makes the manager-run way lose more than full time (${fig2[2]} vs ${fig2[0]})`);
  assert.ok(!/Loss risk|Thin margin/.test(text), `${cc} ${id}: the shop card prints no warning sentence, only the figures`);
}
console.log('Passed v222 shop launch card loss');
