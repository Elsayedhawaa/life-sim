/* ONE place that turns a housing-catalog kind into the shape a property
   record draws. The deed's kind is what the plans and the elevation read, so
   nothing falls back to 'apartment' just because a caller forgot to pass it.
   Only kinds that really exist in the catalog are listed; an unknown kind
   returns null and the caller shows the plain plan instead of a guess. */
const KIND_TO_SHAPE = {
  apartment: 'apartment',
  compound_apt: 'apartment',
  studio: 'studio',
  villa: 'villa',
  modern_villa: 'villa',
  mansion: 'mansion',
  duplex: 'duplex',
  family_duplex: 'duplex',
  townhouse: 'townhouse',
  terrace_three: 'townhouse',
  twin_house: 'twin_house',
  semi_detached: 'twin_house',
  penthouse: 'penthouse',
  chalet: 'chalet',
  chalet_one: 'chalet',
  cabin: 'cabin',
  land: 'land'
};

export function shapeForKind(kind) {
  const k = String(kind || '').trim().toLowerCase();
  return KIND_TO_SHAPE[k] || null;
}

/* Shapes the floor-plan and elevation engines can actually draw. */
export const DRAWN_SHAPES = ['apartment', 'studio', 'villa', 'mansion', 'duplex', 'townhouse', 'twin_house', 'penthouse', 'chalet', 'cabin', 'land'];

export function isDrawnShape(shape) {
  return DRAWN_SHAPES.includes(String(shape || '').trim().toLowerCase());
}
