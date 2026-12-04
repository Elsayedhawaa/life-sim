/* v624 - A PASSPORT IS ISSUED BEFORE THE VISAS STAMPED IN IT.
   His booklet read issued 1996, expires 2003, while it carried a UK visitor visa issued in 1994. The age-18 step wrote the
   current year over the booklet and the visa desk stamped a foil into whatever record was there. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ensurePassportBeforeVisas, tickVisaAndLegalMonthly } from '../src/systems/visaMigrationEngine.js';

const fresh = () => {
  const s = createNewLifeState({ country: 'egy', seed: 624 });
  ensureExtendedState(s);
  s.year = 1997; s.month = 4; s.player.age = 26;
  s.legal.citizenships = ['egy'];
  return s;
};

/* 1. A book dated after a foil inside it is re-dated to the year before that foil, keeping the country's validity. */
{
  const s = fresh();
  s.legal.passports = [{ country: 'egy', issuedYear: 1996, expiresYear: 2003 }];
  s.legal.touristVisas = [{ id: 'uk_visitor', regionLabel: 'UK Standard Visitor', issuedYear: 1994, expiresYear: 1996 }];
  assert.equal(ensurePassportBeforeVisas(s), true);
  assert.equal(s.legal.passports[0].issuedYear, 1993, 'issued the year before the earliest foil');
  assert.equal(s.legal.passports[0].expiresYear, 2000, 'seven years from the new issue year');
  assert.equal(ensurePassportBeforeVisas(s), false, 'nothing left to repair');
}
/* 2. A foil stamped in the year the book was issued is ordinary and is left alone. */
{
  const s = fresh();
  s.legal.passports = [{ country: 'egy', issuedYear: 1997, expiresYear: 2004 }];
  s.legal.touristVisas = [{ id: 'uk_visitor', regionLabel: 'UK Standard Visitor', issuedYear: 1997, expiresYear: 1999 }];
  assert.equal(ensurePassportBeforeVisas(s), false);
  assert.equal(s.legal.passports[0].issuedYear, 1997);
}
/* 3. A book with no foils is untouched. */
{
  const s = fresh();
  s.legal.passports = [{ country: 'egy', issuedYear: 1996, expiresYear: 2003 }];
  s.legal.touristVisas = [];
  assert.equal(ensurePassportBeforeVisas(s), false);
  assert.equal(s.legal.passports[0].issuedYear, 1996);
}
/* 4. The monthly legal tick repairs an old save before it prunes the foils, so the stamp is never dropped on the way out. */
{
  const s = fresh();
  s.legal.passports = [{ country: 'egy', issuedYear: 1996, expiresYear: 2003 }];
  s.legal.touristVisas = [{ id: 'uk_visitor', regionLabel: 'UK Standard Visitor', issuedYear: 1994, expiresYear: 1996 }];
  tickVisaAndLegalMonthly(s);
  assert.equal(s.legal.passports[0].issuedYear, 1993, 'the tick dates the book before the foil it carried');
}
