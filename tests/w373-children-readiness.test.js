// v373: a childless household states the chain instead of pointing at a screen
// that would refuse. Pins: the honest fertility label, the spouse-first rows,
// the IVF spouse requirement, and the removal of the stale "Lifestyle → Medical"
// pointer (the tab is called "Hospitals, LASIK & IVF").
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const mk = () => {
  const s = createNewLifeState({ seed: 41, country: 'egy', birthYear: 2012, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 18; s.pacing = 'monthly';
  return s;
};
const text = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// 1. Single, no children: the chain is laid out, and nothing claims a percent per try.
{
  const s = mk();
  const html = renderPeopleTabHtml(s, { peopleSub: 'children' });
  const t = text(html);
  assert.ok(html.includes('class="ready-list"'), 'the empty state uses the ruled index');
  assert.ok(t.includes('Fertility 82 of 100'), 'the pill states the score, not a percent');
  assert.ok(!t.includes('Fertility: 82%'), 'the misleading percent pill is gone');
  assert.ok(t.includes('A spouse living with you') && t.includes('Not yet, you are single'), 'the first thing needed is named');
  assert.ok(t.includes('Try for a Baby') && t.includes('Opens after the wedding'), 'the switch is explained, not offered early');
  assert.ok(t.includes('A score out of 100. Higher gives a better chance each month'), 'the score is described as what it is');
  assert.ok(t.includes('Also needs a spouse at home'), 'IVF states its own spouse requirement');
  assert.ok(t.includes('Doctors & hospitals'), 'the pointer names the real tab');
  assert.ok(!t.includes('Lifestyle → Medical'), 'the stale pointer is gone');
  assert.ok(!/1 in 100 a cycle/.test(t) === false || t.includes('in 100 a cycle'), 'the IVF chance is stated per cycle');
}

// 2. Married with a spouse at home: the first row ticks and names her.
{
  const s = mk();
  s.people.sp = { id: 'sp', fullName: 'Mariam Hassan', firstName: 'Mariam', alive: true, gender: 'f', age: 19, residenceCountry: 'egy', traits: {}, rel: {} };
  s.relations.spouseIds = ['sp'];
  const t = text(renderPeopleTabHtml(s, { peopleSub: 'children' }));
  assert.ok(t.includes('Married to Mariam Hassan'), 'the spouse row names her');
  assert.ok(!t.includes('Not yet, you are single'), 'the single-only line is gone');
  assert.ok(t.includes('Whether Mariam wants children'), 'her wish is asked before the switch');
  /* v538: the switch is not on this tab; the row says where it is, and the page it names really has the button */
  assert.ok(t.includes('Off, switch it on under Relationships & Marriage'), 'the switch reads as available once married, and says where');
  assert.ok(!renderPeopleTabHtml(s, { peopleSub: 'children' }).includes('data-action="toggle-baby"'), 'this tab has no switch, so it must not say "below"');
  assert.ok(renderPeopleTabHtml(s, { peopleSub: 'marriage' }).includes('data-action="toggle-baby"'), 'the page the row names has the switch');
}

// 3. A spouse living abroad does not count: the engine needs her at home.
{
  const s = mk();
  s.people.sp = { id: 'sp', fullName: 'Mariam Hassan', firstName: 'Mariam', alive: true, gender: 'f', age: 19, residenceCountry: 'sau', traits: {}, rel: {} };
  s.relations.spouseIds = ['sp'];
  const t = text(renderPeopleTabHtml(s, { peopleSub: 'children' }));
  assert.ok(t.includes('Your spouse lives in another country'), 'a spouse abroad is stated as such');
}

console.log('w373 ok');
