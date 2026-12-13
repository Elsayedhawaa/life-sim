/* Rooms change with the layout: a 78 m² flat, a 400 m² villa and a tower
   penthouse have different room names, sizes, words and things that fit.
   No generic room description. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { layoutRoomsForHome, resolveFurnishTarget } from '../src/ui/planRoomLookup.js';
import { buyRoomItem, roomItemOptions } from '../src/systems/completeLifeSystems.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

const flat = { id: 'f2a', isUnit: true, unitLabel: 'Flat 2A', name: 'Flat 2A, My building in Nasr City',
  shape: 'apartment', country: 'egy', city: 'Cairo', areaM2: 78, bedrooms: 2, bathrooms: 1,
  floor: 2, rooms: 4, finishing: 'standard', furnishedRooms: {}, conditionPct: 80 };
const villa = { id: 'villa1', name: 'My villa', shape: 'villa', country: 'egy', city: 'Cairo',
  areaM2: 400, bedrooms: 5, bathrooms: 3, rooms: 8, finishing: 'lux', builtYear: 1990,
  furnishedRooms: {}, upgrades: [], conditionPct: 95 };
const pent = { id: 'pent1', isUnit: true, isPenthouse: true, kind: 'penthouse', unitLabel: 'Penthouse',
  name: 'Penthouse, Tower in Zamalek', shape: 'apartment', country: 'egy', city: 'Cairo',
  areaM2: 240, terraceM2: 60, bedrooms: 3, bathrooms: 2, floor: 12, rooms: 6,
  finishing: 'super_lux', furnishedRooms: {}, conditionPct: 98 };

const fr = layoutRoomsForHome(flat, 'egy', 1996);
const vr = layoutRoomsForHome(villa, 'egy', 1996);
const pr = layoutRoomsForHome(pent, 'egy', 1996);
const names = rs => rs.map(r => r.name);
console.log('flat:', names(fr).join(' | '));
console.log('villa:', names(vr).join(' | '));
console.log('penthouse:', names(pr).join(' | '));

ok(fr.length === 5 && !fr.some(r => r.key === 'office'), `78 m² flat: ${fr.length} rooms, no study`);
ok(vr.length >= 8 && vr.some(r => r.name === 'Roof room') && vr.some(r => r.name === 'Guest reception room'),
  `400 m² villa: ${vr.length} rooms, guest reception and roof room`);
ok(pr.some(r => r.name === 'Terrace' && r.areaM2 === 60), 'penthouse has its own 60 m² terrace room');
ok(pr.some(r => /top floor/.test(r.desc) && /floor 12/.test(r.desc)), 'penthouse words say top floor, floor 12');
ok(fr.every(r => /78 m² flat/.test(r.desc) && /floor 2/.test(r.desc)), 'flat words say 78 m² flat, floor 2');
ok(vr.every(r => /400 m² villa/.test(r.desc) && /built in 1990/.test(r.desc)), 'villa words say 400 m² villa, built 1990');
const allDesc = [...fr, ...vr, ...pr].map(r => r.desc);
ok(new Set(allDesc).size === allDesc.length, 'no two room descriptions are the same');
ok(!allDesc.some(d => /Panoramic|Chef|Majlis|Ensuite|Salon|Vestibule/i.test(d)), 'plain words, no hard English');

/* sizes follow the home */
const fLiv = fr.find(r => r.key === 'living'), vLiv = vr.find(r => r.key === 'living');
ok(vLiv.areaM2 > fLiv.areaM2 * 2, `living room size follows home: flat ${fLiv.areaM2} m², villa ${vLiv.areaM2} m²`);
ok(fr.reduce((a, r) => a + r.areaM2, 0) <= 78, 'flat room sizes fit inside 78 m²');

/* things that fit follow the room */
const fKit = fr.find(r => r.key === 'kitchen'), vKit = vr.find(r => r.key === 'kitchen');
ok(!fKit.slotKeys.includes('dining') && vKit.slotKeys.includes('dining'),
  `small flat kitchen (${fKit.areaM2} m²) has no dining table place, villa kitchen (${vKit.areaM2} m²) does`);
const fBath = fr.find(r => r.key === 'bathroom');
ok(!fBath.slotKeys.includes('dryer'), `one small bathroom (${fBath.areaM2} m²): no dryer place`);
ok(vr.find(r => /Laundry/.test(r.name)).slotKeys.includes('dryer'), 'villa laundry takes washer and dryer');
ok(pr.find(r => r.name === 'Terrace').slotKeys.join() === 'sofa,rug,lamp,fan', 'terrace things are outdoor things only');

/* buying a thing that does not fit is refused plainly, nothing charged */
const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: 'middle' });
ensureExtendedState(S);
S.year = 1996; S.month = 1; S.player.age = 34; S.age = 34; S.money.cash = 5000000;
S.activeScene = null; S.sceneQueue = [];
const building = { id: 'b1', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
  areaM2: 960, floors: 4, units: [flat], furnishedRooms: {} };
S.housing.properties = [building];
const dining = roomItemOptions(S, 'kitchen', 'dining')[0];
const cash0 = S.money.cash;
const refused = buyRoomItem(S, flat.id, fKit.no, 'kitchen', 'dining', dining.item.id);
ok(!refused.ok && /No room for a dining table/.test(refused.msg) && S.money.cash === cash0,
  'dining table in the small flat kitchen refused, no charge: ' + refused.msg);
const fridge = roomItemOptions(S, 'kitchen', 'fridge')[0];
ok(buyRoomItem(S, flat.id, fKit.no, 'kitchen', 'fridge', fridge.item.id).ok, 'fridge that fits still buys');

/* furnish target reads the layout: flat has no room 109, penthouse terrace is real */
ok(!resolveFurnishTarget([building], flat.id, 'apartment', '109').ok, 'flat room 109 refused');
const pentBuilding = { ...building, id: 'b2', name: 'Tower in Zamalek', units: [pent] };
ok(resolveFurnishTarget([pentBuilding], pent.id, 'apartment', '108').ok, 'penthouse terrace can be furnished');

/* screen shows the layout words */
S.housing.properties = [villa]; S.housing.mode = 'owned';
S.housing.currentHomeId = villa.id; S.housing.currentHomeUnitId = null;
const html = renderRealEstateTabHtml(S, {});
ok(html.includes('Roof room') && html.includes('400 m² villa') && html.includes('Guest reception room'),
  'villa screen shows its own rooms and words');
ok(!html.includes('Terrace,') && !html.includes('78 m² flat'), 'villa screen has no flat or penthouse words');

console.log('room layout names: all assertions passed');
