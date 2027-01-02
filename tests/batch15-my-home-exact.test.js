/* Batch15: my-home-flat logic integrated with batch14 exact flows.
   Living in Flat 2A while 2B is rented and a shop tenant negotiates;
   parents give one answer; trust fund in Finance, not People; My Home
   words stay plain and choices stay logical. Numbers unchanged. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensureBuildingUnits, moveIntoUnit, rentOutUnit, listUnitForSale,
  shopOfferFor, acceptShopOffer } from '../src/systems/propertyLandlord.js';
import { resolveCurrentHome } from '../src/systems/economyEngine.js';
import { askParentsHousehold, familyTrustRecord } from '../src/systems/familyFortune.js';
import { renderRealEstateTabHtml, renderFinanceTabHtml, renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life(cls = 'middle') {
  const S = createNewLifeState({ country: 'egy', birthYear: 1962, seed: 7, familyTier: cls });
  ensureExtendedState(S);
  S.year = 1996; S.month = 1; S.pacing = 'monthly';
  S.player.age = 34; S.age = 34;
  S.money.cash = 9000000; S.activeScene = null; S.sceneQueue = [];
  return S;
}
function building(S) {
  const b = { id: 'cairo1996', name: 'My building in Nasr City', shape: 'apartment', country: 'egy',
    city: 'Cairo', areaM2: 960, footprintM2: 240, plotM2: 400, floors: 4, bedrooms: 3, bathrooms: 2,
    finishing: 'standard', nativeValue: 1200000, valueInPlayerMoney: 1200000, valueYear: 1996,
    conditionPct: 96, canLive: true, rentedOut: false, landlord: null, salePending: null,
    spec: { typeId: 'mixed_use_building', floors: 4, flatsPerFloor: 2, bedrooms: 3,
      bathrooms: 2, shops: 2, shopFrontage: 5, shopDepth: 9 }, shops: 2 };
  S.housing.properties = [b];
  ensureBuildingUnits(S, b);
  return { b, flats: b.units.filter(u => u.kind !== 'shop'), shops: b.units.filter(u => u.kind === 'shop') };
}

/* exact flow: live in 2A, rent 2B, shop tenant chooses and signs */
{
  const S = life(); const { b, flats, shops } = building(S);
  const [a, bb] = flats;
  a.areaM2 = 78; a.indoorM2 = 78; a.bedrooms = 2; a.bathrooms = 1; a.rooms = 4; a.conditionPct = 80;
  const mv = moveIntoUnit(S, a.id);
  ok(mv.ok && /5 other flats and 2 shops/.test(mv.msg),
    'move-in message counts flats and shops plainly: ' + mv.msg);
  ok(resolveCurrentHome(S) === a && S.housing.monthlyRent === 0,
    'My Home is Flat 2A and living there costs no rent');
  ok(rentOutUnit(S, bb.id).ok && bb.landlord.tenant, 'Flat 2B rented while living in 2A');
  ok(resolveCurrentHome(S) === a, 'renting 2B does not move your home');
  const offerMsg = rentOutUnit(S, shops[0].id);
  const offer = shopOfferFor(S, shops[0]);
  ok(offerMsg.ok && offer && /their business, their choice/.test(offerMsg.msg),
    'shop tenant chooses the business, nothing signed yet');
  ok(acceptShopOffer(S, shops[0].id).ok && shops[0].landlord.tenant?.trade,
    'accepting the offer signs the shop tenant with their trade');
  ok(resolveCurrentHome(S) === a, 'shop letting does not move your home');

  /* logical choices while living in the flat */
  const rentOwn = rentOutUnit(S, a.id);
  ok(!rentOwn.ok && /You live in Flat 2A/.test(rentOwn.msg),
    'cannot rent out the flat you live in: ' + rentOwn.msg);
  const sellOwn = listUnitForSale(S, a.id);
  ok(!sellOwn.ok && /You live in Flat 2A/.test(sellOwn.msg),
    'cannot sell the flat you live in from under yourself: ' + sellOwn.msg);
  const liveShop = moveIntoUnit(S, shops[1].id);
  ok(!liveShop.ok && /cannot live in a shop/i.test(liveShop.msg),
    'cannot live in a shop: ' + liveShop.msg);
  ok(resolveCurrentHome(S) === a, 'refused choices leave your home as Flat 2A');

  /* simple English on the My Home screen */
  const html = renderRealEstateTabHtml(S, {});
  ok(html.includes('Flat 2A, My building in Nasr City, your home'), 'heading names the flat');
  const flatLine=(html.match(/Your flat:[^<]*/) || [''])[0];
  ok(flatLine.includes('78 m²') && flatLine.includes('2 bedrooms') && flatLine.includes('1 bathroom') && flatLine.includes('condition 80%'), 'flat size and rooms shown plainly: ' + flatLine);
  ok(!flatLine.includes('2 bed, 1 bath') && !flatLine.includes('1 bathrooms'), 'flat line not duplicated or pluralised: ' + flatLine);
  ok(html.includes('monthly building cost') && html.includes('entrance hall'),
    'shared things named in plain words');
  /* Mobilisation/Envelope build-stage labels stay: judge tests pin them. */
  for (const hard of ['service charge', 'Amenities',
    'maximum municipal', 'finish band'])
    ok(!html.includes(hard), 'no hard words on My Home screen: ' + hard);
  /* Weak30-D tenure card: '(modelled)' is an honesty label on its modelled
     figures and stays; pin its exact sentence and exact count instead of
     banning the word, so any new occurrence elsewhere still fails. */
  ok(html.includes('My building in Nasr City is a freehold building (you own the building) (modelled): there is no leasehold here, so no lease runs down and no ground rent is paid; the owners union sets the building charges for 8 flats.'),
    'tenure card exact modelled sentence on My Home screen');
  /* weak34 repin 2027-01-01: measured 52 on this fixture (the 50
     below + 2 weak34-D second-home/working-abroad card labels: the
     no-nomad-visa line and 'You own no second home (modelled)');
     the labels are honesty marks and stay, exact count pinned. */
  /* weak33-on-weak32 repin 2026-12-31: measured 50 on this fixture
     (5 weak30 tenure + 15 weak32-A home-leisure card, folded, + 30
     weak33-C retrofit/planning/deposit/licensing card); the labels
     are honesty marks and stay, exact count pinned. */
  /* weak35-on-main repin 2027-01-01: measured 71 on this fixture
     (the 52 below + 19 weak35-C flatshare card labels on My Home);
     the labels are honesty marks and stay, exact count pinned. */
  /* weak36-on-main repin 2027-01-01: measured 90 on this fixture
     (the 71 above + 16 weak36-D 'Buying a home: chain, survey,
     defects and first-home help' card labels on My Home + 3
     weak36-B housing-cost-support labels, one on each of the 3
     flatshare choices); the labels are honesty marks and stay,
     exact count pinned. */
  ok((html.match(/\(modelled\)/g) || []).length === 90,
    'exactly 90 (modelled) honesty labels (5 weak30 tenure + 15 weak32 home-leisure + 30 weak33 retrofit + 2 weak34 second-home + 22 flatshare (19 weak35 + 3 weak36 benefits) + 16 weak36 property-chain)');
  ok(!html.includes('Build an extra wing') && !html.includes('Outside walls and stone'),
    'no house-only choices inside a flat');
  ok(b.units.length === 8, 'building still holds every flat and shop');
}

/* parents one answer + trust in Finance, with a flat home in the same life */
{
  const S = life('ultra_rich'); const { flats } = building(S);
  ok(moveIntoUnit(S, flats[0].id).ok, 'ultra-rich life: move into own flat');
  S.money.cash = 0;
  const mother = S.people[S.relations.motherId], father = S.people[S.relations.fatherId];
  mother.alive = true; father.alive = true;
  const a1 = askParentsHousehold(S, mother);
  const a2 = askParentsHousehold(S, father);
  ok(a1.ok && a1.amount > 0, 'ultra-rich parents cover a fair ask: ' + a1.msg);
  ok(a2.ok === a1.ok && a2.alreadyDecided, 'father gives the same answer, no opposite refusal');
  ok(!!familyTrustRecord(S), 'trust record exists');
  ok(/trust fund/i.test(renderFinanceTabHtml(S, {})), 'trust fund shown in Finance (Bank) tab');
  ok(!/trust fund/i.test(renderPeopleTabHtml(S, {})), 'no trust fund card in People');
  ok(resolveCurrentHome(S) === flats[0], 'asking parents does not move your home');
}

console.log('batch15 my-home exact: all assertions passed');
