/* Weak34-A — divorce financial settlement depth: the modelled
 * country/era table and the pure old-save record repair.
 *
 * Audit (base weak33 2f050913): "pension sharing", "consent order",
 * "maintenance order" and "offsetting" in ZERO files under src/;
 * spousal maintenance only as data text. The divorce engine split
 * private-pension growth 50/50 silently in every country and era,
 * charged no spousal maintenance at all, and recorded no consent
 * order, so financial claims were neither chosen nor closed.
 *
 * Every row below is MODELLED and labelled so wherever printed.
 * The outlines follow each country's real system (UK pension
 * sharing from December 2000 and consent orders; US QDROs from
 * 1984; German Versorgungsausgleich from 1977; Dutch pension
 * equalisation from 1995; Australian superannuation splitting from
 * 2002; Japanese pension splitting from 2007; Swiss BVG splitting
 * from 2000; French prestation compensatoire as capital; Egyptian,
 * Saudi and Emirati deferred mahr plus iddah instead of pension
 * sharing), but percentages, caps, terms and fees are a simplified
 * table for the 18 countries and the 1960-2025 era, not a statute.
 * A country with no pension sharing says so plainly.
 *
 * pensionModes: which of sharing | offsetting | attachment the
 *   court route offers. sharingFrom: first year sharing exists;
 *   before it only the other listed modes stand.
 * maintenance: needs (monthly, needs/means) | capital (a lump
 *   instead of monthly) | iddah (the mahr contract route: deferred
 *   mahr plus iddah maintenance, already settled at divorce, never
 *   doubled with a monthly order).
 * termCapMonths / jointLives: the longest modelled term, and
 *   whether a long marriage can run until remarriage or death.
 * consentLabel: what recording the agreement is called there.
 * cleanBreak: whether an order can close every financial claim.
 */
const R = (pensionModes, sharingFrom, maintenance, termCapMonths, jointLives,
  consentLabel, cleanBreak, pensionNote, maintenanceNote) => ({
  pensionModes, sharingFrom, maintenance, termCapMonths, jointLives,
  consentLabel, cleanBreak, pensionNote, maintenanceNote, label: 'modelled',
});
export const DIVORCE_SETTLEMENT_RULES = {
  egy: R([], null, 'iddah', 3, false, 'court-recorded settlement', false,
    'There is no pension sharing on divorce here: the state pension is personal and a private pot stays with its owner, so the deferred mahr written in the contract is the financial protection instead (modelled).',
    'Maintenance after divorce is the iddah period and any mut\'a the court sets, beside the deferred mahr; there is no open-ended monthly spousal maintenance order (modelled).'),
  sau: R([], null, 'iddah', 3, false, 'court-recorded settlement', false,
    'There is no pension sharing on divorce here: retirement rights stay with the worker, so the deferred mahr written in the contract is the financial protection instead (modelled).',
    'Maintenance after divorce is the iddah period beside the deferred mahr; there is no open-ended monthly spousal maintenance order (modelled).'),
  uae: R([], null, 'iddah', 3, false, 'court-recorded settlement', false,
    'There is no pension sharing on divorce here: end-of-service and pension rights stay with the worker, so the deferred mahr written in the contract is the financial protection instead (modelled).',
    'Maintenance after divorce is the iddah period beside the deferred mahr; there is no open-ended monthly spousal maintenance order (modelled).'),
  gbr: R(['sharing', 'offsetting', 'attachment'], 2000, 'needs', 240, true, 'consent order', true,
    'Pension sharing creates a separate pot for the former spouse; offsetting keeps the pension and gives extra capital instead; attachment (earmarking) pays part of the pension when it comes into payment (modelled).',
    'Spousal maintenance is needs-based, can run for a term or for joint lives after a long marriage, and ends on remarriage (modelled).'),
  usa: R(['sharing', 'offsetting', 'attachment'], 1984, 'needs', 240, true, 'stipulated judgment', true,
    'A qualified domestic relations order (QDRO) shares the retirement pot; offsetting keeps the pension and gives extra capital instead; attachment withholds from pension payments (modelled, state rules vary).',
    'Alimony is needs-and-means based, usually for a term and sometimes long-term after a long marriage, and ends on remarriage (modelled, state rules vary).'),
  deu: R(['sharing', 'offsetting'], 1977, 'needs', 96, false, 'court-approved settlement', true,
    'The Versorgungsausgleich divides pension rights earned during the marriage between the two records; offsetting by agreement keeps the pension and gives extra capital instead (modelled).',
    'Post-divorce maintenance needs a ground such as caring for children or earning too little, and is usually time-limited (modelled).'),
  can: R(['sharing', 'offsetting', 'attachment'], 1986, 'needs', 240, true, 'consent order', true,
    'Pension value earned during the marriage is divided, by sharing the pot, by offsetting with extra capital, or by attachment of payments (modelled, provincial rules vary).',
    'Spousal support follows needs, means and the length of the marriage, for a term or indefinitely after a long marriage, and ends on remarriage (modelled).'),
  aus: R(['sharing', 'offsetting', 'attachment'], 2002, 'needs', 60, false, 'consent orders', true,
    'Superannuation can be split to the former spouse, offset against other property, or flagged until it is paid (modelled).',
    'Spousal maintenance is only where one side cannot support themselves and the other can pay, and is usually short (modelled).'),
  nld: R(['sharing', 'offsetting', 'attachment'], 1995, 'needs', 60, false, 'court-recorded agreement', true,
    'Pension built up during the marriage is equalised: half the old-age pension is paid to the former spouse, unless the agreement offsets it with capital or shares the pot itself (modelled).',
    'Partner maintenance is capped in years and shorter after a short marriage without young children (modelled).'),
  fra: R(['offsetting'], null, 'capital', 0, false, 'court-approved agreement', true,
    'There is no pension sharing here: retirement rights stay personal, so any pension imbalance is offset with capital in the settlement instead (modelled).',
    'The prestation compensatoire is capital, paid as a lump sum to close the gap the divorce creates, not monthly maintenance for life (modelled).'),
  jpn: R(['sharing', 'offsetting'], 2007, 'needs', 36, false, 'court-recorded agreement', true,
    'Employees\' pension records for the marriage years can be split between the two records; offsetting with extra capital is the agreed alternative (modelled).',
    'Ongoing spousal maintenance is uncommon and short; consolation money and property division do most of the work (modelled).'),
  ita: R(['offsetting', 'attachment'], null, 'needs', 240, true, 'court-approved agreement', false,
    'There is no pension sharing here: the pension stays with its owner, a share of end-of-service pay can be assigned, and any imbalance is offset with capital or attached to payments (modelled).',
    'The assegno divorzile can run while the former spouse cannot support themselves, and ends on remarriage (modelled).'),
  sgp: R(['sharing', 'offsetting'], 1997, 'needs', 120, false, 'consent order', true,
    'The court divides matrimonial assets including retirement savings, by sharing the pot or offsetting with extra capital (modelled).',
    'Maintenance for a former wife is needs-and-means based and can be varied, and ends on remarriage (modelled).'),
  bra: R(['offsetting'], null, 'needs', 60, false, 'court-approved agreement', true,
    'There is no pension sharing here: social-security rights are personal, so any imbalance is offset with capital in the property division instead (modelled).',
    'Alimentos between former spouses are needs-based and usually for a fixed term while the recipient gets back to work (modelled).'),
  ind: R(['offsetting'], null, 'needs', 120, false, 'consent decree', true,
    'There is no pension sharing here: retirement rights stay with the worker, so any imbalance is offset with capital or a lump sum instead (modelled).',
    'Permanent alimony is needs-and-means based, monthly or as a lump sum, and ends on remarriage (modelled).'),
  che: R(['sharing', 'offsetting'], 2000, 'needs', 96, false, 'court-approved agreement', true,
    'Occupational pension savings built up during the marriage are split between the two records; offsetting with capital is the agreed alternative (modelled).',
    'Post-divorce maintenance covers a shortfall the marriage caused, for a term, and ends on remarriage (modelled).'),
  swe: R(['offsetting'], null, 'needs', 36, false, 'court-recorded agreement', true,
    'There is no pension sharing here: occupational pension rights are personal and stay out of the property division, so any imbalance is offset with capital only if the agreement says so (modelled).',
    'Maintenance after divorce is restrictive and usually short, only where the marriage left one side unable to support themselves (modelled).'),
  tur: R(['offsetting'], null, 'needs', 240, true, 'court-approved agreement', false,
    'There is no pension sharing here: retirement rights stay with the worker, so any imbalance is offset with capital or compensation instead (modelled).',
    'Poverty alimony (yoksulluk nafakası) can run without a fixed end while need lasts, and ends on remarriage (modelled).'),
};
export function divorceSettlementRule(countryId) {
  const row = DIVORCE_SETTLEMENT_RULES[countryId];
  if (!row) throw new Error(`No divorce settlement rule for ${countryId}; refusing to copy another country`);
  return row;
}
/* The pension routes actually open in a given year: sharing only
   from its first year, the rest whenever listed. */
export function pensionModesFor(countryId, year) {
  const row = divorceSettlementRule(countryId);
  return row.pensionModes.filter(m =>
    m !== 'sharing' || row.sharingFrom == null || year >= row.sharingFrom);
}

/* Old-save repair, pure and money-free: an order written before
   this slice keeps its child support exactly and gains a legacy
   settlement record that says claims were never recorded closed;
   a broken settlement record heals to the same honest legacy
   shape; a plausible one keeps every number. */
export function ensureDivorceSettlementRecord(S) {
  if (!S || typeof S !== 'object') return null;
  if (!S.marriage || typeof S.marriage !== 'object') return null;
  if (!Array.isArray(S.marriage.divorceOrders)) S.marriage.divorceOrders = [];
  if (!Array.isArray(S.marriage.cohabitantSeparations)) S.marriage.cohabitantSeparations = [];
  S.marriage.cohabitantSeparations = S.marriage.cohabitantSeparations
    .filter(r => r && typeof r === 'object' && r.partnerId);
  for (const o of S.marriage.divorceOrders) {
    if (!o || typeof o !== 'object') continue;
    if (!o.settlement || typeof o.settlement !== 'object' || Array.isArray(o.settlement)) {
      o.settlement = {
        legacy: true, modelled: true, pensionMode: 'legacy',
        pensionTransfer: 0, offsetCapital: 0, attachment: null,
        maintenance: null, consentOrder: false, consentFee: 0,
        cleanBreak: false, claimsOpen: true, claimsClosedAt: null,
      };
      continue;
    }
    const st = o.settlement;
    if (typeof st.pensionMode !== 'string') st.pensionMode = 'legacy';
    for (const k of ['pensionTransfer', 'offsetCapital', 'consentFee']) {
      if (!Number.isFinite(Number(st[k])) || Number(st[k]) < 0) st[k] = 0;
      else st[k] = Number(st[k]);
    }
    if (st.attachment != null && (typeof st.attachment !== 'object' || Array.isArray(st.attachment))) st.attachment = null;
    if (st.attachment) {
      for (const k of ['monthly', 'remaining', 'paidTotal']) {
        if (!Number.isFinite(Number(st.attachment[k])) || Number(st.attachment[k]) < 0) st.attachment[k] = 0;
        else st.attachment[k] = Number(st.attachment[k]);
      }
    }
    if (st.maintenance != null && (typeof st.maintenance !== 'object' || Array.isArray(st.maintenance))) st.maintenance = null;
    if (st.maintenance) {
      const m = st.maintenance;
      for (const k of ['monthly', 'arrears', 'paidTotal', 'monthsPaid', 'termMonths']) {
        if (!Number.isFinite(Number(m[k])) || Number(m[k]) < 0) m[k] = 0;
        else m[k] = Number(m[k]);
      }
      if (!['player', 'spouse'].includes(m.payer)) m.payer = 'player';
      if (!['player', 'spouse'].includes(m.recipient)) m.recipient = m.payer === 'player' ? 'spouse' : 'player';
      if (typeof m.active !== 'boolean') m.active = m.monthly > 0 && !m.endedAt;
    }
    if (typeof st.consentOrder !== 'boolean') st.consentOrder = false;
    if (typeof st.cleanBreak !== 'boolean') st.cleanBreak = false;
    if (typeof st.claimsOpen !== 'boolean') st.claimsOpen = !st.cleanBreak && !st.consentOrder;
    if (st.modelled == null) st.modelled = true;
  }
  return S.marriage;
}
