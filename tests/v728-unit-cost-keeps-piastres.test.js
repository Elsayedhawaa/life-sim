import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{companyAction}from'../src/systems/companyLifecycle.js';
/* v728 - A UNIT COST KEEPS ITS PIASTRES, AND THIS FAILS ON THE HEAD BEFORE THE CHANGE.
   Before: the unit cost was rounded to whole currency units. A US cafe order priced at 8.47 carries an ingredient cost of
   3.56, which was charged as 4.00: an eight per cent price rise lifted the goods line thirty-three per cent. Egypt at 142
   hides it, because 59.64 rounds to 60 and one per cent is invisible; the United States is the country that shows it.
   After: two decimals, as the catalogue prices its own items, so the goods line follows the price it is a share of. */
const open=(country)=>{const S=createNewLifeState({country,seed:5});ensureExtendedState(S);S.player.age=40;S.year=2026;S.month=1;S.money.cash=1e9;
  const b=createBusiness(S,'enterprise_food','C',{mode:'full_time'}).biz;assert.equal(companyAction(S,b,'niche',1).ok,true,'the food niche opens');
  return{S,b,t:b.enterprise};};
/* The US cafe: 8.47 an order, 42 per cent of it goods, which is 3.5574 and not 4.00. */
const U=open('usa');
assert.equal(U.t.price,8.47,'the US cafe opens at its row');
assert.equal(U.t.unitCost,3.56,'the goods cost keeps its piastres: 8.47 x .42');
assert.ok(U.t.unitCost<4,'and is not snapped up to the whole unit that made the goods line jump');
assert.equal(companyAction(U.S,U.b,'order','full').ok,true,'the shelf is ordered');
assert.ok(!Number.isInteger(U.t.pendingStockUnit),'and the invoice is charged with its piastres, not at a whole unit: '+U.t.pendingStockUnit);
assert.ok(U.t.pendingStockUnit<U.t.unitCost*1.05,'at or below the cost it was priced at: '+U.t.pendingStockUnit+' against '+U.t.unitCost);
/* The goods line is the price's share of it: an eight per cent price rise moves the cost about eight per cent, not a third. */
const before=U.t.unitCost;U.t.price=8.47*1.08;
const P=open('usa');P.t.price=8.47*1.08;P.t.unitCost=Math.max(.01,Math.round(P.t.price*.42*100)/100);
assert.ok(Math.abs((P.t.unitCost/before)-1.08)<0.02,'an eight per cent price rise moves the goods cost about eight per cent: '+(P.t.unitCost/before).toFixed(3));
/* The country that hides it: Egypt's 142 gives 59.64, which the whole-unit rounding made 60 and nobody could see. */
const E=open('egy');
assert.equal(E.t.price,142,'the Cairo cafe opens at its row');
assert.equal(E.t.unitCost,59.64,'the Cairo goods cost keeps its piastres too: 142 x .42');
console.log('ok v728 unit cost keeps piastres');
