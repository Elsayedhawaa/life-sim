/* ============================================================================
   World Life 2.0 — Education extras (v2.5): school tracks, named scholarships,
   named internships and school/university clubs.

   Scholarship grade and language bars are taken from the old game's
   EDU_SCHOLARSHIPS table (13-data-education.js) wherever it had them.
   Anything marked "modelled" below has no bar in the old game and uses a
   plainly-labelled estimate instead of an invented "real" number.
   Internship pay: the old game stored monthly pay in EGP; the USD figures
   here are converted from those EGP figures at ~48 EGP/USD (modelled).
   Club effects are modelled (small happiness/smarts/health gains).
   ========================================================================== */

/* School tracks by country — the real streams a pupil picks at secondary
   level. Countries without a distinct national stream get the generic
   national / international / vocational set. */
export const SCHOOL_TRACKS = {
  egy: [
    { id: 'egy_science', label: 'Thanaweya Amma: Science', desc: 'Physics, chemistry, biology and maths. The road to medicine, engineering and pharmacy.' },
    { id: 'egy_literary', label: 'Thanaweya Amma: Literary', desc: 'History, geography, languages and philosophy. The road to law, business and media.' },
    { id: 'egy_stem', availableFrom: 2011, label: 'STEM School Track', desc: 'Science, technology, engineering and maths in English at a STEM school. Very competitive entry.' },
    { id: 'egy_igcse', availableFrom: 1988, label: 'British IGCSE / A-Levels', desc: 'Cambridge IGCSE then A-Levels at a British-system school.' },
    { id: 'egy_american', label: 'American Diploma', desc: 'US high-school diploma with SAT / ACT at an American-system school.' },
    { id: 'egy_french', label: 'French Baccalaureate', desc: 'Baccalauréat at a French-language school such as Sainte-Famille or Saint-Marc.' },
    { id: 'egy_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school. Not Thanaweya Amma.' }
  ],
  sau: [
    { id: 'sau_science', label: 'Tawjihi: Science Path', desc: 'Science stream for university admission.' },
    { id: 'sau_literary', label: 'Tawjihi: Literary Path', desc: 'Humanities stream for university admission.' },
    { id: 'sau_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' },
    { id: 'sau_american', label: 'American Diploma', desc: 'US diploma with SAT at an American-system school.' }
  ],
  uae: [
    { id: 'uae_science', label: 'UAE Ministry: Science', desc: 'Science stream for federal university admission.' },
    { id: 'uae_arts', label: 'UAE Ministry: Arts', desc: 'Arts and humanities stream.' },
    { id: 'uae_alevels', label: 'British A-Levels', desc: 'British exams then A-Levels at a British-system school.' },
    { id: 'uae_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' },
    { id: 'uae_american', label: 'American Diploma', desc: 'US diploma with SAT / AP at an American-system school.' }
  ],
  gbr: [
    { id: 'gbr_alevel_science', label: 'A-Levels: Sciences', desc: 'Maths, further maths, physics, chemistry or biology. The road to medicine, engineering and computing.' },
    { id: 'gbr_alevel_humanities', label: 'A-Levels: Humanities', desc: 'History, English, economics, politics or languages.' },
    { id: 'gbr_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma instead of A-Levels.' },
    { id: 'gbr_btec', availableFrom: 1984, label: 'BTEC practical course', desc: 'Practical job certificates alongside or instead of A-Levels.' }
  ],
  usa: [
    { id: 'usa_ap', label: 'AP / Honours', desc: 'Advanced Placement and honours classes, aiming for a high GPA and SAT score.' },
    { id: 'usa_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma programme.' },
    { id: 'usa_standard', label: 'Standard Diploma', desc: 'Regular college-prep diploma.' },
    { id: 'usa_cte', label: 'Career & Technical (CTE)', desc: 'Practical job and technical training alongside the diploma.' }
  ],
  deu: [
    { id: 'deu_gymnasium', label: 'Gymnasium: Abitur', desc: 'Academic Gymnasium leading to the Abitur, the university entrance exam.' },
    { id: 'deu_realschule', label: 'Realschule', desc: 'Intermediate school; can lead on to Fachabitur and applied universities.' },
    { id: 'deu_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' }
  ],
  can: [
    { id: 'can_university', label: 'University Preparation (OSSD)', desc: 'University-stream courses under the provincial diploma.' },
    { id: 'can_college', label: 'College Preparation', desc: 'College-stream courses, more applied.' },
    { id: 'can_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma programme.' },
    { id: 'can_french', label: 'French Immersion', desc: 'Bilingual French-immersion stream.' }
  ],
  aus: [
    { id: 'aus_atar_science', label: 'ATAR: Sciences', desc: 'HSC / VCE science and maths subjects for a high ATAR.' },
    { id: 'aus_atar_humanities', label: 'ATAR: Humanities', desc: 'HSC / VCE humanities subjects for a high ATAR.' },
    { id: 'aus_vet', label: 'Practical job training', desc: 'Practical job training subjects alongside the senior certificate.' },
    { id: 'aus_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma programme.' }
  ],
  nld: [
    { id: 'nld_vwo', label: 'VWO: Pre-University', desc: 'The highest Dutch stream, leading directly to research universities.' },
    { id: 'nld_havo', label: 'HAVO: Applied Sciences', desc: 'Senior general secondary, leading to universities of applied sciences.' },
    { id: 'nld_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' }
  ],
  fra: [
    { id: 'fra_bac_general_science', label: 'Bac Général: Scientifique', desc: 'Maths, physics-chemistry and life sciences specialities.' },
    { id: 'fra_bac_general_letters', label: 'Bac Général: Lettres & Sciences Humaines', desc: 'Humanities, languages, history-geography and philosophy.' },
    { id: 'fra_bac_techno', label: 'Bac Technologique', desc: 'Technological baccalaureate (STMG, STI2D and others).' },
    { id: 'fra_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' }
  ],
  jpn: [
    { id: 'jpn_general', label: 'General Course', desc: 'Standard academic course aiming at the Common University Entrance Exam.' },
    { id: 'jpn_science', label: 'Science & Maths Course', desc: 'Advanced science and maths (Super Science High School style).' },
    { id: 'jpn_vocational', label: 'Practical job course', desc: 'Commercial, industrial or agricultural practical job course.' }
  ],
  ita: [
    { id: 'ita_liceo_classico', label: 'Liceo Classico', desc: 'Latin, Greek and humanities. The classic route to law and letters.' },
    { id: 'ita_liceo_scientifico', label: 'Liceo Scientifico', desc: 'Maths and sciences, the route to medicine, engineering and computing.' },
    { id: 'ita_tecnico', label: 'Istituto Tecnico', desc: 'Technical institute (economic or technological).' },
    { id: 'ita_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' }
  ],
  sgp: [
    { id: 'sgp_science', label: 'GCE A-Levels: Science', desc: 'H2 maths, physics, chemistry or biology.' },
    { id: 'sgp_arts', label: 'GCE A-Levels: Arts', desc: 'H2 humanities, economics and languages.' },
    { id: 'sgp_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma programme.' },
    { id: 'sgp_poly', label: 'Polytechnic Diploma', desc: 'Applied diploma route instead of A-Levels.' }
  ],
  bra: [
    { id: 'bra_general', label: 'Ensino Médio: General', desc: 'Secondary school aiming at the ENEM exam.' },
    { id: 'bra_tecnico', label: 'Ensino Técnico', desc: 'Technical secondary (integrated with a trade certificate).' }
  ],
  ind: [
    { id: 'ind_science', label: 'CBSE: Science (PCM/PCB)', desc: 'Physics, chemistry, maths or biology. The road to JEE / NEET.' },
    { id: 'ind_commerce', label: 'CBSE: Commerce', desc: 'Accountancy, business studies and economics.' },
    { id: 'ind_humanities', label: 'CBSE: Humanities', desc: 'History, political science, geography and languages.' }
  ],
  che: [
    { id: 'che_gymnasium', label: 'Gymnasium: Matura', desc: 'Cantonal Gymnasium leading to the Matura, the university entrance certificate.' },
    { id: 'che_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' },
    { id: 'che_vocational', label: 'Practical job training (EFZ)', desc: 'Swiss route: learn a job by working, with a federal certificate.' }
  ],
  swe: [
    { id: 'swe_natural', label: 'Naturvetenskapsprogrammet', desc: 'Natural science programme, maths, physics, chemistry and biology.' },
    { id: 'swe_social', label: 'Samhällsvetenskapsprogrammet', desc: 'Social science programme, history, civics and languages.' },
    { id: 'swe_economics', label: 'Ekonomiprogrammet', desc: 'Economics programme, business, law and enterprise.' },
    { id: 'swe_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma programme.' }
  ],
  tur: [
    { id: 'tur_science', label: 'Fen Lisesi: Science', desc: 'High school track aiming at the YKS exam for medicine and engineering.' },
    { id: 'tur_anadolu', label: 'Anadolu Lisesi: General', desc: 'Anatolian high school, general academic track with a foreign language.' },
    { id: 'tur_social', label: 'Sosyal Bilimler Lisesi', desc: 'Social sciences high school, history, literature and languages.' },
    { id: 'tur_ib', availableFrom: 1968, label: 'International Baccalaureate (IB)', desc: 'IB Diploma at an international school.' }
  ]
};

/* Four-lives Slice A: a track exists only from its year. Egypt's STEM
   schools opened in 2011, Cambridge IGCSE in 1988, BTEC in 1984 and
   the IB in 1968, so a 1986 Egyptian pupil is not offered a STEM
   track and a 1971 British pupil is not offered BTEC. GCSEs replaced
   O-levels for courses starting in 1986 (first exams 1988): before
   that the British exam is named O-levels. */
export function tracksOpenIn(countryId, year) {
  return (SCHOOL_TRACKS[countryId] || []).filter(tr => !tr.availableFrom || Number(year) >= tr.availableFrom);
}
export function trackOpenIn(track, year) {
  return !!track && (!track.availableFrom || Number(year) >= track.availableFrom);
}
export function britishExamName(year) {
  return Number(year) >= 1988 ? 'GCSEs' : 'O-levels';
}

/* ============================================================================
   TANSIK (Egypt) — real national minimums + modelled per-university spread.
   (v2.7) Elsayed played at 15 and saw the SAME cutoff table at every public
   university (Medicine 91% at Cairo, Alexandria, Ain Shams, Mansoura, ...).
   In real life the cutoffs differ by university and move every year.

   REAL figures (Ministry of Higher Education announcements, reported by
   Ahram Online and CairoScene):
   - 2024 (2024/25 year): Medicine 93.2, Dentistry 92.8, Pharmacy 91.7,
     Physiotherapy 92.2, Engineering 88.65.
   - 2023: Medicine 91.3, Dentistry ~91.0, Pharmacy 89.51, Physiotherapy
     90.12, Engineering 85.0.
   MODELLED (labelled as such in the UI): everything else — other years,
   other majors, and the gap BETWEEN universities. The national minimum is
   the floor; each university sits a little above or below it. In real life
   Mansoura, Alexandria and Cairo sit highest and regional universities
   lowest (top faculties in Cairo/Alexandria sit slightly above regional
   ones); the exact per-university figure here is an estimate, not a
   published number. Yearly movement is a small deterministic drift so the
   table is never identical two years running.
   ========================================================================== */
export const EGY_TANSIK_REAL = {
  2024: { medicine: 93.2, dentistry: 92.8, pharmacy: 91.7, physiotherapy: 92.2, engineering: 88.65 },
  2023: { medicine: 91.3, dentistry: 91.0, pharmacy: 89.51, physiotherapy: 90.12, engineering: 85.0 }
};

/* Per-university spread vs the national minimum, in percentage points.
   MODELLED (see note above). Matched by substring on the university name. */
export const EGY_TANSIK_UNI_DELTA = {
  mansoura: 0.5,
  alexandria: 0.3,
  cairo: 0.2,
  zagazig: 0.1,
  'ain shams': 0.0,
  tanta: -0.4,
  helwan: -0.7,
  assiut: -1.1,
  menoufia: -1.4
};

/* ============================================================================
   SCHOOL SYSTEMS (v2.7) — what each track really is. A track follows the
   SCHOOL, not the pupil's whim: Thanaweya Amma is taught at national
   schools, IGCSE/A-Levels at British-curriculum schools, the American
   Diploma at American-curriculum schools, and so on. Switching systems
   means changing school — with a real cost, a real loss and a real gain —
   never a free button. Every system states its benefit in plain words.
   ========================================================================== */
export const TRACK_SYSTEM_INFO = {
 national:{label:'National system',schoolNoun:'national school',benefit:'Local secondary-school pathway.',cost:'School fees are shown in Schools.',risk:'Your final score affects available university choices.'},
 british:{label:'British school system',schoolNoun:'British-system school',benefit:'GCSE/IGCSE and A-Level pathway.',cost:'School fees are shown in Schools.',risk:'Changing school system can reset your current track.'},
 american:{label:'American school system',schoolNoun:'American-system school',benefit:'US-style secondary diploma pathway.',cost:'School fees are shown in Schools.',risk:'Simplified; real certificate details vary by country.'},
 french:{label:'French school system',schoolNoun:'French-language school',benefit:'French-language secondary pathway.',cost:'School fees are shown in Schools.',risk:'Changing school system can reset your current track.'},
 german:{label:'German school system',schoolNoun:'German school',benefit:'German-language secondary pathway.',cost:'School fees are shown in Schools.',risk:'School certificate details are simplified.'},
 ib:{label:'International Baccalaureate',schoolNoun:'IB school',benefit:'International secondary-diploma pathway.',cost:'School fees are shown in Schools.',risk:'Real subject and certificate requirements are not fully simulated.'},
 stem:{label:'STEM school',schoolNoun:'STEM school',benefit:'Science, technology, engineering and maths focus.',cost:'School fees are shown in Schools.',risk:'Simplified; real entry requirements vary by school.'},
 vocational:{label:'Practical job training',schoolNoun:'technical school',benefit:'Applied and technical subjects.',cost:'School fees are shown in Schools.',risk:'Real trade certificates are not fully simulated.'},
 international:{label:'International school system',schoolNoun:'international school',benefit:'International-school pathway.',cost:'School fees are shown in Schools.',risk:'Confirm your track after changing schools.'}
};

/* Named scholarships. Bars from the old game's EDU_SCHOLARSHIPS table:
   requiresGPA / requiresIELTS / requiresGerman / requiresFrench / requiresWork /
   acceptanceRate are the old game's numbers, kept as-is. minScore is the
   same bar expressed on this game's 0–100 exam scale (GPA x 25, modelled
   conversion, noted here). level: 'undergrad' = before a first degree,
   'postgrad' = needs a completed degree, 'any' = either stage.
   Australia Awards and Türkiye Burslari were not in the old game: their
   bars are modelled estimates, labelled as such. */
export const SCHOLARSHIPS = [
  { id: 'fulbright', availableFrom: 1946, name: 'Fulbright Foreign Student Program', country: 'usa', coverage: 'full', level: 'postgrad', requiresGPA: 3.5, minScore: 88, requiresIELTS: 7.0, acceptanceRate: 0.08, desc: 'Full university fees plus money to live on for study in the USA. J-1 visa: you are expected to return home for two years after.' },
  { id: 'chevening', availableFrom: 1983, name: 'Chevening Scholarship (UK)', country: 'gbr', coverage: 'full', level: 'postgrad', requiresGPA: 3.5, minScore: 88, requiresIELTS: 7.0, requiresWork: 2, acceptanceRate: 0.05, desc: 'UK government scholarship. Full funding for a one-year master’s; recipients are generally expected to return home for two years.' },
  { id: 'daad', availableFrom: 1925, name: 'DAAD Scholarship (Germany)', country: 'deu', coverage: 'full', level: 'postgrad', requiresGPA: 3.3, minScore: 83, requiresGerman: 3, acceptanceRate: 0.15, desc: 'German academic exchange. Full funding plus monthly money to live on.' },
  { id: 'erasmus', availableFrom: 2004, name: 'Erasmus Mundus (EU)', country: 'eu', coverage: 'full', level: 'postgrad', requiresGPA: 3.5, minScore: 88, requiresIELTS: 7.0, acceptanceRate: 0.10, desc: 'EU multi-country master’s programme, studying in two or three European countries. Very prestigious.' },
  { id: 'mext', availableFrom: 1954, name: 'MEXT (Japan)', country: 'jpn', coverage: 'full', level: 'any', requiresGPA: 3.5, minScore: 88, acceptanceRate: 0.12, desc: 'Japanese government scholarship. Includes one year of language preparation before the degree.' },
  { id: 'gates', availableFrom: 2000, name: 'Gates Cambridge Scholarship', country: 'gbr', coverage: 'full', level: 'postgrad', requiresGPA: 3.8, minScore: 95, acceptanceRate: 0.02, desc: 'Full Cambridge funding. Extremely selective.' },
  { id: 'rhodes', availableFrom: 1902, name: 'Rhodes Scholarship (Oxford)', country: 'gbr', coverage: 'full', level: 'postgrad', requiresGPA: 3.8, minScore: 95, requiresLeadership: true, acceptanceRate: 0.03, desc: 'Oxford full scholarship with a leadership focus.' },
  { id: 'eiffel', availableFrom: 1999, name: 'Eiffel Excellence (France)', country: 'fra', coverage: 'full', level: 'postgrad', requiresGPA: 3.5, minScore: 88, requiresFrench: 3, acceptanceRate: 0.10, desc: 'French government scholarship for master’s and PhD study.' },
  { id: 'vanier', availableFrom: 2008, name: 'Vanier Canada Graduate Scholarship', country: 'can', coverage: 'full', level: 'postgrad', requiresGPA: 3.5, minScore: 88, acceptanceRate: 0.10, desc: 'Canadian PhD scholarship.' },
  { id: 'sawiris', availableFrom: 2001, name: 'Sawiris Foundation Scholarship', country: 'egy', coverage: 'full', level: 'undergrad', requiresGPA: 3.7, minScore: 93, reqUni: 'auc', acceptanceRate: 0.05, desc: 'Pays all fees at the American University in Cairo (or a top US university) for outstanding Egyptian students.' },
  { id: 'australia_awards', availableFrom: 2011, name: 'Australia Awards Scholarship', country: 'aus', coverage: 'full', level: 'any', requiresGPA: 3.0, minScore: 75, requiresIELTS: 6.5, acceptanceRate: 0.12, modelled: true, desc: 'Australian government scholarship. Full university fees, living costs and airfare. Bars are estimates.' },
  { id: 'turkiye_burslari', availableFrom: 2012, name: 'Türkiye Burslari Scholarship', country: 'tur', coverage: 'full', level: 'any', requiresGPA: 3.0, minScore: 75, acceptanceRate: 0.15, modelled: true, desc: 'Turkish government scholarship. Full university fees, money to live on, housing and a free year of Turkish language. Bars are estimates.' },
  { id: 'questbridge', availableFrom: 1994, name: 'QuestBridge National College Match', country: 'usa', coverage: 'full', level: 'undergrad', requiresGPA: 3.7, minScore: 93, acceptanceRate: 0.08, modelled: true, desc: 'Full four-year scholarship at a partner college for high-achieving low-income students. Bars are estimates.' },
  { id: 'reach_oxford', availableFrom: 2000, name: 'Reach Oxford Scholarship', country: 'gbr', coverage: 'full', level: 'undergrad', requiresGPA: 3.8, minScore: 95, acceptanceRate: 0.03, modelled: true, desc: 'Full fees and living grant at Oxford for students who cannot study in their home country. Bars are estimates.' },
  { id: 'deutschlandstipendium', availableFrom: 2011, name: 'Deutschlandstipendium', country: 'deu', coverage: 'partial', level: 'any', requiresGPA: 3.4, minScore: 85, acceptanceRate: 0.20, modelled: true, desc: 'Merit money toward living costs; public university fees are already near-free. Bars are estimates.' },
  { id: 'france_excellence_major', availableFrom: 2000, name: 'France Excellence-Major', country: 'fra', coverage: 'full', level: 'undergrad', requiresGPA: 3.7, minScore: 93, requiresFrench: 3, acceptanceRate: 0.10, modelled: true, desc: 'For graduates of French lycées abroad, funding study in France. Bars are estimates.' },
  { id: 'pearson_uoft', availableFrom: 2017, name: 'Lester B. Pearson Scholarship (Toronto)', country: 'can', coverage: 'full', level: 'undergrad', requiresGPA: 3.8, minScore: 95, requiresLeadership: true, acceptanceRate: 0.04, modelled: true, desc: 'Full four-year funding at the University of Toronto. Bars are estimates.' },
  { id: 'study_in_saudi', availableFrom: 2022, name: 'Study in Saudi Scholarship', country: 'sau', coverage: 'full', level: 'any', requiresGPA: 3.2, minScore: 80, acceptanceRate: 0.15, modelled: true, desc: 'Saudi government scholarship: university fees, housing and money to live on. Bars are estimates.' },
  { id: 'kaust', availableFrom: 2009, name: 'KAUST Fellowship', country: 'sau', coverage: 'full', level: 'postgrad', requiresGPA: 3.6, minScore: 90, requiresIELTS: 6.5, acceptanceRate: 0.10, modelled: true, desc: 'Every admitted KAUST master’s and PhD student is fully funded. Bars are estimates.' },
  { id: 'nyuad_aid', availableFrom: 2010, name: 'NYU Abu Dhabi Scholarship', country: 'uae', coverage: 'full', level: 'undergrad', requiresGPA: 3.8, minScore: 95, acceptanceRate: 0.05, modelled: true, desc: 'Full first-degree funding at NYU Abu Dhabi for top students. Bars are estimates.' },
  { id: 'mbzuai', availableFrom: 2019, name: 'MBZUAI Scholarship', country: 'uae', coverage: 'full', level: 'postgrad', requiresGPA: 3.6, minScore: 90, acceptanceRate: 0.12, modelled: true, desc: 'Full university fees, housing and money to live on for AI master’s and PhD study. Bars are estimates.' },
  { id: 'nl_scholarship', availableFrom: 2015, name: 'NL Scholarship', country: 'nld', coverage: 'partial', level: 'any', requiresGPA: 3.2, minScore: 80, acceptanceRate: 0.25, modelled: true, desc: 'First-year grant toward Dutch university fees; it does not cover the full fee. Bars are estimates.' },
  { id: 'dsu_italy', availableFrom: 1991, name: 'DSU Regional Grant (Italy)', country: 'ita', coverage: 'full', level: 'any', requiresGPA: 2.8, minScore: 70, acceptanceRate: 0.35, modelled: true, desc: 'Income-based grant: university fees paid for you plus living support at a public university. Bars are estimates.' },
  { id: 'maeci', undated: 'deliberately undated: no founding year in the data; government/university award of long standing', name: 'MAECI Italian Government Scholarship', country: 'ita', coverage: 'full', level: 'postgrad', requiresGPA: 3.4, minScore: 85, acceptanceRate: 0.15, modelled: true, desc: 'Italian government funding for master’s and PhD study. Bars are estimates.' },
  { id: 'nus_intl', undated: 'deliberately undated: no founding year in the data; government/university award of long standing', name: 'NUS International Undergraduate Scholarship', country: 'sgp', coverage: 'full', level: 'undergrad', requiresGPA: 3.7, minScore: 93, acceptanceRate: 0.06, modelled: true, desc: 'Full subsidised university fees and allowances, with a three-year work bond in Singapore. Bars are estimates.' },
  { id: 'singa', availableFrom: 2008, name: 'SINGA Graduate Award', country: 'sgp', coverage: 'full', level: 'postgrad', requiresGPA: 3.7, minScore: 92, acceptanceRate: 0.08, modelled: true, desc: 'Full PhD funding in science and engineering. Bars are estimates.' },
  { id: 'pec_g', availableFrom: 1965, name: 'PEC-G (Brazil)', country: 'bra', coverage: 'full', level: 'undergrad', requiresGPA: 3.0, minScore: 75, acceptanceRate: 0.25, modelled: true, desc: 'Free first-degree place at a Brazilian public university; living costs are yours. Bars are estimates.' },
  { id: 'pec_pg', availableFrom: 1981, name: 'PEC-PG (Brazil)', country: 'bra', coverage: 'full', level: 'postgrad', requiresGPA: 3.2, minScore: 80, acceptanceRate: 0.20, modelled: true, desc: 'Free place after your first degree plus monthly money to live on. Bars are estimates.' },
  { id: 'iccr', availableFrom: 1950, name: 'ICCR Scholarship (India)', country: 'ind', coverage: 'full', level: 'any', requiresGPA: 3.2, minScore: 80, acceptanceRate: 0.18, modelled: true, desc: 'Indian government scholarship for degree study in India. Bars are estimates.' },
  { id: 'eth_esop', availableFrom: 2007, name: 'ETH Excellence Scholarship (ESOP)', country: 'che', coverage: 'full', level: 'postgrad', requiresGPA: 3.8, minScore: 95, acceptanceRate: 0.04, modelled: true, desc: 'Full university fees and money to live on for an ETH master’s. Bars are estimates.' },
  { id: 'swiss_excellence', availableFrom: 1961, name: 'Swiss Government Excellence Scholarship', country: 'che', coverage: 'full', level: 'postgrad', requiresGPA: 3.7, minScore: 92, acceptanceRate: 0.08, modelled: true, desc: 'PhD and research fellowship funding in Switzerland. Bars are estimates.' },
  { id: 'si_global', availableFrom: 2015, name: 'SI Scholarship for Global Professionals', country: 'swe', coverage: 'full', level: 'postgrad', requiresGPA: 3.5, minScore: 88, requiresWork: 2, acceptanceRate: 0.10, modelled: true, desc: 'Full master’s university fees plus monthly money to live on in Sweden. Bars are estimates.' },
  { id: 'swe_waiver', availableFrom: 2011, name: 'Swedish University Fees Waiver', country: 'swe', coverage: 'partial', level: 'any', requiresGPA: 3.4, minScore: 85, acceptanceRate: 0.20, modelled: true, desc: 'University fee waiver toward university fees; living costs are yours. Bars are estimates.' }

];

/* Era-fitting display name: the Dutch scheme was the Holland Scholarship
   from 2015 and was renamed NL Scholarship in 2023. */
export function scholarshipName(sch, year) {
  if (sch && sch.id === 'nl_scholarship') return (Number(year) || 2026) >= 2023 ? 'NL Scholarship' : 'Holland Scholarship';
  return sch ? sch.name : '';
}

/* Named internships. Company, pay and length come from the old game's
   EDU_INTERNSHIPS table; monthly pay was stored there in EGP and is
   converted here to USD at ~48 EGP/USD (modelled). requiresMajor uses
   this game's MAJORS ids. The last three are real, well-known programmes
   whose pay is a modelled estimate, labelled as such. */
export const INTERNSHIPS = [
  { id: 'cib_intern', availableFrom: 1975, label: 'CIB summer training job', company: 'Commercial International Bank (CIB)', country: 'egy', paid: true, monthlyPayUsd2026: 146, months: 3, requiresMajor: ['business'] },
  { id: 'ms_intern', availableFrom: 2000, label: 'Microsoft Egypt Intern', company: 'Microsoft', country: 'egy', paid: true, monthlyPayUsd2026: 250, months: 3, requiresMajor: ['cs', 'engineering'] },
  { id: 'pwc_intern', availableFrom: 1998, label: 'PwC Audit Intern', company: 'PwC', country: 'egy', paid: true, monthlyPayUsd2026: 167, months: 3, requiresMajor: ['business'] },
  { id: 'vodafone_intern', availableFrom: 1998, label: 'Vodafone Marketing Intern', company: 'Vodafone', country: 'egy', paid: true, monthlyPayUsd2026: 125, months: 3, requiresMajor: ['business', 'media'] },
  { id: 'eva_intern', availableFrom: 1997, label: 'Eva Pharma R&D Intern', company: 'Eva Pharma', country: 'egy', paid: true, monthlyPayUsd2026: 104, months: 3, requiresMajor: ['pharmacy', 'medicine', 'veterinary'] },
  { id: 'oracle_intern', availableFrom: 2000, label: 'Oracle Software Intern', company: 'Oracle', country: 'egy', paid: true, monthlyPayUsd2026: 208, months: 3, requiresMajor: ['cs'] },
  { id: 'un_intern', availableFrom: 1960, label: 'UN Agencies Intern (Cairo)', company: 'United Nations', country: 'egy', paid: true, monthlyPayUsd2026: 313, months: 6, requiresMajor: ['business', 'law', 'education'] }, // real: United Nations founded in 1945; 1960 is the game's first year, stated as the floor
  { id: 'mcit_intern', availableFrom: 1999, label: 'MCIT NTI Training', company: 'Egypt Ministry of Communications (MCIT)', country: 'egy', paid: true, monthlyPayUsd2026: 63, months: 3, requiresMajor: ['cs', 'engineering'] }, // real: Egypt's Ministry of Communications and Information Technology created in 1999
  { id: 'unpaid_ngo', availableFrom: 1960, label: 'NGO volunteer training job', company: 'Various NGOs', country: 'egy', paid: false, monthlyPayUsd2026: 0, months: 2, requiresMajor: [] }, // timeless: NGO volunteering predates the floor; 1960 is the game's first year, not a founding year
  { id: 'law_firm', availableFrom: 2005, label: 'Matouk Bassiouny Law Clerk', company: 'Matouk Bassiouny & Hennawy', country: 'egy', paid: true, monthlyPayUsd2026: 104, months: 3, requiresMajor: ['law'] },
  { id: 'hospital_imtyaz', availableFrom: 1960, label: 'Imtyaz (medical training year)', company: 'Public Hospital', country: 'egy', paid: true, monthlyPayUsd2026: 73, months: 12, requiresMajor: ['medicine', 'dentistry', 'nursing', 'physiotherapy', 'pharmacy'] }, // timeless: the medical internship year predates the floor; 1960 is the game's first year, not a founding year
  { id: 'google_intern', availableFrom: 1998, label: 'Google Software Engineering Intern', company: 'Google', country: 'usa', paid: true, monthlyPayUsd2026: 7000, months: 3, requiresMajor: ['cs', 'engineering'], modelled: true },
  { id: 'goldman_intern', availableFrom: 1960, label: 'Goldman Sachs Summer Analyst', company: 'Goldman Sachs', country: 'usa', paid: true, monthlyPayUsd2026: 5500, months: 3, requiresMajor: ['business'], modelled: true }, // real: Goldman Sachs founded in 1869; 1960 is the game's first year, stated as the floor
  { id: 'airbus_intern', availableFrom: 1970, label: 'Airbus Engineering Intern', company: 'Airbus', country: 'deu', paid: true, monthlyPayUsd2026: 1800, months: 6, requiresMajor: ['engineering', 'architecture'], modelled: true }, // real: Airbus founded in 1970
  /* Two-lives Slice C (2026-12-18): the UAE had no training jobs at all, so a
     student in Abu Dhabi or Dubai saw only locked foreign rows. Pay is
     modelled near the UAE intern figure the pay engine already cites
     (Indeed Dubai 3,793 AED a month, about 1,030 USD). */
  { id: 'adnoc_intern', availableFrom: 1971, label: 'ADNOC summer training job', company: 'ADNOC', country: 'uae', paid: true, monthlyPayUsd2026: 1000, months: 3, requiresMajor: ['engineering', 'business'], modelled: true }, // real: ADNOC founded in 1971
  { id: 'emirates_intern', availableFrom: 1985, label: 'Emirates airline training job', company: 'Emirates', country: 'uae', paid: true, monthlyPayUsd2026: 900, months: 3, requiresMajor: ['business', 'media', 'engineering'], modelled: true }, // real: Emirates founded in 1985
  { id: 'careem_intern', availableFrom: 2012, label: 'Careem product training job', company: 'Careem', country: 'uae', paid: true, monthlyPayUsd2026: 950, months: 3, requiresMajor: ['cs', 'business', 'engineering'], modelled: true }, // real: Careem founded in Dubai in 2012
  { id: 'talabat_intern', availableFrom: 2004, label: 'Talabat operations training job', company: 'Talabat', country: 'uae', paid: true, monthlyPayUsd2026: 850, months: 3, requiresMajor: [], modelled: true }, // real: Talabat founded in 2004
  { id: 'noon_intern', availableFrom: 2016, label: 'Noon commerce training job', company: 'Noon', country: 'uae', paid: true, monthlyPayUsd2026: 900, months: 3, requiresMajor: ['business', 'cs', 'media'], modelled: true } // real: Noon launched in 2016
];

/* Clubs. School clubs are open at ages 6–17, university clubs while
   enrolled at university. Effects are modelled: small, lasting gains to
   happiness, smarts, health or friendships, applied when joining. */
export const CLUBS = [
  { id: 'football', label: 'Football Team', level: 'school', desc: 'School football squad, training twice a week and weekend matches.', effects: { health: 4, happiness: 3 } },
  { id: 'music', label: 'Music Club', level: 'school', desc: 'Choir, orchestra or band practice after school.', effects: { happiness: 4, smarts: 1 } },
  { id: 'debate', label: 'Debate Club', level: 'school', desc: 'Weekly debates and public-speaking practice.', effects: { smarts: 3, happiness: 2 } },
  { id: 'art', label: 'Art Club', level: 'school', desc: 'Drawing, painting and crafts after school.', effects: { happiness: 4, smarts: 1 } },
  { id: 'coding', availableFrom: 1995, label: 'Coding Club', level: 'school', desc: 'Programming and maths puzzles with the computer teacher.', effects: { smarts: 4, happiness: 1 } },
  { id: 'scouts', label: 'Scouts', level: 'school', desc: 'Camping, knots, first aid and weekend hikes.', effects: { health: 3, happiness: 3 } },
  { id: 'chess', label: 'Chess Club', level: 'school', desc: 'Tournaments against other schools.', effects: { smarts: 3, happiness: 1 } },
  { id: 'drama', label: 'Drama & Theatre', level: 'school', desc: 'School plays and drama workshops.', effects: { happiness: 4, smarts: 1 } },
  { id: 'student_union', label: 'Student Union', level: 'university', desc: 'Run for office and organise campus life.', effects: { smarts: 2, happiness: 4 } },
  { id: 'uni_debate', label: 'Debate Team', level: 'university', desc: 'Competitive university debating.', effects: { smarts: 3, happiness: 2 } },
  { id: 'model_un', label: 'Model UN (MUN)', level: 'university', desc: 'Simulate the United Nations and argue world politics.', effects: { smarts: 3, happiness: 3 } },
  { id: 'enactus', label: 'Enactus (Entrepreneurship)', level: 'university', desc: 'Student social-enterprise projects.', effects: { smarts: 3, happiness: 2 } },
  { id: 'sports_team', label: 'University Sports Team', level: 'university', desc: 'Competitive university sport.', effects: { health: 4, happiness: 3 } },
  { id: 'music_band', label: 'University Music Band', level: 'university', desc: 'Campus band, gigs and rehearsals.', effects: { happiness: 4 } },
  { id: 'theater', label: 'Theatre Club', level: 'university', desc: 'University theatre productions.', effects: { happiness: 4 } },
  { id: 'student_paper', label: 'Student Newspaper', level: 'university', desc: 'Write and edit the campus paper.', effects: { smarts: 3, happiness: 1 } },
  /* The campus developer club is Google's, and it has had three names. Source for these exact months (Google Developer Groups Korea,
     the only page found that gives them): https://sites.google.com/view/gdeveloperskorea/gdg-on-campus
       Developer Student Clubs 2019.09 to 2021.08, Google Developer Student Clubs 2021.09 to 2024.08, Google Developer Groups on Campus 2024.09 onwards.
     Egypt chapter presence in those years is NOT sourced, and the club is not gated by country. Before 2019.09 the row does not exist. */
  { id: 'uni_coding', level: 'university', effects: { smarts: 4, happiness: 1 },
    eraNames: [
      { from: [2019, 9], label: 'Developer Student Club (DSC)' },
      { from: [2021, 9], label: 'Google Developer Student Club (GDSC)' },
      { from: [2024, 9], label: 'Google Developer Group on Campus' }
    ],
    desc: 'Campus developer club: apps, hackathons, talks.' },
  { id: 'robotics', availableFrom: 1998, label: 'Robotics Team', level: 'university', desc: 'Build robots and compete nationally.', effects: { smarts: 4, happiness: 2 } },
  { id: 'photography', label: 'Photography Club', level: 'university', desc: 'Photo walks, darkroom and exhibitions.', effects: { happiness: 3 } },
  { id: 'volunteering', label: 'Volunteering', level: 'university', desc: 'Community service and charity work.', effects: { happiness: 4 } },
  { id: 'uni_chess', label: 'Chess Club', level: 'university', desc: 'University chess tournaments.', effects: { smarts: 3, happiness: 1 } },
  { id: 'language_club', label: 'Language Exchange Club', level: 'university', desc: 'Practise foreign languages with native speakers.', effects: { smarts: 3, happiness: 2 } }
];

/* A club as the player sees it in this year and month: its name for the time, or null when it did not exist yet.
   A club with no eraNames is the same in every year. */
export function clubInYear(club, year, month = 1) {
  if (!club) return null;
  /* A school coding club with robots is not a 1986 Egyptian club. */
  if (club.availableFrom && Number(year) < club.availableFrom) return null;
  if (!club.eraNames) return club;
  const now = Number(year) * 12 + Number(month || 1);
  let name = null;
  for (const n of club.eraNames) if (now >= n.from[0] * 12 + n.from[1]) name = n;
  return name ? { ...club, label: name.label } : null;
}
export function clubsOpenIn(level, year, month = 1) {
  return CLUBS.filter(c => c.level === level).map(c => clubInYear(c, year, month)).filter(Boolean);
}
