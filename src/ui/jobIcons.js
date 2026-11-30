/* v395 SECTOR ICONS for jobs. DESIGN CALLS (mine, disclosed): one small line-icon set drawn for this game (24 unit grid, round
   strokes, the same ring treatment as the requirement icons). Each real track id maps to one sector; ids not listed use the
   briefcase. The mapping is my judgement of what each track looks like at a glance, not an official classification. */
const SECTOR_PATHS = {
  bank: 'M3 9.5L12 4l9 5.5H3zM6 12v6M10 12v6M14 12v6M18 12v6M3.5 20.5h17',
  hospital: 'M5 4.5h14v15H5zM12 8v6M9 11h6M10 19.5v-3h4v3',
  pharmacy: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5V4z',
  teaching: 'M12 6.2C10 4.8 7 4.3 4 4.8v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.4zM12 6.2v13',
  tech: 'M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.6 6.5l-3.2 11',
  law: 'M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a3 3 0 005 0L5 7zM19 7l-2.5 6a3 3 0 005 0L19 7z',
  retail: 'M5 8.5h14l-1 11.5H6L5 8.5zM9 8.5V7.2a3 3 0 016 0v1.3',
  trades: 'M14.2 4.8l5 5-2.6 2.6-5-5 2.6-2.6zM12.3 8.8L4.8 16.3a2.1 2.1 0 003 3l7.5-7.5',
  hospitality: 'M3.5 17.5h17M5.5 17.5a6.5 6.5 0 0113 0M12 11V8.5M10.2 8.5h3.6M3.5 20h17',
  aviation: 'M21 15.5l-8.5-4.5V5.5a1.5 1.5 0 00-3 0V11L1 15.5V18l8.5-2.2V20L7 21.5V23l5-1.5 5 1.5v-1.5L14.5 20v-4.2L21 18v-2.5z',
  transport: 'M5 4.5h14v11.5H5zM5 10.5h14M8 19.5V16M16 19.5V16M8.5 13.2h.01M15.5 13.2h.01',
  government: 'M6 21V4M6 5h11.5l-2.2 3.6 2.2 3.6H6',
  media: 'M3 7h12.5v10H3zM15.5 11l5.5-3v8l-5.5-3',
  engineering: 'M12 8.6a3.4 3.4 0 100 6.8 3.4 3.4 0 000-6.8zM12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M18 6l-2.1 2.1M8.1 15.9L6 18',
  default: 'M4 8.5h16v11H4zM9 8.5v-2h6v2M4 13.5h16',
};
const MAP = {
  bank: ['finance', 'accounting', 'business', 'investment', 'islamic_finance', 'sovereign_pe', 'fintech_product', 'quant_risk'],
  hospital: ['medicine', 'surgery', 'pediatrics', 'cardiology', 'nursing', 'dentistry', 'psychology', 'veterinary', 'physiotherapy', 'radiology_imaging', 'cardiology_surg', 'sports_medicine', 'clinical_psych'],
  pharmacy: ['pharma', 'pharmacy', 'biotech_genomics'],
  teaching: ['teaching', 'academia', 'edtech_curriculum'],
  tech: ['software', 'tech', 'analytics', 'data_science', 'data_analyst', 'cybersecurity', 'cybersecurity_analyst', 'product', 'product_design', 'qa_engineering', 'web_development', 'mobile_app_development', 'cloud_devops_engineer', 'ai_automation', 'ai_ml', 'legacy_mainframe', 'legacy_pc_support', 'semiconductor_vlsi', 'telecom_5g'],
  law: ['law', 'prosecutor', 'international_arb'],
  retail: ['entry', 'sales', 'marketing', 'ecommerce_operations', 'ecommerce_growth'],
  trades: ['trades', 'ev_technician', 'legacy_radio_tv_repair', 'legacy_linotype', 'legacy_darkroom', 'mining_minerals', 'agritech_food'],
  hospitality: ['hospitality', 'hospitality_luxury', 'legacy_travel_agent'],
  aviation: ['aviation', 'aviation_pilot', 'aerospace_sat'],
  transport: ['last_mile_delivery_ops', 'supply_chain_ports', 'automotive_ev'],
  government: ['government', 'diplomacy_policy', 'urban_masterplan'],
  media: ['media', 'media_film', 'digital_content_creator', 'social_media_management', 'legacy_video_store'],
  engineering: ['engineering', 'civil_eng', 'architect', 'robotics_automation', 'renewable_energy', 'renewable_solar', 'petroleum_energy', 'real_estate_dev'],
};
export const SECTOR_OF_TRACK = {};
for (const [sector, ids] of Object.entries(MAP)) for (const id of ids) SECTOR_OF_TRACK[id] = sector;
export function sectorOf(trackId) { return SECTOR_OF_TRACK[trackId] || 'default'; }
/* v395 REDO after the user said the art was poor. DESIGN CALL (mine): the thin outline in a pale ring read as clip art. Each sector now
   gets a solid colour tile (a rounded square, one deep colour per sector, chosen by me for contrast with cream) and a bold cream glyph
   with a soft fill, so it reads at 28px and at 56px. The colours carry no meaning beyond telling sectors apart. */
export const SECTOR_TINT = {
  bank: '#1F4E6B', hospital: '#B03A2E', pharmacy: '#2F6B4F', teaching: '#7A4E1D', tech: '#3B3F8F', law: '#5A3A6B', retail: '#A8741A',
  trades: '#5C5A52', hospitality: '#8A3B2A', transport: '#1F6B6B', aviation: '#2F6F9F', government: '#6B1F2F', media: '#A83A6B', engineering: '#4A5A1F', default: '#2A2A28',
};
export function sectorIconHtml(trackId, size = 36) {
  const sector = sectorOf(trackId), inner = Math.round(size * 0.66), tint = SECTOR_TINT[sector] || SECTOR_TINT.default;
  return `<span class="sector-icon" data-sector="${sector}" aria-hidden="true" style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.28)}px;background:linear-gradient(160deg,${tint} 0%,${tint}E0 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,0.28),0 1px 2px rgba(20,20,19,0.35)"><svg width="${inner}" height="${inner}" viewBox="0 0 24 24"><path d="${SECTOR_PATHS[sector]}" fill="rgba(252,249,242,0.16)" stroke="#FCF9F2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
}

/* v397 GIG TILES. DESIGN CALL (mine): gigs have no track id, so the tile is picked from words in the gig's own label by the same sector
   art the jobs use. It is a visual hint only; words not matched fall to the briefcase. */
const GIG_WORDS = [
  /* v398: order matters, the first match wins. "assistant" no longer decides the tile on its own (a library assistant is not a shop). DESIGN CALL (mine):
     no new glyphs, each gig takes the closest existing sector tile. Office jobs take the bank tile (a building), farm the olive engineering tile,
     pets the green care tile. Tile hints only. */
  [/driving school|driving instructor/i, 'transport'],
  [/library|tutor|teach|lesson|translat|coach|class|school/i, 'teaching'],
  [/call cent|receptionist|data entry|office|clerk|admin|secretary/i, 'bank'],
  [/driver|rider|deliver|taxi|cab|courier|uber|careem|car wash|moving|removal/i, 'transport'],
  [/security|guard|steward/i, 'government'],
  [/barista|caf[eé]|waiter|waitress|restaurant|kitchen|cook|chef|hotel|bartend|catering|casino|dealer/i, 'hospitality'],
  [/farm|harvest|orchard|agri|field/i, 'engineering'],
  [/dog|pet|walker|sitter/i, 'pharmacy'],
  [/sweatshop|garment|factory|machin|clean|repair|mechanic|construct|handy|paint|garden|plumb|electric|carpent|labou?r|warehouse|vendor|stall|street/i, 'trades'],
  [/retail|shop|cashier|sales|store|market/i, 'retail'],
  [/web|code|software|design|data|online|freelanc|tech|computer/i, 'tech'],
  [/video|photo|content|creator|music|film|stream|edit/i, 'media'],
  [/care|nurs|clinic|babysit|nanny|pharm|elder|patient/i, 'hospital'],
];
export function sectorForGig(label) { for (const [re, sec] of GIG_WORDS) if (re.test(String(label || ''))) return sec; return 'default'; }
export function gigIconHtml(label, size = 40) {
  const sec = sectorForGig(label);
  const id = Object.keys(SECTOR_OF_TRACK).find(k => SECTOR_OF_TRACK[k] === sec);
  return sectorIconHtml(sec === 'default' ? 'no_such_track' : id, size);
}
