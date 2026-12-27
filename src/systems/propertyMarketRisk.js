import{hashSeed}from'../core/rng.js';
/* Fictional seeded market scenarios, not national forecasts. A shared
   country-year shock prevents rerolling by buying another property.
   Weak19-C: the same shock now reaches a developed unit's sale price
   (propertyDev.unitSaleNow), as familyFortune's comment always claimed
   it did for the player's own property. The yearly figures themselves
   are unchanged, so family estates keep their exact history; what is
   new is the cumulative factor between two years and a plain-words
   cycle line. All of it is a modelled scenario, labelled as such. */
export function propertyMarketYear(S,country){
 const roll=(hashSeed(`${S.seed}|housing|${country}|${S.year}`)%10000)/10000;
 const realChange=roll<.12?-.14:roll<.30?-.05:roll<.80?.015:.07;
 return{realChange,label:realChange<-.1?'housing downturn':realChange<0?'soft housing market':realChange>.05?'strong housing market':'steady housing market'};
}
/* Real (after-inflation) housing index for one country in one year:
   the seeded yearly shocks compounded from 1960. Deterministic in
   seed+country+year, so reloading or buying another unit cannot
   reroll a year that has already happened. */
function marketIndex(S,country,year){
 const y=Math.max(1900,Math.min(2200,Math.round(Number(year)||1960)));
 let idx=1;
 if(y>=1960){for(let k=1960;k<=y;k++)idx*=1+propertyMarketYear({seed:S.seed,year:k},country).realChange;}
 else{for(let k=y+1;k<1960;k++)idx/=1+propertyMarketYear({seed:S.seed,year:k},country).realChange;}
 return idx;
}
/* How much the real housing market moved between the year a price was
   minted and the year it is read. Capped so a century of compounding
   a modelled scenario cannot price a flat at a fantasy multiple;
   the cap is part of the model and the card says "about". */
export const MARKET_FACTOR_CAP={low:0.45,high:2.2};
export function propertyMarketFactor(S,country,fromYear,toYear){
 if(!S||S.seed==null||!country)return 1;
 const from=Number(fromYear),to=Number(toYear);
 if(!from||!to||from===to)return 1;
 const f=marketIndex(S,country,to)/marketIndex(S,country,from);
 return Math.max(MARKET_FACTOR_CAP.low,Math.min(MARKET_FACTOR_CAP.high,f));
}
/* The cycle in plain words: this year beside the two before it, so a
   single soft year inside a strong run does not read as a crash. */
export function propertyCycle(S,country){
 const y=Number(S.year)||2026;
 const years=[y-2,y-1,y].map(k=>propertyMarketYear({seed:S.seed,year:k},country));
 const avg=years.reduce((n,m)=>n+m.realChange,0)/3;
 const label=avg<-.04?'housing downturn':avg<0?'soft housing market':avg>.04?'strong housing market':'steady housing market';
 return{label,avgRealChange:avg,thisYear:years[2],
  line:`Housing market here: ${label} (modelled). Sale prices move with it; rent follows wages instead.`};
}
