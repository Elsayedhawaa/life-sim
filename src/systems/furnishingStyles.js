/* Furnishing styles catalogue — split out of completeLifeSystems.js
   (weak3 slice D). Pure data plus one pure lookup: this module imports
   nothing, so it sits outside the systems import cycle, and
   completeLifeSystems re-exports the public names so every existing
   import and save shape is unchanged. The pricing/wiring logic that
   reads this catalogue stays in completeLifeSystems. */

/* Reference room size (m²) per kind — median across all A101 plans. */
export const FURNISHING_REFERENCE_M2 = { living: 57, kitchen: 25, bedroom: 40, bathroom: 18, kids: 32, office: 28 };

/* Room m² by home shape — first room of each kind on that shape's plan,
   read from A101_SCHEMATICS. Shapes with no room of a kind fall back to
   the reference median above (scale 1). */
export const FURNISH_ROOM_M2_BY_SHAPE = {
  studio:     { living: 24, kitchen: 9,  bedroom: 16,  bathroom: 9 },
  apartment:  { living: 46, kitchen: 20, bedroom: 28,  bathroom: 10, kids: 18, office: 19 },
  duplex:     { living: 62, kitchen: 30, bedroom: 42,  bathroom: 10, kids: 32, office: 28 },
  penthouse:  { living: 68, kitchen: 32, bedroom: 44,  bathroom: 18, kids: 24 },
  townhouse:  { living: 44, kitchen: 24, bedroom: 36,  bathroom: 6,  kids: 38, office: 18 },
  twin_house: { living: 52, kitchen: 26, bedroom: 40,  bathroom: 10, kids: 48, office: 22 },
  villa:      { living: 74, kitchen: 36, bedroom: 64,  bathroom: 24, kids: 46, office: 38 },
  chalet:     { living: 42, kitchen: 18, bedroom: 22,  bathroom: 10, kids: 24 },
  mansion:    { living: 96, kitchen: 58, bedroom: 110, bathroom: 38, kids: 120, office: 78 },
  commercial: { living: 88, kitchen: 20, bathroom: 18, kids: 32, office: 34 }
};

export const FURNISHING_STYLE_KEYS = ['budget', 'modern', 'luxury', 'vintage', 'antique', 'ultra', 'minimalism', 'classic', 'scandinavian', 'industrial', 'bohemian'];

/* Styles the furniture drawings are made for per room: the living room has
   all 11; every other room has a standard drawing and a luxury drawing. */
export const FURNISHING_LUX_DRAWING_STYLES = new Set(['luxury', 'antique', 'ultra']);

export const FURNISHING_STYLES = {
  budget: {
    name: 'Budget', anchorTier: 0, mult: 1.0, moodDelta: 0,
    description: 'Clean, simple furniture that does the job. Everything you need, nothing extra.',
    materials: ['Laminate and MDF', 'Polyester fabric', 'Powder-coated steel'],
    colours: ['White', 'Light grey', 'Beige'],
    brands: ['IKEA', 'Home Centre', 'Al Araby'],
    eraNote: 'Fits any era, the sensible choice in every decade.',
    pieces: {
      living: ['Three-seat fabric sofa + two armchairs', 'Flat-pack TV stand with 55-inch TV', 'Coffee table, rug and floor lamp'],
      kitchen: ['Ready-made wall and base cabinets', 'Four-burner cooker, fridge and sink', 'Laminate worktop and basic tiling'],
      bedroom: ['Double bed frame with mattress', 'Two-door wardrobe and bedside tables', 'Bedding set and blackout curtains'],
      bathroom: ['Pedestal basin and WC', 'Shower over the bath, mirror cabinet', 'Towel rail, bath mat and fittings'],
      kids: ['Single bed with storage drawers', 'Small desk, chair and bookshelf', 'Toy chest and colourful rug'],
      office: ['Simple desk and office chair', 'Bookshelf and filing cabinet', 'Desk lamp and pinboard']
    }
  },
  modern: {
    name: 'Modern', anchorTier: 1, mult: 1.0, moodDelta: 0,
    description: 'Smooth lines, smart appliances and calm neutral colours: handleless cabinets, a big screen, and furniture that looks new for years.',
    materials: ['Quartz and stone', 'Solid wood', 'Brushed metal and glass'],
    colours: ['Warm white', 'Charcoal', 'Natural oak'],
    brands: ['Ethan Allen', 'Pottery Barn', 'Crate & Barrel'],
    eraNote: 'Suits homes from the 1980s onward; looks out of place before then.',
    pieces: {
      living: ['Low-profile sectional sofa in neutral fabric', 'Wall-mounted 75-inch OLED TV on a media console', 'Marble-top coffee table, wool rug, floor lamp'],
      kitchen: ['Handleless cabinets with quartz worktops', 'Smart fridge, induction hob and built-in oven', 'Island breakfast bar with two stools'],
      bedroom: ['Upholstered king bed with storage base', 'Walk-in wardrobe rails and chest of drawers', 'Linen bedding, reading lights, blackout blinds'],
      bathroom: ['Wall-hung vanity with stone top', 'Walk-in rain shower with glass screen', 'Heated towel rail, large mirror, LED lights'],
      kids: ['Bunk or single bed with desk underneath', 'Study desk, ergonomic chair, shelving', 'Soft rug, toy storage and reading nook'],
      office: ['Electric sit-stand desk', 'Ergonomic chair and monitor arm', 'Storage credenza and acoustic panels']
    }
  },
  luxury: {
    name: 'Luxury', anchorTier: 2, mult: 1.0, moodDelta: 0,
    description: 'Italian designer pieces, rare stone and the best fabrics: a large, well-finished home.',
    materials: ['Italian leather and bouclé', 'Marble and rare stone', 'Silk and Egyptian cotton'],
    colours: ['Ivory', 'Champagne gold', 'Deep emerald'],
    brands: ['Minotti', 'B&B Italia', 'Poltrona Frau'],
    eraNote: 'Suits grand homes in any recent era; rare before the 1970s.',
    pieces: {
      living: ['Italian designer sofa set in leather and bouclé', '85-inch 8K TV with soundbar and media wall', 'Custom marble coffee table, silk rug, designer lamps'],
      kitchen: ['Custom lacquered cabinets with marble island', 'Professional range, wine fridge and coffee station', 'Stone worktops, brass fittings, pendant lights'],
      bedroom: ['Handcrafted king bed with Egyptian cotton bedding', 'Dressing room with mirrored wardrobes', 'Velvet armchair, silk curtains, art above the bed'],
      bathroom: ['Freestanding stone bath and double vanity', 'Rain shower with body jets and steam', 'Heated floors, backlit mirror, scented towels'],
      kids: ['Designer themed bedroom set with study area', 'Custom wardrobe and reading corner', 'Quality rug, blackout curtains, wall art'],
      office: ['Solid walnut executive desk', 'Leather executive chair and bookcase wall', 'Designer lamp, art, and brass accessories']
    }
  },
  vintage: {
    name: 'Vintage', anchorTier: 1, mult: 1.15, moodDelta: 1,
    description: 'Old pieces from the 1960s to 1980s, fixed up: warm wood, brass and patterned rugs.',
    materials: ['Restored teak and oak', 'Brass and enamel', 'Wool and patterned cotton'],
    colours: ['Mustard', 'Avocado green', 'Warm walnut'],
    brands: ['Vintage markets', 'Restoration workshops', 'Etsy'],
    eraNote: 'Suits older homes best, 1960s to 1980s pieces in a home of that time.',
    pieces: {
      living: ['Restored 1960s–70s sofa and armchairs', 'Wooden sideboard, record player and vinyl shelf', 'Patterned rug, brass lamp, framed prints'],
      kitchen: ['Retro-style fridge and enamel cooker', 'Wooden cabinets with brass handles', 'Checkered tiles, open shelves, hanging pans'],
      bedroom: ['Carved wooden bed with vintage headboard', 'Antique dressing table and mirror', 'Quilted bedspread, lace curtains, brass lamp'],
      bathroom: ['Claw-foot style bath and pedestal basin', 'Brass taps and vintage mirror', 'Patterned floor tiles and linen towels'],
      kids: ['Wooden single bed with vintage bedding', 'Small writing desk and globe', 'Storybook shelf and rag rug'],
      office: ['Oak writing desk with leather top', 'Leather chair and brass banker’s lamp', 'Wooden filing cabinet and framed maps']
    }
  },
  antique: {
    name: 'Antique', anchorTier: 2, mult: 1.35, moodDelta: 2,
    description: 'Old, real pieces: carved wood, gold frames, Persian carpets. Dear, and it holds its worth.',
    materials: ['Hand-carved mahogany and walnut', 'Gilt and ormolu', 'Persian wool and silk'],
    colours: ['Burgundy', 'Antique gold', 'Dark walnut'],
    brands: ['Christie’s', 'Sotheby’s', 'Heritage auction houses'],
    eraNote: 'Suits period and heritage homes; antiques in a brand-new flat are a deliberate, expensive choice.',
    pieces: {
      living: ['Hand-carved period sofa and gilded armchairs', 'Marble-top console, crystal chandelier', 'Persian carpet, oil paintings, ormolu clock'],
      kitchen: ['Hand-built hardwood cabinets with marble tops', 'Classic range cooker and copper pots', 'Stone sink, brass taps, larder cupboard'],
      bedroom: ['Four-poster bed with carved headboard', 'Antique armoire and dressing table', 'Silk bedding, heavy drapes, gilt mirror'],
      bathroom: ['Marble bath with brass and porcelain fittings', 'Carved vanity with marble top', 'Gilt mirror, crystal sconces, linen towels'],
      kids: ['Carved wooden bed with small roof over the door', 'Antique desk and globe', 'Hand-knotted rug and storybook shelf'],
      office: ['Mahogany partners desk with leather inlay', 'Leather club chair and library ladder', 'Brass lamps, globe, and framed engravings']
    }
  },
  ultra: {
    name: 'Ultra', anchorTier: 3, mult: 1.0, moodDelta: 0,
    description: 'Pieces made only for this home, by famous designers. The dearest way to furnish.',
    materials: ['Commissioned rare woods and stone', 'Bronze and hand-blown glass', 'Hand-knotted silk'],
    colours: ['Black and gold', 'Ivory', 'Midnight blue'],
    brands: ['Made to order', 'Fendi Casa', 'Versace Home'],
    eraNote: 'Suits any era if the money is there. Commissioned pieces are timeless by design.',
    pieces: {
      living: ['Commissioned designer sofa set, one of a kind', 'Museum-grade media wall with 85-inch 8K display', 'Made-to-order marble and bronze tables, hand-knotted silk rug'],
      kitchen: ['Made-to-order kitchen', 'Professional chef suite with teppanyaki and wine wall', 'Rare stone worktops, custom brass, smart everything'],
      bedroom: ['Made-to-order bed with Savoir mattress and Frette linen', 'Dressing suite with safe and jewellery drawers', 'Silk drapes, commissioned art, private balcony seating'],
      bathroom: ['Marble spa suite with hammam shower', 'Double vanity in rare stone with Dornbracht fittings', 'Heated floors, chromotherapy lighting, fresh flowers'],
      kids: ['Children\'s suite with study and play zones', 'Custom wardrobes and reading loft', 'Hand-knotted rug, blackout drapes, art wall'],
      office: ['Commissioned desk in rare wood and stone', 'Designer chair and full library wall', 'Art collection, bar cabinet, acoustic treatment']
    }
  },
  minimalism: {
    name: 'Minimalism', anchorTier: 1, mult: 1.3, moodDelta: 0,
    description: 'Few pieces, each one good: white walls, empty space, calm and bright. It costs more than it looks.',
    materials: ['Designer moulded plywood and leather', 'Brushed steel and glass', 'White bouclé and linen'],
    colours: ['White', 'Off-white', 'Pale grey'],
    brands: ['Vitra', 'Cassina', 'B&B Italia', 'Arper', 'HAY'],
    eraNote: 'Designer minimalism from the 1990s onward; almost unknown before then, and the designer pieces are what make it dear.',
    pieces: {
      living: ['Designer sofa with a Vitra Eames lounge chair', 'Single floating shelf with a 65-inch TV on a bare wall', 'One Cassina coffee table, one rug, one designer floor lamp. Nothing else'],
      kitchen: ['Flat-front designer cabinets in matte white', 'Integrated fridge, induction hob, hidden storage', 'Stone worktop, no handles, no clutter'],
      bedroom: ['Low designer platform bed with white linen', 'Single wardrobe wall and one bedside table', 'Blackout blinds, no ornaments, calm light'],
      bathroom: ['Floating designer vanity and wall-hung WC', 'Frameless glass shower, one mirror', 'White tiles, one plant, folded towels'],
      kids: ['Low designer bed with white bedding and one shelf', 'Small desk and Arper chair, toy box with lid', 'Plain rug, one poster, tidy storage'],
      office: ['Designer desk and Vitra chair', 'One shelf and a laptop stand', 'Desk lamp and a single plant']
    }
  },
  classic: {
    name: 'Classic', anchorTier: 1, mult: 1.1, moodDelta: 1,
    description: 'Traditional pieces that never go out of fashion: Chesterfield sofas, shaker cabinets, brass lamps and wool rugs, warm and proper.',
    materials: ['Solid oak and mahogany', 'Brass and leather', 'Wool and cotton'],
    colours: ['Cream', 'Sage green', 'Navy'],
    brands: ['Ethan Allen', 'Restoration Hardware', 'Laura Ashley'],
    eraNote: 'Fits any era, traditional pieces never really go out of fashion.',
    pieces: {
      living: ['Chesterfield-style sofa and wingback chairs', 'Wooden coffee table and bookcase wall', 'Wool rug, table lamps, framed landscapes'],
      kitchen: ['Shaker-style cabinets in cream or sage', 'Range cooker, Belfast sink, wooden worktops', 'Glass-front dresser and pendant lights'],
      bedroom: ['Traditional wooden bed with padded headboard', 'Chest of drawers and dressing table', 'Cotton bedding, lined curtains, bedside lamps'],
      bathroom: ['Traditional vanity with marble top', 'Roll-top style bath or large shower', 'Brass fittings, framed mirror, fluffy towels'],
      kids: ['Wooden bed with classic bedding', 'Desk, bookshelf and toy chest', 'Striped rug and framed prints'],
      office: ['Wooden desk with drawers and leather chair', 'Bookcase and filing cabinet', 'Brass lamp and framed certificates']
    }
  },
  scandinavian: {
    name: 'Scandinavian', anchorTier: 0, mult: 1.1, moodDelta: 1,
    description: 'Light wood, white walls and soft textiles from the Nordic countries: bright, cosy and practical, with a plant in every corner.',
    materials: ['Light oak and birch', 'Linen and wool', 'Ceramic and glass'],
    colours: ['White', 'Pale wood', 'Soft grey-blue'],
    brands: ['IKEA', 'HAY', 'Ferm Living'],
    eraNote: 'Suits homes from the 1970s onward; the light-wood look spread worldwide after 2000.',
    pieces: {
      living: ['Light oak sofa with linen covers', 'White media bench with a 65-inch TV', 'Sheepskin throws, pale rug, paper lanterns'],
      kitchen: ['Pale wood cabinets with white worktops', 'Compact induction hob, fridge and dishwasher', 'Open birch shelves and ceramic jars'],
      bedroom: ['Light wood bed with white and grey linen', 'Simple wardrobe and bedside tables', 'Wool throw, linen curtains, soft light'],
      bathroom: ['Light wood vanity and white tiles', 'Walk-in shower with pale stone', 'Woven baskets, green plant, cotton towels'],
      kids: ['Pine bed with white bedding', 'Small desk, chair and open toy shelves', 'Sheepskin rug and paper star lamp'],
      office: ['Birch desk and moulded chair', 'Wall shelves and a laptop riser', 'Desk plant and daylight lamp']
    }
  },
  industrial: {
    name: 'Industrial', anchorTier: 1, mult: 1.05, moodDelta: 0,
    description: 'Steel, reclaimed wood and exposed bulbs: the converted-loft look, tough materials, dark colours and furniture built to last.',
    materials: ['Black steel and iron', 'Reclaimed wood', 'Concrete and leather'],
    colours: ['Charcoal', 'Rust', 'Raw steel'],
    brands: ['Old factory pieces', 'CB2', 'West Elm'],
    eraNote: 'Suits converted lofts and modern homes from the 1990s onward.',
    pieces: {
      living: ['Leather and steel sofa with metal frames', 'Reclaimed wood media unit with a 75-inch TV', 'Exposed bulb lighting, metal shelves, dark rug'],
      kitchen: ['Steel and dark wood cabinets', 'Professional-style gas hob and large fridge', 'Concrete worktops, open steel shelving'],
      bedroom: ['Iron-frame bed with dark wood headboard', 'Metal lockers as wardrobe and bedside tables', 'Dark linen, Edison bulbs, brick or concrete wall'],
      bathroom: ['Concrete vanity with black steel fittings', 'Walk-in shower with black framed glass', 'Exposed pipes, dark tiles, metal mirror'],
      kids: ['Metal-frame bed with storage boxes', 'Steel desk and chair, open shelving', 'Dark rug and vintage-style posters'],
      office: ['Steel and reclaimed wood desk', 'Leather and metal chair, metal shelving', 'Edison desk lamp and wall clock']
    }
  },
  bohemian: {
    name: 'Bohemian', anchorTier: 0, mult: 1.1, moodDelta: 1,
    description: 'Layered rugs, rattan, plants and colour everywhere: a relaxed, travelled home, with soft furnishings throughout.',
    materials: ['Rattan and wicker', 'Kilim wool and cotton', 'Macramé and ceramic'],
    colours: ['Terracotta', 'Turquoise', 'Mustard'],
    brands: ['Anthropologie', 'World Market', 'Local artisans'],
    eraNote: 'Fits any era, layered textiles and plants suit a 1970s home as well as a new one.',
    pieces: {
      living: ['Low rattan sofas with layered cushions', 'Patterned kilim rugs and macramé wall hangings', 'Plants, floor cushions, lanterns and books'],
      kitchen: ['Open wooden shelves with jars and ceramics', 'Colourful tiles and a freestanding dresser', 'Hanging herbs, woven baskets, patterned textiles'],
      bedroom: ['Rattan bed frame with layered throws', 'Macramé hanging and fairy lights', 'Patterned bedding, plants, woven rug'],
      bathroom: ['Wooden vanity with vessel basin', 'Patterned tiles and woven baskets', 'Plants, candles, colourful towels'],
      kids: ['Floor mattress or low bed with bright bedding', 'Reading tent and floor cushions', 'Toy baskets, wall hangings, fairy lights'],
      office: ['Rattan desk and woven chair', 'Open shelves with plants and books', 'Macramé, lanterns and a patterned rug']
    }
  }
};

/* Old quality words still map to a style, so old saves and old buttons
   keep working: standard → budget, mid/premium → modern, luxury → luxury,
   ultra → ultra. */
export const FURNISHING_QUALITY_ALIASES = { standard: 'budget', mid: 'modern', premium: 'modern', luxury: 'luxury', ultra: 'ultra' };

export function furnishingStyleKey(quality) {
  const q = String(quality || '').toLowerCase();
  if (FURNISHING_STYLES[q]) return q;
  return FURNISHING_QUALITY_ALIASES[q] || 'budget';
}

/* Batch31 playtest: the era note said a style suited the 1990s on,
   yet it was offered in 1975 with a 75-inch OLED. A style is only
   offered from the years its own note names. */
export const FURNISHING_STYLE_FROM = { modern: 1980, minimalism: 1990, industrial: 1990, scandinavian: 1970 };
