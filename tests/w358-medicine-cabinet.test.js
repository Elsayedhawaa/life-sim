import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMedicineCabinetHtml, renderLifestyleTabHtml } from '../src/ui/views.js';

/* W358 — The Medicine Cabinet: one labelled bottle per condition the medical
   record holds, facts from the record, treatment controls kept for serious
   conditions, and no cabinet at all when there is nothing on the shelf. */
const mk = () => {
  const s = createNewLifeState({ seed: 51, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40;
  s.money.cash = 500000;
  s.medical.conditions = [];
  return s;
};
const mild = { id: 'myopia', label: 'Myopia', severity: 'mild', chronic: true, sinceYear: 2022, managed: true };
const serious = { id: 'heart_disease', label: 'Heart Disease', severity: 'moderate', chronic: true, sinceYear: 2028, managed: false, treatmentStatus: 'untreated', ageAtDiagnosis: 38, annualHealthHit: 2, annualHappinessHit: 1, deathRiskPerYear: 0.01 };

// 1) nothing on the shelf -> no cabinet
{
  const s = mk();
  assert.equal(renderMedicineCabinetHtml(s), '', 'no conditions, no cabinet');
}

// 2) one everyday condition: bottle, name, since year, status from the record
{
  const s = mk();
  s.medical.conditions = [mild];
  const html = renderMedicineCabinetHtml(s);
  assert.ok(html.includes('The Medicine Cabinet'), 'cabinet heading');
  assert.equal((html.match(/<figure class="mcb-item">/g) || []).length, 1, 'one bottle');
  assert.ok(html.includes('Myopia'), 'recorded label');
  assert.ok(html.includes('since 2022'), 'recorded year');
  assert.ok(html.includes('>Managed<'), 'recorded status');
  assert.ok(!html.includes('treat-condition'), 'no treatment controls for an everyday condition');
}

// 3) a serious condition keeps its treatment controls and prices
{
  const s = mk();
  s.medical.conditions = [serious];
  const html = renderMedicineCabinetHtml(s);
  assert.ok(html.includes('data-action="treat-condition" data-id="heart_disease" data-care="private"'), 'private button');
  assert.ok(html.includes('data-action="treat-condition" data-id="heart_disease" data-care="public"'), 'public button');
  assert.ok(html.includes('Private specialist:'), 'odds line kept');
  assert.ok(html.includes('>Untreated<'), 'status from the treatment system');
}

// 4) several conditions: one bottle each, counted
{
  const s = mk();
  s.medical.conditions = [mild, serious, { ...mild, id: 'asthma', label: 'Asthma', sinceYear: 2019 }];
  const html = renderMedicineCabinetHtml(s);
  assert.equal((html.match(/<figure class="mcb-item">/g) || []).length, 3, 'three bottles');
  assert.ok(html.includes('The Medicine Cabinet'), 'heading');
  assert.ok(!html.includes('undefined'), 'no missing fields printed');
}

// 5) the cabinet sits on the Medical subtab, and the card names a condition once
{
  const s = mk();
  s.medical.conditions = [mild];
  const tab = renderLifestyleTabHtml(s, { lifeSub: 'medical' });
  assert.ok(tab.includes('mcb-box'), 'cabinet rendered on the Medical subtab');
  assert.equal((tab.match(/Myopia/g) || []).length, 1, 'named once on the card');
}

console.log('w358 medicine cabinet: 5 cases pass');
