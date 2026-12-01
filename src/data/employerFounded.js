// v416: founding years for employers named in the static EMPLOYERS lists, which carry no era data.
// Anchored facts (real founding or launch years), not tuning. An employer is offered only from its
// founding year on, so a 1978 job market no longer lists Google or OpenAI. Matching is by name
// prefix, so "Google Zurich" and "Google Australia" follow "Google". Names not listed here are
// left alone (unknown means no filter, same as before).
export const EMPLOYER_FOUNDED = [
  ['Google', 1998], ['DeepMind', 2010], ['OpenAI', 2015], ['Stripe', 2010], ['Moderna', 2010],
  ['Meta', 2004], ['Netflix', 1997], ['Amazon', 1994], ['Shopify', 2006], ['Cohere', 2019],
  ['OpenText', 1991], ['Spotify', 2006], ['Klarna', 2005], ['Grab', 2012], ['Sea Group', 2009],
  ['Careem', 2012], ['Noon', 2017], ['G42', 2018], ['Revolut', 2015], ['Monzo', 2015],
  ['BioNTech', 2008], ['Booking.com', 1996], ['Adyen', 2006], ['Atlassian', 2002], ['Canva', 2012],
  ['Afterpay', 2014], ['Zalando', 2008], ['N26', 2013], ['Mistral AI', 2023], ['Dataiku', 2013],
  ['Mercado Libre', 1999], ['Nubank', 2013], ['iFood', 2011], ['Flipkart', 2007],
  ['Bending Spoons', 2013], ['Rakuten', 1997], ['Getir', 2015], ['Trendyol', 2010],
  ['Instabug', 2012], ['Fawry', 2008], ['Bol.com', 1999], ['GE Vernova', 2024], ['Uber', 2009],
  ['Tesla', 2003], ['Adobe', 1982], ['Salesforce', 1999], ['Airbnb', 2008], ['Microsoft', 1975], ['Apple', 1976],
];
export function employerFoundedYear(name) {
  const n = String(name || '');
  for (const [k, y] of EMPLOYER_FOUNDED) if (n === k || n.startsWith(k + ' ')) return y;
  return null;
}
