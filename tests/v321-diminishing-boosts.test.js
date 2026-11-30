// v321: repeat pet adoptions and car buys give diminishing happiness boosts
// (1st full, 2nd half, 3rd+ quarter, min 1; pet stress relief -8/-4/-2/-2).
import assert from 'node:assert/strict';
import {createNewLifeState,ensureExtendedState} from '../src/core/schema.js';
import {adoptCompanionPet} from '../src/systems/completeLifeSystems.js';
import {finalizeCarPurchase} from '../src/systems/economyEngine.js';

function life(){
  const s=createNewLifeState({country:'egy',year:2010,month:3,name:'Probe',gender:'male'});
  ensureExtendedState(s);
  s.money.cash=10000000;
  s.drivingLicence.valid=true; s.drivingLicence.expiresYear=s.year+10;
  s.insurance.auto=true; /* Egypt has required motor liability cover since Law 652/1955; this test is about boosts, not the cover gate */
  return s;
}

// 1. pets: full, half, quarter, quarter; stress -8/-4/-2/-2
{
  const s=life();
  s.player.vitals.happiness=50; s.player.vitals.stress=50;
  const r1=adoptCompanionPet(s,'dog_golden');          // hap 9
  assert.ok(r1.ok);
  assert.equal(s.player.vitals.happiness,59,'first pet full +9');
  assert.equal(s.player.vitals.stress,42,'first pet -8 stress');
  const r2=adoptCompanionPet(s,'cat_mau');             // hap 7 -> 3.5 -> 4
  assert.ok(r2.ok);
  assert.equal(s.player.vitals.happiness,63,'second pet half (+4)');
  assert.equal(s.player.vitals.stress,38,'second pet -4 stress');
  assert.match(r2.msg,/smaller lift/);
  const r3=adoptCompanionPet(s,'bird_parrot');         // hap 6 -> 1.5 -> 2
  assert.ok(r3.ok);
  assert.equal(s.player.vitals.happiness,65,'third pet quarter (+2)');
  assert.equal(s.player.vitals.stress,36,'third pet -2 stress');
  const r4=adoptCompanionPet(s,'dog_shepherd');        // hap 8 -> 2
  assert.ok(r4.ok);
  assert.equal(s.player.vitals.happiness,67,'fourth pet quarter (+2)');
  assert.equal(s.player.vitals.stress,34,'fourth pet -2 stress');
}
// 2. cars: full, half, quarter
{
  const s=life();
  s.player.vitals.happiness=50;
  const spec=n=>({catalogId:'c'+n,name:'Test Car '+n,tier:'economy',body:'sedan',fullPrice:1000,monthlyUpkeep:50,happinessBoost:8});
  const r1=finalizeCarPurchase(s,spec(1),{});
  assert.ok(r1.ok);
  assert.equal(s.player.vitals.happiness,58,'first car full +8');
  const r2=finalizeCarPurchase(s,spec(2),{});
  assert.ok(r2.ok);
  assert.equal(s.player.vitals.happiness,62,'second car half (+4)');
  assert.match(r2.msg,/smaller lift/);
  const r3=finalizeCarPurchase(s,spec(3),{});
  assert.ok(r3.ok);
  assert.equal(s.player.vitals.happiness,64,'third car quarter (+2)');
}
// 3. min 1 floor: a low-boost car still gives 1 on the 4th
{
  const s=life();
  s.player.vitals.happiness=50;
  const spec=n=>({catalogId:'d'+n,name:'Plain '+n,tier:'economy',body:'sedan',fullPrice:1000,monthlyUpkeep:50,happinessBoost:2});
  finalizeCarPurchase(s,spec(1),{}); finalizeCarPurchase(s,spec(2),{}); finalizeCarPurchase(s,spec(3),{});
  // +2, +1, +1
  assert.equal(s.player.vitals.happiness,54);
  finalizeCarPurchase(s,spec(4),{});
  assert.equal(s.player.vitals.happiness,55,'quarter of 2 floors at +1');
}
// 4. money still moves on every buy (the boost is the only thing that dims)
{
  const s=life();
  const before=s.money.cash;
  finalizeCarPurchase(s,{catalogId:'e1',name:'A',tier:'economy',body:'sedan',fullPrice:1000,monthlyUpkeep:50,happinessBoost:4},{});
  finalizeCarPurchase(s,{catalogId:'e2',name:'B',tier:'economy',body:'sedan',fullPrice:3000,monthlyUpkeep:50,happinessBoost:4},{});
  assert.equal(s.money.cash,before-4000,'both purchases charged in full');
  assert.equal(s.cars.length,2);
}
console.log('v321 diminishing-boosts OK');
