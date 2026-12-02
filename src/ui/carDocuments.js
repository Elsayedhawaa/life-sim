/* v493: the driving licence and the vehicle registration, drawn in the same document language as the passport.
   The plate is stored on the car when it is first registered and travels with the car: it is not regenerated on
   every render, and a car sold on keeps the plate it was issued. */
import { getCountry } from '../data/countries.js';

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

export function renderVehicleRegistrationHtml(S, car) {
  const country = getCountry(car.country || S.country);
  const plate = car.plate || plateFor(car.country || S.country, car.id);
  const owner = S.player.fullName || `${S.player.firstName || ''} ${S.player.familyName || ''}`.trim();
  return `
    <div style="${CARD};margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;background:#1F3A5F;color:#F8E6B0">
        <span style="font-size:0.62rem;letter-spacing:0.16em;font-weight:800">VEHICLE REGISTRATION</span>
        <span style="font-size:0.62rem;font-weight:800;opacity:0.9">${esc(country.name.toUpperCase())}</span>
      </div>
      <div style="display:grid;grid-template-columns:150px 1fr;gap:10px;padding:10px 12px;align-items:start">
        <div style="border:2px solid #26221B;border-radius:8px;background:#FFF;padding:6px 8px;text-align:center;align-self:start">
          <div style="font-size:0.55rem;font-weight:800;color:#7D7569;letter-spacing:0.08em">PLATE</div>
          <div class="mono" style="font-size:1.15rem;font-weight:800;letter-spacing:0.12em">${esc(plate)}</div>
          <div style="font-size:0.52rem;color:#7D7569">${esc((PLATE_SPECS[car.country || S.country] || PLATE_SPECS.default).note)}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:4px 12px;${FIELD}">
          <div><span style="${LABEL}">MAKE AND MODEL</span><strong>${esc(car.name)}</strong></div>
          <div><span style="${LABEL}">BODY</span><strong>${esc(car.body || '—')}</strong></div>
          <div><span style="${LABEL}">COLOUR</span><strong>${esc(car.colorName || '—')}</strong></div>
          <div><span style="${LABEL}">FIRST REGISTERED</span><strong class="mono">${car.boughtYear ? esc(String(car.boughtYear)) : '—'}</strong></div>
          <div><span style="${LABEL}">REGISTERED OWNER</span><strong>${esc(owner)}</strong></div>
        </div>
      </div>
    </div>
  `;
}
