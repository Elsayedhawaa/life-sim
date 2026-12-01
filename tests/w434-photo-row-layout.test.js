// w434 - v418: a car row with a photo must stack (photo on its own line) so the name
// and specs never share a flex line with the photo; live check found the text squeezed
// into a 40px column. Every rendered photo row carries item-row-photo; no plain row does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderUsedCarsHtml, renderCarShowroomSubtabHtml } from '../src/ui/views.js';
const css = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
assert.ok(/\.item-row-photo\s*\{[^}]*flex-wrap:\s*wrap/.test(css), 'photo rows wrap');
assert.ok(/\.item-row-photo\s*>\s*\.car-photo\s*\{[^}]*flex:\s*1 1 100%/.test(css), 'photo takes its own full line');
let photoRows = 0, plainRows = 0;
for (const [country, year] of [['usa', 2024], ['egy', 2010], ['usa', 1968], ['deu', 2024], ['gbr', 2000], ['usa', 2010]]) {
  for (const seed of [5, 6, 7, 8]) {
    const S = createNewLifeState({ seed, country, birthYear: year - 34, gender: 'm' }); ensureExtendedState(S);
    S.year = year; S.player.age = 34; S.money.cash = 900000;
    for (const html of [renderUsedCarsHtml(S), renderCarShowroomSubtabHtml(S, {})]) {
      for (const m of html.matchAll(/<div class="(item-row[^"]*)"[^>]*>\s*(<figure class="car-photo")?/g)) {
        if (m[2]) { photoRows++; assert.ok(m[1].includes('item-row-photo'), `${country} ${year}: photo row without item-row-photo`); }
        else { plainRows++; assert.ok(!m[1].includes('item-row-photo'), `${country} ${year}: plain row marked as photo row`); }
      }
    }
  }
}
assert.ok(photoRows > 5 && plainRows > 50, `photo ${photoRows} plain ${plainRows}`);
console.log('w434 ok - photo rows', photoRows, 'plain rows', plainRows);
