/* Custom build priced off eraBuildCostPerM2; every option is a dimensionless ratio on that rate.
   Slice one: type, zoning, coverage consequence (FAR cap, setbacks, garden strips), rooms, lift,
   parking/underground, services, amenities, year availability. Slice-two fit-out fields sit on the
   spec empty. A spec under way (no fresh flag) keeps legacy values; only new quotes validate. */
import { FINISHING_TIERS } from '../data/megaRealEstate.js';

const range=(a,b,s=1)=>{const o=[];for(let n=a;n<=b;n+=s)o.push(n);return o;};
export const ZONING_LABELS={residential:'homes',single_family:'homes',rural:'homes',residential_villas:'villa land',villa:'villa land',apartment_block:'apartment blocks',commercial:'shops and offices',mixed_use:'mixed use',resort_chalet:'resort land'};
const HOMES=['residential','single_family','rural'],VILLA=['residential_villas','villa'],APT=['apartment_block'],SHOP=['commercial'],MIX=['mixed_use'];
/* FAR caps modelled, Building Law 106 of 1976 / 1996 regulations as hook; per type+year in one place. */
export const FAR_CAPS={detached_villa:1.4,twin_house:1.5,townhouse_row:1.8,apartment_building:2.4,residential_tower:5.0,office_building:5.0,mixed_use_building:4.0,chalet:0.6};
export const farCap=(typeId,year)=>FAR_CAPS[specType(typeId).id];
const SB=(front,side,rear)=>({front,side,rear});
export const SPEC_TYPES=[
 {id:'detached_villa',label:'Standalone villa',shape:'villa',typeMult:1.0,rentable:true,canSell:true,zoning:[...HOMES,...VILLA],floors:range(1,3),coverages:range(25,45,5),units:[1],unitLabel:'one household',bedrooms:range(3,6),bathrooms:range(2,4),lift:'optional3',garden:true,pool:true,roof:true,setbacks:SB(4,2,3),rooms:['guest salon','family living','dining','kitchen','maid room + bath','storage under stair','roof room'],amenities:['guard_gate']},
 {id:'twin_house',label:'Twin house',shape:'villa',typeMult:1.0,rentable:true,canSell:true,zoning:[...HOMES,...VILLA],floors:range(2,3),coverages:range(35,50,5),units:[2],unitLabel:'two halves, shared party wall, half the garden each',bedrooms:range(3,5),bathrooms:range(2,3),lift:'none',garden:true,pool:true,roof:true,setbacks:SB(4,2,3),rooms:['salon','family living','dining','kitchen','maid room + bath','storage under stair'],amenities:['guard_gate']},
 {id:'townhouse_row',label:'Townhouse row',shape:'villa',typeMult:1.05,rentable:true,canSell:true,zoning:[...HOMES,...VILLA],floors:range(2,3),coverages:range(45,60,5),units:range(3,6),unitLabel:'attached units, own door and garden strip each',bedrooms:range(2,4),bathrooms:range(2,3),lift:'none',garden:true,pool:false,roof:true,setbacks:SB(4,2,3),rooms:['salon','family living','kitchen','maid room + bath','storage under stair'],amenities:['guard_gate']},
 {id:'apartment_building',label:'Apartment building',shape:'apartment',typeMult:950/780,rentable:true,canSell:true,zoning:[...HOMES,...APT,...MIX],floors:range(3,6),coverages:range(40,60,5),flatsPerFloor:range(2,4),unitLabel:'flats a floor round one stair',bedrooms:range(1,4),bathrooms:range(1,3),lift:'apartment',garden:true,pool:true,setbacks:SB(4,3,4),rooms:['living','kitchen','balcony','entrance hall','letterboxes','terrazzo stair'],amenities:['guard_gate']},
 {id:'residential_tower',label:'Residential tower',shape:'apartment',typeMult:1.45,rentable:true,canSell:true,zoning:[...HOMES,...APT,...MIX],floors:range(7,18),coverages:range(25,40,5),flatsPerFloor:range(2,4),unitLabel:'flats a floor',bedrooms:range(1,4),bathrooms:range(1,3),lift:'tower',lobby:true,doorman:true,threePhase:true,garden:true,pool:true,setbacks:SB(5,3,4),rooms:['living','kitchen','balcony','second balcony','storage','marble lobby','doorman desk','guard room'],amenities:['shared_pool','gym','roof_garden','playground','guard_gate','generator','community_room','laundry']},
 {id:'office_building',label:'Office building',shape:'apartment',typeMult:950/780,rentable:true,canSell:true,zoning:[...SHOP,...MIX],floors:range(3,12),coverages:range(40,60,5),units:[1],unitLabel:'floor plates, toilets on every floor',bedrooms:[],bathrooms:[],lift:'office',livable:false,garden:false,pool:false,curtain:true,setbacks:SB(4,3,3),rooms:['reception','open plan / cellular offices','meeting room','pantry','computer room','toilets per floor','directory board'],amenities:[]},
 {id:'mixed_use_building',label:'Mixed-use building',shape:'apartment',typeMult:1.25,rentable:true,canSell:true,zoning:[...MIX,...SHOP,...APT],floors:range(3,8),coverages:range(50,60,5),flatsPerFloor:range(2,4),unitLabel:'shops on the ground floor, flats above on their own entrance',bedrooms:range(1,3),bathrooms:range(1,2),lift:'mixed',garden:false,pool:false,setbacks:SB(4,3,3),rooms:['shop frontage','rolling shutter','display window','store','living','kitchen','balcony'],amenities:['guard_gate','generator','gym','playground']},
 {id:'chalet',label:'Chalet',shape:'villa',typeMult:650/780,rentable:true,canSell:true,zoning:['resort_chalet'],floors:range(1,2),coverages:range(20,30,5),units:[1],unitLabel:'one household',bedrooms:range(1,3),bathrooms:range(1,2),lift:'none',garden:true,pool:true,roof:true,resortCharge:true,setbacks:SB(4,3,3),rooms:['terrace','kitchenette','bathroom'],amenities:[]},
];
export const SPEC_TYPE_ALIASES={commercial_building:'office_building',villa:'detached_villa',building:'apartment_building'};
export const specType=id=>SPEC_TYPES.find(t=>t.id===(SPEC_TYPE_ALIASES[id]||id))||SPEC_TYPES[0];
export function typesForZoning(zoning){return SPEC_TYPES.filter(t=>!zoning||t.zoning.includes(zoning));}
export function zoningRefusal(typeId,zoning){
  const t=specType(typeId); if(!zoning||t.zoning.includes(zoning))return null;
  const need=t.id==='chalet'?'resort land':t.zoning.map(z=>ZONING_LABELS[z]).filter((v,i,a)=>a.indexOf(v)===i).join(' or ');
  return `A ${t.label.toLowerCase()} needs ${need}. This plot is zoned for ${ZONING_LABELS[zoning]||zoning}.`;
}
export const SPEC_FINISH_IDS=['core_shell','semi_finished','standard','super_lux','ultra_super_lux'];
export const SPEC_FINISH_LABELS={core_shell:'Core and shell',semi_finished:'Semi-finished',standard:'Full finish',super_lux:'Super lux',ultra_super_lux:'Ultra super lux'};
export const SPEC_FINISH_MULT={core_shell:0.46,semi_finished:0.67,standard:1.0,super_lux:1.17,ultra_super_lux:1.37};
export const COVERAGES=[40,50,60];
export const CONTRACTORS=[
 {id:'budget',label:'Budget contractor',cost:0.88,time:1.2,quality:0.94},
 {id:'standard',label:'Standard contractor',cost:1.0,time:1.0,quality:1.0},
 {id:'premium',label:'Premium contractor',cost:1.12,time:0.8,quality:1.06}];
export const MOBILISATION=0.35;
export const LIFT_CAPACITIES=[4,6,8,10,13],LIFT_SPEEDS=[0.63,1.0,1.6];
export const LIFT_MAKES=[
 {id:'local',label:'Local assembler',mult:0.75,breakdown:1.8,from:1960},{id:'otis',label:'Otis',mult:1.2,breakdown:0.7,from:1955},
 {id:'schindler',label:'Schindler',mult:1.2,breakdown:0.7,from:1995},{id:'kone',label:'KONE',mult:1.05,breakdown:0.9,from:1960},
 {id:'mitsubishi',label:'Mitsubishi Electric',mult:1.05,breakdown:0.9,from:1960},{id:'hitachi',label:'Hitachi',mult:1.0,breakdown:1.0,from:1960},
 {id:'thyssen',label:'Thyssen',mult:1.0,breakdown:1.0,from:1960}];
/* Year catalogue, Egypt. steps: [year, ratio] at most two steps; ratio is of structure cost unless m2. */
const O=(id,label,from,to,ratio,extra={})=>({id,label,from,to,ratio,...extra});
export const SERVICE_OPTIONS=[
 O('ac_none','No air conditioning',1960,null,0,{field:'ac',value:'none'}),
 O('ac_window','Window air conditioning',1970,null,0.012,{field:'ac',value:'window'}),
 O('ac_split','Split air conditioning',2000,null,0.03,{field:'ac',value:'split',steps:[[2005,0.022],[2015,0.016]]}),
 O('intercom_none','No intercom',1960,null,0,{field:'intercom',value:'none'}),
 O('intercom_audio','Audio intercom',1980,null,0.004,{field:'intercom',value:'audio'}),
 O('intercom_video','Video entry phone',2000,null,0.012,{field:'intercom',value:'video',steps:[[2010,0.006]]}),
 O('gas_cylinder','Gas cylinders',1960,null,0,{field:'gas',value:'cylinder'}),
 O('gas_mains','Natural gas mains',1982,null,0.006,{field:'gas',value:'mains',needsGas:true}),
 O('satellite','Satellite dish',1991,null,0.002,{field:'satellite',value:true}),
 O('insulation','Roof insulation',1998,null,0.01,{field:'insulation',value:true,steps:[[2010,0.006]],rent:1.01}),
 O('chute','Refuse chute',1970,2015,0.008,{field:'chute',value:true}),
 O('glazing_clear','Clear glazing',1960,null,0,{field:'glazing',value:'clear'}),
 O('glazing_tinted','Tinted / reflective glazing',1960,null,0.02,{field:'glazing',value:'tinted'}),
 O('glazing_double','Double glazing',2005,null,0.035,{field:'glazing',value:'double',steps:[[2015,0.02]],rent:1.015}),
 O('solar','Solar water heater',1980,null,0.02,{field:'solar',value:true,steps:[[2010,0.012]]}),
 O('led','LED lighting',2012,null,0.015,{field:'led',value:true,steps:[[2018,0.005]]}),
 O('fibre_phone','Telephone line',1960,null,0,{field:'fibre',value:'phone'}),
 O('fibre_adsl','ADSL',2002,null,0.002,{field:'fibre',value:'adsl'}),
 O('fibre_ftth','Fibre to the building',2009,null,0.006,{field:'fibre',value:'fibre',rent:1.01}),
 O('three_phase','Three phase',1960,null,0.008,{field:'threePhase',value:true}),
];
export const AMENITY_OPTIONS=[
 O('shared_pool','Shared pool',1990,null,0,{m2:40,upkeep:0.004,value:1.05}),
 O('gym','Gym',1997,null,0.01,{upkeep:0.002,value:1.02}),
 O('playground','Playground',1990,null,0.005,{upkeep:0.0005,value:1.01}),
 O('roof_garden','Roof garden',2000,null,0.01,{upkeep:0.001,value:1.02}),
 O('guard_gate','Guard and gate',1960,null,0.004,{upkeep:0.006,value:1.02,burglary:0.8}),
 O('generator','Shared generator',1990,null,0.02,{upkeep:0.003,value:1.02}),
 O('community_room','Community room',2000,null,0.01,{upkeep:0.0008,value:1.01}),
 O('laundry','Laundry',2000,null,0.005,{upkeep:0.0005}),
];
export const WINDOWS=[{id:'steel',label:'Steel casement',mult:0.94,from:1960,steps:[[1988,0.94]]},
 {id:'aluminium',label:'Aluminium sliding',mult:1.0,from:1975,steps:[[1985,1.04],[1995,1.0]]},
 {id:'wooden',label:'Wooden casement',mult:1.08,from:1960},{id:'upvc',label:'uPVC',mult:1.03,from:2005}];
export const FACADES=[{id:'plaster',label:'Plaster and paint',mult:1.0,from:1960},{id:'tile',label:'Ceramic tile bands',mult:1.03,from:1960},
 {id:'stone',label:'Egyptian limestone',mult:1.06,rent:1.02,from:1960},{id:'brick',label:'Exposed red brick',mult:1.02,from:1960},
 {id:'curtain',label:'Glass curtain wall',mult:1.15,rent:1.02,officeOnly:true,from:1980,steps:[[2000,1.08]]}];
export const GARDEN_LEVELS=[{id:'none',label:'No garden works',ratio:0},{id:'basic',label:'Lawn',ratio:0.003},
 {id:'planted',label:'Lawn and trees',ratio:0.01,shade:true},{id:'landscaped',label:'Full landscaping, drip irrigation',ratio:0.02,from:1990,shade:true,upkeep:0.001}];
export const PARKING=[{id:'none',label:'No parking',ratio:0},{id:'ground',label:'Ground level',perSpace:0.004},
 {id:'carport',label:'Carport canopy',perSpace:0.01},{id:'basement',label:'Basement, one level',ratio:0.25,months:3},
 {id:'basement2',label:'Basement, two levels',ratio:0.43,months:5}];
export const POOL_SIZES=[{id:'none',label:'No pool',m2:0},{id:'small',label:'Pool 6×3',m2:30,months:1},
 {id:'kidney',label:'Pool 8×4 kidney',m2:40,months:1},{id:'large',label:'Pool 12×6 with deck',m2:50,months:1}];
export const DESIGN_STYLES=[{id:'modern',label:'Plain modern box',mult:1.0},{id:'baladi',label:'Baladi red brick',mult:1.0},
 {id:'mediterranean',label:'Mediterranean coastal',mult:1.04,value:1.02},{id:'neo_islamic',label:'Neo-Islamic',mult:1.05,value:1.02},
 {id:'colonial',label:'Classic colonial',mult:1.06,value:1.03}];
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
  services:{ac:'none',intercom:'none',gas:'cylinder',glazing:'clear',fibre:'phone'},amenities:[],fitOut:{windows:null,facade:null,balconies:null,roof:null,gardenPlanting:null,lobbyFinish:null,style:null}};}
const snap=(set,v,def)=>set.includes(Number(v))?Number(v):set.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a,set[0]??def);
export function plotDimensions(plotM2,type,dimensions){
  if(dimensions?.width>0&&dimensions?.depth>0)return{width:dimensions.width,depth:dimensions.depth,derived:false};
  const ratio=['office_building','mixed_use_building'].includes(type.id)?1.5:1.2;
  const width=Math.sqrt(plotM2/ratio);return{width,depth:plotM2/width,derived:true};
}
export function gardenGeometry(spec,plotM2,dimensions){
  const s=spec,t=specType(s.typeId),d=plotDimensions(plotM2,t,dimensions),sb=t.setbacks;
  const bw=Math.max(0,d.width-2*sb.side),bd=Math.max(0,d.depth-sb.front-sb.rear);
  const buildableM2=Math.floor(bw*bd),footprintM2=Math.round(plotM2*s.coverage/100);
  const gardenM2=Math.max(0,plotM2-footprintM2);
  const frontM2=Math.round(d.width*sb.front),rearM2=Math.round(d.width*sb.rear);
  const sideM2=Math.max(0,gardenM2-frontM2-rearM2);
  const usableGardenM2=sb.rear>=4?Math.min(gardenM2,rearM2):0;
  return{...d,buildableWidth:+bw.toFixed(1),buildableDepth:+bd.toFixed(1),buildableM2,buildablePct:plotM2?Math.floor(buildableM2/plotM2*100):0,
    footprintM2,gardenM2,frontM2,sideM2,rearM2,usableGardenM2,setbacks:sb};
}
export function normaliseSpec(spec,ctx={}){
  const d=defaultSpec(),s={...d,...(spec||{})};
  s.typeId=specType(s.typeId).id; const t=specType(s.typeId),fresh=!!s.fresh;
  s.catalogueYear=Number(s.catalogueYear||ctx.year)||null;
  const year=s.catalogueYear;
  if(fresh){s.floors=snap(t.floors,s.floors,2);s.coverage=snap(t.coverages,s.coverage,40);}
  else{s.floors=Math.min(18,Math.max(1,Math.round(Number(s.floors)||2)));s.coverage=COVERAGES.includes(Number(s.coverage))||t.coverages.includes(Number(s.coverage))?Number(s.coverage):40;}
  if(t.bedrooms.length){s.bedrooms=fresh?snap(t.bedrooms,s.bedrooms,3):Math.min(6,Math.max(1,Math.round(Number(s.bedrooms)||3)));
    s.bathrooms=fresh?snap(t.bathrooms,s.bathrooms,2):Math.min(4,Math.max(1,Math.round(Number(s.bathrooms)||2)));}
  else{s.bedrooms=0;s.bathrooms=0;s.toiletsPerFloor=Math.min(4,Math.max(1,Math.round(Number(s.toiletsPerFloor)||2)));}
  s.units=t.flatsPerFloor?undefined:snap(t.units,s.units,t.units[0]);
  if(t.flatsPerFloor)s.flatsPerFloor=snap(t.flatsPerFloor,s.flatsPerFloor,2);
  s.shopFrontage=[3,5,8].includes(Number(s.shopFrontage))?Number(s.shopFrontage):5;
  s.shops=t.id==='mixed_use_building'?Math.min(4,Math.max(1,Math.round(Number(s.shops)||2))):0;
  const minLift=t.lift==='tower'?2:t.lift==='office'?1:t.lift==='mixed'?1:(t.lift==='apartment'&&s.floors>=5)?1:0;
  const maxLift=t.lift==='none'?0:t.lift==='tower'?4:2;
  s.liftCount=Math.min(maxLift,Math.max(minLift,Math.round(Number(s.liftCount??minLift)||0)));
  if(t.lift==='optional3'&&s.floors<3)s.liftCount=0;
  s.liftCapacity=snap(LIFT_CAPACITIES,s.liftCapacity??6,6);
  s.liftSpeed=snap(LIFT_SPEEDS,s.liftSpeed??1.0,1.0);
  const makes=optionsForYear(LIFT_MAKES,fresh?year:null);
  if(!makes.some(m=>m.id===s.liftMake))s.liftMake=makes.some(m=>m.id==='otis')?'otis':'local';
  s.lobby=!!t.lobby||(!!s.lobby&&t.lift!=='none'); s.doorman=!!t.doorman||(!!s.doorman&&s.lobby);
  if(s.parking==='surface')s.parking='ground';
  if(!PARKING.some(p=>p.id===s.parking))s.parking='none';
  if(s.parking==='basement2'&&!['residential_tower','office_building'].includes(t.id)&&fresh)s.parking='basement';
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
  s.fitOut={...d.fitOut,...(s.fitOut||{})};
  if(!SPEC_FINISH_IDS.includes(s.finishId))s.finishId=d.finishId;
  if(!CONTRACTORS.some(c=>c.id===s.contractorId))s.contractorId=d.contractorId;
  return s;
}
export function liftM2Equivalent(s){
  const cap=40+(s.liftCapacity-6)*(20/7),spd=0.85+0.15*s.liftSpeed;
  return cap*spd*(LIFT_MAKES.find(m=>m.id===s.liftMake)?.mult||1)*s.liftCount;
}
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
  const t=specType(s.typeId),far=s.floors*s.coverage/100,cap=farCap(t.id,s.catalogueYear);
  const geo=gardenGeometry(s,plotM2,dimensions);
  if(far>cap+1e-9){
    const altFloors=Math.floor(cap/(s.coverage/100)),altCov=Math.floor(cap/s.floors*100/5)*5;
    const alt=altFloors>=t.floors[0]?`${altFloors} floors or ${altCov}%.`:`${altCov}% coverage.`;
    return `This plot carries ${cap}; ${s.floors} floors at ${s.coverage}% is ${far.toFixed(1)}. ${alt}`;
  }
  if(geo.footprintM2>geo.buildableM2)
    return `Setbacks leave ${geo.buildableM2} m² (${geo.buildablePct}%); ${s.coverage}% is ${geo.footprintM2} m². ${geo.buildablePct}% coverage.`;
  return null;
}
export function specQuote(spec,plotM2,rates){
  const year=Number(spec?.catalogueYear||rates?.year)||null;
  const s=normaliseSpec(spec,{year,district:rates?.district||rates?.city}),t=specType(s.typeId);
  const finish=FINISHING_TIERS.find(f=>f.id===s.finishId),con=CONTRACTORS.find(c=>c.id===s.contractorId);
  const perM2Base=Number(rates?.perM2)>0?Number(rates.perM2):0,convert=typeof rates?.convert==='function'?rates.convert:(n=>n);
  const geo=gardenGeometry(s,plotM2,rates?.dimensions);
  const footprintM2=geo.footprintM2,builtArea=footprintM2*s.floors,gardenM2=geo.gardenM2;
  const far=plotM2?builtArea/plotM2:0;
  const finishMult=SPEC_FINISH_MULT[s.finishId]||1;
  const win=WINDOWS.find(w=>w.id===s.windows),fac=FACADES.find(f=>f.id===s.facade),
        park=PARKING.find(p=>p.id===s.parking),gard=GARDEN_LEVELS.find(g=>g.id===s.garden),
        pool=POOL_SIZES.find(p=>p.id===s.poolSize);
  const units=t.flatsPerFloor?s.flatsPerFloor*(t.id==='mixed_use_building'?Math.max(1,s.floors-1):s.floors):s.units;
  const spaces=parkingSpaces(s,builtArea,units);
  let mult=t.typeMult*finishMult*steppedRatio(win,year)*steppedRatio(fac,year);
  if(s.armouredDoor)mult*=1.005; if(s.pitchedRoof)mult*=1.02;
  const structureNative=perM2Base*builtArea*mult;
  const water=rates?.waterTable??waterTableDistrict(rates?.district||rates?.city);
  let ratio=park.perSpace?park.perSpace*spaces:(park.ratio||0);
  if(park.id.startsWith('basement')&&water)ratio*=1.3;
  ratio+=gard.ratio;
  let extrasNative=structureNative*ratio;
  extrasNative+=perM2Base*liftM2Equivalent(s);
  if(pool.m2)extrasNative+=perM2Base*pool.m2;
  if(s.lobby)extrasNative+=structureNative*0.02;
  let upkeepRatio=gard.upkeep||0,amenityValue=1,burglaryMult=s.armouredDoor?0.7:1;
  for(const o of SERVICE_OPTIONS)if(s.services[o.field]===o.value)extrasNative+=structureNative*steppedRatio(o,year);
  for(const id of s.amenities){const o=AMENITY_OPTIONS.find(a=>a.id===id);
    extrasNative+=structureNative*(o.ratio||0)+perM2Base*(o.m2||0);
    upkeepRatio+=o.upkeep||0;amenityValue*=o.value||1;if(o.burglary)burglaryMult*=o.burglary;}
  const totalNative=(structureNative+extrasNative)*con.cost;
  const total=Math.round(convert(totalNative)),upfront=Math.round(total*MOBILISATION);
  let months=6+s.floors+builtArea/500+(park.months||0)+(pool.months||0)+(s.liftCount?1:0);
  months=Math.max(6,Math.round(months*con.time));
  let rentMult=(finish.rentMult||0),valueMult=amenityValue;
  if(s.liftCount&&s.floors>=5){rentMult*=1.08;valueMult*=1.08;}
  if(s.doorman){rentMult*=1.03;valueMult*=1.03;}
  if(s.pool){rentMult*=1.04;valueMult*=1.04;}
  if(fac.rent){rentMult*=fac.rent;valueMult*=fac.rent;}
  if(gard.shade)valueMult*=1.01;
  for(const o of SERVICE_OPTIONS)if(s.services[o.field]===o.value&&o.rent){rentMult*=o.rent;valueMult*=o.rent;}
  const canLive=t.livable!==false&&!!finish.canLive;
  const serviceMonthlyNative=Math.round(structureNative*upkeepRatio/12+(s.doorman?perM2Base*0.35:0)
    +(t.resortCharge?perM2Base*builtArea*0.01/12:0));
  const unitWords=t.flatsPerFloor?`${units} flats`:units===1?'one household':`${units} units`;
  return{spec:s,type:t,finish,contractor:con,plotM2,footprintM2,builtArea,gardenM2,units,far:+far.toFixed(2),farCap:farCap(t.id,year),
    geometry:geo,usableGardenM2:geo.usableGardenM2,parkingSpaces:spaces,waterTable:!!water&&park.id.startsWith('basement'),
    basementLeakChance:water&&park.id.startsWith('basement')?0.03:0,
    refusal:specRefusal(s,plotM2,rates?.dimensions),rooms:t.rooms,
    ratePerM2:Math.round(convert(builtArea?totalNative/builtArea:0)),ratePerM2Native:Math.round(builtArea?totalNative/builtArea:0),
    finishMult,total,upfront,months,monthly:Math.ceil((total-upfront)/months),canLive,rentMult,valueMult,quality:con.quality,
    burglaryMult,liftBreakdown:(LIFT_MAKES.find(m=>m.id===s.liftMake)?.breakdown||1),
    serviceMonthly:Math.round(convert(serviceMonthlyNative)),serviceMonthlyNative,
    resortAnnualChargeNative:t.resortCharge?Math.round(perM2Base*builtArea*0.01):0,
    totalLine:`${builtArea} m² in ${unitWords} on ${plotM2} m² of land, ${gardenM2} m² garden (${geo.usableGardenM2} m² usable), ratio ${far.toFixed(1)}, ${spaces} parking, service ${Math.round(convert(serviceMonthlyNative))}/month, ${months} months`};
}
export const LOCK_PROGRESS_PCT=25;
export function lockedFields(p){return Number(p)>LOCK_PROGRESS_PCT?['floors','coverage']:[];}
export function repriceInProgress(oldQuote,newSpecInput,plotM2,rates,progressPct,paidSoFar){
  let spec=normaliseSpec({...newSpecInput,fresh:false,catalogueYear:oldQuote.spec.catalogueYear||newSpecInput.catalogueYear},{year:rates?.year,district:rates?.district});
  for(const f of lockedFields(progressPct))spec[f]=oldQuote.spec[f];
  const q=specQuote(spec,plotM2,rates),share=1-Math.min(100,Math.max(0,progressPct))/100;
  const monthsLeft=Math.max(1,Math.round(q.months*share)),remaining=Math.max(0,q.total-paidSoFar);
  return{quote:q,locked:lockedFields(progressPct),monthsLeft,remaining,monthly:Math.ceil(remaining/monthsLeft)};
}
