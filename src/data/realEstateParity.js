/* Weak3 slice B (2026-12-20): Egypt housing/developer dominance, country
   parity for the real-estate catalogue.
   Measured on 65e307b2 (places = compounds + districts on the Where-to-live
   screen, housing = HOUSING_CATALOG rows, developers = DEVELOPERS rows):
     egy 104 places / 66 housing / 22 developers stood over
     fra 4/15/6, jpn 4/15/6, bra 4/15/6, ita 4/15/6, nld 4/15/6,
     aus 5/15/6, ind 5/15/6, sgp 5/15/6, che 6/15/8, swe 6/15/7,
     tur 6/15/8, can 11/21/6, deu 12/20/6, gbr 22/31/6, sau 22/29/9,
     uae 32/28/11, usa 57/43/10.
   This pack lifts every non-Egypt country to at least 24 places, 24
   housing rows and 10 named developers. Project, district and developer
   names are real; every price is a modelled 2026 range in local money
   (ppmRange2026, charged at its midpoint ppm2026) and every added row
   carries modelled:true and priceBasis:'modelled'. No row claims a
   sourced price. launchYear is the era gate: a new quarter appears only
   from the year it was launched, an old district from 1960. A founding
   year is given only where it is well established; otherwise the
   developer row is undated.
   It also reprices the flat ppm2026=25000 district rows: one figure in
   every currency priced a Katsushika home at 25,000 JPY/m2 and a
   Belleville home at 25,000 EUR/m2. Those rows keep their id, name and
   city; only the modelled price moves, and they gain the modelled label. */

const YIELD = { sau: 0.065, uae: 0.06, gbr: 0.045, usa: 0.05, deu: 0.035, can: 0.045, aus: 0.045, nld: 0.045, fra: 0.042, jpn: 0.04, ita: 0.045, sgp: 0.035, bra: 0.06, ind: 0.035, che: 0.03, swe: 0.035, tur: 0.05 };

const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const range = ppm => [Math.round(ppm * 0.85), Math.round(ppm * 1.15)];

/* compounds: [name, developer, city, launchYear, ppm2026 modelled midpoint]
   districts: [name, city, launchYear, ppm2026 modelled midpoint, tier]
   developers: [name, city, founded?] */
const PACK = {
  fra: {
    compounds: [
      ['Paris Rive Gauche', 'SEMAPA', 'Paris', 1991, 10800],
      ['Clichy-Batignolles', 'Paris Batignolles Aménagement', 'Paris', 2013, 11500],
      ['Lyon Confluence', 'SPL Lyon Confluence', 'Lyon', 2003, 5600],
      ['Euroméditerranée', 'EPA Euroméditerranée', 'Marseille', 1995, 4200],
      ['Toulouse Aerospace', 'Oppidea', 'Toulouse', 2017, 4600],
      ['Bordeaux Euratlantique', 'EPA Bordeaux Euratlantique', 'Bordeaux', 2010, 5200],
      ['Île de Nantes', 'SAMOA', 'Nantes', 2000, 4800],
      ['Nice Méridia', 'EPA Éco-Vallée', 'Nice', 2015, 5600],
      ['Saint-Denis Pleyel', 'Plaine Commune Développement', 'Saint-Denis', 2018, 6800],
      ['Issy Cœur de Ville', 'Altarea', 'Issy-les-Moulineaux', 2017, 9800],
    ],
    districts: [
      ['Canal Saint-Martin', 'Paris', 1960, 11200, 'upscale'],
      ['Buttes-Chaumont', 'Paris', 1960, 9800, 'standard'],
      ['Auteuil', 'Paris', 1960, 12500, 'upscale'],
      ['Vaugirard', 'Paris', 1960, 10500, 'standard'],
      ['Part-Dieu', 'Lyon', 1970, 5200, 'standard'],
      ['Gerland', 'Lyon', 1960, 4400, 'modest'],
      ['Prado', 'Marseille', 1960, 4600, 'standard'],
      ['Joliette', 'Marseille', 1960, 4000, 'modest'],
      ['Compans-Caffarelli', 'Toulouse', 1985, 4800, 'standard'],
      ['Carmes', 'Toulouse', 1960, 5200, 'upscale'],
    ],
    developers: [['Vinci Immobilier', 'Paris'], ['Eiffage Immobilier', 'Paris'], ['Ogic', 'Paris'], ['Emerige', 'Paris']],
  },
  ita: {
    compounds: [
      ['CityLife', 'Generali Real Estate', 'Milan', 2004, 9500],
      ['Santa Giulia', 'Risanamento', 'Milan', 2008, 5800],
      ['Cascina Merlata', 'EuroMilano', 'Milan', 2015, 5600],
      ['Scalo Romana', 'COIMA', 'Milan', 2021, 7800],
      ['MIND Milano Innovation District', 'Lendlease', 'Milan', 2018, 6200],
      ['Manifattura Tabacchi', 'Manifattura Tabacchi S.p.A.', 'Florence', 2016, 5200],
      ['Parco Dora', 'Città di Torino', 'Turin', 2011, 3600],
      ['Centro Direzionale', 'Comune di Napoli', 'Naples', 1985, 3400],
      ['Bagnoli', 'Invitalia', 'Naples', 1996, 3800],
      ['Porto Antico', 'Porto Antico di Genova', 'Genoa', 1992, 3800],
    ],
    districts: [
      ['Porta Romana', 'Milan', 1960, 7800, 'upscale'],
      ['Città Studi', 'Milan', 1960, 6200, 'standard'],
      ['Prati', 'Rome', 1960, 6800, 'upscale'],
      ['EUR', 'Rome', 1960, 5200, 'standard'],
      ['San Lorenzo', 'Rome', 1960, 4800, 'standard'],
      ['Vanchiglia', 'Turin', 1960, 3600, 'standard'],
      ['Borgo Po', 'Turin', 1960, 4200, 'upscale'],
      ['Saragozza', 'Bologna', 1960, 3800, 'standard'],
      ['Oltrarno', 'Florence', 1960, 5200, 'upscale'],
      ['Posillipo', 'Naples', 1960, 4800, 'upscale'],
    ],
    developers: [['Borio Mangiarotti', 'Milan'], ['EuroMilano', 'Milan'], ['Generali Real Estate', 'Milan'], ['Lendlease', 'Milan']],
  },
  nld: {
    compounds: [
      ['IJburg', 'Gemeente Amsterdam', 'Amsterdam', 2002, 8200],
      ['Amstelkwartier', 'Gemeente Amsterdam', 'Amsterdam', 2012, 7800],
      ['Houthavens', 'Gemeente Amsterdam', 'Amsterdam', 2013, 9200],
      ['Cruquius', 'Gemeente Amsterdam', 'Amsterdam', 2016, 8400],
      ['Buiksloterham', 'Gemeente Amsterdam', 'Amsterdam', 2014, 7600],
      ['Kop van Zuid', 'Gemeente Rotterdam', 'Rotterdam', 1993, 6200],
      ['Merwe-Vierhavens', 'Gemeente Rotterdam', 'Rotterdam', 2017, 5400],
      ['Leidsche Rijn', 'Gemeente Utrecht', 'Utrecht', 1997, 5800],
      ['Strijp-R', 'Gemeente Eindhoven', 'Eindhoven', 2013, 4800],
      ['Binckhorst', 'Gemeente Den Haag', 'The Hague', 2018, 5600],
    ],
    districts: [
      ['Oud-West', 'Amsterdam', 1960, 9800, 'upscale'],
      ['Rivierenbuurt', 'Amsterdam', 1960, 8600, 'standard'],
      ['Watergraafsmeer', 'Amsterdam', 1960, 8400, 'standard'],
      ['Blijdorp', 'Rotterdam', 1960, 5600, 'standard'],
      ['Crooswijk', 'Rotterdam', 1960, 4800, 'modest'],
      ['Zuilen', 'Utrecht', 1960, 5200, 'standard'],
      ['Stratum', 'Eindhoven', 1960, 4400, 'standard'],
      ['Tongelre', 'Eindhoven', 1960, 4200, 'modest'],
      ['Statenkwartier', 'The Hague', 1960, 6800, 'upscale'],
      ['Zeeheldenkwartier', 'The Hague', 1960, 6200, 'standard'],
    ],
    developers: [['Van Wijnen', 'Baarn'], ['VolkerWessels', 'Amersfoort'], ['Ballast Nedam', 'Nieuwegein'], ['Trebbe', 'Enschede']],
  },
  jpn: {
    compounds: [
      ['Azabudai Hills', 'Mori Building', 'Tokyo', 2019, 2400000],
      ['Roppongi Hills', 'Mori Building', 'Tokyo', 2003, 2000000],
      ['Toranomon Hills', 'Mori Building', 'Tokyo', 2014, 2100000],
      ['Harumi Flag', 'Mitsui Fudosan', 'Tokyo', 2019, 950000],
      ['Park Court Aoyama The Tower', 'Mitsui Fudosan', 'Tokyo', 2018, 2300000],
      ['Grand Front Osaka', 'Mitsubishi Estate', 'Osaka', 2013, 850000],
      ['Minato Mirai 21', 'City of Yokohama', 'Yokohama', 1989, 950000],
      ['Kashiwanoha Smart City', 'Mitsui Fudosan', 'Kashiwa', 2014, 550000],
      ['Fujisawa Sustainable Smart Town', 'Panasonic Homes', 'Fujisawa', 2014, 620000],
      ['Brillia Tower Yoyogi Koen', 'Tokyo Tatemono', 'Tokyo', 2021, 1600000],
    ],
    districts: [
      ['Setagaya', 'Tokyo', 1960, 980000, 'upscale'],
      ['Meguro', 'Tokyo', 1960, 1150000, 'upscale'],
      ['Kichijoji', 'Musashino', 1960, 880000, 'standard'],
      ['Tennoji', 'Osaka', 1960, 620000, 'standard'],
      ['Kita-ku', 'Osaka', 1960, 780000, 'upscale'],
      ['Nishi-ku', 'Yokohama', 1960, 820000, 'standard'],
      ['Aoba-ku', 'Yokohama', 1960, 680000, 'standard'],
      ['Nakagyo', 'Kyoto', 1960, 720000, 'standard'],
      ['Higashiyama', 'Kyoto', 1960, 680000, 'standard'],
      ['Naka-ku', 'Nagoya', 1960, 580000, 'standard'],
    ],
    developers: [['Mori Building', 'Tokyo', 1959], ['Tokyo Tatemono', 'Tokyo', 1896], ['Sekisui House', 'Osaka', 1960], ['Panasonic Homes', 'Osaka']],
  },
  bra: {
    compounds: [
      ['Cidade Jardim', 'JHSF', 'São Paulo', 2008, 24000],
      ['Alphaville', 'Alphaville Urbanismo', 'Barueri', 1973, 11000],
      ['Península Barra', 'Carvalho Hosken', 'Rio de Janeiro', 2005, 14000],
      ['Ilha Pura', 'Carvalho Hosken', 'Rio de Janeiro', 2016, 12000],
      ['Porto Maravilha', 'CDURP', 'Rio de Janeiro', 2011, 9500],
      ['Setor Noroeste', 'Terracap', 'Brasília', 2009, 12500],
      ['Ecoville', 'Ecoville Urbanismo', 'Curitiba', 1995, 10500],
      ['Vila da Serra', 'Vila da Serra Urbanismo', 'Nova Lima', 2005, 10500],
      ['Reserva do Paiva', 'Odebrecht Realizações', 'Cabo de Santo Agostinho', 2010, 8500],
      ['Jurerê Internacional', 'Habitasul', 'Florianópolis', 1980, 16500],
    ],
    districts: [
      ['Jardins', 'São Paulo', 1960, 21000, 'upscale'],
      ['Vila Olímpia', 'São Paulo', 1960, 17500, 'upscale'],
      ['Santana', 'São Paulo', 1960, 9500, 'standard'],
      ['Ipanema', 'Rio de Janeiro', 1960, 19500, 'upscale'],
      ['Barra da Tijuca', 'Rio de Janeiro', 1970, 12500, 'standard'],
      ['Lago Sul', 'Brasília', 1960, 13500, 'upscale'],
      ['Águas Claras', 'Brasília', 1992, 8200, 'standard'],
      ['Lourdes', 'Belo Horizonte', 1960, 11500, 'upscale'],
      ['Funcionários', 'Belo Horizonte', 1960, 10500, 'standard'],
      ['Champagnat', 'Curitiba', 1960, 11200, 'upscale'],
    ],
    developers: [['JHSF', 'São Paulo', 1972], ['Carvalho Hosken', 'Rio de Janeiro'], ['Alphaville Urbanismo', 'São Paulo'], ['EZTEC', 'São Paulo', 1979]],
  },
  aus: {
    compounds: [
      ['Green Square', 'Mirvac', 'Sydney', 2014, 13500],
      ['Central Park Sydney', 'Frasers Property', 'Sydney', 2013, 14800],
      ['Fishermans Bend', 'Victorian Government', 'Melbourne', 2012, 10500],
      ['Docklands', 'Development Victoria', 'Melbourne', 2000, 11200],
      ['Tullamore', 'Mirvac', 'Melbourne', 2015, 9800],
      ["Queen's Wharf Brisbane", 'Destination Brisbane Consortium', 'Brisbane', 2016, 12500],
      ['Northshore Hamilton', 'Economic Development Queensland', 'Brisbane', 2008, 10800],
      ['Elizabeth Quay', 'Metropolitan Redevelopment Authority', 'Perth', 2012, 11500],
      ['Bowden', 'Renewal SA', 'Adelaide', 2013, 8200],
      ['Molonglo Valley', 'ACT Government', 'Canberra', 2010, 7800],
    ],
    districts: [
      ['Balmain', 'Sydney', 1960, 16500, 'upscale'],
      ['Marrickville', 'Sydney', 1960, 12500, 'standard'],
      ['Richmond', 'Melbourne', 1960, 11800, 'standard'],
      ['Brunswick', 'Melbourne', 1960, 10500, 'standard'],
      ['Teneriffe', 'Brisbane', 1960, 12200, 'upscale'],
      ['South Brisbane', 'Brisbane', 1960, 11500, 'standard'],
      ['Mount Lawley', 'Perth', 1960, 9200, 'standard'],
      ['Scarborough', 'Perth', 1960, 9800, 'standard'],
      ['Norwood', 'Adelaide', 1960, 9500, 'standard'],
    ],
    developers: [['Frasers Property', 'Sydney'], ['AVJennings', 'Melbourne', 1932], ['Cedar Woods', 'Perth'], ['Peet', 'Perth', 1895]],
  },
  ind: {
    compounds: [
      ['DLF The Camellias', 'DLF', 'Gurgaon', 2014, 280000],
      ['Lodha World Towers', 'Lodha Group', 'Mumbai', 2010, 420000],
      ['Oberoi Three Sixty West', 'Oberoi Realty', 'Mumbai', 2014, 450000],
      ['Hiranandani Gardens', 'Hiranandani Group', 'Mumbai', 1990, 320000],
      ['Prestige Shantiniketan', 'Prestige Estates', 'Bengaluru', 2006, 125000],
      ['Brigade Gateway', 'Brigade Group', 'Bengaluru', 2007, 135000],
      ['Sobha Neopolis', 'Sobha Limited', 'Bengaluru', 2023, 118000],
      ['Godrej Garden City', 'Godrej Properties', 'Ahmedabad', 2010, 75000],
      ['My Home Bhooja', 'My Home Group', 'Hyderabad', 2017, 145000],
      ['Embassy Lake Terraces', 'Embassy Group', 'Bengaluru', 2014, 140000],
    ],
    districts: [
      ['Defence Colony', 'Delhi NCR', 1960, 320000, 'upscale'],
      ['Vasant Kunj', 'Delhi NCR', 1985, 210000, 'standard'],
      ['Malabar Hill', 'Mumbai', 1960, 650000, 'upscale'],
      ['Juhu', 'Mumbai', 1960, 480000, 'upscale'],
      ['Jayanagar', 'Bengaluru', 1960, 145000, 'standard'],
      ['Malleshwaram', 'Bengaluru', 1960, 135000, 'standard'],
      ['Anna Nagar', 'Chennai', 1970, 125000, 'standard'],
      ['Adyar', 'Chennai', 1960, 155000, 'upscale'],
      ['Banjara Hills', 'Hyderabad', 1960, 165000, 'upscale'],
    ],
    developers: [['Hiranandani Group', 'Mumbai', 1978], ['Sobha Limited', 'Bengaluru', 1995], ['My Home Group', 'Hyderabad'], ['Embassy Group', 'Bengaluru', 1993]],
  },
  sgp: {
    compounds: [
      ['Marina One Residences', 'M+S', 'Singapore', 2012, 28500],
      ['DUO Residences', 'M+S', 'Singapore', 2013, 25500],
      ['Wallich Residence', 'GuocoLand', 'Singapore', 2013, 29500],
      ['Martin Modern', 'GuocoLand', 'Singapore', 2017, 27500],
      ['New Futura', 'City Developments Limited', 'Singapore', 2017, 30500],
      ['Boulevard 88', 'City Developments Limited', 'Singapore', 2017, 32500],
      ['Parc Esta', 'MCL Land', 'Singapore', 2018, 19500],
      ['JadeScape', 'Qingjian Realty', 'Singapore', 2018, 20500],
      ['Treasure at Tampines', 'Sim Lian Group', 'Singapore', 2019, 16500],
      ['One Pearl Bank', 'CapitaLand', 'Singapore', 2019, 24500],
    ],
    districts: [
      ['Orchard', 'Singapore', 1960, 29500, 'upscale'],
      ['River Valley', 'Singapore', 1960, 26500, 'upscale'],
      ['Bugis', 'Singapore', 1960, 23500, 'standard'],
      ['Novena', 'Singapore', 1960, 24500, 'standard'],
      ['Bukit Merah', 'Singapore', 1960, 18500, 'standard'],
      ['Kallang', 'Singapore', 1960, 17500, 'standard'],
      ['Pasir Ris', 'Singapore', 1990, 14500, 'modest'],
      ['Jurong East', 'Singapore', 1980, 15500, 'modest'],
      ['Woodleigh', 'Singapore', 2010, 19500, 'standard'],
    ],
    developers: [['GuocoLand', 'Singapore'], ['MCL Land', 'Singapore'], ['Sim Lian Group', 'Singapore', 1976], ['Qingjian Realty', 'Singapore']],
  },
  che: {
    compounds: [
      ['Europaallee', 'SBB Immobilien', 'Zurich', 2012, 19500],
      ['Richti', 'Allreal', 'Wallisellen', 2009, 14500],
      ['Glattpark', 'Stadt Opfikon', 'Opfikon', 2005, 13800],
      ['Pont-Rouge', 'SBB Immobilien', 'Lancy', 2018, 15500],
      ['Praille-Acacias-Vernets', 'Canton de Genève', 'Geneva', 2015, 16800],
      ['Wankdorf City', 'Stadt Bern', 'Bern', 2012, 12500],
      ['Erlenmatt', 'Stadt Basel', 'Basel', 2013, 12800],
      ['Malley', 'Ville de Lausanne', 'Lausanne', 2017, 14200],
    ],
    districts: [
      ['Enge', 'Zurich', 1960, 21000, 'upscale'],
      ['Hottingen', 'Zurich', 1960, 20500, 'upscale'],
      ['Champel', 'Geneva', 1960, 18500, 'upscale'],
      ['Pâquis', 'Geneva', 1960, 16500, 'standard'],
      ['Mattenhof', 'Bern', 1960, 12200, 'standard'],
      ['St. Johann', 'Basel', 1960, 11800, 'standard'],
      ['Kleinbasel', 'Basel', 1960, 12500, 'standard'],
      ['Flon', 'Lausanne', 1960, 15200, 'standard'],
      ['Ouchy', 'Lausanne', 1960, 15800, 'upscale'],
      ['Altstadt Zug', 'Zug', 1960, 19500, 'upscale'],
    ],
    developers: [['SBB Immobilien', 'Bern'], ['HIAG', 'Basel', 1876]],
  },
  swe: {
    compounds: [
      ['Hagastaden', 'Stockholm City', 'Stockholm', 2010, 108000],
      ['Årstafältet', 'Stockholm City', 'Stockholm', 2018, 82000],
      ['Slakthusområdet', 'Stockholm City', 'Stockholm', 2019, 88000],
      ['Älvstaden', 'Gothenburg City', 'Gothenburg', 2012, 68000],
      ['Frihamnen', 'Gothenburg City', 'Gothenburg', 2014, 72000],
      ['Hyllie', 'Malmö City', 'Malmö', 2011, 58000],
      ['Brunnshög', 'Lund City', 'Lund', 2013, 52000],
      ['Ulleråker', 'Uppsala City', 'Uppsala', 2017, 56000],
    ],
    districts: [
      ['Bromma', 'Stockholm', 1960, 78000, 'standard'],
      ['Enskede', 'Stockholm', 1960, 72000, 'standard'],
      ['Krokslätt', 'Gothenburg', 1960, 62000, 'standard'],
      ['Örgryte', 'Gothenburg', 1960, 66000, 'upscale'],
      ['Västra Innerstaden', 'Malmö', 1960, 62000, 'standard'],
      ['Ribersborg', 'Malmö', 1960, 68000, 'upscale'],
      ['Svartbäcken', 'Uppsala', 1960, 54000, 'standard'],
      ['Ålidhem', 'Umeå', 1970, 38000, 'modest'],
      ['Berghem', 'Umeå', 1960, 36000, 'modest'],
      ['Kneippen', 'Norrköping', 1960, 42000, 'standard'],
    ],
    developers: [['Veidekke', 'Stockholm', 1936], ['Serneke', 'Gothenburg'], ['Wallenstam', 'Gothenburg', 1944]],
  },
  tur: {
    compounds: [
      ['Zorlu Center', 'Zorlu Gayrimenkul', 'Istanbul', 2013, 320000],
      ['Skyland Istanbul', 'Eroğlu Gayrimenkul', 'Istanbul', 2013, 185000],
      ['Sinpaş Queen Bomonti', 'Sinpaş GYO', 'Istanbul', 2016, 240000],
      ['Torun Center', 'Torunlar GYO', 'Istanbul', 2014, 260000],
      ['Mesa Cadde', 'Mesa Mesken', 'Istanbul', 2016, 210000],
      ['İncek Loft', 'Akfen GYO', 'Ankara', 2014, 95000],
      ['Ege Perla', 'İş GYO', 'Izmir', 2015, 155000],
      ['Sur Yapı Marka', 'Sur Yapı', 'Bursa', 2014, 85000],
    ],
    districts: [
      ['Üsküdar', 'Istanbul', 1960, 165000, 'standard'],
      ['Şişli', 'Istanbul', 1960, 235000, 'upscale'],
      ['Bakırköy', 'Istanbul', 1960, 185000, 'standard'],
      ['Ataşehir', 'Istanbul', 1990, 175000, 'standard'],
      ['Bahçelievler', 'Ankara', 1960, 88000, 'standard'],
      ['Yenimahalle', 'Ankara', 1960, 72000, 'modest'],
      ['Konak', 'Izmir', 1960, 125000, 'standard'],
      ['Buca', 'Izmir', 1960, 82000, 'modest'],
      ['Osmangazi', 'Bursa', 1960, 78000, 'modest'],
      ['Konyaaltı', 'Antalya', 1990, 115000, 'standard'],
    ],
    developers: [['Zorlu Gayrimenkul', 'Istanbul'], ['Mesa Mesken', 'Ankara']],
  },
  can: {
    compounds: [
      ['CityPlace', 'Concord Adex', 'Toronto', 2000, 12500],
      ['Regent Park', 'Daniels Corporation', 'Toronto', 2009, 10800],
      ['False Creek North', 'Concord Pacific', 'Vancouver', 1990, 14500],
      ['Oakridge Park', 'Westbank', 'Vancouver', 2020, 13800],
      ['Griffintown', 'Ville de Montréal', 'Montreal', 2010, 8200],
      ['Quartier DIX30', 'Devimco Immobilier', 'Brossard', 2006, 6800],
      ['East Village', 'Calgary Municipal Land Corporation', 'Calgary', 2010, 7200],
    ],
    districts: [
      ['Rosedale', 'Toronto', 1960, 15500, 'upscale'],
      ['High Park', 'Toronto', 1960, 11800, 'standard'],
      ['West End', 'Vancouver', 1960, 13500, 'standard'],
      ['Outremont', 'Montreal', 1960, 8800, 'upscale'],
      ['Saint-Henri', 'Montreal', 1960, 7600, 'standard'],
      ['Bridgeland', 'Calgary', 1960, 6800, 'standard'],
    ],
    developers: [['Daniels Corporation', 'Toronto', 1957], ['Concord Adex', 'Toronto'], ['Devimco Immobilier', 'Brossard'], ['Cadillac Fairview', 'Toronto', 1974]],
  },
  deu: {
    compounds: [
      ['Europacity', 'CA Immo', 'Berlin', 2015, 9800],
      ['Überseequartier', 'Unibail-Rodamco-Westfield', 'Hamburg', 2017, 10500],
      ['Werksviertel', 'OPES Immobilien', 'Munich', 2017, 12500],
      ['Europaviertel', 'Aurelis Real Estate', 'Frankfurt', 2011, 10800],
      ['Neckarpark', 'Stadt Stuttgart', 'Stuttgart', 2018, 8200],
      ['Deutzer Hafen', 'Stadt Köln', 'Cologne', 2019, 7800],
    ],
    districts: [
      ['Mitte', 'Berlin', 1960, 9200, 'upscale'],
      ['Friedrichshain', 'Berlin', 1960, 7800, 'standard'],
      ['Maxvorstadt', 'Munich', 1960, 12800, 'upscale'],
      ['Nymphenburg', 'Munich', 1960, 11800, 'upscale'],
      ['Winterhude', 'Hamburg', 1960, 9800, 'upscale'],
      ['Westend', 'Frankfurt', 1960, 10200, 'upscale'],
    ],
    developers: [['CA Immo', 'Berlin', 1987], ['Aurelis Real Estate', 'Frankfurt'], ['Deutsche Wohnen', 'Berlin', 1998], ['Gewobag', 'Berlin', 1919]],
  },
  gbr: {
    compounds: [
      ['White City Living', 'Berkeley Group', 'London', 2018, 13500],
      ['Canada Water', 'British Land', 'London', 2020, 11500],
    ],
    districts: [
      ['Clapham', 'London', 1960, 10200, 'standard'],
      ['Jesmond', 'Newcastle', 1960, 4200, 'standard'],
    ],
    developers: [['British Land', 'London', 1856], ['Landsec', 'London', 1944], ['Bellway', 'Newcastle', 1946], ['Vistry Group', 'Kings Hill', 2020]],
  },
  sau: {
    compounds: [
      ['Al Widyan', 'Saudi Real Estate Company', 'Riyadh', 2017, 8200],
      ['Jabal Omar', 'Jabal Omar Development', 'Mecca', 2011, 14500],
    ],
    districts: [
      ['Hittin', 'Riyadh', 1990, 9800, 'upscale'],
      ['Al Aziziyah', 'Khobar', 1960, 6200, 'standard'],
    ],
    developers: [['Saudi Real Estate Company', 'Riyadh', 1976], ['Knowledge Economic City', 'Medina']],
  },
  uae: {
    compounds: [
      ['Aljada', 'Arada', 'Sharjah', 2018, 8500],
      ['Al Hamra Village', 'Al Hamra Real Estate', 'Ras Al Khaimah', 2007, 7800],
    ],
    districts: [
      ['Al Qasimia', 'Sharjah', 1960, 5200, 'modest'],
      ['Al Rashidiya', 'Ajman', 1960, 4800, 'modest'],
    ],
    developers: [['Majid Al Futtaim', 'Dubai', 1992]],
  },
  usa: {
    compounds: [],
    districts: [],
    developers: [['Howard Hughes', 'The Woodlands'], ['FivePoint', 'Irvine']],
  },
};

/* Flat-25000 district rows repriced to a modelled local range.
   id -> modelled ppm2026 midpoint. Rent follows the country yield. */
export const DISTRICT_REPRICE_W3 = {
  nbh_sau_riyadh_olaya: 9500, nbh_sau_riyadh_malqa: 7800, nbh_sau_jeddah_shati: 8200,
  nbh_uae_dubai_marina: 17500, nbh_uae_abu_dhabi_khalidiya: 11500, nbh_uae_sharjah_al_majaz: 6500,
  nbh_usa_manhattan_ues: 19000, nbh_usa_manhattan_soho: 17000, nbh_usa_miami_brickell: 7500,
  nbh_usa_austin_downtown: 6500, nbh_usa_seattle_capitol_hill: 7000, nbh_usa_detroit_west_village: 2200,
  nbh_usa_cleveland_old_brooklyn: 1800, nbh_usa_pittsburgh_brookline: 2400, nbh_usa_indianapolis_irvington: 2600,
  nbh_usa_columbus_clintonville: 3000, nbh_usa_raleigh_north_hills: 3400, nbh_usa_charlotte_noda: 3200,
  nbh_usa_nashville_madison: 3000, nbh_usa_tampa_seminole_heights: 3200, nbh_usa_orlando_conway: 3000,
  nbh_usa_jacksonville_riverside: 2800, nbh_usa_minneapolis_longfellow: 3000, nbh_usa_kansas_city_brookside: 3000,
  nbh_usa_portland_lents: 3800, nbh_usa_sacramento_tahoe_park: 4200, nbh_usa_philadelphia_fishtown: 4200,
  nbh_usa_baltimore_canton: 3400, nbh_usa_buffalo_elmwood: 2200, nbh_usa_albuquerque_nob_hill: 2800,
  nbh_usa_las_vegas_summerlin: 4200, nbh_usa_san_antonio_alamo: 3800, nbh_usa_boston_dorchester: 6500,
  nbh_usa_dc_silver_spring: 5200, nbh_usa_oakland_temescal: 7500, nbh_usa_san_diego_city_heights: 6200,
  nbh_usa_milwaukee_bay_view: 2600,
  nbh_deu_hamburg_altona: 7200, nbh_deu_leipzig_plagwitz: 3800, nbh_deu_cologne_ehrenfeld: 5600,
  nbh_can_calgary_kensington: 5200, nbh_can_ottawa_westboro: 6800, nbh_can_halifax_north_end: 4600,
  nbh_aus_sydney_parramatta: 9500, nbh_aus_melbourne_footscray: 8200, nbh_aus_brisbane_woolloongabba: 8800,
  nbh_nld_amsterdam_noord: 6800, nbh_nld_rotterdam_delfshaven: 4600, nbh_nld_eindhoven_woensel: 4200,
  nbh_fra_paris_belleville: 10200, nbh_fra_lyon_villeurbanne: 4600, nbh_fra_marseille_endoume: 4800,
  nbh_jpn_tokyo_katsushika: 620000, nbh_jpn_osaka_sakai: 380000, nbh_jpn_fukuoka_hakata: 520000,
  nbh_ita_milan_navigli: 6800, nbh_ita_turin_san_salvario: 3400, nbh_ita_bologna_savena: 3200,
  nbh_sgp_singapore_hougang_private: 14500, nbh_sgp_singapore_woodlands_private: 13200, nbh_sgp_singapore_tiong_bahru_private: 18500,
  nbh_bra_sao_paulo_tatuape: 9800, nbh_bra_rio_tijuca: 9200, nbh_bra_curitiba_batel: 10800,
  nbh_ind_mumbai_thane: 145000, nbh_ind_pune_wakad: 115000, nbh_ind_hyderabad_kondapur: 105000,
};

export function districtRentPpm(country, ppm) {
  return Math.round(ppm * (YIELD[country] || 0.045) / 12 * 10) / 10;
}

export const EXTRA_COMPOUNDS_W3 = [];
export const EXTRA_DISTRICTS_W3 = [];
export const EXTRA_DEVELOPERS_W3 = [];
export const EXTRA_HOUSING_W3 = [];

/* Housing rows needed to reach the 24-row floor, taken in district order
   so the listing price is the district price for the same area. */
const HOUSING_ADD = { fra: 9, ita: 9, nld: 9, jpn: 9, bra: 9, aus: 9, ind: 9, sgp: 9, che: 9, swe: 9, tur: 9, can: 3, deu: 4 };
const TIER_HOME = { modest: { areaM2: 70, rooms: 2, prestige: 4, happinessBoost: 1 }, standard: { areaM2: 105, rooms: 3, prestige: 6, happinessBoost: 3 }, upscale: { areaM2: 160, rooms: 4, prestige: 8, happinessBoost: 4 } };

for (const [country, pack] of Object.entries(PACK)) {
  for (const [name, developer, city, launchYear, ppm] of pack.compounds) {
    EXTRA_COMPOUNDS_W3.push({
      id: `${country}_w3_${slug(name)}`, rawId: `w3_${slug(name)}`, name, developer, city,
      ppm2026: ppm, ppmRange2026: range(ppm), rentalYieldPct: YIELD[country],
      compoundFeePerM2: Math.round(ppm * 0.0004 * 10) / 10, launchYear,
      delivery: 'ready', Coastal: false, amenities: ['security', 'parks', 'clubhouse'],
      tag: `${city} homes by ${developer}. Price modelled.`, program: 'ready',
      modelled: true, priceBasis: 'modelled', country,
    });
  }
  pack.districts.forEach(([name, city, launchYear, ppm, tier], i) => {
    EXTRA_DISTRICTS_W3.push({
      id: `nbh_${country}_w3_${slug(name)}`, name, city, ppm2026: ppm, ppmRange2026: range(ppm),
      rentPpm2026: districtRentPpm(country, ppm), tier, launchYear,
      modelled: true, priceBasis: 'modelled', country,
    });
    if (i < (HOUSING_ADD[country] || 0)) {
      const home = TIER_HOME[tier];
      const price2026 = Math.round(ppm * home.areaM2);
      const monthlyRent2026 = Math.round(price2026 * YIELD[country] / 12);
      EXTRA_HOUSING_W3.push({
        id: `w3_hous_${country}_${slug(name)}`, name: `${name} apartment`, country, city,
        kind: 'apartment', areaM2: home.areaM2, rooms: home.rooms, tier, price2026,
        monthlyRent2026, monthlyService2026: Math.round(monthlyRent2026 * 0.05),
        offPlanAvailable: false, downPaymentPct: 0.2, installmentYears: 20, launchYear,
        prestige: home.prestige, happinessBoost: home.happinessBoost,
        modelled: true, priceBasis: 'modelled',
      });
    }
  });
  for (const [name, city, founded] of pack.developers) {
    const row = {
      id: `${country}-w3-${slug(name)}`, name, country, city, reputation: 4, listed: false,
      projects: EXTRA_COMPOUNDS_W3.filter(c => c.country === country && c.developer === name).map(c => c.rawId),
      modelled: true,
    };
    if (founded) row.founded = founded;
    EXTRA_DEVELOPERS_W3.push(row);
  }
}

/* --- Weak19 slice D (2026-12-22): thin-country real-estate parity.
   Weak3 lifted every non-Egypt country to 24 places / 24 housing /
   10 developers, but Egypt still stood at 104 places (84 compounds +
   20 districts) / 66 housing / 22 developers, and the seven thinnest
   catalogues (ind/sgp/bra/aus/nld/jpn/swe) sat exactly on that floor:
   11-12 compounds, 12-13 districts, 24 housing rows, 10 developers.
   This pack adds, per thin country, 6 real compounds/projects, 6 real
   districts (each with its housing row priced from the district ppm, so
   the listing quote is the charged price for the same area) and 4 real
   developers: 36-37 places, 30 housing rows, 14 developers. Egypt is
   not grown. Every price is a MODELLED 2026 range in local money
   (ppmRange2026, charged at its midpoint ppm2026); launchYear is the
   era gate — old districts from 1960, new quarters only from the year
   they were launched. A developer founding year is given only where it
   is well established; otherwise the row is undated and era-gated. */
export const EXTRA_COMPOUNDS_W19 = [];
export const EXTRA_DISTRICTS_W19 = [];
export const EXTRA_DEVELOPERS_W19 = [];
export const EXTRA_HOUSING_W19 = [];

/* compounds: [name, developer, city, launchYear, ppm2026 modelled midpoint]
   districts: [name, city, launchYear, ppm2026 modelled midpoint, tier]
   developers: [name, city, founded?] */
const PACK_W19 = {
  ind: {
    compounds: [
      ['DLF Cyber City', 'DLF', 'Gurgaon', 2003, 280000],
      ['Hiranandani Estate', 'Hiranandani Group', 'Thane', 1990, 180000],
      ['Lodha Palava', 'Lodha Group', 'Dombivli', 2010, 120000],
      ['Embassy Manyata Business Park', 'Embassy Group', 'Bengaluru', 2005, 220000],
      ['Sobha Dream Acres', 'Sobha Limited', 'Bengaluru', 2015, 140000],
      ['My Home Avatar', 'My Home Group', 'Hyderabad', 2019, 160000],
    ],
    districts: [
      ['Salt Lake', 'Kolkata', 1970, 140000, 'standard'],
      ['New Town', 'Kolkata', 1999, 120000, 'standard'],
      ['Hinjewadi', 'Pune', 1998, 130000, 'standard'],
      ['Gachibowli', 'Hyderabad', 2000, 160000, 'standard'],
      ['Dwarka', 'Delhi NCR', 1990, 180000, 'standard'],
      ['Electronic City', 'Bengaluru', 1978, 110000, 'modest'],
    ],
    developers: [['Puravankara', 'Bengaluru', 1975], ['Mahindra Lifespaces', 'Mumbai', 1994],
      ['Tata Realty and Infrastructure', 'Mumbai', 2007], ['Kolte-Patil Developers', 'Pune', 1991]],
  },
  sgp: {
    compounds: [
      ['Tengah', 'Housing & Development Board', 'Singapore', 2018, 16000],
      ['Bidadari', 'Housing & Development Board', 'Singapore', 2015, 19000],
      ['Punggol Digital District', 'JTC Corporation', 'Singapore', 2018, 17000],
      ['Jurong Lake District', 'Urban Redevelopment Authority', 'Singapore', 2014, 18000],
      ['Greater Southern Waterfront', 'Urban Redevelopment Authority', 'Singapore', 2019, 26000],
      ['one-north', 'JTC Corporation', 'Singapore', 2001, 22000],
    ],
    districts: [
      ['Punggol', 'Singapore', 1998, 15000, 'standard'],
      ['Sengkang', 'Singapore', 1997, 14500, 'standard'],
      ['Yishun', 'Singapore', 1984, 14000, 'modest'],
      ['Jurong West', 'Singapore', 1982, 13500, 'modest'],
      ['Tampines', 'Singapore', 1978, 15000, 'standard'],
      ['Bukit Batok', 'Singapore', 1985, 13800, 'modest'],
    ],
    developers: [['Housing & Development Board', 'Singapore', 1960], ['JTC Corporation', 'Singapore', 1968],
      ['Bukit Sembawang Estates', 'Singapore'], ['Allgreen Properties', 'Singapore']],
  },
  bra: {
    compounds: [
      ['Fazenda Boa Vista', 'JHSF', 'Porto Feliz', 2011, 20000],
      ['Cidade Matarazzo', 'Groupe Allard', 'São Paulo', 2021, 24000],
      ['Tamboré', 'Tamboré Urbanismo', 'Barueri', 1985, 15000],
      ['Quinta da Baroneza', 'Quinta da Baroneza', 'Bragança Paulista', 1999, 18000],
      ['Parque Global', 'Benx Incorporadora', 'São Paulo', 2020, 21000],
      ['Parque Una', 'Idealiza Cidades', 'Pelotas', 2012, 8000],
    ],
    districts: [
      ['Vila Nova Conceição', 'São Paulo', 1960, 20000, 'upscale'],
      ['Higienópolis', 'São Paulo', 1960, 16000, 'upscale'],
      ['Lagoa', 'Rio de Janeiro', 1960, 19000, 'upscale'],
      ['Recreio dos Bandeirantes', 'Rio de Janeiro', 1980, 11000, 'standard'],
      ['Cabral', 'Curitiba', 1960, 10000, 'standard'],
      ['Belvedere', 'Belo Horizonte', 1990, 11000, 'upscale'],
    ],
    developers: [['Benx Incorporadora', 'São Paulo'], ['Idealiza Cidades', 'Pelotas'],
      ['Moura Dubeux', 'Fortaleza', 1983], ['Plano&Plano', 'São Paulo', 1997]],
  },
  aus: {
    compounds: [
      ['Darling Square', 'Lendlease', 'Sydney', 2015, 20000],
      ['Victoria Harbour', 'Lendlease', 'Melbourne', 2005, 15000],
      ['Yarrabilba', 'Lendlease', 'Logan', 2011, 7000],
      ['Aura', 'Stockland', 'Sunshine Coast', 2015, 8000],
      ['Alkimos Beach', 'Lendlease', 'Perth', 2013, 7000],
      ['Lightsview', 'Peet', 'Adelaide', 2011, 7500],
    ],
    districts: [
      ['St Kilda', 'Melbourne', 1960, 14000, 'standard'],
      ['Manly', 'Sydney', 1960, 18000, 'upscale'],
      ['Paddington', 'Sydney', 1960, 19000, 'upscale'],
      ['Cottesloe', 'Perth', 1960, 15000, 'upscale'],
      ['Northbridge', 'Perth', 1960, 9500, 'standard'],
      ['Glenelg', 'Adelaide', 1960, 9000, 'standard'],
    ],
    developers: [['Satterley', 'Perth', 1980], ['AVID Property Group', 'Sydney', 2016],
      ['Dennis Family Corporation', 'Melbourne', 1960], ['Metricon', 'Melbourne', 1976]],
  },
  nld: {
    compounds: [
      ['Sluisbuurt', 'Gemeente Amsterdam', 'Amsterdam', 2022, 9000],
      ['Haven-Stad', 'Gemeente Amsterdam', 'Amsterdam', 2020, 8500],
      ['Rotterdam Central District', 'Gemeente Rotterdam', 'Rotterdam', 2014, 7000],
      ['Cartesius', 'Gemeente Utrecht', 'Utrecht', 2021, 7500],
      ['Strijp-S', 'Gemeente Eindhoven', 'Eindhoven', 2006, 6000],
      ['Spoorzone Delft', 'Gemeente Delft', 'Delft', 2015, 6500],
    ],
    districts: [
      ['Oud-Zuid', 'Amsterdam', 1960, 11000, 'upscale'],
      ['De Baarsjes', 'Amsterdam', 1960, 8000, 'standard'],
      ['Bergpolder', 'Rotterdam', 1960, 5500, 'standard'],
      ['Lunetten', 'Utrecht', 1977, 6000, 'standard'],
      ['Meerhoven', 'Eindhoven', 1997, 5500, 'standard'],
      ['Scheveningen', 'The Hague', 1960, 7500, 'standard'],
    ],
    developers: [['MRP', 'Amsterdam'], ['Blauwhoed', 'Rotterdam'],
      ['Amvest', 'Amsterdam'], ['ERA Contour', 'Zoetermeer']],
  },
  jpn: {
    compounds: [
      ['Shibuya Scramble Square', 'Tokyu Land', 'Tokyo', 2019, 2200000],
      ['Tokyo Midtown', 'Mitsui Fudosan', 'Tokyo', 2007, 2100000],
      ['Osaka Station City', 'West Japan Railway Company', 'Osaka', 2011, 1500000],
      ['Yokohama Landmark Tower', 'Mitsubishi Estate', 'Yokohama', 1993, 1400000],
      ['Kyoto Station Building', 'West Japan Railway Company', 'Kyoto', 1997, 1100000],
      ['Fukuoka Daimyo Garden City', 'Sekisui House', 'Fukuoka', 2023, 1000000],
    ],
    districts: [
      ['Jiyugaoka', 'Tokyo', 1960, 1100000, 'upscale'],
      ['Ikebukuro', 'Tokyo', 1960, 850000, 'standard'],
      ['Shinsaibashi', 'Osaka', 1960, 900000, 'upscale'],
      ['Kawaramachi', 'Kyoto', 1960, 800000, 'standard'],
      ['Tenjin', 'Fukuoka', 1960, 700000, 'standard'],
      ['Sannomiya', 'Kobe', 1960, 650000, 'standard'],
    ],
    developers: [['West Japan Railway Company', 'Osaka', 1987], ['Tokyu Corporation', 'Tokyo', 1922],
      ['Hankyu Hanshin Properties', 'Osaka'], ['Asahi Kasei Homes', 'Tokyo']],
  },
  swe: {
    compounds: [
      ['Barkarbystaden', 'Järfälla kommun', 'Järfälla', 2014, 65000],
      ['Vega', 'Haninge kommun', 'Haninge', 2018, 55000],
      ['Masthuggskajen', 'Älvstranden Utveckling', 'Gothenburg', 2019, 85000],
      ['Varvsstaden', 'Peab', 'Malmö', 2012, 70000],
      ['Rosendal', 'Uppsala kommun', 'Uppsala', 2016, 60000],
      ['Tomtebo strand', 'Umeå kommun', 'Umeå', 2020, 45000],
    ],
    districts: [
      ['Hammarbyhöjden', 'Stockholm', 1960, 70000, 'standard'],
      ['Linné', 'Gothenburg', 1960, 80000, 'standard'],
      ['Davidshall', 'Malmö', 1960, 60000, 'standard'],
      ['Flogsta', 'Uppsala', 1970, 45000, 'modest'],
      ['Mariehem', 'Umeå', 1960, 40000, 'modest'],
      ['Hägersten', 'Stockholm', 1960, 65000, 'standard'],
    ],
    developers: [['Älvstranden Utveckling', 'Gothenburg'], ['Stena Fastigheter', 'Gothenburg'],
      ['Einar Mattsson', 'Stockholm', 1935], ['Ikano Bostad', 'Stockholm']],
  },
};

for (const [country, pack] of Object.entries(PACK_W19)) {
  for (const [name, developer, city, launchYear, ppm] of pack.compounds) {
    EXTRA_COMPOUNDS_W19.push({
      id: `${country}_w19_${slug(name)}`, rawId: `w19_${slug(name)}`, name, developer, city,
      ppm2026: ppm, ppmRange2026: range(ppm), rentalYieldPct: YIELD[country],
      compoundFeePerM2: Math.round(ppm * 0.0004 * 10) / 10, launchYear,
      delivery: 'ready', Coastal: false, amenities: ['security', 'parks', 'clubhouse'],
      tag: `${city} homes by ${developer}. Price modelled.`, program: 'ready',
      modelled: true, priceBasis: 'modelled', country,
    });
  }
  for (const [name, city, launchYear, ppm, tier] of pack.districts) {
    EXTRA_DISTRICTS_W19.push({
      id: `nbh_${country}_w19_${slug(name)}`, name, city, ppm2026: ppm, ppmRange2026: range(ppm),
      rentPpm2026: districtRentPpm(country, ppm), tier, launchYear,
      modelled: true, priceBasis: 'modelled', country,
    });
    const home = TIER_HOME[tier];
    const price2026 = Math.round(ppm * home.areaM2);
    const monthlyRent2026 = Math.round(price2026 * YIELD[country] / 12);
    EXTRA_HOUSING_W19.push({
      id: `w19_hous_${country}_${slug(name)}`, name: `${name} apartment`, country, city,
      kind: 'apartment', areaM2: home.areaM2, rooms: home.rooms, tier, price2026,
      monthlyRent2026, monthlyService2026: Math.round(monthlyRent2026 * 0.05),
      offPlanAvailable: false, downPaymentPct: 0.2, installmentYears: 20, launchYear,
      prestige: home.prestige, happinessBoost: home.happinessBoost,
      modelled: true, priceBasis: 'modelled',
    });
  }
  for (const [name, city, founded] of pack.developers) {
    const row = {
      id: `${country}-w19-${slug(name)}`, name, country, city, reputation: 4, listed: false,
      projects: EXTRA_COMPOUNDS_W19.filter(c => c.country === country && c.developer === name).map(c => c.rawId),
      modelled: true,
      ...(founded ? { founded } : { eraFrom: 1990 }),
    };
    EXTRA_DEVELOPERS_W19.push(row);
  }
}
