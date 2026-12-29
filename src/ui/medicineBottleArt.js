/* Weak27-E leaf: the medicine-bottle art out of views.js,
   byte-identical apart from the two names gaining their
   exports. Pure table and template; imports nothing.
   views.js imports it back, so its export surface is
   unchanged. */
export const MED_CAP = { severe: '#B4412F', moderate: '#C08A2E', mild: '#4F6B3A' };
export const medBottleArt = (sev) => `<svg class="mcb-art" viewBox="0 0 48 64" aria-hidden="true" focusable="false">
  <rect x="15" y="3" width="18" height="9" rx="2" fill="${MED_CAP[sev] || '#6B6459'}"/>
  <rect x="18" y="12" width="12" height="4" fill="#B9B2A0"/>
  <rect x="10" y="16" width="28" height="44" rx="5" fill="#F7F3EA" stroke="#2E2A20" stroke-width="2"/>
  <rect x="14" y="31" width="20" height="19" rx="2" fill="#EFE9DA" stroke="#B9B2A0"/>
  <path d="M17 37h14M17 42h14M17 47h9" stroke="#B9B2A0" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;
