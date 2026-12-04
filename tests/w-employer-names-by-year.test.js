// An employer is absent, or carries the name it had that year. Sources are in src/data/employerFounded.js.
import assert from 'node:assert/strict';
import { employerDisplayName, employerFoundedYear } from '../src/data/employerFounded.js';
import { employerCandidates, employerCanHold } from '../src/systems/careerEducationEngine.js';

assert.equal(employerDisplayName('Orange Egypt', 1998), 'Mobinil');
assert.equal(employerDisplayName('Orange Egypt', 2015), 'Mobinil');
assert.equal(employerDisplayName('Orange Egypt', 2016), 'Orange Egypt');
assert.equal(employerDisplayName('Vodafone Egypt', 1998), 'Click GSM');
assert.equal(employerDisplayName('Vodafone Egypt', 2002), 'Vodafone Egypt');
assert.equal(employerDisplayName('HSBC Egypt', 1990), 'Hongkong Egyptian Bank'); /* era-c1 0020: the one-word spelling of the 1982 decree and the bank's own annual report */
assert.equal(employerDisplayName('HSBC Egypt', 1997), 'Egyptian British Bank');
assert.equal(employerDisplayName('HSBC Egypt', 2001), 'HSBC Egypt');
assert.equal(employerDisplayName('AlexBank', 2005), 'Bank of Alexandria');
assert.equal(employerDisplayName('AlexBank', 2010), 'AlexBank');
assert.equal(employerDisplayName('Marriott Mena House Cairo', 1997), 'Mena House Oberoi');
assert.equal(employerDisplayName('Marriott Mena House Cairo', 2013), 'Marriott Mena House Cairo');
assert.equal(employerFoundedYear('The Ritz-Carlton Cairo'), 2015);
assert.equal(employerFoundedYear('Four Seasons Cairo at Nile Plaza'), 2004);

const tel = employerCandidates('egy', 1998, 'tech', 'telecom');
assert.ok(tel.includes('Mobinil') && tel.includes('Click GSM'), 'the 1998 telecom board names the firms as they were called');
assert.ok(!tel.includes('Orange Egypt') && !tel.includes('Vodafone Egypt'), 'no 2016 or 2002 name on the 1998 board');
const bank = employerCandidates('egy', 1998, 'banking', 'banking');
assert.ok(bank.includes('Egyptian British Bank') && bank.includes('Bank of Alexandria') && (employerCanHold('Bank of Alexandria', 'banking')) && !bank.includes('HSBC Egypt') && !bank.includes('AlexBank'), 'banks carry their 1998 names');
const hotels = employerCandidates('egy', 1998, 'hotels', 'hotels');
for (const gone of ['Four Seasons Cairo at Nile Plaza', 'Hilton Cairo Heliopolis', 'Mövenpick Resort El Sokhna', 'The Ritz-Carlton Cairo', 'Marriott Mena House Cairo']) assert.ok(!hotels.includes(gone), `${gone} is not on the 1998 hotel board`);
assert.ok(hotels.includes('Mena House Oberoi'));
// The "bank of" exclusion keeps its old reach: central banks and foreign banks stay off the banking tracks, and Bank of Alexandria is reachable for banking and finance only.
for (const n of ['Central Bank of Egypt', 'Bank of England', 'Bank of America', 'Bank of Montreal', 'Bank of China', 'Bank of Japan']) assert.equal(employerCanHold(n, 'banking'), false, `${n} stays off the banking tracks`);
for (const n of ['Bank of Alexandria', 'Bank of Alexandria (Intesa)']) { assert.equal(employerCanHold(n, 'banking'), true); assert.equal(employerCanHold(n, 'teaching'), false, `${n} does not hire teachers`); }
console.log('w-employer-names-by-year ok');
