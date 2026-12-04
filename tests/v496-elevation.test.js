/* v496 THE DEED SAYS WHAT IT IS. A bought or gifted home carries the shape the
   listing sold, so the elevation and the floor plan cannot contradict the
   record: no villa drawn as an apartment tower, no apartment plan under a
   villa heading, and no drawing at all for a deed that records no type. */
import { createNewLifeState, migratePropertyShapes } from '../src/core/schema.js';
import { advanceSingleTurn, resolveActiveSceneChoice } from '../src/core/gameLoop.js';
import { shapeForKind, isDrawnShape } from '../src/data/propertyShape.js';
import { getHousingFor, HOUSING_CATALOG } from '../src/data/institutions.js';
import { offerFirstHome, resolveHome } from '../src/systems/familyFortune.js';
import { buyProperty } from '../src/systems/economyEngine.js';
import { renderHome3dAndFloorplanHtml } from '../src/ui/visualEngine3d.js';
import { propertyFloorPlans } from '../src/ui/visualEngine3d.js';

let fail = 0;
const ok = (c, m) => { if (!c) { fail++; console.log('FAIL ' + m); } };

/* 1. the kind map: catalog kinds to the shapes the plans can draw */
ok(shapeForKind('villa') === 'villa', 'villa kind does not map to villa');
ok(shapeForKind('compound_apt') === 'apartment', 'compound_apt kind does not map to apartment');
ok(shapeForKind('apartment') === 'apartment', 'apartment kind does not map to apartment');
ok(shapeForKind('spaceship') === null, 'an unknown kind must not become a shape');
for (const k of ['villa', 'apartment', 'compound_apt']) ok(isDrawnShape(shapeForKind(k)), `${k} maps to a shape the engine cannot draw`);

/* 2. a real gifted home carries its catalog shape and area (the gift starts at 22) */
const S = createNewLifeState({ country: 'egy', birthYear: 1966, familyTier: 'very_wealthy', seed: 771203, gender: 'm' });
let guard = 0;
while ((S.year < 1988 || (S.year === 1988 && S.month < 7)) && guard++ < 2000) {
  if (S.activeScene) { try { resolveActiveSceneChoice(S, 0); } catch (e) { S.activeScene = null; } }
  else advanceSingleTurn(S);
}
/* The offer waits for a quiet month, so answer any scene the last advance opened. */
for (let q = 0; q < 20 && S.activeScene; q++) { try { resolveActiveSceneChoice(S, 0); } catch (e) { S.activeScene = null; } }
S.familyFortune.homeGifted = false;
const offer = offerFirstHome(S) || (S.familyFortune.homeOffer);
ok(!!offer, 'no first-home gift was offered to a very wealthy family by age 22');
if (offer) {
  const cat = getHousingFor(S.country, S.year).find(h => h.id === offer.catalogId);
  ok(!!cat, 'the gift names a catalog entry that is not in the list');
  const res = resolveHome(S, 'live');
  ok(res && res.ok, 'the gift did not resolve into a property');
  const prop = S.housing.properties.find(p => p.gifted);
  ok(!!prop, 'no gifted property on the record');
  if (prop && cat) {
    ok(prop.shape === shapeForKind(cat.kind), `gifted deed shape is ${prop.shape}, catalog says ${cat.kind}`);
    ok(prop.areaM2 === cat.areaM2, `gifted deed area is ${prop.areaM2}, catalog says ${cat.areaM2}`);
    ok(prop.name === cat.name, 'the deed name and the catalog name disagree');
    /* the drawing follows the record: a villa is not a tower */
    const html = renderHome3dAndFloorplanHtml(prop, { country: 'egy' });
    if (prop.shape === 'villa') {
      ok(!/tower/i.test(html), 'a villa deed still draws a tower callout');
      ok(/villa/i.test(html), 'the villa drawing does not name a villa');
    }
    const floors = propertyFloorPlans(prop.shape, 'egy', prop.areaM2, prop.rooms, {});
    ok(floors.length >= 1, 'the record has no floor plan');
  }
}

/* 3. buying the Smouha villa outright writes a villa deed, not an apartment */
const villa = HOUSING_CATALOG.egy.find(h => h.id === 'prop_11h-smouha-villa');
ok(!!villa, 'the Smouha villa is gone from the catalog');
const S2 = createNewLifeState({ country: 'egy', birthYear: 1966, familyTier: 'very_wealthy', seed: 4242, gender: 'm' });
let g2 = 0;
while ((S2.year < 1986 || (S2.year === 1986 && S2.month < 7)) && g2++ < 2000) {
  if (S2.activeScene) { try { resolveActiveSceneChoice(S2, 0); } catch (e) { S2.activeScene = null; } }
  else advanceSingleTurn(S2);
}
S2.money.cash = Math.max(S2.money.cash || 0, 5e8);
const bought = buyProperty(S2, 'prop_11h-smouha-villa', 'egy', false, true);
ok(bought && bought.ok, 'the villa purchase failed: ' + (bought && bought.msg));
const bprop = S2.housing.properties.find(p => p.catalogId === 'prop_11h-smouha-villa');
if (bprop) {
  ok(bprop.shape === 'villa', `bought villa deed shape is ${bprop.shape}`);
  ok(bprop.areaM2 === villa.areaM2, `bought villa deed area is ${bprop.areaM2}`);
  const html = renderHome3dAndFloorplanHtml(bprop, { country: 'egy' });
  ok(!/tower/i.test(html), 'a bought villa still draws a tower');
  ok(/Villa/i.test(html), 'the bought villa heading does not say Villa');
} else ok(false, 'the bought villa is not on the record');

/* 4. older deeds are repaired from the catalog, and a deed with no entry is left alone */
const old = { id: 'prop_old', catalogId: 'prop_11h-smouha-villa', country: 'egy', name: 'Smouha: Villa', rooms: 4 };
const stray = { id: 'prop_stray', catalogId: 'prop_gone_forever', country: 'egy', name: 'Somewhere' };
const S3 = { year: 1986, housing: { properties: [old, stray], currentHomeId: 'prop_old', currentShape: 'apartment' } };
migratePropertyShapes(S3);
ok(old.shape === 'villa', `the old deed was not repaired: ${old.shape}`);
ok(old.areaM2 === villa.areaM2, `the old deed area was not repaired: ${old.areaM2}`);
ok(S3.housing.currentShape === 'villa', 'the current-home shape stayed on the old value');
ok(stray.shape === undefined, 'a deed with no catalog entry borrowed a shape');

/* 5. a deed with no recorded type shows the plain record, never a drawing */
const plain = renderHome3dAndFloorplanHtml({ id: 'prop_none', name: 'Your flat', rooms: 3, areaM2: 120 }, { country: 'egy' });
ok(!/data-canvas3d/.test(plain), 'a deed with no type still draws a perspective');
ok(/3 rooms/.test(plain) && /120 m²/.test(plain), 'the plain record does not state its rooms and size');
ok(/does not record the building type/.test(plain), 'the plain record does not say why there is no drawing');

if (fail) { console.log(`${fail} failure(s)`); process.exit(1); }
console.log('v496 ok');
