import { readHisSave } from './helpers/hisSave.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v659 - A CLOSED BUILDER IS SAID TO BE CLOSED. The save is his May 1998 working copy: El Rehab Court is owned by Hawaa Construction, which closed
   for want of funding. The card used to read "Suspended, 12 months missed ... Moving money into the company resumes it". */
const raw = readHisSave(process.env.WL_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map([['world_life_2_save_v1', raw.world_life_2_save_v1]]);
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
const { loadGameFromStorage, advanceSingleTurn } = await import('../src/core/gameLoop.js');
const { suspendedLine, abandonBuild, reassignBuild, advancePropertyDevelopment } = await import('../src/systems/propertyDev.js');
const S = loadGameFromStorage();
const p = S.propertyDev.projects.find(x => /Rehab/.test(x.name));
const before = JSON.stringify({ months: p.suspended.months, missed: p.suspended.missed.length, left: p.monthsLeft, paid: p.paidSoFar });
for (let i = 0; i < 3; i++) { S.activeScene = null; S.sceneQueue = []; advanceSingleTurn(S); }
assert.equal(JSON.stringify({ months: p.suspended.months, missed: p.suspended.missed.length, left: p.monthsLeft, paid: p.paidSoFar }), before, 'the stored numbers stay as they are under a closed builder');
const line = suspendedLine(S, p);
assert.match(line, /Hawaa Construction has closed/, line);
assert.match(line, /stays stopped and nothing is lost/, line);
assert.ok(!/Moving money|months missed/.test(line), 'no instruction to fund a closed company, no "months missed": ' + line);
assert.equal(p.stalled.code, 'builder_closed', 'the project says its builder closed');
assert.equal(reassignBuild(S, p, p.companyId).ok, false, 'a closed builder cannot take the site back');
const wroteOff = () => S.journal.filter(j => /wrote off El Rehab/.test(j.text || '')).length;
assert.equal(wroteOff(), 0, 'nothing is written off on its own');
assert.equal(abandonBuild(S, p).ok, true);
assert.ok(p.abandoned && wroteOff() === 1, 'writing it off is one journal line, and only when he chooses');
assert.equal(abandonBuild(S, p).ok, false, 'written off once');
console.log('v659 closed builder ok');
