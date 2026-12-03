/* v560 - A QUALIFICATION IS THE SAME QUALIFICATION IN ANY CASE. The licence gate compared the trade's requirement against the
   player's degrees with a plain string compare, so a degree recorded as "Medicine" was refused where "medicine" was
   accepted, and the case of a letter decided whether he could open a clinic. One helper, used everywhere a qualification
   is matched to a role, so the next one does not come back as "Dentistry" against "dentistry". */
export const normalizeQualification = v => String(v ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
export function sameQualification(a, b) {
  const x = normalizeQualification(a), y = normalizeQualification(b);
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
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
