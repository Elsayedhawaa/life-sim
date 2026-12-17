import assert from 'node:assert/strict';
import * as schema from '../src/core/schema.js';

/* Older siblings widen to 0-5, country-weighted, on their own seeded
   stream: the main life stream must not move (economy pins unchanged). */
{
  const counts = {};
  let total = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const S = schema.createNewLifeState({ seed, country: 'egy', birthYear: 1998 });
    const n = S.relations.siblingIds.length;
    assert.ok(n >= 0 && n <= 5, `sibling count ${n} stays within 0-5`);
    counts[n] = (counts[n] || 0) + 1;
    total += n;
    const names = S.relations.siblingIds.map(id => S.people[id].firstName);
    assert.equal(new Set(names).size, names.length, 'siblings do not share a first name');
    const mother = S.people[S.relations.motherId];
    const oldest = Math.max(0, ...S.relations.siblingIds.map(id => S.people[id].age));
    assert.ok(mother.age - oldest >= 22, `mother was at least 22 at her first child's birth (${mother.age} with oldest ${oldest})`);
  }
  assert.ok(counts[3] > 0 && counts[4] > 0 && counts[5] > 0,
    `Egyptian families widen past two older siblings (${JSON.stringify(counts)})`);
  assert.ok(total / 400 > 1.8, `Egyptian mean older siblings is over 1.8 (${(total / 400).toFixed(2)})`);
}
{
  let egyTotal = 0, deuTotal = 0;
  for (let seed = 1; seed <= 400; seed++) {
    egyTotal += schema.createNewLifeState({ seed, country: 'egy', birthYear: 1998 }).relations.siblingIds.length;
    deuTotal += schema.createNewLifeState({ seed, country: 'deu', birthYear: 1998 }).relations.siblingIds.length;
  }
  assert.ok(egyTotal > deuTotal + 200,
    `larger families where they are common: egy ${egyTotal} vs deu ${deuTotal} older siblings over 400 seeds`);
}
{
  const five = schema.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1998, siblingCount: 5 });
  assert.equal(five.relations.siblingIds.length, 5, 'an explicitly chosen five-sibling family is created whole');
  const none = schema.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1998, siblingCount: 0 });
  assert.equal(none.relations.siblingIds.length, 0, 'an explicitly chosen only child stays an only child');
}
console.log('sibling distribution OK: 0-5 country-weighted, names unique, mother age sane');
