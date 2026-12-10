import{traceDelivery}from'./companyLots.js';

import{recipeCapacity,consumeRecipe,recipeQuote}from './companyInputs.js';
import{catalogFor}from'./companyCatalogData.js';
/* Pure monthly item subledger. Caller owns cash settlement and shared fixed cost.
   Not connected to existing saves until the explicit migration boundary is built. */
/* v554 ONE PRICE SCALE. Design decision: the country conversion is the only price scale, and an espresso in
   Egypt is 57 EGP, not 14. A food company's menu used to be priced as a multiple of a salary-derived anchor, which
   put its espresso at about a quarter of what the same espresso costs on the plain catalogue, so the same country,
   the same year and the same drink had two prices. The menu multipliers are kept exactly as they were — only the unit
   they multiply changes, from a salary anchor to a USD 2026 price. One unit is USD 3.69 of 2026 price, which is what
   the plain catalogue charges for the espresso this menu's own 0.65-unit espresso is: 0.65 x 3.69 = 2.40, the plain
   catalogue's espresso. Its goods multiplier is converted the same way, so a 0.22-unit input costs the plain
   catalogue's 0.45. Every other sector still multiplies its old anchor and is listed in the report as not yet moved:
   moving it needs a USD price for each of its items, and inventing those would be worse than the split. */
export const FOOD_PRICE_UNIT_USD = 2.4 / 0.65;
export const FOOD_COST_UNIT_USD = 3.72;
export function createItemLedger(b,basePrice,localOf){
  const food=(b?.enterprise?.sector==='food'&&Number(b?.enterprise?.niche||0)===0)&&typeof localOf==='function'; /* USD menu scale is coffee-counter anchor; lunch/catering price off enterprise ticket, same anchor as inputs */
  return{version:1,lastMonth:null,lastResult:null,usdScale:food||undefined,items:catalogFor(b).map((r,i)=>{
    const price=food?Math.max(1,Math.round(localOf(r[1]*FOOD_PRICE_UNIT_USD))):Math.max(1,Math.round(basePrice*r[1]));
    const input=food?Math.max(1,Math.round(localOf(r[2]*FOOD_COST_UNIT_USD))):Math.max(1,Math.round(basePrice*r[1]*r[2]));
    return{id:'item_'+i,name:r[0],price,basePrice:price,input,load:r[3],weight:r[4],role:r[5],cycle:r[6],active:i<2,stock:0,stockValue:0,pending:null,wip:null,history:[]};})};}
/* A food company that opened before the scale moved carries the old anchor in its stored prices. Re-price the menu
   once, in place: same items, same stock, same orders, prices and goods costs on the one scale. Runs once per company
   and is a no-op afterwards. */
export function repriceFoodCatalog(S,b,localOf){
  const c=b?.catalog;
  if(!c||!Array.isArray(c.items)||c.usdScale)return false;
  if((b.enterprise||b.tech||{}).sector!=='food'||Number((b.enterprise||{}).niche||0)!==0||typeof localOf!=='function')return false;
  const rows=catalogFor(b);
  c.items.forEach((item,i)=>{
    const r=rows[i]; if(!r)return;
    const moved=item.basePrice>0?Math.max(0.5,Math.min(2,item.price/Math.max(1,item.basePrice))):1;
    item.basePrice=Math.max(1,Math.round(localOf(r[1]*FOOD_PRICE_UNIT_USD)));
    item.price=Math.max(1,Math.round(item.basePrice*moved));
    item.input=Math.max(1,Math.round(localOf(r[2]*FOOD_COST_UNIT_USD)));
  });
  c.usdScale=true;
  return true;
}
/* What this line would sell in a month with stock on hand. Mirrors settleItemLedger's
   allocation exactly (same shares, same rotation, same demand decrements) but ignores
   stock, because the order being sized is what puts stock on the shelf. */
export function expectedItemSales(ledger,{month,capacity,demand,workforceFactor=1}){
 const items=ledger.items,active=items.filter(x=>x.active),weight=active.reduce((s,x)=>s+x.weight,0);
 const planned=Math.max(0,capacity)*Math.max(0,Math.min(1,workforceFactor)),pool=Math.max(0,Math.floor(demand));
 const reserved=items.filter(x=>x.wip).reduce((s,x)=>s+x.wip.quantity*x.load,0);
 let remaining=Math.max(0,planned-reserved),remainingDemand=pool;
 const shares=new Map(active.map(x=>[x.id,weight?remaining*x.weight/weight:0]));
 const demandShares=new Map();let allocated=0;
 for(const x of active){const n=Math.floor(pool*x.weight/Math.max(1,weight));demandShares.set(x.id,n);allocated+=n;}
 const rotated=active.length?[...active.slice(month%active.length),...active.slice(0,month%active.length)]:[];
 for(const x of rotated.sort((a,b)=>(pool*b.weight/Math.max(1,weight)%1)-(pool*a.weight/Math.max(1,weight)%1))){if(allocated>=pool)break;demandShares.set(x.id,demandShares.get(x.id)+1);allocated++;}
 const ordered=active.length?[...items.filter(x=>x.wip),...rotated.filter(x=>!x.wip),...items.filter(x=>!x.active&&!x.wip)]:items;
 const out=new Map();
 for(const item of ordered){
  const ratio=item.price/Math.max(1,item.basePrice);
  const wanted=item.active?Math.min(remainingDemand,Math.max(0,Math.floor((demandShares.get(item.id)||0)/Math.max(.5,ratio**1.2)))):0;
  remainingDemand-=wanted;
  if(item.wip){out.set(item.id,{wanted,capQty:0,units:0,capacityBound:false,inProgress:true});continue;}
  if(!item.active){out.set(item.id,{wanted:0,capQty:0,units:0,capacityBound:false});continue;}
  const maxPoints=Math.min(remaining,Math.max(shares.get(item.id)||0,item.load));
  const capQty=Math.max(0,Math.floor(maxPoints/item.load));
  const units=Math.min(wanted,capQty);
  remaining-=units*item.load;
  out.set(item.id,{wanted,capQty,units,capacityBound:capQty<wanted});
 }
 return out;
}
/* v730 - the unit cost the order charges is the real one, not a whole currency unit: a card that shows 2
   while the month banks 1.72 is the same fault the P&L had before v747. Rounding happens only in display. */
export function itemUnitCost(item,inputFactor=1){return Math.max(0.01,Math.round(item.input*inputFactor*100)/100);}
export function quoteItemOrder(item,quantity,inputFactor=1,reliability=1){const q=Math.max(0,Math.floor(quantity)),unit=itemUnitCost(item,inputFactor);if(!q||item.pending||!item.active)return null;return{quantity:q,unit,cost:Math.round(q*unit*100)/100,reliability};}
export function settleItemLedger(ledger,{month,capacity,demand,inputFactor=1,priceFactor=1,stocked=false,deliveryRoll=0,spoilageRate=0,workforceFactor=1,inputLedger=null,recipes=null,meteredInputs=false}){if(ledger.lastMonth===month&&ledger.lastResult)return ledger.lastResult;const items=ledger.items,active=items.filter(x=>x.active),weight=active.reduce((sum,x)=>sum+x.weight,0),planned=Math.max(0,capacity)*Math.max(0,Math.min(1,workforceFactor)),pool=Math.max(0,Math.floor(demand)),rows=[];let remaining=planned,remainingDemand=pool,invoice=0,spending=0;
 // Equal-weight capacity allocation is computed before production. Spare capacity
 // is intentionally left unused rather than giving earlier rows unfair priority.
 const reserved=items.filter(x=>x.wip).reduce((sum,x)=>sum+x.wip.quantity*x.load,0);remaining=Math.max(0,planned-reserved);const reservedUsed=Math.min(planned,reserved),workRatio=reserved?reservedUsed/reserved:1;const freeCapacity=remaining;const shares=new Map(active.map(x=>[x.id,weight?freeCapacity*x.weight/weight:0]));let allocatedDemand=0;const demandShares=new Map();for(const x of active){const n=Math.floor(pool*x.weight/Math.max(1,weight));demandShares.set(x.id,n);allocatedDemand+=n;}const rotated=active.length?[...active.slice(month%active.length),...active.slice(0,month%active.length)]:[];for(const x of rotated.sort((a,b)=>(pool*b.weight/Math.max(1,weight)%1)-(pool*a.weight/Math.max(1,weight)%1))){if(allocatedDemand>=pool)break;demandShares.set(x.id,demandShares.get(x.id)+1);allocatedDemand++;}
 const ordered=active.length?[...items.filter(x=>x.wip),...rotated.filter(x=>!x.wip),...items.filter(x=>!x.active&&!x.wip)]:items;for(const item of ordered){let received=0,receiptCost=0,expired=0,costAtExpiry=0,units=0,direct=0,allocated=0,lost=0,contractPrice=null,materialTrace=[];/* v553: the price the player sets is the price the market charges. No country, competition or
     recipe factor sits between the stored price and the money taken. */
 /* v558 - PIASTRES, NOT POUNDS. A cup of coffee in 1997 Cairo cost about 0.89 EGP and sold for 3.00; rounding both
     to the pound made the card print a cost of 1 and a margin of 67% against a real 70%. The ledger charges the price
     and the goods to the piastre; the row totals stay whole. */
 const price=Math.max(0.01,Math.round(Number(item.price)*100)/100),input=Math.max(0.01,Math.round(Number(item.input*inputFactor)*100)/100);if(stocked&&item.stock>0&&spoilageRate>0){/* v830 - SPOILAGE IS WHAT THE SHOP BOUGHT BADLY, NOT WHAT IT HOLDS. The rate now falls only on the units above this month's own expected demand for the line (demandShares, built above from the pool and the line's weight), so a shelf carrying what the shop sells does not rot and only stock bought beyond the door is written off. */const demandForLine=Math.max(0,Number(demandShares.get(item.id))||0);expired=Math.min(Math.max(0,item.stock-demandForLine),Math.ceil(item.stock*spoilageRate));const cost=item.stock?item.stockValue/item.stock:0;costAtExpiry=cost;item.stock-=expired;item.stockValue=Math.max(0,item.stockValue-expired*cost);}if(item.pending&&deliveryRoll<item.pending.reliability){received=item.pending.quantity;receiptCost=item.pending.cost;item.stock+=received;item.stockValue+=receiptCost;item.pending=null;invoice+=receiptCost;}
 const ratio=item.price/Math.max(1,item.basePrice),wanted=item.active?Math.min(remainingDemand,Math.max(0,Math.floor((demandShares.get(item.id)||0)/Math.max(.5,ratio**1.2)))):0;remainingDemand-=wanted;
 if(item.wip){const w=item.wip;allocated=w.quantity*item.load*workRatio;w.progress=Math.min(w.months,(w.progress??w.paidMonths??1)+workRatio);const cumulative=w.progress>=w.months-1e-8?w.totalCost:Math.floor(w.totalCost*w.progress/w.months),due=Math.max(0,cumulative-w.paid);w.paid+=due;spending+=w.prepaid?0:due;if(w.progress>=w.months-1e-8){units=w.quantity;direct=w.totalCost;contractPrice=w.price;materialTrace=w.materialTrace||[];item.wip=null;}else{w.due=month+Math.ceil(w.months-w.progress);lost=wanted;}}
 else if(item.active){const maxPoints=Math.min(remaining,Math.max(shares.get(item.id)||0,item.load)),capQty=Math.max(0,Math.floor(maxPoints/item.load)),shelfQty=inputLedger?meteredInputs?(Object.keys(recipes[Number(item.id.slice(5))]||{}).every(id=>inputLedger.inputs[id]?.available!==false)?Infinity:0):recipeCapacity(inputLedger,recipes[Number(item.id.slice(5))]||{}):stocked?item.stock:Infinity,qty=Math.min(wanted,capQty,shelfQty);item._bound=qty>=wanted?'people':(capQty<=shelfQty?'staff':'stock');allocated=qty*item.load;remaining-=allocated;if(item.cycle>0&&qty>0){const material=inputLedger?consumeRecipe(inputLedger,recipes[Number(item.id.slice(5))]||{},qty):null;const totalCost=material?Math.round(material.cost):qty*input,months=item.cycle,first=Math.floor(totalCost/months);item.wip={quantity:qty,price,input,totalCost,months,due:month+months-1,paid:first,progress:1,prepaid:!!inputLedger,materialTrace:material?.trace||[]};spending+=inputLedger?0:first;if(months===1){units=qty;direct=totalCost;materialTrace=material?.trace||[];item.wip=null;}}
 else{units=qty;if(inputLedger){if(meteredInputs){direct=Math.round(recipeQuote(inputLedger,recipes[Number(item.id.slice(5))]||{})*qty);spending+=direct;}else{const material=consumeRecipe(inputLedger,recipes[Number(item.id.slice(5))]||{},qty);direct=Math.round(material.cost);materialTrace=material.trace;}}else if(stocked){const average=item.stock?item.stockValue/item.stock:0;direct=Math.round(qty*average);item.stock-=qty;item.stockValue=Math.max(0,item.stockValue-qty*average);}else{direct=qty*input;spending+=direct;}}lost=Math.max(0,wanted-qty);}
 const soldPrice=contractPrice??price;
 // Completed WIP must use its original sale quote, never today's control.
 traceDelivery(inputLedger,month,item.name,units,units*soldPrice,materialTrace);
 const row={id:item.id,name:item.name,units,price:soldPrice,revenue:units*soldPrice,direct,contribution:units*soldPrice-direct,received,invoice:receiptCost,stock:item.stock,expired,/* v613 - WHAT THE LOST UNITS COST THE SHELF, NOT THE CATALOGUE. The units that expired were written off at the average the shelf paid for them (see cost above); the row carries that money so the month never values them at today's invoice. */expiredCost:expired*costAtExpiry,demand:wanted,lost,capacityUsed:allocated,bound:item._bound||'people'};rows.push(row);item.last=row;item.history.push({...row,month});if(item.history.length>12)item.history=item.history.slice(-12);
 }
 const result={month,rows,revenue:rows.reduce((a,x)=>a+x.revenue,0),units:rows.reduce((a,x)=>a+x.units,0),inventoryCost:invoice,variableCost:spending,directConsumed:rows.reduce((a,x)=>a+x.direct,0),capacity:planned,capacityUsed:rows.reduce((a,x)=>a+x.capacityUsed,0),demandPool:pool,demandAllocated:pool-remainingDemand};ledger.lastMonth=month;ledger.lastResult=result;return result;}
