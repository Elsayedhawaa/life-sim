/* Vacation catalogue, split out of megaCareerEduMedical.js (weak4 slice C).
   Pure literal data, imports nothing: the 114 destinations, the 5 airfare
   classes, the 10 hotel tiers and the per-country vacation activities.
   megaCareerEduMedical.js re-exports all four names by identity, so every
   importer and every save shape is unchanged. The block below is
   byte-identical to its former home. */
export const ALL_VACATIONS = [{"id": "north_coast", "name": "North Coast (Sahel)", "country": "egy", "region": "mena", "baseFlightUSD": 120, "tier": "premium", "days_typical": 7, "best": ["summer"], "safety": 8, "language": "ar", "tag": "Egypt's Riviera. Elite summer spot."}, {"id": "sharm", "name": "Sharm El Sheikh", "country": "egy", "region": "mena", "baseFlightUSD": 180, "tier": "mid", "days_typical": 5, "best": ["winter", "spring"], "safety": 8, "language": "ar", "tag": "Red Sea diving paradise."}, {"id": "dahab", "name": "Dahab", "country": "egy", "region": "mena", "baseFlightUSD": 160, "tier": "budget", "days_typical": 5, "best": ["spring", "autumn"], "safety": 8, "language": "ar", "tag": "Backpacker bliss on the Red Sea."}, {"id": "gouna", "name": "El Gouna", "country": "egy", "region": "mena", "baseFlightUSD": 200, "tier": "luxury", "days_typical": 6, "best": ["spring", "autumn"], "safety": 9, "language": "ar", "tag": "European-style resort town."}, {"id": "hurghada", "name": "Hurghada", "country": "egy", "region": "mena", "baseFlightUSD": 170, "tier": "mid", "days_typical": 5, "best": ["winter", "spring"], "safety": 8, "language": "ar", "tag": "Beaches, diving, nightlife."}, {"id": "alexandria", "name": "Alexandria Weekend", "country": "egy", "region": "mena", "baseFlightUSD": 60, "tier": "budget", "days_typical": 3, "best": ["spring", "autumn"], "safety": 7, "language": "ar", "tag": "Mediterranean charm, Bibliotheca, seafood."}, {"id": "luxor_aswan", "name": "Luxor & Aswan Cruise", "country": "egy", "region": "mena", "baseFlightUSD": 200, "tier": "premium", "days_typical": 5, "best": ["winter"], "safety": 8, "language": "ar", "tag": "Ancient temples, Nile cruise."}, {"id": "home", "name": "Visit Family (Home)", "country": "egy", "region": "mena", "baseFlightUSD": 180, "tier": "budget", "days_typical": 10, "best": ["any"], "safety": 7, "language": "ar", "tag": "Stay with family, visit old friends, home cooking."}, {"id": "siwa", "name": "Siwa Oasis", "country": "egy", "region": "mena", "baseFlightUSD": 100, "tier": "mid", "days_typical": 4, "best": ["winter", "spring"], "safety": 9, "language": "ar", "tag": "Salt lakes, desert springs, ecolodges."}, {"id": "marsa_alam", "name": "Marsa Alam", "country": "egy", "region": "mena", "baseFlightUSD": 220, "tier": "premium", "days_typical": 6, "best": ["winter", "spring"], "safety": 8, "language": "ar", "tag": "Pristine reefs, dugongs, quiet luxury."}, {"id": "turkey", "name": "Istanbul & Cappadocia", "country": "tur", "region": "mena", "baseFlightUSD": 350, "tier": "mid", "days_typical": 7, "best": ["spring", "autumn"], "safety": 8, "language": "tr", "tag": "Bosphorus, bazaars, hot-air balloons."}, {"id": "antalya", "name": "Antalya Coast", "country": "tur", "region": "mena", "baseFlightUSD": 380, "tier": "mid", "days_typical": 7, "best": ["summer"], "safety": 8, "language": "tr", "tag": "Turkish Riviera, resorts, ruins."}, {"id": "dubai", "name": "Dubai", "country": "uae", "region": "mena", "baseFlightUSD": 300, "tier": "luxury", "days_typical": 4, "best": ["winter"], "safety": 10, "language": "ar", "tag": "Ultra-modern, shopping, skyline."}, {"id": "abudhabi", "name": "Abu Dhabi", "country": "uae", "region": "mena", "baseFlightUSD": 320, "tier": "premium", "days_typical": 3, "best": ["winter"], "safety": 10, "language": "ar", "tag": "Culture, F1, Louvre."}, {"id": "riyadh", "name": "Riyadh", "country": "sau", "region": "mena", "baseFlightUSD": 350, "tier": "premium", "days_typical": 4, "best": ["winter"], "safety": 9, "language": "ar", "tag": "Diriyah, Boulevard, heritage."}, {"id": "jeddah", "name": "Jeddah", "country": "sau", "region": "mena", "baseFlightUSD": 340, "tier": "premium", "days_typical": 3, "best": ["winter"], "safety": 8, "language": "ar", "tag": "Red Sea coast, Al Balad old town."}, {"id": "alula", "name": "AlUla", "country": "sau", "region": "mena", "baseFlightUSD": 450, "tier": "luxury", "days_typical": 4, "best": ["winter"], "safety": 9, "language": "ar", "tag": "Ancient desert tombs, luxury retreats."}, {"id": "beirut", "name": "Beirut", "country": "lbn", "region": "mena", "baseFlightUSD": 280, "tier": "mid", "days_typical": 5, "best": ["spring", "summer"], "safety": 5, "language": "ar", "tag": "Food, nightlife, mountains."}, {"id": "doha", "name": "Doha", "country": "qat", "region": "mena", "baseFlightUSD": 300, "tier": "premium", "days_typical": 3, "best": ["winter"], "safety": 10, "language": "ar", "tag": "Museums, Souq Waqif, modern art."}, {"id": "muscat", "name": "Muscat & Salalah", "country": "omn", "region": "mena", "baseFlightUSD": 380, "tier": "premium", "days_typical": 6, "best": ["winter"], "safety": 10, "language": "ar", "tag": "Mountains, wadis, frankincense."}, {"id": "marrakech", "name": "Marrakech", "country": "mar", "region": "mena", "baseFlightUSD": 500, "tier": "mid", "days_typical": 6, "best": ["spring", "autumn"], "safety": 7, "language": "ar", "tag": "Medina, souks, riads, Atlas mountains."}, {"id": "italy", "name": "Italy (Rome & Florence)", "country": "ita", "region": "europe", "baseFlightUSD": 700, "tier": "premium", "days_typical": 10, "best": ["spring", "autumn"], "safety": 9, "language": "it", "tag": "History, art, food. Eternal."}, {"id": "amalfi", "name": "Amalfi Coast & Capri", "country": "ita", "region": "europe", "baseFlightUSD": 850, "tier": "luxury", "days_typical": 7, "best": ["summer"], "safety": 9, "language": "it", "tag": "Clifftop views, limoncello, yachts."}, {"id": "france", "name": "France (Paris)", "country": "fra", "region": "europe", "baseFlightUSD": 750, "tier": "premium", "days_typical": 7, "best": ["spring", "autumn"], "safety": 8, "language": "fr", "tag": "Romance, cuisine, fashion."}, {"id": "riviera", "name": "French Riviera (Nice, Cannes)", "country": "fra", "region": "europe", "baseFlightUSD": 800, "tier": "luxury", "days_typical": 8, "best": ["summer"], "safety": 8, "language": "fr", "tag": "Glamour, beaches, casinos."}, {"id": "spain", "name": "Spain (Barcelona & Madrid)", "country": "esp", "region": "europe", "baseFlightUSD": 720, "tier": "premium", "days_typical": 8, "best": ["spring", "autumn"], "safety": 9, "language": "es", "tag": "Tapas, Gaud\u00ed, flamenco."}, {"id": "ibiza", "name": "Ibiza", "country": "esp", "region": "europe", "baseFlightUSD": 800, "tier": "luxury", "days_typical": 5, "best": ["summer"], "safety": 8, "language": "es", "tag": "World-class clubs, sunsets, beaches."}, {"id": "greece", "name": "Greece (Athens & Islands)", "country": "grc", "region": "europe", "baseFlightUSD": 680, "tier": "premium", "days_typical": 8, "best": ["summer"], "safety": 9, "language": "el", "tag": "Santorini, Mykonos, ancient ruins."}, {"id": "gbr", "name": "United Kingdom (London)", "country": "gbr", "region": "europe", "baseFlightUSD": 800, "tier": "premium", "days_typical": 7, "best": ["summer"], "safety": 9, "language": "en", "tag": "Royal, pubs, West End, museums."}, {"id": "scotland", "name": "Scottish Highlands", "country": "gbr", "region": "europe", "baseFlightUSD": 850, "tier": "mid", "days_typical": 7, "best": ["summer"], "safety": 10, "language": "en", "tag": "Castles, lochs, whisky."}, {"id": "germany", "name": "Germany (Berlin & Munich)", "country": "deu", "region": "europe", "baseFlightUSD": 780, "tier": "premium", "days_typical": 7, "best": ["summer"], "safety": 9, "language": "de", "tag": "Beer, history, castles, festivals."}, {"id": "switzerland", "name": "Switzerland (Alps)", "country": "che", "region": "europe", "baseFlightUSD": 900, "tier": "luxury", "days_typical": 6, "best": ["summer", "winter"], "safety": 10, "language": "de", "tag": "Alpine luxury, skiing, chocolate."}, {"id": "amsterdam", "name": "Amsterdam", "country": "nld", "region": "europe", "baseFlightUSD": 800, "tier": "premium", "days_typical": 5, "best": ["spring", "summer"], "safety": 9, "language": "nl", "tag": "Canals, bicycles, Van Gogh."}, {"id": "lisbon", "name": "Lisbon & Porto", "country": "prt", "region": "europe", "baseFlightUSD": 750, "tier": "mid", "days_typical": 7, "best": ["spring", "autumn"], "safety": 9, "language": "pt", "tag": "Past\u00e9is, tiles, hills, wine."}, {"id": "vienna", "name": "Vienna & Salzburg", "country": "aut", "region": "europe", "baseFlightUSD": 800, "tier": "premium", "days_typical": 6, "best": ["winter", "spring"], "safety": 10, "language": "de", "tag": "Classical music, palaces, cafes."}, {"id": "prague", "name": "Prague", "country": "cze", "region": "europe", "baseFlightUSD": 700, "tier": "mid", "days_typical": 4, "best": ["spring", "autumn"], "safety": 9, "language": "cs", "tag": "Fairy-tale architecture, cheap beer."}, {"id": "iceland", "name": "Iceland", "country": "isl", "region": "europe", "baseFlightUSD": 1100, "tier": "premium", "days_typical": 8, "best": ["summer", "winter"], "safety": 10, "language": "is", "tag": "Northern lights, geysers, waterfalls."}, {"id": "japan", "name": "Japan (Tokyo & Kyoto)", "country": "jpn", "region": "asia", "baseFlightUSD": 1100, "tier": "premium", "days_typical": 10, "best": ["spring", "autumn"], "safety": 10, "language": "ja", "tag": "Cherry blossoms, sushi, bullet trains."}, {"id": "hokkaido", "name": "Hokkaido", "country": "jpn", "region": "asia", "baseFlightUSD": 1200, "tier": "premium", "days_typical": 7, "best": ["winter"], "safety": 10, "language": "ja", "tag": "World-class powder snow, hot springs."}, {"id": "korea", "name": "South Korea (Seoul)", "country": "kor", "region": "asia", "baseFlightUSD": 1050, "tier": "premium", "days_typical": 7, "best": ["spring", "autumn"], "safety": 10, "language": "ko", "tag": "K-pop, BBQ, palaces, skincare."}, {"id": "thailand", "name": "Thailand (Bangkok & Phuket)", "country": "tha", "region": "asia", "baseFlightUSD": 950, "tier": "mid", "days_typical": 8, "best": ["winter"], "safety": 8, "language": "th", "tag": "Temples, beaches, street food."}, {"id": "chiangmai", "name": "Chiang Mai", "country": "tha", "region": "asia", "baseFlightUSD": 1000, "tier": "budget", "days_typical": 6, "best": ["winter"], "safety": 8, "language": "th", "tag": "Digital nomads, temples, elephants."}, {"id": "maldives", "name": "Maldives (Overwater Villas)", "country": "mdv", "region": "asia", "baseFlightUSD": 1050, "tier": "luxury", "days_typical": 5, "best": ["winter"], "safety": 10, "language": "dv", "tag": "Honeymoon paradise."}, {"id": "bali", "name": "Bali, Indonesia", "country": "idn", "region": "asia", "baseFlightUSD": 1000, "tier": "mid", "days_typical": 8, "best": ["spring", "autumn"], "safety": 8, "language": "id", "tag": "Rice terraces, yoga, surf."}, {"id": "singapore", "name": "Singapore", "country": "sgp", "region": "asia", "baseFlightUSD": 1080, "tier": "premium", "days_typical": 4, "best": ["winter", "spring"], "safety": 10, "language": "en", "tag": "Futuristic, hawker food, clean."}, {"id": "india", "name": "India (Delhi & Agra)", "country": "ind", "region": "asia", "baseFlightUSD": 780, "tier": "budget", "days_typical": 7, "best": ["winter"], "safety": 6, "language": "hi", "tag": "Taj Mahal, colours, spices."}, {"id": "goa", "name": "Goa", "country": "ind", "region": "asia", "baseFlightUSD": 850, "tier": "budget", "days_typical": 6, "best": ["winter"], "safety": 6, "language": "hi", "tag": "Beaches, parties, Portuguese heritage."}, {"id": "vietnam", "name": "Vietnam (Hanoi & Halong)", "country": "vnm", "region": "asia", "baseFlightUSD": 950, "tier": "budget", "days_typical": 10, "best": ["spring", "autumn"], "safety": 8, "language": "vi", "tag": "Pho, karst bays, motorbikes."}, {"id": "philippines", "name": "Philippines (Palawan)", "country": "phl", "region": "asia", "baseFlightUSD": 1100, "tier": "mid", "days_typical": 10, "best": ["winter", "spring"], "safety": 7, "language": "en", "tag": "Pristine beaches, island hopping."}, {"id": "usa_nyc", "name": "New York City", "country": "usa", "region": "north_america", "baseFlightUSD": 1300, "tier": "premium", "days_typical": 5, "best": ["spring", "autumn"], "safety": 8, "language": "en", "tag": "Broadway, Central Park, SoHo."}, {"id": "usa_la", "name": "Los Angeles & San Diego", "country": "usa", "region": "north_america", "baseFlightUSD": 1250, "tier": "premium", "days_typical": 6, "best": ["summer"], "safety": 8, "language": "en", "tag": "Beaches, Hollywood, Disneyland."}, {"id": "usa_vegas", "name": "Las Vegas & Grand Canyon", "country": "usa", "region": "north_america", "baseFlightUSD": 1200, "tier": "premium", "days_typical": 4, "best": ["spring", "autumn"], "safety": 8, "language": "en", "tag": "Strip, shows, desert."}, {"id": "usa_miami", "name": "Miami", "country": "usa", "region": "north_america", "baseFlightUSD": 1100, "tier": "premium", "days_typical": 5, "best": ["winter", "spring"], "safety": 7, "language": "en", "tag": "South Beach, Art Deco, nightlife."}, {"id": "usa_hawaii", "name": "Hawaii (Maui & Oahu)", "country": "usa", "region": "north_america", "baseFlightUSD": 1600, "tier": "luxury", "days_typical": 8, "best": ["summer", "winter"], "safety": 9, "language": "en", "tag": "Volcanoes, surf, luaus."}, {"id": "canada", "name": "Canada (Toronto & Vancouver)", "country": "can", "region": "north_america", "baseFlightUSD": 1250, "tier": "premium", "days_typical": 7, "best": ["summer"], "safety": 10, "language": "en", "tag": "Nature, cities, maple."}, {"id": "mexico", "name": "Mexico (Cancun & Tulum)", "country": "mex", "region": "north_america", "baseFlightUSD": 1100, "tier": "mid", "days_typical": 7, "best": ["winter", "spring"], "safety": 6, "language": "es", "tag": "Cenotes, ruins, all-inclusives."}, {"id": "brazil", "name": "Brazil (Rio de Janeiro)", "country": "bra", "region": "south_america", "baseFlightUSD": 1400, "tier": "mid", "days_typical": 7, "best": ["winter"], "safety": 5, "language": "pt", "tag": "Carnival, Copacabana, Christ the Redeemer."}, {"id": "peru", "name": "Peru (Machu Picchu)", "country": "per", "region": "south_america", "baseFlightUSD": 1500, "tier": "mid", "days_typical": 8, "best": ["summer"], "safety": 6, "language": "es", "tag": "Inca trail, Andes, ceviche."}, {"id": "australia", "name": "Australia (Sydney)", "country": "aus", "region": "oceania", "baseFlightUSD": 1700, "tier": "premium", "days_typical": 8, "best": ["winter"], "safety": 10, "language": "en", "tag": "Opera House, beaches, wildlife."}, {"id": "new_zealand", "name": "New Zealand", "country": "nzl", "region": "oceania", "baseFlightUSD": 1800, "tier": "premium", "days_typical": 12, "best": ["winter"], "safety": 10, "language": "en", "tag": "Fjords, Lord of the Rings, extreme sports."}, {"id": "fiji", "name": "Fiji", "country": "fji", "region": "oceania", "baseFlightUSD": 1900, "tier": "luxury", "days_typical": 7, "best": ["summer"], "safety": 9, "language": "en", "tag": "South Pacific tropical paradise."}, {"id": "south_africa", "name": "South Africa (Cape Town)", "country": "zaf", "region": "africa", "baseFlightUSD": 1150, "tier": "mid", "days_typical": 7, "best": ["winter"], "safety": 6, "language": "en", "tag": "Table Mountain, safari, wine."}, {"id": "kenya", "name": "Kenya Safari", "country": "ken", "region": "africa", "baseFlightUSD": 900, "tier": "premium", "days_typical": 6, "best": ["summer"], "safety": 6, "language": "sw", "tag": "Maasai Mara, migration, wildlife."}, {"id": "tanzania", "name": "Tanzania (Serengeti & Zanzibar)", "country": "tza", "region": "africa", "baseFlightUSD": 950, "tier": "premium", "days_typical": 8, "best": ["summer"], "safety": 6, "language": "sw", "tag": "Safari and spice island beaches."}, {"id": "mauritius", "name": "Mauritius", "country": "mus", "region": "africa", "baseFlightUSD": 1000, "tier": "luxury", "days_typical": 7, "best": ["spring", "autumn"], "safety": 9, "language": "en", "tag": "Indian Ocean resorts, waterfalls."}, {"id": "maldives_honeymoon", "name": "Maldives Honeymoon Package", "country": "mdv", "region": "asia", "baseFlightUSD": 1050, "tier": "luxury", "days_typical": 7, "best": ["winter"], "safety": 10, "language": "dv", "tag": ""}, {"id": "umrah_makkah", "name": "Umrah, Makkah & Madinah (Nusuk)", "country": "sau", "region": "mena", "baseFlightUSD": 420, "packageUsd": 1250, "tier": "spiritual", "days_typical": 8, "safety": 10, "pilgrimage": "umrah", "tag": "Sacred minor pilgrimage to Al-Masjid Al-Haram & Al-Masjid An-Nabawi via Nusuk."}, {"id": "hajj_nusuk_std", "name": "Official Nusuk Hajj Package, Makkah, Mina & Arafat", "country": "sau", "region": "mena", "baseFlightUSD": 750, "packageUsd": 8900, "domesticSar": 9500, "tier": "spiritual", "days_typical": 14, "safety": 10, "pilgrimage": "hajj", "tag": "Once-in-a-lifetime Fifth Pillar pilgrimage (domestic SAR rate if residing in Saudi Arabia!)."}, {"id": "alula_hegira", "name": "AlUla & Hegra Desert Resort", "country": "sau", "region": "mena", "baseFlightUSD": 290, "tier": "luxury", "days_typical": 4, "safety": 10, "tag": "Sandstone Nabataean tombs & mirrored desert canyon resorts."}, {"id": "abha_asir", "name": "Abha & Soudah Misty Mountains", "country": "sau", "region": "mena", "baseFlightUSD": 220, "tier": "mid", "days_typical": 5, "safety": 9, "tag": "Cool summer highland clouds above the Red Sea escarpment."}, {"id": "red_sea_ummahat", "name": "Red Sea St. Regis / Nujuma Overwater Villas", "country": "sau", "region": "mena", "baseFlightUSD": 380, "tier": "ultra", "days_typical": 5, "safety": 10, "tag": "Ultra-luxury coral archipelago on Saudi Arabia's Red Sea."}, {"id": "siwa_oasis", "name": "Siwa Oasis Salt Lakes & Eco-Lodge", "country": "egy", "region": "mena", "baseFlightUSD": 95, "tier": "budget", "days_typical": 5, "safety": 8, "tag": "Candlelit mud-brick lodges, turquoise salt pools & desert stars."}, {"id": "ras_el_hekma_summer", "name": "Ras El Hekma Turquoise Bay", "country": "egy", "region": "mena", "baseFlightUSD": 110, "tier": "luxury", "days_typical": 7, "safety": 9, "tag": "Crystal-white North Coast Mediterranean waters."}, {"id": "el_gouna_kitesurf", "name": "El Gouna Lagoons & Kitesurfing", "country": "egy", "region": "mena", "baseFlightUSD": 140, "tier": "premium", "days_typical": 6, "safety": 9, "tag": "Red Sea lagoon marinas and year-round sun."}, {"id": "hatta_mountains", "name": "Hatta Dam Mountain Kayaking & Glamping", "country": "uae", "region": "mena", "baseFlightUSD": 160, "tier": "mid", "days_typical": 3, "safety": 10, "tag": "Hajar Mountain emerald wadis outside Dubai."}, {"id": "salalah_khareef", "name": "Salalah Khareef Monsoon Waterfalls", "country": "omn", "region": "mena", "baseFlightUSD": 260, "tier": "mid", "days_typical": 5, "safety": 10, "tag": "Lush green summer monsoon cliffs in Dhofar."}, {"id": "kyoto_ryokan", "name": "Kyoto Bamboo Grove & Onsen Ryokan", "country": "jpn", "region": "asia", "baseFlightUSD": 1150, "tier": "premium", "days_typical": 8, "safety": 10, "tag": "Ancient wooden temples, matcha ceremonies & hot springs."}, {"id": "amalfi_positano", "name": "Amalfi Coast & Capri Cliffside", "country": "ita", "region": "europe", "baseFlightUSD": 680, "tier": "luxury", "days_typical": 6, "safety": 9, "tag": "Lemon groves and dramatic Mediterranean coastal roads."}, {"id": "scottish_highlands", "name": "Isle of Skye & Scottish Highlands", "country": "gbr", "region": "europe", "baseFlightUSD": 480, "tier": "mid", "days_typical": 6, "safety": 9, "tag": "Dramatic glens, lochs, and stone castles."}, {"id": "banff_rockies", "name": "Banff & Lake Louise Rockies", "country": "can", "region": "americas", "baseFlightUSD": 780, "tier": "premium", "days_typical": 7, "safety": 10, "tag": "Glacial turquoise lakes beneath snow-capped Canadian peaks."}, {"id": "zermatt_alps", "name": "Swiss Alps Matterhorn Train Retreat", "country": "che", "region": "europe", "baseFlightUSD": 640, "tier": "luxury", "days_typical": 6, "safety": 10, "tag": "Car-free alpine village beneath the Matterhorn."}, {"id": "zanzibar_spice", "name": "Zanzibar Stone Town & Coral Reefs", "country": "tza", "region": "africa", "baseFlightUSD": 540, "tier": "mid", "days_typical": 6, "safety": 8, "tag": "Indian Ocean dhow sails and spice plantations."}, {"id": "vac_exp_0", "name": "Fayoum Tunis Village Pottery Retreat", "country": "egy", "region": "mena", "baseFlightUSD": 60, "tier": "budget", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_1", "name": "Saint Catherine Sinai Sunrise", "country": "egy", "region": "mena", "baseFlightUSD": 110, "tier": "budget", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_2", "name": "Marsa Alam Wadi El Gemal Diving", "country": "egy", "region": "mena", "baseFlightUSD": 160, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_3", "name": "Jeddah Al-Balad Historic Coral Houses", "country": "sau", "region": "mena", "baseFlightUSD": 240, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_4", "name": "Taif Rose Harvest Highlands", "country": "sau", "region": "mena", "baseFlightUSD": 230, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_5", "name": "Sir Bani Yas Wildlife Island", "country": "uae", "region": "mena", "baseFlightUSD": 320, "tier": "luxury", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_6", "name": "Fujairah Snoopy Island Snorkeling", "country": "uae", "region": "mena", "baseFlightUSD": 190, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_7", "name": "Cornwall St Ives Coastal Path", "country": "gbr", "region": "europe", "baseFlightUSD": 420, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_8", "name": "Lake District Windermere", "country": "gbr", "region": "europe", "baseFlightUSD": 430, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_9", "name": "Bavarian Neuschwanstein & Garmisch", "country": "deu", "region": "europe", "baseFlightUSD": 520, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_10", "name": "Black Forest Thermal Spas", "country": "deu", "region": "europe", "baseFlightUSD": 510, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_11", "name": "Grand Canyon & Sedona Red Rocks", "country": "usa", "region": "americas", "baseFlightUSD": 890, "tier": "premium", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_12", "name": "Yellowstone Geothermal Geysers", "country": "usa", "region": "americas", "baseFlightUSD": 920, "tier": "premium", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_13", "name": "Quebec City Old Ramparts", "country": "can", "region": "americas", "baseFlightUSD": 740, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_14", "name": "Great Barrier Reef Whitsundays", "country": "aus", "region": "oceania", "baseFlightUSD": 1280, "tier": "luxury", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_15", "name": "Kerala Backwaters Houseboat", "country": "ind", "region": "asia", "baseFlightUSD": 580, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_16", "name": "Udaipur Lake Pichola Palaces", "country": "ind", "region": "asia", "baseFlightUSD": 610, "tier": "premium", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_17", "name": "Iguazu Falls Rainforest", "country": "bra", "region": "americas", "baseFlightUSD": 980, "tier": "premium", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_18", "name": "Granada Alhambra & Andalusia", "country": "esp", "region": "europe", "baseFlightUSD": 590, "tier": "mid", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_exp_19", "name": "Hokkaido Powder Snow & Sapporo", "country": "jpn", "region": "asia", "baseFlightUSD": 1220, "tier": "premium", "days_typical": 5, "safety": 9, "tag": ""}, {"id": "vac_dom_swe_westcoast", "name": "Gothenburg & Bohuslän West Coast", "country": "swe", "region": "europe", "baseFlightUSD": 430, "tier": "mid", "days_typical": 5, "best": ["summer"], "safety": 10, "language": "sv", "tag": "Island-hopping, seafood shacks and smooth granite shores."}, {"id": "vac_dom_swe_lapland", "name": "Abisko & Kiruna Northern Lights", "country": "swe", "region": "europe", "baseFlightUSD": 620, "tier": "premium", "days_typical": 5, "best": ["winter"], "safety": 10, "language": "sv", "tag": "Aurora skies, ice hotel and husky sleds above the Arctic Circle."}, {"id": "vac_dom_swe_gotland", "name": "Gotland & Visby Medieval Island", "country": "swe", "region": "europe", "baseFlightUSD": 450, "tier": "mid", "days_typical": 4, "best": ["summer"], "safety": 10, "language": "sv", "tag": "Walled Hanseatic town, limestone cliffs and summer meadows."}, {"id": "vac_dom_nld_texel", "name": "Texel & the Wadden Islands", "country": "nld", "region": "europe", "baseFlightUSD": 380, "tier": "mid", "days_typical": 4, "best": ["summer"], "safety": 10, "language": "nl", "tag": "Dunes, seals and bike paths across the mudflats."}, {"id": "vac_dom_nld_giethoorn", "name": "Giethoorn & Weerribben Canals", "country": "nld", "region": "europe", "baseFlightUSD": 360, "tier": "mid", "days_typical": 3, "best": ["spring", "summer"], "safety": 10, "language": "nl", "tag": "Thatched farmhouses and whisper boats in the Venice of the North."}, {"id": "vac_dom_sgp_sentosa", "name": "Sentosa Island Staycation", "country": "sgp", "region": "asia", "baseFlightUSD": 420, "tier": "premium", "days_typical": 3, "best": ["any"], "safety": 10, "language": "en", "tag": "Beach clubs, cable cars and resort pools off the city coast."}, {"id": "vac_dom_sgp_ubin", "name": "Pulau Ubin & Changi Rustic Weekend", "country": "sgp", "region": "asia", "baseFlightUSD": 180, "tier": "budget", "days_typical": 2, "best": ["any"], "safety": 10, "language": "en", "tag": "Kampong trails, mangrove kayaks and 1960s Singapore."}, {"id": "vac_dom_che_interlaken", "name": "Interlaken & Jungfraujoch", "country": "che", "region": "europe", "baseFlightUSD": 680, "tier": "luxury", "days_typical": 5, "best": ["summer", "winter"], "safety": 10, "language": "de", "tag": "Turquoise lakes and the Top of Europe railway."}, {"id": "vac_dom_tur_pamukkale", "name": "Pamukkale & Ephesus Aegean", "country": "tur", "region": "mena", "baseFlightUSD": 340, "tier": "mid", "days_typical": 5, "best": ["spring", "autumn"], "safety": 8, "language": "tr", "tag": "White travertine terraces and Roman marble streets."}, {"id": "vac_dom_aus_oceanrd", "name": "Great Ocean Road & Twelve Apostles", "country": "aus", "region": "oceania", "baseFlightUSD": 720, "tier": "mid", "days_typical": 5, "best": ["summer"], "safety": 10, "language": "en", "tag": "Cliff-top drives, koalas and shipwreck-coast lookouts."}, {"id": "vac_dom_bra_floripa", "name": "Florianópolis Beaches & Surf", "country": "bra", "region": "south_america", "baseFlightUSD": 620, "tier": "mid", "days_typical": 6, "best": ["summer"], "safety": 7, "language": "pt", "tag": "Dunes, surf and shrimp pastéis on the magic island."}, {"id": "vac_dom_fra_loire", "name": "Loire Valley Châteaux", "country": "fra", "region": "europe", "baseFlightUSD": 520, "tier": "mid", "days_typical": 4, "best": ["spring", "autumn"], "safety": 9, "language": "fr", "tag": "Renaissance castles, river cycling and vineyard towns."}];
export const VAC_AIRFARE_CLASSES = [
  {
    "id": "economy",
    "label": "Economy",
    "mult": 1,
    "comfort": 0,
    "happiness": 0,
    "sos": 0
  },
  {
    "id": "premium",
    "label": "Premium Economy",
    "mult": 1.7,
    "comfort": 2,
    "happiness": 2,
    "sos": 1
  },
  {
    "id": "business",
    "label": "Business Class",
    "mult": 3.5,
    "comfort": 5,
    "happiness": 5,
    "sos": 3
  },
  {
    "id": "first",
    "label": "First Class",
    "mult": 6,
    "comfort": 8,
    "happiness": 10,
    "sos": 5
  },
  {
    "id": "private",
    "label": "Private Jet Charter",
    "mult": 25,
    "comfort": 10,
    "happiness": 15,
    "sos": 10
  }
];
export const VAC_HOTEL_TIERS = [
  {
    "id": "hostel",
    "label": "Hostel / Dorm",
    "mult": 0.2,
    "comfort": 1,
    "happiness": 0,
    "sos": 0,
    "perNightUSD": 25,
    "risks": [
      "noise",
      "shared_bath",
      "theft"
    ]
  },
  {
    "id": "budget",
    "label": "Budget Guesthouse",
    "mult": 0.35,
    "comfort": 2,
    "happiness": 1,
    "sos": 0,
    "perNightUSD": 45,
    "risks": [
      "bad_bed"
    ]
  },
  {
    "id": "airbnb",
    "label": "Airbnb / Apartment",
    "mult": 0.55,
    "comfort": 4,
    "happiness": 3,
    "sos": 1,
    "perNightUSD": 75,
    "risks": [
      "cleaning_fee",
      "weird_host"
    ],
    "from": 2008
  },
  {
    "id": "hotel3",
    "label": "3-Star Hotel",
    "mult": 0.8,
    "comfort": 5,
    "happiness": 3,
    "sos": 1,
    "perNightUSD": 110
  },
  {
    "id": "hotel4",
    "label": "4-Star Hotel",
    "mult": 1.2,
    "comfort": 7,
    "happiness": 5,
    "sos": 2,
    "perNightUSD": 180
  },
  {
    "id": "hotel5",
    "label": "5-Star Luxury Hotel",
    "mult": 2.2,
    "comfort": 9,
    "happiness": 8,
    "sos": 4,
    "perNightUSD": 380
  },
  {
    "id": "resort",
    "label": "Ultra-Luxury Resort / Villa",
    "mult": 3.5,
    "comfort": 10,
    "happiness": 12,
    "sos": 6,
    "perNightUSD": 650
  },
  {
    "id": "overwater",
    "label": "Overwater Bungalow",
    "mult": 5,
    "comfort": 10,
    "happiness": 15,
    "sos": 8,
    "perNightUSD": 1200
  },
  {
    "id": "stay_family",
    "label": "Stay with Family Abroad",
    "mult": 0,
    "comfort": 4,
    "happiness": 4,
    "sos": 1,
    "perNightUSD": 0,
    "requiresFamilyAbroad": true
  },
  {
    "id": "stay_own_home",
    "label": "Stay in your own house",
    "mult": 0,
    "comfort": 6,
    "happiness": 5,
    "sos": 1,
    "perNightUSD": 0,
    "requiresOwnVacantHome": true
  }
];
export const VAC_ACTIVITIES = {
  "egy": [
    {
      "id": "pyramids",
      "label": "Pyramids & Sphinx tour",
      "costUSD": 80,
      "happy": 6,
      "social": 2,
      "hours": 6
    },
    {
      "id": "nile_cruise",
      "label": "Nile dinner cruise",
      "costUSD": 120,
      "happy": 5,
      "social": 3,
      "hours": 3
    },
    {
      "id": "khan",
      "label": "Khan El Khalili bazaar",
      "costUSD": 40,
      "happy": 4,
      "social": 2,
      "hours": 3
    },
    {
      "id": "diving",
      "label": "Scuba diving trip",
      "costUSD": 180,
      "happy": 8,
      "health": 2,
      "hours": 8
    },
    {
      "id": "desert",
      "label": "Desert safari + BBQ",
      "costUSD": 150,
      "happy": 7,
      "social": 3,
      "hours": 6
    },
    {
      "id": "museum",
      "label": "Grand Egyptian Museum",
      "costUSD": 70,
      "happy": 5,
      "smarts": 4,
      "hours": 5
    },
    {
      "id": "kitesurf",
      "label": "Kitesurfing lesson",
      "costUSD": 100,
      "happy": 6,
      "health": 3,
      "hours": 4
    }
  ],
  "home": [
    {
      "id": "family_time",
      "label": "Extended family gathering",
      "costUSD": 0,
      "happy": 8,
      "social": 5,
      "hours": 6
    },
    {
      "id": "old_friends",
      "label": "Meet childhood friends",
      "costUSD": 40,
      "happy": 7,
      "social": 4,
      "hours": 4
    },
    {
      "id": "home_food",
      "label": "Home-cooked feast",
      "costUSD": 20,
      "happy": 6,
      "health": 2,
      "hours": 3
    },
    {
      "id": "cairo_tour",
      "label": "Old Cairo walking tour",
      "costUSD": 50,
      "happy": 5,
      "smarts": 2,
      "hours": 5
    },
    {
      "id": "grandma_time",
      "label": "Time with grandparents",
      "costUSD": 0,
      "happy": 10,
      "social": 2,
      "hours": 8
    }
  ],
  "tur": [
    {
      "id": "hagia",
      "label": "Hagia Sophia & Blue Mosque",
      "costUSD": 80,
      "happy": 5,
      "smarts": 2,
      "hours": 5
    },
    {
      "id": "balloon",
      "label": "Cappadocia hot-air balloon",
      "costUSD": 250,
      "happy": 12,
      "social": 3,
      "hours": 4
    },
    {
      "id": "bosphorus",
      "label": "Bosphorus yacht cruise",
      "costUSD": 120,
      "happy": 6,
      "social": 2,
      "hours": 3
    },
    {
      "id": "bazaar",
      "label": "Grand Bazaar shopping",
      "costUSD": 0,
      "happy": 3,
      "social": 2,
      "hours": 4
    },
    {
      "id": "hammam",
      "label": "Luxury Turkish hammam",
      "costUSD": 150,
      "happy": 7,
      "health": 4,
      "hours": 3
    },
    {
      "id": "ruins",
      "label": "Ephesus ancient ruins",
      "costUSD": 100,
      "happy": 5,
      "smarts": 3,
      "hours": 6
    }
  ],
  "uae": [
    {
      "id": "burj",
      "label": "Burj Khalifa VIP Lounge",
      "costUSD": 150,
      "happy": 8,
      "social": 4,
      "hours": 3
    },
    {
      "id": "desert_uae",
      "label": "Luxury desert dune bashing",
      "costUSD": 200,
      "happy": 9,
      "social": 3,
      "hours": 6
    },
    {
      "id": "mall",
      "label": "Dubai Mall VIP shopper",
      "costUSD": 50,
      "happy": 4,
      "social": 3,
      "hours": 5
    },
    {
      "id": "ferrari",
      "label": "Ferrari World (Abu Dhabi)",
      "costUSD": 110,
      "happy": 7,
      "social": 3,
      "hours": 8
    },
    {
      "id": "ski",
      "label": "Ski Dubai indoor",
      "costUSD": 90,
      "happy": 6,
      "health": 2,
      "hours": 4
    },
    {
      "id": "yacht",
      "label": "Private yacht rental",
      "costUSD": 500,
      "happy": 10,
      "social": 8,
      "hours": 4
    }
  ],
  "sau": [
    {
      "id": "diriyah",
      "label": "At-Turaif & Diriyah Tour",
      "costUSD": 80,
      "happy": 5,
      "smarts": 3,
      "hours": 4
    },
    {
      "id": "edge",
      "label": "Edge of the World trek",
      "costUSD": 120,
      "happy": 8,
      "health": 2,
      "hours": 6
    },
    {
      "id": "boulevard",
      "label": "Boulevard Riyadh City",
      "costUSD": 50,
      "happy": 6,
      "social": 4,
      "hours": 4
    },
    {
      "id": "hegra",
      "label": "Hegra (AlUla) guided tour",
      "costUSD": 150,
      "happy": 9,
      "smarts": 4,
      "hours": 5
    }
  ],
  "ita": [
    {
      "id": "colosseum",
      "label": "Colosseum VIP underground",
      "costUSD": 120,
      "happy": 7,
      "smarts": 4,
      "hours": 4
    },
    {
      "id": "vatican",
      "label": "Vatican early access",
      "costUSD": 150,
      "happy": 8,
      "smarts": 4,
      "hours": 5
    },
    {
      "id": "uffizi",
      "label": "Uffizi Gallery (Florence)",
      "costUSD": 80,
      "happy": 5,
      "smarts": 3,
      "hours": 4
    },
    {
      "id": "gondola",
      "label": "Gondola ride in Venice",
      "costUSD": 120,
      "happy": 8,
      "social": 2,
      "hours": 1
    },
    {
      "id": "wine",
      "label": "Tuscany vineyard tour",
      "costUSD": 200,
      "happy": 7,
      "social": 4,
      "hours": 6
    },
    {
      "id": "pompeii",
      "label": "Pompeii guided day-trip",
      "costUSD": 150,
      "happy": 6,
      "smarts": 3,
      "hours": 8
    },
    {
      "id": "cooking",
      "label": "Pasta making class",
      "costUSD": 100,
      "happy": 7,
      "smarts": 2,
      "hours": 4
    }
  ],
  "fra": [
    {
      "id": "eiffel",
      "label": "Eiffel Tower summit & dine",
      "costUSD": 150,
      "happy": 9,
      "social": 4,
      "hours": 3
    },
    {
      "id": "louvre",
      "label": "Louvre private tour",
      "costUSD": 120,
      "happy": 7,
      "smarts": 4,
      "hours": 4
    },
    {
      "id": "versailles",
      "label": "Versailles Palace",
      "costUSD": 80,
      "happy": 6,
      "smarts": 2,
      "hours": 6
    },
    {
      "id": "riviera",
      "label": "Monaco & Riviera day trip",
      "costUSD": 250,
      "happy": 9,
      "social": 5,
      "hours": 10
    },
    {
      "id": "michelin",
      "label": "3-Star Michelin dinner",
      "costUSD": 450,
      "happy": 12,
      "social": 7,
      "hours": 4
    },
    {
      "id": "wine_bordeaux",
      "label": "Bordeaux wine tasting",
      "costUSD": 180,
      "happy": 7,
      "social": 3,
      "hours": 6
    }
  ],
  "esp": [
    {
      "id": "sagrada",
      "label": "Sagrada Familia skip-line",
      "costUSD": 80,
      "happy": 7,
      "smarts": 3,
      "hours": 3
    },
    {
      "id": "flamenco",
      "label": "Flamenco show + dinner",
      "costUSD": 120,
      "happy": 7,
      "social": 4,
      "hours": 3
    },
    {
      "id": "park_guell",
      "label": "Park G\u00fcell guided tour",
      "costUSD": 90,
      "happy": 5,
      "smarts": 2,
      "hours": 4
    },
    {
      "id": "tapas",
      "label": "Gourmet tapas tour",
      "costUSD": 120,
      "happy": 8,
      "social": 4,
      "hours": 4
    },
    {
      "id": "ibiza_club",
      "label": "VIP Club Table (Ibiza)",
      "costUSD": 500,
      "happy": 10,
      "social": 8,
      "hours": 6
    }
  ],
  "gbr": [
    {
      "id": "tower_london",
      "label": "Tower of London & Jewels",
      "costUSD": 80,
      "happy": 6,
      "smarts": 3,
      "hours": 4
    },
    {
      "id": "west_end",
      "label": "West End premium seats",
      "costUSD": 220,
      "happy": 9,
      "social": 4,
      "hours": 3
    },
    {
      "id": "afternoon_tea",
      "label": "Luxury Afternoon Tea",
      "costUSD": 100,
      "happy": 6,
      "social": 3,
      "hours": 2
    },
    {
      "id": "stonehenge",
      "label": "Stonehenge inner circle",
      "costUSD": 180,
      "happy": 7,
      "smarts": 3,
      "hours": 8
    },
    {
      "id": "highlands",
      "label": "Loch Ness & Glencoe tour",
      "costUSD": 150,
      "happy": 8,
      "smarts": 2,
      "hours": 10
    }
  ],
  "deu": [
    {
      "id": "neuschwanstein",
      "label": "Neuschwanstein Castle",
      "costUSD": 90,
      "happy": 7,
      "smarts": 2,
      "hours": 8
    },
    {
      "id": "beer",
      "label": "Munich beer garden tour",
      "costUSD": 80,
      "happy": 6,
      "social": 5,
      "hours": 4
    },
    {
      "id": "berlin_wall",
      "label": "Berlin Wall & Cold War",
      "costUSD": 50,
      "happy": 5,
      "smarts": 4,
      "hours": 3
    },
    {
      "id": "octoberfest",
      "label": "Oktoberfest VIP Tent",
      "costUSD": 300,
      "happy": 12,
      "social": 8,
      "hours": 8,
      "seasonal": [
        "autumn"
      ]
    }
  ],
  "che": [
    {
      "id": "jungfrau",
      "label": "Jungfraujoch (Top of Europe)",
      "costUSD": 250,
      "happy": 10,
      "health": 2,
      "hours": 10
    },
    {
      "id": "ski_swiss",
      "label": "Private Alps ski lesson",
      "costUSD": 400,
      "happy": 10,
      "health": 5,
      "hours": 6,
      "seasonal": [
        "winter"
      ]
    },
    {
      "id": "chocolate",
      "label": "Swiss chocolate making",
      "costUSD": 120,
      "happy": 7,
      "social": 2,
      "hours": 4
    },
    {
      "id": "glacier",
      "label": "Glacier Express first class",
      "costUSD": 350,
      "happy": 9,
      "smarts": 2,
      "hours": 8
    }
  ],
  "nld": [
    {
      "id": "canal",
      "label": "Amsterdam canal cruise",
      "costUSD": 40,
      "happy": 5,
      "social": 2,
      "hours": 2
    },
    {
      "id": "vangogh",
      "label": "Van Gogh Museum",
      "costUSD": 30,
      "happy": 6,
      "smarts": 4,
      "hours": 3
    },
    {
      "id": "bike",
      "label": "Countryside bike tour",
      "costUSD": 50,
      "happy": 7,
      "health": 3,
      "hours": 4
    }
  ],
  "jpn": [
    {
      "id": "fuji",
      "label": "Mount Fuji private tour",
      "costUSD": 250,
      "happy": 9,
      "smarts": 2,
      "hours": 10
    },
    {
      "id": "sushi",
      "label": "Omakase sushi experience",
      "costUSD": 350,
      "happy": 11,
      "social": 4,
      "hours": 2
    },
    {
      "id": "kyoto",
      "label": "Geisha district walking tour",
      "costUSD": 150,
      "happy": 8,
      "smarts": 3,
      "hours": 4
    },
    {
      "id": "shinkansen",
      "label": "Green Car bullet train",
      "costUSD": 180,
      "happy": 6,
      "smarts": 2,
      "hours": 3
    },
    {
      "id": "onsen",
      "label": "Luxury ryokan onsen",
      "costUSD": 200,
      "happy": 9,
      "health": 5,
      "hours": 4
    },
    {
      "id": "akihabara",
      "label": "Akihabara anime & gaming",
      "costUSD": 80,
      "happy": 7,
      "social": 3,
      "hours": 5
    }
  ],
  "tha": [
    {
      "id": "beach",
      "label": "Phi Phi Islands speedboat",
      "costUSD": 150,
      "happy": 9,
      "social": 3,
      "hours": 8
    },
    {
      "id": "temple_thai",
      "label": "Grand Palace & Emerald Buddha",
      "costUSD": 60,
      "happy": 6,
      "smarts": 3,
      "hours": 4
    },
    {
      "id": "massage",
      "label": "Luxury Thai spa day",
      "costUSD": 120,
      "happy": 8,
      "health": 5,
      "hours": 3
    },
    {
      "id": "street_food",
      "label": "Bangkok midnight food tour",
      "costUSD": 80,
      "happy": 7,
      "social": 3,
      "hours": 4
    },
    {
      "id": "elephants",
      "label": "Ethical elephant sanctuary",
      "costUSD": 120,
      "happy": 10,
      "social": 2,
      "hours": 6
    }
  ],
  "mdv": [
    {
      "id": "diving_mv",
      "label": "Scuba diving with mantas",
      "costUSD": 250,
      "happy": 10,
      "health": 2,
      "hours": 4
    },
    {
      "id": "dolphin",
      "label": "Private sunset yacht",
      "costUSD": 500,
      "happy": 12,
      "social": 5,
      "hours": 3
    },
    {
      "id": "spa_mv",
      "label": "Losing money spa treatment",
      "costUSD": 350,
      "happy": 11,
      "health": 4,
      "hours": 2
    },
    {
      "id": "dinner_mv",
      "label": "Private sandbank dinner",
      "costUSD": 400,
      "happy": 10,
      "social": 6,
      "hours": 3
    }
  ],
  "idn": [
    {
      "id": "rice",
      "label": "Tegallalang rice terraces",
      "costUSD": 40,
      "happy": 6,
      "social": 2,
      "hours": 4
    },
    {
      "id": "ubud",
      "label": "Ubud monkey forest & swing",
      "costUSD": 60,
      "happy": 7,
      "social": 2,
      "hours": 4
    },
    {
      "id": "bali_surf",
      "label": "Private surf lesson",
      "costUSD": 100,
      "happy": 8,
      "health": 4,
      "hours": 3
    },
    {
      "id": "bali_spa",
      "label": "Balinese flower bath spa",
      "costUSD": 150,
      "happy": 9,
      "health": 4,
      "hours": 3
    },
    {
      "id": "volcano",
      "label": "Mount Batur sunrise trek",
      "costUSD": 150,
      "happy": 9,
      "health": 3,
      "hours": 8
    }
  ],
  "sgp": [
    {
      "id": "marina_bay",
      "label": "Marina Bay Sands SkyPark",
      "costUSD": 30,
      "happy": 5,
      "hours": 2
    },
    {
      "id": "universal",
      "label": "Universal Studios VIP",
      "costUSD": 250,
      "happy": 10,
      "social": 4,
      "hours": 8
    },
    {
      "id": "gardens",
      "label": "Gardens by the Bay domes",
      "costUSD": 50,
      "happy": 6,
      "smarts": 2,
      "hours": 4
    },
    {
      "id": "hawker",
      "label": "Michelin hawker food tour",
      "costUSD": 80,
      "happy": 7,
      "social": 3,
      "hours": 3
    },
    {
      "id": "night_safari",
      "label": "Night Safari zoo",
      "costUSD": 60,
      "happy": 7,
      "smarts": 2,
      "hours": 4
    }
  ],
  "ind": [
    {
      "id": "taj",
      "label": "Taj Mahal private sunrise",
      "costUSD": 100,
      "happy": 10,
      "smarts": 3,
      "hours": 5
    },
    {
      "id": "red_fort",
      "label": "Old Delhi rickshaw tour",
      "costUSD": 40,
      "happy": 6,
      "smarts": 2,
      "hours": 4
    },
    {
      "id": "yoga",
      "label": "Rishikesh ashram retreat",
      "costUSD": 150,
      "happy": 8,
      "health": 5,
      "hours": 8
    },
    {
      "id": "safari_ind",
      "label": "Ranthambore tiger safari",
      "costUSD": 300,
      "happy": 9,
      "social": 2,
      "hours": 6
    },
    {
      "id": "goa_party",
      "label": "Goa beach club party",
      "costUSD": 100,
      "happy": 8,
      "social": 5,
      "hours": 6
    }
  ],
  "usa": [
    {
      "id": "statue",
      "label": "Statue of Liberty crown",
      "costUSD": 80,
      "happy": 6,
      "smarts": 3,
      "hours": 4
    },
    {
      "id": "broadway",
      "label": "Broadway premium orchestra",
      "costUSD": 350,
      "happy": 10,
      "social": 4,
      "hours": 3
    },
    {
      "id": "hollywood",
      "label": "Warner Bros studio VIP",
      "costUSD": 150,
      "happy": 8,
      "smarts": 2,
      "hours": 4
    },
    {
      "id": "disney",
      "label": "Disneyland VIP tour",
      "costUSD": 600,
      "happy": 12,
      "social": 5,
      "hours": 10
    },
    {
      "id": "grand_canyon",
      "label": "Grand Canyon helicopter",
      "costUSD": 450,
      "happy": 12,
      "social": 3,
      "hours": 4
    },
    {
      "id": "vegas_show",
      "label": "Cirque du Soleil front row",
      "costUSD": 250,
      "happy": 10,
      "social": 5,
      "hours": 3
    },
    {
      "id": "nba_game",
      "label": "Courtside NBA tickets",
      "costUSD": 800,
      "happy": 11,
      "social": 7,
      "hours": 4
    },
    {
      "id": "helicopter",
      "label": "NYC helicopter night tour",
      "costUSD": 300,
      "happy": 10,
      "social": 4,
      "hours": 2
    }
  ],
  "can": [
    {
      "id": "niagara",
      "label": "Niagara Falls boat tour",
      "costUSD": 120,
      "happy": 8,
      "social": 2,
      "hours": 8
    },
    {
      "id": "banff",
      "label": "Banff & Lake Louise",
      "costUSD": 300,
      "happy": 10,
      "health": 2,
      "hours": 10
    },
    {
      "id": "cn_tower",
      "label": "CN Tower EdgeWalk",
      "costUSD": 200,
      "happy": 8,
      "social": 3,
      "hours": 2
    },
    {
      "id": "ski_whistler",
      "label": "Whistler skiing",
      "costUSD": 250,
      "happy": 9,
      "health": 4,
      "hours": 8,
      "seasonal": [
        "winter"
      ]
    }
  ],
  "aus": [
    {
      "id": "opera",
      "label": "Sydney Opera House show",
      "costUSD": 150,
      "happy": 8,
      "smarts": 3,
      "hours": 3
    },
    {
      "id": "bondi",
      "label": "Bondi Beach surf lesson",
      "costUSD": 90,
      "happy": 7,
      "health": 3,
      "hours": 4
    },
    {
      "id": "harbour",
      "label": "Sydney Harbour bridge climb",
      "costUSD": 250,
      "happy": 10,
      "health": 2,
      "hours": 4
    },
    {
      "id": "blue_mtn",
      "label": "Blue Mountains luxury tour",
      "costUSD": 200,
      "happy": 8,
      "smarts": 2,
      "hours": 10
    },
    {
      "id": "reef",
      "label": "Great Barrier Reef dive",
      "costUSD": 450,
      "happy": 12,
      "health": 2,
      "hours": 8
    }
  ],
  "zaf": [
    {
      "id": "safari_zaf",
      "label": "Kruger private lodge safari",
      "costUSD": 600,
      "happy": 12,
      "social": 3,
      "hours": 10
    },
    {
      "id": "table",
      "label": "Table Mountain cable car",
      "costUSD": 80,
      "happy": 6,
      "health": 2,
      "hours": 3
    },
    {
      "id": "wine_zaf",
      "label": "Stellenbosch gourmet wine",
      "costUSD": 200,
      "happy": 8,
      "social": 4,
      "hours": 8
    },
    {
      "id": "shark",
      "label": "Great White shark cage dive",
      "costUSD": 250,
      "happy": 10,
      "social": 3,
      "hours": 6
    }
  ],
  "ken": [
    {
      "id": "maasai",
      "label": "Maasai Mara migration safari",
      "costUSD": 800,
      "happy": 15,
      "social": 3,
      "hours": 12
    },
    {
      "id": "balloon_ke",
      "label": "Hot air balloon + champagne",
      "costUSD": 550,
      "happy": 13,
      "social": 4,
      "hours": 4
    },
    {
      "id": "giraffe",
      "label": "Giraffe Manor breakfast",
      "costUSD": 200,
      "happy": 10,
      "social": 3,
      "hours": 3
    }
  ],
  "mex": [
    {
      "id": "chichen",
      "label": "Chichen Itza & Cenote",
      "costUSD": 120,
      "happy": 8,
      "smarts": 4,
      "hours": 8
    },
    {
      "id": "tulum",
      "label": "Tulum ruins & beach club",
      "costUSD": 150,
      "happy": 9,
      "social": 4,
      "hours": 8
    },
    {
      "id": "food_mex",
      "label": "Authentic street taco tour",
      "costUSD": 60,
      "happy": 7,
      "social": 3,
      "hours": 3
    }
  ],
  "bra": [
    {
      "id": "christ",
      "label": "Christ the Redeemer train",
      "costUSD": 80,
      "happy": 7,
      "social": 2,
      "hours": 4
    },
    {
      "id": "sugarloaf",
      "label": "Sugarloaf Mountain cable car",
      "costUSD": 70,
      "happy": 7,
      "social": 2,
      "hours": 3
    },
    {
      "id": "carnival",
      "label": "Sambadrome Parade tickets",
      "costUSD": 400,
      "happy": 12,
      "social": 8,
      "hours": 8,
      "seasonal": [
        "winter"
      ]
    },
    {
      "id": "copacabana",
      "label": "Copacabana beach day",
      "costUSD": 30,
      "happy": 6,
      "social": 4,
      "hours": 6
    }
  ]
};
