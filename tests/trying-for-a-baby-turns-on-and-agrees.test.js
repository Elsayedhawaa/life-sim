// The "Try for a Baby" switch did nothing for a married player whose spouse did
// not want children: the tap refused with a toast, the marriage card kept the
// button reading "Try for a Baby", and the Children tab kept saying "Off,
// switch it on under Relationships & Marriage" - an instruction that could
// never be followed. A mind record written before wantsChildren existed read as
// "does not want children" to every caller, because !undefined is true, so old
// saves refused too.
// Pins: the switch turns on when she wants children and both tabs say so; when
// she does not, the reason is printed beside the switch and on the Children
// tab, and neither screen tells the player to switch on something that refuses;
// a mind record with no opinion is filled, not read as a no.
import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { setTryingForBaby } from '../src/systems/marriageFamilyEngine.js';
import { personMind } from '../src/systems/personMind.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const text = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function mk({ warmth = 80, traditionalism = 80, mind = null } = {}) {
  const s = createNewLifeState({ seed: 7, country: 'egy', birthYear: 2000, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 30;
  const p = createPerson(s, { age: 28, gender: 'f', role: 'spouse', nationality: 'egy' });
  p.traits = { ...(p.traits || {}), warmth, traditionalism };
  if (mind) p.mind = mind;
  s.people[p.id] = p;
  s.relations.spouseIds = [p.id];
  s.marriage = s.marriage || {};
  s.marriage.tryingForBaby = false;
  return { s, p };
}

// 1. She wants children: one tap turns it on, and both screens say the same.
{
  const { s, p } = mk();
  assert.equal(personMind(s, p).wantsChildren, true, 'the spouse who wants children says so');
  const r = setTryingForBaby(s, true);
  assert.equal(r.ok, true, 'the switch turns on: ' + r.msg);
  assert.equal(s.marriage.tryingForBaby, true, 'the saved state is on');
  const mar = text(renderPeopleTabHtml(s, { peopleSub: 'marriage' }));
  const kids = text(renderPeopleTabHtml(s, { peopleSub: 'children' }));
  assert.ok(mar.includes('Trying for Baby (Pause)'), 'the marriage tab shows the switch is on');
  assert.ok(kids.includes('On, the monthly chance is rolled'), 'the Children tab shows the switch is on');
  assert.ok(!kids.includes('Off, switch it on'), 'the Children tab does not offer a switch that is already on');
}

// 2. She does not want children: the reason is on both screens, and neither one
//    sends the player to a switch that will refuse.
{
  const { s, p } = mk({ warmth: 20, traditionalism: 10 });
  assert.equal(personMind(s, p).wantsChildren, false, 'the spouse does not want children');
  const r = setTryingForBaby(s, true);
  assert.equal(r.ok, false, 'the switch refuses');
  assert.equal(s.marriage.tryingForBaby, false, 'nothing turned on');
  const mar = text(renderPeopleTabHtml(s, { peopleSub: 'marriage' }));
  const kids = text(renderPeopleTabHtml(s, { peopleSub: 'children' }));
  assert.ok(mar.includes(`${p.firstName} does not want children, so this switch will not turn on`), 'the marriage tab prints the reason beside the switch');
  assert.ok(kids.includes(`Off, ${p.firstName} does not want children, so the switch will not turn on`), 'the Children tab prints the same reason');
  assert.ok(!kids.includes('Off, switch it on under Relationships & Marriage'), 'the Children tab stops pointing at a switch that refuses');
}

// 3. A mind record from before the field existed is filled from the same rule,
//    not read as a refusal.
{
  const { s, p } = mk({ warmth: 70, traditionalism: 60, mind: { ambition: 50, family: 70, independence: 40, thrift: 50, adventure: 50, loyalty: 60, goal: null, history: [] } });
  assert.equal(p.mind.wantsChildren, undefined, 'the record starts with no opinion recorded');
  const m = personMind(s, p);
  assert.equal(m.wantsChildren, true, 'the absent field is filled from her traits');
  const r = setTryingForBaby(s, true);
  assert.equal(r.ok, true, 'an old save can turn the switch on: ' + r.msg);
  const kids = text(renderPeopleTabHtml(s, { peopleSub: 'children' }));
  assert.ok(kids.includes('On, the monthly chance is rolled'), 'and the Children tab agrees');
}

// 4. The two tabs never disagree about the switch.
for (const opts of [{}, { warmth: 20, traditionalism: 10 }]) {
  const { s, p } = mk(opts);
  setTryingForBaby(s, true);
  const mar = text(renderPeopleTabHtml(s, { peopleSub: 'marriage' }));
  const kids = text(renderPeopleTabHtml(s, { peopleSub: 'children' }));
  const marOn = mar.includes('Trying for Baby (Pause)');
  const kidsOn = kids.includes('On, the monthly chance is rolled');
  assert.equal(marOn, kidsOn, 'both tabs report the same switch state for ' + p.firstName);
  assert.equal(marOn, s.marriage.tryingForBaby, 'and both agree with the saved state');
}
console.log('Try for a Baby turns on when it can, and both screens say the same thing when it cannot.');
