import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderPassportDocumentHtml } from '../src/ui/documents.js';

/* W129 — Passport Stamps: the booklet's stamp bar becomes the complete
   travel record. LIVED stamps from player-voice journal move lines only,
   trip stamps from durable taken tripPlans, and no stamp ever prints a
   year the record cannot prove. */
const mk = (over = {}) => {
  const s = createNewLifeState({ seed: 77, country: 'usa', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2035; s.player.age = 45;
  s.journal = [];
  s.tripPlans = [];
  Object.assign(s, over);
  return s;
};
const stampsRow = (html) => html.slice(html.indexOf('VISAS &amp; STAMPS:'));

// 1) taken international trip stamps with its recorded year and length
{
  const s = mk();
  s.tripPlans = [
    { id: 't1', destId: 'france', name: 'France (Paris)', country: 'fra', days: 7, status: 'taken', takenYear: 2031, takenMonth: 6, createdYear: 2031 },
    { id: 't2', destId: 'japan', name: 'Japan (Tokyo & Kyoto)', country: 'jpn', days: 10, status: 'taken', takenYear: 2033, takenMonth: 3, createdYear: 2033 }
  ];
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(row.includes('CDG · PARIS · 2031'), 'paris stamp with recorded year');
  assert.ok(row.includes('FRANCE (PARIS) · 7D'), 'recorded trip name + days');
  assert.ok(row.includes('HND · TOKYO HANEDA · 2033'), 'tokyo stamp');
}

// 2) a domestic taken trip earns no stamp (no border was crossed)
{
  const s = mk();
  s.tripPlans = [
    { id: 't1', destId: 'usa_vegas', name: 'Las Vegas & Grand Canyon', country: 'usa', days: 4, status: 'taken', takenYear: 2031, takenMonth: 6, createdYear: 2031 }
  ];
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(!row.includes('LAS VEGAS'), 'domestic trip not stamped');
  assert.ok(!row.includes('JFK · NEW YORK · 2031'), 'no domestic port stamp');
}

// 3) a planned-but-untaken trip earns no stamp
{
  const s = mk();
  s.tripPlans = [
    { id: 't1', destId: 'france', name: 'France (Paris)', country: 'fra', days: 7, status: 'planned', departYear: 2036, departMonth: 1, createdYear: 2035 }
  ];
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(!row.includes('FRANCE (PARIS)'), 'untaken plan not stamped');
}

// 4) migration: current-entry stamp takes the move line's year, never the viewing year
{
  const s = mk();
  s.country = 'deu';
  s.legal.residency = { kind: 'work_visa', country: 'deu', permitName: 'EU Blue Card' };
  recordJournal(s, 'Approved for Germany’s Chancenkarte (6 points)! Arrived in Berlin with 12 months to interview for EU Blue Card roles.', 'visa');
  s.journal[0].year = 2030;
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(row.includes('BER · BRANDENBURG · 2030'), 'entry stamp year from the record');
  assert.ok(!row.includes('BER · BRANDENBURG · 2035'), 'viewing year never claimed');
}

// 5) record evicted: entry stamp prints no year rather than a wrong one
{
  const s = mk();
  s.country = 'deu';
  s.legal.residency = { kind: 'work_visa', country: 'deu', permitName: 'EU Blue Card' };
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(!row.includes('BER · BRANDENBURG · 2035'), 'no fabricated entry year');
  assert.ok(row.includes('BER · BRANDENBURG'), 'port still stamped');
}

// 6) past country: LIVED stamp from a player-voice line; NPC lines never stamp
{
  const s = mk();
  s.country = 'usa';
  s.homeCountry = 'egy';
  recordJournal(s, 'Your sister Mona moved to France — a better role, after her work visa came through.', 'relationship');
  recordJournal(s, 'Moved to United Kingdom through a new sponsored role. Review Passport and household records for the new status.', 'career');
  s.journal[1].year = 2032; // NPC line
  s.journal[0].year = 2028; // player line (recordJournal unshifts, so [0] is the newest)
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(row.includes('LHR · HEATHROW T5 · 2028'), 'UK LIVED stamp from the player line');
  assert.ok(row.includes('LIVED'), 'LIVED kind printed');
  assert.ok(!row.includes('CDG · PARIS · 2032'), "NPC move never stamps");
}

// 7) pilgrimage: no duplicate trip stamp, and its year comes from the taken plan
{
  const s = mk();
  s.credentials.hajjCompleted = true;
  s.tripPlans = [
    { id: 't9', destId: 'hajj_nusuk_std', name: 'Official Nusuk Hajj Package — Makkah, Mina & Arafat', country: 'sau', days: 14, status: 'taken', takenYear: 2029, takenMonth: 6, createdYear: 2029 }
  ];
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(row.includes('NUSUK HAJJ MABROOR'), 'hajj stamp present');
  assert.ok(row.includes('JED · KING ABDULAZIZ · 2029'), 'hajj year from the taken plan');
  assert.ok(!row.includes('OFFICIAL NUSUK HAJJ PACKAGE'), 'pilgrimage plan not double-stamped as a trip');
}

// 8) overflow: more than 10 journeys shows the honest count chip
{
  const s = mk();
  s.tripPlans = [];
  for (let i = 0; i < 12; i++) {
    s.tripPlans.push({ id: 't' + i, destId: 'france', name: 'France (Paris)', country: 'fra', days: 7, status: 'taken', takenYear: 2020 + i, takenMonth: 5, createdYear: 2020 + i });
  }
  const row = stampsRow(renderPassportDocumentHtml(s));
  assert.ok(row.includes('+2 MORE STAMPED JOURNEYS'), 'overflow chip counts the record');
  const count = (row.match(/FRANCE \(PARIS\) · 7D/g) || []).length;
  assert.equal(count, 10, 'stamp cap holds at 10');
}

console.log('w129 passport stamps: all cases pass');
