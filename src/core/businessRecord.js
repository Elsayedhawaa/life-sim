/* Phase 5 consolidation: one owner for reading the business list, the
   business/company/supermarket/shop vocabulary, and the book currency a
   business screen prints in. Leaf module: imports nothing, so systems and
   UI can read it without adding import-cycle edges. Save shape unchanged. */

/* The business list, accepting both the single-business shape
   (S.career.business) and the businesses[] shape. Always live objects. */
export function getBusinesses(S) {
  if (!S || !S.career) return [];
  if (Array.isArray(S.career.businesses) && S.career.businesses.length > 0) {
    return S.career.businesses.filter(b => b);
  }
  if (S.career.business) return [S.career.business];
  return [];
}

/* One behavior everywhere: no id means no business. The staff copy used to
   return the first business for a missing id, so a button with no business
   id acted on whichever business happened to be first. */
export function findBusiness(S, bizId) {
  if (!bizId) return null;
  return getBusinesses(S).find(b => b && b.id === bizId) || null;
}

/* Four vocabularies, one record. Every word the game uses for a business
   maps to one kind here; touched code reads this registry instead of
   re-deciding from id prefixes in place. */
export const BUSINESS_VOCABULARY = Object.freeze({
  business: 'shop',
  shop: 'shop',
  company: 'company',
  enterprise: 'company',
  supermarket: 'supermarket'
});

export function businessKindOf(biz) {
  const typeId = String(biz?.typeId || biz?.id || '');
  if (typeId === 'supermarket') return BUSINESS_VOCABULARY.supermarket;
  if (typeId === 'tech_founder' || typeId.startsWith('enterprise_')) return BUSINESS_VOCABULARY.company;
  return BUSINESS_VOCABULARY.business;
}

export function isCompanyBusiness(biz) {
  return businessKindOf(biz) === BUSINESS_VOCABULARY.company;
}

/* The money a business books in: its figures currency, else its country,
   else the household's. One chain, read everywhere. */
export function businessBookCurrency(S, biz) {
  return biz?.figuresCurrency || biz?.country || S?.country || null;
}

/* The one BOOK global. A screen sets it once from the business being shown
   and its formatter reads it; two duplicated globals meant whichever screen
   set its own last decided the printed currency. */
let BOOK = null;
export function setBookCurrency(S, biz) {
  BOOK = businessBookCurrency(S, biz);
  return BOOK;
}
export function getBookCurrency() {
  return BOOK;
}
