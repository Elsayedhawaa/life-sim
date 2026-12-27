/* ============================================================================
   World Life — ICAO Doc 9303 Biometric e-Passport, Visa Stamp Booklet & Deeds
   - Gold-foil National Coat of Arms Cover Spine + Biometric Chip [─●─]
   - Polycarbonate Guilloche Security Data Page + 44-char 2-line OCR-B MRZ
   - Facing Visa & Immigration Stamp Ledger (real airport codes, Iqama/Schengen/
     B1-B2 foils, Hajj Nusuk entry stamp, Henley Mobility Score & Military Exit)
   - Supports Dual / Multiple Passports side-by-side!
   ========================================================================== */

import { getCountry, formatMoney, instalmentsWord, COUNTRIES, missingCountry } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { businessesLastMonthNet, bookToHousehold } from '../systems/moneyTruth.js';
import { childPocketMoneyMonthly } from '../systems/economyEngine.js';
import { netWorthComponents, netWorthComponentOf, netWorthLines, netWorthChangeBreakdown } from '../core/schema.js';
import { parentsSubjectVerb, parentsWording } from '../core/stateTruth.js';
import { ALL_VACATIONS } from '../data/megaCareerEduMedical.js';
import { renderPortraitSvg } from './portraits.js';
import { renderWorldMapHtml } from './worldMap.js';
import { birthDateText } from './carDocuments.js';

const PASSPORT_SPECS = {
  egy: { cover: '#183D2C', authority: 'MINISTRY OF INTERIOR · CAIRO', visaFree: 52,  coat: 'eagle', arabicTitle: 'جمهورية مصر العربية' },
  sau: { cover: '#124529', authority: 'JAWAZAT · RIYADH',             visaFree: 89,  coat: 'palmswords', arabicTitle: 'المملكة العربية السعودية' },
  uae: { cover: '#162F4F', authority: 'ICP FEDERAL AUTHORITY · ABU DHABI', visaFree: 185, coat: 'falcon', arabicTitle: 'الإمارات العربية المتحدة' },
  gbr: { cover: '#162438', authority: 'HM PASSPORT OFFICE · LONDON',  visaFree: 190, coat: 'crown' },
  usa: { cover: '#18243A', authority: 'U.S. DEPT OF STATE',           visaFree: 188, coat: 'seal' },
  deu: { cover: '#681D2B', authority: 'BUNDESDRUCKEREI · BERLIN',     visaFree: 194, coat: 'eagle' },
  fra: { cover: '#681D2B', authority: 'RÉPUBLIQUE FRANÇAISE · PARIS', visaFree: 194, coat: 'crest' },
  ita: { cover: '#681D2B', authority: 'MINISTERO DEGLI AFFARI ESTERI',visaFree: 194, coat: 'crest' },
  nld: { cover: '#681D2B', authority: 'KONINKRIJK DER NEDERLANDEN',   visaFree: 193, coat: 'crown' },
  can: { cover: '#192638', authority: 'IRCC · OTTAWA',                visaFree: 188, coat: 'maple' },
  aus: { cover: '#173152', authority: 'DFAT · CANBERRA',              visaFree: 189, coat: 'crest' },
  jpn: { cover: '#8A1C22', authority: 'MINISTRY OF FOREIGN AFFAIRS',  visaFree: 194, coat: 'chrysanthemum' },
  sgp: { cover: '#B02E24', authority: 'ICA · SINGAPORE',              visaFree: 195, coat: 'crest' },
  bra: { cover: '#1B3B61', authority: 'POLÍCIA FEDERAL · BRASÍLIA',   visaFree: 173, coat: 'crest' },
  ind: { cover: '#1A2A3E', authority: 'REPUBLIC OF INDIA · MEA',      visaFree: 62,  coat: 'pillar' },
  /* Modelled rows (country-gaps-c): cover colours are the real passport colours
     (Swiss red, Swedish and Turkish burgundy); visaFree counts are modelled
     round figures, no source is claimed. */
  che: { cover: '#C8102E', authority: 'FEDPOL · BERN',                visaFree: 190, coat: 'cross' },
  swe: { cover: '#681D2B', authority: 'POLISEN · STOCKHOLM',          visaFree: 190, coat: 'crown' },
  tur: { cover: '#681D2B', authority: 'NÜFUS VE VATANDAŞLIK · ANKARA', visaFree: 115, coat: 'crescent' }
};

/* Named gap: a passport record whose country has no spec (a stale save code)
   renders as a plain generic booklet, never as a USA passport. All 18 known
   countries have their own row above. */
const PASSPORT_SPEC_UNKNOWN = { cover: '#3A3A3A', authority: 'PASSPORT OFFICE', visaFree: 0, coat: 'crest' };
function passportSpecFor(country) {
  return PASSPORT_SPECS[country] || PASSPORT_SPEC_UNKNOWN;
}
/* Six-lives Slice A: the issuing authority is the one that issued the
   booklet in its issue year. IRCC is a 2015 name; a 1972 Canadian
   booklet was not issued by it. */
export function passportAuthorityFor(country, issuedYear) {
  const y = Number(issuedYear) || 2026;
  const era = {
    can: [[2015, 'IRCC · OTTAWA'], [1993, 'CITIZENSHIP AND IMMIGRATION CANADA · OTTAWA'], [1960, 'DEPT OF EXTERNAL AFFAIRS · OTTAWA']],
    gbr: [[2014, 'HM PASSPORT OFFICE · LONDON'], [2006, 'IDENTITY AND PASSPORT SERVICE · LONDON'], [1960, 'UK PASSPORT AGENCY · LONDON']],
    uae: [[2021, 'ICP FEDERAL AUTHORITY · ABU DHABI'], [1960, 'MINISTRY OF INTERIOR · ABU DHABI']],
    sgp: [[2003, 'ICA · SINGAPORE'], [1960, 'IMMIGRATION DEPARTMENT · SINGAPORE']],
    deu: [[1990, 'BUNDESDRUCKEREI · BERLIN'], [1960, 'BUNDESDRUCKEREI · BONN']],
    aus: [[1987, 'DFAT · CANBERRA'], [1960, 'DEPT OF FOREIGN AFFAIRS · CANBERRA']]
  }[country];
  if (era) return (era.find(([from]) => y >= from) || era[era.length - 1])[1];
  return passportSpecFor(country).authority;
}

const AIRPORT_CODES = {
  egy: 'CAI · CAIRO INTL',
  sau: 'RUH · KING KHALID',
  uae: 'DXB · DUBAI INTL',
  gbr: 'LHR · HEATHROW T5',
  usa: 'JFK · NEW YORK',
  deu: 'BER · BRANDENBURG',
  fra: 'CDG · PARIS',
  ita: 'FCO · FIUMICINO',
  nld: 'AMS · SCHIPHOL',
  can: 'YYZ · TORONTO',
  aus: 'SYD · KINGSFORD',
  jpn: 'HND · TOKYO HANEDA',
  sgp: 'SIN · CHANGI',
  bra: 'GRU · SÃO PAULO',
  ind: 'DEL · INDIRA GANDHI',
  che: 'ZRH · ZÜRICH',
  swe: 'ARN · STOCKHOLM ARLANDA',
  tur: 'IST · ISTANBUL'
};

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderGoldCoatOfArmsSvg(coat = 'eagle') {
  const gold = '#E8C872';
  if (coat === 'palmswords') {
    return `
      <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
        <line x1="24" y1="8" x2="24" y2="27" stroke="${gold}" stroke-width="2.2"/>
        <path d="M24,10 Q14,8 11,16 M24,10 Q34,8 37,16 M24,13 Q15,14 14,21 M24,13 Q33,14 34,21" fill="none" stroke="${gold}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M10,36 L38,24 M38,36 L10,24" stroke="${gold}" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (coat === 'chrysanthemum') {
    return `
      <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
        <circle cx="24" cy="24" r="14" fill="none" stroke="${gold}" stroke-width="1.6"/>
        <circle cx="24" cy="24" r="5" fill="${gold}"/>
        ${Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return `<line x1="24" y1="24" x2="${(24 + Math.cos(a) * 14).toFixed(1)}" y2="${(24 + Math.sin(a) * 14).toFixed(1)}" stroke="${gold}" stroke-width="1.3"/>`;
        }).join('')}
      </svg>
    `;
  }
  if (coat === 'cross') {
    return `
      <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
        <path d="M20,8 L28,8 L28,20 L40,20 L40,28 L28,28 L28,40 L20,40 L20,28 L8,28 L8,20 L20,20 Z" fill="none" stroke="${gold}" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    `;
  }
  if (coat === 'crescent') {
    return `
      <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
        <path d="M32,8 A17,17 0 1,0 32,40 A13.5,13.5 0 1,1 32,8 Z" fill="none" stroke="${gold}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M36,19 L37.6,23 L42,23.2 L38.6,25.8 L39.7,30 L36,27.4 L32.3,30 L33.4,25.8 L30,23.2 L34.4,23 Z" fill="${gold}"/>
      </svg>
    `;
  }
  if (coat === 'crown') {
    return `
      <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
        <path d="M8,34 L12,16 L20,26 L24,12 L28,26 L36,16 L40,34 Z" fill="none" stroke="${gold}" stroke-width="1.8" stroke-linejoin="round"/>
        <line x1="9" y1="39" x2="39" y2="39" stroke="${gold}" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }
  // Heraldic Eagle / Falcon / Royal Crest
  return `
    <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
      <path d="M24,7 L29,14 L41,12 L35,25 L38,37 L24,33 L10,37 L13,25 L7,12 L19,14 Z" fill="none" stroke="${gold}" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="19" y="18" width="10" height="12" rx="2" fill="none" stroke="${gold}" stroke-width="1.5"/>
      <line x1="24" y1="18" x2="24" y2="30" stroke="${gold}" stroke-width="1.2"/>
    </svg>
  `;
}

function buildMrzLines(passCountryCode, player, docNo, issuedYear, expiresYear, seed) {
  const cc = String(passCountryCode || missingCountry().toUpperCase()).toUpperCase().padEnd(3, '<').slice(0, 3);
  const fam = String(player.familyName || 'CITIZEN').toUpperCase().replace(/[^A-Z]/g, '');
  const giv = String(player.firstName || 'PLAYER').toUpperCase().replace(/[^A-Z]/g, '');
  const line1Body = `P<${cc}${fam}<<${giv}`;
  const line1 = line1Body.padEnd(44, '<').slice(0, 44);

  /* THE STRIP READS THE PLAYER'S OWN BIRTH DATE. It used to invent a month and a day from the seed, so the strip
     said 20 August 1970 while the printed line above it said 25 December 1970: one record, two answers, on one
     page. The printed line reads birthYear/birthMonth/birthDay, so the strip reads them too, and the seed only
     stands in when the state genuinely holds no month or day. */
  const hasBirthYear = Number(player.birthYear) > 0;
  const bm = Number(player.birthMonth);
  const bd = Number(player.birthDay);
  /* A FIELD THE RECORD DOES NOT HOLD PRINTS AS A FILLER, NOT AS A GUESS. ICAO's own filler is '<', and the
     printed line beside the strip says "n/a" for the same missing value, so the page and the strip agree on
     what is unknown instead of agreeing on an invented date. */
  const yyBirth = hasBirthYear ? String(player.birthYear).slice(-2) : '<<';
  const mmBirth = (hasBirthYear && bm >= 1 && bm <= 12) ? String(bm).padStart(2, '0') : '<<';
  const ddBirth = (hasBirthYear && bd >= 1 && bd <= 31) ? String(bd).padStart(2, '0') : '<<';
  const sex = player.gender === 'f' ? 'F' : 'M';
  const hasExpiry = Number(expiresYear) > 0;
  const yyExp = hasExpiry ? String(expiresYear).slice(-2) : '<<';
  const expDate = hasExpiry ? `${yyExp}${mmBirth}${ddBirth}` : '<<<<<<';
  /* THE CHECK DIGITS ARE COMPUTED, NOT TYPED. The 7, the 4, the 8 and the trailing 06 were literals sitting in
     the positions ICAO 9303 reserves for checksums, so the strip looked authoritative and verified nothing.
     Weights run 7,3,1 over the field; digits count as themselves, letters as 10 to 35, and '<' as 0. */
  const icaoCheck = (field) => {
    const w = [7, 3, 1];
    let sum = 0;
    for (let i = 0; i < field.length; i++) {
      const ch = field[i];
      const v = ch === '<' ? 0 : /[0-9]/.test(ch) ? Number(ch) : (ch.charCodeAt(0) - 55);
      sum += v * w[i % 3];
    }
    return String(sum % 10);
  };
  /* A record with no number prints no number, here or on the page: the strip carries the ICAO filler instead. */
  const cleanDoc = String(docNo || '').replace(/[^A-Z0-9]/g, '').slice(0, 9).padEnd(9, '<');
  const birthField = `${yyBirth}${mmBirth}${ddBirth}`;
  const personalField = '<<<<<<<<<<<<<<';
  const line2Body = `${cleanDoc}${icaoCheck(cleanDoc)}${cc}${birthField}${icaoCheck(birthField)}${sex}${expDate}${icaoCheck(expDate)}${personalField}${icaoCheck(personalField)}`;
  const line2 = `${line2Body}${icaoCheck(line2Body)}`.slice(0, 44);
  return [line1, line2];
}

/* v2.13 Worker 3 — compact drawn passport booklet(s): the player's own
   passport as a small book, one per passport held. Drawn HTML/CSS only, no
   image file. Shows the country, the ink portrait, full name, year of
   birth and birthplace, issue/expiry years, and every citizenship held.
   The passport record is { country, issuedYear, expiresYear } — it has NO
   number field, so no number is shown here (none is invented). The full
   ICAO data-page spread with its derived document number still renders
   below, unchanged. */
export function renderPassportVisualHtml(S) {
  /* Weak11-E: a bare old-save passport record with no country on it
     threw Unknown country and took the World tab down; only records
     naming a real country draw a booklet. */
  const heldPassports = (S.legal.passports || []).filter(pp => pp && COUNTRIES[pp.country]);
  const passports = heldPassports.length
    ? heldPassports
    : [{ country: S.homeCountry, issuedYear: S.year, expiresYear: S.year + 7 }];
  const citizenshipNames = (S.legal.citizenships || [S.homeCountry])
    .map(c => getCountry(c).name).join(', ');
  const booklets = passports.map(pp => {
    const passCountry = getCountry(pp.country);
    const spec = passportSpecFor(pp.country);
    const expired = Number(pp.expiresYear) > 0 && pp.expiresYear <= S.year;
    let coverColor = spec.cover;
    if (pp.country === 'gbr' && pp.issuedYear < 2020) coverColor = '#681D2B';
    return `
      <div class="wl-passport-visual" style="display:grid;grid-template-columns:150px 1fr;border:1.5px solid rgba(20,20,19,0.34);border-radius:12px;overflow:hidden;margin-bottom:10px;background:#FCF9F2;color:#26221B;box-shadow:0 8px 20px -10px rgba(20,20,19,0.18)">
        <div style="background:${coverColor};color:#E8C872;padding:12px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px">
          ${renderGoldCoatOfArmsSvg(spec.coat)}
          <div style="font-size:0.75rem;font-weight:800;letter-spacing:0.06em;color:#F8E6B0">${esc(passCountry.name.toUpperCase())}</div>
          <div style="font-size:0.75rem;letter-spacing:0.16em;font-weight:800;opacity:0.9">PASSPORT</div>
          ${expired ? `<span style="font-size:0.75rem;font-weight:800;padding:2px 7px;border-radius:4px;background:#B42318;color:#FFF">EXPIRED</span>` : ''}
        </div>
        <div style="padding:10px 14px;display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">
          <div style="padding:3px;background:#FFF;border:1px solid rgba(20,20,19,0.22);border-radius:10px">
            ${renderPortraitSvg(S.player, 64, { isMilitaryActive: S.legal.military?.status === 'active_duty' })}
          </div>
          <div class="ps-info" style="flex:1;min-width:200px">
            <div style="font-size:0.75rem;font-weight:800;color:#6B6257;letter-spacing:0.08em">PASSPORT HOLDER</div>
            <div style="font-size:1rem;font-weight:800">${esc(S.player.fullName || `${S.player.firstName || ''} ${S.player.familyName || ''}`.trim())}</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:4px 12px;margin-top:6px;font-size:0.8rem">
              <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">BORN</span><strong>${S.player.birthYear || 'n/a'} · ${esc(S.homeCity || '')}</strong></div>
              <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">NATIONALITY</span><strong>${esc(passCountry.adjective)}</strong></div>
              <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">ISSUED → EXPIRES</span><strong class="figs">${pp.issuedYear || 'n/a'} → ${pp.expiresYear || 'n/a'}</strong></div>
              <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">ISSUING AUTHORITY</span><strong style="font-size:0.75rem">${esc(passportAuthorityFor(pp.country, pp.issuedYear))}</strong></div>
            </div>
            <div style="margin-top:6px;font-size:0.8rem"><span style="font-size:0.75rem;font-weight:800;color:#6B6257">CITIZENSHIPS HELD: </span><strong>${esc(citizenshipNames)}</strong></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
  return `
    <div style="margin-bottom:6px">
      <h3 style="margin:0 0 6px;font-size:0.95rem">Your passport${passports.length > 1 ? `s (${passports.length})` : ''}</h3>
      ${booklets}
    </div>
  `;
}

/* v412 (mine, disclosed): the spread pins a cream background but used to inherit the theme text
   color, so Dark turned the identity fields cream-on-cream. The container now pins the same ink
   as the compact booklet above (wl-passport-visual), one declaration, no Dark-only branch.
   Follow-up: the EXPIRED stamp and the expiry dates pin #B42318 on the cream page (Dark's salmon
   text-bad was 2.3 and 3.1 contrast); #B42318 on #FDECEB / #FCF9F2 is about 6:1. */
export function renderPassportDocumentHtml(S) {
  /* Weak11-E: a bare old-save passport record with no country on it
     threw Unknown country and took the World tab down; only records
     naming a real country draw a booklet. */
  const heldPassports = (S.legal.passports || []).filter(pp => pp && COUNTRIES[pp.country]);
  const passports = heldPassports.length
    ? heldPassports
    : [{ country: S.homeCountry, issuedYear: S.year, expiresYear: S.year + 7 }];

  const hostCountry = getCountry(S.country);
  const res = S.legal.residency;
  const touristVisas = S.legal.touristVisas || [];

  /* Collect authentic passport stamps from residency, Hajj/Umrah, tourist visas & home border */
  const stamps = [];

  /* v350 W129 — Passport Stamps: the stamp bar becomes the complete travel
     record. Design calls, disclosed:
     1) MIGRATIONS are read from the journal's player-voice move lines only
        ("Moved to …", "Landed in …", "Arrived in …", "! Relocated to …",
        "Returned permanently to …", a Chancenkarte approval). NPC lines
        ("Your sister Mona moved to …") never match — they do not open with
        those first-person verbs. A country earns a LIVED stamp only when a
        matching line names it; if the 350-line journal cap evicted the
        line, no stamp is printed rather than a fabricated one.
     2) TAKEN TRIPS come from the durable S.tripPlans record (status
        'taken'). A trip stamps only when its destination country differs
        from the country the player lives in NOW — the plan record does not
        store residence-at-booking, so this rule can never stamp a provably
        domestic trip; the converse edge (a domestic trip taken before a
        later migration) can over-stamp, and is accepted and disclosed here.
        Pilgrimage plans are skipped — the Hajj/Umrah stamp records them.
     3) YEAR HONESTY: the current-entry and pilgrimage stamps previously
        printed the VIEWING year, a date the record cannot prove. Entry now
        uses the latest matching move line's year and pilgrimage the taken
        plan's takenYear; when the record is gone the stamp prints no year
        instead of a wrong one. */
  const W129_MOVE_LINE = /^(Moved to |Landed in |Arrived in |Returned permanently to |Approved for .+Chancenkarte)|! Relocated to /;
  const w129MoveLineFor = (countryId) => {
    const nm = getCountry(countryId).name;
    return (S.journal || []).find(e => e && typeof e.text === 'string' && W129_MOVE_LINE.test(e.text) && e.text.includes(nm)) || null;
  };
  const W129_PILG_KIND = new Map(ALL_VACATIONS.filter(v => v.pilgrimage).map(v => [v.id, v.pilgrimage]));
  const w129TakenPilgrimage = (kind) => (S.tripPlans || []).find(p => p && p.status === 'taken' && W129_PILG_KIND.get(p.destId) === kind) || null;

  /* NO ORIGIN STAMP. This bar is the record of what happened to the booklet, and a birth is not a passport
     event: the stamp printed his birth year with the home country's airport code as its port, so on a booklet
     issued 1993 it read "CAI · CAIRO INTL · 1970 ORIGIN REGISTERED", 23 years before the book existed. The
     data page already carries the date and place of birth, so nothing is lost by leaving it off here. */
  /* Past countries lived in, in catalog order, before the current entry. */
  for (const cid of Object.keys(COUNTRIES)) {
    if (cid === S.homeCountry || cid === S.country) continue;
    const mv = w129MoveLineFor(cid);
    if (!mv) continue;
    stamps.push({
      port: AIRPORT_CODES[cid] || `${getCountry(cid).flagCode} INTL`,
      kind: 'LIVED',
      year: mv.year || null,
      color: '#9D174D',
      rot: -2
    });
  }
  if (S.country !== S.homeCountry) {
    const mv = w129MoveLineFor(S.country);
    stamps.push({
      port: AIRPORT_CODES[S.country] || `${hostCountry.flagCode} ENTRY`,
      kind: res.permitName ? res.permitName.slice(0, 22).toUpperCase() : 'ENTRY ADMITTED',
      year: mv ? (mv.year || null) : null,
      color: '#186A47',
      rot: 2
    });
  }
  if (S.credentials?.hajjCompleted) {
    const hp = w129TakenPilgrimage('hajj');
    stamps.push({
      port: 'JED · KING ABDULAZIZ',
      kind: 'HAJJ MABROOR',
      year: hp ? (hp.takenYear || null) : null,
      color: '#124529',
      rot: -2
    });
  } else if ((S.credentials?.umrahCount || 0) > 0) {
    const up = w129TakenPilgrimage('umrah');
    stamps.push({
      port: 'MED · MADINAH INTL',
      kind: `UMRAH PILGRIM (×${S.credentials.umrahCount})`,
      year: up ? (up.takenYear || null) : null,
      color: '#124529',
      rot: 3
    });
  }
  /* THE FOIL'S OWN DATE DECIDES WHAT IT SAYS. A visitor visa printed VISA VALID → <year> for as long as the
     record held it, so a 1994 UK foil that expired in 1996 still read as a live visa in 1997. A foil whose
     expiry has passed now reads VISA EXPIRED and stays in the bar as history; the four slots go to live foils
     first, then to the expired ones. A foil the record gives no expiry for is not called expired. */
  const w129FoilLive = (tv) => !(Number(tv.expiresYear) > 0) || Number(tv.expiresYear) > S.year;
  const w129Foils = touristVisas.slice().sort((a, b) => {
    const la = w129FoilLive(a) ? 1 : 0, lb = w129FoilLive(b) ? 1 : 0;
    if (la !== lb) return lb - la;
    return (Number(b.expiresYear) || 0) - (Number(a.expiresYear) || 0);
  });
  for (const tv of w129Foils.slice(0, 4)) {
    /* Weak11-C: an old foil with no region label or expiry on the record
       still prints as a visitor visa; it must not crash the booklet. */
    stamps.push({
      port: `${String(tv.regionLabel || 'Visitor visa').toUpperCase()} CONSULATE`,
      kind: Number(tv.expiresYear) > 0
        ? (w129FoilLive(tv) ? `VISA VALID → ${tv.expiresYear}` : `VISA EXPIRED → ${tv.expiresYear}`)
        : 'VISA STAMPED',
      year: tv.issuedYear,
      color: '#9A3412',
      rot: -2
    });
  }
  /* Taken trips: one stamp per journey, oldest first, capped so the bar
     stays a bar; the overflow chip counts what the record still holds. */
  const w129Trips = (S.tripPlans || [])
    .filter(p => p && p.status === 'taken' && p.country && p.country !== S.country && !W129_PILG_KIND.has(p.destId))
    .sort((a, b) => ((a.takenYear || 0) * 12 + (a.takenMonth || 0)) - ((b.takenYear || 0) * 12 + (b.takenMonth || 0)));
  const W129_TRIP_CAP = 10;
  const w129ShownTrips = w129Trips.slice(-W129_TRIP_CAP);
  w129ShownTrips.forEach((p, i) => {
    stamps.push({
      port: AIRPORT_CODES[p.country] || `${getCountry(p.country).flagCode} INTL`,
      kind: `${String(p.name || 'TRIP').toUpperCase().slice(0, 20)} · ${p.days || '?'}D`,
      year: p.takenYear || null,
      color: '#155E75',
      rot: i % 2 === 0 ? 2 : -3
    });
  });
  const w129TripOverflow = w129Trips.length - w129ShownTrips.length;

  const spreads = passports.map((pp, pIdx) => {
    const passCountry = getCountry(pp.country);
    const spec = passportSpecFor(pp.country);
    const expired = Number(pp.expiresYear) > 0 && pp.expiresYear <= S.year;
    let coverColor = spec.cover;
    if (pp.country === 'gbr' && pp.issuedYear < 2020) {
      coverColor = '#681D2B'; // Pre-Brexit burgundy UK passport!
    }
    const icaoCode = pp.country === 'uae' ? 'ARE' : String(pp.country || missingCountry()).toUpperCase().slice(0, 3);
    const isBiometric = pp.issuedYear >= 2007;
    /* THE RECORD'S NUMBER OR NOTHING. This used to build a number out of the save's seed and print it as
       PASSPORT NO. while the comment above said no number is invented. A number the save does not hold is not
       printed; the engine writes the real one at creation. */
    const docNo = String(pp.number || pp.docNo || '').replace(/[^A-Z0-9]/g, '');
    const [mrz1, mrz2] = buildMrzLines(icaoCode, S.player, docNo, pp.issuedYear, pp.expiresYear, S.seed + pIdx);

    /* A DOCUMENT PRINTS A HOLD, NEVER A PERMISSION. "EXIT PERMIT CLEARED" was a
       dateless, eventless stamp that flipped silently with the conscription
       status, so the booklet could say travel was cleared for a player who is
       under a hold the moment the status changes. The stamp now exists only
       when travel is NOT permitted and it names the status that holds him; when
       travel is cleared the passport says nothing, because the Education tab's
       military row owns that fact and explains it. */
    const milHold = S.legal.military?.applicable && pp.country === S.homeCountry && !S.legal.military.travelPermitted
      ? `TRAVEL HOLD${S.legal.military.status ? ` · ${String(S.legal.military.status).replace(/_/g, ' ').toUpperCase()}` : ''}`
      : null;

    return `
      <div class="passport-spread" style="display:grid;grid-template-columns:180px 1fr;border:1.5px solid rgba(20,20,19,0.34);border-radius:14px;overflow:hidden;margin-bottom:14px;box-shadow:0 10px 26px -10px rgba(20,20,19,0.18);background:#FCF9F2;color:#26221B">
        <!-- LEFT PANEL: GOLD-FOIL EMBOSSED NATIONAL E-PASSPORT COVER -->
        <div style="background:${coverColor};color:#E8C872;padding:14px 12px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;border-right:2px solid rgba(0,0,0,0.28)">
          <div>
            <div style="font-size:0.75rem;letter-spacing:0.14em;font-weight:800;opacity:0.9">${spec.arabicTitle ? 'PASSPORT · جواز سفر' : 'PASSPORT'}</div>
            ${spec.arabicTitle ? `<div style="font-size:0.75rem;font-weight:700;margin-top:2px">${esc(spec.arabicTitle)}</div>` : ''}
            <div style="font-size:0.76rem;font-weight:800;letter-spacing:0.06em;margin-top:2px;color:#F8E6B0">${esc(passCountry.name.toUpperCase())}</div>
          </div>

          <div style="margin:8px 0">
            ${renderGoldCoatOfArmsSvg(spec.coat)}
          </div>

          <div style="width:100%">
            ${/* v670 - NO VISA-FREE COUNTER ON A 1997 BOOKLET. The count comes from a published passport index, and there was no
                   such index before 2006; printing "52 VISA-FREE" on a 1997 Egyptian passport is a modern number on an old
                   document. Before 2006 the booklet says only what it was: machine readable, or a paper booklet. */''}
            ${S.year >= 2006 ? `<div style="font-family:'JetBrains Mono',monospace;font-size:0.75rem;padding:3px 6px;border-radius:5px;background:rgba(0,0,0,0.24);color:#F8E6B0;margin-bottom:5px">
              GLOBAL MOBILITY: <strong>${spec.visaFree}</strong> VISA-FREE
            </div>` : ''}
            ${isBiometric ? `
              <div style="display:inline-flex;align-items:center;gap:4px;border:1.2px solid #E8C872;padding:1px 7px;border-radius:3px;font-size:0.75rem;font-weight:800;letter-spacing:0.08em">
                <span>─●─</span><span>BIOMETRIC ICAO</span>
              </div>
            ` : `<div style="font-size:0.75rem;opacity:0.75">MACHINE READABLE</div>`}
          </div>
        </div>

        <!-- RIGHT PANEL: POLYCARBONATE GUILLOCHE DATA PAGE + MRZ + STAMPS -->
        <div style="display:flex;flex-direction:column;justify-content:space-between;background-image:repeating-radial-gradient(circle at 85% 25%, rgba(29,53,87,0.035) 0, rgba(29,53,87,0.035) 1px, transparent 1px, transparent 9px)">
          <div style="padding:12px 15px">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(20,20,19,0.14);padding-bottom:6px;margin-bottom:10px;flex-wrap:wrap;gap:6px">
              <div class="mono" style="font-size:0.75rem;font-weight:800;letter-spacing:0.08em;color:#524C43">
                TYPE <strong>P</strong> · CODE <strong>${esc(passCountry.flagCode)}</strong>${docNo ? ` · PASSPORT NO. <strong style="color:#141413">${esc(docNo)}</strong>` : ''}
              </div>
              <span class="doc-stamp doc-stamp-${expired || res.kind === 'undocumented' ? 'bad' : res.kind === 'grace_period' ? 'warn' : 'good'}"${expired || res.kind === 'undocumented' ? ' style="color:#B42318;background:#FDECEB"' : ''}>
                ${expired ? 'PASSPORT EXPIRED' : esc((res.permitName || 'CITIZEN').toUpperCase().slice(0, 26))}
              </span>
            </div>

            <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">
              <div style="position:relative;padding:3px;background:#FFF;border:1px solid rgba(20,20,19,0.22);border-radius:10px">
                ${renderPortraitSvg(S.player, 68, { isMilitaryActive: S.legal.military.status === 'active_duty' })}
              </div>

              <div class="ps-datagrid" style="display:grid;grid-template-columns:repeat(3, minmax(110px, 1fr));gap:6px 12px;flex:1">
                <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">${spec.arabicTitle ? 'SURNAME / اللقب' : 'SURNAME'}</span><strong style="font-size:0.82rem">${esc((S.player.familyName || '').toUpperCase())}</strong></div>
                <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">${spec.arabicTitle ? 'GIVEN NAMES / الاسم' : 'GIVEN NAMES'}</span><strong style="font-size:0.82rem">${esc((S.player.firstName || '').toUpperCase())}</strong></div>
                <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">NATIONALITY</span><strong style="font-size:0.82rem">${esc(passCountry.adjective.toUpperCase())}</strong></div>
                <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">DATE &amp; PLACE OF BIRTH</span><strong class="figs" style="font-size:0.78rem">${esc(birthDateText(S))} · ${esc(S.homeCity.toUpperCase())}</strong></div>
                <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">DATE OF ISSUE / EXPIRY</span><strong class="figs" style="font-size:0.78rem${expired ? ';color:#B42318' : ''}">${pp.issuedYear || 'n/a'} → ${pp.expiresYear || 'n/a'}</strong></div>
                <div><span style="display:block;font-size:0.75rem;font-weight:800;color:#6B6257">ISSUING AUTHORITY</span><strong style="font-size:0.75rem">${esc(passportAuthorityFor(pp.country, pp.issuedYear))}</strong></div>
              </div>
            </div>

            <!-- VISA FOILS & INKED BORDER ENTRY STAMPS BAR -->
            <div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(20,20,19,0.16);display:flex;flex-wrap:wrap;gap:7px;align-items:center">
              <span class="mono" style="font-size:0.75rem;font-weight:800;color:#6B6257">VISAS &amp; STAMPS:</span>
              ${stamps.map(st => `
                <span style="display:inline-flex;flex-direction:column;padding:2px 8px;border:1.4px solid ${st.color};border-radius:5px;color:${st.color};font-family:'JetBrains Mono',monospace;font-size:0.75rem;font-weight:800;transform:rotate(${st.rot}deg);background:rgba(255,255,255,0.65)">
                  <span>${esc(st.port)}${st.year ? ` · ${st.year}` : ''}</span>
                  <span style="font-size:0.75rem;opacity:0.86">${esc(st.kind)}</span>
                </span>
              `).join('')}
              ${w129TripOverflow > 0 ? `
                <span class="figs" style="font-size:0.75rem;font-weight:800;color:#6B6257;padding:2px 4px">+${w129TripOverflow} MORE STAMPED JOURNEYS</span>
              ` : ''}
              ${milHold ? `
                <span style="padding:2px 7px;border:1.4px dashed #B42318;border-radius:4px;font-family:'JetBrains Mono',monospace;font-size:0.75rem;font-weight:800;color:${S.legal.military.travelPermitted ? '#186A47' : '#B42318'}">
                  ${milHold}
                </span>
              ` : ''}
            </div>
          </div>

          <!-- AUTHENTIC 2-LINE ICAO DOC 9303 MACHINE READABLE ZONE (MRZ) -->
          <div class="ps-mrz" style="background:#F2EDE2;border-top:1px solid rgba(20,20,19,0.16);padding:7px 14px;font-family:'JetBrains Mono',monospace;font-size:0.75rem;letter-spacing:0.09em;line-height:1.35;color:#1F1E1C;overflow-x:auto">
            <div>${esc(mrz1)}</div>
            <div>${esc(mrz2)}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
  /* v2.13 Worker 3 — drawn world map + compact passport booklet(s) first,
     then the existing ICAO data-page spreads, unchanged. */
  return `${renderWorldMapHtml(S)}${renderPassportVisualHtml(S)}${spreads}`;
}

export function renderMarriageContractHtml(S, contract) {
  if (!contract) return '';
  const cObj = getCountry(contract.country || S.country);
  const isArab = ['egy', 'sau', 'uae'].includes(contract.country);
  const title = isArab ? 'MARRIAGE CONTRACT · وثيقة عقد الزواج' : 'OFFICIAL CERTIFICATE OF MARRIAGE';

  return `
    <div class="doc-contract ${isArab ? 'doc-contract-arab' : ''}">
      <div class="doc-contract-header">
        <span class="doc-kicker">${esc(cObj.name.toUpperCase())} CIVIL &amp; PERSONAL STATUS REGISTRY · ${contract.year}</span>
        <h4>${title}</h4>
      </div>
      <div class="doc-contract-parties">
        <strong>${esc(S.player.fullName)}</strong>
        <span>&amp;</span>
        <strong>${esc(contract.spouseName)}</strong>
      </div>
      <div class="doc-contract-terms">
        <div><span>Ceremony</span><strong>${esc(contract.venueLabel)}</strong></div>
        ${contract.shabkaGrams > 0 && isArab ? `<div><span>Gold Shabka</span><strong class="figs">${contract.shabkaGrams}g 21K${contract.engagementGoldPaidLocal > 0 ? ` · paid ${esc(formatMoney(contract.engagementGoldPaidLocal, contract.engagementCountry || contract.country))}` : ''}</strong></div>` : ''}
        ${/* Weak18-C: the contract prints the figures as agreed, in the money
             they were agreed in. The live obligation converts with the
             household after a move; printing that converted number under
             the contract country's currency re-labelled it. When the two
             differ, both are shown: agreed first, today's equivalent after. */''}
        ${(() => { const orig = contract.originalMoney; const moneyCountry = contract.moneyCountry || contract.country;
          const line = (label, key) => { const agreed = orig && orig[key] > 0 ? orig[key] : contract[key]; const agreedCountry = orig && orig[key] > 0 ? orig.country : moneyCountry;
            if (!(agreed > 0)) return '';
            const equiv = moneyCountry !== agreedCountry && contract[key] > 0 ? ` · ${esc(formatMoney(contract[key], moneyCountry))} in today's money` : '';
            return `<div><span>${label}</span><strong class="figs">${esc(formatMoney(agreed, agreedCountry))}${equiv}</strong></div>`; };
          return line('Prompt Mahr (مقدم)', 'mahrPrompt') + line('Deferred Mahr (مؤخر)', 'mahrDeferred')
            + (contract.country === 'egy' ? `<div><span>Qa'ima Inventory (قائمة المنقولات)</span><strong>${contract.qaimaSigned ? `Signed (${esc(formatMoney(orig?.qaimaValueLocal > 0 ? orig.qaimaValueLocal : contract.qaimaValueLocal, orig?.qaimaValueLocal > 0 ? orig.country : moneyCountry))})` : 'Waived'}</strong></div>` : '');
        })()}
        ${!isArab ? `<div><span>Agreement</span><strong>${contract.prenupSigned ? 'Prenup recorded' : 'Shared-asset agreement'}</strong></div>` : ''}
      </div>
    </div>
  `;
}

/* v676q3 - WHAT ELSE MOVED YOUR CASH THIS MONTH. The slip is the settlement's bill: its total is the settlement's net, and
   the month can also have money in or out that the settlement never posted (a company dividend, an inheritance, a deposit
   returned to a tenant, something the player bought, money moved out of savings). Each of those is named here as its own
   stored amount, so the total plus these lines is the month's cash movement. A category with no plain name falls back to the
   row's own label, so nothing is ever folded into an unnamed remainder. */
const OUTSIDE_GROUP = {
  shopping: 'Things you bought',
  investment: 'Investments you bought or sold',
  bank: 'Money moved between your own accounts',
  loan: 'Loan payments you made yourself',
  business: 'Business money you moved yourself',
  car: 'Car costs you paid',
  health: 'Health costs you paid',
  education: 'School and study costs you paid',
  travel: 'Travel you paid for',
  gift: 'Gifts you gave',
  fees: 'Fees you paid',
  housing: 'Housing you paid for yourself',
  tenant_deposit: 'A deposit you returned to a tenant',
  general: 'Other payments you made'
};
/* The book's own spelling of a shop name: an em dash reads as a comma. Module scope so the slip's note and the lines it sits under
   resolve a shop name by the same rule. */
function bookName(s) { return String(s || '').split(' — ').join(', ').trim(); }

/* v676ai - ONE SHOP NAME, PLACED. Hoisted out of computeMonthlyStatement so the slip's own note can find the shop a stored line
   names by exactly the rule the line was built with. */
function placedShopFor(shops, named) {
  const raw = String(named || '');
  const rateSuffix = /^(.*?) (\([^()]* at [\d.]+\))$/.exec(raw);
  const coreName = rateSuffix ? rateSuffix[1] : raw;
  const suffix = rateSuffix ? ` ${rateSuffix[2]}` : '';
  const list = Array.isArray(shops) ? shops : [];
  const shop = list.find(b => bookName(b.name) === bookName(coreName))
    || list.find(b => bookName(`${b.name}, ${b.city || ''}`) === bookName(coreName));
  const place = shop ? String(shop.city || '').trim() : '';
  const placeSaid = place && bookName(coreName).toLowerCase().includes(place.toLowerCase());
  return { shop, label: `${bookName(coreName)}${placeSaid || !place ? '' : `, ${place}`}${suffix}` };
}

/* v676bf - A SHOP THAT COST MONEY AND SOLD NOTHING SAYS WHY, UNDER ITS OWN COST LINE. The slip printed four business cost lines
   and three revenue lines on one month, so a shop appeared on the cost side alone and a player reads that as a shop that costs
   money and earns none. The line below the cost says what the shop's own record says, and only when it sold nothing: it is read
   from the shop, never inferred from the figures, and it never guesses. When the record says none of these things the slip prints
   nothing extra, because a sentence invented to fill the gap would be worse than the silence it replaces. */
export function shopSilentNote(biz) {
  if (!biz || typeof biz !== 'object') return '';
  const when = (y, m) => (Number(y) > 0 && Number(m) > 0 ? ` in ${Number(m)}/${Number(y)}` : '');
  const sold = String(biz.deathCause || '') === 'sold' || Number(biz.soldYear) > 0;
  if (sold) return `sold${when(biz.soldYear, biz.soldMonth)}; the costs above are the tail of it`;
  if (biz.dead) return `closed${when(biz.deadYear, biz.deadMonth)}; nothing was sold`;
  /* NOBODY WAS IN IT. The case that actually happens on his save: owner-managed with his own hours at zero, or no manager and no
     staff, so the shop sold nothing because there was nobody to sell it. Read from the roster and the owner's hours, and when the
     month wrote stock off, the waste is named in the shop's own money. */
  const staff = Array.isArray(biz.staff) ? biz.staff.filter(e => e && !e.left && !e.quit) : [];
  const nobodyIn = (biz.ownerManaged === true && !(Number(biz.ownerHoursPerWeek) > 0)) || (!biz.manager && staff.length === 0);
  if (nobodyIn) {
    const spoil = Math.round(Number(biz.lastPL && biz.lastPL.spoilage) || 0);
    return `nobody was working there${spoil > 0 ? `; ${formatMoney(spoil, biz.figuresCurrency || biz.country)} of stock spoiled` : ''}`;
  }
  /* OPEN AND EMPTY. The shelf is the record of what it had to sell, and shelfWarning carries the days of cover the shop has left
     when the game has already worked them out. */
  const units = Object.values(biz.shelf || {}).reduce((n, v) => n + (Number(v) || 0), 0);
  const warn = biz.shelfWarning && typeof biz.shelfWarning === 'object' ? Number(biz.shelfWarning.days) : NaN;
  if (units <= 0 || Number.isFinite(warn)) {
    const cover = Number.isFinite(warn) && warn >= 0
      ? `, ${warn === 1 ? '1 day' : `${Math.round(warn * 10) / 10} days`} of trade left`
      : '';
    return `open, but nothing was on the shelves${cover}`;
  }
  return '';
}

export function computeMonthlyStatement(S) {
  /* v380 - a zero housing or living line reads "0 EGP", never "-0 EGP" (number honesty; design call mine, parent-approved). */
  const sum = S.money.lastMonthSummary || { income: 0, tax: 0, housing: 0, living: 0, debt: 0, support: 0, net: 0 };
  /* v676h - ONE ROW, ONE UNIT (parent ruling, 5 Dec 2026). A month booked before the shops' books were converted carries a
     shop's takings as the shop's own figure under the household's label: 5/1998 printed Manchester's revenue as 3,324 EGP where
     its takings that month were 3,324 GBP, while the same shop's costs on the same statement were converted. The revenue rows
     now convert the same way the costs do, at the month's rate, and print the rate beside the figure exactly as a converted
     line written by the settlement does. A row that already names its rate was written converted and is left alone, so a month
     booked after the change keeps its own figures, and the conversion changes nothing but what the statement prints: no cash,
     no net worth and no stored summary is rewritten. */
  /* v676ai / v676ak - EVERY LINE THAT NAMES A SHOP SAYS WHERE IT IS. One revenue line read "Business revenue: Hawaa Specialty" and
     the biggest running-cost line on the same statement read "Hawaa Specialty: running costs", while their siblings named
     Manchester, Edinburgh and Alexandria: a player with more than one shop could not tell which shop the money came from or went
     to. The name carries the city when the stored name does not, the shop is found by its name or by the name-plus-city the line
     carries (never by a prefix, which would match the parent shop for both), and two shops never share one label. This is a
     display transform, the same rule v676h set for the conversion: a month settled before this change keeps its stored labels and
     still prints the place here, and no stored summary is rewritten. */
  const shops = (S.career && Array.isArray(S.career.businesses) ? S.career.businesses : []).filter(b => b && !b.dead);
  const placedShop = (named) => placedShopFor(shops, named);
  let revenueDelta = 0;
  const parts = (Array.isArray(sum.incomeParts) ? sum.incomeParts.slice() : []).map(p => {
    const raw = String(p.label || '');
    if (!raw.startsWith('Money taken in by the business: ')) return p;
    const named = raw.slice('Money taken in by the business: '.length);
    const { shop, label: placed } = placedShop(named);
    const label = `Money taken in by the business: ${placed}`;
    const book = shop ? (shop.figuresCurrency || shop.country || S.country) : null;
    if (!shop || !book || book === S.country || / at [\d.]+\)$/.test(raw)) return { ...p, label };
    const amount = Math.round(Number(p.amount) || 0);
    const home = Math.round(convertCurrency(amount, book, S.country, S.year));
    if (home === amount) return { ...p, label };
    revenueDelta += home - amount;
    const rate = convertCurrency(1, book, S.country, S.year);
    return { ...p, amount: home, label: `${label} (${formatMoney(amount, book)} at ${rate.toFixed(4)})` };
  });
  const isMinor = S.player.age < 18;
  // v2.7: minors never run the adult monthly settlement, so their recurring
  // income — pocket money from their parents, paid once a year — would
  // otherwise be invisible here even though it is in their ledger. Show it
  // as its monthly rate, labelled as yearly-paid, so the statement always
  // names where a schoolboy's money comes from.
  /* v225 - THE BUSINESS BLOCK PRINTS COSTS ONLY, AND ITS ROW IS THE SUM OF ITS OWN LINES.
     Until now the row printed the recorded business living figure, which for a business abroad was in the business's own money,
     so the row could be smaller than the lines printed under it and a balancing line had to credit the difference inside the
     cost block. Months settled from here on carry bizHomeMoney, and for those the lines carry the converted running costs, the
     row is their sum to the unit, and money that came back to him is income (printed above), never a credit among the bills.
     A statement stored before this change has no flag and prints exactly what it printed before, figure for figure. */
  const bizHome = sum.bizHomeMoney === true;
  const bizTruth = !bizHome ? null : (() => {
    const biz = Math.round(Number(sum.livingBusiness) || 0);
    const lines = [];
    const byName = new Map();
    for (const b of (S?.career?.businesses || [])) if (b && b.name && !byName.has(b.name)) byName.set(b.name, b);
    for (const r of businessesLastMonthNet(S).perBusiness) {
      if (!r || !r.hasPL) continue;
      const amount = Math.round(bookToHousehold(S, Number(r.costs) || 0, r.book));
      if (amount <= 0) continue;
      /* v676bf - only a shop that sold nothing gets the line, and only when its own record says why. */
      const note = Number(r.revenue) > 0 ? '' : shopSilentNote(byName.get(r.name));
      lines.push({ name: r.name || 'A business', amount, note });
    }
    const costs = lines.reduce((n, l) => n + l.amount, 0);
    return { biz, lines, costs, credit: Math.max(0, Math.round(costs - biz)), extra: Math.max(0, Math.round(biz - costs)) };
  })();
  /* v676q4 - A MONTH BOOKED BEFORE v225 HAS NO FLAG, AND ITS COST BUCKET IS BOOK MONEY WHILE ITS NET IS HOME MONEY.
     v225 fixed the settlement for months settled from then on and said an older month "prints exactly what it printed before".
     What it printed was a balancing line: 5/1998 stored livingBusiness 29,768 (Manchester 4,678 + Edinburgh 3,315 in pounds,
     Alexandria and the main shop in Egyptian pounds) against a net of 103,430 that the settlement had built from the same four
     shops converted. The block printed its lines converted (66,053 including each shop's tax), so the row could not be their
     sum, and one credit line inside it - "Company money that came back to you this month +36,285" - carried two faults at
     once: 34,270 of pounds read as Egyptian pounds, and the 2,015 of business tax the lines already include, printed a second
     time as the tax line. The slip then needed "Other settled items -16,318" to reach the stored net (34,270 - 17,952 of
     converted revenue). The stored buckets are not rewritten and the wallet is not clawed back: the cost side is now read the
     way the revenue side already is (v676h), each shop's own figures converted once at the month's rate with the rate printed
     beside the figure, so the row is the sum of its lines and the net is the stored net. A month whose shops are all at home
     converts to itself, so nothing but a month with a shop abroad moves. */
  const recordedBiz = Number(sum.livingBusiness);
  const legacyShops = bizHome ? null : (() => {
    const lines = [];
    const byName = new Map();
    for (const b of (S?.career?.businesses || [])) if (b && b.name && !byName.has(b.name)) byName.set(b.name, b);
    for (const r of businessesLastMonthNet(S).perBusiness) {
      if (!r || !r.hasPL) continue;
      const book = r.book || S.country;
      const rawCosts = Math.round(Number(r.costs) || 0);
      const rawTax = Math.round(Number(r.tax) || 0);
      const costs = bookToHousehold(S, rawCosts, book);
      const tax = bookToHousehold(S, rawTax, book);
      if (costs <= 0 && tax <= 0) continue;
      /* v676bf's line belongs to the shop, not to the shape of the block: a shop that sold nothing still says why under its own
         cost line, read from its record exactly as the post-v225 block reads it. The waste it names stays in the shop's own
         money, because that is the book it was charged in, and the row above it names that same book figure beside the rate. */
      lines.push({ name: r.name || 'A business', book, rawCosts, costs, tax, note: Number(r.revenue) > 0 ? '' : shopSilentNote(byName.get(r.name)) });
    }
    return {
      lines,
      costs: lines.reduce((n, l) => n + l.costs, 0),
      rawCosts: lines.reduce((n, l) => n + l.rawCosts, 0),
      tax: lines.reduce((n, l) => n + l.tax, 0)
    };
  })();
  /* The test is the bucket itself: when the stored business living figure is the shops' costs read at home, the month was booked
     in home money and prints exactly as it printed before. It is only a month where the bucket and the shops' own records disagree
     that has the fault, and only that month is read from the shops instead. With no settled shop month to read, or no stored
     bucket to compare, the old print stands. */
  const bizLegacy = legacyShops && legacyShops.lines.length > 0 && Number.isFinite(recordedBiz)
    && Math.abs(Math.round(recordedBiz) - legacyShops.rawCosts) <= 1
    && Math.abs(legacyShops.rawCosts - legacyShops.costs) > 1 ? legacyShops : null;
  /* The tax line keeps the stored bucket whenever the shops cannot be read for it (a month whose last settled P&L is another
     month, or a save with no shop record at all): the line then prints the same figure it always printed, and the out side below
     uses that same figure, so a month with nothing to convert cannot move by a unit. */
  const legacyTax = bizLegacy && bizLegacy.tax > 0 ? bizLegacy.tax : (Number(sum.businessTax) || 0);
  const legacyBizBook = bizLegacy
    ? (Number.isFinite(recordedBiz) ? Math.round(recordedBiz) : Math.round(bizLegacy.costs + bizLegacy.tax))
    : 0;
  let incomeTotal = sum.income + revenueDelta + (bizTruth ? bizTruth.credit : 0);
  if (isMinor) {
    const pm = childPocketMoneyMonthly(S);
    if (pm > 0) {
      parts.unshift({ label: `Pocket money from your parents (${formatMoney(pm, S.country)}/month, paid once a year)`, amount: pm });
      incomeTotal += pm;
    }
  }
  // Minors have no settlement net (no bills are charged to them): the net
  // shown is just their own income for the month.
  /* v592 - THE TOTAL IS THE SUM OF THE LINES ABOVE IT. April 1997 printed Total income 444,012 and the bills under it, then a
     net 971 above what those lines come to: the 971 was home service charges, settled every month and never given a row. The
     charge has its row now, and the net is computed from the rows, so a settled item without a row can never hide inside a
     total again. Anything the settlement carries that still has no row prints as its own line rather than moving the total. */
  const serviceCharge = Math.round(Number(sum.service) || 0);
  /* Batch13: property tax and home insurance have their own rows, like service charges. */
  const propTax = Math.round(Number(sum.propTax) || 0);
  const propIns = Math.round(Number(sum.propIns) || 0);
  /* Money sinks (upkeep reserve, wealth fees, family help, giving,
     extra spending as income grew, business reserve) each carry their own row, so
     the carrying cost of wealth never hides in the remainder. */
  const moneySinks = (Array.isArray(sum.moneySinks) ? sum.moneySinks : [])
    .map(l => ({ label: String(l.label || 'Money sink'), amount: Math.round(Number(l.amount) || 0), detail: String(l.detail || '') }));
  const sinkTotal = Math.round(Number(sum.sinkTotal) || moneySinks.reduce((n, l) => n + l.amount, 0));
  /* v225 - the cost side carries the full running costs, and the credit above carries what came back: the two cancel, so
     the net below does not move by a unit. A statement without the flag adds nothing here. */
  /* P4 item 4 - a held deposit is cash in, and it is not income: it has its own row and it is counted in the net cashflow. */
  const depositHeld = Math.round(Number(sum.depositHeld) || 0);
  /* v676q4 - the business part of the household's living bucket is replaced by the converted shop costs, so this side is home
     money line for line and the tax prints once (the lines above carry costs only now). */
  const printedOut = bizLegacy
    ? legacyTax + (Number(sum.housing) || 0) + (Number(sum.living) || 0) - legacyBizBook + bizLegacy.costs
      + (Number(sum.support) || 0) + (Number(sum.debt) || 0) + serviceCharge + propTax + propIns + sinkTotal
    : (Number(sum.businessTax) || 0) + (Number(sum.housing) || 0) + (Number(sum.living) || 0) + (bizTruth ? bizTruth.credit : 0)
      + (Number(sum.support) || 0) + (Number(sum.debt) || 0) + serviceCharge + propTax + propIns + sinkTotal;
  const printedNet = Math.round(incomeTotal + depositHeld - printedOut);
  /* v676q4 - the stored net is the settlement's own home-money figure, so a month whose cost side is read in home money does not
     add the revenue conversion to it a second time (that double count was 17,952 on 5/1998). */
  const remainder = isMinor ? 0 : bizLegacy
    ? Math.round((Number(sum.net) || 0) - printedNet)
    : Math.round((Number(sum.net) || 0) + revenueDelta - printedNet);
  const netTotal = printedNet + remainder;
  /* v676q3 - the rows that moved his cash in this month and were not the settlement's. One stored amount per group. */
  const outside = (() => {
    const groups = new Map();
    const named = [];
    /* A month whose settlement rows carry no tag (a save from before v676q) cannot say which rows the settlement posted from a
       tag, so it names nothing rather than naming the whole settlement as "outside": the same "not known" rule settlementCashNet
       uses. Two things it can still say, and does. The settlement writes its own rows under its own category, so those are the
       bill and every other cash row this month is money that moved outside it. And a month booked in its shops' own money moved
       more cash than the bill counts (the rows posted the shops' book figures, the slip prints them in his money, and the
       difference has no home on the bill): 5/1998 posted 119,748 where the slip totals 103,430, so 16,318 is named here, in
       words, rather than left for him to find in his balance. Total plus this note is the cash his balance actually moved. */
    const tagged = (Array.isArray(S.ledger) ? S.ledger : []).some(r => r && r.account === 'cash' && r.month === S.month && r.year === S.year && r.settlement === true);
    if (!tagged && !bizLegacy) return [];
    const skip = (r) => (tagged ? r.settlement === true : (r.category === 'monthly_settlement' || r.category === 'tenant_deposit'));
    for (const r of (Array.isArray(S.ledger) ? S.ledger : [])) {
      if (!r || r.account !== 'cash' || r.month !== S.month || r.year !== S.year || skip(r)) continue;
      const amount = Math.round((Number(r.delta) || 0) * 100) / 100;
      if (!amount) continue;
      const label = String(r.label || '');
      if (r.category === 'family' || /^Deposit returned/.test(label)) { named.push({ label, amount, count: 1 }); continue; }
      const name = OUTSIDE_GROUP[String(r.category || '')] || label;
      const cur = groups.get(name) || { label: name, amount: 0, count: 0 };
      cur.amount = Math.round((cur.amount + amount) * 100) / 100;
      cur.count += 1;
      groups.set(name, cur);
    }
    const items = named.concat([...groups.values()]).filter(i => i.amount !== 0);
    if (!tagged) {
      const postedByBill = (Array.isArray(S.ledger) ? S.ledger : [])
        .filter(r => r && r.account === 'cash' && r.month === S.month && r.year === S.year && skip(r))
        .reduce((n, r) => n + (Number(r.delta) || 0), 0);
      const gap = Math.round((postedByBill - netTotal) * 100) / 100;
      if (gap) items.push({ label: "Shops' costs recorded in their own currency", amount: gap, notARow: true });
    }
    return items;
  })();
  // v2.7: every income line names its source in plain words — never a bare
  // "(Salary, Enterprise, Rentals, Yields)" lump, and never a bare "salary"
  // for a schoolboy. A minor's only recurring income is pocket money from
  // their parents (paid yearly, see settleChildAllowanceYear); the statement
  // now renders for minors too, instead of hiding the money entirely.
  /* v676n - THE STATEMENT IS DATA BEFORE IT IS HTML. Everything below this line is the figures the slip prints, as plain numbers
     and words, already converted and already summed. The renderer prints this object and nothing else, so what is stored for a
     past month (a later commit) is by construction what the screen printed, never the raw pre-conversion values. */
  const statement = { month: S.month, year: S.year, country: S.country, isMinor };
  const incomeLines = parts.length > 0
    ? parts.map(p => ({ label: p.label, amount: p.amount }))
    : (sum.income > 0 ? [{ label: 'Total income, see your money record for the breakdown', amount: sum.income }] : []);
  /* v225 - MONEY THAT CAME BACK IS INCOME, NOT A COST. */
  if (bizTruth && bizTruth.credit > 0) incomeLines.push({ label: 'Company money that came back to you this month', amount: bizTruth.credit });
  /* v422: nothing came in and nothing was charged (a young adult still at home with no pay): say so once instead of three zero lines beside a living-basket figure. Design call mine. */
  const nothingSettled = !isMinor && !(incomeTotal > 0) && !(sum.housing > 0) && !(sum.living > 0) && !(sum.debt > 0) && !(sum.support > 0) && !(sum.businessTax > 0) && !(sum.payrollDeductions > 0) && sum.net === 0 && !(sum.tax > 0);
  if (nothingSettled) return { ...statement, nothingSettled: true };
  const { household, businesses } = (() => {
    const recordedBiz = Number(sum.livingBusiness);
    const rebuiltBiz = (() => {
      if (Number.isFinite(recordedBiz)) return Math.round(recordedBiz);
      return Math.round(businessesLastMonthNet(S).totalCosts + businessesLastMonthNet(S).totalTax);
    })();
    const biz = bizTruth ? bizTruth.biz : rebuiltBiz;
    const hh = Math.round((Number(sum.living) || 0) - biz);
    /* v670 - the month's shape: reasons the basket is not flat this month, already inside the household row, never added to anything. */
    /* v676aj - a month settled before this change can carry the season normalisation's rounding as a cause (5/1998 stored
       "Outside the season -7 EGP" on a 753 EGP household). The stored summary is not rewritten; the line is simply not printed,
       by the same floor the settlement now applies: a part in a hundred of the household's month, and no balancing line on a month
       that has no cause to balance. The rows still reconcile, because the base row is what the printed lines leave over. */
    const shapeAll = (Array.isArray(sum.seasonLines) ? sum.seasonLines : []).map(l => ({ id: String(l.id || ''), label: String(l.label || ''), amount: Math.round(Number(l.amount) || 0) })).filter(l => l.amount !== 0);
    const shapeFloor = Math.max(1, Math.round(Math.abs(hh) * 0.01));
    let shape = shapeAll.filter(l => Math.abs(l.amount) >= shapeFloor);
    if (!shape.some(l => l.id !== 'season')) shape = shape.filter(l => l.id !== 'season');
    shape = shape.map(l => ({ label: l.label, amount: l.amount }));
    const shapeSum = shape.reduce((n, l) => n + l.amount, 0);
    const baseHousehold = hh - shapeSum;
    /* v223 - when causes break the total down the total reads "Your household"; a flat month keeps the full label on the single row. */
    const hasShape = hh !== 0 && shape.length > 0 && baseHousehold >= 0;
    let businesses = null;
    if (bizTruth) {
      /* v225 - the row is the sum of the lines under it, to the unit. */
      if (bizTruth.costs > 0 || bizTruth.extra > 0) {
        businesses = {
          total: bizTruth.costs + bizTruth.extra,
          lines: bizTruth.lines.map(l => ({ label: `${placedShop(l.name).label}: running costs`, amount: l.amount, note: l.note || '' })),
          other: bizTruth.extra > 0 ? { label: 'Retained profit, family dividends and investor shares', sign: '\u2212', amount: bizTruth.extra } : null
        };
      }
    } else if (bizLegacy) {
      /* v676q4 - A MONTH BOOKED BEFORE v225: THE ROW IS THE SUM OF ITS LINES, AND THE LINES CARRY COSTS ONLY.
         The old shape printed each shop's costs AND tax in one line, then printed the tax again as its own line, and its row
         printed the stored (book money) bucket with a credit line to reach it. Costs are read converted here, the tax is the
         tax line's own business, and no credit line is needed because nothing is left over to credit. */
      const lines = (bizLegacy ? bizLegacy.lines : []).map(l => {
        const rate = l.book && l.book !== S.country ? convertCurrency(1, l.book, S.country, S.year) : null;
        return {
          label: `${placedShop(l.name).label}: running costs${rate ? ` (${formatMoney(l.rawCosts, l.book)} at ${rate.toFixed(4)})` : ''}`,
          amount: l.costs,
          note: l.note || ''
        };
      });
      const costs = lines.reduce((n, l) => n + l.amount, 0);
      if (costs > 0) businesses = { total: costs, lines, other: null };
    } else {
      /* A statement stored before v225, whose buckets already read at home: printed exactly as it was. */
      const companyLines = [];
      for (const r of businessesLastMonthNet(S).perBusiness) {
        if (!r || !r.hasPL) continue;
        const amount = bookToHousehold(S, (Number(r.costs) || 0) + (Number(r.tax) || 0), r.book);
        if (amount <= 0) continue;
        companyLines.push({ name: r.name || 'A business', amount, note: Number(r.revenue) > 0 ? '' : shopSilentNote((S?.career?.businesses || []).find(b => b && b.name === r.name)) });
      }
      const companySum = companyLines.reduce((n, l) => n + l.amount, 0);
      const bizOther = Math.round(biz - companySum);
      if (biz > 0) {
        businesses = {
          total: biz,
          lines: companyLines.map(l => ({ label: `${placedShop(l.name).label}: running costs & tax`, amount: l.amount, note: l.note || '' })),
          other: bizOther !== 0 ? { label: bizOther > 0 ? 'Retained profit, family dividends and investor shares' : 'Company money that came back to you this month', sign: bizOther > 0 ? '\u2212' : '+', amount: Math.abs(bizOther) } : null
        };
      }
    }
    return { household: { hasShape, hh, baseHousehold, shape }, businesses };
  })();
  /* v719 - the year's school fee has a line on the month it lands. */
  const feeCharges = (Array.isArray(S?.education?.feeCharges) ? S.education.feeCharges : [])
    .filter(c => Number(c.year) === Number(S.year) && Number(c.month) === Number(S.month))
    .map(c => ({ school: c.school, schoolYear: c.schoolYear, payer: c.payer, amount: c.amount, country: c.country || S.country }));
  return {
    ...statement,
    incomeLines, depositHeld, incomeTotal,
    payrollDeductions: sum.payrollDeductions, businessTax: bizLegacy ? legacyTax : sum.businessTax,
    taxNote: sum.tax > 0 && sum.payrollDeductions == null,
    housing: sum.housing, housingLines: Array.isArray(sum.housingParts) ? sum.housingParts.map(l => ({ label: String(l.label || 'Housing'), amount: Math.round(Number(l.amount) || 0) })) : [], household, businesses,
    support: sum.support, debt: sum.debt, serviceCharge, propTax, propIns, moneySinks, sinkTotal, remainder, netTotal, outside, feeCharges
  };
}

/* v676bf - THE NOTE IS READ AT PRINT, SO A MONTH ALREADY SETTLED CAN CARRY IT. A held statement stores its figures and prints them
   as they were, so the note is not in it. The one fact that decides whether the shop sold nothing is on the slip itself: a shop with
   takings has a "Business revenue: <shop>" line, and a shop on the cost side with no revenue line above it sold nothing. That is what
   the player sees, so that is what the note is keyed to; the words then come from the shop's own record. */
function shopSilentNotesForStatement(S, st) {
  const notes = new Map();
  const lines = st && st.businesses && Array.isArray(st.businesses.lines) ? st.businesses.lines : [];
  if (!lines.length) return notes;
  const shops = Array.isArray(S?.career?.businesses) ? S.career.businesses : [];
  /* a revenue line can carry the conversion beside the name ("... Edinburgh (863 GBP at 5.2876)"), so the rate is stripped before
     the names are compared: a shop that did sell must never be told it sold nothing. */
  const bareName = (t) => bookName(String(t || '').replace(/\s*\([^()]*\)\s*$/, ''));
  const withRevenue = new Set((st.incomeLines || [])
    .map(l => String((l && l.label) || ''))
    .filter(l => l.startsWith('Money taken in by the business: '))
    .map(l => bareName(l.slice('Money taken in by the business: '.length))));
  lines.forEach((l, i) => {
    const label = String((l && l.label) || '');
    const shop = shops.find(b => b && b.name && label.startsWith(`${placedShopFor(shops, b.name).label}: running costs`));
    if (!shop) return;
    /* a stored line's own words win. An empty note is only silence when the shop's record no longer covers that month: when
       lastPL is that very month the record is the truth for it, and the note has to appear (his 1/1999 slip was stored before
       the roster emptied, and the cost line printed with nothing under it). A month the record does not cover keeps its own
       silence rather than borrowing a state that started later. */
    const stored = l && Object.prototype.hasOwnProperty.call(l, 'note') ? String(l.note || '') : '';
    if (stored) { notes.set(i, stored); return; }
    const coversMonth = Number(shop.lastPL && shop.lastPL.year) === Number(st.year) && Number(shop.lastPL && shop.lastPL.month) === Number(st.month);
    if (!coversMonth) return;
    if (withRevenue.has(bareName(placedShopFor(shops, shop.name).label)) || withRevenue.has(bareName(shop.name))) return;
    const note = shopSilentNote(shop);
    if (note) notes.set(i, note);
  });
  return notes;
}

export function renderMonthlyCashflowSlipHtml(S) {
  return renderMonthlyStatementHtml(S, computeMonthlyStatement(S));
}

/* The renderer prints a statement object. The net worth block under it is live (it compares the net worth now with last month's
   record), so it still reads S; it is not part of what a closed month stores. */
/* opts.held: a closed month read back from the store. The net worth block under the slip compares the net worth NOW with last month's
   record, so it belongs to the latest slip only; a held month prints the statement as it was and nothing live under it. */
export function renderMonthlyStatementHtml(S, st, opts = {}) {
  const money = (v, c) => formatMoney(v, c || st.country);
  if (st.nothingSettled) {
    return `
    <div class="doc-slip">
      <div class="doc-slip-head">
        <span>MONTHLY HOUSEHOLD STATEMENT</span>
        <span class="figs">${st.month}/${st.year}</span>
      </div>
      <div style="font-weight:700">No income yet</div>
      <div class="muted" style="margin-top:4px">Nothing has been settled yet. Money in and money out will show here once you have pay, rent or bills of your own.</div>
    </div>
  `;
  }
  const incomeRowsAll = st.incomeLines.map(p => `<div class="doc-slip-row"><span>${esc(p.label)}</span><strong class="figs text-good">+${money(p.amount)}</strong></div>`).join('');
  /* P4 item 4 - THE DEPOSIT IS NOT INCOME. It prints as its own row, after the income lines and outside Total income. */
  const depositRows = st.depositHeld > 0
    ? `<div class="doc-slip-row"><span>Deposit held from a tenant, you owe this back</span><strong class="figs">+${money(st.depositHeld)}</strong></div>`
      + `<div class="muted" style="margin:-2px 0 6px">Held, not earned: it is in your cash and it is a debt to the tenant until the rental contract ends.</div>`
    : '';
  const signedRow = (amount) => `${amount > 0 ? '\u2212' : amount < 0 ? '+' : ''}${money(Math.abs(amount))}`;
  const { hasShape, hh, baseHousehold, shape } = st.household;
  const shapeRows = hasShape
    ? `<div class="doc-slip-row counted-row" style="padding-left:14px"><span>Living basket, university fees, insurance &amp; vehicles</span><span class="figs">${signedRow(baseHousehold)}</span></div>`
      + shape.map(l => `<div class="doc-slip-row counted-row" style="padding-left:14px"><span>${l.label}</span><span class="figs">${signedRow(l.amount)}</span></div>`).join('')
    : '';
  const bizNotes = shopSilentNotesForStatement(S, st);
  const bizRows = st.businesses
    ? `<div class="doc-slip-row"><span>Your businesses</span><strong class="figs">\u2212${money(st.businesses.total)}</strong></div>`
      + st.businesses.lines.map((l, i) => `<div class="doc-slip-row counted-row" style="padding-left:14px"><span>${esc(l.label)}</span><span class="figs">\u2212${money(l.amount)}</span></div>`
        + (bizNotes.get(i) ? `<div class="doc-slip-row counted-row muted-row" style="padding-left:28px"><span>${esc(bizNotes.get(i))}</span><span class="figs"></span></div>` : '')).join('')
      + (st.businesses.other ? `<div class="doc-slip-row counted-row" style="padding-left:14px"><span>${st.businesses.other.label}</span><span class="figs">${st.businesses.other.sign}${money(st.businesses.other.amount)}</span></div>` : '')
    : '';
  return `
    <div class="doc-slip">
      <div class="doc-slip-head">
        <span>MONTHLY HOUSEHOLD STATEMENT</span>
        <span class="figs">${st.month}/${st.year}</span>
      </div>
      ${st.isMinor ? `<div class="muted" style="margin-bottom:6px">You are under 18: ${parentsSubjectVerb(S, 'cover', 'covers')} housing, food and school. The money below is your own. Pocket money from ${parentsWording(S)}, gifts and anything you earned.</div>` : ''}
      ${incomeRowsAll}
      ${depositRows}
      ${st.incomeTotal > 0 ? `<div class="doc-slip-row"><span>Total income${st.payrollDeductions > 0 ? ' (money taken from pay already taken)' : ''}</span><strong class="figs text-good">+${money(st.incomeTotal)}</strong></div>` : (st.isMinor ? `<div class="doc-slip-row muted-row"><span>No income of your own yet</span><span class="figs">0 ${getCountry(st.country).currency}</span></div>` : '')}
      ${st.payrollDeductions > 0 ? `<div class="doc-slip-row muted-row"><span>Wage bill tax &amp; social insurance: already kept back, NOT charged again</span><span class="figs">${money(st.payrollDeductions)}</span></div>` : ''}
      ${st.businessTax > 0 ? `<div class="doc-slip-row"><span>Business income tax</span><strong class="figs">\u2212${money(st.businessTax)}</strong></div>` : ''}
      ${st.taxNote ? `<div class="muted">Tax and insurance were already accounted for in this saved statement. Advance a month for the separate wage bill and business breakdown.</div>` : ''}
      <div class="doc-slip-row"><span>${/* Weak18-E: board in the family home is not a lease. When the itemised parts are only family board, the row says so; the old lease/mortgage wording contradicted the home card. */ (Array.isArray(st.housingLines) && st.housingLines.length && st.housingLines.every(l => /board paid to your parents/i.test(l.label))) ? 'Housing (board to your family, in the family home)' : `Housing (Lease / ${instalmentsWord(st.country)} / Mortgage / Staff)`}</span><strong class="figs">${st.housing > 0 ? '\u2212' : ''}${money(st.housing)}</strong></div>${(Array.isArray(st.housingLines) ? st.housingLines : []).map(l => `<div class="doc-slip-row counted-row" style="padding-left:14px"><span>${esc(l.label)}</span><span class="figs">${l.amount > 0 ? '\u2212' : '+'}${money(Math.abs(l.amount))}</span></div>`).join('')}
      <div class="doc-slip-row"><span>${hasShape ? 'Your household' : 'Your household: living basket, university fees, insurance &amp; vehicles'}</span><strong class="figs">${hh > 0 ? '\u2212' : ''}${money(hh)}</strong></div>${shapeRows}${bizRows}
      ${st.support > 0 ? `<div class="doc-slip-row"><span>Family Remittances &amp; Expat Dependent Levies</span><strong class="figs">\u2212${money(st.support)}</strong></div>` : ''}
      ${st.debt > 0 ? `<div class="doc-slip-row"><span>Bank Loans &amp; Split instalments</span><strong class="figs">\u2212${money(st.debt)}</strong></div>` : ''}
      ${st.serviceCharge > 0 ? `<div class="doc-slip-row"><span>Home monthly building costs</span><strong class="figs">\u2212${money(st.serviceCharge)}</strong></div>` : ''}
      ${st.propTax > 0 ? `<div class="doc-slip-row"><span>Property tax on homes you own (estimate)</span><strong class="figs">\u2212${money(st.propTax)}</strong></div>` : ''}
      ${st.propIns > 0 ? `<div class="doc-slip-row"><span>Insurance on homes you own</span><strong class="figs">\u2212${money(st.propIns)}</strong></div>` : ''}
      ${(Array.isArray(st.moneySinks) ? st.moneySinks : []).map(l => l.amount > 0
        ? `<div class="doc-slip-row"><span>${esc(l.label)}${l.detail ? ` <span class="muted">(${esc(l.detail)})</span>` : ''}</span><strong class="figs">\u2212${money(l.amount)}</strong></div>`
        : `<div class="doc-slip-row muted-row"><span>${esc(l.label)}${l.detail ? `: ${esc(l.detail)}` : ''}</span><span class="figs">${money(0)}</span></div>`).join('')}
      ${st.remainder !== 0 ? `<div class="doc-slip-row"><span>Other settled items</span><strong class="figs">${st.remainder > 0 ? '+' : '\u2212'}${money(Math.abs(st.remainder))}</strong></div>` : ''}
      <div class="doc-slip-total">
        <span>Left over this month</span>
        <strong class="figs ${st.netTotal >= 0 ? 'text-good' : 'text-bad'}">${st.netTotal >= 0 ? '+' : ''}${money(st.netTotal)}</strong>
      </div>
      ${(() => {
        const charges = st.feeCharges;
        if (!charges.length) return '';
        return `<div class="doc-slip-total" style="border-top:none"><span>Education fees this month</span><span></span></div>`
          + charges.map(c => `<div class="doc-slip-row"><span>${esc(String(c.school))}${c.schoolYear ? ` (${esc(String(c.schoolYear))})` : ''}, ${c.payer === 'family' ? "paid from your family's savings, not your cash" : c.payer === 'scholarship' ? 'paid by your scholarship straight to the institution, not into your cash' : c.payer === 'self' ? 'paid from your own money' : 'waived: neither you nor your family could pay it'}</span><strong class="figs">${c.payer === 'waived' ? 'waived' : money(Math.round(Number(c.amount) || 0), c.country)}</strong></div>`).join('')
          + `<div class="muted" style="margin-top:4px">Education fees are charged once for the period named, not divided into monthly amounts. Anything taken from your own money has already left your cash; family- and scholarship-paid fees never touched it.</div>`;
      })()}
      ${(st.outside && st.outside.length) ? `<div class="muted" style="padding:8px 0 2px">Your cash also moved ${st.outside.reduce((n, i) => n + (Number(i.amount) || 0), 0) > 0 ? '+' : '\u2212'}${money(Math.abs(Math.round(st.outside.reduce((n, i) => n + (Number(i.amount) || 0), 0) * 100) / 100))} this month, outside this bill: ${st.outside.map(i => `${esc(String(i.label))}${i.count > 1 ? ` (${i.count} lines)` : ''} ${i.amount > 0 ? '+' : '\u2212'}${money(Math.abs(i.amount))}`).join('; ')}. ${st.outside.every(i => i.notARow !== true) ? 'Every line is in the money record.' : 'The money record holds the rows.'}</div>` : opts.held ? `<div class="muted" style="padding:8px 0 2px">Payments you made during the month, and deposits returned, are in the money record, not on this statement.</div>` : (() => {
        /* P4 - WHAT MOVED YOUR NET WORTH, by component, under the statement. Each row is one of the named parts net worth is made of,
           and the rows add up to the change in the figure the game reports: if they did not, this block would be wrong, not the number.
           "Owed to you" is shown at what it is counted at, with the face value beside it when the two differ.
           v676y - THE BREAKDOWN IS SHARED WITH THE FINANCE TAB (netWorthChangeBreakdown), so this block and the one there can never
           name two different numbers for one company or one debt. */
        const change = netWorthChangeBreakdown(S);
        const nowTotal = change.totalNow;
        const signed = (v) => `${v > 0 ? '+' : '\u2212'}${formatMoney(Math.abs(v), S.country)}`;
        if (!change.since) {
          return `<div class="doc-slip-total" style="border-top:none"><span>What moved your net worth</span><span class="figs muted">from your next month</span></div>`;
        }
        const faceOwed = (S.money.personalReceivables || []).filter(r => r.status === 'open').reduce((n, r) => n + Math.max(0, Math.round(Number(r.balance) || 0)), 0);
        const countedOwed = netWorthComponents(S).find(c => c.id === 'owedToYou').value;
        const label = (c) => c.id === 'owedToYou' && faceOwed !== countedOwed
          ? `Owed to you (owed in full ${formatMoney(faceOwed, S.country)}, counted up to what they can pay)`
          : c.label;
        if (!change.components.length) {
          return `<div class="muted" style="padding:8px 0 2px">Nothing moved your net worth since ${esc(String(change.since.month))}/${esc(String(change.since.year))}. It stands at <strong class="figs">${formatMoney(nowTotal, S.country)}</strong>.</div>`;
        }
        return `<div class="doc-slip-total" style="border-top:none"><span>What moved your net worth since ${esc(String(change.since.month))}/${esc(String(change.since.year))}</span><span></span></div>`
          + change.components.map(c => `<div class="doc-slip-row counted-row"><span>${esc(label(c))}</span><span class="figs ${c.d >= 0 ? 'text-good' : 'text-bad'}">${signed(c.d)}</span></div>`).join('')
          /* v676h - THE ROW WRAPS INSIDE THE CARD AT 390. The value cell is nowrap by rule, and "24,317,095 EGP, −24,135 EGP
             since then" is wider than the card, so the figure ran past the edge and the page scrolled sideways. This row is
             allowed to wrap; the figure keeps its currency beside it either way. */
          /* v676l - THE BREAK IS WHERE IT WAS CHOSEN (parent ruling, 5 Dec 2026). v676h let this row wrap anywhere, so at a 45M
             net worth the figure broke mid-phrase: "45,716,202 EGP, -14,642" on one line and "EGP since then" under it. The
             figure now stands on its own line and the change sits under it as a sub-line, so the break is deliberate. */
          + `<div class="doc-slip-row doc-slip-networth"><strong>Net worth, all of it</strong><span class="doc-slip-networth-figs"><strong class="figs">${formatMoney(nowTotal, S.country)}</strong>${nowTotal - change.prevTotal !== 0 ? `<span class="doc-slip-networth-change">${signed(nowTotal - change.prevTotal)} since then</span>` : ''}</span></div>`;
      })()}
    </div>
  `;
}
