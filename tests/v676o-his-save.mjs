/* Shared loader for the v676o store tests: his working save (gzipped, the one localStorage key that holds the life), put into
   a stand-in localStorage and opened through the game's own loadGameFromStorage, so the migrations run exactly as they do for him. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
export const SAVE_KEY = 'world_life_2_save_v1';
export const savedText = gunzipSync(readFileSync(new URL('./v676o-his-working-save.json.gz', import.meta.url))).toString('utf8');
export const gl = await import('../../src/core/gameLoop.js');
export const hs = await import('../../src/systems/householdStatements.js');
export const docs = await import('../../src/ui/documents.js');
export function openSave(text = savedText) { localStorage.setItem(SAVE_KEY, text); return gl.loadGameFromStorage(); }
export function closeScene(S) { S.activeScene = null; S.sceneQueue = []; }
/* the slip as printed, without the live net worth block under it (that block is not part of a closed month) */
export const upToNetWorth = (html) => html.split('<div class="doc-slip-total" style="border-top:none"><span>What moved')[0];

/* v676x - A DECISION HOLDS THE MONTH, SO A FIXTURE MUST ANSWER IT. closeScene drops the visible card and the queue, but a standing
   renewal is rebuilt from the life on the next advance (v676t), so the month never moves. This answers every standing renewal with
   its own first choice - the card's own words, not a fixture's opinion - and clears the queue behind it. */
export async function answerRenewals(S, opts = {}) {
  const PL = await import('../../src/systems/propertyLandlord.js');
  for (const prop of (S.housing?.properties || [])) {
    const l = prop?.landlord?.lease;
    if (!l || !l.renewalOffered) continue;
    if (opts.end) { PL.endTenancy(S, prop, 'fixture: the tenant leaves at the lease end'); continue; }
    const scene = PL.leaseRenewalScene(S, prop);
    if (scene && scene.choices && scene.choices.length) scene.choices[0].effect(S);
  }
  S.activeScene = null;
  S.sceneQueue = [];
}
