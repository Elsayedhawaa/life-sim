/* Illness and accidents for adult relatives under 58.

   Before this, a relative could only fall ill or die from 58 on, so a
   sibling, spouse or adult child never did. Here a death always has a cause
   that was recorded earlier (an illness with a start year, or an accident
   record), never a label invented at the moment of death.

   Scope, stated plainly: relatives are parents, siblings, spouses and
   children who are 18 to 57. A minor child gets no illness and no
   fatal accident from this file; the one thing a minor child does get
   is a non-fatal accident with a hospital bill the parent can pay,
   because that bill is the parent's and the age gate used to leave it
   with no card at all. Friends, partners, bosses and everyone
   58 and over get no NEW illness or accident from this file. An illness
   this file recorded keeps being ticked here after 58 (recovery or death
   by its own rates), alongside the older elderly branch in soulEngine,
   which adds its normal age and illness mortality. Death cause is always
   the recorded illness.

   The caller passes the death function (die), so this file never imports
   soulEngine.js and there is no import cycle.

   Rolls are deterministic hashes of (life seed, person, year, purpose), so
   they never consume the shared random stream and old saves and tests keep
   their sequences. All fields are optional on a person; nothing is
   back-filled for old saves. The rates are game-design numbers, not
   actuarial data. */
import { hashSeed, clamp } from '../core/rng.js';
import { recordJournal, queueScene, walletMove, privateHealthCoverActive } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { convertCurrency, priceFactor, liraDenominationFactor } from '../data/economy.js';
import { recordMemory } from './npcMemory.js';

export const NPC_HEALTH_MIN_AGE = 18;
export const NPC_HEALTH_MAX_AGE = 57;

/* Illness kinds: mort = chance of dying in a year while ill; recover =
   chance of full recovery in a year; minAge keeps old-age diseases out. */
export const YOUNG_ILLNESSES = [
  { kind: 'cancer', weight: 3, minAge: 18, mort: 0.10, recover: 0.12 },
  { kind: 'heart disease', weight: 1.5, minAge: 35, mort: 0.05, recover: 0 },
  { kind: 'a stroke', weight: 0.6, minAge: 40, mort: 0.08, recover: 0 },
  { kind: 'a serious infection', weight: 2, minAge: 18, mort: 0.04, recover: 0.8 },
  { kind: 'an autoimmune disease', weight: 1.5, minAge: 18, mort: 0.005, recover: 0 },
];

const ACCIDENT_YEARLY = 0.015;
const ACCIDENT_SEVERITY = [['minor', 0.70], ['moderate', 0.25], ['fatal', 0.05]];

function roll(S, person, year, purpose) {
  return (hashSeed(`${S.seed}|${person.id}|${year}|${purpose}`) % 100000) / 100000;
}

function onsetHazard(person) {
  const a = person.age;
  const base = a < 30 ? 0.0015 : a < 40 ? 0.003 : a < 50 ? 0.007 : 0.014;
  return base * ((person.vitals?.health ?? 70) < 50 ? 1.6 : 1);
}

function relatives(S) {
  const r = S.relations || {}, out = [], seen = new Set();
  const add = (id, role) => { const p = id && S.people?.[id]; if (p && p.alive && p.id !== 'player' && !seen.has(p.id)) { seen.add(p.id); out.push([p, role]); } };
  add(r.motherId, 'mother'); add(r.fatherId, 'father');
  (r.spouseIds || []).forEach((id) => add(id, 'spouse'));
  (r.siblingIds || []).forEach((id) => add(id, 'sibling'));
  (r.childIds || []).forEach((id) => add(id, 'child'));
  return out;
}

const ROLE_WORD = { mother: 'your mother', father: 'your father', spouse: 'your spouse', sibling: 'your sibling', child: 'your child' };
const who = (p, role) => `${ROLE_WORD[role]}, ${p.firstName}`;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* Weak12-B: a relative's accident bill is the relative's treatment,
   priced for the person paying it. It used to read the player's own
   treatment quote, so a minor player was offered an adult sibling's
   bill at 0 and a hospital worker's staff discount (own treatment
   only) quietly covered the whole family, while the card text said
   there was no cover. Family cover here is the modelled private
   policy / employer plan share; staff treatment never applies.
   The 2026 figure is the old one; earlier years era-scale it. */
export function relativeTreatmentBillLocal(S) {
  const share = privateHealthCoverActive(S) ? 0.25 /* weak15-B: waiting month pays nothing */
    : S.insurance?.employerHealth ? 0.55 : 1;
  const bill2026 = Math.round(convertCurrency(6000 * share, 'usa', S.country, 2026));
  return {
    bill: Math.max(1, Math.round(bill2026
      * priceFactor(S.country, S.year) * liraDenominationFactor(S.country, S.year))),
    covered: share < 1
  };
}
function payBillChoice(S, person, bill, text) {
  return {
    label: `Pay the treatment bill (${formatMoney(bill, S.country)})`,
    available: (st) => (Number(st.money?.cash) || 0) >= bill,
    lockReason: (st) => `Not enough cash for the bill. This needs ${formatMoney(bill, st.country)}; you have ${formatMoney(Math.max(0, Number(st.money?.cash) || 0), st.country)} in cash. Visiting and helping costs nothing.`,
    effect: (st) => { if ((Number(st.money?.cash) || 0) < bill) return; walletMove(st, -bill, `Treatment for ${person.firstName}`, 'family'); recordMemory(st, person, 'helped_money', `You paid ${formatMoney(bill, st.country)} for treatment after the accident.`, { affection: 10, trust: 8 }); recordJournal(st, text + ` You paid the bill.`, 'family'); }
  };
}


/* A card for a relative's diagnosis, serious injury or recovery. It is built
   from the record just written and only for that event, so it appears once
   and never again (an injury card stops at recovery, which is its own card).
   The saved record in S.majorEvents lets later scenes gate on it, and the
   `major` flag lets a saved card be restored after reload with its words. */
function healthCard(S, person, role, kind, title, text, facts) {
  S.majorEvents ??= [];
  S.majorEvents.push({ kind, year: S.year, month: S.month, turn: S.turn, personId: person.id, facts: { role, ...facts } });
  if (S.majorEvents.length > 120) S.majorEvents.splice(0, S.majorEvents.length - 120);
  const key = `major_${kind}_${S.year}_${S.month}_${person.id}`;
  const queued = queueScene(S, {
    key, baseId: key, category: 'milestone', title, text, urgent: true, major: true, majorKind: kind, maxPerLife: 99,
    choices: facts.choices || [{ label: 'Continue', effect: (st) => { recordJournal(st, text, 'family'); } }],
  }, true);
  /* A card that cannot be queued (an identical one is still unanswered) falls back to the journal. */
  if (!queued) recordJournal(S, text, 'family');
}

function pickIllness(S, person) {
  const pool = YOUNG_ILLNESSES.filter((k) => person.age >= k.minAge);
  const total = pool.reduce((n, k) => n + k.weight, 0);
  let r = roll(S, person, S.year, 'kind') * total;
  for (const k of pool) { if (r < k.weight) return k; r -= k.weight; }
  return pool[0];
}

export function tickNpcHealthLife(S, { die } = {}) {
  if (!S?.people || typeof die !== 'function') return [];
  const events = [];
  for (const [person, role] of relatives(S)) {
    if (!person.alive) continue;
    if (person.age < NPC_HEALTH_MIN_AGE) {
      /* Minor child: accident bill only. No illness onset, no death
         roll, and a fatal severity is read down to moderate. */
      if (role !== 'child') continue;
      person.vitals ??= { health: 70 };
      const y = S.year;
      if (person.healthTickYear === y) continue;
      person.healthTickYear = y;
      if (person.accident && person.accident.severity !== 'fatal' && !person.accident.recoveredYear && person.accident.year < y) {
        person.accident.recoveredYear = y;
        if (person.accident.severity === 'moderate') healthCard(S, person, role, 'relative_injury_recovered', `${person.firstName} Has Recovered`, `${cap(who(person, role))} has recovered from the accident.`, {});
      }
      if (roll(S, person, y, 'accident') < ACCIDENT_YEARLY) {
        const sevRoll = roll(S, person, y, 'severity');
        const sev = sevRoll < 0.70 ? 'minor' : 'moderate';
        person.accident = { year: y, severity: sev };
        person.vitals.health = clamp(person.vitals.health - (sev === 'moderate' ? 15 : 5));
        if (sev === 'minor') recordJournal(S, `${cap(who(person, role))} had a minor accident.`, 'family');
        else {
          const cause = person.age < 6 ? `fell at home in ${person.city || 'their city'} and broke a bone`
            : `was hurt at school in ${person.city || 'their city'}`;
          const { bill, covered } = relativeTreatmentBillLocal(S);
          person.accident = { ...person.accident, cause, bill };
          const text = `${cap(who(person, role))} was hurt in an accident. ${person.firstName} ${cause}. Treatment costs ${formatMoney(bill, S.country)}${covered ? ' after cover' : ', with no cover to soften it'}.`;
          healthCard(S, person, role, 'relative_injury', `${person.firstName} Was Hurt`, text, { severity: sev, cause, bill, choices: [
            payBillChoice(S, person, bill, text),
            { label: 'Visit and help in person', effect: (st) => { recordMemory(st, person, 'visited', `You visited and helped after the accident.`, { affection: 8, trust: 6 }); recordJournal(st, text + ` You visited and helped.`, 'family'); } },
            { label: 'Arrange care and check in daily', effect: (st) => { recordMemory(st, person, 'supported_crisis', `You arranged care after the accident.`, { affection: 6, trust: 6 }); recordJournal(st, text + ` You arranged care.`, 'family'); } },
          ] });
        }
        events.push({ kind: 'accident_injury', id: person.id, role, severity: sev });
      }
      continue;
    }
    const elderly = person.age > NPC_HEALTH_MAX_AGE;
    if (elderly && !(person.illness && person.illness.src === 'young')) continue;
    person.vitals ??= { health: 70 };
    const y = S.year;
    /* One health tick per person per calendar year, however often this runs. */
    if (person.healthTickYear === y) continue;
    person.healthTickYear = y;
    /* An earlier non-fatal injury is recorded as healed once a later year arrives. */
    if (person.accident && person.accident.severity !== 'fatal' && !person.accident.recoveredYear && person.accident.year < y) {
      person.accident.recoveredYear = y;
      if (person.accident.severity === 'moderate') healthCard(S, person, role, 'relative_injury_recovered', `${person.firstName} Has Recovered`, `${cap(who(person, role))} has recovered from the accident.`, {});
    }
    /* 1. A sudden accident. */
    if (!elderly && roll(S, person, y, 'accident') < ACCIDENT_YEARLY) {
      let r = roll(S, person, y, 'severity'), sev = 'minor';
      for (const [k, w] of ACCIDENT_SEVERITY) { if (r < w) { sev = k; break; } r -= w; }
      person.accident = { year: y, severity: sev };
      if (sev === 'fatal') {
        die(S, person); /* cause comes from the recorded accident via npcDeathCause */
        events.push({ kind: 'accident_death', id: person.id, role });
        continue;
      }
      person.vitals.health = clamp(person.vitals.health - (sev === 'moderate' ? 15 : 5));
      if (sev === 'minor') recordJournal(S, `${cap(who(person, role))} had a minor accident.`, 'family');
      else {
        const rawTitle = person.career?.title ? String(person.career.title) : '';
        const job = rawTitle && !/^(infant|primary school|secondary student|university student|unemployed|seeking work|retired|homemaker|student)/i.test(rawTitle) ? rawTitle.toLowerCase() : null;
        const cause = person.age >= 50 ? `fell at home in ${person.city || 'their city'} and broke a bone`
          : job ? `was hurt at work as ${/^[aeiou]/i.test(job) ? 'an' : 'a'} ${job} in ${person.city || 'their city'}`
          : `was hurt in a road accident in ${person.city || 'their city'}`;
        const { bill, covered } = relativeTreatmentBillLocal(S);
        person.accident = { ...person.accident, cause, bill };
        const text = `${cap(who(person, role))} was hurt in an accident. ${person.firstName} ${cause}. Treatment costs ${formatMoney(bill, S.country)}${covered ? ' after cover' : ', with no cover to soften it'}.`;
        healthCard(S, person, role, 'relative_injury', `${person.firstName} Was Hurt`, text, { severity: sev, cause, bill, choices: [
          payBillChoice(S, person, bill, text),
          { label: 'Visit and help in person', effect: (st) => { recordMemory(st, person, 'visited', `You visited and helped after the accident.`, { affection: 8, trust: 6 }); recordJournal(st, text + ` You visited and helped.`, 'family'); } },
          { label: 'Arrange care and check in daily', effect: (st) => { recordMemory(st, person, 'supported_crisis', `You arranged care after the accident.`, { affection: 6, trust: 6 }); recordJournal(st, text + ` You arranged care.`, 'family'); } },
        ] });
      }
      events.push({ kind: 'accident_injury', id: person.id, role, severity: sev });
    }
    /* 2. An existing illness runs its course. */
    const ill = person.illness;
    if (ill && ill.src === 'young') {
      const def = YOUNG_ILLNESSES.find((k) => k.kind === ill.kind);
      if (def && ill.sinceYear < y) {
        if (roll(S, person, y, 'death') < def.mort) {
          die(S, person);
          events.push({ kind: 'illness_death', id: person.id, role });
          continue;
        }
        if (def.recover && roll(S, person, y, 'recover') < def.recover) {
          (person.pastIllnesses ??= []).push({ kind: ill.kind, sinceYear: ill.sinceYear, resolvedYear: y });
          person.illness = null;
          person.vitals.health = clamp(person.vitals.health + 10);
          healthCard(S, person, role, 'relative_illness_recovered', `${person.firstName} Has Recovered`, `${cap(who(person, role))} has recovered from ${ill.kind}.`, { illness: ill.kind });
          events.push({ kind: 'illness_recovered', id: person.id, role });
        }
      }
      continue;
    }
    /* 3. A new serious illness. */
    if (!person.illness && roll(S, person, y, 'onset') < onsetHazard(person)) {
      const def = pickIllness(S, person);
      person.illness = { kind: def.kind, sinceYear: y, src: 'young' };
      person.vitals.health = clamp(person.vitals.health - 15);
      healthCard(S, person, role, 'relative_illness', `${person.firstName} Has Been Diagnosed`, `${cap(who(person, role))}, has been diagnosed with ${def.kind}.`, { illness: def.kind });
      events.push({ kind: 'illness_onset', id: person.id, role, illness: def.kind });
    }
  }
  return events;
}
