/* Batch19 slice D: simple English, long text cut, illogical choices.
   A button the engine would refuse locks on its face with the plain
   reason and figures (paid habits, staff hire); a role the record rules
   out is not offered (childcare with no child under 12, on both staff
   sites, one builder). Estimates print rounded with "about" (used-car
   new price); exact figures stay only for real charges (rent to sign,
   Egyptian list price). Long paragraphs cut to the facts (estate rules
   said once, parents-home, rent card, mood lines).
   Judge-pinned words kept and named: "same product" (w492), "little
   city work" (w398), used-note "% a year" + condition (w408), staff
   "+ Hire"/"End role" labels (v223), "book value" car label (v494),
   Lifestyle Standard + statement sentence (v676r), sponsor-letter card
   (v676), operation names (v224), Passports & Legal Status (w425),
   signing-money sentence (batch17), "You pay the full price in cash" +
   "goes into what they leave behind" (batch14), settle (happiness).
   Numbers/logic untouched: every lock reads the engine's own gate. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { V1_ACTIVITIES } from '../src/data/megaCareerEduMedical.js';
import { activityAvailability, activityCostLocal, doDailyActivity,
  householdStaffHireGate, householdStaffEligible, toggleHouseholdStaff } from '../src/systems/completeLifeSystems.js';
import { usedListings, usedPriceNote } from '../src/systems/usedCars.js';
import { renderLifeTabHtml, renderPeopleTabHtml, renderRealEstateTabHtml,
  renderWorldTabHtml, renderLifestyleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const life = (birthYear, age, cash = 0, gender) => {
  const S = createNewLifeState({ country: 'egy', birthYear, seed: 3, familyTier: 'middle', ...(gender ? { gender } : {}) });
  ensureExtendedState(S);
  S.year = birthYear + age; S.player.age = age; S.age = age; S.money.cash = cash;
  return S;
};
const btns = (html, action) =>
  [...html.matchAll(new RegExp(`<button([^>]*)data-action="${action}"([^>]*)>([\\s\\S]*?)</button>`, 'g'))]
    .map(m => ({ attrs: m[1] + m[2], disabled: /disabled/.test(m[1] + m[2]),
      label: m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }));

/* ---- Paid habits: locked with figures when the money is not there ---- */
{
  const paid = V1_ACTIVITIES.find(a => (a.costEgp || 0) > 0 && (!a.minAge || a.minAge <= 36));
  const broke = life(1990, 36, 0);
  const cost = activityCostLocal(broke, paid);
  ok(cost > 0, 'paid habit has a price: ' + paid.id + ' ' + cost);
  const gate = activityAvailability(broke, paid);
  ok(!gate.ok && gate.locked === 'money' && /Needs [\d,]+ EGP\. You hold 0 EGP/.test(gate.reason),
    'broke adult habit locks with both figures: ' + gate.reason);
  const r = doDailyActivity(broke, paid.id);
  ok(!r.ok && broke.money.cash === 0, 'engine refuses the same habit, charges nothing');
  const html = renderLifeTabHtml(life(1990, 36, 0), {});
  const acts = btns(html, 'do-activity');
  ok(acts.length > 0 && acts.every(b => b.disabled || /Free/.test(b.label)),
    'broke: every live habit button is free');
  ok(/Needs [\d,]+ EGP\. You hold 0 EGP/.test(html), 'lock reason printed on the card');
  const rich = renderLifeTabHtml(life(1990, 36, 5000000), {});
  ok(btns(rich, 'do-activity').some(b => !b.disabled && /EGP/.test(b.label)),
    'rich: paid habits open');
  /* Child: parents pay, or the button locks. No living parents, no cover. */
  const child = life(2016, 10, 0);
  for (const id of [child.relations.fatherId, child.relations.motherId])
    if (child.people[id]) child.people[id].alive = false;
  const swim = V1_ACTIVITIES.find(a => a.id === 'swim') || paid;
  const cg = activityAvailability(child, swim);
  ok(!cg.ok && /Your parents cannot cover [\d,]+ EGP/.test(cg.reason),
    'child with no parents to pay locks plainly: ' + cg.reason);
  ok(!doDailyActivity(child, swim.id).ok, 'engine agrees for the child');
}

/* ---- Staff: wage locks when cash is short, childcare needs a child ---- */
{
  const broke = life(1990, 36, 0);
  const gate = householdStaffHireGate(broke, 'cleaner', null);
  ok(!gate.ok && /Not enough cash: one month of this wage is [\d,]+ EGP\. You hold 0 EGP/.test(gate.msg),
    'staff gate names wage and cash: ' + gate.msg);
  ok(!toggleHouseholdStaff(broke, 'cleaner', null).ok, 'engine refuses the same hire');
  const html = renderRealEstateTabHtml(life(1990, 36, 0), {});
  const staff = btns(html, 'toggle-staff');
  ok(staff.length > 0 && staff.every(b => b.disabled),
    'broke: every staff hire button locked (' + staff.length + ')');
  ok(staff.every(b => /not enough cash \(you hold 0 EGP\)/.test(b.label)),
    'staff lock reason on every button face');
  ok(!staff.some(b => /Nanny|Childcare/i.test(b.label)),
    'no childcare offered with no child under 12');
  ok(!householdStaffEligible(life(1990, 36, 5000000), 'nanny', null).ok
    && !householdStaffHireGate(life(1990, 36, 5000000), 'nanny', null).ok
    && !toggleHouseholdStaff(life(1990, 36, 5000000), 'nanny', null).ok,
    'childcare gate, quote and engine all read the record');
  const rich = renderRealEstateTabHtml(life(1990, 36, 5000000), {});
  const richStaff = btns(rich, 'toggle-staff');
  ok(richStaff.length > 0 && richStaff.every(b => !b.disabled && /^\+ Hire /.test(b.label)),
    'rich: staff buttons open, pinned Hire labels kept');
  ok(!richStaff.some(b => /Nanny|Childcare/i.test(b.label)),
    'rich but childless: still no childcare button');
}

/* ---- Used cars: rounded estimate, short note, exact list price kept ---- */
{
  const S = life(1990, 36, 5000000);
  const notes = usedListings(S).map(li => usedPriceNote(S, li));
  ok(notes.length > 0, 'used lot has cars');
  const exactAbout = n => [...n.matchAll(/about ([\d][\d,]*)/g)]
    .some(m => { const v = Number(m[1].replace(/,/g, '')); return v >= 10000 && v % 1000 !== 0; });
  ok(notes.every(n => !exactAbout(n)),
    'no exact-pound about figure in used notes: ' + notes[0]);
  ok(notes.every(n => /\d+% a year/.test(n) && /[Cc]ondition/.test(n)),
    'pinned working kept: % a year and condition');
  ok(notes.every(n => n.length < 200), 'used note cut short: ' + Math.max(...notes.map(n => n.length)));
  ok(notes.every(n => !n.includes('book value')), 'book value words gone from the note');
  const html = renderLifestyleTabHtml(life(1990, 36, 0), {});
  ok(!exactAbout(html), 'lifestyle screen: no exact-pound car estimate');
}

/* ---- Long text cut, hard words plain, pinned words kept ---- */
{
  const re = renderRealEstateTabHtml(life(1990, 36, 0), {});
  ok(re.includes('one month setup fee (not back) plus one month deposit (back when you move out)')
    && !re.includes('Keep one more month of rent in cash'),
    'rent card note cut, pinned signing words and exact cash figure kept');
  const people = renderPeopleTabHtml(life(1990, 36, 5000000), {});
  ok(!people.includes('before that is shared out') && !people.includes('would be yours, not theirs'),
    'parents-home paragraph cut');
  const world = renderWorldTabHtml(life(1990, 36, 0), {});
  ok(world.includes('They check your bank money') && !world.includes('solvency')
    && !world.includes('Evaluates'), 'visa desk words plain');
  ok(world.includes('Passports &amp; Legal Status'), 'pinned subtab kept');
  const lifeHtml = renderLifeTabHtml(life(1990, 36, 0), {});
  ok(!lifeHtml.includes('settle line') && !lifeHtml.includes('resting level')
    && !lifeHtml.includes('hardship floor'), 'mood lines plain');
  const src = fs.readFileSync(new URL('../src/systems/businessLegacy.js', import.meta.url), 'utf8');
  ok((src.match(/<summary>Rules for what you leave behind<\/summary>/g) || []).length === 1,
    'estate rules said once in source');
  ok(!src.includes('eligible to inherit') && src.includes('Nobody can inherit'),
    'heir words plain, whole class');
  const market = fs.readFileSync(new URL('../src/data/propertyMarket.js', import.meta.url), 'utf8');
  const refused = market.split('\n').find(l => l.includes('buildRefused:')) || '';
  ok(refused.includes('do not describe the same product') && !refused.includes('mid-rise')
    && refused.length < 200, 'USA build refusal plain, pinned same-product kept');
  const views = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
  ok(views.includes('little city work') && !views.includes('consulting, media, software and other tech'),
    'village car line cut, pinned words kept');
  ok((views.match(/data-action="toggle-staff"/g) || []).length === 1,
    'one staff button builder for both sites');
}
console.log('batch19 simple logic: all ok');
