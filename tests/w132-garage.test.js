import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderGarageHtml, renderLifestyleTabHtml } from '../src/ui/views.js';

/* W132 — The Garage: one bay per owned car, every fact from the record,
   the purchase line verbatim from the journal while it survives; an empty
   garage renders nothing. */
const mk = () => {
  const s = createNewLifeState({ seed: 91, country: 'deu', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2024; s.player.age = 34;
  s.journal = [];
  s.cars = [];
  return s;
};
const carA = { id: 'car1', catalogId: 'x1', name: 'Toyota Corolla (Base (1×))', tier: 'econ', class: 'compact', body: 'sedan', colorHex: '#F5F5F5', colorName: 'White', trimLabel: 'Base (1×)', mods: [], boughtYear: 2023, valueLocal: 24850, monthlyUpkeep: 158, condition: 96 };
const carB = { id: 'car2', catalogId: 'x2', name: 'BMW 3 Series (Sport (1.35×))', tier: 'executive', class: 'exec', body: 'sedan', colorHex: '#1D3557', colorName: 'Midnight Blue', trimLabel: 'Sport (1.35×)', mods: [], boughtYear: 2024, valueLocal: 41200, monthlyUpkeep: 260, condition: 100 };

// 1) two owned cars: two bays, recorded facts, verbatim purchase lines
{
  const s = mk();
  s.cars = [carA, carB];
  recordJournal(s, 'Drove out of the showroom in a White Toyota Corolla (Base (1×)) (28,240 EUR).', 'lifestyle');
  recordJournal(s, 'Drove out of the showroom in a Midnight Blue BMW 3 Series (Sport (1.35×)) (46,800 EUR).', 'lifestyle');
  const html = renderGarageHtml(s);
  assert.ok(html.includes('The Garage'), 'garage heading');
  assert.ok(html.includes('2 cars'), 'count');
  assert.equal((html.match(/<figure class="grg-bay">/g) || []).length, 2, 'two bays');
  assert.ok(html.includes('White Toyota Corolla (Base (1×))'), 'first plate');
  assert.ok(html.includes('2023 · standard trim · Condition 96%'), 'recorded facts on the first bay, trim said in plain words');
  assert.ok(html.includes('Drove out of the showroom in a White Toyota Corolla (Base (1×)) (28,240 EUR).'), 'verbatim first line');
  assert.ok(html.includes('Drove out of the showroom in a Midnight Blue BMW 3 Series (Sport (1.35×)) (46,800 EUR).'), 'verbatim second line');
  assert.ok((html.match(/data-action="sell-car"/g) || []).length === 2, 'sell button per bay');
}

// 2) journal evicted the purchase line: facts stay, no line invented
{
  const s = mk();
  s.cars = [carA];
  const html = renderGarageHtml(s);
  assert.ok(html.includes('White Toyota Corolla (Base (1×))'), 'plate still renders');
  assert.ok(!html.includes('grg-line'), 'no purchase line when the record is gone');
}

// 3) no cars: the garage claims nothing
{
  const s = mk();
  assert.equal(renderGarageHtml(s), '', 'empty garage renders empty');
}

// 4) an unrelated journal line mentioning a car name never attaches
{
  const s = mk();
  s.cars = [carA];
  recordJournal(s, 'Your brother scratched his Toyota Corolla (Base (1×)) again.', 'family');
  const html = renderGarageHtml(s);
  assert.ok(!html.includes('grg-line'), 'non-purchase lines never attach');
}

// 5) the lifestyle tab wires the garage in
{
  const s = mk();
  s.cars = [carA];
  const tab = renderLifestyleTabHtml(s, { lifeSub: 'cars' });
  assert.ok(tab.includes('The Garage'), 'garage on the cars sub-tab');
  const s2 = mk();
  const tab2 = renderLifestyleTabHtml(s2, { lifeSub: 'cars' });
  assert.ok(!tab2.includes('The Garage'), 'no garage without cars');
}

console.log('w132 garage: all cases pass');
