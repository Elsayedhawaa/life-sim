import fs from 'node:fs';import assert from 'node:assert/strict';
/* Player-facing wording: no system voice in these scenes and journal lines (facts unchanged, only the phrasing). */
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const bad=[
 ['src/systems/soulEngine.js',/No visit or travel (booked|is assumed)|is assumed\.'|funded (care|gift|baby)|recorded promise|Recorded a one-year|Recorded funeral contribution|Broke a recorded support promise|No travel or attendance/],
 ['src/data/eventsMoneyHealthCareer.js',/Your Recorded (Collections|Grace)|Recorded Payroll Tax|and the Recorded Loan/],
 ['src/systems/playerTenancy.js',/Recorded (damage repaired|unpaid rent cleared)|No recorded (rental damage|unpaid rent)|recorded rental arrears/],
 ['src/ui/views.js',/Recorded damage ·|No recorded dispute/],
 ['src/systems/recordedDebtPayments.js',/Recorded debt payment/],
 ['src/systems/healthDirectorEngine.js',/game counseling session\. No cure/],
 /* v2.36: entity names and scene copy must not call themselves
    fictional/game — disclosure lives in muted notes, not in names
    that appear inside narrative sentences. */
 ['src/systems/healthDirectorEngine.js',/fictional counseling|Game Emergency Aid|game emergency aid|fictional emergency aid/],
 ['src/systems/narrativeLoans.js',/Fictional loan shop|Game student loan|Narrative loan disbursement/],
 ['src/systems/educationFunding.js',/[Gg]ame student loan|fictional four-year course/],
 ['src/data/eventsMoneyHealthCareer.js',/Fictional game terms|fictional game school|New fictional terms/],
 /* v2.37: institutions carry real names (feeBasis discloses the
    budget is not a quote); no placeholder "Fictional" universities. */
 ['src/data/institutions.js',/"name": "[^"]*Fictional/],
 /* v2.45.x: dismissal cards speak in-world — no "Simulation:" meta or
    legalese. Consequences belong in plain sentences on the card. */
 ['src/data/eventsEmploymentDispute.js',/Simulation:|No automatic extra damages/],
 ['src/data/eventsMoneyHealthCareer.js',/Simulation:/],
];
for(const [f,re] of bad){const m=read(f).match(re);assert.ok(!m,`${f} still has system-voice text: ${m&&m[0]}`);}
console.log('ok v221 plain prose');
