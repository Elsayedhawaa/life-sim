import assert from'node:assert/strict';
import{createNewLifeState,ensureExtendedState}from'../src/core/schema.js';
import{createBusiness}from'../src/systems/businessEngine.js';
import{launchUnitFor,listCommercialPremises}from'../src/systems/businessPremises.js';
/* TWO CHANGES THAT MUST BE OBSERVABLE, EACH PINNED TO WHAT IT LOOKED LIKE BEFORE IT (parent ruling, 5 Dec 2026). A test that
   is green on both sides of a change tests nothing, so each assertion here fails on the tree before its commit.

   1. v707, A CLEANING CONTRACTOR RENTS A BACK OFFICE. Before: enterprise_facility sat in no unit family, so a three-person
      London office opened in comm_shop, "Small shop", 45 m2, 765 a month at the shop median. After: unit_backoffice_small,
      "Back office", 30 m2, 930 a month at the sourced London office rate (Boxpod, Dec 2026, 31.39 GBP a sq m a month). */
{
  const S=createNewLifeState({country:'gbr',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;
  createBusiness(S,'enterprise_facility','F',{mode:'full_time'});
  const unit=launchUnitFor(S,'enterprise_facility',null,S.city)||listCommercialPremises(S,S.city,'gbr','gbr',S.career.businesses.at(-1))[0];
  assert.equal(unit.unitId,'unit_backoffice_small',`a cleaning contractor opens in a back office, not a shop (was comm_shop)`);
  assert.equal(unit.label,'Back office',`and the card says back office (was "Small shop")`);
  assert.equal(unit.areaM2,30,`30 m2, the size of a back office and a store (was 45)`);
  /* v721 - RE-CUT: v718 gave the contractor's back office its own sourced row (Glenny Q1 2026, secondary industrial, 15.70 a
   sq m), because the office median is the price of a unit with a shop window and a reception, which a contractor's store is
   not. The assertion now pins the back-office row, and the office median is asserted NOT to be what this unit pays. */
  assert.equal(unit.rentPerSqm,16,`priced at the sourced London back-office rate, 15.70 a sq m (v718; the office median was 31.39)`);
  assert.notEqual(unit.rentPerSqm,31,'and it no longer pays the prime-office median');
  assert.notEqual(unit.unitId,'comm_shop',`the shop rung is not what a contractor gets`);
}
/* 2. v705, TOKYO SHOPS READ A SOURCED ROW. Before: Japan had no commercial sheet, so a Tokyo shop fell through to the USD
   baseline and a 45 m2 unit read 90,000 JPY a month. After: AtHome's 2025 first-half median asking ground-floor rent,
   25,729 JPY a tsubo including common fees, converted at 3.30579 to the tsubo is 7,783 a sq m a month, so 45 m2 is 350,235.
   The rent is asserted against its own row as well as against the number, so the row moving later fails here in words. */
{
  const S=createNewLifeState({country:'jpn',seed:5});ensureExtendedState(S);S.year=2026;S.month=1;S.player.age=40;S.money.cash=1e9;
  createBusiness(S,'cafe','T',{mode:'full_time'});
  const unit=launchUnitFor(S,'cafe',null,S.city)||listCommercialPremises(S,S.city,'jpn','jpn',S.career.businesses.at(-1))[0];
  assert.equal(unit.unitId,'comm_shop',`the Tokyo cafe is still a shop`);
  assert.equal(unit.rentPerSqm,7783,`Tokyo's sourced shop row, 25,729 JPY a tsubo / 3.30579 (was a 2,000 JPY a sq m USD baseline)`);
  assert.equal(unit.monthlyRentLocal,350235,`a 45 m2 Tokyo shop reads 350,235 a month (was 90,000 on the old tree)`);
  assert.notEqual(unit.monthlyRentLocal,90000,`and it is no longer the baseline's 90,000`);
}
console.log('ok v710 premises and Tokyo rent are observable');
