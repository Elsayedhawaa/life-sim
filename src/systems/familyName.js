/* The family name (wealth event 8): a passive, small, tier-scaled lift where the surname is known. It applies only in the home country, only to adults, and only as a few points on gates that already exist: lenders' credit-score checks and the job interview score. It never decides alone what a weak application cannot reach. */
export const NAME_CREDIT_POINTS = { upper_middle: 5, wealthy: 15, very_wealthy: 30 };
export const NAME_INTERVIEW_POINTS = { upper_middle: 1, wealthy: 3, very_wealthy: 6 };
export function familyNameKnown(S) {
  const tier = S?.familyTier;
  return !!(NAME_CREDIT_POINTS[tier] && (S.player?.age ?? 0) >= 18 && S.country === S.homeCountry);
}
export function familyNameCreditPoints(S) { return familyNameKnown(S) ? NAME_CREDIT_POINTS[S.familyTier] : 0; }
export function familyNameInterviewPoints(S) { return familyNameKnown(S) ? NAME_INTERVIEW_POINTS[S.familyTier] : 0; }
/* ============================================================================
   ONE OWNER FOR THE CREDIT SCORE.
   Two numbers carried this name. Every screen printed S.money.creditScore;
   every gate a lender runs — the card application, the personal loan, the
   business loan, the rescue loan, the mortgage capacity — read that score plus
   the family-name lift. In a life where the name is known those are two
   numbers thirty points apart, so the Wallet printed 696 while the engine
   approved as 726: a card needing 700 showed SCORE SHORT above a button that
   worked, and a refusal printed a score it had not tested.
   The number a lender reads is the number the player is shown. It is worked
   out here, once, and every surface asks this.
   ============================================================================ */
export function creditScore(S) { return Math.min(900, (Number(S?.money?.creditScore) || 0) + familyNameCreditPoints(S)); }

/* v553 — A NAME TYPED ONCE AT SETUP COULD NEVER BE CORRECTED, and every surname-derived string inherited the typo: the
   documents card, the driving licence, the journal and the company names createBusiness builds from the surname
   (`${familyName} ${label.split(' ')[0]}` in businessEngine.js). This is the one place a surname changes. It writes the
   player's name, and it moves a company name ONLY when that name is exactly the form the game generated from the old
   surname (old surname + one word + an optional copy number); a business he named himself is left as he named it. */
export function correctFamilyName(S, rawName) {
  if (!S || !S.player) return { ok: false, msg: 'There is no one here to rename.' };
  const name = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (!name) return { ok: false, msg: 'Enter the family name you want on your papers.' };
  if (name.length > 32) return { ok: false, msg: 'A family name that long will not fit on the papers. Keep it under 32 characters.' };
  if (!/^[A-Za-z][A-Za-z'\- ]*$/.test(name)) return { ok: false, msg: 'Use letters, spaces, an apostrophe or a hyphen. Nothing else goes on a paper.' };
  const old = String(S.player.familyName || '').trim();
  if (name === old) return { ok: false, msg: `Your papers already read ${name}.` };
  S.player.familyName = name;
  S.player.fullName = `${S.player.firstName || ''} ${name}`.trim();
  /* Kin who carry the same surname carry the corrected one too, so the
     father, siblings and children do not keep the typo the player fixed. */
  const kinIds = new Set([S.relations?.fatherId, ...(S.relations?.siblingIds || []), ...(S.relations?.childIds || [])].filter(Boolean));
  for (const p of Object.values(S.people || {})) {
    if (!p || p.familyName !== old) continue;
    if (!kinIds.has(p.id) && !((p.parentIds || []).includes('player'))) continue;
    p.familyName = name;
    p.fullName = `${p.firstName || ''} ${name}`.trim();
  }
  let renamed = 0;
  const generated = old ? new RegExp('^' + old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' (\\S+)( \\d+)?$') : null;
  for (const b of (S.career && S.career.businesses) || []) {
    if (!b || !b.name || b.dead) continue;
    if (generated && generated.test(b.name)) {
      b.name = b.name.replace(old, name);
      renamed += 1;
    }
  }
  return {
    ok: true,
    renamed,
    msg: renamed > 0
      ? `Your papers read ${name} now, and ${renamed} compan${renamed === 1 ? 'y carries' : 'ies carry'} the corrected name.`
      : `Your papers read ${name} now.`
  };
}

/* A reference from a finished connected internship: a real employer record that adds a few points to a job interview, once earned, anywhere. */
export const REFERENCE_INTERVIEW_POINTS = 4;
export function internshipReferencePoints(S) { return S?.familyFortune?.reference ? REFERENCE_INTERVIEW_POINTS : 0; }
