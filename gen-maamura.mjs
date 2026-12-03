import fs from 'node:fs';
import { buyPlot } from './src/systems/propertyDev.js';
const S = JSON.parse(fs.readFileSync('/tmp/save527-plot.json','utf8'));
S.year = 2026; S.month = 11;
S.propertyDev = { plots: [], projects: [], units: [], cityId: 'alexandria' };
const r = buyPlot(S, { country:'egy', era:2026, city:'Alexandria', sizeSqm:600, floors:5, district:'Maamura', perPlotSqm:19718, kind:'apartments' });
console.log('buy', JSON.stringify(r));
console.log('plot', JSON.stringify(S.propertyDev.plots.map(p=>({id:p.id,district:p.district,size:p.sizeSqm,floors:p.floors,land:p.landCost,bought:[p.boughtYear,p.boughtMonth]}))));
fs.writeFileSync('/tmp/save-maamura.json', JSON.stringify(S));
