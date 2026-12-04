import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {setPrice,operationsCatalogue,ensureOpsState,renderPricingSectionHtml,pricingEffectFor} from '../src/systems/businessOperations.js';
for(const country of ['usa','gbr','egy','jpn','ind']){const s=createNewLifeState({country,seed:6});ensureExtendedState(s);/* v624 - THE TYPE MATTERS. 'retail' sells from a catalogue (businessCatalog.js), and pricingEffectFor returns early for a
   catalogue business: its item list no longer drives revenue (v474). This test is about the price list that DOES drive
   revenue, so it uses a service business with no catalogue. The 1.10 expectation stays as the formatter prints it. */
const b={id:'tiny',typeId:'workshop',name:'Tiny Workshop',monthlyRev:1,monthlyCost:1,capitalInvested:100,staff:[]};ensureOpsState(s,b);const id=operationsCatalogue(b).items[0].id;b.prices[id]={price:1,standard:1};let r=setPrice(s,b,id,'up');assert.equal(r.price,1.1);assert(renderPricingSectionHtml(s,b).includes('1.10 ')); /* v223 - a fractional price prints two decimals: 1.10, not 1.1 */setPrice(s,b,id,'up');assert.equal(b.prices[id].price,1.2);assert(pricingEffectFor(s,b).revenueMult>1);for(let i=0;i<10;i++)setPrice(s,b,id,'up');assert.equal(b.prices[id].price,1.3);for(let i=0;i<10;i++)setPrice(s,b,id,'down');assert.equal(b.prices[id].price,.7);assert(pricingEffectFor(s,b).revenueMult<1);setPrice(s,b,id,'std');assert.equal(b.prices[id].price,1);const reload=JSON.parse(JSON.stringify(b));assert.equal(reload.prices[id].price,1);}
console.log('Low-unit worldwide price controls visibly move1to1.1, real demand effects,70-130%bounds, reset/reload pass');

const {productLaunchCost}=await import('../src/systems/businessProducts.js');assert.equal(productLaunchCost({monthlyRev:1}),1);assert.equal(productLaunchCost({monthlyRev:0}),1);
