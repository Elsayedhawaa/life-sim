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

/* The settlement the will screen, the death card and the hand-over all read.
   opts.pool overrides the money being divided (the hand-over divides what is
   left after the estate charge plan); opts.chargesApplied says that plan has
   already taken the charity share out, so it is not taken twice. */
export function estateSettlement(S, deceasedId, opts = {}) {
  const d = S.people?.[deceasedId] || (deceasedId === 'player' ? S.player : null);
  const h = heirsOf(S, deceasedId);
  const estate = estateValue(S, deceasedId);
  if (!d || !h) return { ok: false, reason: 'The save does not hold this person.', estate };
  const pool = Math.max(0, Math.round(opts.pool != null ? opts.pool : estate.total));
  const willPlan = d.willPlan || (deceasedId === 'player' ? S.willPlan : null) || null;
  const charityPct = opts.chargesApplied ? 0 : clampPct(willPlan?.charityPct);
  const charity = Math.round(pool * charityPct / 100);
  const distributable = pool - charity;
  const hasChildren = h.children.length > 0;
  const lines = [];
  let fixed = 0;
  const push = (person, relation, frac) => {
    fixed += frac;
    lines.push({ id: person.id, name: person.fullName || person.firstName, relation, fraction: frac, amount: Math.round(distributable * frac) });
  };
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
  /* The printed shares must add to the printed estate: rounding of each
     fraction leaves a pound or two, and it goes on the largest share rather
     than vanishing from a column a player can add up by hand. */
  const sum = lines.reduce((n, l) => n + l.amount, 0);
  const rounding = distributable - sum;
  if (rounding !== 0 && lines.length) {
    const biggest = lines.reduce((a, b) => (b.amount > a.amount ? b : a));
    biggest.amount += rounding;
  }
  const primary = willPlan?.primaryHeirId ? (S.people?.[willPlan.primaryHeirId] || null) : null;
  return {
    ok: true, estate, pool, charityPct, charity, distributable, lines,
    primaryHeirName: primary && primary.alive ? (primary.fullName || primary.firstName) : null,
    total: estate.total,
  };
}
