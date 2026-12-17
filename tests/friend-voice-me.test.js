import assert from 'node:assert/strict';
import '../src/core/schema.js';
import { EVENTS_MEMORY } from '../src/data/eventsMemory.js';
const person={id:'p1',firstName:'Omar',role:'friend',alive:true,memories:[{kind:'helped_money',summary:'You helped them when money was tight.'}]};
const S={country:'egy',year:2026,people:{p1:person},relations:{friendIds:['p1']}};
const scene=EVENTS_MEMORY.find(e=>e.id==='ev_memory_favour_returns').build(S,{friend:person});
assert(scene.text.includes('"You helped me when money was tight. I have not forgotten.'),scene.text);
assert(!scene.text.includes('helped them'),scene.text);
console.log('friend voice me OK');
