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
assert.ok(tower.spec.lobby&&tower.spec.doorman);
assert.equal(normaliseSpec({typeId:'residential_tower',fresh:true,floors:10,liftCount:0}).liftCount,0,'elevator never forced');
const office=specQuote({typeId:'office_building',fresh:true,floors:4,coverage:50,finishId:'ultra_super_lux'},400,rates);
assert.equal(office.canLive,false);assert.equal(office.spec.bedrooms,0);
// screen total = ledger charge every type: quote total is upfront+draws basis; start on suitable plot where available
function lifeWith(zoning){
  const plot=LAND_PLOTS.find(l=>l.country==='egy'&&l.zoning===zoning&&(!l.launchYear||l.launchYear<=1996));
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
  // suggested coverage snaps down to the type's own set: 42% buildable -> 40% chip, never 42%
  assert.ok(q.refusal.endsWith('Try covering 40% of the plot.'),q.refusal);
  assert.ok(!q.refusal.includes('covering 42%'),q.refusal);
}
// usable garden is the rear strip at any depth: 3m rear setback counts, front/side do not
{
  const villa=gardenGeometry(norm2({typeId:'detached_villa',fresh:true,floors:2,coverage:40}),400);
  assert.equal(villa.gardenM2,240,'villa garden');assert.equal(villa.usableGardenM2,55,'villa usable = rear strip');
  assert.ok(gardenGeometry(norm2({typeId:'twin_house',fresh:true,floors:2,coverage:50}),400).usableGardenM2>0,'3m rear non-zero');
  const shallow=gardenGeometry(norm2({typeId:'detached_villa',fresh:true,floors:2,coverage:40}),400);
  const deeper=gardenGeometry(norm2({typeId:'detached_villa',fresh:true,floors:2,coverage:40}),600);
  assert.ok(deeper.depth>shallow.depth&&deeper.usableGardenM2>shallow.usableGardenM2,'deeper plot usable grows '+shallow.usableGardenM2+'->'+deeper.usableGardenM2);
}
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
// --- part two: boundary, shops, district standing, styles, widened rows ---
import { BOUNDARIES, GATE_TYPES, SHOP_TRADES, DESIGN_STYLES, districtStanding, maxShopsFit } from '../src/systems/landSpec.js';
const qAt=(spec,year=1998,district='Nasr City')=>specQuote({fresh:true,catalogueYear:year,...spec},400,{perM2:eraBuildCostPerM2('egy',year),convert:n=>n,year,district});
// 1962: no motor, stone cladding style, mobile shop, 1990s style; 1995: no 1950s style
assert.ok(!optionsForYear(DESIGN_STYLES,1962).some(s=>['stone_compound','mediterranean','neo_islamic','concrete_tile'].includes(s.id)));
assert.equal(norm2({fresh:true,catalogueYear:1962,gateMotor:true}).gateMotor,false);
assert.ok(!optionsForYear(SHOP_TRADES,1962).some(t=>t.id==='mobile'));
assert.ok(!optionsForYear(DESIGN_STYLES,1995).some(s=>s.id==='modern_1950s'||s.id==='colonial'));
// brick cannot exceed 3 floors
assert.ok(qAt({typeId:'apartment_building',floors:4,coverage:40,structure:'brick'}).refusal?.includes('3 floors'));
// shops: fit calculation, floor-above penalty, trade dropped at spec time (tenant decides at letting), sold stops income and service
assert.ok(maxShopsFit(norm2({typeId:'apartment_building',fresh:true,shopTrade:'bakery',shopFrontage:8}),400)<4);
const noShops=qAt({typeId:'apartment_building',floors:4,coverage:40,shops:0});
const rentShops=qAt({typeId:'apartment_building',floors:4,coverage:40,shops:2,shopTrade:'pharmacy',shopFrontage:5,shopTenure:'rent'});
const soldShops=qAt({typeId:'apartment_building',floors:4,coverage:40,shops:2,shopTrade:'pharmacy',shopFrontage:5,shopTenure:'sell'});
assert.ok(rentShops.shopRentMonthly>0&&rentShops.rentMult<noShops.rentMult,'shops cut floor-above rent');
assert.equal(soldShops.shopRentMonthly,0);assert.ok(soldShops.shopSaleProceeds>0);
assert.ok(soldShops.serviceMonthly<rentShops.serviceMonthly,'sold shop leaves the service charge too, it is not his');
assert.ok(!optionsForYear(SHOP_TRADES,1996).some(t=>t.id==='mobile'));
assert.equal(norm2({typeId:'apartment_building',fresh:true,catalogueYear:1996,shops:1,shopTrade:'mobile'}).shopTrade,undefined,'trade is dropped at spec time, the tenant decides at letting');
// district standing: shop rent moves more than flat rent; noise penalty above 1.3
{
  const quiet=districtStanding('Shubra',2010),prime=districtStanding('Zamalek',2010);
  assert.ok(Math.pow(prime.index,1.4)/Math.pow(quiet.index,1.4)>Math.pow(prime.index,0.5)/Math.pow(quiet.index,0.5));
  const q=qAt({typeId:'apartment_building',floors:4,coverage:40},2010,'Zamalek');
  assert.ok(q.noisePenalty<1&&q.standingLabel==='prime');
}
// boundary moves burglary risk
assert.ok(qAt({typeId:'detached_villa',floors:2,coverage:40,boundary:'none'}).burglaryMult>
          qAt({typeId:'detached_villa',floors:2,coverage:40,boundary:'brick_timber'}).burglaryMult);
console.log('plot spec part two ok');
// --- part three: terraces/balconies/roof rooms, design, bathrooms/wardrobes ---
{
  const villaOff=qAt({typeId:'detached_villa',floors:2,coverage:40,terrace:'none',balcony:'none',roofRoom:'none'});
  const villaOn=qAt({typeId:'detached_villa',floors:2,coverage:40,terrace:'ground',balcony:'one',roofRoom:'permitted',wardrobes:'fitted',bathrooms:3});
  assert.ok(villaOn.total>villaOff.total&&villaOn.rentMult>villaOff.rentMult,'outdoor on costs and rents more');
  const towerOff=qAt({typeId:'residential_tower',floors:10,coverage:30,terrace:'none',balcony:'none',roofRoom:'none'});
  const towerOn=qAt({typeId:'residential_tower',floors:10,coverage:30,terrace:'roof_shared',balcony:'two',roofRoom:'permitted',wardrobes:'walk_in',bathrooms:3});
  assert.ok(towerOn.total>towerOff.total&&towerOn.rentMult>towerOff.rentMult);
  // type gating: office no terrace/balcony/wardrobes; chalet no roof room
  const office2=norm2({typeId:'office_building',fresh:true,terrace:'ground',balcony:'one',wardrobes:'fitted'});
  assert.equal(office2.terrace,'none');assert.equal(office2.balcony,'none');assert.equal(office2.wardrobes,'none');
  assert.equal(norm2({typeId:'chalet',fresh:true,roofRoom:'permitted'}).roofRoom,'none');
  // permitted roof room FAR refusal; unpermitted fine risk, no refusal
  assert.ok(qAt({typeId:'apartment_building',floors:6,coverage:40,roofRoom:'permitted'}).refusal?.includes('roof room'));
  const unp=qAt({typeId:'apartment_building',floors:6,coverage:40,roofRoom:'unpermitted'});
  assert.ok(!unp.refusal?.includes('roof room')&&unp.fineRisk>0);
  // no double count: shared terrace drops roof garden amenity; private terrace + roof room counted once
  const shared=norm2({typeId:'residential_tower',fresh:true,catalogueYear:2008,terrace:'roof_shared',amenities:['roof_garden']});
  assert.ok(!shared.amenities.includes('roof_garden'));
  assert.equal(norm2({typeId:'detached_villa',fresh:true,terrace:'roof_private',roofRoom:'permitted'}).terrace,'none');
  // design style-gated: colonial no glass ironwork; bathrooms/wardrobes rent
  assert.notEqual(norm2({fresh:true,catalogueYear:1962,styleId:'colonial',design:{ironwork:'glass'}}).design.ironwork,'glass');
  assert.ok(qAt({typeId:'detached_villa',floors:2,coverage:40,bathrooms:4,wardrobes:'walk_in'}).rentMult>
            qAt({typeId:'detached_villa',floors:2,coverage:40,bathrooms:2,wardrobes:'none'}).rentMult);
}
console.log('plot spec part three ok');
// --- year layer wired to the game year; motorised gate; refusal block ---
import { GATE_MOTOR, DESIGN_CHOICES } from '../src/systems/landSpec.js';
import fs from 'node:fs';
{
  // game year stamps the spec through ctx, and a stored catalogue year is never overwritten
  assert.equal(norm2({fresh:true},{year:1998}).catalogueYear,1998);
  assert.equal(norm2({fresh:true,catalogueYear:1998},{year:2008}).catalogueYear,1998);
  // 1998: four styles, no stone-clad compound, no glass balustrade, no motorised gate; 2008: all present
  const styles98=optionsForYear(DESIGN_STYLES,1998),styles08=optionsForYear(DESIGN_STYLES,2008);
  assert.equal(styles98.length,4,styles98.map(s=>s.id).join(','));
  assert.ok(!styles98.some(s=>s.id==='stone_compound')&&styles08.some(s=>s.id==='stone_compound'));
  assert.ok(!optionsForYear(DESIGN_CHOICES.ironwork,1998).some(o=>o.id==='glass'));
  assert.ok(optionsForYear(DESIGN_CHOICES.ironwork,2008).some(o=>o.id==='glass'));
  assert.equal(optionsForYear([GATE_MOTOR],1998).length,0);
  assert.equal(optionsForYear([GATE_MOTOR],2008).length,1);
  assert.equal(norm2({fresh:true,catalogueYear:1998,gateMotor:true}).gateMotor,false);
  const motor=norm2({fresh:true,catalogueYear:2008,gateMotor:true});
  assert.equal(motor.gateMotor,true);assert.equal(motor.gatePower,true,'power run to the gate');
  assert.equal(GATE_MOTOR.from,2000);assert.equal(GATE_MOTOR.ratio,0.008);
  const noMotor=qAt({typeId:'detached_villa',floors:2,coverage:40,gateMotor:false},2008);
  const withMotor=qAt({typeId:'detached_villa',floors:2,coverage:40,gateMotor:true},2008);
  assert.ok(withMotor.total>noMotor.total,'motor costs');
  assert.ok(withMotor.burglaryMult<noMotor.burglaryMult,'motor cuts burglary risk');
  assert.ok(withMotor.rentMult>noMotor.rentMult,'motor convenience in rent');
  // screen: year passed in, refusals in their own 'Not on this plot' block, motor row year-gated
  const views=fs.readFileSync(new URL('../src/ui/views.js',import.meta.url),'utf8');
  assert.ok(views.includes("normaliseSpec({ ...ls.spec, fresh: !inProgress }, { year: S.year, plotM2: lnd.areaM2"));
  assert.ok(views.includes('Not on this plot'));
  assert.ok(views.includes("optionsForYear([GATE_MOTOR],spec.catalogueYear)"));
  const main=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
  assert.ok(main.includes('catalogueYear: S.year'));
}
console.log('plot spec year wiring ok');
// --- six faults: clamped footprint, refused=no price, bedrooms by area, wage service per household, lobby rows ---
import { bedroomOptions, buildingStaffWageNative, LOBBY_SIZES, LOBBY_FINISHES } from '../src/systems/landSpec.js';
{
  const refused=qAt({typeId:'apartment_building',floors:4,coverage:50},1998);
  // qAt plot 400 derived dims: use explicit 20x20 for the named case
  const r20=specQuote({typeId:'apartment_building',fresh:true,catalogueYear:1998,floors:4,coverage:50},400,{...r98,dimensions:{width:20,depth:20}});
  assert.ok(r20.refusal); assert.equal(r20.total,null); assert.equal(r20.upfront,null); assert.equal(r20.monthly,null);
  assert.ok(r20.footprintM2<=168&&r20.askedFootprintM2===200,'footprint clamped to buildable');
  assert.equal(r20.geometry.frontM2+r20.geometry.sideM2+r20.geometry.rearM2,r20.gardenM2,'garden strips sum');
  assert.equal(r20.gardenM2,400-r20.footprintM2);
  // 60 m2 flat never offered 4 bedrooms: tower plate 120 / 2 flats
  const small=norm2({typeId:'residential_tower',fresh:true,catalogueYear:1998,floors:10,coverage:30,flatsPerFloor:2,bedrooms:4},{plotM2:400});
  assert.ok(!bedroomOptions(small,400).includes(4)||small.bedrooms<=2,'60m2 flat bedrooms bounded: '+small.bedrooms);
  const apt={typeId:'apartment_building',floors:4,coverage:40,flatsPerFloor:2};
  const b1=qAt({...apt,bedrooms:1}),b4=qAt({...apt,bedrooms:4});
  assert.ok(b4.total!==b1.total&&b4.rentMult>b1.rentMult&&b4.valueMult>b1.valueMult,'bedrooms move total/rent/value');
  // service per household = building total / flats; guard is a catalogue wage
  const noGuard=qAt({...apt,amenities:[]}),guard=qAt({...apt,amenities:['guard_gate']});
  assert.equal(guard.serviceMonthlyNative,Math.round(guard.serviceBuildingMonthlyNative/guard.households));
  assert.equal(guard.guardWageNative,buildingStaffWageNative('egy',1998));
  assert.ok(guard.guardWageNative>200,'guard wage is a salary, not a percentage: '+guard.guardWageNative);
  assert.ok(Math.abs((guard.serviceBuildingMonthlyNative-noGuard.serviceBuildingMonthlyNative)-guard.guardWageNative)<=1,'guard raises charge by a wage');
  assert.ok(guard.serviceMonthly>noGuard.serviceMonthly);
  // lobby size/finish + intercom + letterboxes move rent
  const plain=qAt({...apt,lobby:false,letterboxes:false,services:{intercom:'none'}});
  const grand=qAt({...apt,lobby:true,lobbySize:40,lobbyFinish:'marble',letterboxes:true,services:{intercom:'video'}},2008);
  const plain08=qAt({...apt,lobby:false,letterboxes:false,services:{intercom:'none'}},2008);
  assert.ok(grand.rentMult>plain08.rentMult&&grand.valueMult>plain08.valueMult,'marble lobby + video entry raise rent/value');
  assert.ok(LOBBY_SIZES.length>=3&&LOBBY_FINISHES.some(x=>x.id==='marble'));
  // row walk: every screen row changes total/months/rent/value/charge (shop income counts as rent)
  const base={typeId:'apartment_building',fresh:true,catalogueYear:2008,floors:3,coverage:40,flatsPerFloor:2,bedrooms:3,bathrooms:2,
    liftCount:1,lobby:true,lobbySize:15,lobbyFinish:'terrazzo',doorman:false,letterboxes:false,shops:1,shopTrade:'grocery',shopFrontage:5,shopDepth:9,shopTenure:'rent',
    structure:'frame',services:{ac:'none',intercom:'none',gas:'cylinder',glazing:'clear',fibre:'phone'}};
  const rates08={perM2:eraBuildCostPerM2('egy',2008),convert:n=>n,year:2008,district:'Cairo'};
  const metrics=q=>[q.total,q.months,+q.rentMult.toFixed(6),+q.valueMult.toFixed(6),q.serviceMonthly,q.shopRentMonthly,q.shopSaleProceeds].join('|');
  const baseQ=specQuote(base,900,rates08); assert.equal(baseQ.refusal,null,baseQ.refusal);
  const patches={
    type:{typeId:'mixed_use_building'},floors:{floors:4},coverage:{coverage:45},flatsPerFloor:{flatsPerFloor:3},
    bedrooms:{bedrooms:4},bathrooms:{bathrooms:3},liftCount:{liftCount:2},liftCapacity:{liftCapacity:8},elevatorModel:{elevatorModel:'premium'},
    elevatorFinish:{elevatorFinish:'wood'},lobby:{lobby:false},lobbySize:{lobbySize:40},lobbyFinish:{lobbyFinish:'marble'},doorman:{doorman:true},
    letterboxes:{letterboxes:true},style:{styleId:'baladi'},boundary:{boundary:'none'},boundaryHeight:{boundaryHeight:2.5},
    gateType:{gateType:'sliding'},gateMotor:{gateMotor:true},gatePedestrian:{gatePedestrian:false},
    shops:{shops:2},shopTrade:{shopTrade:'pharmacy'},shopFrontage:{shopFrontage:3},shopDepth:{shopDepth:10},shopTenure:{shopTenure:'sell'},
    structure:{structure:'brick'},ceiling:{ceiling:3.2},stair:{stair:'straight'},stairFinish:{stairFinish:'marble'},
    kitchen:{kitchen:'shell'},hob:{hob:'electric'},pipes:{pipes:'galv_alu'},roofWp:{roofWp:'none'},liftRoom:{liftRoom:'mrl'},
    terrace:{terrace:'roof_shared'},balcony:{balcony:'two'},wardrobes:{wardrobes:'fitted'},roofRoom:{roofRoom:'permitted'},
    parking:{parking:'basement'},garden:{garden:'landscaped'},pool:{poolSize:'small'},
    ac:{services:{...base.services,ac:'split'}},intercom:{services:{...base.services,intercom:'video'}},
    gas:{services:{...base.services,gas:'mains'}},glazing:{services:{...base.services,glazing:'double'}},
    fibre:{services:{...base.services,fibre:'adsl'}},satellite:{services:{...base.services,satellite:true}},
    insulation:{services:{...base.services,insulation:true}},chute:{services:{...base.services,chute:true}},
    solar:{services:{...base.services,solar:true}},threePhase:{services:{...base.services,threePhase:true}},
    guard:{amenities:['guard_gate']},
    windowShape:{design:{windowShape:'horizontal'}},entrance:{design:{entrance:'canopy'}},render:{design:{render:'tile'}},
    ironwork:{design:{ironwork:'bars'}},cornice:{design:{cornice:'simple'}},bands:{design:{bands:'tile'}},corner:{design:{corner:'chamfered'}},
  };
  for(const [row,patch] of Object.entries(patches)){
    const q=specQuote({...base,...patch,design:{...base.design,...(patch.design||{})}},900,rates08);
    assert.equal(q.refusal,null,row+' refused: '+q.refusal);
    assert.notEqual(metrics(q),metrics(baseQ),'dead row: '+row);
  }
  const views=fs.readFileSync(new URL('../src/ui/views.js',import.meta.url),'utf8');
  assert.ok(views.includes("row('Lobby size'")&&views.includes("row('Lobby finish'")&&views.includes("boolRow('Letterboxes'"));
  assert.ok(views.includes("a month for each home"));
  assert.ok(views.includes("q.refusal&&!inProgress?'':"),'refused spec has no break-ground button');
}
console.log('plot spec six faults ok');
{ // painted art per picked type, all eight, no flag, no drawn icon
  const views=fs.readFileSync(new URL('../src/ui/views.js',import.meta.url),'utf8');
  assert.ok(!views.includes('PLOT_SPEC_PAINTED_ART')&&!views.includes('svg-fallback'),'flag and icon fallback gone');
  for(const f of ['egy-standalone.jpg','egy-twin-house.jpg','egy-townhouse.jpg','egy-balcony-flat.jpg','egypt-apartment.jpg','egy-family-apartment.jpg','egy-heritage-flat.jpg','egy-coastal-chalet.jpg']){
    assert.ok(views.includes(f),f+' mapped'); assert.ok(fs.existsSync(new URL('../assets/homes/'+f,import.meta.url)),f+' exists');
  }
  const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
  const ctx=lifeWith('residential'); ctx.S.year=1998; ctx.land.areaM2=400;
  const panelFor=typeId=>{const h=renderRealEstateTabHtml(ctx.S,{reSub:'lands',propMarket:'local',landSpec:{lid:ctx.land.id,spec:{typeId,catalogueYear:1998}}});return h.slice(h.indexOf('data-panel="land-spec"'));};
  const apt=panelFor('apartment_building'), town=panelFor('townhouse_row');
  assert.ok(apt.includes('assets/homes/egypt-apartment.jpg'),'apartment art 1998 is the 1980-2005 block');
  assert.ok(town.includes('assets/homes/egy-townhouse.jpg'),'townhouse art changes with type');
  const panelYear=(typeId,year,extra={})=>{ctx.S.year=year;const h=renderRealEstateTabHtml(ctx.S,{reSub:'lands',propMarket:'local',landSpec:{lid:ctx.land.id,spec:{typeId,catalogueYear:year,...extra}}});ctx.S.year=1998;return h.slice(h.indexOf('data-panel="land-spec"'));};
  assert.ok(panelYear('detached_villa',1962).includes('egy-standalone.jpg'),'villa 1962 standalone band from 1960');
  assert.ok(!panelYear('detached_villa',1965).includes('egy-nubian-courtyard.jpg'),'villa 1965 is not the mud brick courtyard');
  assert.ok(panelYear('detached_villa',1965).includes('egy-standalone.jpg'),'villa 1965 standalone');
  assert.ok(!panelYear('detached_villa',1998).includes('egy-mashrabiya-house.jpg'),'mashrabiya not buildable 1998 by year alone');
  assert.ok(panelYear('detached_villa',1998,{styleId:'neo_islamic'}).includes('egy-mashrabiya-house.jpg'),'neo-Islamic style overrides year, mashrabiya 1998');
  assert.ok(panelYear('detached_villa',1998).includes('egy-standalone.jpg'),'villa 1998 standalone');
  assert.ok(panelYear('apartment_building',1962).includes('egy-heritage-flat.jpg'),'flat 1962 nearest band heritage');
  assert.ok(panelYear('apartment_building',1960).includes('egy-heritage-flat.jpg'),'flat 1955 heritage');
  assert.ok(panelYear('apartment_building',1975).includes('egy-balcony-flat.jpg'),'flat 1975 balcony block');
  assert.ok(panelYear('apartment_building',1990).includes('egy-balcony-flat.jpg'),'flat 1990 balcony block');
  assert.ok(panelYear('apartment_building',2010).includes('egy-family-apartment.jpg'),'flat 2010 family apartment');
  assert.ok(panelYear('chalet',1980).includes('egy-coastal-chalet.jpg'),'chalet 1980 coastal');
  assert.ok(panelYear('chalet',2010).includes('egy-chalet-beach.jpg'),'chalet 2010 beach');
  for(const y of [1960,1975,1990,1998,2010]) for(const ty of ['detached_villa','twin_house','townhouse_row','apartment_building','residential_tower','office_building','mixed_use_building','chalet'])
    assert.ok(!panelYear(ty,y).includes('egy-duplex.jpg'),'duplex never picked '+ty+' '+y);
  assert.ok(!apt.slice(0,600).includes('<svg'),'no old icon on spec card');
  // whole building: art box takes the picture's own shape, no fixed height to crop into
  for(const typeId of ['detached_villa','twin_house','townhouse_row','apartment_building','residential_tower','office_building','mixed_use_building','chalet']){
    const img=panelFor(typeId).match(/<img[^>]*home-art-egy[^>]*>/)[0];
    assert.ok(img.includes('width:100%')&&img.includes('height:auto')&&img.includes('object-fit:contain'),typeId+' art full width uncropped');
    assert.ok(!/height="/.test(img)&&!/width="/.test(img),typeId+' art has no fixed box');
    const panel=panelFor(typeId);
    assert.ok(panel.indexOf('home-art-egy')<panel.indexOf('Choose what you are building'),typeId+' art above heading');
    assert.ok(!panel.slice(0,panel.indexOf('Choose what you are building')).includes('display:flex'),typeId+' no flex wrapper');
  }
  // land value of 1 is never printed as an estimate
  ctx.land.valueLocal=1; ctx.land.nativeValue=1; ctx.land.catalogId='outside-the-game';
  const h=renderRealEstateTabHtml(ctx.S,{reSub:'lands',propMarket:'local'});
  assert.ok(h.includes('Land value not recorded for this deed.')); assert.ok(!/Land Value:/.test(h));
  // launch year guard in the purchase function itself
  const S2=createNewLifeState({seed:3,country:'egy',birthYear:1963,gender:'m'});ensureExtendedState(S2);
  S2.country='egy';S2.year=1998;S2.player.age=35;S2.money.cash=9e11;S2.housing.lands=[];
  const cash=S2.money.cash, r=purchaseLandPlot(S2,'land_smouha_alex');
  assert.equal(r.ok,false); assert.match(r.msg,/not on sale until 2017/);
  assert.equal(S2.money.cash,cash); assert.equal(S2.housing.lands.length,0);
}
console.log('plot spec painted art per type ok');
{ // refused spec renders: refusal + numbers only, no price, no button, no rooms/parking lines
  const { renderRealEstateTabHtml } = await import('../src/ui/views.js');
  const ctx=lifeWith('residential'); assert.ok(ctx,'residential plot');
  ctx.S.year=1998; ctx.land.areaM2=400; delete ctx.land.dimensions;
  const ui={reSub:'lands',propMarket:'local',landSpec:{lid:ctx.land.id,spec:{typeId:'apartment_building',floors:4,coverage:50,catalogueYear:1998}}};
  const html=renderRealEstateTabHtml(ctx.S,ui); // must not throw
  const panel=html.slice(html.indexOf('data-panel="land-spec"'));
  assert.ok(/gaps you must leave|most floor area this plot allows/.test(panel),'refusal text present');
  assert.ok(panel.includes('Choose what you are building'),'plain heading');
  assert.ok(!/ground is broken|Break ground|Asked footprint/.test(panel),'no idiom or variable wording');
  assert.ok(!panel.includes('Total '),'no total on refused spec');
  assert.ok(!panel.includes('Start building'),'no start button on refused spec');
  assert.ok(!panel.includes('parking undefined')&&!/parking for \d/.test(panel),'no parking line on refused spec');
  assert.ok(!panel.includes('entrance hall'),'no rooms line on refused spec');
  assert.ok(!/undefined|NaN/.test(panel),'no undefined/NaN on refused spec');
  assert.ok(zoningRefusal('office_building','residential').startsWith('An office building needs'),'article: An office building');
  /* comparison, not a clamped footprint stated as the spec's: asked vs buildable,
     same numbers as the refusal line below it */
  assert.ok(!/Covers \d+ m² of the plot/.test(panel),'no footprint stated as the spec footprint on refused spec');
  assert.ok(!/garden \d+ m²/.test(panel),'no clamped garden line on refused spec');
  const cmp=panel.match(/You asked for a building covering (\d+) m² · the gaps you must leave around it leave room for (\d+) m²/);
  assert.ok(cmp,'asked-vs-buildable comparison line present');
  const ref=panel.match(/leave room for (\d+) m² \(\d+% of the plot\); covering \d+% would need (\d+) m²/);
  assert.ok(ref,'setback refusal with numbers present');
  assert.equal(cmp[1],ref[2],'asked footprint matches refusal');
  assert.equal(cmp[2],ref[1],'buildable matches refusal');
  assert.ok(panel.indexOf(cmp[0])<panel.indexOf(ref[0]),'comparison line sits above the refusal');
}
console.log('plot spec refused render ok');

// Job A: staged build, failures, court, visibility.
{
  const { stagePayments, CONTRACTOR_RISK, BUILD_FAILURES, BUILD_ROUTES, BUILD_STAGES } = await import('../src/systems/landSpec.js');
  const { resolveBuildFailure, forceBuildFailure } = await import('../src/systems/completeLifeSystems.js');
  assert.equal(stagePayments(100003).reduce((a,x)=>a+x.amount,0),100003,'stage payments sum to total');
  for(const k of ['stop','late','badStructure']) assert.ok(CONTRACTOR_RISK.premium[k]<=CONTRACTOR_RISK.standard[k],'premium never worse');
  for(const [kind,f] of Object.entries(BUILD_FAILURES)) assert.ok(f.routes.length>0,kind+' has a route');
  const {S,land}=lifeWith('residential');S.year=1998;
  const r=startCustomConstructionOnLand(S,land.id,{typeId:'detached_villa',floors:2,coverage:40,bedrooms:3,bathrooms:2,finishId:'standard',contractorId:'budget'});
  assert.equal(r.ok,true,r.msg);
  const bp=land.buildProject;
  assert.equal(bp.stages[0].paid,true); assert.equal(bp.stages[1].paid,false,'unreached stage unpaid');
  forceBuildFailure(S,land.id,'stopped');
  {const {renderRealEstateTabHtml}=await import('../src/ui/views.js');const fh=renderRealEstateTabHtml(S,{reSub:'lands',propMarket:'local'});assert.ok(fh.includes('Contractor stopped'),'failure named in words');for(const r of BUILD_FAILURES.stopped.routes)assert.ok(fh.includes('>'+BUILD_ROUTES[r]+'</button>'),'route button label: '+r);assert.ok(!/>top_up</.test(fh),'no raw route id on button');}
  const cash0=S.money.cash, fee=Math.round(bp.failure.advance*0.04);
  assert.equal(resolveBuildFailure(S,land.id,'court').ok,true);
  assert.equal(cash0-S.money.cash,fee,'court fee charged');
  assert.ok(bp.court.monthsLeft>=3&&bp.court.monthsLeft<=6,'court 3-6 months');
  const {renderRealEstateTabHtml}=await import('../src/ui/views.js');const html=renderRealEstateTabHtml(S,{reSub:'lands',propMarket:'local'}); assert.match(html,/Mobilisation stage/); assert.match(html,/Court case running/);
  const seen=html+' '+JSON.stringify(S.journal)+' '+Object.values(BUILD_ROUTES).join(' ');
  assert.deepEqual(BUILD_STAGES.map(x=>x.label),['Mobilisation','Structure','Envelope','Finish']);for(const w of ['stopped','late','bad_structure']) assert.ok(BUILD_FAILURES[w].routes.every(r=>BUILD_ROUTES[r]),w+' routes named');
  console.log('plot spec staged build ok');
}

// Job B: plot history, old-law tenant, permit, shared municipal fine.
{
  const { resolvePlotHistory, applyBuildingPermit, rollMunicipalFine, plotHistoryQuote, tickMegaSystemsMonthly } = await import('../src/systems/completeLifeSystems.js');
  const { specQuote: sq } = await import('../src/systems/landSpec.js');
  // old save, no history: quote identical to specQuote, builds as before
  const plain=lifeWith('residential'); plain.S.year=1998;
  assert.equal(plain.land.plotHistory,undefined);
  const spec={typeId:'detached_villa',fresh:true,catalogueYear:1998,floors:2,coverage:40,finishId:'standard',contractorId:'standard'};
  assert.equal(landBuildQuote(plain.S,plain.land.id,spec).total, sq(spec,plain.land.areaM2,{perM2:eraBuildCostPerM2('egy',1998),convert:n=>n,year:1998,district:plain.land.city}).total,'old-save quote identical');
  // old-district plot carries history
  const S=createNewLifeState({seed:7,country:'egy',birthYear:1963,gender:'m'});ensureExtendedState(S);
  S.country='egy';S.homeCountry='egy';S.year=1998;S.month=4;S.pacing='monthly';S.player.age=35;S.money.cash=9e11;S.housing.lands=[];S.housing.properties=[];
  const plot=LAND_PLOTS.find(l=>l.id==='land_zamalek')||LAND_PLOTS.find(l=>/zamalek/i.test(l.name));
  assert.equal(purchaseLandPlot(S,plot.id).ok,true);
  const land=S.housing.lands[0]; assert.ok(land.plotHistory?.oldBuilding,'old building on plot');
  if(!land.plotHistory.tenant) land.plotHistory.tenant={frozenRentMonthlyNative:20,sinceYear:1975,resolved:null};
  const hspec={...spec,coverage:25};
  const hq=plotHistoryQuote(S,land,hspec);
  assert.ok(hq.demolition.salvagePlayer>0&&hq.demolition.netPlayer<hq.demolition.costPlayer,'salvage offsets demolition');
  assert.ok(hq.permit.months>=3&&hq.permit.months<=9&&hq.permit.fee>0,'permit 3-9 months with fee');
  assert.equal(startCustomConstructionOnLand(S,land.id,spec).ok,false,'tenant blocks breaking ground');
  assert.equal(resolvePlotHistory(S,land.id,'demolish').ok,false,'tenant blocks demolition');
  const cash0=S.money.cash; assert.equal(resolvePlotHistory(S,land.id,'buy_out').ok,true);
  assert.ok(S.money.cash<cash0,'buy-out costs money');
  assert.equal(resolvePlotHistory(S,land.id,'demolish').ok,true);
  assert.ok(land.clearingMonths>=1,'clearing takes months');
  // permit refusal uses the same spec check
  const bad=applyBuildingPermit(S,land.id,{typeId:'apartment_building',fresh:true,catalogueYear:1998,floors:6,coverage:60});
  assert.equal(bad.ok,false); assert.equal(land.permit.state,'refused');
  const applied=applyBuildingPermit(S,land.id,hspec,'facilitate');
  assert.equal(applied.ok,true,applied.msg); assert.ok(land.permit.monthsLeft<hq.permit.months,'facilitation cuts months');
  let months=0; while(land.permit.state==='pending'||land.clearingMonths>0){tickMegaSystemsMonthly(S);months++;assert.ok(months<24);}
  assert.equal(land.permit.state,'granted');
  const started=startCustomConstructionOnLand(S,land.id,hspec); assert.equal(started.ok,true,started.msg);
  // shared fine: unpermitted build and unpermitted roof room, same mechanism
  const fine1=rollMunicipalFine(S,{label:'test plot',basePlayer:100000,risk:0.10,force:true});
  const fine2=rollMunicipalFine(S,{label:'test roof room',basePlayer:100000,risk:0.08,force:true});
  assert.equal(fine1,fine2); assert.ok(fine1>0);
  assert.ok(JSON.stringify(S.journal).includes('Municipal fine'));
  const {renderRealEstateTabHtml}=await import('../src/ui/views.js');
  const html=renderRealEstateTabHtml(S,{reSub:'lands',propMarket:'local'});
  assert.match(html,/Old building|Building permit: granted/);
  console.log('plot spec job b ok');
}

{ // elevators: optional any building, parts move independently, life, routes, finance
  const {elevatorQuote,elevatorBreakdownYearly,elevatorMaintenanceNative,ELEVATOR_MODELS}=await import('../src/systems/landSpec.js');
  const {resolveElevator,forceElevatorBreakdown,elevatorReplacementQuote,tickMegaSystemsMonthly:tick2}=await import('../src/systems/completeLifeSystems.js');
  const base={typeId:'detached_villa',fresh:true,catalogueYear:1998,floors:2,coverage:40,liftCount:1,liftCapacity:4};
  const one=specQuote(base,400,r98),none=specQuote({...base,liftCount:0},400,r98);
  assert.ok(one.total>none.total&&one.serviceMonthlyNative>none.serviceMonthlyNative,'two-floor house may buy one, pays upkeep');
  assert.ok(one.rentMult>none.rentMult&&one.valueMult>none.valueMult,'lift raises rent and value');
  // where a lift cannot go, the refusal carries the numbers
  const refusedAt=(spec,year=1998)=>specQuote({fresh:true,catalogueYear:year,...spec},400,{...r98,year}).refusal||'';
  assert.match(refusedAt({typeId:'detached_villa',floors:1,coverage:40,liftCount:1}),/1 floor, so there are 0 floors/);
  assert.match(refusedAt({typeId:'chalet',floors:2,coverage:25,liftCount:1}),/chalet takes no elevator: it is 2 floors/);
  assert.match(refusedAt({typeId:'twin_house',floors:2,coverage:40,liftCount:1}),/its 2 homes each have their own door/);
  assert.match(refusedAt({typeId:'townhouse_row',floors:3,coverage:50,liftCount:1}),/takes no elevator/);
  assert.match(refusedAt({typeId:'detached_villa',floors:2,coverage:40,liftCount:2}),/2 elevators for 1 household.*at most 1/);
  assert.match(refusedAt({typeId:'detached_villa',floors:2,coverage:40,liftCount:1,liftCapacity:8}),/8-person elevator in a one-household villa.*carries 4/);
  assert.match(refusedAt({typeId:'apartment_building',floors:3,coverage:40,liftCount:1,elevatorModel:'premium'},1960),/premium elevator is a 1985 catalogue model; in 1960/);
  assert.match(refusedAt({typeId:'apartment_building',floors:3,coverage:40,liftCount:1,elevatorFinish:'mirror'},1970),/mirror car is a 1980 catalogue option; in 1970/);
  assert.match(refusedAt({typeId:'apartment_building',floors:4,coverage:40,liftCount:1,liftRoom:'mrl'}),/no machine room is a 2000 catalogue option; in 1998/);
  assert.equal(refusedAt({typeId:'apartment_building',floors:4,coverage:40,liftCount:1,liftRoom:'mrl'},2008),'');
  assert.equal(refusedAt({typeId:'residential_tower',floors:18,coverage:25,liftCount:0}),'','tower lift never forced');
  // adequacy: one lift for 72 flats earns less rent than the three they need; none earns a walk-up penalty
  const towerAt=n=>specQuote({typeId:'residential_tower',fresh:true,catalogueYear:1998,floors:18,coverage:25,flatsPerFloor:4,liftCount:n},400,r98);
  assert.equal(towerAt(1).elevatorsNeeded,3);
  assert.ok(towerAt(0).elevatorRentFactor<1&&towerAt(0).rentMult<towerAt(1).rentMult,'no lift, tall building, less rent');
  assert.ok(towerAt(1).rentMult<towerAt(2).rentMult&&towerAt(2).rentMult<towerAt(4).rentMult,'more of the needed lifts, more rent');
  assert.ok(towerAt(4).serviceMonthlyNative>towerAt(1).serviceMonthlyNative,'and more upkeep in the service charge');
  const shaft=[1,2,3].map(f=>elevatorQuote({...base,floors:f},585).shaftNative);
  assert.ok(shaft[0]<shaft[1]&&shaft[1]<shaft[2],'shaft rises with every floor');
  const models=ELEVATOR_MODELS.map(m=>specQuote({...base,elevatorModel:m.id},400,r98));
  assert.ok(models[0].total<models[1].total&&models[1].total<models[2].total,'model price steps');
  assert.ok(models[0].elevator.breakdownYearly>models[1].elevator.breakdownYearly&&models[1].elevator.breakdownYearly>models[2].elevator.breakdownYearly,'cheap breaks often');
  assert.ok(models[0].elevatorMonthlyNative<models[2].elevatorMonthlyNative,'service rises with model');
  const caps=[4,6,8].map(c=>specQuote({typeId:'apartment_building',fresh:true,catalogueYear:1998,floors:4,coverage:40,liftCount:1,liftCapacity:c},400,r98).total);
  assert.ok(caps[0]<caps[1]&&caps[1]<caps[2],'capacity steps');
  const fins=['plain','mirror','wood'].map(f=>specQuote({...base,elevatorFinish:f},400,r98));
  assert.ok(fins[0].total<fins[1].total&&fins[1].total<fins[2].total&&fins[0].elevator.shaftNative===fins[2].elevator.shaftNative,'finish moves car, not shaft');
  assert.ok(elevatorMaintenanceNative({model:'standard',priceNative:100000,ageMonths:240})>elevatorMaintenanceNative({model:'standard',priceNative:100000,ageMonths:0}),'maintenance rises with age');
  assert.ok(elevatorBreakdownYearly({model:'basic',ageMonths:120,repairs:[]})>elevatorBreakdownYearly({model:'premium',ageMonths:120,repairs:[]}));
  // playthrough: build with elevator, hand over, break, repair, end of life, financed replacement, scrap
  const ctx=lifeWith('residential');ctx.S.year=1998;
  const spec={typeId:'detached_villa',fresh:true,catalogueYear:1998,floors:2,coverage:40,liftCount:1,elevatorModel:'basic',liftCapacity:4,elevatorFinish:'mirror',finishId:'standard',contractorId:'standard'};
  const q=landBuildQuote(ctx.S,ctx.land.id,spec);
  assert.equal(startCustomConstructionOnLand(ctx.S,ctx.land.id,spec).ok,true);
  let guard=0;while(ctx.S.housing.lands.length&&guard++<60)tick2(ctx.S);
  const prop=ctx.S.housing.properties.find(x=>x.elevators?.length);
  assert.ok(prop,'elevator on property at handover');const e=prop.elevators[0];
  assert.equal(e.model,'basic');assert.ok(prop.monthlyServiceNative>0);
  const maint0=prop.monthlyServiceNative;e.ageMonths=120;tick2(ctx.S);
  assert.ok(prop.monthlyServiceNative>=maint0,'ageing maintenance in service charge');
  assert.equal(forceElevatorBreakdown(ctx.S,prop.id,e.id).ok,true);
  const rq=elevatorReplacementQuote(ctx.S,prop,e);
  assert.ok(rq.financedTotal>rq.cashPlayer&&rq.monthly>0,'financed total above cash');
  const cash0=ctx.S.money.cash;
  assert.equal(resolveElevator(ctx.S,prop.id,e.id,'repair').ok,true);
  assert.ok(ctx.S.money.cash<cash0&&e.repairs.length===1,'repair costs money, history recorded');
  tick2(ctx.S);assert.equal(e.state,'working');
  // end of life: scrap returns money and takes a month
  e.ageMonths=16*12;assert.equal(forceElevatorBreakdown(ctx.S,prop.id,e.id).ok,true);
  const cash1=ctx.S.money.cash;
  assert.equal(resolveElevator(ctx.S,prop.id,e.id,'scrap').ok,true);
  assert.ok(ctx.S.money.cash>cash1,'scrap returns money');
  tick2(ctx.S);assert.equal(prop.elevators.length,0,'scrapped elevator gone after a month');
  // financed replacement through existing loan ledger
  prop.elevators.push({id:'elev_test',model:'standard',capacity:6,finish:'plain',floors:2,installedYear:1998,installedMonth:1,ageMonths:300,priceNative:50000,repairs:[],state:'working',downMonths:0});
  const e2=prop.elevators[0];forceElevatorBreakdown(ctx.S,prop.id,e2.id);
  const loans0=ctx.S.money.loans.length;
  const rr=resolveElevator(ctx.S,prop.id,e2.id,'replace_financed');
  assert.equal(rr.ok,true,rr.msg);
  assert.equal(ctx.S.money.loans.length,loans0+1);
  const loan=ctx.S.money.loans[ctx.S.money.loans.length-1];
  assert.equal(loan.purpose,'elevator');assert.ok(loan.monthlyPayment*loan.remainingMonths>loan.balance);
  tick2(ctx.S);assert.equal(e2.state,'working');assert.equal(e2.ageMonths<=1,true);
  for(const route of ['wait_parts','keep_repairing','strip']){
    prop.elevators.push({id:'elev_'+route,model:'basic',capacity:4,finish:'plain',floors:2,installedYear:1998,installedMonth:1,ageMonths:200,priceNative:30000,repairs:[],state:'working',downMonths:0});
    const ex=prop.elevators[prop.elevators.length-1];forceElevatorBreakdown(ctx.S,prop.id,ex.id);
    const c=ctx.S.money.cash;assert.equal(resolveElevator(ctx.S,prop.id,ex.id,route).ok,true,route);
    assert.ok(ctx.S.money.cash!==c,route+' moves money');
    for(let i=0;i<4;i++)tick2(ctx.S);
  }
  const {renderRealEstateTabHtml}=await import('../src/ui/views.js');
  const html=renderRealEstateTabHtml(ctx.S,{reSub:'myhome'});
  assert.match(html,/Elevator: Standard elevator/);assert.match(html,/years old, repaired/);
  assert.match(JSON.stringify(ctx.S.journal),/elevator at .*persons, serving 2 floors/,'handover journal carries the lift');
  // the spec rent the quote earned is the rent the market reads, and a breakdown moves it
  const {marketMonthlyRentNative}=await import('../src/systems/propertyLandlord.js');
  const rentProp={...prop,specRentMult:1,landlord:{},tenantMode:'long_term'};
  const rentPlain=marketMonthlyRentNative(ctx.S,rentProp);
  rentProp.specRentMult=1.08;
  assert.ok(marketMonthlyRentNative(ctx.S,rentProp)>rentPlain*1.05,'specRentMult reaches the market rent');
  // one of four tower lifts down costs less rent than a villa's only lift
  const {elevatorDownFactor,elevatorGoneFactor}=await import('../src/systems/completeLifeSystems.js');
  assert.ok(elevatorDownFactor({floors:18,elevators:[{},{},{},{}]})>elevatorDownFactor({floors:2,elevators:[{}]}));
  assert.ok(elevatorDownFactor({floors:18,elevators:[{}]})<elevatorDownFactor({floors:2,elevators:[{}]}),'tall and only lift: full loss');
  assert.ok(elevatorGoneFactor({floors:18},0)<elevatorGoneFactor({floors:2},0)&&elevatorGoneFactor({floors:18},2)>elevatorGoneFactor({floors:18},0));
  // gone is strictly worse than down, every floor count and lift count, same scale
  for(let floors=1;floors<=18;floors++)for(let total=1;total<=4;total++){
    const down=elevatorDownFactor({floors,elevators:Array(total).fill({})});
    const gone=elevatorGoneFactor({floors},total-1);
    assert.ok(gone<down,`gone worse than down: ${floors} floors, ${total} lifts, gone ${gone} down ${down}`);
  }
  // scrapping a broken last lift: temporary loss restored, permanent loss on rent and value
  const prop2=ctx.S.housing.properties.find(x=>x.elevators?.length);
  if(prop2){const ex=prop2.elevators[0];ex.state='working';ex.rentFactorApplied=false;prop2.specRentMult=1;
    forceElevatorBreakdown(ctx.S,prop2.id,ex.id);
    const rentDown=prop2.specRentMult,val0=prop2.nativeValue;
    assert.ok(rentDown<1,'breakdown cuts the rent factor');
    assert.equal(resolveElevator(ctx.S,prop2.id,ex.id,'scrap').ok,true);
    for(let i=0;i<3&&prop2.elevators.includes(ex);i++)tick2(ctx.S);
    assert.ok(!prop2.elevators.includes(ex),'scrapped lift gone');
    assert.ok(prop2.nativeValue<val0,'losing the lift cuts the value: '+val0+' -> '+prop2.nativeValue);
    assert.ok(prop2.specRentMult<rentDown,'permanent loss worse than the breakdown loss it replaced');}
  console.log('plot spec elevators ok');
}
