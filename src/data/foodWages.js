/* Egyptian monthly wages for the roles a café or restaurant hires, each one a dated posting in 2026 money. The
   private-sector minimum wage is 7,000 a month and the employer's social insurance adds 18.75% on top of the wage
   (both from the EMSA7 café cost guide for Egypt, 13 Nov 2026, prices as of November 2026). A role with no posting of
   its own keeps the calibrated factor rather than being priced off a neighbour. */
export const FOOD_WAGES = {
  barista: { perMonth: 9500, label: 'barista', source: 'Ministry of Labour vacancy list, 560 hotel and restaurant jobs in Cairo, barista at 9,500 a month', date: '2026-11-10', url: 'https://www.youm7.com/story/2026/11/10/%D8%A8%D8%B1%D9%88%D8%A7%D8%AA%D8%A8-%D8%AA%D8%B5%D9%84-%D9%84%D9%8013-%D8%A3%D9%84%D9%81-%D8%AC%D9%86%D9%8A%D9%87-%C2%AB%D8%A7%D9%84%D8%B9%D9%85%D9%84%C2%BB-%D8%AA%D8%B9%D9%84%D9%86-560-%D9%81%D8%B1%D8%B5%D8%A9-%D8%B9%D9%85%D9%84/7613376' },
  chef: { perMonth: 9000, label: 'chef', source: 'same Ministry of Labour list, chef at 9,000 a month', date: '2026-11-10', url: 'https://www.youm7.com/story/2026/11/10/%D8%A8%D8%B1%D9%88%D8%A7%D8%AA%D8%A8-%D8%AA%D8%B5%D9%84-%D9%84%D9%8013-%D8%A3%D9%84%D9%81-%D8%AC%D9%86%D9%8A%D9%87-%C2%AB%D8%A7%D9%84%D8%B9%D9%85%D9%84%C2%BB-%D8%AA%D8%B9%D9%84%D9%86-560-%D9%81%D8%B1%D8%B5%D8%A9-%D8%B9%D9%85%D9%84/7613376' },
  cashier: { perMonth: 7700, label: 'cashier', source: 'same Ministry of Labour list, cashier at 7,700 a month', date: '2026-11-10', url: 'https://www.youm7.com/story/2026/11/10/%D8%A8%D8%B1%D9%88%D8%A7%D8%AA%D8%A8-%D8%AA%D8%B5%D9%84-%D9%84%D9%8013-%D8%A3%D9%84%D9%81-%D8%AC%D9%86%D9%8A%D9%87-%C2%AB%D8%A7%D9%84%D8%B9%D9%85%D9%84%C2%BB-%D8%AA%D8%B9%D9%84%D9%86-560-%D9%81%D8%B1%D8%B5%D8%A9-%D8%B9%D9%85%D9%84/7613376' },
  cook: { perMonth: 13000, label: 'assistant chef', source: 'same Ministry of Labour list, assistant chef at 13,000 a month, which is the figure printed for that role', date: '2026-11-10', url: 'https://www.youm7.com/story/2026/11/10/%D8%A8%D8%B1%D9%88%D8%A7%D8%AA%D8%A8-%D8%AA%D8%B5%D9%84-%D9%84%D9%8013-%D8%A3%D9%84%D9%81-%D8%AC%D9%86%D9%8A%D9%87-%C2%AB%D8%A7%D9%84%D8%B9%D9%85%D9%84%C2%BB-%D8%AA%D8%B9%D9%84%D9%86-560-%D9%81%D8%B1%D8%B5%D8%A9-%D8%B9%D9%85%D9%84/7613376' }
};
/* The businesses these postings price: the food ventures and any company in the food sector. */
export const FOOD_BIZ_TYPES = ['cafe', 'restaurant', 'bakery', 'roastery_chain'];
export function foodWage(role) { return FOOD_WAGES[String(role || '').toLowerCase()] || null; }
