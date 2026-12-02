/* v503 SELF-CHECKOUT LANES. Prices and losses are dated sources; what is not sourced is labelled modelled. */

/* Lane price in USD: three 2026 listings, USD 10,000-30,000 (qsspos, 14 Aug 2026), 8,000-15,000 (anywherepos, 29 Jul 2026)
   and 15,000-30,000 (digitalsignage.com, 4 Nov 2026). Midpoints 20,000, 11,500, 22,500: the median, 20,000, is used.
   No Egyptian price for a lane was found, so it is converted at the game's USD/EGP rate and is MODELLED. */
export const SCO_LANE = {
  usd: 20000, rows: '10,000-30,000; 8,000-15,000; 15,000-30,000',
  source: 'qsspos.com 14 Aug 2026; anywherepos.com 29 Jul 2026; digitalsignage.com 4 Nov 2026',
  urls: [
    'https://www.qsspos.com/blog/self-checkout-for-small-grocery-stores-is-it-worth-it-and-what-does-it-really-cost-',
    'https://www.anywherepos.com/grocery-store-pos-system-cost/',
    'https://digitalsignage.com/digital_signage/docs/kiosk/self-checkout-and-self-service-kiosks-pros-and-cons/'
  ]
};

/* One attendant watches 4 to 6 lanes (wavetec, 2 Sep 2025; gsan, 2 Aug 2026). The low end, 1 to 4, is used: it gives
   0.75 cashier posts saved per lane, inside the 0.6-0.8 an ECR-based review reports. */
export const SCO_ATTENDANT = {
  lanesPerAttendant: 4,
  source: 'Wavetec 2 Sep 2025; GSAN 2 Aug 2026',
  urls: ['https://www.wavetec.com/blog/self-checkout-vs-cashier/', 'https://www.gsan.com/Self-Service-Kiosks-vs-Traditional-POS-Systems-Which-is-Better-for-Your-Supermarket-id06777045.html']
};

/* Loss per transaction at the lanes, ECR Retail Loss and the University of Leicester, 39 retailers, 17 Jun 2026:
   missed scans in 1-4.8% of transactions at EUR 2.50 each (midpoint 2.9% used), wrong product look-up in 0.18-0.2% at
   EUR 1.50 (0.19% used). Walkaways cost EUR 88 each but no frequency is given, so they are not charged. The study's
   other finding, store losses up 22% in the first year, is not added on top: it describes the same losses. */
export const SCO_LOSS = {
  missRate: 0.029, missEur: 2.5, lookupRate: 0.0019, lookupEur: 1.5, walkawayEur: 88,
  source: 'ECR Retail Loss / University of Leicester, Self-Checkout Loss Report 2026, 17 Jun 2026',
  url: 'https://le.ac.uk/news/2026/june/retail-loss-self-checkout'
};

export const SCO_FROM_LEVEL = 4;

/* One month of the lanes. egpPerEur and f are 2026 conversions, basket is the floor's average ticket. */
export function scoMonth({ turnoverMonthly, tillsTotal, lanes, basket, egpPerEur }) {
  const share = tillsTotal > 0 ? Math.min(1, lanes / tillsTotal) : 0;
  const tx = basket > 0 ? turnoverMonthly * share / basket : 0;
  const perTx = SCO_LOSS.missRate * SCO_LOSS.missEur * egpPerEur + SCO_LOSS.lookupRate * SCO_LOSS.lookupEur * egpPerEur;
  const attendants = lanes > 0 ? Math.ceil(lanes / SCO_ATTENDANT.lanesPerAttendant) : 0;
  return { share, tx, loss: tx * perTx, attendants, postsSaved: lanes - attendants };
}
