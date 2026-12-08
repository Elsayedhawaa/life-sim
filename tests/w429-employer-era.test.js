// v416: employers named in the static lists and the V1 pool must not hire before they exist.
// Table-driven over every row of EMPLOYER_FOUNDED, plus Egypt and GBR cases and per-era counts.
import assert from 'node:assert/strict';
import { employerCandidates, getMergedCareerTracks, listAvailableJobs } from '../src/systems/careerEducationEngine.js';
import { EMPLOYER_FOUNDED, employerFoundedYear, employerDisplayName } from '../src/data/employerFounded.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { employerSeedMap } from '../src/systems/npcCompanies.js';

const COUNTRIES = ['usa', 'egy', 'gbr', 'deu', 'sau', 'uae', 'can', 'aus', 'nld', 'fra', 'jpn', 'ita', 'sgp', 'bra', 'ind', 'che', 'swe', 'tur'];
function candidatesIn(year) {
  const all = new Set();
  for (const [id, t] of Object.entries(getMergedCareerTracks(year))) for (const c of COUNTRIES) for (const n of employerCandidates(c, year, id, t.industry)) all.add(n);
  return all;
}
const modern = candidatesIn(2026);
/* country-gaps-d: a founding row gates two pool sources, employerCandidates and employerSeedMap.
   Some pool names (engineering-list firms the candidate name filter drops, V1 sectors no track maps
   to) are seeded into the NPC roster but never offered as candidates, so reachability in 2026 is
   checked against both sources. The before-year probes below are unchanged. */
for (const c of COUNTRIES) for (const n of Object.keys(employerSeedMap(c, 2026))) modern.add(employerDisplayName(n, 2026));
assert.equal(new Set(EMPLOYER_FOUNDED.map(r => r[0])).size, EMPLOYER_FOUNDED.length, 'no duplicate rows');
const bad = [];
for (const [name, year] of EMPLOYER_FOUNDED) {
  const shown = employerDisplayName(name, 2026);
  assert.equal(employerFoundedYear(name), year, `${name} lookup`);
  assert.ok(modern.has(shown), `${name} must be offered in 2026`);
}
// every probe year: nothing is offered before its row's year
for (const y of [1960, 1978, 1990, 1999, 2005, 2012]) {
  const set = candidatesIn(y);
  for (const n of set) {
    const f = employerFoundedYear(n === 'Facebook (Meta)' ? 'Meta' : n);
    assert.ok(!f || f <= y, `${n} (founded ${f}) offered in ${y}`);
  }
}
// independent anchors (literal real years, not read from the table): a mutated row goes red here
const ANCHORS = { Google: 1998, OpenAI: 2015, Moderna: 2010, Stripe: 2010, Meta: 2004, Netflix: 1997, Amazon: 1994, 'Amazon Egypt': 2019, Uber: 2009, Tesla: 2003, 'Vodafone Egypt': 1998, Paymob: 2015, Deliveroo: 2013, Infosys: 1981, Verizon: 2000 };
for (const [n, y] of Object.entries(ANCHORS)) assert.equal(employerFoundedYear(n), y, `anchor ${n}`);
// exact match: a branch never inherits its parent's year
assert.equal(employerFoundedYear('Amazon Egypt'), 2019);
assert.equal(employerFoundedYear('Amazon'), 1994);
assert.equal(employerFoundedYear('Googleplex Catering'), null);
assert.equal(employerFoundedYear('Mayo Clinic'), null, 'unlisted firms are left alone');
// Egypt and GBR cases from the reviewer
const e1978 = candidatesIn(1978);
for (const n of ['Vodafone Egypt', 'Orange Egypt', 'Paymob', 'Bosta', 'Thndr', 'B.TECH', 'Etisalat Misr', 'Raya Holding', 'Cisco Egypt', 'Dell Egypt', 'Amazon Egypt', 'ARM', 'Deliveroo', 'Wise', 'Lloyds Banking Group', 'Sky Customer Group', 'Infosys', 'HDFC Bank', 'Costco', 'Verizon']) assert.ok(!e1978.has(n), `${n} offered in 1978`);
// no variant of a mapped brand may inherit its parent: a 1978 or 1995 candidate that starts with a mapped name must have its own row
{
  const mappedNames = EMPLOYER_FOUNDED.map(([n]) => n);
  for (const y of [1978, 1995]) {
    for (const n of candidatesIn(y)) {
      if (employerFoundedYear(n) != null) continue;
      for (const m of mappedNames) {
        if (employerFoundedYear(m) > y && (n.startsWith(m + ' ') || n.startsWith(m + ' ('))) assert.fail(`${n} offered in ${y} without its own row (starts with ${m}, ${employerFoundedYear(m)})`);
      }
    }
  }
}
// reviewer round 2 anchors, literal years (independent of the table): a mutated row goes red.
// Real: Eva Pharma 1997, Cleopatra Hospital 1984, EFG Hermes 1984, Carrefour Egypt 2002, Swedbank 2006, Amazon (retail) 1994, Clifford Chance 1987.
// Reviewer / safe later year (not verified, so the check is "no earlier than"): ADSERO 2013, Relia 2010, Delta Customer Care 2005, Alsson School 2008, Shahid Law Firm 2010, Valeo Egypt 2000.
for (const [n, y] of Object.entries({ 'Eva Pharma': 1997, 'Cleopatra Hospital': 1984, 'EFG Hermes': 1984, 'Carrefour Egypt': 2002, Swedbank: 2006, 'Amazon (retail)': 1994, 'Clifford Chance': 1987 })) assert.equal(employerFoundedYear(n), y, `exact anchor ${n}`);
for (const [n, y] of Object.entries({ ADSERO: 2013, Relia: 2010, 'Delta Customer Care': 2005, 'Alsson School': 2008, 'Shahid Law Firm': 2010, 'Valeo Egypt': 2000 })) assert.ok(employerFoundedYear(n) >= y, `no-earlier-than anchor ${n}`);
for (const [n, y] of Object.entries({ 'Google UK': 2003, 'Amazon (retail)': 1994, 'Carrefour Egypt': 2002, Swedbank: 2006, 'EFG Hermes': 1984, 'Cleopatra Hospital': 1984, 'Eva Pharma': 1997 })) assert.ok(employerFoundedYear(n) >= y, `anchor ${n}`);
// Meta reads Facebook (Meta) until 2021
assert.equal(employerDisplayName('Meta', 2015), 'Facebook (Meta)');
assert.equal(employerDisplayName('Meta', 2022), 'Meta');
assert.ok(!candidatesIn(2010).has('Meta'), 'plain Meta name offered in 2010');
// the filter must never shrink the Career list: counts per era stay where they were before v416
const jobsIn = (c, y) => { const S = createNewLifeState({ seed: 3, country: c, birthYear: 1960, gender: 'm' }); ensureExtendedState(S); S.year = y; S.player.age = y - 1960; return listAvailableJobs(S); };
// 1978 floors are one lower for gbr, deu and ind: the BPO / call-centre track has no employer before outsourcing existed (disclosed design call).
// v625: the floors are one or two lower again where a V1 twin track (tech, aviation_pilot) resolved to the same employer as its
// core track in that year, so the market now lists that one job once instead of twice at two different pays.
/* v670 - THE FLOOR IS THE POST-GATE COUNT. Six tracks start after 1978 (ecommerce_operations 1998, bpo 2003, cybersecurity and
   cybersecurity_analyst 2005, data_science 2008, telecom_5g 2019), so the 1978 board lists three fewer jobs, 1995 four fewer,
   2010 four fewer, and 2026 is untouched. These are the counts with the gate in, so a filter that shrinks a list again still
   trips the assertion; a gate that deletes a track the year had shows up as a smaller number here and as a missing label in
   v670-track-years. */
/* v705 - THE FLOOR MOVES WITH THE PAIRING RULE. A title is now offered only at an
   employer whose own name can hold it (a ministry holds the work its name names, a
   newspaper cannot hold film, a hotel holds hotel work), and a solar installer is not
   a post before 2005. usa and egy each list one or two fewer rows in the older years
   and one fewer in 2026; gbr, deu, jpn and ind are unchanged. These are the counts
   with the rule in (and since d6c75a97 one pilot card per board: the duplicate aviation_pilot First Officer row is gone, one fewer for usa in every year and egy in 2010 and 2026), so any further shrink still trips the assertion. */
/* era-c1 0001 lowered five floors by one: gbr 2010 62->61, deu 1995 48->47, jpn 1978 26->25, jpn 1995 28->27. These are minimum-size guards (>=), not pins.
   The dedupe removed one post per cell, each the business-track "Junior Analyst" at a bank whose finance track still lists "Junior Analyst / Teller"
   there: NatWest (gbr 2010), Deutsche Bank (deu 1995), Sumitomo Bank (jpn 1978), Mitsubishi Bank (jpn 1995). The same row also left ind 1978 SBI, 1995 and
   2010 HDFC, 2026 ICICI, whose floors sit below the counts and did not move. usa and egy, and every other cell, are unchanged. A further lowering needs
   the same evidence: the diff of the two lists and the reason each row left. */
/* era-c1 0006 lowered one floor by one: egy 1995 61->60. The one row that left is quant_risk, "Junior Quantitative Risk Specialist", EFG Hermes: the track now starts in Egypt in 2009 (estimate, CBE Basel strategy Oct 2009; see ERA_TRACK_START_BY_COUNTRY). egy 1978 never listed it (the old start was 1985) and egy 2010 and 2026 still do, so those floors did not move. */
/* era-c1 0011 lowered 14 floors by one: usa, deu and jpn at 1978, 1995, 2010 and 2026, and gbr at 1978 and 1995 (gbr 2010 and 2026 keep their floors: HSBC offers Islamic banking in the UK from 2003). The one row that left each list is the Islamic banking track ("Junior Islamic Banking Specialist" at PNC, Standard Chartered, JPMorgan Chase, Barclays, Commerzbank, Deutsche Bank, Sumitomo, Mitsubishi, SMBC and others): none of those banks has a listed Islamic banking operation (data/islamicBankingBasis.js), so the track is not offered there. egy and ind are unchanged. Minimum-size guards (>=), not pins. */
/* era-c1 0017: 0011 removed the Islamic banking row from sau, can, aus, nld, fra, ita, sgp, bra and che and none had a floor, so a further drop on those boards would pass. Their floors are set at the counts after 0011 (>= guards) at 1978, 1995, 2010, 2026. */
/* era-c1 0025: bra 1978 floor 24 -> 23, one row left: Banco do Brasil (1808) is now a bank in 1978, so the business "Junior Analyst" twin is hidden (one role, one row). Rows that came in: bra 2010 +1 (floor 29 -> 30), ind 1995 +1, 2010 +1, 2026 +1; ind floors set to the board size (1995 39 -> 41, which also takes up one row of slack the old floor already had; 2010 43 -> 45 likewise; 2026 50 -> 52 likewise). */
/* era-c1 0024: the Saudi 1978 board is 48 again: National Commercial Bank (1953) and Saudi British Bank (1978) are banks in 1978, so the business "Junior Analyst" row that 0018 hid (no bank in the pool before Al Rajhi 1987) is back; floor 47 -> 48, raised by exactly that one row. */
/* era-c1 0018 lowered one floor by one: sau 1978 48->47. The one row that left is business "Junior Analyst": Al Rajhi Bank is a bank only from 1987 (alrajhibank.com.sa), so the Saudi 1978 banking pool is Riyad Bank alone, the finance row takes it, and the v625 one-role-one-row rule hides the business twin at the same employer. No other 1978, 1995, 2010 or 2026 cell moved. swe, tur and uae get floors at their current counts (they had none). */
/* era-c1 0019 lowered two floors by one: uae 1978 35->34 and can 2026 61->60. In each the one row that left is business "Junior Analyst": with one name per bank (Mashreq / Mashreq Bank in UAE, RBC and TD Bank spellings in Canada) the finance row and the business row land on the same employer and the v625 one-role-one-row rule hides the business twin. egy 1960 (45->44) is not a floor year. uae 1995 and 2010 each gain the twin back. */
/* era-c1 0039 lowered four 1978 floors by one each, because a pharmacy employer is now gated to its own founding year and the 1978 board
   has no other pharmacy employer to hold that row: egy 55->54 (Ibnsina Pharma, founded 2001), sau 48->47 (Nahdi Medical, 1986),
   sgp 24->23 (MSD Singapore, 1993), uae 34->33 (Julphar, 1980). The same gate swaps the employer in sau 1995, uae 1995, aus 1978 and
   aus 1995 without changing those counts, and nothing at 2010 or 2026 moves. No other row left any board. */
/* country-gaps-d lowered one floor by one: aus 1978 36->35. The one row that left is the finance row at
   NAB: National Australia Bank was formed by merger in 1982, so it is gated out of the 1978 board, and
   the finance row lands on a bank the banking row already lists, so the one-role-one-row rule hides the
   twin. No other floor cell moved (all 72 recounted). */
const floors = { usa: [53, 61, 64, 73], egy: [54, 60, 68, 76], gbr: [50, 57, 61, 69], deu: [42, 46, 52, 59], jpn: [24, 26, 31, 38], ind: [36, 41, 45, 52],
  sau: [47, 56, 64, 72], can: [42, 48, 53, 60], aus: [35, 39, 44, 51], nld: [22, 25, 31, 38], fra: [24, 26, 30, 38], ita: [23, 27, 31, 39], sgp: [23, 26, 30, 37], bra: [23, 25, 30, 38], che: [12, 15, 16, 16],
  swe: [10, 11, 19, 23], tur: [9, 10, 11, 12], uae: [33, 44, 53, 61] };
for (const [c, f] of Object.entries(floors)) [1978, 1995, 2010, 2026].forEach((y, i) => assert.ok(jobsIn(c, y).length >= f[i], `${c} ${y} list shrank below ${f[i]}`));
console.log('w429 ok');
