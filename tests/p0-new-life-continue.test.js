import assert from 'node:assert';
import {deadLifeBlocks} from '../src/core/deadLifeGuard.js';
const S={gameOver:true};
for(const a of ['open-new-life','nl-step-next','nl-step-back','nl-year-step','nl-year-set','close-new-life']) assert.equal(deadLifeBlocks(S,a),false,a+' allowed after death');
console.log('p0 new life continue ok');
