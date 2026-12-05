/* A country name printed mid-sentence carries its own article, and the article is a field on the country record.
   "no tenant in the United Kingdom", "no tenant in Egypt": one field, read through one helper, so a new sentence
   cannot bring "in United Kingdom" back one template at a time. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const { COUNTRIES, COUNTRY_IDS, countryNameInSentence } = await import('../src/data/countries.js');

/* Every country states its article, empty where the name takes none. */
for (const id of COUNTRY_IDS) {
  assert.equal(typeof COUNTRIES[id].article, 'string', `${id} states its article`);
}
const WITH_THE = COUNTRY_IDS.filter(id => COUNTRIES[id].article === 'the');
assert.deepEqual(WITH_THE.sort(), ['gbr', 'nld', 'uae', 'usa'], 'the four names English puts "the" before');

/* The field is what prints, not a second list kept somewhere else. */
assert.equal(countryNameInSentence('gbr'), 'the United Kingdom');
assert.equal(countryNameInSentence('usa'), 'the United States');
assert.equal(countryNameInSentence('uae'), 'the United Arab Emirates');
assert.equal(countryNameInSentence('nld'), 'the Netherlands');
assert.equal(countryNameInSentence('egy'), 'Egypt');
assert.equal(countryNameInSentence('deu'), 'Germany');
assert.equal(countryNameInSentence('sau'), 'Saudi Arabia');
assert.equal(countryNameInSentence('tur'), 'Turkey');
for (const id of COUNTRY_IDS) {
  const c = COUNTRIES[id];
  assert.equal(countryNameInSentence(id), c.article ? `${c.article} ${c.name}` : c.name, `${id} reads from its own record`);
}
/* A record and a plain name are accepted too, because cards hold both. */
assert.equal(countryNameInSentence(COUNTRIES.gbr), 'the United Kingdom');
assert.equal(countryNameInSentence('United Kingdom'), 'the United Kingdom');
assert.equal(countryNameInSentence('Egypt'), 'Egypt');

/* The person lines still go through the name they always used, now reading the same field. */
const soul = await import('../src/systems/soulEngine.js');
assert.deepEqual(['gbr', 'usa', 'uae', 'nld', 'egy', 'deu'].map(soul.countryInSentence),
  ['the United Kingdom', 'the United States', 'the United Arab Emirates', 'the Netherlands', 'Egypt', 'Germany']);

/* No sentence in the game puts a bare country name after a preposition. */
const PREP = 'in|to|from|across|into|within|outside|inside|near|around|of|through|throughout|toward|towards|under|by|per|for|against';
const bare = new RegExp(`\\b(?:${PREP}) \\$\\{(?:esc\\(|escHtml\\()?getCountry\\([^()]*\\)\\??\\.name`);
const offenders = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) {
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        if (bare.test(line)) offenders.push(`${p}:${i + 1}`);
      });
    }
  }
};
walk('src');
assert.equal(offenders.length, 0, `no sentence reads "in United Kingdom" again, found at: ${offenders.join(', ')}`);
console.log('v676ao: the article lives on the country record and every mid-sentence site reads it - OK');
