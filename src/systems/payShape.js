/* Software and tech pay outside the USA. The career tracks price software work as the country's entry wage times a track multiplier (tech 2, software 1.48) times a rung multiplier (up to 7.33). That fits the USA, where a junior developer earns about twice a graduate wage. It does not fit countries where tech pays close to the graduate wage. Published figures (recorded in tests/v221-tech-pay-shape.test.js):
   Italy: junior 25-36k EUR against a 28k entry tier. Germany: junior 42-47k EUR against a 42k entry tier. Japan: typical developer 4M yen at three years' experience against a 3.8M entry tier.
   UK: junior 30-40k GBP, senior 55-65k, tech lead 65-75k, CTO 100k+ against a 28k entry tier (embstalent.co.uk 2025 guide). France: junior 32-46k EUR (vocaneo.com), median junior 45k (fr.talent.com) against a 34k entry tier. Canada: junior 47-64k CAD (glassdoor.ca), all-level software developer median 50 CAD/h and high 79 CAD/h (jobbank.gc.ca) against a 50k entry tier.
   Sweden: software and systems developers median 53,500 SEK a month, P10 39,600, P90 72,600 (SCB 2025 via yrkesstatistik.se/lon/2512/) against a 30k a month (360k a year) entry tier. Australia: entry 80-90k AUD (softwareengineersalary.com), Brisbane junior 60-80k, senior 110-150k, against a 62k entry tier. Netherlands: junior 35-45k EUR, medior 45-65k, senior 70-90k (searchxrecruitment.com) against a 40k entry tier.
   GAME DESIGN (not a real-world figure): for these countries the whole track premium (track multiplier x rung multiplier, minus 1) is multiplied by 0.15 (Italy, Germany, Japan) or 0.2 (UK, France, Canada, Sweden, Australia) or 0.15 (Netherlands). Other countries keep the old shape, as no source was checked for them. Egypt keeps its steep ladder, which matches Egyptian reports (junior 7-12k EGP a month, senior 500k+ a year). */
export const TECH_PAY_TRACKS = ['tech', 'software', 'web_development', 'mobile_app_development', 'cloud_devops_engineer', 'ai_ml', 'ai_automation', 'cybersecurity', 'cybersecurity_analyst', 'data_analyst', 'data_science'];
export const TECH_PREMIUM_SHARE = { ita: 0.15, deu: 0.15, jpn: 0.15, gbr: 0.2, fra: 0.2, can: 0.2, swe: 0.2, aus: 0.2, nld: 0.15, che: 0.5 };

/* Starting pay of nurses and teachers, from published public pay scales. The tracks price them as the country's generic entry wage times 0.78 (nursing) or 0.88 (teaching) times a rung multiplier, which is far under the published start in the countries below:
   Nurse start: USA 66,030 USD (BLS OEWS May 2024, 10th percentile for registered nurses; the median is 97,550, bls.gov/ooh/healthcare/registered-nurses.htm). UK 31,049 GBP (NHS Agenda for Change band 5 entry, 2025/26, nhsemployers.org/articles/pay-scales-202526). Germany 40,976 EUR a year (TVöD P7 step 2, 3,414.69 a month, mein-tvoed.de/tvoed/p7).
   Teacher start: UK 32,916 GBP (England main pay range minimum, September 2025). Australia 90,177 AUD (NSW public schools new graduate, education.nsw.gov.au/teach-nsw/explore-teaching/salary-of-a-teacher; other states pay less).
   Added later: Netherlands nurse and teacher start 45,016 EUR a year (hbo nurse FWG 50 and primary-school LB start of 3,463 a month, times 12 plus 8.33% holiday pay; verdienthoeveel.nl/beroepen/zorg/verpleegkundige/ and ambtenarensalaris.nl/kennisbank/onderwijs/wat-is-het-startsalaris-in-het-onderwijs/). Japan nurse start 3,510,324 JPY (292,527 a month for a university graduate, Japanese Nursing Association 2025 hospital survey via kango-oshigoto.jp/media/article/2659/; bonus not included). Canada teacher start 57,703 CAD (Halton Ontario elementary grid 2025-26, A1 step 0, teacherfinancing.ca/guides/ontario-teacher-pay-scale-a1-to-a4; one board).
   GAME DESIGN: the factor lifts the starting rung to the published figure, then fades to nothing at a rung multiplier of 2.5, so managers and heads are not inflated. Other countries are unchecked and keep the old shape. */
const START_ANCHOR = {
  nursing: { ref: 1, factors: { usa: 66030 / (48000 * 0.78), gbr: 31049 / (28000 * 0.78), deu: 40976 / (42000 * 0.78), nld: 45016 / (40000 * 0.78), jpn: 3510324 / (3800000 * 0.78), bra: 61750 / (38000 * 0.78) } },
  teaching: { ref: 1.18, factors: { gbr: 32916 / (28000 * 0.88 * 1.18), aus: 90177 / (62000 * 0.88 * 1.18), can: 57703 / (50000 * 0.88 * 1.18), nld: 45016 / (40000 * 0.88 * 1.18), bra: 66698 / (38000 * 0.88 * 1.18) } },
};
/* Brazil: statutory floors, not market averages. Nurses (Lei 14.434/2022): R$4,750 a month, planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14434.htm. Public school teachers 2026 (Lei 15.437): R$5,130.63 a month, gov.br/mec/pt-br/assuntos/noticias/2026/janeiro/piso-nacional-do-magisterio-e-fixado-em-r-5-1-mil. GAME DESIGN: x13 for the 13th salary (CLT), giving 61,750 and 66,698 a year. */
/* USA doctors and lawyers, annual targets by rung multiplier (the rung's own multiplier, so the same rung is hit at any era).
   Medicine: intern 71,040 (AAMC PGY-1 mean as of July 2026, via doctorsalaries.org/residency-salary/), resident physician 82,000 (rounded from the AAMC PGY-3 to PGY-6 means of 76,044 to 87,183, same page), specialist 275,930 (BLS physicians and surgeons median, May 2025, bls.gov/ooh/healthcare/physicians-and-surgeons.htm). Rungs above stay on the old line.
   Egypt intern (rung 0): 2,800 EGP a month, 33,600 a year (head of the doctors' syndicate, April 2025, mowagha.com/news105126.html; zadteb.com gives the same for 2025/2026). Egyptian resident and specialist pay is NOT sourced, so those rungs are unchanged.
   Law: junior 99,760 (BLS OEWS lawyers 25th percentile, May 2024, via factanker.com), senior counsel 159,670 (BLS lawyers median, May 2025, bls.gov/ooh/legal/lawyers.htm). GAME DESIGN: the associate-counsel rung is set to 126,000, the geometric mean of those two. Partner rungs stay on the old line. */
/* v396 PILOT PAY. The old shape priced a "Cadet Pilot" at the 48,000 USD entry tier x 2.25 = 108,000 a year, but a real cadet PAYS 115,000 to
   125,000 USD to train (as reported by pilotinq.com; Southwest's own D225 page does not state the range) and the first paid airline job is
   first officer. The entry rung is now First Officer. USA annual targets by rung multiplier (the rung's own multiplier):
   - rung 1 (First Officer): 94,000, ANCHORED: average first-year first-officer pay, Flying Magazine, Nov 2025 (flyingmag.com/regional-airlines-still-matter-why-many-pilots-start-there/). Regional first-year base is 79.57 to 106.66 USD an hour (regionalscope.com/regional-first-officer-pay/).
   - rung 2 (Captain): 198,100, TUNING (not a current BLS figure: it was the 2024 median I read earlier, and the BLS page now shows 232,140 for May 2025, so this is a conservative pick below it).
   - rung 3 (Senior Captain): 280,570, ANCHORED: OEWS mean for airline pilots, copilots and flight engineers, as listed on salarybyoccupation.com (salary/airline-pilots-copilots-and-flight-engineers/).
   - rung 1.5 (Senior First Officer): 140,000, TUNING: sits at the bottom of the 140,000 to 230,000 regional-captain range in the Flying Magazine piece, a step between the two anchors.
   - rung 5 (Chief Pilot): 330,000, TUNING: above the OEWS mean; no source found.
   Outside the USA there is no local source, so each rung keeps the USA ratio (target over the old formula), TUNING. */
const AVIATION_TARGETS = { 1: 94000, 1.5: 140000, 2: 198100, 3: 280570, 5: 330000 };
const AVIATION_PILOT_TARGETS = { 1: 94000, 1.55: 140000, 2.25: 198100, 3.3: 280570 };
const AVIATION_ALL = { aviation: { targets: AVIATION_TARGETS, payMult: 2.25 }, aviation_pilot: { targets: AVIATION_PILOT_TARGETS, payMult: 1.88 } };
const RUNG_TARGET = {
  medicine: { usa: { 0.72: 71040, 1.35: 82000, 2.55: 275930 }, egy: { 0.72: 33600 }, payMult: 1.52 },
  law: { usa: { 0.85: 99760, 1.45: 126000, 2.35: 159670 }, payMult: 1.2 },
};
function anchorBoost(country, trackId, rungMult) {
  const av = AVIATION_ALL[trackId];
  if (av && av.targets[rungMult]) return av.targets[rungMult] / (48000 * av.payMult * rungMult);
  const rt = RUNG_TARGET[trackId];
  const target = rt && rt[country] && rt[country][rungMult];
  if (target) return target / ((country === 'egy' ? 126000 : 48000) * rt.payMult * rungMult);
  const a = START_ANCHOR[trackId];
  const f = a && a.factors[country];
  if (!f) return 1;
  const w = Math.max(0, Math.min(1, (2.5 - (rungMult || 1)) / (2.5 - a.ref)));
  return 1 + (f - 1) * w;
}

/* SECTOR AND ROLE (deploy 17). Of 35 cards on the board, 14 pairs priced to the
   pound: Junior Architect and Junior Data Analyst, Business Analyst and Junior
   Civil Engineer. The reason is that the only inputs were the track multiplier
   and the rung, and those repeat across sectors, so unrelated work came out
   identical. Pay now has three inputs, and this is the order of weight:
     1. the rung (seniority), which already multiplied the number and still does;
     2. the sector, which scales the whole track by the table below;
     3. the role, a small fixed offset per track so two unrelated jobs cannot land
        on the same figure by accident.
   A track anchored to a published figure is left exactly where it was: those
   numbers are sourced in this file and are not ours to nudge. The sector table is
   a GAME BALANCE choice, not a claim about real wages; no source is behind it. */
/* BEFORE YOU REPORT A PAY TIE (second audit pass, deploy 24). Two different
   things look identical on the board and only the arithmetic separates them:
   1. a shared default, which is a real fault, and
   2. two bands a tenth of a percent apart that round to the same whole unit.
   Egypt 1998, measured: Assistant Teacher (teaching 0.88 x 0.85 = 0.7480) and
   Telegraph Operator (0.78 x 1 x 0.96 sector x 0.94 role = 0.7488) both print
   389 a month; Junior Analyst / Teller (1.25734) and Junior Business Analyst
   (1.25832) both print 654. Neither pair shares an input.
   The ties that ARE exact come from the anchored exemption below, which skips
   the sector and role factor wherever a figure is sourced: on a 22-year-old 2020
   board five tech cards share one gross (8,623), at 2030 six share one (38,381).
   That is a chosen exemption, not a default.
   tests/w-b1-screen-copy.test.js recomputes every card from its own band; run it
   before changing a pay number. */
const SECTOR_PAY = { tech: 1.12, finance: 1.10, legal: 1.06, energy: 1.04, health: 1.02, engineering: 1.0, construction: 0.97, general: 0.96, public: 0.95, education: 0.94, logistics: 0.93, media: 0.92, retail: 0.90, hospitality: 0.88 };
const TRACK_SECTOR = [
  ['software', 'tech'], ['web_development', 'tech'], ['mobile_app', 'tech'], ['cloud', 'tech'], ['ai_', 'tech'], ['cyber', 'tech'], ['data_', 'tech'],
  ['finance', 'finance'], ['bank', 'finance'], ['account', 'finance'], ['invest', 'finance'], ['insurance', 'finance'],
  ['law', 'legal'], ['legal', 'legal'],
  ['oil', 'energy'], ['energy', 'energy'],
  ['medic', 'health'], ['nurs', 'health'], ['pharm', 'health'], ['dent', 'health'], ['vet', 'health'], ['therap', 'health'],
  ['engineer', 'engineering'], ['architect', 'engineering'],
  ['construct', 'construction'], ['site', 'construction'], ['real_estate', 'construction'],
  ['teach', 'education'], ['education', 'education'], ['professor', 'education'],
  ['logist', 'logistics'], ['supply', 'logistics'], ['transport', 'logistics'], ['aviation', 'logistics'],
  ['media', 'media'], ['market', 'media'], ['journal', 'media'], ['design', 'media'],
  ['public', 'public'], ['government', 'public'], ['military', 'public'], ['police', 'public'],
  ['hotel', 'hospitality'], ['tourism', 'hospitality'], ['restaurant', 'hospitality'],
  ['retail', 'retail'], ['sales', 'retail'],
];
export function sectorOf(trackId, industry) {
  const t = String(trackId || '').toLowerCase();
  for (const [needle, sector] of TRACK_SECTOR) if (t.includes(needle)) return sector;
  const ind = String(industry || '').toLowerCase();
  return SECTOR_PAY[ind] ? ind : 'general';
}
/* A fixed offset per track, 0.94 to 1.06, from the track's own name: stable across
   runs and saves, and enough that no two unrelated roles tie exactly. */
function roleOffset(trackId) {
  let h = 0;
  for (const ch of String(trackId || '')) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return 0.94 + (h % 13) / 100;
}
function sectorFactor(trackId, industry) {
  return (SECTOR_PAY[sectorOf(trackId, industry)] || 1) * roleOffset(trackId);
}

export function payShape(country, trackId, payMult, rungMult, industry) {
  const raw = (payMult || 1) * (rungMult || 1);
  const boost = anchorBoost(country, trackId, rungMult);
  const share = TECH_PREMIUM_SHARE[country];
  const techShaped = !(share == null || !TECH_PAY_TRACKS.includes(trackId) || raw <= 1);
  const base = techShaped ? (1 + (raw - 1) * share) * boost : raw * boost;
  /* The tech family is anchored everywhere: in the premium countries its figure is
     sourced, and in the USA the raw product is the sourced shape an existing test
     pins. One sector cannot move against itself, so no sector factor there. */
  /* A track with a published figure behind it is left exactly where it was, in
     every country: tech, medicine, law, nursing, teaching, aviation. Its number is
     sourced (or, for the USA tech product, pinned by an existing test), so the
     sector table does not touch it. The factor only shapes the tracks whose pay
     was a bare track x rung product. */
  /* 'business' is the game's wage yardstick, not a job family: stake prices and
     family transfers are sized against it. Moving it moves those, and in a country
     whose entry pay is held up by a statutory floor the shift shows up as a drift
     against the other countries. It stays where it was. (Named exemption, not a
     quiet one: it is one track, and the stake-scale test still guards it.) */
  const sourced = !!(START_ANCHOR[trackId] || RUNG_TARGET[trackId] || AVIATION_ALL[trackId]) || trackId === 'business';
  const anchored = boost !== 1 || techShaped || TECH_PAY_TRACKS.includes(trackId) || sourced;
  return anchored ? base : base * sectorFactor(trackId, industry);
}
/* The pay ratio of moving from one rung to another on a track in this country. */
export function payRatio(country, trackId, payMult, fromRungMult, toRungMult) {
  return payShape(country, trackId, payMult, toRungMult) / payShape(country, trackId, payMult, fromRungMult || 1);
}
