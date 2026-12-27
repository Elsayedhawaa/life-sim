/* Weak4 slice B (2026-12-20): land-plot parity. Weak3 lifted housing,
   places and developers but never touched LAND_PLOTS, so Egypt still
   stood over the land catalogue (measured on 3e52fa14):
     egy 33, usa 23, sau 8, can/gbr/uae 7, and aus bra che deu fra ind
     ita jpn nld sgp swe tur 4 each.
   Worse, 56 of those rows were the templated "FRA Suburban Housing
   Plot" set: empty city, one launch year (1965), one area band and a
   price ladder (1 : 1.8 : 2.4 : 2.933) copied into every currency, so
   they also escaped the era-c1 below-built-rate check, which needs a
   city. This pack, in the weak3 shape:
   - renames/re-cities/reprices those 56 rows in place (ids and zoning
     kept, so a deed in an old save still resolves) to real districts;
   - adds real-district plots until every non-Egypt country holds at
     least 16 plots (Egypt 33 and USA 23 are not grown);
   - reprices the flat-copy rows (one figure pasted across cities or
     currencies: 2575 in Miami, Seattle, Boston and Hamburg; first-line
     sea land at the second-line price; four Alexandria plots at 4236)
     and the rows weak3 district repricing left at or above the built
     rate (Las Vegas 1.00x, Seattle 0.29x), and Smouha, which hid
     above Alexandria's built rate behind a slash city name;
   - era-gates the anachronisms sold from 1975 (NEOM, AMAALA, Dubai
     Hills, Arabian Ranches, Yas Island, New Alamein, New Capital,
     Capital Gardens, New Zayed, New Heliopolis, Ras El Hekma).
   District names are real; every price here is a modelled 2026 range
   in local money (ppmRange2026, charged at its midpoint ppm2026, set
   at roughly a tenth to a fifth of the district's built rate, under
   the era-c1 ceiling) and every touched row carries modelled:true
   and priceBasis:'modelled'. No row claims a sourced price, and no
   added row carries a district key, so the listing quote, the cash
   charged and the deed's stored value are one figure.
   The four Egypt commercial plots stay as they are: office-zoning-egy
   pins them at 2.933x their neighbour, a deliberate commercial
   premium that era-c1's residential ceiling was not written for. */

const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const range = ppm => [Math.round(ppm * 0.85), Math.round(ppm * 1.15)];
const AREAS = { residential: [350, 900], villa: [500, 1500], apartment_block: [600, 1800], commercial: [500, 1200], mixed_use: [300, 900] };

/* [district, city, launchYear, modelled land ppm2026, zoning, minArea?] */
const PACK = {
  fra: [
    ['Canal Saint-Martin', 'Paris', 1960, 1900, 'residential', 250], ['Buttes-Chaumont', 'Paris', 1960, 1470, 'residential', 250],
    ['Gerland', 'Lyon', 1960, 660, 'residential'], ['Prado', 'Marseille', 1960, 830, 'villa'],
    ['Carmes', 'Toulouse', 1960, 960, 'villa'], ['Compans-Caffarelli', 'Toulouse', 1985, 860, 'apartment_block'],
    ['Saint-Pierre', 'Bordeaux', 1960, 895, 'residential'], ['Graslin', 'Nantes', 1960, 880, 'villa'],
    ['Cimiez', 'Nice', 1960, 1050, 'villa'], ['Croix-Rousse', 'Lyon', 1960, 900, 'residential'],
    ['Saint-Germain-en-Laye', 'Saint-Germain-en-Laye', 1960, 1250, 'villa'], ['Versailles', 'Versailles', 1960, 1350, 'villa'],
  ],
  ita: [
    ['Porta Romana', 'Milan', 1960, 1320, 'apartment_block'], ['Prati', 'Rome', 1960, 1220, 'residential'],
    ['San Lorenzo', 'Rome', 1960, 720, 'residential'], ['Vanchiglia', 'Turin', 1960, 540, 'residential'],
    ['Saragozza', 'Bologna', 1960, 640, 'villa'], ['Oltrarno', 'Florence', 1960, 960, 'villa'],
    ['Posillipo', 'Naples', 1960, 860, 'villa'], ['Navigli', 'Milan', 1960, 1150, 'mixed_use'],
    ['Testaccio', 'Rome', 1960, 980, 'residential'], ['Albaro', 'Genoa', 1960, 780, 'villa'],
    ['Vomero', 'Naples', 1960, 820, 'residential'], ['San Salvario', 'Turin', 1960, 580, 'apartment_block'],
  ],
  nld: [
    ['Oud-West', 'Amsterdam', 1960, 1660, 'apartment_block', 250], ['Watergraafsmeer', 'Amsterdam', 1960, 1340, 'residential'],
    ['Crooswijk', 'Rotterdam', 1960, 670, 'residential'], ['Zuilen', 'Utrecht', 1960, 780, 'residential'],
    ['Stratum', 'Eindhoven', 1960, 660, 'residential'], ['Tongelre', 'Eindhoven', 1960, 590, 'residential'],
    ['Zeeheldenkwartier', 'The Hague', 1960, 990, 'apartment_block'], ['Kralingen', 'Rotterdam', 1960, 1050, 'villa'],
    ['Lombok', 'Utrecht', 1960, 820, 'residential'], ['Strijp-S', 'Eindhoven', 2013, 860, 'mixed_use'],
    ['IJburg', 'Amsterdam', 2002, 1390, 'residential'], ['Leidsche Rijn', 'Utrecht', 1997, 930, 'residential'],
  ],
  jpn: [
    ['Kichijoji', 'Musashino', 1960, 132000, 'residential', 120], ['Kita-ku', 'Osaka', 1960, 135000, 'apartment_block', 200],
    ['Nishi-ku', 'Yokohama', 1960, 123000, 'residential', 120], ['Aoba-ku', 'Yokohama', 1960, 95000, 'villa', 150],
    ['Nakagyo', 'Kyoto', 1960, 108000, 'residential', 120], ['Higashiyama', 'Kyoto', 1960, 98000, 'villa', 150],
    ['Naka-ku', 'Nagoya', 1960, 81000, 'apartment_block', 200], ['Katsushika', 'Tokyo', 1960, 87000, 'residential', 120],
    ['Sakai', 'Osaka', 1960, 53000, 'residential', 150], ['Nerima', 'Tokyo', 1960, 105000, 'residential', 120],
    ['Suginami', 'Tokyo', 1960, 118000, 'residential', 120], ['Makuhari', 'Chiba', 1990, 72000, 'residential', 150],
  ],
  bra: [
    ['Jardins', 'São Paulo', 1960, 3570, 'apartment_block'], ['Vila Olímpia', 'São Paulo', 1960, 2970, 'apartment_block'],
    ['Ipanema', 'Rio de Janeiro', 1960, 3310, 'villa', 400], ['Lourdes', 'Belo Horizonte', 1960, 1840, 'residential'],
    ['Funcionários', 'Belo Horizonte', 1960, 1680, 'residential'], ['Champagnat', 'Curitiba', 1960, 1790, 'villa'],
    ['Tatuapé', 'São Paulo', 1960, 1470, 'residential'], ['Tijuca', 'Rio de Janeiro', 1960, 1380, 'residential'],
    ['Batel', 'Curitiba', 1960, 1620, 'residential'], ['Moema', 'São Paulo', 1960, 2700, 'apartment_block'],
    ['Botafogo', 'Rio de Janeiro', 1960, 1950, 'residential'], ['Savassi', 'Belo Horizonte', 1960, 1720, 'mixed_use'],
  ],
  aus: [
    ['Brunswick', 'Melbourne', 1960, 1470, 'residential', 300], ['Teneriffe', 'Brisbane', 1960, 1950, 'apartment_block'],
    ['Mount Lawley', 'Perth', 1960, 1380, 'residential'], ['Scarborough', 'Perth', 1960, 1500, 'villa'],
    ['Norwood', 'Adelaide', 1960, 1420, 'residential'], ['Parramatta', 'Sydney', 1960, 1450, 'apartment_block'],
    ['Footscray', 'Melbourne', 1960, 1150, 'residential', 300], ['Woolloongabba', 'Brisbane', 1960, 1320, 'apartment_block'],
    ['Fremantle', 'Perth', 1960, 1350, 'villa'], ['Glenelg', 'Adelaide', 1960, 1280, 'villa'],
    ['Kingston', 'Canberra', 1960, 1170, 'residential'], ['Newtown', 'Sydney', 1960, 2100, 'apartment_block', 300],
  ],
  ind: [
    ['Defence Colony', 'Delhi NCR', 1960, 54400, 'villa', 250], ['Malabar Hill', 'Mumbai', 1960, 97500, 'villa', 200],
    ['Juhu', 'Mumbai', 1960, 72000, 'villa', 250], ['Malleshwaram', 'Bengaluru', 1960, 18900, 'residential', 250],
    ['Anna Nagar', 'Chennai', 1970, 18750, 'residential', 300], ['Banjara Hills', 'Hyderabad', 1960, 26400, 'villa', 300],
    ['Thane', 'Mumbai Metropolitan Region', 1980, 20300, 'apartment_block', 400], ['Kondapur', 'Hyderabad', 2000, 16800, 'apartment_block', 400],
    ['Koregaon Park', 'Pune', 1960, 24000, 'villa', 300], ['Salt Lake', 'Kolkata', 1970, 16500, 'residential', 300],
    ['Sector 62', 'Noida', 2000, 18000, 'apartment_block', 400], ['Whitefield', 'Bengaluru', 1995, 19500, 'apartment_block', 400],
  ],
  sgp: [
    ['Orchard', 'Singapore', 1960, 5310, 'villa', 300], ['Novena', 'Singapore', 1960, 4170, 'residential', 200],
    ['Pasir Ris', 'Singapore', 1990, 2030, 'residential', 200], ['Jurong East', 'Singapore', 1980, 2170, 'residential', 200],
    ['Woodleigh', 'Singapore', 2010, 3120, 'apartment_block', 300], ['Hougang', 'Singapore', 1990, 2220, 'residential', 200],
    ['Woodlands', 'Singapore', 1980, 1850, 'residential', 200], ['Tiong Bahru', 'Singapore', 1960, 3140, 'apartment_block', 250],
    ['Tampines', 'Singapore', 1985, 2280, 'residential', 200], ['Bedok', 'Singapore', 1975, 2050, 'residential', 200],
    ['Serangoon', 'Singapore', 1960, 2680, 'villa', 300], ['Bukit Timah', 'Singapore', 1960, 4950, 'villa', 400],
  ],
  che: [
    ['Hottingen', 'Zurich', 1960, 3280, 'villa', 400], ['Champel', 'Geneva', 1960, 3140, 'villa', 400],
    ['Pâquis', 'Geneva', 1960, 2640, 'apartment_block', 300], ['St. Johann', 'Basel', 1960, 1650, 'residential', 300],
    ['Ouchy', 'Lausanne', 1960, 2530, 'villa', 400], ['Altstadt Zug', 'Zug', 1960, 3120, 'villa', 400],
    ['Wiedikon', 'Zurich', 1960, 2400, 'residential', 300], ['Eaux-Vives', 'Geneva', 1960, 2720, 'apartment_block', 300],
    ['Lorraine', 'Bern', 1960, 1750, 'residential', 300], ['Gundeldingen', 'Basel', 1960, 1580, 'residential', 300],
    ['Pully', 'Lausanne', 1960, 2150, 'villa', 400], ['Seen', 'Winterthur', 1960, 1680, 'residential', 350],
  ],
  swe: [
    ['Bromma', 'Stockholm', 1960, 12480, 'villa', 500], ['Västra Innerstaden', 'Malmö', 1960, 9300, 'residential', 400],
    ['Ribersborg', 'Malmö', 1960, 11560, 'villa', 500], ['Svartbäcken', 'Uppsala', 1960, 7560, 'residential', 400],
    ['Ålidhem', 'Umeå', 1970, 4940, 'residential', 500], ['Berghem', 'Umeå', 1960, 4680, 'villa', 600],
    ['Kneippen', 'Norrköping', 1960, 5880, 'residential', 500], ['Södermalm', 'Stockholm', 1960, 16500, 'apartment_block', 400],
    ['Majorna', 'Gothenburg', 1960, 9100, 'residential', 400], ['Limhamn', 'Malmö', 1960, 8400, 'villa', 500],
    ['Luthagen', 'Uppsala', 1960, 7280, 'residential', 400], ['Haga', 'Gothenburg', 1960, 9800, 'apartment_block', 400],
  ],
  tur: [
    ['Şişli', 'Istanbul', 1960, 39900, 'apartment_block', 300], ['Bakırköy', 'Istanbul', 1960, 27750, 'residential', 300],
    ['Bahçelievler', 'Ankara', 1960, 12320, 'residential', 400], ['Yenimahalle', 'Ankara', 1960, 9360, 'residential', 400],
    ['Buca', 'Izmir', 1960, 10660, 'residential', 400], ['Osmangazi', 'Bursa', 1960, 10140, 'residential', 400],
    ['Kadıköy', 'Istanbul', 1960, 28800, 'apartment_block', 300], ['Beşiktaş', 'Istanbul', 1960, 37400, 'villa', 400],
    ['Çankaya', 'Ankara', 1960, 15200, 'villa', 500], ['Bornova', 'Izmir', 1960, 12750, 'residential', 400],
    ['Nilüfer', 'Bursa', 1990, 11900, 'residential', 400], ['Muratpaşa', 'Antalya', 1960, 14250, 'residential', 400],
  ],
  deu: [
    ['Mitte', 'Berlin', 1960, 1560, 'apartment_block', 300], ['Friedrichshain', 'Berlin', 1960, 1170, 'residential', 300],
    ['Maxvorstadt', 'Munich', 1960, 1980, 'apartment_block', 300], ['Nymphenburg', 'Munich', 1960, 1890, 'villa'],
    ['Winterhude', 'Hamburg', 1960, 1590, 'villa'], ['Westend', 'Frankfurt', 1960, 1630, 'apartment_block', 300],
    ['Altona', 'Hamburg', 1960, 1080, 'residential', 300], ['Ehrenfeld', 'Cologne', 1960, 840, 'residential', 300],
    ['Plagwitz', 'Leipzig', 1960, 570, 'residential', 350], ['Schwabing', 'Munich', 1960, 1960, 'apartment_block', 300],
    ['Prenzlauer Berg', 'Berlin', 1960, 1350, 'apartment_block', 300], ['Sachsenhausen', 'Frankfurt', 1960, 1240, 'residential', 350],
  ],
  can: [
    ['Outremont', 'Montreal', 1960, 1410, 'villa'], ['Saint-Henri', 'Montreal', 1960, 1060, 'residential'],
    ['Bridgeland', 'Calgary', 1960, 950, 'residential'], ['Kensington', 'Calgary', 1960, 780, 'residential'],
    ['Westboro', 'Ottawa', 1960, 1020, 'residential'], ['North End', 'Halifax', 1960, 640, 'residential'],
    ['Kitsilano', 'Vancouver', 1960, 1980, 'villa'], ['Le Plateau', 'Montreal', 1960, 1170, 'apartment_block', 300],
    ['Liberty Village', 'Toronto', 2005, 1650, 'apartment_block', 300],
  ],
  gbr: [
    ['Didsbury', 'Manchester', 1960, 810, 'villa', 400], ['Chorlton', 'Manchester', 1960, 735, 'residential', 350],
    ['Headingley', 'Leeds', 1960, 570, 'residential', 350], ['Clifton', 'Bristol', 1960, 780, 'villa', 400],
    ['Leith', 'Edinburgh', 1960, 690, 'apartment_block', 300], ['Finnieston', 'Glasgow', 1960, 645, 'apartment_block', 300],
    ['Moseley', 'Birmingham', 1960, 600, 'residential', 350], ['Islington', 'London', 1960, 2280, 'apartment_block', 200],
    ['Greenwich', 'London', 1960, 1740, 'residential', 250],
  ],
  uae: [
    ['Al Majaz', 'Sharjah', 1990, 980, 'residential', 400], ['Al Khalidiya', 'Abu Dhabi', 1960, 1725, 'apartment_block', 400],
    ['Dubai Marina', 'Dubai', 2003, 2970, 'apartment_block', 400], ['Al Barsha', 'Dubai', 2000, 1950, 'villa'],
    ['Khalifa City', 'Abu Dhabi', 2005, 1680, 'villa'], ['Al Hamra Village', 'Ras Al Khaimah', 2007, 1170, 'villa'],
    ['Mirdif', 'Dubai', 2000, 1780, 'villa'], ['Al Warqa', 'Dubai', 2005, 1420, 'residential'],
    ['Saadiyat Island', 'Abu Dhabi', 2010, 3150, 'villa'],
  ],
  sau: [
    ['Hittin', 'Riyadh', 1990, 1660, 'villa', 500], ['Al Aziziyah', 'Khobar', 1960, 930, 'residential', 400],
    ['Al Olaya', 'Riyadh', 1960, 1520, 'commercial', 500], ['Al Yasmin', 'Riyadh', 2005, 1380, 'villa', 500],
    ['Al Rawdah', 'Riyadh', 1990, 1050, 'residential', 400], ['Al Salamah', 'Jeddah', 1960, 990, 'residential', 400],
    ['Al Shifa', 'Riyadh', 1960, 720, 'residential', 400], ['Al Faisaliah', 'Dammam', 1960, 810, 'residential', 400],
  ],
};

/* The 56 templated rows, given a real district in place. Id and zoning
   are the row's own (0 residential, 1 villa, 2 apartment_block,
   3 commercial); name, city, launch year and price are replaced. */
export const LAND_EXP_REWRITE_W4 = {
  land_fra_exp_0: ['Vaugirard', 'Paris', 1960, 1580], land_fra_exp_1: ['Auteuil', 'Paris', 1960, 2250],
  land_fra_exp_2: ['Part-Dieu', 'Lyon', 1970, 940], land_fra_exp_3: ['Joliette', 'Marseille', 1960, 720],
  land_ita_exp_0: ['Città Studi', 'Milan', 1960, 930], land_ita_exp_1: ['Borgo Po', 'Turin', 1960, 760],
  land_ita_exp_2: ['EUR', 'Rome', 1960, 940], land_ita_exp_3: ['Centro Direzionale', 'Naples', 1985, 610],
  land_nld_exp_0: ['Rivierenbuurt', 'Amsterdam', 1960, 1290], land_nld_exp_1: ['Statenkwartier', 'The Hague', 1960, 1220],
  land_nld_exp_2: ['Blijdorp', 'Rotterdam', 1960, 840], land_nld_exp_3: ['Binckhorst', 'The Hague', 2018, 1010],
  land_jpn_exp_0: ['Setagaya', 'Tokyo', 1960, 147000], land_jpn_exp_1: ['Meguro', 'Tokyo', 1960, 207000],
  land_jpn_exp_2: ['Tennoji', 'Osaka', 1960, 93000], land_jpn_exp_3: ['Hakata', 'Fukuoka', 1960, 78000],
  land_bra_exp_0: ['Santana', 'São Paulo', 1960, 1420], land_bra_exp_1: ['Lago Sul', 'Brasília', 1960, 2430],
  land_bra_exp_2: ['Águas Claras', 'Brasília', 1992, 1310], land_bra_exp_3: ['Barra da Tijuca', 'Rio de Janeiro', 1970, 2000],
  land_aus_exp_0: ['Marrickville', 'Sydney', 1960, 1870], land_aus_exp_1: ['Balmain', 'Sydney', 1960, 2970],
  land_aus_exp_2: ['Richmond', 'Melbourne', 1960, 1770], land_aus_exp_3: ['South Brisbane', 'Brisbane', 1960, 1840],
  land_ind_exp_0: ['Jayanagar', 'Bengaluru', 1960, 21750], land_ind_exp_1: ['Adyar', 'Chennai', 1960, 27900],
  land_ind_exp_2: ['Vasant Kunj', 'Delhi NCR', 1985, 33600], land_ind_exp_3: ['Wakad', 'Pune', 2005, 17250],
  land_sgp_exp_0: ['Bukit Merah', 'Singapore', 1960, 2960], land_sgp_exp_1: ['River Valley', 'Singapore', 1960, 4770],
  land_sgp_exp_2: ['Kallang', 'Singapore', 1960, 2620], land_sgp_exp_3: ['Bugis', 'Singapore', 1960, 4230],
  land_che_exp_0: ['Mattenhof', 'Bern', 1960, 1830], land_che_exp_1: ['Enge', 'Zurich', 1960, 3570],
  land_che_exp_2: ['Kleinbasel', 'Basel', 1960, 1870], land_che_exp_3: ['Flon', 'Lausanne', 1960, 2730],
  land_swe_exp_0: ['Enskede', 'Stockholm', 1960, 10800], land_swe_exp_1: ['Örgryte', 'Gothenburg', 1960, 11880],
  land_swe_exp_2: ['Krokslätt', 'Gothenburg', 1960, 8680], land_swe_exp_3: ['Hyllie', 'Malmö', 2011, 9860],
  land_tur_exp_0: ['Üsküdar', 'Istanbul', 1960, 24750], land_tur_exp_1: ['Konyaaltı', 'Antalya', 1990, 20700],
  land_tur_exp_2: ['Ataşehir', 'Istanbul', 1990, 26250], land_tur_exp_3: ['Konak', 'Izmir', 1960, 21250],
  land_can_exp_0: ['High Park', 'Toronto', 1960, 1770], land_can_exp_1: ['Rosedale', 'Toronto', 1960, 2790],
  land_can_exp_2: ['West End', 'Vancouver', 1960, 2020], land_can_exp_3: ['East Village', 'Calgary', 2010, 1150],
  land_gbr_exp_0: ['Clapham', 'London', 1960, 1630], land_gbr_exp_1: ['Hampstead', 'London', 1960, 3420],
  land_gbr_exp_2: ['Jesmond', 'Newcastle', 1960, 630], land_gbr_exp_3: ['MediaCityUK', 'Salford', 2011, 720],
  land_uae_exp_0: ['Al Qasimia', 'Sharjah', 1960, 780], land_uae_exp_1: ['Al Rashidiya', 'Ajman', 1960, 720],
  land_uae_exp_2: ['Jumeirah Village Circle', 'Dubai', 2005, 1650], land_uae_exp_3: ['Business Bay', 'Dubai', 2005, 3400],
};

/* Flat-copy and anachronism fixes on named rows: id -> fields to set.
   A ppm here is the modelled midpoint; the row gains the modelled
   label and range. Launch-year-only rows keep their price. */
export const LAND_REPRICE_W4 = {
  land_sahel_front: { ppm2026: 13900, launchYear: 2024 }, land_sahel_bay: { launchYear: 2024 },
  'land_hs_egy_red-sea': { ppm2026: 9400 }, land_shorouk: { ppm2026: 6150 },
  land_ghardaqa: { ppm2026: 4380 }, land_sadat: { ppm2026: 2620 }, land_badr: { ppm2026: 3480 },
  land_mahatet_raml: { ppm2026: 5120 }, land_fouad: { ppm2026: 4680 }, land_agami: { ppm2026: 3860 },
  land_tahrir_edge: { ppm2026: 3980 }, land_smouha_alex: { ppm2026: 6180, city: 'Alexandria' },
  land_new_alamein: { launchYear: 2018 }, land_new_capital: { launchYear: 2015 },
  'land_hs_egy_capital-gardens': { launchYear: 2016 }, 'land_hs_egy_new-zayed': { launchYear: 2018 },
  'land_hs_egy_new-heliopolis': { launchYear: 2007 }, 'land_hs_egy_katameya-eastern-cairo': { launchYear: 1994 },
  land_hs_usa_seattle: { ppm2026: 1260 }, 'land_hs_usa_las-vegas': { ppm2026: 825 },
  land_hs_usa_miami: { ppm2026: 2350 }, land_hs_usa_boston: { ppm2026: 1960 },
  land_hs_usa_atlanta: { ppm2026: 960 }, land_hs_usa_denver: { ppm2026: 1080 },
  land_hs_usa_kissimmee: { ppm2026: 615 }, land_hs_deu_hamburg: { ppm2026: 1610 },
  land_hs_sau_neom: { launchYear: 2017 }, land_hs_sau_amaala: { launchYear: 2018 },
  land_uae_dubai_hills: { launchYear: 2013 }, land_uae_arabian_ranches: { launchYear: 2004 },
  land_uae_yas: { launchYear: 2006 },
};

export const EXTRA_LAND_PLOTS_W4 = [];
for (const [country, rows] of Object.entries(PACK)) {
  for (const [district, city, launchYear, ppm, zoning, minArea] of rows) {
    const [lo, hi] = AREAS[zoning];
    EXTRA_LAND_PLOTS_W4.push({
      id: `land_${country}_w4_${slug(district)}`, name: `${district} Plot`, country, city,
      ppm2026: ppm, ppmRange2026: range(ppm),
      minArea: minArea || lo, maxArea: minArea ? minArea * 3 : hi,
      zoning, launchYear, modelled: true, priceBasis: 'modelled',
    });
  }
}

export function landRangeW4(ppm) { return range(ppm); }

/* --- Weak19 slice D (2026-12-22): thin-country land parity.
   Weak4/5 left the seven thinnest catalogues (ind/sgp/bra/aus/nld/jpn/
   swe) at 16 plots each against Egypt's 45 and the USA's 35. This pack
   adds 8 real-district plots per thin country (16 -> 24), priced as
   MODELLED 2026 ranges in local money at roughly a tenth to a fifth of
   the district's built rate, under the era-c1 ceiling. launchYear is
   the era gate: old districts from 1960, new quarters only from the
   year they were launched. No added row carries a district key, so the
   listing quote, the cash charged and the deed's stored value are one
   figure. Egypt and the USA are not grown. */
const PACK_W19 = {
  ind: [
    ['Hinjewadi', 'Pune', 1998, 17500, 'residential'], ['Gachibowli', 'Hyderabad', 2000, 22000, 'residential'],
    ['Dwarka', 'Delhi NCR', 1990, 30000, 'residential'], ['Electronic City', 'Bengaluru', 1978, 16000, 'residential'],
    ['New Town', 'Kolkata', 1999, 14000, 'residential'], ['Powai', 'Mumbai', 1960, 45000, 'apartment_block'],
    ['Hauz Khas', 'Delhi NCR', 1960, 42000, 'villa'], ['Indiranagar', 'Bengaluru', 1960, 35000, 'villa'],
  ],
  sgp: [
    ['Punggol', 'Singapore', 1998, 2200, 'apartment_block'], ['Sengkang', 'Singapore', 1997, 2100, 'apartment_block'],
    ['Yishun', 'Singapore', 1984, 2000, 'apartment_block'], ['Jurong West', 'Singapore', 1982, 1900, 'apartment_block'],
    ['Bukit Batok', 'Singapore', 1985, 1950, 'apartment_block'], ['Clementi', 'Singapore', 1975, 2600, 'apartment_block'],
    ['Queenstown', 'Singapore', 1960, 3200, 'apartment_block'], ['Katong', 'Singapore', 1960, 3800, 'villa'],
  ],
  bra: [
    ['Vila Nova Conceição', 'São Paulo', 1960, 3200, 'villa'], ['Higienópolis', 'São Paulo', 1960, 2600, 'apartment_block'],
    ['Lagoa', 'Rio de Janeiro', 1960, 3000, 'villa'], ['Recreio dos Bandeirantes', 'Rio de Janeiro', 1980, 1700, 'residential'],
    ['Cabral', 'Curitiba', 1960, 1500, 'residential'], ['Belvedere', 'Belo Horizonte', 1990, 1600, 'villa'],
    ['Pinheiros', 'São Paulo', 1960, 2800, 'apartment_block'], ['Vila Madalena', 'São Paulo', 1960, 2400, 'villa'],
  ],
  aus: [
    ['St Kilda', 'Melbourne', 1960, 2200, 'apartment_block'], ['Manly', 'Sydney', 1960, 3000, 'villa'],
    ['Paddington', 'Sydney', 1960, 3200, 'villa'], ['Cottesloe', 'Perth', 1960, 2400, 'villa'],
    ['Unley', 'Adelaide', 1960, 1300, 'residential'], ['Glebe', 'Sydney', 1960, 2600, 'residential'],
    ['Carlton', 'Melbourne', 1960, 2350, 'apartment_block'], ['West End', 'Brisbane', 1960, 1800, 'residential'],
  ],
  nld: [
    ['Oud-Zuid', 'Amsterdam', 1960, 1700, 'apartment_block'], ['De Baarsjes', 'Amsterdam', 1960, 1200, 'residential'],
    ['Bergpolder', 'Rotterdam', 1960, 800, 'residential'], ['Lunetten', 'Utrecht', 1977, 900, 'residential'],
    ['Meerhoven', 'Eindhoven', 1997, 850, 'residential'], ['Scheveningen', 'The Hague', 1960, 1100, 'residential'],
    ['Jordaan', 'Amsterdam', 1960, 1600, 'apartment_block'], ['De Pijp', 'Amsterdam', 1960, 1500, 'apartment_block'],
  ],
  jpn: [
    ['Jiyugaoka', 'Tokyo', 1960, 180000, 'villa'], ['Ikebukuro', 'Tokyo', 1960, 140000, 'apartment_block'],
    ['Shinsaibashi', 'Osaka', 1960, 150000, 'apartment_block'], ['Kawaramachi', 'Kyoto', 1960, 130000, 'residential'],
    ['Tenjin', 'Fukuoka', 1960, 110000, 'apartment_block'], ['Sannomiya', 'Kobe', 1960, 100000, 'apartment_block'],
    ['Shimokitazawa', 'Tokyo', 1960, 160000, 'residential'], ['Nakameguro', 'Tokyo', 1960, 170000, 'residential'],
  ],
  swe: [
    ['Hammarbyhöjden', 'Stockholm', 1960, 11000, 'apartment_block'], ['Linné', 'Gothenburg', 1960, 12000, 'apartment_block'],
    ['Davidshall', 'Malmö', 1960, 9000, 'apartment_block'], ['Flogsta', 'Uppsala', 1970, 6000, 'apartment_block'],
    ['Mariehem', 'Umeå', 1960, 5500, 'residential'], ['Kungsholmen', 'Stockholm', 1960, 14000, 'apartment_block'],
    ['Vasastan', 'Stockholm', 1960, 15000, 'apartment_block'], ['Hägersten', 'Stockholm', 1960, 10000, 'residential'],
  ],
};
export const EXTRA_LAND_PLOTS_W19 = [];
for (const [country, rows] of Object.entries(PACK_W19)) {
  for (const [district, city, launchYear, ppm, zoning] of rows) {
    const [lo, hi] = AREAS[zoning];
    EXTRA_LAND_PLOTS_W19.push({
      id: `land_${country}_w19_${slug(district)}`, name: `${district} Plot`, country, city,
      ppm2026: ppm, ppmRange2026: range(ppm),
      minArea: lo, maxArea: hi,
      zoning, launchYear, modelled: true, priceBasis: 'modelled',
    });
  }
}
