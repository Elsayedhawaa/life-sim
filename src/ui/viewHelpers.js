/* Weak5 slice A: the shared view helpers split out of views.js
   (base d4239a0e, views.js lines 319-730) — esc, the count/catalogue
   helpers, the light/dark theme key and toggle, responsive banner
   art, COUNTRY_SCENES, countryLevelNarrative, pickDynamicBanner and
   countEmployerNames. The moved block is byte-identical to base apart
   from `export` on the four helpers views.js still calls
   (renderThemeToggleHtml, bannerSrcsetAttr, renderEditorialBannerHtml,
   countEmployerNames), which stay private to views.js: it imports
   them but does not re-export them. views.js re-exports the twelve
   public names by identity, so main.js, turnResult.js, every other
   importer and every save shape are unchanged. This module imports
   only modules views.js already imported, and views.js sat outside
   every import cycle on base, so no cycle is created. */
import { COUNTRIES, getCountry, missingCountry } from '../data/countries.js';
import { MED_PLACES, fitBannerToCountry, bannerFitsCountry, bannerFitsCity, cityBannerFor, isUnknownCity } from './countryArt.js';
import { EMPLOYERS } from '../data/institutions.js';
import { resolveCurrentHome } from '../systems/economyEngine.js';

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Slice D: one count formatter (singular at 1), catalogue dedupe and
   paging. Category-first pages render no item rows until a category,
   class, region or search is chosen; chosen lists page, never dump. */
export function countWord(n, singular, plural = singular + 's') {
  const c = Number(n) || 0;
  return `${c} ${c === 1 ? singular : plural}`;
}
export function dedupeBy(list, keyOf) {
  const seen = new Set(), out = [];
  for (const x of list || []) {
    const k = keyOf(x);
    if (seen.has(k)) continue;
    seen.add(k); out.push(x);
  }
  return out;
}
export function cataloguePage(list, uiState, pageKey, perPage = 24) {
  const total = (list || []).length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(pages - 1, Math.max(0, Math.floor(Number(uiState?.[pageKey]) || 0)));
  return { rows: (list || []).slice(page * perPage, page * perPage + perPage), page, pages, total, perPage };
}
export function cataloguePagerHtml(action, pg, noun) {
  if (!pg || pg.pages <= 1) return pg && pg.total ? `<p class="muted ui-note-sm">${countWord(pg.total, noun)}.</p>` : '';
  const from = pg.page * pg.perPage + 1, to = Math.min(pg.total, from + pg.rows.length - 1);
  return `<div class="catalogue-pager ui-cluster" data-catalogue-pager="${esc(action)}">
    <button type="button" class="btn btn-sm" data-action="${esc(action)}" data-page="${pg.page - 1}" ${pg.page <= 0 ? 'disabled' : ''}>Previous</button>
    <span class="muted">Showing ${from}–${to} of ${countWord(pg.total, noun)} · page ${pg.page + 1} of ${pg.pages}</span>
    <button type="button" class="btn btn-sm" data-action="${esc(action)}" data-page="${pg.page + 1}" ${pg.page >= pg.pages - 1 ? 'disabled' : ''}>Next</button>
  </div>`;
}

/* ============================================================================
   v2.16 Worker 1 — LIGHT/DARK THEME. The saved theme is the single source
   of truth: localStorage key 'world_life_2_theme', 'light' | 'dark'.
   A new player starts in light mode — getSavedTheme() returns 'light'
   for anything missing, unknown or unreadable, so the game never opens
   dark by surprise. main.js applies the saved theme to #app (and <html>)
   at boot, before the first render, and re-renders on toggle; the header
   reads the same key so the toggle always marks the active theme.
   No filter/invert is used anywhere in this theme: dark mode redefines
   the colour variables, it does not restyle the light theme.
   ========================================================================== */
export const THEME_STORAGE_KEY = 'world_life_2_theme';
export function getSavedTheme() {
  try {
    if (typeof localStorage === 'undefined') return 'light';
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch (_) { return 'light'; }
}
export function saveTheme(theme) {
  const t = theme === 'dark' ? 'dark' : 'light';
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_STORAGE_KEY, t);
  } catch (_) {}
  return t;
}
/* Segmented Light / Dark control in the header (renderHudHtml): both
   labels always visible, the active one marked. */
export function renderThemeToggleHtml() {
  const theme = getSavedTheme();
  return `
    <span class="theme-toggle" role="group" aria-label="Theme">
      <button type="button" class="theme-toggle-btn ${theme === 'light' ? 'active' : ''}" data-action="toggle-theme" data-theme="light" aria-pressed="${theme === 'light'}">Light</button>
      <button type="button" class="theme-toggle-btn ${theme === 'dark' ? 'active' : ''}" data-action="toggle-theme" data-theme="dark" aria-pressed="${theme === 'dark'}">Dark</button>
    </span>`;
}

/* v2.33 — responsive banner art (iPhone memory fix). srcset points phones
   at the -w640 / -w1280 variants generated by scripts/make_responsive_images.py
   (manifest in responsiveArt.js); originals stay byte-identical and remain
   the fallback in `src`. sizes must reflect the real rendered width of each
   slot, so the browser only downloads the pixels it will actually decode. */
import { BANNER_ART_MANIFEST } from './responsiveArt.js';

export function bannerSrcsetAttr(imgFile, sizes) {
  const m = BANNER_ART_MANIFEST[imgFile];
  if (!m) return '';
  const stem = imgFile.replace(/\.jpg$/i, '');
  const cands = [];
  if (m.v640) cands.push(`assets/banners/${stem}-w640.jpg 640w`);
  if (m.v1280) cands.push(`assets/banners/${stem}-w1280.jpg 1280w`);
  if (!cands.length) return '';
  cands.push(`assets/banners/${imgFile} ${m.w}w`);
  return ` srcset="${cands.join(', ')}" sizes="${sizes}"`;
}

export function renderEditorialBannerHtml(imgFile, caption) {
  return `
    <div class="editorial-banner">
      <img decoding="async" src="assets/banners/${imgFile}"${bannerSrcsetAttr(imgFile, '(max-width: 1100px) 100vw, 1040px')} alt="${esc(caption)}" loading="eager">
      <span class="editorial-banner-caption">${esc(caption)}</span>
    </div>
  `;
}

// Country-level scenery, fictional illustrations rather than a claimed city/address.
export const COUNTRY_SCENES = {
  can:{since:1990,scene:'canada_toronto_neighborhood_ink.jpg'},
  deu:{since:1995,scene:'germany_berlin_neighborhood_ink.jpg'},
  usa:{since:1990,scene:'usa_chicago_neighborhood_ink.jpg'},
  gbr:{since:1990,scene:'uk_terraced_neighborhood_ink.jpg'},
  uae:{since:2010,scene:'uae_apartment_home_ink.jpg'},
  sau:{since:2005,scene:'saudi_family_home_ink.jpg'},
  egy:{since:1980,scene:'egypt_apartment_evening_ink.jpg'},
  jpn:{since:1990,scene:'japan_neighborhood_ink.jpg'}
};

/* v223 - older saves hold lines that begin "1998: ..." under a 1998 heading. The row already says the year, so the line does not say it again. Display only. */
export function ownYearOff(entry){ let t=String(entry?.text??''); const y=entry?.year; if(y==null)return t; if(t.startsWith(String(y)+': '))t=t.slice(String(y).length+2); t=t.replace(new RegExp('\\s+in '+y+'(?=[.,;]|$)'),''); return t; }
export function countryLevelNarrative(text,S){
  let out=String(text??'');
  /* ONE OWNER FOR A BUSINESS NAME. A shop called "Second shop Edinburgh" is a name, not a place: its tokens are set aside before the
     city rewrite and put back after, so a card's title and its body print the same name. */
  const kept=[];
  /* v223 - a property's name is a name too: "Custom-Built Villa (Katameya / Eastern Cairo)" read "Eastern Egypt" in the journal and "Eastern Cairo" on Real Estate. */
  { const names=new Set();
    /* v676d - A BRANCH NAMED WITH A DASH IS STILL THE SAME NAME. The current spelling separates a branch from its parent with a
       comma, and older journal lines wrote the same branch with a dash, so the exact-name guard missed and the city inside the
       name was rewritten to its country: his feed read "Second shop United Kingdom" for a branch that is "Second shop
       Manchester". Every separator spelling of a live name is guarded, so the name prints whole and the city inside it is never
       read as a place. */
    const seps=[', ',' — ',' - '];
    for(const b of S?.career?.businesses||[]){
      const n=typeof b?.name==='string'?b.name.trim():''; if(n.length<=2)continue; names.add(n);
      for(const s of seps){ const at=n.indexOf(s); if(at<1)continue;
        for(const o of seps){ if(o===s)continue; names.add(n.slice(0,at)+o+n.slice(at+s.length)); } break; }
    }
    for(const pr of S?.housing?.properties||[]){ const n=typeof pr?.name==='string'?pr.name.trim():''; if(n.length>2)names.add(n); }
    for(const n of [...names].sort((x,y)=>y.length-x.length)){ if(!out.includes(n))continue; const tok='\uE000'+kept.length+'\uE001'; kept.push(n); out=out.split(n).join(tok); } }
  const entries=Object.values(COUNTRIES).flatMap(c=>(c.cities||[]).map(city=>[city,c.name]));
  /* v2.24 proper fix: a city token that is the first name of anyone the
     player knows (S.people is the canonical directory) is a person in the
     journal, never the place — 'met Austin at work', 'Austin called', any
     sentence shape. A real place mention sharing a family name (living in
     Austin with a father named Austin) keeps the city name instead of
     rewriting to the country: safe direction, disclosed. */
  const personNames=new Set();
  for(const p of Object.values(S?.people||{})){ const n=typeof p?.firstName==='string'?p.firstName.trim():''; if(n) personNames.add(n); }
  if(S.city&&!entries.some(([city])=>city===S.city))entries.push([S.city,getCountry(S.country).name]);
  entries.sort((a,b)=>b[0].length-a[0].length);
  /* Only a place is rewritten. A city inside a proper name (an institution, employer or person: "Cairo University", "Cairo Steel", "American University in Cairo") stays whole,
     decided by shape rather than by a list of nouns: a city directly followed by another capitalised word is part of a name, and so is "<Capitalised word> in/of/at <City>" in mid-sentence. */
  const isCap=w=>/^\p{Lu}/u.test(w||'');
  /* v676f - ONE LINE, ONE LEVEL (play tester, 5 Dec 2026). The guard below keeps a city that is part of a name, and the rewrite
     turned the SAME city into its country two words later: "Your expat contact in London Freya was promoted to senior operations
     coordinator in United Kingdom". A line that keeps the city anywhere keeps it everywhere, so a sentence names one place one
     way. A line with no name-shaped mention still reads at country level, as before. */
  const isNameOccurrence = (str, start, city) => {
    const after = str.slice(start + city.length);
    if (/^\s*\(/.test(after)) return true;
    if (/^(?:['\u2019]s)?\s+[\p{Lu}&]/u.test(after.replace(/^,/, '\u0000')) && !/^,/.test(after)) return true;
    const before = str.slice(0, start);
    if (/(?:father|mother|brother|sister|sibling|son|daughter|wife|husband|uncle|aunt|grandmother|grandfather|grandma|grandpa|cousin|nephew|niece|friend|partner|colleague|boss|neighbou?r|Dr|Mr|Ms|Mrs)\s+$/i.test(before)) return true;
    if (/(?:near|outside|around|beside)\s+$/i.test(before)) return true;
    const pm = before.match(/(\p{L}[\p{L}.'&-]*)\s+(in|of|at)\s+$/u);
    if (pm) { const wb = before.slice(0, before.length - pm[0].length); const sentenceStart = !/\p{L}/u.test(wb.slice(-2).replace(/\s/g, '')) || /[.!?:\u2014\u2013]\s*$/.test(wb) || wb.trim() === ''; if (isCap(pm[1]) && !sentenceStart) return true; }
    return false;
  };
  for(const [city,country] of entries){
    if(personNames.has(city))continue;
    const esc=city.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const re=new RegExp(`(^|[^\\p{L}])${esc}(?![\\p{L}])`,'gu');
    let keptHere=false;
    for(const m of out.matchAll(re)){ const start=(m.index||0)+m[1].length; if(isNameOccurrence(out,start,city)){ keptHere=true; break; } }
    if(keptHere)continue;
    out=out.replace(re,(m,pre)=>pre+country);
  }
  /* "Istanbul, Turkey" became "Turkey, Turkey": keep one country name when the stored text already named it after the city. */
  for(const country of new Set(entries.map(e=>e[1]))){
    const esc=country.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    out=out.replace(new RegExp(`(${esc}),\\s*${esc}(?![\\p{L}])`,'gu'),'$1');
  }
  return kept.length?out.replace(/\uE000(\d+)\uE001/g,(m,i)=>kept[+i]):out;
}

function pickDynamicBannerRaw(S, section = 'life', sub = '') {
  const c = String(S?.country || missingCountry()).toLowerCase();
  const month = Number(S?.month || 1);
  const age = Number(S?.player?.age ?? 22);
  const rot = (((Number(S?.turn || 0) * 2654435761) ^ (month * 374761393) ^ (Number(S?.year || 2000) * 668265263) ^ Math.trunc(Number(S?.seed || 17))) >>> 0) % 100003;

  const isMenaGulf = ['egy', 'sau', 'uae', 'qat', 'kwt', 'tur', 'mys'].includes(c);
  const isEastAsia = ['jpn', 'sgp', 'mys'].includes(c);
  const regionalSkyline = c === 'egy'
    ? (rot % 2 === 0 ? 'city_mena_cairo.jpg' : 'cairo_nile_felucca_ink.jpg')
    : (c === 'sau' || c === 'uae' || c === 'qat' || c === 'kwt')
    ? 'city_gulf_skyline.jpg'
    : c === 'che'
    ? 'switzerland_alps_lake_ink.jpg'
    : c === 'swe'
    ? 'sweden_stockholm_archipelago_ink.jpg'
    : c === 'tur'
    ? 'turkey_istanbul_bosphorus_ink.jpg'
    : isEastAsia
    ? 'east_asia_skyline_ink.jpg'
    : (month >= 9 && month <= 11 ? 'autumn_park_boulevard_ink.jpg' : 'city_europe_west.jpg');

  const scenery=COUNTRY_SCENES[c];
  if(scenery && section==='life') {
    return Number(S.year||2000)<scenery.since?'era_vintage_street_ink.jpg':scenery.scene;
  }
  if(section==='realestate') {
    const interiors={can:'canada_home_evening_ink.jpg',deu:'germany_flat_evening_ink.jpg',usa:'usa_apartment_evening_ink.jpg',uae:'uae_apartment_home_ink.jpg',sau:'saudi_family_home_ink.jpg'};
    if(interiors[c])return interiors[c];
    if(c==='gbr') {
      const shape=resolveCurrentHome(S)?.shape || S.housing?.currentShape || 'apartment';
      return ['studio','apartment','duplex','penthouse'].includes(shape)?'uk_flat_evening_ink.jpg':'uk_terraced_neighborhood_ink.jpg';
    }
  }
  if (c === 'egy' && section === 'realestate') {
    const selectedHome = resolveCurrentHome(S);
    const shape = selectedHome?.shape || S.housing?.currentShape || 'apartment';
    if (shape === 'chalet') return 'coastal_summer_chalet_ink.jpg';
    if (['villa','mansion','twin_house','townhouse'].includes(shape)) return 'home_villa_compound.jpg';
    return 'egypt_apartment_evening_ink.jpg';
  }
  if (c === 'jpn' && section === 'realestate') return 'tokyo_apartment_evening_ink.jpg';

  if (section === 'life') {
    if (S?.education?.degrees?.length && rot % 2 === 0) return 'graduation_ceremony_ink.jpg';
    if (S?.education?.university && rot % 3 === 0) return 'uni_campus_courtyard_ink.jpg';
    if (age < 13) {
      const childPool = ['life_stages_ink.jpg', 'family_kinship_ink.jpg', regionalSkyline];
      return childPool[rot % childPool.length];
    }
    if ((month === 7 || month === 8) && rot % 3 === 1) return rot % 2 === 0 ? 'coastal_summer_chalet_ink.jpg' : 'red_sea_beach_vacation_ink.jpg';
    if ((month === 3 || month === 9) && isMenaGulf && rot % 3 === 2) return 'ramadan_lantern_courtyard_ink.jpg';
    if (c === 'egy') {
      const egyPool = ['city_mena_cairo.jpg', 'cairo_nile_felucca_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
      return egyPool[rot % egyPool.length];
    }
    if (c === 'sau' || c === 'uae' || c === 'qat' || c === 'kwt') {
      const gulfPool = ['city_gulf_skyline.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'home_villa_compound.jpg', 'pilgrimage_travel.jpg'];
      return gulfPool[rot % gulfPool.length];
    }
    if (c === 'che') {
      const chPool = ['switzerland_alps_lake_ink.jpg', 'switzerland_alps_lake_ink.jpg', 'winter_city_ink.jpg', 'era_vintage_street_ink.jpg'];
      return chPool[rot % chPool.length];
    }
    if (c === 'swe') {
      const sePool = ['sweden_stockholm_archipelago_ink.jpg', 'sweden_stockholm_archipelago_ink.jpg', 'winter_city_ink.jpg', 'era_vintage_street_ink.jpg'];
      return sePool[rot % sePool.length];
    }
    if (c === 'tur') {
      const trPool = ['turkey_istanbul_bosphorus_ink.jpg', 'turkey_istanbul_bosphorus_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
      return trPool[rot % trPool.length];
    }
    if (isEastAsia) {
      const eaPool = ['east_asia_skyline_ink.jpg', 'autumn_park_boulevard_ink.jpg', 'uni_campus_courtyard_ink.jpg'];
      return eaPool[rot % eaPool.length];
    }
    const westPool = ['city_europe_west.jpg', 'autumn_park_boulevard_ink.jpg', 'uni_campus_courtyard_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
    return westPool[rot % westPool.length];
  }

  if (section === 'education') {
    /* v445 (design call, mine): Education had no pool and fell through to the regional skyline, which for most countries was swapped for the country street.
       v445 follow-up (design call, mine, from the reviewer's realism note): the only campus and graduation pictures are
       Mediterranean and Gulf courtyards, so they now serve only the countries they fit. Every other country gets the study
       shelf (books, a stethoscope, scales), which has no identifiable place. No campus art exists for the rest of the world. */
    const degree = !!(S?.education?.degrees?.length);
    if (MED_PLACES.includes(c)) return degree ? 'graduation_ceremony_ink.jpg' : 'uni_campus_courtyard_ink.jpg';
    return 'career_enterprise_ink.jpg';
  }

  if (section === 'people') {
    /* v445 follow-up (design call, mine, from the reviewer's realism note): the family courtyard (mashrabiya, floor
       cushions) and the Tuscan villa are tagged to the countries they draw, so People picks a pool that fits the save.
       Outside the Arab world and the Mediterranean the only region-neutral family picture is the newborn family interior;
       it rotates with two untagged generic scenes (a garden table at dusk, a wedding courtyard) so the tab is not one photo. */
    const mena = isMenaGulf, med = c === 'ita' || c === 'fra';
    if (sub === 'marriage') {
      const mPool = mena ? ['wedding_courtship_ink.jpg', 'wedding_courtship_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg'] : ['wedding_courtship_ink.jpg', 'wedding_courtship_ink.jpg', 'family_hearth_home_ink.jpg'];
      return mPool[rot % mPool.length];
    }
    if (sub === 'children') {
      const chPool = mena ? ['newborn_family_ink.jpg', 'family_kinship_ink.jpg', 'life_stages_ink.jpg'] : ['newborn_family_ink.jpg', 'newborn_family_ink.jpg', med ? 'life_stages_ink.jpg' : 'family_hearth_home_ink.jpg'];
      return chPool[rot % chPool.length];
    }
    const pPool = mena ? ['family_kinship_ink.jpg', 'ramadan_lantern_courtyard_ink.jpg', 'life_stages_ink.jpg']
      : med ? ['life_stages_ink.jpg', 'wedding_courtship_ink.jpg', 'family_hearth_home_ink.jpg']
      : ['newborn_family_ink.jpg', 'family_hearth_home_ink.jpg', 'wedding_courtship_ink.jpg']; /* v445 (design call, mine): People no longer borrows the Cairo skyline pictures, which Finance rotates through, so the two tabs cannot show the same photo. */
    return pPool[rot % pPool.length];
  }

  if (section === 'work') {
    if (sub === 'boards' || age < 21) {
      if (S?.education?.degrees?.length) return rot % 2 === 0 ? 'graduation_ceremony_ink.jpg' : 'uni_campus_courtyard_ink.jpg';
      return rot % 2 === 0 ? 'uni_campus_courtyard_ink.jpg' : 'career_enterprise_ink.jpg';
    }
    if (S?.career?.business) return 'business_office_ink.jpg';
    if (S?.career?.job?.track === 'medicine' || S?.career?.job?.track === 'law') {
      return rot % 2 === 0 ? 'medical_courts_ink.jpg' : 'career_enterprise_ink.jpg';
    }
    const wPool = ['career_enterprise_ink.jpg', 'business_office_ink.jpg', regionalSkyline, 'uni_campus_courtyard_ink.jpg'];
    return wPool[rot % wPool.length];
  }

  if (section === 'realestate') {
    if (sub === 'compounds') {
      const cPool = ['home_villa_compound.jpg', 'architecture_studio_ink.jpg', 'coastal_summer_chalet_ink.jpg'];
      return cPool[rot % cPool.length];
    }
    return rot % 2 === 0 ? 'architecture_studio_ink.jpg' : 'home_villa_compound.jpg';
  }

  if (section === 'finance') {
    const fPool = ['finance_vault_ink.jpg', 'finance_vault_ink.jpg', regionalSkyline];
    return fPool[rot % fPool.length];
  }

  if (section === 'lifestyle') {
    if (sub === 'travel') {
      if (month === 12 && rot % 2 === 0) return 'winter_city_ink.jpg';
      const trPool = ['pilgrimage_travel.jpg', 'airport_departure_terminal_ink.jpg', 'coastal_summer_chalet_ink.jpg', 'desert_road_trip_ink.jpg', 'red_sea_beach_vacation_ink.jpg', 'winter_city_ink.jpg'];
      return trPool[rot % trPool.length];
    }
    if (sub === 'appearance') return rot % 2 === 0 ? 'life_stages_ink.jpg' : 'family_hearth_home_ink.jpg';
    if (sub === 'pets') return rot % 2 === 0 ? 'family_kinship_ink.jpg' : 'family_hearth_home_ink.jpg';
    if (sub === 'shop') return rot % 2 === 0 ? 'architecture_studio_ink.jpg' : 'business_office_ink.jpg';
    if (sub === 'medical' || sub === 'legal') return 'medical_courts_ink.jpg';
    if (sub === 'cars') return 'showroom_automotive.jpg';
    return 'family_hearth_home_ink.jpg';
  }

  if (section === 'world') {
    if (sub === 'gulf') {
      const gPool = ['city_gulf_skyline.jpg', 'passport_world_ink.jpg', 'airport_departure_terminal_ink.jpg'];
      return gPool[rot % gPool.length];
    }
    if (sub === 'global') {
      const glPool = ['airport_departure_terminal_ink.jpg', 'passport_world_ink.jpg', 'east_asia_skyline_ink.jpg', 'city_europe_west.jpg'];
      return glPool[rot % glPool.length];
    }
    return rot % 2 === 0 ? 'passport_world_ink.jpg' : 'airport_departure_terminal_ink.jpg';
  }

  return regionalSkyline;
}

export function pickDynamicBanner(S, section = 'life', sub = '') {
  const raw = pickDynamicBannerRaw(S, section, sub);
  const c = String(S?.country || missingCountry()).toLowerCase();
  const sc = COUNTRY_SCENES[c];
  const ownCity = cityBannerFor(S?.city);
  /* France, Sweden and Turkey have no COUNTRY_SCENES entry: their own scene
     is the capital picture, which a Paris, Stockholm or Istanbul life gets
     through cityBannerFor. An unknown-city record in one of those countries
     must fall back to that same country scene, not to the neutral picture,
     or presentation depends on whether the city happens to be named. A
     named other city (Lyon, Gothenburg, Ankara) still gets no capital art:
     bannerFitsCity refuses it inside fitBannerToCountry. */
  const capitalScene = { fra: 'autumn_park_boulevard_ink.jpg', swe: 'sweden_stockholm_archipelago_ink.jpg', tur: 'turkey_istanbul_bosphorus_ink.jpg' }[c];
  const own = (ownCity && bannerFitsCountry(ownCity, c) ? ownCity : null)
    || (sc && Number(S?.year || 2000) >= sc.since ? sc.scene : null)
    || (isUnknownCity(S?.city) ? capitalScene || null : null);
  const muslim = ['muslim', 'islam'].includes(String(S?.player?.religion || '').toLowerCase());
  const fitted = fitBannerToCountry(raw, c, section, own, Number(S?.turn || 0) + Number(S?.month || 0), { muslim, city: S?.city, sub });
  /* v446 (design call, mine, reviewer item 1): Work and Education must never wear the same picture. Education is the study shelf
     outside the Mediterranean and Gulf, and Work used to draw it too (135 of 180 US/DE samples). When they collide, Work takes
     the office picture, or the modern city picture on the next turn so Work is not one photo. Both are untagged, so they fit every country. */
  /* Art follows the record: both-parents/family art never stands in for a
     life where a parent is dead or absent, and wedding art needs a
     partner, fiancé(e) or spouse on the record. */
  const motherAlive = !!(S?.relations?.motherId && S.people?.[S.relations.motherId]?.alive);
  const fatherAlive = !!(S?.relations?.fatherId && S.people?.[S.relations.fatherId]?.alive);
  const familyArt = ['family_kinship_ink.jpg', 'newborn_family_ink.jpg', 'saudi_family_home_ink.jpg'];
  if ((!motherAlive || !fatherAlive) && familyArt.includes(fitted)) {
    return eraBanner(S, 'family_hearth_home_ink.jpg');
  }
  const hasPartnerRecord = !!((S?.relations?.spouseIds || []).some(id => S.people?.[id]?.alive)
    || (S?.relations?.partnerId && S.people?.[S.relations.partnerId]?.alive)
    || S?.marriage?.engagement);
  if (!hasPartnerRecord && fitted === 'wedding_courtship_ink.jpg') {
    return eraBanner(S, 'family_hearth_home_ink.jpg');
  }
  if (section === 'work' && fitted === pickDynamicBanner(S, 'education')) {
    /* v446 follow-up (reviewer): the tie-break uses turn alone, because turn and month rise together and (turn+month) never flips in adult play. Up to 1985 the modern city would be an era mismatch, so the office picture is used alone. */
    return eraBanner(S, (Number(S?.year || 2000) <= 1985 || Number(S?.turn || 0) % 2 === 0) ? 'business_office_ink.jpg' : 'era_modern_city_ink.jpg');
  }
  return eraBanner(S, fitted);
}

/* c40: the painted banners that show laptops, glass offices, glass towers and a modern terminal are not used for an Egyptian life before 2000.
   Existing painted pictures stand in. No new art. */
const MODERN_BANNER_STANDIN = {
  'business_office_ink.jpg': 'career_enterprise_ink.jpg',
  'era_modern_city_ink.jpg': 'career_enterprise_ink.jpg',
  'passport_world_ink.jpg': 'cairo_nile_felucca_ink.jpg',
  'airport_departure_terminal_ink.jpg': 'cairo_nile_felucca_ink.jpg',
  'city_gulf_skyline.jpg': 'cairo_nile_felucca_ink.jpg',
  'showroom_automotive.jpg': 'egypt_apartment_evening_ink.jpg'
};
function eraBanner(S, file) {
  if (String(S?.country || missingCountry()).toLowerCase() === 'egy' && Number(S?.year || 2000) < 2000 && MODERN_BANNER_STANDIN[file]) {
    const standin = MODERN_BANNER_STANDIN[file];
    return bannerFitsCity(standin, S?.city) ? standin : 'alexandria_neighborhood_ink.jpg';
  }
  return file;
}

/* Counts computed from the live data, never hand-typed: merged career tracks
   for the year, and distinct employer names in the EMPLOYERS table. */
export function countEmployerNames() {
  const names = new Set();
  for (const byCountry of Object.values(EMPLOYERS || {})) {
    for (const list of Object.values(byCountry || {})) {
      for (const n of list || []) names.add(n);
    }
  }
  return names.size;
}
