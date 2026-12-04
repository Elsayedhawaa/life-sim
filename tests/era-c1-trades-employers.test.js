// era-c1 0023: a store or trades role is never offered at a courier, post office, bus company, railway, telecom, or maker of vehicles or appliances.
const {employerCandidates}=await import('../src/systems/careerEducationEngine.js');
let fail=0;const check=(n,ok)=>{console.log((ok?'PASS ':'FAIL ')+n);if(!ok)fail++;};
const C=['egy','sau','uae','gbr','usa','deu','can','aus','nld','fra','jpn','ita','sgp','bra','ind','che','swe','tur'];
const BAD=['Aramex Cairo','Aramex Dubai','SAPTCO','Royal Mail','UPS Logistics','DHL Deutsche Post','CN Rail','Poste Italiane','Singtel','Swiss Post','Tata Motors','Arçelik'];
const YEARS=[1960,1978,1995,2010,2026];
const found=[];const sizes={};
for(const c of C){const all=new Set();for(const y of YEARS){const l=employerCandidates(c,y,'trades');l.forEach(n=>all.add(n));for(const n of l)if(BAD.includes(n))found.push(c+' '+y+' '+n);}sizes[c]=all.size;}
check('no trades employer is a courier, post, bus, rail, telecom, vehicle or appliance firm: '+found.slice(0,3).join('; '),found.length===0);
check('every country keeps at least 2 trades employers over the probe years: '+JSON.stringify(sizes),C.every(c=>sizes[c]>=2));
console.log(fail?`${fail} FAIL`:'0 FAIL');process.exit(fail?1:0);
