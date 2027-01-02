/* Weak35-C — flatshare / housemates, the tenant side: the
 * modelled country table and the pure state record.
 *
 * Audit (2026-12-24, base weak34 dc8f3366, grep-verified):
 * "flatshare" and "housemate" appeared in ZERO files under
 * src/, "roommate" only in one university event card, and
 * "bedspace" only as a word the Saudi family-sponsorship check
 * refuses. Weak32-A built the owner side (a lodger in your
 * spare room, short-letting your own home); the tenant side —
 * the normal young-adult, student and migrant home, a room in
 * a house other people also live in — did not exist: you
 * rented a whole home, lived with parents, owned, or were
 * homeless. Student housing existed as a price label, not as
 * halls with housemates.
 *
 * What this table adds, extending those owners:
 *  - three honest forms: a private flatshare (a room in a
 *    shared house), student halls (a room in a student flat,
 *    bills in the rent, term-length minimum), and a bedspace
 *    where that is the real migrant shape (Gulf, Singapore
 *    dormitories, Indian paying-guest beds) — a bed in a
 *    shared room, named as such, never dressed as a flat;
 *  - joint liability where the local form is a joint tenancy
 *    (the UK, France's clause de solidarité, the US, Canada,
 *    Brazil, Switzerland) and several liability where each
 *    room is its own agreement (a German WG, Australian share
 *    houses, Dutch room rental, Gulf bedspaces): the words
 *    say plainly whose arrears can land on you;
 *  - a deposit asked in weeks of the rent share, capped where
 *    a cap is real (the UK five-week cap from 2019, Germany
 *    and Switzerland three months, France one month
 *    unfurnished, the Netherlands two months from 2023,
 *    California-style one month from 2024 modelled for the
 *    US), protected where weak33-C's scheme table says a
 *    scheme stands.
 *
 * Every figure is MODELLED and labelled so wherever it is
 * printed. The outlines follow each country's real system, but
 * weeks, caps and shares are a simplified table for the 18
 * countries and the 1960-2025 era, not a statute.
 *
 * name: the honest local form in plain words.
 * liability: 'joint' | 'several' — the modelled default form.
 * depositWeeks: deposit asked, in weeks of the rent share.
 * capWeeks/capFrom: deposit cap in force from capFrom
 *   (capFrom 0 = the cap always stands; capWeeks 0 = no cap
 *   modelled, the ask stands).
 * noticeWeeks: modelled notice to leave.
 * minTermMonths: modelled shortest stay before notice bites
 *   (halls terms and minimum lets).
 * localTaxName/localTaxPct: the council-tax-equivalent
 *   household bill as a share of a modest rent, split like
 *   the other bills; '' and 0 where the landlord carries the
 *   local tax and no such bill lands on tenants.
 * localTaxUntil: last year that bill stands (France).
 * halls/bedspace: whether that form is modelled here.
 * sublet: 'consent' (ask first) | 'ban' (not allowed).
 * guarantor: 'common' | 'rare' — whether a guarantor is the
 *   normal ask for a student or a thin income.
 * studentTaxExempt: an all-student household pays no local
 *   tax bill (the UK council tax exemption shape).
 * note: the plain-words shape of shared living here. */
export const FLATSHARE_COUNTRY = {
  egy: { name: 'a shared flat', liability: 'several', depositWeeks: 8, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 6, localTaxName: 'monthly building cost share', localTaxPct: 0.05, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'ban', guarantor: 'rare', studentTaxExempt: false,
    note: 'students and young workers share flats near the universities and the new cities; each room is usually its own agreement with the owner, and a university dormitory place is cheap, shared and rationed' },
  sau: { name: 'a shared room or bedspace', liability: 'several', depositWeeks: 4, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 6, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: true, sublet: 'ban', guarantor: 'common', studentTaxExempt: false,
    note: 'migrant workers commonly share rooms or take a bedspace, and labour accommodation provided by an employer is a bed in a shared room, not a home of your own; a bedspace is not a registered family lease' },
  uae: { name: 'a bedspace or partitioned room', liability: 'several', depositWeeks: 4, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 3, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: true, sublet: 'ban', guarantor: 'common', studentTaxExempt: false,
    note: 'bedspaces and partitioned rooms are how many migrant workers afford the city; sharing rules can bite and a bedspace gives no family-sponsorship lease' },
  gbr: { name: 'a house share', liability: 'joint', depositWeeks: 6, capWeeks: 5, capFrom: 2019,
    noticeWeeks: 8, minTermMonths: 6, localTaxName: 'council tax', localTaxPct: 0.19, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: true,
    note: 'a joint tenancy is the normal house-share form: you are each liable for the whole rent, a deposit is capped at five weeks from 2019, and an all-student household pays no council tax' },
  usa: { name: 'a shared apartment', liability: 'joint', depositWeeks: 6, capWeeks: 4, capFrom: 2024,
    noticeWeeks: 4, minTermMonths: 6, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: false,
    note: 'roommates usually sign one joint lease and are each liable for the whole rent; property tax is the landlord\'s bill, and a dorm room is a bed in a shared room with a meal plan shape' },
  deu: { name: 'a WG (shared flat)', liability: 'several', depositWeeks: 12, capWeeks: 12, capFrom: 0,
    noticeWeeks: 12, minTermMonths: 3, localTaxName: 'broadcasting fee and building charges', localTaxPct: 0.03, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: false,
    note: 'a WG room is usually your own agreement or a sublet from the main tenant, the deposit can reach three months of cold rent, notice is long, and a Studentenwerk hall room is cheap and waited for' },
  can: { name: 'a shared house', liability: 'joint', depositWeeks: 4, capWeeks: 4, capFrom: 0,
    noticeWeeks: 8, minTermMonths: 6, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: false,
    note: 'housemates commonly sign one joint lease; the deposit is modelled as last month\'s rent and property tax is the landlord\'s bill' },
  aus: { name: 'a share house', liability: 'several', depositWeeks: 4, capWeeks: 4, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 3, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'rare', studentTaxExempt: false,
    note: 'a share-house room is commonly your own agreement with the head tenant or agent, the bond is lodged with the state authority, and council rates are the owner\'s bill' },
  nld: { name: 'a rented room', liability: 'several', depositWeeks: 8, capWeeks: 8, capFrom: 2023,
    noticeWeeks: 4, minTermMonths: 3, localTaxName: 'municipal charges', localTaxPct: 0.06, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'ban', guarantor: 'common', studentTaxExempt: false,
    note: 'room rental is its own agreement, student rooms are scarce and waited for, and the deposit is capped at two months from 2023' },
  fra: { name: 'a colocation', liability: 'joint', depositWeeks: 4, capWeeks: 4, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 6, localTaxName: 'taxe d\'habitation share', localTaxPct: 0.08, localTaxUntil: 2022,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: false,
    note: 'a colocation lease carries a solidarity clause: each tenant answers for the whole rent, a guarantor (garant) is the normal ask, and a CROUS hall room is cheap and rationed' },
  jpn: { name: 'a share house', liability: 'several', depositWeeks: 8, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 3, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'ban', guarantor: 'common', studentTaxExempt: false,
    note: 'a share-house room is your own agreement with the operator, a guarantor or guarantor company is the normal ask, and upfront key money shapes the move-in cost' },
  ita: { name: 'a rented room (stanza)', liability: 'several', depositWeeks: 8, capWeeks: 12, capFrom: 0,
    noticeWeeks: 8, minTermMonths: 6, localTaxName: 'TARI waste tax share', localTaxPct: 0.04, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'ban', guarantor: 'common', studentTaxExempt: false,
    note: 'students rent a stanza in a shared flat, often on a student contract; the deposit can reach three months and notice is long' },
  sgp: { name: 'a rented room', liability: 'several', depositWeeks: 4, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 6, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: true, sublet: 'ban', guarantor: 'rare', studentTaxExempt: false,
    note: 'a room in a shared flat is your own agreement with a minimum let; migrant workers commonly live in dormitories, a bed in a shared room, which is not a home of your own' },
  bra: { name: 'a república (shared house)', liability: 'joint', depositWeeks: 8, capWeeks: 12, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 6, localTaxName: 'IPTU share', localTaxPct: 0.05, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: false,
    note: 'a student república shares one lease and its bills; a guarantor or rental insurance is the normal ask' },
  ind: { name: 'a paying-guest room or shared flat', liability: 'several', depositWeeks: 8, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 3, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: true, sublet: 'ban', guarantor: 'rare', studentTaxExempt: false,
    note: 'paying-guest beds and shared flats are how students and young migrants live in the big cities; a PG bed is a bed in a shared room with house rules, not a tenancy of your own' },
  che: { name: 'a WG (shared flat)', liability: 'joint', depositWeeks: 12, capWeeks: 12, capFrom: 0,
    noticeWeeks: 12, minTermMonths: 3, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'common', studentTaxExempt: false,
    note: 'a WG lease makes the tenants jointly liable, the deposit sits in a blocked account at up to three months of rent, and notice is long' },
  swe: { name: 'a rented room or student corridor', liability: 'several', depositWeeks: 4, capWeeks: 0, capFrom: 0,
    noticeWeeks: 4, minTermMonths: 3, localTaxName: '', localTaxPct: 0, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'consent', guarantor: 'rare', studentTaxExempt: false,
    note: 'a student corridor room shares a kitchen with the corridor; a rented room in someone\'s flat is your own agreement with short notice' },
  tur: { name: 'a shared flat', liability: 'several', depositWeeks: 8, capWeeks: 12, capFrom: 0,
    noticeWeeks: 8, minTermMonths: 6, localTaxName: 'aidat building dues share', localTaxPct: 0.05, localTaxUntil: 0,
    halls: true, bedspace: false, sublet: 'ban', guarantor: 'common', studentTaxExempt: false,
    note: 'students share flats near the universities and a state dormitory (KYK) place is cheap, shared and rationed; building dues are split with the rent' }
};
export function flatshareProfile(country) {
  return FLATSHARE_COUNTRY[country] || FLATSHARE_COUNTRY.usa;
}
/* Deposit weeks actually asked in a year: the cap bites from
   its modelled year, and the ask stands before it. */
export function depositWeeksFor(country, year) {
  const p = flatshareProfile(country);
  if (p.capWeeks > 0 && (!p.capFrom || year >= p.capFrom))
    return Math.min(p.depositWeeks, p.capWeeks);
  return p.depositWeeks;
}
export function depositCapInForce(country, year) {
  const p = flatshareProfile(country);
  return p.capWeeks > 0 && (!p.capFrom || year >= p.capFrom)
    && p.depositWeeks > p.capWeeks;
}
/* The local-tax-equivalent bill stands only while its era
   does; France's taxe d'habitation on a main home ends. */
export function localTaxStands(country, year) {
  const p = flatshareProfile(country);
  return p.localTaxPct > 0 && (!p.localTaxUntil || year <= p.localTaxUntil);
}

/* Stamp or repair the one record. Old-save safe: an absent
   record starts empty (no tenancy, no housemates, so loading
   an old life moves no money); a plausible existing record
   keeps its tenancy exactly and only missing fields fill. */
export function ensureFlatshareRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.flatshare || typeof S.flatshare !== 'object' || Array.isArray(S.flatshare)) {
    S.flatshare = { tenancy: null, past: [], rngState: null,
      lastTickAbs: null, modelled: true };
    return S.flatshare;
  }
  const f = S.flatshare;
  if (f.tenancy != null && (typeof f.tenancy !== 'object' || Array.isArray(f.tenancy)))
    f.tenancy = null;
  /* Weak37-E: a bare tenancy record (no home, no share, no bills)
     threw reading the bills total on the home tab; a tenancy that
     cannot name its home or its share loads as no tenancy. */
  if (f.tenancy && (!f.tenancy.homeName
      || !Number.isFinite(Number(f.tenancy.totalShareLocal))
      || !f.tenancy.bills || typeof f.tenancy.bills !== 'object'))
    f.tenancy = null;
  if (f.tenancy && !Array.isArray(f.tenancy.housemates)) f.tenancy.housemates = [];
  if (f.tenancy)
    f.tenancy.housemates = f.tenancy.housemates.filter(h => h && typeof h === 'object');
  if (!Array.isArray(f.past)) f.past = [];
  if (f.rngState === undefined) f.rngState = null;
  if (f.lastTickAbs === undefined) f.lastTickAbs = null;
  if (f.modelled == null) f.modelled = true;
  return f;
}
