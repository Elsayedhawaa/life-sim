/* THE REGULARS: the share of the takings that comes back, as people.
   Muse's agenda item 1, slice three (parent approved 11 Dec 2026). The shop has carried a
   repeat rate for a long time and it is not a decoration: businessCatalog feeds it to the
   demand chain as the shop's quality, so it moves the door every month. What it never had was
   a face. This module reads that same number and puts names to it - how many the shop knows,
   how long each has been coming, and who has stopped - without inventing a second figure: the
   count and the state are a reading of biz.repeatRate, and nothing here is priced anywhere.

   Like the block, the cast is derived, not stored: the same shop at the same rate has the same
   regulars, a shop whose rate moves has more or fewer of them, and no save needs a migration. */
import { hashSeed } from '../core/rng.js';

const FIRST_NAMES = [
  'Nadia', 'Hala', 'Mona', 'Samir', 'Youssef', 'Karim', 'Dina', 'Amira', 'Tarek', 'Rania',
  'Hassan', 'Layla', 'Omar', 'Salma', 'Nabil', 'Yasmin', 'Adel', 'Farida',
];
const LAST_NAMES = [
  'Fahmy', 'Mansour', 'Hassan', 'Salem', 'Naguib', 'Rashad', 'Kamel', 'Sorour',
  'Fikry', 'Habib', 'Bakr', 'Sharaf', 'Tawfik', 'Zaki', 'Riad', 'Ghali',
];

/* How often a regular comes in, in the words a shopkeeper uses. Read off the rate, not typed per person. */
/* How often a regular comes in, in the words a shopkeeper uses. Read off the rate, not typed per person.
   THE FOUR PHRASES ARE ONE TEMPLATE (12 Dec 2026): "in most weeks" carried a preposition the other three did not, so a
   busy shop and a quieter one printed the same field two different ways on two cards. The rate still decides which
   phrase; only the wording is now parallel. */
function frequencyFor(rate) {
  if (rate >= 0.75) return 'most weeks';
  if (rate >= 0.55) return 'most months';
  if (rate >= 0.35) return 'now and then';
  return 'rarely now';
}

/* The number of regulars the shop knows: a floor of three, up to nine at a shop that keeps nearly
   everybody. It scales with the shop's own repeat rate, so a menu refresh or a price cut that moves
   the rate moves this list, and it is the same reading the month prices - not a second model. */
export function regularCountFor(rate) {
  const r = Math.max(0, Math.min(1, Number(rate)));
  return 3 + Math.round(r * 6);
}

export function regularsFor(S, biz) {
  if (!biz) return [];
  const rate = Math.max(0, Math.min(1, Number(biz.repeatRate ?? 0.5)));
  const count = regularCountFor(rate);
  const key = `${S && S.seed != null ? S.seed : 0}|regulars|${biz.id || biz.name || ''}|${biz.premises && (biz.premises.unitId || biz.premises.district) || ''}`;
  const out = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    let pick = null;
    for (let attempt = 0; attempt < 10 && !pick; attempt++) {
      const h = hashSeed(`${key}|${i}|${attempt}`);
      const first = FIRST_NAMES[h % FIRST_NAMES.length];
      const last = LAST_NAMES[(h >>> 7) % LAST_NAMES.length];
      const name = `${first} ${last}`;
      if (used.has(name)) continue;
      pick = { name, years: 1 + ((h >>> 13) % 12) };
    }
    if (!pick) continue;
    used.add(pick.name);
    /* WHO HAS STOPPED IS A READING OF THE RATE, NOT A STORY. Below a third of trade coming back the
       newest regular is the one who has not been in; at a shop that keeps most of them, nobody has. */
    const lapsed = rate < 0.33 && i === count - 1;
    out.push({
      id: `reg_${biz.id || 'shop'}_${i}`,
      name: pick.name,
      years: pick.years,
      frequency: frequencyFor(rate),
      lapsed,
    });
  }
  return out;
}

/* The sentence the card prints beside them: the rate it is a reading of, in plain words. */
export function regularsNote(rate) {
  const pct = Math.round(Math.max(0, Math.min(1, Number(rate))) * 100);
  return `These are the faces behind the ${pct} per cent of your trade that comes back. Their names are the shop's own; the figure they stand for is the repeat rate the month prices, so nothing here is a second number.`;
}
