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

import { computeNetWorthLocal } from '../core/schema.js';

const isParentRole = (p) => p && (p.role === 'father' || p.role === 'mother');
const clampPct = (v) => Math.max(0, Math.min(33, Number(v) || 0));

/* Everyone the save can prove is an heir of this person. */
export function heirsOf(S, deceasedId) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  if (!d) return null;
  const out = { spouse: null, spouses: [], children: [], parents: [], siblings: [] };
  if (deceasedId === 'player') {
    for (const id of S.relations?.spouseIds || []) {
      const sp = S.people?.[id];
      if (sp && sp.alive) out.spouses.push(sp);
    }
    out.spouse = out.spouses[0] || null;
    for (const id of S.relations?.childIds || []) {
      const c = S.people?.[id];
      if (c && c.alive) out.children.push(c);
    }
    for (const p of Object.values(S.people || {})) {
      if (!p || !p.alive || !isParentRole(p)) continue;
      out.parents.push(p);
    }
    /* The save records the player's brothers and sisters as the children of the same father and mother, so each is a full
       sibling (Law 77/1943 arts 13, 17, 19, 20). Half-siblings are not recorded. */
    for (const id of S.relations?.siblingIds || []) {
      const sb = S.people?.[id];
      if (sb && sb.alive) out.siblings.push(sb);
    }
    return out;
  }
  /* Anyone else: heirs come from their own records — spouseIds, children
     who name them as a parent, and siblings who share a parent. The
     player's parents are the one household the save records by role: their
     children are the player and the player's siblings, and each is the
     other's spouse only while that marriage is recorded as live. */
  const spouseIds = new Set([...(d.spouseIds || []), ...(d.spouseId ? [d.spouseId] : [])]);
  if (isParentRole(d)) {
    const otherId = d.role === 'father' ? S.relations?.motherId : S.relations?.fatherId;
    const other = otherId ? S.people?.[otherId] : null;
    if (other && other.alive && d.maritalStatus !== 'divorced' && other.maritalStatus !== 'divorced') spouseIds.add(other.id);
  }
  for (const id of spouseIds) {
    const sp = id === 'player' ? S.player : S.people?.[id];
    if (sp && sp.alive !== false && id !== deceasedId) out.spouses.push(sp);
  }
  out.spouse = out.spouses[0] || null;
  if (isParentRole(d)) {
    const childIds = new Set([...(S.relations?.siblingIds || [])]);
    if (S.player && S.player.alive !== false) childIds.add('player');
    for (const id of childIds) {
      const c = id === 'player' ? S.player : S.people?.[id];
      if (c && c.alive !== false && id !== deceasedId) out.children.push(c);
    }
  } else {
    for (const person of Object.values(S.people || {})) {
      if (person && person.alive && Array.isArray(person.parentIds) && person.parentIds.includes(deceasedId)) out.children.push(person);
    }
    const myParents = new Set(d.parentIds || []);
    for (const person of Object.values(S.people || {})) {
      if (!person || !person.alive || person.id === deceasedId) continue;
      if (myParents.size && (person.parentIds || []).some(id => myParents.has(id))) out.siblings.push(person);
    }
    for (const id of d.parentIds || []) {
      const par = S.people?.[id];
      if (par && par.alive) out.parents.push(par);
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
    const cash = Math.round(Number(S.money?.cash) || 0);
    const savings = Math.round(Number(S.money?.savings) || 0);
    const certs = (S.money?.certificates || []).reduce((n, c) => n + (Number(c.principal) || 0), 0);
    const invs = (S.investments || []).reduce((n, i) => n + Math.max(0, Number(i.valueLocal) || 0), 0);
    if (cash > 0) parts.push({ label: 'cash in hand', amount: cash });
    if (savings > 0) parts.push({ label: 'savings', amount: savings });
    if (certs > 0) parts.push({ label: 'bank certificates', amount: Math.round(certs) });
    if (invs > 0) parts.push({ label: 'investments', amount: Math.round(invs) });
    const total = Math.max(0, Math.round(computeNetWorthLocal(S)));
    const named = parts.reduce((n, p) => n + p.amount, 0);
    const rest = total - named;
    if (rest > 0) parts.push({ label: 'the rest of what you own (cars, the home, gold, pension, business stakes)', amount: rest });
    else if (rest < 0 && parts.length) parts[parts.length - 1].amount += rest;
    return { total: parts.reduce((n, p) => n + p.amount, 0), parts, country: d.residenceCountry || null };
  }
  const savings = Math.round(Number(d.career?.savingsLocal) || 0);
  if (savings > 0) parts.push({ label: 'savings', amount: savings });
  const home = Number(d.assets?.home?.price) || 0;
  if (home > 0) parts.push({ label: `the home in ${d.assets.home.tier ? d.assets.home.tier + ' ' : ''}${String(d.assets.home.kind || 'home').replace(/_/g, ' ')}`, amount: Math.round(home) });
  const car = Number(d.assets?.car?.price) || 0;
  if (car > 0) parts.push({ label: `the ${d.assets.car.name || 'car'}`, amount: Math.round(car) });
  return { total: parts.reduce((n, p) => n + p.amount, 0), parts, country: d.residenceCountry || null };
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
  if (deceasedId !== 'player') return { owed: 0, wifeId: null, coupleId: null };
  if ((S.player?.gender || 'm') !== 'm') return { owed: 0, wifeId: null, coupleId: null };
  let owed = 0; const wives = [];
  for (const c of S.marriage?.couples || []) {
    if (!c || c.stage !== 'married') continue;
    const o = Math.max(0, Math.round((Number(c.money?.mahrDeferred) || 0) - (Number(c.money?.mahrDeferredPaid) || 0)));
    if (o > 0) { owed += o; wives.push({ wifeId: (c.partners || []).find(pid => pid !== 'player') || null, coupleId: c.id, owed: o, country: c.country || null }); }
  }
  return { owed, wifeId: wives[0]?.wifeId || null, coupleId: wives[0]?.coupleId || null, wives };
}

/* THE LAW A DEATH IS DIVIDED BY, IN ONE PLACE. The hand-over used to pay the
   continuing child by fara'id and everyone else by an even split, and outside
   the fara'id countries it skipped the settlement altogether. A country whose
   shares are not recorded here says so instead of dividing by the wrong ones: the
   last page, the will panel and the hand-over all read this, so none of them
   can be the only one that knows the difference. */
export function estateLawFor(S, deceasedId) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  const country = d?.residenceCountry || d?.country || null;
  if (!country) return { ok: false, law: 'unknown', country: null, reason: 'The record holds no country for this death, so no succession law can be named honestly.' };
  const religion = d?.religion || (deceasedId === 'player' ? S.player?.religion : null);
  const faraid = ['egy', 'sau', 'uae'].includes(country) && religion === 'muslim';
  if (faraid) return { ok: true, law: 'faraid', country };
  /* England and Wales: S46 Administration of Estates Act 1925, as amended by
     the Inheritance and Trustees' Powers Act 2014. The boundary, for whoever
     reads this next: the game's single UK entry is England and Wales. Scotland
     (Succession (Scotland) Act 1964) and Northern Ireland have their own rules
     and are not modelled here. */
  if (country === 'gbr') return { ok: true, law: 'england_wales', country };
  /* A country whose succession law is not modelled here divides by the WILL,
     not by fara'id and not by a limit that leaves the life with nothing to
     print and a button that does nothing. The recorded plan decides; with
     nobody named, the family does. A death outside the modelled laws still
     settles, so the life still continues. */
  return { ok: true, law: 'will', country };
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
  const pool = Math.max(0, Math.round(opts.pool != null ? opts.pool : estate.total));
  const willPlan = d.willPlan || (deceasedId === 'player' ? S.willPlan : null) || null;
  /* Debt before bequest: the deferred mahr leaves the estate first, and the
     charity percentage is struck on what is left, not on the whole. */
  const mahr = deferredMahrDebt(S, deceasedId);
  const afterDebt = Math.max(0, pool - (mahr.owed || 0));
  const charityPct = opts.chargesApplied ? 0 : clampPct(willPlan?.charityPct);
  const charity = Math.round(afterDebt * charityPct / 100);
  const distributable = afterDebt - charity;
  const hasChildren = h.children.length > 0;
  const lines = [];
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
    const total = lines.reduce((n, l) => n + l.amount, 0);
    const rounding = paidTarget - total;
    if (rounding !== 0 && lines.length) {
      const biggest = lines.reduce((a, b) => (b.amount > a.amount ? b : a));
      biggest.amount += rounding;
    }
    const wifeLine = mahr.wifeId ? lines.find(l => l.id === mahr.wifeId) : null;
    const primary = willPlan?.primaryHeirId ? (S.people?.[willPlan.primaryHeirId] || null) : null;
    return {
      ok: true, estate, pool, charityPct, charity, distributable, lines, law: law.law,
      /* The base the bequest was struck on: the estate after the deferred
         mahr, which is a debt paid before the bequest. The page prints the
         label from this, so it names the base it actually used. */
      charityBase: afterDebt,
      primaryHeirName: primary && primary.alive ? (primary.fullName || primary.firstName) : null,
      total: estate.total, mahr,
      widowTotal: (mahr.owed || 0) + (wifeLine ? wifeLine.amount : 0),
      ...extra
    };
  };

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
    if (h.spouse && kids.length === 0 && h.parents.length === 0) {
      lines.push({ id: h.spouse.id, name: h.spouse.fullName || h.spouse.firstName,
        relation: h.spouse.gender === 'f' ? 'wife' : 'husband', fraction: 1, amount: distributable });
      return finish();
    }
    if (h.spouse) {
      const legacy = Math.min(distributable, statutoryLegacy(S.year, kids.length > 0));
      const afterLegacy = Math.max(0, distributable - legacy);
      const spouseHalf = Math.round(afterLegacy / 2);
      const held = S.year < 2014;
      lines.push({
        id: h.spouse.id, name: h.spouse.fullName || h.spouse.firstName,
        relation: h.spouse.gender === 'f' ? 'wife' : 'husband',
        fraction: distributable ? (legacy + (held ? 0 : spouseHalf)) / distributable : 0,
        amount: legacy + (held ? 0 : spouseHalf), legacy, lifeInterest: held ? spouseHalf : 0
      });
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
    const heirs = kids.length ? kids : h.parents;
    if (!heirs.length) {
      return { ok: false, reason: 'No spouse, no child and no living parent are recorded in this save, so the estate cannot be divided here.', estate, pool, charityPct, charity, distributable, lines, mahr, widowTotal: 0 };
    }
    const each = Math.floor(distributable / heirs.length);
    for (const person of heirs) {
      lines.push({
        id: person.id, name: person.fullName || person.firstName,
        relation: kids.length ? ((person.gender || 'm') === 'f' ? 'daughter' : 'son') : (person.role === 'mother' ? 'mother' : 'father'),
        fraction: distributable ? each / distributable : 0, amount: each
      });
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
    const spouseRelation = h.spouse ? (h.spouse.gender === 'f' ? 'wife' : 'husband') : null;
    if (h.spouse && h.children.length) {
      const half = Math.round(distributable / 2);
      lines.push({ id: h.spouse.id, name: h.spouse.fullName || h.spouse.firstName, relation: spouseRelation,
        fraction: distributable ? half / distributable : 0, amount: half, byWill: true });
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
      lines.push({ id: h.spouse.id, name: h.spouse.fullName || h.spouse.firstName, relation: spouseRelation,
        fraction: 1, amount: distributable, byWill: true });
      return finish();
    }
    if (h.parents.length) {
      const each = Math.floor(distributable / h.parents.length);
      for (const parent of h.parents) {
        lines.push({ id: parent.id, name: parent.fullName || parent.firstName,
          relation: parent.role === 'mother' ? 'mother' : 'father',
          fraction: distributable ? each / distributable : 0, amount: each, byWill: true });
      }
      return finish();
    }
    return { ok: false, reason: 'No heir is recorded in this save: no will, no spouse, no child and no living parent, so the estate has nobody to divide it among.', estate, pool, charityPct, charity, distributable, lines, mahr, widowTotal: 0 };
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
       heir takes the whole by the return. MODELLING CHOICE: the save holds no dhawi al-arham (distant relatives), so "no
       dhawi al-arham" is taken as true when no brother, sister, parent or child is recorded. Check that reading against the
       clause above.
     - MODELLING CHOICE, art. 14 and blocked siblings: the mother drops to 1/6 when two or more brothers and sisters exist,
       whether or not they inherit. The condition in the article is that they exist, not that they take a share, and a father
       who shuts a sibling out of the estate does not un-exist the sibling. This is not a bug.
     - A wife alone with no brother or sister is the case that reaches the last clause; once siblings inherit as residuary
       heirs she is alone only when there are none, so the clause applies less often.
     Not modelled, and the card says so rather than guess: half-siblings, grandparents of the deceased, children of a child or
     of a brother, uncles. The save does not hold them as heirs of the player. */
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
  /* Art. 17 puts sons first and the father second; brothers and sisters are third, so a son or the father shuts them out
     (arts 17, 28, 29). */
  const sibsBlockedBy = sons.length ? 'son' : (father ? 'father' : null);
  let spouseLine = null, fatherLine = null, motherLine = null;
  if (h.spouse) {
    const female = h.spouse.gender === 'f';
    const den = female ? (hasChildren ? 8 : 4) : (hasChildren ? 4 : 2);
    const wives = female && h.spouses?.length ? h.spouses : [h.spouse];
    for (const w of wives) {
      const line = fixedPush(w, female ? 'wife' : 'husband', 1 / den / wives.length, wives.length > 1 ? `1/${den} shared by ${wives.length} wives` : `1/${den}`);
      if (!spouseLine) spouseLine = line;
    }
  }
  if (father && hasChildren) fatherLine = fixedPush(father, 'father', 1 / 6, '1/6');
  if (mother) {
    /* Art. 14: 1/6 with a child, and also with two or more brothers and sisters, whether or not they inherit. */
    if (hasChildren) motherLine = fixedPush(mother, 'mother', 1 / 6, '1/6');
    else if (sibs.length >= 2) { motherLine = fixedPush(mother, 'mother', 1 / 6, '1/6'); motherLine.becauseSiblings = true; }
    else if (spouseLine && father) motherLine = fixedPush(mother, 'mother', (1 - spouseLine.fraction) / 3, '1/3 of what is left after the spouse');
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
    } else if (father) {
      if (fatherLine) { fatherLine.fraction += rest; fatherLine.residue = rest; }
      else { lines.push({ id: father.id, name: father.fullName || father.firstName, relation: 'father', fraction: rest, amount: 0, basis: 'residue', residue: rest }); fatherLine = lines[lines.length - 1]; }
    } else if (brothers.length || sisterMode === 'leftover') {
      const units = brothers.length * 2 + sisters.length;
      for (const c of brothers) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'brother', fraction: rest * 2 / units, amount: 0, basis: 'residue' });
      for (const c of sisters) lines.push({ id: c.id, name: c.fullName || c.firstName, relation: 'sister', fraction: rest / units, amount: 0, basis: 'residue' });
    } else {
      const takers = fixedLines.filter(l => l !== spouseLine);
      const base = takers.reduce((n, l) => n + l.fraction, 0);
      if (takers.length && base > 0) { for (const l of takers) { l.returned = rest * l.fraction / base; l.fraction += l.returned; } returned = true; }
      else if (spouseLine) {
        /* Art. 30, last clause: with no residuary heir, no other fixed-share heir and no dhawi al-arham, the rest returns to
           the spouse. The first clause bars a spouse from the return only while other fixed-share heirs exist. */
        spouseLine.returned = rest; spouseLine.fraction += rest; returned = true; spouseReturned = true;
      } else {
        const reason = hasChildren ? 'The save records no living children to take the residue.'
          : 'No spouse, child, parent, brother or sister is recorded in this save, so the estate cannot be divided here by the law.';
        return { ok: false, reason, estate, pool, charityPct, charity, distributable, lines: [], primaryHeirName: null };
      }
    }
  }
  for (const l of lines) l.amount = Math.round(distributable * l.fraction);
  return finish({ awl, returned, spouseReturned, sibsBlockedBy: sibs.length && sibsBlockedBy ? sibsBlockedBy : null, siblingsAlive: sibs.length });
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
  const sons = by('son'), daughters = by('daughter'), mothers = by('mother'), fathers = by('father');
  const brothers = by('brother'), sisters = by('sister');
  const kids = sons.length + daughters.length;
  const share = l => (l.share && !st.awl ? l.share : null);
  if (spouse) parts.push(share(spouse) ? `${share(spouse)} to the surviving ${spouse.relation}` : `a fixed share to the surviving ${spouse.relation}`);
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
  if (st.sibsBlockedBy) parts.push(`the brothers and sisters take nothing while ${st.sibsBlockedBy === 'son' ? 'a son' : 'the father'} is alive`);
  if (st.spouseReturned && spouse) parts.push(`and the rest comes back to ${spouse.relation === 'wife' ? 'her' : 'him'} because there is no other heir`);
  if (st.awl) parts.push('the fixed shares add to more than the whole, so each is cut in proportion');
  let text = `The shares are Sharia Al-Fara'id: ${parts.join(', ').replace(', and the rest comes back', ', and the rest comes back')}`;
  if (st.charityPct > 0) text += `, after ${st.charityPct}% to charity taken first`;
  return text + '.';
}
