/* Weak21 slice E: the pure property wording, moved out of
   views.js byte-identical (zoningWord and finishWord gain
   only their exports). They read a code or a name and
   import nothing, so this leaf sits outside every import
   cycle; views.js imports the names back and re-exports
   canonicalDeveloperName, so every render is unchanged
   and the export surface is unchanged. */
/* v676k - A PROGRAM PRINTS AS WORDS, NEVER AS ITS CODE (parent ruling, 5 Dec 2026). The card used to print the raw
   enum: "· [CITIZEN_SUBSIDY]". These are the four programs the engine sells under, in the words a buyer reads. A value
   that is not listed prints nothing, so a new code can never leak onto the card. */
export function programWord(dev, marketCountry) {
  switch (String((dev && dev.program) || '')) {
    case 'offplan': return 'Off-plan';
    case 'ready': return 'Ready to move in';
    /* v676m - an eligibility program prints once, beside the disabled button that it explains, never here as well. */
    default: return '';
  }
}


export function canonicalDeveloperName(name) {
  const n = String(name || '').trim();
  const map = { 'TMG':'Talaat Moustafa Group', 'ORA':'ORA Developers', 'Ora Developers':'ORA Developers', 'SED':'Saudi Egyptian Developers', 'SED / City Edge':'Saudi Egyptian Developers / City Edge', 'ROSHN (PIF)':'ROSHN', 'Retal Urban Dev':'Retal Urban Development', 'NUCA / Private':'NUCA', 'NUCA Ministry of Housing':'NUCA' };
  return map[n] || n;
}
/* c32: land zoning and finish ids read as plain words, never as raw ids */
const ZONING_WORDS = { residential_villas: 'villas', resort_chalet: 'holiday chalets', mixed_use: 'homes and shops', residential: 'homes', commercial: 'shops and offices', agricultural: 'farmland', industrial: 'workshops and factories' };
export function zoningWord(z) { const k = String(z || 'residential'); return ZONING_WORDS[k] || k.replace(/_/g, ' '); }
const FINISH_WORDS = { royal_smart: 'top finish, marble', ultra_super_lux: 'most fancy finish', super_lux: 'very fancy finish', standard: 'full finish', semi_finished: 'half finished', core_shell: 'bare walls, no finish' };
export function finishWord(f) { const k = String(f || 'standard'); return FINISH_WORDS[k] || k.replace(/_/g, ' '); }
