// v416: founding or launch years for employers named in the static EMPLOYERS lists and the V1 pool,
// which carry no era data. An employer is offered only from its year on, so a 1978 job market no
// longer lists Google or OpenAI. Matching is EXACT by name (a branch such as "Amazon Egypt" never
// inherits its parent's year; it has its own row). Each row's trailing note says where the year
// comes from: "real" = the firm's real founding, launch or rename year; "reviewer list" = a year
// the reviewer supplied; "safe later year" = the real year was not verified, so a later year is
// used and the firm shows up a little late rather than early. Unlisted names are not filtered.
export const EMPLOYER_FOUNDED = [
  // New Cairo British International: founded 1978 as Heliopolis British International School (ISI inspection report on NCBIS, Nov 2012; the school's 2025 BSO report). era-c1 0043 gives it its 1978 row, on the pool name, so the school is not offered before it existed.
  ['Deloitte Egypt', 1953], // real: "Deloitte in Egypt was established in 1953"; deloitte.com/middle-east/en/about/governance/network-brand-alliances/deloitte-egypt.html, read 4 Dec 2026
  ['Teleperformance Egypt', 2007], // real: "Since its establishment in 2007" in TP's own article on its Egyptian hub, 24 Apr 2024; tp.com/en-us/insights-list/insightful-articles/global/leveraging-advanced-ai-capabilities-meet-tp-s-multilingual-hub-in-egypt/, read 4 Dec 2026
  ['Google', 1998], // real: Google incorporated 1998
  ['Google Zurich', 2004], // real: Zurich office opened 2004
  ['Google Australia', 2002], // real: Sydney office 2002
  ['Google Singapore', 2007], // safe later year
  ['Google Egypt', 2008], // safe later year
  ['DeepMind', 2010], // real
  ['DeepMind London', 2010], // real
  ['OpenAI', 2015], // real
  ['Stripe', 2010], // real
  ['Moderna', 2010], // real
  ['Meta', 2004], // real: Facebook 2004, shown as Facebook (Meta) before 2021
  ['Netflix', 1997], // real
  ['Amazon', 1994], // real
  ['Amazon Egypt', 2019], // safe later year (local Amazon Egypt from Souq deal 2017, brand 2019)
  ['Shopify', 2006], // real
  ['Cohere Toronto', 2019], // real
  ['OpenText', 1991], // real
  ['Spotify', 2006], // real
  ['Klarna', 2005], // real
  ['Grab', 2012], // real
  ['Sea Group', 2009], // real
  ['Careem', 2012], // real
  ['Noon', 2017], // real
  ['Noon Tech', 2017], // real
  ['Noon.com', 2017], // real
  ['Talabat', 2004], // real
  ['G42 Abu Dhabi', 2018], // real
  ['Revolut', 2015], // real
  ['Monzo', 2015], // real
  ['Monzo Tech', 2015], // real
  ['Deliveroo', 2013], // real (reviewer list)
  ['Delivery Hero', 2011], // real (reviewer list)
  ['Wise', 2011], // real (reviewer list)
  ['BioNTech', 2008], // real
  ['Booking.com', 1996], // real
  ['Adyen', 2006], // real
  ['Atlassian', 2002], // real
  ['Canva', 2012], // real
  ['Afterpay', 2014], // real
  ['Zalando', 2008], // real
  ['Zalando Tech Berlin', 2008], // real
  ['N26', 2013], // real
  ['N26 Engineering', 2013], // real
  ['Mistral AI', 2023], // real
  ['Dataiku', 2013], // real
  ['Mercado Libre', 1999], // real
  ['Nubank', 2013], // real
  ['iFood', 2011], // real
  ['Flipkart', 2007], // real
  ['Bending Spoons', 2013], // real
  ['Rakuten', 1997], // real
  ['Getir', 2015], // real
  ['Trendyol', 2010], // real
  ['Instabug', 2012], // real
  ['Fawry', 2008], // real
  ['Bol.com', 1999], // real
  ['Uber', 2009], // real
  ['Tesla', 2003], // real
  ['Airbnb', 2008], // real
  ['Microsoft', 1975], // real
  ['Apple', 1976], // real
  ['Adobe', 1982], // real
  ['Salesforce', 1999], // real
  ['ARM', 1990], // real (reviewer list)
  ['ARM Cambridge', 1990], // real
  ['ARM Holdings', 1990], // real
  ['Paymob', 2015], // real (reviewer list)
  ['Bosta', 2016], // real (reviewer list)
  ['Thndr', 2020], // real (reviewer list)
  ['B.TECH', 2009], // reviewer list
  ['Etisalat Misr', 2007], // reviewer list
  ['Vodafone Egypt', 1998], // real: launched Nov 1998 as Click GSM and rebranded Vodafone Egypt in 2002 (web.vodafone.com.eg/en/about-this-report), so it shows as Click GSM before 2002 (employerDisplayName)
  ['Orange Egypt', 1998], // real: the company launched 4 Mar 1998 as Mobinil and took the Orange name on 8 Mar 2016 (english.ahram.org.eg/News/190478.aspx; en.wikipedia.org/wiki/Orange_Egypt), so it shows as Mobinil before 2016 (employerDisplayName)
  ['Four Seasons Cairo at Nile Plaza', 2004], // real: opened Dec 2004 (press.fourseasons.com/caironp/hotel-facts)
  ['Mövenpick Resort El Sokhna', 2008], // real: opened 1 Jun 2008 (journaldespalaces.com press release)
  ['Hilton Cairo Heliopolis', 2018], // real: the Hilton Cairo Heliopolis began welcoming guests on 14 Feb 2018 (hospitalitynet.org/announcement/41001003, 13 Feb 2018; meetingstoday.com/articles/139967, 15 Feb 2018; enterpriseam.com/egypt/2018/02/15). The earlier Sheraton and Fairmont names for the building are not sourced here, so it is simply not offered before 2018.
  ['Raya Holding', 1999], // reviewer list
  ['Cisco Egypt', 2000], // safe later year
  ['Dell Egypt', 2000], // safe later year
  ['Oracle Egypt', 2000], // safe later year
  ['Microsoft Egypt', 2000], // safe later year
  ['IBM Egypt', 1990], // safe later year
  ['VMware Egypt (Broadcom)', 2008], // safe later year
  ['Luxoft Egypt', 2010], // safe later year
  ['Si-Vision', 2000], // safe later year
  ['Vodafone Intelligent Solutions (VOIS)', 2018], // safe later year
  ['VOIS', 2018], // safe later year
  ['Siemens Mobility Egypt', 2019], // real: Siemens Mobility named 2019
  ['Emaar Misr', 2005], // safe later year
  ['Dentons Egypt', 2013], // reviewer list
  ['Carrefour Egypt', 2002], // reviewer list
  ['HSBC Egypt', 1982], // real: the bank is the 1982 Hongkong Egyptian Bank, the Egyptian British Bank from Jan 1994 and HSBC Bank Egypt from April 2001 (about.hsbc.com.eg); it was offered from 2007 as if it were new, and is now offered from 1982 under the name it had (employerDisplayName)
  ['Emirates NBD Egypt', 2013], // safe later year
  ['Mashreq Egypt', 2005], // safe later year
  ['Ahli United Bank Egypt', 2007], // safe later year
  ['ADIB Egypt', 2007], // safe later year
  ['Credit Agricole Egypt', 2006], // real: renamed 2006
  ['QNB Alahli', 2013], // real
  ['Air Cairo', 2003], // real
  ['Nile Air', 2008], // real
  ['Air Arabia Egypt', 2010], // safe later year
  ['MBC Masr', 2013], // safe later year
  ['CNBC Arabia', 2003], // real
  ['Youm7', 2008], // real
  ['Mada Masr', 2013], // real
  ['Al-Masry Al-Youm', 2004], // real
  ['ON TV', 2008], // real
  ['GUC (German University in Cairo)', 2003], // real
  ['BUE (British University in Egypt)', 2005], // real
  ['57357 Cancer Center', 2007], // real
  ['The Ritz-Carlton Cairo', 2015], // real: the Nile Ritz-Carlton opened Oct 2015 on the 1959 Nile Hilton site (prnewswire.com, 22 Oct 2015, and misrhotels.com.eg/hotels/nile-ritz); no Ritz-Carlton in Cairo before
  ['Baker McKenzie Cairo', 2000], // safe later year
  ['Accenture Egypt', 2001], // real: Accenture named 2001
  ['Strategy& (PwC)', 2014], // real
  ['PwC Egypt', 1998], // real: PwC formed 1998
  ['PwC Cairo', 1998], // real
  ['PwC US', 1998], // real
  ['KPMG Egypt', 1942], // real: the Egyptian firm (Hazem Hassan) was established in 1942, long before the KPMG name; kpmg.com/eg/en/careers/who-we-are.html, read 4 Dec 2026
  ['KPMG US', 1987], // real
  ['EY Egypt', 1989], // real: EY formed 1989
  ['EY US', 1989], // real
  ['EY-Parthenon', 2014], // safe later year
  ['IBM Consulting', 2021], // real: brand 2021
  ['Verizon', 2000], // reviewer list
  ['T-Mobile', 1994], // reviewer list
  ['Costco Wholesale', 1983], // reviewer list
  ['Costco', 1983], // reviewer list
  ['Concentrix US', 2020], // safe later year (brand)
  ['Concentrix Egypt', 2020], // PLACEHOLDER year, no source (design estimate). The name is Concentrix's own: its Jan 2025 ITIDA release says "Concentrix Egypt" (concentrix.com/about/press-release/prime-minister-witnesses-signing-between-itida-concentrix-expand-operations-egypt/), and it runs four Egyptian cities, so "Cairo" was wrong. It was listed under the city variant before.
  ['Concentrix Australia', 2020], // safe later year
  ['Concentrix Netherlands', 2020], // safe later year
  ['Concentrix Singapore', 2020], // safe later year
  ['Concentrix Brasil', 2020], // safe later year
  ['Concentrix Sweden', 2020], // safe later year
  ['Concentrix Turkey', 2020], // safe later year
  ['Teleperformance Netherlands', 1995], // safe later year
  ['Teleperformance France', 1995], // safe later year
  ['Teleperformance Singapore', 1995], // safe later year
  ['Teleperformance Brasil', 1995], // safe later year
  ['Teleperformance Sweden', 1995], // safe later year
  ['Teleperformance Turkey', 1995], // safe later year
  ['Teleperformance India', 1995], // safe later year
  ['Sky Customer Group', 1989], // reviewer list
  ['Capita', 1984], // real
  ['Premier Inn (Whitbread)', 2004], // real
  ['Oliver Wyman', 1984], // real
  ['BAE Systems', 1999], // real
  ['Diageo', 1997], // real
  ['Reckitt', 1999], // real
  ['HSBC', 1991], // real
  ['HSBC UK', 1991], // real
  ['HSBC Canary Wharf', 1991], // real
  ['Lloyds Banking Group', 2009], // reviewer list
  ['AstraZeneca Cambridge', 1999], // real
  ['AstraZeneca Sweden', 1999], // real
  ['GSK', 2000], // real
  ['GSK Singapore', 2000], // real
  ['Infineon', 1999], // reviewer list
  ['Majorel Berlin', 2019], // real
  ['Majorel France', 2019], // real
  ['Telekom Service', 1995], // safe later year
  ['Webhelp', 2000], // real
  ['Webhelp Dubai', 2000], // real
  ['STC', 1998], // real
  ['STC Solutions', 2008], // safe later year
  ['CCC by STC', 2008], // safe later year
  ['Elm Company', 2000], // safe later year
  ['Elm', 2000], // safe later year
  ['Saudi Aramco Digital', 2020], // safe later year
  ['Lean Business Services', 2014], // safe later year
  ['Emdad', 2010], // safe later year
  ['Mobily', 2004], // real
  ['Zain KSA', 2008], // real
  ['Alinma Bank', 2006], // real
  ['KAUST', 2009], // real
  ['Flyadeal', 2017], // real
  ['Al Arabiya', 2003], // real
  ['MBC Group', 1991], // real
  ['ROSHN Group', 2022], // real
  ['Diriyah Company', 2017], // real
  ['Dr. Sulaiman Al Habib Group', 1995], // safe later year
  ['Saudi National Bank (SNB)', 2021], // real
  ['SNB (Saudi National Bank)', 2021], // real
  ['Microsoft KSA', 2000], // safe later year
  ['Emirates Group IT', 1985], // real
  ['Emirates Airline', 1985], // real
  ['Etihad Airways', 2003], // real
  ['Flydubai', 2009], // real
  ['Air Arabia', 2003], // real
  ['Atlantis The Palm', 2008], // real
  ['Burj Al Arab', 1999], // real
  ['Emirates Palace', 2005], // real
  ['Emirates NBD', 2007], // real
  ['First Abu Dhabi Bank (FAB)', 2017], // real
  ['Abu Dhabi Commercial Bank (ADCB)', 1985], // real
  ['Mediclinic City Hospital Dubai', 2007], // safe later year
  ['Mediclinic Dubai', 2007], // safe later year
  ['Aster DM Healthcare', 1987], // real
  ['Cleveland Clinic Abu Dhabi', 2015], // real
  ['AECOM Middle East', 1990], // safe later year
  ['DIFC Partners', 2004], // real
  ['Clifford Chance DIFC', 2004], // real
  ['Al Tamimi & Co Dubai', 1989], // real
  ['Al Tamimi & Co', 1989], // real
  ['Al Tamimi & Co Riyadh', 1989], // safe later year
  ['Al Tamimi & Co (KSA)', 1989], // safe later year
  ['Dubai American Academy', 1991], // real
  ['Repton School Dubai', 2007], // real
  ['Jumeirah College', 2002], // real
  ['GEMS World Academy', 2013], // safe later year
  ['Majid Al Futtaim Retail', 1992], // real
  ['ENOC', 1993], // real
  ['Constellation Software', 1995], // real
  ['Hootsuite', 2008], // real
  ['TELUS Digital', 2016], // real
  ['REA Group', 1995], // real
  ['Woodside Energy', 2022], // real: renamed 2022
  ['Fortescue Metals', 2003], // real
  ['CIMIC Group', 2014], // real: renamed 2014
  ['King & Wood Mallesons', 2012], // real
  ['Herbert Smith Freehills', 2012], // real
  ['ASML', 1984], // real
  ['DSM-Firmenich', 2023], // real
  ['ING Bank', 1991], // real
  ['ABN AMRO', 1991], // real
  ['Amsterdam UMC', 2018], // real
  ['Erasmus MC', 2003], // real
  ['UMC Utrecht', 2005], // real
  ['Transcom', 1995], // real
  ['Transcom Italy', 1995], // real
  ['Dassault Systèmes', 1981], // real
  ['BNP Paribas', 2000], // real
  ['Vinci', 2000], // real
  ['MUFG Bank', 2005], // real
  ['SMBC', 2001], // real
  ['Mizuho Bank', 2000], // real
  ['Astellas', 2005], // real
  ['Daiichi Sankyo', 2005], // real
  ['Mori Hamada & Matsumoto', 2002], // reviewer list
  ['Anderson Mori & Tomotsune', 2005], // safe later year
  ['Bellsystem24', 1982], // safe later year
  ['Aeon', 1989], // reviewer list
  ['Seven & i Holdings', 2005], // reviewer list
  ['Engineering Ingegneria Informatica', 1980], // real
  ['Intesa Sanpaolo', 2007], // real
  ['UniCredit', 1998], // real
  ['Banco BPM', 2017], // real
  ['BonelliErede', 2010], // real
  ['Gianni & Origoni', 1988], // safe later year
  ['Legance', 2007], // real
  ['Comdata', 1990], // safe later year
  ['Covisian', 2000], // safe later year
  ['WongPartnership', 1992], // real
  ['Novartis Singapore', 1996], // real
  ['Novartis', 1996], // real
  ['SMU', 2000], // real
  ['NTU', 1981], // real
  ['TDCX', 1995], // safe later year
  ['Itaú Unibanco', 2008], // real
  ['Atento Brasil', 1999], // real
  ['Infosys', 1981], // reviewer list
  ['Apollo Hospitals', 1983], // reviewer list
  ['Fortis Healthcare', 1996], // reviewer list
  ['HDFC Bank', 1994], // reviewer list
  ['ICICI Bank', 1994], // reviewer list
  ['Sun Pharma', 1983], // real
  ["Dr. Reddy's", 1984], // real
  ['Cyril Amarchand Mangaldas', 2015], // reviewer list
  ['Shardul Amarchand Mangaldas', 2015], // real
  ['AZB & Partners', 2004], // real
  ['Genpact', 1997], // reviewer list
  ['WNS Global Services', 1996], // real
  ['Reliance Retail', 2006], // reviewer list
  ['DMart', 2002], // reviewer list
  ['Avaloq', 1985], // real
  ['Swisscom', 1997], // real
  ['UBS', 1998], // real
  ['Adecco Switzerland', 1996], // real
  ['Swedbank', 2006], // real: renamed Swedbank in 2006
  ['Octapharma', 1983], // real
  ['Turkcell', 1994], // real
  ['Turkcell Global Bilgi', 2005], // safe later year
  ['Koç University Hospital', 2014], // real
  ['Acıbadem', 1991], // real
  ['BİM', 1995], // real
  ['Hergüner Bilgen Özeke', 1990], // safe later year
  ['Gün + Partners', 1990], // safe later year
  // v416 round 2: branch and variant names of a mapped brand each get their own row (no inheriting), plus reviewer-listed Egypt firms.
  ['Google UK', 2003], // safe later year
  ['Google KSA', 2012], // safe later year
  ['Google UAE', 2008], // safe later year
  ['Google Canada', 2004], // safe later year
  ['Amazon (retail)', 1994], // real: Amazon 1994
  ['Amazon KSA', 2019], // safe later year
  ['Amazon Canada', 2002], // real: amazon.ca 2002
  ['Nubank (tech)', 2013], // real: Nubank 2013
  ['Clifford Chance', 1987], // real: merger of Coward Chance and Clifford-Turner 1987
  ['Baker McKenzie KSA', 2010], // safe later year
  ['Dar Al Fouad', 1998], // real: Dar Al Fouad Hospital opened in 1998 (era agent, 4 Dec 2026), so it is not a 1997 employer
  /* v670 - THE ROW HAS TO CARRY THE NAME THE BOARD PRINTS. The employer list offers "Dar Al Fouad Hospital" and the lookup is
     exact-match, so the bare brand above gated nothing: a 1978 Cairo hospital list still carried a hospital that opened in
     1998 (w429-employer-era). Same firm, same year, the spelling players actually see. */
  ['Dar Al Fouad Hospital', 1998],
  ['Bain Egypt', 2000], // safe later year: no sourced 1997 presence in Egypt (era agent, 4 Dec 2026)
  ['Valeo Egypt', 2000], // safe later year
  ['Valeo Cairo', 2000], // safe later year
  ['GEMS Wellington International School', 2005], // safe later year
  ['The English College Dubai', 2006], // safe later year
  ['Saudi German Hospital Cairo', 2005], // safe later year
  ['Four Seasons Riyadh', 2005], // safe later year
  ['ADSERO', 2013], // reviewer list (about 2013)
  ['Eva Pharma', 1997], // reviewer list
  ['Cleopatra Hospital', 1984], // reviewer list
  ['EFG Hermes', 1984], // reviewer list
  ['Relia', 2010], // safe later year
  ['Delta Customer Care', 2005], // safe later year
  ['Alsson School', 2008], // safe later year
  ['Shahid Law Firm', 2010], // safe later year
  // era-c1 0018 banks: each row is the sourced year the named bank (or its merged successor) began; read 4 Dec 2026.
  ['CIB Egypt', 1975], // real: "founded in 1975 as Chase National Bank", CIB Annual Report 2023 (banktrack.org/download/annual_report_2023_74/240526_cibar2023final.pdf) and CIB Annual Report 2017 milestones 1975 (investinegypt.gov.eg Annual%20Report%202017.pdf)
  ['CIB (Commercial International Bank)', 1975], // real: same source as CIB Egypt; the board prints this second spelling too
  ['AAIB (Arab African)', 1964], // real: "established in 1964" by special law, aaib.com/about/history
  ['Mashreq Bank', 1967], // real: "Since our inception in 1967", mashreq.com/en/uae/about-us/our-company/history/ (founded as Bank of Oman; the old name is not renamed here, no dated source for the rename)
  ['Mashreq', 1967], // real: same source; the Islamic window (2009) is a separate rule in islamicBankingBasis.js
  ['Commercial Bank of Dubai', 1969], // real: established 1969 by Emiri Decree, cbd.ae annual report 2024 (Our History)
  ['RAKBANK', 1976], // real: founded 1976, rakbank.ae/en/about-us/investor-relations/investor-relations/bank-profile
  ['Algemene Bank Nederland', 1964], // real: created 3 Oct 1964 by the merger of the Nederlandsche Handel-Maatschappij and Twentsche Bank (ABN AMRO Art & Heritage, Algemene Bank Nederland 1964-1991); merged with Amro Bank in 1991 to form ABN AMRO, shown as ABN AMRO from 1991 by employerDisplayName
  ['Amsterdam-Rotterdam Bank', 1964], // real: Amro Bank established July 1964 by the merger of Amsterdamsche Bank and Rotterdamsche Bank (ABN AMRO Art & Heritage, Amsterdam-Rotterdam Bank 1964-1991); shown as ABN AMRO from 1991
  ['Banco do Brasil', 1808], // real: the bank dates itself from its charter of 12 Oct 1808 (encyclopedia.com/.../banco-do-brasil; scielo.br/j/rbh/a/JJgTM6Q3Fkv7dGB8dtTr7Vj); the first bank was wound up in 1829 and the present bank is a later refounding that keeps the 1808 date
  ['Caixa Econômica Federal', 1861], // real: Decree 2.723 of 12 Jan 1861 (ri.caixa.gov.br/a-companhia/historia/)
  ['Punjab National Bank', 1894], // real: registered 19 May 1894 (pnb.bank.in/origin-of-PNB.html)
  ['Bank of Baroda', 1908], // real: founded 20 July 1908 (bankofbaroda.bank.in/about-us/history)
  ['Spinneys Dubai', 1962], // real: first Spinneys supermarket in Deira in 1962 (the Dubai debut was 1961), spinneys.com/en-ae/our-story/
  ['Choithrams', 1974], // real: first Choithrams supermarket in Dubai in 1974, choithramsgcc.com/en/contents/view/retail
  ['Takashimaya', 1831], // real: founded 1831, takashimaya.co.jp/corp/english/companyprofile/leader/history.html
  ['Mitsukoshi', 1673], // real: first store 1673, cp.mistore.jp/global/en/history.html
  ['Vakko', 1934], // real: started 28 June 1934, vakkoesmod.com/en/istanbul/vakko/history/
  ['Beymen', 1971], // real: launched 1971, beymen.com/en/sobre-beymen-c
  ['Lulu Hypermarket', 1995], // real: Lulu's first supermarket opened in Abu Dhabi in 1995, moet.gov.ae/-/lulu-group-international and meretailnews.com/2023/02/09/from-local-roots-to-global-reach-the-evolution-of-lulu-group/
  ['Lulu Group International', 1995], // real: same source: the group's retail operation starts with that first Abu Dhabi supermarket in 1995, moet.gov.ae/-/lulu-group-international
  ['Lawson', 1975], // real: the Japanese chain: first store Sakurazuka, Toyonaka, Osaka, opened 14 June 1975 as a Daiei subsidiary (sankei.com/article/20150612-IJVPIN2VKZNJXOD5K6YBG5EH64/); the American Lawson Milk of 1939 is a different firm, lawson.jp/en/about/history/
  ['Migros Turkey', 1954], // real: established in Istanbul in 1954, Migros Ticaret 2011 Annual Report, migroskurumsal.com/userfiles/file/yatirimci_iliskileri/migros_annual_en.pdf
  ['EgyptAir', 1932],
  ['Rashid Hospital', 1973], // era-c1 0042: "having opened in 1973", Dubai Health Authority, dubaihealth.ae/facility/hospital/rashid-hospital
  ['NMC Healthcare', 1975], // era-c1 0042: "NMC has been a trusted healthcare provider ... since 1975", nmc.ae
  ['National University Hospital', 1985], // era-c1 0042: the hospital's 40th anniversary in February 2025, Ministry of Health speech, moh.gov.sg (nuh.com.sg for the institution)
  ['Hospital Albert Einstein', 1971], // era-c1 0042: inauguration of the hospital in 1971, einstein.br timeline (the society was founded 1955, the hospital opened 1971)
  ['Bupa Cromwell', 1981], // era-c1 0042: "Since 1981", cromwellhospital.com/about-us/cromwell-hospital/
  ['Bupa Cromwell Hospital', 1981], // era-c1 0042: same hospital, the second pool spelling (EMPLOYER_ONE_NAME maps the two); same source
  ['Ospedale San Raffaele', 1971], // era-c1 0042: "established in 1971", research.hsr.it
  ['King Fahd Medical City', 2004], // era-c1 0042: "It started in 1425 H corresponding to 2004 G", kfmc.med.sa publications
  ['Policlinico Gemelli', 1964], // era-c1 0042: "Inaugurated on July 10, 1964", policlinicogemelli.it/en/information/history-future/
  ['Asklepios Klinik', 1985], // era-c1 0042: "1985: Company founded", asklepios.com/en/group/about-us/milestones
  ['KFUPM', 1963], // era-c1 0043: "officially established by Royal Decree on 5 Jumada 1, 1383 (23 September, 1963)", pure.kfupm.edu.sa/en/
  ['Boğaziçi University', 1971], // era-c1 0043: "Boğaziçi University was formally established on September 12, 1971", bogazici.edu.tr/en/pages/the-university/567 (Robert College on the same campus from 1863 is a different institution, not this university)
  ['Unicamp', 1966], // era-c1 0043: "A Unicamp foi oficialmente fundada em 5 de outubro de 1966", unicamp.br/historia
  ['IIT Delhi', 1961], // era-c1 0043: "Established as College of Engineering in 1961", IIT Delhi prospectus 2025-26, home.iitd.ac.in/uploads/prospectus/IITD Prospecus 2025-26.pdf (the IIT name follows in 1963; the institute itself starts in 1961)
  ['Dubai College', 1978], // era-c1 0043: "In 1978, a small school with a big ambition opened its doors", dubaicollege.org/50th-anniversary
  ['Berlin International School', 1998], // era-c1 0043: "Berlin International School (B.I.S.) was established in 1998", the school's own parent handbook, berlin-international-school.de
  ['British International School Cairo', 1976], // era-c1 0043: "Founded in 1976, The British International School, Cairo is a not-for-profit school", bisc.edu.eg
  ['New Cairo British International', 1978], // era-c1 0043: the pool name is New Cairo British International and employerDisplayName shows it as Heliopolis British International School before 1998, so the row sits on the pool name. "NCBIS was established in 1978", and "Originally founded in 1978 as the Heliopolis British International School", ncbis.co.uk/about-us/history-of-the-school/
  ['Walmart', 1962], // era-c1 0046: "Since the first Walmart opened in 1962 in Rogers, Arkansas", corporate.walmart.com/about/history
  ['Target', 1962], // era-c1 0046: "1962 First Target store opened in Roseville, Minnesota", corporate.target.com/about/purpose-history (the Dayton company behind it is older, the Target store and brand start in 1962, so 1962 is the brand-existence bound)
  ['Home Depot', 1978], // era-c1 0046: "When The Home Depot was founded in 1978", corporate.homedepot.com/page/about-us
  ['Jarir Bookstore', 1974], // era-c1 0046: "was established in Riyadh in 1974 as a small bookshop", jarir.com/sa-en/about-jarir/company-profile
  ['Decathlon', 1976], // era-c1 0046: "It was on July 27, 1976, that Decathlon first opened in Northern France", decathlon.com/blogs/inside-decathlon/our-sports-startup-turns-45-years-old
  ['FairPrice', 1973], // era-c1 0046: "Founded by the labour movement in 1973", fairprice.com.sg/our-retail-formats/
  ['Sheng Siong', 1985], // era-c1 0046: "Sheng Siong Supermarket ... was founded in 1985 by the Lim brothers", corporate.shengsiong.com.sg/about/
  ['PepsiCo', 1965], // era-c1 0046: "In 1965, when the ..." (the merger of Pepsi-Cola and Frito-Lay that created PepsiCo, and PepsiCo's 50th year in 2015), pepsico.com 2014 annual report (the Pepsi drink itself is 1890s, the company PepsiCo is 1965)
  ['ExxonMobil', 1999], // era-c1 0047: "On November 30, 1999, Exxon and Mobil join to form Exxon Mobil Corporation", corporate.exxonmobil.com/who-we-are/our-global-organization/our-history (Exxon and Mobil each predate 1960; the employer name ExxonMobil starts in 1999)
  ['SAP', 1972], // era-c1 0048: "In 1972, five former IBM employees founded the company they call SAP Systemanalyse und Programmentwicklung", sap.com/about/company/faq.html (sap.com/about/company/history/1972-1980.html dates the same year)
  ['TCS', 1968], // era-c1 0048: "Since its founding in 1968, TCS has maintained ...", tcs.com/who-we-are (tcs.com/who-we-are/worldwide/india: "1968 The TCS story begins")
  ['CNN', 1980], // era-c1 0048: "CNN's first broadcast: June 1, 1980", CNN's own press room, cnnpressroom.blogs.cnn.com/2011/06/01/cnns-first-broadcast-june-1-1980/
  ['PIF (Public Investment Fund)', 1971], // era-c1 0049: "Established in 1971 under Royal Decree No. M/24, the Fund initially helped establish companies of foundational importance to the Saudi economy", pif.gov.sa/en/who-we-are/our-history/
  ['Nishimura & Asahi', 1966], // era-c1 0049: "Since 1966 ... 1966.12 The late Toshiro Nishimura established Nishimura Law Office", nishimura.com/en/about-us/history
  ['Darrois Villey', 1987], // era-c1 0049: "The firm was founded in 1987", darroisvilley.com/en/the-firm/. It was ungated and the 1960 law board could show it; gating it is what the swap in the 0049 dump exposed.
  ['Bredin Prat', 1966], // era-c1 0049: "Founded in 1966" (French: "Fonde en 1966"), the firm's own careers site, carriere.bredinprat.com
  ['Rajah & Tann', 1976], // era-c1 0049: "Thereafter in 1976, he joined hands with Tann Wee Tiong, and founded Rajah & Tann", the firm's own heritage pages, heritage.rajahtannasia.com
  ['Enppi (petroleum)', 1978], // era-c1 0049: the pool carries Enppi under two spellings (Enppi and Enppi (petroleum)); the gate runs before the one-name mapping, so both spellings need the year. Same source: enppi.com/about-enppi/ ("Enppi was established in 1978")
  ['Enppi', 1978], // era-c1 0049: "Enppi was established in 1978 on the solid basis and know-how of CF Braun Engineering", enppi.com/about-enppi/
  ['Panda Retail', 1978], // era-c1 0049: the short pool spelling of the same retailer (EMPLOYER_ONE_NAME maps it to Panda Retail Company, and the gate runs before that mapping). Same source: panda.com.sa/en/about-us
  ['Panda Retail Company', 1978], // era-c1 0049: "1978 ... Panda opens its first grocery store in Riyadh", panda.com.sa/en/about-us (the brand-existence bound: the 1978 milestone is the first year the company's own history records it trading)
  ['BCG UK', 1963], // era-c1 0049: the pool carries BCG under two spellings (BCG and BCG UK) and the gate runs before any one-name mapping, so both need the year. Same source as the BCG row: "Bruce Henderson founded BCG in 1963", bcg.com/about/overview/our-history
  ['Capgemini UK', 1967], // era-c1 0049: "Founded by Serge Kampf on October 1, 1967, in Grenoble, France, the business management and information processing company Sogeti emerged", Capgemini's own 50th anniversary press kit on capgemini.com (the firm is Sogeti until it becomes Capgemini in 1975; 1967 is the brand-existence bound)
  ['King Saud Medical City', 1956], // era-c1 0049b: "King Saud Medical City (KSMC) is a Ministry of Health tertiary hospital which started to serve the people of Riyadh in 1956", the Riyadh First Health Cluster portal, portal.rfhc.gov.sa (the same hospital is the King Saud Medical Complex the Ministry renamed in 2010, moh.gov.sa)
  ['King Faisal Hospital', 1975], // era-c1 0049b: "Since 1975, we have set the standard for outstanding clinical care", kfshrc.edu.sa/en/about-us. Gated now that a 1956 Saudi hospital is in the pool, so the 1960 board keeps a hospital to work in.
  ['King Faisal Specialist Hospital', 1975], // era-c1 0049b: the same hospital under its full pool spelling (both are in the pools and the gate runs before any one-name mapping)
  ['Bain UK', 1973], // era-c1 0049: "Since 1973, we've partnered with clients", bain.com/about. The pool carries this firm under two spellings (Bain and Bain UK) and the gate runs before the one-name mapping, so both spellings need the year; the Bain row above is the same firm.
  ['SABIC', 1976], // era-c1 0047: the Saudi Exchange listed-securities profile, "Year company founded: 1976", 200listedsecurities.saudiexchange.sa/Resources/200ListedSecurities/materials/saudi_basic_industries_corporation.html (a regulator filing)
  ['ADNOC', 1971], // era-c1 0047: "A remarkable journey since its establishment in 1971", the UAE Ministry of Economy and Tourism page on ADNOC, moet.gov.ae/en/-/abu-dhabi-national-oil-company-adnoc-1
  ['Maaden', 1997], // era-c1 0047: "Since 1997, Maaden has been realizing its vision to unlock Saudi Arabia's mineral wealth", maaden.com/discover-us/our-story (formed by Royal Decree m/17 of 14/11/1417 in its 2023 sustainability report)
  ['BCG', 1963], // era-c1 0041: "Bruce Henderson founded BCG in 1963", bcg.com/about/overview/our-history and the BCG Introduction PDF, media-publications.bcg.com/pdf/BCG_Introduction_EN.pdf
  ['Bain', 1973], // era-c1 0041: "Founded in 1973 by Bill Bain", bain.com/offices/boston/
  ['Wachtell', 1965], // era-c1 0041: "Wachtell Lipton was founded on a handshake in 1965", wlrk.com/Firm/
  ['Machado Meyer', 1972], // era-c1 0041: "Nascemos em 1972, em Sao Paulo", machadomeyer.com.br/pt/50-anos
  ['Matouk Bassiouny & Hennawy', 2005],
  ['Matouk Bassiouny', 2005], // era-c1 0041: the pool carries this firm under two spellings (EMPLOYER_ONE_NAME maps the short form to the full name); the gate is applied before that mapping, so both spellings need the year. Same source: matoukbassiouny.com/locations/egypt/ // era-c1 0041: "Matouk Bassiouny established its regional headquarters in 2005 in Cairo", matoukbassiouny.com/locations/egypt/
  ['Clyde & Co UAE', 1989], // era-c1 0041: "We established our first office in the region by opening in Dubai in 1989", clydeco.com/en/locations/middle-east/dubai
  ['Ibnsina Pharma', 2001], // era-c1 0039: established 2001, ibnsina-pharma.com/about/ ("established in 2001")
  ['EIPICO', 1980], // era-c1 0039: established 1980, eipico.com.eg Who We Are ("established in Tenth of Ramadan City in 1980")
  ['SPIMACO', 1986], // era-c1 0039: established 1986, careers.spimaco.com.sa About Us ("Established in 1986")
  ['Nahdi Medical', 1986], // era-c1 0039: 1986, Nahdi Annual Report 2023 growth journey ("1986 Sheikh Abdullah Al Nahdi opens two pharmacies"), investors.nahdi.sa
  ['Jamjoom Pharma', 2000], // era-c1 0039: established operations in 2000, ipo.jamjoompharma.com overview (the family traded in pharma from the 1950s, the company is 2000)
  ['Julphar', 1980], // era-c1 0039: officially opened in 1980, julphar.net UAE plants and the 2024 ESG report ("Established in 1980")
  ['Life Pharmacy Group', 1996], // era-c1 0039: started as a retail pharmacy group in 1996, lifepharmacy.com/about/
  ['Shoppers Drug Mart', 1962], // era-c1 0040: the company's name is Shoppers Drug Mart (corporate.shoppersdrugmart.ca, the company's own site); the pool carried "Shoppers Drug Health", which is nobody's name. The year is the 0039 founding year, "innovating health and wellness services since 1962", corporate.shoppersdrugmart.ca/en/about-our-history/
  ['Mayne Pharma', 2001], // era-c1 0039: the Mayne Pharma name dates from 2001, maynepharma.com/about-us/from-faulding-to-mayne-pharma/ ("From 1845 until 2001, Mayne Pharma was known as FH Faulding & Co")
  ['Sanofi', 1973], // era-c1 0039: Sanofi itself founded in France in 1973, sanofi.com.br/pt/quem-somos/nosso-legado/nossa-historia ("em 1973, quando a Sanofi propriamente dita foi fundada na Franca")
  ['MSD Singapore', 1993], // era-c1 0039: first sales and marketing office in Singapore in 1993, msd-singapore.com/our-operation/our-operation/
  ['Eurofarma', 1972], // era-c1 0039: since its establishment in 1972, eurofarma.com/about-the-company // real: "Established in May of 1932", egyptair.com/en/about-egyptair/Pages/story.aspx; the royal decree of 7 May 1932, civilaviation.gov.eg/Companies/EgyptAirCompany. Names by era on the same airline page (employerDisplayName): Misr Airlines 1935-1945, MisrAir 1946-1959, United Arab Airlines 1960-1970, EgyptAir from 1971
  ['BOAC', 1940], // real: British Overseas Airways Corporation, "the new state airline, was formed in April 1940", britishairways.com/content/en/information/about-ba/history-and-heritage/explore-our-past, read 4 Dec 2026; merged into British Airways in 1974 (same page), shown as British Airways from 1974 by employerDisplayName
  ['BEA', 1946], // real: British European Airways was created in 1946 (same BA heritage page: "In 1946 ... British European Airways (BEA) and British South American Airways (BSAA) were created"); merged into British Airways in 1974, shown as British Airways from 1974 by employerDisplayName
  ['Virgin Atlantic', 1984], // real: first flight 22 June 1984, corporate.virginatlantic.com/content/dam/corporate/media-centre/Press%20Kit-2024.pdf
  ['easyJet', 1995], // real: first flight 10 Nov 1995, easy.com/30-years-of-easyjet-from-a-napkin-sketch-to-an-aviation-icon/
  ['British Airways', 1974], // real: formed 1974 by the merger of BOAC and BEA, britishairways.com/content/en/information/about-ba/history-and-heritage/explore-our-past (the two predecessors are not in the pool, so gated, not renamed)
  ['National Commercial Bank', 1953], // real: created by Royal Decree 26 Dec 1953, 200listedsecurities.saudiexchange.sa/Resources/200ListedSecurities/financials/saudi_national_bank.html and alahli.com/en/pages/about-us/who-we-are; the surviving bank of the April 2021 merger with Samba, renamed Saudi National Bank (ciratings.com/cra/saudi-national-banks-ratings-affirmed/, spa.gov.sa/w1513630); shown as Saudi National Bank (SNB) from 2021 by employerDisplayName
  ['Saudi British Bank', 1978], // real: established 1978 taking over the Saudi operations of the British Bank of the Middle East, disclosures.ifc.org/project-detail/SPI/23211/saudi-british-bank and sab.com 2022 annual report; renamed Saudi Awwal Bank (SAB) in April 2023, sab.com/en/about-us/newsroom/news-year-2023/following-the-successful-merger-and-integration-of-sabb-and-alawwal-bank/
  ['Al Rajhi Bank', 1987], // real: formed and licensed as a bank June 1987, alrajhibank.com.sa/ir24/overview/this_is_alrajhi_bank.html (the 1957/1978 entities were exchange and trading houses); same source as islamicBankingBasis.js
  ['NatWest', 1968], // real: National Westminster Bank formed 1968 by the National Provincial / Westminster merger, natwestgroup.com/heritage/companies/national-westminster-bank-plc.html (two predecessors, so gated, not renamed)
  ['Standard Chartered', 1969], // real: formed 1969 by the Standard Bank of British South Africa / Chartered Bank merger, theguardian.com/business/2012/aug/07/standard-chartered-short-history (two predecessors, gated)
  ['DBS Bank', 1968], // real: Development Bank of Singapore set up 1968, dbs.com/dbs-heritage/our-journey.html (registered July 1968, nas.gov.sg archive OD 39/92)
  ['SEB', 1972], // real: incorporated 1972 by Stockholms Enskilda Bank + Skandinaviska Banken, sebgroup.com/about-us/our-history and fdic.gov SEB resolution plan 2022 (gated)
  ['Rabobank', 1972], // real: 1 Dec 1972 the two Centrale banks merged and the name Rabobank came in, rabo.elements.memorix.nl/artikelen/hoe-rabobank-aan-haar-naam-kwam (gated)
  ['CIBC', 1961], // real: formed 1 June 1961 by Canadian Bank of Commerce + Imperial Bank of Canada, cibc.com/en/about-cibc/corporate-profile/history.html (gated)
  ['JPMorgan Chase', 2000], // real: created 2000 by the merger of J.P. Morgan & Co. and Chase Manhattan (Fed approval 11 Dec 2000, federalreserve.gov/boarddocs/press/bhc/2000/20001211/; en.wikipedia.org/wiki/JPMorgan_Chase) (gated)
  ['PNC Financial', 1983], // real: PNC formed 1983 by Pittsburgh National + Provident National, pnc.com/en/about-pnc/company-profile/legacy-project/corporate-history.html (gated)
  ['Brookfield', 1969], // real: Brascan Limited from June 1969 (earlier Brazilian Traction / Brazilian Light and Power, a Brazilian utility), bn.brookfield.com/share-information/brookfield-security-history; shown under its sourced names by employerDisplayName
  /* country-gaps-d: well-known post-1960 firms that were still leaking into early eras with no row.
     Each year is the firm's founding, formation by merger, or spin-off creation; a branch name is
     gated only by its parent brand's formation year, never by a guessed local opening year. */
  // tech, industrial and BPO
  ['ABB', 1988], // real: ABB formed in 1988 by the merger of ASEA and Brown Boveri
  ['Datacom', 1965], // real: Datacom founded in 1965 in Christchurch, New Zealand
  ['GE Vernova', 2024], // real: GE Vernova created by the 2024 spin-off of GE's energy businesses
  ['Lockheed Martin', 1995], // real: Lockheed Martin formed in 1995 by the merger of Lockheed and Martin Marietta
  ['Majorel Egypt', 2019], // real: Majorel formed in 2019, so the Majorel name cannot predate 2019
  ['Prysmian', 2005], // real: Prysmian established in 2005 as the former Pirelli cable business
  ['Safran', 2005], // real: Safran formed in 2005 by the merger of Snecma and Sagem
  ['Sembcorp', 1998], // real: Sembcorp Industries formed in 1998 by merger in Singapore
  ['Keppel', 1968], // real: Keppel founded in 1968 as Keppel Shipyard in Singapore
  ['Transcosmos', 1966], // real: transcosmos founded in 1966 in Japan
  ['Sutherland Egypt', 1986], // real: Sutherland founded in 1986, so the Sutherland name cannot predate 1986
  ['Xceed (Telecom Egypt)', 2001], // real: Xceed established in 2001 as Telecom Egypt's contact-centre subsidiary
  // Gulf developers and firms
  ['Aldar Properties', 2004], // real: Aldar Properties founded in 2004 in Abu Dhabi
  ['Damac Properties', 2002], // real: DAMAC Properties founded in 2002 in Dubai
  ['Emaar Properties', 1997], // real: Emaar Properties founded in 1997 in Dubai
  ['Nakheel', 2000], // real: Nakheel founded in 2000 in Dubai
  ['Alfanar', 1976], // real: alfanar founded in 1976 in Saudi Arabia
  ['Public Investment Fund (PIF) Advisory', 1971], // real: the Public Investment Fund was established in 1971, the same basis as the PIF row above
  // Egypt
  ['Novartis Egypt', 1996], // real: Novartis formed in 1996 by the merger of Ciba-Geigy and Sandoz, so the Novartis name cannot predate 1996
  ['Sanofi Egypt', 1973], // real: Sanofi founded in 1973, so the Sanofi name cannot predate 1973
  ['Hikma Egypt', 1978], // real: Hikma founded in 1978 in Amman, so the Hikma name cannot predate 1978
  ['Talaat Moustafa Group', 1970], // real: Talaat Moustafa Group founded in 1970 in Egypt
  // airlines, aerospace and defence
  ['Airbus', 1970], // real: Airbus founded in 1970 as a European aircraft consortium
  ['Embraer', 1969], // real: Embraer founded in 1969 in Brazil
  ['ASELSAN', 1975], // real: ASELSAN founded in 1975 in Turkey
  ['TUSAŞ', 1973], // real: Turkish Aerospace (TUSAŞ) founded in 1973
  // banks and law
  ['ANZ', 1970], // real: Australia and New Zealand Banking Group formed in 1970 by merger
  ['NAB', 1982], // real: National Australia Bank formed in 1982 by merger
  ['Loyens & Loeff', 1999], // real: Loyens & Loeff formed in 1999 by merger in the Netherlands
  ['Mannheimer Swartling', 1990], // real: Mannheimer Swartling formed in 1990 by merger in Sweden
  ['Bär & Karrer', 1969], // real: Bär & Karrer founded in 1969 in Zurich
  ['Mattos Filho', 1992], // real: Mattos Filho founded in 1992 in São Paulo
  // retail and education
  ['Jumbo', 1979], // real: Dutch supermarket chain Jumbo founded in 1979
  ['NIT Trichy', 1964], // real: founded in 1964 as the Regional Engineering College, Tiruchirappalli
  ['Metro', 1998], // safe later year (modelled): the Egyptian Metro supermarket chain is a late-1990s chain; no 1960 board may print it
  ['Spinneys Egypt', 1924], // real: Spinneys' own integrated report dates Spinneys to 1924 in Alexandria (era-c1 retail test), before the game's first year
  // weak11-d: present-day names that leaked onto 1990 boards (rename/merger years, real)
  ['ConocoPhillips', 2002], // real: Conoco and Phillips Petroleum merged in 2002
  ['AtkinsRéalis', 2023], // real: SNC-Lavalin took the AtkinsRéalis name in 2023
  ['Leonardo', 2017], // real: Finmeccanica took the Leonardo name in 2017
  ['Garanti BBVA', 2019], // real: Garanti took the Garanti BBVA name in 2019
  ['WSP Global', 2014], // safe later year: Genivar took the WSP name in 2014
  ['Vale', 2007], // real: Companhia Vale do Rio Doce took the Vale name in 2007
  ['ST Engineering', 2018], // real: Singapore Technologies Engineering took the ST Engineering name in 2018
  ['Hilton Worldwide', 2009], // real: Hilton Hotels Corporation took the Hilton Worldwide name in 2009
  ['Apache Egypt', 1996], // safe later year: Apache entered Egypt with the Qarun acquisition in 1996
  ['Saudi Aramco', 1988], // real: Aramco took the Saudi Aramco name in 1988
  ['SNC-Lavalin', 1991], // real: SNC and Lavalin merged as SNC-Lavalin in 1991
  /* Weak12 slice D: real firms replacing generic emerging-tech placeholders in aus/sgp/bra, plus present-day names that leaked onto early boards (Westpac 1982, merged hospital names, Aspen before its parent existed). */
  ['Data#3', 1984], // real: Australian IT services firm founded 1984
  ['Dicker Data', 1978], // real: founded 1978
  ['MYOB', 1991], // real: founded in Australia in 1991
  ['CyberCX', 2019], // real: formed in 2019 from Australian security firms
  ['NEXTDC', 2010], // real: founded 2010
  ['Macquarie Telecom', 1992], // real: founded 1992 (now Macquarie Technology Group; pool keeps the earlier name)
  ['NCS Group', 1981], // real: founded 1981 as National Computer Systems, Singapore
  ['CrimsonLogic', 1988], // real: founded in Singapore in 1988
  ['Ensign InfoSecurity', 2018], // real: formed in Singapore in 2018
  ['Singtel', 1992], // real: corporatised as Singapore Telecom in 1992
  ['Stefanini', 1987], // real: founded in Brazil in 1987
  ['CI&T', 1995], // real: founded in Campinas in 1995
  ['TOTVS', 1983], // real: founded in São Paulo in 1983
  ['Tempest Security', 2000], // real: founded in Brazil in 2000
  ['Locaweb', 1998], // real: founded in São Paulo in 1998
  ['Aspen Pharmacare Australia', 1997], // safe later year: parent Aspen Pharmacare founded 1997, so the Australian arm cannot predate it; it stood on a 1990 board
  ['Westpac', 1982], // real: Bank of New South Wales took the Westpac name in 1982; it stood on a 1960 board
  ['Lojas Renner', 1965], // real: Lojas Renner founded as a separate company in 1965
  ['Turkish Airlines Technic', 2006], // real: established as a separate company in 2006; it stood on a 1990 board
  ['Westminster Academy', 2006], // real: the London academy opened in 2006; it stood on a 1990 board
  ['Karolinska University Hospital', 2004], // real: formed in 2004 by merging Karolinska Hospital and Huddinge University Hospital; the merged name stood on a 1960 board
  ['Sahlgrenska University Hospital', 1997], // real: formed in 1997 by merging Gothenburg's hospitals under one name; it stood on a 1960 board
  ['Geneva University Hospitals', 1995], // real: HUG created in 1995 from Geneva's public hospitals
  ['Modern English School Cairo', 1990], // real: founded in Cairo in 1990
  ['Nesma & Partners', 1981], // real: founded in Saudi Arabia in 1981
  ['Petrojet', 1975], // real: Petroleum Projects and Technical Consultations Company founded 1975
  ['Nobel İlaç', 1964], // real: founded in Turkey in 1964
  ['Apotex', 1974], // real: founded in Canada in 1974
  ['Chevron', 1984], // real: Standard Oil of California took the Chevron name in 1984
  ['Enbridge', 1998], // real: Interprovincial Pipe Line took the Enbridge name in 1998; it stood on a 1990 board
  ['ICA Gruppen', 2013], // real: Hakon Invest took the ICA Gruppen name in 2013; it stood on a 1990 board
];
/* country-gaps-d: every employer name in the pools (EMPLOYERS in institutions.js, V1_COMPANIES_BY_COUNTRY
   and EXTRA_REAL_COMPANIES in megaCareerEduMedical.js - the sources employerCandidates and employerSeedMap
   compose) that has NO row in EMPLOYER_FOUNDED above, named explicitly instead of silently unfiltered.
   Reason 'gated-in-pool': every pool entry for the name carries its own founded/availableFrom year, so the
   era gate lives in the pool data and no row here is needed. Reason 'unverified': no founding year is
   recorded for the name in this pass - it may predate the 1960 floor, be a generic era label, or be a
   branch whose local start was not verified - so it stays unfiltered and no year is guessed. */
export const EMPLOYER_FOUNDED_UNKNOWN = [
  ["Abdi İbrahim", 'unverified'],
  ["Aché Laboratórios", 'unverified'],
  ["Acorn Computers", 'gated-in-pool'],
  ["ACWA Power", 'gated-in-pool'],
  ["Adidas", 'unverified'],
  ["Advanced Electronics Company", 'gated-in-pool'],
  ["AI Automation Consultancy", 'unverified'],
  ["AIIMS", 'unverified'],
  ["Ain Shams University", 'unverified'],
  ["Al Bayan", 'gated-in-pool'],
  ["Al Faisaliah Group", 'gated-in-pool'],
  ["Al Khaleej", 'gated-in-pool'],
  ["Al Rayan Bank", 'gated-in-pool'],
  ["Al Riyadh", 'gated-in-pool'],
  ["Al-Ahram", 'unverified'],
  ["Al-Ahram Printing Press", 'unverified'],
  ["Alaska Airlines", 'gated-in-pool'],
  ["Albert Heijn", 'unverified'],
  ["ALDI", 'gated-in-pool'],
  ["Alexandria Mineral Oils (AMOC)", 'gated-in-pool'],
  ["Alexandria University", 'unverified'],
  ["AlexBank", 'unverified'],
  ["Allen & Gledhill", 'unverified'],
  ["Allen & Overy", 'unverified'],
  ["Allens", 'unverified'],
  ["Allianz Munich", 'unverified'],
  ["Almarai", 'gated-in-pool'],
  ["Alorica Egypt", 'unverified'],
  ["American Airlines", 'unverified'],
  ["American International School Riyadh", 'unverified'],
  ["Amoun Pharmaceutical", 'unverified'],
  ["Andover (Phillips Academy)", 'unverified'],
  ["Angelini Pharma", 'unverified'],
  ["Animal Hospital Egypt", 'unverified'],
  ["ANU", 'unverified'],
  ["AP-HP", 'unverified'],
  ["Arab Contractors", 'unverified'],
  ["Arabtec Construction", 'gated-in-pool'],
  ["Aramco", 'unverified'],
  ["Arçelik", 'gated-in-pool'],
  ["Arthur Andersen", 'gated-in-pool'],
  ["Arup", 'unverified'],
  ["As-Salam International", 'unverified'],
  ["Asec Company", 'unverified'],
  ["ASML Veldhoven", 'gated-in-pool'],
  ["AT&T", 'unverified'],
  ["Atlas Copco", 'gated-in-pool'],
  ["Atos", 'gated-in-pool'],
  ["AUC (American University in Cairo)", 'unverified'],
  ["Audi", 'unverified'],
  ["Australia · Business Data Processing Unit", 'unverified'],
  ["Australia · Commercial Photo Processing Lab", 'unverified'],
  ["Australia · Commercial Typing and Secretarial Office", 'unverified'],
  ["Australia · Consumer Electronics Repair Workshop", 'unverified'],
  ["Australia · Enterprise Computer Operations Centre", 'unverified'],
  ["Australia · Local Travel and Ticketing Agency", 'unverified'],
  ["Australia · National Postal / Telegraph Service", 'unverified'],
  ["Australia · Newspaper Printing Press", 'unverified'],
  ["Australia · Telephone Exchange Service", 'unverified'],
  ["Australia · Video Rental Shop", 'unverified'],
  ["Automotive Service Network", 'unverified'],
  ["Baan", 'gated-in-pool'],
  ["Balfour Beatty", 'unverified'],
  ["Banca Commerciale Italiana", 'gated-in-pool'],
  ["Banca Nazionale del Lavoro", 'gated-in-pool'],
  ["Bank of Alexandria (Intesa)", 'unverified'],
  ["Bank of America", 'unverified'],
  ["Bank of England", 'unverified'],
  ["Banque Misr", 'unverified'],
  ["Barclays", 'unverified'],
  ["BASF", 'unverified'],
  ["Bayer", 'unverified'],
  ["BBC", 'unverified'],
  ["BCG Egypt", 'unverified'],
  ["BDO Egypt", 'unverified'],
  ["Bechtel", 'unverified'],
  ["Bechtel KSA", 'unverified'],
  ["Bechtle", 'gated-in-pool'],
  ["Beiersdorf (Nivea)", 'unverified'],
  ["Bell Canada", 'gated-in-pool'],
  ["BHP", 'unverified'],
  ["Bilim İlaç", 'unverified'],
  ["Blake Cassels", 'unverified'],
  ["Blake, Cassels & Graydon", 'unverified'],
  ["BMO", 'unverified'],
  ["BMO (Bank of Montreal)", 'unverified'],
  ["BMW", 'unverified'],
  ["BMW Group", 'unverified'],
  ["Bocconi", 'unverified'],
  ["Boeing", 'unverified'],
  ["Bombardier", 'unverified'],
  ["Bosch", 'unverified'],
  ["Boskalis", 'unverified'],
  ["BP", 'gated-in-pool'],
  ["Bradesco", 'unverified'],
  ["Brand Community Team", 'unverified'],
  ["Brazil · Business Data Processing Unit", 'unverified'],
  ["Brazil · Commercial Photo Processing Lab", 'unverified'],
  ["Brazil · Commercial Typing and Secretarial Office", 'unverified'],
  ["Brazil · Consumer Electronics Repair Workshop", 'unverified'],
  ["Brazil · Enterprise Computer Operations Centre", 'unverified'],
  ["Brazil · Local Travel and Ticketing Agency", 'unverified'],
  ["Brazil · National Postal / Telegraph Service", 'unverified'],
  ["Brazil · Newspaper Printing Press", 'unverified'],
  ["Brazil · Telephone Exchange Service", 'unverified'],
  ["Brazil · Video Rental Shop", 'unverified'],
  ["Breadfast", 'gated-in-pool'],
  ["British International School Riyadh", 'unverified'],
  ["British Telecom Telephone Exchange", 'unverified'],
  ["Bull", 'gated-in-pool'],
  ["Bundesbank", 'unverified'],
  ["Bunnings", 'unverified'],
  ["Business Data Processing Unit", 'unverified'],
  ["Business Intelligence Team", 'unverified'],
  ["Business Typing Office", 'unverified'],
  ["Cairo American College", 'unverified'],
  ["Cairo British International School", 'unverified'],
  ["Cairo Dental Center", 'unverified'],
  ["Cairo University", 'unverified'],
  ["Cambridge", 'unverified'],
  ["Canada · Business Data Processing Unit", 'unverified'],
  ["Canada · Commercial Photo Processing Lab", 'unverified'],
  ["Canada · Commercial Typing and Secretarial Office", 'unverified'],
  ["Canada · Consumer Electronics Repair Workshop", 'unverified'],
  ["Canada · Enterprise Computer Operations Centre", 'unverified'],
  ["Canada · Local Travel and Ticketing Agency", 'unverified'],
  ["Canada · National Postal / Telegraph Service", 'unverified'],
  ["Canada · Newspaper Printing Press", 'unverified'],
  ["Canada · Telephone Exchange Service", 'unverified'],
  ["Canada · Video Rental Shop", 'unverified'],
  ["Canadian National Railway", 'gated-in-pool'],
  ["Canadian Tire", 'unverified'],
  ["Capgemini", 'gated-in-pool'],
  ["Carrefour", 'unverified'],
  ["Caterpillar", 'gated-in-pool'],
  ["Central Bank of Egypt", 'unverified'],
  ["CGI", 'gated-in-pool'],
  ["Charité Berlin", 'unverified'],
  ["Chick-fil-A", 'gated-in-pool'],
  ["Chiomenti", 'gated-in-pool'],
  ["Cipla", 'unverified'],
  ["Citibank", 'unverified'],
  ["City Government", 'unverified'],
  ["City Unified School District", 'unverified'],
  ["Claridge's", 'unverified'],
  ["Cleveland Clinic", 'unverified'],
  ["Cloud Infrastructure Provider", 'unverified'],
  ["Coca-Cola", 'unverified'],
  ["Coca-Cola Egypt", 'unverified'],
  ["Cognos", 'gated-in-pool'],
  ["Coles", 'unverified'],
  ["Commercial International Bank (CIB)", 'gated-in-pool'],
  ["Commercial Photo Lab", 'unverified'],
  ["Commercial Typing Bureau", 'unverified'],
  ["Commercial Typing Office", 'unverified'],
  ["Commerzbank", 'unverified'],
  ["Commonwealth Bank", 'unverified'],
  ["Computacenter", 'gated-in-pool'],
  ["Continental School Jeddah", 'unverified'],
  ["Coop Italia", 'unverified'],
  ["Coop Switzerland", 'unverified'],
  ["Corel", 'gated-in-pool'],
  ["Corporate Computer Operations", 'unverified'],
  ["Corporate Data Processing Centre", 'unverified'],
  ["Corporate IT Help Desk", 'unverified'],
  ["Corporate Rechenzentrum", 'unverified'],
  ["Corporate Security Operations Centre", 'unverified'],
  ["Corporate Typing Pool", 'unverified'],
  ["Couche-Tard (Alimentation Couche-Tard)", 'gated-in-pool'],
  ["Courier Dispatch Centre", 'unverified'],
  ["Cravath", 'unverified'],
  ["Cravath, Swaine & Moore", 'unverified'],
  ["Crawford Bayley & Co", 'gated-in-pool'],
  ["Creative Technology", 'gated-in-pool'],
  ["Crédit Agricole", 'unverified'],
  ["Credito Italiano", 'gated-in-pool'],
  ["CSL", 'unverified'],
  ["CVL (Central Vet Lab)", 'unverified'],
  ["Dar Al-Handasah", 'unverified'],
  ["Dar Al-Handasah (Arch.)", 'unverified'],
  ["Davis Polk", 'unverified'],
  ["De Brauw Blackstone Westbroek", 'unverified'],
  ["Deloitte", 'unverified'],
  ["Deloitte Canada", 'unverified'],
  ["Deloitte UK", 'unverified'],
  ["Delta Air Lines", 'unverified'],
  ["DentalPro Group Egypt", 'unverified'],
  ["Design Group International", 'unverified'],
  ["Deutsche Bank", 'unverified'],
  ["Deutsche Bundespost Telegraph Service", 'unverified'],
  ["Deutsche Bundespost Telephone Exchange", 'unverified'],
  ["Deutsche Schule Kairo", 'unverified'],
  ["Dhahran British Grammar School", 'unverified'],
  ["Digital Communications Agency", 'unverified'],
  ["Digital Product Company", 'unverified'],
  ["Digital Video Studio", 'unverified'],
  ["Disney (Media)", 'unverified'],
  ["dnata Customer Ops", 'unverified'],
  ["Dollar General", 'gated-in-pool'],
  ["DP World", 'gated-in-pool'],
  ["DP World Jebel Ali", 'gated-in-pool'],
  ["Dubai Islamic Bank", 'gated-in-pool'],
  ["E-commerce Fulfillment Operator", 'unverified'],
  ["École Polytechnique", 'unverified'],
  ["EDEKA", 'gated-in-pool'],
  ["Edita Food Industries", 'gated-in-pool'],
  ["EGPC (Egyptian General Petroleum)", 'unverified'],
  ["Egypt Post Telegraph Office", 'unverified'],
  ["El Araby Group", 'gated-in-pool'],
  ["El Salam International", 'unverified'],
  ["El Seif Engineering Contracting", 'gated-in-pool'],
  ["Electrolux", 'gated-in-pool'],
  ["Electronics Repair Workshop", 'unverified'],
  ["Eli Lilly", 'unverified'],
  ["Elsewedy Electric", 'unverified'],
  ["Emirates", 'gated-in-pool'],
  ["Emirates Telegraph Office", 'unverified'],
  ["EMS Pharma", 'unverified'],
  ["Enterprise Computer Operations", 'unverified'],
  ["Enterprise Data Centre", 'unverified'],
  ["Enterprise Data Processing Centre", 'unverified'],
  ["Enterprise Digital Transformation Team", 'unverified'],
  ["EPFL", 'unverified'],
  ["Ericsson", 'unverified'],
  ["Esselunga", 'unverified'],
  ["ETH Zurich", 'unverified'],
  ["Etisalat", 'gated-in-pool'],
  ["Eton College", 'unverified'],
  ["EV Charging Network", 'unverified'],
  ["Extra (United Electronics)", 'gated-in-pool'],
  ["Ezz Steel", 'gated-in-pool'],
  ["Faisal Islamic Bank of Egypt", 'gated-in-pool'],
  ["Federal Government (civil service)", 'unverified'],
  ["FedEx", 'gated-in-pool'],
  ["Ferrari", 'unverified'],
  ["FGV", 'unverified'],
  ["Fidelity", 'unverified'],
  ["Financial Reporting & Analytics Consultancy", 'unverified'],
  ["Financial Times", 'unverified'],
  ["Fincantieri", 'unverified'],
  ["Fotolabor", 'unverified'],
  ["Foundever Egypt", 'unverified'],
  ["France · Business Data Processing Unit", 'unverified'],
  ["France · Commercial Photo Processing Lab", 'unverified'],
  ["France · Commercial Typing and Secretarial Office", 'unverified'],
  ["France · Consumer Electronics Repair Workshop", 'unverified'],
  ["France · Enterprise Computer Operations Centre", 'unverified'],
  ["France · Local Travel and Ticketing Agency", 'unverified'],
  ["France · National Postal / Telegraph Service", 'unverified'],
  ["France · Newspaper Printing Press", 'unverified'],
  ["France · Telephone Exchange Service", 'unverified'],
  ["France · Video Rental Shop", 'unverified'],
  ["Fresenius", 'gated-in-pool'],
  ["Fresh Electric", 'gated-in-pool'],
  ["Freshfields", 'unverified'],
  ["Freshfields Frankfurt", 'unverified'],
  ["Freshfields Germany", 'unverified'],
  ["Frontier AI Lab SF", 'gated-in-pool'],
  ["Fujitsu", 'gated-in-pool'],
  ["G42 Group", 'gated-in-pool'],
  ["GB Auto (Ghabbour)", 'gated-in-pool'],
  ["German Civil Service", 'unverified'],
  ["Gide Loyrette Nouel", 'unverified'],
  ["Gleiss Lutz", 'unverified'],
  ["Goldman Sachs", 'unverified'],
  ["Government Data Processing Centre", 'unverified'],
  ["Government Data Processing Unit", 'unverified'],
  ["Government Office Typing Pool", 'unverified'],
  ["GPA", 'unverified'],
  ["Grant Thornton Egypt", 'unverified'],
  ["H-E-B", 'gated-in-pool'],
  ["H&M", 'unverified'],
  ["Hacettepe University Hospital", 'unverified'],
  ["Handelsbanken", 'unverified'],
  ["Harrow School", 'unverified'],
  ["Harvard", 'unverified'],
  ["Hassan Allam Holding", 'unverified'],
  ["Heidelberg University", 'unverified'],
  ["Hengeler Mueller", 'unverified'],
  ["Henkel", 'unverified'],
  ["Hewlett-Packard", 'gated-in-pool'],
  ["High Street Photo Lab", 'unverified'],
  ["High Street Video Rental", 'unverified'],
  ["Hitachi", 'unverified'],
  ["Homburger", 'unverified'],
  ["Hôpital Necker", 'unverified'],
  ["Hospital das Clínicas São Paulo", 'unverified'],
  ["Hospital Sírio-Libanês", 'unverified'],
  ["HUMAIN AI (PIF)", 'gated-in-pool'],
  ["Hyatt Hotels", 'unverified'],
  ["IBM", 'unverified'],
  ["ICL", 'gated-in-pool'],
  ["IIT Bombay", 'unverified'],
  ["IKEA", 'unverified'],
  ["Imperial College London", 'unverified'],
  ["India · Business Data Processing Unit", 'unverified'],
  ["India · Commercial Photo Processing Lab", 'unverified'],
  ["India · Commercial Typing and Secretarial Office", 'unverified'],
  ["India · Consumer Electronics Repair Workshop", 'unverified'],
  ["India · Enterprise Computer Operations Centre", 'unverified'],
  ["India · Local Travel and Ticketing Agency", 'unverified'],
  ["India · National Postal / Telegraph Service", 'unverified'],
  ["India · Newspaper Printing Press", 'unverified'],
  ["India · Telephone Exchange Service", 'unverified'],
  ["India · Video Rental Shop", 'unverified'],
  ["Inselspital Bern", 'unverified'],
  ["Institut Gustave Roussy", 'unverified'],
  ["Ipsen", 'unverified'],
  ["Istanbul University", 'unverified'],
  ["Italy · Business Data Processing Unit", 'unverified'],
  ["Italy · Commercial Photo Processing Lab", 'unverified'],
  ["Italy · Commercial Typing and Secretarial Office", 'unverified'],
  ["Italy · Consumer Electronics Repair Workshop", 'unverified'],
  ["Italy · Enterprise Computer Operations Centre", 'unverified'],
  ["Italy · Local Travel and Ticketing Agency", 'unverified'],
  ["Italy · National Postal / Telegraph Service", 'unverified'],
  ["Italy · Newspaper Printing Press", 'unverified'],
  ["Italy · Telephone Exchange Service", 'unverified'],
  ["Italy · Video Rental Shop", 'unverified'],
  ["Itautec", 'gated-in-pool'],
  ["ITWorx", 'gated-in-pool'],
  ["Janssen Netherlands", 'unverified'],
  ["Japan · Business Data Processing Unit", 'unverified'],
  ["Japan · Commercial Photo Processing Lab", 'unverified'],
  ["Japan · Commercial Typing and Secretarial Office", 'unverified'],
  ["Japan · Consumer Electronics Repair Workshop", 'unverified'],
  ["Japan · Enterprise Computer Operations Centre", 'unverified'],
  ["Japan · Local Travel and Ticketing Agency", 'unverified'],
  ["Japan · National Postal / Telegraph Service", 'unverified'],
  ["Japan · Newspaper Printing Press", 'unverified'],
  ["Japan · Telephone Exchange Service", 'unverified'],
  ["Japan · Video Rental Shop", 'unverified'],
  ["Jeddah International School", 'unverified'],
  ["John Lewis", 'unverified'],
  ["Johns Hopkins Hospital", 'unverified'],
  ["Juhayna Food Industries", 'gated-in-pool'],
  ["Julius Baer", 'unverified'],
  ["Kaiser Permanente", 'unverified'],
  ["Kärcher", 'gated-in-pool'],
  ["Kasr Al Ainy Teaching Hospital", 'unverified'],
  ["Kasr El Aini (public)", 'unverified'],
  ["Keio University Hospital", 'unverified'],
  ["Khaitan & Co", 'gated-in-pool'],
  ["Khoshaim & Associates", 'unverified'],
  ["King Saud Prep Academy", 'unverified'],
  ["King Saud University", 'unverified'],
  ["Kirkland & Ellis", 'unverified'],
  ["Koç Holding", 'gated-in-pool'],
  ["Kosheri Rashed & Randa", 'unverified'],
  ["KPN", 'gated-in-pool'],
  ["Kroger", 'gated-in-pool'],
  ["KTH Royal Institute of Technology", 'unverified'],
  ["Kyoto University", 'unverified'],
  ["L'Oréal Egypt", 'unverified'],
  ["Larsen & Toubro", 'unverified'],
  ["Latham & Watkins", 'unverified'],
  ["Leclerc", 'unverified'],
  ["Lehnert & Landrock", 'gated-in-pool'],
  ["Leiden University", 'unverified'],
  ["Lenz & Staehelin", 'unverified'],
  ["Lidl", 'gated-in-pool'],
  ["Linklaters", 'unverified'],
  ["Lloyds Bank", 'unverified'],
  ["LMU Klinikum Munich", 'unverified'],
  ["LMU Munich", 'unverified'],
  ["Loblaw Companies", 'unverified'],
  ["Loblaws", 'gated-in-pool'],
  ["Local Computer Repair & Support Firm", 'unverified'],
  ["Local Newspaper Press", 'unverified'],
  ["Local Newspaper Printing Press", 'unverified'],
  ["Local Photo Processing Lab", 'unverified'],
  ["Lonza", 'unverified'],
  ["Lund University", 'unverified'],
  ["Ma'aden Saudi Arabian Mining", 'gated-in-pool'],
  ["Magazine Luiza", 'unverified'],
  ["Magna International", 'gated-in-pool'],
  ["Mahindra & Mahindra", 'unverified'],
  ["Main Street Travel Agency", 'unverified'],
  ["Majid Al Futtaim", 'gated-in-pool'],
  ["Managed Security Service Provider", 'unverified'],
  ["Manchester Grammar", 'unverified'],
  ["Manchester Royal Infirmary", 'unverified'],
  ["Manpower Switzerland", 'unverified'],
  ["Mansour Group", 'gated-in-pool'],
  ["Manulife", 'gated-in-pool'],
  ["Marketplace Operations Team", 'unverified'],
  ["Marks & Spencer", 'unverified'],
  ["Marriott International", 'unverified'],
  ["Marriott Makkah", 'unverified'],
  ["Marriott Mena House Cairo", 'unverified'],
  ["Masdar Clean Energy", 'gated-in-pool'],
  ["Mass General", 'unverified'],
  ["Massachusetts General", 'unverified'],
  ["Mayo Clinic", 'unverified'],
  ["McCarthy Tétrault", 'unverified'],
  ["McGill", 'unverified'],
  ["McKinsey", 'unverified'],
  ["McKinsey Canada", 'unverified'],
  ["McKinsey UK", 'unverified'],
  ["Meijer", 'gated-in-pool'],
  ["Menards", 'gated-in-pool'],
  ["Menarini", 'unverified'],
  ["Mercedes-Benz", 'unverified'],
  ["Merck KGaA", 'unverified'],
  ["Metropolitan Newspaper Printing Plant", 'unverified'],
  ["Middle East Technical University", 'unverified'],
  ["Miele", 'gated-in-pool'],
  ["Migros", 'unverified'],
  ["Mincom", 'gated-in-pool'],
  ["Ministry Directorate", 'unverified'],
  ["Ministry of Finance", 'unverified'],
  ["Ministry of Foreign Affairs", 'unverified'],
  ["Ministry of Health", 'unverified'],
  ["Ministry of Health KSA", 'unverified'],
  ["Misr Fertilizers (MOPCO)", 'gated-in-pool'],
  ["MIT", 'unverified'],
  ["Mitel", 'gated-in-pool'],
  ["Mitsubishi Bank", 'gated-in-pool'],
  ["Mitsubishi Heavy Industries", 'unverified'],
  ["MNT-Halan", 'gated-in-pool'],
  ["Mobile Application Studio", 'unverified'],
  ["Momentum Consulting Engineering", 'unverified'],
  ["Moral & Partners", 'unverified'],
  ["Morgan Stanley", 'unverified'],
  ["Mount Sinai Hospital", 'unverified'],
  ["MSD Egypt", 'unverified'],
  ["Mubadala Investment Company", 'gated-in-pool'],
  ["National Bank of Egypt", 'unverified'],
  ["National Data Processing Centre", 'unverified'],
  ["NautaDutilh", 'unverified'],
  ["NBE (National Bank of Egypt)", 'unverified'],
  ["Neighbourhood Electronics Repair", 'unverified'],
  ["Neighbourhood Video Library", 'unverified'],
  ["Neighbourhood Video Shop", 'unverified'],
  ["NEOM", 'gated-in-pool'],
  ["Nestlé", 'gated-in-pool'],
  ["Nestlé Egypt", 'unverified'],
  ["Netherlands · Business Data Processing Unit", 'unverified'],
  ["Netherlands · Commercial Photo Processing Lab", 'unverified'],
  ["Netherlands · Commercial Typing and Secretarial Office", 'unverified'],
  ["Netherlands · Consumer Electronics Repair Workshop", 'unverified'],
  ["Netherlands · Enterprise Computer Operations Centre", 'unverified'],
  ["Netherlands · Local Travel and Ticketing Agency", 'unverified'],
  ["Netherlands · National Postal / Telegraph Service", 'unverified'],
  ["Netherlands · Newspaper Printing Press", 'unverified'],
  ["Netherlands · Telephone Exchange Service", 'unverified'],
  ["Netherlands · Video Rental Shop", 'unverified'],
  ["New York Times", 'unverified'],
  ["NHS", 'gated-in-pool'],
  ["NHS (public)", 'unverified'],
  ["NHS Guy's & St Thomas'", 'unverified'],
  ["Nile Travel Bureau", 'unverified'],
  ["Nilgiris", 'gated-in-pool'],
  ["Nintendo", 'unverified'],
  ["NUS", 'unverified'],
  ["NVIDIA", 'gated-in-pool'],
  ["OCBC Bank", 'unverified'],
  ["Okaz", 'gated-in-pool'],
  ["One-Hour Photo Lab", 'unverified'],
  ["Online Media Production Team", 'unverified'],
  ["Online Retail Company", 'unverified'],
  ["Orascom Construction", 'unverified'],
  ["Oriental Weavers", 'gated-in-pool'],
  ["Osler Hoskin", 'unverified'],
  ["Oxford", 'unverified'],
  ["P&G", 'unverified'],
  ["P&G Egypt", 'unverified'],
  ["Paymob Egypt", 'gated-in-pool'],
  ["PepsiCo Egypt", 'unverified'],
  ["Petrobras", 'unverified'],
  ["Pfizer", 'unverified'],
  ["Pfizer Egypt", 'unverified'],
  ["Pfizer Sweden", 'unverified'],
  ["Philips", 'unverified'],
  ["Phillips Academy", 'unverified'],
  ["Phillips Exeter Academy", 'unverified'],
  ["Photo Processing Lab", 'unverified'],
  ["Pinheiro Neto", 'unverified'],
  ["Policlinico di Milano", 'unverified'],
  ["Politecnico di Milano", 'unverified'],
  ["Porsche", 'unverified'],
  ["Post Office Telegraph Service", 'unverified'],
  ["Price Waterhouse", 'gated-in-pool'],
  ["Probe Group", 'unverified'],
  ["Psion", 'gated-in-pool'],
  ["Public School District", 'unverified'],
  ["Public-Sector Computer Centre", 'unverified'],
  ["Publix Super Markets", 'gated-in-pool'],
  ["Radio & Television Service Workshop", 'unverified'],
  ["Radio and Television Repair Shop", 'unverified'],
  ["Radio-Fernseh-Technik Werkstatt", 'unverified'],
  ["Randstad", 'unverified'],
  ["RBC", 'unverified'],
  ["Recordati", 'unverified'],
  ["Red Sea Global", 'gated-in-pool'],
  ["Regional Bell Telephone Exchange", 'unverified'],
  ["Regional Newspaper Press", 'unverified'],
  ["Regional Zeitung Printing Plant", 'unverified'],
  ["Reisebüro", 'unverified'],
  ["Renewable Energy Project Company", 'unverified'],
  ["Revolut Canary Wharf", 'gated-in-pool'],
  ["REWE Group", 'unverified'],
  ["Rio Tinto", 'unverified'],
  ["Riyad Bank", 'unverified'],
  ["Riyadh Air", 'gated-in-pool'],
  ["Riyadh International School", 'unverified'],
  ["Riyadh International Schools", 'unverified'],
  ["Roche", 'unverified'],
  ["Rogers Communications", 'gated-in-pool'],
  ["Rolex", 'gated-in-pool'],
  ["Rolls-Royce", 'unverified'],
  ["Rolls-Royce plc", 'unverified'],
  ["Roschier", 'unverified'],
  ["Royal Bank of Canada", 'gated-in-pool'],
  ["Royal Bank of Canada (RBC)", 'unverified'],
  ["Royal Melbourne Hospital", 'unverified'],
  ["Royal Prince Alfred Hospital", 'unverified'],
  ["Sabancı Holding", 'gated-in-pool'],
  ["Sage Group", 'gated-in-pool'],
  ["Sainsbury's", 'unverified'],
  ["Sanwa Bank", 'gated-in-pool'],
  ["Sapienza University", 'unverified'],
  ["Saudi Arabian Monetary Authority", 'unverified'],
  ["Saudi Binladin / Nesma", 'unverified'],
  ["Saudi Binladin Group", 'unverified'],
  ["Saudi Business Machines", 'gated-in-pool'],
  ["Saudi Oger", 'gated-in-pool'],
  ["Saudi Post Telegraph Office", 'unverified'],
  ["Saudia", 'unverified'],
  ["Savola Group", 'gated-in-pool'],
  ["SBI", 'unverified'],
  ["SBM", 'gated-in-pool'],
  ["Scania", 'unverified'],
  ["Schindler", 'unverified'],
  ["Schneider Electric Egypt", 'unverified'],
  ["Sciences Po", 'unverified'],
  ["Scotiabank", 'unverified'],
  ["Self-employed (electrician)", 'unverified'],
  ["Self-employed (mechanic)", 'unverified'],
  ["Self-employed (plumber)", 'unverified'],
  ["Servier", 'unverified'],
  ["Shalakany Law Office", 'unverified'],
  ["Shell", 'unverified'],
  ["Sidi Kerir Petrochemicals (SIDPEC)", 'gated-in-pool'],
  ["Siemens", 'unverified'],
  ["Siemens Egypt", 'unverified'],
  ["Singapore · Business Data Processing Unit", 'unverified'],
  ["Singapore · Commercial Photo Processing Lab", 'unverified'],
  ["Singapore · Commercial Typing and Secretarial Office", 'unverified'],
  ["Singapore · Consumer Electronics Repair Workshop", 'unverified'],
  ["Singapore · Enterprise Computer Operations Centre", 'unverified'],
  ["Singapore · Local Travel and Ticketing Agency", 'unverified'],
  ["Singapore · National Postal / Telegraph Service", 'unverified'],
  ["Singapore · Newspaper Printing Press", 'unverified'],
  ["Singapore · Telephone Exchange Service", 'unverified'],
  ["Singapore · Video Rental Shop", 'unverified'],
  ["Singapore General Hospital", 'unverified'],
  ["Skadden", 'unverified'],
  ["SKF", 'unverified'],
  ["Slaughter and May", 'unverified'],
  ["Smile Care Clinics", 'unverified'],
  ["Société Générale", 'unverified'],
  ["Software Platform Operations Team", 'unverified'],
  ["Software Product Company", 'unverified'],
  ["Solar Installation Contractor", 'unverified'],
  ["Soliman Hashish & Partners", 'unverified'],
  ["Solution 6", 'gated-in-pool'],
  ["Sony", 'unverified'],
  ["Sorbonne", 'unverified'],
  ["Southwest Airlines", 'gated-in-pool'],
  ["Sparkasse", 'unverified'],
  ["Spencers", 'gated-in-pool'],
  ["Spinneys", 'unverified'],
  ["St Vincent's Hospital Melbourne", 'unverified'],
  ["St. Luke's International Hospital", 'unverified'],
  ["Stadler Rail", 'unverified'],
  ["Städtisches Gymnasium", 'unverified'],
  ["Stanford", 'unverified'],
  ["Stantec", 'unverified'],
  ["State Government", 'unverified'],
  ["State Secondary School", 'unverified'],
  ["State Telephone Exchange", 'unverified'],
  ["stc (Saudi Telecom)", 'gated-in-pool'],
  ["STIHL", 'gated-in-pool'],
  ["Süddeutsche Zeitung", 'gated-in-pool'],
  ["Suez Canal Authority", 'gated-in-pool'],
  ["Sullivan & Cromwell", 'unverified'],
  ["Sumitomo Bank", 'gated-in-pool'],
  ["Sun Life Financial", 'gated-in-pool'],
  ["Suncor Energy", 'gated-in-pool'],
  ["Swatch", 'gated-in-pool'],
  ["Swiss Re", 'gated-in-pool'],
  ["T-Systems", 'gated-in-pool'],
  ["Tabby MENA", 'gated-in-pool'],
  ["Takeda", 'unverified'],
  ["Talabat HQ Dubai", 'gated-in-pool'],
  ["Tamara Fintech", 'gated-in-pool'],
  ["Tan Tock Seng Hospital", 'unverified'],
  ["Tata Steel", 'unverified'],
  ["TD Bank", 'unverified'],
  ["TD Contact Operations", 'unverified'],
  ["Telecom Egypt", 'unverified'],
  ["Telephone Exchange Service", 'unverified'],
  ["Tesco", 'unverified'],
  ["Tesco plc", 'unverified'],
  ["Teva Netherlands", 'unverified'],
  ["Texas Instruments", 'unverified'],
  ["The Atlantic", 'unverified'],
  ["The Guardian", 'unverified'],
  ["The Harley Street Clinic", 'unverified'],
  ["The Savoy", 'unverified'],
  ["Thndr Investing", 'gated-in-pool'],
  ["Tim Hortons", 'gated-in-pool'],
  ["Toronto District School Board", 'unverified'],
  ["Toronto General Hospital", 'unverified'],
  ["Toronto General Hospital (UHN)", 'unverified'],
  ["Town Travel Agency", 'unverified'],
  ["Toyota", 'unverified'],
  ["Travel and Hajj Agency", 'unverified'],
  ["Travel and Ticketing Agency", 'unverified'],
  ["TRUMPF", 'gated-in-pool'],
  ["TTEC Egypt", 'unverified'],
  ["TU Delft", 'unverified'],
  ["TU Munich", 'unverified'],
  ["Turkish Airlines", 'gated-in-pool'],
  ["Türkiye İş Bankası", 'unverified'],
  ["UBC", 'unverified'],
  ["UCL", 'unverified'],
  ["UCSF Medical Center", 'unverified'],
  ["UK Civil Service", 'unverified'],
  ["Unilever", 'unverified'],
  ["Unilever Egypt", 'unverified'],
  ["Unilever UK", 'unverified'],
  ["United Airlines", 'unverified'],
  ["Universitätsklinikum Heidelberg", 'unverified'],
  ["University Hospital Zurich", 'unverified'],
  ["University of Amsterdam", 'unverified'],
  ["University of Delhi", 'unverified'],
  ["University of Melbourne", 'unverified'],
  ["University of Tokyo", 'unverified'],
  ["University of Tokyo Hospital", 'unverified'],
  ["University of Toronto", 'unverified'],
  ["University of Zurich", 'unverified'],
  ["UNSW", 'unverified'],
  ["UOB", 'unverified'],
  ["Upper Canada Prep", 'unverified'],
  ["Uppsala University", 'unverified'],
  ["Uppsala University Hospital", 'unverified'],
  ["US Bank", 'unverified'],
  ["USP", 'unverified'],
  ["Vancouver General", 'unverified'],
  ["Vancouver General Hospital", 'unverified'],
  ["Vezeeta HealthTech", 'gated-in-pool'],
  ["Video Rental Shop", 'unverified'],
  ["Video Rental Store", 'unverified'],
  ["Videoverleih Store", 'unverified'],
  ["Viessmann Group", 'gated-in-pool'],
  ["Vinge", 'unverified'],
  ["Vodafone VOIS", 'unverified'],
  ["Volkswagen", 'unverified'],
  ["Volvo", 'gated-in-pool'],
  ["Volvo Group", 'unverified'],
  ["Wall Street Journal", 'unverified'],
  ["Waseda University", 'unverified'],
  ["Washington Post", 'unverified'],
  ["Web Design Studio", 'unverified'],
  ["Wegmans", 'gated-in-pool'],
  ["Wells Fargo", 'unverified'],
  ["Western Union Telegraph Office", 'unverified'],
  ["WestJet", 'gated-in-pool'],
  ["Wipro", 'unverified'],
  ["Woolworths", 'unverified'],
  ["Würth Group", 'gated-in-pool'],
  ["Yorkshire Post", 'gated-in-pool'],
  ["Zaki Hashem & Partners", 'unverified'],
  ["Zaki Hashem KSA", 'unverified'],
  ["Zamil Industrial", 'gated-in-pool'],
  ["ZF Friedrichshafen", 'gated-in-pool'],
  ["Ziraat Bankası", 'unverified'],
  ["Zulficar & Partners", 'unverified'],
  ["Zürcher Kantonalbank", 'unverified'],
  ["Zurich Insurance", 'gated-in-pool'],
];
export const EMPLOYER_FOUNDED_UNKNOWN_COUNT = EMPLOYER_FOUNDED_UNKNOWN.length;
const BY_NAME = new Map(EMPLOYER_FOUNDED);
/* era-c1 0019: ONE DISPLAY NAME PER BANK. The employer pools carry some banks under two or three spellings ("Mashreq Bank" and "Mashreq", "NBE (National Bank of Egypt)" and "National Bank of Egypt"), and the pick index landed on one or the other by year, so one bank read two ways on the same board. Each alias below resolves to the bank's full name as the pool already carries it; where the pool holds only a short form it stays (no long name is invented). The founding-year rows above stay keyed by the pool spelling, so the gate is unchanged. Sourced renames over time (HSBC Egypt, AlexBank, Citibank, Brookfield) are a separate rule in employerDisplayName. */
export const BANK_ONE_NAME = [
  ['Mashreq', 'Mashreq Bank'],
  ['NBE (National Bank of Egypt)', 'National Bank of Egypt'],
  ['CIB Egypt', 'CIB (Commercial International Bank)'],
  ['Commercial International Bank (CIB)', 'CIB (Commercial International Bank)'],
  ['RBC', 'Royal Bank of Canada'],
  ['Royal Bank of Canada (RBC)', 'Royal Bank of Canada'],
  ['BMO', 'BMO (Bank of Montreal)'],
  ['SNB (Saudi National Bank)', 'Saudi National Bank (SNB)'],
  ['Nubank (tech)', 'Nubank'],
];
/* era-c1 0020: the same fault outside banks. Each pair is one employer under two pool spellings, and the bracket is a sector tag ("(retail)", "(petroleum)", "(Arch.)"), not part of the name, so the bare name survives. Andover is the school's town: Phillips Academy is its name. */
export const EMPLOYER_ONE_NAME = [
  ['Amazon (retail)', 'Amazon'],
  ['Enppi (petroleum)', 'Enppi'],
  ['Dar Al-Handasah (Arch.)', 'Dar Al-Handasah'],
  ['Andover (Phillips Academy)', 'Phillips Academy'],
  ['NHS (public)', 'NHS'],
  ['Toronto General Hospital (UHN)', 'Toronto General Hospital'],
  ['VOIS', 'Vodafone Intelligent Solutions (VOIS)'], /* here the bracket is the expansion, so the full name survives, as for banks */
  /* short form against full form of one employer: the fuller name survives (the pool carries both). */
  ['Vancouver General', 'Vancouver General Hospital'],
  ['Mass General', 'Massachusetts General'],
  ['Kasr El Aini (public)', 'Kasr Al Ainy Teaching Hospital'],
  ['El Salam International', 'As-Salam International'],
  ['Bupa Cromwell', 'Bupa Cromwell Hospital'],
  ['Dar Al Fouad', 'Dar Al Fouad Hospital'],
  ['Cravath', 'Cravath, Swaine & Moore'],
  ['Matouk Bassiouny', 'Matouk Bassiouny & Hennawy'],
  /* era-c1 0049c: one hospital, one name. The sau hospitals pool carries "King Faisal Hospital", while the career engine's fallback list and the medicine institution list carry "King Faisal Specialist Hospital". They are the one institution at kfshrc.edu.sa/en/about-us ("Since 1975, we have set the standard for outstanding clinical care"), so the short pool spelling reads the full name and a board never prints two names for one hospital. The founding gate runs before this mapping, so both spellings keep their 1975 row. */
  ['King Faisal Hospital', 'King Faisal Specialist Hospital'],
  ['Blake Cassels', 'Blake, Cassels & Graydon'],
  ['Tesco', 'Tesco plc'],
  ['Costco', 'Costco Wholesale'],
  ['Spinneys', 'Spinneys Egypt'],
  ['Loblaws', 'Loblaw Companies'],
  ['Panda Retail', 'Panda Retail Company'],
  ['Elm', 'Elm Company'],
  ['STC', 'stc (Saudi Telecom)'],
  ['Al Tamimi & Co (KSA)', 'Al Tamimi & Co Riyadh'],
  ['Riyadh International School', 'Riyadh International Schools'],
  /* tech or engineering arm against its parent: one company is one employer. The arm's pool and founding rows carry the parent's year, so a tech role opens in the same year as before. */
  ['Monzo Tech', 'Monzo'],
  ['Zalando Tech Berlin', 'Zalando'],
  ['N26 Engineering', 'N26'],
  ['Thndr Investing', 'Thndr'],
  ['Noon Tech', 'Noon'],
  ['Paymob Egypt', 'Paymob'],
  /* holding company, operating arm and site name read as one company; the year is the family's earliest, which is the same for every member (ARM 1990, Noon 2017), so no gate moves. */
  ['ARM Holdings', 'ARM'],
  ['ARM Cambridge', 'ARM'],
  ['Noon.com', 'Noon'],
];
const BANK_ALIAS = new Map([...BANK_ONE_NAME, ...EMPLOYER_ONE_NAME]);
export function employerFoundedYear(name) {
  const y = BY_NAME.get(String(name || ''));
  return y == null ? null : y;
}
/* Slice E era gates for named employers whose local start is not verified:
   a MODELLED safe-later year, not a founding claim. The name is withheld
   before it rather than printed on a 1960/1970 board as if it had always
   existed. employerFoundedYear stays the founding record; employerEraFrom
   is the board gate. */
export const EMPLOYER_ERA_GATE_E = {
  'Siemens Egypt': 1990, 'Siemens': 1847, 'PepsiCo Egypt': 1990,
  'As-Salam International': 1990, 'As-Salam International Hospital': 1990,
  'El Salam International': 1990, 'Cairo British International School': 1990,
};
export function employerEraFrom(name) {
  const n = String(name || '');
  const y = employerFoundedYear(n);
  return y != null ? y : (EMPLOYER_ERA_GATE_E[n] ?? null);
}
/* Placeholder employers are not firms and are never printed as one: a row
   whose only employer is a placeholder is withheld, not dressed up. */
export const PLACEHOLDER_EMPLOYER_RE = /^(Regional|Local|Independent|Marketplace|AI Automation|Web Design Studio|Automotive Service Network|Frontier AI Lab|Generic)\b|Continental .* Partners$| National Group$| Operations Team$| Consultancy$| General Teaching Hospital$| Specialist Medical Center$| Public School$| Modest Apartment$| Standard Apartment$| Upscale Residence$/i;
export function isPlaceholderEmployer(name) { return PLACEHOLDER_EMPLOYER_RE.test(String(name || '').trim()); }
/* Employers with a sourced rename chain existed before their present name;
   the chain itself dates them for pre-1990 boards (era-c1 0044 rule). */
export const RENAME_CHAIN_EMPLOYERS = new Set(['NUS', 'EPFL', 'EgyptAir', 'BOAC', 'BEA', 'Orange Egypt',
  'Vodafone Egypt', 'HSBC Egypt', 'Citibank', 'Brookfield', 'Meta', 'New Cairo British International',
  'Bank of Alexandria', 'Bank of Alexandria (Intesa)', 'AlexBank', 'Al Rayan Bank',
  'Marriott Mena House Cairo', 'National Commercial Bank', 'Saudi British Bank',
  'Algemene Bank Nederland', 'Amsterdam-Rotterdam Bank']);
export function employerHasRenameChain(name) { return RENAME_CHAIN_EMPLOYERS.has(String(name || '').trim()); }
/* Meta was Facebook until 2021. */
export function employerDisplayName(name, year) {
  if (BANK_ALIAS.has(name)) name = BANK_ALIAS.get(name); /* era-c1 0019 */
  /* c38: the school was Heliopolis British International School until it moved to its present campus in 1998 and took the New Cairo name
     (cdcegypt.com/index.php/projects/item/13-education/46-ncbis: "Originally founded in 1978 as the Heliopolis British International School"; the 1998 move is from grokipedia.com/page/new_cairo_british_international_school, one source). New Cairo itself was created by decree in 2000. */
  if (name === 'New Cairo British International' && year < 1998) return 'Heliopolis British International School';
  /* Bank of Alexandria: Intesa Sanpaolo took part from 2007 and the bank took the ALEXBANK identity in 2010 (alexbank.com/en/retail/our-group/who-we-are). The pools carry the one bank as three rows ("Bank of Alexandria", "Bank of Alexandria (Intesa)", "AlexBank"), so all three read by year: Bank of Alexandria to 2006, Bank of Alexandria (Intesa) 2007-2009, AlexBank from 2010 (era-c1 0019: before, 2007-2009 listed two names and 2010 on listed AlexBank beside Bank of Alexandria (Intesa)). */
  if (name === 'Bank of Alexandria' || name === 'Bank of Alexandria (Intesa)' || name === 'AlexBank') return year < 2007 ? 'Bank of Alexandria' : year < 2010 ? 'Bank of Alexandria (Intesa)' : 'AlexBank';
  /* era-c1 0038: EGYPTAIR flew under four names. The airline's own story page (egyptair.com/en/about-egyptair/Pages/story.aspx) gives them: the government changed the name to Misr Airlines in 1935, MisrAir in 1946, MisrAir merged with Syrian Airlines in 1960 to form "United Arab Airlines-UAA", and the 1971 split produced EGYPTAIR. A 1960-1970 board therefore reads United Arab Airlines, never EgyptAir. The name the airline carried before 1935 is left as it is: neither the company nor the ministry states it, and the daily press is not a company or regulator source. */
  if (name === 'EgyptAir') {
    if (year < 1935) return name;
    if (year < 1946) return 'Misr Airlines';
    if (year < 1960) return 'MisrAir';
    if (year < 1971) return 'United Arab Airlines';
    return 'EgyptAir';
  }
  /* BOAC and BEA were merged into British Airways in 1974 (britishairways.com .../explore-our-past: "In 1974 British Airways was created by the merger of BOAC and BEA"), so from 1974 either predecessor reads British Airways and the three never show together. */
  if ((name === 'BOAC' || name === 'BEA') && year >= 1974) return 'British Airways';
  /* era-c1 0044: NUS took its present name on 8 August 1980, when the University of Singapore merged with Nanyang University. The National Archives of Singapore agency history (nas.gov.sg/archivesonline/government_records/agency-details/102) gives the chain: the University of Malaya from the 1949 merger, autonomous divisions in Singapore and Kuala Lumpur in 1959, "the establishment of the University of Singapore in 1962", and the 1980 merger (the merger Act is the National University of Singapore Bill 1980, sso.agc.gov.sg). The university exists in every year the game can be played, so this is a name change, not a gate: NUS from 1980, University of Singapore 1962 to 1979, University of Malaya in 1960 and 1961. */
  if (name === 'NUS') {
    if (year < 1962) return 'University of Malaya';
    if (year < 1980) return 'University of Singapore';
    return 'NUS';
  }
  /* era-c1 0044: EPFL took its name in 1969, when the Ecole polytechnique de l'Universite de Lausanne (EPUL) changed its name and joined ETH Zurich as Switzerland's second federal institute of technology (actu.epfl.ch/news/highlights-from-our-50th-anniversary-year/; epfl.ch/about/overview/ says the school was "renamed Ecole Polytechnique Federale de Lausanne in 1969"). The school goes back to 1853, so again a name change and not a gate: EPFL from 1969, EPUL before it. */
  if (name === 'EPFL' && year < 1969) return "Ecole Polytechnique de l'Universite de Lausanne (EPUL)";
  /* Mobinil became Orange on 8 Mar 2016 (english.ahram.org.eg/News/190478.aspx). */
  if (name === 'Orange Egypt' && year < 2016) return 'Mobinil';
  /* Click GSM was rebranded Vodafone Egypt in 2002 (web.vodafone.com.eg/en/about-this-report). */
  if (name === 'Vodafone Egypt' && year < 2002) return 'Click GSM';
  /* HSBC Bank Egypt: Hongkong Egyptian Bank 1982-1993 (one word, as in the 1982 decree and the bank's own annual report, hsbc.com .../hbeg2008ar-en.pdf), Egyptian British Bank from Jan 1994, HSBC from April 2001 (about.hsbc.com.eg). */
  /* National Commercial Bank was the surviving entity of the 1 April 2021 merger with Samba and took the name Saudi National Bank (ciratings.com/cra/saudi-national-banks-ratings-affirmed/); the pool already carries it as Saudi National Bank (SNB), so the two read as one from 2021. */
  if ((name === 'National Commercial Bank') && year >= 2021) return 'Saudi National Bank (SNB)';
  /* Saudi British Bank (SABB) took the name Saudi Awwal Bank (SAB) in April 2023 (sab.com newsroom, April 2023). */
  if (name === 'Saudi British Bank' && year >= 2023) return 'Saudi Awwal Bank';
  /* Algemene Bank Nederland (1964) and Amsterdam-Rotterdam Bank (1964) merged in 1991 into ABN AMRO (ABN AMRO Art & Heritage); from 1991 either reads ABN AMRO, so the three never show together. */
  if ((name === 'Algemene Bank Nederland' || name === 'Amsterdam-Rotterdam Bank') && year >= 1991) return 'ABN AMRO';
  if (name === 'HSBC Egypt' && year < 1994) return 'Hongkong Egyptian Bank';
  if (name === 'HSBC Egypt' && year < 2001) return 'Egyptian British Bank';
  /* Islamic Bank of Britain opened in 2004 and was renamed Al Rayan Bank in December 2014 (alrayanbank.co.uk/values-and-heritage). */
  if (name === 'Al Rayan Bank' && year < 2015) return 'Islamic Bank of Britain';
  /* The Mena House was run by Oberoi from 1971 until the contract ended on 31 Dec 2012 (cosmopolis.ch/mena-house-hotel). */
  if (name === 'Marriott Mena House Cairo' && year < 2013) return 'Mena House Oberoi';
  /* era-c1 0018: Citibank was The First National City Bank of New York from 30 Mar 1955, First National City Bank from 19 Jan 1962 and Citibank, N.A. from 1 Mar 1976 (FDIC BankFind history, banks.data.fdic.gov/bankfind-suite/bankfind/details/7213?bankfindLevelThreeView=History). */
  if (name === 'Citibank' && year < 1962) return 'The First National City Bank of New York';
  if (name === 'Citibank' && year < 1976) return 'First National City Bank';
  /* Brookfield: Brascan Limited from Jun 1969, EdperBrascan from Aug 1997, Brascan Corporation from Aug 2000, Brookfield Asset Management from Nov 2005 (bn.brookfield.com/share-information/brookfield-security-history). */
  if (name === 'Brookfield' && year < 1997) return 'Brascan Limited';
  if (name === 'Brookfield' && year < 2000) return 'EdperBrascan';
  if (name === 'Brookfield' && year < 2005) return 'Brascan Corporation';
  return name === 'Meta' && year < 2021 ? 'Facebook (Meta)' : name;
}
