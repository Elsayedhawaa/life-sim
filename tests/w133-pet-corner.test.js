import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderPetCornerHtml, renderLifestyleTabHtml } from '../src/ui/views.js';

/* W133 — The Pet Corner: one pen per adopted animal, every fact from the
   record, the adoption line verbatim from the journal while it survives;
   an empty household renders nothing. */
const mk = () => {
  const s = createNewLifeState({ seed: 91, country: 'deu', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2024; s.player.age = 34;
  s.journal = [];
  s.money.cash = 100000;
  s.pets = [];
  return s;
};
const cat = { id: 'pet1', specId: 'cat_mau', name: 'Noor', species: 'Egyptian Mau / Shirazi Cat', upkeepUsd: 22, adoptedYear: 2022, health: 97, happiness: 88, obedience: 60 };
const dog = { id: 'pet2', specId: 'dog_golden', name: 'Milo', species: 'Golden Retriever', upkeepUsd: 48, adoptedYear: 2024, health: 90, happiness: 95, obedience: 72 };

// 1) two animals: two pens, recorded facts, verbatim adoption lines
{
  const s = mk();
  s.pets = [cat, dog];
  recordJournal(s, 'Welcomed Noor (Egyptian Mau / Shirazi Cat) into your home!', 'life');
  recordJournal(s, 'Welcomed Milo (Golden Retriever) into your home!', 'life');
  const html = renderPetCornerHtml(s);
  assert.ok(html.includes('The Pet Corner'), 'corner heading');
  assert.ok(html.includes('2 animals'), 'count');
  assert.equal((html.match(/<figure class="pcr-pen">/g) || []).length, 2, 'two pens');
  assert.ok(html.includes('>Noor<'), 'first name tag');
  assert.ok(html.includes('Egyptian Mau / Shirazi Cat · Adopted 2022'), 'recorded species + year');
  assert.ok(html.includes('Health <strong>97%</strong> · Happiness <strong>88%</strong> · Obedience <strong>60%</strong>'), 'recorded condition');
  assert.ok(html.includes('Welcomed Noor (Egyptian Mau / Shirazi Cat) into your home!'), 'verbatim first line');
  assert.ok(html.includes('Welcomed Milo (Golden Retriever) into your home!'), 'verbatim second line');
  for (const a of ['pet-feed', 'pet-play', 'pet-train']) {
    assert.equal((html.match(new RegExp(`data-action="${a}"`, 'g')) || []).length, 2, `${a} button per pen`);
  }
}

// 2) journal evicted the adoption line: facts stay, no line invented
{
  const s = mk();
  s.pets = [cat];
  const html = renderPetCornerHtml(s);
  assert.ok(html.includes('>Noor<'), 'name tag stays');
  assert.ok(!html.includes('pcr-line'), 'no adoption line printed');
  assert.ok(!html.includes('Welcomed'), 'nothing invented');
}

// 3) empty household renders nothing
{
  const s = mk();
  assert.equal(renderPetCornerHtml(s), '', 'empty corner is empty');
}

// 4) a journal line about a different animal never attaches
{
  const s = mk();
  s.pets = [cat];
  recordJournal(s, 'Welcomed Milo (Golden Retriever) into your home!', 'life');
  const html = renderPetCornerHtml(s);
  assert.ok(!html.includes('pcr-line'), "another animal's line not attached");
}

// 5) the pets sub-tab wires the corner in and drops the old item-row list
{
  const s = mk();
  s.pets = [cat];
  const html = renderLifestyleTabHtml(s, { lifeSub: 'pets' });
  assert.ok(html.includes('The Pet Corner'), 'tab renders the corner');
  assert.ok(!html.includes('Your Companions'), 'old list gone');
}
console.log('w133-pet-corner: all 5 cases passed');
