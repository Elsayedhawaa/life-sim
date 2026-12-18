/* ============================================================================
   World Life — Anthropic-Style Fine-Line Pen-and-Ink Editorial Sketch Engine
   Multi-variant seed-randomized vector stipple, cross-hatch & warm watercolor
   vignettes for story scenes, plus family and friends diagram.
   ========================================================================== */

import { resolveInkPortraitFile } from './portraits.js';

function hashSketchSeed(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.abs(Math.trunc(val));
  const s = String(val ?? '0');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function renderEditorialSketchSvg(category = 'life', width = 128, height = 84, variantSeed = 0) {
  const ink = '#191816';
  const inkSoft = 'rgba(25, 24, 22, 0.36)';
  const clay = 'rgba(200, 75, 49, 0.22)';
  const sage = 'rgba(44, 94, 79, 0.20)';
  const ochre = 'rgba(169, 113, 21, 0.20)';
  const slate = 'rgba(29, 53, 87, 0.18)';

  const cat = String(category || 'life').toLowerCase();
  const h = hashSketchSeed(variantSeed);
  const v = h % 3; // 3 distinct hand-drawn compositions per category!
  const paperBg = ['#FAF6EE', '#FBF8F1', '#F7F5EE', '#FAF4EC'][h % 4];
  const sunX = 24 + (h % 76);

  let motif = '';
  if (cat === 'education' || cat === 'study') {
    if (v === 0) {
      // Variant 0: Classical archway, stacked folios & open manuscript
      motif = `
        <ellipse cx="64" cy="68" rx="46" ry="7" fill="${ochre}"/>
        <path d="M24,68 L24,30 A22,20 0 0,1 68,30 L68,68" fill="none" stroke="${ink}" stroke-width="1.2"/>
        <path d="M29,68 L29,32 A17,15 0 0,1 63,32 L63,68" fill="none" stroke="${inkSoft}" stroke-width="0.8"/>
        <rect x="64" y="54" width="38" height="7" rx="1" fill="#FAF6EE" stroke="${ink}" stroke-width="1.1"/>
        <rect x="67" y="47" width="34" height="7" rx="1" fill="${clay}" stroke="${ink}" stroke-width="1.1"/>
        <path d="M68,47 Q77,39 85,45 Q93,39 102,47" fill="#FFFDF9" stroke="${ink}" stroke-width="1.1"/>
        <circle cx="46" cy="36" r="6" fill="none" stroke="${ink}" stroke-width="0.9" stroke-dasharray="2 1.5"/>
      `;
    } else if (v === 1) {
      // Variant 1: Brass astrolabe, fountain pen nib & inkwell
      motif = `
        <circle cx="52" cy="42" r="24" fill="${sage}"/>
        <circle cx="52" cy="42" r="20" fill="none" stroke="${ink}" stroke-width="1.15"/>
        <circle cx="52" cy="42" r="12" fill="none" stroke="${ink}" stroke-width="0.85" stroke-dasharray="3 2"/>
        <line x1="32" y1="42" x2="72" y2="42" stroke="${inkSoft}" stroke-width="0.8"/>
        <line x1="52" y1="20" x2="52" y2="64" stroke="${inkSoft}" stroke-width="0.8"/>
        <polygon points="88,18 96,34 92,52 84,52 80,34" fill="#FFFDF9" stroke="${ink}" stroke-width="1.15"/>
        <line x1="88" y1="18" x2="88" y2="36" stroke="${ink}" stroke-width="1"/>
        <circle cx="88" cy="37" r="1.8" fill="#C84B31"/>
        <rect x="81" y="52" width="14" height="14" rx="2" fill="${clay}" stroke="${ink}" stroke-width="1.15"/>
      `;
    } else {
      // Variant 2: University colonnade & graduation scroll with wax seal
      motif = `
        <ellipse cx="64" cy="66" rx="48" ry="6" fill="${slate}"/>
        ${[24, 44, 64].map(cx => `
          <rect x="${cx - 4}" y="24" width="8" height="38" fill="#FFFDF9" stroke="${ink}" stroke-width="1.05"/>
          <path d="M${cx - 4},24 A10,8 0 0,1 ${cx + 16},24" fill="none" stroke="${ink}" stroke-width="1.05"/>
        `).join('')}
        <rect x="68" y="44" width="40" height="12" rx="5" transform="rotate(-14 88 50)" fill="#FFFDF9" stroke="${ink}" stroke-width="1.15"/>
        <circle cx="88" cy="50" r="4.2" fill="#C84B31" stroke="${ink}" stroke-width="0.9"/>
      `;
    }
  } else if (cat === 'work' || cat === 'business') {
    if (v === 0) {
      motif = `
        <ellipse cx="64" cy="70" rx="48" ry="6" fill="${sage}"/>
        <line x1="18" y1="70" x2="110" y2="70" stroke="${ink}" stroke-width="1.1"/>
        <rect x="28" y="24" width="18" height="46" fill="#FAF6EE" stroke="${ink}" stroke-width="1.15"/>
        <line x1="33" y1="26" x2="33" y2="68" stroke="${inkSoft}" stroke-width="0.7"/>
        <line x1="41" y1="26" x2="41" y2="68" stroke="${inkSoft}" stroke-width="0.7"/>
        <rect x="25" y="20" width="24" height="4" fill="${clay}" stroke="${ink}" stroke-width="1.1"/>
        <path d="M54,64 Q74,58 98,24" fill="none" stroke="#C84B31" stroke-width="1.4"/>
        <circle cx="98" cy="24" r="2.5" fill="#C84B31"/>
        <line x1="78" y1="20" x2="68" y2="68" stroke="${ink}" stroke-width="1.2"/>
        <line x1="78" y1="20" x2="88" y2="68" stroke="${ink}" stroke-width="1.2"/>
        <circle cx="78" cy="18" r="3" fill="#FAF6EE" stroke="${ink}" stroke-width="1.1"/>
      `;
    } else if (v === 1) {
      // Executive skyline towers & vintage leather attaché folio
      motif = `
        <rect x="20" y="34" width="20" height="34" fill="${slate}" stroke="${ink}" stroke-width="1.1"/>
        <rect x="42" y="18" width="22" height="50" fill="#FFFDF9" stroke="${ink}" stroke-width="1.15"/>
        <polygon points="42,18 53,10 64,18" fill="${ochre}" stroke="${ink}" stroke-width="1.1"/>
        <rect x="68" y="42" width="38" height="26" rx="3" fill="${clay}" stroke="${ink}" stroke-width="1.2"/>
        <path d="M80,42 L80,36 L94,36 L94,42" fill="none" stroke="${ink}" stroke-width="1.2"/>
        <rect x="84" y="51" width="6" height="5" fill="#FAF6EE" stroke="${ink}" stroke-width="0.9"/>
      `;
    } else {
      // Merchant balance scale & precision gearwheel
      motif = `
        <ellipse cx="64" cy="68" rx="44" ry="5" fill="${ochre}"/>
        <line x1="64" y1="16" x2="64" y2="68" stroke="${ink}" stroke-width="1.3"/>
        <line x1="34" y1="28" x2="94" y2="24" stroke="${ink}" stroke-width="1.2"/>
        <path d="M26,46 Q34,54 42,46 Z" fill="${clay}" stroke="${ink}" stroke-width="1.1"/>
        <line x1="34" y1="28" x2="28" y2="46" stroke="${inkSoft}" stroke-width="0.8"/>
        <line x1="34" y1="28" x2="40" y2="46" stroke="${inkSoft}" stroke-width="0.8"/>
        <path d="M86,42 Q94,50 102,42 Z" fill="${sage}" stroke="${ink}" stroke-width="1.1"/>
        <line x1="94" y1="24" x2="88" y2="42" stroke="${inkSoft}" stroke-width="0.8"/>
        <line x1="94" y1="24" x2="100" y2="42" stroke="${inkSoft}" stroke-width="0.8"/>
      `;
    }
  } else if (cat === 'relationship' || cat === 'marriage' || cat === 'family') {
    if (v === 0) {
      motif = `
        <circle cx="64" cy="42" r="28" fill="${clay}"/>
        <line x1="42" y1="10" x2="42" y2="24" stroke="${ink}" stroke-width="1"/>
        <polygon points="36,24 48,24 51,34 46,48 38,48 33,34" fill="#FFFDF7" stroke="${ink}" stroke-width="1.15"/>
        <circle cx="42" cy="35" r="3" fill="#EAB308" opacity="0.65"/>
        <circle cx="74" cy="48" r="11" fill="none" stroke="${ink}" stroke-width="1.25"/>
        <circle cx="84" cy="48" r="11" fill="none" stroke="#A97115" stroke-width="1.25"/>
        <path d="M22,66 Q56,56 96,26" fill="none" stroke="${ink}" stroke-width="1.1"/>
      `;
    } else if (v === 1) {
      // Arabic brass coffee dallah, twin porcelain cups & date palm frond
      motif = `
        <ellipse cx="64" cy="64" rx="44" ry="8" fill="${ochre}"/>
        <path d="M46,62 L50,32 L62,32 L66,62 Z" fill="#FFFDF7" stroke="${ink}" stroke-width="1.2"/>
        <polygon points="49,32 56,19 63,32" fill="${clay}" stroke="${ink}" stroke-width="1.15"/>
        <path d="M50,38 Q34,36 30,28 Q38,44 48,46" fill="none" stroke="${ink}" stroke-width="1.2"/>
        <path d="M64,36 Q75,36 73,50 Q71,56 65,54" fill="none" stroke="${ink}" stroke-width="1.15"/>
        <path d="M80,54 L90,54 L88,63 L82,63 Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.1"/>
        <path d="M94,54 L104,54 L102,63 L96,63 Z" fill="${sage}" stroke="${ink}" stroke-width="1.1"/>
      `;
    } else {
      // Courtyard mashrabiya window arch & twin cypresses
      motif = `
        <rect x="38" y="16" width="52" height="52" rx="2" fill="${sage}"/>
        <path d="M46,68 L46,34 A18,16 0 0,1 82,34 L82,68 Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.2"/>
        <line x1="64" y1="18" x2="64" y2="68" stroke="${inkSoft}" stroke-width="0.8"/>
        <line x1="46" y1="46" x2="82" y2="46" stroke="${inkSoft}" stroke-width="0.8"/>
        <ellipse cx="26" cy="46" rx="6" ry="18" fill="${clay}" stroke="${ink}" stroke-width="1.05"/>
        <ellipse cx="102" cy="46" rx="6" ry="18" fill="${clay}" stroke="${ink}" stroke-width="1.05"/>
      `;
    }
  } else if (cat === 'health' || cat === 'medical') {
    if (v === 0) {
      motif = `
        <ellipse cx="64" cy="44" rx="38" ry="26" fill="${sage}"/>
        <path d="M14,46 L38,46 L45,28 L53,62 L61,20 L69,52 L75,46 L114,46" fill="none" stroke="#186A47" stroke-width="1.5" stroke-linejoin="round"/>
        <circle cx="61" cy="20" r="2.5" fill="#C84B31"/>
      `;
    } else if (v === 1) {
      // Stethoscope & botanical medicinal sprig
      motif = `
        <circle cx="64" cy="42" r="26" fill="${ochre}"/>
        <path d="M42,22 C42,46 66,46 66,22" fill="none" stroke="${ink}" stroke-width="1.35"/>
        <path d="M54,40 C54,60 84,64 88,46" fill="none" stroke="${ink}" stroke-width="1.35"/>
        <circle cx="88" cy="42" r="6.5" fill="#FFFDF9" stroke="#186A47" stroke-width="1.4"/>
        <circle cx="88" cy="42" r="2.2" fill="#C84B31"/>
      `;
    } else {
      // Apothecary mortar, pestle & cross seal
      motif = `
        <ellipse cx="64" cy="64" rx="40" ry="6" fill="${clay}"/>
        <path d="M40,40 L88,40 Q84,64 64,64 Q44,64 40,40 Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.25"/>
        <line x1="72" y1="40" x2="84" y2="20" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M26,28 L34,28 M30,24 L30,32" stroke="#186A47" stroke-width="1.8"/>
      `;
    }
  } else if (cat === 'visa' || cat === 'world') {
    if (v === 0) {
      motif = `
        <circle cx="56" cy="43" r="27" fill="${ochre}"/>
        <circle cx="56" cy="43" r="25" fill="none" stroke="${ink}" stroke-width="1.15"/>
        <ellipse cx="56" cy="43" rx="12" ry="25" fill="none" stroke="${ink}" stroke-width="0.9"/>
        <ellipse cx="56" cy="43" rx="25" ry="9" fill="none" stroke="${ink}" stroke-width="0.9"/>
        <path d="M22,58 Q62,12 108,26" fill="none" stroke="#C84B31" stroke-width="1.35" stroke-dasharray="3 2"/>
        <polygon points="108,26 100,23 102,30" fill="#C84B31"/>
      `;
    } else if (v === 1) {
      // Inked consular passport stamp & compass rose
      motif = `
        <rect x="22" y="20" width="52" height="44" rx="4" transform="rotate(-6 48 42)" fill="#FFFDF9" stroke="${ink}" stroke-width="1.2"/>
        <circle cx="48" cy="42" r="14" fill="${clay}" stroke="#C84B31" stroke-width="1.2" stroke-dasharray="3 1.5"/>
        <g transform="translate(94, 42)">
          <circle cx="0" cy="0" r="16" fill="${slate}" stroke="${ink}" stroke-width="1.1"/>
          <polygon points="0,-14 3.5,0 0,14 -3.5,0" fill="${ink}"/>
          <polygon points="-14,0 0,-3.5 14,0 0,3.5" fill="#FAF6EE" stroke="${ink}" stroke-width="0.8"/>
        </g>
      `;
    } else {
      // Felucca / Clipper sail on horizon + meridian sun
      motif = `
        <circle cx="${sunX}" cy="24" r="10" fill="${clay}"/>
        <path d="M56,60 L56,16 L84,54 Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.2"/>
        <path d="M53,54 L38,54 L53,26 Z" fill="${ochre}" stroke="${ink}" stroke-width="1.05"/>
        <path d="M32,60 L90,60 L82,66 L40,66 Z" fill="${ink}" opacity="0.82"/>
        <path d="M14,70 Q40,66 66,70 T114,70" fill="none" stroke="${inkSoft}" stroke-width="1"/>
      `;
    }
  } else if (cat === 'money' || cat === 'housing') {
    if (v === 0) {
      motif = `
        <rect x="24" y="22" width="80" height="46" rx="2" fill="${ochre}"/>
        <polygon points="20,34 52,14 84,34" fill="#FAF6EE" stroke="${ink}" stroke-width="1.2"/>
        <rect x="26" y="34" width="52" height="34" fill="#FFFDF9" stroke="${ink}" stroke-width="1.2"/>
        <path d="M46,68 L46,48 A6,6 0 0,1 58,48 L58,68" fill="${clay}" stroke="${ink}" stroke-width="1.1"/>
        <circle cx="94" cy="36" r="8" fill="none" stroke="${ink}" stroke-width="1.2"/>
        <line x1="94" y1="44" x2="94" y2="66" stroke="${ink}" stroke-width="1.2"/>
      `;
    } else if (v === 1) {
      // Stacked bullion ingots & architectural blueprint roll
      motif = `
        <ellipse cx="64" cy="64" rx="46" ry="7" fill="${sage}"/>
        <polygon points="24,56 32,44 62,44 68,56" fill="${ochre}" stroke="${ink}" stroke-width="1.2"/>
        <polygon points="36,44 44,32 74,32 80,44" fill="#FFFDF7" stroke="${ink}" stroke-width="1.2"/>
        <rect x="68" y="20" width="36" height="10" rx="5" transform="rotate(24 86 25)" fill="${slate}" stroke="${ink}" stroke-width="1.15"/>
      `;
    } else {
      // Courtyard villa archways & date palm
      motif = `
        <rect x="18" y="30" width="68" height="38" fill="#FFFDF9" stroke="${ink}" stroke-width="1.2"/>
        <rect x="15" y="26" width="74" height="4" fill="${clay}" stroke="${ink}" stroke-width="1.1"/>
        ${[30, 52, 74].map(ax => `<path d="M${ax - 6},68 L${ax - 6},46 A6,6 0 0,1 ${ax + 6},46 L${ax + 6},68" fill="${ochre}" stroke="${ink}" stroke-width="1"/>`).join('')}
        <line x1="100" y1="68" x2="102" y2="30" stroke="${ink}" stroke-width="1.5"/>
        <path d="M102,30 Q90,22 86,32 M102,30 Q114,22 118,32 M102,30 Q96,16 108,18" fill="none" stroke="#186A47" stroke-width="1.3"/>
      `;
    }
  } else {
    if (v === 0) {
      motif = `
        <circle cx="64" cy="42" r="27" fill="${ochre}"/>
        <circle cx="64" cy="42" r="23" fill="none" stroke="${inkSoft}" stroke-width="0.8" stroke-dasharray="2 2"/>
        <polygon points="48,20 80,20 64,42" fill="#FFFDF9" stroke="${ink}" stroke-width="1.2"/>
        <polygon points="64,42 80,64 48,64" fill="${clay}" stroke="${ink}" stroke-width="1.2"/>
        <line x1="44" y1="20" x2="84" y2="20" stroke="${ink}" stroke-width="1.5"/>
        <line x1="44" y1="64" x2="84" y2="64" stroke="${ink}" stroke-width="1.5"/>
      `;
    } else if (v === 1) {
      // Sun dial, bird in flight & botanical branch
      motif = `
        <circle cx="${sunX}" cy="26" r="14" fill="${clay}"/>
        <path d="M18,62 Q64,44 110,60" fill="none" stroke="${ink}" stroke-width="1.2"/>
        <path d="M44,32 Q50,26 56,32 Q62,26 68,32" fill="none" stroke="${ink}" stroke-width="1.15"/>
        <path d="M76,22 Q81,17 86,22 Q91,17 96,22" fill="none" stroke="${ink}" stroke-width="1.05"/>
        <ellipse cx="64" cy="52" rx="18" ry="6" fill="${sage}" stroke="${ink}" stroke-width="1"/>
      `;
    } else {
      // Open journal diary & steaming morning cup
      motif = `
        <ellipse cx="64" cy="64" rx="46" ry="7" fill="${ochre}"/>
        <path d="M22,58 L56,54 L56,24 L22,28 Z" fill="#FFFDF9" stroke="${ink}" stroke-width="1.15"/>
        <path d="M56,54 L90,58 L90,28 L56,24 Z" fill="#FAF6EE" stroke="${ink}" stroke-width="1.15"/>
        <rect x="94" y="44" width="16" height="16" rx="2" fill="${clay}" stroke="${ink}" stroke-width="1.15"/>
        <path d="M100,38 Q97,32 102,26 M105,39 Q102,33 107,27" fill="none" stroke="${inkSoft}" stroke-width="0.9"/>
      `;
    }
  }

  return `
    <svg viewBox="0 0 128 84" width="${width}" height="${height}" class="editorial-sketch-svg" role="img" aria-label="${cat} vignette" style="flex-shrink:0;border-radius:8px;background:${paperBg};border:1px solid rgba(25,24,22,0.14)">
      ${motif}
    </svg>
  `;
}

/* ============================================================================
   4D ORBITAL FAMILY DYNASTY, PROMISES & WASTA SOCIAL CONSTELLATION DIAGRAM
   Now embeds live circular ink portraits for every orbiting person!
   ========================================================================== */
export function solveConstellationLayout(nodes, opts) {
  const { cx, cy, width, height, nodeR, tagW, tagH } = opts;
  const pad = 4;
  /* the legend line owns the top band of the canvas; nothing may be placed over it */
  const top = Number(opts.top) || 0;
  const slotW = tagW, slotH = nodeR * 2 + 4 + tagH;
  const slot = (x, y) => ({ x: x - slotW / 2, y: y - nodeR, w: slotW, h: slotH });
  const boxHit = (a, b, gap = 3) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
  const centreBox = { x: cx - 27, y: cy - 27, w: 54, h: 54 };
  const centreDist = nodeR + 27 + 6;
  const pts = nodes.map(n => ({ p: n.p, x: n.x, y: n.y }));
  const clampX = v => Math.max(slotW / 2 + pad, Math.min(width - slotW / 2 - pad, v));
  const clampY = v => Math.max(top + nodeR + pad, Math.min(height - pad - slotH, v));
  const clearCentre = (pt, gap) => {
    const cs = slot(pt.x, pt.y);
    if (!boxHit(cs, centreBox, gap)) return false;
    const penX = Math.min(cs.x + cs.w, centreBox.x + centreBox.w) - Math.max(cs.x, centreBox.x) + gap;
    const penY = Math.min(cs.y + cs.h, centreBox.y + centreBox.h) - Math.max(cs.y, centreBox.y) + gap;
    if (penX < penY) pt.x = clampX(pt.x + (Math.sign(pt.x - cx) || 1) * penX);
    else pt.y = clampY(pt.y + (Math.sign(pt.y - cy) || 1) * penY);
    return true;
  };
  const separate = (a, b, gap) => {
    const sa = slot(a.x, a.y), sb = slot(b.x, b.y);
    if (!boxHit(sa, sb, gap)) return false;
    const penX = slotW + gap - Math.abs(b.x - a.x);
    const penY = slotH + gap - Math.abs(b.y - a.y);
    if (penX < penY) {
      const sg = Math.sign(b.x - a.x) || 1;
      a.x -= (penX / 2) * sg; b.x += (penX / 2) * sg;
    } else {
      const sg = Math.sign(b.y - a.y) || 1;
      a.y -= (penY / 2) * sg; b.y += (penY / 2) * sg;
    }
    return true;
  };
  for (const pt of pts) { pt.x = clampX(pt.x); pt.y = clampY(pt.y); }
  for (let it = 0; it < 200; it++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - cx, dy = pts[i].y - cy;
      const d = Math.hypot(dx, dy) || 1;
      if (d < centreDist) { const push = centreDist - d; pts[i].x += (dx / d) * push; pts[i].y += (dy / d) * push; moved = true; }
      for (let j = i + 1; j < pts.length; j++) if (separate(pts[i], pts[j], 3)) moved = true;
      if (clearCentre(pts[i], 4)) moved = true;
      pts[i].x = clampX(pts[i].x); pts[i].y = clampY(pts[i].y);
    }
    if (!moved) break;
  }
  for (let pass = 0; pass < 120; pass++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) if (separate(pts[i], pts[j], 4)) moved = true;
      if (clearCentre(pts[i], 5)) moved = true;
      pts[i].x = clampX(pts[i].x); pts[i].y = clampY(pts[i].y);
    }
    if (!moved) break;
  }
  /* Relaxation is local: with a big cast it can settle with two portraits pinned against the same edge.
     If anything is still touching, fall back to a packed grid of slots around the centre, which cannot
     overlap by construction and still keeps the closest people nearest the middle. */
  const stillTouching = () => {
    for (let i = 0; i < pts.length; i++) {
      if (boxHit(slot(pts[i].x, pts[i].y), centreBox, 1)) return true;
      for (let j = i + 1; j < pts.length; j++) if (boxHit(slot(pts[i].x, pts[i].y), slot(pts[j].x, pts[j].y), 1)) return true;
    }
    return false;
  };
  let gridHeight = height;
  if (stillTouching()) {
    const cols = Math.max(1, Math.floor((width - pad * 2 + 4) / (slotW + 4)));
    const buildCells = limitH => {
      const cells = [];
      for (let r = 0; r < 60; r++) {
        for (let c = 0; c < cols; c++) {
          const x = pad + slotW / 2 + c * (slotW + 4);
          const y = top + pad + nodeR + r * (slotH + 4);
          if (y + slotH > limitH - pad) continue;
          if (boxHit(slot(x, y), centreBox, 3)) continue;
          cells.push({ x, y });
        }
      }
      return cells;
    };
    let cells = buildCells(height);
    /* v455b NO REUSED CELLS (reviewer found the symptom, design call mine): the grid used to wrap with
       cells[i % cells.length], so a cast that needed more cells than the canvas held put two people on the
       same spot and drew one name tag on top of another. That is the faint text that showed behind a
       neighbour's tag. The canvas now grows a row at a time until every person has a cell of their own, and
       the returned height carries the growth so the drawing and the tag rects stay inside it. */
    while (cells.length < pts.length && gridHeight < 2400) { gridHeight += slotH + 4; cells = buildCells(gridHeight); }
    cells.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
    pts.forEach((pt, i) => { const c = cells[i]; pt.x = c.x; pt.y = c.y; });
  }
  return {
    width, height: gridHeight, cx, cy, nodeR, tagW, tagH, slotW, slotH,
    nodes: pts.map(pt => ({ p: pt.p, x: pt.x, y: pt.y, tag: { x: pt.x - tagW / 2, y: pt.y + nodeR + 4, w: tagW, h: tagH } })),
  };
}
export function renderSocialConstellationSvg(S, opts = {}) {
  /* v454 (design call, mine, disclosed): the diagram used to be light stock in both themes, so in Dark it
     was the one bright cream panel left on the People tab. It now follows the theme: dark paper with light
     ink in Dark, the same parchment and dark ink in Light. Only the colours change; the geometry, the
     portraits, the ring names and every label stay exactly as they were. */
  const dark = opts.dark === true;
  const paper = dark ? '#1E1E27' : '#FAF7F0';
  const ink = dark ? '#F2EDE3' : '#141413';
  const inkSoft = dark ? '#C7BEAC' : '#524C43';
  const tagFill = dark ? 'rgba(35,35,46,0.94)' : 'rgba(255,254,250,0.94)';
  const nodeFill = dark ? '#23232E' : '#FFFEFA';
  const centerFill = dark ? '#23232E' : '#FAF6EE';
  const orbitStroke = dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,19,0.10)';
  const frameBorder = dark ? 'rgba(255,255,255,0.18)' : 'rgba(20,20,19,0.16)';
  /* v454 should-fix (reviewer, agreed): on the dark paper the three semantic colours were too dim to read as
     legend words, and the filaments carried them at 0.62 opacity on top of that. Each tone now has a Dark
     variant, the legend keeps its colour in the dot and prints the words in ink, and the filaments run at
     0.85 in Dark. Also from this pass: the Light ring-name fill moved #7D7569 to #524C43, so the ring names
     clear 4.5:1 on the parchment instead of sitting at 3.9:1. */
  const tone = {
    bond: dark ? '#5FCF9B' : '#186A47',
    wasta: dark ? '#E0AE5A' : '#A97115',
    resent: dark ? '#F08A7C' : '#B42318',
    neutral: dark ? '#C7BEAC' : '#524C43',
  };
  /* v368 — phone-first geometry. The diagram used to be drawn on an 840x304
     canvas that the stylesheet squeezed into a 390px column: every node
     portrait came out around 7px wide and the name tags around 3px, so on
     the phone the game is actually played on the whole kinship map was a
     smudge, and the fixed 268px height letterboxed the 840-wide drawing,
     leaving big empty bands above and below it. The canvas is now sized for
     the 390px column it is always shown in (viewBox 360 wide, height auto),
     the orbit multipliers are tightened to match, and the ring names moved
     to a legend line at the top so they no longer sit under the nodes.
     Design call: the surface stays light stock in both themes (#FAF7F0) like
     the other ink diagrams, so ink colours need no dark override. */
  const cx = 180, cy = 176;
  const RX = 1.42, RY = 0.60;          /* orbit ellipse shape on the 360px canvas */
  const rings = [
    { r: 42, label: 'YOUR HOUSEHOLD' },
    { r: 76, label: 'YOUR FAMILY' },
    { r: 108, label: 'FRIENDS & WORK' }
  ];

  const innerIds = [...(S.relations.spouseIds || []), ...(S.relations.partnerId ? [S.relations.partnerId] : []), ...(S.relations.childIds || [])];
  const midIds = [S.relations.fatherId, S.relations.motherId, ...(S.relations.siblingIds || []), ...(S.relations.extendedKinIds || [])].filter(Boolean);
  const outerIds = [...(S.relations.friendIds || []), ...(S.relations.bossId ? [S.relations.bossId] : []), ...(S.relations.inLawIds || [])];

  const turnSpin = ((S.turn || 0) % 24) * 0.04; // Subtle living orbital drift as months advance!
  const seen = new Set();
  const buildOrbit = (ids, radius, phaseOffset) => {
    const valid = [];
    for (const id of ids) {
      if (!id || seen.has(id)) continue;
      const p = S.people[id];
      if (!p || !p.alive) continue;
      seen.add(id);
      valid.push(p);
    }
    return valid.slice(0, 8).map((p, idx) => {
      const ang = phaseOffset + turnSpin + (idx / Math.max(1, valid.length)) * Math.PI * 2;
      return {
        p,
        x: cx + Math.cos(ang) * radius * RX,
        y: cy + Math.sin(ang) * radius * RY
      };
    });
  };

  const nodes = [
    ...buildOrbit(innerIds, rings[0].r, -Math.PI / 2),
    ...buildOrbit(midIds, rings[1].r, -Math.PI / 4),
    ...buildOrbit(outerIds, rings[2].r, 0.25)
  ];
  /* v455 NO OVERLAPS (design call, mine, disclosed): the old diagram put up to eight portraits on a 42px
     orbit and dropped a 78px name tag under each one, so on a phone the tags ran into the centre portrait,
     into each other, and off the left edge ("udrey · 100%"). The layout is now solved, not hand-placed:
     portraits are pushed apart by a fixed number of relaxation passes (against each other and against the
     centre), kept inside the canvas, and each name tag is placed above or below its own portrait and then
     shifted until it touches nothing. The canvas grows with the cast so a bigger family gets more room
     instead of a thicker crowd. The art, portraits, rings and filaments are unchanged. */
  const R_NODE = 17.5, TAG_H = 14;
  /* v455 should-fix (reviewer, agreed): a fixed 78px tag could not hold the longer names. Maximilian,
     Abdelrahman and Chukwuemeka ran past the rect edge (the longest measured 89px). The tag width is now
     measured from the label it has to hold, in DM Sans bold at 9.2px (5.05px per character is the width the
     browser draws, measured on these names), and capped at 104px so a 24-person cast still fits the 360px
     canvas in three columns. A name too long even at 104px is ellipsized, and the full label stays on the
     node as its <title>, so nothing is lost, it is only shortened on the drawing. */
  const textW = s => String(s).length * 5.05;
  const labelFor = nd => `${nd.p.firstName} · ${Math.round(nd.p.rel?.affection ?? 60)}%`;
  const TAG_W = Math.max(78, Math.min(104, Math.ceil(Math.max(...nodes.map(nd => textW(labelFor(nd)))) + 12)));
  const castN = nodes.length;
  const H = Math.min(560, 300 + Math.max(0, castN - 8) * 16);
  const layout = solveConstellationLayout(nodes, { cx, cy, width: 360, height: H, nodeR: R_NODE, tagW: TAG_W, tagH: TAG_H, top: 50 });

  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /* Shorten the label to the width the tag actually has, keeping the percent readable. */
  const fitLabel = (label, w) => {
    const room = w - 8;
    if (textW(label) <= room) return label;
    const pct = label.slice(label.lastIndexOf(' · '));
    let name = label.slice(0, label.lastIndexOf(' · '));
    while (name.length > 1 && textW(name + '\u2026' + pct) > room) name = name.slice(0, -1);
    return name + '\u2026' + pct;
  };
  const playerImg = resolveInkPortraitFile(S.player);
  /* Name tags are 78 wide; keep them inside the 360px canvas. */
  const placed = layout.nodes;

  return `
    <svg viewBox="0 0 360 ${layout.height}" role="img" aria-label="Family and friends diagram" style="width:100%;max-width:520px;height:auto;display:block;margin:0 auto 12px;background:${paper};border:1px solid ${frameBorder};border-radius:12px">
      <defs>
        <radialGradient id="constCoreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(200,75,49,0.18)"/>
          <stop offset="100%" stop-color="rgba(200,75,49,0)"/>
        </radialGradient>
        <clipPath id="constPlayerClip">
          <circle cx="${cx}" cy="${cy}" r="24"/>
        </clipPath>
        ${nodes.map((nd, idx) => `<clipPath id="constNodeClip_${idx}"><circle cx="0" cy="0" r="16"/></clipPath>`).join('')}
      </defs>

      <!-- Ring names, as a legend line so they never sit under a node. -->
      <text x="14" y="16" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" fill="${inkSoft}" letter-spacing="0.5">${rings.map(rg => `⌾ ${esc(rg.label)}`).join('   ')}</text>

      <circle cx="${cx}" cy="${cy}" r="112" fill="url(#constCoreGlow)"/>

      <!-- Concentric Elliptical Kinship Orbits -->
      ${rings.map(rg => `
        <ellipse cx="${cx}" cy="${cy}" rx="${(rg.r * RX).toFixed(1)}" ry="${(rg.r * RY).toFixed(1)}" fill="none" stroke="${orbitStroke}" stroke-width="0.9" stroke-dasharray="4 3"/>
      `).join('')}

      <!-- Curved Bezier Relationship Filaments -->
      ${placed.map(nd => {
        const aff = nd.p.rel?.affection ?? 60;
        const res = nd.p.rel?.resentment ?? 0;
        const hasOpenPromise = (nd.p.rel?.promises || []).some(pr => pr.status === 'open');
        const canWasta = ((nd.p.rel?.respect || 0) + (nd.p.rel?.trust || 0)) >= 108 && (nd.p.career?.monthlyIncomeNative || 0) > 0;
        const stroke = res >= 40 ? tone.resent : canWasta ? tone.wasta : aff >= 70 ? tone.bond : tone.neutral;
        const sw = (1.0 + (aff / 100) * 1.8).toFixed(2);
        const mx = (cx + nd.x) / 2;
        const my = (cy + nd.y) / 2 - 14;
        return `
          <path d="M${cx},${cy} Q${mx.toFixed(1)},${my.toFixed(1)} ${nd.x.toFixed(1)},${nd.y.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${sw}" opacity="${dark ? '0.85' : '0.62'}" ${hasOpenPromise ? 'stroke-dasharray="4 2"' : ''}/>
        `;
      }).join('')}

      <!-- Player Center Portrait Sun Node -->
      <circle cx="${cx}" cy="${cy}" r="27" fill="${centerFill}" stroke="#C84B31" stroke-width="2.4"/>
      ${playerImg ? `<image href="assets/portraits/${playerImg}" x="${cx - 24}" y="${cy - 24}" width="48" height="48" clip-path="url(#constPlayerClip)" preserveAspectRatio="xMidYMid slice"/>` : ''}
      <circle cx="${cx}" cy="${cy}" r="24.5" fill="none" stroke="#C84B31" stroke-width="1.8"/>

      <!-- Orbiting NPC Portrait Nodes -->
      ${placed.map((nd, idx) => {
        const aff = Math.round(nd.p.rel?.affection ?? 60);
        const res = nd.p.rel?.resentment ?? 0;
        const canWasta = ((nd.p.rel?.respect || 0) + (nd.p.rel?.trust || 0)) >= 108 && (nd.p.career?.monthlyIncomeNative || 0) > 0;
        const ringCol = res >= 40 ? tone.resent : canWasta ? tone.wasta : aff >= 70 ? tone.bond : (dark ? '#8FA8D8' : '#1D3557');
        const pImg = resolveInkPortraitFile(nd.p);
        const tag = nd.tag;
        return `
          <g transform="translate(${nd.x.toFixed(1)}, ${nd.y.toFixed(1)})">
            <circle cx="0" cy="0" r="17.5" fill="${nodeFill}" stroke="${ringCol}" stroke-width="2.1"/>
            ${pImg ? `<image href="assets/portraits/${pImg}" x="-16" y="-16" width="32" height="32" clip-path="url(#constNodeClip_${idx})" preserveAspectRatio="xMidYMid slice"/>` : ''}
            <circle cx="0" cy="0" r="16.3" fill="none" stroke="${ringCol}" stroke-width="1.6"/>
            <rect x="${(tag.x - nd.x).toFixed(1)}" y="${(tag.y - nd.y).toFixed(1)}" width="${tag.w}" height="${tag.h}" rx="4" fill="${tagFill}" stroke="${frameBorder}" stroke-width="0.7"/>
            <text x="${(tag.x + tag.w / 2 - nd.x).toFixed(1)}" y="${(tag.y + tag.h - 4 - nd.y).toFixed(1)}" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="9.2" font-weight="700" fill="${ink}">${esc(fitLabel(labelFor(nd), tag.w))}</text>
            <title>${esc(labelFor(nd))}</title>
          </g>
        `;
      }).join('')}

      <!-- Legend -->
      <g transform="translate(14, 32)" font-family="JetBrains Mono, monospace" font-size="8" fill="${inkSoft}">
        <text x="0" y="0"><tspan fill="${tone.bond}">●</tspan> <tspan fill="${ink}" font-weight="700">Close (70%+)</tspan>    <tspan fill="${tone.wasta}">●</tspan> <tspan fill="${ink}" font-weight="700">Can vouch for you</tspan></text>
        <text x="0" y="13"><tspan fill="${tone.resent}">●</tspan> <tspan fill="${ink}" font-weight="700">Resentment</tspan>    <tspan fill="${inkSoft}">╌╌ Open promise</tspan></text>
      </g>
    </svg>
  `;
}
