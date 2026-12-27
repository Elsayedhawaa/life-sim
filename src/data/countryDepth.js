/* Country-depth expansion (full-review Slice E).
   Real institution/company names for the shell countries (che/swe/tur) and the
   thinnest others, paired to the industry they actually work in. A founding
   year is written only where it is well established; a row without one is
   undated and the era rule keeps it off pre-1990 boards (companies) or behind
   eraFrom (schools/hospitals). Prices, tuition, quality and reputation are
   MODELLED (modelled:true / priceBasis:'modelled'), never sourced figures. */

const co = (country, industry, rows) => rows.map(([name, founded]) => ({
  id: `e_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, industry, salaryMult: 1,
  ...(founded ? { founded } : {}),
}));

export const EXTRA_COMPANIES_E = [
  /* --- Switzerland: was 9 pool companies in 5 industries --- */
  ...co('che', 'retail', [['Migros', 1925], ['Coop Switzerland'], ['Denner', 1860], ['Manor']]),
  ...co('che', 'fmcg', [['Nestlé', 1866], ['Lindt & Sprüngli', 1845], ['Emmi', 1907]]),
  ...co('che', 'tech', [['Swisscom', 1852], ['Avaloq', 1985], ['Logitech', 1981], ['u-blox', 1997], ['Sensirion', 1998]]),
  ...co('che', 'banking', [['UBS', 1862], ['Julius Baer', 1890], ['Zürcher Kantonalbank', 1870], ['Swiss Re', 1863], ['Zurich Insurance', 1872]]),
  ...co('che', 'pharma', [['Novartis', 1996], ['Roche', 1896], ['Lonza', 1897], ['Sandoz']]),
  ...co('che', 'healthcare', [['Novartis', 1996], ['Roche', 1896]]),
  ...co('che', 'engineering', [['ABB', 1988], ['Schindler', 1874], ['Stadler Rail', 1942], ['Sulzer', 1834], ['Georg Fischer', 1802]]),
  ...co('che', 'manufacturing', [['Swatch', 1983], ['Rolex', 1905], ['Syngenta', 2000], ['Bühler', 1860], ['Holcim', 1912]]),
  ...co('che', 'law', [['Lenz & Staehelin'], ['Homburger'], ['Bär & Karrer', 1969], ['Schellenberg Wittmer']]),
  ...co('che', 'consulting', [['PwC Switzerland'], ['Deloitte Switzerland'], ['KPMG Switzerland'], ['EY Switzerland']]),
  ...co('che', 'accounting', [['PwC Switzerland'], ['KPMG Switzerland'], ['BDO Switzerland']]),
  ...co('che', 'hospitals', [['University Hospital Zurich', 1833], ['Geneva University Hospitals', 1995], ['Inselspital Bern', 1354], ['Hirslanden', 1932]]),
  ...co('che', 'schools', [['International School of Geneva', 1924], ['Zurich International School'], ['Lycée Français de Zurich']]),
  ...co('che', 'universities', [['ETH Zurich', 1855], ['University of Zurich', 1833], ['EPFL', 1853], ['University of Geneva', 1559]]),
  ...co('che', 'hotels', [['Baur au Lac'], ['Kulm Hotel St. Moritz'], ['Victoria-Jungfrau']]),
  ...co('che', 'aviation', [['SWISS', 2002], ['Edelweiss Air', 1995]]),
  ...co('che', 'media', [['SRF'], ['Ringier', 1833], ['Tamedia']]),
  ...co('che', 'telecom', [['Swisscom', 1852], ['Sunrise'], ['Salt Mobile']]),
  ...co('che', 'government', [['Swiss Federal Railways SBB', 1902], ['Swiss Post', 1849]]),
  ...co('che', 'architecture', [['Herzog & de Meuron', 1978], ['Burckhardt+Partner']]),
  ...co('che', 'dental', [['University of Zurich']]),
  ...co('che', 'veterinary', [['Vetsuisse Faculty Zurich']]),
  ...co('che', 'logistics', [['Kuehne+Nagel', 1890], ['Swiss Post', 1849]]),
  /* --- Sweden: was 9 pool companies, 9 of 23 board rows at Spotify --- */
  ...co('swe', 'tech', [['Spotify', 2006], ['Klarna', 2005], ['Ericsson', 1876], ['Mojang', 2009], ['King', 2003], ['Truecaller', 2009], ['Silex Microsystems'], ['Micronic Mydata']]),
  ...co('swe', 'retail', [['ICA Gruppen'], ['H&M', 1947], ['IKEA', 1943], ['Axfood'], ['Clas Ohlson', 1918]]),
  ...co('swe', 'fmcg', [['Essity', 2017], ['Orkla Sweden'], ['Arla Foods Sweden']]),
  ...co('swe', 'banking', [['SEB', 1856], ['Handelsbanken', 1871], ['Swedbank', 1820], ['Nordea Sweden'], ['Länsförsäkringar']]),
  ...co('swe', 'manufacturing', [['Volvo Group', 1927], ['Scania', 1891], ['SKF', 1907], ['Electrolux', 1919], ['Atlas Copco', 1873], ['Sandvik', 1862], ['Assa Abloy', 1994]]),
  ...co('swe', 'engineering', [['Volvo Group', 1927], ['Scania', 1891], ['Sandvik', 1862], ['ÅF Pöyry'], ['WSP Sweden']]),
  ...co('swe', 'pharma', [['AstraZeneca Sweden'], ['Octapharma', 1983], ['Sobi', 2001]]),
  ...co('swe', 'healthcare', [['AstraZeneca Sweden'], ['Getinge', 1904]]),
  ...co('swe', 'law', [['Mannheimer Swartling', 1990], ['Vinge'], ['Roschier'], ['Setterwalls']]),
  ...co('swe', 'consulting', [['PwC Sweden'], ['Deloitte Sweden'], ['KPMG Sweden'], ['EY Sweden']]),
  ...co('swe', 'accounting', [['PwC Sweden'], ['KPMG Sweden'], ['Grant Thornton Sweden']]),
  ...co('swe', 'hospitals', [['Karolinska University Hospital', 1940], ['Sahlgrenska University Hospital', 1782], ['Uppsala University Hospital', 1708], ['Skåne University Hospital']]),
  ...co('swe', 'schools', [['Stockholm International School'], ['Internationella Engelska Skolan', 1993], ['Sigtunaskolan Humanistiska Läroverket']]),
  ...co('swe', 'universities', [['Uppsala University', 1477], ['Lund University', 1666], ['KTH Royal Institute of Technology', 1827], ['Stockholm University', 1878]]),
  ...co('swe', 'hotels', [['Grand Hôtel Stockholm', 1874], ['Scandic Hotels', 1963]]),
  ...co('swe', 'aviation', [['SAS', 1946], ['BRA Braathens Regional Airlines']]),
  ...co('swe', 'media', [['SVT', 1956], ['Bonnier', 1804], ['Schibsted Sweden']]),
  ...co('swe', 'telecom', [['Ericsson', 1876], ['Telia', 1853], ['Tele2', 1993]]),
  ...co('swe', 'government', [['Sveriges Riksbank', 1668], ['Trafikverket', 2010]]),
  ...co('swe', 'architecture', [['White Arkitekter', 1951], ['Tengbom', 1906]]),
  ...co('swe', 'logistics', [['PostNord'], ['DFDS Sweden']]),
  /* --- Turkey: was 5 pool companies in 3 industries --- */
  ...co('tur', 'tech', [['Turkcell', 1994], ['Trendyol', 2010], ['Getir', 2015], ['Hepsiburada', 2000], ['ASELSAN', 1975]]),
  ...co('tur', 'retail', [['Migros Turkey', 1954], ['BİM', 1995], ['A101', 2008], ['Vakko', 1934], ['Beymen', 1971], ['LC Waikiki', 1988]]),
  ...co('tur', 'fmcg', [['Ülker', 1944], ['Arçelik', 1955], ['Vestel', 1984], ['Eti', 1961]]),
  ...co('tur', 'banking', [['Ziraat Bankası', 1863], ['Türkiye İş Bankası', 1924], ['Garanti BBVA', 1946], ['Akbank', 1948], ['Yapı Kredi', 1944]]),
  ...co('tur', 'manufacturing', [['Koç Holding', 1926], ['Sabancı Holding', 1967], ['Arçelik', 1955], ['Ford Otosan', 1959], ['Tofaş', 1968], ['Şişecam', 1935]]),
  ...co('tur', 'engineering', [['ASELSAN', 1975], ['TUSAŞ', 1973], ['Turkish Airlines Technic'], ['Enka', 1957], ['Rönesans Holding', 1993]]),
  ...co('tur', 'pharma', [['Abdi İbrahim', 1912], ['Bilim İlaç'], ['Nobel İlaç']]),
  ...co('tur', 'healthcare', [['Acıbadem', 1991], ['Memorial Healthcare Group']]),
  ...co('tur', 'law', [['Hergüner Bilgen Özeke'], ['Gün + Partners'], ['Moral & Partners'], ['Esin Attorney Partnership']]),
  ...co('tur', 'consulting', [['PwC Turkey'], ['Deloitte Turkey'], ['KPMG Turkey'], ['EY Turkey']]),
  ...co('tur', 'accounting', [['PwC Turkey'], ['KPMG Turkey'], ['BDO Turkey']]),
  ...co('tur', 'hospitals', [['Hacettepe University Hospital', 1966], ['Koç University Hospital', 2014], ['Acıbadem Maslak Hospital', 1991], ['Memorial Şişli Hospital']]),
  ...co('tur', 'schools', [['Robert College', 1863], ['Koç School', 1988], ['Istanbul International Community School'], ['Üsküdar American Academy', 1876]]),
  ...co('tur', 'universities', [['Istanbul University', 1453], ['Middle East Technical University', 1956], ['Boğaziçi University', 1863], ['Koç University', 1993]]),
  ...co('tur', 'hotels', [['Çırağan Palace Kempinski'], ['Rixos Hotels', 2000]]),
  ...co('tur', 'aviation', [['Turkish Airlines', 1933], ['Pegasus Airlines', 1990]]),
  ...co('tur', 'media', [['TRT', 1964], ['Doğan Holding', 1980]]),
  ...co('tur', 'telecom', [['Turkcell', 1994], ['Türk Telekom', 1995], ['Vodafone Turkey']]),
  ...co('tur', 'government', [['Central Bank of the Republic of Turkey', 1930], ['TOKİ', 1984]]),
  ...co('tur', 'architecture', [['Tabanlıoğlu Architects'], ['Emre Arolat Architecture']]),
  ...co('tur', 'logistics', [['Arkas Holding', 1944], ['Borusan Lojistik']]),
  /* --- Thinnest others: sectors their pool never had --- */
  ...co('aus', 'hospitals', [['Royal Melbourne Hospital', 1848], ['Royal Prince Alfred Hospital', 1882], ['The Alfred Hospital', 1869]]),
  ...co('aus', 'schools', [['Melbourne Grammar School', 1858], ['Sydney Grammar School', 1854]]),
  ...co('aus', 'retail', [['Woolworths', 1924], ['Coles', 1914], ['Bunnings', 1886]]),
  ...co('aus', 'law', [['Allens'], ['King & Wood Mallesons'], ['MinterEllison']]),
  ...co('aus', 'consulting', [['PwC Australia'], ['Deloitte Australia'], ['KPMG Australia']]),
  ...co('aus', 'hotels', [['Crown Resorts', 1994], ['Mantra Group']]),
  ...co('aus', 'media', [['ABC Australia', 1932], ['Nine Entertainment']]),
  ...co('aus', 'telecom', [['Telstra', 1975], ['Optus', 1981]]),
  ...co('nld', 'hospitals', [['Amsterdam UMC'], ['Erasmus MC'], ['UMC Utrecht']]),
  ...co('nld', 'retail', [['Albert Heijn', 1887], ['Jumbo', 1979], ['HEMA', 1926]]),
  ...co('nld', 'law', [['De Brauw Blackstone Westbroek'], ['Loyens & Loeff', 1999], ['NautaDutilh']]),
  ...co('nld', 'consulting', [['PwC Netherlands'], ['Deloitte Netherlands'], ['KPMG Netherlands']]),
  ...co('nld', 'engineering', [['Royal HaskoningDHV'], ['Arcadis', 1888], ['Boskalis', 1910]]),
  ...co('nld', 'manufacturing', [['ASML', 1984], ['Philips', 1891], ['DSM', 1902]]),
  ...co('nld', 'media', [['NOS', 1969], ['DPG Media']]),
  ...co('nld', 'telecom', [['KPN', 1881], ['Odido']]),
  ...co('fra', 'hospitals', [['AP-HP'], ['Hôpital Saint-Louis Paris', 1607], ['CHU de Lyon']]),
  ...co('fra', 'retail', [['Carrefour', 1959], ['Auchan', 1961], ['Decathlon', 1976]]),
  ...co('fra', 'law', [['Gide Loyrette Nouel'], ['Bredin Prat'], ['Darche']]),
  ...co('fra', 'consulting', [['PwC France'], ['Deloitte France'], ['Capgemini', 1967]]),
  ...co('fra', 'engineering', [['Vinci', 1899], ['Bouygues', 1952], ['Alstom', 1928]]),
  ...co('fra', 'hotels', [['Accor', 1967], ['Club Med', 1950]]),
  ...co('fra', 'media', [['France Télévisions'], ['Canal+', 1984]]),
  ...co('fra', 'telecom', [['Orange', 1988], ['SFR', 1987]]),
  ...co('jpn', 'hospitals', [['Tokyo University Hospital'], ['St. Luke\'s International Hospital', 1902]]),
  ...co('jpn', 'retail', [['Seven & i Holdings', 2005], ['Aeon', 1926], ['Uniqlo', 1949]]),
  ...co('jpn', 'law', [['Nishimura & Asahi'], ['Anderson Mōri & Tomotsune'], ['Mori Hamada & Matsumoto']]),
  ...co('jpn', 'consulting', [['PwC Japan'], ['Deloitte Japan'], ['Nomura Research Institute', 1965]]),
  ...co('jpn', 'manufacturing', [['Toyota', 1937], ['Sony', 1946], ['Hitachi', 1910], ['Renesas', 2002]]),
  ...co('jpn', 'media', [['NHK', 1926], ['Asahi Shimbun', 1879]]),
  ...co('jpn', 'telecom', [['NTT', 1985], ['KDDI', 1984], ['SoftBank', 1981]]),
  ...co('ita', 'hospitals', [['Ospedale San Raffaele', 1971], ['Policlinico Gemelli', 1964], ['Humanitas', 1989]]),
  ...co('ita', 'retail', [['Coop Italia'], ['Esselunga', 1957], ['Conad', 1962]]),
  ...co('ita', 'law', [['BonelliErede'], ['Chiomenti'], ['Gianni & Origoni']]),
  ...co('ita', 'consulting', [['PwC Italy'], ['Deloitte Italy'], ['KPMG Italy']]),
  ...co('ita', 'engineering', [['Webuild', 1906], ['Leonardo', 1948]]),
  ...co('ita', 'hotels', [['Rocco Forte Hotels'], ['Belmond Italy']]),
  ...co('ita', 'media', [['RAI', 1924], ['Mediaset', 1987]]),
  ...co('ita', 'telecom', [['TIM', 1994], ['Vodafone Italy']]),
  ...co('sgp', 'hospitals', [['Singapore General Hospital', 1821], ['National University Hospital', 1985], ['Tan Tock Seng Hospital', 1844]]),
  ...co('sgp', 'retail', [['FairPrice', 1973], ['Sheng Siong', 1985], ['Cold Storage Singapore']]),
  ...co('sgp', 'law', [['Allen & Gledhill'], ['WongPartnership'], ['Drew & Napier']]),
  ...co('sgp', 'consulting', [['PwC Singapore'], ['Deloitte Singapore'], ['KPMG Singapore']]),
  ...co('sgp', 'engineering', [['Sembcorp'], ['Keppel', 1968], ['ST Engineering', 1967]]),
  ...co('sgp', 'media', [['Mediacorp'], ['SPH Media']]),
  ...co('sgp', 'telecom', [['Singtel', 1879], ['StarHub', 1998]]),
  ...co('bra', 'banking', [['Bradesco', 1943], ['Itaú Unibanco', 1945]]),
  ...co('ind', 'banking', [['State Bank of India', 1955]]),
  ...co('bra', 'hospitals', [['Hospital Albert Einstein', 1971], ['Hospital Sírio-Libanês', 1921], ['Hospital das Clínicas São Paulo', 1944]]),
  ...co('bra', 'retail', [['Magazine Luiza', 1957], ['Americanas', 1929], ['Casas Bahia', 1952]]),
  ...co('bra', 'law', [['Mattos Filho', 1992], ['Pinheiro Neto'], ['Machado Meyer']]),
  ...co('bra', 'consulting', [['PwC Brazil'], ['Deloitte Brazil'], ['KPMG Brazil']]),
  ...co('bra', 'engineering', [['Odebrecht'], ['Andrade Gutierrez', 1948]]),
  ...co('bra', 'media', [['Globo', 1925], ['Folha de S.Paulo', 1921]]),
  ...co('bra', 'telecom', [['Vivo', 2003], ['Claro Brasil']]),
  ...co('ind', 'hospitals', [['AIIMS', 1956], ['Apollo Hospitals', 1983], ['Fortis Healthcare', 1996]]),
  ...co('ind', 'retail', [['Reliance Retail', 2006], ['DMart', 2002], ['Big Bazaar', 2001]]),
  ...co('ind', 'law', [['Khaitan & Co'], ['Cyril Amarchand Mangaldas'], ['AZB & Partners']]),
  ...co('ind', 'consulting', [['PwC India'], ['Deloitte India'], ['KPMG India']]),
  ...co('ind', 'engineering', [['Larsen & Toubro', 1938], ['Tata Projects']]),
  ...co('ind', 'media', [['The Times of India', 1838], ['NDTV', 1988]]),
  ...co('ind', 'telecom', [['Reliance Jio', 2007], ['Bharti Airtel', 1995]]),
];

/* Dated historic employers: existing pool names with their well-established
   founding years, so pre-1990 boards keep real local firms instead of going
   empty when undated names are excluded. */
EXTRA_COMPANIES_E.push(
  ...co('egy', 'banking', [['Banque Misr', 1920], ['National Bank of Egypt', 1898], ['Bank of Alexandria', 1957]]),
  ...co('egy', 'engineering', [['Arab Contractors', 1955], ['Elsewedy Electric', 1938], ['Orascom Construction', 1950], ['Hassan Allam Holding', 1936]]),
  ...co('egy', 'hospitals', [['Kasr Al Ainy Teaching Hospital', 1827], ['Cleopatra Hospital', 1984]]),
  ...co('egy', 'universities', [['Cairo University', 1908], ['Ain Shams University', 1950], ['Alexandria University', 1938], ['AUC (American University in Cairo)', 1919]]),
  ...co('egy', 'media', [['Al-Ahram', 1875]]),
  ...co('egy', 'telecom', [['Telecom Egypt', 1854]]),
  ...co('egy', 'aviation', [['EgyptAir', 1932]]),
  ...co('egy', 'retail', [['Omar Effendi', 1856], ['Spinneys Egypt', 1924]]),
  ...co('egy', 'manufacturing', [['Eastern Company', 1920], ['Misr Spinning and Weaving', 1927], ['El Araby Group', 1964]]),
  ...co('egy', 'government', [['Central Bank of Egypt', 1961], ['Ministry of Finance', 1876], ['Ministry of Health', 1936]]),
  ...co('egy', 'schools', [['Cairo American College', 1945], ['Deutsche Schule Kairo', 1873]]),
  ...co('egy', 'hotels', [['Marriott Mena House Cairo', 1869]]),
  ...co('egy', 'oil_gas', [['EGPC (Egyptian General Petroleum)', 1956], ['Enppi', 1978], ['Petrojet', 1975]]),
  ...co('usa', 'banking', [['Goldman Sachs', 1869], ['Morgan Stanley', 1935], ['Citibank', 1812], ['Wells Fargo', 1852], ['Bank of America', 1904]]),
  ...co('usa', 'tech', [['IBM', 1911], ['Hewlett-Packard', 1939], ['AT&T', 1885]]),
  ...co('usa', 'law', [['Cravath', 1819], ['Sullivan & Cromwell', 1879], ['Davis Polk', 1849]]),
  ...co('usa', 'consulting', [['McKinsey', 1926], ['Deloitte', 1845]]),
  ...co('usa', 'hospitals', [['Mayo Clinic', 1889], ['Johns Hopkins Hospital', 1889], ['Cleveland Clinic', 1921], ['Massachusetts General', 1811]]),
  ...co('usa', 'universities', [['Harvard', 1636], ['MIT', 1861], ['Stanford', 1885]]),
  ...co('usa', 'engineering', [['Bechtel', 1898], ['Boeing', 1916], ['Lockheed Martin', 1995], ['General Electric', 1892]]),
  ...co('usa', 'hotels', [['Hilton Worldwide', 1919], ['Marriott International', 1927], ['Hyatt Hotels', 1957]]),
  ...co('usa', 'aviation', [['American Airlines', 1926], ['Delta Air Lines', 1925], ['United Airlines', 1926]]),
  ...co('usa', 'media', [['New York Times', 1851], ['Washington Post', 1877], ['Wall Street Journal', 1889]]),
  ...co('usa', 'fmcg', [['P&G', 1837], ['Coca-Cola', 1892], ['PepsiCo', 1965]]),
  ...co('usa', 'schools', [['Phillips Exeter Academy', 1781], ['Phillips Academy', 1778]]),
  ...co('gbr', 'banking', [['Barclays', 1690], ['Lloyds Bank', 1765], ['HSBC', 1865], ['Standard Chartered', 1853], ['Bank of England', 1694]]),
  ...co('gbr', 'retail', [['Tesco', 1919], ["Sainsbury's", 1869], ['Marks & Spencer', 1884]]),
  ...co('gbr', 'law', [['Linklaters', 1838], ['Freshfields', 1743], ['Slaughter and May', 1889], ['Clifford Chance', 1802]]),
  ...co('gbr', 'hospitals', [['NHS', 1948]]),
  ...co('gbr', 'universities', [['Oxford', 1096], ['Cambridge', 1209], ['Imperial College London', 1907], ['UCL', 1826]]),
  ...co('gbr', 'engineering', [['Rolls-Royce plc', 1906], ['Arup', 1949]]),
  ...co('gbr', 'hotels', [['Claridge\'s', 1856], ['The Savoy', 1889]]),
  ...co('gbr', 'media', [['BBC', 1922], ['The Guardian', 1821], ['Financial Times', 1888]]),
  ...co('gbr', 'schools', [['Eton College', 1440], ['Harrow School', 1572]]),
  ...co('gbr', 'fmcg', [['Unilever UK', 1929], ['Reckitt', 1840]]),
  ...co('deu', 'banking', [['Deutsche Bank', 1870], ['Commerzbank', 1870], ['Bundesbank', 1957]]),
  ...co('deu', 'tech', [['SAP', 1972], ['Siemens', 1847], ['Bosch', 1886], ['Infineon', 1999]]),
  ...co('deu', 'engineering', [['BMW Group', 1916], ['Mercedes-Benz', 1926], ['Volkswagen', 1937], ['Audi', 1909], ['Porsche', 1931]]),
  ...co('deu', 'hospitals', [['Charité Berlin', 1710], ['Universitätsklinikum Heidelberg', 1386]]),
  ...co('deu', 'universities', [['Heidelberg University', 1386], ['LMU Munich', 1472], ['TU Munich', 1868]]),
  ...co('deu', 'fmcg', [['Henkel', 1876], ['Beiersdorf (Nivea)', 1882], ['Adidas', 1949]]),
  ...co('deu', 'pharma', [['Merck KGaA', 1668], ['Fresenius', 1912]]),
  ...co('sau', 'banking', [['Al Rajhi Bank', 1957], ['Riyad Bank', 1957], ['National Commercial Bank', 1953]]),
  ...co('sau', 'oil_gas', [['Saudi Aramco', 1933], ['SABIC', 1976]]),
  ...co('sau', 'aviation', [['Saudia', 1945]]),
  ...co('sau', 'universities', [['King Saud University', 1957], ['KFUPM', 1963]]),
  ...co('sau', 'engineering', [['Alfanar', 1976]]),
  ...co('uae', 'banking', [['Mashreq Bank', 1967], ['Emirates NBD', 1963]]),
  ...co('uae', 'oil_gas', [['ADNOC', 1971], ['ENOC', 1993]]),
  ...co('uae', 'telecom', [['Etisalat', 1976]]),
  ...co('uae', 'schools', [['Dubai College', 1978], ['The English College Dubai', 1992]]),
  ...co('can', 'banking', [['Royal Bank of Canada', 1864], ['TD Bank', 1855], ['Scotiabank', 1832], ['CIBC', 1961]]),
  ...co('can', 'hospitals', [['Toronto General Hospital', 1819], ['Vancouver General Hospital', 1886]]),
  ...co('can', 'universities', [['University of Toronto', 1827], ['McGill', 1821], ['UBC', 1908]]),
  ...co('can', 'engineering', [['Bombardier', 1942], ['Stantec', 1954]]),
  ...co('uae', 'government', [['Dubai Municipality', 1954]]),
  ...co('uae', 'retail', [['Jashanmal', 1919], ['Al Ghurair Group', 1960]]),
  ...co('uae', 'banking', [['British Bank of the Middle East', 1889]]),
  ...co('uae', 'logistics', [['Gray Mackenzie', 1841]]),
  ...co('uae', 'hotels', [['Ambassador Hotel Dubai', 1968]]),
  ...co('nld', 'banking', [['ABN AMRO', 1824], ['ING Bank', 1991], ['Rabobank', 1895]]),
  ...co('nld', 'manufacturing', [['Philips', 1891], ['Unilever Netherlands', 1929], ['Heineken', 1864]]),
  ...co('nld', 'universities', [['University of Amsterdam', 1632], ['Leiden University', 1575], ['TU Delft', 1842]]),
  ...co('nld', 'retail', [['Albert Heijn', 1887], ['HEMA', 1926]]),
  ...co('sgp', 'banking', [['OCBC Bank', 1932], ['UOB', 1935], ['DBS Bank', 1968]]),
  ...co('sgp', 'universities', [['National University of Singapore', 1905]]),
  ...co('sgp', 'hospitals', [['Singapore General Hospital', 1821], ['Tan Tock Seng Hospital', 1844]]),
  ...co('sgp', 'aviation', [['Singapore Airlines', 1947]]),
  ...co('sgp', 'government', [['Singapore Civil Service', 1959]]),
  ...co('ita', 'banking', [['Intesa Sanpaolo', 1563], ['UniCredit', 1870]]),
  ...co('ita', 'manufacturing', [['Fiat', 1899], ['Pirelli', 1872], ['Barilla', 1877]]),
  ...co('ita', 'universities', [['University of Bologna', 1088], ['Sapienza University', 1303]]),
  ...co('ita', 'fmcg', [['Barilla', 1877], ['Ferrero', 1946]]),
);

const hosp = (country, rows) => rows.map(([name, city, founded, sector = 'public']) => ({
  id: `e_hosp_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, sector, quality: 85, costMult: 1, modelled: true,
  ...(founded ? { founded } : { eraFrom: 1990 }),
}));
export const EXTRA_HOSPITALS_E = [
  ...hosp('che', [['Kantonsspital St. Gallen', 'St. Gallen'], ['Centre hospitalier universitaire vaudois', 'Lausanne'], ['Hirslanden Klinik', 'Zurich', 1932, 'private']]),
  ...hosp('swe', [['Skåne University Hospital', 'Lund'], ['Linköping University Hospital', 'Linköping'], ['Norrlands universitetssjukhus', 'Umeå']]),
  ...hosp('tur', [['Memorial Şişli Hospital', 'Istanbul', null, 'private'], ['Ankara City Hospital', 'Ankara', 2019], ['Ege University Hospital', 'Izmir']]),
  ...hosp('aus', [['Royal Melbourne Hospital', 'Melbourne', 1848], ['Royal Prince Alfred Hospital', 'Sydney', 1882], ['The Alfred Hospital', 'Melbourne', 1869]]),
  ...hosp('jpn', [['Tokyo University Hospital', 'Tokyo'], ['Kyoto University Hospital', 'Kyoto'], ['Osaka University Hospital', 'Osaka', 1931], ["St. Luke's International Hospital", 'Tokyo', 1902, 'private']]),
  ...hosp('ita', [['Humanitas Research Hospital', 'Milan', 1989, 'private'], ['Policlinico San Matteo', 'Pavia']]),
  ...hosp('sgp', [['Singapore General Hospital', 'Singapore', 1821], ['Mount Elizabeth Hospital', 'Singapore', 1979, 'private']]),
  ...hosp('bra', [['Hospital Sírio-Libanês', 'São Paulo', 1921, 'private'], ['Hospital das Clínicas', 'São Paulo', 1944], ['Hospital Universitário Clementino Fraga Filho', 'Rio de Janeiro', 1978]]),
  ...hosp('fra', [['CHU de Toulouse — Hôpital Purpan', 'Toulouse'], ['Hôpital Rangueil', 'Toulouse', 1975]]),
  ...hosp('ind', [['AIIMS New Delhi', 'New Delhi', 1956], ['Apollo Hospitals Chennai', 'Chennai', 1983, 'private'], ['Fortis Hospital Gurgaon', 'Gurgaon', null, 'private']]),
  ...hosp('nld', [['Amsterdam UMC', 'Amsterdam'], ['Erasmus MC', 'Rotterdam'], ['UMC Utrecht', 'Utrecht']]),
];

/* Modelled tuition by country and tier, local currency (weak-area slice B:
   the flat 20,000 below is nonsense in yen and rupees). */
const SCHOOL_TUITION_B = {
  ind: { private: 180000, international: 900000 },
  bra: { private: 60000, international: 120000 },
  aus: { private: 35000, international: 45000 },
  sgp: { private: 15000, international: 45000 },
  jpn: { private: 1200000, international: 2500000 },
};

const school = (country, rows) => rows.map(([name, city, tier, founded]) => ({
  id: `e_sch_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, tier, annualTuition2026: tier === 'state' ? 0 : (SCHOOL_TUITION_B[country]?.[tier] ?? 20000),
  academicBoost: tier === 'international' ? 1.15 : tier === 'private' ? 1.08 : 1,
  modelled: true, ...(founded ? { founded } : { eraFrom: 1990 }),
}));
export const EXTRA_SCHOOLS_E = [
  ...school('che', [['Gymnasium Kirchenfeld', 'Bern', 'state'], ['Collège Calvin', 'Geneva', 'state', 1559], ['Institut Le Rosey', 'Rolle', 'private', 1880]]),
  ...school('swe', [['Norra Real', 'Stockholm', 'state', 1876], ['Hvitfeldtska gymnasiet', 'Gothenburg', 'state', 1647], ['Lundsbergs skola', 'Storfors', 'private', 1896]]),
  ...school('tur', [['Galatasaray High School', 'Istanbul', 'state', 1481], ['Üsküdar American Academy', 'Istanbul', 'private', 1876], ['TED Ankara Koleji', 'Ankara', 'private', 1931]]),
  ...school('aus', [['Melbourne Grammar School', 'Melbourne', 'private', 1858], ['Sydney Grammar School', 'Sydney', 'private', 1854]]),
  ...school('nld', [['Barlaeus Gymnasium', 'Amsterdam', 'state', 1885], ['International School of Amsterdam', 'Amstelveen', 'international']]),
  ...school('jpn', [['Kaisei Academy', 'Tokyo', 'private', 1871], ['American School in Japan', 'Tokyo', 'international', 1902]]),
  ...school('sgp', [['Raffles Institution', 'Singapore', 'state', 1823], ['United World College of South East Asia', 'Singapore', 'international', 1971]]),
  ...school('bra', [['Colégio Bandeirantes', 'São Paulo', 'private', 1944], ['Graded School São Paulo', 'São Paulo', 'international', 1920]]),
  ...school('ind', [['Delhi Public School RK Puram', 'New Delhi', 'private', 1972], ['The Doon School', 'Dehradun', 'private', 1935]]),
];

/* --- Weak-area slice B (2026-12-19): country parity pack for the five
   thinnest catalogues (ind/bra/aus/sgp/jpn). Before this each held 5 schools
   (2 real-named + 3 generic placeholders; sgp 4 hospitals with Singapore
   General Hospital listed twice) against Egypt's 15 schools / 9 hospitals,
   and 22-28 employer-pool rows in 8-12 industries against Egypt's 40 rows
   in 19. This pack adds, per country, 7 real-named schools across the
   country's own city list and all three tiers, 5 real-named hospitals in
   those cities, and employers in the industries the pool never had
   (tech/pharma/schools/universities/hotels/aviation/government/logistics/
   accounting/fmcg/manufacturing/oil_gas/architecture as each country
   lacked them). Founding years only where well established; undated rows
   keep the eraFrom 1990 gate. Tuition, quality and cost multipliers are
   MODELLED, in local currency — the flat 20,000 the older school() helper
   writes is a plausible fee in reais and nonsense in yen, so this pack
   prices by country and tier instead. --- */
const schoolB = (country, rows) => rows.map(([name, city, tier, founded]) => ({
  id: `e_sch_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, tier,
  annualTuition2026: tier === 'state' ? 0 : SCHOOL_TUITION_B[country][tier],
  academicBoost: tier === 'international' ? 1.15 : tier === 'private' ? 1.08 : 1,
  modelled: true, ...(founded ? { founded } : { eraFrom: 1990 }),
}));
EXTRA_SCHOOLS_E.push(
  ...schoolB('ind', [
    ['Kendriya Vidyalaya', 'Delhi NCR', 'state', 1963],
    ['Jawahar Navodaya Vidyalaya', 'Bengaluru', 'state', 1986],
    ["The Mother's International School", 'Delhi NCR', 'private', 1956],
    ['Cathedral and John Connon School', 'Mumbai', 'private', 1860],
    ['Delhi Public School Nacharam', 'Hyderabad', 'private', 2003],
    ['Mallya Aditi International School', 'Bengaluru', 'international', 1984],
    ['Symbiosis International School', 'Pune', 'international'],
  ]),
  ...schoolB('bra', [
    ['Colégio Pedro II', 'Rio de Janeiro', 'state', 1837],
    ['Colégio Militar de Brasília', 'Brasília', 'state', 1978],
    ['Colégio Santo Américo', 'São Paulo', 'private', 1951],
    ['Colégio Positivo', 'Curitiba', 'private', 1972],
    ['The British School Rio de Janeiro', 'Rio de Janeiro', 'international', 1924],
    ['Escola Americana de Brasília', 'Brasília', 'international', 1960],
    ['Colégio Miguel de Cervantes', 'São Paulo', 'international', 1978],
  ]),
  ...schoolB('aus', [
    ['Melbourne High School', 'Melbourne', 'state', 1905],
    ['Brisbane State High School', 'Brisbane', 'state', 1921],
    ['Perth Modern School', 'Perth', 'state', 1911],
    ['Wesley College Melbourne', 'Melbourne', 'private', 1866],
    ['Haileybury Melbourne', 'Melbourne', 'private', 1892],
    ['Redlands Sydney', 'Sydney', 'private', 1884],
    ['International Grammar School Sydney', 'Sydney', 'international', 1984],
  ]),
  ...schoolB('sgp', [
    ['Hwa Chong Institution', 'Singapore', 'state', 1919],
    ['National Junior College', 'Singapore', 'state', 1969],
    ['Dunman High School', 'Singapore', 'state', 1956],
    ['Anglo-Chinese School (Independent)', 'Singapore', 'private', 1886],
    ['Singapore American School', 'Singapore', 'international', 1956],
    ['Tanglin Trust School', 'Singapore', 'international', 1925],
    ['Dulwich College Singapore', 'Singapore', 'international', 2014],
  ]),
  ...schoolB('jpn', [
    ['Hibiya High School', 'Tokyo', 'state', 1878],
    ['Osaka Prefectural Kitano High School', 'Osaka', 'state', 1873],
    ['Kyoto Prefectural Rakuhoku High School', 'Kyoto', 'state'],
    ['Musashi High School', 'Tokyo', 'private', 1922],
    ['Yokohama International School', 'Yokohama', 'international', 1924],
    ['Nishimachi International School', 'Tokyo', 'international', 1949],
    ['Kyoto International School', 'Kyoto', 'international', 1957],
  ]),
);
const HOSPITAL_MODEL_B = {
  ind: { public: { quality: 72, costMult: 0.3 }, private: { quality: 88, costMult: 1.2 } },
  bra: { public: { quality: 74, costMult: 0.35 }, private: { quality: 90, costMult: 1.2 } },
  aus: { public: { quality: 88, costMult: 0.4 }, private: { quality: 90, costMult: 1.1 } },
  sgp: { public: { quality: 92, costMult: 0.45 }, private: { quality: 94, costMult: 1.3 } },
  jpn: { public: { quality: 90, costMult: 0.4 }, private: { quality: 91, costMult: 1.1 } },
};
const hospB = (country, rows) => rows.map(([name, city, founded, sector = 'public']) => ({
  id: `e_hosp_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, sector, ...HOSPITAL_MODEL_B[country][sector], modelled: true,
  ...(founded ? { founded } : { eraFrom: 1990 }),
}));
EXTRA_HOSPITALS_E.push(
  ...hospB('ind', [
    ['Safdarjung Hospital', 'Delhi NCR', 1942],
    ['KEM Hospital', 'Mumbai', 1926],
    ['Osmania General Hospital', 'Hyderabad'],
    ['Narayana Health City', 'Bengaluru', 2000, 'private'],
    ['Ruby Hall Clinic', 'Pune', 1959, 'private'],
  ]),
  ...hospB('bra', [
    ['Hospital Municipal Souza Aguiar', 'Rio de Janeiro'],
    ['Hospital de Clínicas de Curitiba', 'Curitiba', 1961],
    ['Hospital de Base do Distrito Federal', 'Brasília', 1960],
    ['Hospital Israelita Albert Einstein', 'São Paulo', 1971, 'private'],
    ['Hospital Samaritano São Paulo', 'São Paulo', 1894, 'private'],
  ]),
  ...hospB('aus', [
    ["Royal Brisbane and Women's Hospital", 'Brisbane', 1867],
    ['Princess Alexandra Hospital', 'Brisbane', 1956],
    ['Fiona Stanley Hospital', 'Perth', 2014],
    ["St Vincent's Hospital Sydney", 'Sydney', 1857],
    ['Epworth Richmond', 'Melbourne', 1920, 'private'],
  ]),
  ...hospB('sgp', [
    ['Tan Tock Seng Hospital', 'Singapore', 1844],
    ['National University Hospital', 'Singapore', 1985],
    ['Changi General Hospital', 'Singapore'],
    ['Khoo Teck Puat Hospital', 'Singapore', 2010],
    ['Raffles Hospital', 'Singapore', 2001, 'private'],
    ['Gleneagles Hospital Singapore', 'Singapore', 1957, 'private'],
  ]),
  ...hospB('jpn', [
    ['National Cancer Center Hospital', 'Tokyo', 1962],
    ['Osaka City General Hospital', 'Osaka', 1993],
    ['Kyoto City Hospital', 'Kyoto'],
    ['Yokohama City University Medical Center', 'Yokohama'],
    ['Juntendo University Hospital', 'Tokyo', 1838, 'private'],
  ]),
);
EXTRA_COMPANIES_E.push(
  /* India: pool had no tech/pharma/schools/universities/hotels/aviation/
     government/logistics/accounting/fmcg/manufacturing/oil_gas rows. */
  ...co('ind', 'tech', [['Infosys', 1981], ['Tata Consultancy Services', 1968], ['Wipro', 1945]]),
  ...co('ind', 'pharma', [['Sun Pharma', 1983], ['Cipla', 1935]]),
  ...co('ind', 'healthcare', [['Apollo Hospitals', 1983], ['Fortis Healthcare', 1996]]),
  ...co('ind', 'schools', [['Delhi Public School RK Puram', 1972], ['The Doon School', 1935]]),
  ...co('ind', 'universities', [['University of Delhi', 1922], ['IIT Bombay', 1958]]),
  ...co('ind', 'hotels', [['Taj Hotels', 1903], ['Oberoi Hotels & Resorts', 1934]]),
  ...co('ind', 'aviation', [['Air India', 1932], ['IndiGo', 2006]]),
  ...co('ind', 'government', [['Reserve Bank of India', 1935], ['Indian Railways', 1853]]),
  ...co('ind', 'logistics', [['Delhivery', 2011], ['Blue Dart', 1983]]),
  ...co('ind', 'accounting', [['EY India'], ['Grant Thornton Bharat']]),
  ...co('ind', 'fmcg', [['Hindustan Unilever', 1933], ['ITC Limited', 1910]]),
  ...co('ind', 'manufacturing', [['Tata Motors', 1945], ['Mahindra & Mahindra', 1945]]),
  ...co('ind', 'oil_gas', [['Indian Oil Corporation', 1959], ['Oil and Natural Gas Corporation', 1956]]),
  /* Brazil: no pharma/healthcare/schools/universities/hotels/aviation/
     government/logistics/accounting/fmcg/manufacturing/oil_gas. */
  ...co('bra', 'pharma', [['EMS Pharma', 1964], ['Eurofarma', 1972]]),
  ...co('bra', 'healthcare', [['Rede D\'Or São Luiz', 1977], ['Hapvida', 1979]]),
  ...co('bra', 'schools', [['Colégio Bandeirantes', 1944], ['Graded School São Paulo', 1920]]),
  ...co('bra', 'universities', [['Universidade de São Paulo', 1934], ['Unicamp', 1966]]),
  ...co('bra', 'hotels', [['Hotel Fasano São Paulo'], ['Belmond Copacabana Palace', 1923]]),
  ...co('bra', 'aviation', [['LATAM Airlines Brasil', 1976], ['Gol Linhas Aéreas', 2001]]),
  ...co('bra', 'government', [['Banco Central do Brasil', 1964], ['Correios', 1969]]),
  ...co('bra', 'logistics', [['Rumo Logística'], ['Localiza', 1973]]),
  ...co('bra', 'accounting', [['EY Brazil'], ['BDO Brazil']]),
  ...co('bra', 'fmcg', [['Natura', 1969], ['Ambev', 1999]]),
  ...co('bra', 'manufacturing', [['Embraer', 1969], ['WEG', 1961]]),
  ...co('bra', 'oil_gas', [['Petrobras', 1953], ['Raízen', 2011]]),
  ...co('bra', 'tech', [['Nubank', 2013], ['iFood', 2011]]),
  /* Australia: no banking/pharma/healthcare/universities/aviation/
     government/logistics/accounting/fmcg/manufacturing/engineering. */
  ...co('aus', 'banking', [['Commonwealth Bank', 1911], ['Westpac', 1817], ['ANZ', 1835]]),
  ...co('aus', 'pharma', [['CSL', 1916], ['Mayne Pharma', 1845]]),
  ...co('aus', 'healthcare', [['Ramsay Health Care', 1964], ['Healthscope', 1985]]),
  ...co('aus', 'universities', [['University of Melbourne', 1853], ['UNSW Sydney', 1949]]),
  ...co('aus', 'aviation', [['Qantas', 1920], ['Virgin Australia', 2000]]),
  ...co('aus', 'government', [['Reserve Bank of Australia', 1960], ['Australia Post', 1809]]),
  ...co('aus', 'logistics', [['Toll Group', 1888], ['Linfox', 1956]]),
  ...co('aus', 'accounting', [['EY Australia'], ['Grant Thornton Australia']]),
  ...co('aus', 'fmcg', [['Woolworths Group', 1924], ['Bega Group', 1899]]),
  ...co('aus', 'manufacturing', [['BlueScope', 2002], ['Cochlear', 1981]]),
  ...co('aus', 'engineering', [['BHP', 1885], ['Rio Tinto', 1873]]),
  ...co('aus', 'tech', [['Atlassian', 2002], ['Canva', 2013]]),
  /* Singapore: no pharma/healthcare/schools/hotels/logistics/accounting/
     fmcg/manufacturing/architecture. */
  ...co('sgp', 'pharma', [['GSK Singapore'], ['MSD Singapore']]),
  ...co('sgp', 'healthcare', [['Raffles Medical Group', 1976], ['IHH Healthcare Singapore']]),
  ...co('sgp', 'schools', [['Raffles Institution', 1823], ['United World College of South East Asia', 1971]]),
  ...co('sgp', 'hotels', [['Raffles Hotel Singapore', 1887], ['Marina Bay Sands', 2010]]),
  ...co('sgp', 'logistics', [['PSA International', 1964], ['Singapore Post', 1858]]),
  ...co('sgp', 'accounting', [['EY Singapore'], ['BDO Singapore']]),
  ...co('sgp', 'fmcg', [['Fraser and Neave', 1883], ['Yeo Hiap Seng', 1900]]),
  ...co('sgp', 'manufacturing', [['Venture Corporation', 1984], ['Flextronics Singapore']]),
  ...co('sgp', 'architecture', [['DP Architects', 1967], ['WOHA', 1994]]),
  ...co('sgp', 'tech', [['Grab', 2012], ['Sea Group', 2009]]),
  /* Japan: no tech/pharma/healthcare/schools/universities/hotels/aviation/
     government/logistics/accounting/fmcg/engineering. */
  ...co('jpn', 'tech', [['Rakuten', 1997], ['Nintendo', 1889]]),
  ...co('jpn', 'pharma', [['Takeda', 1781], ['Astellas Pharma', 2005]]),
  ...co('jpn', 'healthcare', [['Tokushukai Medical Group', 1973], ['IMS Group']]),
  ...co('jpn', 'schools', [['Kaisei Academy', 1871], ['American School in Japan', 1902]]),
  ...co('jpn', 'universities', [['University of Tokyo', 1877], ['Kyoto University', 1897]]),
  ...co('jpn', 'hotels', [['Imperial Hotel Tokyo', 1890], ['Hoshino Resorts', 1904]]),
  ...co('jpn', 'aviation', [['All Nippon Airways', 1952], ['Japan Airlines', 1951]]),
  ...co('jpn', 'government', [['Bank of Japan', 1882], ['Japan Post', 1871]]),
  ...co('jpn', 'logistics', [['Yamato Transport', 1919], ['Nippon Express', 1937]]),
  ...co('jpn', 'accounting', [['EY Japan'], ['Deloitte Japan']]),
  ...co('jpn', 'fmcg', [['Kao Corporation', 1887], ['Shiseido', 1872]]),
  ...co('jpn', 'engineering', [['Mitsubishi Heavy Industries', 1884], ['Obayashi Corporation', 1892]]),
);

/* Housing: real district names; every price is modelled from the country's
   existing modest-apartment anchor, scaled by area and tier. */
const HOUSING_BASE = { che: 650000, swe: 3250000, tur: 7500000, aus: 650000, nld: 350000, fra: 350000, jpn: 45000000, ita: 250000, sgp: 900000, bra: 600000, ind: 8000000 };
const HOUSING_DISTRICTS = {
  che: [['Wiedikon', 'Zurich'], ['Eaux-Vives', 'Geneva'], ['Länggasse', 'Bern'], ['St. Alban', 'Basel']],
  swe: [['Södermalm', 'Stockholm'], ['Majorna', 'Gothenburg'], ['Möllevången', 'Malmö'], ['Luthagen', 'Uppsala']],
  tur: [['Kadıköy', 'Istanbul'], ['Beşiktaş', 'Istanbul'], ['Çankaya', 'Ankara'], ['Alsancak', 'Izmir']],
  aus: [['Fitzroy', 'Melbourne'], ['Newtown', 'Sydney'], ['West End', 'Brisbane'], ['Fremantle', 'Perth']],
  nld: [['Jordaan', 'Amsterdam'], ['Katendrecht', 'Rotterdam'], ['Lombok', 'Utrecht'], ['Strijp-S', 'Eindhoven']],
  fra: [['Le Marais', 'Paris'], ['Croix-Rousse', 'Lyon'], ['Le Panier', 'Marseille'], ['Saint-Cyprien', 'Toulouse']],
  jpn: [['Shimokitazawa', 'Tokyo'], ['Nakazakicho', 'Osaka'], ['Motomachi', 'Yokohama'], ['Sakae', 'Nagoya']],
  ita: [['Trastevere', 'Rome'], ['Brera', 'Milan'], ['San Salvario', 'Turin'], ['Vomero', 'Naples']],
  sgp: [['Tiong Bahru', 'Singapore'], ['Katong', 'Singapore'], ['Toa Payoh', 'Singapore'], ['Holland Village', 'Singapore']],
  bra: [['Pinheiros', 'São Paulo'], ['Botafogo', 'Rio de Janeiro'], ['Savassi', 'Belo Horizonte'], ['Moinhos de Vento', 'Porto Alegre']],
  ind: [['Indiranagar', 'Bengaluru'], ['Bandra West', 'Mumbai'], ['Hauz Khas', 'New Delhi'], ['Koregaon Park', 'Pune']],
};
export const EXTRA_HOUSING_E = Object.entries(HOUSING_DISTRICTS).flatMap(([country, districts]) =>
  districts.map(([name, city], i) => {
    const areaM2 = [68, 92, 118, 150][i];
    const tier = ['modest', 'standard', 'standard', 'upscale'][i];
    const price2026 = Math.round(HOUSING_BASE[country] * (areaM2 / 75) * [0.9, 1.1, 1.35, 1.8][i]);
    return {
      id: `e_hous_${country}_${i}`, name: `${name} apartment`, country, city,
      kind: 'apartment', areaM2, rooms: [2, 3, 3, 4][i], tier, price2026,
      monthlyRent2026: Math.round(price2026 / 300), monthlyService2026: Math.round(price2026 / 6000),
      offPlanAvailable: false, downPaymentPct: 0.2, installmentYears: 20,
      launchYear: 1960, prestige: 4 + i, happinessBoost: 1 + i,
      modelled: true, priceBasis: 'modelled',
    };
  }));

const dev = (country, rows) => rows.map(([name, city, founded]) => ({
  id: `e_dev_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, reputation: 4, listed: false, projects: [], modelled: true,
  ...(founded ? { founded } : { eraFrom: 1990 }),
}));
export const EXTRA_DEVELOPERS_E = [
  ...dev('che', [['Implenia', 'Zurich', 2006], ['Allreal', 'Zurich', 1970], ['PSP Swiss Property', 'Zurich', 1999]]),
  ...dev('swe', [['Skanska', 'Stockholm', 1887], ['JM', 'Stockholm', 1945], ['Peab', 'Förslöv', 1959]]),
  ...dev('tur', [['Emlak Konut', 'Istanbul', 1953], ['Sinpaş GYO', 'Istanbul'], ['Torunlar GYO', 'Istanbul']]),
  ...dev('deu', [['Vonovia', 'Bochum', 2001], ['LEG Immobilien', 'Düsseldorf'], ['Zech Group', 'Bremen']]),
  ...dev('can', [['Mattamy Homes', 'Toronto', 1978], ['Tridel', 'Toronto', 1934], ['Minto Group', 'Ottawa', 1955]]),
  ...dev('aus', [['Mirvac', 'Sydney', 1972], ['Stockland', 'Sydney', 1952], ['Meriton', 'Sydney', 1963]]),
  ...dev('nld', [['Heijmans', 'Rosmalen', 1923], ['BAM', 'Bunnik', 1869], ['AM', 'Utrecht']]),
  ...dev('fra', [['Nexity', 'Paris', 2000], ['Bouygues Immobilier', 'Paris'], ['Kaufman & Broad', 'Paris', 1968]]),
  ...dev('jpn', [['Mitsui Fudosan', 'Tokyo', 1941], ['Mitsubishi Estate', 'Tokyo', 1937], ['Sumitomo Realty', 'Tokyo', 1949]]),
  ...dev('ita', [['COIMA', 'Milan'], ['Hines Italy', 'Milan'], ['Prelios', 'Milan']]),
  ...dev('sgp', [['CapitaLand', 'Singapore', 2000], ['City Developments Limited', 'Singapore', 1963], ['UOL Group', 'Singapore', 1963]]),
  ...dev('bra', [['Cyrela', 'São Paulo', 1962], ['MRV', 'Belo Horizonte', 1979], ['Even', 'São Paulo', 2002]]),
  ...dev('ind', [['DLF', 'Gurgaon', 1946], ['Godrej Properties', 'Mumbai', 1990], ['Prestige Estates', 'Bengaluru', 1986]]),
];

/* --- Weak2 slice D (2026-12-20): country parity, second pass.
   Measured before this pack (catalogue rows, egy first for scale):
   egy 15 schools / 9 hospitals / 66 housing / 40 employer-pool rows in 19
   industries / 3 venues / 22 developers. The five slice-B countries
   (ind/bra/aus/sgp/jpn) already sit at 12 schools and 11 venues and are
   pinned there by their own test, so this pass lifts the other twelve:
   sau 6/5/23/22 in 9/3/6, uae 8/5/24/24 in 14/3/8, gbr 10/7/25/35 in
   14/3/2, usa 11/8/39/42 in 14/3/7, deu 10/5/12/23 in 8/3/3,
   can 9/5/13/14 in 5/3/3, nld 5/4/7/38 in 11/11/3, fra 10/8/7/23 in
   9/11/3, ita 6/4/7/33 in 12/11/3, che 7/6/7/74 in 23/11/5,
   swe 7/6/7/76 in 21/11/4, tur 7/6/7/74 in 21/11/5.
   Real institution, district, developer and employer names in each
   country's own cities; a founding year only where well established,
   otherwise the row is undated and era-gated to 1990 like every other
   depth row. Tuition, quality, cost multipliers and housing prices are
   MODELLED (modelled:true / priceBasis:'modelled'), in local currency,
   scaled from each country's existing anchors — never sourced figures. */
const TUITION_D = {
  sau: { private: 45000, international: 80000 }, uae: { private: 55000, international: 90000 },
  gbr: { private: 18000, international: 32000 }, usa: { private: 22000, international: 38000 },
  deu: { private: 8000, international: 18000 }, can: { private: 18000, international: 32000 },
  nld: { private: 9000, international: 20000 }, fra: { private: 7000, international: 18000 },
  ita: { private: 7000, international: 16000 }, che: { private: 25000, international: 60000 },
  swe: { private: 30000, international: 180000 }, tur: { private: 450000, international: 900000 },
};
const schoolD = (country, rows) => rows.map(([name, city, tier, founded]) => ({
  id: `d_sch_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, tier,
  annualTuition2026: tier === 'state' ? 0 : TUITION_D[country][tier],
  academicBoost: tier === 'international' ? 1.15 : tier === 'private' ? 1.08 : 1,
  modelled: true, ...(founded ? { founded } : { eraFrom: 1990 }),
}));
EXTRA_SCHOOLS_E.push(
  ...schoolD('sau', [
    ['Al Tarbiyah Al Namouthajiyah Schools', 'Riyadh', 'private', 1958],
    ['Manarat Riyadh Schools', 'Riyadh', 'private', 1979],
    ['Al Rowad International Schools', 'Riyadh', 'international'],
    ['British International School of Jeddah', 'Jeddah', 'international', 1977],
    ['Jeddah Knowledge International School', 'Jeddah', 'international'],
    ['Al Hussan International School', 'Dammam', 'international'],
    ['Dhahran High School', 'Khobar', 'international'],
    ['Al Manarat Al Madinah Schools', 'Medina', 'private'],
    ['Al Andalus Private Schools', 'Mecca', 'private'],
  ]),
  ...schoolD('uae', [
    ['Sharjah English School', 'Sharjah', 'private', 1974],
    ['Al Ain English Speaking School', 'Al Ain', 'private'],
    ['Repton School Dubai', 'Dubai', 'private', 2007],
    ['Cranleigh Abu Dhabi', 'Abu Dhabi', 'private', 2014],
    ['GEMS Wellington Academy', 'Dubai', 'private'],
    ['Ajman Academy', 'Ajman', 'private'],
  ]),
  ...schoolD('gbr', [
    ['William Hulme’s Grammar School', 'Manchester', 'private', 1887],
    ['University of Birmingham School', 'Birmingham', 'state', 2015],
    ['Bristol Grammar School', 'Bristol', 'private', 1532],
    ["George Heriot's School", 'Edinburgh', 'private', 1628],
  ]),
  ...schoolD('usa', [
    ['Boston Latin School', 'Boston', 'state', 1635],
    ['Lowell High School', 'San Francisco', 'state', 1856],
    ['Bellaire High School', 'Houston', 'state', 1955],
    ['Walter Payton College Prep', 'Chicago', 'state', 2000],
  ]),
  ...schoolD('deu', [
    ['Gelehrtenschule des Johanneums', 'Hamburg', 'state', 1529],
    ['Eberhard-Ludwigs-Gymnasium', 'Stuttgart', 'state', 1686],
    ['Canisius-Kolleg', 'Berlin', 'private', 1925],
    ['Max-Planck-Gymnasium', 'Munich', 'state'],
    ['Goethe-Gymnasium', 'Frankfurt', 'state'],
  ]),
  ...schoolD('can', [
    ['Jarvis Collegiate Institute', 'Toronto', 'state', 1807],
    ['Lisgar Collegiate Institute', 'Ottawa', 'state', 1843],
    ['Western Canada High School', 'Calgary', 'state', 1903],
    ['Collège Jean-de-Brébeuf', 'Montreal', 'private', 1928],
    ['West Vancouver Secondary School', 'Vancouver', 'state'],
  ]),
  ...schoolD('nld', [
    ['Erasmiaans Gymnasium', 'Rotterdam', 'state', 1328],
    ['Amsterdams Lyceum', 'Amsterdam', 'state', 1917],
    ['Vossius Gymnasium', 'Amsterdam', 'state', 1926],
    ['Bonifatiuscollege', 'Utrecht', 'state'],
    ['Stedelijk College Eindhoven', 'Eindhoven', 'state'],
    ['Wolfert van Borselen', 'Rotterdam', 'state'],
    ['International School Eindhoven', 'Eindhoven', 'international'],
    ['British School of Amsterdam', 'Amsterdam', 'international'],
  ]),
  ...schoolD('fra', [
    ['Lycée Thiers', 'Marseille', 'state', 1802],
    ['Lycée Condorcet', 'Paris', 'state', 1803],
    ['Lycée du Parc', 'Lyon', 'state'],
    ['Lycée Pierre-de-Fermat', 'Toulouse', 'state'],
  ]),
  ...schoolD('ita', [
    ['Liceo Classico Ennio Quirino Visconti', 'Rome', 'state', 1871],
    ['American Overseas School of Rome', 'Rome', 'international', 1947],
    ['International School of Milan', 'Milan', 'international', 1958],
    ['Liceo Ginnasio Giovanni Berchet', 'Milan', 'state'],
    ['Liceo Classico Marco Minghetti', 'Bologna', 'state'],
    ['Liceo Scientifico Augusto Righi', 'Bologna', 'state'],
    ['Liceo Classico Vittorio Alfieri', 'Turin', 'state'],
  ]),
  ...schoolD('che', [
    ['Gymnase de la Cité', 'Lausanne', 'state'],
    ['Aiglon College', 'Villars-sur-Ollon', 'private', 1949],
    ['Kantonsschule Enge', 'Zurich', 'state'],
    ['Collège de Saussure', 'Geneva', 'state'],
    ['Gymnasium Neufeld', 'Bern', 'state'],
    ['Gymnasium Leonhard', 'Basel', 'state'],
  ]),
  ...schoolD('swe', [
    ['Katedralskolan', 'Uppsala', 'state', 1246],
    ['Malmö Borgarskola', 'Malmö', 'state'],
    ['Viktor Rydberg Gymnasium', 'Stockholm', 'private'],
    ['Polhemsgymnasiet', 'Gothenburg', 'state'],
    ['Dragonskolan', 'Umeå', 'state'],
    ['British International School of Stockholm', 'Stockholm', 'international'],
  ]),
  ...schoolD('tur', [
    ['Notre Dame de Sion', 'Istanbul', 'private', 1856],
    ['Saint-Joseph French High School', 'Istanbul', 'private', 1870],
    ['Bursa Anadolu Lisesi', 'Bursa', 'state'],
    ['Ankara Atatürk Lisesi', 'Ankara', 'state', 1886],
    ['İzmir Atatürk Lisesi', 'Izmir', 'state', 1888],
    ['Antalya Lisesi', 'Antalya', 'state'],
  ]),
);

const HOSPITAL_MODEL_D = {
  sau: { public: { quality: 82, costMult: 0.35 }, private: { quality: 88, costMult: 1.2 } },
  uae: { public: { quality: 84, costMult: 0.4 }, private: { quality: 90, costMult: 1.3 } },
  gbr: { public: { quality: 86, costMult: 0.3 }, private: { quality: 88, costMult: 1.4 } },
  usa: { public: { quality: 85, costMult: 0.8 }, private: { quality: 92, costMult: 1.5 } },
  deu: { public: { quality: 90, costMult: 0.4 }, private: { quality: 89, costMult: 1.1 } },
  can: { public: { quality: 88, costMult: 0.35 }, private: { quality: 87, costMult: 1.2 } },
  nld: { public: { quality: 90, costMult: 0.4 }, private: { quality: 88, costMult: 1.1 } },
  fra: { public: { quality: 89, costMult: 0.35 }, private: { quality: 87, costMult: 1.1 } },
  ita: { public: { quality: 84, costMult: 0.35 }, private: { quality: 88, costMult: 1.2 } },
  che: { public: { quality: 93, costMult: 0.5 }, private: { quality: 94, costMult: 1.4 } },
  swe: { public: { quality: 91, costMult: 0.35 }, private: { quality: 89, costMult: 1.1 } },
  tur: { public: { quality: 82, costMult: 0.35 }, private: { quality: 88, costMult: 1.1 } },
};
const hospD = (country, rows) => rows.map(([name, city, founded, sector = 'public']) => ({
  id: `d_hosp_${country}_${(name+' '+city).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
  name, country, city, sector, ...HOSPITAL_MODEL_D[country][sector], modelled: true,
  ...(founded ? { founded } : { eraFrom: 1990 }),
}));
EXTRA_HOSPITALS_E.push(
  ...hospD('sau', [
    ['King Abdulaziz Medical City', 'Riyadh'],
    ['King Fahd Hospital', 'Jeddah'],
    ['King Fahd Specialist Hospital', 'Dammam'],
    ['Al Noor Specialist Hospital', 'Mecca'],
    ['King Fahd Hospital', 'Medina'],
  ]),
  ...hospD('uae', [
    ['Latifa Hospital', 'Dubai'],
    ['Sheikh Khalifa Medical City', 'Abu Dhabi'],
    ['Al Qassimi Hospital', 'Sharjah'],
    ['Tawam Hospital', 'Al Ain'],
    ['Thumbay Hospital', 'Ajman', null, 'private'],
  ]),
  ...hospD('gbr', [
    ['Royal Infirmary of Edinburgh', 'Edinburgh', 1729],
    ['Bristol Royal Infirmary', 'Bristol', 1735],
    ['Manchester Royal Infirmary', 'Manchester'],
    ['Queen Elizabeth Hospital Birmingham', 'Birmingham', 2010],
  ]),
  ...hospD('usa', [
    ['Houston Methodist Hospital', 'Houston', 1919, 'private'],
    ['Northwestern Memorial Hospital', 'Chicago', null, 'private'],
    ['Boston Medical Center', 'Boston'],
  ]),
  ...hospD('deu', [
    ['Universitätsklinikum Frankfurt', 'Frankfurt', 1914],
    ['Vivantes Klinikum Neukölln', 'Berlin'],
    ['LMU Klinikum', 'Munich'],
    ['Asklepios Klinik Altona', 'Hamburg', null, 'private'],
    ['Klinikum Stuttgart', 'Stuttgart'],
  ]),
  ...hospD('can', [
    ["St. Michael's Hospital", 'Toronto', 1892],
    ['Foothills Medical Centre', 'Calgary', 1966],
    ["BC Children's Hospital", 'Vancouver'],
    ['McGill University Health Centre', 'Montreal'],
    ['The Ottawa Hospital', 'Ottawa'],
  ]),
  ...hospD('nld', [
    ['OLVG', 'Amsterdam', 1898],
    ['Antoni van Leeuwenhoek', 'Amsterdam', 1913],
    ['Maasstad Hospital', 'Rotterdam'],
    ['Catharina Hospital', 'Eindhoven'],
    ['Diakonessenhuis', 'Utrecht'],
    ['Reinier de Graaf Hospital', 'Delft'],
  ]),
  ...hospD('fra', [
    ['Hôpital Édouard-Herriot', 'Lyon', 1933],
    ['Hôpital de la Timone', 'Marseille'],
    ['Hôpital Privé Jean Mermoz', 'Lyon', null, 'private'],
  ]),
  ...hospD('ita', [
    ['Ospedale Cardarelli', 'Naples', 1934],
    ['Istituto Europeo di Oncologia', 'Milan', 1994, 'private'],
    ['Policlinico Umberto I', 'Rome'],
    ['Ospedale San Camillo', 'Rome'],
    ['Ospedale Molinette', 'Turin'],
    ["Policlinico Sant'Orsola", 'Bologna'],
  ]),
  ...hospD('che', [
    ['Clinique de La Source', 'Lausanne', 1891, 'private'],
    ['Universitätsspital Basel', 'Basel'],
    ['Clinique Générale-Beaulieu', 'Geneva', null, 'private'],
    ['Lindenhofspital', 'Bern', null, 'private'],
  ]),
  ...hospD('swe', [
    ['Södersjukhuset', 'Stockholm', 1944],
    ['Danderyd Hospital', 'Stockholm'],
    ["Capio St Göran's Hospital", 'Stockholm', null, 'private'],
    ['Aleris', 'Stockholm', null, 'private'],
  ]),
  ...hospD('tur', [
    ['Ankara Numune Hospital', 'Ankara', 1881],
    ['Istanbul University Cerrahpaşa Hospital', 'Istanbul'],
    ['Dokuz Eylül University Hospital', 'Izmir'],
    ['Bursa Uludağ University Hospital', 'Bursa'],
    ['Akdeniz University Hospital', 'Antalya'],
  ]),
);

/* Employers/business names: one real firm in each industry the pool never
   had for that country, a second where the pool still sat under Egypt's
   40 rows. Founded years only where well established. */
EXTRA_COMPANIES_E.push(
  ...co('sau', 'retail', [['Al Othaim Markets', 1956], ['Panda Retail Company', 1978]]),
  ...co('sau', 'fmcg', [['Savola Group', 1979]]),
  ...co('sau', 'pharma', [['SPIMACO', 1986]]),
  ...co('sau', 'healthcare', [['Dr. Sulaiman Al Habib Medical Group', 1995]]),
  ...co('sau', 'manufacturing', [['Saudi Ceramics', 1977]]),
  ...co('sau', 'law', [['Law Firm of Salah Al-Hejailan']]),
  ...co('sau', 'consulting', [['PwC Saudi Arabia']]),
  ...co('sau', 'accounting', [['KPMG Saudi Arabia']]),
  ...co('sau', 'hospitals', [['King Faisal Specialist Hospital', 1975]]),
  ...co('sau', 'schools', [['British International School Riyadh']]),
  ...co('sau', 'hotels', [['Four Seasons Hotel Riyadh']]),
  ...co('sau', 'media', [['Arab News', 1975]]),
  ...co('sau', 'telecom', [['stc (Saudi Telecom)', 1998], ['Mobily', 2004]]),
  ...co('sau', 'government', [['Saudi Central Bank', 1952]]),
  ...co('sau', 'architecture', [['Omrania', 1973]]),
  ...co('sau', 'logistics', [['Bahri', 1978]]),
  ...co('uae', 'fmcg', [['Almarai UAE']]),
  ...co('uae', 'tech', [['Careem', 2012], ['Property Finder', 2005]]),
  ...co('uae', 'pharma', [['Julphar', 1980]]),
  ...co('uae', 'healthcare', [['Mediclinic Middle East']]),
  ...co('uae', 'manufacturing', [['Emirates Global Aluminium', 2013]]),
  ...co('uae', 'law', [['Al Tamimi & Co', 1989]]),
  ...co('uae', 'consulting', [['PwC Middle East']]),
  ...co('uae', 'accounting', [['KPMG Lower Gulf']]),
  ...co('uae', 'hospitals', [['Rashid Hospital', 1973]]),
  ...co('uae', 'universities', [['University of Sharjah', 1997], ['Khalifa University', 2007]]),
  ...co('uae', 'aviation', [['Emirates Airline', 1985], ['Etihad Airways', 2003]]),
  ...co('uae', 'media', [['Gulf News', 1978]]),
  ...co('uae', 'architecture', [['KEO International Consultants', 1964]]),
  ...co('gbr', 'pharma', [['AstraZeneca', 1999]]),
  ...co('gbr', 'healthcare', [['Bupa', 1947]]),
  ...co('gbr', 'manufacturing', [['BAE Systems', 1999]]),
  ...co('gbr', 'consulting', [['PwC UK']]),
  ...co('gbr', 'accounting', [['KPMG UK']]),
  ...co('gbr', 'aviation', [['British Airways', 1974]]),
  ...co('gbr', 'telecom', [['BT Group', 1846]]),
  ...co('gbr', 'government', [['HM Treasury']]),
  ...co('gbr', 'architecture', [['Foster + Partners', 1967]]),
  ...co('gbr', 'logistics', [['Royal Mail', 1516]]),
  ...co('gbr', 'oil_gas', [['BP', 1909]]),
  ...co('usa', 'retail', [['Walmart', 1962]]),
  ...co('usa', 'pharma', [['Pfizer', 1849]]),
  ...co('usa', 'healthcare', [['UnitedHealth Group', 1977]]),
  ...co('usa', 'manufacturing', [['Caterpillar', 1925]]),
  ...co('usa', 'telecom', [['Verizon', 1983]]),
  ...co('usa', 'government', [['Federal Reserve', 1913]]),
  ...co('usa', 'architecture', [['Gensler', 1965]]),
  ...co('usa', 'logistics', [['FedEx', 1971]]),
  ...co('usa', 'oil_gas', [['ExxonMobil', 1999]]),
  ...co('deu', 'retail', [['ALDI', 1946], ['EDEKA', 1898], ['Lidl', 1973]]),
  ...co('deu', 'healthcare', [['Helios Kliniken', 1994]]),
  ...co('deu', 'manufacturing', [['Thyssenkrupp', 1999]]),
  ...co('deu', 'law', [['Hengeler Mueller']]),
  ...co('deu', 'consulting', [['PwC Germany']]),
  ...co('deu', 'accounting', [['KPMG Germany']]),
  ...co('deu', 'schools', [['Schule Schloss Salem', 1920]]),
  ...co('deu', 'hotels', [['Adlon Kempinski Berlin', 1907]]),
  ...co('deu', 'aviation', [['Lufthansa', 1953]]),
  ...co('deu', 'media', [['ARD', 1950]]),
  ...co('deu', 'telecom', [['Deutsche Telekom', 1995]]),
  ...co('deu', 'government', [['Deutsche Bundesbank', 1957]]),
  ...co('deu', 'architecture', [['gmp Architekten', 1965]]),
  ...co('deu', 'logistics', [['DHL Group', 1969]]),
  ...co('deu', 'oil_gas', [['Wintershall Dea', 2019]]),
  ...co('can', 'retail', [['Loblaw Companies', 1919], ['Canadian Tire', 1922]]),
  ...co('can', 'fmcg', [['Maple Leaf Foods', 1927], ['Saputo', 1954]]),
  ...co('can', 'pharma', [['Apotex', 1974]]),
  ...co('can', 'healthcare', [['LifeLabs']]),
  ...co('can', 'manufacturing', [['Magna International', 1957], ['Linamar', 1966]]),
  ...co('can', 'law', [['Blake Cassels', 1856], ['Osler Hoskin', 1862]]),
  ...co('can', 'consulting', [['Deloitte Canada']]),
  ...co('can', 'accounting', [['KPMG Canada'], ['EY Canada']]),
  ...co('can', 'schools', [['Upper Canada College', 1829]]),
  ...co('can', 'hotels', [['Fairmont Hotels', 1907], ['Four Seasons Hotels', 1960]]),
  ...co('can', 'aviation', [['Air Canada', 1937], ['WestJet', 1996]]),
  ...co('can', 'media', [['CBC', 1936], ['Rogers Communications', 1960]]),
  ...co('can', 'telecom', [['Bell Canada', 1880], ['Telus', 1990]]),
  ...co('can', 'government', [['Bank of Canada', 1934]]),
  ...co('can', 'architecture', [['Diamond Schmitt Architects']]),
  ...co('can', 'logistics', [['Canadian National Railway', 1919]]),
  ...co('can', 'oil_gas', [['Suncor Energy', 1919]]),
  ...co('nld', 'fmcg', [['FrieslandCampina', 2008]]),
  ...co('nld', 'pharma', [['Astellas Pharma Netherlands']]),
  ...co('nld', 'healthcare', [['Bergman Clinics']]),
  ...co('nld', 'accounting', [['KPMG Netherlands']]),
  ...co('nld', 'schools', [['Barlaeus Gymnasium', 1885]]),
  ...co('nld', 'hotels', [['Hotel Okura Amsterdam', 1971]]),
  ...co('nld', 'aviation', [['KLM', 1919]]),
  ...co('nld', 'government', [['De Nederlandsche Bank', 1814]]),
  ...co('nld', 'architecture', [['OMA', 1975]]),
  ...co('nld', 'logistics', [['Port of Rotterdam Authority']]),
  ...co('nld', 'oil_gas', [['Shell', 1907]]),
  ...co('fra', 'fmcg', [['Danone', 1919], ["L'Oréal", 1909]]),
  ...co('fra', 'banking', [['BNP Paribas', 1848], ['Société Générale', 1864], ['Crédit Agricole', 1894]]),
  ...co('fra', 'consulting', [['EY France']]),
  ...co('fra', 'pharma', [['Sanofi', 1973]]),
  ...co('fra', 'healthcare', [['Ramsay Santé']]),
  ...co('fra', 'manufacturing', [['Airbus', 1970]]),
  ...co('fra', 'accounting', [['KPMG France']]),
  ...co('fra', 'schools', [['Lycée Louis-le-Grand', 1563]]),
  ...co('fra', 'universities', [['Sorbonne', 1257]]),
  ...co('fra', 'aviation', [['Air France', 1933]]),
  ...co('fra', 'government', [['Banque de France', 1800]]),
  ...co('fra', 'architecture', [['Ateliers Jean Nouvel']]),
  ...co('fra', 'logistics', [['SNCF', 1938]]),
  ...co('fra', 'oil_gas', [['TotalEnergies', 1924]]),
  ...co('ita', 'tech', [['Reply', 1996]]),
  ...co('ita', 'pharma', [['Menarini', 1886]]),
  ...co('ita', 'healthcare', [['Humanitas', 1989]]),
  ...co('ita', 'accounting', [['KPMG Italy']]),
  ...co('ita', 'schools', [['Istituto Leone XIII', 1893]]),
  ...co('ita', 'aviation', [['ITA Airways', 2020]]),
  ...co('ita', 'government', [['Banca d’Italia', 1893]]),
  ...co('ita', 'architecture', [['Renzo Piano Building Workshop', 1981]]),
  ...co('ita', 'logistics', [['Ferrovie dello Stato Italiane', 1905]]),
  ...co('ita', 'oil_gas', [['Eni', 1953]]),
);

/* Property: real district names in each country's own cities, priced
   modelled from the country's modest-apartment anchor like the slice-E
   housing rows. Districts are long-established quarters, so the rows
   carry the same 1960 launch gate as the slice-E districts. */
const HOUSING_BASE_D = { sau: 900000, uae: 1400000, gbr: 550000, usa: 600000, deu: 600000, can: 700000,
  nld: 550000, fra: 650000, ita: 450000, che: 800000,
  swe: 4200000, tur: 10000000, aus: HOUSING_BASE.aus, jpn: HOUSING_BASE.jpn,
  sgp: HOUSING_BASE.sgp, bra: HOUSING_BASE.bra, ind: HOUSING_BASE.ind };
const HOUSING_DISTRICTS_D = {
  sau: [['Al Faisaliah', 'Dammam'], ['Obhur', 'Jeddah'], ['Al Khobar Corniche', 'Khobar'], ['Al Nakheel', 'Riyadh'], ['Al Awali', 'Mecca'], ['Quba', 'Medina']],
  uae: [['Jumeirah', 'Dubai'], ['Khalifa City', 'Abu Dhabi'], ['Al Jurf', 'Ajman'], ['Al Mutaredh', 'Al Ain']],
  gbr: [['Moseley', 'Birmingham'], ['Chorlton', 'Manchester'], ['Leith', 'Edinburgh'], ['Islington', 'London'], ['Clifton', 'Bristol'], ['Mill Road', 'Cambridge']],
  usa: [['Logan Square', 'Chicago'], ['Montrose', 'Houston'], ['Bernal Heights', 'San Francisco'], ['Jamaica Plain', 'Boston']],
  deu: [['Prenzlauer Berg', 'Berlin'], ['Haidhausen', 'Munich'], ['Bornheim', 'Frankfurt'], ['Eimsbüttel', 'Hamburg'], ['Stuttgart-West', 'Stuttgart'], ['Charlottenburg', 'Berlin'], ['Sendling', 'Munich'], ['Altona', 'Hamburg']],
  can: [['Leslieville', 'Toronto'], ['Mount Pleasant', 'Vancouver'], ['Verdun', 'Montreal'], ['The Glebe', 'Ottawa'], ['Kerrisdale', 'Vancouver'], ['Roncesvalles', 'Toronto'], ['Hochelaga-Maisonneuve', 'Montreal'], ['Inglewood', 'Calgary']],
  nld: [['De Pijp', 'Amsterdam'], ['Kralingen', 'Rotterdam'], ['Woensel', 'Eindhoven'], ['Wittevrouwen', 'Utrecht'], ['Amsterdam-Oost', 'Amsterdam'], ['Hillegersberg', 'Rotterdam'], ['Gestel', 'Eindhoven'], ['Tuindorp', 'Utrecht']],
  fra: [['Batignolles', 'Paris'], ['Montchat', 'Lyon'], ['Vauban', 'Marseille'], ['Saint-Michel', 'Toulouse'], ['Belleville', 'Paris'], ['La Guillotière', 'Lyon'], ['Endoume', 'Marseille'], ['Les Minimes', 'Toulouse']],
  ita: [['Monteverde', 'Rome'], ['Isola', 'Milan'], ['Crocetta', 'Turin'], ['Santo Stefano', 'Bologna'], ['Chiaia', 'Naples'], ['Ostiense', 'Rome'], ['Navigli', 'Milan'], ['San Donato', 'Turin']],
  che: [['Aussersihl', 'Zurich'], ['Plainpalais', 'Geneva'], ['Breitenrain', 'Bern'], ['Gundeldingen', 'Basel'], ['Sous-Gare', 'Lausanne'], ['Wipkingen', 'Zurich'], ['Carouge', 'Geneva'], ['Kirchenfeld', 'Bern']],
  swe: [['Vasastan', 'Stockholm'], ['Haga', 'Gothenburg'], ['Limhamn', 'Malmö'], ['Fålhagen', 'Uppsala'], ['Teg', 'Umeå'], ['Kungsholmen', 'Stockholm'], ['Linnéstaden', 'Gothenburg'], ['Kirseberg', 'Malmö']],
  tur: [['Moda', 'Istanbul'], ['Ümitköy', 'Ankara'], ['Karşıyaka', 'Izmir'], ['Nilüfer', 'Bursa'], ['Muratpaşa', 'Antalya'], ['Balat', 'Istanbul'], ['Ayrancı', 'Ankara'], ['Bornova', 'Izmir']],
  /* The slice-B five kept slice-E's four district rows (7 housing
     total, the thinnest left); same treatment, their schools and
     venues stay at the slice-B pins. */
  aus: [['Glebe', 'Sydney'], ['Carlton', 'Melbourne'], ['Paddington', 'Brisbane'], ['Subiaco', 'Perth'], ['Surry Hills', 'Sydney'], ['Northcote', 'Melbourne'], ['New Farm', 'Brisbane'], ['Leederville', 'Perth']],
  jpn: [['Koenji', 'Tokyo'], ['Tenjinbashi', 'Osaka'], ['Kannai', 'Yokohama'], ['Fushimi', 'Kyoto'], ['Nakameguro', 'Tokyo'], ['Umeda', 'Osaka'], ['Yamate', 'Yokohama'], ['Arashiyama', 'Kyoto']],
  sgp: [['Bukit Timah', 'Singapore'], ['Marine Parade', 'Singapore'], ['Bishan', 'Singapore'], ['Queenstown', 'Singapore'], ['Clementi', 'Singapore'], ['Bedok', 'Singapore'], ['Ang Mo Kio', 'Singapore'], ['Serangoon', 'Singapore']],
  bra: [['Vila Madalena', 'São Paulo'], ['Copacabana', 'Rio de Janeiro'], ['Batel', 'Curitiba'], ['Asa Sul', 'Brasília'], ['Moema', 'São Paulo'], ['Leblon', 'Rio de Janeiro'], ['Água Verde', 'Curitiba'], ['Asa Norte', 'Brasília']],
  ind: [['Koramangala', 'Bengaluru'], ['Powai', 'Mumbai'], ['Saket', 'Delhi NCR'], ['Jubilee Hills', 'Hyderabad'], ['Baner', 'Pune'], ['Whitefield', 'Bengaluru'], ['Andheri West', 'Mumbai'], ['Rohini', 'Delhi NCR']],
};
EXTRA_HOUSING_E.push(...Object.entries(HOUSING_DISTRICTS_D).flatMap(([country, districts]) =>
  districts.map(([name, city], i) => {
    const areaM2 = [62, 84, 105, 132][i % 4];
    const tier = ['modest', 'standard', 'standard', 'upscale'][i % 4];
    const price2026 = Math.round(HOUSING_BASE_D[country] * (areaM2 / 75) * [0.85, 1.05, 1.3, 1.75][i % 4]);
    return {
      id: `d_hous_${country}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
      name: `${name} apartment`, country, city,
      kind: 'apartment', areaM2, rooms: [2, 3, 3, 4][i % 4], tier, price2026,
      monthlyRent2026: Math.round(price2026 / 300), monthlyService2026: Math.round(price2026 / 6000),
      offPlanAvailable: false, downPaymentPct: 0.2, installmentYears: 20,
      launchYear: 1960, prestige: 4 + (i % 4), happinessBoost: 1 + (i % 4),
      modelled: true, priceBasis: 'modelled',
    };
  })));

/* Developers (property business names): Egypt lists 22, the UK listed 2. */
EXTRA_DEVELOPERS_E.push(
  ...dev('sau', [['Jabal Omar Development', 'Mecca'], ['Rua Al Madinah', 'Medina'], ['New Murabba', 'Riyadh']]),
  ...dev('uae', [['Arada', 'Sharjah'], ['Alef Group', 'Sharjah'], ['Imkan', 'Abu Dhabi']]),
  ...dev('gbr', [['Persimmon', 'York', 1972], ['Redrow', 'Flintshire', 1974], ['Crest Nicholson', 'Chertsey', 1963], ['Taylor Wimpey', 'High Wycombe', 2007]]),
  ...dev('usa', [['D.R. Horton', 'Arlington', 1978], ['PulteGroup', 'Atlanta', 1950], ['Brookfield Properties', 'New York']]),
  ...dev('deu', [['TAG Immobilien', 'Hamburg', 1882], ['Instone Real Estate', 'Essen'], ['Aroundtown', 'Berlin']]),
  ...dev('can', [['Concord Pacific', 'Vancouver'], ['Westbank', 'Vancouver'], ['RioCan', 'Toronto']]),
  ...dev('nld', [['Dura Vermeer', 'Rotterdam', 1855], ['BPD', 'Amsterdam'], ['Synchroon', 'Utrecht']]),
  ...dev('fra', [['Altarea', 'Paris'], ['Icade', 'Issy-les-Moulineaux'], ['Covivio', 'Paris']]),
  ...dev('ita', [['Risanamento', 'Milan'], ['Brioschi', 'Milan'], ['Abitare In', 'Milan']]),
  ...dev('che', [['Halter', 'Zurich'], ['Losinger Marazzi', 'Bern'], ['Steiner', 'Zurich']]),
  ...dev('swe', [['HSB', 'Stockholm', 1923], ['Riksbyggen', 'Stockholm', 1940], ['ByggVesta', 'Stockholm']]),
  ...dev('tur', [['DAP Yapı', 'Istanbul'], ['NEF', 'Istanbul'], ['Sur Yapı', 'Istanbul']]),
  ...dev('aus', [['Lendlease', 'Sydney', 1958], ['Charter Hall', 'Sydney'], ['Dexus', 'Sydney']]),
  ...dev('jpn', [['Daiwa House', 'Osaka', 1955], ['Tokyu Land', 'Tokyo'], ['Nomura Real Estate', 'Tokyo']]),
  ...dev('sgp', [['Wing Tai', 'Singapore'], ['Hong Leong Holdings', 'Singapore'], ['Frasers Property', 'Singapore']]),
  ...dev('bra', [['Gafisa', 'São Paulo'], ['Tenda', 'São Paulo'], ['Direcional', 'Belo Horizonte']]),
  ...dev('ind', [['Brigade Group', 'Bengaluru', 1986], ['Lodha Group', 'Mumbai'], ['Oberoi Realty', 'Mumbai']]),
);

/* --- Weak19 slice D (2026-12-22): thin-country parity/era, third pass.
   Catalogue mentions still ran egy/usa/sau far ahead of ind/sgp/bra/aus/
   nld/jpn/swe, and the distribution showed why: schools 12-13 against
   Egypt's 15 (3 of them generic placeholders in ind/sgp/bra/aus/jpn/nld),
   hospitals 9-11 against 9 but with 2 generic rows in the slice-B five,
   and employer pools whose missing industries (architecture in ind/bra,
   oil_gas in sgp/aus/jpn/swe, both in aus/jpn) left whole tracks with no
   local firm at all. This pack lifts the seven thin countries to 15
   schools and 12 hospitals and adds six dated real employers each, in
   the industries each pool lacked or held only once, so every one of the
   seven reaches 22 industries. Egypt is not grown. A founding year is
   written only where it is well established; undated rows keep the
   eraFrom 1990 gate (schools/hospitals) or stay off pre-1990 boards
   (employers). Tuition, quality and cost multipliers are MODELLED in
   local currency, anchored to each country's existing rows. --- */
const TUITION_W19 = {
  ind: { private: 180000, international: 900000 },
  sgp: { private: 15000, international: 45000 },
  bra: { private: 60000, international: 120000 },
  aus: { private: 35000, international: 45000 },
  nld: { private: 9000, international: 20000 },
  jpn: { private: 1200000, international: 2500000 },
  swe: { private: 30000, international: 180000 },
};
const slugW19 = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const schoolW19 = (country, rows) => rows.map(([name, city, tier, founded]) => ({
  id: `w19_sch_${country}_${slugW19(name)}`,
  name, country, city, tier,
  annualTuition2026: tier === 'state' ? 0 : TUITION_W19[country][tier],
  academicBoost: tier === 'international' ? 1.15 : tier === 'private' ? 1.08 : 1,
  modelled: true, ...(founded ? { founded } : { eraFrom: 1990 }),
}));
EXTRA_SCHOOLS_E.push(
  ...schoolW19('ind', [
    ["The Bishop's School", 'Pune', 'private', 1864],
    ['Hyderabad Public School', 'Hyderabad', 'private', 1923],
    ['American School of Bombay', 'Mumbai', 'international', 1981],
  ]),
  ...schoolW19('sgp', [
    ['Victoria School', 'Singapore', 'state', 1876],
    ["Raffles Girls' School", 'Singapore', 'state', 1844],
    ['German European School Singapore', 'Singapore', 'international', 1971],
  ]),
  ...schoolW19('bra', [
    ['Colégio São Luís', 'São Paulo', 'private', 1867],
    ['Colégio Santa Cruz', 'São Paulo', 'private', 1952],
    ['Colégio Estadual do Paraná', 'Curitiba', 'state', 1846],
  ]),
  ...schoolW19('aus', [
    ['Scotch College', 'Melbourne', 'private', 1851],
    ['Brisbane Grammar School', 'Brisbane', 'private', 1868],
    ['James Ruse Agricultural High School', 'Sydney', 'state', 1959],
  ]),
  ...schoolW19('nld', [
    ['Gymnasium Haganum', 'The Hague', 'state', 1838],
    ['International School of The Hague', 'The Hague', 'international'],
  ]),
  ...schoolW19('jpn', [
    ['Azabu High School', 'Tokyo', 'private', 1895],
    ['Nada High School', 'Kobe', 'private', 1927],
    ['Osaka Prefectural Tennoji High School', 'Osaka', 'state', 1896],
  ]),
  ...schoolW19('swe', [
    ['Katedralskolan', 'Lund', 'state', 1085],
    ['Franska Skolan', 'Stockholm', 'private', 1862],
  ]),
);
const HOSPITAL_MODEL_W19 = {
  ind: { public: { quality: 72, costMult: 0.3 }, private: { quality: 88, costMult: 1.2 } },
  sgp: { public: { quality: 92, costMult: 0.45 }, private: { quality: 94, costMult: 1.3 } },
  bra: { public: { quality: 74, costMult: 0.35 }, private: { quality: 90, costMult: 1.2 } },
  aus: { public: { quality: 88, costMult: 0.4 }, private: { quality: 90, costMult: 1.1 } },
  nld: { public: { quality: 90, costMult: 0.4 }, private: { quality: 88, costMult: 1.1 } },
  jpn: { public: { quality: 90, costMult: 0.4 }, private: { quality: 91, costMult: 1.1 } },
  swe: { public: { quality: 91, costMult: 0.35 }, private: { quality: 89, costMult: 1.1 } },
};
const hospW19 = (country, rows) => rows.map(([name, city, founded, sector = 'public']) => ({
  id: `w19_hosp_${country}_${slugW19(name + ' ' + city)}`,
  name, country, city, sector, ...HOSPITAL_MODEL_W19[country][sector], modelled: true,
  ...(founded ? { founded } : { eraFrom: 1990 }),
}));
EXTRA_HOSPITALS_E.push(
  ...hospW19('ind', [
    ['Tata Memorial Hospital', 'Mumbai', 1941],
    ['Christian Medical College Vellore', 'Vellore', 1900, 'private'],
  ]),
  ...hospW19('sgp', [
    ["KK Women's and Children's Hospital", 'Singapore', 1858],
    ['Institute of Mental Health', 'Singapore', 1841],
    ['Thomson Medical Centre', 'Singapore', 1979, 'private'],
  ]),
  ...hospW19('bra', [
    ['Hospital Alemão Oswaldo Cruz', 'São Paulo', 1897, 'private'],
    ["Hospital Copa D'Or", 'Rio de Janeiro', 1996, 'private'],
  ]),
  ...hospW19('aus', [
    ["Royal Children's Hospital", 'Melbourne', 1870],
    ["St Vincent's Hospital Melbourne", 'Melbourne', 1893],
  ]),
  ...hospW19('nld', [
    ['Radboudumc', 'Nijmegen', 1956],
    ['UMC Groningen', 'Groningen'],
  ]),
  ...hospW19('jpn', [
    ['Keio University Hospital', 'Tokyo', 1920, 'private'],
  ]),
  ...hospW19('swe', [
    ['Ersta sjukhus', 'Stockholm', 1851, 'private'],
    ['Universitetssjukhuset Örebro', 'Örebro'],
  ]),
);
/* Employers: the industries each thin pool never had, plus a second dated
   firm where an industry stood at one row. No name repeats a pool row. */
EXTRA_COMPANIES_E.push(
  ...co('ind', 'architecture', [['Hafeez Contractor', 1982], ['Morphogenesis', 1996]]),
  ...co('ind', 'tech', [['Zoho Corporation', 1996]]),
  ...co('ind', 'manufacturing', [['Bharat Heavy Electricals', 1964]]),
  ...co('ind', 'engineering', [['Shapoorji Pallonji', 1865]]),
  ...co('ind', 'media', [['The Hindu', 1878]]),
  ...co('sgp', 'oil_gas', [['Singapore Petroleum Company', 1969]]),
  ...co('sgp', 'aviation', [['Scoot', 2011]]),
  ...co('sgp', 'government', [['Housing & Development Board', 1960]]),
  ...co('sgp', 'universities', [['Nanyang Technological University', 1981]]),
  ...co('sgp', 'logistics', [['YCH Group', 1955]]),
  ...co('sgp', 'media', [['Channel NewsAsia', 1999]]),
  ...co('bra', 'architecture', [['Andrade Morettin Arquitetos'], ['Triptyque Architecture', 2000]]),
  ...co('bra', 'engineering', [['Queiroz Galvão', 1953]]),
  ...co('bra', 'logistics', [['Tegma', 1969]]),
  ...co('bra', 'media', [['O Globo', 1925]]),
  ...co('bra', 'fmcg', [['JBS', 1953]]),
  ...co('aus', 'architecture', [['BVN Architecture', 1926], ['Woods Bagot', 1869]]),
  ...co('aus', 'oil_gas', [['Woodside Energy', 1954], ['Santos', 1954]]),
  ...co('aus', 'engineering', [['John Holland', 1949]]),
  ...co('aus', 'media', [['The Sydney Morning Herald', 1831]]),
  ...co('nld', 'architecture', [['Mecanoo', 1984]]),
  ...co('nld', 'aviation', [['Transavia', 1965]]),
  ...co('nld', 'hotels', [['Conservatorium Hotel', 2011]]),
  ...co('nld', 'schools', [['International School of Amsterdam']]),
  ...co('nld', 'pharma', [['Organon', 1923]]),
  ...co('nld', 'oil_gas', [['Gasunie', 1963]]),
  ...co('jpn', 'architecture', [['Nikken Sekkei', 1900], ['Tadao Ando Architect & Associates', 1969]]),
  ...co('jpn', 'oil_gas', [['ENEOS', 1888], ['Idemitsu Kosan', 1911]]),
  ...co('jpn', 'engineering', [['Shimizu Corporation', 1804]]),
  ...co('jpn', 'tech', [['Fujitsu', 1935]]),
  ...co('swe', 'oil_gas', [['Preem', 1996]]),
  ...co('swe', 'aviation', [['Amapola Flyg', 2004]]),
  ...co('swe', 'government', [['Migrationsverket', 2000]]),
  ...co('swe', 'schools', [['Franska Skolan', 1862]]),
  ...co('swe', 'media', [['Dagens Nyheter', 1864]]),
  ...co('swe', 'logistics', [['Green Cargo', 2001]]),
);
