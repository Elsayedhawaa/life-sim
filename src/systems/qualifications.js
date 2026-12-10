/* v560 - A QUALIFICATION IS THE SAME QUALIFICATION IN ANY CASE. The licence gate compared the trade's requirement against the
   player's degrees with a plain string compare, so a degree recorded as "Medicine" was refused where "medicine" was
   accepted, and the case of a letter decided whether he could open a clinic. One helper, used everywhere a qualification
   is matched to a role, so the next one does not come back as "Dentistry" against "dentistry".
   Matching is by whole word, not substring: a compound degree id counts for its field
   (business_finance is a business degree), but letters inside another word do not
   ("flawless" is not law), and a qualifier that changes the field breaks the match
   (veterinary medicine is not medicine). */
export const normalizeQualification = v => String(v ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const qualTokens = v => String(v ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const FIELD_QUALIFIERS = new Set(['veterinary', 'vet']);
export function sameQualification(a, b) {
  const x = qualTokens(a), y = qualTokens(b);
  if (!x.length || !y.length) return false;
  const [small, big] = x.length <= y.length ? [x, y] : [y, x];
  if (!small.every(t => big.includes(t))) return false;
  const extra = big.filter(t => !small.includes(t));
  return !extra.some(t => FIELD_QUALIFIERS.has(t));
}
export function holdsDegree(S, degree) {
  if (!degree) return true;
  const degrees = S?.education?.degrees || [];
  return degrees.some(d => sameQualification(d, degree));
}
export function holdsAnyDegree(S, degrees) {
  const list = (degrees || []).filter(Boolean);
  if (!list.length) return true;
  return list.some(d => holdsDegree(S, d));
}
