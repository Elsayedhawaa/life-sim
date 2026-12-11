// Item 1, slice four: the share of the door the rival takes. Muse's ruling (relayed 11 Dec 2026):
// contested trade is 1 minus the repeat rate, split by the two shops' relative pull. Two checks come
// with it - a shop that keeps every customer must come out untouched, and a shop with almost no trade
// must not produce a nonsense line - and both are asserted here.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { demandChain } = await import('../src/systems/companyDemandChain.js');
const { contestedShareFor, rivalShareFor, playerPull, rivalPull } = await import('../src/systems/rivalShare.js');
const { blockCompetitor } = await import('../src/systems/streetNeighbours.js');

const life = (rate) => {
  const S = createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 35; S.money.cash = 90000000; S.city = 'Cairo';
  createBusiness(S, 'cafe', 'Share Fixture', { runBy: 'self', mode: 'full_time' });
  const b = S.career.businesses[0];
  b.premises = { ...(b.premises || {}), kind: 'rented', unitId: 'comm_shop', district: 'Heliopolis', rentDistrict: 'Heliopolis', city: 'Cairo', areaM2: 45 };
  b.city = 'Cairo';
  if (rate !== undefined) b.repeatRate = rate;
  return S;
};

/* 1. contested trade is the trade that is not already his, and the rival takes its share of that, not of the door */
{
  const S = life(0.66); const b = S.career.businesses[0];
  const share = contestedShareFor(S, b);
  assert.ok(share && share.rival, 'a shop on a street has a rival');
  assert.ok(Math.abs(share.contested - 0.34) < 1e-9, 'contested is 1 minus the repeat rate: ' + share.contested);
  assert.ok(Math.abs(share.lost - share.contested * share.split) < 1e-9, 'and what he loses is that times the rival\'s pull of it');
  assert.ok(share.split > 0 && share.split <= 0.5, 'the two-shop split stays a split: ' + share.split);
}

/* 2. MUSE'S FIRST CHECK: a shop that keeps every customer comes out untouched */
{
  const S = life(1); const b = S.career.businesses[0];
  const share = contestedShareFor(S, b);
  assert.equal(share.contested, 0, 'nothing is contested at a repeat rate of 100 per cent');
  assert.equal(share.lost, 0, 'so the rival takes nothing');
}

/* 3. MUSE'S SECOND CHECK: the shop with almost no loyalty is where the rival bites hardest, and it stays a share */
{
  const low = contestedShareFor(life(0.08), life(0.08).career.businesses[0]);
  const mid = contestedShareFor(life(0.66), life(0.66).career.businesses[0]);
  assert.ok(low.lost > mid.lost, `8 per cent loyalty loses more of the door than 66: ${low.lost} against ${mid.lost}`);
  assert.ok(low.lost <= 0.5, 'and even the worst case cannot exceed the two-shop split: ' + low.lost);
}

/* 4. the share settles in the chain's own pricer: a lever on the visit share, not a multiplier on the takings */
{
  const S = life(0.66); const b = S.career.businesses[0];
  const base = { year: S.year, country: b.country || S.country };
  const args = { quality: 66, condition: 90, skill: 60, priceRatio: 1, conversionBase: 0.05 };
  const without = demandChain(base, b, { ...args, rivalShare: 0 });
  const with_ = demandChain(base, b, { ...args, rivalShare: 0.25 });
  assert.ok(without && with_, 'the chain prices both ways');
  const ratio = Number(with_.visitShare) / Number(without.visitShare);
  assert.ok(Math.abs(ratio - 0.75) < 0.02, `a quarter of the share comes off the share itself, not the takings: ratio ${ratio}`);
}

/* 5. NO NONSENSE ON A NEAR-ZERO BASE: a shop with no trade keeps its month, and a shop with no block has no share */
{
  const S = life(0.08); const b = S.career.businesses[0];
  b.staff = []; b.manager = null; b.mode = 'part_time';
  /* two copies, because a settle consumes the shelf it sold: settling the same state twice measures the second month */
  const A = JSON.parse(JSON.stringify(S));
  const B = JSON.parse(JSON.stringify(S));
  const before = computeBusinessMonthFull(A, A.career.businesses[0], { varianceOff: true });
  const after = computeBusinessMonthFull(B, B.career.businesses[0], { varianceOff: true });
  assert.ok(Math.abs(Math.round(before.net) - Math.round(after.net)) <= 1, 'the same save prices the same month');
  assert.ok(Number.isFinite(Math.round(before.net)), 'and a shop with no staff and no trade still prices a finite month: ' + before.net);
  const home = life(0.5); const hb = home.career.businesses[0];
  hb.premises = { kind: 'home' };
  assert.equal(contestedShareFor(home, hb), 0, 'a shop with no block has no rival and no share');
}

/* 6. the pull is built from the shop's own terms, not typed: a better-kept shop holds more of its own contested trade */
{
  const poor = life(0.2); const good = life(0.9);
  const p = rivalShareFor(poor, poor.career.businesses[0], blockCompetitor(poor, poor.career.businesses[0]));
  const g = rivalShareFor(good, good.career.businesses[0], blockCompetitor(good, good.career.businesses[0]));
  assert.ok(p >= 0 && g >= 0 && p <= 0.5 && g <= 0.5, 'both splits stay inside the two-shop bound');
  assert.ok(playerPull(good, good.career.businesses[0]).pull > playerPull(poor, poor.career.businesses[0]).pull, 'a shop that keeps its trade has more pull');
}

/* 7. WHICH BLOCKS CARRY A RIVAL IS A FUNCTION OF THE RECORD (Muse's ruling, 11 Dec 2026): the district's own census
      population against the median of that city's districts, not a table of typed percentages. */
{
  const { districtDensity, blockHasSameTradeNeighbour, cityDistrictMedian } = await import('../src/systems/streetNeighbours.js');
  const withDistrict = (district, city = 'Cairo', country = 'egy') => {
    const S = life(0.66); const b = S.career.businesses[0];
    b.city = city; b.country = country;
    b.premises = { ...b.premises, district, rentDistrict: district, city };
    return { S, b };
  };
  assert.equal(cityDistrictMedian('Cairo', 'egy'), 134116, 'the Cairo median is the middle of its recorded districts');
  const dense = withDistrict('Nasr City');
  assert.equal(districtDensity(dense.S, dense.b).carries, true, 'a district above the city median carries a same-trade neighbour');
  assert.ok(blockHasSameTradeNeighbour(dense.S, dense.b), 'so the block has a rival on it');
  const thin = withDistrict('Downtown Cairo');
  assert.equal(districtDensity(thin.S, thin.b).carries, false, 'a thin district does not');
  assert.equal(blockHasSameTradeNeighbour(thin.S, thin.b), false, 'so its block has no rival');
  assert.equal(blockCompetitor(thin.S, thin.b), null, 'and no rival is named on it');
  /* OLD ASSERTION: districtDensity(abroad).median === null, 'a city with no census row has no median', and
     blockHasSameTradeNeighbour false. Muse ruled on 12 Dec 2026 that a city with no census reads the SAME ratio >= 1
     test off the premises record instead, so Manchester now reads the national reference rent as its median and
     carries a same-trade neighbour, labelled "street not on the census" on the card. A city with neither a census
     nor a rent row still reads nothing and still has no rival. */
  const abroad = withDistrict('', 'Manchester', 'gbr');
  const abroadDensity = districtDensity(abroad.S, abroad.b);
  assert.equal(abroadDensity.basis, 'premises', 'a city with no census reads the premises record and says so');
  assert.ok(abroadDensity.median > 0, 'and its median is the national reference rent, not null');
  assert.equal(abroadDensity.carries, true, 'Manchester trades above the national median, so its block carries a rival');
  assert.equal(blockHasSameTradeNeighbour(abroad.S, abroad.b), true, 'and the rival is claimed for it');
  const nowhere = withDistrict('', 'Nowhereville', 'gbr');
  assert.equal(districtDensity(nowhere.S, nowhere.b).carries, false, 'a city with neither a census nor a rent row still has no rival');
}

/* 8. THE LAUNCH CARD SAYS WHICH OF THE TWO HE IS WALKING INTO, before he signs */
{
  const { renderLaunchScreen } = await import('../src/ui/businessScreens.js');
  const { findVentureRow } = await import('../src/systems/businessEngine.js');
  const cardFor = (district) => {
    const S = life(0.66); S.city = 'Cairo';
    return renderLaunchScreen(S, findVentureRow(S, 'cafe'), district ? { bizLaunchDistrict_cafe: district } : {}).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  };
  assert.match(cardFor('Nasr City'), /Same-trade neighbour on this block/, 'a dense street says there is one');
  /* THE LINE FOLLOWS THE STREET THE PRESS OPENS ON. Picking a district with no usable unit falls back to the engine's
     default, and the card must describe that block rather than the one he tapped - measured: Downtown Cairo on the cafe
     card opens on Nasr City, so the line says there is a same-trade neighbour there. */
  assert.match(cardFor('Downtown Cairo'), /Same-trade neighbour on this block/, 'a district that falls back to the default street describes the default street');
  /* THE OTHER HALF OF THE SENTENCE IS PRINTED TOO, and on a street the press really opens on. Maadi is below the
     Cairo median (88,575 against 134,116) and carries a usable unit, so the card opens there instead of falling
     back to the default street, and the sentence names the district it is describing. */
  assert.match(cardFor('Maadi'), /No direct competitor on this street: Maadi is at or below the city/, 'a thin street says there is none and names itself');
  assert.doesNotMatch(cardFor('Maadi'), /Same-trade neighbour on this block/, 'the two sentences never both print');
  assert.match(cardFor('Nasr City'), /Same-trade neighbour on this block/, 'a dense street still says there is one');
}
console.log('rival-contested-share ok');
