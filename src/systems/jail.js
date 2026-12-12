/* Prison: the first sentence in the game (deploy 17).
   A conviction with months sends the character inside. While there he cannot
   work or apply, his health and mood take the hit, the month's money statement
   and the journal say why no pay came in, and the Career tab says so instead of
   offering him listings. There is no bail, no probation and no court calendar:
   the sentence is months served, and the record stays after it ends.
   The old social-energy budget was removed from the game, so the social side of
   a sentence lands on health, happiness and stress, which do exist. */
import { clamp } from '../core/rng.js';
import { recordJournal } from '../core/schema.js';

export function monthsLater(S, months) {
  const total = (Number(S.year) || 0) * 12 + (Number(S.month) || 1) - 1 + Math.max(0, Math.round(months));
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

export function isInJail(S) {
  return !!(S && S.legal && S.legal.jail && (Number(S.legal.jail.monthsLeft) || 0) > 0);
}

export function jailMonthsLeft(S) {
  return isInJail(S) ? Math.max(0, Math.round(Number(S.legal.jail.monthsLeft) || 0)) : 0;
}

export function sendToPrison(S, months, charge) {
  const m = Math.max(0, Math.round(Number(months) || 0));
  if (!m) return null;
  const end = monthsLater(S, m);
  /* A sentence ends the job in the same turn, and repairs any save where the two
     were both set: prison and employment must never be true together, or the
     screens end up offering a job to a man who is inside. */
  if (S.career && S.career.employed) { S.career.employed = false; S.career.job = null; }
  S.legal.jail = {
    charge: charge || 'the charge',
    months: m, monthsLeft: m,
    sinceYear: S.year, sinceMonth: S.month,
    untilYear: end.year, untilMonth: end.month,
  };
  return S.legal.jail;
}

/* Once a month, before the settlement: a month inside is a month not worked. */
export function tickJail(S) {
  if (!isInJail(S)) return;
  const j = S.legal.jail;
  if (S.career && S.career.employed) { S.career.employed = false; S.career.job = null; }
  j.monthsLeft = Math.max(0, j.monthsLeft - 1);
  const v = S.player.vitals;
  v.health = clamp((Number(v.health) || 60) - 2);
  /* Standing hardship adapts, prison included: the monthly hit bites on
     the way down but stops at a floor/ceiling instead of pinning a long
     sentence at happiness 0 / stress 100 for years. */
  if ((Number(v.happiness) || 60) > 15) v.happiness = Math.max(15, clamp((Number(v.happiness) || 60) - 3));
  if ((Number(v.stress) || 30) < 90) v.stress = Math.min(90, clamp((Number(v.stress) || 30) + 3));
  recordJournal(S, `Month ${S.month}, ${S.year}: you were inside for ${j.charge}, so no pay came in.`, 'life');
  if (j.monthsLeft <= 0) {
    const served = j.months;
    delete S.legal.jail;
    recordJournal(S, `Released after ${served} month${served === 1 ? '' : 's'} for ${j.charge}. The record stays on file.`, 'life');
  }
}
