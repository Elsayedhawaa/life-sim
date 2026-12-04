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
  const out = { spouse: null, children: [], parents: [] };
  if (deceasedId === 'player') {
    for (const id of S.relations?.spouseIds || []) {
      const sp = S.people?.[id];
      if (sp && sp.alive) { out.spouse = sp; break; }
    }
    for (const id of S.relations?.childIds || []) {
      const c = S.people?.[id];
      if (c && c.alive) out.children.push(c);
    }
    for (const p of Object.values(S.people || {})) {
      if (!p || !p.alive || !isParentRole(p)) continue;
      out.parents.push(p);
    }
    return out;
  }
  /* Spouse: the other parent in this household, alive, of the opposite role. */
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.alive || p.id === deceasedId) continue;
    if (!isParentRole(p) || !isParentRole(d)) continue;
    if (p.role === d.role) continue;
    out.spouse = p;
    break;
  }
  /* Children: the player and the player's siblings are this household's
     children; the save records them on relations, not on the parent. */
  const childIds = new Set([...(S.relations?.childIds || []), ...(S.relations?.siblingIds || [])]);
  if (S.player && S.player.alive !== false) childIds.add('player');
  for (const id of childIds) {
    if (id === deceasedId) continue;
    const c = S.people?.[id];
    if (!c || !c.alive) continue;
    out.children.push(c);
  }
  /* The deceased's own parents, where the save holds them as a third party. */
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.alive || p.id === deceasedId) continue;
    if (p.role === 'paternalGrandfather' || p.role === 'grandfather' || p.role === 'grandmother') out.parents.push(p);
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
    return { total: parts.reduce((n, p) => n + p.amount, 0), parts, country: d.residenceCountry || S.country };
  }
  const savings = Math.round(Number(d.career?.savingsLocal) || 0);
  if (savings > 0) parts.push({ label: 'savings', amount: savings });
  const home = Number(d.assets?.home?.price) || 0;
  if (home > 0) parts.push({ label: `the home in ${d.assets.home.tier ? d.assets.home.tier + ' ' : ''}${String(d.assets.home.kind || 'home').replace(/_/g, ' ')}`, amount: Math.round(home) });
  const car = Number(d.assets?.car?.price) || 0;
  if (car > 0) parts.push({ label: `the ${d.assets.car.name || 'car'}`, amount: Math.round(car) });
  return { total: parts.reduce((n, p) => n + p.amount, 0), parts, country: d.residenceCountry || S.country };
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
  for (const c of S.marriage?.couples || []) {
    if (!c || c.stage !== 'married') continue;
    const owed = Math.max(0, Math.round((Number(c.money?.mahrDeferred) || 0) - (Number(c.money?.mahrDeferredPaid) || 0)));
    if (owed > 0) return { owed, wifeId: (c.partners || []).find(pid => pid !== 'player') || null, coupleId: c.id };
  }
  return { owed: 0, wifeId: null, coupleId: null };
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
  const faraid = ['egy', 'sau', 'uae', 'tur', 'mys'].includes(country) && religion === 'muslim';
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

  if (h.spouse) {
    /* A surviving WIFE takes 1/8 where there are children and 1/4 where there
       are none; a surviving HUSBAND takes 1/4 with children and 1/2 without. */
    /* Keyed on the SURVIVING spouse's sex, not on the deceased's role: a wife
       takes 1/8 with children (1/4 without), a husband 1/4 (1/2 without). */
    const den = h.spouse.gender === 'f' ? (hasChildren ? 8 : 4) : (hasChildren ? 4 : 2);
    push(h.spouse, (h.spouse.gender === 'f' ? 'wife' : 'husband'), 1 / den);
  }
  if (hasChildren) {
    for (const p of h.parents.slice(0, 2)) push(p, p.role === 'mother' ? 'mother' : 'father', 1 / 6);
  }
  const sons = h.children.filter(c => (c.gender || 'm') !== 'f');
  const daughters = h.children.filter(c => (c.gender || 'm') === 'f');
  const units = sons.length * 2 + daughters.length;
  if (units <= 0) {
    /* No children: where a parent of the deceased is alive the residue is
       theirs, the mother taking 1/3 and the father the rest. Where nobody is
       recorded, the card says so rather than inventing a split. */
    if (!hasChildren && h.parents.length) {
      const mother = h.parents.find(p => p.role === 'mother');
      const father = h.parents.find(p => p.role !== 'mother');
      const residue = Math.max(0, 1 - fixed);
      if (mother && father) { push(mother, 'mother', residue / 3); push(father, 'father', residue * 2 / 3); }
      else if (mother) push(mother, 'mother', residue);
      else if (father) push(father, 'father', residue);
    } else {
      const reason = hasChildren
        ? 'The save records no living children to take the residue.'
        : 'No children and no living parent are recorded in this save, so the residue cannot be divided by the law here.';
      return { ok: false, reason, estate, pool, charityPct, charity, distributable, lines, primaryHeirName: null };
    }
  } else {
    const residue = Math.max(0, 1 - fixed);
    for (const c of sons) push(c, 'son', residue * 2 / units);
    for (const c of daughters) push(c, 'daughter', residue / units);
  }
  return finish();
}

/* THE SENTENCE UNDER THE FARA'ID SPLIT, FROM THE SPLIT. It reads the lines the
   settlement produced, so it names only the shares this estate used: a spouse's
   fraction as the settlement set it, parents only where they took a share, the
   rest only among the heirs who took it. */
export function faraidSentence(st) {
  if (!st || !st.ok || st.law !== 'faraid') return '';
  const lines = st.lines || [];
  const by = r => lines.filter(l => l.relation === r);
  const frac = l => `1/${Math.round(1 / l.fraction)}`;
  const parts = [];
  const spouse = lines.find(l => l.relation === 'wife' || l.relation === 'husband');
  if (spouse) parts.push(`${frac(spouse)} to the surviving ${spouse.relation}`);
  const sons = by('son'), daughters = by('daughter'), mothers = by('mother'), fathers = by('father');
  const kids = sons.length + daughters.length;
  if (kids) {
    if (mothers.length && fathers.length) parts.push('1/6 to each surviving parent');
    else if (mothers.length) parts.push('1/6 to the surviving mother');
    else if (fathers.length) parts.push('1/6 to the surviving father');
    parts.push(sons.length && daughters.length ? 'the rest to the children at 2:1, a son taking twice a daughter'
      : kids === 1 ? `the rest to the ${sons.length ? 'son' : 'daughter'}`
      : `the rest to the ${sons.length ? 'sons' : 'daughters'} equally`);
  } else {
    const rest = spouse ? 'the rest' : 'all';
    if (mothers.length && fathers.length) parts.push(`${rest} to the parents, a third to the mother and two thirds to the father`);
    else if (mothers.length) parts.push(`${rest} to the mother`);
    else if (fathers.length) parts.push(`${rest} to the father`);
  }
  let text = `The shares are Sharia Al-Fara'id: ${parts.join(', ')}`;
  if (st.charityPct > 0) text += `, after ${st.charityPct}% to charity taken first`;
  return text + '.';
}
