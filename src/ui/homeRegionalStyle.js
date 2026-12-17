import {STYLE_FLOOR_PLANS} from '../data/styleFloorPlans.js';
// Fictional regional templates, not a survey of any real address.
const GULF = new Set(['sau', 'uae', 'qat', 'kwt']);
export function regionalRoomName(room, country = '', shape = '') {
  if (STYLE_FLOOR_PLANS[shape]) return room.name;
  if (shape === 'commercial' || shape === 'land') return room.name;
  const countryCode = String(country || '').toLowerCase();
  const jp = countryCode === 'jpn';
  if (countryCode === 'egy' && shape === 'villa') {
    const villaNames = {'101':'Entrance vestibule','102':'Guest reception / study','103':'Guest toilet','104':'Stair hall','105':'Family reception and dining','106':'Separate kitchen','107':'Laundry and washroom','201':'Main bedroom','202':'Family bathroom','203':'Upstairs family hall','204':'Family bedrooms','205':'Study / guest bedroom','206':'Stair landing','301':'Roof laundry and toilet','302':'Roof hobby room'};
    if (villaNames[room.no]) return villaNames[room.no];
  }
  if(countryCode==='gbr' && shape==='townhouse' && room.no==='102') return 'Sitting and dining room';
  const names = {
    foyer: jp ? 'Genkan entrance and shoe storage' : 'Entrance hall',
    wc: jp ? 'Separate toilet' : 'Guest toilet',
    corridor: /landing|upper/i.test(room.name) ? 'Upstairs landing' : 'Hallway',
    void: 'Open space above living room',
    living: jp ? 'Living and dining room' : countryCode === 'egy' ? 'Reception and dining room' : 'Living and dining room',
    kitchen: jp ? 'Kitchen and small food room' : 'Kitchen',
    bedroom: 'Main bedroom and wardrobe',
    bathroom: jp ? 'Bath, washroom and laundry' : 'Bathroom and laundry',
    kids: 'Family bedrooms',
    office: jp ? 'Flexible guest room / study' : GULF.has(countryCode) ? 'Guest majlis / study' : 'Guest room / study'
  };
  if (shape === 'studio') {
    if (room.key === 'bedroom') return 'Sleeping area';
    if (room.key === 'living') return 'Living and dining area';
    if (room.key === 'kitchen') return 'Small kitchen';
  }
  if (String(room.no).startsWith('3') && room.key === 'office') return 'Upper-floor hobby room';
  if (String(room.no).startsWith('2') && room.key === 'office') return 'Study / extra bedroom';
  return names[room.key] || room.name;
}
export function homeStyleNote(country = '', shape = '') {
  if (shape === 'studio') return 'Compact studio: living and sleeping zones share one small home.';
  if (shape === 'chalet') return 'Holiday chalet: shared living space and a compact sleeping area.';
  if (shape === 'penthouse') return 'Top-floor home with living and sleeping rooms on one level.';
  if (country === 'can') return 'Canada-inspired home layout with an entrance storage zone and shared living space. Property details vary.';
  if (country === 'deu') return 'Germany-inspired flat layout with a separate kitchen, entrance hall and living space. Individual buildings vary.';
  if (country === 'usa') return 'US-inspired home layout with a shared living and dining area. Regional and property details vary.';
  if (country === 'gbr') return shape === 'townhouse' ? 'British terraced-home layout with front sitting space, stairs and a rear kitchen.' : 'British flat layout with a compact entrance, living room and separate sleeping spaces.';
  if (country === 'jpn') return 'Japan-inspired layout with a genkan entrance and separate washroom spaces.';
  if (country === 'uae') return 'UAE-inspired home layout. Apartment living and villa guest spaces use different plans.';
  if (country === 'sau') return 'Saudi-inspired family layout with a guest reception area and separate family spaces.';
  if (GULF.has(country)) return 'Gulf-inspired family layout with space for receiving guests.';
  if (country === 'egy') return 'Egypt-inspired family layout with a separate reception area.';
  return 'Contemporary home layout. Local architectural detail is still being expanded.';
}

// The catalog's room count includes the living room. Keep furnished extra rooms
// visible on old saves rather than discarding a room the player paid to equip.
export function roomBelongsToHome(room, shape, totalRooms, furnishedRooms = {}) {
  if (shape !== 'apartment' || !(Number(totalRooms) > 0)) return true;
  if (furnishedRooms[room.no] || furnishedRooms[room.key]) return true;
  const bedrooms = Math.max(1, Number(totalRooms) - 1);
  if (bedrooms < 2 && room.no === '108') return false;
  if (bedrooms < 3 && room.no === '109') return false;
  return true;
}

/* The rooms a flat itself has, from its own bedrooms, bathrooms and area.
   One list drives the plan drawing, the furnish controls and the furnished
   counter, so they can never disagree: an 80 m² two-bedroom flat is a living
   room, a kitchen, two bedrooms and a bathroom, with no study, guest toilet,
   hallway or second reception room drawn in. A study only appears when the
   flat is big enough to hold one on top of its bedrooms; a third bedroom is
   a bedroom, whatever the area. A room already furnished stays listed, so
   nothing paid for disappears. */
export function flatPlanRooms(flat, furnishedRooms = {}) {
  /* Playtest: a bought 90 m², 3-room flat drew bathroom/living/kitchen
     only. The deed carried rooms but no bedrooms; catalogue room count
     includes the living room, so missing bedrooms derive as rooms - 1.
     An explicit 0 stays a studio. */
  const bedrooms = flat?.bedrooms == null
    ? ((Number(flat?.areaM2) || 0) < 35 ? 0 : Math.max(0, Math.round(Number(flat?.rooms) || 0) - 1))
    : Math.max(0, Math.round(Number(flat.bedrooms) || 0));
  const bathrooms = Math.max(1, Math.round(Number(flat?.bathrooms) || 1));
  const area = Number(flat?.areaM2) || 0;
  const rooms = [
    { no: '104', key: 'living', name: 'Living room' },
    { no: '105', key: 'kitchen', name: 'Kitchen' },
    ...(bedrooms >= 1 || furnishedRooms['106'] || furnishedRooms.bedroom
      ? [{ no: '106', key: 'bedroom', name: 'Main bedroom' }] : []),
    { no: '107', key: 'bathroom', name: 'Bathroom' }
  ];
  let next = 110;
  for (let i = 2; i <= bedrooms; i++) {
    rooms.push(i === 2 ? { no: '108', key: 'kids', name: 'Bedroom 2' }
      : i === 3 ? { no: '109', key: 'office', name: 'Bedroom 3' }
      : { no: String(next++), key: 'kids', name: `Bedroom ${i}` });
  }
  for (let i = 2; i <= bathrooms; i++) rooms.push({ no: String(next++), key: 'bathroom', name: `Bathroom ${i}` });
  if (bedrooms <= 2 && area >= 140) rooms.push({ no: '109', key: 'office', name: 'Study' });
  else if (furnishedRooms['109'] || furnishedRooms.office) {
    if (!rooms.some(r => r.no === '109')) rooms.push({ no: '109', key: 'office', name: 'Study' });
  }
  return rooms;
}
