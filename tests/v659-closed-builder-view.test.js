import { readHisSave } from './helpers/hisSave.mjs';
/* v659 view: the closed-builder card has a hand-over button per living property company and a two-tap write-off. His May 1998 save. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const raw = readHisSave(process.env.WL_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map([['world_life_2_save_v1', raw.world_life_2_save_v1]]);
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const { loadGameFromStorage, advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
const { devClosedBuilderAction, DEV_CLOSED_ACTIONS } = await import('../src/ui/propertyDevView.js');
const { propertyCompanies } = await import('../src/systems/companyConstruction.js');
const fresh = () => { const S = loadGameFromStorage(); S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); return S; };
const card = (S, ui) => renderRealEstateTabHtml(S, { reSub: 'develop', ...ui });
const act = (html, action) => { const m = html.match(new RegExp(`data-action="${action}" data-id="([^"]*)"(?: data-biz="([^"]*)")?`)); return m ? { id: m[1], biz: m[2] } : null; };

/* (1) no other company: no hand-over button, the line says so, one write-off button, and no "Moving money" sentence */
let S = fresh(); const p = S.propertyDev.projects.find(x => /Rehab/.test(x.name));
let html = card(S, {});
assert.ok(!/Moving money into the company resumes it/.test(html), 'a closed builder is not told to fund it');
assert.ok(!act(html, 'dev-reassign') && /no other property company/.test(html), 'no hand-over button without a company to hand it to');
assert.ok(act(html, 'dev-abandon'), 'the write-off button is there');
/* (2) first tap on write-off only asks */
let ui = {};
let r = devClosedBuilderAction(S, ui, 'dev-abandon', act(html, 'dev-abandon'));
assert.ok(r.rerenderOnly && !p.abandoned, 'the first tap writes nothing off');
html = card(S, ui);
assert.match(html, /You have paid in 766,695 EGP so far\. Nothing is refunded, and this cannot be undone/, 'the confirm says what he paid in and that nothing comes back');
/* (3) Keep it backs out */
devClosedBuilderAction(S, ui, 'dev-abandon-cancel', act(html, 'dev-abandon-cancel'));
assert.ok(!p.abandoned && !/Yes, write the site off/.test(card(S, ui)), 'Keep it closes the question and keeps the site');
/* (4) hand-over with a second, living property company */
S = fresh(); const p2 = S.propertyDev.projects.find(x => /Rehab/.test(x.name));
const dead = S.career.businesses.find(b => b.id === p2.companyId);
const twin = JSON.parse(JSON.stringify(dead)); twin.id = dead.id + '_two'; twin.name = 'Hawaa Builders Two'; delete twin.dead; delete twin.deadYear; delete twin.deadMonth;
S.career.businesses.push(twin);
assert.ok(propertyCompanies(S).some(c => c.id === twin.id), 'the twin counts as a living property company');
html = card(S, {});
const h = act(html, 'dev-reassign');
assert.ok(h && h.biz === twin.id && /Hand the site to Hawaa Builders Two/.test(html), 'one hand-over button, naming the company');
r = devClosedBuilderAction(S, {}, 'dev-reassign', h);
assert.ok(r.ok && p2.companyId === twin.id && !p2.abandoned, 'the site moves to the new company');
assert.ok(!/has closed/.test(card(S, {})), 'the card no longer says the builder closed');
/* (4b) the new company counts the site as running; once written off it no longer does */
const { companyStatement } = await import('../src/systems/companyConstruction.js');
const running = () => { const st = companyStatement(S, twin); assert.ok(st, 'the twin has a statement'); return st.sites; };
const withSite = running();
devClosedBuilderAction(S, {}, 'dev-abandon-confirm', { id: p2.id });
assert.equal(running(), withSite - 1, 'a written-off site is not a site running on the company');
/* (5) write-off after confirm */
S = fresh(); const p3 = S.propertyDev.projects.find(x => /Rehab/.test(x.name));
ui = {}; devClosedBuilderAction(S, ui, 'dev-abandon', { id: p3.id });
r = devClosedBuilderAction(S, ui, 'dev-abandon-confirm', { id: p3.id });
assert.ok(r.ok && p3.abandoned && p3.abandoned.paid === Math.round(p3.paidSoFar), 'confirmed: written off with what was paid');
html = card(S, {});
assert.ok(!/Under construction/.test(html) || !/El Rehab Court/.test(html.slice(html.indexOf('Under construction'))), 'a written-off site leaves the Under construction list');
assert.ok(DEV_CLOSED_ACTIONS.every(a => typeof a === 'string'));
console.log('v659 view: hand-over, two-tap write-off, keep it, no fund-it sentence - OK');
