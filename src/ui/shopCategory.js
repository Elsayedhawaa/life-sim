/* Weak19 slice E: the pure shop-category wording, moved out of
   views.js byte-identical (selCatOf gains only its export). It
   reads no state and imports nothing, so this leaf sits outside
   every import cycle; views.js imports the names back and
   re-exports shopCategoryLabel by identity, so every render is
   unchanged. */
/* v224: ONE LABEL FOR A SHOP CATEGORY. The filter select printed the id upper-cased, the chips printed the raw id and CSS capitalised it,
   so one category read "TV" in one place and "Tv" in the next. Every place asks here; ids stay lower-case for the data. */
/* Batch24: a shelf of many things is named in the plural, the same way
   every time: Phones and Watches beside Furniture and Appliances, never
   Phone / Watch / Laptop / Tablet / Desktop / TV as if one were sold. */
const SHOP_CATEGORY_WORDS = { all: 'All', tv: 'TVs', tvs: 'TVs', phone: 'Phones',
  watch: 'Watches', laptop: 'Laptops', tablet: 'Tablets', desktop: 'Desktops',
  appliance: 'Appliances' };
export const selCatOf = (uiState) => String((uiState && uiState.shopCat) || 'all');
export function shopCategoryLabel(id) { const k = String(id ?? ''); return SHOP_CATEGORY_WORDS[k] || (k.charAt(0).toUpperCase() + k.slice(1)); }
