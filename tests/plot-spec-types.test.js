import assert from 'node:assert/strict';
import { SPEC_TYPES, normaliseSpec, specQuote, typesForZoning, zoningRefusal } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { purchaseLandPlot, startCustomConstructionOnLand, landBuildQuote } from '../src/systems/completeLifeSystems.js';
import { LAND_PLOTS } from '../src/data/megaRealEstate.js';
const rates={perM2:eraBuildCostPerM2('egy',1996),convert:n=>n};
// chalet zoning
assert.ok(zoningRefusal('chalet','residential').includes('needs resort land'));
assert.equal(zoningRefusal('chalet','resort_chalet'),null);
assert.ok(!typesForZoning('residential').some(t=>['chalet','office_building','mixed_use_building'].includes(t.id)));
assert.ok(typesForZoning('resort_chalet').some(t=>t.id==='chalet'));
// each type snaps to own sets
for(const t of SPEC_TYPES){
  const s=normaliseSpec({typeId:t.id,fresh:true,floors:99,coverage:99,bedrooms:99,bathrooms:99});
  assert.ok(t.floors.includes(s.floors),t.id+' floors '+s.floors);
  assert.ok(t.coverages.includes(s.coverage),t.id+' coverage '+s.coverage);
  if(t.bedrooms.length)assert.ok(t.bedrooms.includes(s.bedrooms));
}
// tower lifts+lobby, office never livable
const tower=specQuote({typeId:'residential_tower',fresh:true,floors:10,coverage:40,finishId:'standard'},400,rates);
assert.ok(tower.spec.liftCount>=2&&tower.spec.lobby&&tower.spec.doorman);
const office=specQuote({typeId:'office_building',fresh:true,floors:4,coverage:50,finishId:'ultra_super_lux'},400,rates);
assert.equal(office.canLive,false);assert.equal(office.spec.bedrooms,0);
// screen total = ledger charge every type: quote total is upfront+draws basis; start on suitable plot where available
function lifeWith(zoning){
  const plot=LAND_PLOTS.find(l=>l.country==='egy'&&l.zoning===zoning);
  if(!plot)return null;
  const S=createNewLifeState({seed:99,country:'egy',birthYear:1971,gender:'m'});ensureExtendedState(S);
  S.country='egy';S.homeCountry='egy';S.year=1996;S.month=4;S.pacing='monthly';S.player.age=25;S.money.cash=9e11;S.housing.lands=[];S.housing.properties=[];
  const r=purchaseLandPlot(S,plot.id);assert.equal(r.ok,true,r.msg);return{S,land:S.housing.lands[0]};
}
let started=0;
for(const t of SPEC_TYPES){
  const ctx=lifeWith(t.zoning[0]);if(!ctx)continue;
  const spec={typeId:t.id,fresh:true,floors:t.floors[Math.min(1,t.floors.length-1)],coverage:t.coverages[0],finishId:'standard',contractorId:'standard'};
  const q=landBuildQuote(ctx.S,ctx.land.id,spec);if(q.refusal)continue;
  const before=ctx.S.money.cash;const r=startCustomConstructionOnLand(ctx.S,ctx.land.id,spec);
  assert.equal(r.ok,true,t.id+' '+r.msg);
  assert.equal(before-ctx.S.money.cash,q.upfront,t.id+' upfront');
  assert.equal(ctx.land.buildProject.totalCostPlayer,q.total,t.id+' ledger total');
  started++;
}
assert.ok(started>=5,'started '+started);
// chalet refused on residential plot through ledger path
{
  const ctx=lifeWith('residential');const r=startCustomConstructionOnLand(ctx.S,ctx.land.id,{typeId:'chalet',fresh:true,floors:1,coverage:25});
  assert.equal(r.ok,false);assert.ok(r.msg.includes('resort land'));
}
console.log('plot spec types ok, started',started);
// --- slice one: ratio, setbacks, year catalogue, amenities, water table ---
import { SERVICE_OPTIONS, optionsForYear, gardenGeometry, normaliseSpec as norm2 } from '../src/systems/landSpec.js';
const r98={perM2:eraBuildCostPerM2('egy',1998),convert:n=>n,year:1998,district:'Cairo'};
const villaPool=specQuote({typeId:'detached_villa',fresh:true,catalogueYear:1998,floors:2,coverage:40,poolSize:'small'},400,r98);
const villaNo=specQuote({typeId:'detached_villa',fresh:true,catalogueYear:1998,floors:2,coverage:40,poolSize:'none'},400,r98);
assert.ok(villaPool.total>villaNo.total&&villaPool.months===villaNo.months+1,'pool costs more, month longer');
// 1998: no double glazing, no split; 1960: no AC, no gas
assert.ok(!optionsForYear(SERVICE_OPTIONS,1998).some(o=>o.id==='glazing_double'||o.id==='ac_split'));
assert.equal(norm2({fresh:true,catalogueYear:1998,services:{ac:'split',glazing:'double'}}).services.ac,'none');
assert.ok(!optionsForYear(SERVICE_OPTIONS,1960).some(o=>o.id.startsWith('ac_')&&o.id!=='ac_none'||o.id==='gas_mains'));
// catalogue year prices: opened 1998 built 1999 still 1998
{
  const ctx=lifeWith('residential');ctx.S.year=1999;
  const spec={typeId:'detached_villa',fresh:true,catalogueYear:1998,floors:2,coverage:40,finishId:'standard'};
  const q=landBuildQuote(ctx.S,ctx.land.id,spec);
  const direct=specQuote(spec,ctx.land.areaM2,{perM2:eraBuildCostPerM2('egy',1998),convert:n=>n,year:1998,district:ctx.land.city});
  assert.equal(q.total,direct.total,'1998 catalogue prices in 1999');
}
// FAR: apartment 6x60 refused, 6x40 accepted (setbacks: derived dims, buildable check separate)
assert.ok(specQuote({typeId:'apartment_building',fresh:true,catalogueYear:1998,floors:6,coverage:60},400,r98).refusal?.includes('2.4'));
assert.equal(specQuote({typeId:'apartment_building',fresh:true,catalogueYear:1998,floors:6,coverage:40},400,{...r98,dimensions:{width:20,depth:20}}).refusal,null);
// setbacks: 20x20 refuses 50%
{
  const q=specQuote({typeId:'apartment_building',fresh:true,catalogueYear:1998,floors:3,coverage:50},400,{...r98,dimensions:{width:20,depth:20}});
  assert.ok(q.refusal&&q.geometry.buildableM2===168,q.refusal+' '+q.geometry.buildableM2);
}
// thin strips: usable garden zero when rear strip under 4m (twin rear 3)
assert.equal(gardenGeometry(norm2({typeId:'twin_house',fresh:true,floors:2,coverage:50}),400).usableGardenM2,0);
// basement Alexandria water table costs more than inland
{
  const base={typeId:'residential_tower',fresh:true,catalogueYear:1998,floors:10,coverage:30,parking:'basement'};
  const inland=specQuote(base,400,r98),alex=specQuote(base,400,{...r98,district:'Alexandria'});
  assert.ok(alex.total>inland.total&&alex.waterTable&&alex.basementLeakChance>0);
}
// tower three phase; total=ledger every type at 1998 and 2008 (quote total recorded)
assert.equal(tower.spec.services.threePhase,true);
for(const year of [1998,2008])for(const t of SPEC_TYPES){
  const ctx=lifeWith(t.zoning[0]);if(!ctx)continue;ctx.S.year=year;
  const spec={typeId:t.id,fresh:true,catalogueYear:year,floors:t.floors[Math.min(1,t.floors.length-1)],coverage:t.coverages[0],finishId:'standard'};
  const q=landBuildQuote(ctx.S,ctx.land.id,spec);
  if(q.refusal)continue;
  const r=startCustomConstructionOnLand(ctx.S,ctx.land.id,spec);
  assert.equal(r.ok,true,t.id+' '+year+' '+r.msg);
  assert.equal(ctx.land.buildProject.totalCostPlayer,q.total,t.id+' '+year+' ledger');
}
console.log('plot spec slice one ok');
