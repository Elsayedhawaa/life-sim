/* ==========================================================================
   v3 slice S1 — ONE ROSTER FOR THE LIVING WORLD (worldRoster.js)

   Until now the world was strings: employers were company names on a job
   record (persistent since v2.47 as S.companies), a school was an id on the
   education record, a bank was a name on the money record, a landlord was
   the bare number housing.landlordStrictness. This module is the single
   roster every one of them lives in: S.world.entities, one entity per
   person, company, school, bank and landlord, each with links to the
   player (father, boss, teacher's school, banker, landlord, friend).

   DESIGN CALLS (disclosed, not real-world data):
   - The roster is an INDEX, not a second source of truth. People stay
     canonical in S.people, companies in S.companies, schools/banks in the
     data tables; a roster entity carries refId pointing at its record.
     Only entities that had no record anywhere (today: the landlord) are
     "standalone" — the roster itself is their home.
   - Links are rebuilt from live state on every sync, but a link that
     survives keeps its original `since`, and an entity is never deleted
     while it has history — a dead father stays in the world.
   - The landlord gets a culturally plausible generated name (names.js,
     seeded deterministically by the home id so it never changes mid-save).
     He becomes a full character who acts in slice S4; here he only exists.
   ========================================================================== */
import { pickFirstName, pickFamilyName } from '../data/names.js';
import { driftGapMonths, BEST_FRIEND_AFFECTION } from './socialEnergy.js';
import { inflationRate } from '../data/economy.js';
import { recordJournal } from '../core/schema.js';
import { ensureTeacherRecord, teacherIdFor } from './schoolReview.js';

const WORLD_VERSION = 1;

/* Small deterministic hash -> [0,1), so generated landlord names are stable
   per home without touching the game's rng stream. */
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

function putEntity(world, id, patch) {
  const existing = world.entities[id];
  world.entities[id] = existing ? { ...existing, ...patch, links: patch.links ?? existing.links } : { id, links: [], ...patch };
  return world.entities[id];
}

function setLink(entity, as, since) {
  const found = entity.links.find(l => l.to === 'player' && l.as === as);
  if (found) return;
  entity.links = entity.links.filter(l => !(l.to === 'player' && l.as === as)) ;
  entity.links.push({ to: 'player', as, since });
}

/* Rebuild the index from live state. Idempotent: safe to call on every load
   and every tick; preserves entity history and link `since` values. */
export function syncWorld(S) {
  const world = S.world;
  if (!world || world.version !== WORLD_VERSION) return world;

  // 1. People (canonical records live in S.people)
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.id) continue;
    const e = putEntity(world, `person:${p.id}`, {
      kind: 'person', refId: p.id,
      name: p.fullName || `${p.firstName || ''} ${p.familyName || ''}`.trim() || 'Unknown',
      country: p.residenceCountry || S.country,
      bornYear: p.birthYear ?? null,
      alive: p.alive !== false,
    });
    if (p.id !== 'player') {
      /* A person's role toward the player can change (partner -> spouse ->
         ex). Keep the surviving link's `since`, drop the stale one. */
      const role = p.role || 'acquaintance';
      const prev = e.links.find(l => l.to === 'player');
      e.links = e.links.filter(l => l.to !== 'player');
      setLink(e, role, prev && prev.as === role ? prev.since : null);
    }
  }

  // 2. The employer company (canonical record in S.companies, v2.47)
  const companyId = S.career?.job?.companyId;
  if (companyId) {
    const rec = S.companies?.byCountry?.[S.country]?.find?.(c => c.id === companyId)
      || Object.values(S.companies?.byCountry || {}).flat().find(c => c.id === companyId);
    const e = putEntity(world, `company:${companyId}`, {
      kind: 'company', refId: companyId,
      name: rec?.name || S.career.job.company || 'Employer',
      country: S.country,
      foundedYear: rec?.founded ?? null,
      alive: rec ? rec.status !== 'folded' : true,
    });
    setLink(e, 'employer', S.career.job.hiredYear ?? null);
  }

  // 3. The school (canonical row in the SCHOOLS data table)
  if (S.education?.schoolId) {
    const e = putEntity(world, `school:${S.education.schoolId}`, {
      kind: 'school', refId: S.education.schoolId,
      name: S.education.schoolName || 'School',
      country: S.country,
      alive: true,
    });
    setLink(e, 'school', null);
  }

  // 3b. The teacher: the canonical record is S.education.teacher (schoolReview.js),
  // one named person per school and stage, who signs the yearly review. The roster
  // mirrors that record for the cast card; it never generates a second name. A
  // legacy roster entity is adopted into the record by ensureTeacherRecord, so
  // the person already in the player's world is the person who reviews him.
  if (S.education?.schoolId && (S.player?.age ?? 99) < 18) {
    const teacher = ensureTeacherRecord(S);
    if (teacher) {
      const tid = teacherIdFor(teacher.schoolId, teacher.stage);
      const mirror = {
        kind: 'person', standalone: true,
        name: teacher.name,
        gender: teacher.gender,
        country: S.country,
        bornYear: teacher.bornYear,
        alive: true,
        generated: true,
        temperament: teacher.temperament,
        traits: teacher.traits,
      };
      /* In place when the entity already exists: the roster entity is the same
         person across syncs, not a fresh object wearing his name. */
      if (world.entities[tid]) Object.assign(world.entities[tid], mirror);
      else putEntity(world, tid, mirror);
      setLink(world.entities[tid], 'teacher', null);
    }
  }

  // 4. The bank (canonical row in the BANKS data table)
  if (S.money?.bankId || S.money?.bankName) {
    const key = S.money.bankId || S.money.bankName;
    const childAccount = (S.player?.age ?? 99) < 18 || S.money.bankChildAccount === true;
    const e = putEntity(world, `bank:${key}`, {
      kind: 'bank', refId: key,
      name: S.money.bankName || 'Bank',
      country: S.country,
      /* v711: a minor's bank row is his parents' account, and the row says whose it is. */
      holderLabel: childAccount ? 'Held in a parent\'s name' : null,
      alive: true,
    });
    setLink(e, 'bank', null);
  }

  // 5. The landlord: a standalone person, generated once per rented home.
  if (S.housing?.mode === 'rent' && (S.housing.monthlyRent || 0) > 0) {
    const homeKey = S.housing.currentHomeId || S.housing.currentHomeName || 'home';
    /* v3 S4b — the landlord slot follows S.housing.landlordEntityId, so when
       one landlord dies and the heir inherits (homeLandlord.js), the roster
       link moves to the heir. The first landlord still gets the home-key id. */
    let id = S.housing.landlordEntityId || `person:landlord:${homeKey}`;
    /* Weak18-C: a landlord from the country just left does not let the new
       home. A fresh landlord for this home/country takes the slot; the old
       entity keeps its history and loses the link below. */
    if (world.entities[id]?.country && world.entities[id].country !== S.country) {
      id = `person:landlord:${S.country}:${homeKey}`;
      S.housing.landlordEntityId = id;
    }
    if (!world.entities[id]) {
      const gender = hash01(id + ':g') < 0.45 ? 'f' : 'm';
      const rng = salt => () => hash01(id + ':' + salt);
      const first = pickFirstName(S.country, gender, rng('f'));
      let family = pickFamilyName(S.country, rng('l'));
      if (family === first) family = pickFamilyName(S.country, rng('l2'), [first]);
      putEntity(world, id, {
        kind: 'person', standalone: true,
        name: `${first} ${family}`,
        gender,
        country: S.country,
        bornYear: S.year - 45 - Math.floor(hash01(id + ':a') * 30),
        alive: true,
        generated: true, /* name is generated for play, not a real person */
      });
    }
    setLink(world.entities[id], 'landlord', null);
  }

  // 6. The neighbours: one household next door per home, generated once
  // (disclosed), with a small livelihood the year's prices can hurt. They
  // never take or give money in S4 — they make the street alive.
  if ((S.housing?.currentHomeId || S.housing?.currentHomeName) && (S.player?.age ?? 0) >= 6) {
    const homeKey = S.housing.currentHomeId || S.housing.currentHomeName || 'home';
    const id = `person:neighbour:${homeKey}`;
    if (!world.entities[id]) {
      const TRADES = ['baker', 'tailor', 'teacher', 'mechanic', 'nurse', 'shopkeeper'];
      const gender = hash01(id + ':g') < 0.5 ? 'f' : 'm';
      const rng = salt => () => hash01(id + ':' + salt);
      putEntity(world, id, {
        kind: 'person', standalone: true, generated: true,
        name: (() => { const f = pickFirstName(S.country, gender, rng('f')); let l = pickFamilyName(S.country, rng('l')); if (l === f) l = pickFamilyName(S.country, rng('l2'), [f]); return `${f} ${l}`; })(),
        gender, country: S.country,
        bornYear: S.year - 30 - Math.floor(hash01(id + ':a') * 30),
        alive: true,
        trade: TRADES[Math.floor(hash01(id + ':t') * TRADES.length)],
        livelihood: 'doing fine',
      });
    }
    setLink(world.entities[id], 'neighbour', null);
  }

  /* Prune institutional links that no longer hold (job changed, school
     left, bank switched, moved out). The ENTITY stays in the world with its
     history; only the stale link to the player is dropped. */
  const keepEmployer = S.career?.job?.companyId ? `company:${S.career.job.companyId}` : null;
  const keepSchool = S.education?.schoolId ? `school:${S.education.schoolId}` : null;
  const keepBank = (S.money?.bankId || S.money?.bankName) ? `bank:${S.money.bankId || S.money.bankName}` : null;
  const renting = S.housing?.mode === 'rent' && (S.housing?.monthlyRent || 0) > 0;
  for (const e of Object.values(world.entities)) {
    e.links = e.links.filter(l => {
      if (l.to !== 'player') return true;
      if (l.as === 'employer') return e.id === keepEmployer;
      if (l.as === 'school') return e.id === keepSchool;
      if (l.as === 'bank') return e.id === keepBank;
      if (l.as === 'landlord') return renting && e.id === (S.housing.landlordEntityId || `person:landlord:${S.housing.currentHomeId || S.housing.currentHomeName || 'home'}`);
      if (l.as === 'neighbour') {
        const cur = (S.housing?.currentHomeId || S.housing?.currentHomeName) ? `person:neighbour:${S.housing.currentHomeId || S.housing.currentHomeName}` : null;
        return e.id === cur;
      }
      if (l.as === 'teacher') {
        const cur = (S.education?.schoolId && (S.player?.age ?? 99) < 18) ? `person:teacher:${S.education.schoolId}:${S.education.stage || 'primary'}` : null;
        return e.id === cur;
      }
      return true;
    });
  }

  return world;
}

export function ensureWorld(S) {
  if (!S.world || S.world.version !== WORLD_VERSION) {
    S.world = { version: WORLD_VERSION, entities: {} };
  }
  return syncWorld(S);
}

/* Lookups used by the story screen (S2) and cast cards (S3). */
export function entitiesLinkedToPlayer(S, as = null) {
  const world = ensureWorld(S);
  return Object.values(world.entities).filter(e =>
    e.links.some(l => l.to === 'player' && (!as || l.as === as)));
}
export function entityFor(S, id) {
  const world = ensureWorld(S);
  return world.entities[id] || null;
}

/* Monthly world tick — S1 skeleton: the roster stays in sync and standalone
   people age with the calendar. Entities acting on their own (the landlord
   selling, the friend drifting) is slice S4 and lands behind proof. */
export function tickWorld(S) {
  syncWorld(S);
  const world = S.world;
  for (const e of Object.values(world.entities)) {
    if (e.kind === 'person' && e.alive && e.bornYear != null) {
      e.age = Math.max(0, S.year - e.bornYear);
    }
  }
  /* v3 S4e — the neighbour's livelihood turns once a year with the
     country's prices (design call, disclosed): above 15% inflation a small
     trade starts to struggle with a 25% yearly chance; below 8% a
     struggling trade recovers with a 15% chance; a closed trade stays
     closed. Every turn writes one journal line naming the neighbour and
     the reason — that line is what the story strip shows. */
  const linkedNeighbour = Object.values(world.entities).find(e => e.standalone && e.trade && e.links.some(l => l.as === 'neighbour'));
  if (linkedNeighbour && linkedNeighbour.alive !== false && linkedNeighbour._livelihoodYear !== S.year) {
    linkedNeighbour._livelihoodYear = S.year;
    const cpi = Math.max(0, inflationRate(S.country, S.year));
    const roll = hash01(linkedNeighbour.id + ':' + S.year);
    if (linkedNeighbour.livelihood === 'doing fine' && cpi > 15 && roll < 0.25) {
      linkedNeighbour.livelihood = 'struggling';
      recordJournal(S, `Your neighbour ${linkedNeighbour.name}, the ${linkedNeighbour.trade}, is struggling, prices are up about ${cpi.toFixed(0)}% this year and the ${linkedNeighbour.trade === 'baker' ? 'bakery' : linkedNeighbour.trade + "'s trade"} feels it first.`, 'world');
    } else if (linkedNeighbour.livelihood === 'struggling' && cpi < 8 && roll < 0.15) {
      linkedNeighbour.livelihood = 'doing fine';
      recordJournal(S, `Your neighbour ${linkedNeighbour.name}'s ${linkedNeighbour.trade === 'baker' ? 'bakery' : 'trade'} is back on its feet as prices settle.`, 'world');
    } else if (linkedNeighbour.livelihood === 'struggling' && cpi > 20 && roll > 0.9) {
      linkedNeighbour.livelihood = 'closed';
      recordJournal(S, `Your neighbour ${linkedNeighbour.name} had to close the ${linkedNeighbour.trade === 'baker' ? 'bakery' : 'shop'}, prices never came down in time.`, 'world');
    }
  }
  return world;
}

/* ==========================================================================
   v3 slice S3 — YOUR WORLD (cast cards)

   The entities linked to the player, as the cast of the main screen. Every
   card is a roster entity with one honest line of state — nothing invented:
   people show their age and whether they are alive, the employer shows its
   health, the school its teaching growth, the bank the rate it pays, the
   landlord the rent they collect. Deeper state (the landlord's plans, the
   friend's drift) is slice S4.
   ========================================================================== */
export function castMembers(S) {
  const world = ensureWorld(S);
  const cast = [];
  const push = (id, icon, role, state, tab) => {
    const e = world.entities[id];
    if (e && cast.length < 8) cast.push({ id, icon, name: e.name, role, state, tab, alive: e.alive !== false });
  };

  // Family first — the people the player comes home to.
  const rel = S.relations || {};
  const famSlots = [rel.fatherId, rel.motherId, ...(rel.spouseIds || []), rel.partnerId, ...(rel.childIds || [])].filter(Boolean);
  for (const pid of famSlots) {
    const p = S.people?.[pid];
    if (!p) continue;
    const age = p.alive !== false ? Math.max(0, S.year - (p.birthYear ?? S.year)) : null;
    push(`person:${pid}`, 'people',
      (p.relationLabel || p.role || 'Family').toLowerCase().replace(/^./, c => c.toUpperCase()),
      p.alive === false ? `Died ${p.deathYear ?? ''}`.trim() : `${age}${p.residenceCountry && p.residenceCountry !== S.country ? ` · in ${p.residenceCountry.toUpperCase()}` : ''}`,
      'people');
  }

  /* v3 S4d — friends join the cast. The drift mechanics already live in
     socialEnergy.js (warmth, the reach-out-or-let-go notice scene); the
     card only reports their state honestly: a close friend, or how long
     the silence has been. */
  const friends = (S.relations?.friendIds || [])
    .map(id => S.people?.[id])
    .filter(p => p && p.alive !== false)
    .sort((a, b) => (b.rel?.affection || 0) - (a.rel?.affection || 0))
    .slice(0, 2);
  for (const f of friends) {
    const aff = f.rel?.affection || 0;
    const gap = driftGapMonths(S, f);
    const state = aff >= BEST_FRIEND_AFFECTION ? 'A close friend'
      : gap >= 24 ? `Not spoken in ${Math.floor(gap / 12)} years`
      : gap >= 12 ? 'Not spoken in a year'
      : null;
    push(`person:${f.id}`, 'people', 'Your friend', state, 'people');
  }

  // Then the institutions of daily life.
  if (S.career?.job?.companyId) {
    const e = world.entities[`company:${S.career.job.companyId}`];
    const rec = S.companies?.byCountry?.[S.country]?.find?.(c => c.id === S.career.job.companyId);
    if (e) push(e.id, 'work', 'Your employer',
      rec ? (rec.name || 'Your workplace') : 'Your workplace', 'work');
  }
  /* v3 S4c — the boss is a person, not a title. They already act (review
     and warning scenes name them); here they join the cast. A dead boss
     leaves the card — the employer card still carries the firm. */
  const bossId = S.career?.job?.bossId || S.relations?.bossId;
  if (S.career?.employed && bossId && S.people?.[bossId]?.alive !== false) {
    const rec = S.companies?.byCountry?.[S.country]?.find?.(c => c.id === S.career.job.companyId);
    push(`person:${bossId}`, 'work', 'Your boss',
      rec ? (rec.name || 'the firm') : null, 'work');
  }
  if (S.education?.schoolId && (S.player?.age ?? 99) < 18) {
    push(`school:${S.education.schoolId}`, 'graduation', 'Your school', null, 'education');
    const t = world.entities[`person:teacher:${S.education.schoolId}:${S.education?.stage || 'primary'}`];
    if (t) push(t.id, 'graduation', 'Your teacher', t.temperament ? `${Math.max(0, S.year - (t.bornYear ?? S.year))} · ${t.temperament}` : null, 'education');
  }
  if (S.money?.bankId || S.money?.bankName) {
    /* v711: a minor's row is his parents' account, and the row says whose it is. */
    const childBank = (S.player?.age ?? 99) < 18;
    push(`bank:${S.money.bankId || S.money.bankName}`, 'finance', 'Your bank', childBank ? 'Held in a parent\'s name' : null, 'finance');
  }
  if (S.housing?.mode === 'rent' && (S.housing.monthlyRent || 0) > 0) {
    const homeKey = S.housing.currentHomeId || S.housing.currentHomeName || 'home';
    push(S.housing.landlordEntityId || `person:landlord:${homeKey}`, 'realestate', 'Your landlord', null, 'realestate');
  }
  if ((S.housing?.currentHomeId || S.housing?.currentHomeName) && (S.player?.age ?? 0) >= 6) {
    const homeKey = S.housing.currentHomeId || S.housing.currentHomeName || 'home';
    const n = world.entities[`person:neighbour:${homeKey}`];
    if (n) push(n.id, 'realestate', 'Your neighbour',
      [n.trade ? `the ${n.trade}` : null, n.livelihood && n.livelihood !== 'doing fine' ? n.livelihood : null].filter(Boolean).join(' · ') || null,
      'realestate');
  }
  return cast;
}
