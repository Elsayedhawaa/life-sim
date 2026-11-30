import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderTicketWalletHtml, renderLifestyleTabHtml } from '../src/ui/views.js';

/* W363 — The Ticket Wallet: each trip plan becomes a boarding-pass stub that
   prints only what the plan holds (destination, departure year and month,
   days, the recorded estimate, visa state, the papers it lists, and the year
   a taken trip was taken). No flight number, airline, gate, seat or departure
   time - the game tracks none of them. */
const mk = () => {
  const s = createNewLifeState({ seed: 33, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40;
  s.tripPlans = [
    { id: 'tp1', destId: 'turkey', name: 'Istanbul & Cappadocia', country: 'tur', costLocal: 38000, days: 7,
      departYear: 2031, departMonth: 6, papers: ['Passport valid 6 months', 'Return ticket'],
      visaNeeded: true, visaLabel: 'Turkish e-Visa', status: 'planned' },
    { id: 'tp2', destId: 'umrah_makkah', name: 'Umrah Pilgrimage', country: 'sau', costLocal: 42000, days: 8,
      departYear: 2030, departMonth: 2, papers: ['Passport valid 6 months'], visaNeeded: true,
      visaLabel: 'Umrah visa', status: 'taken', takenYear: 2030 }
  ];
  return s;
};

{
  const html = renderTicketWalletHtml(mk());
  assert.match(html, /Istanbul/);
  assert.match(html, /2031\/06/, 'departure year and month come from the plan');
  assert.match(html, /7 days/);
  assert.match(html, /38,000/, 'the recorded estimate is printed');
  assert.match(html, /Turkish e-Visa/);
  assert.match(html, /Passport valid 6 months/);
  assert.match(html, /data-action="take-trip"/, 'the take-trip action survives the stub');
  assert.match(html, /class="tkt-stamp"/, 'a taken trip keeps its stamp');
}

{
  const html = renderTicketWalletHtml(mk());
  assert.ok(!/Flight|Airline|Gate|Seat|Boarding time|Departure time/i.test(html), 'no invented flight detail');
}

{
  const s = mk();
  s.tripPlans = [];
  assert.equal(renderTicketWalletHtml(s), '', 'an empty wallet renders nothing rather than a blank stub');
}

{
  const s = mk();
  const html = renderLifestyleTabHtml(s, { lifeSub: 'travel' });
  assert.ok(html.indexOf('tkt-stub') >= 0, 'the wallet renders on Travel & Visa');
}
