/* v704 - ONE OWNER FOR THE FARA'ID SHARES.
   Egyptian inheritance (Law 77 of 1943, the shares of the Quran) is not a
   preference the game may bend. This module is the only place in the game
   that computes it: the will screen reads it, the death card reads it, and
   the hand-over to the next generation reads it, so the three can never drift
   apart. The will's own settings are honoured: the charity bequest the player
   notarized (up to 1/3) comes off the top, and the primary heir is named on
   the settlement the businesses pass through.

   Shares used here (the ones that apply to an ordinary Egyptian family):
   - Husband survives: 1/4 with children, 1/2 without.
   - Wife survives: 1/8 with children, 1/4 without.
   - Father and mother of the deceased: 1/6 each where they are alive and the
     deceased leaves children.
   - The residue after those fixed shares goes to the children, a son taking
     twice a daughter's share (the 2:1 rule of the Quran, an-Nisa 4:11).
   Where the save does not hold the heirs, it refuses with a reason and the
   card prints that reason instead of a guess. */

import { computeNetWorthLocal, netWorthLines } from '../core/schema.js';
import { convertCurrency, eraLocalCost } from '../data/economy.js';
import { formatMoney } from '../data/countries.js';

/* Weak9-D: estate/inheritance tax, one owner. Until now only the UK
   paid this tax in the game (40% above an era-scaled 325,000), so a
   20-million estate in Germany or France passed untaxed while the
   card disclosed the gap. The schedules below are MODELLED
   simplifications of each country's real direct-line rules, labelled
   as estimates wherever printed: one allowance and one bracket ladder
   struck on the whole estate after charity, allowances and thresholds
   era-scaled like the UK band always was. Per-heir allowances,
   spouse exemptions, business reliefs and state/cantonal variation
   are not modelled. Countries with no estate or inheritance tax in
   reality (Egypt, Saudi, UAE, Canada, Australia, Singapore, India,
   Sweden) pay none here either; Switzerland is cantonal and direct
   heirs are exempt in most cantons, modelled as none. */
const ESTATE_TAX_MODEL = {
  gbr: { allowance: 325000, brackets: [[Infinity, 0.40]], label: 'UK inheritance tax, modelled: 40% above a 325,000 pound nil-rate band plus a residence band where the home passes to children, spouse and charity exempt, 36% where at least a tenth goes to charity, scaled to the era' },
  usa: { allowance: 13990000, brackets: [[Infinity, 0.40]], label: 'US estate tax, modelled: federal 40% above a 13,990,000 dollar exemption plus a modelled state tax of 10% above 1,000,000 dollars, spouse and charity exempt, scaled to the era' },
  deu: { allowance: 400000, brackets: [[75000, 0.07], [300000, 0.11], [600000, 0.15], [6000000, 0.19], [13000000, 0.23], [26000000, 0.27], [Infinity, 0.30]], label: 'German inheritance tax, modelled: class-I brackets of 7-30% above a 400,000 euro allowance, scaled to the era' },
  jpn: { allowance: 36000000, brackets: [[10000000, 0.10], [30000000, 0.15], [50000000, 0.20], [100000000, 0.30], [200000000, 0.40], [300000000, 0.45], [600000000, 0.50], [Infinity, 0.55]], label: 'Japanese inheritance tax, modelled: 10-55% brackets above a 36,000,000 yen basic deduction (one statutory heir), scaled to the era' },
  fra: { allowance: 100000, brackets: [[8072, 0.05], [12109, 0.10], [15932, 0.15], [552324, 0.20], [902838, 0.30], [1805677, 0.40], [Infinity, 0.45]], label: 'French inheritance tax, modelled: direct-line brackets of 5-45% above a 100,000 euro allowance, scaled to the era' },
  nld: { allowance: 25000, brackets: [[154197, 0.10], [Infinity, 0.20]], label: 'Dutch inheritance tax, modelled: 10% then 20% above a 25,000 euro allowance, scaled to the era' },
  ita: { allowance: 1000000, brackets: [[Infinity, 0.04]], label: 'Italian inheritance tax, modelled: 4% above a 1,000,000 euro direct-line allowance, scaled to the era' },
  bra: { allowance: 0, brackets: [[Infinity, 0.04]], label: 'Brazilian ITCMD, modelled at a flat 4% (the real tax is state-set, roughly 2-8%)' },
  tur: { allowance: 2300000, brackets: [[Infinity, 0.05]], label: 'Turkish inheritance tax, modelled at a flat 5% above a 2,300,000 lira exemption, scaled to the era (real brackets run 1-10%)' },
};
const ESTATE_TAX_NONE = {
  egy: 'Egypt has no inheritance tax, so none is charged here',
  sau: 'Saudi Arabia has no inheritance tax, so none is charged here',
  uae: 'the UAE has no inheritance tax, so none is charged here',
  can: 'Canada has no estate tax (a deemed sale at death is not modelled), so none is charged here',
  aus: 'Australia has no estate or inheritance tax, so none is charged here',
  sgp: 'Singapore abolished estate duty, so none is charged here',
  ind: 'India abolished estate duty, so none is charged here',
  swe: 'Sweden abolished inheritance tax, so none is charged here',
  che: 'Swiss inheritance tax is cantonal and direct heirs are exempt in most cantons, modelled as none here',
};
export function estateTaxLabel(country) {
  return ESTATE_TAX_MODEL[country]?.label || ESTATE_TAX_NONE[country]
    || 'no estate tax is modelled for this country, so none is charged here';
}
export function estateTaxLocal(country, taxableAfterCharity, year) {
  const model = ESTATE_TAX_MODEL[country];
  const base = Math.max(0, Number(taxableAfterCharity) || 0);
  if (!model || base <= 0) return 0;
  const allowance = model.allowance > 0 ? eraLocalCost(model.allowance, country, year) : 0;
  let rest = Math.max(0, base - allowance);
  if (rest <= 0) return 0;
  let tax = 0, floor = 0;
  for (const [cap2026, rate] of model.brackets) {
    const cap = cap2026 === Infinity ? Infinity : eraLocalCost(cap2026, country, year);
    const slice = Math.min(rest, Math.max(0, cap - floor));
    tax += slice * rate;
    rest -= slice;
    floor = cap;
    if (rest <= 0) break;
  }
  return Math.round(tax);
}


/* Weak31-D: the settlement tax, in full. estateTaxLocal above stays the
   bare schedule (its old readers keep their figures); this is the one
   the player's estate record charges, so the reliefs a real estate
   would claim are in the money, not only in the words:
   - spouse exemption: the share passing to a spouse is exempt where
     the modelled system exempts it (UK, USA and France in full;
     Japan modelled at half, its spouse deduction simplified);
   - charity exemption: the charity bequest is already out of the
     taxable base before this is called, and is named, never taxed;
   - UK residence band: from 2017, up to an era-scaled 175,000 pounds
     of the home where it passes to children, tapered away over an
     era-scaled 2,000,000 pound estate;
   - UK charity rate: 36% instead of 40% where at least a tenth of
     the net estate goes to charity (modelled baseline);
   - USA state tax: a modelled 10% above an era-scaled 1,000,000
     dollar state exemption, beside the federal tax (some states
     charge none and some charge more; one modelled line);
   - business and agricultural relief, modelled per country below.
     The UK relief is whole before 2026 and, from 2026, whole on the
     first era-scaled 1,000,000 pounds of qualifying value and half
     above it (modelled reform shape).
   Egypt, Saudi Arabia and the UAE have no estate tax and say so
   plainly; the other no-tax countries keep their existing lines.
   Tax is struck once, on the base handed in, before shares. */
const ESTATE_RELIEF_MODEL = {
  gbr: { spouseExempt: 1, business: 1, agricultural: 1 },
  usa: { spouseExempt: 1, business: 0, agricultural: 0 },
  deu: { spouseExempt: 0, business: 0.85, agricultural: 0.85 },
  fra: { spouseExempt: 1, business: 0.75, agricultural: 0.75 },
  nld: { spouseExempt: 0, business: 0.83, agricultural: 0.83 },
  ita: { spouseExempt: 0, business: 1, agricultural: 0.5 },
  jpn: { spouseExempt: 0.5, business: 0, agricultural: 0 },
  bra: { spouseExempt: 0, business: 0, agricultural: 0 },
  tur: { spouseExempt: 0, business: 0, agricultural: 0 },
};
export function estateTaxDetail(country, opts = {}) {
  const year = Number(opts.year) || 2025;
  const base = Math.max(0, Math.round(Number(opts.taxableEstate) || 0));
  const charity = Math.max(0, Math.round(Number(opts.charity) || 0));
  const model = ESTATE_TAX_MODEL[country];
  const money = (v) => formatMoney(Math.round(v), country);
  if (!model) {
    return { tax: 0, nationalTax: 0, stateTax: 0, allowance: 0, residenceBand: 0,
      spouseExempt: 0, charityExempt: charity, businessRelief: 0, agriculturalRelief: 0,
      taxableAfterReliefs: 0, rate: 0, charityRateApplied: false, basis: 'modelled',
      label: estateTaxLabel(country),
      lines: [`${estateTaxLabel(country).replace(/^./, c => c.toUpperCase())}.`] };
  }
  const relief = ESTATE_RELIEF_MODEL[country] || { spouseExempt: 0, business: 0, agricultural: 0 };
  const spouseFraction = Math.max(0, Math.min(1, Number(opts.spouseFraction) || 0));
  const spouseExempt = Math.min(base, Math.round(base * spouseFraction * relief.spouseExempt));
  const businessValue = Math.max(0, Math.round(Number(opts.businessValue) || 0));
  const agriculturalValue = Math.max(0, Math.round(Number(opts.agriculturalValue) || 0));
  let businessRelief = Math.round(businessValue * relief.business);
  let agriculturalRelief = Math.round(agriculturalValue * relief.agricultural);
  if (country === 'gbr' && year >= 2026) {
    const cap = eraLocalCost(1000000, country, year);
    const qualifying = businessValue + agriculturalValue;
    const relieved = Math.min(qualifying, cap) + Math.round(Math.max(0, qualifying - cap) / 2);
    const total = businessRelief + agriculturalRelief;
    if (total > relieved && total > 0) {
      businessRelief = Math.round(businessRelief * relieved / total);
      agriculturalRelief = relieved - businessRelief;
    }
  }
  const afterReliefs = Math.max(0, base - spouseExempt - businessRelief - agriculturalRelief);
  const allowance = model.allowance > 0 ? eraLocalCost(model.allowance, country, year) : 0;
  let residenceBand = 0;
  if (country === 'gbr' && year >= 2017 && opts.residenceToDescendants) {
    const home = Math.max(0, Math.round(Number(opts.residenceValue) || 0));
    residenceBand = Math.min(home, eraLocalCost(175000, country, year));
    const taperFrom = eraLocalCost(2000000, country, year);
    if (base + charity > taperFrom) {
      residenceBand = Math.max(0, residenceBand - Math.round((base + charity - taperFrom) / 2));
    }
  }
  let rest = Math.max(0, afterReliefs - allowance - residenceBand);
  const netEstate = Math.max(0, Math.round(Number(opts.netEstate) || (base + charity)));
  const charityRateApplied = country === 'gbr' && charity > 0 && netEstate > 0
    && charity >= Math.round(netEstate * 0.10);
  let nationalTax = 0, floor = 0, topRate = 0;
  for (const [cap2026, rate0] of model.brackets) {
    const rate = charityRateApplied && rate0 === 0.40 ? 0.36 : rate0;
    const cap = cap2026 === Infinity ? Infinity : eraLocalCost(cap2026, country, year);
    const slice = Math.min(rest, Math.max(0, cap - floor));
    if (slice > 0) topRate = rate;
    nationalTax += slice * rate;
    rest -= slice;
    floor = cap;
    if (rest <= 0) break;
  }
  nationalTax = Math.round(nationalTax);
  let stateTax = 0;
  if (country === 'usa') {
    const stateExemption = eraLocalCost(1000000, country, year);
    stateTax = Math.round(Math.max(0, afterReliefs - stateExemption) * 0.10);
  }
  const lines = [];
  if (spouseExempt > 0) lines.push(`The spouse share of ${money(spouseExempt)} is exempt from estate tax (modelled).`);
  if (charity > 0) lines.push('The charity bequest is exempt and is not taxed (modelled).');
  if (businessRelief > 0) lines.push(`Business relief takes ${money(businessRelief)} of the business value out of the taxable estate (modelled).`);
  if (agriculturalRelief > 0) lines.push(`Agricultural relief takes ${money(agriculturalRelief)} of the farm or land value out of the taxable estate (modelled).`);
  if (residenceBand > 0) lines.push(`The residence band covers ${money(residenceBand)} of the home passing to children (modelled).`);
  if (allowance > 0) lines.push(`The tax-free allowance is ${money(allowance)} (modelled, scaled to the era).`);
  if (charityRateApplied) lines.push('At least a tenth of the net estate goes to charity, so the modelled UK rate is 36%, not 40%.');
  if (stateTax > 0) lines.push(`Modelled state estate tax is ${money(stateTax)}, beside the federal tax.`);
  return { tax: nationalTax + stateTax, nationalTax, stateTax, allowance, residenceBand,
    spouseExempt, charityExempt: charity, businessRelief, agriculturalRelief,
    taxableAfterReliefs: afterReliefs, rate: topRate, charityRateApplied,
    basis: 'modelled', label: model.label, lines };
}

/* Weak21-D: modelled gift lookback. Gifts in the seven years before
   death are added back to the taxable estate with a taper (full
   inside three years, then 80/60/40/20%), the shape of the UK
   potentially-exempt-transfer rule, applied as one modelled rule
   wherever an estate tax exists here. Gifting everything the month
   before death no longer dodges the tax whole; gifting early and
   surviving seven years still works, which is the real decision.
   Advances to children are totalled per child for the settlement
   lines to name. Old saves have no gift record and read as none. */
export function giftLookback(S) {
  const now = (Number(S?.year) || 0) * 12 + (Number(S?.month) || 1);
  let taxable = 0; const advances = {}; const giftLines = [];
  for (const g of S?.money?.giftsGiven || []) {
    const amount = Math.max(0, Math.round(Number(g?.amount) || 0));
    if (!amount) continue;
    const converted = g.country && g.country !== S.country
      ? Math.round(convertCurrency(amount, g.country, S.country, S.year)) : amount;
    const monthsAgo = now - ((Number(g.year) || 0) * 12 + (Number(g.month) || 1));
    if (monthsAgo >= 0 && monthsAgo < 84) {
      const taper = monthsAgo < 36 ? 1 : monthsAgo < 48 ? 0.8 : monthsAgo < 60 ? 0.6 : monthsAgo < 72 ? 0.4 : 0.2;
      const counted = Math.round(converted * taper);
      taxable += counted;
      /* Weak31-D: each recorded gift is named once with its taper, so
         the lookback can be checked gift by gift. No gift record on an
         old save means no line and no invented gift. */
      const who = g.personId && S.people?.[g.personId]
        ? (S.people[g.personId].fullName || S.people[g.personId].firstName) : 'a recorded gift';
      giftLines.push({ personId: g.personId || null, amount: converted, monthsAgo,
        taperPct: Math.round(taper * 100), counted,
        words: `Gift to ${who} ${monthsAgo} month${monthsAgo === 1 ? '' : 's'} ago: ${converted.toLocaleString('en-US')} given, ${Math.round(taper * 100)}% counted after the modelled taper, ${counted.toLocaleString('en-US')} added back.` });
    }
    if (g.advance && g.personId) advances[g.personId] = (advances[g.personId] || 0) + converted;
  }
  return { taxable, advances, giftLines, basis: 'modelled',
    words: taxable > 0 ? `Gifts in the last seven years add ${taxable.toLocaleString('en-US')} back to the taxable estate after the modelled taper.` : 'No gifts in the last seven years are added back to the taxable estate (modelled lookback).' };
}

const isParentRole = (p) => p && (p.role === 'father' || p.role === 'mother');
const clampPct = (v) => Math.max(0, Math.min(33, Number(v) || 0));

/* Everyone the save can prove is an heir of this person. */
export function heirsOf(S, deceasedId) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  if (!d) return null;
  const out = { spouse: null, spouses: [], children: [], parents: [], siblings: [], extended: [], nextInLine: [] };
  if (deceasedId === 'player') {
    const spouseIdSet = new Set(S.relations?.spouseIds || []);
    for (const c of S.marriage?.couples || []) {
      if (c?.stage === 'married') for (const pid of c.partners || []) if (pid !== 'player') spouseIdSet.add(pid);
    }
    for (const person of Object.values(S.people || {})) {
      /* Six-lives: a wife recorded as role 'partner' with a married status
         (Chihiro, Alina) is still a wife to the estate; alive is only
         false when death was recorded, an absent flag is not death. */
      if (person && person.alive !== false && !person.absent
        && ((person.role === 'spouse' && person.maritalStatus !== 'divorced' && person.maritalStatus !== 'widowed')
          || ((person.role === 'partner' || person.role === 'spouse') && person.maritalStatus === 'married')
          || (person.spouseIds || []).includes('player') && person.maritalStatus === 'married'))
        spouseIdSet.add(person.id);
    }
    if (S.relations?.partnerId) {
      const pp = S.people?.[S.relations.partnerId];
      if (pp && pp.maritalStatus === 'married') spouseIdSet.add(pp.id);
    }
    for (const id of spouseIdSet) {
      const sp = S.people?.[id];
      if (sp && sp.alive !== false && !sp.absent && sp.role !== 'ex_spouse' && sp.role !== 'ex_partner' && sp.maritalStatus !== 'divorced') out.spouses.push(sp);
    }
    out.spouse = out.spouses[0] || null;
    const childIdSet = new Set(S.relations?.childIds || []);
    for (const person of Object.values(S.people || {})) {
      if (person && person.alive !== false && ((person.parentIds || []).includes('player')
        || ['child', 'son', 'daughter'].includes(person.role))) childIdSet.add(person.id);
    }
    for (const id of childIdSet) {
      const c = S.people?.[id];
      /* Weak25-A: kafala and fostering are guardianship and care, not
         legal parenthood. Those children are raised in the home and
         recorded in it, but they do not inherit as children; a gift
         or a bequest within the third is their road (modelled). */
      if (c && c.alive !== false && !c.absent && c.inheritsAsChild !== false
        && !['kafala', 'foster'].includes(c.adoptionKind)) out.children.push(c);
    }
    /* The player's parents are the two people on the relations record.
       Anyone else carrying a father/mother role (a father-in-law, a
       child's other parent) is not the player's parent: counting them
       named the wrong father at the death and let a living in-law shut
       a sister out of her share. */
    for (const [slot, id] of [['father', S.relations?.fatherId], ['mother', S.relations?.motherId]]) {
      let p = id ? S.people?.[id] : null;
      /* Only when the relations record itself is gone does a lone
         father/mother-role person stand in for that parent. */
      if (id && !p) p = Object.values(S.people || {}).find(x => x && x.alive && x.role === slot) || null;
      if (p && p.alive !== false && !p.absent && !out.parents.some(x => x.id === p.id)) out.parents.push(p);
    }
    /* The save records the player's brothers and sisters as the children of the same father and mother, so each is a full
       sibling (Law 77/1943 arts 13, 17, 19, 20). Half-siblings are not recorded. */
    for (const id of S.relations?.siblingIds || []) {
      const sb = S.people?.[id];
      if (sb && sb.alive) out.siblings.push(sb);
    }
    /* Audit E: the next ring the save already holds — grandchildren and
       siblings' children. A man who died in 2061 leaving 153M was told
       nobody was recorded while three nephews stood in the closing lines:
       his sisters were dead, so the sibling list was empty, and nobody
       collected their sons. Each extended heir carries the link it came
       through (throughId/throughGender/throughAlive) because the law
       treats a brother's son (residuary) differently from a sister's
       child (dhawi al-arham), and a son's child differently from a
       daughter's. Linkage is read from parentIds and the recorded role;
       nothing is guessed for a person the save does not connect. */
    const siblingAll = new Map();
    for (const id of S.relations?.siblingIds || []) {
      const sb = S.people?.[id];
      if (sb) siblingAll.set(id, sb);
    }
    for (const person of Object.values(S.people || {})) {
      if (person && person.role === 'sibling') siblingAll.set(person.id, person);
    }
    const childAll = new Map(out.children.map(c => [c.id, c]));
    for (const id of S.relations?.childIds || []) {
      const c = S.people?.[id];
      if (c) childAll.set(id, c);
    }
    for (const person of Object.values(S.people || {})) {
      if (!person || person.alive === false || person.absent || person.id === 'player') continue;
      if (out.children.some(c => c.id === person.id) || out.siblings.some(c => c.id === person.id)
        || out.spouses.some(c => c.id === person.id) || out.parents.some(c => c.id === person.id)) continue;
      const parents = person.parentIds || [];
      const viaSibling = parents.map(id => siblingAll.get(id)).find(Boolean) || null;
      const viaChild = parents.map(id => childAll.get(id)).find(Boolean) || null;
      if (viaSibling || person.role === 'nephew' || person.role === 'niece') {
        out.extended.push({ ...person, kin: 'siblingChild',
          throughId: viaSibling?.id || null,
          throughGender: viaSibling ? (viaSibling.gender || 'm') : null,
          throughAlive: viaSibling ? !!viaSibling.alive : null });
      } else if (viaChild || person.role === 'grandchild') {
        out.extended.push({ ...person, kin: 'grandchild',
          throughId: viaChild?.id || null,
          throughGender: viaChild ? (viaChild.gender || 'm') : null,
          throughAlive: viaChild ? !!viaChild.alive : null });
      }
    }
    /* Weak18-B: the next line after spouse, child, parent and sibling.
       A nephew or niece on the record (a sibling's child) is a real
       heir when nobody closer survives; the estate used to strand
       with "no heir recorded" while they stood in People. Order is
       grandchildren, then nephews and nieces, then uncles and aunts,
       then cousins — the order the modelled laws reach them in,
       simplified to one line the settlement only uses when no
       spouse, child, parent or sibling is living. */
    const siblingIdSet = new Set(S.relations?.siblingIds || []);
    const childIdSetAll = new Set(S.relations?.childIds || []);
    const nextRank = (person) => {
      if (!person || person.alive === false || person.absent || person.id === 'player') return null;
      if (person.role === 'grandchild' || (person.parentIds || []).some(id => childIdSetAll.has(id))) return 0;
      if (person.role === 'nephew' || person.role === 'niece'
        || (person.parentIds || []).some(id => siblingIdSet.has(id))) return 1;
      if (person.role === 'uncle' || person.role === 'aunt') return 2;
      if (person.role === 'cousin') return 3;
      return null;
    };
    const closeIds = new Set([...out.spouses, ...out.children, ...out.parents, ...out.siblings].map(x => x.id));
    out.nextInLine = Object.values(S.people || {})
      .map(person => ({ person, rank: nextRank(person) }))
      .filter(x => x.rank != null && !closeIds.has(x.person.id))
      .sort((a, b) => a.rank - b.rank || String(a.person.fullName || a.person.firstName || '').localeCompare(String(b.person.fullName || b.person.firstName || '')))
      .map(x => x.person);
    return out;
  }
  /* Spouse: the other parent in this household, or a recorded spouse. */
  const spouseIds = [...(d.spouseIds || []), ...(d.spouseId ? [d.spouseId] : []), ...(d.partnerId && d.maritalStatus === 'married' ? [d.partnerId] : [])];
  if ((d.role === 'spouse' || d.role === 'partner') && d.maritalStatus !== 'divorced') spouseIds.push('player');
  for (const id of spouseIds) {
    const sp = S.people?.[id];
    if (sp && sp.alive && sp.id !== deceasedId && !out.spouses.some(x => x.id === sp.id)) out.spouses.push(sp);
  }
  out.spouse = out.spouses[0] || null;
  if (!out.spouse && isParentRole(d)) {
    for (const p of Object.values(S.people || {})) {
      if (!p || !p.alive || p.id === deceasedId) continue;
      if (!isParentRole(p) || p.role === d.role) continue;
      out.spouse = p; out.spouses = [p];
      break;
    }
  }
  /* Children of THIS person. A parent's children are the player and the
     player's siblings. The player's own children are grandchildren here and
     take no line while their parent lives: relations.childIds must never be
     read as the dead parent's children. Anyone else's recorded children are
     the people who name this person in parentIds. */
  if (isParentRole(d)) {
    if (S.player && S.player.alive !== false) {
      const me = S.people?.player || S.player;
      out.children.push({ ...me, id: 'player' });
    }
    for (const id of S.relations?.siblingIds || []) {
      const sb = S.people?.[id];
      if (sb && sb.alive && sb.id !== deceasedId) out.children.push(sb);
    }
  } else {
    for (const p of Object.values(S.people || {})) {
      if (!p || !p.alive || p.id === deceasedId) continue;
      if (p.inheritsAsChild === false || ['kafala', 'foster'].includes(p.adoptionKind)) continue;
      if ((p.parentIds || []).includes(deceasedId)) out.children.push(p);
    }
    /* The player's spouse's children are the player's children where the
       save lists them so, even when their parentIds name only the player. */
    if (d.role === 'spouse' || d.role === 'partner') {
      for (const id of S.relations?.childIds || []) {
        const c = S.people?.[id];
        if (c && c.alive && c.inheritsAsChild !== false
          && !['kafala', 'foster'].includes(c.adoptionKind)
          && !out.children.some(x => x.id === c.id)) out.children.push(c);
      }
      if (!out.spouse && S.player && S.player.alive !== false) { out.spouse = { ...(S.people?.player || S.player), id: 'player' }; out.spouses = [out.spouse]; }
    }
  }
  /* The deceased's own parents, where the save holds them. */
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.alive || p.id === deceasedId) continue;
    if (p.role === 'paternalGrandfather' || p.role === 'grandfather' || p.role === 'grandmother') out.parents.push(p);
    else if (d.role === 'sibling' && isParentRole(p)) out.parents.push(p);
  }
  /* An adult child's parents are the player and the child's other recorded
     parent; without this their estate had nobody and stranded. */
  if (d.role === 'child') {
    if (S.player && S.player.alive !== false) out.parents.push({ ...(S.people?.player || S.player), id: 'player' });
    for (const pid of d.parentIds || []) {
      const par = S.people?.[pid];
      if (par && par.alive && pid !== 'player' && !out.parents.some(x => x.id === pid)) out.parents.push(par);
    }
  }
  if (d.role === 'spouse' || d.role === 'partner') out.siblings = [];
  if (d.role === 'sibling') {
    if (S.player && S.player.alive !== false) out.siblings.push({ ...(S.people?.player || S.player), id: 'player' });
    for (const id of S.relations?.siblingIds || []) {
      const sb = S.people?.[id];
      if (sb && sb.alive && sb.id !== deceasedId) out.siblings.push(sb);
    }
  }
  return out;
}

/* The whole estate in the deceased's own currency: savings, the home they
   owned, and the car. */
export function estateValue(S, deceasedId) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  if (!d) return { total: 0, parts: [] };
  const parts = [];
  if (deceasedId === 'player') {
    /* The player's estate is everything the net-worth figure counts: cash,
       savings, certificates, investments, gold, pension, cars and the home.
       Each named part is printed, and the remainder is named too, so the
       column adds to the total. */
    /* Six-lives: the estate IS the net-worth lines, named one by one,
       less the pension (survivor benefit, below). Gross assets and debts
       are separate, so a negative estate reads negative instead of a
       floored zero with positive parts that do not add up, and an owned
       home (Agami) is a named part, never folded into 'the rest'. */
    const lines = netWorthLines(S).filter(l => l.id !== 'pension');
    for (const l of lines) {
      const label = l.id === 'cash' ? 'cash in hand'
        : /^(home|land|car|luxury):/.test(l.id) ? 'the sale of ' + l.label
        : l.label.toLowerCase();
      parts.push({ id: l.id, label, amount: l.value });
    }
    const pen = S.career?.market?.pension;
    const pensionPot = Math.max(0, Math.round((Number(pen?.pot) || 0) + (Number(pen?.paidOut?.remaining) || 0)));
    const monthlyPension = Math.max(0, Math.round(Number(S.career?.monthlyPension) || 0));
    const grossAssets = parts.filter(p => p.amount > 0).reduce((n, p) => n + p.amount, 0);
    const debts = -parts.filter(p => p.amount < 0).reduce((n, p) => n + p.amount, 0);
    const net = grossAssets - debts;
    const heirs = heirsOf(S, 'player');
    const survivor = heirs?.spouse || null;
    const lookback = giftLookback(S);
    /* Weak24-C: rolled-up equity-release debt (home, second property
       and building units alike) is already inside the property lines
       above; name the total so the estate, net worth and sale quote
       can be checked against each other. It is capped at each
       property's value (modelled no-negative-equity), so it never
       makes the estate owe more than the property is worth. */
    let equityReleaseDebt = 0;
    for (const prop of S.housing?.properties || []) {
      if (!prop) continue;
      equityReleaseDebt += Math.max(0, Math.round(Number(prop.equityRelease?.balance) || 0));
      for (const unit of prop.units || []) {
        equityReleaseDebt += Math.max(0, Math.round(Number(unit?.equityRelease?.balance) || 0));
      }
    }
    /* A bought survivor annuity is not estate money either: it pays
       the named spouse directly, at the recorded modelled figure. */
    const paidOut = pen?.paidOut || null;
    const annuitySurvivor = paidOut?.survivorMonthly > 0 ? {
      survivorId: paidOut.survivorId || null,
      survivorName: paidOut.survivorName || (survivor ? (survivor.fullName || survivor.firstName) : null),
      monthly: Math.round(paidOut.survivorMonthly), pct: paidOut.survivorPct || 50,
      indexed: !!paidOut.indexed, basis: 'modelled',
    } : null;
    return { total: net, gross: grossAssets, debts, net, parts, giftsLookback: lookback, country: d.residenceCountry || S.country,
      netWorth: Math.round(computeNetWorthLocal(S)), pensionExcluded: pensionPot,
      equityReleaseDebt, insolvent: net <= 0,
      survivorPension: (pensionPot > 0 || monthlyPension > 0 || annuitySurvivor) ? {
        pot: pensionPot, monthlyPension, annuitySurvivor,
        survivorId: annuitySurvivor?.survivorId || survivor?.id || null,
        survivorName: annuitySurvivor?.survivorName || (survivor ? (survivor.fullName || survivor.firstName) : null),
        note: annuitySurvivor
          ? `The pension is not part of the estate. The survivor annuity you bought pays ${annuitySurvivor.survivorName} ${formatMoney(annuitySurvivor.monthly, S.country)} a month for their life${annuitySurvivor.indexed ? ', rising with prices each January' : ''} (modelled ${annuitySurvivor.pct}% of your annuity, taxed as pension income), separate from these shares.`
          : survivor
          ? `The pension is not part of the estate. ${survivor.fullName || survivor.firstName} may claim a survivor pension under the pension rules, separate from these shares.`
          : 'The pension is not part of the estate and no spouse survives to claim a survivor pension.'
      } : null };
  }
  const country = d.residenceCountry || S.country;
  const inEstateMoney = (amount, from) => {
    const v = Math.round(Number(amount) || 0);
    if (!v || !from || from === country) return v;
    try { return Math.round(convertCurrency(v, from, country, S.year)); } catch (e) { return v; }
  };
  /* Personal savings only. A fortune parent's recorded savings carry the
     family fund as a display hold (fortuneHoldLocal, in their residence
     money); that fund settles once through the fortune succession, so it
     is taken out here or probate pays it a second time. */
  const fortuneHold = Math.max(0, Math.round(Number(d.fortuneHoldLocal) || 0));
  const savings = Math.max(0, Math.round(Number(d.career?.savingsLocal) || 0) - fortuneHold);
  if (savings > 0) parts.push({ kind: 'savings', label: 'savings', amount: savings });
  /* A home the surviving spouse still lives in passes to that spouse to
     live in. It is named on the card, and it is not divided or sold under
     them, so it is not in the money split. An estate-flagged home or car
     is part of the family fortune record, which settles it there; counting
     it here as well would pay it twice. */
  const heirs = heirsOf(S, deceasedId);
  let homeToSpouse = null;
  const homeAsset = d.assets?.home;
  if (homeAsset && Number(homeAsset.price) > 0 && !homeAsset.estate) {
    const amount = inEstateMoney(homeAsset.price, homeAsset.country || country);
    const label = `the ${homeAsset.tier ? homeAsset.tier + ' ' : ''}${String(homeAsset.kind || 'home').replace(/_/g, ' ')}`;
    if (heirs?.spouse && isParentRole(d) && !heirs.spouse.assets?.home) homeToSpouse = { kind: 'home', label, amount, asset: { ...homeAsset }, spouseId: heirs.spouse.id, spouseName: heirs.spouse.fullName || heirs.spouse.firstName };
    else parts.push({ kind: 'home', label, amount, asset: { ...homeAsset } });
  }
  const carAsset = d.assets?.car;
  if (carAsset && Number(carAsset.price) > 0 && !carAsset.estate) {
    parts.push({ kind: 'car', label: `the ${carAsset.name || 'car'}`, amount: inEstateMoney(carAsset.price, carAsset.country || country), asset: { ...carAsset } });
  }
  /* Debts come off before any share is worked out. The save has no one
     debt field for a parent, so every place a loan balance can sit is
     read, once each. */
  const loanSum = (list) => (Array.isArray(list) ? list : []).reduce((n, l) => n + Math.max(0, Number(l?.balance ?? l?.amount ?? l) || 0), 0);
  const debts = Math.round(
    Math.max(0, Number(d.debtsLocal) || 0) + Math.max(0, Number(d.career?.debtsLocal) || 0)
    + loanSum(d.loans) + loanSum(d.career?.loans) + loanSum(d.money?.loans)
  );
  const total = parts.reduce((n, x) => n + x.amount, 0);
  return { total, gross: total, debts, debtsPaid: Math.min(debts, total), debtsUnpaid: Math.max(0, debts - total), net: Math.max(0, total - debts), parts, homeToSpouse, country, personalSavings: savings, fortuneHold };
}

/* The spouse's fixed net sum, by date of death (HMRC IHTM12122):
   https://www.gov.uk/hmrc-internal-manuals/inheritance-tax-manual/ihtm12122 */
export function statutoryLegacy(year, withIssue) {
  const y = Number(year) || 0;
  if (y < 1993) return withIssue ? 75000 : 125000;
  if (y < 2009) return withIssue ? 125000 : 200000;
  if (y < 2014) return withIssue ? 250000 : 450000;
  if (y < 2020) return 250000;
  if (y < 2023) return 270000;
  return 322000;
}

/* THE WIFE'S DEFERRED MAHR IS A DEBT ON THE ESTATE, AND IT COMES FIRST.
   Dar al-Ifta, "Is the wife entitled to take her deferred mahr before the
   distribution of her husband's estate?" (2015): burial, then debts, then the
   bequest, then the shares - the deferred mahr is a debt owed by the husband
   and is paid to her in full before the estate is divided.
   https://www.dar-alifta.org/en/fatwa/details/8301
   So the charity base is struck AFTER the mahr, and the mahr comes off the top
   once: a widow already paid it carries a paid figure and is never paid twice
   from the same pot. */
export function deferredMahrDebt(S, deceasedId) {
  if (deceasedId !== 'player') return { owed: 0, wifeId: null, coupleId: null, wives: [] };
  if ((S.player?.gender || 'm') !== 'm') return { owed: 0, wifeId: null, coupleId: null, wives: [] };
  /* Phase A: every wife's deferred mahr is a debt on the estate, not only
     the first wife's. wifeId/coupleId stay as the first for old readers. */
  const wives = [];
  for (const c of S.marriage?.couples || []) {
    if (!c || c.stage !== 'married') continue;
    /* Four-lives Slice A: deferred mahr is a debt only where the
       marriage contract carries one. A USA or UK marriage creates no
       mahr debt on the estate, whatever a stale record holds. */
    if (!['egy', 'sau', 'uae'].includes(c.country || S.country) && !['muslim', 'islam'].includes(String(S.player?.religion || '').toLowerCase())) continue;
    const owed = Math.max(0, Math.round((Number(c.money?.mahrDeferred) || 0) - (Number(c.money?.mahrDeferredPaid) || 0)));
    if (owed > 0) wives.push({ wifeId: (c.partners || []).find(pid => pid !== 'player') || null, coupleId: c.id, owed });
  }
  return { owed: wives.reduce((n, w) => n + w.owed, 0),
    wifeId: wives[0]?.wifeId || null, coupleId: wives[0]?.coupleId || null, wives };
}

/* THE LAW A DEATH IS DIVIDED BY, IN ONE PLACE. The hand-over used to pay the
   continuing child by fara'id and everyone else by an even split, and outside
   the fara'id countries it skipped the settlement altogether. A country whose
   shares are not recorded here says so instead of dividing by the wrong ones: the
   last page, the will panel and the hand-over all read this, so none of them
   can be the only one that knows the difference. */
export function estateLawFor(S, deceasedId) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  const country = d?.residenceCountry || d?.country || S.country;
  const religion = d?.religion || (deceasedId === 'player' ? S.player?.religion : null);
  /* Turkey divides by its civil code, for a Muslim family too: the spouse
     takes a quarter with children and the children share the rest equally.
     Fara'id there was the wrong law in the wrong country. */
  if (country === 'tur') return { ok: true, law: 'turkey_civil', country, lawLabel: 'Turkish civil-law shares' };
  const faraid = ['egy', 'sau', 'uae', 'mys'].includes(country) && religion === 'muslim';
  if (faraid) return { ok: true, law: 'faraid', country, lawLabel: "Sharia Al-Fara'id shares" };
  /* An Egyptian Christian family does not divide by fara'id. The will
     decides, and with no will the spouse and children share equally. */
  if (country === 'egy' && religion === 'christian') return { ok: true, law: 'will', country, lawLabel: 'equal family shares, as a Christian family in Egypt divides' };
  /* England and Wales: S46 Administration of Estates Act 1925, as amended by
     the Inheritance and Trustees' Powers Act 2014. The boundary, for whoever
     reads this next: the game's single UK entry is England and Wales. Scotland
     (Succession (Scotland) Act 1964) and Northern Ireland have their own rules
     and are not modelled here. */
  if (country === 'gbr') return { ok: true, law: 'england_wales', country, lawLabel: 'England and Wales shares where there is no will' };
  /* A country whose succession law is not modelled here divides by the WILL,
     not by fara'id and not by a limit that leaves the life with nothing to
     print and a button that does nothing. The recorded plan decides; with
     nobody named, the family does. A death outside the modelled laws still
     settles, so the life still continues. */
  return { ok: true, law: 'will', country, lawLabel: 'the will, or equal family shares where there is no will' };
}

/* The relation word for a next-in-line heir, from their recorded role. */
export function nextInLineRelation(person) {
  const f = (person?.gender || 'm') === 'f';
  if (person?.role === 'grandchild') return f ? 'granddaughter' : 'grandson';
  if (person?.role === 'nephew' || person?.role === 'niece') return f ? 'niece' : 'nephew';
  if (person?.role === 'uncle' || person?.role === 'aunt') return f ? 'aunt' : 'uncle';
  if (person?.role === 'cousin') return 'cousin';
  return f ? 'niece' : 'nephew';
}

/* Why an estate has nobody: truthful about the record. A father who
   is recorded but deceased is not "not recorded"; the sentence names
   who is on the record and that they did not survive, so the player
   is never told their family does not exist. */
export function noHeirReason(S, deceasedId) {
  const dead = [];
  const seen = new Set();
  const add = (person, relation) => {
    if (!person || person.id === deceasedId || seen.has(person.id)) return;
    if (person.alive !== false) return;
    seen.add(person.id);
    dead.push(`${person.fullName || person.firstName} (${relation})`);
  };
  if (deceasedId === 'player') {
    for (const id of S.relations?.spouseIds || []) add(S.people?.[id], 'spouse');
    for (const c of S.marriage?.couples || []) {
      for (const pid of c?.partners || []) if (pid !== 'player') add(S.people?.[pid], 'spouse');
    }
    for (const person of Object.values(S.people || {})) {
      if (person?.role === 'spouse') add(person, 'spouse');
      else if (['child', 'son', 'daughter'].includes(person?.role) || (person?.parentIds || []).includes('player')) {
        add(person, (person.gender || 'm') === 'f' ? 'daughter' : 'son');
      }
    }
    for (const id of S.relations?.childIds || []) {
      const c = S.people?.[id];
      add(c, (c?.gender || 'm') === 'f' ? 'daughter' : 'son');
    }
    add(S.people?.[S.relations?.fatherId], 'father');
    add(S.people?.[S.relations?.motherId], 'mother');
    for (const id of S.relations?.siblingIds || []) {
      const sb = S.people?.[id];
      add(sb, (sb?.gender || 'm') === 'f' ? 'sister' : 'brother');
    }
    for (const person of Object.values(S.people || {})) {
      if (person?.role === 'sibling') add(person, (person.gender || 'm') === 'f' ? 'sister' : 'brother');
      else if (['nephew', 'niece', 'grandchild', 'uncle', 'aunt', 'cousin'].includes(person?.role)) {
        add(person, nextInLineRelation(person));
      }
    }
  }
  if (dead.length) {
    return `No living spouse, child, parent, brother, sister or next-in-line relative survives to inherit. ${dead.join(', ')} ${dead.length === 1 ? 'is' : 'are'} recorded but deceased, so the estate cannot be divided among heirs here.`;
  }
  return 'No spouse, child, parent, brother, sister or next-in-line relative is recorded in this save, so the estate cannot be divided among heirs here.';
}

/* Weak18-on-main reconciliation: main's audit-E escheat sentence stands
   when nobody is on the record at all; weak18's truthful sentence
   stands when relatives are recorded but deceased. escheat:true is
   main's flag and is kept either way. */
export function escheatReason(S, deceasedId) {
  const truthful = noHeirReason(S, deceasedId);
  return truthful.startsWith('No living') ? truthful
    : 'No heir is recorded in this save — no living spouse, child, parent, brother or sister, nephew, niece or grandchild — so with no will the estate passes to the state.';
}

/* The settlement the will screen, the death card and the hand-over all read.
   opts.pool overrides the money being divided (the hand-over divides what is
   left after the estate charge plan); opts.chargesApplied says that plan has
   already taken the charity share out, so it is not taken twice. */
export function estateSettlement(S, deceasedId, opts = {}) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  const h = heirsOf(S, deceasedId);
  const estate = estateValue(S, deceasedId);
  if (!d || !h) return { ok: false, reason: 'The save does not hold this person.', estate };
  const law = estateLawFor(S, deceasedId);
  if (!law.ok) return { ok: false, reason: law.reason, estate, law: law.law };
  const pool = Math.max(0, Math.round(opts.pool != null ? opts.pool : (estate.net ?? estate.total)));
  const willPlan = d.willPlan || (deceasedId === 'player' ? S.willPlan : null) || null;
  /* Debt before bequest: the deferred mahr leaves the estate first, and the
     charity percentage is struck on what is left, not on the whole. */
  const mahr = deferredMahrDebt(S, deceasedId);
  const afterDebt = opts.mahrApplied ? Math.max(0, pool) : Math.max(0, pool - (mahr.owed || 0));
  const charityWilledPct = clampPct(willPlan?.charityPct);
  const charityPct = opts.chargesApplied ? 0 : charityWilledPct;
  const charity = Math.round(afterDebt * charityPct / 100);
  const distributable = afterDebt - charity;
  const hasChildren = h.children.length > 0;
  /* Phase A: wherever a law gives the spouse a share, two wives share
     that share equally; neither is dropped from the lines. */
  const spouses = h.spouses?.length ? h.spouses : (h.spouse ? [h.spouse] : []);
  const pushSpouseShare = (totalAmount, extra = {}) => {
    const each = spouses.length ? Math.floor(totalAmount / spouses.length) : 0;
    spouses.forEach((sp, i) => {
      const amount = i === spouses.length - 1 ? totalAmount - each * (spouses.length - 1) : each;
      lines.push({ id: sp.id, name: sp.fullName || sp.firstName,
        relation: sp.gender === 'f' ? 'wife' : 'husband',
        fraction: distributable ? amount / distributable : 0, amount, ...extra });
    });
  };
  const lines = [];
  const extendedRelation = (p) => p.kin === 'grandchild'
    ? ((p.gender || 'm') === 'f' ? 'granddaughter' : 'grandson')
    : ((p.gender || 'm') === 'f' ? 'niece' : 'nephew');
  const pushEqual = (people, relationOf, extra = {}) => {
    const each = people.length ? Math.floor(distributable / people.length) : 0;
    for (const person of people) {
      lines.push({ id: person.id, name: person.fullName || person.firstName,
        relation: relationOf(person),
        fraction: distributable ? each / distributable : 0, amount: each, ...extra });
    }
  };
  let fixed = 0;
  const push = (person, relation, frac) => {
    fixed += frac;
    lines.push({ id: person.id, name: person.fullName || person.firstName, relation, fraction: frac, amount: Math.round(distributable * frac) });
  };

  /* One place that finishes a settlement: the pound of rounding goes on the
     largest line, so the printed lines add to the printed estate. */
  /* paidTarget is what the lines are meant to add to. It is the whole
     distributable except where part of it is HELD rather than paid (a pre-2014
     England and Wales life interest): that capital goes to no line at this
     death, so adding the difference to the largest line would pay it out. */
  const finish = (extra = {}, paidTarget = distributable) => {
    /* Weak21-D: an advance already in a child's hands is named on
       their line. It is not deducted from the legal share — a gift
       in life is not automatically hotchpot under fara'id or a will —
       but nobody reads the settlement without seeing it. */
    if (deceasedId === 'player') {
      const advances = giftLookback(S).advances;
      for (const l of lines) if (advances[l.id] > 0) l.advanceAlready = advances[l.id];
    }
    const total = lines.reduce((n, l) => n + l.amount, 0);
    const rounding = paidTarget - total;
    if (rounding !== 0 && lines.length) {
      const biggest = lines.reduce((a, b) => (b.amount > a.amount ? b : a));
      biggest.amount += rounding;
    }
    const wifeLines = lines.filter(l => l.relation === 'wife');
    const primary = willPlan?.primaryHeirId ? (S.people?.[willPlan.primaryHeirId] || null) : null;
    return {
      ok: true, estate, pool, debts: estate.debts || 0, charityPct, charityWilledPct, charity, distributable, lines, law: law.law, lawLabel: law.lawLabel || null,
      insolvent: (estate.net ?? estate.total ?? 0) <= 0 && pool <= 0,
      charityNote: charityWilledPct > 0 && charity === 0 && pool <= 0
        ? `The will leaves ${charityWilledPct}% to charity, but the debts are larger than the estate, so there is nothing for charity or the heirs to take.` : null,
      /* The base the bequest was struck on: the estate after the deferred
         mahr, which is a debt paid before the bequest. The page prints the
         label from this, so it names the base it actually used. */
      charityBase: afterDebt,
      primaryHeirName: primary && primary.alive ? (primary.fullName || primary.firstName) : null,
      total: estate.total, mahr,
      widowTotal: (mahr.owed || 0) + wifeLines.reduce((n, l) => n + l.amount, 0),
      ...extra
    };
  };

  /* Weak18-B NEXT IN LINE. With no living spouse, child, parent or
     sibling, the estate goes to the next line on the record —
     grandchildren, nephews and nieces, uncles and aunts, cousins —
     instead of stranding as undividable. A named living heir in a
     will still decides where the law lets a will decide. Fara'id
     weights a male next-in-line heir twice a female one (the
     residuary pattern, modelled); the civil and will laws share
     equally. Only the nearest rank present takes: a grandchild
     shuts out a nephew, as a child shuts out a brother. */
  const namedWillHeir = willPlan?.primaryHeirId ? (S.people?.[willPlan.primaryHeirId] || null) : null;
  const willDecides = (law.law === 'will' || (law.law === 'england_wales' && willPlan?.draftedYear))
    && namedWillHeir && namedWillHeir.alive && namedWillHeir.id !== deceasedId;
  /* Weak18-on-main: fara'id keeps main's audit-E classes (brother's son
     residuary, sister's/daughter's children dhawi al-arham) when the
     extended ring stands; the weak18 nearest-rank line decides the
     civil/will laws and the uncle/aunt/cousin ring main had nobody for. */
  if (!willDecides && !h.spouse && !h.children.length && !h.parents.length && !(h.siblings || []).length
      && (h.nextInLine || []).length
      && (law.law !== 'faraid' || !(h.extended || []).length)) {
    const rankOf = (person) => (person.role === 'grandchild'
        || (person.parentIds || []).some(id => (S.relations?.childIds || []).includes(id))) ? 0
      : (person.role === 'nephew' || person.role === 'niece'
        || (person.parentIds || []).some(id => (S.relations?.siblingIds || []).includes(id))) ? 1
      : (person.role === 'uncle' || person.role === 'aunt') ? 2 : 3;
    const nearest = Math.min(...h.nextInLine.map(rankOf));
    const takers = h.nextInLine.filter(person => rankOf(person) === nearest);
    const weight = (person) => law.law === 'faraid' && (person.gender || 'm') !== 'f' ? 2 : 1;
    const units = takers.reduce((n, person) => n + weight(person), 0);
    for (const person of takers) {
      const frac = units ? weight(person) / units : 0;
      lines.push({ id: person.id, name: person.fullName || person.firstName,
        relation: rankOf(person) === 0 ? ((person.gender || 'm') === 'f' ? 'granddaughter' : 'grandson') : nextInLineRelation(person), fraction: frac,
        amount: Math.round(distributable * frac), basis: 'next-in-line' });
    }
    return finish({ nextInLine: true });
  }

  /* ENGLAND AND WALES. The spouse takes the personal chattels, the fixed net
     sum for the date of death, and half of the residue; the children take the
     other half equally. Parents and siblings take nothing while a child is
     alive. For a death before 1 October 2014 the spouse's half of the residue
     is a LIFE INTEREST, not ownership (HMRC IHTM12121): the capital is held for
     the children and she has the income from it for her life, so the capital
     is not paid out at this death. Paying her that income is not built yet;
     the capital is right and it passes to the children, not to her. */
  if (law.law === 'england_wales') {
    const kids = h.children;
    /* England and Wales has testamentary freedom: a drafted will naming
       an heir decides (Archie takes all only because the will says so,
       and the page must say that), the statutory shares below are
       intestacy and apply only where there is no will. */
    const namedHeir = willPlan?.draftedYear && willPlan?.primaryHeirId ? (S.people?.[willPlan.primaryHeirId] || null) : null;
    if (namedHeir && namedHeir.alive && namedHeir.id !== deceasedId) {
      const relation = namedHeir.id === h.spouse?.id ? (namedHeir.gender === 'f' ? 'wife' : 'husband')
        : kids.some(c => c.id === namedHeir.id) ? ((namedHeir.gender || 'm') === 'f' ? 'daughter' : 'son') : 'named heir';
      lines.push({ id: namedHeir.id, name: namedHeir.fullName || namedHeir.firstName, relation, fraction: 1, amount: distributable, byWill: true });
      return finish({ willHeirId: namedHeir.id, lawLabel: 'the will, as England and Wales lets a will decide' });
    }
    if (h.spouse && kids.length === 0 && h.parents.length === 0) {
      pushSpouseShare(distributable);
      return finish();
    }
    if (h.spouse) {
      const legacy = Math.min(distributable, statutoryLegacy(S.year, kids.length > 0));
      const afterLegacy = Math.max(0, distributable - legacy);
      const spouseHalf = Math.round(afterLegacy / 2);
      const held = S.year < 2014;
      pushSpouseShare(legacy + (held ? 0 : spouseHalf),
        { legacy: Math.round(legacy / spouses.length), lifeInterest: held ? Math.round(spouseHalf / spouses.length) : 0 });
      const kidsPool = afterLegacy - spouseHalf;
      const each = kids.length ? Math.floor(kidsPool / kids.length) : 0;
      for (const kid of kids) {
        lines.push({
          id: kid.id, name: kid.fullName || kid.firstName,
          relation: (kid.gender || 'm') === 'f' ? 'daughter' : 'son',
          fraction: distributable ? each / distributable : 0, amount: each,
          heldFor: held ? Math.floor(spouseHalf / kids.length) : 0
        });
      }
      return finish({
        lifeInterest: held ? { ownerId: h.spouse.id, amount: spouseHalf, forIds: kids.map(k => k.id), sinceYear: S.year } : null
      }, distributable - (held ? spouseHalf : 0));
    }
    const heirs = kids.length ? kids : h.parents.length ? h.parents
      : (h.siblings || []).length ? h.siblings : (h.extended || []);
    if (!heirs.length) {
      return { ok: false, reason: escheatReason(S, deceasedId), estate, pool, charityPct, charity, distributable, lines, mahr, widowTotal: 0, escheat: true };
    }
    pushEqual(heirs, (person) => kids.length ? ((person.gender || 'm') === 'f' ? 'daughter' : 'son')
      : person.kin ? extendedRelation(person)
      : person.role === 'sibling' ? ((person.gender || 'm') === 'f' ? 'sister' : 'brother')
      : (person.role === 'mother' ? 'mother' : 'father'));
    return finish();
  }

  /* TURKEY, CIVIL CODE. The spouse takes 1/4 with children, 1/2 with the
     dead person's parents, and all of it alone. Children share the rest
     equally, a daughter the same as a son. */
  if (law.law === 'turkey_civil') {
    const kids = h.children;
    const spouseFrac = !h.spouse ? 0 : kids.length ? 0.25 : h.parents.length ? 0.5 : 1;
    if (h.spouse) pushSpouseShare(Math.round(distributable * spouseFrac));
    const rest = distributable - lines.reduce((n, l) => n + l.amount, 0);
    const takers = kids.length ? kids : h.parents.length ? h.parents
      : (h.siblings || []).length ? h.siblings : (h.extended || []);
    if (!takers.length && !h.spouse) {
      return { ok: false, reason: escheatReason(S, deceasedId), estate, pool, charityPct, charity, distributable, lines, mahr, widowTotal: 0, escheat: true };
    }
    const each = takers.length ? Math.floor(rest / takers.length) : 0;
    for (const person of takers) {
      lines.push({ id: person.id, name: person.fullName || person.firstName,
        relation: kids.length ? ((person.gender || 'm') === 'f' ? 'daughter' : 'son')
          : person.kin ? extendedRelation(person)
          : person.role === 'sibling' ? ((person.gender || 'm') === 'f' ? 'sister' : 'brother')
          : (person.role === 'mother' ? 'mother' : 'father'),
        fraction: distributable ? each / distributable : 0, amount: each });
    }
    return finish();
  }

  /* THE WILL. Where the country's law is not modelled, the recorded plan
     decides: a named living heir takes the estate, and with nobody named it
     goes to the family - the spouse half and the children the other half,
     equally - because that is the division a player who wrote nothing would
     expect. Either way there are shares to print and the life continues. */
  if (law.law === 'will') {
    const named = willPlan?.primaryHeirId ? (S.people?.[willPlan.primaryHeirId] || null) : null;
    if (named && named.alive && named.id !== deceasedId) {
      const relation = named.id === h.spouse?.id
        ? (named.gender === 'f' ? 'wife' : 'husband')
        : h.children.some(c => c.id === named.id) ? ((named.gender || 'm') === 'f' ? 'daughter' : 'son')
        : named.role === 'mother' ? 'mother' : named.role === 'father' ? 'father' : 'named heir';
      lines.push({ id: named.id, name: named.fullName || named.firstName, relation, fraction: 1, amount: distributable, byWill: true });
      return finish({ willHeirId: named.id });
    }
    if (h.spouse && h.children.length) {
      const half = Math.round(distributable / 2);
      pushSpouseShare(half, { byWill: true });
      const each = Math.floor((distributable - half) / h.children.length);
      for (const kid of h.children) {
        lines.push({ id: kid.id, name: kid.fullName || kid.firstName,
          relation: (kid.gender || 'm') === 'f' ? 'daughter' : 'son',
          fraction: distributable ? each / distributable : 0, amount: each, byWill: true });
      }
      return finish();
    }
    if (h.children.length) {
      const each = Math.floor(distributable / h.children.length);
      for (const kid of h.children) {
        lines.push({ id: kid.id, name: kid.fullName || kid.firstName,
          relation: (kid.gender || 'm') === 'f' ? 'daughter' : 'son',
          fraction: distributable ? each / distributable : 0, amount: each, byWill: true });
      }
      return finish();
    }
    if (h.spouse) {
      pushSpouseShare(distributable, { byWill: true });
      return finish();
    }
    if (h.parents.length) {
      const each = Math.floor(distributable / h.parents.length);
      for (const parent of h.parents) {
        lines.push({ id: parent.id, name: parent.fullName || parent.firstName,
          relation: parent.id === 'player' ? 'parent' : parent.role === 'mother' ? 'mother' : 'father',
          fraction: distributable ? each / distributable : 0, amount: each, byWill: true });
      }
      return finish();
    }
    if ((h.siblings || []).length) {
      const each = Math.floor(distributable / h.siblings.length);
      for (const sib of h.siblings) {
        lines.push({ id: sib.id, name: sib.fullName || sib.firstName,
          relation: sib.id === 'player' ? 'brother or sister' : (sib.gender || 'm') === 'f' ? 'sister' : 'brother',
          fraction: distributable ? each / distributable : 0, amount: each, byWill: true });
      }
      return finish();
    }
    if ((h.extended || []).length) {
      pushEqual(h.extended, extendedRelation, { byWill: true });
      return finish();
    }
    return { ok: false, reason: escheatReason(S, deceasedId), estate, pool, charityPct, charity, distributable, lines, mahr, widowTotal: 0, escheat: true };
  }

  /* v653, v654 - THE FIXED SHARES, THE RESIDUARY AND THE RETURN, READ FROM LAW 77 OF 1943.
     Source: https://alhasswalawfirm.com/law-library/law-77-1943 (text as amended 30 December 2017).
     Arts. 9 and 11-14 fix the shares; art. 15 cuts them in proportion when they add to more than the whole (awl); arts. 16-21
     give what is left to the residuary heirs; art. 30 returns it (radd).
     - Wife 1/8 with a child or a child's child, 1/4 without; husband 1/4 and 1/2 (art. 11).
     - Daughters, where there is no son: one takes 1/2, two or more take 2/3 together (art. 12a). With a son the daughters are
       residuary beside him, a son taking twice a daughter (art. 19).
     - Father: 1/6 where the deceased leaves a child (art. 9), and where the child is a daughter only, he takes the leftover
       as well, as the nearest male residuary (arts. 17 and 21). With no child he is the residuary alone.
     - Mother: 1/6 with a child or with two or more brothers and sisters, 1/3 otherwise, and where she meets a spouse and the
       father only, 1/3 of what is left after the spouse's share (art. 14).
     - Brothers and sisters (v654, full siblings only, which is all the save records). Residuary heirs of the third line (art.
       17), after sons and the father: a son or the father shuts them out (arts. 17, 28, 29). Brothers and sisters together
       share the residue 2:1 (art. 19(3)). Sisters with no brother, no son, no father and no daughter take 1/2 for one and 2/3
       together for two or more (art. 13(a)). Sisters with a daughter and no brother take what is left after the fixed
       shares (art. 20). Two or more siblings cut the mother to 1/6 even where the father shuts them out (art. 14).
     - THE RETURN, art. 30, both clauses:
         إذا لم تستغرق الفروض التركة ولم توجد عصبة من النسب رد الباقي على غير الزوجين من أصحاب الفروض بنسبة فروضهم،
         ويرد باقي التركة إلى أحد الزوجين إذا لم يوجد عصبة من النسب أو أحد أصحاب الفروض النسبية أو أحد ذوي الأرحام.
       "If the fixed shares do not exhaust the estate and there is no residuary heir by blood, the rest returns to the
       fixed-share heirs other than the spouses in proportion to their shares; and the rest of the estate returns to one of
       the spouses if there is no residuary heir by blood, no fixed-share heir by blood and no dhawi al-arham."
       The first clause bars a spouse from the return only while other fixed-share heirs exist. So a spouse who is the only
       heir takes the whole by the return. Audit E: the save DOES hold dhawi al-arham — a sister's children and a
       daughter's children are recorded people — so they are collected (heirsOf extended) and take under arts. 31-38
       when no fixed-share heir by blood and no residuary heir stands; a brother's son is himself residuary (art. 17,
       fourth line) and a son's children stand in the children's place. The spouse-return clause now fires only when
       truly nobody else is recorded.
     - MODELLING CHOICE, art. 14 and blocked siblings: the mother drops to 1/6 when two or more brothers and sisters exist,
       whether or not they inherit. The condition in the article is that they exist, not that they take a share, and a father
       who shuts a sibling out of the estate does not un-exist the sibling. This is not a bug.
     - A wife alone with no brother or sister is the case that reaches the last clause; once siblings inherit as residuary
       heirs she is alone only when there are none, so the clause applies less often.
     Not modelled, and the card says so rather than guess: half-siblings, grandparents of the deceased, uncles.
     Children of a child or of a sibling are modelled since Audit E. */
  const fixedLines = [];
  const fixedPush = (person, relation, frac, label) => {
    const line = { id: person.id, name: person.fullName || person.firstName, relation, fraction: frac, amount: 0, share: label, basis: 'fixed' };
    lines.push(line); fixedLines.push(line); return line;
  };
  const sons = h.children.filter(c => (c.gender || 'm') !== 'f');
  const daughters = h.children.filter(c => (c.gender || 'm') === 'f');
  const mother = h.parents.find(p => p.role === 'mother') || null;
  const father = h.parents.find(p => p.role !== 'mother') || null;
  const sibs = h.siblings || [];
  const brothers = sibs.filter(c => (c.gender || 'm') !== 'f');
  const sisters = sibs.filter(c => (c.gender || 'm') === 'f');
  /* Audit E extended ring, split by the link the law reads: a brother's
     son is residuary, a son's children stand with the children, and a
     sister's or daughter's children are dhawi al-arham. Where the link
     gender is unrecorded (role-only nephew), the person is treated as
     dhawi al-arham rather than promoted to residuary on a guess. */
  const extended = h.extended || [];
  const brothersSons = extended.filter(p => p.kin === 'siblingChild' && p.throughGender === 'm' && (p.gender || 'm') !== 'f');
  const sonsChildren = extended.filter(p => p.kin === 'grandchild' && p.throughGender === 'm');
  const dhawuAll = extended.filter(p => !brothersSons.includes(p) && !sonsChildren.includes(p));
  /* Dhawi al-arham classes (arts. 31-38): a daughter's children (class 1)
     come before a sister's children and a brother's daughters (class 3),
     and within class 3 a brother's daughter, child of a residuary heir,
     is preferred to a sister's son (art. 34). */
  const daughtersChildren = dhawuAll.filter(p => p.kin === 'grandchild');
  const brothersDaughters = dhawuAll.filter(p => p.kin === 'siblingChild' && p.throughGender === 'm');
  const dhawu = daughtersChildren.length ? daughtersChildren
    : brothersDaughters.length ? brothersDaughters : dhawuAll;
  const grandsons = sonsChildren.filter(p => (p.gender || 'm') !== 'f');
  const hasDescendant = hasChildren || sonsChildren.length > 0;
  /* Art. 17 puts sons first and the father second; brothers and sisters are third, so a son or the father shuts them out
     (arts 17, 28, 29). */
  const sibsBlockedBy = sons.length ? 'son' : grandsons.length ? 'grandson' : (father ? 'father' : null);
  let spouseLine = null, fatherLine = null, motherLine = null;
  const spouseLines = [];
  if (h.spouse) {
    const female = h.spouse.gender === 'f';
    const den = female ? (hasDescendant ? 8 : 4) : (hasDescendant ? 4 : 2);
    /* Phase A: two wives share the wives' fixed share equally between
       them; the second wife is not invisible to the estate. */
    const spouses = h.spouses?.length ? h.spouses : [h.spouse];
    for (const sp of spouses) {
      spouseLines.push(fixedPush(sp, female ? 'wife' : 'husband', (1 / den) / spouses.length,
        spouses.length > 1 ? `1/${den} together` : `1/${den}`));
    }
    spouseLine = spouseLines[0];
  }
  if (father && hasDescendant) fatherLine = fixedPush(father, 'father', 1 / 6, '1/6');
  if (mother) {
    /* Art. 14: 1/6 with a child, and also with two or more brothers and sisters, whether or not they inherit. */
    if (hasDescendant) motherLine = fixedPush(mother, 'mother', 1 / 6, '1/6');
    else if (sibs.length >= 2) { motherLine = fixedPush(mother, 'mother', 1 / 6, '1/6'); motherLine.becauseSiblings = true; }
    else if (spouseLine && father) {
      /* A third of what is left after the spouse share as a whole: with
         two wives that is their quarter together, not one wife's half
         of it, or the mother is overpaid and the father shorted. */
      const spouseTotal = spouseLines.reduce((n, l) => n + l.fraction, 0);
      motherLine = fixedPush(mother, 'mother', (1 - spouseTotal) / 3, '1/3 of what is left after the spouse');
    }
    else motherLine = fixedPush(mother, 'mother', 1 / 3, '1/3');
  }
  if (daughters.length && !sons.length) {
    const each = (daughters.length === 1 ? 1 / 2 : 2 / 3) / daughters.length;
    for (const c of daughters) fixedPush(c, 'daughter', each, daughters.length === 1 ? '1/2' : '2/3 together');
  }
  /* Art. 13: sisters with no brother, no son, no father and no daughter take 1/2 for one, 2/3 together for two or more.
     With a daughter and no son they take what is left instead (art. 20); with a brother they share it 2:1 (art. 19). */
  let sisterMode = null;
  if (!sibsBlockedBy && sisters.length && !brothers.length) {
    if (daughters.length) sisterMode = 'leftover';
    else {
      sisterMode = 'fixed';
      const each = (sisters.length === 1 ? 1 / 2 : 2 / 3) / sisters.length;
      for (const c of sisters) fixedPush(c, 'sister', each, sisters.length === 1 ? '1/2' : '2/3 together');
    }
  }
  let fixedSum = fixedLines.reduce((n, l) => n + l.fraction, 0);
  let awl = false;
  if (fixedSum > 1 + 1e-9) {
    awl = true;
    for (const l of fixedLines) l.fraction = l.fraction / fixedSum;
    fixedSum = 1;
  }
  const rest = Math.max(0, 1 - fixedSum);
  let returned = false, spouseReturned = false;
  if (rest > 1e-9) {
    if (sons.length) {
      const units = sons.length * 2 + daughters.length;
      for (const c of sons) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'son', fraction: rest * 2 / units, amount: 0, basis: 'residue' });
      for (const c of daughters) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'daughter', fraction: rest / units, amount: 0, basis: 'residue' });
    } else if (grandsons.length) {
      /* A son's son is residuary in the first line, before the father
         (who keeps his fixed 1/6) and before the brothers. */
      const units = sonsChildren.reduce((n, c) => n + ((c.gender || 'm') === 'f' ? 1 : 2), 0);
      for (const c of sonsChildren) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: extendedRelation(c), fraction: rest * ((c.gender || 'm') === 'f' ? 1 : 2) / units, amount: 0, basis: 'residue' });
    } else if (father) {
      if (fatherLine) { fatherLine.fraction += rest; fatherLine.residue = rest; }
      else { lines.push({ id: father.id, name: father.fullName || father.firstName, relation: 'father', fraction: rest, amount: 0, basis: 'residue', residue: rest }); fatherLine = lines[lines.length - 1]; }
    } else if (brothers.length || sisterMode === 'leftover') {
      const units = brothers.length * 2 + sisters.length;
      for (const c of brothers) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'brother', fraction: rest * 2 / units, amount: 0, basis: 'residue' });
      for (const c of sisters) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'sister', fraction: rest / units, amount: 0, basis: 'residue' });
    } else if (sonsChildren.length && !hasChildren) {
      /* A son's children stand in the children's place when no child of
         the deceased survives: grandsons and granddaughters 2:1. */
      const units = sonsChildren.reduce((n, c) => n + ((c.gender || 'm') === 'f' ? 1 : 2), 0);
      for (const c of sonsChildren) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: extendedRelation(c), fraction: rest * ((c.gender || 'm') === 'f' ? 1 : 2) / units, amount: 0, basis: 'residue' });
    } else if (brothersSons.length) {
      /* Art. 17, fourth line: a brother's son is residuary after the
         brothers themselves. */
      for (const c of brothersSons) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'nephew', fraction: rest / brothersSons.length, amount: 0, basis: 'residue' });
    } else if (dhawu.length && !fixedLines.some(l => !spouseLines.includes(l))) {
      /* Arts. 31-38: dhawi al-arham — a sister's children, a daughter's
         children — take what is left when no fixed-share heir by blood
         and no residuary heir stands. A spouse keeps the fixed share
         first. Nephews and nieces share 2:1, as the residue does. This
         is the 2061 case: two dead sisters, three living nephews, and
         the whole estate went to nobody. */
      const units = dhawu.reduce((n, c) => n + ((c.gender || 'm') === 'f' ? 1 : 2), 0);
      for (const c of dhawu) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: extendedRelation(c), fraction: rest * ((c.gender || 'm') === 'f' ? 1 : 2) / units, amount: 0, basis: 'dhawi_al_arham', share: 'dhawi al-arham' });
    } else {
      const takers = fixedLines.filter(l => !spouseLines.includes(l));
      const base = takers.reduce((n, l) => n + l.fraction, 0);
      if (takers.length && base > 0) { for (const l of takers) { l.returned = rest * l.fraction / base; l.fraction += l.returned; } returned = true; }
      else if (spouseLine) {
        /* Art. 30, last clause: with no residuary heir, no other fixed-share heir and no dhawi al-arham, the rest returns to
           the spouse. The first clause bars a spouse from the return only while other fixed-share heirs exist. */
        for (const l of spouseLines) { l.returned = rest / spouseLines.length; l.fraction += rest / spouseLines.length; }
        returned = true; spouseReturned = true;
      } else {
        const reason = hasChildren ? 'The save records no living children to take the residue.'
          : escheatReason(S, deceasedId);
        return { ok: false, reason, estate, pool, charityPct, charity, distributable, lines: [], primaryHeirName: null, escheat: true };
      }
    }
  }
  for (const l of lines) l.amount = Math.round(distributable * l.fraction);
  return finish({ awl, returned, spouseReturned, sibsBlockedBy: sibs.length && sibsBlockedBy ? sibsBlockedBy : null, siblingsAlive: sibs.length, nextInLine: lines.some(l => ['nephew', 'niece', 'grandson', 'granddaughter'].includes(l.relation) && ['dhawi_al_arham', 'residue'].includes(l.basis)) || undefined });
}

/* THE SENTENCE UNDER THE FARA'ID SPLIT, FROM THE SPLIT. It reads the lines the
   settlement produced, so it names only the shares this estate used: a spouse's
   fraction as the settlement set it, parents only where they took a share, the
   rest only among the heirs who took it. */
export function faraidSentence(st) {
  if (!st || !st.ok || st.law !== 'faraid') return '';
  const lines = st.lines || [];
  const by = r => lines.filter(l => l.relation === r);
  const parts = [];
  const spouse = lines.find(l => l.relation === 'wife' || l.relation === 'husband');
  const spouseCount = lines.filter(l => l.relation === spouse?.relation).length;
  const sons = by('son'), daughters = by('daughter'), mothers = by('mother'), fathers = by('father');
  const brothers = by('brother'), sisters = by('sister');
  const kids = sons.length + daughters.length;
  const share = l => (l.share && !st.awl ? l.share : null);
  if (spouse) parts.push(spouseCount > 1
    ? `${share(spouse) ? share(spouse) + ' to the surviving wives, shared equally between them' : 'a fixed share to the surviving wives, shared equally between them'}`
    : share(spouse) ? `${share(spouse)} to the surviving ${spouse.relation}` : `a fixed share to the surviving ${spouse.relation}`);
  const fatherResidue = fathers.some(l => l.residue > 0);
  if (kids) {
    if (mothers.length && fathers.length && !fatherResidue) parts.push('1/6 to each surviving parent');
    else {
      if (mothers.length) parts.push('1/6 to the surviving mother');
      if (fathers.length) parts.push(fatherResidue ? '1/6 to the surviving father, and the leftover as well, as the nearest male residuary heir' : '1/6 to the surviving father');
    }
    if (sons.length) {
      parts.push(daughters.length ? 'the rest to the children at 2:1, a son taking twice a daughter'
        : kids === 1 ? 'the rest to the son' : 'the rest to the sons equally');
    } else {
      parts.push(daughters.length === 1 ? '1/2 to the daughter' : '2/3 to the daughters together, equally');
      if (st.returned) parts.push(`what is left returns to ${[mothers.length ? 'the mother' : '', daughters.length === 1 ? 'the daughter' : 'the daughters'].filter(Boolean).join(' and ')} in proportion to their shares, never to the ${spouse ? spouse.relation : 'spouse'}`);
    }
  } else {
    const rest = spouse ? 'the rest' : 'all';
    const mo = mothers[0];
    const hasSib = brothers.length + sisters.length > 0;
    if (mo && mo.becauseSiblings) parts.push('1/6 to the surviving mother, because two or more brothers and sisters survive');
    else if (mo && hasSib) parts.push('1/3 to the surviving mother');
    if (mo && mo.becauseSiblings && fathers.length) parts.push('the rest to the father');
    else if (mo && hasSib) { /* named above */ }
    else if (mothers.length && fathers.length) parts.push(`${rest} to the parents, a third to the mother and two thirds to the father`);
    else if (mothers.length) parts.push(`${rest} to the mother`);
    else if (fathers.length) parts.push(`${rest} to the father`);
  }
  if (sisters.some(l => l.basis === 'fixed')) {
    parts.push(sisters.length === 1 ? '1/2 to the sister' : '2/3 to the sisters together, equally');
  }
  const resBros = brothers.length || sisters.some(l => l.basis === 'residue');
  if (resBros) {
    const who = brothers.length && sisters.length ? 'the brothers and sisters at 2:1, a brother taking twice a sister'
      : brothers.length ? (brothers.length === 1 ? 'the brother' : 'the brothers equally')
      : (sisters.length === 1 ? 'the sister' : 'the sisters equally');
    parts.push(`the rest to ${who}, because there is no son and no father to come before them`);
  }
  if (st.returned && !st.spouseReturned && !kids && brothers.length + sisters.length > 0 && sisters.some(l => l.basis === 'fixed')) {
    parts.push(`what is left returns to ${mothers.length ? 'the mother and ' : ''}the ${sisters.length === 1 ? 'sister' : 'sisters'} in proportion to their shares, never to the ${spouse ? spouse.relation : 'spouse'}`);
  }
  const nephews = by('nephew'), nieces = by('niece');
  const grandkids = [...by('grandson'), ...by('granddaughter')];
  if (lines.some(l => l.basis === 'dhawi_al_arham')) {
    const who = [...nephews, ...nieces, ...grandkids].map(l => l.relation);
    const named = [...new Set(who)].map(r => who.filter(x => x === r).length > 1 ? r + 's' : r).join(' and ');
    parts.push(`${spouse ? 'the rest' : 'all'} to the ${named} as dhawi al-arham, the nearest blood left, because no fixed-share or residuary heir survives`);
  } else if (nephews.length && nephews.every(l => l.basis === 'residue')) {
    parts.push(`the rest to the ${nephews.length === 1 ? 'nephew' : 'nephews equally'}, a brother's son standing as residuary heir after the brothers`);
  } else if (grandkids.length && grandkids.every(l => l.basis === 'residue')) {
    parts.push('the rest to the grandchildren at 2:1, standing in their father\'s place');
  }
  const nextLine = lines.filter(l => l.basis === 'next-in-line');
  if (nextLine.length) {
    const who = [...new Set(nextLine.map(l => l.relation + 's'))].join(' and ');
    parts.push(`all of it to the ${who}, as the next in line, because no spouse, child, parent, brother or sister survives${nextLine.length > 1 && nextLine.some(l => ['nephew', 'grandson', 'uncle'].includes(l.relation)) && nextLine.some(l => ['niece', 'granddaughter', 'aunt'].includes(l.relation)) ? ', a male heir taking twice a female heir' : ''}`);
  }
  if (st.sibsBlockedBy) parts.push(`the brothers and sisters take nothing while ${st.sibsBlockedBy === 'son' ? 'a son' : st.sibsBlockedBy === 'grandson' ? 'a grandson' : 'the father'} is alive`);
  if (st.spouseReturned && spouse) parts.push(`and the rest comes back to ${spouse.relation === 'wife' ? 'her' : 'him'} because there is no other heir`);
  if (st.awl) parts.push('the fixed shares add to more than the whole, so each is cut in proportion');
  let text = `The shares are Sharia Al-Fara'id: ${parts.join(', ').replace(', and the rest comes back', ', and the rest comes back')}`;
  if (st.charityPct > 0) text += `, after ${st.charityPct}% to charity taken first`;
  return text + '.';
}
