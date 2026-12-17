import {STYLE_FLOOR_PLANS} from '../data/styleFloorPlans.js';
import {regionalRoomName, roomBelongsToHome, flatPlanRooms} from './homeRegionalStyle.js';
/* ============================================================================
   Plan-room lookup — which room number is which room, for every home shape.
   ----------------------------------------------------------------------------
   The room lists themselves live in A101_SCHEMATICS (src/ui/visualEngine3d.js)
   and that file is owned by the dossier worker, so this table MIRRORS it:
   same room numbers, same keys, same names (in plain words). If a plan
   changes there, this table must change with it — the node check in
   /tmp (gen_lookup) re-derives it from A101_SCHEMATICS to catch drift.
   Furnished state is keyed by room NUMBER now (old saves that stored the
   generic key — living/kitchen/... — still read through the key fallback).
   ========================================================================== */

export const FURNISHABLE_KEYS = ['living', 'kitchen', 'bedroom', 'bathroom', 'kids', 'office'];

/* shape -> rooms in plan order: { no, key, name } */
export const PLAN_ROOMS = {
  studio: [
    { no: '101', key: 'foyer', name: 'Entry Vestibule' },
    { no: '102', key: 'bathroom', name: 'Full Bath & Laundry' },
    { no: '103', key: 'kitchen', name: 'Small narrow kitchen' },
    { no: '104', key: 'living', name: 'Living & Dining Salon' },
    { no: '105', key: 'bedroom', name: 'Sleeping Alcove + Wardrobe' }
  ],
  apartment: [
    { no: '101', key: 'foyer', name: 'Entrance hall' },
    { no: '102', key: 'wc', name: 'Guest WC' },
    { no: '103', key: 'corridor', name: 'Private Gallery Corridor' },
    { no: '104', key: 'living', name: 'Formal Reception & Dining' },
    { no: '105', key: 'kitchen', name: 'Chef Kitchen & Small food room' },
    { no: '106', key: 'bedroom', name: 'Main bedroom + walk-in wardrobe' },
    { no: '107', key: 'bathroom', name: 'Master Ensuite' },
    { no: '108', key: 'kids', name: 'Bedroom 02 (Kids)' },
    { no: '109', key: 'office', name: 'Study / Bedroom 03' }
  ],
  duplex: [
    { no: '101', key: 'foyer', name: 'Entry Hall' },
    { no: '102', key: 'living', name: '2-storey Double-Height Salon' },
    { no: '103', key: 'office', name: 'Guest Majlis / Study' },
    { no: '104', key: 'kitchen', name: 'Island Chef Kitchen' },
    { no: '105', key: 'bathroom', name: 'Powder WC & Utility' },
    { no: '106', key: 'corridor', name: 'Lower Stair Hall' },
    { no: '201', key: 'void', name: 'Open Void Over Salon (below)' },
    { no: '202', key: 'bedroom', name: 'Main bedroom + walk-in wardrobe' },
    { no: '203', key: 'bathroom', name: 'Master Spa Ensuite' },
    { no: '204', key: 'kids', name: 'Kids Bedroom Suites (×2)' },
    { no: '205', key: 'corridor', name: 'Half-floor bridge' },
    { no: '206', key: 'corridor', name: 'Upper Landing' }
  ],
  penthouse: [
    { no: '101', key: 'living', name: 'Panoramic Great Salon & Bar' },
    { no: '102', key: 'kitchen', name: 'Show Kitchen & Wine Cellar' },
    { no: '103', key: 'bedroom', name: 'Main bedroom + walk-in wardrobe' },
    { no: '104', key: 'bathroom', name: 'Marble Hammam & Spa Bath' },
    { no: '105', key: 'kids', name: 'Guest bedroom 2' }
  ],
  townhouse: [
    { no: '101', key: 'foyer', name: 'Entry Hall & Garage Vestibule' },
    { no: '102', key: 'living', name: 'Garden Salon & Dining' },
    { no: '103', key: 'kitchen', name: 'Closed Chef Kitchen' },
    { no: '104', key: 'office', name: 'Study / Maid Suite' },
    { no: '105', key: 'bathroom', name: 'Powder WC' },
    { no: '201', key: 'bedroom', name: 'Master Suite + Dressing' },
    { no: '202', key: 'bathroom', name: 'Master & Family Baths' },
    { no: '203', key: 'kids', name: 'Bedroom 02 & Bedroom 03' }
  ],
  twin_house: [
    { no: '101', key: 'foyer', name: 'Side garden entrance hall' },
    { no: '102', key: 'living', name: 'Salon & 8-SEAT Dining Hall' },
    { no: '103', key: 'kitchen', name: 'Chef Kitchen & Laundry' },
    { no: '104', key: 'office', name: 'Guest Majlis / Office' },
    { no: '105', key: 'bathroom', name: 'Guest WC & Nanny Bath' },
    { no: '201', key: 'bedroom', name: 'Main bedroom + walk-in wardrobe' },
    { no: '202', key: 'bathroom', name: 'Master Jacuzzi Ensuite' },
    { no: '203', key: 'kids', name: 'Suites 02 & 03 + Living' },
    { no: '204', key: 'corridor', name: 'Upper Family Hall' }
  ],
  villa: [
    { no: '101', key: 'foyer', name: 'Portico Foyer' },
    { no: '102', key: 'office', name: 'External Guest Majlis' },
    { no: '103', key: 'wc', name: 'Guest Wash & WC' },
    { no: '104', key: 'corridor', name: 'Central Gallery Axis' },
    { no: '105', key: 'living', name: 'Reception and dining for 10' },
    { no: '106', key: 'kitchen', name: 'Chef Island & Grease Kitchen' },
    { no: '107', key: 'bathroom', name: 'Maid + Laundry + Driver' },
    { no: '201', key: 'bedroom', name: 'Main bedroom + walk-in wardrobe' },
    { no: '202', key: 'bathroom', name: 'His/Hers Spa Bath + Sauna' },
    { no: '203', key: 'corridor', name: 'Family Pyjama Lounge' },
    { no: '204', key: 'kids', name: 'Bedroom Suites 02 & 03' },
    { no: '205', key: 'office', name: 'Private Library / Suite 04' },
    { no: '206', key: 'corridor', name: 'Upper Landing' },
    { no: '301', key: 'bathroom', name: 'Laundry, Ironing & Roof WC' },
    { no: '302', key: 'office', name: 'Roof top-floor flat / gym room' }
  ],
  chalet: [
    { no: '101', key: 'living', name: 'Open Breeze Salon & Dining' },
    { no: '102', key: 'kitchen', name: 'Open Island Bar Kitchen' },
    { no: '103', key: 'bedroom', name: 'Sea-View Master Bedroom' },
    { no: '104', key: 'bathroom', name: 'Sand-Wash Bath & WC' },
    { no: '105', key: 'kids', name: 'Bunk & Twin Guest Cabin' }
  ],
  mansion: [
    { no: '101', key: 'foyer', name: 'Entrance hall' },
    { no: '102', key: 'office', name: 'West Wing Diwan & Library' },
    { no: '103', key: 'living', name: 'East Banquet & Ballroom' },
    { no: '104', key: 'wc', name: 'Cloakroom and washroom' },
    { no: '105', key: 'kitchen', name: 'Commercial Catering & Cold' },
    { no: '106', key: 'bathroom', name: 'Staff Quarters (4 Rooms)' },
    { no: '201', key: 'bedroom', name: 'Main bedroom' },
    { no: '202', key: 'bathroom', name: 'Turkish Hammam & Indoor Spa' },
    { no: '203', key: 'kids', name: '4 family bedrooms (west)' },
    { no: '204', key: 'office', name: 'Private 12-SEAT Cinema & Gym' },
    { no: '205', key: 'corridor', name: 'Round half floor' },
    { no: '301', key: 'office', name: 'Sky Observatory & Winter Garden' },
    { no: '302', key: 'bathroom', name: 'Roof Catering Small food room & WC' }
  ],
  commercial: [
    { no: '101', key: 'living', name: 'Showroom and reception' },
    { no: '102', key: 'office', name: 'Manager office' },
    { no: '103', key: 'kids', name: 'Meeting room' },
    { no: '104', key: 'kitchen', name: 'Staff kitchen' },
    { no: '105', key: 'bathroom', name: 'Toilets' }
  ],
  land: []
};

/* All rooms of a shape's plan (every floor), in plan order. Unknown shape -> []. */
export function planRoomsForShape(shape) {
  return STYLE_FLOOR_PLANS[shape]?.flatMap(f=>f.rooms) || PLAN_ROOMS[shape] || [];
}

/* Only the rooms that can be furnished on a shape's plan. */
export function furnishablePlanRooms(shape, country = '', totalRooms = null, furnishedRooms = {}, flat = null) {
  /* A flat's rooms come from the flat itself, its bedrooms, bathrooms and
     area: the same list the plan draws and the counter counts. */
  if (flat && shape === 'apartment') return flatPlanRooms(flat, furnishedRooms);
  const rooms = planRoomsForShape(shape).filter(r => FURNISHABLE_KEYS.includes(r.key) && roomBelongsToHome(r, shape, totalRooms, furnishedRooms));  return rooms.map(r => ({...r, name:regionalRoomName(r, country, shape)}));
}


/* ---- Rooms from THIS home's layout, not a generic list ------------------
   Name, size, floor, words and the things that fit all come from the
   record: flat or villa or penthouse, area, bedrooms, bathrooms, floor,
   terrace, finish and country. A 78 m² flat, a 400 m² villa and a tower
   penthouse do not share room names or descriptions. Room numbers stay
   the plan numbers where they exist, so old saves keep their furniture. */
const GULF_COUNTRIES = new Set(['sau', 'uae', 'qat', 'kwt']);
const FINISH_WORDS = { bare: 'bare walls, no finish yet', half: 'half finished', standard: 'a plain finish', lux: 'a good finish', super_lux: 'the best finish', ultra: 'the best finish' };
export function homeKindOf(prop) {
  if (!prop) return 'apartment';
  if (prop.isPenthouse || prop.kind === 'penthouse' || prop.shape === 'penthouse') return 'penthouse';
  if (prop.isUnit) return 'flat';
  return prop.shape || 'apartment';
}
function slotKeysFor(key, roomArea, homeKind, roomName) {
  const big = roomArea >= 16, mid = roomArea >= 10;
  if (/terrace/i.test(roomName)) return ['sofa', 'rug', 'lamp', 'fan'];
  if (/laundry/i.test(roomName)) return ['washer', 'dryer', 'cabinet', 'heater'];
  switch (key) {
    case 'kitchen': return mid ? (big ? ['fridge','cooker','dishwasher','microwave','kettle','coffee','dining','ac'] : ['fridge','cooker','dishwasher','microwave','kettle','coffee']) : ['fridge','cooker','microwave','kettle'];
    case 'living': return roomArea >= 30 ? ['sofa','tv','rug','lamp','ac','heater','fan','vacuum'] : roomArea >= 18 ? ['sofa','tv','rug','lamp','ac','fan','vacuum'] : ['sofa','tv','rug','lamp','fan'];
    case 'bathroom': return roomArea >= 7 ? ['washer','dryer','cabinet','shower','heater'] : ['washer','cabinet','shower'];
    case 'bedroom': return mid ? ['bed','wardrobe','mirror','ac','heater','fan'] : ['bed','wardrobe','mirror','fan'];
    case 'kids': return mid ? ['bed','desk','storage','rug','lamp','ac','heater'] : ['bed','desk','storage','rug','lamp','fan'].filter(k=>k!=='fan');
    case 'office': return mid ? ['desk','chair','computer','lamp','storage','ac','heater'] : ['desk','chair','computer','lamp','storage'];
    default: return [];
  }
}
export function layoutRoomsForHome(prop, country = '', year = null) {
  if (!prop) return [];
  const kind = homeKindOf(prop);
  const cc = String(country || prop.country || '').toLowerCase();
  const area = Math.max(20, Number(prop.areaM2) || (kind === 'villa' ? 300 : kind === 'penthouse' ? 220 : 90));
  /* 0 bedrooms is a studio, not a missing number: the old `|| 2` turned
     every 30 m² studio into a two-bedroom flat with a second bedroom. */
  const rawBedrooms = prop.bedrooms == null ? null : Number(prop.bedrooms);
  /* Same derivation as flatPlanRooms: a deed with rooms but no bedroom
     count is rooms - 1 bedrooms (living room counted), not a default
     two bedrooms and two bathrooms the plan never drew. */
  let bedrooms = rawBedrooms == null || !Number.isFinite(rawBedrooms)
    ? (kind === 'villa' ? 4 : kind === 'penthouse' ? 3
      : area < 35 ? 0 : Math.max(0, Math.round(Number(prop.rooms) || 3) - 1))
    : Math.max(0, Math.round(rawBedrooms));
  if (bedrooms < 1 && kind !== 'flat' && kind !== 'studio' && kind !== 'apartment') bedrooms = 1;
  const bathrooms = Math.max(1, Math.round(Number(prop.bathrooms) || (['flat', 'studio', 'apartment'].includes(kind) ? 1 : 2)));
  const floor = Number(prop.floor) || 0;
  const terrace = Number(prop.terraceM2) || (kind === 'penthouse' ? Math.round(area * 0.25) : 0);
  const finish = FINISH_WORDS[prop.finishing] || 'a plain finish';
  const built = Number(prop.builtYear || prop.spec?.builtYear) || null;
  const reception = (cc === 'egy' || GULF_COUNTRIES.has(cc));
  const guestRoom = GULF_COUNTRIES.has(cc) || cc === 'egy' ? 'Guest reception room' : 'Guest room';
  const floorWords = n => kind === 'penthouse' ? `on the top floor${floor ? `, floor ${floor}` : ''}`
    : kind === 'flat' ? `on floor ${floor || 1} of the building`
    : String(n).startsWith('3') ? 'on the roof floor' : String(n).startsWith('2') ? 'upstairs' : 'on the ground floor';
  const homeWords = kind === 'penthouse' ? `this ${area} m² penthouse` : kind === 'flat' ? `this ${area} m² flat` : kind === 'villa' ? `this ${area} m² villa` : `this ${area} m² home`;
  /* The plan says where the flat sits, in the same words as its card and
     record: street side faces the street, rear side is quieter over the
     garden, a corner has windows on two sides. */
  const positionWords = kind !== 'flat' || !prop.positionLabel ? ''
    : prop.corner ? ` This is the ${prop.positionLabel} flat, with windows on two sides.`
    : prop.side === 'street' ? ' This flat faces the street.'
    : prop.side === 'rear' ? ' This flat faces the rear, away from the street, so it is quieter.'
    : prop.side === 'middle' ? ' This is the middle flat on its floor.' : '';
  const eraWords = built ? ` The home was built in ${built}.` : '';
  /* [no, key, name, share of area, use words] */
  let rows;
  if ((kind === 'flat' || kind === 'studio' || kind === 'apartment') && bedrooms < 1) {
    /* A studio is one home in a few rooms: living room, a sleeping
       corner (room 106, so furniture already bought for it stays),
       small kitchen, bathroom. No main bedroom, no second bedroom. */
    rows = [
      ['104', 'living', 'Living room', 0.38, 'The one big room of the studio: sitting and eating happen here.'],
      ['105', 'kitchen', 'Small kitchen', 0.14, 'Small, so only the things that fit are listed.'],
      ['106', 'bedroom', 'Sleeping corner', 0.28, 'Where the bed goes. A studio has no separate bedroom.'],
      ['107', 'bathroom', 'Bathroom', 0.10, 'The only bathroom in the studio, with the washing machine.']
    ];
  } else if (kind === 'flat' || kind === 'studio' || kind === 'apartment') {
    rows = [
      ['104', 'living', reception ? 'Reception and dining room' : 'Living and dining room', 0.30, bedrooms >= 3 ? 'Where guests sit and the family eats.' : 'The one big room: sitting and eating happen here.'],
      ['105', 'kitchen', area < 70 ? 'Small kitchen' : 'Kitchen', 0.12, area < 70 ? 'Small, so only the things that fit are listed.' : 'Cooking and food storage, next to the reception room.'],
      ['106', 'bedroom', 'Main bedroom', 0.18, bathrooms >= 2 ? 'The biggest bedroom, with its own bathroom.' : 'The biggest bedroom. The one bathroom serves the whole flat.']
    ];
    if (bathrooms >= 2) rows.push(['107', 'bathroom', 'Main bathroom', 0.07, 'For the main bedroom.'], ['110', 'bathroom', 'Second bathroom', 0.06, 'For the other rooms and guests.']);
    else rows.push(['107', 'bathroom', 'Bathroom', 0.08, 'The only bathroom in the flat, with the washing machine.']);
    if (bedrooms >= 2) rows.push(['108', 'kids', bedrooms >= 3 ? 'Second bedroom' : 'Second bedroom', 0.15, 'A real second bedroom, smaller than the main one.']);
    if (bedrooms >= 3) rows.push(['109', 'office', area >= 130 ? 'Study / third bedroom' : 'Third bedroom', 0.13, area >= 130 ? 'Big enough to work in or sleep a guest.' : 'The third bedroom. There is no spare room for a study.']);
    else if (area >= 120) rows.push(['109', 'office', 'Study', 0.12, 'A spare room this flat is big enough to have.']);
  } else if (kind === 'penthouse') {
    rows = [
      ['101', 'living', reception ? 'Top-floor reception room' : 'Top-floor living room', 0.32, `The whole top floor is one home. This room opens to the ${terrace} m² terrace.`],
      ['102', 'kitchen', 'Kitchen by the terrace', 0.13, 'Cooking next to the terrace, so food goes straight outside.'],
      ['103', 'bedroom', 'Main bedroom', 0.17, bathrooms >= 2 ? 'The biggest bedroom, with its own bathroom.' : 'The biggest bedroom on the top floor.'],
      ['104', 'bathroom', bathrooms >= 2 ? 'Main bathroom' : 'Bathroom', 0.07, 'Next to the main bedroom.']
    ];
    if (bathrooms >= 2) rows.push(['107', 'bathroom', 'Second bathroom', 0.06, 'For guests and the other bedrooms.']);
    if (bedrooms >= 2) rows.push(['105', 'kids', bedrooms >= 3 ? 'Second bedroom' : 'Guest bedroom', 0.13, 'A bedroom with the top-floor view.']);
    if (bedrooms >= 3 || area >= 200) rows.push(['106', 'office', bedrooms >= 4 ? 'Third bedroom / study' : 'Study', 0.11, 'Quiet end of the top floor, away from the reception room.']);
    if (terrace >= 15) rows.push(['108', 'living', 'Terrace', 0, `Outside space of ${terrace} m², part of this home, not shared with the building.`]);
  } else if (kind === 'villa' || kind === 'mansion' || kind === 'twin_house' || kind === 'townhouse' || kind === 'duplex' || kind === 'chalet') {
    rows = [
      ['102', 'office', guestRoom, 0.10, 'For guests, by the front door, away from the family rooms.'],
      ['105', 'living', reception ? 'Family reception and dining room' : 'Living and dining room', 0.20, 'The big family room on the ground floor.'],
      ['106', 'kitchen', area >= 300 ? 'Big kitchen' : 'Kitchen', 0.11, area >= 300 ? 'Room for a dining table and every appliance.' : 'Cooking for the whole house.'],
      ['107', 'bathroom', 'Laundry and washroom', 0.06, 'Washing and drying for the house, on the ground floor.'],
      ['201', 'bedroom', 'Main bedroom', 0.14, 'Upstairs, away from the guest rooms.'],
      ['202', 'bathroom', bathrooms >= 3 ? 'Family bathroom' : 'Upstairs bathroom', 0.06, bathrooms >= 3 ? `One of ${bathrooms} bathrooms in the house.` : 'Serves the upstairs bedrooms.']
    ];
    if (bedrooms >= 2) rows.push(['204', 'kids', bedrooms >= 4 ? 'Family bedrooms' : 'Second bedroom', 0.16, bedrooms >= 4 ? `The other bedrooms of the ${bedrooms}-bedroom house, upstairs.` : 'The second bedroom, upstairs with the main one.']);
    if (bedrooms >= 3 || area >= 250) rows.push(['205', 'office', 'Study / guest bedroom', 0.10, 'Upstairs, quiet. Work here or sleep a guest.']);
    if (area >= 350) rows.push(['302', 'office', 'Roof room', 0.07, 'A room on the roof floor. Only a house this big has one.']);
  } else {
    return furnishablePlanRooms(prop.shape || 'apartment', cc, prop.rooms, prop.furnishedRooms, prop.isUnit ? prop : null)
      .map(r => ({ ...r, areaM2: Math.max(6, Math.round(area * 0.15)), desc: `${r.name} in ${homeWords}, ${floorWords(r.no)}, with ${finish}.${eraWords}`, slotKeys: slotKeysFor(r.key, area * 0.15, kind, r.name) }));
  }
  const shareTotal = rows.reduce((a, r) => a + r[3], 0) || 1;
  return rows.map(([no, key, name, share, use]) => {
    /* Playtest: reception 25 m² here, living 40.4 on the plan. One
       area truth: share of deed area, no private 0.82 factor; slot
       sizing still reads the old scaled figure. */
    const roomArea = name === 'Terrace' ? terrace : Math.max(4, Math.round(area * share / shareTotal * 10) / 10);
    return { no, key, name, areaM2: roomArea,
      desc: `${roomArea} m² ${floorWords(no)}, in ${homeWords} (${bedrooms < 1 ? 'studio' : `${bedrooms} bed`}, ${bathrooms} bath, ${finish}). ${use}${key === 'living' ? positionWords : ''}${eraWords}`,
      slotKeys: slotKeysFor(key, roomArea * 0.82, kind, name) };
  });
}

/* Room number -> room ({ no, key, name }) on that shape's plan, or null. */
export function findPlanRoom(shape, roomNo) {
  const no = String(roomNo ?? '').trim();
  if (!no) return null;
  return planRoomsForShape(shape).find(r => r.no === no) || null;
}

/* Is this room furnished? Numbers first; the old generic key only counts
   when a save stores no room numbers at all (mirrors the dossier reader). */
export function isPlanRoomFurnished(furnishedRooms, room) {
  const fr = furnishedRooms || {};
  if (!room) return false;
  const hasNumberKeys = Object.keys(fr).some(k => /^\d+$/.test(k));
  return hasNumberKeys ? !!fr[room.no] : !!fr[room.key];
}

/* The label stored for a furnished room (number first, key as fallback). */
export function furnishedLabelFor(furnishedRooms, room) {
  const fr = furnishedRooms || {};
  if (!room) return '';
  return fr[room.no] || fr[room.key] || '';
}

/* Re-key a furnished-rooms map by room number. An old generic-key entry maps
   to the first room of that kind on the plan that has no number yet, so a
   player never loses a room they already paid for. Entries that match no
   room on this plan are kept untouched (they were paid for; the count of
   furnished rooms must not silently shrink). Returns a NEW map. */
export function migrateFurnishedRoomsToNumbers(furnishedRooms, shape) {
  const fr = furnishedRooms || {};
  const rooms = planRoomsForShape(shape);
  const out = {};
  const usedNos = new Set();
  for (const [k, v] of Object.entries(fr)) {
    if (/^\d+$/.test(k)) { out[k] = v; usedNos.add(k); }
  }
  for (const [k, v] of Object.entries(fr)) {
    if (/^\d+$/.test(k)) continue;
    const rm = rooms.find(r => r.key === k && !usedNos.has(r.no));
    if (rm) { out[rm.no] = v; usedNos.add(rm.no); }
    else out[k] = v;
  }
  return out;
}

/* Same as migrate, but ALSO adds the generic key alongside each number, so
   readers that only know the keys (the 3D canvas interior) keep working.
   The dossier reads numbers when any are present, so the keys never
   override the numbers there. Returns a NEW map. */
export function furnishedRoomsWithKeys(furnishedRooms, shape) {
  const numbered = migrateFurnishedRoomsToNumbers(furnishedRooms, shape);
  const out = { ...numbered };
  for (const rm of planRoomsForShape(shape)) {
    if (numbered[rm.no] && !out[rm.key]) out[rm.key] = numbered[rm.no];
  }
  return out;
}

/* Plain words for a space that cannot be furnished (hallway, stairwell,
   lift, entrance hall, guest toilet, open void). key = room key, no = room
   number as shown on the plan. No charge, no state change — just the words. */
export function roomInfoMessage(key, no) {
  const n = String(no ?? '').trim();
  const where = n ? `Room ${n}` : 'This space';
  if (key === 'foyer') return `${where} is the entrance hall, part of the home's layout, not a room you furnish.`;
  if (key === 'wc') return `${where} is a guest toilet, not a room you furnish.`;
  if (key === 'corridor') return `${where} is a hallway. It connects the rooms, it isn't a room you furnish.`;
  if (key === 'void') return `${where} is open space above the room below. Nothing to furnish there.`;
  if (FURNISHABLE_KEYS.includes(key)) return `${where} can be furnished using the room controls below the floor plan.`;
  return `${where} is part of the home's layout, not a room you furnish.`;
}

/* Resolve a furnish click (dossier room or Std/Lux button) to a real room.
   Never furnishes a property the player did not pick and never falls back
   to another property: a pid that matches no owned property, or a pictured
   shape that is only a preview of a different shape, is refused with plain
   words and nothing is charged. Returns { ok, prop, room } or { ok:false, msg }. */
export function resolveFurnishTarget(properties, pid, picturedShape, roomNo) {
  const props = Array.isArray(properties) ? properties : [];
  /* A flat inside an owned building is its own home to furnish: the click
     names the flat, and only that flat's rooms can be furnished. */
  let building = null;
  let prop = props.find(p => p && p.id === pid);
  if (!prop) {
    for (const b of props) {
      const u = (b?.units || []).find(x => x && x.id === pid && x.kind !== 'shop');
      if (u) { prop = u; building = b; break; }
    }
  }
  if (!prop) {
    return { ok: false, msg: props.length
      ? 'This is a preview, furnish rooms in a home you own.'
      : 'Own a home first to furnish rooms permanently.' };
  }
  if (picturedShape && picturedShape !== prop.shape) {
    return { ok: false, msg: 'This is a preview, furnish rooms in a home you own.' };
  }
  const room = layoutRoomsForHome(prop, prop.country || '').find(r => r.no === String(roomNo)) || findPlanRoom(prop.shape, roomNo);
  if (!room || (building && !layoutRoomsForHome(prop, prop.country || '').some(r => r.no === room.no))) {    return { ok: false, msg: building
      ? `There is no room ${roomNo} in ${prop.name}. It is ${prop.areaM2} m² with ${prop.bedrooms} bedroom${prop.bedrooms === 1 ? '' : 's'}, so it has fewer rooms than a house. Nothing was furnished and nothing was charged.`
      : `There is no room ${roomNo} in ${prop.name}. Nothing was furnished and nothing was charged.` };
  }
  if (!FURNISHABLE_KEYS.includes(room.key)) {
    return { ok: false, msg: roomInfoMessage(room.key, room.no) };
  }
  const migrated = migrateFurnishedRoomsToNumbers(prop.furnishedRooms || {}, prop.shape);
  if (migrated[room.no]) {
    return { ok: false, msg: `Room ${room.no} (${regionalRoomName(room, prop.country || '', prop.shape)}) in ${prop.name} is already furnished.` };
  }
  return { ok: true, prop, room, building };
}
