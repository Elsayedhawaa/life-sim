/* One writer for where the household lives when the player moves.
   Every move path (country relocation, a job in another city, moving
   into a home in another city, family reunification) reads the same
   record and applies the same rules, so a spouse, partner or child can
   never be left pointing at the old city while the journal says the
   household moved, and nobody is teleported out of a separate home.

   Who moves is read from the save, never guessed:
   - a spouse moves unless the record says they separated / moved out;
   - a partner moves only when the record says they live with you
     (live-in label, cohabitation union, or householdWith 'player');
     a dating or engaged partner with their own home stays;
   - a minor child moves when they live with you, or with a spouse or
     partner who is moving; a child whose custody / household record
     puts them with the other parent stays with that parent;
   - an adult child moves only when the record says they still live at
     home (householdWith 'player' or leftHome false). An older save
     that records neither is not guessed at: they stay, with the reason
     written on their record;
   - ex-spouses and widowed spouses never move, even if an old save
     still lists them among the spouses.
   A household member already living in another country stays there:
   joining you is the explicit family-reunification action, not a side
   effect of your move. On a move inside one country, only the people
   recorded in your old city follow; a spouse or child recorded in a
   different city already has a separate home there. On a country move
   the household agreement (moveHousehold) covers household members
   anywhere in the country you are leaving.
   When moveHousehold is false (study abroad, a solo work visa) nobody
   moves, and each person who would have moved gets the stay-behind
   reason on their record instead of silence. */

function coupleFor(S, personId) {
  const couples = S.marriage && Array.isArray(S.marriage.couples) ? S.marriage.couples : [];
  return couples.find(c => c && Array.isArray(c.partners) && c.partners.includes(personId) &&
    ['dating', 'engaged', 'married'].includes(c.stage)) || null;
}

function partnerLivesWithPlayer(S, partner) {
  if (!partner) return false;
  if (partner.householdWith === 'player') return true;
  if (partner.householdWith && partner.householdWith !== 'player') return false;
  if (partner.relationLabel === 'Live-In Partner') return true;
  const couple = coupleFor(S, partner.id);
  return !!(couple && couple.unionType === 'cohabitation');
}

function separated(person) {
  return person.householdWith === person.id ||
    person.relationshipProgress?.stage === 'separated';
}

/* Decide one person's move. Returns { move, reason } where reason is
   the plain stay-behind reason when move is false. movingIds holds the
   spouses/partner already decided to move, so a minor child living
   with them follows them. */
function decide(S, person, kind, ctx, movingIds) {
  const { fromCountry, fromCity, toCountry, moveHousehold } = ctx;
  const countryMove = fromCountry !== toCountry;
  if (!person.residenceCountry) {
    return { move: false, reason: 'home country not recorded, so the move did not move them' };
  }
  if (person.residenceCountry !== fromCountry) {
    return { move: false, reason: 'already lives in another country' };
  }
  if (kind === 'spouse' && separated(person)) {
    return { move: false, reason: 'separated and living apart' };
  }
  if (kind === 'partner' && !partnerLivesWithPlayer(S, person)) {
    return { move: false, reason: 'does not live with you' };
  }
  if (kind === 'child') {
    if (person.age >= 18) {
      const atHome = person.leftHome !== true &&
        (person.householdWith === 'player' || (!person.householdWith && person.leftHome === false));
      if (!atHome) {
        return { move: false, reason: person.leftHome === true || (person.householdWith && person.householdWith !== 'player')
          ? 'adult child with their own home'
          : 'adult child, home not recorded, so the move did not move them' };
      }
    } else if (person.householdWith && person.householdWith !== 'player' && !movingIds.has(person.householdWith)) {
      return { move: false, reason: 'lives with their other parent' };
    } else if (!person.householdWith && person.custody?.arrangement === 'spouse' &&
               !(person.custody.otherParentId && movingIds.has(person.custody.otherParentId))) {
      return { move: false, reason: 'lives with their other parent' };
    }
  }
  if (!countryMove && person.city && fromCity && person.city !== fromCity) {
    return { move: false, reason: 'already lives in a different city' };
  }
  if (!moveHousehold) {
    return { move: false, reason: 'household stayed behind on this move' };
  }
  return { move: true, reason: null };
}

export function moveHouseholdWithPlayer(S, opts) {
  const ctx = {
    fromCountry: opts.fromCountry,
    fromCity: opts.fromCity || null,
    toCountry: opts.toCountry,
    toCity: opts.toCity || null,
    moveHousehold: opts.moveHousehold !== false
  };
  const rel = S.relations || {};
  const exIds = new Set([...(rel.exSpouseIds || []), ...(rel.widowedSpouseIds || [])]);
  const candidates = [];
  const seen = new Set();
  const add = (id, kind) => {
    if (!id || seen.has(id) || exIds.has(id)) return;
    const person = S.people && S.people[id];
    if (!person || !person.alive) return;
    seen.add(id);
    candidates.push({ person, kind });
  };
  for (const id of rel.spouseIds || []) add(id, 'spouse');
  add(rel.partnerId, 'partner');
  for (const id of rel.childIds || []) add(id, 'child');

  /* Spouses and partner first: a minor child's decision can depend on
     whether the parent they live with is moving. */
  const moved = [];
  const stayed = [];
  const movingIds = new Set();
  const ordered = [...candidates.filter(c => c.kind !== 'child'), ...candidates.filter(c => c.kind === 'child')];
  for (const { person, kind } of ordered) {
    const decision = decide(S, person, kind, ctx, movingIds);
    person.lastHouseholdMove = {
      year: S.year, month: S.month,
      fromCountry: ctx.fromCountry, fromCity: ctx.fromCity,
      toCountry: ctx.toCountry, toCity: ctx.toCity,
      moved: decision.move, reason: decision.reason
    };
    if (decision.move) {
      person.residenceCountry = ctx.toCountry;
      if (ctx.toCity) person.city = ctx.toCity;
      if (kind === 'child' && person.age < 18 && person.schoolEnrollment &&
          person.schoolEnrollment.country && person.schoolEnrollment.country !== ctx.toCountry &&
          person.schoolEnrollment.status === 'prepaid') {
        /* The prepaid school year was at a school in the old country;
           the record ends it instead of claiming the child still
           attends there. No refund is invented. */
        person.schoolEnrollment = { ...person.schoolEnrollment, status: 'ended_move' };
      }
      movingIds.add(person.id);
      moved.push({ id: person.id, kind, person });
    } else {
      stayed.push({ id: person.id, kind, person, reason: decision.reason });
    }
    if (kind === 'spouse' || kind === 'partner') {
      const couple = coupleFor(S, person.id);
      if (couple && couple.geography) {
        couple.geography.a = { country: ctx.toCountry, city: ctx.toCity, residency: S.legal?.residency?.kind || null, visa: null };
        couple.geography.b = { country: person.residenceCountry || null, city: person.city || null, residency: null, visa: null };
        const plan = couple.geography.plan || (couple.geography.plan = {});
        if (decision.move) {
          plan.whoMoves = 'household';
          plan.liveCountry = ctx.toCountry;
          plan.liveCity = ctx.toCity;
          if (plan.status === 'planned') {
            plan.status = 'arrived';
            plan.arrivalYear = S.year;
            plan.arrivalMonth = S.month;
          }
          plan.reason = null;
        } else if (ctx.fromCountry !== ctx.toCountry) {
          plan.whoMoves = 'player_only';
          plan.liveCountry = person.residenceCountry || plan.liveCountry || null;
          plan.liveCity = person.city || plan.liveCity || null;
          plan.status = 'separated';
          plan.reason = decision.reason;
        }
      }
    }
  }
  return { moved, stayed };
}

/* A move inside the current country to a home or job in another city:
   the player's city and the co-resident household change together. */
export function movePlayerToCity(S, toCity) {
  if (!toCity || toCity === S.city) return { moved: [], stayed: [] };
  const fromCity = S.city;
  S.city = toCity;
  return moveHouseholdWithPlayer(S, {
    fromCountry: S.country, fromCity, toCountry: S.country, toCity, moveHousehold: true
  });
}
