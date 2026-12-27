import{isCompanyBusiness}from '../core/businessRecord.js';
import{unitPriceFor}from '../data/unitPrices.js';
import{capacityBoundFor}from '../data/capacityBound.js';
import{shopItemPriceLocal}from '../data/shopPricing.js';
import{shopItemsPerMonth,itemsPerSqmPerDayFor}from '../data/shopVolume.js';
import{shopLabourRowFor,shopLabourHoursFor,HOURS_PER_FULL_TIME_YEAR}from '../data/shopLabour.js';
import{districtShopCeilingItems}from '../data/districtCap.js';
import{UNIT_FAMILIES,launchUnitFor,rentBusinessPremises,listCommercialPremises}from './businessPremises.js';
import{partTimeWageFactor}from './businessEngine.js';
import{wageFloorFor}from '../data/wageFloors.js';
import{customerQuote,priceElasticityFor}from'./companyCustomers.js';
import{complianceQuote}from'./companyCompliance.js';
import{competitionQuote}from'./companyCompetition.js';
import{specialtyProfile}from'./companySpecialtyProfiles.js';
import{consolidateSites}from'./companyGroup.js';
import{settleSites}from'./companyBranches.js';
import{activityValue}from'./companyActivities.js';
import{staffFTE}from './companyRota.js';
import{equipmentPlan,tickEquipment}from'./companyEquipment.js';
import{BASE_CREWS,BASE_LABELS}from'./companyConstruction.js';
import{staffingRequirement,playerHoldsRole}from'./businessSafety.js';
import{spacePlan}from'./companySpace.js';
import{receivablesDemandFactor}from'./companyReceivables.js';
import{computeCatalogCompanyMonth}from './companyCatalog.js';
import{operatingQuote,tickOperating,companyUnitPrice,companyUnitCost}from './companyOperatingContent.js';
import {getCountry,formatMoney} from '../data/countries.js';
import { employerBurdenMonthly } from '../data/employerBurden.js';
import { facilityStackFor, facilityPricePerHour, FACILITY_PAID_HOURS_PER_MONTH } from '../data/facilityCostStack.js';
import {eraSalary,convertCurrency,eraBuildCostPerM2} from '../data/economy.js';
import {walletMove,recordJournal} from '../core/schema.js';
import {benefitsCost} from './businessBenefits.js';
import {businessIsManaged} from './businessCapacity.js';
import {businessOverheads} from './businessOverheads.js';
/* Game profiles, not live prices or legal clearance. Unit/role/cycle definitions
   feed one lifecycle and one reconciled P&L. Existing saves opt in only by new launch. */
export const COMPANY_SECTORS={
food:{production:['barista','chef','waiter'],label:'Café & restaurant',unit:'orders',roles:['barista','chef','waiter','cashier'],core:null,setup:14,capacity:3300,fixed:.12,stock:true,choices:[['Coffee counter',.0012,.35,1.9],['Lunch kitchen',.003,.42],['Catering service',.025,.5,0.2]],premises:['Small unit','Neighbourhood café','Full restaurant','Production kitchen'],rent:[0.2,.4,1.5,6]},
retail:{production:['sales','cashier','packager'],label:'Retail',unit:'items',roles:['sales','cashier','packager','bookkeeper'],setup:30,capacity:260,fixed:.1,stock:true,choices:[['Everyday essentials',.003,.65,29],['Specialist gifts',.01,.5,4.6],['Electronics',.05,.62,2.2]],premises:['Small unit','Market stall','High-street shop','Retail warehouse'],rent:[0.12,.25,1.1,5]},
pharmacy:{production:['pharmacist','technician'],label:'Pharmacy',unit:'items',roles:['pharmacist','technician','cashier','bookkeeper'],core:'pharmacist',major:'pharmacy',setup:50,capacity:400,fixed:.25,stock:true,minPremises:1,choices:[['Community pharmacy',.004,.62,9.4],['Health supplies',.008,.55,3.1],['Selling to shops',.02,.75,7.9]],premises:['Small unit','Community pharmacy','Medical supply store','Distribution centre'],rent:[0.3,.6,1.8,7]},
construction:{production:['worker','architect','technician'],label:'Construction',unit:'projects',roles:['worker','architect','technician','bookkeeper'],setup:60,capacity:2,fixed:.15,cycle:3,choices:[['Room renovation',2,.45,10],['Home extension',6,.55,6.7],['Commercial fit-out',12,.6,6.2]],premises:BASE_LABELS,rent:[0.15,.3,1.5,7]},
manufacturing:{production:['worker','technician','packager'],label:'Manufacturing',unit:'units',roles:['worker','technician','packager','sales'],setup:65,capacity:300,fixed:.25,stock:true,minPremises:1,choices:[['Furniture workshop',.03,.4],['Textile production',.006,.5,6.2],['Consumer goods',.012,.6,5.1]],premises:['Small unit','Small workshop','Factory floor','Industrial complex'],rent:[0.35,.7,2.5,10]},
farming:{production:['worker','driver','technician'],label:'Farming',unit:'crates',roles:['worker','driver','technician','sales'],setup:40,capacity:600,fixed:.12,cycle:4,minPremises:1,choices:[['Market vegetables',.004,.3,13],['Fruit orchard',.006,.4,11],['Greenhouse crops',.01,.5,12]],premises:['Small unit','Rented small farm','Commercial farm','Farm estate'],rent:[0.17,.35,1.4,6]},
logistics:{production:['driver','dispatcher'],label:'Logistics',unit:'deliveries',roles:['driver','dispatcher','technician','sales'],core:'driver',setup:45,capacity:300,fixed:.18,choices:[['Local courier',.002,.25,5.1],['Regional freight',.025,.5],['Fridge transport',.04,.6]],premises:['Small unit','Local depot','Regional hub','National network'],rent:[0.15,.3,1.5,7]},
clinic:{production:['doctor','nurse'],label:'Clinics',unit:'appointments',roles:['doctor','nurse','receptionist','cleaner'],core:'doctor',major:'medicine',setup:65,capacity:580,fixed:.3,minPremises:1,choices:[['General practice',.0095,.12],['Tests and scans',.035,.32,0.3],['Specialist practice',.042,.2,0.22]],premises:['Small unit','Licensed clinic','Medical centre','Healthcare campus'],rent:[0.35,.7,2.5,10]},
hospitality:{production:['cleaner','receptionist'],label:'Guesthouse & small hotel',unit:'room-nights',roles:['cleaner','receptionist','security','chef'],core:null,setup:40,capacity:65,fixed:.2,choices:[['Budget guesthouse',.014,.12],['Small pretty guesthouse',.026,.12],['Small hotel with breakfast',.024,.14]],premises:['Small unit','Guesthouse (about 8 rooms)','Small hotel (about 24 rooms)','City hotel (about 100 rooms)'],rent:[0.25,.5,2,8]},
/* v709 - A CREW OF TWO BILLS 338 SERVICE-HOURS A MONTH, NOT 300. The base capacity of 300 was 99 billed hours a head for a
   crew of three, where a UK operative is paid for about 150 to 170 hours a month: the firm was paying full-time wages for
   two-thirds of a working month and 76 per cent of its revenue went out in wages against a real contract's 65 to 70. The
   capacity is now derived from the paid week rather than guessed: two billable operatives (the production roles are cleaner
   and security; the bookkeeper is back office) x 39 paid hours a week, inside the 35-40 a working week runs to x 4.33 weeks
   a month = 338. At 39 hours the UK wage share lands at 67 per cent, in the middle of the band; at 37.5 hours it would be 326
   and 70 per cent, the top edge. The figure is stored on the company when it picks its niche, so a company already trading
   keeps the capacity it opened with and no save moves.
   https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours */
facility:{production:['cleaner','security'],label:'Cleaning & security contractor',unit:'service-hours',roles:['cleaner','security','bookkeeper','driver'],core:null,setup:30,capacity:338,fixed:.15,choices:[['Office cleaning contracts',.0086,.08],['Security guarding',.0101,.06],['Cleaning and guarding bundle',.0093,.07]],premises:['Small unit','Small depot','Operations office and depot','Regional depot and control room'],rent:[0.15,.3,1.2,4]},
education:{production:['teacher','assistant'],label:'Education',unit:'student-months',roles:['teacher','receptionist','assistant','bookkeeper'],core:'teacher',setup:40,capacity:35,fixed:.12,choices:[['Private lessons studio',.025,.08,2.4],['Language school',.035,.12,1.8],['Professional academy',.07,.2]],premises:['Small unit','Teaching studio','Training centre','Education campus'],rent:[0.12,.25,1.3,6]}
};
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function companyBase(S,b){const c=b.figuresCurrency||S.country,origin=b.country||S.country;return convertCurrency(eraSalary(getCountry(origin).annualSalaryTiers2026.mid/12,origin,S.year),origin,c,S.year);}
export function companyVentures(S){return Object.entries(COMPANY_SECTORS).map(([id,p])=>({id:'enterprise_'+id,label:p.label+' · start small',desc:'Choose a niche, prepare, then open. Build real room to serve customers and money in and out.',capitalUsd2026:({food:2000,retail:3000,pharmacy:12000,construction:5000,manufacturing:10000,farming:6000,logistics:4000,clinic:15000,hospitality:3000,facility:2500,education:2500}[id]),monthlyRevUsd2026:0,monthlyCostUsd2026:100,reqMajor:p.major||null,volatility:0,maxLevel:Infinity,from:1960,industry:['food','retail','pharmacy','clinic'].includes(id)?(id==='pharmacy'||id==='clinic'?'health':id):'services'}));}
/* v624 - ONE OWNER FOR "THIS LAUNCH IS A COMPANY". A company (the enterprise sectors and a tech founder) opens with the
   owner and nobody else: the launch card prices it with no wage bill, and the Team tab is where it hires. Before this,
   the card said zero wages while the launch path hired the shopfront's opening roster anyway, so an enterprise opened
   with six people on a payroll the player never agreed to. Every reader of the fact asks this function. */
export function isCompanyLaunch(typeId){return isCompanyBusiness({typeId});} /* vocabulary registry, core/businessRecord.js (Phase 5) */
export function initCompany(S,b,sector){const p=COMPANY_SECTORS[sector];if(!p)return null;const base=companyBase(S,b);b.enterprise={version:1,sector,niche:null,stage:'planning',progress:0,price:0,unitCost:0,office:0,capacity:p.capacity,fixed:Math.round(base*p.fixed),quality:50,stock:0,pendingStock:0,reserve:0,investorShare:0,rounds:0,sold:0,cycleMonth:0,lastMonth:null,focus:'balanced',reach:.6};b.staff=[];b.employees=0;b.monthlyRev=0;b.monthlyCost=b.enterprise.fixed;/* v562 - A COMPANY OPENS IN A UNIT WITH A RENT. The first rung was a home and it cost nothing, so a company traded from a
   kitchen or a spare room with no rent line at all. Every sector's first rung is a small unit now and it carries a rent. */
b.premises={kind:'rented',label:p.premises[0],monthlyRentLocal:Math.round(base*Number(p.rent[0]||0)),conditionPct:95,rentedYear:S.year,rentedMonth:S.month,leaseMonthsLeft:12};return b.enterprise;}
/* v553 — HOW FAST PREPARATION GOES, in one place: the settlement adds these points each month and the screens print the
   months left from the same figure, so a shop can never say one thing and prepare at another rate. */
export function prepPointsPerMonth(S,b,managed=null){
  const t=b?.enterprise,p=COMPANY_SECTORS[t?.sector];if(!p)return 0;
  const staff=b.staff||[];
  const run=(managed==null?businessIsManaged(S,b):managed);
  const owner=run&&!b.manager?(b.mode==='full_time'?20:9):0;
  const skilled=staff.filter(w=>p.production.includes(w.role));
  return (owner+skilled.reduce((sum,w)=>sum+(w.skill||40)*.25*staffFTE(w),0))/(p.setup/50);
}
export function companyPrepMonths(S,b,managed=null){
  const t=b?.enterprise;if(!t||t.stage!=='preparing')return null;
  const per=prepPointsPerMonth(S,b,managed);if(!(per>0))return null;
  const left=Math.max(0,100-(Number(t.progress)||0));
  return left<=0?0:Math.ceil(left/per);
}
export function companyOpenBlocker(b){const t=b?.enterprise,p=COMPANY_SECTORS[t?.sector];if(!t||!p||t.stage!=='ready')return null;if(t.office<(p.minPremises||0))return'move into suitable premises (More, Premises)';if(p.core&&!(b.staff||[]).some(w=>w.role===p.core))return`hire a ${p.core} (Team)`;return null;}
export function companyOutOfStock(b){const t=b?.enterprise,p=COMPANY_SECTORS[t?.sector];return !!(t&&p&&p.stock&&t.stage==='trading'&&(Number(t.stock)||0)<=0);}
export function companyAction(S,b,kind,value){const t=b?.enterprise,p=COMPANY_SECTORS[t?.sector];if(!p||b.dead)return{ok:false,msg:'Choose a live company.'};const base=companyBase(S,b),now=S.year*12+S.month;
if(kind==='niche'){/* v716 - A FACILITY TRADE WITH NO SOURCED COST STACK DOES NOT OPEN. Supervision and materials are country facts, and a
   country wearing another country's percentages passes by luck and fails by luck. Until a country has its own source, its
   facility niche refuses and the refusal says what is missing, on the screen the player pressed. */
if(t.sector==='facility'&&!facilityStackFor(b.figuresCurrency||b.country||S.country)){const cn=getCountry(b.figuresCurrency||b.country||S.country)?.name||(b.country||S.country);return{ok:false,msg:`No sourced cost stack for ${cn} yet, so a contract cleaning business cannot open here. Supervision, materials and other running costs are country figures and none has been sourced for ${cn}.`};}const n=p.choices[Number(value)];if(!n||t.niche!==null)return{ok:false,msg:'Choose an uncommitted product brief.'};t.niche=Number(value);t.product=n[0];/* v554 — A BUILDING JOB IS PRICED BY THE SQUARE METRE. The multiplier of a monthly salary gave a renovation at 28,000, which
   is a light fitting rather than a job. A job is its floor area times what building costs per square metre that year, from
   the same build-cost figure the extensions and renovations already use, so a contractor books real money and the size of
   the job is a number the player can check. Areas: a room renovation about 25 square metres, a home extension about 60, a
   commercial fit-out about 150. */
const JOB_M2={construction:[25,60,150]};
/* v624 - A VISIT IS PRICED AT WHAT THE LOCAL MARKET CHARGES FOR ONE. The country formula priced an Egyptian GP visit at 190
   EGP, under the market: the head of the Egyptian Medical Syndicate put a private-clinic consultation at 200 to 300 EGP on
   2 June 2026 (elbalad.news/6990977), and a syndicate board member put a specialist's at 500 and up, a consultant's at 1,000
   and up, on 26 May 2026 (egypttelegraph.com/article/247784). Egypt's general-practice visit is 250, the midpoint of the
   syndicate's own band. A country with no sourced band keeps the formula's own price, so nothing else moves. */
const GP_VISIT_PRICE_LOCAL={egy:250};
const m2=JOB_M2[t.sector]?.[Number(value)];
const sourcedVisit=(t.sector==='clinic'&&Number(value)===0)?GP_VISIT_PRICE_LOCAL[b.figuresCurrency||b.country||S.country]:null;t.price=m2?Math.max(1,Math.round(eraBuildCostPerM2(b.figuresCurrency||b.country||S.country,S.year)*m2*1.15)) /* contractor markup modelled 15%: price is build cost plus margin, materials stay on build cost */:(sourcedVisit?Math.max(1,Math.round(sourcedVisit)):Math.max(1,Math.round(base*n[1])));/* v723 - A UNIT PRICE THAT COMES FROM ITS OWN ROW. Where the country has a sourced price for what this trade sells, that is
   the starting price and the month carries its basis, source and date; where it does not, the formula's price stands and the
   card can say it is unsourced. */
/* The food row is a CAFE ORDER price (unitPrices.js), so it gates to the coffee-counter and lunch-kitchen briefs the way the retail
   catalogue gates to everyday essentials and the GP visit price gates to general practice. Applied to every food
   brief it priced a catering service at 8.47 an order against its own 170 formula ticket and a 660-order capacity:
   revenue capped near 5,600 against a 65,595 wage bill, a -457 per cent margin no catering trade has. Catering keeps their formula tickets until a sourced price for those briefs exists. */
{const _up=(t.sector!=='food'||Number(value)===1)?unitPriceFor(t.sector,b.figuresCurrency||b.country||S.country):null; /* cafe-order row is drink-plus-food lunch ticket only */if(_up&&_up.wired!==false){t.price=_up.price;t.priceUnitPriceRow={unit:_up.unit,price:_up.price,basis:_up.basis,date:_up.date,source:_up.source,minutes:_up.minutes};}}
t.priceBasis=m2?'m2':null;/* v728 - A UNIT COST KEEPS ITS PIASTRES. It was rounded to whole currency units, so a US cafe order priced at 8.47 with a 3.56
   ingredient cost was charged 4.00: an eight per cent price rise lifted the goods line thirty-three per cent. Egypt at 142 hides
   it (59.60 rounds to 60); a low-ticket country cannot. Two decimals, as the catalogue prices its items. */
/* v748 - A CATALOGUE COST IS NOT OVERWRITTEN BY A NICHE'S COST FACTOR. The factor is a way of filling a gap when nothing better
   is known; where the trade's catalogue already carries what the good costs to buy, that figure is the cost and the factor has no
   business replacing it. The retail shop's item is the first trade with both a catalogue price and a catalogue cost. */
if(t.sector==='retail'&&Number(t.niche)===0&&itemsPerSqmPerDayFor(b.figuresCurrency||b.country||S.country).kind!=='unsourced'){const _sp=shopItemPriceLocal(b.figuresCurrency||b.country||S.country,S.year);if(_sp&&_sp.cost>0){t.price=_sp.price;t.unitCost=_sp.cost;t.priceUnitPriceRow={unit:'item',price:_sp.price,cost:_sp.cost,basis:_sp.basis,date:_sp.date,source:_sp.source,wired:true};t.unitCostFromRow=true;}/* v749 - THE CONVERGENCE IS STAGED AND THIS GATE IS THE ONLY THING HOLDING IT.
     DO NOT FLIP THIS BECAUSE THE TESTS ARE GREEN. A shop at a real floor (v750, 250 square metres) and a real item price
     loses money in America, Britain and Germany - 2,160, 2,124 and 2,570 a month - because the volume rate standing in for
     them is Egypt's. A player who opens a household-goods shop in any of those three would get a business that cannot profit,
     which is worse than a trade priced with an unsourced multiplier, because at least the multiplier lets them play. The single
     thing between this gate and live is a sourced items-per-square-metre rate for each country (shopVolume.js). Until it exists,
     this stays off. Parent ruling, 6 Dec 2026.
     v754 - THE GATE IS PER COUNTRY, NOT ONE FLAG FOR THREE. America's rate is sourced (v753), so America goes live on it; Britain and
     Germany have no sourced rate and stay closed with their labels intact. One gate for three countries is why a solved country was
     being held by an unsolved one. */
   /* v762 - BRITAIN IS OFF THE CONVERGENCE UNTIL A SIZE-MATCHED SOURCE EXISTS. Parent ruling, 6 Dec 2026: with the labour row
     wired, the modelled volume rate left a British shop earning 743 a month against a 133,593 opening cost - a fifteen-year payback,
     which is not a thin business but not a business. A figure that decides whether a country's shop exists has to be sourced at the
     right size, not estimated at the safe end. B&M's 261 and 607 pounds a square foot are one publisher measuring two different
     trades - a frozen-food store of Heron's size and a household-goods group four times our floor - and neither is our shop, so
     Britain keeps the month it had and its row says it is awaiting a size-matched source. The labour row stays in shopLabour.js for
     the day that source arrives. This is not a number moved to be comfortable: it is a number withdrawn because it cannot carry
     the weight of deciding whether a country works. */
   /* v763 - THE GATE REQUIRES A SOURCED ROW, WITH ONE NAMED EXCEPTION AND A MEASURED REASON. v762 closed Britain on the rule that an
     estimate cannot decide whether a country's shop exists; measured, the month Britain kept was worse - 7,540 items for 4,826 of
     takings against a 6,000 rent, a loss of 14,691 a month at the smallest floor. A labelled estimate that earns 743 beats a measured
     month that bleeds fifteen thousand. So the rule stands for every country that has not been measured, and Britain carries an
     explicit converge flag on its own row, MODELLED, with the 261 to 607 bracket and the reason beside it. The next country does not
     inherit Egypt's rate by accident; it inherits nothing until its row says so. */
   const _volRow=itemsPerSqmPerDayFor(b.figuresCurrency||b.country||S.country);
   t.shopConvergedV749=(_volRow.kind==='sourced'||_volRow.converge===true);/* v758 - A CONVERGED SHOP PAYS FOR THE VOLUME IT SERVES. The payroll used to be the crew and nothing else, so a 750 square
     metre shop selling three times a 250 square metre one was charged the same wages. Where the country publishes retail sales and
     retail employment (shopLabour.js) the month charges the hours those takings take, paid at the shop's own wage and never below
     the statutory floor; where it does not, the payroll stands and the row says the rate is unsourced. Three per cent of the goods
     bought goes to handling, shrink and delivery. Both are set here, at the niche, so a business already trading keeps its month. */
   if(t.shopConvergedV749&&shopLabourRowFor(b.figuresCurrency||b.country||S.country))t.shopVolumeCostsV758=true;if(t.shopConvergedV749)t.shopDistrictCapV759=true;}
/* v757 - THE GATE IS PER BRIEF, NOT PER SECTOR. Retail has three briefs and the household catalogue belongs to one of them: a gifts
   shop selling 82,000 household consumables at 82 cents is the convergence turned into slop, and it looks deliberate. Specialist
   gifts and Electronics keep the month they had until their own catalogues exist, and they say so rather than silently wearing
   Egypt's rate.
   THE NUMBER BEFORE THE LEASE IS THE NUMBER AFTER IT. The card used to show the niche's own capacity (7,540) and the first settled
   month showed 82,042, because the floor arrives with the lease: a player watching that jump is being lied to by their own game. The
   brief now carries the volume of the smallest floor its family offers, which is the unit the desk shows first, and the card says
   what the figure is. A bigger floor carries more, and that is a choice the player makes rather than a number changing under them. */
if(t.sector==='retail'&&Number(t.niche)!==0){t.shopCataloguePendingV757=true;}

t.unitCost=t.unitCostFromRow?t.unitCost:Math.max(.01,Math.round((m2?t.price/1.15:t.price)*n[2]*100)/100);t.volumeMult=Number(n[3])||1;t.capacity=t.baseCapacity=nicheCapacity(p,t);t.crewScaled=true;/* v712 - a company opened from here pays the employer's statutory contribution on its payroll (employerBurdenMonthly). It is set at the niche so a company already trading keeps the month it had and no save moves. */t.employerBurden=true;if(t.sector==='hospitality')t.crewExp=.75;if(t.sector==='food')t.capacityBoundV733=true;if(COMPANY_SECTORS[t.sector]?.stock)t.orderToDemandV734=true;if(t.sector!=='construction'&&COMPANY_SECTORS[t.sector])t.overheadsV735=true;if(t.shopConvergedV749){const _fam=UNIT_FAMILIES.find(f=>f.for.includes('enterprise_retail'));const _first=_fam&&_fam.sizes[0];const _vol=_first?shopItemsPerMonth(_first.areaM2,b.figuresCurrency||b.country||S.country):null;if(_vol>0){t.capacity=t.baseCapacity=_vol;t.capacityBasis=_first.areaM2+' square metre '+String(_first.label||'shop').toLowerCase()+': a bigger floor carries more';}}/* v757 - THE BRIEF DECIDES THE FLOOR. The unit is leased before the brief is chosen, so a gifts or electronics shop would open on
   the household-goods floor and pay a household-goods rent for a trade that is not one. Where the brief is not the household one,
   the shop moves to the family's own first unit before it trades, at that unit's own rent. */
if(t.sector==='retail'&&Number(t.niche)!==0&&b.premises){const _u=launchUnitFor(S,'enterprise_retail',null,S.city,Number(t.niche));if(_u&&_u.unitId&&_u.unitId!==b.premises.unitId)rentBusinessPremises(S,b,_u.unitId,{confirmedMove:true});}
t.stage='preparing';return{ok:true,msg:'Business brief chosen. Preparation advances each month.'};}
if(kind==='open'){/* v715 - A COUNTRY WITH NO SOURCED WAGE FLOOR DOES NOT OPEN. Its staff would be paid a band times a factor, which is the
   fault this release ends; a business that cannot open says why rather than trading on a wage nobody can check. */
if(wageFloorFor(b.country||S.country).status==='missing'){const cn=getCountry(b.country||S.country)?.name||(b.country||S.country);return{ok:false,msg:`No minimum wage set by law has been sourced for ${cn} yet, so ${b.name} cannot open.`};}if(t.stage!=='ready')return{ok:false,msg:'Complete preparation first.'};if(t.office<(p.minPremises||0))return{ok:false,msg:'Move into suitable place before opening.'};if(p.core&&!(b.staff||[]).some(w=>w.role===p.core))return{ok:false,msg:`Hire a ${p.core} before opening.`};t.stage='trading';return{ok:true,msg:'Open for business. Trading starts next month.'};}
if(b.catalog&&['price','order'].includes(kind))return{ok:false,msg:'Use the individual item controls in Products.'};
if(kind==='price'){if(t.priceMonth===now)return{ok:false,msg:'One price review per month.'};t.priceMonth=now;t.priceTouched=true;t.price=Math.max(1,Math.round(t.price*(value==='up'?1.1:.9)));return{ok:true,msg:'Selling price updated for next month.'};}
if(kind==='order'){if(!p.stock||!t.price||t.pendingStock)return{ok:false,msg:'Choose your range first, or wait for the pending delivery.'};/* v725 - THE ORDER TOPS THE SHELF UP; IT DOES NOT PILE ON IT. "Order full" used to buy a whole month of capacity whatever was
   already on the shelf, so a shop selling below its capacity paid for the same stock again every month and the pile grew without
   bound: the Cairo cafe held 10,380 units of stock against 1,348 sold, was charged 188,100 a month for goods, and showed a loss
   that was an accounting pile rather than the trade. The order is now the shortfall between what the shelf should hold and what it
   does hold, so a shop selling at capacity (whose shelf is empty each month) orders exactly what it ordered before. */
/* v734 - CAPACITY BOUNDS WHAT CAN BE MADE; DEMAND BOUNDS WHAT IS ORDERED, AND NEITHER STANDS IN FOR THE OTHER. "Order full"
   used to buy a month of what the trade could MAKE, so a trade selling 1,785 a month could be made to buy 5,546 and carry the
   rest. A shelf is now sized to the lesser of what the people can deliver and what the door actually took last month. Where the
   trade has not traded a month yet there is no door figure, and the made figure stands until there is. */
const _made=Math.round(Math.max(t.capacity,nicheCapacity(p,t)||0));
const _door=Number(t.demandLastMonth);
const target=Math.round((t.orderToDemandV734&&_door>0?Math.min(_made,_door):_made)*(value==='half'?.5:1));const qty=Math.max(0,target-Math.round(Number(t.stock)||0));if(qty<=0)return{ok:false,msg:`Your shelf already holds ${Math.round(Number(t.stock)||0)} units, which covers the ${target} a month at ${value==='half'?'half':'full'} capacity.`};/* v728 - and the invoice is not rounded back to whole units either: the purchase unit is the cost it is charged at. */const purchaseUnit=companyUnitCost(S,b,t,operatingQuote(S,b)?.input||1);const due=qty*purchaseUnit;if(S.money.cash+t.reserve<due)return{ok:false,msg:'Not enough cash and reserve for this stock order.'};t.pendingStock=qty;t.pendingReliability=operatingQuote(S,b)?.supplier[3]??1;t.pendingSupplier=operatingQuote(S,b)?.supplier[0]||'';t.pendingStockCost=due;t.pendingStockUnit=purchaseUnit;return{ok:true,msg:`${qty} units ordered. Cost lands with next month's delivery.`};}
if(kind==='premises'){const next=t.office+1;if(next>3||t.officeMonth===now)return{ok:false,msg:'Review place next month.'};const cost=Math.round(base*[0,2,10,50][next]);if(S.money.cash<cost)return{ok:false,msg:'Not enough cash for setup.'};walletMove(S,-cost,`${b.name}: ${p.premises[next]} setup`,'business');t.office=next;t.officeMonth=now;t.capacity=Math.round((specialtyProfile(b)?.capacity||nicheCapacity(p,t))*[1,2.5,8,35][next]/(t.crewScaled?[1,2.5,8,35][p.minPremises||0]:1));b.premises={kind:'rented',label:p.premises[next],monthlyRentLocal:Math.round(base*p.rent[next]),conditionPct:95};return{ok:true,msg:'Place upgraded. How many you can serve and recurring rent increased.'};}
if(kind==='funding'){const round=t.rounds||0;if(round>=2)return{ok:false,msg:'Early rounds complete.'};if(round===1&&((b.history||[]).filter(h=>h.profit>0).length<6))return{ok:false,msg:'Growth funding needs 6 profitable months.'};const pct=round===0?15:20,amount=Math.round(base*(round===0?12:60));if((b.equityOwned??100)<pct+20)return{ok:false,msg:'Not enough founder ownership.'};t.reserve+=amount;t.investorShare+=pct;t.rounds++;b.equityOwned=(b.equityOwned??100)-pct;recordJournal(S,`${b.name}: received ${formatMoney(amount,S.country)} reserve funding for ${pct}% share.`,'career');return{ok:true,msg:'Funding received in company reserve. Ownership diluted.'};}
return{ok:false,msg:'Unknown company action.'};}
/* A niche may carry its own volume (4th entry): an item of everyday essentials and an item of electronics are not sold at the same rate. */
/* v554 — HOW MANY JOBS A BUILDER CAN RUN AT ONCE IS CREWS, AND HOW LONG A JOB TAKES IS ITS SIZE.
   A room renovation was booked as a three-month job because every construction job shared one cycle, so a five-person
   firm with three jobs on its books delivered one of them a quarter and paid three months of payroll for it. A 25 m²
   room takes about a month with one crew, a 60 m² extension two, a 150 m² fit-out three. A crew is two production
   people. Both numbers are ASSUMPTIONS, stated here and never printed as rates on a player screen. */
export const CREW_STAFF = 2;
/* JOBS AT ONCE IS THE SMALLEST OF THREE LIMITS, IN CREWS: the crews the gear can field (one working tools lot and one
   machine each), the crews the people can staff (one site engineer and three workers each), and the crews the premises
   allow. The gear used to enter as a fraction of a staff-line need and crushed the count to a floor of one, which is why a
   hire and a tools lot changed nothing. */
/* AN UNMANAGED BUILDER RUNS ONE JOB, NOT NONE. The 0.2 manager factor used to multiply a discrete count of jobs and
   round it to zero, so one manager quitting stopped every job for good while sixteen people stayed on payroll and
   six jobs sat in the book. Without a manager the company is capped at one job at a time; with one, its crews decide. */
function constructionCrews(b){
  const lots=(b?.equipment?.lots||[]).filter(l=>l&&!l.failed&&!l.repairDue);
  const count=t=>lots.filter(l=>l.type===t).reduce((n,l)=>n+(Number(l.quantity)||0),0);
  const staff=Array.isArray(b?.staff)?b.staff:[];
  const gearCrews=Math.min(count('tools'),count('machine'));
  const peopleCrews=Math.min(staff.filter(e=>e.role==='technician').length,Math.floor(staff.filter(e=>e.role==='worker').length/3));
  const premisesCrews=BASE_CREWS[Math.max(0,Math.min(3,Number(b?.enterprise?.office)||0))]||0;
  return Math.min(gearCrews,peopleCrews,premisesCrews);
}

export const CONSTRUCTION_CYCLE = [1, 2, 3];

export function nicheCapacity(p,t){return Math.round(p.capacity*(p.choices[t?.niche]?.[3]||1));}
function computeCompanyBaseMonth(S,b,taxFn,managed=true,world=1){if(b.catalog)return computeCatalogCompanyMonth(S,b,taxFn,managed,world);const t=b.enterprise,p=COMPANY_SECTORS[t.sector],now=S.year*12+S.month;
/* v554 — a company already running is re-priced once onto the square-metre job value, so an old save stops booking 28,000
   renovations without the player having to start again. */
if(t.sector==='construction'&&t.priceBasis!=='m2'){const m2=[25,60,150][Number(t.niche)||0];if(m2){t.price=Math.max(1,Math.round(eraBuildCostPerM2(b.figuresCurrency||b.country||S.country,S.year)*m2*1.15));t.unitCost=Math.max(1,Math.round((t.price/1.15)*(p.choices[t.niche]?.[2]??.45)));t.priceBasis='m2';}}if(t.lastMonth===now&&b.lastPL?.enterprise)return b.lastPL;tickEquipment(b,now);const op=tickOperating(S,b);const staff=b.staff||[],owner=managed&&!b.manager?(b.mode==='full_time'?20:9):0;const skilled=staff.filter(w=>p.production.includes(w.role));const work=owner+skilled.reduce((sum,w)=>sum+(w.skill||40)*.25*staffFTE(w),0);let inventoryCost=0,variableCost=0,spoilage=0;if(p.stock&&t.stock>0&&['food','pharmacy'].includes(t.sector)){spoilage=Math.ceil(t.stock*(t.sector==='food'?.15:.02));t.stock=Math.max(0,t.stock-spoilage);}
if(t.pendingStock){if(!op||op.delivery){t.stock+=t.pendingStock;inventoryCost=t.pendingStockCost||t.pendingStock*t.unitCost;t.pendingStock=0;t.pendingStockCost=0;delete t.pendingReliability;t.deliveryStatus='Delivered';}else t.deliveryStatus='Supplier delayed delivery; no bill charged yet.';}
if(t.stage==='preparing'){t.progress=Math.min(100,t.progress+prepPointsPerMonth(S,b,managed));if(t.progress>=100){t.stage='ready';const blocker=companyOpenBlocker(b);recordJournal(S,`${b.name} is ready to open${blocker?`, but first ${blocker}`:''}. Open it from Career, My business. It earns nothing until you do.`,'career');}}
let units=0,demand=0,capacity=0;const before=t.cycleMonth,cycleLen=t.sector==='construction'?(CONSTRUCTION_CYCLE[Number(t.niche)||0]||p.cycle||3):p.cycle;if(t.stage==='trading'){const ratio=t.price*(op?.price||1)/Math.max(1,companyBase(S,b)*p.choices[t.niche][1]),crewScale=t.capacityBoundV733?1:(t.crewScaled?Math.max(1,(t.capacity/(t.baseCapacity||t.capacity))**(t.crewExp||1)):1) /* bound capacity is already heads-based */,team=Math.max(.12,Math.min(1,(owner+skilled.reduce((sum,w)=>sum+(w.skill||40)*.4*staffFTE(w),0))/(40*crewScale))),core=p.core&&!staff.some(w=>w.role===p.core)?0:1;t.lastTeam=Math.round(team*100);const gearPlan=equipmentPlan(b),/* v559 - THE CARD AND THE MONTH READ ONE GEAR FIGURE. The panel prints the site factor (tools and machines, what a crew
     goes out with); the settle multiplied capacity by a list of its own that also counted fit-out, so a builder owning
     every tool and machine read 96% on the screen and zero crews in the month. Capacity reads the panel's number now. */
siteGear=t.sector==='construction'?(gearPlan.siteFactor??gearPlan.factor):gearPlan.factor,crewFTE=t.sector==='construction'?skilled.reduce((n,w)=>n+staffFTE(w),0):0,crews=t.sector==='construction'?Math.floor(crewFTE/CREW_STAFF):0;
capacity=t.sector==='construction'?Math.max(0,Math.round(crews*(complianceQuote(S,b)?.capacity||1)*core*(managed?1:.2)*(op?.capacity||1)*spacePlan(b).factor*siteGear)):Math.floor(t.capacity*(complianceQuote(S,b)?.capacity||1)*team*core*(managed?1:.2)*(op?.capacity||1)*spacePlan(b).factor*gearPlan.factor);if(p.cycle&&core&&team>0&&managed)capacity=Math.max(1,capacity);const season=t.sector==='education'?([1,.95,1,1,.9,.65,.6,.7,1.25,1.15,1.05,.8][S.month-1]||1):t.sector==='retail'&&S.month===12?1.3:1;const sales=staff.filter(w=>w.role==='sales'||w.role==='marketing').reduce((n,w)=>n+staffFTE(w),0);t.reach=Math.min(30,(t.reach||.6)+.035+sales*.08+(t.quality>70?.025:0));const competition=1+Math.sin((S.year*12+S.month+(b.id?.length||0))*.7)*.06;demand=Math.round((t.shopConvergedV749&&capacity>0?capacity:nicheCapacity(p,t))*t.reach*Math.min(1.3,.45+t.quality*.005)*Math.max(.2,world)*season*competition*(op?.demand||1)*(competitionQuote(S,b)?.demand||1)*(customerQuote(S,b)?.demand||1)*receivablesDemandFactor(b)/Math.max(.5,ratio**priceElasticityFor(t.sector)));/* v554 — CONSTRUCTION IS NOT SOLD TO PEOPLE WALKING PAST. A builder's work comes from the bids it puts in and the   projects that come back from them: the pipeline. Its demand step is named for that, and it is its own number on the
   screen. The rates are ASSUMPTIONS with nothing measured behind them, stated here and never on a player screen. */
if(t.sector==='construction'){
  const estimators=staff.filter(w=>['architect','technician'].includes(w.role)).reduce((n,w)=>n+staffFTE(w),0);
  /* A firm with more work on its books than it can deliver in three months stops bidding: a pipeline that only ever grows
     is a backlog nobody works, and it is what made the card read eleven jobs waiting with one crew. */
  const bookFull=(Number(t.pipeline)||0)>=Math.max(1,Math.round(capacity*3));
  const bidsIn=bookFull?0:Math.max(0,Math.round(1+(t.reach||.6)*2+estimators*1.5));
  const winRate=Math.max(.1,Math.min(.7,.18+t.quality*.004+(t.reach||0)*.02));
  const won=Math.max(0,Math.round(bidsIn*winRate));
  t.pipeline=Math.max(0,(Number(t.pipeline)||0)+won);
  t.lastBids={in:bidsIn,won,pipeline:t.pipeline};
  demand=t.pipeline;
}
if(p.cycle){if(demand>0)demand=Math.max(1,demand);/* v626 - A JOB HELD BY AN INCIDENT IS STILL A JOB. cycleMonth 0 means no job, so a job that was started and then held for a month would be replaced by a new one at the top of the next month; cycleHeld carries it across that boundary. */if(!t.cycleMonth&&!t.cycleHeld){t.wipUnits=Math.min(capacity,demand);t.wipBooked=0;if(t.sector==='construction')t.pipeline=Math.max(0,(Number(t.pipeline)||0)-t.wipUnits);t.wipUnitCost=companyUnitCost(S,b,t,op?.input||1);t.wipPrice=Math.max(1,Math.round(t.price*(op?.price||1)));if(t.sector==='construction'&&t.wipUnits>0){const jobLabel=(p.choices[t.niche]&&p.choices[t.niche][0])||'job',jobM2=[25,60,150][Number(t.niche)||0]||0;t.jobSerial=(Number(t.jobSerial)||0)+1;t.jobRecord={id:'job_'+t.jobSerial,niche:Number(t.niche)||0,label:jobLabel,m2:jobM2*(t.wipUnits||1),crews:(t.wipUnits||1),rate:Math.round(t.price),price:Math.round((t.wipPrice||t.price)*t.wipUnits),cycleMonths:cycleLen,monthOf:1,startYear:S.year,startMonth:S.month,state:'running'};recordJournal(S,`${b.name}: started a ${jobM2*(t.wipUnits||1)} m2 ${jobLabel.toLowerCase()} at ${formatMoney(t.price,S.country)} a site, ${cycleLen} month${cycleLen===1?'':'s'} to deliver.`,'career');if(b.construction){b.construction.log=[...(b.construction.log||[]),{year:S.year,month:S.month,text:`Started a ${jobM2*(t.wipUnits||1)} m2 ${jobLabel.toLowerCase()} at ${formatMoney(t.price,S.country)} a site, ${cycleLen} month${cycleLen===1?'':'s'} to deliver.`}].slice(-40);}}}if(t.cycleMonth>0&&op?.o.incident){const beforeWip=t.wipUnits;t.wipUnits=Math.max(t.wipUnits>0?1:0,Math.floor((t.wipUnits||0)*.97));/* An incident costs part of the work, so the job record has to lose the same part: the record is what the screen shows and what the delivery is checked against. */if(t.sector==='construction'&&t.jobRecord&&t.wipUnits!==beforeWip){const jr=t.jobRecord,perUnit=jr.crews>0?jr.m2/jr.crews:jr.m2;jr.crews=t.wipUnits;jr.m2=Math.round(perUnit*t.wipUnits);jr.price=Math.round((t.wipPrice||t.price)*t.wipUnits);}}/* v626 - THE MONTH KNOWS WHETHER THE WORK IT IS ABOUT TO START WAS HELD. A one-month job has no work in progress when the player answers the incident card, so the incident could not mark it; the month holds the job it is starting. The answer he gave is on the incident history for this month. */
const heldAnswer=(b.operating?.history?.[0]||null);
const heldThisMonth=!!heldAnswer&&heldAnswer.month===S.month&&heldAnswer.year===S.year&&((heldAnswer.impact?.wipDelay||0)>0);
const delayed=(t.incidentDelay||0)>0||heldThisMonth;if(delayed&&heldThisMonth&&(t.incidentDelay||0)<=0&&(t.wipUnits||0)>0)recordJournal(S,`${b.name}: the work is held one month by the incident. The quoted price stands and delivery moves to next month.`,'career');/* v626 - A DELAYED JOB IS HELD OPEN, AND DOES NOT COMPLETE IN THE MONTH IT WAS DELAYED. The card told him his production was extended a month and the engine delivered it on time, so patience cost nothing and the sentence was false. The job keeps its quote, loses this month's progress, and finishes the month after. */if(delayed){t.incidentDelay--;if((t.wipUnits||0)>0)t.cycleHeld=1;}else{t.cycleHeld=0;t.cycleMonth=(t.cycleMonth||0)+1+(t.activityProgress||0);t.activityProgress=0;if(t.jobRecord&&t.sector==='construction')t.jobRecord.monthOf=Math.min(t.jobRecord.cycleMonths,(t.cycleMonth||1));}variableCost=delayed?0:Math.round((t.wipUnits||0)*(t.wipUnitCost||0)/cycleLen);/* v559 - A BUILDER IS PAID AS THE JOB STANDS: each month books its share, and the last month trues up. */
if(t.sector==='construction'){const done=Math.min(1,t.cycleMonth/cycleLen),due=Math.round((Number(t.wipUnits)||0)*(Number(t.wipPrice)||0)*done);t._cycleRevenue=Math.max(0,due-(Number(t.wipBooked)||0));t.wipBooked=due;}
if(!delayed&&t.cycleMonth>=cycleLen){units=core?(t.wipUnits||0):0;if(t.sector==='construction'&&t.jobRecord){const jr=t.jobRecord;jr.state='delivered';jr.deliveredYear=S.year;jr.deliveredMonth=S.month;jr.booked=core?Math.round((t.wipPrice||t.price)*(t.wipUnits||0)):0;t.jobHistory=[...(t.jobHistory||[]),jr].slice(-8);recordJournal(S,`${b.name}: delivered the ${jr.m2} m2 ${String(jr.label).toLowerCase()} and booked ${formatMoney(jr.booked||0,S.country)}.`,'career');if(b.construction){b.construction.log=[...(b.construction.log||[]),{year:S.year,month:S.month,text:`Delivered the ${jr.m2} m2 ${String(jr.label).toLowerCase()}, booked ${formatMoney(jr.booked||0,S.country)}.`}].slice(-40);}t.jobRecord=null;}t.cycleMonth=0;t.wipUnits=0;}}else{/* v733 - THE BOUND IS THE SECOND WALL, AND FOR A TRADE THAT HAS ONE IT IS A WALL RATHER THAN A CONSTANT. A food business
   opened from here is capped by what its own people can deliver - heads x paid hours x 60 / labour minutes - as well as by what
   it can sell and by what is on its shelf. It is set at the niche, so a business already trading keeps the month it had and no
   save moves. Where the trade has no labour-minutes figure the constant stands and the card says the bound is unsourced. */
/* v733 - THE CHAIN REPLACES THE CONSTANT FOR A FLAGGED TRADE, IT DOES NOT SIT UNDER IT. Capping the derived bound against the flat
   3,300 would leave the unsourced constant deciding every month, and the chain would only ever bind in a country whose staff could
   deliver less than 3,300, which none do. So where the flag is on, capacity IS what the people can deliver. A business opened
   before this keeps the constant it was created with, because the flag is set at the niche and no save carries it. */
/* v749 - A SHOP'S CAPACITY IS ITS FLOOR, NOT A NUMBER CHOSEN FOR IT. A retail shop's month is as many items as its square metres
   carry at this country's rate, so the lease decides how much the shop can sell and a 45 square metre shop is a 45 square metre shop
   in every country. Until the lease exists there is no capacity to know, and the month says nothing rather than guessing. Set at the
   niche, so a shop already trading keeps the month it had and no save moves. */
if(t.shopConvergedV749){const _area=Number(b.premises&&b.premises.areaM2)||0;const _vol=_area>0?shopItemsPerMonth(_area,b.figuresCurrency||b.country||S.country):0;capacity=_vol>0?_vol:0;if(_vol>0){t.capacity=t.baseCapacity=_vol;}/* the shop's stock order and its screen read the same floor figure the month does, so what it buys and what it can sell are one number */}
if(t.capacityBoundV733){const _cb=capacityBoundFor(S,{...b,enterprise:t});if(_cb&&_cb.unitsPerMonth>0){capacity=_cb.unitsPerMonth;
   /* and the shelf is topped up to the same figure, because an order sized on the old constant would leave the trade capped by its
      stock at 3,300 whatever its people could deliver - the wall would move, the month would not. */
   t.capacity=_cb.unitsPerMonth;}}
/* v759 - THE DISTRICT CAPS THE DOOR. Who lives outside is a limit the building cannot lift: a 250 square metre shop in a shiyakha
   of 10,563 people was taking 189 per cent of everything those households spend on household goods in a month. The ceiling is the
   district's households times their spend times the share a shop can win (districtCap.js), and where no population is known - the
   Western cities in this game have names and no populations - no cap is applied and the row says so. */
if(t.shopDistrictCapV759&&demand>0){/* The district lives on the unit a shop rents, not on the premises record, so it is read once from the unit and kept. */
if(t.districtV759===undefined){const _cn=b.figuresCurrency||b.country||S.country,_uid=b.premises&&b.premises.unitId;let _d=b.premises&&b.premises.district||null;if(!_d&&_uid){const _l=listCommercialPremises(S,(b.premises&&b.premises.city)||S.city,_cn,_cn,{typeId:b.typeId,country:_cn,enterprise:{niche:t.niche}},null)||[];const _u=_l.find(x=>x.unitId===_uid);_d=(_u&&(_u.rentDistrict||_u.district))||null;}t.districtV759=_d||null;}
const _cap=districtShopCeilingItems(S,b,t.price,t.districtV759);if(_cap){t.districtCeilingV759=_cap;if(_cap.items>0&&_cap.items<demand){demand=_cap.items;t.districtCappedV759=true;}else t.districtCappedV759=false;}}
units=Math.min(capacity,demand,p.stock?t.stock:Infinity);/* v765 - THE CARD REPORTS THE MONTH IT HAS, NOT A PROMISE IT CANNOT KEEP. The two briefs whose catalogue is still pending (Specialist gifts and Electronics) keep the month they had, and that month's door is the figure their brief was opened with: 1,196 items and 572. The capacity line was still multiplying that figure by the staffing, space and gear factors, so the card read 1,278 and 611 against months that can never sell more than 1,196 and 572 - a number a player can watch and never reach. The month itself is untouched: units are already the smaller of capacity, demand and the shelf, so capping the REPORTED capacity at the door changes nothing a player earns and stops the card promising stock it cannot buy a customer for. */if(t.sector==='retail'&&t.shopCataloguePendingV757){const _brief=Math.round(Number(t.capacity)||0);if(_brief>0&&capacity>_brief)capacity=_brief;}if(p.stock)t.stock-=units;if(t.orderToDemandV734)t.demandLastMonth=Math.round(demand);else variableCost=units*companyUnitCost(S,b,t,op?.input||1);}t.quality=Math.max(20,Math.min(95,t.quality+(skilled.length?skilled.reduce((a,w)=>a+(w.skill||0),0)/skilled.length-50:0)*.015));}
/* v561 - A LICENSED TRADE NEEDS ITS LICENSED ROLE HERE TOO. A company's month is priced by this function, not by the
   shop month, so the block that stops a clinic trading without a doctor had no effect on a clinic: it took its units at
   its own price with nobody licensed on the payroll. The same rule, read from the trade's own requirement: no licensed
   role on the roster and the owner not qualified means nothing is sold this month, and the missing role is named on the
   company so a screen can say it in one line. Rent, payroll and the rest of the bills are still owed. */
const requiredRole=staffingRequirement(b),roleOnRoster=!!(requiredRole&&(b.staff||[]).some(x=>x&&String(x.role||'')===requiredRole)),ownerQualified=!!(requiredRole&&playerHoldsRole(S,requiredRole)),blockedRole=requiredRole&&!roleOnRoster&&!ownerQualified?requiredRole:null;
if(blockedRole){b.blockedRole=blockedRole;b.blockedRoster=!roleOnRoster;b.blockedOwnerQualified=ownerQualified;}else if(b.blockedRole){delete b.blockedRole;delete b.blockedRoster;delete b.blockedOwnerQualified;}
const unitsSold=blockedRole?0:units;
/* v714 - A CONTRACT HOUR IS PRICED FROM THE WAGE IT PAYS, ONCE. Where the country has a sourced cost stack, the starting
   price is the sourced multiple times the loaded direct labour cost of one billed hour, taken from the staff the trade
   actually has the first month it settles. The player's own price moves after that are theirs and are not overwritten. */
const _stack=facilityStackFor(b.figuresCurrency||b.country||S.country);
if(_stack&&t.sector==='facility'&&!t.priceTouched){const _prod=new Set(p.production||[]),_crew=(staff||[]).filter(w=>_prod.has(w.role)),_wages=_crew.reduce((n,w)=>n+(Number(w.wageLocal)||0),0);const _burden=_wages>0?(employerBurdenMonthly(b.figuresCurrency||b.country||S.country,_crew.map(w=>Number(w.wageLocal)||0)).amount/_wages):0;const _hours=Math.max(1,_crew.length*FACILITY_PAID_HOURS_PER_MONTH*(partTimeWageFactor(b)||1));const _loadedPerHour=(_wages*(1+_burden))/_hours;const _p=facilityPricePerHour(b.figuresCurrency||b.country||S.country,_loadedPerHour);if(_p){t.price=_p;t.priceFromStack=true;t.priceBasis=_stack.basis;t.priceSource=_stack.source;t.priceDate=_stack.date;}}
/* v719 - THE PRICE THE BUSINESS CHARGES IS THE PRICE. A facility trade priced from its own sourced stack was still having a
   market quote multiplied into the rate on the way to the customer, which quietly took a sourced 21.00 an hour to 20.00: a
   hidden tax on a number the sources set. What the market pays belongs in whether the work comes in, not in rewriting the
   rate. A stacked facility charges its own price, the model's or the player's, with no multiplier on top. */
/* v723 - A SOURCED UNIT PRICE IS THE PRICE. The market quote used to be multiplied into whatever the model charged, which took
   a sourced 5.50 cafe order to 4.00 in London: a hidden discount on a number the source set. Where the price comes from its own
   row, the business charges it, and what the market pays still decides whether the work comes in. */
/* v747 - A ROW'S OWN FIGURE IS THE PRICE, TO THE PIASTRE. This used to clamp every row that carries its own price to a whole
   unit of currency, which nobody notices on a 45 pound item and which would have sold an 0.82 dollar one at a dollar. The guard
   that matters is against a price of nothing, so the floor is one piastre (one cent), not one unit. */
/* A row price is the BASE price; the operating variant/customer lever is the player's own choice of what to sell
   and to whom, not a market quote, so it still moves the price charged (v723 bars the rivals' multiplier, not this).
   Without it a retail shop's customer choice changed nothing at all: demand was stock-capped and price was frozen.
   The lever is read relative to the default variant/customer pair, because the row price is the starting price at
   those default choices; the raw lever (0.675 retail, 0.704 food) would discount every new shop by a third. */
const _opDefault=(op?.d?.variants?.[0]?.[2]||1)*(op?.d?.customers?.[0]?.[3]||1);
const actualPrice=(t.sector==='facility'&&t.priceFromStack)?Math.max(0.01,t.price):t.priceUnitPriceRow?Math.max(0.01,Math.round(t.price*((op?.price||1)/_opDefault)*100)/100):(p.cycle&&units?(t.wipPrice||t.price):companyUnitPrice(S,b,t));const revenue=blockedRole?0:(p.cycle&&t.sector==='construction')?Math.round(Number(t._cycleRevenue)||0):units*(p.cycle?Math.round(actualPrice):actualPrice),wages=staff.reduce((sum,w)=>sum+(w.wageLocal||0),0)+benefitsCost(b),rent=b.premises?.monthlyRentLocal||0,manager=b.manager?.wage||0,fixedRest=(customerQuote(S,b)?.cost||0)+(complianceQuote(S,b)?.cost||0)+(competitionQuote(S,b)?.cost||0)+(op?.fixed||0)+(op?.incidentCost||0),/* v554 — CONSTRUCTION PAYS THE SAME BILLS AS EVERYTHING ELSE. Its month used to carry one lump of other costs. The named
   bills are the same function the shops use, driven by the premises, the goods and the takings; the equipment is its own
   line; whatever is left is the quotes for customers, compliance and competition, and it prints under its own name. */
ohLines=t.sector==='construction'?[...businessOverheads(S,b,{takings:revenue,goods:variableCost+inventoryCost}).lines,{id:'equipment',label:'Equipment',amount:Math.round(equipmentPlan(b).monthly||0),basis:'Estimate: what the machines and tools cost to keep running each month.'}]:(t.overheadsV735?businessOverheads(S,b,{takings:revenue,goods:variableCost+inventoryCost}).lines:null),
ohTotal=ohLines?ohLines.reduce((n,l)=>n+(Number(l.amount)||0),0):0,
burden=t.employerBurden?employerBurdenMonthly(b.figuresCurrency||b.country||S.country,(staff||[]).map(w=>Number(w.wageLocal)||0)):{amount:0,lines:[]},volCosts=(()=>{const _none={volumeLabour:0,volumeLabourHours:0,handling:0,labourToVolume:0,burdenExtra:0};
if(!t.shopVolumeCostsV758||!(revenue>0))return _none;const _cc=b.figuresCurrency||b.country||S.country;const _h=shopLabourHoursFor(revenue,_cc);
if(!(_h>0))return _none;const _crew=(staff||[]).filter(w=>(Number(w.wageLocal)||0)>0),_fte=_crew.reduce((n,w)=>n+staffFTE(w),0);
const _paid=_fte>0?_crew.reduce((n,w)=>n+(Number(w.wageLocal)||0),0)/(_fte*(HOURS_PER_FULL_TIME_YEAR/12)):0;
const _floor=Number(wageFloorFor(_cc)?.hourly)||0;const volumeLabour=Math.round(_h*Math.max(_paid,_floor));
const labourToVolume=Math.max(0,volumeLabour-wages);const burdenExtra=(labourToVolume>0&&wages>0)?Math.round(burden.amount*(volumeLabour/wages))-burden.amount:0;
return {volumeLabour,volumeLabourHours:Math.round(_h),handling:Math.round(.03*(inventoryCost||0)),labourToVolume,burdenExtra};})(),facilityLines=_stack&&t.sector==='facility'?(()=>{const _prod=new Set(p.production||[]),_crew=(staff||[]).filter(w=>_prod.has(w.role)),_wages=_crew.reduce((n,w)=>n+(Number(w.wageLocal)||0),0),_burden=_wages>0?(employerBurdenMonthly(b.figuresCurrency||b.country||S.country,_crew.map(w=>Number(w.wageLocal)||0)).amount/_wages):0,_labour=_wages*(1+_burden);return{labour:Math.round(_labour),supervision:Math.round(_labour*_stack.supervision),materials:Math.round(_labour*_stack.materials),/* v719 - THE OVERHEAD IS WHAT THE RENT DOES NOT COVER. The source's 10 per cent holds admin, insurance, management AND the part of premises a contract carries, so charging the whole 10 per cent beside a separate rent pays for premises twice. The line is the 10 per cent less the rent actually charged, and it never goes below zero. */overhead:Math.max(0,Math.round(_labour*_stack.overhead)-Math.round(Number(rent)||0)),total:Math.round(_labour*_stack.supervision)+Math.round(_labour*_stack.materials)+Math.max(0,Math.round(_labour*_stack.overhead)-Math.round(Number(rent)||0)),basis:_stack.basis,source:_stack.source,date:_stack.date};})():null,fixed=(t.sector==='construction'?fixedRest:(facilityLines?facilityLines.total+fixedRest:t.fixed+fixedRest)) ,other=facilityLines?(facilityLines.total+burden.amount+inventoryCost):(fixed+variableCost+inventoryCost+burden.amount),/* v735 - THE FOUR NON-WAGE LINES GET THEIR OWN TERM IN THE COST LINE, NOT A POCKET IN "other". Until now they were computed,
   printed on the card and charged to nobody, for every sector including construction: a figure on a screen that nothing paid for.
   They carry their own name so the number the card prints and the number the profit line charges are the same object, and so the
   next person reading the line can see them. Where a country has no row the function fails closed and says so, and nothing is
   invented to fill the gap. The flag is set at the niche, so a business already trading keeps the month it had and no save moves. */
/* v758 - THE VOLUME'S OWN WAGES AND THE GOODS' OWN HANDLING. See shopLabour.js for the rate and its sources. The wage line is
   the payroll or the hours the takings take, whichever is greater: a shop that has hired enough pays no more than its payroll, and
   a shop that has not pays for the shifts it needs. The statutory contribution follows the higher bill. Handling is three per cent
   of the goods bought, and it stays at three per cent deliberately - softening it would be protecting a number instead of fixing
   the shop. Both are gated on t.shopVolumeCostsV758, set at the niche, so a business already trading keeps its month. */
costs=Math.round(wages+volCosts.labourToVolume+rent+manager+other+ohTotal+volCosts.handling+volCosts.burdenExtra),profit=Math.round(revenue-costs),ti=taxFn(S,profit),net=Math.round(profit-ti.tax),fundingUsed=Math.min(t.reserve,Math.max(0,-net)),investorDistribution=Math.round(Math.max(0,net)*t.investorShare/100);t.reserve-=fundingUsed;t.sold=units;t.demand=demand;t.lastCapacity=capacity;t.burn=Math.max(0,-net);t.lastMonth=now;
const pl={equipmentFactor:equipmentPlan(b).factor,year:S.year,month:S.month,name:b.name,typeId:b.typeId,enterprise:true,revenue,wages:wages+volCosts.labourToVolume,volumeLabour:volCosts.volumeLabour,volumeLabourHours:volCosts.volumeLabourHours,labourToVolume:volCosts.labourToVolume,volumeHandling:volCosts.handling,burdenExtra:volCosts.burdenExtra,volumeLabourRow:t.shopVolumeCostsV758?(shopLabourRowFor(b.figuresCurrency||b.country||S.country)||null):null,rent,manager,remote:0,other,goods:t.sector==='construction'?variableCost+inventoryCost:null,overheads:ohLines,overheadsTotal:ohTotal,costs,profit,tax:ti.tax,taxLabel:ti.label,net,fundingUsed,investorDistribution,units:unitsSold,capacityUsed:unitsSold,capacity,blockedRole:blockedRole||null,refusedRevenue:!!blockedRole,price:actualPrice,unitCost:companyUnitCost(S,b,t,op?.input||1),inventoryCost,variableCost,fixed,burden:burden.amount,burdenLines:burden.lines,facilityLines:facilityLines||null,burdenBasis:burden.basis||'',burdenSource:burden.source||'',spoilage,cycleMonth:before};b.lastPL=pl;b.history||=[];b.history.push(pl);if(b.history.length>24)b.history=b.history.slice(-24);b.monthlyRev=revenue;b.monthlyCost=costs;b.retainedEarnings=(b.retainedEarnings||0)+net-investorDistribution;b._monthlyFoldMonth=now;return pl;}
function prepLeftWord(S,b){
  const n=companyPrepMonths(S,b);
  if(n==null)return '';
  if(n<=0)return ' · ready to open';
  if(n===1)return ' · about a month left';
  return ` · about ${n} months left`;
}
export function renderCompany(S,b,area){const t=b.enterprise,p=b.customProfile?{...COMPANY_SECTORS[t?.sector],unit:b.customProfile.unit,premises:['Small unit','Service office','Service centre','Service campus'],core:b.customProfile.role}:COMPANY_SECTORS[t?.sector];if(!p)return'';const quote=operatingQuote(S,b);const base=companyBase(S,b),money=v=>formatMoney(Math.round(v),S.country),btn=(kind,value,label,primary=false,disabled=false)=>`<button class="btn ${primary?'btn-primary':''}" data-action="company-action" data-biz="${e(b.id)}" data-kind="${kind}" data-value="${value}" ${disabled?'disabled':''}>${label}</button>`;
if(area==='overview')return `<section><h4>${e(t.product||'Choose your first business line')}</h4><div class="tech-stage">${e(t.stage)}${t.stage==='preparing'?` · ${Math.floor(t.progress)}%${prepLeftWord(S,b)}<progress max="100" value="${t.progress}"></progress>`:''}</div><div class="biz-kpis"><div>${e(p.unit)} sold<strong>${t.sold}</strong></div><div>Monthly burn<strong>${money(t.burn||0)}</strong></div></div>${p.cycle&&!b.catalog?`<p class="muted">${t.sector==='farming'?'Harvest':'Project completion'} cycle: ${t.cycleMonth||0}/${p.cycle} months. Inputs are paid while work is in progress, sales land on completion.</p>`:''}</section>`;
if(area==='products'&&b.catalog)return `<section><h4>${e(t.product)}</h4><div class="tech-stage">${e(t.stage)}</div></section>`;
if(area==='products')return `<section><h4>${t.product?e(t.product):'Choose your market'}</h4>${t.niche===null?p.choices.map((n,i)=>`<div class="tech-choice"><strong>${e(n[0])}</strong><p>Unit: ${e(p.unit)} · starting price ${money(base*n[1])} (your product and customer choices adjust it)<br>Direct input ${money(base*n[1]*n[2])} / unit</p>${btn('niche',i,'Choose this',true)}</div>`).join(''):`<div class="tech-stage">${e(t.stage)}${t.stage==='preparing'?` · ${Math.floor(t.progress)}% prepared${prepLeftWord(S,b)}<progress max="100" value="${t.progress}"></progress>`:''}</div><h5>${money(t.price*(quote?.price||1))} / ${e(p.unit==='student-months'?'student-month':p.unit.replace(/s$/,''))}</h5>${btn('price','up','+10%')}${btn('price','down','−10%')}<p class="muted">${t.sold>0?`Last month: ${t.sold} × ${money(b.lastPL?.price||t.price)} = ${money(b.lastPL?.revenue||0)} sales.`:'Last month: nothing sold.'} Direct input ${money(t.unitCost*(quote?.input||1))} / unit; wage bill and rent extra.</p>${p.cycle?`<p class="muted">${p.cycle}-month ${t.sector==='farming'?'crop':'project'} cycle. Costs begin before completion.</p>`:''}${t.stage==='ready'?`${btn('open','','Open for business',true)}<p class="muted">${p.core?'Requires '+e(p.core)+'. ':''}${p.minPremises?'Suitable place required.':''}</p>`:''}${p.stock?`<h5>Stock ${t.stock} units</h5><p class="muted">${t.pendingStock?'Delivery '+t.pendingStock+' units next month, '+money(t.pendingStockCost)+(t.deliveryStatus?' · '+e(t.deliveryStatus):''):'Order now, delivery and payment next month.'}${['food','pharmacy'].includes(t.sector)?` · ${t.sector==='food'?'15%':'2%'} stored stock expires monthly (allowance)`:''}</p><div class="tech-choice"><p>Half capacity ${Math.round(t.capacity*.5)} units · ${money(Math.round(t.capacity*.5)*Math.max(1,Math.round(t.unitCost*(quote?.input||1))))}<br>Full capacity ${t.capacity} units · ${money(t.capacity*Math.max(1,Math.round(t.unitCost*(quote?.input||1))))}</p>${btn('order','half','Order half')}${btn('order','full','Order full')}</div>`:''}`}</section>`;
if(area==='operations'){/* v624 - THE PRICE THE PATIENT PAYS, AND WHAT THIS UNIT NEEDS FROM THE STREET. The control sets the list price and the
     operations lever takes a share of it, so the screen showed 250 while the month charged 213 and nothing said why. Two
     lines, both from the month's own numbers: what a customer actually pays, and how many of them this unit needs to pay
     its rent and its core wage against how many the street brings. Neither gives advice; both are figures he can act on. */
const opPrice=Number(operatingQuote(S,b)?.price)||1;
const chargedPrice=companyUnitPrice(S,b,t);
const leverShare=Math.round((1-opPrice)*100);
const priceLine=leverShare>0?`<p class="muted">A customer pays ${money(chargedPrice)}. Your list price is ${money(t.price)}; the operations lever takes ${leverShare}%.</p>`:'';
const coreWage=(b.staff||[]).reduce((n,w)=>n+(Number(w.wageLocal)||0),0);
const lastRev=Number(b.lastPL&&b.lastPL.revenue)||0,lastOther=Number(b.lastPL&&b.lastPL.other)||0;
const otherShare=lastRev>0?Math.min(.8,Math.max(0,lastOther/lastRev)):.25;
const rentNow=Number(b.premises&&b.premises.monthlyRentLocal)||0;
const needVisits=chargedPrice>0?Math.round((rentNow+coreWage)/Math.max(.05,1-otherShare)/chargedPrice):0;
const gotVisits=Math.round(Number(b.lastPL&&b.lastPL.units)||0);
const unitLine=(needVisits>0&&gotVisits>0)?`<p class="muted">This unit needs about ${needVisits} ${e(p.unit)} a month at this price to pay its rent and its ${e(p.core||'team')}. This street brings ${gotVisits}.</p>`:'';
return `<section>${specialtyProfile(b)?`<p class="company-specialty-label">Specialty profile: ${e(b.specialtyProfile)} · ${e(specialtyProfile(b).unit)}<br>Independent work, space, equipment and input requirements.</p>`:''}<h4>${e(p.premises[t.office])}</h4><div class="biz-kpis"><div>How many you can serve / cycle<strong>${t.capacity} ${e(p.unit)}</strong></div><div>Rent / month<strong>${money(b.premises?.monthlyRentLocal||0)}</strong></div></div>${priceLine}${unitLine}<p class="muted">Working capacity last month ${t.lastCapacity||0}. Staffing and management limit usable capacity.${t.stage==='trading'&&t.lastTeam<100?` Last month the crew covered ${t.lastTeam}% of the work this site needs; hire more ${p.production.join(' or ')} staff.`:''} ${p.core?((b.staff||[]).some(w=>w.role===p.core)?'A '+e(p.core)+' is on the team.':'A '+e(p.core)+' is required.'):''}</p>${t.office<3?`<div class="tech-choice"><strong>${e(p.premises[t.office+1])}</strong><p>Setup ${money(base*[0,2,10,50][t.office+1])} · rent ${money(base*p.rent[t.office+1])}/mo</p>${btn('premises','','Move place',true)}</div>`:'<p>Largest place operating. Build demand and team quality.</p>'}<p class="muted">Country/era prices. Medical permissions are simplified staffing/certificate rules, not a legal checklist.</p></section>`;}
if(area==='growth')return `<section><h4>${t.office===3?'Large company':t.office===2?'Established company':t.office===1?'Local business':'Microbusiness'}</h4><div class="tech-milestones">${p.premises.map((n,i)=>`<div>${t.office>=i?'✓':'○'} ${e(n)}</div>`).join('')}</div><p class="muted">More space adds capacity and fixed costs. Demand grows separately from capacity. Quality and sales staff build reach; price and competition affect orders. Funding and exit options are in Money.</p></section>`;
if(area==='money')return `<section><h4>Company funding</h4><div class="biz-kpis"><div>Founder ownership<strong>${b.equityOwned??100}%</strong></div><div>Funding reserve<strong>${money(t.reserve)}</strong></div></div><p class="muted">The reserve covers losses; you cannot take it out to spend. Investors get ${t.investorShare}% of any profit. Unused reserve goes back to investors when you exit.</p>${t.rounds<2?`<div class="tech-choice"><strong>${t.rounds?'Growth investment':'Seed investment'}</strong><p>${money(base*(t.rounds?60:12))} for ${t.rounds?20:15}% share${t.rounds?' · needs 6 profitable months':''}</p>${btn('funding','','Accept funding',true)}</div>`:''}</section>`;
return'';}

export function computeCompanyMonth(S,b,taxFn,managed=true,world=1){const now=S.year*12+S.month;if(b.siteGroupMonth===now&&b.lastPL?.siteGroup)return b.lastPL;const pl=computeCompanyBaseMonth(S,b,taxFn,managed,world),sites=settleSites(S,b,taxFn,computeCompanyBaseMonth);if(!sites.length)return pl;return consolidateSites(S,b,pl,sites,taxFn);}
