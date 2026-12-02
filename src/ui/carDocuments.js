/* v493: the driving licence and the vehicle registration, drawn in the same document language as the passport.
   The plate is stored on the car when it is first registered and travels with the car: it is not regenerated on
   every render, and a car sold on keeps the plate it was issued. */
import { getCountry } from '../data/countries.js';
import { renderPortraitSvg } from './portraits.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const DIGITS = '0123456789';

/* A plate is issued once, from the car's own id, in the country's own shape. */
export function plateFor(country, seed) {
  const h = hash32(String(country) + '|' + String(seed));
  const spec = PLATE_SPECS[country] || PLATE_SPECS.default;
  let letters = '', digits = '';
  let n = h;
  for (let i = 0; i < spec.letters; i++) { letters += LETTERS[n % LETTERS.length]; n = Math.floor(n / LETTERS.length) + 7; }
  for (let i = 0; i < spec.digits; i++) { digits += DIGITS[n % DIGITS.length]; n = Math.floor(n / DIGITS.length) + 3; }
  return spec.order === 'digits-first' ? `${digits} ${letters}` : `${letters} ${digits}`;
}

/* The shape of a plate by country: letters then digits, how many of each, and the note printed under it. */
export const PLATE_SPECS = {
  egy: { letters: 3, digits: 4, order: 'letters-first', note: 'Private passenger plate' },
  jpn: { letters: 2, digits: 4, order: 'digits-first', note: 'Private use, 3-series plate' },
  gbr: { letters: 2, digits: 4, order: 'letters-first', note: 'Current series, rear plate' },
  ind: { letters: 2, digits: 4, order: 'letters-first', note: 'State series plate' },
  default: { letters: 3, digits: 4, order: 'letters-first', note: 'Private plate' }
};

export function licenceNumberFor(S) {
  const seed = hash32(String(S.player?.fullName || '') + '|' + String(S.player?.birthYear || 0) + '|' + String(S.country));
  return String(seed % 100000000).padStart(8, '0');
}

const CARD = 'border:1.5px solid rgba(20,20,19,0.34);border-radius:12px;overflow:hidden;background:#FCF9F2;color:#26221B;box-shadow:0 8px 20px -10px rgba(20,20,19,0.18)';
const LABEL = 'display:block;font-size:0.6rem;font-weight:800;color:#7D7569;letter-spacing:0.08em';
const FIELD = 'font-size:0.8rem';

export function renderLicenceVisualHtml(S) {
  const lic = S.drivingLicence || {};
  const country = getCountry(S.country);
  const issued = lic.issuedYear ?? lic.passedYear ?? null;
  const expires = lic.expiresYear ?? null;
  const expired = expires != null && expires <= S.year;
  const valid = Boolean(lic.valid) && !expired;
  const classes = lic.classes || (valid ? ['B'] : []);
  const number = lic.number || licenceNumberFor(S);
  return `
    <div style="margin-bottom:10px">
      <h3 style="margin:0 0 6px;font-size:0.95rem">Your driving licence</h3>
      <div style="${CARD};display:grid;grid-template-columns:150px 1fr">
        <div style="background:#1F3A5F;color:#E8C872;padding:12px 10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px">
          <div style="font-size:0.72rem;font-weight:800;letter-spacing:0.06em;color:#F8E6B0">${esc(country.name.toUpperCase())}</div>
          <div style="font-size:0.62rem;letter-spacing:0.16em;font-weight:800;opacity:0.9">DRIVING LICENCE</div>
          ${expired ? '<span style="font-size:0.6rem;font-weight:800;padding:2px 7px;border-radius:4px;background:#B42318;color:#FFF">EXPIRED</span>' : ''}
          ${!expired && !lic.valid ? '<span style="font-size:0.6rem;font-weight:800;padding:2px 7px;border-radius:4px;background:#B42318;color:#FFF">NOT HELD</span>' : ''}
        </div>
        <div style="padding:10px 14px;display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">
          <div style="padding:3px;background:#FFF;border:1px solid rgba(20,20,19,0.22);border-radius:10px">
            ${renderPortraitSvg(S.player, 64)}
          </div>
          <div style="flex:1;min-width:200px">
            <div style="${LABEL}">LICENCE HOLDER</div>
            <div style="font-size:1rem;font-weight:800">${esc(S.player.fullName || `${S.player.firstName || ''} ${S.player.familyName || ''}`.trim())}</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:4px 12px;margin-top:6px;${FIELD}">
              <div><span style="${LABEL}">DATE OF BIRTH</span><strong class="mono">${S.player.birthYear ?? '—'}</strong></div>
              <div><span style="${LABEL}">LICENCE NO.</span><strong class="mono">${esc(number)}</strong></div>
              <div><span style="${LABEL}">CLASSES</span><strong>${esc(classes.join(', ') || '—')}</strong></div>
              <div><span style="${LABEL}">ISSUED → EXPIRES</span><strong class="mono">${issued ?? '—'} → ${expires ?? '—'}</strong></div>
            </div>
            <div style="margin-top:6px;${FIELD}"><span style="${LABEL}">ISSUING AUTHORITY</span><strong style="font-size:0.72rem">${esc(country.name)} traffic authority</strong></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderVehicleRegistrationHtml(S, car) {
  const country = getCountry(car.country || S.country);
  const plate = car.plate || plateFor(car.country || S.country, car.id);
  const owner = S.player.fullName || `${S.player.firstName || ''} ${S.player.familyName || ''}`.trim();
  return `
    <div style="${CARD};margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;background:#1F3A5F;color:#F8E6B0">
        <span style="font-size:0.62rem;letter-spacing:0.16em;font-weight:800">VEHICLE REGISTRATION · ${esc(country.name.toUpperCase())}</span>
        <span style="font-size:0.62rem;font-weight:800;opacity:0.9">${car.boughtYear ? 'FIRST REGISTERED ' + esc(car.boughtYear) : ''}</span>
      </div>
      <div style="display:grid;grid-template-columns:150px 1fr;gap:10px;padding:10px 12px">
        <div style="border:2px solid #26221B;border-radius:8px;background:#FFF;padding:6px 8px;text-align:center">
          <div style="font-size:0.55rem;font-weight:800;color:#7D7569;letter-spacing:0.08em">PLATE</div>
          <div class="mono" style="font-size:1.15rem;font-weight:800;letter-spacing:0.12em">${esc(plate)}</div>
          <div style="font-size:0.52rem;color:#7D7569">${esc((PLATE_SPECS[car.country || S.country] || PLATE_SPECS.default).note)}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:4px 12px;${FIELD}">
          <div><span style="${LABEL}">MAKE AND MODEL</span><strong>${esc(car.name)}</strong></div>
          <div><span style="${LABEL}">BODY</span><strong>${esc(car.body || '—')}</strong></div>
          <div><span style="${LABEL}">COLOUR</span><strong>${esc(car.colorName || '—')}</strong></div>
          <div><span style="${LABEL}">REGISTERED OWNER</span><strong>${esc(owner)}</strong></div>
        </div>
      </div>
    </div>
  `;
}
