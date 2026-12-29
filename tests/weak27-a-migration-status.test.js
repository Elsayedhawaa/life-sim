/* Weak27-A migration status depth.
   Before (measured): asylum/refugee, travel document and re-entry ban
   appeal existed in no file; overstay had no counter and no voluntary
   departure; expiry warned once at six months; reunification teleported
   the household the same click for one fee. Every figure is modelled
   and the lines say so; quote = charge throughout. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  asylumQuote, claimAsylum, asylumAppealQuote, appealAsylumRefusal,
  travelDocumentQuote, applyTravelDocument, hasValidTravelDocument,
  banAppealQuote, appealEntryBan, voluntaryDepartureQuote, leaveVoluntarily,
  familyReunificationQuote, sponsorFamilyReunification,
  tickVisaAndLegalMonthly, processPendingVisaApplications,
  permitRenewalQuote, borderLock,
} from '../src/systems/visaMigrationEngine.js';
import { canLegallyEarnSalary } from '../src/systems/economyEngine.js';
import { canLegallyWorkInCurrentCountry } from '../src/systems/careerEducationEngine.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
function life(country = 'gbr', year = 2026, kind = 'undocumented') {
  const S = createNewLifeState({ country: 'egy', birthYear: year - 35, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 35;
  S.country = country; S.city = 'London';
  S.money.cash = 1e7; S.activeScene = null; S.sceneQueue = [];
  S.legal.passports = [{ country: 'egy', issuedYear: year - 2, expiresYear: year + 8 }];
  S.legal.residency = { kind, country, permitName: kind === 'undocumented' ? 'Expired Status (Overstay)' : 'Work Visa',
    expiresYear: kind === 'work_visa' ? year + 1 : null, expiresMonth: 6,
    graceMonthsLeft: kind === 'grace_period' ? 2 : 0, legalMonths: 0, studentMonths: 0 };
  return S;
}
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);

/* Asylum quote: whole sentence, modelled, era and country gates. */
{
  const S = life();
  assert.equal(asylumQuote(S).line,
    'Claim asylum / protection in United Kingdom: no fee (modelled). A decision in about 6 months (modelled); while it waits you cannot be removed and formal work stays closed, and support of 475 GBP a month is paid (modelled). The modelled chance of protection is 45% (a modelled base rate). Granted protection is a 3-year residence with the right to work and a travel document; it is not citizenship, and travelling back to Egypt would undermine the claim (modelled).');
  assert.equal(asylumQuote(life('sau')).block,
    'Saudi Arabia has no asylum system in this game (modelled): there is no protection desk to claim at here. A sponsor, family route or leaving are the roads on record.');
  assert.equal(asylumQuote(life('sgp')).block,
    'Singapore has no asylum system in this game (modelled): there is no protection desk to claim at here. A sponsor, family route or leaving are the roads on record.');
  assert.equal(asylumQuote(life('gbr', 2026, 'work_visa')).block,
    'A protection claim is for a life with no secure status here. Your Work Visa already lets you stay, so no claim is taken (modelled).');
  assert.equal(asylumQuote(life('gbr', 1975)).waitMonths, 9, 'pre-1980 paper wait is longer (modelled)');
  const fam = life();
  const sp = createPerson(fam, { age: 33, role: 'spouse', nationality: 'gbr', birthYear: 1993 });
  sp.alive = true; sp.residenceCountry = 'gbr'; fam.people[sp.id] = sp; fam.relations.spouseIds = [sp.id];
  assert.equal(asylumQuote(fam).grantChance, 0.55, 'family here raises the modelled chance');
}

/* Claim waits: support paid, no inspection, no hustle; grant = protection
   residence that can legally earn, with a travel document. */
{
  const S = life();
  const cash0 = S.money.cash;
  const r = claimAsylum(S);
  assert.equal(r.msg, 'Protection claim lodged. A decision is due in about 6 months (modelled); you cannot be removed while it waits.');
  assert.equal(S.money.cash, cash0, 'no fee taken for a claim');
  assert.equal(claimAsylum(S).ok, false, 'no second claim while one waits');
  const cash1 = S.money.cash;
  tickVisaAndLegalMonthly(S);
  assert.equal(S.money.cash - cash1, 475, 'support of 475 GBP paid for the waiting month');
  assert.equal(S.legal.residency.overstayMonths, 1, 'overstay counter runs');
  assert.equal(S.legal.deportationCase ?? null, null, 'no inspection while a claim waits');
  const app = S.legal.pendingVisaApplications.find(a => a.kind === 'asylum');
  app.readyMonth = S.year * 12 + S.month; app.grantChance = 1;
  processPendingVisaApplications(S);
  assert.equal(S.legal.residency.kind, 'protection');
  assert.equal(S.legal.residency.permitName, 'British Protection Residence');
  assert.equal(S.legal.residency.expiresYear, 2029, 'three years of protection');
  assert.equal(hasValidTravelDocument(S), true, 'travel document issued with protection');
  assert.equal(canLegallyEarnSalary(S), true, 'protection can legally be paid');
  assert.equal(canLegallyWorkInCurrentCountry(S).allowed, true, 'protection can legally work');
  assert.ok(journalHas(S, 'Your asylum claim was granted. Protection residence in the United Kingdom for three years, with the right to work. A travel document valid for two years was issued with it; it is not your home-country passport and travelling back to Egypt would undermine the protection (modelled). The months count toward settlement.'));
  /* Renewal quote for protection near expiry: 3 more years, modelled fee. */
  S.year = 2029; S.month = 5;
  const q = permitRenewalQuote(S);
  assert.equal(q.ok, true); assert.equal(q.years, 3);
}

/* Refusal: grace, appeal window, two-year bar; appeal quote = charge. */
{
  const S = life();
  claimAsylum(S);
  const app = S.legal.pendingVisaApplications.find(a => a.kind === 'asylum');
  app.readyMonth = S.year * 12 + S.month; app.grantChance = 0;
  processPendingVisaApplications(S);
  assert.equal(S.legal.residency.kind, 'grace_period');
  assert.ok(journalHas(S, 'Your asylum claim in the United Kingdom was refused (modelled). You have 60 days of grace, six months to appeal with a lawyer, and no new claim for two years.'));
  const q = asylumAppealQuote(S);
  assert.equal(q.line,
    `Appeal the refused protection claim with a lawyer for ${q.fee.toLocaleString('en-GB')} GBP (modelled). The modelled chance the refusal is overturned is 35% (a modelled base rate); winning grants the same 3-year protection residence, losing leaves the two-year bar on a new claim standing.`);
  const cash = S.money.cash;
  const r = appealAsylumRefusal(S);
  assert.equal(cash - S.money.cash, q.fee, 'appeal charge equals the quote');
  assert.ok(r.ok === (S.legal.residency.kind === 'protection'), 'appeal outcome matches the record');
  assert.equal(asylumAppealQuote(S).ok, false, 'appeal window closed after deciding');
}

/* Travel document: emergency road abroad on an expired passport;
   border lock reads it, quote = charge. */
{
  const S = life('gbr', 2026, 'work_visa');
  S.legal.passports = [{ country: 'egy', issuedYear: 2018, expiresYear: 2025 }];
  assert.match(borderLock(S), /passport is expired/);
  const q = travelDocumentQuote(S);
  assert.equal(q.line,
    'Consular emergency travel document for 70 GBP (modelled), valid one year, for the journey back to Egypt. It is not a passport renewal and no visa is stamped in it (modelled).');
  const cash = S.money.cash;
  assert.equal(applyTravelDocument(S).ok, true);
  assert.equal(cash - S.money.cash, 70, 'travel document charge equals the quote');
  assert.equal(borderLock(S), '', 'valid travel document clears the passport lock');
  assert.equal(travelDocumentQuote(S).block,
    'You already hold a consular emergency travel document valid to June 2027 (modelled).');
}

/* Ban appeal: first year closed, then named odds, quote = charge,
   one appeal a year. */
{
  const S = life('egy', 2026, 'citizen');
  S.legal.entryBans = { gbr: 2031 };
  S.legal.entryBanStarts = { gbr: 2026 };
  assert.equal(banAppealQuote(S, 'gbr').block,
    'The United Kingdom entry ban cannot be appealed in its first year (modelled); it runs to 2031.');
  S.legal.entryBanStarts = { gbr: 2024 };
  const q = banAppealQuote(S, 'gbr');
  assert.equal(q.appealChance, 0.30);
  assert.match(q.line, /modelled chance it is lifted is 30%/);
  const cash = S.money.cash;
  const r = appealEntryBan(S, 'gbr');
  assert.equal(cash - S.money.cash, q.fee, 'ban appeal charge equals the quote');
  assert.ok(r.ok === !S.legal.entryBans.gbr, 'ban record matches the appeal outcome');
  if (!r.ok) assert.match(banAppealQuote(S, 'gbr').block, /already decided within the last year/);
}

/* Voluntary departure: flight quote = charge, no ban, overstay recorded. */
{
  const S = life();
  S.legal.residency.overstayMonths = 8;
  const q = voluntaryDepartureQuote(S);
  assert.equal(q.line,
    'Leave the United Kingdom for Egypt voluntarily now for a 351 GBP flight (modelled). No entry ban follows a voluntary departure; the 8 months overstayed stay on your record and future desks can ask about them (modelled). Being caught and losing an appeal means deportation and a 5-year ban instead.');
  const r = leaveVoluntarily(S);
  assert.equal(r.ok, true);
  assert.ok((S.ledger || []).some(e => e.label === 'Voluntary departure flight to Egypt' && e.delta === -351),
    'flight charge equals the quote (ledger, before currency conversion home)');
  assert.equal(S.country, 'egy', 'home after voluntary departure');
  assert.equal(S.legal.entryBans?.gbr ?? null, null, 'no entry ban after voluntary departure');
  assert.deepEqual(S.legal.overstayHistory.at(-1),
    { country: 'gbr', months: 8, leftVoluntarily: true, year: 2026, month: 6 });
}

/* Expiry warnings at six, three and one month, once each. */
{
  const S = life('gbr', 2026, 'work_visa');
  S.legal.residency.expiresYear = 2026; S.legal.residency.expiresMonth = 12;
  S.month = 6; tickVisaAndLegalMonthly(S);
  assert.ok(journalHas(S, 'Your Work Visa expires in 6 months. Plan renewal, sponsorship, or leaving before then.'));
  S.month = 9; tickVisaAndLegalMonthly(S);
  assert.ok(journalHas(S, 'Your Work Visa expires in 3 months. Plan renewal, sponsorship, or leaving before then.'));
  S.month = 11; tickVisaAndLegalMonthly(S);
  assert.ok(journalHas(S, 'Your Work Visa expires next month. Renewal is open now; letting it end puts you in the 60 days extra time, then undocumented (modelled).'));
  const before = S.journal.length;
  tickVisaAndLegalMonthly(S);
  assert.equal(S.journal.filter(j => /expires next month/.test(j.text)).length, 1, 'one-month warning said once');
  assert.ok(S.journal.length >= before);
}

/* Reunification waits for a decision; status rechecked at that date;
   refusal returns half the fee. */
{
  const S = life('gbr', 2026, 'work_visa');
  const sp = createPerson(S, { age: 33, role: 'spouse', nationality: 'egy', birthYear: 1993 });
  sp.alive = true; sp.residenceCountry = 'egy'; S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
  const q = familyReunificationQuote(S);
  assert.equal(q.line,
    'Bring your family to live in the United Kingdom: 741 GBP for dependent visas and flights (modelled), a decision in about 3 months (modelled). Your status is checked again at the decision; a refusal returns half the fee (modelled).');
  const cash = S.money.cash;
  const r = sponsorFamilyReunification(S);
  assert.equal(r.msg, 'Family reunification applied for. A decision is due in about 3 months (modelled).');
  assert.equal(cash - S.money.cash, 741, 'reunification charge equals the quote');
  assert.equal(sp.residenceCountry, 'egy', 'nobody teleports before the decision');
  S.month = 9; processPendingVisaApplications(S);
  assert.equal(sp.residenceCountry, 'gbr', 'spouse arrives at the decision');
  /* Refusal road: sponsor loses status while waiting. */
  const T = life('gbr', 2026, 'work_visa');
  const sp2 = createPerson(T, { age: 33, role: 'spouse', nationality: 'egy', birthYear: 1993 });
  sp2.alive = true; sp2.residenceCountry = 'egy'; T.people[sp2.id] = sp2; T.relations.spouseIds = [sp2.id];
  sponsorFamilyReunification(T);
  T.legal.residency.kind = 'undocumented';
  const cashT = T.money.cash;
  T.month = 9; processPendingVisaApplications(T);
  assert.equal(sp2.residenceCountry, 'egy', 'refused reunification moves nobody');
  assert.equal(T.money.cash - cashT, 371, 'half the fee back on refusal (modelled)');
  assert.ok((T.journal || []).some(j => /Family reunification refused: You have no legal status here to sponsor family from/.test(j.text)));
}

console.log('weak27-a migration status: all assertions passed');
