import { readHisSave } from './helpers/hisSave.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
/* v223 - on a married man's Relationships & Marriage page the spouse card ("Hoda · Together / Wants children / Counselling / Separate") printed twice,
   once above the second-wife text and once below it. His May 1998 save. */
const raw = readHisSave(process.env.HIS_SAVE || '/downloads/his-working-copy-localstorage-2026-12-04-3fd9b475.json');
const store = new Map(Object.entries(raw));
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { loadGameFromStorage } = await import('../src/core/gameLoop.js');
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const S = loadGameFromStorage();
const text = renderPeopleTabHtml(S, { peopleSub: 'marriage' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const spouse = S.people[S.relations.spouseIds[0]];
const cards = text.split(`${spouse.firstName} · Together`).length - 1;
assert.equal(cards, 1, `the spouse card prints once, printed ${cards}`);
assert.equal(text.split('Counselling').length - 1, 1, 'one Counselling button');
console.log('v223 spouse card once - OK');
