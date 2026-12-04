import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {createBusiness,migrateBusinesses,computeBusinessMonth} from '../src/systems/businessEngine.js';
import {convertBusinessFiguresCurrency} from '../src/systems/businessLegacy.js';
import {openBranchOfType,branchTypeSetupCost} from '../src/systems/businessBranches.js';
import {listCommercialPremises} from '../src/systems/businessPremises.js';
import {roleWageLocal} from '../src/systems/businessStaff.js';
/* v624 - THE COUNTRY SETS THE BOOKS, AND THE RENT IS TAKEN ONCE.
   First the books: this file used to convert the parent's books to the player's new country and then assert that a branch
   opened back in Alexandria books in that same money. A business books in the money of the country it trades in - a branch
   in Alexandria books in Egyptian pounds whether its owner lives in Cairo or Chicago - so that line pinned a player's
   preference as if it were the books.
   Then the rent. The wallet was asserted to pay the setup plus one month's rent, while the month's own P&L charged the same
   month again: every signing paid the rent twice, and on a branch abroad the signing charge went through a converter, so
   20,655 EGP of rent appeared as 370 USD beside the same rent charged again in the month. The month's P&L is the one owner
   now. Measured after the fix: opening the branch moves the setup and nothing else out of the wallet, and the first month
   that settles carries the rent once. */
for(const residence of ['usa','gbr','egy']){
 const s=createNewLifeState({country:'egy',seed:24});ensureExtendedState(s);s.year=2026;s.player.age=30;s.money.cash=1e7;assert(createBusiness(s,'cafe','Remote Cafe',{mode:'full_time'}).ok);const parent=s.career.businesses[0];s.country=residence;s.city=residence==='egy'?'Cairo':'Abroad';convertBusinessFiguresCurrency(s,parent,residence);s.money.cash=1e7;
 /* the parent trades in Egypt, so migrateBusinesses puts its books back in Egyptian pounds before the branch is built */
 migrateBusinesses(s);
 const quote=branchTypeSetupCost(s,parent,'Alexandria','shop');const rent=listCommercialPremises(s,'Alexandria','egy','egy').find(u=>u.unitId==='comm_shop');const before=s.money.cash;const r=openBranchOfType(s,parent,'Alexandria','shop');assert(r.ok);const b=r.branch;
 assert.equal(b.figuresCurrency,'egy');
 assert.equal(b.premises.monthlyRentLocal,rent.monthlyRentLocal);
 assert.equal(b.monthlyRev,Math.round(parent.monthlyRev*.45));
 assert.equal(before-s.money.cash,b.capitalInvested,'the wallet pays exactly the setup the branch records, and no month of rent');
 assert.equal(b.capitalInvested,quote.setupCost,'and that setup is the one the card quotes');
 for(const e of b.staff)assert.equal(e.wageLocal,Math.round(roleWageLocal(s,e.role,'egy',b)));
 const reload=JSON.parse(JSON.stringify(s));migrateBusinesses(reload);const rb=reload.career.businesses.find(x=>x.id===b.id);assert.equal(rb.figuresCurrency,'egy');assert.equal(rb.premises.monthlyRentLocal,rent.monthlyRentLocal);
 const cashBefore=reload.money.cash;const pl=computeBusinessMonth(reload,rb);
 assert.equal(pl.rent,rent.monthlyRentLocal,'the month carries the rent, once');
 assert.equal(reload.money.cash,cashBefore,'and the wallet is not charged it a second time');
 assert(Number.isFinite(pl.net));
}
console.log('Remote branches inherit parent books, the setup is all the wallet pays, the rent is charged once in the month it belongs to, native starter wage conversion and reload pass');
