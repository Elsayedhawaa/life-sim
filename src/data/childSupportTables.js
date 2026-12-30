import {COUNTRIES,getCountry} from './countries.js';
import {eraLocalCost} from './economy.js';

/* Child support by country. One row per existing country; no row is a copy
   of Egypt or the USA. `label:'sourced'` only where the numeric rates are
   the published ones named in `source`. Every other row is `modelled`:
   the legal basis named is real, but the numbers are derived in this file
   from that country's own salary tiers and monthly basket (foodChild,
   rentModest, utilities, transport, phone) in countries.js — they are
   NOT an official table and are never presented as one.
   Egypt and USA keep their pre-existing game rates exactly (Egypt by
   instruction; USA because state guidelines vary and the old rate is the
   modelled stand-in), labelled modelled like the rest. */

const NEEDS_DERIVATION='Modelled: child-cost pool = 1.5x foodChild + 0.35x rentModest + 0.3x (utilities+transport+phone) from this country\'s own monthlyBasket2026, era-scaled; split between parents by income share, payer credited for nights in their care; capped as a share of payer income.';
const SHARE_DERIVATION='Modelled: pool rate set so the pool at this country\'s own mid salary tier (annualSalaryTiers2026.mid, both parents) matches its basket child-cost pool; pool then grows with combined income, split by income share, payer credited for nights in their care.';

export const CHILD_SUPPORT_TABLES={
  egy:{basis:'needs-court',law:'Egyptian personal-status court: nafaqa for the child, hadana (who the children live with)',label:'modelled',derivation:'Modelled and unchanged: pre-existing game rate (20% of payer income, 10% shared, +5% per extra child, 40% cap) kept exactly; not an Egyptian table set by law.',ageLimit:18,sharedAdjustment:'Shared care uses the lower 10% base rate.',legacy:{sole:.20,shared:.10,perExtra:.05,cap:.40}},
  sau:{basis:'needs-court',law:'Saudi Personal Status Law 2022: maintenance by child need and father\'s means, court-set',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.40},
  uae:{basis:'needs-court',law:'UAE personal-status law: maintenance by need and means, court-set',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.40},
  gbr:{basis:'percent-of-payer',law:'UK Child Maintenance Service basic and basic-plus rates',label:'sourced',source:'Sourced (GOV.UK, "How we work out child maintenance" and "When child maintenance stops"): basic rate 12% of gross weekly income for 1 child, 16% for 2, 19% for 3 or more, on the first £800/week; basic-plus 9%/12%/15% on gross weekly income over £800 up to the £3,000/week cap (income above the cap is not assessed by CMS; a court top-up is not modelled); support ends at 16, or continues to 20 only while the child is in approved full-time non-advanced education or training (A levels and similar, not a university degree). Modelled: thresholds era-scaled from their current nominal values, monthly income converted at 12/52, equal shared nights halve the amount (CMS bands by nights and can end the payment at equal day-to-day care; the extra £7/week reduction at 175+ nights is not applied), the reduced/flat/nil low-income rates and the other-children income reduction are not modelled (the basic percentage applies below £200/week), and qualifying education is read from the child record as set out in inQualifyingEducation below.',ageLimit:16,educationExtensionToAge:20,sharedAdjustment:'Equal shared nights halve the amount (modelled reduction; CMS bands by nights).',rates:[.12,.16,.19],higherRates:[.09,.12,.15],basicThresholdWeekly:800,capWeekly:3000,sharedFactor:.5,sourcedParts:'basic/basic-plus rates, £800/week threshold, £3,000/week cap, 16-or-qualifying-education-to-20 end',modelledParts:'era-scaled thresholds, shared-care halving, low-income and other-children rules not modelled, qualifying education read from the child record'},
  usa:{basis:'percent-of-payer',law:'US state child-support guidelines (income-shares in most states, percentage in some; varies by state)',label:'modelled',derivation:'Modelled and unchanged: pre-existing game rate (20% of payer income, 10% shared, +5% per extra child, 40% cap) as a stand-in for varying state tables; not any one state\'s guideline.',ageLimit:18,sharedAdjustment:'Shared care uses the lower 10% base rate.',legacy:{sole:.20,shared:.10,perExtra:.05,cap:.40}},
  deu:{basis:'fixed-minimum',law:'German Kindesunterhalt: Duesseldorfer Tabelle age/income bands with a minimum set by law',label:'modelled',derivation:NEEDS_DERIVATION+' Fixed-minimum floor: children living with one parent transfer does not fall below 75% of the basket pool while the payer has income, subject to the payer-income cap.',ageLimit:18,sharedAdjustment:'Payer credited for care nights; the minimum floor applies only when the children live with one parent.',capRate:.45,floorShare:.75},
  can:{basis:'income-share',law:'Canada Federal Child Support Guidelines table amounts by province and income',label:'modelled',derivation:SHARE_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',poolRate:.10,capRate:.45},
  aus:{basis:'income-share',law:'Australia child support formula: costs of children split by income share and care percentage',label:'modelled',derivation:SHARE_DERIVATION,ageLimit:18,sharedAdjustment:'Care percentage credited against income share, as in the formula\'s structure.',poolRate:.085,capRate:.45},
  nld:{basis:'income-share',law:'Netherlands kinderalimentatie: NIBUD/Tremanormen needs table split by draagkracht (means)',label:'modelled',derivation:SHARE_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights (zorgkorting in structure).',poolRate:.085,capRate:.45},
  fra:{basis:'needs-court',law:'French pension alimentaire: child need and each parent\'s resources, judge-set with an indicative scale',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.40},
  jpn:{basis:'income-share',law:'Japan standard child-support calculation table (youikuhi santeihyou) by both incomes',label:'modelled',derivation:SHARE_DERIVATION,ageLimit:20,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',poolRate:.09,capRate:.45},
  ita:{basis:'needs-court',law:'Italian mantenimento: child need, parents\' means and care time, court-set',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.40},
  sgp:{basis:'needs-court',law:'Singapore Women\'s Charter maintenance: child need and parents\' means, court-set',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:21,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.40},
  bra:{basis:'needs-court',law:'Brazil pensao alimenticia: need/means (necessidade-possibilidade), court-set, often a share of income',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.35},
  ind:{basis:'needs-court',law:'India maintenance for a minor child: need and parents\' means, court-set',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.40},
  che:{basis:'fixed-minimum',law:'Swiss Kindesunterhalt: child cash need (Barbedarf) plus care, cantonal practice',label:'modelled',derivation:NEEDS_DERIVATION+' Fixed-minimum floor: children living with one parent transfer does not fall below 80% of the basket pool while the payer has income, subject to the payer-income cap.',ageLimit:18,sharedAdjustment:'Payer credited for care nights; the minimum floor applies only when the children live with one parent.',capRate:.45,floorShare:.80},
  swe:{basis:'fixed-minimum',law:'Swedish underhallsbidrag by child need and parents\' means; state underhallsstod behind it',label:'modelled',derivation:NEEDS_DERIVATION+' Fixed-minimum floor: children living with one parent transfer does not fall below 70% of the basket pool while the payer has income, subject to the payer-income cap.',ageLimit:18,sharedAdjustment:'Payer credited for care nights; the minimum floor applies only when the children live with one parent.',capRate:.45,floorShare:.70},
  tur:{basis:'needs-court',law:'Turkish istirak nafakasi: child need and parents\' means, court-set',label:'modelled',derivation:NEEDS_DERIVATION,ageLimit:18,sharedAdjustment:'Payer credited for care nights; equal shared care with equal incomes transfers nothing.',capRate:.35},
};

/* Per-child scaling of the cost pool: children share housing and much else,
   so the second child does not double the pool. Modelled, all rows. */
export const CHILD_POOL_SCALE=[1,1.7,2.3,2.8];
export function childPoolScale(children){
  const n=Math.max(0,Math.floor(children)||0);
  if(!n)return 0;
  return n<=CHILD_POOL_SCALE.length?CHILD_POOL_SCALE[n-1]:CHILD_POOL_SCALE.at(-1)+(n-CHILD_POOL_SCALE.length)*.45;
}

/* One child's monthly cost pool in 2026 local money, from the country's
   own basket. Exported so tests can check the modelled derivation. */
export function childNeedPool2026(countryId,children=1){
  const b=getCountry(countryId).monthlyBasket2026;
  const one=1.5*(b.foodChild||0)+.35*(b.rentModest||0)+.3*((b.utilities||0)+(b.transport||0)+(b.phoneInternet||0));
  return one*childPoolScale(children);
}

export function childSupportRow(countryId){
  const row=CHILD_SUPPORT_TABLES[countryId];
  if(!row)throw new Error(`No child support table for ${countryId}; refusing to copy another country`);
  return row;
}
export function supportAgeLimit(countryId){return childSupportRow(countryId).ageLimit;}

/* Qualifying education for the UK past-16 extension, read from the child
   record only — never assumed from age alone. Sourced rule (GOV.UK): full-
   time non-advanced education or approved training, e.g. A levels; a
   university degree or other advanced course does NOT qualify. Modelled
   record reading, in order:
   - an explicit education.qualifyingEducation / inQualifyingEducation flag,
     or an education stage/status naming secondary, sixth-form, A-level,
     further-education or approved training, counts; a stage/status naming
     university, degree, completed, left or work does not;
   - an active prepaid school year (schoolEnrollment.until after now)
     counts — that is a school record, not advanced study;
   - a funded undergraduate course, a university name or a degree on the
     record is advanced study and does not count;
   - the default 'Secondary Student' title counts only at 16-17: ageing
     does not update that title, so at 18-19 it is stale evidence and an
     explicit record above is required.
   No signal on the record means not qualifying, so support ends at 16. */
const QUALIFYING_STAGES=new Set(['secondary','high','sixth-form','sixth_form','a-level','a_level','alevel','further-education','further_education','approved-training','approved_training','non-advanced','non_advanced']);
const NON_QUALIFYING_STAGES=new Set(['university','degree','undergraduate','postgraduate','completed','graduated','graduated_high','left','work','working','none']);
/* DECIDED, NOT MISSED (Muse's ruling, relayed 12 Dec 2026): a school record dated to the September intake boundary
   keeps a child in qualifying education through the summer between terms, and that is intended. A child in
   qualifying education does not stop being in education for the July and August between the last term and the next
   intake, and maintenance does not pause for two months and resume. The consequence is that a UK child at the age
   limit can stay support-eligible up to two months longer than a record dated to last term would give - measured at
   one child, sole custody, UK basic rate: about 240 to 830 of local money depending on the payer's income, once per
   child at the boundary. Recording the school year honestly is worth more than removing that tail, so neither the
   date nor this rule changes. */
export function inQualifyingEducation(child,now=null){
  if(!child)return false;
  const ed=child.education||{};
  if(typeof ed.qualifyingEducation==='boolean')return ed.qualifyingEducation;
  if(typeof ed.inQualifyingEducation==='boolean')return ed.inQualifyingEducation;
  const stage=String(ed.stage||ed.status||ed.level||'').toLowerCase();
  if(QUALIFYING_STAGES.has(stage))return true;
  if(NON_QUALIFYING_STAGES.has(stage))return false;
  const nowMonth=now&&Number.isFinite(now.year)?now.year*12+(now.month||1):null;
  if(child.schoolEnrollment?.until!=null&&nowMonth!=null&&child.schoolEnrollment.until>nowMonth)return true;
  if(child.parentFundedCourse&&(child.parentFundedCourse.monthsRemaining>0||child.parentFundedCourse.completed))return false;
  if(ed.universityName||ed.degree)return false;
  if(child.career?.title==='Secondary Student')return child.age<18;
  return false;
}

/* `now` is {year,month} where the caller has a calendar; it only dates a
   prepaid school year. Past the table age limit, a row with an education
   extension (UK: 16 to 20) keeps a child eligible only while the record
   shows qualifying education; otherwise support has ended. */
export function supportEligible(countryId,child,now=null){
  const row=childSupportRow(countryId);
  if(!child?.alive)return false;
  if(child.age<row.ageLimit)return true;
  return !!row.educationExtensionToAge&&child.age<row.educationExtensionToAge&&inQualifyingEducation(child,now);
}

/* Plain duration for journals and the settlement card, from the row/order
   fields rather than a typed-in age. */
export function supportDurationText(rowOrOrder){
  const age=rowOrOrder?.ageLimit??rowOrOrder?.supportAgeLimit??18;
  const ext=rowOrOrder?.educationExtensionToAge??rowOrOrder?.supportEducationExtensionToAge;
  return ext?`to age ${age}, or to ${ext} while in qualifying education`:`to age ${age}`;
}

/* Quote in the order country's local money. payerCareShare is the share of
   nights the child is with the payer (0 sole custody with recipient,
   0.5 equal shared). Incomes are monthly, already in order-country money. */
export function childSupportQuote({country,year,children,custody,payerIncome,recipientIncome,payerCareShare=null}){
  const row=childSupportRow(country);
  const n=Math.max(0,Math.floor(children)||0);
  const payer=Math.max(0,Number(payerIncome)||0);
  const recipient=Math.max(0,Number(recipientIncome)||0);
  /* Weak28-B: an exact custody schedule prices by nights. payerCareShare
     is the share of nights with the payer (0-1); without it the old
     binary shared/sole pricing stands exactly, so orders made at
     divorce keep their amount until a schedule is agreed or ordered.
     With it, this quote is one parent's obligation only — the caller
     nets both parents, so money can flow either way. Modelled. */
  const pricedByNights=payerCareShare!=null&&Number.isFinite(Number(payerCareShare));
  const careShare=pricedByNights?Math.max(0,Math.min(1,Number(payerCareShare))):custody==='shared'?.5:0;
  let monthly=0,tier=null,assessedWeeklyIncome=null,basicThresholdWeekly=null,capWeekly=null,capped=false;
  if(n&&payer>0){
    if(row.legacy){
      const baseRate=pricedByNights?row.legacy.sole*(1-careShare):custody==='shared'?row.legacy.shared:row.legacy.sole;
      const rate=Math.min(row.legacy.cap,baseRate+Math.max(0,n-1)*row.legacy.perExtra*(pricedByNights?1-careShare:1));
      /* Six-lives: equal shared care with equal incomes transfers
         nothing. The recipient's own would-be obligation offsets the
         payer's; only the income gap moves money. */
      monthly=pricedByNights?payer*rate:custody==='shared'?Math.max(0,(payer-recipient)*rate):payer*rate;
    }else if(row.rates&&row.higherRates){
      /* UK CMS tiers on gross WEEKLY income: basic rate on the first
         £800/week, basic-plus rate on the slice to the £3,000/week cap,
         nothing assessed above the cap. Thresholds are era-scaled from
         those current nominal values (modelled); monthly payer income
         converts at 12/52 and the weekly amount back at 52/12. */
      const idx=Math.min(n,row.rates.length)-1;
      basicThresholdWeekly=eraLocalCost(row.basicThresholdWeekly,country,year);
      capWeekly=eraLocalCost(row.capWeekly,country,year);
      const weekly=payer*12/52;
      assessedWeeklyIncome=Math.min(weekly,capWeekly);
      capped=weekly>capWeekly;
      tier=capped?'capped':assessedWeeklyIncome>basicThresholdWeekly?'basic-plus':'basic';
      const weeklyAmount=row.rates[idx]*Math.min(assessedWeeklyIncome,basicThresholdWeekly)
        +row.higherRates[idx]*Math.max(0,assessedWeeklyIncome-basicThresholdWeekly);
      monthly=weeklyAmount*52/12*(pricedByNights?Math.max(0,1-careShare):custody==='shared'?row.sharedFactor:1);
      if(!pricedByNights&&custody==='shared'&&recipient>0){const rWeekly=Math.min(recipient*12/52,capWeekly);const rAmount=(row.rates[idx]*Math.min(rWeekly,basicThresholdWeekly)+row.higherRates[idx]*Math.max(0,rWeekly-basicThresholdWeekly))*52/12*row.sharedFactor;monthly=Math.max(0,monthly-rAmount);}
    }else if(row.rates){
      const rate=row.rates[Math.min(n,row.rates.length)-1];
      monthly=pricedByNights?payer*rate*Math.max(0,1-careShare):custody==='shared'?Math.max(0,(payer-recipient)*rate*row.sharedFactor):payer*rate;
    }else{
      const pool=row.basis==='income-share'
        ?(payer+recipient)*row.poolRate*childPoolScale(n)
        :eraLocalCost(childNeedPool2026(country,n),country,year);
      const incomeShare=(payer+recipient)>0?payer/(payer+recipient):1;
      monthly=pool*Math.max(0,incomeShare-careShare);
      if(row.floorShare&&careShare<=3/14)monthly=Math.max(monthly,pool*row.floorShare);
      monthly=Math.min(monthly,payer*(row.capRate??.4));
    }
  }
  return{monthly:Math.round(monthly),basis:row.basis,law:row.law,label:row.label,
    source:row.source||null,derivation:row.derivation||null,ageLimit:row.ageLimit,
    educationExtensionToAge:row.educationExtensionToAge||null,
    tier,assessedWeeklyIncome,basicThresholdWeekly,capWeekly,capped,careShare,pricedByNights,
    sharedAdjustment:row.sharedAdjustment,
    basisLabel:row.sourcedParts
      ?`${row.law} (sourced: ${row.sourcedParts}; modelled: ${row.modelledParts})`
      :`${row.law} (${row.label}${row.label==='sourced'?', rates as published':', derived from local salary/rent data, not an official table'})`};
}

export const CHILD_SUPPORT_COUNTRY_IDS=Object.keys(CHILD_SUPPORT_TABLES);
export function assertChildSupportCoverage(countryIds){
  const missing=countryIds.filter(id=>!CHILD_SUPPORT_TABLES[id]);
  const extra=CHILD_SUPPORT_COUNTRY_IDS.filter(id=>!COUNTRIES[id]);
  if(missing.length||extra.length)throw new Error(`Child support tables missing ${missing} extra ${extra}`);
  return true;
}
