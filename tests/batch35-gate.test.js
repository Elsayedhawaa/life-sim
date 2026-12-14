/* Batch35 gate: the batch34 full gate went red on the main judge test
   doctors-cover-consistency (egy minor: 26 of 36 lab buttons said
   Free under 18). Root: batch34 dropped the price suffix for EVERY
   diagnostic lock, but its own pin only ever covered era locks. A
   test that does not exist yet carries no price; a test that exists
   but is not for this player yet (age floor, sex-specific) keeps its
   price or its Free under 18 label beside the lock reason. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderMedicalAndSurgeriesSubtabHtml } from '../src/ui/views.js';

const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const doctors = (year, age) => {
  const S = createNewLifeState({ country: 'egy', seed: 42 });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.money.cash = 10000000; S.player.age = age;
  return renderMedicalAndSurgeriesSubtabHtml(S);
};

/* 1998 minor: age- and sex-locked tests keep Free under 18 beside
   their lock reason, so all 36 lab buttons carry the label. */
{
  const html = doctors(1998, 12);
  const text = strip(html);
  assert.equal(html.split('· Free under 18<').length - 1, 36,
    '1998 minor: all 36 lab buttons say Free under 18');
  ok(text.includes('Stress Test · Free under 18 Starts at age 18, you are 12'),
    'age-locked test: Free under 18 beside its lock reason');
  ok(text.includes('Mammogram · Free under 18 For women, does not apply to you'),
    'sex-locked test: Free under 18 beside its lock reason');
}

/* 1968 adult and minor: era-locked tests carry no price and no Free
   under 18, only the lock that says when they reach clinics. */
for (const age of [30, 12]) {
  const text = strip(doctors(1968, age));
  ok(text.includes('MRI (Brain) Not in 1968: MRI (Brain) reaches clinics from 1983')
    && !text.includes('MRI (Brain) ·'),
    `1968 age ${age}: era-locked MRI unpriced beside its lock`);
}

console.log('batch35 gate: all cases pass');
