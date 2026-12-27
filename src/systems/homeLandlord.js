/* ==========================================================================
   v3 slice S4b — THE HOME LANDLORD'S LIFE (homeLandlord.js)

   The person you rent from is a roster person (S4), and now they live:
   they review the rent once a year inside the country's rent regime, they
   age (S1), and when they die the building passes to a named heir who sets
   their own terms. The player always hears it in a scene that names both
   people, and a rent change writes a journal line with its reason until the
   same landlord on the same home has said it three times (see below).

   DESIGN CALLS (disclosed, not real-world law):
   - Rent review: once a year at most, 40% of years, by at most this year's
     CPI capped at 8% — except Egypt, capped at 2%, standing in for the
     old-law rent freeze that held most Egyptian rents for decades. The
     journal line names the landlord, the year and the inflation reason, and
     is said for the first three raises by one landlord on one home; after
     that the same sentence would only repeat, so later raises are carried
     by the yearly rent-review record, which prints the rent figure every
     January. The raise itself still happens.
   - Mortality: from 65, a small monthly chance that grows with age. When
     the landlord dies, one heir (a child) inherits; the heir's first act is
     the +10% reset heirs are known for, presented as a real choice: accept,
     ask to keep the old rent (heir may agree), or give notice and move
     within six months (a deadline the journal reminds about once — the
     actual move stays in the player's hands on the Home tab).
   - The heir is generated (disclosed); the bond is to the building, so the
     heir keeps the same home key.
   ========================================================================== */
import { recordJournal, recordJournalCapped, seedJournalCapFromJournal, queueScene } from '../core/schema.js';
import { rand } from '../core/rng.js';
import { inflationRate } from '../data/economy.js';
import { pickFirstName, pickFamilyName } from '../data/names.js';
import { formatMoney } from '../data/countries.js';
import { ensureWorld } from './worldRoster.js';

const SCENE_BASE = 'home_landlord_heir_';

export function homeLandlordId(S) {
  if (S.housing?.landlordEntityId) return S.housing.landlordEntityId;
  const homeKey = S.housing?.currentHomeId || S.housing?.currentHomeName || 'home';
  return `person:landlord:${homeKey}`;
}

function homeKey(S) {
  return S.housing?.currentHomeId || S.housing?.currentHomeName || 'home';
}

export function tickHomeLandlord(S) {
  if (S.housing?.mode !== 'rent' || !(S.housing.monthlyRent > 0)) return;
  const world = ensureWorld(S);
  const e = world.entities[homeLandlordId(S)];
  if (!e || e.alive === false) return;
  /* Weak18-C: the landlord belongs to the home and country they let.
     Leaving the country ends that lease; the old landlord must not review
     the new country's rent, die into an heir scene for a flat abroad, or
     chase a moving-out deadline from the old home. The entity stays in
     the world with its history; only its power over this rent ends. */
  if (e.country && e.country !== S.country) return;
  if (S.housing.rentCountry && S.housing.rentCountry !== S.country) return;

  /* 1. The yearly rent review: at most one rise a year, inside the
     country's rent regime, always named and explained. */
  if (S.lastHomeRentReviewYear !== S.year) {
    S.lastHomeRentReviewYear = S.year;
    if (rand(S) < 0.4) {
      const cpi = Math.max(0, inflationRate(S.country, S.year));
      const cap = S.country === 'egy' ? 2 : 8;
      const pct = Math.min(cap, cpi);
      if (pct >= 0.5) {
        const old = S.housing.monthlyRent;
        const next = Math.max(old + 1, Math.round(old * (1 + pct / 100)));
        S.housing.monthlyRent = next;
        const homeName = S.housing.currentHomeName || 'your home';
        const capKey = `landlord_rent_raise:${e.name}:${homeName}`;
        seedJournalCapFromJournal(S, capKey, `Your landlord ${e.name} raised the rent on ${homeName} from `);
        recordJournalCapped(S, capKey, [`Your landlord ${e.name} raised the rent on ${homeName} from ${formatMoney(old, S.country)} to ${formatMoney(next, S.country)} a month; prices rose about ${pct.toFixed(0)}% in ${S.year}.`], 'money', 3);
      }
    }
  }

  /* 2. Mortality, then the heir. */
  const age = S.year - (e.bornYear ?? S.year - 60);
  if (age >= 65 && rand(S) < (age - 64) * 0.004) {
    e.alive = false;
    e.deathYear = S.year;
    const gender = rand(S) < 0.5 ? 'f' : 'm';
    const first = pickFirstName(S.country, gender, () => rand(S));
    const family = (e.name || '').split(' ').slice(1).join(' ') || pickFamilyName(S.country, () => rand(S));
    const heirId = `person:landlord-heir:${homeKey(S)}:${S.year}`;
    world.entities[heirId] = {
      id: heirId, kind: 'person', standalone: true, generated: true,
      name: `${first} ${family}`.trim(),
      gender, country: S.country,
      bornYear: Math.min(S.year - 20, (e.bornYear ?? S.year - 60) + 22 + Math.floor(rand(S) * 15)),
      alive: true,
      links: [{ to: 'player', as: 'landlord', since: S.year }],
    };
    S.housing.landlordEntityId = heirId;
    queueScene(S, buildHeirScene(S, e, world.entities[heirId]), true);
  }

  /* 3. The moving-out deadline the player accepted: remind once, in plain
     words, the month after it passes. The move itself stays theirs. */
  if (S.housing.movingOutByMonth && !S.housing.movingOutReminded) {
    const nowM = S.year * 12 + (S.month || 1);
    if (nowM > S.housing.movingOutByMonth) {
      S.housing.movingOutReminded = true;
      recordJournal(S, `The six months you agreed with ${world.entities[homeLandlordId(S)]?.name || 'your landlord'} have passed and you are still in ${S.housing.currentHomeName || 'the flat'}. The Home tab has other places; expect the rent question to come up again.`, 'money');
    }
  }
}

function buildHeirScene(S, dead, heir) {
  const rent = S.housing.monthlyRent || 0;
  const newRent = Math.max(rent + 1, Math.round(rent * 1.1));
  const relation = heir.gender === 'f' ? 'daughter' : 'son';
  return {
    key: `home_landlord_heir_${dead.id}_${S.year}`,
    baseId: `${SCENE_BASE}${dead.id}`,
    maxPerLife: 99,
    category: 'money',
    title: `Your landlord ${dead.name} has died`,
    text: `${dead.name}, who owned ${S.housing.currentHomeName || 'your building'}, died this year at ${S.year - (dead.bornYear ?? S.year - 70)}. The building passes to ${heir.name}, ${dead.name.split(' ')[0]}'s ${relation}, and ${heir.gender === 'f' ? 'she' : 'he'} has written to say the rent becomes ${formatMoney(newRent, S.country)} a month from next month (it was ${formatMoney(rent, S.country)}).`,
    choices: [
      {
        label: `Accept the new rent, ${formatMoney(newRent, S.country)} a month`,
        effect: st => {
          st.housing.monthlyRent = newRent;
          recordJournal(st, `You accepted ${heir.name}'s new rent: ${formatMoney(newRent, st.country)} a month for ${st.housing.currentHomeName || 'your home'}.`, 'money');
        },
      },
      {
        label: `Ask ${heir.name} to keep the old rent`,
        effect: st => {
          if (rand(st) < 0.5) {
            recordJournal(st, `${heir.name} listened. The rent stays ${formatMoney(rent, st.country)} for now, "my ${dead.gender === 'f' ? 'mother' : 'father'} spoke well of you."`, 'relationship');
          } else {
            st.housing.monthlyRent = newRent;
            recordJournal(st, `${heir.name} was polite but firm: the rent becomes ${formatMoney(newRent, st.country)} a month.`, 'money');
          }
        },
      },
      {
        label: 'Give notice, you will move within six months',
        effect: st => {
          st.housing.movingOutByMonth = st.year * 12 + (st.month || 1) + 6;
          st.housing.movingOutReminded = false;
          recordJournal(st, `You gave ${heir.name} six months' notice on ${st.housing.currentHomeName || 'your home'}. The Home tab has other places when you are ready.`, 'money');
        },
      },
    ],
  };
}

/* Save/load: scenes carry functions, so the queue keeps only the shape and
   the scene is rebuilt from live state on load (same pattern as the drift
   notice). */
export function restoreHomeLandlordScene(S, saved) {
  if (!saved?.baseId?.startsWith(SCENE_BASE)) return null;
  const world = ensureWorld(S);
  const dead = world.entities[saved.baseId.slice(SCENE_BASE.length)] || null;
  const heir = world.entities[homeLandlordId(S)];
  if (!dead || !heir || heir.alive === false) return null;
  if (S.housing?.mode !== 'rent' || (heir.country && heir.country !== S.country)) return null;
  return { ...saved, ...buildHeirScene(S, dead, heir) };
}
