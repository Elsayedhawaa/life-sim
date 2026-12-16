/* Custom build priced off eraBuildCostPerM2; every option is a dimensionless ratio on that rate.
   Slice one: type, zoning, coverage consequence (FAR cap, setbacks, garden strips), rooms, lift,
   parking/underground, services, amenities, year availability. Slice-two fit-out fields sit on the
   spec empty. A spec under way (no fresh flag) keeps legacy values; only new quotes validate. */
import { FINISHING_TIERS, HOUSEHOLD_STAFF_CATALOG } from '../data/megaRealEstate.js';
import { eraLocalCost, convertCurrency } from '../data/economy.js';
import { formatMoney, aboutMoney } from '../data/countries.js';


/* A flat's own rooms come from its own size, in the settled flat bands.
   The building spec's bedroom count is the building's mix, never each
   flat's count. These bands are for flats only; whole homes keep the
   propertyDev studio band. */
export function flatBedsFor(areaM2){
  const a=Number(areaM2)||0;
  if(!(a>0))return null;
  if(a<35)return 0;
  if(a<70)return 1;
  if(a<100)return 2;
  if(a<130)return 3;
  return 4;
}
export function flatBathsFor(areaM2,bedrooms){
  const b=Number(bedrooms);
  const beds=Number.isFinite(b)?b:(flatBedsFor(areaM2)??1);
  return beds>=3?2:1;
}
export function flatRoomCounts(areaM2){
  const bedrooms=flatBedsFor(areaM2)??1;
  const bathrooms=flatBathsFor(areaM2,bedrooms);
  return {bedrooms,bathrooms,rooms:bedrooms+bathrooms+2};
}


const range=(a,b,s=1)=>{const o=[];for(let n=a;n<=b;n+=s)o.push(n);return o;};
export const ZONING_LABELS={residential:'homes',single_family:'homes',rural:'homes',residential_villas:'villa land',villa:'villa land',apartment_block:'buildings of flats',commercial:'shops and offices',mixed_use:'shops and homes together',resort_chalet:'resort land'};
const HOMES=['residential','single_family','rural'],VILLA=['residential_villas','villa'],APT=['apartment_block'],SHOP=['commercial'],MIX=['mixed_use'];
/* FAR caps modelled, Building Law 106 of 1976 / 1996 regulations as hook. Caps are constant across years: no per-year table exists, so farCap takes no year. */
/* Elsayed ruling: a tower, a building and an office can cover 80-90% of the plot.
   Their floor-area limit is therefore their most floors at 90% cover; a lower
   limit would make the ruling impossible (a 7-floor tower at 80% is already
   5.6 times the plot). Villa, twin, townhouse and chalet limits are unchanged. */
export const FAR_CAPS={detached_villa:1.4,twin_house:1.5,townhouse_row:1.8,apartment_building:5.4,residential_tower:16.2,office_building:10.8,mixed_use_building:7.2,chalet:0.6};
export const HIGH_COVERAGE_TYPES=['apartment_building','residential_tower','office_building','mixed_use_building'];
/* A lobby belongs to a building with many homes or offices sharing one
   entrance: apartment building, tower, office. Never a standalone villa,
   twin house, townhouse or chalet, even with a home lift. */
export const LOBBY_TYPES=['apartment_building','residential_tower','office_building'];
/* A penthouse is the whole top floor of an apartment building or tower,
   one home with a terrace, worth and renting for more than a flat. */
export const PENTHOUSE_TYPES=['apartment_building','residential_tower'];
export const farCap=(typeId)=>FAR_CAPS[specType(typeId).id];
const SB=(front,side,rear)=>({front,side,rear});
export const SPEC_TYPES=[
 {id:'detached_villa',label:'Standalone villa',shape:'villa',typeMult:1.0,rentable:true,canSell:true,zoning:[...HOMES,...VILLA],floors:range(1,3),coverages:range(25,45,5),units:[1],unitLabel:'one home',bedrooms:range(3,6),bathrooms:range(2,4),lift:'optional3',garden:true,pool:true,roof:true,setbacks:SB(4,2,3),rooms:['guest sitting room','family sitting room','dining room','kitchen','helper room with bathroom','storage under the stairs','roof room'],amenities:['guard_gate']}, {id:'twin_house',label:'Twin house',shape:'villa',typeMult:1.0,rentable:true,canSell:true,zoning:[...HOMES,...VILLA],floors:range(2,3),coverages:range(35,50,5),units:[2],unitLabel:'two halves sharing a wall, with half the garden each',bedrooms:range(3,5),bathrooms:range(2,3),lift:'none',garden:true,pool:true,roof:true,setbacks:SB(4,2,3),rooms:['sitting room','family sitting room','dining room','kitchen','helper room with bathroom','storage under the stairs'],amenities:['guard_gate']},
 {id:'townhouse_row',label:'Row of attached homes',shape:'villa',typeMult:1.05,rentable:true,canSell:true,zoning:[...HOMES,...VILLA],floors:range(2,3),coverages:range(45,60,5),units:range(3,6),unitLabel:'attached homes, each with its own door and strip of garden',bedrooms:range(2,4),bathrooms:range(2,3),lift:'none',garden:true,pool:false,roof:true,setbacks:SB(4,2,3),rooms:['sitting room','family sitting room','kitchen','helper room with bathroom','storage under the stairs'],amenities:['guard_gate']},
 {id:'apartment_building',label:'Building of flats',shape:'apartment',typeMult:950/780,rentable:true,canSell:true,zoning:[...HOMES,...APT,...MIX],floors:range(3,6),coverages:range(40,90,5),flatsPerFloor:range(2,4),unitLabel:'flats on each floor around one stair',bedrooms:range(1,4),bathrooms:range(1,3),lift:'apartment',garden:true,pool:true,setbacks:SB(1,0,1),rooms:['living room','kitchen','balcony','entrance hall','post boxes','stone-chip stairs'],amenities:['shared_pool','gym','playground','roof_garden','guard_gate','generator','community_room','laundry']},
 {id:'residential_tower',label:'Tower of flats',shape:'apartment',typeMult:1.45,rentable:true,canSell:true,zoning:[...HOMES,...APT,...MIX],floors:range(7,18),coverages:range(25,90,5),flatsPerFloor:range(2,4),unitLabel:'flats on each floor',bedrooms:range(1,4),bathrooms:range(1,3),lift:'tower',lobby:true,doorman:true,threePhase:true,garden:true,pool:true,setbacks:SB(1,0,1),rooms:['living room','kitchen','balcony','second balcony','storage','marble entrance hall','man at the door desk','guard room'],amenities:['shared_pool','gym','roof_garden','playground','guard_gate','generator','community_room','laundry']},
 {id:'office_building',label:'Office building',shape:'apartment',typeMult:950/780,rentable:true,canSell:true,zoning:[...SHOP,...MIX],floors:range(3,12),coverages:range(40,90,5),units:[1],unitLabel:'one office on each floor, open floor with toilets on every floor',bedrooms:[],bathrooms:[],lift:'office',livable:false,garden:false,pool:false,curtain:true,setbacks:SB(1,0,1),rooms:['front desk room','open offices and separate rooms','meeting room','small food room','computer room','toilets per floor','name board'],amenities:[]},
 {id:'mixed_use_building',label:'Shops and flats building',shape:'apartment',typeMult:1.25,rentable:true,canSell:true,zoning:[...MIX,...SHOP,...APT],floors:range(3,8),coverages:range(50,90,5),flatsPerFloor:range(2,4),unitLabel:'shops on the ground floor, with flats above and their own entrance',bedrooms:range(1,3),bathrooms:range(1,2),lift:'mixed',garden:false,pool:false,setbacks:SB(1,0,1),rooms:['shop front','metal shutter door','display window','storage room','living room','kitchen','balcony'],amenities:['guard_gate','generator','gym','playground']},
 {id:'chalet',label:'Chalet',shape:'villa',typeMult:650/780,rentable:true,canSell:true,zoning:['resort_chalet'],floors:range(1,2),coverages:range(20,30,5),units:[1],unitLabel:'one home',bedrooms:range(1,3),bathrooms:range(1,2),lift:'none',garden:true,pool:true,roof:true,resortCharge:true,setbacks:SB(4,3,3),rooms:['open sitting area outside','small kitchen','bathroom'],amenities:[]},
];
export const SPEC_TYPE_ALIASES={commercial_building:'office_building',villa:'detached_villa',building:'apartment_building'};
export const specType=id=>SPEC_TYPES.find(t=>t.id===(SPEC_TYPE_ALIASES[id]||id))||SPEC_TYPES[0];
export function typesForZoning(zoning){return SPEC_TYPES.filter(t=>!zoning||t.zoning.includes(zoning));}
export function zoningRefusal(typeId,zoning){
  const t=specType(typeId); if(!zoning||t.zoning.includes(zoning))return null;
  const needs=t.id==='chalet'?['resort land']:t.id==='mixed_use_building'?['mixed use','shops','apartment blocks']
    :t.zoning.map(z=>ZONING_LABELS[z]).filter((v,i,a)=>a.indexOf(v)===i);
  const need=needs.length<=2?needs.join(' or '):`${needs.slice(0,-1).join(', ')}, or ${needs[needs.length-1]}`;
  return `This plot is zoned for ${ZONING_LABELS[zoning]||zoning}. ${/^[aeiou]/i.test(t.label)?'An':'A'} ${t.label.toLowerCase()} needs ${need}.`;}
export const SPEC_FINISH_IDS=['core_shell','semi_finished','standard','super_lux','ultra_super_lux'];
export const SPEC_FINISH_LABELS={core_shell:'Bare walls, no finish',semi_finished:'Half finished',standard:'Full finish',super_lux:'Very fancy finish',ultra_super_lux:'Most fancy finish'};
export const SPEC_FINISH_MULT={core_shell:0.46,semi_finished:0.67,standard:1.0,super_lux:1.17,ultra_super_lux:1.37};
export const COVERAGES=[40,50,60];
export const CONTRACTORS=[
 {id:'budget',label:'Cheap contractor',cost:0.88,time:1.2,quality:0.94},
 {id:'standard',label:'Normal contractor',cost:1.0,time:1.0,quality:1.0},
 {id:'premium',label:'Best contractor',cost:1.12,time:0.8,quality:1.06}];
/* Doors: one list. Priced as a share of the finish cost per door,
   approximate: wood cheapest, steel security middle, fire-rated highest. */
export const DOORS=[
 {id:'wood',label:'Wood doors',finishSharePerDoor:0.0015,burglary:1},
 {id:'steel_security',label:'Steel security doors',finishSharePerDoor:0.004,burglary:0.75,from:1980},
 {id:'fire_rated',label:'Fire-rated doors for stairs and offices',finishSharePerDoor:0.007,burglary:0.9}];
export function doorsForType(typeId){
  const t=specType(typeId);
  if(t.id==='office_building')return DOORS.filter(d=>d.id!=='wood');
  if(['apartment_building','residential_tower','mixed_use_building'].includes(t.id))return DOORS;
  return DOORS.filter(d=>d.id!=='fire_rated');
}
export function finishesForType(typeId,penthouse=false){
  const t=specType(typeId);
  if(t.id==='detached_villa'||t.id==='residential_tower')return [...SPEC_FINISH_IDS];
  if(['apartment_building','mixed_use_building'].includes(t.id))
    return penthouse?[...SPEC_FINISH_IDS]:['core_shell','semi_finished','standard'];
  if(t.id==='office_building')return ['core_shell','semi_finished','standard'];
  return ['semi_finished','standard'];
}
export function contractorsForType(typeId,floors=1){
  const t=specType(typeId),f=Math.max(1,Math.round(Number(floors)||1));
  if(t.id==='detached_villa')return CONTRACTORS.map(c=>c.id);
  const ids=[];
  if(f<4)ids.push('budget');
  ids.push('standard');
  if(['residential_tower','office_building'].includes(t.id)&&f>8)ids.push('premium');
  return ids;
}
/* Lifts the building needs by height: none up to three floors for homes,
   one from four floors in flats/offices/mixed, a tower two plus a service
   lift. One lift serves about four to six flats a floor. A villa lift is
   optional. Choosing fewer stays allowed; rent and value carry the walk. */
export function liftsRequiredFor(typeId,floors,flatsPerFloor=2){
  const t=specType(typeId),f=Math.max(1,Math.round(Number(floors)||1));
  if(t.lift==='none')return 0;
  if(t.id==='detached_villa')return 0;
  if(t.id==='residential_tower')return 3;
  if(f>=4)return Math.min(2,Math.max(1,Math.ceil((flatsPerFloor||2)/6)));
  return 0;
}
export function fireSafetyRequired(typeId,floors){
  const t=specType(typeId),f=Math.max(1,Math.round(Number(floors)||1));
  return t.id==='residential_tower'||t.id==='mixed_use_building'||(t.id==='office_building'&&f>=4)||(t.id==='apartment_building'&&f>=5);
}
export function lobbySizesForType(typeId){
  return specType(typeId).id==='residential_tower'?LOBBY_SIZES.filter(x=>x.id>=15):LOBBY_SIZES;
}
const SHARED_ENTRANCE=['apartment_building','residential_tower','office_building','mixed_use_building'];
export function specRowVisible(row,typeId,floors=1){
  const t=specType(typeId),f=Math.max(1,Math.round(Number(floors)||1)),id=t.id;
  const homes=['detached_villa','twin_house','townhouse_row','chalet'].includes(id);
  switch(row){
    case 'lobby':case 'lobbySize':case 'lobbyFinish':return LOBBY_TYPES.includes(id)||id==='mixed_use_building';
    case 'doorman':return SHARED_ENTRANCE.includes(id);
    case 'letterboxes':return !!t.flatsPerFloor;
    case 'penthouse':return PENTHOUSE_TYPES.includes(id);
    case 'boundary':case 'gate':return !['office_building','residential_tower'].includes(id);
    case 'structure':case 'ceiling':case 'stairFinish':case 'pipes':case 'roofWp':case 'windows':case 'facade':return true;
    case 'stairs':return true;
    case 'kitchen':case 'hob':return !!t.bedrooms.length;
    case 'terrace':return id!=='office_building'&&id!=='mixed_use_building';
    case 'balcony':case 'wardrobes':return !!t.bedrooms.length&&id!=='chalet';
    case 'roofRoom':return ['detached_villa','twin_house','townhouse_row'].includes(id);
    case 'fireSafety':return SHARED_ENTRANCE.includes(id);
    case 'garden':return !!t.garden;
    case 'pool':return !!t.pool;
    case 'style':return true;
    case 'design_entrance':return homes||!!t.flatsPerFloor;
    case 'design_ironwork':return id!=='office_building';
    case 'design_cornice':case 'design_bands':case 'design_corner':return id!=='office_building'&&id!=='chalet';
    case 'design_windowShape':case 'design_render':return true;
    default:return true;
  }
}
export function stylesForType(typeId){
  const id=specType(typeId).id;
  if(id==='office_building')return ['modern_1950s','concrete_tile','stone_compound'];
  if(id==='chalet')return ['mediterranean','baladi','modern_1950s','stone_compound'];
  if(id==='residential_tower'||id==='mixed_use_building')return ['modern_1950s','baladi','concrete_tile','stone_compound','neo_islamic'];
  return DESIGN_STYLES.map(x=>x.id);
}
export function serviceVisible(field,typeId){
  const t=specType(typeId),id=t.id;
  if(field==='intercom')return SHARED_ENTRANCE.includes(id);
  if(field==='gas')return !!t.bedrooms.length;
  if(field==='chute')return SHARED_ENTRANCE.includes(id)&&id!=='office_building';
  if(field==='threePhase')return ['residential_tower','office_building','mixed_use_building'].includes(id);
  if(field==='satellite'||field==='solar')return !!t.bedrooms.length;
  return true;
}
export const MOBILISATION=0.35;
export const BUILD_STAGES=[{id:'mobilisation',label:'Mobilisation',share:0.35},{id:'structure',label:'Structure',share:0.30},{id:'envelope',label:'Envelope',share:0.20},{id:'finish',label:'Finish',share:0.15}];
export function stagePayments(total){let left=Math.round(total);return BUILD_STAGES.map((st,i)=>{const amount=i===BUILD_STAGES.length-1?left:Math.round(total*st.share);left-=amount;return{...st,amount};});}
export function stageMonths(total){const m=Math.max(4,Math.round(total)||4);let left=m;return BUILD_STAGES.map((st,i)=>{const months=i===BUILD_STAGES.length-1?left:Math.max(1,Math.round(m*st.share));left-=months;return months;});}
/* Modelled contractor failure chances per stage, and court win chances. */
export const CONTRACTOR_RISK={budget:{stop:0.06,late:0.20,badStructure:0.08,courtWin:0.30},standard:{stop:0.015,late:0.08,badStructure:0.02,courtWin:0.55},premium:{stop:0.003,late:0.02,badStructure:0.005,courtWin:0.70}};
export const BUILD_FAILURES={stopped:{label:'Contractor stopped',routes:['replace','top_up','wait','court']},late:{label:'Stage running late',routes:['accept_delay','penalty','extra_crews']},bad_structure:{label:'Structure built wrong',routes:['redo','accept_defect']}};
export const BUILD_ROUTES={replace:'Get a new builder',top_up:'Pay him more to come back',wait:'Wait a month',court:'Go to court',accept_delay:'Accept the delay',penalty:'Make him pay the late fine',extra_crews:'Pay for more workers',redo:'Knock it down and build again',accept_defect:'Keep it as it is'};
export const LIFT_CAPACITIES=[4,6,8,10,13],LIFT_SPEEDS=[0.63,1.0,1.6];
export const LIFT_MAKES=[
 {id:'local',label:'Made locally',mult:0.75,breakdown:1.8,from:1960},{id:'otis',label:'Otis',mult:1.2,breakdown:0.7,from:1955},
 {id:'schindler',label:'Schindler',mult:1.2,breakdown:0.7,from:1995},{id:'kone',label:'KONE',mult:1.05,breakdown:0.9,from:1960},
 {id:'mitsubishi',label:'Mitsubishi Electric',mult:1.05,breakdown:0.9,from:1960},{id:'hitachi',label:'Hitachi',mult:1.0,breakdown:1.0,from:1960},
 {id:'thyssen',label:'Thyssen',mult:1.02,breakdown:0.95,from:1960}];
/* Elevators: a machine the player buys, not a count. Three models (price, reliability,
   service charge), capacity steps, car finish separate from the engine, and a shaft that
   grows with every floor served. All ratios modelled, priced off the one build rate. */
/* Catalogue years modelled, like the rest of this file: a lift itself is old, the quiet
   premium drive and the mirror car are later catalogue options, and a machine-room-less
   lift (LIFT_ROOMS) arrives in 2000. */
export const ELEVATOR_MODELS=[
 {id:'basic',label:'Economy lift',priceMult:0.75,serviceMult:0.7,breakdownYearly:0.12,lifeYears:15,from:1960},
 {id:'standard',label:'Standard lift',priceMult:1.0,serviceMult:1.0,breakdownYearly:0.05,lifeYears:20,from:1960},
 {id:'premium',label:'Premium lift',priceMult:1.35,serviceMult:1.5,breakdownYearly:0.015,lifeYears:25,from:1985}];
export const ELEVATOR_CAPACITIES=[4,6,8,10,13];
/* Capacity tiers as multiples of the base (standard) lift, approximate. */
export const ELEVATOR_CAPACITY_TIERS={4:{label:'Small lift, 4 people',mult:0.85},6:{label:'Standard lift, 6 people',mult:1.0},8:{label:'Large lift, 8 people',mult:1.18},10:{label:'Large lift, 10 people',mult:1.32},13:{label:'Service lift, 13 people',mult:1.5}};
export const ELEVATOR_CAR_M2={4:32,6:40,8:52,10:64,13:80};
export const ELEVATOR_FINISHES=[
 {id:'plain',label:'Plain car',carRatio:0,rent:1.0,from:1960},
 {id:'mirror',label:'Mirror car',carRatio:0.08,rent:1.005,from:1980},
 {id:'wood',label:'Wood-panel car',carRatio:0.15,rent:1.01,from:1960}];
export const ELEVATOR_ROUTES={repair:'Repair it now',wait_parts:'Wait for parts, cheaper and slower',
 replace_cash:'Replace it, pay cash',replace_financed:'Replace it, pay monthly',
 scrap:'Sell it as old metal',strip:'Take it out for good',keep_repairing:'Keep repairing it'};
export const elevatorModel=id=>ELEVATOR_MODELS.find(m=>m.id===id)||ELEVATOR_MODELS[1];
export function elevatorQuote(spec,perM2){
  const count=Math.max(0,Math.round(spec.liftCount||0)),floors=Math.max(1,spec.floors||1);
  const model=elevatorModel(spec.elevatorModel),fin=ELEVATOR_FINISHES.find(f=>f.id===spec.elevatorFinish)||ELEVATOR_FINISHES[0];
  const shaftM2=18+7*floors; /* longer shaft, bigger engine: rises with every floor */
  const carM2=ELEVATOR_CAR_M2[spec.liftCapacity]||40;
  const capMult=ELEVATOR_CAPACITY_TIERS[spec.liftCapacity]?.mult||1;
  const shaftNative=perM2*shaftM2*model.priceMult*capMult;
  const carNative=perM2*carM2*model.priceMult*(1+fin.carRatio);
  const eachNative=Math.round(shaftNative+carNative);
  const totalNative=eachNative*count;
  return{count,floors,model:model.id,capacity:spec.liftCapacity,finish:fin.id,shaftM2,carM2,
    shaftNative:Math.round(shaftNative),carNative:Math.round(carNative),eachNative,totalNative,
    monthlyMaintenanceNative:Math.round(totalNative*0.004*model.serviceMult),
    breakdownYearly:model.breakdownYearly,lifeYears:model.lifeYears};
}
export const elevatorAgeYears=e=>Math.max(0,(e?.ageMonths||0)/12);
export const elevatorBreakdownYearly=e=>Math.min(0.6,elevatorModel(e?.model).breakdownYearly*(1+elevatorAgeYears(e)*0.12)+(e?.keepRepairing?0.05:0));
export const elevatorMaintenanceNative=e=>Math.round((e?.priceNative||0)*0.004*elevatorModel(e?.model).serviceMult*(1+elevatorAgeYears(e)*0.06));
export const elevatorRepairNative=e=>Math.max(1,Math.round((e?.priceNative||0)*(0.04+elevatorAgeYears(e)*0.004)));
export const elevatorEndOfLife=e=>elevatorAgeYears(e)>=elevatorModel(e?.model).lifeYears||(e?.repairs?.length||0)>=6;
/* Where a lift can go at all. It serves floors above the ground, so a one-floor building
   has nothing for it to reach; twin houses and townhouse rows are homes with their own
   doors and stairs, and a chalet is one or two floors of holiday house - the type table
   already says lift:'none' for those three, and this is the one place that reads it.
   A villa of two or three floors may have one home lift; flats and offices up to two;
   a tower up to four. Never forced: zero is always allowed, even in a tower - the rent
   and value simply carry the walk up (see specQuote). */
export function maxElevatorsFor(typeId,floors){
  const t=specType(typeId);
  if(t.lift==='none'||(floors||1)<2)return 0;
  return t.lift==='tower'?4:(t.flatsPerFloor||t.id==='office_building')?2:1;
}
export function specHouseholds(s){
  const t=specType(s.typeId);
  if(t.id==='office_building')return Math.max(1,Math.round(Number(s.floors)||t.floors[0]||1)); /* one office a floor */
  /* Batch52 playtest: a twin-house or townhouse-row spec from before
     units was stored counted one home, so the twin never split into
     its two halves. The type's own smallest count is the default,
     the same one normaliseSpec snaps to. */
  if(!t.flatsPerFloor)return Math.max(1,Math.round(Number(s.units)||t.units[0]||1));
  /* A save from before flatsPerFloor was stored still describes a block
     of flats: default two a floor (the normaliseSpec default) and the
     type's smallest floor count, never NaN - NaN here hid every flat. */
  const perFloor=Math.max(1,Math.round(Number(s.flatsPerFloor)||2));
  const allFloors=Math.max(1,Math.round(Number(s.floors)||t.floors[0]||1));
  /* Ground shops take the ground floor in any type that can carry
     them, so the flats fill the floors above, never beside them. */
  const floors=(t.id==='mixed_use_building'||Math.round(Number(s.shops)||0)>0)
    ?Math.max(1,allFloors-1):allFloors;
  /* the penthouse takes the whole top floor: one home instead of that
     floor's flats. A shops-and-flats building cannot be built with one,
     but making its top floor into a penthouse later writes penthouse
     on the spec, and the count must still drop that floor's flats. */
  return s.penthouse&&[...PENTHOUSE_TYPES,'mixed_use_building'].includes(t.id)
    ? perFloor*(floors-1)+1 : perFloor*floors;
}
/* How many lifts the building's people actually need before the rent stops noticing:
   one per 24 flats, one per six office floors, one for a villa. Modelled. */
export function elevatorsNeeded(s){
  const t=specType(s.typeId);
  if(t.id==='office_building')return Math.max(1,Math.ceil(s.floors/6));
  if(t.flatsPerFloor)return Math.max(1,Math.ceil(specHouseholds(s)/24));
  return 1;
}
/* Year catalogue, Egypt. steps: [year, ratio] at most two steps; ratio is of structure cost unless m2. */
const O=(id,label,from,to,ratio,extra={})=>({id,label,from,to,ratio,...extra});
export const SERVICE_OPTIONS=[
 O('ac_none','No air conditioning',1960,null,0,{field:'ac',value:'none'}),
 O('ac_window','Air conditioning in the window',1970,null,0.012,{field:'ac',value:'window'}),
 O('ac_split','Air conditioning with a unit outside',2000,null,0.03,{field:'ac',value:'split',steps:[[2005,0.022],[2015,0.016]]}),
 O('intercom_none','No door phone',1960,null,0,{field:'intercom',value:'none'}),
 O('intercom_audio','Door phone, sound only',1980,null,0.004,{field:'intercom',value:'audio'}),
 O('intercom_video','Door phone with a camera',2000,null,0.012,{field:'intercom',value:'video',steps:[[2010,0.006]]}),
 O('gas_cylinder','Gas bottles',1960,null,0,{field:'gas',value:'cylinder'}),
 O('gas_mains','Gas pipe from the street',1982,null,0.006,{field:'gas',value:'mains',needsGas:true}),
 O('satellite','Satellite dish',1991,null,0.002,{field:'satellite',value:true}),
 O('insulation','Roof layer to keep heat out',1998,null,0.01,{field:'insulation',value:true,steps:[[2010,0.006]],rent:1.01}),
 O('chute','Rubbish drop tube',1970,2015,0.008,{field:'chute',value:true}),
 O('glazing_clear','Clear window glass',1960,null,0,{field:'glazing',value:'clear'}),
 O('glazing_tinted','Dark window glass',1960,null,0.02,{field:'glazing',value:'tinted'}),
 O('glazing_double','Two layers of window glass',2005,null,0.035,{field:'glazing',value:'double',steps:[[2015,0.02]],rent:1.015}),
 O('solar','Solar water heater',1980,null,0.02,{field:'solar',value:true,steps:[[2010,0.012]]}),
 O('led','Cheap bright lights (LED)',2012,null,0.015,{field:'led',value:true,steps:[[2018,0.005]]}),
 O('fibre_phone','Telephone line',1960,null,0,{field:'fibre',value:'phone'}),
 O('fibre_adsl','Home internet (ADSL)',2002,null,0.002,{field:'fibre',value:'adsl'}),
 O('fibre_ftth','Fast internet cable to the building',2009,null,0.006,{field:'fibre',value:'fibre',rent:1.01}),
 O('three_phase','Strong power for machines',1960,null,0.008,{field:'threePhase',value:true}),
];
export const AMENITY_OPTIONS=[
 O('shared_pool','Shared pool',1990,null,0,{m2:40,upkeep:0.004,value:1.05}),
 O('gym','Gym',1997,null,0.01,{upkeep:0.002,value:1.02}),
 O('playground','Playground',1990,null,0.005,{upkeep:0.0005,value:1.01}),
 O('roof_garden','Roof garden',2000,null,0.01,{upkeep:0.001,value:1.02}),
 O('guard_gate','Guard and gate',1960,null,0,{value:1.02,burglary:0.8,wageRole:'security'}),
 O('generator','Shared power generator',1990,null,0.02,{upkeep:0.003,value:1.02}),
 O('community_room','Room for everyone',2000,null,0.01,{upkeep:0.0008,value:1.01}),
 O('laundry','Shared laundry room',2000,null,0.005,{upkeep:0.0005}),
];
export const WINDOWS=[{id:'steel',label:'Steel windows',mult:0.94,from:1960,steps:[[1988,0.94]]},
 {id:'aluminium',label:'Metal sliding windows',mult:1.0,from:1975,steps:[[1985,1.04],[1995,1.0]]},
 {id:'wooden',label:'Wooden windows',mult:1.08,from:1960},{id:'upvc',label:'Plastic windows',mult:1.03,from:2005}];
export const FACADES=[{id:'plaster',label:'Plaster and paint',mult:1.0,from:1960},{id:'tile',label:'Tile lines on the walls',mult:1.03,from:1960},
 {id:'stone',label:'Egyptian stone',mult:1.06,rent:1.02,from:1960},{id:'brick',label:'Red brick you can see',mult:1.02,from:1960},
 {id:'curtain',label:'Glass front',mult:1.15,rent:1.02,officeOnly:true,from:1980,steps:[[2000,1.08]]}];
export const GARDEN_LEVELS=[{id:'none',label:'Leave the garden as it is',ratio:0},{id:'basic',label:'Grass',ratio:0.003},
 {id:'planted',label:'Grass and trees',ratio:0.01,shade:true},{id:'landscaped',label:'Trees, grass and watering pipes',ratio:0.02,from:1990,shade:true,upkeep:0.001}];
export const PARKING=[{id:'none',label:'No parking',ratio:0},{id:'ground',label:'Parking on the ground',perSpace:0.004},
 {id:'carport',label:'Cover for the cars',perSpace:0.01},{id:'basement',label:'Underground parking, one floor',ratio:0.25,months:3},
 {id:'basement2',label:'Underground parking, two floors',ratio:0.43,months:5}];
/* Fire safety and step-free access, modelled ratios like the rest.
   A tall building, an office, or shops under flats cannot be built with
   no fire stairs and alarms at all; the refusal names the floors. */
export const FIRE_SAFETY=[{id:'none',label:'No fire stairs or alarms',ratio:0},
 {id:'basic',label:'Fire stairs and alarms',ratio:0.002,rent:1.005},
 {id:'full',label:'Fire stairs, alarms and sprinklers',ratio:0.008,rent:1.01,from:1980}];
export const POOL_SIZES=[{id:'none',label:'No pool',m2:0},{id:'small',label:'Pool 6×3',m2:30,months:1},
 {id:'kidney',label:'Pool 8×4, curved',m2:40,months:1},{id:'large',label:'Big pool 12×6 with a sitting area by it',m2:50,months:1}];
export const DESIGN_STYLES=[
 {id:'colonial',label:'Old style',mult:1.06,value:1.03,from:1920,to:1965,windows:['wooden','steel'],facades:['plaster','stone'],boundaries:['low_railings','brick_timber'],gates:['timber','double_swing'],shapes:['tall','arched'],renders:['limewash','stone_base'],ironwork:['wrought'],cornices:['classical'],bands:['stone'],corners:['quoins']},
 {id:'modern_1950s',label:'1950s style',mult:1.02,value:1.01,from:1950,to:1975,windows:['steel'],facades:['plaster'],boundaries:['low_railings','hedge','none'],gates:['single_swing','double_swing'],shapes:['horizontal','square'],renders:['smooth'],ironwork:['plain'],cornices:['none'],bands:['none'],corners:['sharp']},
 {id:'baladi',label:'Local red brick',mult:1.0,from:1960,windows:['steel','wooden','aluminium'],facades:['brick','plaster'],boundaries:['rendered_brick','low_railings','hedge'],gates:['steel_sheet','single_swing','double_swing'],shapes:['square','tall'],renders:['none_brick','smooth'],ironwork:['plain','bars'],cornices:['none','simple'],bands:['none','brick'],corners:['sharp']},
 {id:'neo_islamic',label:'Islamic style',mult:1.05,value:1.02,from:1975,windows:['wooden','aluminium'],facades:['stone','tile','plaster'],boundaries:['brick_timber','rendered_brick'],gates:['timber','double_swing'],shapes:['arched','mashrabiya'],renders:['patterned_tile','smooth'],ironwork:['wrought','mashrabiya'],cornices:['muqarnas','simple'],bands:['stone','tile'],corners:['chamfered','quoins']},
 {id:'mediterranean',label:'Sea-side style',mult:1.04,value:1.02,from:1985,windows:['wooden','aluminium'],facades:['plaster','stone'],boundaries:['wrought_iron','rendered_brick','hedge'],gates:['wrought_iron','double_swing','sliding'],shapes:['arched','tall'],renders:['cream','smooth'],ironwork:['wrought'],cornices:['simple'],bands:['none','stone'],corners:['rounded','chamfered']},
 {id:'concrete_tile',label:'Concrete frame with tile lines',mult:1.03,value:1.01,from:1980,windows:['aluminium','upvc'],facades:['tile','plaster','curtain'],boundaries:['rendered_brick','precast','glass_wire'],gates:['steel_sheet','sliding','double_swing'],shapes:['square','horizontal'],renders:['smooth','tile'],ironwork:['plain','bars'],cornices:['none','simple'],bands:['tile','none'],corners:['sharp','chamfered']},
 {id:'stone_compound',label:'Stone outside',mult:1.07,value:1.04,from:2000,windows:['aluminium','upvc','wooden'],facades:['stone','plaster'],boundaries:['brick_timber','wrought_iron','rendered_brick'],gates:['sliding','wrought_iron','timber'],shapes:['tall','square','arched'],renders:['stone_base','smooth'],ironwork:['wrought','glass'],cornices:['classical','simple'],bands:['stone'],corners:['quoins','chamfered']}];
export const BOUNDARIES=[
 {id:'none',label:'No wall or fence',ratio:0,from:1960,privacy:0,burglary:1.3,upkeep:0},
 {id:'hedge',label:'Thick bushes',ratio:0.002,from:1960,privacy:1,burglary:1.05,upkeep:0.0006,value:1.005},
 {id:'low_railings',label:'Low wall with iron bars',ratio:0.006,from:1960,privacy:1,burglary:0.95,upkeep:0.0002},
 {id:'rendered_brick',label:'Brick wall with plaster, steel gate',ratio:0.010,from:1960,privacy:3,burglary:0.75,upkeep:0.0002},
 {id:'brick_timber',label:'Brick and stone wall, wood gate',ratio:0.018,from:1960,privacy:3,burglary:0.6,value:1.015,upkeep:0.0003},
 {id:'wrought_iron',label:'Decorated iron gate and bars',ratio:0.012,from:1960,privacy:2,burglary:0.8,value:1.01,upkeep:0.0003},
 {id:'precast',label:'Ready-made concrete wall',ratio:0.008,from:1980,privacy:2,burglary:0.85,value:0.995,upkeep:0.0002},
 {id:'glass_wire',label:'Wall with broken glass on top',ratio:0.011,from:1960,privacy:3,burglary:0.55,value:0.98,upkeep:0.0002}];
export const BOUNDARY_HEIGHTS=[{id:1.2,label:'1.2 m',mult:0.75,privacy:0},{id:1.8,label:'1.8 m',mult:1,privacy:1},{id:2.5,label:'2.5 m',mult:1.35,privacy:2,shade:true}];
export const GATE_TYPES=[
 {id:'single_swing',label:'One gate that swings open',ratio:0,from:1960},{id:'double_swing',label:'Two gates that swing open',ratio:0.001,from:1960},
 {id:'sliding',label:'Sliding gate',ratio:0.002,from:1960,needsWidth:1.5},{id:'steel_sheet',label:'Flat steel gate',ratio:0,from:1960},
 {id:'timber',label:'Heavy wood gate',ratio:0.002,from:1960,burglary:0.9},{id:'wrought_iron',label:'Decorated iron gate',ratio:0.002,from:1960,value:1.005}];
/* Motorised gate: imported luxury of the 1990s, a catalogue option from 2000; power run to the gate,
   0.8% of the build, a shut gate every time (burglary down) and convenience the rent notices. */
export const GATE_MOTOR={id:'motorised',label:'Gate with a motor',from:2000,ratio:0.008,needsPower:true,burglary:0.95,convenience:1.005,upkeep:0.0002};
export const SHOP_TRADES=[
 {id:'grocery',label:'Grocery / koshk',from:1960,frontages:[3,5],rentMult:1.0,fitRatio:0.004},
 {id:'bakery',label:'Bakery',from:1960,frontages:[5,8],rentMult:1.2,fitRatio:0.010},
 {id:'pharmacy',label:'Pharmacy',from:1960,frontages:[5],rentMult:1.3,fitRatio:0.008},
 {id:'barber',label:'Barber',from:1960,frontages:[3,5],rentMult:0.9,fitRatio:0.004},
 {id:'cafe',label:'Traditional cafe',from:1960,frontages:[5,8],rentMult:1.2,fitRatio:0.008},
 {id:'workshop',label:'Workshop',from:1960,frontages:[5,8],rentMult:0.7,fitRatio:0.006,threePhase:true},
 {id:'laundry',label:'Laundry',from:1990,frontages:[5],rentMult:0.9,fitRatio:0.007},
 {id:'coffee_shop',label:'Coffee shop',from:1990,frontages:[5,8],rentMult:1.25,fitRatio:0.012},
 {id:'mobile',label:'Mobile phone shop',from:1997,frontages:[3,5],rentMult:1.4,fitRatio:0.010},
 {id:'office_first',label:'Office over shops',from:1960,frontages:[5,8],rentMult:0.8,fitRatio:0.005}];
/* District standing, modelled step curves (no published Alexandria rent history); one table, read by rent+value. */
export const DISTRICT_STANDING=[
 {match:/zamalek|garden city/i,steps:[[1960,1.35],[1980,1.3],[2000,1.45],[2020,1.5]]},
 {match:/heliopolis|korba/i,steps:[[1960,1.25],[1990,1.15],[2010,1.2]]},
 {match:/maadi/i,steps:[[1960,1.1],[1990,1.25],[2010,1.35]]},
 {match:/nasr city/i,steps:[[1960,0.8],[1980,0.95],[2000,1.1],[2020,1.05]]},
 {match:/new cairo|katameya|fifth settlement/i,steps:[[1960,0.6],[1990,0.9],[2005,1.3],[2020,1.45]]},
 {match:/alexandria|smouha|stanley|gleem/i,steps:[[1960,1.15],[1980,1.05],[2000,1.0],[2020,1.1]]},
 {match:/shubra|imbaba|bulaq|dar el salam/i,steps:[[1960,0.95],[1990,0.8],[2010,0.75]]},
 {match:/cairo|giza|dokki|mohandessin/i,steps:[[1960,1.1],[1990,1.05],[2010,1.15]]}];
export function districtStanding(district,year){
  const row=DISTRICT_STANDING.find(d=>district&&d.match.test(district));
  let v=1.0; if(row)for(const [y,s] of row.steps)if(year==null||year>=y)v=s;
  return{index:v,label:v<0.9?'quiet':v<1.15?'steady':v<1.35?'busy':'prime',modelled:true};
}
const R=(id,label,ratio,extra={})=>({id,label,ratio,...extra});
export const STRUCTURES=[{id:'brick',label:'Red brick walls hold the building up',mult:1.0,from:1960,maxFloors:3},{id:'frame',label:'Strong concrete frame',mult:1.04,from:1970}];
export const CEILINGS=[{id:2.6,label:'2.6 m',mult:0.98},{id:2.8,label:'2.8 m',mult:1.0},{id:3.2,label:'3.2 m',mult:1.06,value:1.02}];
export const STAIRS=[R('straight','Straight stairs',0),R('dogleg','Stairs with a turn in the middle',0.003),R('spiral','Round stairs',0.008,{villaOnly:true})];
export const STAIR_FINISH=[R('painted','Painted stairs',0),R('terrazzo','Stone-chip floor',0.002),R('marble','Marble steps',0.006,{value:1.005})];
export const KITCHENS=[R('shell','Empty kitchen, fit it later',0),R('fitted','Kitchen ready to use',0.012,{rent:1.02}),R('fitted_service','Kitchen ready to use, with a back door',0.016,{rent:1.03})];
export const HOBS=[R('gas','Gas cooker top',0),R('electric','Electric cooker top',0.001)];
export const PIPES=[{id:'galv_alu',label:'Old metal pipes and wires',ratio:0,from:1960,leakRisk:0.01},{id:'pvc_copper',label:'Plastic pipes and copper wires',ratio:0.006,from:1980,leakRisk:0.002}];
export const ROOF_WP=[R('none','No roof cover against rain',0),R('bitumen','Black tar layer on the roof',0.004),{id:'polyurethane',label:'Modern roof coat',ratio:0.009,from:1990}];
export const LIFT_ROOMS=[R('roof_room','Small roof room for the lift motor',0.002,{roofM2:12}),{id:'mrl',label:'Lift with no machine room',ratio:0.008,from:2000}];
export const LOBBY_SIZES=[{id:8,label:'8 m² entrance hall',ratio:0.006,rent:1.005},{id:15,label:'15 m² entrance hall',ratio:0.012,rent:1.01},{id:25,label:'25 m² entrance hall',ratio:0.020,rent:1.018},{id:40,label:'40 m² entrance hall',ratio:0.032,rent:1.028}];
export const LOBBY_FINISHES=[{id:'terrazzo',label:'Stone-chip entrance hall',ratio:0,rent:1.0,from:1960},{id:'ceramic',label:'Tile entrance hall',ratio:0.004,rent:1.008,from:1960},{id:'marble',label:'Marble entrance hall',ratio:0.012,rent:1.02,from:1990},{id:'granite',label:'Hard stone entrance hall',ratio:0.016,rent:1.026,from:1990}];
/* Guard/doorman wage: the household staff catalogue's Gate Guard (Bawab), era-scaled, never a % of build. */
export function buildingStaffWageNative(country='egy',year=null){
  const v=HOUSEHOLD_STAFF_CATALOG.security.variants.find(x=>x.id==='sec_std');
  const base=v.cost[country]??convertCurrency(v.cost.usa,'usa',country,2026);
  return Math.round(eraLocalCost(base,country,year||2026));
}
export const maxBedroomsForArea=m2=>m2<45?1:m2<75?2:m2<110?3:m2<160?4:m2<240?5:6;
/* The size of one home in the spec: one flat's share of the floor plate,
   or one whole home's share of all the floors. Bedrooms and bathrooms are
   chosen per home, so this is the size they have to fit. */
export function specUnitAreaM2(spec,plotM2,dimensions){
  const t=specType(spec?.typeId); if(!plotM2)return null;
  const geo=gardenGeometry(spec,plotM2,dimensions);
  return t.flatsPerFloor?geo.footprintM2/Math.max(1,Math.round(Number(spec.flatsPerFloor))||2)
    :geo.footprintM2*(spec.floors||1)/Math.max(1,Math.round(Number(spec.units))||1);
}
/* Bedroom choices that fit one home. A flat's ceiling is its settled size
   band (a flat under 35 m² is a studio, 0 bedrooms); a whole home's is
   what its floor area can hold. Fewer bedrooms than the ceiling is a real
   layout choice - bigger rooms - and is offered and honoured. */
export function bedroomOptions(spec,plotM2,dimensions){
  const t=specType(spec?.typeId); if(!t.bedrooms.length)return [];
  if(!plotM2)return t.bedrooms;
  const perUnit=specUnitAreaM2(spec,plotM2,dimensions);
  const cap=t.flatsPerFloor?flatBedsFor(perUnit):maxBedroomsForArea(perUnit);
  if(cap===0)return [0];
  const opts=t.bedrooms.filter(n=>n<=cap); return opts.length?opts:[t.bedrooms[0]];
}
/* How many bathrooms fit: by the bedrooms chosen and by the home's size -
   a second bathroom needs a family home, a third a big one.
   A whole home with three or more bedrooms can have every bathroom its
   type offers (a villa's fourth bathroom is a real choice, not a chip
   that snaps back). */
const flatBathAreaCap=areaM2=>areaM2<70?1:areaM2<130?2:3;
const homeBathAreaCap=areaM2=>areaM2<70?1:areaM2<130?2:areaM2<240?3:4;
function bathCapFor(t,bedrooms,perUnitAreaM2){
  if(!t.bathrooms.length)return 0;
  const typeMax=t.bathrooms[t.bathrooms.length-1];
  const byBedrooms=bedrooms<=1?1:bedrooms===2?2:(t.flatsPerFloor?3:typeMax);
  const byArea=perUnitAreaM2>0?(t.flatsPerFloor?flatBathAreaCap(perUnitAreaM2):homeBathAreaCap(perUnitAreaM2)):Infinity;
  return Math.min(typeMax,byBedrooms,byArea);
}
export function bathroomOptions(spec,plotM2,dimensions){
  const t=specType(spec?.typeId); if(!t.bathrooms.length)return [];
  const perUnit=plotM2?specUnitAreaM2(spec,plotM2,dimensions):null;
  const cap=bathCapFor(t,Math.round(Number(spec?.bedrooms))||0,perUnit);
  const opts=t.bathrooms.filter(n=>n<=cap); return opts.length?opts:[t.bathrooms[0]];
}
/* The bedrooms/bathrooms one created unit is handed over with, from the
   spec the player chose and that unit's own size. A flat never gets more
   bedrooms than its settled band, whatever the spec says; a smaller
   per-flat choice that fits is honoured, and bathrooms follow the same
   fit. A twin half or townhouse keeps the spec's counts where they fit
   its floor area. No spec (an old block) derives from size alone.
   Offices and shops have no bedrooms; a penthouse is not a per-flat
   choice and keeps its own band counts at its creation site. */
export function specUnitRoomCounts(spec,areaM2){
  const area=Number(areaM2)||0;
  if(!spec?.typeId)return flatRoomCounts(area);
  const t=specType(spec.typeId);
  if(!t.bedrooms.length)return{bedrooms:0,bathrooms:1,rooms:Math.max(1,Math.ceil(area/25))};
  const specBed=spec.bedrooms==null||!Number.isFinite(Number(spec.bedrooms))?null:Math.round(Number(spec.bedrooms));
  const specBath=spec.bathrooms==null||!Number.isFinite(Number(spec.bathrooms))?null:Math.round(Number(spec.bathrooms));
  if(t.flatsPerFloor){
    const band=flatRoomCounts(area);
    const bedrooms=specBed==null?band.bedrooms:Math.max(0,Math.min(specBed,band.bedrooms));
    const bathrooms=specBath==null?band.bathrooms:Math.max(1,Math.min(specBath,bathCapFor(t,bedrooms,area)));
    return{bedrooms,bathrooms,rooms:bedrooms+bathrooms+2};
  }
  const typeMax=t.bedrooms[t.bedrooms.length-1];
  const fitCap=Math.min(typeMax,Math.max(t.bedrooms[0],maxBedroomsForArea(area)));
  const bedrooms=specBed==null?fitCap:Math.max(1,Math.min(specBed,fitCap));
  const bathCap=bathCapFor(t,bedrooms,area);
  const bathrooms=specBath==null?Math.min(bathCap,Math.max(t.bathrooms[0],bedrooms>=3?2:1))
    :Math.max(1,Math.min(specBath,bathCap));
  return{bedrooms,bathrooms,rooms:bedrooms+bathrooms+2};
}
/* Part three: outdoor rooms + design choices. */
export const TERRACES=[R('none','No open sitting area',0),R('ground','Open sitting area by the garden',0.006,{rent:1.02}),R('roof_private','Your own open roof area',0.010,{rent:1.03}),R('roof_shared','Open roof area for everyone',0.008,{rent:1.015,upkeep:0.0008})];
export const BALCONIES=[R('none','No balcony',0),R('one','One balcony per flat',0.006,{rent:1.02}),R('two','Two balconies',0.010,{rent:1.035}),R('closed','Balcony closed with glass',0.012,{rent:1.025,area:1.03})];
export const ROOF_ROOMS=[R('none','No roof room',0),R('permitted','Roof room with permission',0.020,{rent:1.03,areaM2:25}),R('unpermitted','Roof room with no permission',0.016,{rent:1.03,areaM2:25,fineRisk:0.08})];
export const WARDROBES=[R('none','No built-in cupboards',0),R('fitted','Built-in cupboards for clothes',0.008,{rent:1.015}),R('walk_in','Big cupboard you can walk into',0.016,{rent:1.03})];
export const DESIGN_CHOICES={
 windowShape:[R('square','Square windows',0),R('tall','Tall windows',0.004,{value:1.005}),R('horizontal','Wide windows',0.002),R('arched','Curved-top windows',0.006,{value:1.01}),R('mashrabiya','Wood screens over the windows',0.008,{value:1.01,privacy:1})],
 entrance:[R('plain','Plain entrance',0),R('canopy','Small roof over the door',0.003),R('columns','Door with tall posts',0.010,{value:1.01}),R('arched','Curved-top door',0.006,{value:1.005})],
 render:[R('smooth','Smooth outside walls',0),R('cream','Cream outside walls',0.001),R('limewash','White wash outside',0.001),R('none_brick','Brick outside, no plaster',0),R('patterned_tile','Tile with a pattern',0.006,{value:1.005}),R('stone_base','Stone at the bottom of the walls',0.008,{value:1.01}),R('tile','Tile outside',0.004)],
 ironwork:[R('plain','Plain iron bars',0),R('bars','Security bars',0.006,{burglary:0.8}),R('wrought','Decorated iron bars',0.008,{value:1.01}),R('mashrabiya','Wood-screen style bars',0.009,{privacy:1}),R('glass','Glass barrier',0.010,{value:1.01,from:2000})],
 cornice:[R('none','No top edge line',0),R('simple','Simple top edge line',0.003),R('classical','Old-style top edge line',0.008,{value:1.01}),R('muqarnas','Carved top edge line',0.010,{value:1.01})],
 bands:[R('none','No lines on the walls',0),R('brick','Brick lines on the walls',0.002),R('tile','Tile lines on the walls',0.004),R('stone','Stone lines on the walls',0.007,{value:1.01})],
 corner:[R('sharp','Sharp building corner',0),R('chamfered','Cut building corner',0.003),R('rounded','Round building corner',0.005,{value:1.005}),R('quoins','Stone blocks on the corners',0.006,{value:1.01})]};
const inYear=(o,year)=>year==null||((o.from==null||year>=o.from)&&(o.to==null||year<=o.to));
export const optionsForYear=(list,year)=>list.filter(o=>inYear(o,year));
export function steppedRatio(o,year){
  let r=o.ratio??o.mult??0;
  if(year!=null&&o.steps)for(const [y,v] of o.steps)if(year>=y)r=v;
  return r;
}
/* Modelled district gas flag: Cairo districts connected through the 1980s-90s. */
const GAS_DISTRICTS=/cairo|giza|heliopolis|nasr|maadi|zamalek|dokki|mohandessin|katameya|new cairo|shubra|helwan/i;
export const districtHasGas=(district,year)=>!!district&&GAS_DISTRICTS.test(district)&&(year==null||year>=1982);
export const waterTableDistrict=district=>!!district&&/alexandria|delta|mansoura|tanta|damietta|port said|ismailia|kafr|beheira|gharbia/i.test(district);

export function defaultSpec(){return{typeId:'detached_villa',floors:2,coverage:40,bedrooms:4,bathrooms:3,finishId:'standard',contractorId:'standard',
  boundary:'rendered_brick',boundaryHeight:1.8,gateType:'double_swing',gateMotor:false,gatePedestrian:true,
  shops:0,shopFrontage:5,shopDepth:9,
  structure:'frame',ceiling:2.8,stair:'dogleg',stairFinish:'terrazzo',kitchen:'fitted',hob:'gas',pipes:'pvc_copper',roofWp:'bitumen',liftRoom:'roof_room',
  elevatorModel:'standard',elevatorFinish:'plain',door:'wood',terrace:'none',balcony:'one',roofRoom:'none',wardrobes:'none',styleId:null,lobby:false,lobbySize:15,lobbyFinish:'terrazzo',letterboxes:false,
  fireSafety:'basic',stepFreeEntrance:false,penthouse:false,workHours:'day',
  design:{windowShape:'square',entrance:'plain',render:'smooth',ironwork:'plain',cornice:'none',bands:'none',corner:'sharp'},
  services:{ac:'none',intercom:'none',gas:'cylinder',glazing:'clear',fibre:'phone'},amenities:[],fitOut:{windows:null,facade:null,balconies:null,roof:null,gardenPlanting:null,lobbyFinish:null,style:null}};}
/* Per-type opening floors/coverage: changing type resets to these, each
   inside its type range and floor-area cap, so no type opens refused. */
export const SPEC_TYPE_DEFAULTS={detached_villa:{floors:2,coverage:40},twin_house:{floors:2,coverage:40},
  townhouse_row:{floors:2,coverage:50},chalet:{floors:1,coverage:25},apartment_building:{floors:4,coverage:50},
  office_building:{floors:4,coverage:50},residential_tower:{floors:7,coverage:40},mixed_use_building:{floors:3,coverage:60}};
export const SHOP_TYPES=['mixed_use_building','apartment_building','residential_tower'];
export function maxShopsFit(spec,plotM2,dimensions){
  const t=specType(spec.typeId); if(!SHOP_TYPES.includes(t.id))return 0;
  const d=plotDimensions(plotM2,t,dimensions),usable=Math.max(0,d.width-2*t.setbacks.side);
  return Math.min(4,Math.floor(usable/(spec.shopFrontage||5)));
}
const snap=(set,v,def)=>set.includes(Number(v))?Number(v):set.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a,set[0]??def);
export function plotDimensions(plotM2,type,dimensions){
  if(dimensions?.width>0&&dimensions?.depth>0)return{width:dimensions.width,depth:dimensions.depth,derived:false};
  const ratio=['office_building','mixed_use_building'].includes(type.id)?1.5:1.2;
  const width=Math.sqrt(plotM2/ratio);return{width,depth:plotM2/width,derived:true};
}
export function gardenGeometry(spec,plotM2,dimensions){
  const s=spec,t=specType(s.typeId),d=plotDimensions(plotM2,t,dimensions),sb=t.setbacks;
  const bw=Math.max(0,d.width-2*sb.side),bd=Math.max(0,d.depth-sb.front-sb.rear);
  const buildableM2=Math.floor(bw*bd),askedFootprintM2=Math.round(plotM2*s.coverage/100);
  const footprintM2=s.fresh?Math.min(askedFootprintM2,buildableM2):askedFootprintM2; /* in-progress keeps its spec */
  const gardenM2=Math.max(0,plotM2-footprintM2);
  const frontM2=Math.min(gardenM2,Math.round(d.width*sb.front)),rearM2=Math.min(gardenM2-frontM2,Math.round(d.width*sb.rear));
  const sideM2=Math.max(0,gardenM2-frontM2-rearM2);
  const usableGardenM2=rearM2>0?Math.min(gardenM2,rearM2):0; /* rear strip usable at any depth; front/side never count */
  return{...d,buildableWidth:+bw.toFixed(1),buildableDepth:+bd.toFixed(1),buildableM2,buildablePct:plotM2?Math.floor(buildableM2/plotM2*100):0,
    footprintM2,askedFootprintM2,gardenM2,frontM2,sideM2,rearM2,usableGardenM2,setbacks:sb};
}
export function normaliseSpec(spec,ctx={}){
  const d=defaultSpec(),s={...d,...(spec||{})};
  s.typeId=specType(s.typeId).id; const t=specType(s.typeId),fresh=!!s.fresh;
  s.catalogueYear=Number(s.catalogueYear||ctx.year)||null;
  const year=s.catalogueYear;
  s.coverageAsked=spec?.coverageAsked!=null?Math.round(Number(spec.coverageAsked)||0):spec?.coverage==null?null:Math.round(Number(spec.coverage)||0);
  s.floorsAsked=spec?.floorsAsked!=null?Math.round(Number(spec.floorsAsked)||0):spec?.floors==null?null:Math.round(Number(spec.floors)||0);
  s.bedroomsAsked=spec?.bedroomsAsked!=null?Math.round(Number(spec.bedroomsAsked)||0):spec?.bedrooms==null?null:Math.round(Number(spec.bedrooms)||0);
  s.bathroomsAsked=spec?.bathroomsAsked!=null?Math.round(Number(spec.bathroomsAsked)||0):spec?.bathrooms==null?null:Math.round(Number(spec.bathrooms)||0);
  if(fresh){s.floors=snap(t.floors,s.floors,2);s.coverage=snap(t.coverages,s.coverage,40);}
  else{s.floors=Math.min(18,Math.max(1,Math.round(Number(s.floors)||2)));s.coverage=COVERAGES.includes(Number(s.coverage))||t.coverages.includes(Number(s.coverage))?Number(s.coverage):40;}
  /* Units first: how many homes share the building decides how big one
     home is, and the bedroom/bathroom choices have to fit that home. */
  s.units=t.flatsPerFloor?undefined:snap(t.units,s.units,t.units[0]);
  if(t.flatsPerFloor)s.flatsPerFloor=snap(t.flatsPerFloor,s.flatsPerFloor,2);
  if(t.bedrooms.length){
    if(fresh){
      /* A fresh spec only carries choices that fit one home: an
         out-of-range count (the villa default carried into a block of
         small flats) settles on the biggest choice that fits, which for
         a flat is its size band - never a copied mix. */
      const bedOpts=ctx.plotM2?bedroomOptions(s,ctx.plotM2,ctx.dimensions):t.bedrooms;
      const rawBed=Number(s.bedrooms);
      s.bedrooms=bedOpts.includes(rawBed)?rawBed
        :Math.min(bedOpts[bedOpts.length-1],Math.max(bedOpts[0],Number.isFinite(rawBed)?Math.round(rawBed):bedOpts[bedOpts.length-1]));
      const bathOpts=bathroomOptions(s,ctx.plotM2,ctx.dimensions);
      s.bathrooms=bathOpts.includes(Number(s.bathrooms))?Number(s.bathrooms)
        :Math.min(bathOpts[bathOpts.length-1],Math.max(bathOpts[0],Math.round(Number(s.bathrooms))||bathOpts[0]));
    }else{
      /* A spec under way keeps its counts (a studio flat's 0 included);
         unit creation still caps them to each unit's own size. */
      const bed=Number(s.bedrooms),bath=Number(s.bathrooms);
      s.bedrooms=Math.min(6,Math.max(t.flatsPerFloor?0:1,Number.isFinite(bed)?Math.round(bed):3));
      s.bathrooms=Math.min(4,Math.max(1,Number.isFinite(bath)?Math.round(bath):2));
    }}
  else{s.bedrooms=0;s.bathrooms=0;s.toiletsPerFloor=Math.min(4,Math.max(1,Math.round(Number(s.toiletsPerFloor)||2)));}
  s.shopFrontage=[3,5,8].includes(Number(s.shopFrontage))?Number(s.shopFrontage):5;
  s.shopDepth=Math.min(10,Math.max(8,Math.round(Number(s.shopDepth)||9)));
  /* Shops are empty shells. The owner does not choose the business: the
     tenant who rents the shell chooses it later, to fit the street and the
     year. Any old save's shopTrade is dropped here. */
  delete s.shopTrade; delete s.shopTenure; /* tenant chooses trade at letting; tenure read from raw input in quote */
  if(![3,5,8].includes(s.shopFrontage))s.shopFrontage=5; /* owner chooses the empty room's size, never the business */
  s.shops=SHOP_TYPES.includes(t.id)?Math.min(4,Math.max(t.id==='mixed_use_building'?1:0,Math.round(Number(s.shops??(t.id==='mixed_use_building'?2:0))||0))):0;
  /* An elevator is always a choice, never forced. The asked count is kept beside the
     clamped one, the way askedFootprintM2 is, so specRefusal can refuse with the
     player's own number instead of silently building a different building. */
  const maxLift=maxElevatorsFor(t.id,s.floors);
  const defaultLift=t.lift==='tower'?3:(t.flatsPerFloor||t.id==='office_building')?1:0;
  s.liftCountAsked=spec?.liftCount==null&&spec?.liftCountAsked==null?null:Math.max(0,Math.round(Number(spec.liftCount)||0),Math.round(Number(spec.liftCountAsked)||0));
  s.liftCount=Math.min(maxLift,Math.max(0,Math.round(Number(s.liftCount??defaultLift)||0)));
  s.liftCapacity=snap(ELEVATOR_CAPACITIES,s.liftCapacity??6,6);
  s.liftSpeed=snap(LIFT_SPEEDS,s.liftSpeed??1.0,1.0);
  if(!ELEVATOR_MODELS.some(m=>m.id===s.elevatorModel))
    s.elevatorModel=s.liftMake==='local'?'basic':['otis','schindler'].includes(s.liftMake)?'premium':'standard';
  if(!ELEVATOR_FINISHES.some(f=>f.id===s.elevatorFinish))s.elevatorFinish='plain';
  s.liftMake={basic:'local',standard:'hitachi',premium:'otis'}[s.elevatorModel];
  s.lobby=(LOBBY_TYPES.includes(t.id)||t.id==='mixed_use_building')&&(! !t.lobby||!!s.lobby); s.doorman=!!t.doorman||(!!s.doorman&&s.lobby);
  s.penthouseAsked=spec?.penthouse==null?null:!!spec.penthouse;
  s.penthouse=!!s.penthouse&&PENTHOUSE_TYPES.includes(t.id);
  s.lobbySize=snap(LOBBY_SIZES.map(x=>x.id),s.lobbySize??(t.id==='residential_tower'?25:15),15);
  const lf=LOBBY_FINISHES.filter(x=>!fresh||inYear(x,year));
  if(!lf.some(x=>x.id===s.lobbyFinish))s.lobbyFinish='terrazzo';
  s.letterboxes=!!s.letterboxes&&!!t.flatsPerFloor;
  if(s.parking==='surface')s.parking='ground';
  if(!PARKING.some(p=>p.id===s.parking))s.parking='none';
  if(s.parking==='basement2'&&!['residential_tower','office_building'].includes(t.id)&&fresh)s.parking='basement';
  const fireOpts=FIRE_SAFETY.filter(o=>!fresh||inYear(o,year));
  if(!fireOpts.some(o=>o.id===s.fireSafety))s.fireSafety='basic';
  s.stepFreeEntrance=!!s.stepFreeEntrance;
  s.workHours=['day','long','careful'].includes(s.workHours)?s.workHours:'day'; /* neighbours: day hours, long hours, or careful with screens */
  if(!GARDEN_LEVELS.some(g=>g.id===s.garden&&(!fresh||inYear(g,year))))s.garden=t.garden?'basic':'none';
  if(!t.garden)s.garden='none';
  s.poolSize=POOL_SIZES.some(p=>p.id===s.poolSize)?s.poolSize:(s.pool?'small':'none');
  if(!t.pool)s.poolSize='none';
  s.pool=s.poolSize!=='none';
  const wins=optionsForYear(WINDOWS,fresh?year:null);
  if(!wins.some(w=>w.id===s.windows))s.windows=wins.some(w=>w.id==='aluminium')?'aluminium':'steel';
  const facs=FACADES.filter(f=>(!f.officeOnly||t.curtain)&&(!fresh||inYear(f,year)));
  if(!facs.some(f=>f.id===s.facade))s.facade='plaster';
  s.armouredDoor=!!s.armouredDoor&&(!fresh||year==null||year>=1980);
  s.pitchedRoof=!!s.pitchedRoof&&!!t.roof;
  s.services={...d.services,...(s.services||{})};
  if(fresh&&year!=null){
    for(const o of SERVICE_OPTIONS)if(!inYear(o,year)&&s.services[o.field]===o.value)
      s.services[o.field]=o.field==='ac'||o.field==='intercom'?'none':o.field==='gas'?'cylinder':o.field==='glazing'?'clear':o.field==='fibre'?'phone':false;
    if(s.services.gas==='mains'&&!districtHasGas(ctx.district,year))s.services.gas='cylinder';
  }
  if(t.threePhase)s.services.threePhase=true;
  s.amenities=[...new Set(Array.isArray(s.amenities)?s.amenities:[])].filter(id=>{
    const o=AMENITY_OPTIONS.find(a=>a.id===id);
    return o&&t.amenities.includes(id)&&(!fresh||inYear(o,year));});
  /* style: period-gated fresh; coherence snaps windows/facade/boundary/gate/design */
  const styles=DESIGN_STYLES.filter(x=>!fresh||inYear(x,year));
  if(!styles.some(x=>x.id===s.styleId))s.styleId=(styles.find(x=>x.id==='concrete_tile')||styles.find(x=>x.id==='baladi')||styles[0]).id;
  const style=DESIGN_STYLES.find(x=>x.id===s.styleId);
  if(fresh){
    if(!style.windows.includes(s.windows))s.windows=style.windows.find(w=>optionsForYear(WINDOWS,year).some(o=>o.id===w))||s.windows;
    if(!style.facades.includes(s.facade))s.facade=style.facades[0];
  }
  const bounds=BOUNDARIES.filter(x=>(!fresh||inYear(x,year))&&(!fresh||style.boundaries.includes(x.id)||x.id==='none'));
  if(!bounds.some(x=>x.id===s.boundary))s.boundary=bounds.find(x=>x.id===style.boundaries[0])?.id||bounds[0]?.id||'none';
  if(['office_building','residential_tower'].includes(t.id)&&fresh)s.boundary='none';
  s.boundaryHeight=snap(BOUNDARY_HEIGHTS.map(h=>h.id),s.boundaryHeight??1.8,1.8);
  const gates=GATE_TYPES.filter(x=>(!fresh||inYear(x,year))&&(!fresh||style.gates.includes(x.id)||['single_swing','double_swing'].includes(x.id)));
  if(!gates.some(x=>x.id===s.gateType))s.gateType=gates[0]?.id||'single_swing';
  s.gateMotor=!!s.gateMotor&&s.boundary!=='none'&&(!fresh||(year!=null&&year>=GATE_MOTOR.from));
  s.gatePower=s.gateMotor; /* power run to the gate, part of the motor option */
  s.gatePedestrian=s.gatePedestrian!==false&&s.boundary!=='none';
  /* widened rows */
  const structs=STRUCTURES.filter(x=>!fresh||inYear(x,year));
  if(!structs.some(x=>x.id===s.structure))s.structure=structs[structs.length-1].id;
  if(fresh&&s.floors<=3&&s.structure==='frame'&&spec?.structure==null)s.structure='brick';
  s.ceiling=snap(CEILINGS.map(c=>c.id),s.ceiling??2.8,2.8);
  if(!STAIRS.some(x=>x.id===s.stair&&(!x.villaOnly||t.shape==='villa')))s.stair='dogleg';
  if(!STAIR_FINISH.some(x=>x.id===s.stairFinish))s.stairFinish='terrazzo';
  if(!KITCHENS.some(x=>x.id===s.kitchen))s.kitchen=t.bedrooms.length?'fitted':'shell';
  if(!HOBS.some(x=>x.id===s.hob))s.hob='gas';
  const pipes=PIPES.filter(x=>!fresh||inYear(x,year));
  if(!pipes.some(x=>x.id===s.pipes))s.pipes=pipes[pipes.length-1].id;
  const wps=ROOF_WP.filter(x=>!fresh||inYear(x,year));
  if(!wps.some(x=>x.id===s.roofWp))s.roofWp='bitumen';
  const lrs=LIFT_ROOMS.filter(x=>!fresh||inYear(x,year));
  s.liftRoomAsked=spec?.liftRoomAsked||spec?.liftRoom||null;
  if(!lrs.some(x=>x.id===s.liftRoom))s.liftRoom='roof_room';
  /* part three outdoor + design */
  const terraceOk=t.shape==='villa'?['none','ground','roof_private']:['apartment_building','residential_tower'].includes(t.id)?['none','roof_shared']:['none'];
  if(!TERRACES.some(x=>x.id===s.terrace&&terraceOk.includes(x.id)))s.terrace='none';
  const balconyOk=t.bedrooms.length&&t.id!=='chalet'?BALCONIES.map(b=>b.id):['none'];
  if(!balconyOk.includes(s.balcony))s.balcony=t.flatsPerFloor?'one':'none';
  const roofRoomOk=['detached_villa','twin_house','townhouse_row','apartment_building','residential_tower','mixed_use_building'].includes(t.id); /* screen hides it where the type list says no roof room; a spec already carrying one still prices and refuses honestly */
  if(!roofRoomOk||!ROOF_ROOMS.some(x=>x.id===s.roofRoom))s.roofRoom='none';
  if(s.terrace==='roof_shared')s.amenities=s.amenities.filter(id=>id!=='roof_garden'); /* no double count shared roof */
  if(s.terrace==='roof_private'&&s.roofRoom!=='none')s.terrace='none'; /* private roof counted once */
  if(!WARDROBES.some(x=>x.id===s.wardrobes)||!t.bedrooms.length||t.id==='chalet')s.wardrobes='none';
  s.design={...d.design,...(s.design||{})};
  const styleKeys={windowShape:'shapes',render:'renders',ironwork:'ironwork',cornice:'cornices',bands:'bands',corner:'corners'};
  for(const [field,list] of Object.entries(DESIGN_CHOICES)){
    const allowed=list.filter(o=>(!fresh||inYear(o,year))&&(!fresh||field==='entrance'||(style[styleKeys[field]]||[]).includes(o.id)));
    if(!allowed.some(o=>o.id===s.design[field]))s.design[field]=(allowed[0]||list[0]).id;
  }
  s.fitOut={...d.fitOut,...(s.fitOut||{})};
  s.fitOut.style=s.styleId; s.fitOut.balconies=s.balcony; s.fitOut.lobbyFinish=s.lobby?s.lobbyFinish:null;
  if(!SPEC_FINISH_IDS.includes(s.finishId))s.finishId=d.finishId;
  if(fresh&&!finishesForType(t.id,s.penthouse).includes(s.finishId))s.finishId='standard';
  if(!CONTRACTORS.some(c=>c.id===s.contractorId))s.contractorId=d.contractorId;
  if(fresh&&!contractorsForType(t.id,s.floors).includes(s.contractorId))s.contractorId='standard';
  if(!doorsForType(t.id).some(x=>x.id===s.door))s.door=t.id==='office_building'?'fire_rated':'wood';
  if(fresh&&s.door==='steel_security'&&year!=null&&year<1980)s.door='wood';
  if(fresh&&fireSafetyRequired(t.id,s.floors)&&s.fireSafety==='none'&&t.id==='apartment_building')s.fireSafety='basic';
  return s;
}
export function liftM2Equivalent(s){const q=elevatorQuote(s,1);return q.shaftM2*s.liftCount+q.carM2*s.liftCount;}
export function parkingSpaces(s,builtArea,units){
  const t=specType(s.typeId);
  if(t.id==='detached_villa')return 2;
  if(t.id==='residential_tower')return units;
  if(t.id==='apartment_building')return Math.ceil(units*0.75);
  if(t.id==='office_building')return Math.max(1,Math.round(builtArea/100));
  if(t.id==='mixed_use_building')return units+(s.shops||0);
  if(t.id==='twin_house')return 2;
  if(t.id==='townhouse_row')return s.units||1;
  return 1;
}
export function specRefusal(s,plotM2,dimensions){
  if(!s.fresh)return null;
  const t=specType(s.typeId),far=s.floors*s.coverage/100,cap=farCap(t.id);
  const geo=gardenGeometry(s,plotM2,dimensions);
  if(s.floorsAsked!=null&&(s.floorsAsked>t.floors[t.floors.length-1]||s.floorsAsked<t.floors[0]))
    return `A ${t.label.toLowerCase()} here is ${t.floors[0]}-${t.floors[t.floors.length-1]} floors (about ${Math.round(t.floors[0]*(s.ceiling||2.8))}-${Math.round(t.floors[t.floors.length-1]*(s.ceiling||2.8))} m high). You asked for ${s.floorsAsked} floors. Try ${s.floors}.`;
  if(s.penthouseAsked&&!PENTHOUSE_TYPES.includes(t.id))
    return `A penthouse is the top floor of an apartment building or a tower. A ${t.label.toLowerCase()} cannot have one.`;
  if(s.fireSafety==='none'&&(s.floors>=7||t.id==='office_building'||t.id==='mixed_use_building'))
    return `A ${s.floors}-floor ${t.label.toLowerCase()} needs fire stairs and alarms, so people can get out. Choose basic or full fire safety.`;
  if(['ground','carport'].includes(s.parking)){
    const spaces=parkingSpaces(s,geo.askedFootprintM2*s.floors,specHouseholds(s));
    const needM2=Math.round(spaces*12.5);
    if(needM2>geo.gardenM2)
      return `Parking on the ground for ${spaces} cars needs about ${needM2} m², but covering ${s.coverage}% of this ${plotM2} m² plot leaves only ${geo.gardenM2} m² outside. Cover less of the plot, choose underground parking, or no parking.`;
  }
  if(s.coverageAsked!=null&&(s.coverageAsked>t.coverages[t.coverages.length-1]||s.coverageAsked<t.coverages[0]))
    return `A ${t.label.toLowerCase()} can cover ${t.coverages[0]}-${t.coverages[t.coverages.length-1]}% of this ${plotM2} m² plot (${Math.round(plotM2*t.coverages[0]/100)}-${Math.round(plotM2*t.coverages[t.coverages.length-1]/100)} m²). You asked for ${s.coverageAsked}% (${Math.round(plotM2*s.coverageAsked/100)} m²). Try ${s.coverage}%.`;
  if(far>cap+1e-9){
    const altFloors=Math.floor(cap/(s.coverage/100)),altCov=Math.floor(cap/s.floors*100/5)*5;
    const alt=altFloors>=t.floors[0]?`${altFloors} floors, or covering ${altCov}% of the plot.`:`covering ${altCov}% of the plot.`;
    return `The most floor area this plot allows is ${cap} times its size; ${s.floors} floors covering ${s.coverage}% of it makes ${far.toFixed(1)} times. Try ${alt}`;
  }
  if(s.structure==='brick'&&s.floors>3)
    return `Brick walls can only hold up 3 floors; ${s.floors} floors needs a concrete frame.`;
  const fit=maxShopsFit(s,plotM2,dimensions);
  if((s.shops||0)>fit)
    return `${s.shops} shops, each ${s.shopFrontage} m wide on the street, need ${s.shops*s.shopFrontage} m of street front; this plot has room for ${fit}.`;
  if(s.roofRoom==='permitted'){
    const roomFar=far+25/plotM2;
    if(roomFar>cap+1e-9)return `The most floor area this plot allows is ${cap} times its size; the building already makes ${far.toFixed(1)} times, and a roof room with permission would make ${roomFar.toFixed(1)}.`;
  }
  const askedLifts=s.liftCountAsked??s.liftCount;
  if(askedLifts>0){
    const maxLift=maxElevatorsFor(t.id,s.floors),households=specHouseholds(s);
    if(s.floors<2)
      return `A lift needs a floor above the ground to reach; this building has ${s.floors} floor, so there are 0 floors for it to serve. Set lifts to 0, or build ${t.floors.find(n=>n>=2)||2} floors.`;
    if(maxLift===0)
      return `${/^[aeiou]/i.test(t.label)?'An':'A'} ${t.label.toLowerCase()} takes no lift: ${t.id==='chalet'?`it is ${s.floors} floors of holiday house, and the stair is the way up`:`its ${households} homes each have their own door and stair, so one shared lift would serve neither home's rooms`}. Set lifts to 0.`;
    if(askedLifts>maxLift)
      return `${askedLifts} lifts for ${t.id==='office_building'?`${s.floors} office floors`:`${households} ${households===1?'household':'homes'}`} is more lift than building: at most ${maxLift} fit${maxLift===1?'s':''} ${/^[aeiou]/i.test(t.label)?'an':'a'} ${t.label.toLowerCase()} of ${s.floors} floors. Try ${maxLift}.`;
    if(t.id==='detached_villa'&&s.liftCapacity>4)
      return `An ${s.liftCapacity}-person lift in a one-household villa is a building lift in a house; a home lift carries 4. Choose 4 persons, or no lift.`;
    const model=elevatorModel(s.elevatorModel),year=s.catalogueYear;
    if(year!=null&&model.from&&year<model.from)
      return `The ${model.label.toLowerCase()} is a ${model.from} catalogue model; in ${year} the choice is the basic or the standard lift.`;
    const fin=ELEVATOR_FINISHES.find(f=>f.id===s.elevatorFinish);
    if(year!=null&&fin?.from&&year<fin.from)
      return `A ${fin.label.toLowerCase()} is a ${fin.from} catalogue option; in ${year} the car is plain or wood-panelled.`;
    const room=LIFT_ROOMS.find(x=>x.id===s.liftRoomAsked);
    if(year!=null&&room?.from&&year<room.from)
      return `A lift with no machine room is a ${room.from} catalogue option; in ${year} the machinery sits in a room on the roof.`;
  }
  if(geo.askedFootprintM2>geo.buildableM2){
    const fits=t.coverages.filter(c=>c<=geo.buildablePct);
    const alt=fits.length?`Try covering ${fits[fits.length-1]}% (${Math.round(plotM2*fits[fits.length-1]/100)} m²).`:`No ${t.label.toLowerCase()} fits this plot; the smallest covers ${t.coverages[0]}% (${Math.round(plotM2*t.coverages[0]/100)} m²).`;
    const sb=t.setbacks,gapWords=`leave ${sb.front} m at the front, ${sb.rear} m at the back${sb.side?` and ${sb.side} m at each side`:' and no gap at the sides'}`;
    return `You asked to cover ${s.coverage}% of this ${plotM2} m² plot (${geo.askedFootprintM2} m²). You must ${gapWords}, so the most you can cover here is ${geo.buildableM2} m² (${geo.buildablePct}%). ${alt}`;
  }
  return null;
}
export function specQuote(spec,plotM2,rates){
  const year=Number(spec?.catalogueYear||rates?.year)||null;
  const s=normaliseSpec(spec,{year,district:rates?.district||rates?.city,plotM2,dimensions:rates?.dimensions}),t=specType(s.typeId);
  const finish=FINISHING_TIERS.find(f=>f.id===s.finishId),con=CONTRACTORS.find(c=>c.id===s.contractorId);
  const perM2Base=Number(rates?.perM2)>0?Number(rates.perM2):0,convert=typeof rates?.convert==='function'?rates.convert:(n=>n);
  const geo=gardenGeometry(s,plotM2,rates?.dimensions);
  const refusal=specRefusal(s,plotM2,rates?.dimensions);
  if(refusal)return{spec:s,type:t,refused:true,refusal,plotM2,footprintM2:geo.footprintM2,askedFootprintM2:geo.askedFootprintM2,
    builtArea:null,gardenM2:geo.gardenM2,usableGardenM2:geo.usableGardenM2,geometry:geo,farCap:farCap(t.id),
    total:null,upfront:null,monthly:null,months:null,serviceMonthly:null,serviceMonthlyNative:null,totalLine:null,canLive:false};
  const footprintM2=geo.footprintM2,builtArea=footprintM2*s.floors,gardenM2=geo.gardenM2;
  const far=plotM2?builtArea/plotM2:0;
  const finishMult=SPEC_FINISH_MULT[s.finishId]||1;
  const win=WINDOWS.find(w=>w.id===s.windows),fac=FACADES.find(f=>f.id===s.facade),
        park=PARKING.find(p=>p.id===s.parking),gard=GARDEN_LEVELS.find(g=>g.id===s.garden),
        pool=POOL_SIZES.find(p=>p.id===s.poolSize);
  const units=t.flatsPerFloor?specHouseholds(s):s.units;
  const spaces=parkingSpaces(s,builtArea,units);
  const style=DESIGN_STYLES.find(x=>x.id===s.styleId)||DESIGN_STYLES[2];
  const struct=STRUCTURES.find(x=>x.id===s.structure),ceil=CEILINGS.find(x=>x.id===s.ceiling);
  let mult=t.typeMult*finishMult*steppedRatio(win,year)*steppedRatio(fac,year)*style.mult*(struct?.mult||1)*(ceil?.mult||1);
  if(s.armouredDoor)mult*=1.005; if(s.pitchedRoof)mult*=1.02;
  const structureNative=perM2Base*builtArea*mult;
  const water=rates?.waterTable??waterTableDistrict(rates?.district||rates?.city);
  let ratio=park.perSpace?park.perSpace*spaces:(park.ratio||0);
  if(park.id.startsWith('basement')&&water)ratio*=1.3;
  ratio+=gard.ratio;
  const fire=FIRE_SAFETY.find(o=>o.id===s.fireSafety); ratio+=fire?.ratio||0;
  if(s.stepFreeEntrance)ratio+=0.003; /* ramp and wide door, modelled */
  if(s.penthouse)ratio+=0.02; /* top-floor terrace, better finish, modelled */
  const bound=BOUNDARIES.find(x=>x.id===s.boundary),bHeight=BOUNDARY_HEIGHTS.find(h=>h.id===s.boundaryHeight),gate=GATE_TYPES.find(x=>x.id===s.gateType);
  ratio+=(bound?.ratio||0)*(bHeight?.mult||1)+(gate?.ratio||0)+(s.gateMotor?GATE_MOTOR.ratio:0)+(s.gatePedestrian?0.001:0);
  if(s.shops)ratio+=0.004*s.shops; /* empty shop shell: shutter, glass front, water and power points. The tenant fits out their own business. */
  for(const list of [STAIRS,STAIR_FINISH,KITCHENS,HOBS,PIPES,ROOF_WP]){const o=list.find(x=>x.id===s[list===STAIRS?'stair':list===STAIR_FINISH?'stairFinish':list===KITCHENS?'kitchen':list===HOBS?'hob':list===PIPES?'pipes':'roofWp']);ratio+=o?.ratio||0;}
  if(s.liftCount)ratio+=(LIFT_ROOMS.find(x=>x.id===s.liftRoom)?.ratio||0);
  const terrace=TERRACES.find(x=>x.id===s.terrace),balcony=BALCONIES.find(x=>x.id===s.balcony),
        roofRoom=ROOF_ROOMS.find(x=>x.id===s.roofRoom),wardrobe=WARDROBES.find(x=>x.id===s.wardrobes);
  ratio+=(terrace?.ratio||0)+(balcony?.ratio||0)+(roofRoom?.ratio||0)+(wardrobe?.ratio||0);
  if(t.bedrooms.length&&s.bathrooms>1)ratio+=0.008*(s.bathrooms-1);
  if(t.bedrooms.length)ratio+=0.004*Math.max(0,s.bedrooms-1);
  if(!t.bedrooms.length)ratio+=0.004*(s.toiletsPerFloor||1);
  const lobbySize=LOBBY_SIZES.find(x=>x.id===s.lobbySize),lobbyFinish=LOBBY_FINISHES.find(x=>x.id===s.lobbyFinish);
  if(s.lobby)ratio+=(lobbySize?.ratio||0)+(lobbyFinish?.ratio||0);
  if(s.letterboxes)ratio+=0.002;
  let designBurglary=1,privacy=(bound?.privacy||0)+(bHeight?.privacy||0);
  for(const [field,list] of Object.entries(DESIGN_CHOICES)){const o=list.find(x=>x.id===s.design[field]);ratio+=o?.ratio||0;if(o?.burglary)designBurglary*=o.burglary;privacy+=o?.privacy||0;}
  const doorRow=DOORS.find(x=>x.id===s.door)||DOORS[0];
  const doorCount=t.bedrooms.length?units*(Math.max(1,s.bedrooms)+2):s.floors*4;
  /* Wood doors are in the finish price; steel and fire-rated doors add
     their share of the finish cost per door above that baseline. */
  const doorExtraNative=structureNative*Math.max(0,doorRow.finishSharePerDoor-DOORS[0].finishSharePerDoor)*doorCount;
  let extrasNative=structureNative*ratio+doorExtraNative;
  const elevator=elevatorQuote(s,perM2Base);extrasNative+=elevator.totalNative;
  if(pool.m2)extrasNative+=perM2Base*pool.m2;
    let upkeepRatio=(gard.upkeep||0)+(bound?.upkeep||0)+(terrace?.upkeep||0)+(s.gateMotor?GATE_MOTOR.upkeep:0),amenityValue=(style.value||1)*(ceil?.value||1),burglaryMult=(s.armouredDoor?0.7:1)*(doorRow.id==='steel_security'?0.85:1)*(bound?.burglary||1)*(gate?.burglary||1)*(s.gateMotor?GATE_MOTOR.burglary:1)*designBurglary;
  for(const o of SERVICE_OPTIONS)if(s.services[o.field]===o.value)extrasNative+=structureNative*steppedRatio(o,year);
  for(const id of s.amenities){const o=AMENITY_OPTIONS.find(a=>a.id===id);
    extrasNative+=structureNative*(o.ratio||0)+perM2Base*(o.m2||0);
    upkeepRatio+=o.upkeep||0;amenityValue*=o.value||1;if(o.burglary)burglaryMult*=o.burglary;}
  const totalNative=(structureNative+extrasNative)*con.cost;
  const total=Math.round(convert(totalNative)),upfront=Math.round(total*MOBILISATION);
  let months=6+s.floors+builtArea/500+(park.months||0)+(pool.months||0)+(s.liftCount?1:0);
  months=Math.max(6,Math.round(months*con.time));
  let rentMult=(finish.rentMult||0),valueMult=amenityValue;
  /* The lift premium is earned by adequacy, not by presence: one lift for 72 flats is a
     queue, four is a service. And a tall building with no lift at all lets for less -
     the walk up is in the rent and the value, modelled. */
  const liftsNeeded=elevatorsNeeded(s);
  let elevatorRentFactor=1;
  if(s.liftCount){const ef=ELEVATOR_FINISHES.find(f=>f.id===s.elevatorFinish);
    const base=s.floors>=5?1.08:s.floors>=3?1.04:1.01;
    elevatorRentFactor=(1+(base-1)*Math.min(1,s.liftCount/liftsNeeded))*(ef?.rent||1)*(s.elevatorModel==='premium'?1.01:1);}
  else if(s.floors>=5)elevatorRentFactor=s.floors>=7?0.90:0.96;
  rentMult*=elevatorRentFactor;valueMult*=elevatorRentFactor;
  if(s.doorman){rentMult*=1.03;valueMult*=1.03;}
  if(t.bedrooms.length){const bf=1+0.04*(s.bedrooms-2);rentMult*=bf;valueMult*=1+0.025*(s.bedrooms-2);}
  if(s.lobby){rentMult*=(lobbySize?.rent||1)*(lobbyFinish?.rent||1);valueMult*=(lobbySize?.rent||1)*(lobbyFinish?.rent||1);}
  if(s.letterboxes){rentMult*=1.005;valueMult*=1.005;}
  if(s.services.intercom==='audio'){rentMult*=1.008;valueMult*=1.008;}
  if(s.services.intercom==='video'){rentMult*=1.02;valueMult*=1.02;}
  if(s.pool){rentMult*=1.04;valueMult*=1.04;}
  if(fire?.rent){rentMult*=fire.rent;valueMult*=fire.rent;}
  if(s.stepFreeEntrance){rentMult*=1.005;valueMult*=1.005;}
  if(fac.rent){rentMult*=fac.rent;valueMult*=fac.rent;}
  if(gard.shade)valueMult*=1.01;
  for(const o of SERVICE_OPTIONS)if(s.services[o.field]===o.value&&o.rent){rentMult*=o.rent;valueMult*=o.rent;}
  for(const o of [terrace,balcony,roofRoom,wardrobe])if(o?.rent){rentMult*=o.rent;valueMult*=o.rent;}
  if(t.bedrooms.length&&s.bathrooms>1){rentMult*=1+0.02*(s.bathrooms-1);valueMult*=1+0.01*(s.bathrooms-1);}
  if(bound?.value)valueMult*=bound.value; if(gate?.value)valueMult*=gate.value;
  if(s.gateMotor){rentMult*=GATE_MOTOR.convenience;valueMult*=GATE_MOTOR.convenience;}
  for(const [field,list] of Object.entries(DESIGN_CHOICES)){const o=list.find(x=>x.id===s.design[field]);if(o?.value)valueMult*=o.value;}
  const standing=districtStanding(rates?.district||rates?.city,year);
  const flatStandingFactor=Math.pow(standing.index,0.5);
  const noisePenalty=standing.index>1.3?1-(standing.index-1.3)*0.2:1;
  rentMult*=flatStandingFactor*noisePenalty; valueMult*=flatStandingFactor;
  const shopAreaM2=(s.shops||0)*s.shopFrontage*s.shopDepth;
  const shopRentEstimateNative=s.shops?Math.round(perM2Base*0.006*shopAreaM2*1.1*Math.pow(standing.index,1.4)):0;
  const shopRentMonthlyNative=spec?.shopTenure==='sell'?0:shopRentEstimateNative; /* estimate only: the real rent is set when a tenant takes the shell */
  const shopSaleProceedsNative=shopRentEstimateNative*120;
  const shopFloorPenalty=s.shops&&t.flatsPerFloor?0.10/Math.max(1,s.floors-1):0;
  if(shopFloorPenalty){rentMult*=1-shopFloorPenalty;valueMult*=1-shopFloorPenalty/2;}
  const canLive=t.livable!==false&&!!finish.canLive;
  const staffWageNative=buildingStaffWageNative(rates?.country||'egy',year);
  const guardWageNative=s.amenities.includes('guard_gate')?staffWageNative:0;
  const doormanWageNative=s.doorman?staffWageNative:0;
  const serviceBuildingMonthlyNative=Math.round(structureNative*upkeepRatio/12+(s.shops&&spec?.shopTenure!=='sell'?perM2Base*0.35*s.shops:0)
     +guardWageNative+doormanWageNative+elevator.monthlyMaintenanceNative+(t.resortCharge?perM2Base*builtArea*0.01/12:0));
  const households=Math.max(1,units);
  const serviceMonthlyNative=Math.round(serviceBuildingMonthlyNative/households);
  const unitWords=t.id==='office_building'?`${s.floors} offices, one on each floor`:t.flatsPerFloor?`${units} flats`:units===1?'one home':`${units} homes`;
  /* Money in the summary line reads as money: unit and period, the
     same formatter the screen uses. convert() already carries the
     figure into the player's currency, so the code is the player's
     country (rates.moneyCountry), falling back to the plot's. */
  const moneyCountry=rates?.moneyCountry||rates?.country||'egy';
  const serviceFigure=Math.round(convert(t.id==='office_building'?serviceBuildingMonthlyNative:serviceMonthlyNative));
  const serviceWords=serviceFigure<20?''
    :t.id==='office_building'?`building service cost ${formatMoney(serviceFigure,moneyCountry)} a month for the whole building`
    :t.flatsPerFloor?`building service cost ${formatMoney(serviceFigure,moneyCountry)} a month for each flat`
    :units===1?`building service cost ${formatMoney(serviceFigure,moneyCountry)} a month for the home`
    :`building service cost ${formatMoney(serviceFigure,moneyCountry)} a month for each home`;
  return{spec:s,type:t,finish,contractor:con,plotM2,footprintM2,builtArea,gardenM2,units,far:+far.toFixed(2),farCap:farCap(t.id),
    geometry:geo,usableGardenM2:geo.usableGardenM2,parkingSpaces:spaces,waterTable:!!water&&park.id.startsWith('basement'),
    basementLeakChance:water&&park.id.startsWith('basement')?0.03:0,
    refusal:null,rooms:t.rooms,
    ratePerM2:Math.round(convert(builtArea?totalNative/builtArea:0)),ratePerM2Native:Math.round(builtArea?totalNative/builtArea:0),
    finishMult,total,upfront,months,monthly:Math.ceil((total-upfront)/months),canLive,rentMult,valueMult,quality:con.quality,
    burglaryMult,privacy,districtStanding:standing,standingLabel:standing.label,flatStandingFactor,noisePenalty,
    shopAreaM2,shopRentMonthly:Math.round(convert(shopRentMonthlyNative)),shopRentMonthlyNative,
    shopSaleProceeds:Math.round(convert(shopSaleProceedsNative)),shopSaleProceedsNative,
    shopFloorPenalty,maxShops:maxShopsFit(s,plotM2,rates?.dimensions),
    fineRisk:roofRoom?.fineRisk||0,leakRisk:PIPES.find(x=>x.id===s.pipes)?.leakRisk||0,
    outdoorM2:(s.terrace!=='none'?Math.round(footprintM2*0.25):0)+(s.roofRoom!=='none'?25:0),
    liftBreakdown:elevator.breakdownYearly,elevator,elevatorRentFactor,elevatorsNeeded:liftsNeeded,maxElevators:maxElevatorsFor(t.id,s.floors),elevatorMonthlyNative:elevator.monthlyMaintenanceNative,elevatorTotal:Math.round(convert(elevator.totalNative)),elevatorShareOfConstruction:structureNative?+(elevator.totalNative/structureNative).toFixed(4):0,door:doorRow.id,doorCount,doorExtraNative:Math.round(doorExtraNative),liftsRequired:liftsRequiredFor(t.id,s.floors,s.flatsPerFloor),elevatorMonthly:Math.round(convert(elevator.monthlyMaintenanceNative)),
    serviceMonthly:Math.round(convert(serviceMonthlyNative)),serviceMonthlyNative,servicePerHouseholdNative:serviceMonthlyNative,
    serviceBuildingMonthlyNative,serviceBuildingMonthly:Math.round(convert(serviceBuildingMonthlyNative)),households,
    guardWageNative,doormanWageNative,staffWageNative,flatAreaM2:t.flatsPerFloor?Math.round(footprintM2/Math.max(1,s.flatsPerFloor)):null,
    resortAnnualChargeNative:t.resortCharge?Math.round(perM2Base*builtArea*0.01):0,
    totalLine:`${builtArea} m² of building, ${unitWords}, on ${plotM2} m² of land, with ${gardenM2} m² of garden (${geo.usableGardenM2} m² of it you can use), parking for ${spaces} ${spaces===1?'car':'cars'}${serviceWords?', '+serviceWords:''}${s.shops?`, ${s.shops} empty shop ${s.shops===1?'room':'rooms'} on the ground floor (rent each one out or sell it later; the tenant chooses the business, about ${aboutMoney(convert(shopRentMonthlyNative),moneyCountry)} a month rent in total, estimate)`:''}, in a ${standing.label} area, taking ${months} months to build`};
}
/* Job B, modelled: plot history, old-law tenant, building permit, municipal fine.
   One fine mechanism serves building without a permit and an unpermitted roof room. */
export const TENANT_ROUTES={buy_out:'Pay the tenant to leave',offer_flat:'Offer a flat in the new building',court:'Court to force the tenant out',wait:'Leave the tenant in place'};
export const PERMIT_MODEL={minMonths:3,maxMonths:9,feeRatio:0.01,facilitationRatio:0.02,facilitationMonthsCut:2};
export const FINE_MODEL={unpermittedBuildRisk:0.10,fineRatio:0.05};
/* Batch13 slice B: a permit on a normal bought empty plot, by country
   and era. Modelled: offices differ by country, and the same office is
   quicker and cheaper before 1980 and slower and dearer from 2010.
   Small works need no permit: one floor and 60 m2 or less built (a
   small chalet, a garden room), the size a council does not chase. */
export const PERMIT_BY_COUNTRY={
  egy:{monthsAdd:2,feeRatio:0.012},sau:{monthsAdd:1,feeRatio:0.008},uae:{monthsAdd:1,feeRatio:0.008},
  gbr:{monthsAdd:3,feeRatio:0.015},usa:{monthsAdd:3,feeRatio:0.015},can:{monthsAdd:3,feeRatio:0.014},
  aus:{monthsAdd:3,feeRatio:0.014},deu:{monthsAdd:4,feeRatio:0.018},che:{monthsAdd:4,feeRatio:0.018},
  nld:{monthsAdd:4,feeRatio:0.016},swe:{monthsAdd:4,feeRatio:0.016},fra:{monthsAdd:4,feeRatio:0.016},
  jpn:{monthsAdd:2,feeRatio:0.012},sgp:{monthsAdd:2,feeRatio:0.012},bra:{monthsAdd:3,feeRatio:0.014},
  ind:{monthsAdd:3,feeRatio:0.012},tur:{monthsAdd:3,feeRatio:0.014},ita:{monthsAdd:4,feeRatio:0.016}};
export const PERMIT_EXEMPT_MAX_M2=60;
export function permitQuoteFor(spec,total,ctx={}){
  const floors=spec?.floors||2, builtArea=Number(ctx.builtArea)||0;
  const exempt=floors<=1&&builtArea>0&&builtArea<=PERMIT_EXEMPT_MAX_M2;
  const row=PERMIT_BY_COUNTRY[ctx.country]||{monthsAdd:2,feeRatio:PERMIT_MODEL.feeRatio};
  const year=Number(ctx.year)||null;
  const eraMonths=year!=null&&year<1980?-1:year!=null&&year>=2010?1:0;
  const eraFee=year!=null&&year<1980?0.7:year!=null&&year>=2010?1.25:1;
  const months=Math.min(18,Math.max(1,2+floors+row.monthsAdd+eraMonths));
  const fee=exempt?0:Math.round((total||0)*row.feeRatio*eraFee);
  return{exempt,exemptLine:exempt?`No permit needed: ${builtArea} m² on one floor is small work (60 m² or less).`:null,
    months,fee,country:ctx.country||null,year,
    facilitationFee:exempt?0:Math.round((total||0)*PERMIT_MODEL.facilitationRatio),
    facilitationMonths:Math.max(1,months-PERMIT_MODEL.facilitationMonthsCut),modelled:true};
}
export function demolitionQuoteFor(oldBuilding,perM2){const area=(oldBuilding?.areaM2||0)*(oldBuilding?.floors||1);const cost=Math.round(perM2*area*0.08),salvage=Math.round(perM2*area*0.03);return{areaM2:area,cost,salvage,net:cost-salvage,months:area>600?3:area>300?2:1};}
export const LOCK_PROGRESS_PCT=25;
export function lockedFields(p){return Number(p)>LOCK_PROGRESS_PCT?['floors','coverage']:[];}
export function repriceInProgress(oldQuote,newSpecInput,plotM2,rates,progressPct,paidSoFar){
  let spec=normaliseSpec({...newSpecInput,fresh:false,catalogueYear:oldQuote.spec.catalogueYear||newSpecInput.catalogueYear},{year:rates?.year,district:rates?.district});
  for(const f of lockedFields(progressPct))spec[f]=oldQuote.spec[f];
  const q=specQuote(spec,plotM2,rates),share=1-Math.min(100,Math.max(0,progressPct))/100;
  const monthsLeft=Math.max(1,Math.round(q.months*share)),remaining=Math.max(0,q.total-paidSoFar);
  return{quote:q,locked:lockedFields(progressPct),monthsLeft,remaining,monthly:Math.ceil(remaining/monthsLeft)};
}
